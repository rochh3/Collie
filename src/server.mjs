#!/usr/bin/env node
// Servidor local de Collie: sirve la interfaz web y su API. Solo escucha en 127.0.0.1.
// Protección (es una app local que escribe ficheros de configuración de IAs):
//  - token aleatorio por arranque, inyectado en la página y exigido en cada llamada a /api
//  - cabecera Host local (frena DNS rebinding) y Origin propio si viene (frena CSRF)
//  - CSP estricta: sin scripts de terceros ni inline
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Vault, TIPOS, SLUG_RE, slugify } from './core/vault.mjs';
import { scanVault, scanItem, extrasSkill, configurarAceptados, aceptar, revocar } from './core/scanner.mjs';
import { planificar, planRetirada, aplicar, deshacer, cargarEstado, detectarDestinos, instalaciones, carpetaPerfil, resolverCarpeta } from './core/sync.mjs';
import { APPS, appsDisponibles, normalizarCarpeta, listarCarpetas, lanzar, entorno } from './core/lanzador.mjs';
import { Canal, ORDENES, OrdenInvalida } from './core/channel.mjs';
import { DESTINOS } from './core/adapters.mjs';
import { Fuentes } from './core/fuentes.mjs';
import { catalogo as catalogoPlugins, analizar as analizarPlugin, ID_PLUGIN } from './core/plugins.mjs';
import { buildNote } from './core/frontmatter.mjs';
import { AREAS, Categorias } from './core/categorias.mjs';
import { detectar as detectarImportables, importar } from './core/importar.mjs';

const COLLIE_DIR = path.resolve(process.env.COLLIE_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const VAULT_DIR = path.resolve(process.env.COLLIE_VAULT ?? path.join(COLLIE_DIR, 'vault'));
const ESTADO_DIR = path.join(COLLIE_DIR, '.collie');
const UI_DIR = path.join(COLLIE_DIR, 'ui');
const PORT = Number(process.env.COLLIE_PORT ?? 4545);
const TOKEN = process.env.COLLIE_TOKEN ?? crypto.randomBytes(24).toString('hex');

fs.mkdirSync(ESTADO_DIR, { recursive: true, mode: 0o700 });
const canal = new Canal(path.join(ESTADO_DIR, 'canal'));
const fuentes = new Fuentes(path.join(ESTADO_DIR, 'fuentes.json'));
configurarAceptados(path.join(ESTADO_DIR, 'aceptados.json'));
let vault = new Vault(VAULT_DIR);

// ── Configuración y credenciales (fuera de la bóveda: la bóveda se comparte, esto no) ──
const CONFIG_F = path.join(ESTADO_DIR, 'config.json');
const SECRETOS_F = path.join(ESTADO_DIR, 'secretos.json');
const leerJson = (f, def) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return def;
  }
};
const config = () => ({ destino: 'pruebas', seguridad: false, ...leerJson(CONFIG_F, {}) });
// Con la revisión de seguridad desactivada (por defecto) los hallazgos no bloquean la instalación.
const conSeguridad = (plan) => (config().seguridad ? plan : { ...plan, bloqueado: false });
const raizDestino = () => (config().destino === 'real' ? os.homedir() : path.join(ESTADO_DIR, 'pruebas-home'));
const secretos = () => leerJson(SECRETOS_F, {});
const guardarSecreto = (k, v) => {
  const sx = secretos();
  sx[k] = v;
  fs.writeFileSync(SECRETOS_F, JSON.stringify(sx, null, 2), { mode: 0o600 });
};
const aislar = () => config().destino !== 'real';
// Preferencias del lanzador por perfil: { [pack]: { app, carpeta }, recientes: [...] }
const LANZADOR_F = path.join(ESTADO_DIR, 'lanzador.json');
const prefsLanzador = () => leerJson(LANZADOR_F, { recientes: [] });
// El catálogo de plugins se lee siempre de tu Claude real (solo lectura), también en modo pruebas.
const HOME_PLUGINS = process.env.COLLIE_HOME_PLUGINS ?? os.homedir();
const ctxPlan = (b) => ({ vault, plugins: catalogoPlugins(HOME_PLUGINS), home: raizDestino(), alcance: b.alcance, aislar: aislar(), destinos: b.destinos, collieDir: COLLIE_DIR, estadoDir: ESTADO_DIR, secretos: secretos(), fuentes });

