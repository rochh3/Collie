// Importar lo que el usuario ya tiene: skills y conectores MCP configurados en sus IAs → bóveda de Collie.
// Solo LEE la configuración de las IAs; solo ESCRIBE en la bóveda (y en credenciales si se pide).
// Los valores de variables de entorno / cabeceras nunca van a la bóveda.
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from './frontmatter.mjs';
import { SLUG_RE, slugify } from './vault.mjs';
import { scanItem } from './scanner.mjs';

const ORIGENES_SKILLS = [
  { id: 'claude-code', nombre: 'Claude Code', dir: '.claude/skills' },
  { id: 'codex', nombre: 'Codex', dir: '.agents/skills' },
  { id: 'gemini-cli', nombre: 'Gemini CLI', dir: '.gemini/skills' },
];

const ORIGENES_MCP = [
  { id: 'claude-code', nombre: 'Claude Code', fichero: '.claude.json', formato: 'json' },
  { id: 'codex', nombre: 'Codex', fichero: '.codex/config.toml', formato: 'toml' },
  { id: 'gemini-cli', nombre: 'Gemini CLI', fichero: '.gemini/settings.json', formato: 'json' },
  { id: 'cursor', nombre: 'Cursor', fichero: '.cursor/mcp.json', formato: 'json' },
  { id: 'claude-desktop', nombre: 'Claude Desktop', fichero: '.config/Claude/claude_desktop_config.json', formato: 'json' },
  { id: 'lmstudio', nombre: 'LM Studio', fichero: '.lmstudio/mcp.json', formato: 'json' },
];

