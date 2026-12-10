// Plugins de Claude Code: paquetes (skills, comandos, agentes, hooks, conectores) que se publican en marketplaces.
//
// Collie NO copia plugins a la bóveda: los referencia por su id `nombre@marketplace` y, por perfil, escribe
// en `.claude/settings.json` de la carpeta:
//   enabledPlugins.<id> = true   → activo en ese perfil
//   enabledPlugins.<id> = false  → apagado en ese perfil aunque esté activo en global (aislamiento)
//   extraKnownMarketplaces.<m>   → de dónde sale, para que Claude pueda instalarlo en otra máquina
// Solo LEE la instalación de Claude (~/.claude/plugins y ~/.claude/settings.json).
import fs from 'node:fs';
import path from 'node:path';
import { scanItem } from './scanner.mjs';

export const ID_PLUGIN = /^[A-Za-z0-9._-]{1,80}@[A-Za-z0-9._-]{1,80}$/;

const leerJson = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};

let cache = null;

/** Catálogo de todos los marketplaces conocidos + qué está descargado y qué está activo en global. */
export function catalogo(home, { refrescar = false } = {}) {
  const dir = path.join(home, '.claude/plugins');
  const firma = ['known_marketplaces.json', 'installed_plugins.json', '../settings.json']
    .map((f) => {
      try {
        return fs.statSync(path.join(dir, f)).mtimeMs;
      } catch {
        return 0;
      }
    })
    .join('|');
  if (!refrescar && cache && cache.home === home && cache.firma === firma) return cache.datos;

  const conocidos = leerJson(path.join(dir, 'known_marketplaces.json')) ?? {};
  const instalados = leerJson(path.join(dir, 'installed_plugins.json'))?.plugins ?? {};
  const ajustes = leerJson(path.join(home, '.claude/settings.json')) ?? {};
  const activosGlobal = Object.entries(ajustes.enabledPlugins ?? {}).filter(([, v]) => v === true).map(([k]) => k);

  const marketplaces = [];
  const plugins = [];
  for (const [m, info] of Object.entries(conocidos)) {
    const base = info.installLocation;
    const man = base ? leerJson(path.join(base, '.claude-plugin/marketplace.json')) : null;
    marketplaces.push({ id: m, nombre: man?.name ?? m, descripcion: String(man?.description ?? ''), source: info.source ?? null, total: man?.plugins?.length ?? 0 });
    for (const p of man?.plugins ?? []) {
      if (!p?.name) continue;
      const id = `${p.name}@${m}`;
      const inst = (instalados[id] ?? [])[0] ?? null;
      // Carpeta local donde se puede revisar: la descargada (caché) o la que viene dentro del marketplace.
      const local = inst?.installPath && fs.existsSync(inst.installPath) ? inst.installPath : typeof p.source === 'string' && base ? path.resolve(base, p.source) : null;
      plugins.push({
        id,
        nombre: p.name,
        marketplace: m,
        descripcion: String(p.description ?? '').slice(0, 400),
        categoria: p.category ?? null,
        autor: typeof p.author === 'object' ? p.author?.name ?? null : p.author ?? null,
        version: inst?.version ?? p.version ?? null,
        descargado: !!inst,
        activoGlobal: activosGlobal.includes(id),
        local: local && local.startsWith(base ?? '\0') ? local : inst?.installPath ?? null,
      });
    }
  }
  // Activos/instalados que ya no aparecen en ningún catálogo (p. ej. marketplace borrado)
  for (const id of new Set([...Object.keys(instalados), ...activosGlobal])) {
    if (plugins.some((p) => p.id === id)) continue;
    const [nombre, m] = id.split('@');
    const inst = (instalados[id] ?? [])[0] ?? null;
    plugins.push({ id, nombre, marketplace: m, descripcion: '', categoria: null, autor: null, version: inst?.version ?? null, descargado: !!inst, activoGlobal: activosGlobal.includes(id), local: inst?.installPath ?? null });
  }
  plugins.sort((a, b) => Number(b.activoGlobal) - Number(a.activoGlobal) || Number(b.descargado) - Number(a.descargado) || a.nombre.localeCompare(b.nombre));
  const datos = { marketplaces, plugins, activosGlobal, conocidos };
  cache = { home, firma, datos };
  return datos;
}

const listar = (d, filtro) => {
  try {
    return fs.readdirSync(d, { withFileTypes: true }).filter(filtro);
  } catch {
    return [];
  }
};

/** Qué trae un plugin (si está en disco) y revisión de seguridad de sus textos. */
export function analizar(plugin) {
  const d = plugin?.local;
  if (!d || !fs.existsSync(d)) return { revisable: false, motivo: 'Sin descargar: se podrá revisar cuando esté en el equipo.' };
  const skills = listar(path.join(d, 'skills'), (e) => e.isDirectory()).map((e) => e.name);
  const comandos = listar(path.join(d, 'commands'), (e) => e.name.endsWith('.md')).map((e) => e.name.replace(/\.md$/, ''));
  const agentes = listar(path.join(d, 'agents'), (e) => e.name.endsWith('.md')).map((e) => e.name.replace(/\.md$/, ''));
  const hooksF = path.join(d, 'hooks/hooks.json');
  const manifest = leerJson(path.join(d, '.claude-plugin/plugin.json')) ?? {};
  const hooks = fs.existsSync(hooksF) || !!manifest.hooks;
  const mcpF = path.join(d, '.mcp.json');
  const mcp = Object.keys(leerJson(mcpF)?.mcpServers ?? manifest.mcpServers ?? {});

  const textos = [];
  const leer = (f, origen) => {
    try {
      const st = fs.statSync(f);
      if (st.size < 300_000) textos.push({ origen, texto: fs.readFileSync(f, 'utf8') });
    } catch {}
  };
  for (const s of skills.slice(0, 200)) leer(path.join(d, 'skills', s, 'SKILL.md'), `skills/${s}/SKILL.md`);
  for (const c of comandos.slice(0, 200)) leer(path.join(d, 'commands', `${c}.md`), `commands/${c}.md`);
  for (const a of agentes.slice(0, 200)) leer(path.join(d, 'agents', `${a}.md`), `agents/${a}.md`);
  if (hooks) leer(hooksF, 'hooks/hooks.json');
  const r = scanItem({ id: `plugin/${plugin.id}`, tipo: 'plugin', texto: '', data: {} }, textos);
  const hallazgos = [...r.hallazgos];
  if (hooks) hallazgos.unshift({ regla: 'plugin-hooks', nivel: 'medio', msg: 'Ejecuta comandos automáticamente (hooks) en ciertos momentos: revisa qué hacen.', origen: 'hooks/hooks.json' });
  if (mcp.length) hallazgos.push({ regla: 'plugin-mcp', nivel: 'bajo', msg: `Trae conectores propios: ${mcp.join(', ')}.`, origen: '.mcp.json' });
  const orden = { ok: 0, bajo: 1, medio: 2, alto: 3 };
  const nivel = hallazgos.filter((x) => !x.aceptado).reduce((a, x) => (orden[x.nivel] > orden[a] ? x.nivel : a), 'ok');
  return { revisable: true, skills: skills.length, comandos: comandos.length, agentes: agentes.length, hooks, mcp, nivel, hallazgos: hallazgos.slice(0, 40), total: hallazgos.length };
}
