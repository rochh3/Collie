import { renderMarkdown, esc } from './md.js';
import { PALETA, hexDe, svgParcela } from './topo.js';
import { abrirCentro, autoArranque } from './tour.js';
import { LOCALE, cambiarIdioma, crudo, idioma, partes, tr, trServidor, traducirDocumento } from './idioma.js';

// ── Utilidades ─────────────────────────────────────────────────────────────────
const TOKEN = document.querySelector('meta[name="collie-token"]').content;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = (s) => new Raw(s);
const out = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : v === null || v === undefined || v === false ? '' : esc(String(v)));
const h = (str, ...vals) => raw(partes(str).reduce((acc, s, i) => acc + s + (i < vals.length ? out(vals[i]) : ''), ''));

async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(`/api${path}`, { method, headers: { 'x-collie-token': TOKEN, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ? trServidor(data.error) : `Error ${r.status}`);
  return data;
}

const ICONS = {
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  puzzle: '<path d="M10 3.5a2 2 0 1 1 4 0V5h3a1 1 0 0 1 1 1v3h1.5a2 2 0 1 1 0 4H18v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 1 0-4 0V18H6a1 1 0 0 1-1-1v-4h1.5a2 2 0 1 0 0-4H5V6a1 1 0 0 1 1-1h4z"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  sparkles: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0z"/><path d="M12 18v4"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h8M8 11h6"/>',
  package: '<path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
  graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.4 6.4l7.2 1.2M6.7 8.4l2.4 7.2M16.6 10.1l-5.1 6"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V5M9 13v1.5M15 13v1.5M2 13v3M22 13v3"/><circle cx="12" cy="4" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  git: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7M18 10.5c0 4-6 3-11 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  hub: '<circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="m5.5 6.5 4.3 3.7M18.5 6.5l-4.3 3.7M5.5 17.5l4.3-3.7M18.5 17.5l-4.3-3.7"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  check2: '<path d="M4 12l5 5L20 6"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  library: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="m16.5 4.6 3.8-1 3.7 15.5-3.9.9z"/>',
  power: '<path d="M12 2v10"/><path d="M5.6 6.6a9 9 0 1 0 12.8 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
};
const icon = (name) => raw(`<span class="i" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[name] ?? ICONS.sparkles}</svg></span>`);

const TIPOS = {
  skill: { one: 'Skill', many: 'Skills', icon: 'sparkles', help: 'Recetas que la IA lee cuando la tarea lo necesita.' },
  mcp: { one: 'Herramienta', many: 'Herramientas', icon: 'plug', help: 'Conectores MCP: dejan a la IA usar programas y datos (Burp, el navegador, ficheros…).' },
  metodologia: { one: 'Método', many: 'Métodos', icon: 'compass', help: 'Tu forma de trabajar, escrita para que la IA la siga.' },
  conocimiento: { one: 'Nota', many: 'Notas', icon: 'book', help: 'Material de referencia que la IA consulta.' },
  pack: { one: 'Perfil', many: 'Perfiles', icon: 'package', help: 'Perfiles listos para instalar en tus IAs.' },
};
for (const m of Object.values(TIPOS)) for (const k of ['one', 'many', 'help']) m[k] = tr(m[k]);
const itemIcon = (it) => (it.icono && ICONS[it.icono] ? it.icono : TIPOS[it.tipo]?.icon);
const tile = (it) => h`<span class="ico-tile" data-tipo="${it.tipo}">${icon(itemIcon(it))}</span>`;
const RIESGO = { ok: 'Seguro', bajo: 'Bajo', medio: 'Revisar', alto: 'Riesgo alto' };
for (const k in RIESGO) RIESGO[k] = tr(RIESGO[k]);
// La revisión de seguridad es opcional (Ajustes): desactivada, no se muestra nada de riesgo.
const seg = () => !!ESTADO?.config?.seguridad;
const riskChip = (n) => (n && seg() ? h`<span class="tag risk risk-${n}"><span class="dot"></span>${RIESGO[n]}</span>` : '');
const draftChip = (it) => (it.estado === 'borrador' ? h`<span class="tag draft">${icon('edit')}borrador</span>` : '');
const fecha = (iso) => (iso ? new Date(iso).toLocaleString(LOCALE, { dateStyle: 'short', timeStyle: 'short' }) : '');

function toast(msg, kind = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = out(h`${icon(kind === 'ok' ? 'check' : 'alert')}<span>${tr(msg)}</span>`);
  $('#toasts').append(el);
  setTimeout(() => el.remove(), 4200);
}

function confirmar({ titulo, texto, ok = 'Confirmar', peligro = false, cuerpo = '' }) {
  const d = $('#confirm');
  d.innerHTML = out(h`<form method="dialog"><h3>${tr(titulo)}</h3><p>${tr(texto)}</p>${raw(cuerpo)}<div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn ghost" value="no">Cancelar</button><button class="btn ${peligro ? 'danger' : 'primary'}" value="si">${tr(ok)}</button></div></form>`);
  d.showModal();
  return new Promise((res) => d.addEventListener('close', () => res(d.returnValue === 'si' ? d : null), { once: true }));
}

// ── Estado global ligero ───────────────────────────────────────────────────────
let ESTADO = null;
async function cargarEstado() {
  ESTADO = await api('/estado');
  pintarNav();
  pintarTop();
  return ESTADO;
}

function pintarNav() {
  const c = ESTADO?.porTipo ?? {};
  const ruta = location.hash || '#/';
  const enPerfiles = ruta === '#/' || ruta === '' || ruta.startsWith('#/pack') || ruta === '#/nueva/pack';
  const enBiblio = !enPerfiles && /^#\/(biblioteca|item|fuente|nueva|plugins)/.test(ruta);
  // Las zonas principales van numeradas, como el índice de un cuaderno; las herramientas, sin número.
  const link = (href, n, label, on, count) =>
    h`<a href="${href}" ${raw(on ? 'aria-current="page"' : '')}><span class="n">${n}</span><span>${label}</span>${count ? h`<span class="count">${count}</span>` : ''}</a>`;
  const total = (c.skill ?? 0) + (c.mcp ?? 0) + (c.metodologia ?? 0) + (c.conocimiento ?? 0);
  $('#nav').innerHTML = out([
    link('#/', '01', tr('Mis perfiles'), enPerfiles),
    link('#/biblioteca/skill', '02', tr('Biblioteca'), enBiblio, total),
    link('#/ajustes', '03', tr('Ajustes'), ruta.startsWith('#/ajustes')),
    h`<div class="sep">Herramientas</div>`,
    link('#/importar', '', tr('Importar'), ruta.startsWith('#/importar')),
    seg() ? link('#/seguridad', '', tr('Seguridad'), ruta.startsWith('#/seguridad'), ESTADO?.riesgo?.alto) : '',
  ]);
  $('#side-foot').innerHTML = '';
}

function pintarTop() {
  if (!ESTADO) return;
  const dest = ESTADO.config.destino === 'real' ? tr('Escribe en tu equipo') : tr('Modo pruebas');
  $('#top-right').innerHTML = out(h`
    <button class="btn sm ghost" data-action="idioma" lang="${idioma === 'en' ? 'es' : 'en'}" title="${idioma === 'en' ? 'Cambiar a español' : 'Switch to English'}" aria-label="${idioma === 'en' ? 'Cambiar a español' : 'Switch to English'}">${icon('globe')}${idioma === 'en' ? 'ES' : 'EN'}</button>
    <button class="btn sm tour-launch" data-action="tutorial" title="Tutorial interactivo (tecla ?)">${icon('compass')}Tutorial</button>
    <a href="#/ajustes" data-tour="modo-chip" class="status ${ESTADO.config.destino === 'real' ? 'half' : ''}" title="${ESTADO.raiz}">${icon(ESTADO.config.destino === 'real' ? 'alert' : 'lock')}${dest}</a>`);
}

// ── Vistas ─────────────────────────────────────────────────────────────────────
// Lo que lleva un pack, dicho en una línea.
function resumenPack(p, fmap = new Map()) {
  const n = (l, uno, muchos) => (l.length ? `${l.length} ${tr(l.length === 1 ? uno : muchos)}` : null);
  return [
    n(p.componentes.skill, 'skill', 'skills'),
    n(p.componentes.mcp, 'herramienta', 'herramientas'),
    n(p.componentes.metodologia, 'método', 'métodos'),
    n(p.componentes.conocimiento, 'nota', 'notas'),
    n(p.plugins ?? [], 'plugin', 'plugins'),
    ...p.fuentes.map((f) => fmap.get(f)?.nombre ?? f.charAt(0).toUpperCase() + f.slice(1)),
  ].filter(Boolean);
}
const comandoAbrir = (raiz) => `cd ${raiz.includes(' ') ? JSON.stringify(raiz) : raiz} && claude`;
const instalacionDe = (st, slug) => st.instalaciones.find((i) => i.pack === slug && i.alcance === 'perfil') ?? st.instalaciones.find((i) => i.pack === slug);

// ── Lanzador: «▶ Abrir» = preparar el perfil en la carpeta elegida + abrir el programa ──
const NOMBRE_APP = { 'claude-terminal': 'Claude Code', 'vscode-claude': 'VS Code + Claude', cursor: 'Cursor', 'codex-terminal': 'Codex', 'gemini-terminal': 'Gemini CLI' };
const corta = (r) => (ESTADO?.home && r?.startsWith(ESTADO.home) ? '~' + r.slice(ESTADO.home.length) : r);
let APPS_CACHE = null;

async function lanzarPerfil(slug, { app, carpeta, prompt, recordar = true }) {
  const t = toast(tr`Abriendo ${NOMBRE_APP[app] ?? app}…`);
  const r = await api(`/packs/${slug}/abrir`, { method: 'POST', body: { app, carpeta: carpeta || null, prompt: prompt || '', recordar } });
  toast(tr`${r.cambios ? tr`Perfil preparado (${r.cambios} ficheros) · ` : ''}${r.nombre} abierto en ${corta(r.carpeta)}${r.simulado ? tr(' (simulado)') : ''}`);
  if (r.nota) toast(trServidor(r.nota));
  cargarEstado();
  return r;
}

async function abrirLanzador(slug, { directo = false } = {}) {
  const [prefs, packs] = await Promise.all([api('/lanzador'), api('/items?tipo=pack')]);
  const p = packs.find((x) => x.slug === slug);
  const pref = prefs[slug];
  if (directo && pref?.app) return lanzarPerfil(slug, pref);
  const [apps, perfil] = await Promise.all([APPS_CACHE ?? api('/apps'), api(`/packs/${slug}/perfil`)]);
  APPS_CACHE = apps;
  const disp = apps.apps.filter((a) => a.disponible);
  const appSel = pref?.app && disp.some((a) => a.id === pref.app) ? pref.app : (disp[0]?.id ?? '');
  const d = $('#lanzador');
  d.innerHTML = out(h`<form method="dialog" class="stack" id="lz">
    <div class="lz-h">${tile(p)}<div><small>Abrir perfil</small><h2>${p.titulo}</h2></div></div>
    <section class="lz-sec">
      <b>1 · ¿Dónde vas a trabajar?</b>
      <label class="toggle"><input type="radio" name="donde" value="perfil" ${raw(pref?.carpeta ? '' : 'checked')}><div><div class="t">En la carpeta del perfil</div><div class="s mono">${corta(perfil.carpeta)}</div></div></label>
      <label class="toggle"><input type="radio" name="donde" value="otra" ${raw(pref?.carpeta ? 'checked' : '')}><div><div class="t">En otra carpeta</div><div class="s">Por ejemplo, la de un programa de bug bounty o un proyecto. Collie le añade el perfil.</div></div></label>
      <div id="lz-otra" ${raw(pref?.carpeta ? '' : 'hidden')}>
        <div class="row"><input class="input mono" id="lz-ruta" placeholder="~/bugbounty/objetivo" value="${pref?.carpeta ?? ''}" style="flex:1" autocomplete="off"></div>
        ${prefs.recientes?.length ? h`<div class="row lz-rec">${prefs.recientes.map((r) => h`<button type="button" class="chip" data-ruta="${r}">${icon('folder')}${corta(r)}</button>`)}</div>` : ''}
        <div class="lz-exp" id="lz-exp"></div>
      </div>
    </section>
    <section class="lz-sec">
      <b>2 · ¿Con qué?</b>
      <div class="lz-apps">${apps.apps.map((a) => h`<label class="lz-app ${a.disponible ? '' : 'off'}" title="${trServidor(a.motivo) ?? ''}"><input type="radio" name="app" value="${a.id}" ${raw(a.id === appSel ? 'checked' : '')} ${raw(a.disponible ? '' : 'disabled')}>${icon(a.icono)}<b>${a.nombre}</b><small>${a.disponible ? trServidor(a.sub) : tr('no instalado')}</small></label>`)}</div>
    </section>
    <details class="avanzado" id="lz-pdet"><summary>Empezar con una petición (opcional)</summary>
      <textarea class="input" id="lz-prompt" placeholder="Lee el scope de este programa y propón por dónde empezar"></textarea>
      <small class="faint">Se envía al abrir. Solo en programas de terminal.</small>
    </details>
    <label class="row faint" style="font-size:13px"><input type="checkbox" id="lz-recordar" checked> Recordarlo: la próxima vez «▶ Abrir» lo hace en un clic</label>
    ${ESTADO?.config.destino !== 'real' ? h`<div class="alert alert-info">${icon('lock')}<div>Modo pruebas: se usará una copia de la carpeta dentro de la zona de pruebas de Collie. Para tus carpetas reales: Ajustes → «Mi equipo».</div></div>` : ''}
    <div class="row"><span class="spacer"></span><button class="btn" value="no" type="submit">Cancelar</button><button class="btn primary lg" type="button" id="lz-go" ${raw(disp.length ? '' : 'disabled')}>${icon('play')}Abrir</button></div>
  </form>`);
  d.showModal();
  const f = $('#lz', d);
  const explorar = async (ruta) => {
    try {
      const r = await api(`/carpetas${ruta ? `?ruta=${encodeURIComponent(ruta)}` : ''}`);
      $('#lz-ruta', d).value = r.ruta;
      $('#lz-exp', d).innerHTML = out(h`
        <div class="lz-exp-h">${r.padre ? h`<button type="button" class="btn sm ghost" data-ruta-exp="${r.padre}">${icon('up')}</button>` : ''}<span class="mono">${corta(r.ruta)}</span>
          <span class="spacer"></span>${r.raices.filter((x) => x !== r.ruta).map((x) => h`<button type="button" class="btn sm ghost" data-ruta-exp="${x}">${corta(x) || x}</button>`)}</div>
        <div class="lz-exp-l">${r.carpetas.length ? r.carpetas.map((c) => h`<button type="button" data-ruta-exp="${r.ruta.replace(/\/$/, '')}/${c}">${icon('folder')}${c}</button>`) : h`<span class="faint" style="padding:8px">Sin subcarpetas</span>`}</div>`);
    } catch (e) {
      toast(e.message, 'bad');
    }
  };
  f.addEventListener('change', (ev) => {
    if (ev.target.name === 'donde') {
      const otra = ev.target.value === 'otra';
      $('#lz-otra', d).hidden = !otra;
      if (otra && !$('#lz-exp', d).innerHTML) explorar($('#lz-ruta', d).value.trim() || null);
    }
    if (ev.target.name === 'app') {
      const a = apps.apps.find((x) => x.id === ev.target.value);
      $('#lz-pdet', d).hidden = a.tipo !== 'terminal';
    }
  });
  f.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ruta-exp],[data-ruta]');
    if (b) explorar(b.dataset.rutaExp ?? b.dataset.ruta);
  });
  if (pref?.carpeta) explorar(pref.carpeta);
  $('#lz-go', d).addEventListener('click', async () => {
    const app = f.app.value;
    const otra = f.donde.value === 'otra';
    const carpeta = otra ? $('#lz-ruta', d).value.trim() : null;
    if (otra && !carpeta) return toast('Elige una carpeta', 'bad');
    $('#lz-go', d).disabled = true;
    try {
      await lanzarPerfil(slug, { app, carpeta, prompt: $('#lz-prompt', d).value.trim(), recordar: $('#lz-recordar', d).checked });
      d.close();
      if (location.hash === '#/' || location.hash === '' || location.hash.startsWith('#/pack/')) route(true);
    } catch (e) {
      toast(e.message, 'bad');
      $('#lz-go', d).disabled = false;
    }
  });
}

