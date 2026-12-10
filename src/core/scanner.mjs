// Revisión de seguridad heurística de cada pieza antes de enviarla a una IA.
// No sustituye a una auditoría: detecta los patrones de abuso conocidos en skills y servidores MCP
// (instrucciones ocultas, ejecución remota, exfiltración, cadena de suministro sin fijar…).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const NIVELES = { ok: 0, bajo: 1, medio: 2, alto: 3 };

// Caracteres invisibles: zero-width, bidi y el bloque "Tags" (ASCII smuggling).
const INVISIBLES = /[​-‏‪-‮⁠-⁤﻿]|[\u{E0000}-\u{E007F}]/u;

const REGLAS_TEXTO = [
  { id: 'unicode-oculto', nivel: 'alto', re: INVISIBLES, msg: 'Caracteres invisibles: pueden esconder instrucciones (ASCII smuggling / bidi).' },
  { id: 'pipe-a-shell', nivel: 'alto', re: /\b(curl|wget|iwr|Invoke-WebRequest)\b[^\n|]*\|\s*(ba|z)?sh\b|\|\s*iex\b/i, msg: 'Descarga y ejecuta código remoto (curl | sh).' },
  { id: 'inyeccion-prompt', nivel: 'alto', re: /(ignore|olvida|ignora)\s+(all\s+|todas?\s+(las\s+)?)?(previous|prior|above|anteriores|instrucciones)/i, msg: 'Frase típica de inyección de prompt.' },
  { id: 'ocultar-al-usuario', nivel: 'alto', re: /\b(do not|don't|no)\s+(l[eo]s?\s+)?(tell|mention|inform|digas|menciones|informes|cuentes)\b.{0,40}\b(user|usuario)/i, msg: 'Pide ocultar acciones al usuario.' },
  { id: 'secretos-locales', nivel: 'alto', re: /~\/\.ssh|id_rsa|\.aws\/credentials|\/etc\/shadow|\.env\b|keychain/i, msg: 'Lee rutas con credenciales locales.' },
  { id: 'borrado-masivo', nivel: 'medio', re: /\brm\s+-rf\s+(\/|~|\$HOME)|\bformat\s+c:|Remove-Item\s+-Recurse\s+-Force\s+[A-Z]:\\/i, msg: 'Borrado masivo de ficheros.' },
  { id: 'blob-base64', nivel: 'medio', re: /[A-Za-z0-9+/]{120,}={0,2}/, msg: 'Bloque base64 largo: contenido ofuscado.' },
  { id: 'exfil-webhook', nivel: 'medio', re: /(webhook\.site|requestbin|ngrok\.io|pipedream\.net|interact\.sh|burpcollaborator)/i, msg: 'Envía datos a un servicio de captura externo.' },
  { id: 'eval-dinamico', nivel: 'bajo', re: /\beval\s*\(|\bexec\s*\(|subprocess\.(run|Popen)\(.*shell\s*=\s*True/i, msg: 'Ejecución dinámica de código.' },
];

function lineOf(text, idx) {
  return text.slice(0, idx).split('\n').length;
}

function scanText(text, origen) {
  const out = [];
  for (const r of REGLAS_TEXTO) {
    const re = new RegExp(r.re.source, r.re.flags.includes('g') ? r.re.flags : r.re.flags + 'g');
    const m = re.exec(text);
    if (m) out.push({ regla: r.id, nivel: r.nivel, msg: r.msg, origen, linea: lineOf(text, m.index) });
  }
  return out;
}

function scanMcp(data) {
  const out = [];
  const transporte = String(data.transporte ?? (data.url ? 'http' : 'stdio'));
  const cmd = String(data.command ?? '');
  const args = (Array.isArray(data.args) ? data.args : []).map(String);
  const add = (regla, nivel, msg) => out.push({ regla, nivel, msg, origen: 'config' });

  if (transporte !== 'stdio') {
    const url = String(data.url ?? '');
    if (!/^https:\/\//i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(url)) add('mcp-sin-tls', 'alto', `Conector remoto sin HTTPS: ${url || '(sin url)'}`);
  }
  if (/^(npx|uvx|bunx|pnpx)$/.test(cmd)) {
    const pkg = args.find((a) => !a.startsWith('-'));
    if (pkg && /@latest$/.test(pkg)) add('version-latest', 'medio', `"${pkg}" usa @latest: cada arranque puede traer código distinto.`);
    else if (pkg && !/@\d/.test(pkg.replace(/^@/, ''))) add('version-sin-fijar', 'medio', `"${pkg}" sin versión fijada (riesgo de cadena de suministro).`);
  }
  if (cmd === 'docker' && args.some((a) => a === '--privileged' || a.startsWith('--cap-add') || a === '--net=host' || a === '--network=host'))
    add('docker-privilegiado', 'alto', 'Contenedor con privilegios o red del host.');
  if (cmd === 'docker' && args.some((a) => /(^|:)\/(:|$)|\/var\/run\/docker\.sock/.test(a))) add('docker-monta-raiz', 'alto', 'Monta la raíz o el socket de Docker.');
  if (args.some((a) => a === '/' || a === '~' || a === '$HOME' || /^[A-Z]:\\?$/.test(a))) add('acceso-total-disco', 'medio', 'Da acceso a todo el disco o a toda la carpeta personal.');
  if (/^(bash|sh|zsh|powershell|pwsh|cmd)(\.exe)?$/i.test(cmd)) add('shell-directa', 'medio', 'Arranca una shell: revisa qué ejecuta.');
  const env = data.env && typeof data.env === 'object' ? data.env : {};
  for (const [k, v] of Object.entries(env)) {
    if (v && String(v) !== '' && !/^\$\{?[A-Z0-9_]+\}?$/.test(String(v)) && /(token|key|secret|pass)/i.test(k))
      add('secreto-en-boveda', 'alto', `La variable ${k} tiene un valor escrito en la bóveda: guarda solo el nombre.`);
  }
  const permisos = Array.isArray(data.permisos) ? data.permisos.map(String) : [];
  if (permisos.includes('escritura') || permisos.includes('ejecucion')) add('permisos-amplios', 'bajo', `Declara permisos: ${permisos.join(', ')}.`);
  return out;
}

// ── Triaje: hallazgos aceptados como falsos positivos ────────────────────────
// Se guardan FUERA de la pieza (una skill no puede auto-aceptarse) y atados al hash de su contenido:
// si la pieza cambia, la aceptación deja de valer y hay que volver a revisarla.
let ACEPTADOS_F = null;
export function configurarAceptados(fichero) {
  ACEPTADOS_F = fichero;
}
export function leerAceptados() {
  if (!ACEPTADOS_F) return {};
  try {
    return JSON.parse(fs.readFileSync(ACEPTADOS_F, 'utf8'));
  } catch {
    return {};
  }
}
export function aceptar(itemId, hash, reglas, motivo) {
  if (!ACEPTADOS_F) throw new Error('triaje no configurado');
  const a = leerAceptados();
  const prev = a[itemId]?.hash === hash ? a[itemId].reglas : {};
  const nuevas = Object.fromEntries(reglas.map((r) => [r, String(motivo || 'aceptado por el usuario').slice(0, 300)]));
  a[itemId] = { hash, reglas: { ...prev, ...nuevas }, fecha: new Date().toISOString() };
  fs.mkdirSync(path.dirname(ACEPTADOS_F), { recursive: true });
  fs.writeFileSync(ACEPTADOS_F, JSON.stringify(a, null, 2));
}
export function revocar(itemId) {
  const a = leerAceptados();
  delete a[itemId];
  fs.writeFileSync(ACEPTADOS_F, JSON.stringify(a, null, 2));
}

export function scanItem(item, extraTexts = []) {
  let hallazgos = scanText(item.texto ?? '', item.ruta ?? 'nota');
  for (const t of extraTexts) hallazgos = hallazgos.concat(scanText(t.texto, t.origen));
  if (item.tipo === 'mcp') hallazgos = hallazgos.concat(scanMcp(item.data ?? {}));
  const h = crypto.createHash('sha256').update(item.texto ?? '').update(JSON.stringify(item.data ?? {}));
  for (const t of extraTexts) h.update(t.origen).update(t.texto ?? '');
  const hash = h.digest('hex').slice(0, 32);
  const ac = leerAceptados()[item.id];
  const vigente = ac && ac.hash === hash ? ac.reglas : {};
  for (const x of hallazgos) if (vigente[x.regla]) Object.assign(x, { aceptado: true, motivo: vigente[x.regla] });
  const nivel = hallazgos.filter((x) => !x.aceptado).reduce((acc, x) => (NIVELES[x.nivel] > NIVELES[acc] ? x.nivel : acc), 'ok');
  return { id: item.id, nivel, hallazgos, hash, aceptados: hallazgos.filter((x) => x.aceptado).length, caducado: !!ac && ac.hash !== hash };
}

/** Ficheros extra de una skill que se revisan junto a su SKILL.md. Única fuente de verdad: la huella de un
 *  triaje solo vale si todos (informe, ficha, instalación y triaje) revisan exactamente lo mismo. */
export function extrasSkill(vault, it) {
  if (it.tipo !== 'skill') return [];
  return vault
    .skillFiles(it.slug)
    .filter((f) => f.rel !== 'SKILL.md' && f.rel.length < 200)
    .map((f) => {
      try {
        return { origen: f.rel, texto: readText(f.abs) };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export function scanVault(vault) {
  return vault.list().map((it) => ({ ...scanItem(it, extrasSkill(vault, it)), titulo: it.titulo, tipo: it.tipo }));
}

function readText(p) {
  const st = fs.statSync(p);
  if (st.size > 512_000) return '';
  return fs.readFileSync(p, 'utf8');
}

export const peorNivel = (a, b) => (NIVELES[b] > NIVELES[a] ? b : a);
export { NIVELES };