// TOML mínimo: solo las tablas [mcp_servers.<n>] y [mcp_servers.<n>.env] con claves simples.
export function mcpDeToml(texto) {
  const out = {};
  let actual = null;
  let env = false;
  for (const linea of String(texto).split('\n')) {
    const l = linea.trim();
    if (!l || l.startsWith('#')) continue;
    const t = l.match(/^\[mcp_servers\.([A-Za-z0-9_-]+)(\.env)?\]$/);
    if (t) {
      actual = out[t[1]] ??= {};
      env = !!t[2];
      continue;
    }
    if (l.startsWith('[')) {
      actual = null;
      continue;
    }
    if (!actual) continue;
    const kv = l.match(/^([A-Za-z0-9_]+)\s*=\s*(.+)$/);
    if (!kv) continue;
    let v;
    try {
      v = JSON.parse(kv[2].replace(/'/g, '"'));
    } catch {
      v = kv[2];
    }
    if (env) (actual.env ??= {})[kv[1]] = String(v);
    else actual[kv[1]] = v;
  }
  return out;
}

function leerMcps(home, o) {
  const f = path.join(home, o.fichero);
  if (!fs.existsSync(f)) return {};
  try {
    const t = fs.readFileSync(f, 'utf8');
    return o.formato === 'toml' ? mcpDeToml(t) : JSON.parse(t).mcpServers ?? {};
  } catch {
    return {};
  }
}

function normalizarMcp(nombre, e) {
  const tipo = String(e.type ?? (e.httpUrl ? 'http' : e.url ? (/\/sse\/?$/.test(e.url) ? 'sse' : 'http') : 'stdio'));
  const transporte = tipo === 'streamable-http' ? 'http' : tipo;
  const env = e.env && typeof e.env === 'object' ? e.env : {};
  const headers = e.headers && typeof e.headers === 'object' ? e.headers : {};
  return {
    nombre,
    transporte,
    command: e.command ?? null,
    args: Array.isArray(e.args) ? e.args.map(String) : [],
    url: e.url ?? e.httpUrl ?? null,
    variables: Object.keys(env),
    cabeceras: Object.keys(headers),
    conValores: Object.values(env).some((v) => v && !/^\$\{?[A-Z0-9_]+\}?$/.test(String(v))) || Object.keys(headers).length > 0,
    _env: env,
  };
}

/** Lo que hay en las IAs del usuario y aún no está en la bóveda. */
export function detectar(home, vault) {
  const skills = [];
  for (const o of ORIGENES_SKILLS) {
    const dir = path.join(home, o.dir);
    if (!fs.existsSync(dir)) continue;
    for (const e of fs.readdirSync(dir)) {
      const sd = path.join(dir, e);
      const sk = path.join(sd, 'SKILL.md');
      let texto;
      try {
        if (!fs.statSync(sd).isDirectory() || !fs.existsSync(sk)) continue;
        texto = fs.readFileSync(sk, 'utf8');
      } catch {
        continue;
      }
      const { data } = parseFrontmatter(texto);
      if (data.metadata?.gestionado_por === 'collie') continue; // la instaló Collie: no es del usuario
      const slug = SLUG_RE.test(e) ? e : slugify(e);
      if (!slug) continue;
      const r = scanItem({ id: `skill/${slug}`, tipo: 'skill', texto, data });
      skills.push({
        origen: o.id,
        origenNombre: o.nombre,
        carpeta: e,
        slug,
        nombre: String(data.name ?? e),
        descripcion: String(data.description ?? '').slice(0, 300),
        enBoveda: !!vault.get(`skill/${slug}`),
        riesgo: r.nivel,
        hallazgos: r.hallazgos.length,
      });
    }
  }
  const porNombre = new Map();
  for (const o of ORIGENES_MCP) {
    for (const [nombre, e] of Object.entries(leerMcps(home, o))) {
      if (!e || typeof e !== 'object' || /^collie(-|$)/.test(nombre)) continue;
      if (!porNombre.has(nombre)) porNombre.set(nombre, { ...normalizarMcp(nombre, e), origenes: [] });
      porNombre.get(nombre).origenes.push(o.nombre);
    }
  }
  const mcps = [...porNombre.values()].map(({ _env, ...m }) => {
    const slug = SLUG_RE.test(m.nombre) ? m.nombre : slugify(m.nombre);
    return { ...m, slug, enBoveda: !!vault.get(`mcp/${slug}`) };
  });
  return { skills: skills.sort((a, b) => a.slug.localeCompare(b.slug)), mcps };
}

/**
 * @param {{skills?: {origen,carpeta}[], mcps?: string[], copiarSecretos?: boolean}} sel
 * @param {(nombre:string, valor:string)=>void} guardarSecreto
 */
export function importar(home, vault, sel, guardarSecreto) {
  const hechos = [];
  const omitidos = [];
  for (const s of sel.skills ?? []) {
    const o = ORIGENES_SKILLS.find((x) => x.id === s.origen);
    if (!o || typeof s.carpeta !== 'string' || s.carpeta.includes('/') || s.carpeta.includes('..')) {
      omitidos.push(`${s.carpeta}: origen no válido`);
      continue;
    }
    const src = path.join(home, o.dir, s.carpeta);
    const slug = SLUG_RE.test(s.carpeta) ? s.carpeta : slugify(s.carpeta);
    const dst = path.join(vault.root, 'skills', slug);
    if (fs.existsSync(dst)) {
      omitidos.push(`${slug}: ya está en la bóveda`);
      continue;
    }
    fs.cpSync(src, dst, { recursive: true, dereference: true, filter: (p) => !path.basename(p).startsWith('.git') });
    hechos.push(`skill/${slug}`);
  }
  const det = new Map();
  if (sel.mcps?.length) {
    for (const o of ORIGENES_MCP) for (const [n, e] of Object.entries(leerMcps(home, o))) if (!det.has(n) && e && typeof e === 'object') det.set(n, { e, origen: o.nombre });
  }
  for (const nombre of sel.mcps ?? []) {
    const d = det.get(nombre);
    if (!d) {
      omitidos.push(`${nombre}: no encontrado`);
      continue;
    }
    const m = normalizarMcp(nombre, d.e);
    const slug = SLUG_RE.test(nombre) ? nombre : slugify(nombre);
    if (vault.get(`mcp/${slug}`)) {
      omitidos.push(`${slug}: ya está en la bóveda`);
      continue;
    }
    const data = { titulo: nombre, descripcion: `Conector importado de ${d.origen}.`, tipo: 'mcp', transporte: m.transporte, estado: 'activo', origen: d.origen, tags: ['importado'] };
    if (m.transporte === 'stdio') Object.assign(data, { command: m.command, args: m.args });
    else data.url = m.url;
    if (m.variables.length) data.variables = m.variables;
    if (m.cabeceras.length) data.cabeceras_originales = m.cabeceras;
    vault.create('mcp', slug, data, `# ${nombre}\n\nImportado de ${d.origen}.${m.variables.length ? `\n\nVariables necesarias: ${m.variables.map((v) => `\`${v}\``).join(', ')} (valores en Ajustes → Credenciales).` : ''}${m.cabeceras.length ? `\n\n> [!warning] Cabeceras\n> El original usa cabeceras (${m.cabeceras.join(', ')}) que no se han copiado: revísalas.` : ''}`);
    if (sel.copiarSecretos) for (const [k, v] of Object.entries(m._env)) if (v && /^[A-Z][A-Z0-9_]{1,63}$/.test(k)) guardarSecreto(k, String(v));
    hechos.push(`mcp/${slug}`);
  }
  vault.load();
  return { hechos, omitidos };
}