function perfilCard(p, st, fmap, i) {
  const inst = instalacionDe(st, p.slug);
  const hex = hexDe(p);
  const n = (l, uno, muchos) => h`<span><b>${l.length}</b> ${tr(l.length === 1 ? uno : muchos)}</span>`;
  const pref = PREFS?.[p.slug];
  return h`<article class="perfil" data-slug="${p.slug}" style="--pc:${hex}">
    ${raw(svgParcela(p.slug, hex))}
    <div class="perfil-c">
      <div class="perfil-k"><span class="num">Nº ${String(i + 1).padStart(2, '0')}</span><span aria-hidden="true">·</span><span>${p.alcance === 'global' ? 'global' : tr('perfil aislado')}</span>${inst ? h`<span class="en-uso"><span class="dot" aria-hidden="true"></span>en uso</span>` : ''}</div>
      <a class="perfil-h" href="#/pack/${p.slug}"><b>${p.titulo}</b><p>${p.descripcion}</p></a>
      <div class="perfil-res">${n(p.componentes.skill, 'skill', 'skills')}${n(p.componentes.mcp, 'herramienta', 'herram.')}${n(p.componentes.metodologia, 'método', 'métodos')}${n(p.componentes.conocimiento, 'nota', 'notas')}</div>
      <div class="perfil-donde mono">${pref?.carpeta ? corta(pref.carpeta) : p.alcance === 'global' ? tr('configuración global') : tr('carpeta del perfil')}${pref?.app ? ` · ${NOMBRE_APP[pref.app]}` : ''}${p.fuentes.length ? ` · ${p.fuentes.map((f) => fmap.get(f)?.nombre ?? f).join(', ')}` : ''}</div>
      <div class="perfil-f">
        ${inst
          ? h`<button class="btn perfil-go" data-action="abrir-perfil" data-slug="${p.slug}">${icon('play')}Abrir</button>`
          : h`<button class="btn perfil-go linea" data-action="abrir-perfil" data-slug="${p.slug}">Preparar y abrir</button>`}
        <span class="spacer"></span>
        <button class="btn icono" data-action="config-lanzador" data-slug="${p.slug}" title="Elegir carpeta y programa" aria-label="Elegir carpeta y programa">${icon('settings')}</button>
      </div>
    </div>
  </article>`;
}

let PREFS = {};
async function viewHome() {
  const [st, packs, prefs] = await Promise.all([cargarEstado(), api('/items?tipo=pack'), api('/lanzador')]);
  PREFS = prefs;
  const fmap = new Map();
  const perfiles = packs.filter((p) => !p.tags.includes('demo')).sort((a, b) => !!instalacionDe(st, b.slug) - !!instalacionDe(st, a.slug));
  return {
    html: h`
    <section class="hero"><div>
      <div class="hero-k">${new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <h1>¿En qué vas a trabajar <em>hoy</em>?</h1>
      <p>Cada perfil prepara a tu IA para una tarea. Lo que hay en uno no aparece en los demás.</p>
    </div></section>

    ${st.borradores.length ? h`<a class="aviso" href="#/item/${st.borradores[0].id}">${icon('edit')}<span class="aviso-t">Claude te ha propuesto <b>${st.borradores.length} pieza(s) nueva(s)</b>. Revísalas para usarlas.</span>${icon('arrow')}</a>` : ''}
    ${seg() && st.riesgo.alto ? h`<a class="aviso bad" href="#/seguridad">${icon('alert')}<span class="aviso-t"><b>${st.riesgo.alto} pieza(s) con riesgo alto</b> bloqueadas hasta que las revises.</span>${icon('arrow')}</a>` : ''}

    <div class="perfiles" data-tour="perfiles">
      ${perfiles.map((p, i) => perfilCard(p, st, fmap, i))}
    </div>
    <a class="perfil-nuevo" href="#/nueva/pack" data-tour="nuevo-perfil"><span class="mas" aria-hidden="true">${icon('plus')}</span><b>Crear perfil</b><span class="faint">Elige su color; su parcela se dibuja sola.</span><span class="muestras" aria-hidden="true">${Object.values(PALETA).map((c) => raw(`<i style="background:${c.hex}"></i>`))}</span></a>

    <details class="como">
      <summary>${icon('compass')}¿Cómo funciona?</summary>
      <ol class="como-pasos">
        <li><b>Elige un perfil</b> (o crea uno) con las skills, herramientas y notas de esa tarea.</li>
        <li>Collie lo <b>prepara</b> en la carpeta donde vas a trabajar (la suya, p. ej. <span class="mono">~/perfiles-ia/pentesting</span>, u otra que elijas).</li>
        <li><b>Pulsa ▶ Abrir.</b> Eliges carpeta y programa (terminal, VS Code…) y se abre ya preparado. La IA solo verá ese perfil.</li>
      </ol>
      <p class="faint">¿Otra tarea a la vez? Otra terminal con otro perfil. Pulsa <b>Tutorial</b> arriba para una visita guiada.</p>
    </details>`,
  };
}

function packCard(p) {
  const n = Object.values(p.componentes).reduce((a, l) => a + l.length, 0);
  return h`<a class="card" data-tipo="pack" href="#/pack/${p.slug}">
    <div class="card-h">${tile(p)}<div><div class="card-k">Pack · ${n} piezas</div><div class="card-t">${p.titulo}</div></div><span class="spacer"></span>${riskChip(p.riesgo === 'ok' ? null : p.riesgo)}</div>
    <p>${p.descripcion}</p>
    <div class="card-f">${Object.entries(p.componentes).filter(([, l]) => l.length).map(([t, l]) => h`<span class="chip" data-tipo="${t}">${icon(TIPOS[t].icon)}${l.length}</span>`)}</div>
  </a>`;
}

function itemCard(it) {
  return h`<a class="card" data-tipo="${it.tipo}" href="#/item/${it.id}">
    <div class="card-h">${tile(it)}<div style="min-width:0"><div class="card-k">${TIPOS[it.tipo].one}${it.transporte ? ` · ${it.transporte === 'stdio' ? tr('local') : tr('remoto')}` : ''}</div><div class="card-t">${it.titulo}</div></div></div>
    <p>${it.descripcion}</p>
    ${it.estado === 'borrador' || it.riesgo !== 'ok' ? h`<div class="card-f">${draftChip(it)}${riskChip(it.riesgo === 'ok' ? null : it.riesgo)}</div>` : ''}
  </a>`;
}

// Pestañas comunes de la Biblioteca: piezas y fuentes externas.
function tabsBiblioteca(activa) {
  const c = ESTADO?.porTipo ?? {};
  const tabs = [
    ...Object.entries(TIPOS).filter(([t]) => t !== 'pack').map(([t, m]) => [t, `#/biblioteca/${t}`, m.icon, m.many, c[t]]),
    ['plugins', '#/plugins', 'puzzle', 'Plugins'],
    ['fuentes', '#/fuentes', 'library', tr('Tu Obsidian'), ESTADO?.fuentes],
  ];
  return h`<div class="seg tabs" data-tour="tabs">${tabs.map(([id, href, ic, label, n]) => h`<button data-tipo="${TIPOS[id] ? id : ''}" aria-pressed="${id === activa}" data-action="ir" data-href="${href}">${icon(ic)}${label}${n ? h`<small>${n}</small>` : ''}</button>`)}</div>`;
}

// Preferencias de esta persona en este navegador (comodidad: si no hay almacenamiento, se usa el valor por defecto).
const pref = (k, def) => {
  try {
    return localStorage.getItem(`collie-${k}`) ?? def;
  } catch {
    return def;
  }
};
const guardarPref = (k, v) => {
  try {
    localStorage.setItem(`collie-${k}`, v);
  } catch {}
};
let AREAS_CACHE = null;

// Perfiles que usan cada pieza (id → [{titulo, hex}]), para pintar sus puntos de color en la Biblioteca.
let EN_PERFILES = new Map();
function calcularEnPerfiles(packs) {
  EN_PERFILES = new Map();
  for (const p of packs.filter((x) => !x.tags.includes('demo'))) {
    for (const [t, l] of Object.entries(p.componentes)) for (const slug of l) {
      const id = `${t}/${slug}`;
      if (!EN_PERFILES.has(id)) EN_PERFILES.set(id, []);
      EN_PERFILES.get(id).push({ titulo: p.titulo, hex: hexDe(p) });
    }
  }
}
const puntosPerfiles = (id) => {
  const l = EN_PERFILES.get(id) ?? [];
  return l.length ? h`<span class="puntos" title="En ${l.map((x) => x.titulo).join(', ')}">${l.map((x) => raw(`<i style="background:${x.hex}"></i>`))}<span class="sr">En ${l.map((x) => x.titulo).join(', ')}</span></span>` : '';
};

function filaItem(it) {
  const slug = /^[a-z0-9-]+$/.test(it.titulo);
  return h`<a class="fila" href="#/item/${it.id}" data-tipo="${it.tipo}">
    <span class="fila-t ${slug ? 'mono' : ''}">${it.titulo}</span><span class="fila-d">${it.descripcion}</span>
    <span class="fila-f">${it.estado === 'borrador' ? h`<span class="borrador">borrador</span>` : ''}${riskChip(it.riesgo === 'ok' ? null : it.riesgo)}${puntosPerfiles(it.id)}</span>
  </a>`;
}

// Subgrupos en el orden del flujo de trabajo; los que ponga el usuario van después, por orden alfabético.
const ORDEN_SUB = ['Metodología', 'Reconocimiento', 'Vulnerabilidades web', 'Red team e infraestructura', 'Móvil', 'Web3', 'Informes y triaje'];
// Agrupa skills por categoría › subgrupo, en el orden de las categorías.
function agrupar(items, areas) {
  const out = [];
  for (const a of areas) {
    const del = items.filter((x) => (x.clase?.area ?? 'otras') === a.id);
    if (!del.length) continue;
    const cats = new Map();
    for (const x of del) {
      const c = x.clase?.categoria ?? '';
      if (!cats.has(c)) cats.set(c, []);
      cats.get(c).push(x);
    }
    const pos = (c) => (c === '' ? -1 : ORDEN_SUB.includes(c) ? ORDEN_SUB.indexOf(c) : 99);
    out.push({ area: a, total: del.length, cats: [...cats].sort(([a1], [b1]) => pos(a1) - pos(b1) || a1.localeCompare(b1, idioma)) });
  }
  return out;
}

// ── Selector de piezas de un perfil ───────────────────────────────────────────
// Pestañas por tipo; dentro, las skills agrupadas por categoría › subgrupo (las demás en una lista).
// Buscador, filtro por etiquetas y «Solo las elegidas». Los checkboxes se llaman pk-<tipo>, pk-fuente y pk-priv.
const TIPOS_SEL = [['skill', 'skills'], ['mcp', 'mcps'], ['metodologia', 'metodologias'], ['conocimiento', 'conocimiento']];

function selectorPiezas({ all, areas, fuentesL, sel = {}, excluir = null }) {
  calcularEnPerfiles(all.filter((x) => x.tipo === 'pack' && x.id !== excluir));
  const elegido = (t, slug) => (sel[t] ?? []).includes(slug);
  const fila = (t, x) => h`<label class="sel-fila" data-texto="${`${x.titulo} ${x.slug} ${x.descripcion} ${x.tags.join(' ')}`.toLowerCase()}" data-tags="${x.tags.join(' ')}">
      <input type="checkbox" name="pk-${t}" value="${x.slug}" ${raw(elegido(t, x.slug) ? 'checked' : '')}>
      <span class="sel-t ${/^[a-z0-9-]+$/.test(x.titulo) ? 'mono' : ''}">${x.titulo}</span><span class="sel-d">${x.descripcion}</span>${puntosPerfiles(x.id)}
    </label>`;
  const todo = (nombre) => h`<input type="checkbox" class="sel-todo" aria-label="Elegir todo ${nombre}">`;
  const grupo = (nombre, filas, sub = '') => h`<div class="sel-g" data-grupo>
      <div class="sel-gh">${todo(nombre)}<b>${nombre}</b><span class="sel-n"></span></div>${sub}${filas}</div>`;
  const panel = (t) => {
    const its = all.filter((x) => x.tipo === t);
    if (!its.length) return h`<p class="faint">No hay ${TIPOS[t].many.toLowerCase()} en la biblioteca.</p>`;
    if (t !== 'skill' || its.length <= 12) return h`<div class="sel-g" data-grupo data-plano>${its.map((x) => fila(t, x))}</div>`;
    return agrupar(its, areas).map((g) => {
      const conElegidas = g.cats.some(([, l]) => l.some((x) => elegido(t, x.slug)));
      return h`<details class="sel-area" data-grupo ${raw(conElegidas ? 'open' : '')}>
        <summary>${todo(tr(g.area.nombre))}<b>${tr(g.area.nombre)}</b><span class="sel-n"></span></summary>
        ${g.cats.map(([c, l]) => (c && g.cats.length > 1 ? grupo(tr(c), l.map((x) => fila(t, x))) : h`<div class="sel-g" data-grupo data-plano>${l.map((x) => fila(t, x))}</div>`))}
      </details>`;
    });
  };
  const etiquetas = (t) => {
    const n = new Map();
    for (const x of all.filter((y) => y.tipo === t)) for (const g of x.tags) n.set(g, (n.get(g) ?? 0) + 1);
    const l = [...n].filter(([g, k]) => g !== 'importado' && k > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], idioma)).slice(0, 14);
    return l.length ? h`<div class="sel-tags" role="group" aria-label="Filtrar por etiqueta">${l.map(([g, k]) => h`<button type="button" class="sel-tag" data-tag="${g}" aria-pressed="false">#${g} <small>${k}</small></button>`)}</div>` : '';
  };
  const fuentesP = fuentesL.length
    ? h`<div class="sel-g" data-grupo data-plano>${fuentesL.map((f) => h`<label class="sel-fila" data-texto="${f.nombre.toLowerCase()}" data-tags="">
        <input type="checkbox" name="pk-fuente" value="${f.id}" ${raw((sel.fuentes ?? []).includes(f.id) ? 'checked' : '')}>
        <span class="sel-t">${f.nombre}</span><span class="sel-d">${f.total} notas, en solo lectura</span>
        ${f.privadas.length ? h`<span class="sel-priv"><input type="checkbox" name="pk-priv" value="${f.id}" aria-label="Incluir también las carpetas privadas de ${f.nombre}" ${raw((sel.privado ?? []).includes(f.id) ? 'checked' : '')}>${icon('lock')}también las privadas</span>` : ''}
      </label>`)}</div>`
    : h`<p class="faint">Ninguna conectada. <a class="enlace" href="#/fuentes">Conectar tu Obsidian</a></p>`;
  const pest = [...TIPOS_SEL.map(([t]) => [t, TIPOS[t].many]), ['fuente', tr('Fuentes')]];
  return h`<div class="sel">
    <div class="sel-top">
      <label class="buscar sel-buscar">${icon('search')}<input type="search" class="sel-q" placeholder="Buscar por nombre, descripción o etiqueta…" autocomplete="off"></label>
      <label class="sel-solo"><input type="checkbox" class="sel-solo-c"> Solo las elegidas</label>
      <span class="sel-total"></span>
    </div>
    <div class="seg tabs sel-tabs" role="tablist">${pest.map(([t, n], i) => h`<button type="button" role="tab" data-pest="${t}" aria-pressed="${i === 0}">${n} <small data-cuenta="${t}"></small></button>`)}</div>
    ${pest.map(([t], i) => h`<div class="sel-pane" data-pane="${t}" ${raw(i ? 'hidden' : '')}>${t === 'fuente' ? fuentesP : h`${etiquetas(t)}${panel(t)}`}<p class="faint sel-vacio" hidden>Nada coincide.</p></div>`)}
  </div>`;
}