// ── utilidades HTTP ───────────────────────────────────────────────────────────
class HttpError extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}
const send = (res, status, body, headers = {}) => {
  const isStr = typeof body === 'string' || Buffer.isBuffer(body);
  res.writeHead(status, { 'content-type': isStr ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(isStr ? body : JSON.stringify(body));
};
async function body(req) {
  let n = 0;
  const chunks = [];
  for await (const c of req) {
    n += c.length;
    if (n > 1_000_000) throw new HttpError(413, 'petición demasiado grande');
    chunks.push(c);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'JSON no válido');
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function serveStatic(req, res, url) {
  let rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const abs = path.resolve(UI_DIR, rel);
  if (!abs.startsWith(UI_DIR + path.sep) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) return send(res, 404, 'no encontrado');
  let data = fs.readFileSync(abs);
  if (rel === 'index.html') data = data.toString('utf8').replace('__COLLIE_TOKEN__', TOKEN);
  send(res, 200, data, { 'content-type': MIME[path.extname(abs)] ?? 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
}

const categorias = new Categorias(path.join(ESTADO_DIR, 'categorias.json'));
const resumenItem = (x, scan) => ({
  id: x.id, tipo: x.tipo, slug: x.slug, titulo: x.titulo, descripcion: x.descripcion, tags: x.tags, estado: x.estado, icono: x.icono,
  enlaces: x.salientes.length, backlinks: x.backlinks.length, actualizado: x.actualizado, riesgo: scan?.nivel ?? null,
  ...(x.tipo === 'pack' ? { color: typeof x.data.color === 'string' ? x.data.color : null, componentes: x.componentes, destinos: x.destinos, fuentes: x.fuentes, alcance: x.alcance, accesoPrivado: x.accesoPrivado, plugins: x.plugins, aislarPlugins: x.aislarPlugins } : {}),
  ...(x.tipo === 'mcp' ? { transporte: String(x.data.transporte ?? (x.data.url ? 'http' : 'stdio')) } : {}),
  ...(x.tipo === 'skill' ? { clase: categorias.de(x) } : {}),
});

// ── rutas de la API ───────────────────────────────────────────────────────────
const rutas = [
  ['GET', /^\/api\/estado$/, () => {
    vault.load();
    const porTipo = Object.fromEntries(Object.keys(TIPOS).map((t) => [t, vault.list({ tipo: t }).length]));
    const scans = scanVault(vault);
    const est = cargarEstado(ESTADO_DIR);
    return {
      porTipo,
      borradores: vault.list().filter((x) => x.estado === 'borrador').map((x) => resumenItem(x)),
      riesgo: { alto: scans.filter((s) => s.nivel === 'alto').length, medio: scans.filter((s) => s.nivel === 'medio').length },
      destinos: detectarDestinos(os.homedir()),
      config: config(),
      raiz: raizDestino(),
      canal: canal.conexion(),
      ultimaAplicacion: est.aplicaciones[0] ?? null,
      instalaciones: instalaciones(ESTADO_DIR),
      fuentes: fuentes.lista().length,
      boveda: VAULT_DIR,
      collieDir: COLLIE_DIR,
      home: os.homedir(),
    };
  }],
  ['GET', /^\/api\/items$/, (req, url) => {
    vault.load();
    const tipo = url.searchParams.get('tipo') || undefined;
    const scans = new Map(scanVault(vault).map((s) => [s.id, s]));
    return vault.list({ tipo, q: url.searchParams.get('q') || undefined }).map((x) => resumenItem(x, scans.get(x.id)));
  }],
  ['GET', /^\/api\/items\/([a-z]+)\/([a-z0-9-]+)$/, (req, url, [, tipo, slug]) => {
    vault.load();
    const it = vault.get(`${tipo}/${slug}`);
    if (!it) throw new HttpError(404, 'no existe');
    const ref = (id) => { const x = vault.get(id); return x ? { id, titulo: x.titulo, tipo: x.tipo } : null; };
    const extra = extrasSkill(vault, it);
    return { ...resumenItem(it), data: it.data, cuerpo: it.cuerpo, texto: it.texto, ruta: it.ruta, ficheros: it.ficheros ?? [], salientes: it.salientes.map(ref).filter(Boolean), backlinksRef: it.backlinks.map(ref).filter(Boolean), rotos: it.rotos, scan: scanItem(it, extra) };
  }],
  ['PUT', /^\/api\/items\/([a-z]+)\/([a-z0-9-]+)$/, async (req, url, [, tipo, slug]) => {
    const b = await body(req);
    vault.save(tipo, slug, String(b.texto ?? ''));
    return { ok: true };
  }],
  ['POST', /^\/api\/items$/, async (req) => {
    const b = await body(req);
    const tipo = String(b.tipo);
    if (!TIPOS[tipo]) throw new HttpError(400, 'tipo no válido');
    const titulo = String(b.titulo ?? '').trim();
    if (!titulo) throw new HttpError(400, 'falta el título');
    const slug = b.slug ? String(b.slug) : slugify(titulo);
    if (!SLUG_RE.test(slug)) throw new HttpError(400, 'nombre no válido');
    const descripcion = String(b.descripcion ?? '');
    const data = tipo === 'skill' ? { name: slug, description: descripcion, titulo } : { titulo, descripcion };
    data.tipo = tipo;
    data.estado = 'activo';
    data.autor = 'usuario';
    data.creado = new Date().toISOString().slice(0, 10);
    if (Array.isArray(b.tags) && b.tags.length) data.tags = b.tags.map(String).slice(0, 12);
    if (b.campos && typeof b.campos === 'object') Object.assign(data, b.campos);
    const it = vault.create(tipo, slug, data, String(b.cuerpo ?? ''));
    return { id: it.id };
  }],
  ['POST', /^\/api\/items\/([a-z]+)\/([a-z0-9-]+)\/aprobar$/, (req, url, [, tipo, slug]) => {
    vault.setEstado(tipo, slug, 'activo');
    return { ok: true };
  }],
  ['GET', /^\/api\/grafo$/, () => (vault.load(), vault.graph())],
  ['GET', /^\/api\/seguridad$/, () => (vault.load(), scanVault(vault))],
  ['POST', /^\/api\/packs\/([a-z0-9-]+)\/plan$/, async (req, url, [, slug]) => {
    const b = await body(req);
    vault.load();
    return conSeguridad(planificar({ ...ctxPlan(b), packSlug: slug }));
  }],
  ['POST', /^\/api\/packs\/([a-z0-9-]+)\/aplicar$/, async (req, url, [, slug]) => {
    const b = await body(req);
    vault.load();
    const plan = conSeguridad(planificar({ ...ctxPlan(b), packSlug: slug }));
    return aplicar(plan, { estadoDir: ESTADO_DIR, forzar: b.forzar === true });
  }],
  ['GET', /^\/api\/aplicaciones$/, () => cargarEstado(ESTADO_DIR).aplicaciones],
  ['POST', /^\/api\/aplicaciones\/([0-9a-f-]+)\/deshacer$/, (req, url, [, id]) => deshacer(id, { estadoDir: ESTADO_DIR })],
  ['GET', /^\/api\/canal$/, () => ({
    ...canal.conexion(),
    historial: canal.historial(),
    ordenes: Object.fromEntries(Object.entries(ORDENES).map(([k, v]) => [k, v.etiqueta])),
    comando: 'claude --dangerously-load-development-channels server:collie',
    mcpJson: { mcpServers: { collie: { command: 'node', args: [path.join(COLLIE_DIR, 'src', 'mcp.mjs')] } } },
  })],
  ['POST', /^\/api\/canal$/, async (req) => {
    const b = await body(req);
    const o = canal.encolar(String(b.tipo), b.args ?? {}, { perfil: b.perfil || null });
    return { id: o.id, prompt: o.prompt, conectado: canal.conexion().conectado };
  }],
  ['PUT', /^\/api\/config$/, async (req) => {
    const b = await body(req);
    const nueva = { ...config() };
    if ('seguridad' in b) {
      if (typeof b.seguridad !== 'boolean') throw new HttpError(400, 'seguridad: true o false');
      nueva.seguridad = b.seguridad;
    }
    if ('destino' in b || !('seguridad' in b)) {
      if (!['pruebas', 'real'].includes(b.destino)) throw new HttpError(400, 'destino: pruebas o real');
      if (b.destino === 'real' && b.confirmo !== 'ESCRIBIR EN MI EQUIPO') throw new HttpError(400, 'confirmación requerida');
      nueva.destino = b.destino;
    }
    fs.writeFileSync(CONFIG_F, JSON.stringify(nueva, null, 2));
    return { ...config(), raiz: raizDestino() };
  }],
  ['GET', /^\/api\/secretos$/, () => Object.keys(secretos())], // nunca se devuelven los valores
  ['PUT', /^\/api\/secretos$/, async (req) => {
    const b = await body(req);
    if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(String(b.nombre))) throw new HttpError(400, 'nombre de variable no válido');
    const s = secretos();
    if (b.valor) s[b.nombre] = String(b.valor);
    else delete s[b.nombre];
    fs.writeFileSync(SECRETOS_F, JSON.stringify(s, null, 2), { mode: 0o600 });
    return Object.keys(s);
  }],
  // ── Clasificación de skills ──
  ['GET', /^\/api\/categorias$/, () => ({ areas: AREAS })],
  ['PUT', /^\/api\/items\/skill\/([a-z0-9-]+)\/categoria$/, async (req, url, [, slug]) => {
    const b = await body(req);
    vault.load();
    const it = vault.get(`skill/${slug}`);
    if (!it) throw new HttpError(404, 'no existe');
    try {
      categorias.fijar(it.id, b.area ? String(b.area) : null, b.categoria);
    } catch (e) {
      throw new HttpError(400, e.message);
    }
    return categorias.de(it);
  }],
  // ── Plugins de Claude Code ──
  ['GET', /^\/api\/plugins$/, (req, url) => {
    vault.load();
    const c = catalogoPlugins(HOME_PLUGINS, { refrescar: url.searchParams.get('refrescar') === '1' });
    const q = (url.searchParams.get('q') ?? '').toLowerCase().trim();
    const filtro = url.searchParams.get('filtro') ?? '';
    const packs = vault.list({ tipo: 'pack' });
    const enPacks = (id) => packs.filter((p) => p.plugins?.includes(id)).map((p) => ({ slug: p.slug, titulo: p.titulo }));
    let l = c.plugins.map((p) => ({ ...p, local: undefined, revisable: !!p.local, perfiles: enPacks(p.id) }));
    if (filtro === 'mios') l = l.filter((p) => p.descargado || p.activoGlobal || p.perfiles.length);
    if (q) l = l.filter((p) => `${p.nombre} ${p.descripcion} ${p.categoria ?? ''} ${p.marketplace}`.toLowerCase().includes(q));
    return { marketplaces: c.marketplaces, total: c.plugins.length, activosGlobal: c.activosGlobal, plugins: l.slice(0, 300) };
  }],
  ['GET', /^\/api\/plugins\/detalle$/, (req, url) => {
    const id = String(url.searchParams.get('id') ?? '');
    const p = catalogoPlugins(HOME_PLUGINS).plugins.find((x) => x.id === id);
    if (!p) throw new HttpError(404, 'plugin desconocido');
    return { ...p, local: undefined, analisis: analizarPlugin(p) };
  }],
  ['POST', /^\/api\/packs\/([a-z0-9-]+)\/plugins$/, async (req, url, [, slug]) => {
    const b = await body(req);
    vault.load();
    const it = vault.get(`pack/${slug}`);
    if (!it) throw new HttpError(404, 'no existe ese perfil');
    const data = { ...it.data };
    let lista = Array.isArray(data.plugins) ? data.plugins.map(String) : data.plugins ? [String(data.plugins)] : [];
    if (b.id !== undefined) {
      const id = String(b.id);
      if (!ID_PLUGIN.test(id)) throw new HttpError(400, 'id de plugin no válido');
      lista = b.quitar ? lista.filter((x) => x !== id) : [...new Set([...lista, id])];
    }
    if (lista.length) data.plugins = lista;
    else delete data.plugins;
    if (typeof b.aislar === 'boolean') {
      if (b.aislar) delete data.aislar_plugins;
      else data.aislar_plugins = false;
    }
    vault.save('pack', slug, buildNote(data, it.cuerpo ?? ''));
    return { plugins: lista, aislar: data.aislar_plugins !== false };
  }],
  // Borrar un perfil: primero lo retira de donde esté instalado (con copia y deshacer), luego mueve su nota
  // a .collie/papelera. Las piezas que lleva no se tocan.
  ['DELETE', /^\/api\/packs\/([a-z0-9-]+)$/, (req, url, [, slug]) => {
    vault.load();
    if (!vault.get(`pack/${slug}`)) throw new HttpError(404, 'no existe ese perfil');
    const retiradas = [];
    for (const i of instalaciones(ESTADO_DIR).filter((x) => x.pack === slug)) {
      aplicar(planRetirada({ estadoDir: ESTADO_DIR, clave: i.clave }), { estadoDir: ESTADO_DIR });
      retiradas.push(i.raiz);
    }
    const papelera = vault.aPapelera('pack', slug, path.join(ESTADO_DIR, 'papelera'));
    return { ok: true, retiradas, papelera };
  }],
  // Cambiar qué piezas y fuentes lleva un perfil (el selector de «Qué sabrá tu IA»).
  ['PUT', /^\/api\/packs\/([a-z0-9-]+)\/piezas$/, async (req, url, [, slug]) => {
    const b = await body(req);
    vault.load();
    const it = vault.get(`pack/${slug}`);
    if (!it) throw new HttpError(404, 'no existe ese perfil');
    const data = { ...it.data };
    const lista = (v, campo) => {
      if (v === undefined) return null;
      if (!Array.isArray(v) || v.length > 1000) throw new HttpError(400, `${campo} debe ser una lista`);
      return [...new Set(v.map(String))];
    };
    for (const [campo, tipo] of [['skills', 'skill'], ['mcps', 'mcp'], ['metodologias', 'metodologia'], ['conocimiento', 'conocimiento']]) {
      const l = lista(b[campo], campo);
      if (!l) continue;
      const malas = l.filter((s) => !SLUG_RE.test(s) || !vault.get(`${tipo}/${s}`));
      if (malas.length) throw new HttpError(400, `no existe: ${malas.slice(0, 3).map((s) => `${tipo}/${s}`).join(', ')}`);
      data[campo] = l;
    }
    const conectadas = new Set(fuentes.lista().map((f) => f.id));
    for (const campo of ['fuentes', 'acceso_privado']) {
      const l = lista(b[campo], campo);
      if (!l) continue;
      const malas = l.filter((f) => !conectadas.has(f));
      if (malas.length) throw new HttpError(400, `fuente no conectada: ${malas[0]}`);
      data[campo] = l;
    }
    // Acceso privado solo tiene sentido en fuentes que el perfil incluye.
    if (Array.isArray(data.acceso_privado)) data.acceso_privado = data.acceso_privado.filter((f) => (data.fuentes ?? []).includes(f));
    vault.save('pack', slug, buildNote(data, it.cuerpo ?? ''));
    return { ok: true };
  }],
  // ── Lanzador: abrir un perfil en una carpeta con el programa elegido ──
  ['GET', /^\/api\/apps$/, () => ({ entorno: entorno(), apps: appsDisponibles() })],
  ['GET', /^\/api\/carpetas$/, (req, url) => {
    try {
      return listarCarpetas(url.searchParams.get('ruta') || null);
    } catch (e) {
      throw new HttpError(400, e.message);
    }
  }],
  ['GET', /^\/api\/lanzador$/, () => prefsLanzador()],
  ['POST', /^\/api\/packs\/([a-z0-9-]+)\/abrir$/, async (req, url, [, slug]) => {
    const b = await body(req);
    if (!APPS[b.app]) throw new HttpError(400, 'elige con qué programa abrirlo');
    vault.load();
    const pack = vault.get(`pack/${slug}`);
    if (!pack) throw new HttpError(404, 'no existe ese perfil');
    let carpeta = null;
    try {
      if (b.carpeta) {
        carpeta = normalizarCarpeta(b.carpeta);
        if (!aislar() && !fs.existsSync(carpeta)) throw new Error(`no existe la carpeta ${carpeta}`);
      }
    } catch (e) {
      throw new HttpError(400, e.message);
    }
    const home = raizDestino();
    const raiz = carpeta ? resolverCarpeta(carpeta, home, { aislar: aislar() }) : carpetaPerfil(pack, home, { aislar: aislar() });
    // Se conservan las IAs que ya tenía instaladas esa carpeta y se añade la del programa elegido.
    const previas = instalaciones(ESTADO_DIR).find((i) => i.pack === slug && i.alcance === 'perfil' && i.raiz === raiz)?.destinos ?? [];
    const destinos = [...new Set([...previas, APPS[b.app].destino])];
    const plan = conSeguridad(planificar({ ...ctxPlan({ alcance: 'perfil', destinos }), packSlug: slug, carpeta }));
    if (plan.bloqueado) throw new HttpError(409, 'Este perfil tiene piezas bloqueadas por seguridad. Ábrelo en Collie y revísalas antes.');
    const cambios = plan.cambios.filter((c) => c.accion !== 'sin cambios').length;
    const registro = cambios ? aplicar(plan, { estadoDir: ESTADO_DIR }) : null;
    fs.mkdirSync(plan.raiz, { recursive: true });
    // Plugins del perfil que aún no están descargados: se instalan en esa carpeta al abrir (no en modo pruebas,
    // porque Claude los guarda en tu instalación real).
    const cat = catalogoPlugins(HOME_PLUGINS);
    const faltan = (pack.plugins ?? []).filter((id) => cat.plugins.some((p) => p.id === id && !p.descargado));
    const descargar = APPS[b.app].destino === 'claude-code' && !aislar() ? faltan : [];
    let r;
    try {
      r = lanzar(b.app, plan.raiz, { instalarPlugins: descargar, prompt: b.prompt, titulo: pack.titulo, dirGuiones: path.join(ESTADO_DIR, 'lanzar'), simular: process.env.COLLIE_LANZAR === 'simular' });
    } catch (e) {
      throw new HttpError(400, e.message);
    }
    if (b.recordar !== false) {
      const pr = prefsLanzador();
      pr[slug] = { app: b.app, carpeta: carpeta ?? null };
      if (carpeta) pr.recientes = [carpeta, ...(pr.recientes ?? []).filter((x) => x !== carpeta)].slice(0, 8);
      fs.writeFileSync(LANZADOR_F, JSON.stringify(pr, null, 2));
    }
    const notaPlugins = faltan.length && aislar() ? `Plugins sin descargar (${faltan.join(', ')}): en modo pruebas Collie no los descarga.` : null;
    return { carpeta: plan.raiz, cambios, aplicacion: registro?.id ?? null, app: b.app, nombre: APPS[b.app].nombre, nota: [APPS[b.app].nota, notaPlugins].filter(Boolean).join(' ') || null, plugins: descargar, metodo: r.metodo, simulado: process.env.COLLIE_LANZAR === 'simular', programa: r.programa, args: r.args, guion: r.guion };
  }],
  // ── Perfiles e instalaciones ──
  ['GET', /^\/api\/packs\/([a-z0-9-]+)\/perfil$/, (req, url, [, slug]) => {
    vault.load();
    const p = vault.get(`pack/${slug}`);
    if (!p) throw new HttpError(404, 'no existe');
    return { carpeta: carpetaPerfil(p, raizDestino(), { aislar: aislar() }), alcance: p.alcance, instalaciones: instalaciones(ESTADO_DIR).filter((i) => i.pack === slug) };
  }],
  ['GET', /^\/api\/instalaciones$/, () => instalaciones(ESTADO_DIR)],
  ['POST', /^\/api\/instalaciones\/retirar\/plan$/, async (req) => planRetirada({ estadoDir: ESTADO_DIR, clave: String((await body(req)).clave) })],
  ['POST', /^\/api\/instalaciones\/retirar$/, async (req) => aplicar(planRetirada({ estadoDir: ESTADO_DIR, clave: String((await body(req)).clave) }), { estadoDir: ESTADO_DIR })],
  // ── Fuentes externas ──
  ['GET', /^\/api\/fuentes$/, () => fuentes.lista().map((f) => fuentes.resumen(f.id))],
  ['POST', /^\/api\/fuentes$/, async (req) => {
    const b = await body(req);
    const lista = (v) => (Array.isArray(v) ? v : String(v ?? '').split(',')).map((x) => String(x).trim()).filter(Boolean);
    return fuentes.resumen(fuentes.anadir({ id: String(b.id ?? slugify(b.nombre ?? '')), nombre: b.nombre, ruta: String(b.ruta ?? ''), descripcion: b.descripcion, excluir: lista(b.excluir), privadas: lista(b.privadas) }).id);
  }],
  ['PUT', /^\/api\/fuentes\/([a-z0-9-]+)$/, async (req, url, [, id]) => {
    const b = await body(req);
    const lista = (v) => (v === undefined ? undefined : (Array.isArray(v) ? v : String(v).split(',')).map((x) => String(x).trim()).filter(Boolean));
    return fuentes.resumen(fuentes.actualizar(id, { nombre: b.nombre, descripcion: b.descripcion, excluir: lista(b.excluir), privadas: lista(b.privadas) }).id);
  }],
  ['DELETE', /^\/api\/fuentes\/([a-z0-9-]+)$/, (req, url, [, id]) => (fuentes.quitar(id), { ok: true })],
  ['GET', /^\/api\/fuentes\/([a-z0-9-]+)\/notas$/, (req, url, [, id]) => {
    if (!fuentes.get(id)) throw new HttpError(404, 'fuente no encontrada');
    const q = url.searchParams.get('q') ?? '';
    const priv = url.searchParams.get('privadas') === '1';
    const acceso = { fuentes: [id], privado: priv ? [id] : [] };
    const r = q ? fuentes.buscar(q, acceso, 60) : fuentes.visibles(acceso).slice(0, 400);
    return r.map((n) => ({ id: n.id, ruta: n.ruta, carpeta: n.carpeta, titulo: n.titulo, tipoNota: n.tipoNota, tags: n.tags.slice(0, 5), privada: n.privada }));
  }],
  ['GET', /^\/api\/fuentes\/([a-z0-9-]+)\/nota$/, (req, url, [, id]) => {
    const ruta = url.searchParams.get('ruta') ?? '';
    const n = fuentes.leer(`fuente:${id}/${ruta}`, { fuentes: [id], privado: [id] });
    if (!n) throw new HttpError(404, 'nota no encontrada');
    const enlaces = n.enlaces.map((r) => [r, fuentes.resolver(id, r, { fuentes: [id], privado: [id] })]).map(([r, x]) => ({ ref: r, ruta: x?.ruta ?? null, titulo: x?.titulo ?? r }));
    return { ...n, enlaces };
  }],
  // ── Importar lo que ya hay en las IAs ──
  ['GET', /^\/api\/importar$/, () => (vault.load(), detectarImportables(os.homedir(), vault))],
  ['POST', /^\/api\/importar$/, async (req) => {
    const b = await body(req);
    return importar(os.homedir(), vault, { skills: Array.isArray(b.skills) ? b.skills : [], mcps: Array.isArray(b.mcps) ? b.mcps.map(String) : [], copiarSecretos: b.copiarSecretos === true }, guardarSecreto);
  }],
  // ── Triaje de hallazgos ──
  ['POST', /^\/api\/triaje$/, async (req) => {
    const b = await body(req);
    vault.load();
    const it = vault.get(String(b.id));
    if (!it) throw new HttpError(404, 'no existe');
    const extra = extrasSkill(vault, it);
    const r = scanItem(it, extra);
    const reglas = Array.isArray(b.reglas) && b.reglas.length ? b.reglas.map(String) : r.hallazgos.map((h) => h.regla);
    if (!String(b.motivo ?? '').trim()) throw new HttpError(400, 'explica por qué es un falso positivo');
    aceptar(it.id, r.hash, reglas, b.motivo);
    return { ok: true };
  }],
  ['DELETE', /^\/api\/triaje\/([a-z]+)\/([a-z0-9-]+)$/, (req, url, [, t, sl]) => (revocar(`${t}/${sl}`), { ok: true })],
  // ── Conectar otros modelos / clientes MCP ──
  ['GET', /^\/api\/conectar$/, () => {
    vault.load();
    const base = { command: 'node', args: [path.join(COLLIE_DIR, 'src', 'mcp.mjs')] };
    return {
      general: { mcpServers: { collie: base } },
      packs: vault.list({ tipo: 'pack' }).map((p) => ({ slug: p.slug, titulo: p.titulo, config: { mcpServers: { [`collie-${p.slug}`]: { ...base, env: { COLLIE_PERFIL: p.slug } } } } })),
    };
  }],
  ['GET', /^\/api\/destinos$/, () => Object.entries(DESTINOS).map(([id, d]) => ({ id, ...d }))],
];

function hostValido(req) {
  const h = String(req.headers.host ?? '');
  return h === `127.0.0.1:${PORT}` || h === `localhost:${PORT}`;
}

const server = http.createServer(async (req, res) => {
  try {
    if (!hostValido(req)) return send(res, 421, 'host no permitido');
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (!url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET') return send(res, 405, 'método no permitido');
      return serveStatic(req, res, url);
    }
    const origin = req.headers.origin;
    if (origin && origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'origen no permitido' });
    const tok = String(req.headers['x-collie-token'] ?? '');
    if (tok.length !== TOKEN.length || !crypto.timingSafeEqual(Buffer.from(tok), Buffer.from(TOKEN))) return send(res, 401, { error: 'token no válido' });
    for (const [m, re, fn] of rutas) {
      const match = req.method === m && url.pathname.match(re);
      if (match) return send(res, 200, (await fn(req, url, match)) ?? { ok: true });
    }
    send(res, 404, { error: 'ruta desconocida' });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : e instanceof OrdenInvalida ? 400 : 400;
    send(res, status, { error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}/`;
  console.log(`\n  ◆ Collie listo → ${url}\n    bóveda:  ${VAULT_DIR}\n    destino: ${raizDestino()} (${config().destino})\n`);
});

export { server, TOKEN };
