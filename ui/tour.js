// Tutorial guiado: recorre la interfaz paso a paso, resaltando cada parte. Sin dependencias.
// El progreso (guías hechas y por dónde ibas) se guarda en localStorage: solo comodidad, si falla el tutorial sigue funcionando.

import { crudo, tr } from './idioma.js';

const CLAVE = 'collie-tutorial-v1';
const leer = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) ?? {};
  } catch {
    return {};
  }
};
const guardar = (p) => {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(p));
  } catch {}
};
const progreso = () => ({ hechas: {}, visto: false, ...leer() });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Mini-marcado para los textos: **negrita**, `código`, saltos de línea.
const fmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');

// ── Guías ──────────────────────────────────────────────────────────────────────
// Paso: { cap, ruta?, sel?, titulo, texto, accion?: 'click', espera?, interactivo?, opcional?, lado? }
//  - cap: la zona de la app de la que habla el paso (se muestra junto al número de paso).
//  - sel: selector (o lista de selectores; vale el primero que exista). Sin sel → tarjeta centrada.
//  - accion 'click': hay que pulsar lo resaltado para avanzar (con «Hacerlo por mí» de escape).
//  - espera: selector que debe aparecer tras el clic antes de seguir.
//  - interactivo: se puede tocar lo resaltado, pero se avanza con «Siguiente».

const pasosPerfil = (slug, nombre, queVe) => [
  {
    cap: 'Tu perfil',
    ruta: '#/',
    titulo: tr`Un perfil solo para ${nombre}`,
    texto: tr`La idea: que tu IA trabaje **solo** con lo de ${nombre}.\n\nCada perfil es una **carpeta**. Si abres Claude en esa carpeta, solo ve lo de ese perfil.`,
  },
  { cap: 'Tu perfil', ruta: '#/', sel: [`.perfil[data-slug="${slug}"] .perfil-h`, '.perfil .perfil-h'], titulo: 'Este es el perfil', texto: '**Haz clic** en su nombre para abrirlo.', accion: 'click', espera: '[data-tour="componentes"]' },
  { cap: 'Tu perfil', sel: '[data-tour="componentes"]', titulo: '1 · Qué sabrá tu IA', texto: tr`Lo único que verá: ${queVe}.\nPulsa un grupo si quieres ver qué hay dentro.`, interactivo: true },
  { cap: 'Tu perfil', sel: '[data-tour="destinos"]', titulo: '2 · Con qué IA', texto: 'Marca dónde lo quieres. Con **Claude Code** basta.', interactivo: true },
  { cap: 'Abrir', sel: '[data-tour="instalar"]', titulo: '3 · Abrir', texto: 'Pulsa **Abrir** y Collie lo prepara y abre tu IA **ya dentro del perfil**.\nCon **Elegir carpeta y programa** decides dónde (p. ej. la carpeta de un proyecto) y con qué (terminal, VS Code…).', interactivo: true },
  {
    cap: 'Abrir',
    titulo: 'Cada día, un clic',
    texto: 'En **Mis perfiles**, **Abrir** lo abre con lo último que elegiste. El botón de ajustes de al lado cambia la carpeta o el programa.\n\n¿Otra tarea a la vez? Abre otro perfil: van en ventanas distintas y no se mezclan.\n\nOjo: lo que tengas en `~/.claude/skills` lo ven todos los perfiles. Para aislar del todo, deja tus skills solo dentro del perfil.',
  },
];