function montarSelector(raiz) {
  const sel = $('.sel', raiz);
  if (!sel) return;
  const q = $('.sel-q', sel);
  const solo = $('.sel-solo-c', sel);
  const filas = (c) => $$('.sel-fila', c);
  const marca = (f) => f.querySelector('input[name^="pk-"]:not([name="pk-priv"])');
  const tagsActivas = (pane) => $$('.sel-tag[aria-pressed="true"]', pane).map((b) => b.dataset.tag);
  const contar = () => {
    let total = 0;
    for (const pane of $$('.sel-pane', sel)) {
      const n = filas(pane).filter((f) => marca(f).checked).length;
      total += n;
      $(`[data-cuenta="${pane.dataset.pane}"]`, sel).textContent = `${n}/${filas(pane).length}`;
    }
    $('.sel-total', sel).textContent = `${total} ${total === 1 ? tr('elegida') : tr('elegidas')}`;
    for (const g of $$('[data-grupo]', sel)) {
      const fs_ = filas(g).filter((f) => !f.hidden);
      const n = fs_.filter((f) => marca(f).checked).length;
      const t = g.querySelector(':scope > .sel-gh .sel-todo, :scope > summary .sel-todo');
      if (t) {
        t.checked = fs_.length > 0 && n === fs_.length;
        t.indeterminate = n > 0 && n < fs_.length;
      }
      const etq = g.querySelector(':scope > .sel-gh .sel-n, :scope > summary .sel-n');
      if (etq) etq.textContent = n ? tr`${n} de ${filas(g).length}` : `${filas(g).length}`;
    }
    for (const f of $$('.sel-priv input', sel)) f.disabled = !marca(f.closest('.sel-fila')).checked;
  };
  const filtrar = () => {
    const txt = q.value.trim().toLowerCase();
    for (const pane of $$('.sel-pane', sel)) {
      const tags = tagsActivas(pane);
      let visibles = 0;
      for (const f of filas(pane)) {
        const ok = (!txt || f.dataset.texto.includes(txt)) && (!tags.length || tags.every((t) => f.dataset.tags.split(' ').includes(t))) && (!solo.checked || marca(f).checked);
        f.hidden = !ok;
        visibles += ok;
      }
      for (const g of $$('[data-grupo]', pane)) g.hidden = !filas(g).some((f) => !f.hidden);
      // Al buscar o filtrar se abren las categorías con resultados.
      if (txt || tags.length || solo.checked) for (const d of $$('details.sel-area', pane)) d.open = !d.hidden;
      $('.sel-vacio', pane).hidden = visibles > 0 || !filas(pane).length;
    }
    contar();
  };
  sel.addEventListener('click', (ev) => {
    const p = ev.target.closest('[data-pest]');
    if (p) {
      for (const b of $$('[data-pest]', sel)) b.setAttribute('aria-pressed', String(b === p));
      for (const pane of $$('.sel-pane', sel)) pane.hidden = pane.dataset.pane !== p.dataset.pest;
      return;
    }
    const tg = ev.target.closest('.sel-tag');
    if (tg) {
      tg.setAttribute('aria-pressed', String(tg.getAttribute('aria-pressed') !== 'true'));
      filtrar();
    }
  });
  sel.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.classList.contains('sel-todo')) {
      const g = t.closest('[data-grupo]');
      for (const f of filas(g).filter((x) => !x.hidden)) marca(f).checked = t.checked;
    }
    if (t === solo) return filtrar();
    contar();
  });
  // Un clic en la casilla de «todo» de una categoría no debe abrirla ni cerrarla.
  for (const c of $$('summary .sel-todo', sel)) c.addEventListener('click', (ev) => ev.stopPropagation());
  q.addEventListener('input', filtrar);
  filtrar();
}

const leerSelector = (fd) => ({
  skills: fd.getAll('pk-skill'),
  mcps: fd.getAll('pk-mcp'),
  metodologias: fd.getAll('pk-metodologia'),
  conocimiento: fd.getAll('pk-conocimiento'),
  fuentes: fd.getAll('pk-fuente'),
  acceso_privado: fd.getAll('pk-priv'),
});

async function viewPiezas([slug]) {
  const [all, cats, fuentesL] = await Promise.all([api('/items'), AREAS_CACHE ?? api('/categorias'), api('/fuentes')]);
  AREAS_CACHE = cats;
  const p = all.find((x) => x.id === `pack/${slug}`);
  if (!p) return { html: h`<div class="panel empty">No existe ese perfil.</div>` };
  const sel = { ...p.componentes, fuentes: p.fuentes, privado: p.accesoPrivado };
  return {
    html: h`
    <a class="volver" href="#/pack/${slug}">${icon('arrow')}${p.titulo}</a>
    <section class="hero"><div><h1>Qué sabrá tu IA</h1><p>Elige lo que lleva <b>${p.titulo}</b>. Los puntos de color indican en qué otros perfiles está ya cada pieza.</p></div></section>
    <form id="piezas">
      ${selectorPiezas({ all, areas: cats.areas, fuentesL, sel, excluir: p.id })}
      <div class="sel-barra"><span class="faint">Los cambios se aplican la próxima vez que abras o prepares el perfil.</span><span class="spacer"></span><a class="btn ghost" href="#/pack/${slug}">Cancelar</a><button class="btn primary">${icon('check')}Guardar</button></div>
    </form>`,
    mount() {
      const f = $('#piezas');
      montarSelector(f);
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await api(`/packs/${slug}/piezas`, { method: 'PUT', body: leerSelector(new FormData(f)) });
          const S = PACK_STATE.get(slug);
          if (S) S.plan = null;
          toast('Guardado');
          location.hash = `#/pack/${slug}`;
        } catch (e) {
          toast(e.message, 'bad');
        }
      });
    },
  };
}

async function viewLibrary([tipo = 'skill']) {
  if (!TIPOS[tipo]) tipo = 'skill';
  const qs = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const q = qs.get('q') ?? '';
  const areaSel = qs.get('area') ?? '';
  const [items, cat, packsL] = await Promise.all([api(`/items?tipo=${tipo}${q ? `&q=${encodeURIComponent(q)}` : ''}`), AREAS_CACHE ?? api('/categorias'), api('/items?tipo=pack')]);
  AREAS_CACHE = cat;
  calcularEnPerfiles(packsL);
  const agrupado = tipo === 'skill';
  const vista = pref(`vista-${tipo}`, agrupado ? 'lista' : 'tarjetas');
  const url = (cambios) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(areaSel ? { area: areaSel } : {}), ...cambios });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `#/biblioteca/${tipo}${p.size ? `?${p}` : ''}`;
  };
  const pintar = (l) => (vista === 'lista' ? h`<div class="filas">${l.map(filaItem)}</div>` : h`<div class="grid">${l.map(itemCard)}</div>`);
  let cuerpo;
  if (!items.length) cuerpo = h`<div class="panel empty">${q ? tr('Nada coincide con la búsqueda.') : raw(out(h`Nada por aquí todavía. <a class="enlace" href="#/nueva/${tipo}">Crea la primera</a> o impórtala de tus IAs.`))}</div>`;
  else if (!agrupado) cuerpo = pintar(items);
  else {
    const grupos = agrupar(items, cat.areas);
    const visibles = grupos.filter((g) => !areaSel || g.area.id === areaSel);
    cuerpo = h`
      <div class="areas" data-tour="areas">
        <button class="area-chip" aria-pressed="${!areaSel}" data-action="ir" data-href="${url({ area: '' })}">Todas <small>${items.length}</small></button>
        ${grupos.map((g) => h`<button class="area-chip" aria-pressed="${g.area.id === areaSel}" data-action="ir" data-href="${url({ area: g.area.id })}">${icon(g.area.icono)}${tr(g.area.nombre)} <small>${g.total}</small></button>`)}
      </div>
      ${visibles.map((g) => h`<details class="grupo" open>
        <summary>${icon(g.area.icono)}<b>${tr(g.area.nombre)}</b><span class="faint">${g.total}</span></summary>
        ${g.cats.map(([c, l]) => h`${c ? h`<h4 class="subgrupo">${tr(c)} <span class="faint">${l.length}</span></h4>` : ''}${pintar(l)}`)}
      </details>`)}`;
  }
  return {
    html: h`
    <section class="hero">
      <div><h1>Biblioteca</h1><p>Todo lo que puedes meter en un perfil. <b>${TIPOS[tipo].many}:</b> ${TIPOS[tipo].help}</p></div>
      <div class="row">
        <input class="input" id="lib-q" type="search" placeholder="Filtrar…" value="${q}" style="width:200px">
        <div class="seg" aria-label="Vista"><button aria-pressed="${vista === 'lista'}" data-action="vista" data-tipo="${tipo}" data-v="lista" title="Lista">${icon('list')}</button><button aria-pressed="${vista === 'tarjetas'}" data-action="vista" data-tipo="${tipo}" data-v="tarjetas" title="Tarjetas">${icon('grid')}</button></div>
        <a class="btn" href="#/importar" data-tour="importar">${icon('download')}Importar</a>
        <a class="btn primary" href="#/nueva/${tipo}">${icon('plus')}Añadir</a>
      </div>
    </section>
    ${tabsBiblioteca(tipo)}
    ${EN_PERFILES.size ? h`<div class="leyenda"><span class="mono faint">en perfiles</span>${[...new Map([...EN_PERFILES.values()].flat().map((x) => [x.titulo, x])).values()].map((x) => h`<span><i style="background:${raw(x.hex)}"></i>${x.titulo}</span>`)}</div>` : ''}
    ${cuerpo}`,
    mount() {
      const inp = $('#lib-q');
      let t;
      inp.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          history.replaceState(null, '', url({ q: inp.value }));
          route(true).then(() => {
            const i = $('#lib-q');
            i.focus();
            i.setSelectionRange(i.value.length, i.value.length);
          });
        }, 250);
      });
    },
  };
}

let CACHE_ITEMS = [];
const resolver = (ref) => {
  const r = ref.toLowerCase();
  return CACHE_ITEMS.find((x) => x.id === r || x.slug === r || x.titulo.toLowerCase() === r) ?? null;
};

