// Adaptadores: cómo entiende cada IA las mismas piezas.
// El formato de skill (SKILL.md) es común; lo que cambia es DÓNDE se guarda y CÓMO se declara un MCP.
//
// Dos alcances:
//  - global: rutas relativas a la carpeta personal (lo ve la IA en cualquier sitio)
//  - perfil: rutas relativas a una carpeta de trabajo (solo lo ve la IA abierta EN esa carpeta) → perfiles aislados

export const DESTINOS = {
  'claude-code': {
    nombre: 'Claude Code',
    fabricante: 'Anthropic',
    detectar: ['.claude'],
    lanzar: 'claude',
    global: {
      skills: '.claude/skills',
      mcp: { fichero: '.claude.json', formato: 'json', clave: 'mcpServers' },
      instrucciones: { fichero: '.claude/CLAUDE.md', formato: 'bloque' },
      plugins: { fichero: '.claude/settings.json' },
    },
    perfil: {
      skills: '.claude/skills',
      mcp: { fichero: '.mcp.json', formato: 'json', clave: 'mcpServers' },
      instrucciones: { fichero: 'CLAUDE.md', formato: 'bloque' },
      plugins: { fichero: '.claude/settings.json' },
      nota: 'La primera vez Claude Code pregunta si confías en los conectores de .mcp.json de la carpeta.',
    },
  },
  codex: {
    nombre: 'Codex',
    fabricante: 'OpenAI',
    detectar: ['.codex'],
    lanzar: 'codex',
    global: {
      skills: '.agents/skills',
      mcp: { fichero: '.codex/config.toml', formato: 'toml' },
      instrucciones: { fichero: '.codex/AGENTS.md', formato: 'bloque' },
    },
    perfil: {
      skills: '.agents/skills',
      mcp: { fichero: '.codex/config.toml', formato: 'toml' },
      instrucciones: { fichero: 'AGENTS.md', formato: 'bloque' },
      nota: 'Codex solo lee el config.toml de una carpeta de proyecto marcada como de confianza; verifica el comportamiento con tu versión.',
    },
  },
  'gemini-cli': {
    nombre: 'Gemini CLI',
    fabricante: 'Google',
    detectar: ['.gemini'],
    lanzar: 'gemini',
    global: {
      skills: '.gemini/skills',
      mcp: { fichero: '.gemini/settings.json', formato: 'json', clave: 'mcpServers' },
      instrucciones: { fichero: '.gemini/GEMINI.md', formato: 'bloque' },
    },
    perfil: {
      skills: '.gemini/skills',
      mcp: { fichero: '.gemini/settings.json', formato: 'json', clave: 'mcpServers' },
      instrucciones: { fichero: 'GEMINI.md', formato: 'bloque' },
    },
  },
  cursor: {
    nombre: 'Cursor',
    fabricante: 'Anysphere',
    detectar: ['.cursor'],
    lanzar: 'cursor .',
    global: {
      skills: null,
      mcp: { fichero: '.cursor/mcp.json', formato: 'json', clave: 'mcpServers' },
      instrucciones: null,
      nota: 'Cursor guarda sus reglas globales en sus ajustes: en global Collie solo sincroniza los conectores MCP.',
    },
    perfil: {
      skills: null,
      mcp: { fichero: '.cursor/mcp.json', formato: 'json', clave: 'mcpServers' },
      instrucciones: { fichero: '.cursor/rules/collie-{pack}.mdc', formato: 'mdc' },
    },
  },
  'claude-desktop': {
    nombre: 'Claude Desktop',
    fabricante: 'Anthropic',
    detectar: ['.config/Claude'],
    global: {
      skills: null,
      mcp: { fichero: '.config/Claude/claude_desktop_config.json', formato: 'json', clave: 'mcpServers', soloStdio: true },
      instrucciones: null,
      nota: 'En la app de escritorio las skills se suben como .zip desde Ajustes → Capacidades; los conectores remotos se añaden desde la propia app.',
    },
    perfil: null,
  },
  lmstudio: {
    nombre: 'LM Studio',
    fabricante: 'modelos locales',
    detectar: ['.lmstudio', '.cache/lm-studio'],
    global: {
      skills: null,
      mcp: { fichero: '.lmstudio/mcp.json', formato: 'json', clave: 'mcpServers' },
      instrucciones: null,
      nota: 'LM Studio (≥ 0.3.17) solo usa conectores MCP. Si tu instalación guarda mcp.json en otra ruta, ábrelo desde Program → Edit mcp.json.',
    },
    perfil: null,
  },
};

export function especificacion(destinoId, alcance) {
  const d = DESTINOS[destinoId];
  return d ? d[alcance === 'perfil' ? 'perfil' : 'global'] : null;
}

// Un MCP de la bóveda → la entrada que espera cada cliente.
export function entradaMcp(destinoId, mcp, ctx) {
  const d = mcp.data;
  const transporte = String(d.transporte ?? (d.url ? 'http' : 'stdio'));
  const subst = (s) => String(s).replaceAll('{{COLLIE_DIR}}', ctx.collieDir).replaceAll('{{HOME}}', ctx.home ?? ctx.raiz);
  const env = {};
  const faltan = [];
  const vars = Array.isArray(d.variables) ? d.variables.map(String) : d.env && typeof d.env === 'object' ? Object.keys(d.env) : [];
  for (const v of vars) {
    const val = ctx.secretos?.[v] ?? process.env[v];
    if (val) env[v] = val;
    else {
      env[v] = '';
      faltan.push(v);
    }
  }
  // Variables fijas que no son secretos (p. ej. COLLIE_PERFIL)
  if (d.env_fijo && typeof d.env_fijo === 'object') for (const [k, v] of Object.entries(d.env_fijo)) env[k] = String(v);
  if (transporte === 'stdio') {
    const e = { command: subst(d.command ?? ''), args: (Array.isArray(d.args) ? d.args : []).map(subst) };
    if (Object.keys(env).length) e.env = env;
    return { entrada: e, faltan, transporte };
  }
  const url = subst(d.url ?? '');
  const headers = {};
  if (d.cabecera_auth && vars[0]) headers[String(d.cabecera_auth)] = `Bearer ${env[vars[0]] || ''}`;
  const h = Object.keys(headers).length ? { headers } : {};
  if (destinoId === 'gemini-cli') return { entrada: transporte === 'sse' ? { url, ...h } : { httpUrl: url, ...h }, faltan, transporte };
  if (destinoId === 'claude-code') return { entrada: { type: transporte === 'sse' ? 'sse' : 'http', url, ...h }, faltan, transporte };
  return { entrada: { url, ...h }, faltan, transporte };
}

const tomlStr = (s) => JSON.stringify(String(s));

export function tomlMcp(nombre, e) {
  let t = `[mcp_servers.${nombre}]\n`;
  if (e.command !== undefined) {
    t += `command = ${tomlStr(e.command)}\nargs = [${(e.args ?? []).map(tomlStr).join(', ')}]\n`;
    if (e.env && Object.keys(e.env).length) {
      t += `\n[mcp_servers.${nombre}.env]\n`;
      for (const [k, v] of Object.entries(e.env)) t += `${k} = ${tomlStr(v)}\n`;
    }
  } else {
    t += `url = ${tomlStr(e.url)}\n`;
  }
  return t;
}