export const GUIAS = {
  completo: {
    titulo: 'Visita guiada',
    sub: 'Las 3 zonas de Collie',
    min: 2,
    pasos: [
      { cap: 'Mis perfiles', ruta: '#/', titulo: 'Hola, soy Collie', texto: 'Te ayudo a tener **una IA preparada para cada tarea**, sin que se mezclen.\n\nUsa **→** para avanzar y **Esc** para salir.' },
      { cap: 'Mis perfiles', sel: '#nav', titulo: 'Tres zonas', texto: '**Mis perfiles**: lo que usarás cada día.\n**Biblioteca**: tus piezas.\n**Ajustes**: dónde escribe Collie y cómo conectar Claude.\nDebajo, herramientas que usarás poco.', lado: 'right' },
      { cap: 'Mis perfiles', sel: '[data-tour="perfiles"] .perfil', titulo: 'Un perfil, una tarea', texto: 'Por ejemplo **Oficina** para correos y documentos, o uno para cada proyecto. Cada uno lleva sus skills, herramientas y notas, y tiene su color.' },
      { cap: 'Mis perfiles', sel: '[data-tour="perfiles"] .perfil .perfil-f', titulo: 'Abrir', texto: 'Un clic: Collie prepara el perfil y abre tu IA (terminal, VS Code…) ya dentro.\nEl botón de ajustes elige carpeta y programa, y se recuerda para la próxima vez.' },
      { cap: 'Mis perfiles', sel: '[data-tour="nuevo-perfil"]', titulo: 'Crea los tuyos', texto: 'Para cualquier otra tarea, crea un perfil y elige qué lleva.' },
      { cap: 'Biblioteca', sel: '#nav a[href="#/biblioteca/skill"]', titulo: 'La Biblioteca', texto: '**Haz clic.** Aquí están las piezas con las que se montan los perfiles.', accion: 'click', espera: '[data-tour="tabs"]' },
      { cap: 'Biblioteca', sel: '[data-tour="tabs"]', titulo: 'Tipos de pieza', texto: '**Skills**: habilidades. **Herramientas**: programas que la IA puede usar (navegador, tus ficheros…). **Métodos**: cómo trabajas. **Notas**. **Plugins**: paquetes de Claude Code. Y **Tu Obsidian**, conectado sin copiarlo.\n\nLos puntos de color de cada pieza dicen en qué perfiles está.' },
      { cap: 'Biblioteca', sel: '[data-tour="importar"]', titulo: 'Trae lo que ya tienes', texto: '**Importar** recoge las skills y herramientas que ya usan tus IAs.' },
      { cap: 'Ajustes', sel: '#nav a[href="#/ajustes"]', titulo: 'Ajustes', texto: '**Haz clic.**', accion: 'click', espera: '[data-tour="modo"]' },
      { cap: 'Ajustes', sel: '[data-tour="modo"]', titulo: 'Pruebas o de verdad', texto: 'Ahora Collie escribe en una **carpeta de pruebas**. Cuando te fíes, elige **«Mi equipo de verdad»**. Siempre se puede deshacer.' },
      { cap: 'Ajustes', titulo: 'Eso es todo', texto: 'Ya conoces lo importante.\n\nSi quieres, sigue con **Tu perfil de oficina** para ver uno por dentro, o con **Crear un perfil** para montar el tuyo.' },
    ],
  },
  oficina: {
    titulo: 'Tu perfil de oficina',
    sub: 'Correos, actas y documentos, sin nada más',
    min: 2,
    pasos: pasosPerfil('oficina', tr('la oficina'), tr('las skills para redactar correos, preparar actas, resumir documentos y analizar hojas de cálculo')),
  },
  crear: {
    titulo: 'Crear un perfil',
    sub: 'Uno nuevo para tu tarea, de cero',
    min: 3,
    pasos: [
      { cap: 'Crear', ruta: '#/', titulo: 'Un perfil para tu tarea', texto: 'Vamos a montar uno desde cero: por ejemplo **Informes mensuales** o **Atención a clientes**.\n\nNo hace falta acabarlo: puedes salir con **Esc** cuando quieras.' },
      { cap: 'Crear', ruta: '#/', sel: '[data-tour="nuevo-perfil"]', titulo: 'Crear perfil', texto: '**Haz clic** aquí.', accion: 'click', espera: '.sel-campo' },
      { cap: 'Crear', sel: '#nf [name="titulo"]', titulo: 'Ponle nombre', texto: 'Algo que reconozcas de un vistazo. La descripción de debajo es opcional.', interactivo: true },
      { cap: 'Crear', sel: '#nf .colores', titulo: 'Elige su color', texto: 'Lo distingue en **Mis perfiles** y en la **Biblioteca**. El dibujo de fondo de la tarjeta se genera solo a partir del nombre.', interactivo: true },
      { cap: 'Qué lleva', sel: '.sel-campo .sel-tabs', titulo: 'Qué sabrá tu IA', texto: 'Elige las piezas por tipo: **skills**, **herramientas**, **métodos**, **notas** y **fuentes** como tu Obsidian. El número de cada pestaña dice cuántas llevas.', interactivo: true },
      { cap: 'Qué lleva', sel: '.sel-campo .sel-pane:not([hidden])', titulo: 'Por categorías', texto: 'Las skills van agrupadas (Ofimática, Programación…). La casilla de cada grupo lo elige entero.\nPara ir directo, usa el **buscador** de arriba; **Solo las elegidas** te deja repasar lo que llevas.', interactivo: true },
      { cap: 'Qué lleva', sel: '.sel-campo .sel-barra', titulo: 'Crear perfil', texto: 'Cuando lo tengas, pulsa **Crear perfil**. Te lleva a su página para elegir **con qué IA** y **abrirlo**.', interactivo: true },
      { cap: 'Qué lleva', titulo: 'Se puede cambiar siempre', texto: 'Desde la página del perfil, **Elegir qué lleva** vuelve a este mismo selector.\n\nLo que no elijas no lo verá tu IA en ese perfil.' },
    ],
  },
};