async function viewItem([tipo, slug]) {
  if (tipo === 'pack') {
    location.replace(`#/pack/${slug}`);
    return { html: '' };
  }
  const [it, all, cat] = await Promise.all([api(`/items/${tipo}/${slug}`), api('/items'), AREAS_CACHE ?? api('/categorias')]);
  AREAS_CACHE = cat;
  CACHE_ITEMS = all;
  const props = Object.entries(it.data).filter(([k]) => !['titulo', 'descripcion', 'description', 'name', 'tags', 'icono', 'tipo'].includes(k));
  return {
    html: h`
    <div class="detail-h" data-tipo="${it.tipo}">
      ${tile(it)}
      <div style="flex:1;min-width:260px">
        <div class="row" style="gap:8px"><span class="chip" data-tipo="${it.tipo}">${TIPOS[it.tipo].one}</span>${it.clase ? h`<button class="chip clase" data-action="cambiar-categoria" data-id="${it.id}" title="Cambiar categoría">${tr(AREAS_CACHE?.areas.find((a) => a.id === it.clase.area)?.nombre ?? it.clase.area)}${it.clase.categoria ? ` › ${tr(it.clase.categoria)}` : ''} ${icon('edit')}</button>` : ''}${draftChip(it)}${riskChip(it.scan.nivel)}${it.tags.map((t) => h`<span class="tag">#${t}</span>`)}</div>
        <h1>${it.titulo}</h1><p>${it.descripcion}</p>
      </div>
      <div class="row">
        ${it.estado === 'borrador' ? h`<button class="btn primary" data-action="aprobar" data-id="${it.id}">${icon('check')}Aprobar</button>` : ''}
        <a class="btn" href="#/item/${it.id}/editar">${icon('edit')}Editar</a>
        <button class="btn" data-action="pedir-mejora" data-id="${it.id}">${icon('bot')}Mejorar con Claude</button>
      </div>
    </div>
    <div class="detail">
      <article class="panel md" data-tipo="${it.tipo}">${raw(renderMarkdown(it.cuerpo, resolver))}</article>
      <aside class="panel">
        ${props.length ? h`<div class="aside-box"><h3>Propiedades</h3><dl class="props">${props.map(([k, v]) => h`<dt>${k}</dt><dd>${typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd>`)}</dl></div>` : ''}
        <div class="aside-box"><h3>Enlaza a</h3><div class="links">${it.salientes.length ? it.salientes.map((l) => h`<a href="#/item/${l.id}" data-tipo="${l.tipo}"><span class="dot"></span>${l.titulo}</a>`) : h`<span class="faint">—</span>`}</div>
          ${it.rotos.length ? h`<p class="faint" style="font-size:12px;margin:8px 0 0">Enlaces sin nota: ${it.rotos.join(', ')}</p>` : ''}</div>
        <div class="aside-box"><h3>Mencionado en</h3><div class="links">${it.backlinksRef.length ? it.backlinksRef.map((l) => h`<a href="#/item/${l.id}" data-tipo="${l.tipo}"><span class="dot"></span>${l.titulo}</a>`) : h`<span class="faint">—</span>`}</div></div>
        <div class="aside-box"><h3>Fichero</h3><div class="mono faint">vault/${it.ruta}</div>${it.ficheros.length ? h`<div class="mono faint" style="margin-top:6px">+ ${it.ficheros.join(', ')}</div>` : ''}</div>
        ${seg() ? h`<div class="aside-box">
          <h3>Seguridad</h3>
          ${it.scan.caducado ? h`<div class="alert alert-warn" style="margin-bottom:8px">${icon('alert')}<div>La pieza cambió desde que aceptaste sus hallazgos: vuelve a revisarla.</div></div>` : ''}
          ${it.scan.hallazgos.length ? it.scan.hallazgos.map((f) => h`<div class="finding ${f.aceptado ? 'aceptado' : ''}"><span class="tag risk risk-${f.aceptado ? 'ok' : f.nivel}" style="align-self:flex-start">${f.aceptado ? tr('aceptado') : tr(f.nivel)}</span><div>${trServidor(f.msg)}<div class="where">${f.regla} · ${f.origen}${f.linea ? `:${f.linea}` : ''}</div>${f.aceptado ? h`<div class="where">✓ ${f.motivo}</div>` : ''}</div></div>`) : h`<div class="row" style="color:var(--ok)">${icon('check')} Sin hallazgos automáticos</div>`}
          <div class="row" style="margin-top:10px;gap:6px">
            <button class="btn sm" data-action="pedir-revision" data-id="${it.id}">${icon('shield')}Revisión a fondo con Claude</button>
            ${it.scan.hallazgos.some((f) => !f.aceptado) ? h`<button class="btn sm ghost" data-action="triaje" data-id="${it.id}">${icon('check')}Es falso positivo</button>` : ''}
            ${it.scan.aceptados ? h`<button class="btn sm ghost" data-action="revocar-triaje" data-id="${it.id}">${icon('undo')}Revocar aceptación</button>` : ''}
          </div>
        </div>` : ''}
      </aside>
    </div>`,
  };
}

async function viewEdit([tipo, slug]) {
  const [it, all] = await Promise.all([api(`/items/${tipo}/${slug}`), api('/items')]);
  CACHE_ITEMS = all;
  return {
    html: h`
    <section class="hero"><div><h1>Editar · ${it.titulo}</h1><p class="mono">vault/${it.ruta}</p></div>
      <div class="row"><a class="btn ghost" href="#/item/${it.id}">Cancelar</a><button class="btn primary" id="guardar">${icon('check')}Guardar</button></div></section>
    <div class="editor">
      <textarea class="input code" id="src" spellcheck="false">${it.texto}</textarea>
      <div class="panel md" id="prev"></div>
    </div>
    <p class="faint" style="font-size:12.5px">El frontmatter (entre <code>---</code>) guarda las propiedades. Enlaza otras notas con <code>[[nombre]]</code>; es el mismo formato que Obsidian.</p>`,
    mount() {
      const src = $('#src');
      const pv = () => ($('#prev').innerHTML = renderMarkdown(src.value.replace(/^---[\s\S]*?\n---\n?/, ''), resolver));
      src.addEventListener('input', pv);
      pv();
      $('#guardar').addEventListener('click', async () => {
        try {
          await api(`/items/${tipo}/${slug}`, { method: 'PUT', body: { texto: src.value } });
          toast('Guardado');
          location.hash = `#/item/${it.id}`;
        } catch (e) {
          toast(e.message, 'bad');
        }
      });
    },
  };
}

async function viewPacks() {
  const packs = await api('/items?tipo=pack');
  return {
    html: h`
    <section class="hero"><div><h1>Todos los perfiles</h1><p>Incluye los de ejemplo.</p></div>
      <div class="row"><button class="btn" data-action="recomendar">${icon('bot')}¿Cuál me conviene?</button><a class="btn primary" href="#/nueva/pack">${icon('plus')}Nuevo perfil</a></div></section>
    <div class="grid">${packs.map(packCard)}</div>`,
  };
}

const PACK_STATE = new Map();
async function viewPack([slug]) {
  const [items, destinos, st, perfil, fuentesL, cats] = await Promise.all([api('/items'), api('/destinos'), cargarEstado(), api(`/packs/${slug}/perfil`).catch(() => null), api('/fuentes'), AREAS_CACHE ?? api('/categorias')]);
  AREAS_CACHE = cats;
  CACHE_ITEMS = items;
  const p = items.find((x) => x.id === `pack/${slug}`);
  if (!p) return { html: h`<div class="panel empty">No existe ese perfil.</div>` };
  const det = new Map(st.destinos.map((d) => [d.id, d]));
  const S = PACK_STATE.get(slug) ?? { sel: new Set(p.destinos.length ? p.destinos : ['claude-code']), plan: null, alcance: p.alcance };
  PACK_STATE.set(slug, S);
  const it = await api(`/items/pack/${slug}`);
  const fmap = new Map(fuentesL.map((f) => [f.id, f]));
  const NOMBRE = { skill: ['skill', 'skills'], mcp: ['herramienta', 'herramientas'], metodologia: ['método de trabajo', 'métodos de trabajo'], conocimiento: ['nota', 'notas'] };

  const enlace = (ref) => {
    const x = resolver(ref);
    return x ? h`<a href="#/item/${x.id}" data-tipo="${x.tipo}"><span class="dot"></span>${x.titulo}<span class="spacer"></span>${riskChip(x.riesgo === 'ok' ? null : x.riesgo)}${draftChip(x)}</a>` : h`<span class="faint">✕ ${ref} (no existe)</span>`;
  };
  const skillsAgrupadas = (refs) => {
    const its = refs.map(resolver).filter(Boolean);
    const rotos = refs.filter((r) => !resolver(r));
    return h`<div class="links">${agrupar(its, cats.areas).map((g) => h`<div class="links-g"><b>${icon(g.area.icono)}${tr(g.area.nombre)} <span class="faint">${g.total}</span></b>${g.cats.map(([c, l]) => h`${c ? h`<i>${tr(c)}</i>` : ''}${l.map((x) => enlace(x.id))}`)}</div>`)}${rotos.map(enlace)}</div>`;
  };
  const cat = (t) => {
    const l = p.componentes[t];
    if (!l.length) return '';
    return h`<details class="cat" data-tipo="${t}"><summary><span class="ico-tile" data-tipo="${t}">${icon(TIPOS[t].icon)}</span><b>${l.length}</b> ${tr(NOMBRE[t][l.length === 1 ? 0 : 1])}</summary>
      ${t === 'skill' && l.length > 10 ? skillsAgrupadas(l) : h`<div class="links">${l.map(enlace)}</div>`}</details>`;
  };
  const fuenteCat = p.fuentes.length ? h`<details class="cat" data-tipo="conocimiento"><summary><span class="ico-tile" data-tipo="conocimiento">${icon('library')}</span>${p.fuentes.map((f) => fmap.get(f)?.nombre ?? f).join(', ')}</summary>
      <div class="links">${p.fuentes.map((f) => fmap.get(f) ? h`<a href="#/fuente/${f}" data-tipo="conocimiento"><span class="dot"></span>${fmap.get(f).nombre}<span class="spacer"></span><span class="faint" style="font-size:12px">${fmap.get(f).total} notas${p.accesoPrivado.includes(f) ? tr(' · incluye privadas') : ''}</span></a>` : h`<span class="faint">✕ ${f} (no conectada)</span>`)}</div></details>` : '';

  const plugs = p.plugins ?? [];
  const plugCat = plugs.length
    ? h`<details class="cat" data-tipo="pack"><summary><span class="ico-tile" data-tipo="pack">${icon('puzzle')}</span><b>${plugs.length}</b> ${plugs.length === 1 ? 'plugin' : 'plugins'}</summary>
      <div class="links">${plugs.map((id) => h`<div class="row" style="padding:4px 8px;gap:6px"><span>${nombrePlugin(id)}</span><span class="faint mono" style="font-size:11.5px">@${id.split('@')[1]}</span><span class="spacer"></span><button class="btn sm ghost" data-action="plugin-detalle" data-id="${id}">${icon('eye')}</button><button class="btn sm ghost" data-action="plugin-quitar" data-slug="${slug}" data-id="${id}">Quitar</button></div>`)}
      <a href="#/plugins" class="faint" style="padding:6px 8px">${icon('plus')}Añadir otro plugin</a></div></details>`
    : h`<a class="cat cat-add" href="#/plugins">${icon('plus')}Añadir plugin</a>`;
  const instal = perfil?.instalaciones ?? [];
  const visibles = destinos.filter((d) => S.alcance === 'global' || d.perfil);
  return {
    html: h`
    <a class="volver" href="#/">${icon('arrow')}Mis perfiles</a>
    <div class="detail-h" data-tipo="pack">${tile(p)}
      <div style="flex:1"><h1>${p.titulo}</h1><p>${p.descripcion}</p></div>
      <div class="row" style="gap:4px"><a class="btn sm ghost" href="#/item/pack/${slug}/editar">${icon('edit')}Editar</a><button class="btn sm ghost" data-action="borrar-perfil" data-slug="${slug}" data-titulo="${p.titulo}" data-instalado="${instal.length}">${icon('x')}Borrar</button></div>
    </div>

    <div class="pasos">
      <section class="paso" data-tour="componentes">
        <span class="paso-n">1</span>
        <div class="paso-c"><h3>Qué sabrá tu IA</h3>
          <div class="row paso-sub"><p class="faint">Solo esto. Pulsa cada grupo para ver el detalle.</p><span class="spacer"></span><a class="btn sm" href="#/pack/${slug}/piezas">${icon('edit')}Elegir qué lleva</a></div>
          <div class="cats">${['skill', 'mcp', 'metodologia', 'conocimiento'].map(cat)}${fuenteCat}${plugCat}</div>
        </div>
      </section>

      <section class="paso" data-tour="destinos">
        <span class="paso-n">2</span>
        <div class="paso-c"><h3>Con qué IA</h3>
          <div class="row">${visibles.map((d) => h`<label class="pill"><input type="checkbox" name="dest" value="${d.id}" ${raw(S.sel.has(d.id) ? 'checked' : '')}>${d.nombre}${det.get(d.id)?.instalado ? '' : h`<small>no detectada</small>`}</label>`)}</div>
          <p class="faint" style="margin:10px 0 0">${S.alcance === 'perfil' ? raw(out(h`${icon('folder')} En su propia carpeta: <span class="mono">${corta(perfil?.carpeta)}</span>`)) : raw(out(h`${icon('globe')} Global: la IA lo verá en cualquier carpeta.`))}</p>
          <details class="avanzado" ${raw(S.alcance === 'global' ? 'open' : '')}><summary>Opciones avanzadas</summary>
            <div class="seg" role="group" aria-label="Alcance" data-tour="alcance">
              <button data-action="alcance" data-slug="${slug}" data-v="perfil" aria-pressed="${S.alcance === 'perfil'}">${icon('folder')}Carpeta propia (recomendado)</button>
              <button data-action="alcance" data-slug="${slug}" data-v="global" aria-pressed="${S.alcance === 'global'}">${icon('globe')}Global</button>
            </div>
            <p class="faint" style="font-size:13px">Global lo mezcla con todo lo demás: úsalo solo para cosas que quieras siempre a mano.</p>
            <label class="row" style="font-size:13.5px"><input type="checkbox" data-action="plugins-aislar" data-slug="${slug}" ${raw(p.aislarPlugins !== false ? 'checked' : '')}> Apagar aquí los plugins activos en global que no sean de este perfil (Claude Code)</label>
          </details>
        </div>
      </section>

      <section class="paso" data-tour="instalar">
        <span class="paso-n">3</span>
        <div class="paso-c"><h3>Abrir</h3>
          <div id="plan"><div class="skeleton" style="height:56px"></div></div>
        </div>
      </section>
    </div>

    ${instal.length || it.cuerpo.trim() ? h`<details class="avanzado" style="margin-top:18px"><summary>Más detalles</summary>
      ${instal.length ? h`<h2 class="sec">${icon('check')}Instalado en</h2><div class="panel">${instal.map((i) => instalacionFila(i))}</div>` : ''}
      ${it.cuerpo.trim() ? h`<div class="panel md" style="margin-top:14px">${raw(renderMarkdown(it.cuerpo, resolver))}</div>` : ''}
    </details>` : ''}`,
    mount() {
      $$('input[name=dest]').forEach((c) => c.addEventListener('change', () => {
        c.checked ? S.sel.add(c.value) : S.sel.delete(c.value);
        S.plan = null;
        S.ultima = null;
        calcularPlan(slug);
      }));
      if (S.plan) pintarPlan(slug, S.plan);
      else calcularPlan(slug);
    },
  };
}

async function calcularPlan(slug) {
  const S = PACK_STATE.get(slug);
  if (!S.sel.size) return ($('#plan').innerHTML = out(h`<p class="faint">Elige al menos una IA en el paso 2.</p>`));
  try {
    S.plan = await api(`/packs/${slug}/plan`, { method: 'POST', body: { destinos: [...S.sel], alcance: S.alcance } });
    if ($('#plan')) pintarPlan(slug, S.plan);
  } catch (e) {
    if ($('#plan')) $('#plan').innerHTML = out(h`<div class="alert alert-bad">${icon('alert')}<div>${e.message}</div></div>`);
  }
}

function instalacionFila(i, { conPack = false } = {}) {
  const cmd = i.alcance === 'perfil' ? `cd ${i.raiz.includes(' ') ? JSON.stringify(i.raiz) : i.raiz} && claude` : null;
  return h`<div class="tl-item" data-estado="hecha">
    <span class="tl-ico">${icon(i.alcance === 'perfil' ? 'folder' : 'globe')}</span>
    <div><div class="row">${conPack ? h`<a href="#/pack/${i.pack}"><b>${i.titulo}</b></a>` : h`<b>${i.alcance === 'perfil' ? tr('Perfil aislado') : 'Global'}</b>`}<span class="tag">${i.destinos.length} IA(s)</span><span class="spacer"></span><span class="tl-meta">${fecha(i.fecha)}</span></div>
      <div class="tl-meta mono">${i.raiz}</div>
      <div class="row" style="margin-top:8px;gap:6px">
        ${cmd ? h`<button class="btn sm" data-action="copiar" data-text="${cmd}">${icon('terminal')}Copiar «abrir perfil»</button>` : ''}
        <button class="btn sm danger" data-action="retirar" data-clave="${i.clave}">${icon('power')}Retirar</button>
      </div>
    </div></div>`;
}

// Diff de líneas (LCS) con contexto plegado.
function diffLines(a, b) {
  const A = (a ?? '').split('\n');
  if (b === null) return (a ?? '').split('\n').map((l) => ({ t: 'del', l }));
  const B = b.split('\n');
  if (A.length * B.length > 250_000) return B.map((l) => ({ t: 'add', l }));
  const dp = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const res = [];
  let i = 0;
  let j = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) res.push({ t: 'eq', l: A[i++], _: j++ });
    else if (dp[i + 1][j] >= dp[i][j + 1]) res.push({ t: 'del', l: A[i++] });
    else res.push({ t: 'add', l: B[j++] });
  }
  while (i < A.length) res.push({ t: 'del', l: A[i++] });
  while (j < B.length) res.push({ t: 'add', l: B[j++] });
  const keep = res.map((r, k) => r.t !== 'eq' || res.slice(Math.max(0, k - 3), k + 4).some((x) => x.t !== 'eq'));
  const outp = [];
  let skipped = 0;
  res.forEach((r, k) => {
    if (keep[k]) {
      if (skipped) outp.push({ t: 'gap', l: tr`… ${skipped} líneas sin cambios` });
      skipped = 0;
      outp.push(r);
    } else skipped++;
  });
  if (skipped) outp.push({ t: 'gap', l: tr`… ${skipped} líneas sin cambios` });
  return outp;
}

function pintarPlan(slug, plan, contenedor = '#plan') {
  const S = PACK_STATE.get(slug) ?? {};
  const porDestino = new Map();
  for (const c of plan.cambios) {
    if (!porDestino.has(c.destino)) porDestino.set(c.destino, []);
    porDestino.get(c.destino).push(c);
  }
  const cambian = plan.cambios.filter((c) => c.accion !== 'sin cambios');
  const nCambios = cambian.length;
  const cuenta = (a) => cambian.filter((c) => c.accion === a).length;
  const malos = plan.seguridad.filter((s) => s.nivel === 'alto' || s.nivel === 'medio');
  const comandos = plan.lanzar ?? [];
  const bloqueComando = () => h`<div class="abrir">
      <div class="row"><button class="btn primary lg" data-action="abrir-perfil" data-slug="${slug}">${icon('play')}Abrir</button><button class="btn" data-action="config-lanzador" data-slug="${slug}">${icon('settings')}Elegir carpeta y programa</button></div>
      ${comandos.length ? h`<details class="avanzado"><summary>O ábrelo tú desde una terminal</summary>${comandos.map((l) => h`<div class="row" style="margin-top:6px"><pre class="snippet" style="flex:1;margin:0">${l.comando}</pre><button class="btn sm" data-action="copiar" data-msg="Copiado: pégalo en una terminal" data-text="${l.comando}">${icon('copy')}</button></div>`)}</details>` : ''}
    </div>`;
  const detalles = h`<details class="avanzado"><summary>Ver qué ficheros cambian (${nCambios})</summary>
      ${plan.avisos.length ? h`<div class="alert alert-info">${icon('alert')}<div><ul>${plan.avisos.map((a) => h`<li>${trServidor(a)}</li>`)}</ul></div></div>` : ''}
      <p class="faint mono" style="font-size:12px">${plan.raiz}</p>
      ${[...porDestino].map(([d, cs]) => h`
        <div class="panel" style="overflow:hidden;margin-top:10px">
          <div class="dest-h">${icon(d === 'retirada' ? 'power' : 'bot')}${plan.nombres?.[d] ?? d}<span class="faint" style="font-weight:400;font-size:13px">${cs.filter((c) => c.accion !== 'sin cambios').length} cambio(s)</span></div>
          ${cs.map((c) => h`<details class="plan-file">
            <summary><span class="act act-${c.accion === 'sin cambios' ? 'sin' : c.accion}">${tr(c.accion)}</span><span class="path">${c.ruta}</span><span class="why">${[...new Set(c.detalle)].map(trServidor).join(' · ')}</span></summary>
            <div class="diff">${diffLines(c.antes, c.despues).map((r) => h`<div class="${r.t}">${r.t === 'add' ? '+ ' : r.t === 'del' ? '- ' : r.t === 'gap' ? '' : '  '}${r.l}</div>`)}</div>
          </details>`)}
        </div>`)}
    </details>`;

  if (plan.tipo === 'retirar') {
    $(contenedor).innerHTML = out(h`<div class="stack">
      <div class="alert alert-info">${icon('power')}<div>Se quitará solo lo que instaló Collie para <b>${plan.pack.titulo}</b>. Lo tuyo no se toca y se puede deshacer.</div></div>
      <div class="row"><span class="spacer"></span><button class="btn danger" data-action="retirar-confirmar" data-clave="${plan.clave}" ${raw(nCambios === 0 ? 'disabled' : '')}>${icon('power')}Retirar</button></div>
      ${detalles}</div>`);
    return;
  }

  const seguridad = !seg() ? '' : plan.bloqueado
    ? h`<div class="alert alert-bad">${icon('alert')}<div><b>Bloqueado por seguridad.</b> Estas piezas tienen algo sospechoso; ábrelas y, si es un falso positivo, márcalo en su ficha.<ul>${plan.seguridad.filter((s) => s.nivel === 'alto').map((s) => h`<li><a class="wikilink" href="#/item/${s.id}">${s.titulo}</a></li>`)}</ul></div></div>`
    : malos.length
      ? h`<details class="alert alert-warn"><summary>${icon('shield')}<b>${malos.length} pieza(s) para revisar</b> (no bloquean)</summary><ul>${malos.map((s) => h`<li><a class="wikilink" href="#/item/${s.id}">${s.titulo}</a>: ${s.hallazgos.filter((x) => !x.aceptado).map((x) => trServidor(x.msg)).join(' ')}</li>`)}</ul></details>`
      : h`<div class="ok-line">${icon('shield')}Revisión de seguridad: todo bien</div>`;

  let cuerpo;
  if (S.ultima && S.ultima.tipo !== 'retirar') {
    cuerpo = h`<div class="exito">${icon('check')}<div><b>¡Listo!</b> Instalado (con copia de seguridad de lo que había).</div><button class="btn sm ghost" data-action="deshacer" data-id="${S.ultima.id}" data-slug="${slug}">${icon('undo')}Deshacer</button></div>${bloqueComando()}`;
  } else if (nCambios === 0) {
    cuerpo = h`<div class="exito">${icon('check')}<div><b>Instalado y al día.</b></div></div>${bloqueComando()}`;
  } else {
    const partes = [cuenta('crear') && tr`${cuenta('crear')} fichero(s) nuevos`, cuenta('modificar') && tr`${cuenta('modificar')} actualizados`, cuenta('borrar') && tr`${cuenta('borrar')} que ya no hacen falta`].filter(Boolean).join(', ');
    cuerpo = h`<p style="margin:0 0 12px">${partes}. ${plan.alcance === 'perfil' ? tr('Todo dentro de la carpeta del perfil.') : ''}</p>
      <div class="row">
        ${plan.bloqueado ? h`<label class="row faint" style="font-size:13px"><input type="checkbox" id="forzar"> Entiendo el riesgo, instalar igualmente</label>` : ''}
        <button class="btn primary lg" data-action="abrir-perfil" data-slug="${slug}">${icon('play')}Preparar y abrir</button>
        <button class="btn" data-action="aplicar" data-slug="${slug}">${icon('send')}Solo instalar</button>
        <span class="faint" style="font-size:13px">${ESTADO?.config.destino === 'real' ? tr('Se escribirá en tu equipo. Se puede deshacer.') : tr('Modo pruebas: no toca tus IAs reales.')}</span>
      </div>`;
  }
  $(contenedor).innerHTML = out(h`<div class="stack">${cuerpo}${seguridad}${nCambios ? detalles : ''}</div>`);
}

async function viewSecurity() {
  const scans = await api('/seguridad');
  const orden = { alto: 0, medio: 1, bajo: 2, ok: 3 };
  scans.sort((a, b) => orden[a.nivel] - orden[b.nivel]);
  const cuenta = (n) => scans.filter((s) => s.nivel === n).length;
  return {
    html: h`
    <section class="hero"><div><h1>Seguridad</h1><p>Instalar una skill o un conector es como instalar software. Collie revisa cada pieza buscando instrucciones ocultas, ejecución remota, robo de credenciales y dependencias sin fijar.</p></div></section>
    <div class="grid tight">${['alto', 'medio', 'bajo', 'ok'].map((n) => h`<div class="panel stat"><span class="tag risk risk-${cuenta(n) || n === 'ok' ? n : 'ok'}"><span class="dot"></span></span><div><b>${cuenta(n)}</b><span>${RIESGO[n]}</span></div></div>`)}</div>
    <div class="panel" style="margin-top:18px">
      ${scans.map((s) => h`<div class="tl-item" data-tipo="${s.tipo}">
        <span class="ico-tile" data-tipo="${s.tipo}" style="width:28px;height:28px">${icon(TIPOS[s.tipo].icon)}</span>
        <div><div class="row"><a href="#/item/${s.id}"><b>${s.titulo}</b></a><span class="faint mono">${s.id}</span><span class="spacer"></span>${riskChip(s.nivel)}</div>
        ${s.hallazgos.filter((f) => !f.aceptado).map((f) => h`<div class="finding"><span class="tag risk risk-${f.nivel}">${tr(f.nivel)}</span><div>${trServidor(f.msg)}<div class="where">${f.regla} · ${f.origen}${f.linea ? `:${f.linea}` : ''}</div></div></div>`)}
        ${s.aceptados ? h`<details class="aceptados"><summary>${icon('check')}${s.aceptados} hallazgo(s) revisados y aceptados como falso positivo</summary>${s.hallazgos.filter((f) => f.aceptado).map((f) => h`<div class="finding aceptado"><span class="tag risk risk-ok">aceptado</span><div>${trServidor(f.msg)}<div class="where">${f.origen}${f.linea ? `:${f.linea}` : ''} · ✓ ${f.motivo}</div></div></div>`)}</details>` : ''}</div>
      </div>`)}
    </div>`,
  };
}

async function viewNew([tipo = 'skill']) {
  if (!TIPOS[tipo]) tipo = 'skill';
  const [all, fuentesL, cats] = await Promise.all([api('/items'), api('/fuentes'), AREAS_CACHE ?? api('/categorias')]);
  AREAS_CACHE = cats;
  CACHE_ITEMS = all;
  const opciones = (t) => all.filter((x) => x.tipo === t);
  return {
    html: h`
    <section class="hero"><div><h1>Nueva pieza</h1><p>Se guarda como Markdown en la bóveda: puedes abrirla también con Obsidian.</p></div></section>
    <div class="seg" style="margin-bottom:18px">${Object.entries(TIPOS).map(([t, m]) => h`<button data-tipo="${t}" aria-pressed="${t === tipo}" data-action="ir" data-href="#/nueva/${t}">${icon(m.icon)}${m.one}</button>`)}</div>
    <form id="nf" class="two">
      <div class="panel pad stack">
        <label class="field"><span>Título</span><input class="input" name="titulo" required maxlength="80" placeholder="${tipo === 'skill' ? tr('Preparar actas de reunión') : tipo === 'mcp' ? tr('Calendario') : tipo === 'pack' ? tr('Equipo comercial') : tr('Cómo preparamos propuestas')}"></label>
        <label class="field"><span>Descripción</span><input class="input" name="descripcion" maxlength="300" placeholder="Qué es y cuándo usarlo"><small>${tipo === 'skill' ? tr('La IA decide si usar la skill leyendo esto: di QUÉ hace y CUÁNDO.') : tr('Una frase.')}</small></label>
        <label class="field"><span>Etiquetas</span><input class="input" name="tags" placeholder="oficina, ventas"></label>
        ${tipo === 'mcp' ? h`
          <label class="field"><span>Tipo de conexión</span><select class="input" name="transporte"><option value="stdio">Local (programa en este equipo)</option><option value="http">Remoto (URL)</option></select></label>
          <label class="field"><span>Comando / URL</span><input class="input mono" name="command" placeholder="npx  ó  https://…"></label>
          <label class="field"><span>Argumentos</span><input class="input mono" name="args" placeholder="-y @paquete/servidor@1.2.3"><small>Separados por espacios. Fija la versión (@1.2.3) para evitar sorpresas.</small></label>
          <label class="field"><span>Variables secretas (solo nombres)</span><input class="input mono" name="variables" placeholder="API_TOKEN"><small>Los valores se guardan en Ajustes → Credenciales, nunca en la bóveda.</small></label>` : ''}
        ${tipo === 'pack' ? h`<div class="field"><span>Color</span><div class="row colores">${Object.entries(PALETA).map(([k, c], i) => h`<label class="color" style="--pc:${raw(c.hex)}" title="${tr(c.nombre)}"><input type="radio" name="color" value="${k}" ${raw(i === 0 ? 'checked' : '')}><i aria-hidden="true"></i><span class="sr">${tr(c.nombre)}</span></label>`)}</div><small>Distingue el perfil en todas partes. Su parcela (el dibujo de fondo) se genera sola.</small></div>` : ''}
        ${tipo === 'pack' ? h`
          <label class="field"><span>¿Dónde se instala?</span><select class="input" name="alcance"><option value="perfil">Perfil aislado: su propia carpeta de trabajo (recomendado)</option><option value="global">Global: en todas partes</option></select></label>
          <label class="field"><span>Carpeta del perfil</span><input class="input mono" name="carpeta" placeholder="~/perfiles-ia/<nombre>"><small>Opcional. Abre tu IA en esta carpeta para trabajar con este perfil.</small></label>` : ''}
        ${tipo === 'pack' ? '' : h`<div class="row"><span class="spacer"></span><button class="btn primary">${icon('check')}Crear</button></div>`}
      </div>
      <div class="stack">
        <label class="field"><span>Contenido (Markdown)</span><textarea class="input code" name="cuerpo" style="min-height:300px" placeholder="# Pasos\n1. …\n\nRelacionado: [[metodologia-trabajo-con-ia]]"></textarea></label>
        <div class="panel md" id="nprev" style="min-height:120px"><span class="faint">Vista previa</span></div>
      </div>
      ${tipo === 'pack' ? h`<div class="sel-campo"><h2>Qué sabrá tu IA</h2><p class="faint">Elige sus piezas. Puedes cambiarlo cuando quieras desde el perfil.</p>
        ${selectorPiezas({ all, areas: cats.areas, fuentesL })}
        <div class="sel-barra"><span class="spacer"></span><button class="btn primary">${icon('check')}Crear perfil</button></div></div>` : ''}
    </form>`,
    mount() {
      const f = $('#nf');
      montarSelector(f);
      // Enter en un campo no crea la pieza a medias: solo se crea con el botón.
      f.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && ev.target.matches('input:not([type="checkbox"]):not([type="radio"]), select')) ev.preventDefault();
      });
      f.cuerpo.addEventListener('input', () => ($('#nprev').innerHTML = renderMarkdown(f.cuerpo.value, resolver) || crudo`<span class="faint">Vista previa</span>`));
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const fd = new FormData(f);
        const campos = {};
        if (tipo === 'mcp') {
          campos.transporte = fd.get('transporte');
          if (campos.transporte === 'http') campos.url = fd.get('command');
          else {
            campos.command = fd.get('command');
            campos.args = String(fd.get('args') || '').split(/\s+/).filter(Boolean);
          }
          const v = String(fd.get('variables') || '').split(/[\s,]+/).filter(Boolean);
          if (v.length) campos.variables = v;
        }
        if (tipo === 'pack') {
          Object.assign(campos, leerSelector(fd));
          campos.destinos = ['claude-code'];
          campos.alcance = fd.get('alcance');
          if (PALETA[fd.get('color')]) campos.color = fd.get('color');
          if (fd.get('carpeta')) campos.carpeta = fd.get('carpeta');
        }
        try {
          const r = await api('/items', { method: 'POST', body: { tipo, titulo: fd.get('titulo'), descripcion: fd.get('descripcion'), cuerpo: fd.get('cuerpo'), tags: String(fd.get('tags') || '').split(',').map((s) => s.trim()).filter(Boolean), campos } });
          toast('Creada');
          location.hash = tipo === 'pack' ? `#/pack/${r.id.split('/')[1]}` : `#/item/${r.id}`;
        } catch (e) {
          toast(e.message, 'bad');
        }
      });
    },
  };
}