// ── Motor ──────────────────────────────────────────────────────────────────────
let T = null; // { id, i, el, raf, capas }

const nodo = (tag, cls, html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function buscar(sel) {
  if (!sel) return null;
  for (const s of [].concat(sel)) {
    const e = document.querySelector(s);
    if (e && e.getClientRects().length) return e;
  }
  return null;
}
async function esperar(sel, ms = 5000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    const e = buscar(sel);
    if (e) return e;
    await dormir(80);
  }
  return null;
}

function montarCapas() {
  const raiz = nodo('div', 'tour');
  raiz.innerHTML = crudo`
    <div class="tour-bloq" data-b="t"></div><div class="tour-bloq" data-b="r"></div><div class="tour-bloq" data-b="b"></div><div class="tour-bloq" data-b="l"></div>
    <div class="tour-spot"><i></i></div>
    <section class="tour-card" role="dialog" aria-live="polite" aria-label="Tutorial"></section>`;
  document.body.append(raiz);
  return {
    raiz,
    bloq: [...raiz.querySelectorAll('.tour-bloq')],
    spot: raiz.querySelector('.tour-spot'),
    card: raiz.querySelector('.tour-card'),
  };
}

function pintarTarjeta(m, i, el) {
  const paso = m.pasos[i];
  const c = T.capas.card;
  const ultimo = i === m.pasos.length - 1;
  const pct = Math.round(((i + 1) / m.pasos.length) * 100);
  c.dataset.modo = paso.accion === 'click' && el ? 'click' : 'info';
  c.innerHTML = crudo`
    <header>
      <span class="tour-paso">Paso ${i + 1} de ${m.pasos.length} · ${esc(tr(paso.cap))}</span>
      <button class="tour-x" data-t="salir" title="Salir (Esc)" aria-label="Salir">✕</button>
    </header>
    <h3>${esc(tr(paso.titulo))}</h3>
    <div class="tour-txt">${fmt(tr(paso.texto))}</div>
    ${c.dataset.modo === 'click' ? crudo`<div class="tour-hint">Haz clic en lo resaltado para seguir.</div>` : ''}
    <footer>
      <div class="tour-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <div class="tour-btns">
        ${i > 0 ? crudo`<button class="tour-b ghost" data-t="atras" aria-label="Atrás">←</button>` : ''}
        ${c.dataset.modo === 'click' ? crudo`<button class="tour-b ghost" data-t="hazlo">Hacerlo por mí</button>` : `<button class="tour-b primary" data-t="sig">${i === 0 ? tr('Empezar') : ultimo ? tr('Terminar') : tr('Siguiente')}</button>`}
      </div>
    </footer>`;
  c.classList.remove('in');
  void c.offsetWidth;
  c.classList.add('in');
  (c.querySelector('.tour-b.primary') ?? c.querySelector('.tour-b'))?.focus({ preventScroll: true });
}