async function viewSettings() {
  const [st, secretos, conectar, canal] = await Promise.all([cargarEstado(), api('/secretos'), api('/conectar'), api('/canal')]);
  return {
    html: h`
    <section class="hero"><div><h1>Ajustes</h1></div></section>
    <div class="two">
      <div class="panel pad stack" data-tour="modo">
        <b>${icon('lock')} ¿Dónde escribe Collie?</b>
        <label class="toggle"><input type="radio" name="dest" value="pruebas" ${raw(st.config.destino !== 'real' ? 'checked' : '')}><div><div class="t">Carpeta de pruebas (recomendado para probar)</div><div class="s mono">${st.collieDir}/.collie/pruebas-home</div></div></label>
        <label class="toggle"><input type="radio" name="dest" value="real" ${raw(st.config.destino === 'real' ? 'checked' : '')}><div><div class="t">Mi equipo de verdad</div><div class="s">Escribe en la configuración real de tus IAs (con copia de seguridad y opción de deshacer).</div></div></label>
      </div>
      <div class="panel pad stack">
        <b>${icon('lock')} Credenciales</b>
        <p class="muted" style="margin:0;font-size:13.5px">Los conectores declaran qué variables necesitan; los valores se guardan solo aquí (<span class="mono">.collie/secretos.json</span>, permisos 600), nunca en la bóveda ni se muestran de nuevo.</p>
        <div class="row">${secretos.length ? secretos.map((s) => h`<span class="tag mono">${icon('lock')}${s}</span>`) : h`<span class="faint">Ninguna guardada</span>`}</div>
        <form id="sf" class="row"><input class="input mono" name="nombre" placeholder="GITHUB_TOKEN" style="flex:1;min-width:140px"><input class="input" name="valor" type="password" placeholder="valor (vacío = borrar)" style="flex:1;min-width:140px" autocomplete="off"><button class="btn">Guardar</button></form>
      </div>
      <div class="panel pad stack" id="conectar-claude" style="grid-column:1/-1">
        <div class="row"><b>${icon('terminal')} Conectar Claude Code</b><span class="spacer"></span><span class="status ${canal.conectado ? (canal.canal ? 'on' : 'half') : ''}"><span class="dot"></span>${canal.conectado ? (canal.canal ? tr('Conectado') : tr('Conectado sin canal')) : tr('Sin conectar')}</span></div>
        <p class="muted" style="margin:0;font-size:13.5px">Una sola vez. Con la conexión, «Mejorar con Claude» y las propuestas de piezas nuevas llegan a tu sesión de la terminal, y lo que cree vuelve como borrador.</p>
        <ol class="steps">
          <li><div>Registra Collie como servidor MCP:<pre class="snippet">claude mcp add collie -s user -- node ${canal.mcpJson.mcpServers.collie.args[0]}</pre></div></li>
          <li><div>Arranca Claude con el canal de Collie:<pre class="snippet">${canal.comando}</pre><span class="faint" style="font-size:12.5px">Los canales están en vista previa. Sin el canal, Collie sigue funcionando como conector MCP normal.</span></div></li>
        </ol>
        <div class="row"><button class="btn sm" data-action="copiar" data-text="${canal.comando}">${icon('copy')}Copiar comando</button></div>
      </div>
      <div class="panel pad stack" data-tour="otros-modelos" style="grid-column:1/-1">
        <b>${icon('plug')} Conectar otros modelos</b>
        <p class="muted" style="margin:0;font-size:13.5px">Cualquier app que entienda MCP (LM Studio, Open WebUI, VS Code, Windsurf…) puede consultar Collie pegando esto en su configuración de servidores MCP. Con <span class="mono">COLLIE_PERFIL</span> solo verá lo de ese pack.</p>
        <div class="row"><select class="input" id="cx-sel" style="max-width:320px"><option value="">Toda la bóveda</option>${conectar.packs.map((p) => h`<option value="${p.slug}">Solo el pack «${p.titulo}»</option>`)}</select><button class="btn sm" id="cx-copy">${icon('copy')}Copiar</button></div>
        <pre class="snippet" id="cx-json">${JSON.stringify(conectar.general, null, 2)}</pre>
      </div>
      <div class="panel pad stack">
        <b>${icon('bot')} IAs en este equipo</b>
        ${st.destinos.map((d) => h`<div class="row"><span class="tag ${d.instalado ? 'risk-ok' : ''}"><span class="dot"></span>${d.instalado ? tr('Detectada') : tr('No encontrada')}</span><b>${d.nombre}</b><span class="faint">${d.fabricante}</span></div>`)}
      </div>
      <div class="panel pad stack">
        <b>${icon('book')} Bóveda</b>
        <div class="mono">${st.boveda}</div>
        <p class="muted" style="margin:0;font-size:13.5px">Es una carpeta normal de Markdown: ábrela como vault en Obsidian para editar con su editor, grafo y plugins. Collie y Obsidian pueden usarla a la vez.</p>
      </div>
      <div class="panel pad stack" style="grid-column:1/-1">
        <b>${icon('shield')} Revisión de seguridad <span class="faint" style="font-weight:400">(opcional)</span></b>
        <label class="toggle"><input type="checkbox" id="seg-toggle" ${raw(st.config.seguridad ? 'checked' : '')}><div><div class="t">Revisar las piezas antes de instalarlas</div><div class="s">Busca instrucciones ocultas, comandos peligrosos y dependencias sin fijar, y bloquea lo de riesgo alto. Añade la sección «Seguridad» al menú.</div></div></label>
      </div>
    </div>`,
    mount() {
      $$('input[name=dest]').forEach((r) => r.addEventListener('change', async () => {
        let body = { destino: r.value };
        if (r.value === 'real') {
          const d = await confirmar({ titulo: 'Escribir en tu equipo', texto: 'Collie modificará la configuración real de las IAs que elijas al aplicar un pack (con copia previa y botón de deshacer). Escribe ESCRIBIR EN MI EQUIPO para confirmar.', ok: 'Activar', peligro: true, cuerpo: '<input class="input" id="cf" autocomplete="off">' });
          if (!d) return route(true);
          body.confirmo = $('#cf', d).value;
        }
        try {
          await api('/config', { method: 'PUT', body });
          toast(r.value === 'real' ? 'Collie escribirá en tu equipo' : 'Modo pruebas activado');
          cargarEstado();
        } catch (e) {
          toast(e.message, 'bad');
          route(true);
        }
      }));
      $('#seg-toggle').addEventListener('change', async (ev) => {
        try {
          await api('/config', { method: 'PUT', body: { seguridad: ev.target.checked } });
          toast(ev.target.checked ? 'Revisión de seguridad activada' : 'Revisión de seguridad desactivada');
          cargarEstado();
        } catch (e) {
          toast(e.message, 'bad');
          route(true);
        }
      });
      const cxTxt = () => {
        const v = $('#cx-sel').value;
        return JSON.stringify(v ? conectar.packs.find((p) => p.slug === v).config : conectar.general, null, 2);
      };
      $('#cx-sel').addEventListener('change', () => ($('#cx-json').textContent = cxTxt()));
      $('#cx-copy').addEventListener('click', async () => (await navigator.clipboard.writeText(cxTxt()), toast('Copiado')));
      $('#sf').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const f = ev.target;
        try {
          await api('/secretos', { method: 'PUT', body: { nombre: f.nombre.value.trim(), valor: f.valor.value } });
          toast('Credencial actualizada');
          route(true);
        } catch (e) {
          toast(e.message, 'bad');
        }
      });
    },
  };
}

// ── Fuentes externas (Obsidian…) ───────────────────────────────────────────────
// ── Plugins de Claude Code ─────────────────────────────────────────────────────
const nombrePlugin = (id) => id.split('@')[0];
function pluginCard(pl, packs) {
  return h`<div class="card plugin" data-id="${pl.id}">
    <div class="card-h"><span class="ico-tile" data-tipo="pack">${icon('puzzle')}</span><div style="min-width:0"><div class="card-k">${pl.marketplace}${pl.categoria ? ` · ${pl.categoria}` : ''}</div><div class="card-t">${pl.nombre}</div></div></div>
    <p>${pl.descripcion || tr('Sin descripción.')}</p>
    <div class="card-f">
      ${pl.activoGlobal ? h`<span class="tag risk-medio" title="Lo ve Claude en todas las carpetas, salvo en los perfiles que lo apagan">${icon('globe')}activo en global</span>` : ''}
      ${pl.descargado ? h`<span class="tag risk-ok">${icon('check')}descargado${pl.version ? ` · ${pl.version}` : ''}</span>` : ''}
      ${pl.perfiles.map((x) => h`<span class="chip" data-tipo="pack">${x.titulo}</span>`)}
      <span class="spacer"></span>
      <button class="btn sm ghost" data-action="plugin-detalle" data-id="${pl.id}">${icon('eye')}Ver</button>
      <button class="btn sm primary" data-action="plugin-anadir" data-id="${pl.id}">${icon('plus')}Añadir a perfil</button>
    </div>
  </div>`;
}

async function viewPlugins() {
  const qs = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const q = qs.get('q') ?? '';
  const filtro = qs.get('ver') === 'todos' || q ? 'todos' : 'mios';
  const d = await api(`/plugins?filtro=${filtro === 'mios' ? 'mios' : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  return {
    html: h`
    <section class="hero"><div><h1>Biblioteca</h1><p><b>Plugins:</b> paquetes de Claude Code que traen skills, comandos, agentes y conectores de una vez. Añádelos a un perfil y solo estarán activos allí.</p></div>
      <div class="row"><input class="input" id="pl-q" type="search" placeholder="Buscar en ${d.total} plugins…" value="${q}" style="width:240px"></div></section>
    ${tabsBiblioteca('plugins')}
    <div class="row" style="margin-bottom:14px">
      <div class="seg"><button aria-pressed="${filtro === 'mios'}" data-action="ir" data-href="#/plugins">Los míos</button><button aria-pressed="${filtro === 'todos'}" data-action="ir" data-href="#/plugins?ver=todos">Catálogo completo</button></div>
      <span class="faint" style="font-size:13px">De tus marketplaces: ${d.marketplaces.map((m) => `${m.id} (${m.total})`).join(' · ')}</span>
    </div>
    ${d.activosGlobal.length ? h`<div class="alert alert-info" style="margin-bottom:14px">${icon('globe')}<div><b>Activos en global:</b> ${d.activosGlobal.map(nombrePlugin).join(', ')}. Claude los carga en todas partes, salvo en los perfiles aislados que no los incluyan: allí Collie los apaga.</div></div>` : ''}
    ${d.plugins.length ? h`<div class="grid">${d.plugins.map((pl) => pluginCard(pl))}</div>` : h`<div class="panel empty">${filtro === 'mios' ? raw(out(h`Aún no usas plugins. <a class="enlace" href="#/plugins?ver=todos">Mira el catálogo</a>.`)) : tr('Nada coincide con la búsqueda.')}</div>`}`,
    mount() {
      const inp = $('#pl-q');
      let t;
      inp.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          history.replaceState(null, '', `#/plugins${inp.value ? `?q=${encodeURIComponent(inp.value)}` : ''}`);
          route(true).then(() => {
            const i = $('#pl-q');
            i.focus();
            i.setSelectionRange(i.value.length, i.value.length);
          });
        }, 250);
      });
    },
  };
}

async function viewFuentes() {
  const [lista, packs] = await Promise.all([api('/fuentes'), api('/items?tipo=pack')]);
  const usadaPor = (id) => packs.filter((p) => p.fuentes?.includes(id));
  return {
    html: h`
    <section class="hero"><div><h1>Biblioteca</h1><p>Carpetas de notas que ya tienes (como tu Obsidian). Collie las lee <b>sin copiarlas ni tocarlas</b>; cada perfil decide cuáles ve su IA.</p></div></section>
    ${tabsBiblioteca('fuentes')}
    ${lista.length ? h`<div class="grid">${lista.map((f) => h`
      <a class="card" data-tipo="conocimiento" href="#/fuente/${f.id}">
        <div class="card-h"><span class="ico-tile" data-tipo="conocimiento">${icon('library')}</span><div style="min-width:0"><div class="card-k">${f.total} notas${f.privadasTotal ? ` · ${f.privadasTotal} privadas` : ''}</div><div class="card-t">${f.nombre}</div></div></div>
        <p class="mono" style="font-size:12px">${f.ruta}</p>
        <div class="card-f">${!f.disponible ? h`<span class="tag risk risk-alto">carpeta no disponible</span>` : ''}${f.privadas.map((x) => h`<span class="tag">${icon('lock')}${x}</span>`)}${f.excluir.map((x) => h`<span class="tag" style="text-decoration:line-through">${x}</span>`)}<span class="spacer"></span>${usadaPor(f.id).map((p) => h`<span class="chip" data-tipo="pack">${p.titulo}</span>`)}</div>
      </a>`)}</div>` : h`<div class="panel empty">Aún no hay fuentes conectadas.</div>`}

    <details class="avanzado" ${raw(lista.length ? '' : 'open')} style="margin-top:18px"><summary>${icon('plus')}Conectar otra carpeta</summary>
    <form id="ff" class="panel pad stack">
      <div class="two">
        <label class="field"><span>Nombre</span><input class="input" name="nombre" required placeholder="Ciber-brain"></label>
        <label class="field"><span>Carpeta</span><input class="input mono" name="ruta" required placeholder="/mnt/c/Users/tu/Obsidian/MiVault"><small>Ruta de la carpeta (en WSL, las de Windows empiezan por /mnt/c/…).</small></label>
        <label class="field"><span>Carpetas privadas</span><input class="input mono" name="privadas" placeholder="04-Programas"><small>Solo las verá un pack que lo permita expresamente. Separadas por comas.</small></label>
        <label class="field"><span>Carpetas a ignorar</span><input class="input mono" name="excluir" placeholder="99-Plantillas, Archivo"><small>Nunca se indexan.</small></label>
      </div>
      <label class="field"><span>Descripción (para la IA)</span><input class="input" name="descripcion" placeholder="Mi base de conocimiento de seguridad ofensiva: vulnerabilidades, payloads, metodología…"></label>
      <div class="row"><span class="spacer"></span><button class="btn primary">${icon('plus')}Conectar</button></div>
    </form></details>`,
    mount() {
      $('#ff').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const f = Object.fromEntries(new FormData(ev.target));
        try {
          const r = await api('/fuentes', { method: 'POST', body: { ...f, id: slugifyUI(f.nombre) } });
          toast(tr`Conectada: ${r.total} notas`);
          location.hash = `#/fuente/${r.id}`;
        } catch (e) {
          toast(e.message, 'bad');
        }
      });
    },
  };
}

const slugifyUI = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

async function viewFuente([id]) {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '').get('q') ?? '';
  const [lista, notas, packs] = await Promise.all([api('/fuentes'), api(`/fuentes/${id}/notas?privadas=1${q ? `&q=${encodeURIComponent(q)}` : ''}`), api('/items?tipo=pack')]);
  const f = lista.find((x) => x.id === id);
  if (!f) return { html: h`<div class="panel empty">Fuente no encontrada.</div>` };
  const porCarpeta = new Map();
  for (const n of notas) {
    const c = n.carpeta || tr('(raíz)');
    if (!porCarpeta.has(c)) porCarpeta.set(c, []);
    porCarpeta.get(c).push(n);
  }
  const packsCon = packs.filter((p) => p.fuentes?.includes(id));
  return {
    html: h`
    <div class="detail-h" data-tipo="conocimiento"><span class="ico-tile" data-tipo="conocimiento">${icon('library')}</span>
      <div style="flex:1"><div class="row" style="gap:8px"><span class="chip" data-tipo="conocimiento">Fuente · solo lectura</span><span class="tag">${f.total} notas</span></div><h1>${f.nombre}</h1><p class="mono" style="font-size:12.5px">${f.ruta}</p></div>
      <div class="row"><input class="input" id="fq" type="search" placeholder="Buscar en ${f.nombre}…" value="${q}" style="width:240px"><button class="btn danger" data-action="quitar-fuente" data-id="${id}">${icon('x')}Desconectar</button></div>
    </div>
    <div class="detail">
      <div class="stack">${[...porCarpeta].map(([c, ns]) => h`
        <details class="panel" ${raw(q || porCarpeta.size < 4 ? 'open' : '')} style="overflow:hidden">
          <summary class="dest-h" style="cursor:pointer">${icon(f.privadas.includes(c) ? 'lock' : 'folder')}${c}<span class="faint" style="font-weight:400;font-size:13px">${ns.length}</span>${f.privadas.includes(c) ? h`<span class="tag">privada</span>` : ''}</summary>
          <div class="links" style="padding:0 10px 10px">${ns.map((n) => h`<a href="#/fuente/${id}/n/${encodeURIComponent(n.ruta)}" data-tipo="conocimiento"><span class="dot"></span>${n.titulo}<span class="spacer"></span>${n.tipoNota ? h`<span class="faint" style="font-size:12px">${n.tipoNota}</span>` : ''}</a>`)}</div>
        </details>`)}
        ${!notas.length ? h`<div class="panel empty">Sin resultados.</div>` : ''}
      </div>
      <aside class="panel">
        <div class="aside-box"><h3>Acceso</h3>
          <p class="muted" style="margin:0 0 8px;font-size:13px">La IA solo consulta esta fuente en los perfiles que la incluyan, a través del conector de Collie de ese perfil.</p>
          <div class="links">${packsCon.length ? packsCon.map((p) => h`<a href="#/pack/${p.slug}" data-tipo="pack"><span class="dot"></span>${p.titulo}<span class="spacer"></span><span class="faint" style="font-size:12px">${p.accesoPrivado?.includes(id) ? tr('+ privadas') : tr('sin privadas')}</span></a>`) : h`<span class="faint">Ningún pack la usa todavía.</span>`}</div>
        </div>
        <div class="aside-box"><h3>Carpetas privadas</h3><div class="row">${f.privadas.length ? f.privadas.map((x) => h`<span class="tag">${icon('lock')}${x}</span>`) : h`<span class="faint">—</span>`}</div></div>
        <div class="aside-box"><h3>Ignoradas</h3><div class="row">${f.excluir.length ? f.excluir.map((x) => h`<span class="tag">${x}</span>`) : h`<span class="faint">—</span>`}</div></div>
      </aside>
    </div>`,
    mount() {
      const inp = $('#fq');
      let t;
      inp.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          history.replaceState(null, '', `#/fuente/${id}${inp.value ? `?q=${encodeURIComponent(inp.value)}` : ''}`);
          route(true).then(() => {
            const i = $('#fq');
            i?.focus();
            i?.setSelectionRange(i.value.length, i.value.length);
          });
        }, 250);
      });
    },
  };
}

async function viewNotaFuente([id, rutaEnc]) {
  const ruta = decodeURIComponent(rutaEnc);
  const n = await api(`/fuentes/${id}/nota?ruta=${encodeURIComponent(ruta)}`);
  const mapa = new Map(n.enlaces.map((e) => [e.ref.toLowerCase(), e]));
  const res = (ref) => {
    const e = mapa.get(ref.toLowerCase());
    return e?.ruta ? { id: e.ruta, titulo: e.titulo, tipo: 'conocimiento', href: `#/fuente/${id}/n/${encodeURIComponent(e.ruta)}` } : null;
  };
  const props = Object.entries(parseFm(n.texto)).filter(([k]) => !['titulo', 'title'].includes(k));
  return {
    html: h`
    <div class="detail-h" data-tipo="conocimiento"><span class="ico-tile" data-tipo="conocimiento">${icon('book')}</span>
      <div style="flex:1"><div class="row" style="gap:8px"><a class="chip" data-tipo="conocimiento" href="#/fuente/${id}">${icon('library')}${id}</a>${n.privada ? h`<span class="tag">${icon('lock')}privada</span>` : ''}${n.tags.map((t) => h`<span class="tag">#${t}</span>`)}</div><h1>${n.titulo}</h1><p class="mono" style="font-size:12.5px">${n.ruta}</p></div>
    </div>
    <div class="detail">
      <article class="panel md">${raw(renderMarkdown(n.cuerpo, res))}</article>
      <aside class="panel">
        ${props.length ? h`<div class="aside-box"><h3>Propiedades</h3><dl class="props">${props.map(([k, v]) => h`<dt>${k}</dt><dd>${typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd>`)}</dl></div>` : ''}
        <div class="aside-box"><h3>Enlaza a</h3><div class="links">${n.enlaces.length ? n.enlaces.map((e) => e.ruta ? h`<a href="#/fuente/${id}/n/${encodeURIComponent(e.ruta)}" data-tipo="conocimiento"><span class="dot"></span>${e.titulo}</a>` : h`<span class="faint">✕ ${e.ref}</span>`) : h`<span class="faint">—</span>`}</div></div>
        <div class="aside-box"><p class="faint" style="margin:0;font-size:12.5px">Solo lectura: edítala en Obsidian. La IA la lee con <span class="mono">collie_leer("${n.id}")</span>.</p></div>
      </aside>
    </div>`,
  };
}

// frontmatter mínimo para mostrar propiedades (el servidor ya validó el contenido)
function parseFm(t) {
  const m = String(t).match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const o = {};
  for (const l of m[1].split('\n')) {
    const kv = l.match(/^([\w-]+):\s*(.*)$/);
    if (kv && kv[2]) o[kv[1]] = kv[2].replace(/^["']|["']$/g, '');
  }
  return o;
}

// ── Importar ───────────────────────────────────────────────────────────────────
async function viewImportar() {
  const d = await api('/importar');
  const nuevas = d.skills.filter((s) => !s.enBoveda);
  const nuevosM = d.mcps.filter((m) => !m.enBoveda);
  return {
    html: h`
    <section class="hero"><div><h1>Importar lo que ya tienes</h1><p>Collie ha mirado (solo lectura) las skills y conectores que ya usan tus IAs. Elige cuáles traer a la bóveda para meterlos en tus packs. No se borra nada de donde están.</p></div></section>
    <div class="alert alert-info" style="margin-bottom:16px">${icon('alert')}<div>Si una skill sigue también en tu configuración global, la IA la verá en todas partes. Para aislarla del todo en un perfil, cuando la tengas en un pack quítala de la carpeta global.</div></div>
    <form id="imp" class="stack">
      <div class="panel" style="overflow:hidden">
        <div class="dest-h">${icon('sparkles')}Skills <span class="faint" style="font-weight:400;font-size:13px">${nuevas.length} nuevas de ${d.skills.length}</span><span class="spacer"></span>
          <label class="row faint" style="font-size:13px;font-weight:400"><input type="checkbox" id="todas-sk"> Todas</label></div>
        <div style="max-height:420px;overflow:auto">${d.skills.map((s) => h`
          <label class="tl-item" style="cursor:pointer;grid-template-columns:28px 1fr">
            <input type="checkbox" name="sk" value="${s.origen}|${s.carpeta}" ${raw(s.enBoveda ? 'disabled' : '')} style="width:17px;height:17px;accent-color:var(--accent)">
            <div><div class="row"><b>${s.slug}</b><span class="tag">${s.origenNombre}</span>${s.enBoveda ? h`<span class="tag risk-ok">ya en la bóveda</span>` : riskChip(s.riesgo)}</div><div class="tl-meta">${s.descripcion}</div></div>
          </label>`)}</div>
      </div>
      <div class="panel" style="overflow:hidden">
        <div class="dest-h">${icon('plug')}Conectores MCP <span class="faint" style="font-weight:400;font-size:13px">${nuevosM.length} nuevos de ${d.mcps.length}</span></div>
        ${d.mcps.map((m) => h`
          <label class="tl-item" style="cursor:pointer;grid-template-columns:28px 1fr">
            <input type="checkbox" name="mc" value="${m.nombre}" ${raw(m.enBoveda ? 'disabled' : '')} style="width:17px;height:17px;accent-color:var(--accent)">
            <div><div class="row"><b>${m.nombre}</b><span class="tag">${m.transporte === 'stdio' ? 'local' : m.transporte}</span>${m.origenes.map((o) => h`<span class="tag">${o}</span>`)}${m.enBoveda ? h`<span class="tag risk-ok">ya en la bóveda</span>` : ''}${m.conValores ? h`<span class="tag">${icon('lock')}tiene secretos</span>` : ''}</div>
            <div class="tl-meta mono">${m.command ? `${m.command} ${m.args.join(' ')}` : m.url}</div></div>
          </label>`)}
        <label class="row" style="padding:12px 16px;border-top:1px solid var(--line-soft);font-size:13px"><input type="checkbox" id="copsec"> Copiar también los valores secretos a Credenciales (<span class="mono">.collie/secretos.json</span>, nunca a la bóveda)</label>
      </div>
      <div class="row"><span class="spacer"></span><button class="btn primary">${icon('download')}Importar selección</button></div>
    </form>`,
    mount() {
      $('#todas-sk').addEventListener('change', (ev) => $$('input[name=sk]:not(:disabled)').forEach((c) => (c.checked = ev.target.checked)));
      $('#imp').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const skills = $$('input[name=sk]:checked').map((c) => {
          const [origen, carpeta] = c.value.split('|');
          return { origen, carpeta };
        });
        const mcps = $$('input[name=mc]:checked').map((c) => c.value);
        if (!skills.length && !mcps.length) return toast('Marca algo para importar', 'bad');
        try {
          const r = await api('/importar', { method: 'POST', body: { skills, mcps, copiarSecretos: $('#copsec').checked } });
          toast(tr`Importadas ${r.hechos.length} pieza(s)${r.omitidos.length ? tr` · ${r.omitidos.length} omitidas` : ''}`);
          route(true);
        } catch (e) {
          toast(e.message, 'bad');
        }
      });
    },
  };
}

// ── Acciones (delegación de eventos) ───────────────────────────────────────────
async function enviarOrden(tipo, args, { confirmarTexto } = {}) {
  if (confirmarTexto) {
    const d = await confirmar({ titulo: 'Enviar a Claude', texto: 'Esto es lo que recibirá tu sesión de Claude Code:', ok: 'Enviar', cuerpo: `<pre class="snippet" style="max-height:240px">${esc(confirmarTexto)}</pre>` });
    if (!d) return;
  }
  try {
    const r = await api('/canal', { method: 'POST', body: { tipo, args, perfil: null } });
    toast(r.conectado ? 'Enviado a Claude: lo que cree llegará como borrador' : 'En cola: se enviará cuando conectes Claude (Ajustes)');
    return true;
  } catch (e) {
    toast(e.message, 'bad');
  }
}

const ACCIONES = {
  ir: (el) => (location.hash = el.dataset.href),
  tutorial: () => abrirCentro(),
  idioma: () => cambiarIdioma(),
  async 'cambiar-categoria'(el) {
    const [cat, todos, it] = await Promise.all([AREAS_CACHE ?? api('/categorias'), api('/items?tipo=skill'), api(`/items/${el.dataset.id}`)]);
    AREAS_CACHE = cat;
    const existentes = [...new Set(todos.map((x) => x.clase?.categoria).filter(Boolean))].sort();
    const d = await confirmar({
      titulo: 'Categoría de la skill',
      texto: tr`«${it.titulo}». Se guarda en Collie; la skill no se modifica.`,
      ok: 'Guardar',
      cuerpo: crudo`<div class="stack"><label class="field"><span>Categoría</span><select class="input" id="cc-area">${cat.areas.map((a) => `<option value="${esc(a.id)}" ${a.id === it.clase.area ? 'selected' : ''}>${esc(tr(a.nombre))}</option>`).join('')}</select></label>
        <label class="field"><span>Subgrupo (opcional)</span><input class="input" id="cc-cat" list="cc-list" value="${esc(it.clase.categoria ?? '')}" placeholder="p. ej. Reconocimiento, Favoritas…"><datalist id="cc-list">${existentes.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label>
        ${it.clase.manual ? crudo`<label class="row faint" style="font-size:13px"><input type="checkbox" id="cc-auto"> Volver a la clasificación automática</label>` : ''}</div>`,
    });
    if (!d) return;
    const auto = $('#cc-auto', d)?.checked;
    await api(`/items/${el.dataset.id}/categoria`, { method: 'PUT', body: auto ? { area: null } : { area: $('#cc-area', d).value, categoria: $('#cc-cat', d).value } });
    toast('Categoría guardada');
    route(true);
  },
  vista(el) {
    guardarPref(`vista-${el.dataset.tipo}`, el.dataset.v);
    route(true);
  },
  async 'plugin-anadir'(el) {
    const packs = (await api('/items?tipo=pack')).filter((p) => !p.tags.includes('demo'));
    const id = el.dataset.id;
    const d = await confirmar({ titulo: tr`Añadir «${nombrePlugin(id)}»`, texto: 'Elige el perfil. Solo estará activo cuando abras ese perfil.', ok: 'Añadir', cuerpo: `<select class="input" id="pl-pack">${packs.map((p) => `<option value="${esc(p.slug)}" ${p.plugins?.includes(id) ? 'disabled' : ''}>${esc(p.titulo)}${p.plugins?.includes(id) ? tr(' (ya lo tiene)') : ''}</option>`).join('')}</select>` });
    if (!d) return;
    const slug = $('#pl-pack', d).value;
    await api(`/packs/${slug}/plugins`, { method: 'POST', body: { id } });
    PACK_STATE.delete(slug);
    toast('Añadido. Se activará al abrir el perfil.');
    route(true);
  },
  async 'plugin-quitar'(el) {
    await api(`/packs/${el.dataset.slug}/plugins`, { method: 'POST', body: { id: el.dataset.id, quitar: true } });
    PACK_STATE.delete(el.dataset.slug);
    toast('Quitado del perfil');
    route(true);
  },
  async 'plugin-detalle'(el) {
    const p = await api(`/plugins/detalle?id=${encodeURIComponent(el.dataset.id)}`);
    const a = p.analisis;
    const partes = a.revisable ? [a.skills && `${a.skills} skills`, a.comandos && tr`${a.comandos} comandos`, a.agentes && tr`${a.agentes} agentes`, a.mcp.length && tr`${a.mcp.length} conectores`, a.hooks && 'hooks'].filter(Boolean).join(' · ') : '';
    await confirmar({
      titulo: p.nombre,
      texto: p.descripcion || '',
      ok: 'Cerrar',
      cuerpo: out(h`<div class="stack" style="font-size:13.5px">
        <div class="row"><span class="tag">${p.marketplace}</span>${p.version ? h`<span class="tag">v${p.version}</span>` : ''}${p.autor ? h`<span class="faint">${p.autor}</span>` : ''}${riskChip(a.revisable ? a.nivel : null)}</div>
        ${a.revisable ? h`<div><b>Trae:</b> ${partes || tr('nada reconocible')}</div>
          ${a.hallazgos.length ? h`<div style="max-height:220px;overflow:auto">${a.hallazgos.map((f) => h`<div class="finding"><span class="tag risk risk-${f.nivel}">${tr(f.nivel)}</span><div>${trServidor(f.msg)}<div class="where">${f.origen}${f.linea ? `:${f.linea}` : ''}</div></div></div>`)}</div>` : h`<div class="ok-line">${icon('shield')}Sin hallazgos en sus textos</div>`}`
        : h`<div class="faint">${trServidor(a.motivo)}</div>`}
        <div class="faint">Id: <span class="mono">${p.id}</span></div></div>`),
    });
  },
  async 'plugins-aislar'(el) {
    await api(`/packs/${el.dataset.slug}/plugins`, { method: 'POST', body: { aislar: el.checked } });
    PACK_STATE.delete(el.dataset.slug);
    route(true);
  },
  'abrir-perfil': (el) => abrirLanzador(el.dataset.slug, { directo: true }).then(() => location.hash.startsWith('#/pack/') && route(true)),
  'config-lanzador': (el) => abrirLanzador(el.dataset.slug),
  async aprobar(el) {
    const [t, s] = el.dataset.id.split('/');
    await api(`/items/${t}/${s}/aprobar`, { method: 'POST' });
    toast('Aprobada: ya puede instalarse');
    route(true);
  },
  async plan(el) {
    const slug = el.dataset.slug;
    const S = PACK_STATE.get(slug);
    el.disabled = true;
    try {
      S.plan = await api(`/packs/${slug}/plan`, { method: 'POST', body: { destinos: [...S.sel], alcance: S.alcance } });
      S.ultima = null;
      pintarPlan(slug, S.plan);
      $('#plan').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      toast(e.message, 'bad');
    } finally {
      el.disabled = false;
    }
  },
  async aplicar(el) {
    const slug = el.dataset.slug;
    const S = PACK_STATE.get(slug);
    const forzar = $('#forzar')?.checked ?? false;
    if (S.plan.bloqueado && !forzar) return toast('Marca la casilla de riesgo o revisa las piezas', 'bad');
    try {
      const lanzar = S.plan.lanzar;
      S.ultima = await api(`/packs/${slug}/aplicar`, { method: 'POST', body: { destinos: [...S.sel], forzar, alcance: S.alcance } });
      S.plan = await api(`/packs/${slug}/plan`, { method: 'POST', body: { destinos: [...S.sel], alcance: S.alcance } });
      S.plan.lanzar = S.plan.lanzar?.length ? S.plan.lanzar : lanzar;
      toast(tr`Pack instalado (${S.ultima.ficheros.length} ficheros)`);
      await route(true);
      $('#plan')?.scrollIntoView({ block: 'start' });
    } catch (e) {
      toast(e.message, 'bad');
    }
  },
  async deshacer(el) {
    const slug = el.dataset.slug;
    const S = PACK_STATE.get(slug);
    try {
      await api(`/aplicaciones/${el.dataset.id}/deshacer`, { method: 'POST' });
      S.ultima = null;
      S.plan = await api(`/packs/${slug}/plan`, { method: 'POST', body: { destinos: [...S.sel], alcance: S.alcance } });
      toast('Deshecho: todo vuelve a como estaba');
      await route(true);
    } catch (e) {
      toast(e.message, 'bad');
    }
  },
  alcance(el) {
    const S = PACK_STATE.get(el.dataset.slug);
    S.alcance = el.dataset.v;
    S.plan = null;
    S.ultima = null;
    route(true);
  },
  async retirar(el) {
    const plan = await api('/instalaciones/retirar/plan', { method: 'POST', body: { clave: el.dataset.clave } });
    const n = plan.cambios.filter((c) => c.accion !== 'sin cambios');
    const lista = n.map((c) => `<div class="mono" style="font-size:12px"><span class="act act-${esc(c.accion)}">${esc(tr(c.accion))}</span> ${esc(c.ruta)}</div>`).join('');
    const d = await confirmar({ titulo: tr`Retirar «${plan.pack.titulo}»`, texto: tr`Se quitará solo lo que instaló Collie (${plan.alcance}, ${n.length} fichero(s)). Lo tuyo no se toca y se puede deshacer.`, ok: 'Retirar', peligro: true, cuerpo: `<div style="max-height:220px;overflow:auto;display:flex;flex-direction:column;gap:4px">${lista}</div>` });
    if (!d) return;
    const reg = await api('/instalaciones/retirar', { method: 'POST', body: { clave: el.dataset.clave } });
    const S = PACK_STATE.get(plan.pack.slug);
    if (S) Object.assign(S, { ultima: reg, plan: null });
    toast('Retirado (puedes deshacerlo desde el pack)');
    route(true);
  },
  async triaje(el) {
    const d = await confirmar({ titulo: 'Marcar como falso positivo', texto: 'Los hallazgos actuales de esta pieza dejarán de bloquear su instalación. Si la pieza cambia, tendrás que revisarla de nuevo.', ok: 'Aceptar hallazgos', cuerpo: crudo`<textarea class="input" id="motivo" placeholder="Motivo: p. ej. son payloads de ejemplo de una skill de pentesting"></textarea>` });
    if (!d) return;
    await api('/triaje', { method: 'POST', body: { id: el.dataset.id, motivo: $('#motivo', d).value } });
    toast('Hallazgos aceptados');
    route(true);
  },
  'retirar-confirmar': (el) => ACCIONES.retirar(el),
  async 'borrar-perfil'(el) {
    const n = Number(el.dataset.instalado);
    const d = await confirmar({
      titulo: tr`Borrar «${el.dataset.titulo}»`,
      texto: tr`${n ? tr('Primero se quita de tus IAs, solo lo que instaló Collie: lo tuyo no se toca. ') : ''}Sus skills, herramientas y notas no se borran: siguen en la Biblioteca. La ficha del perfil se guarda en .collie/papelera por si la necesitas.`,
      ok: 'Borrar perfil',
      peligro: true,
    });
    if (!d) return;
    try {
      const r = await api(`/packs/${el.dataset.slug}`, { method: 'DELETE' });
      PACK_STATE.delete(el.dataset.slug);
      ESTADO = null;
      toast(r.retiradas.length ? 'Perfil borrado y retirado de tus IAs' : 'Perfil borrado');
      location.hash = '#/';
    } catch (e) {
      toast(e.message, 'bad');
    }
  },
  async 'quitar-fuente'(el) {
    const d = await confirmar({ titulo: 'Desconectar fuente', texto: 'Collie dejará de indexarla. Tus notas no se tocan.', ok: 'Desconectar', peligro: true });
    if (!d) return;
    await api(`/fuentes/${el.dataset.id}`, { method: 'DELETE' });
    toast('Fuente desconectada');
    location.hash = '#/fuentes';
  },
  async 'revocar-triaje'(el) {
    const [t, s] = el.dataset.id.split('/');
    await api(`/triaje/${t}/${s}`, { method: 'DELETE' });
    toast('Aceptación revocada');
    route(true);
  },
  orden(el) {
    const v = $(`#${el.dataset.src}`).value.trim();
    if (!v) return toast('Escribe algo primero', 'bad');
    enviarOrden(el.dataset.tipo, { [el.dataset.arg]: v }, { confirmarTexto: el.dataset.tipo === 'prompt' ? v : null }).then((ok) => ok && ($(`#${el.dataset.src}`).value = ''));
  },
  async 'pedir-mejora'(el) {
    const d = await confirmar({ titulo: 'Mejorar con Claude', texto: 'Claude propondrá una versión nueva como borrador (no sobrescribe la actual). ¿Alguna indicación?', ok: 'Pedir', cuerpo: crudo`<textarea class="input" id="ind" placeholder="Opcional: más corta, añade ejemplos…"></textarea>` });
    if (!d) return;
    const ins = $('#ind', d).value.trim();
    enviarOrden('mejorar', { id: el.dataset.id, ...(ins ? { instrucciones: ins } : {}) });
  },
  'pedir-revision': (el) => enviarOrden('revisar-seguridad', { id: el.dataset.id }),
  async recomendar() {
    const d = await confirmar({ titulo: '¿Qué pack me conviene?', texto: 'Cuéntale a Claude a qué te dedicas y qué tareas haces con la IA.', ok: 'Preguntar', cuerpo: crudo`<textarea class="input" id="perf" placeholder="Soy administrativa en una gestoría: correos, facturas, resúmenes de normativa…"></textarea>` });
    if (!d) return;
    const p = $('#perf', d).value.trim();
    if (p) enviarOrden('recomendar-pack', { perfil: p });
  },
  async copiar(el) {
    await navigator.clipboard.writeText(el.dataset.text);
    toast(el.dataset.msg || 'Copiado');
  },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || !ACCIONES[el.dataset.action]) return;
  ev.preventDefault();
  Promise.resolve(ACCIONES[el.dataset.action](el, ev)).catch((e) => toast(e.message, 'bad'));
});