function colocar() {
  if (!T) return;
  const { spot, card, bloq } = T.capas;
  const paso = GUIAS[T.id].pasos[T.i];
  if (T.el && !T.el.isConnected) T.el = buscar(paso.sel);
  const W = innerWidth;
  const H = innerHeight;
  const cw = card.offsetWidth;
  const ch = card.offsetHeight;
  let r = null;
  if (T.el) {
    const b = T.el.getBoundingClientRect();
    const pad = 8;
    r = { x: b.left - pad, y: b.top - pad, w: b.width + pad * 2, h: b.height + pad * 2 };
    // Si el objetivo es enorme (p. ej. #plan), se recorta a la ventana.
    r.y = Math.max(r.y, 6);
    r.h = Math.min(r.h, H - r.y - 6);
  }
  const hueco = r && (paso.accion === 'click' || paso.interactivo);
  spot.toggleAttribute('data-vacio', !r);
  if (r) {
    Object.assign(spot.style, { opacity: 1, transform: `translate(${r.x}px, ${r.y}px)`, width: `${r.w}px`, height: `${r.h}px` });
  } else {
    Object.assign(spot.style, { opacity: 1, transform: `translate(${W / 2}px, ${H / 2}px)`, width: '2px', height: '2px' });
  }
  // Bloqueadores: todo menos el hueco (si se puede interactuar) o todo.
  const [t, rr, bb, l] = bloq;
  if (hueco) {
    Object.assign(t.style, { left: 0, top: 0, width: '100%', height: `${Math.max(0, r.y)}px` });
    Object.assign(bb.style, { left: 0, top: `${r.y + r.h}px`, width: '100%', height: `${Math.max(0, H - r.y - r.h)}px` });
    Object.assign(l.style, { left: 0, top: `${r.y}px`, width: `${Math.max(0, r.x)}px`, height: `${r.h}px` });
    Object.assign(rr.style, { left: `${r.x + r.w}px`, top: `${r.y}px`, width: `${Math.max(0, W - r.x - r.w)}px`, height: `${r.h}px` });
  } else {
    Object.assign(t.style, { left: 0, top: 0, width: '100%', height: '100%' });
    for (const x of [rr, bb, l]) x.style.height = '0px';
  }
  // Tarjeta: al lado del objetivo con espacio, o centrada.
  let x;
  let y;
  const m = 16;
  if (W < 640) {
    x = 10;
    y = r && r.y + r.h / 2 > H / 2 ? 10 : H - ch - 10;
  } else if (!r) {
    x = (W - cw) / 2;
    y = (H - ch) / 2;
  } else {
    const opciones = {
      right: [r.x + r.w + m, r.y + r.h / 2 - ch / 2, W - (r.x + r.w) - m >= cw + 8],
      left: [r.x - cw - m, r.y + r.h / 2 - ch / 2, r.x - m >= cw + 8],
      bottom: [r.x + r.w / 2 - cw / 2, r.y + r.h + m, H - (r.y + r.h) - m >= ch + 8],
      top: [r.x + r.w / 2 - cw / 2, r.y - ch - m, r.y - m >= ch + 8],
    };
    const orden = [paso.lado, 'bottom', 'top', 'right', 'left'].filter(Boolean);
    const ok = orden.find((k) => opciones[k]?.[2]);
    [x, y] = ok ? opciones[ok] : [W - cw - 20, H - ch - 20];
  }
  x = Math.max(10, Math.min(x, W - cw - 10));
  y = Math.max(10, Math.min(y, H - ch - 10));
  card.style.transform = `translate(${x}px, ${y}px)`;
}

function bucle() {
  colocar();
  if (T) T.raf = requestAnimationFrame(bucle);
}

async function irA(i, dir = 1) {
  const m = GUIAS[T.id];
  if (i < 0) return;
  if (i >= m.pasos.length) return terminar();
  const paso = m.pasos[i];
  T.i = i;
  T.token = (T.token ?? 0) + 1;
  const tok = T.token;
  const p = progreso();
  p.pos = { id: T.id, i };
  guardar(p);
  T.capas.card.classList.add('busy');
  if (paso.ruta && (location.hash || '#/') !== paso.ruta) location.hash = paso.ruta;
  if (tok !== T?.token) return;
  let el = paso.sel ? await esperar(paso.sel, paso.opcional ? 2500 : 5000) : null;
  if (tok !== T?.token) return;
  if (paso.sel && !el && paso.opcional) return irA(i + dir, dir);
  if (el) {
    el.scrollIntoView({ block: 'center', behavior: reducido() ? 'auto' : 'smooth' });
    await dormir(260);
    el = buscar(paso.sel) ?? el;
  }
  T.el = el;
  T.capas.card.classList.remove('busy');
  pintarTarjeta(m, i, el);
}

async function avanzar() {
  if (!T) return;
  await irA(T.i + 1, 1);
}

function onClickGlobal(ev) {
  if (!T) return;
  const b = ev.target.closest('.tour [data-t]');
  if (b) {
    ev.preventDefault();
    const t = b.dataset.t;
    if (t === 'sig') avanzar();
    else if (t === 'atras') irA(T.i - 1, -1);
    else if (t === 'salir') cerrar(T.capas.card.dataset.modo !== 'fin');
    else if (t === 'hazlo') T.el?.click();
    return;
  }
  const paso = GUIAS[T.id].pasos[T.i];
  if (paso.accion === 'click' && T.el && T.el.contains(ev.target)) {
    const tok = T.token;
    setTimeout(async () => {
      if (paso.espera) await esperar(paso.espera, 6000);
      if (T && tok === T.token) avanzar();
    }, 60);
  }
}
function onKey(ev) {
  if (!T) return;
  if (ev.key === 'Escape') cerrar(true);
  // Enter en un campo de texto resaltado (p. ej. el nombre del perfil) pasa al siguiente paso en vez de enviar el formulario.
  else if (ev.key === 'Enter' && ev.target.matches?.('input:not([type="checkbox"]):not([type="radio"])') && T.el?.contains(ev.target)) {
    ev.preventDefault();
    avanzar();
  }
  else if ((ev.key === 'ArrowRight' || ev.key === 'Enter') && T.capas.card.dataset.modo !== 'click' && !ev.target.closest('input,textarea,select')) {
    ev.preventDefault();
    avanzar();
  } else if (ev.key === 'ArrowLeft' && !ev.target.closest('input,textarea,select')) irA(T.i - 1, -1);
}

export async function iniciar(id, desde = 0) {
  cerrar(false);
  document.querySelector('.tour-centro')?.remove();
  T = { id, i: desde, el: null, capas: montarCapas() };
  document.addEventListener('click', onClickGlobal, true);
  document.addEventListener('keydown', onKey);
  T.raf = requestAnimationFrame(bucle);
  requestAnimationFrame(() => T?.capas.raiz.classList.add('on'));
  await irA(desde, 1);
}

function cerrar(conAviso) {
  if (!T) return;
  cancelAnimationFrame(T.raf);
  document.removeEventListener('click', onClickGlobal, true);
  document.removeEventListener('keydown', onKey);
  const r = T.capas.raiz;
  r.classList.remove('on');
  setTimeout(() => r.remove(), 300);
  T = null;
  if (conAviso) {
    const n = nodo('div', 'tour-nota', crudo`Puedes seguir donde lo dejaste desde <b>Tutorial</b>.`);
    document.body.append(n);
    setTimeout(() => n.classList.add('out'), 2600);
    setTimeout(() => n.remove(), 3000);
  }
}