// ── Paleta de comandos (Ctrl/⌘ K) ──────────────────────────────────────────────
const pal = $('#palette');
let palItems = [];
let palSel = 0;
async function abrirPaleta() {
  palItems = await api('/items');
  $('#palette-q').value = '';
  pintarPaleta();
  pal.showModal();
  $('#palette-q').focus();
}
function pintarPaleta() {
  const q = $('#palette-q').value.toLowerCase().trim();
  const vistas = [
    { id: 'v-nueva', titulo: tr('Nueva pieza'), descripcion: tr('Crear'), href: '#/nueva', icono: 'plus', tipo: 'pack' },
  ];
  const lista = [...palItems.map((x) => ({ ...x, href: x.tipo === 'pack' ? `#/pack/${x.slug}` : `#/item/${x.id}` })), ...vistas]
    .filter((x) => !q || `${x.titulo} ${x.descripcion} ${(x.tags ?? []).join(' ')}`.toLowerCase().includes(q))
    .slice(0, 12);
  palSel = Math.min(palSel, Math.max(0, lista.length - 1));
  $('#palette-list').innerHTML = out(lista.map((x, i) => h`<li role="option" aria-selected="${i === palSel}"><a href="${x.href}">${tile(x)}<div><div>${x.titulo}</div><small>${TIPOS[x.tipo]?.one ?? ''} · ${x.descripcion}</small></div></a></li>`));
}
$('#open-palette').addEventListener('click', abrirPaleta);
$('#palette-q').addEventListener('input', () => ((palSel = 0), pintarPaleta()));
$('#palette-q').addEventListener('keydown', (ev) => {
  const n = $$('#palette-list li').length;
  if (ev.key === 'ArrowDown') palSel = (palSel + 1) % n;
  else if (ev.key === 'ArrowUp') palSel = (palSel - 1 + n) % n;
  else if (ev.key === 'Enter') {
    const a = $$('#palette-list li a')[palSel];
    if (a) {
      location.hash = a.getAttribute('href');
      pal.close();
    }
    return;
  } else return;
  ev.preventDefault();
  pintarPaleta();
});
pal.addEventListener('click', (ev) => {
  if (ev.target === pal || ev.target.closest('a')) pal.close();
});
document.addEventListener('keydown', (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
    ev.preventDefault();
    pal.open ? pal.close() : abrirPaleta();
  }
});

// ── Router ─────────────────────────────────────────────────────────────────────
const RUTAS = [
  [/^#?\/?$/, viewHome],
  [/^#\/biblioteca(?:\/(\w+))?(?:\?.*)?$/, viewLibrary],
  [/^#\/item\/(\w+)\/([a-z0-9-]+)\/editar$/, viewEdit],
  [/^#\/item\/(\w+)\/([a-z0-9-]+)$/, viewItem],
  [/^#\/packs$/, viewPacks],
  [/^#\/pack\/([a-z0-9-]+)$/, viewPack],
  [/^#\/pack\/([a-z0-9-]+)\/piezas$/, viewPiezas],
  [/^#\/seguridad$/, viewSecurity],
  [/^#\/nueva(?:\/(\w+))?$/, viewNew],
  [/^#\/ajustes$/, viewSettings],
  [/^#\/fuentes$/, viewFuentes],
  [/^#\/fuente\/([a-z0-9-]+)\/n\/(.+)$/, viewNotaFuente],
  [/^#\/fuente\/([a-z0-9-]+)(?:\?.*)?$/, viewFuente],
  [/^#\/importar$/, viewImportar],
  [/^#\/plugins(?:\?.*)?$/, viewPlugins],
];
let actual = null;
let seq = 0;
async function route(soft = false) {
  const hash = location.hash || '#/';
  const my = ++seq;
  const cargando = setTimeout(() => {
    if (my === seq && !soft) $('#view').innerHTML = '<div class="skeleton" style="height:64px;margin-bottom:16px"></div><div class="grid"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
  }, 120);
  for (const [re, fn] of RUTAS) {
    const m = hash.match(re);
    if (!m) continue;
    try {
      const v = await fn(m.slice(1).filter((x) => x !== undefined)).finally(() => clearTimeout(cargando));
      if (my !== seq) return;
      const swap = () => {
        actual?.unmount?.();
        $('#view').innerHTML = out(v.html);
        actual = v;
        v.mount?.();
        pintarNav();
        if (!soft) window.scrollTo(0, 0);
      };
      if (document.startViewTransition && !soft && actual && document.visibilityState === 'visible') document.startViewTransition(swap);
      else swap();
    } catch (e) {
      $('#view').innerHTML = out(h`<div class="panel empty">${icon('alert')} ${e.message}</div>`);
    }
    return;
  }
  location.hash = '#/';
}

window.addEventListener('hashchange', () => route());
traducirDocumento();
cargarEstado().then(() => route()).then(autoArranque);
setInterval(() => cargarEstado().catch(() => {}), 5000);