function terminar() {
  const id = T.id;
  const m = GUIAS[id];
  const p = progreso();
  p.hechas[id] = true;
  delete p.pos;
  guardar(p);
  const { card, spot, bloq } = T.capas;
  T.el = null;
  cancelAnimationFrame(T.raf);
  spot.setAttribute('data-vacio', '');
  Object.assign(spot.style, { transform: `translate(${innerWidth / 2}px, ${innerHeight / 2}px)`, width: '2px', height: '2px' });
  Object.assign(bloq[0].style, { width: '100%', height: '100%' });
  const otras = Object.entries(GUIAS).filter(([k]) => !p.hechas[k]);
  card.dataset.modo = 'fin';
  card.innerHTML = crudo`
    <header><span class="tour-paso">Guía terminada</span></header>
    <h3>${esc(tr(m.titulo))}</h3>
    <p class="tour-txt">${otras.length === 1 ? tr('Te queda 1 guía más, por si te sirve.') : otras.length ? tr`Te quedan ${otras.length} guías más, por si te sirven.` : crudo`Has visto todas las guías. Puedes repetirlas cuando quieras desde <b>Tutorial</b>.`}</p>
    <footer><div class="tour-btns" style="margin-left:auto">
      <button class="tour-b ghost" data-t="salir">Cerrar</button>
      ${otras.length ? crudo`<button class="tour-b primary" data-fin="centro">Ver las guías</button>` : ''}
    </div></footer>`;
  card.classList.remove('in');
  void card.offsetWidth;
  card.classList.add('in');
  card.style.transform = `translate(${(innerWidth - card.offsetWidth) / 2}px, ${(innerHeight - card.offsetHeight) / 2}px)`;
  card.querySelector('[data-fin]')?.addEventListener('click', () => {
    cerrar(false);
    abrirCentro();
  });
  (card.querySelector('.tour-b.primary') ?? card.querySelector('.tour-b'))?.focus({ preventScroll: true });
}

// ── Lista de guías ─────────────────────────────────────────────────────────────
export function abrirCentro() {
  if (T) cerrar(false);
  document.querySelector('.tour-centro')?.remove();
  const p = progreso();
  p.visto = true;
  guardar(p);
  const c = nodo('div', 'tour-centro');
  c.innerHTML = crudo`
    <div class="tc-panel" role="dialog" aria-modal="true" aria-label="Tutorial">
      <button class="tour-x" data-c="x" aria-label="Cerrar">✕</button>
      <div class="tc-head">
        <span class="tour-ava" aria-hidden="true"></span>
        <div>
          <small>Tutorial</small>
          <h2>¿Por dónde empezamos?</h2>
          <p>Guías cortas que recorren la app contigo, paso a paso.</p>
        </div>
      </div>
      <div class="tc-list">
        ${Object.entries(GUIAS).map(([id, m], k) => {
          const enCurso = p.pos?.id === id && p.pos.i > 0 && !p.hechas[id];
          return crudo`<button class="tc-mision ${p.hechas[id] ? 'hecha' : ''}" data-m="${id}">
            <span class="tc-n">${String(k + 1).padStart(2, '0')}</span>
            <span class="tc-body"><b>${esc(tr(m.titulo))}</b><small>${esc(tr(m.sub))} · ${m.pasos.length} pasos, unos ${m.min} min</small></span>
            <span class="tc-tag">${p.hechas[id] ? tr('Hecha') : enCurso ? tr`Seguir en el paso ${p.pos.i + 1}` : tr('Empezar')}</span>
          </button>`;
        }).join('')}
      </div>
      <p class="tc-foot">Atajo: pulsa <kbd>?</kbd> en cualquier pantalla para volver aquí.</p>
    </div>`;
  document.body.append(c);
  requestAnimationFrame(() => c.classList.add('on'));
  const cerrarC = () => {
    c.classList.remove('on');
    setTimeout(() => c.remove(), 250);
    document.removeEventListener('keydown', kc);
  };
  const kc = (ev) => ev.key === 'Escape' && cerrarC();
  document.addEventListener('keydown', kc);
  c.addEventListener('click', (ev) => {
    if (ev.target === c || ev.target.closest('[data-c="x"]')) return cerrarC();
    const b = ev.target.closest('[data-m]');
    if (!b) return;
    const id = b.dataset.m;
    const pp = progreso();
    document.removeEventListener('keydown', kc);
    c.remove();
    iniciar(id, pp.pos?.id === id && !pp.hechas[id] ? pp.pos.i : 0);
  });
  c.querySelector('.tc-mision')?.focus();
}

export function autoArranque() {
  document.addEventListener('keydown', (ev) => {
    if (ev.key === '?' && !T && !ev.target.closest('input,textarea,select,dialog') && !document.querySelector('.tour-centro')) abrirCentro();
  });
  if (!progreso().visto) setTimeout(() => !T && abrirCentro(), 700);
}
