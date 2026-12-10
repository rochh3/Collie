// Tutorial interactivo estilo videojuego: misiones, niveles, foco sobre la interfaz, XP y logros.
// Sin dependencias. El progreso se guarda en localStorage (solo comodidad: si falla, el tutorial sigue funcionando).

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
const progreso = () => ({ xp: 0, hechas: {}, logros: [], visto: false, ...leer() });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Mini-marcado para los textos: **negrita**, `código`, saltos de línea.
const fmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');

const RANGOS = [
  [0, 'Cachorro', '🐶'],
  [150, 'Aprendiz de pastor', '🐕'],
  [400, 'Collie de campo', '🐕‍🦺'],
  [800, 'Maestro pastor', '🏆'],
];
const rango = (xp) => RANGOS.filter(([m]) => xp >= m).at(-1);

// ── Misiones ───────────────────────────────────────────────────────────────────
// Paso: { cap, ruta?, sel?, titulo, texto, accion?: 'click', espera?, interactivo?, opcional?, lado? }
//  - sel: selector (o lista de selectores; vale el primero que exista). Sin sel → tarjeta centrada.
//  - accion 'click': hay que pulsar lo resaltado para avanzar (con «Hazlo por mí» de escape).
//  - espera: selector que debe aparecer tras el clic antes de seguir.
//  - interactivo: se puede tocar lo resaltado, pero se avanza con «Siguiente».

const pasosPerfil = (slug, nombre, emoji, queVe, carpeta) => [
  {
    cap: 'Tu perfil',
    ruta: '#/',
    titulo: `${emoji} Misión: modo ${nombre}`,
    texto: `Objetivo: que tu IA trabaje **solo** con lo de ${nombre}.\n\nCada perfil es una **carpeta**. Si abres Claude en esa carpeta, solo ve lo de ese perfil.`,
  },
  { cap: 'Tu perfil', ruta: '#/', sel: [`.perfil[data-slug="${slug}"] .perfil-h`, '.perfil .perfil-h'], titulo: 'Este es tu perfil', texto: '**Haz clic** en él para abrirlo.', accion: 'click', espera: '[data-tour="componentes"]' },
  { cap: 'Tu perfil', sel: '[data-tour="componentes"]', titulo: '1 · Qué sabrá tu IA', texto: `Lo único que verá: ${queVe}.\nPulsa un grupo si quieres ver qué hay dentro.`, interactivo: true },
  { cap: 'Tu perfil', sel: '[data-tour="destinos"]', titulo: '2 · Con qué IA', texto: 'Marca dónde lo quieres. Con **Claude Code** basta.', interactivo: true },
  { cap: 'Ábrelo', sel: '[data-tour="instalar"]', titulo: '3 · Abrir', texto: 'Pulsa **▶ Abrir** y Collie lo prepara y abre tu IA **ya dentro del perfil**.\nCon **Elegir carpeta y programa** decides dónde (p. ej. la carpeta de un programa de bug bounty) y con qué (terminal, VS Code…).', interactivo: true },
  {
    cap: 'Ábrelo',
    titulo: '🎯 Así de fácil cada día',
    texto: `En **Mis perfiles**, **▶ Abrir** lo abre en un clic con lo último que elegiste. El ⚙ de al lado cambia la carpeta o el programa.\n\n¿Otra tarea a la vez? Abre otro perfil: van en ventanas distintas y no se mezclan.\n\n⚠️ Lo que tengas en \`~/.claude/skills\` lo ven todos los perfiles: para aislar del todo, deja tus skills solo dentro del perfil.`,
  },
];

export const MISIONES = {
  completo: {
    titulo: 'Visita guiada',
    sub: 'Las 4 zonas de Collie en 2 minutos',
    emoji: '🗺️',
    xp: 300,
    pasos: [
      { cap: 'Tus perfiles', ruta: '#/', titulo: '¡Guau! Soy Collie 🐾', texto: 'Te ayudo a tener **una IA preparada para cada tarea**, sin que se mezclen.\n\nUsa **→** para avanzar y **Esc** para salir.' },
      { cap: 'Tus perfiles', sel: '#nav', titulo: 'Solo 4 zonas', texto: '**Mis perfiles**: lo que usarás cada día.\n**Biblioteca**: tus piezas.\n**Asistente** y **Ajustes**.\nAbajo, herramientas que usarás poco.', lado: 'right' },
      { cap: 'Tus perfiles', sel: '[data-tour="perfiles"] .perfil', titulo: 'Un perfil = una tarea', texto: 'Por ejemplo **Pentesting** o **Trabajo**. Cada uno lleva sus skills, herramientas y notas.' },
      { cap: 'Tus perfiles', sel: '[data-tour="perfiles"] .perfil .perfil-f', titulo: '▶ Abrir', texto: 'Un clic: Collie prepara el perfil y abre tu IA (terminal, VS Code…) ya dentro.\nEl **⚙** elige carpeta y programa; se recuerda para la próxima vez.' },
      { cap: 'Tus perfiles', sel: '[data-tour="nuevo-perfil"]', titulo: 'Crea los tuyos', texto: 'Para cualquier otra tarea, crea un perfil y elige qué lleva.' },
      { cap: 'Biblioteca', sel: '#nav a[href="#/biblioteca/skill"]', titulo: 'La biblioteca', texto: '**Haz clic.** Aquí están las piezas con las que se montan los perfiles.', accion: 'click', espera: '[data-tour="tabs"]' },
      { cap: 'Biblioteca', sel: '[data-tour="tabs"]', titulo: 'Tipos de pieza', texto: '**Skills**: habilidades. **Herramientas**: programas que la IA puede usar (Burp, navegador…). **Métodos**: cómo trabajas. **Notas**. **Plugins**: paquetes de Claude Code. Y **Tu Obsidian**, conectado sin copiarlo.' },
      { cap: 'Biblioteca', sel: '[data-tour="importar"]', titulo: 'Trae lo que ya tienes', texto: '**Importar** recoge las skills y herramientas que ya usan tus IAs.' },
      { cap: 'Seguridad', sel: '#nav a[href="#/seguridad"]', titulo: 'El perro guardián', texto: '**Haz clic.**', accion: 'click', espera: '.view .grid.tight' },
      { cap: 'Seguridad', sel: '.view .grid.tight', titulo: 'Revisa antes de instalar', texto: 'Collie busca trampas en cada pieza (instrucciones ocultas, comandos peligrosos…). Si algo es grave, **no lo instala** hasta que lo revises.' },
      { cap: 'Asistente y ajustes', sel: '#nav a[href="#/asistente"]', titulo: 'Asistente', texto: '**Haz clic.**', accion: 'click', espera: '[data-tour="acciones"]' },
      { cap: 'Asistente y ajustes', sel: '[data-tour="acciones"]', titulo: 'Pídeselo a Claude', texto: '«Crea una skill que…» y la prepara tu Claude de la terminal. Llega como **borrador** para que la apruebes.', lado: 'right' },
      { cap: 'Asistente y ajustes', sel: '#nav a[href="#/ajustes"]', titulo: 'Ajustes', texto: '**Haz clic.**', accion: 'click', espera: '[data-tour="modo"]' },
      { cap: 'Asistente y ajustes', sel: '[data-tour="modo"]', titulo: 'Pruebas o de verdad', texto: 'Ahora Collie escribe en una **carpeta de pruebas**. Cuando te fíes, elige **«Mi equipo de verdad»**. Siempre se puede deshacer.' },
      { cap: 'Asistente y ajustes', titulo: '🏁 ¡Ya está!', texto: 'Eso es todo lo importante.\n\nSiguiente reto: **Misión pentesting**, para dejar tu Claude centrado solo en hacking.' },
    ],
  },
  pentesting: {
    titulo: 'Misión: modo pentesting',
    sub: 'Claude solo con hunting, Burp y Ciber-brain',
    emoji: '🛡️',
    xp: 200,
    pasos: pasosPerfil('pentesting', 'pentesting', '🛡️', 'tus skills de hunting, Burp, Chrome y tu Ciber-brain'),
  },
  trabajo: {
    titulo: 'Misión: modo trabajo',
    sub: 'Cloud y arquitectura, sin nada de hacking',
    emoji: '☁️',
    xp: 150,
    pasos: pasosPerfil('trabajo-cloud', 'trabajo', '☁️', 'tus métodos de arquitectura y migraciones y las skills de documentos'),
  },
};

const LOGROS = {
  primer: ['🐾', 'Primeros pasos', 'Completa tu primer paso'],
  completo: ['🗺️', 'Explorador', 'Termina la visita guiada'],
  pentesting: ['🛡️', 'Cazador aislado', 'Monta el perfil de pentesting'],
  trabajo: ['☁️', 'Separa y vencerás', 'Monta el perfil de trabajo'],
  todo: ['🏆', 'Maestro pastor', 'Completa todas las misiones'],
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
  raiz.innerHTML = `
    <div class="tour-bloq" data-b="t"></div><div class="tour-bloq" data-b="r"></div><div class="tour-bloq" data-b="b"></div><div class="tour-bloq" data-b="l"></div>
    <div class="tour-spot"><i></i></div>
    <div class="tour-paw" aria-hidden="true">🐾</div>
    <section class="tour-card" role="dialog" aria-live="polite" aria-label="Tutorial"></section>
    <canvas class="tour-fx"></canvas>`;
  document.body.append(raiz);
  return {
    raiz,
    bloq: [...raiz.querySelectorAll('.tour-bloq')],
    spot: raiz.querySelector('.tour-spot'),
    paw: raiz.querySelector('.tour-paw'),
    card: raiz.querySelector('.tour-card'),
    fx: raiz.querySelector('.tour-fx'),
  };
}

function hud(m, i) {
  const p = progreso();
  const [, nombreR, emo] = rango(p.xp);
  const caps = [...new Set(m.pasos.map((x) => x.cap))];
  const cap = m.pasos[i].cap;
  const nivel = caps.indexOf(cap) + 1;
  const pct = Math.round(((i + 1) / m.pasos.length) * 100);
  return { p, nombreR, emo, caps, cap, nivel, pct };
}

// Revela el texto palabra a palabra (sin romper el HTML).
function animarTexto(el) {
  if (reducido()) return;
  let k = 0;
  const walk = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const w of c.textContent.split(/(\s+)/)) {
          if (!w) continue;
          if (/^\s+$/.test(w)) frag.append(w);
          else {
            const s = nodo('span', 'tw');
            s.textContent = w;
            s.style.animationDelay = `${Math.min(k++ * 22, 1400)}ms`;
            frag.append(s);
          }
        }
        c.replaceWith(frag);
      } else if (c.nodeType === 1 && c.tagName !== 'CODE') walk(c);
      else if (c.nodeType === 1) {
        c.classList.add('tw');
        c.style.animationDelay = `${Math.min(k++ * 22, 1400)}ms`;
      }
    }
  };
  walk(el);
}

function pintarTarjeta(m, i, el) {
  const paso = m.pasos[i];
  const { nombreR, emo, caps, nivel, pct, p } = hud(m, i);
  const c = T.capas.card;
  const ultimo = i === m.pasos.length - 1;
  c.dataset.modo = paso.accion === 'click' && el ? 'click' : 'info';
  c.innerHTML = `
    <header>
      <span class="tour-ava" aria-hidden="true"></span>
      <div class="tour-meta"><span class="tour-lvl">Nivel ${nivel}/${caps.length} · ${esc(paso.cap)}</span><span class="tour-rank">${emo} ${esc(nombreR)} · ${p.xp} XP</span></div>
      <button class="tour-x" data-t="salir" title="Salir (Esc)" aria-label="Salir">✕</button>
    </header>
    <h3>${esc(paso.titulo)}</h3>
    <div class="tour-txt">${fmt(paso.texto)}</div>
    ${c.dataset.modo === 'click' ? '<div class="tour-hint"><span>👉</span> Haz clic en lo que brilla</div>' : ''}
    <footer>
      <div class="tour-bar" title="${pct}%"><i style="width:${pct}%"></i></div>
      <div class="tour-btns">
        ${i > 0 ? '<button class="tour-b ghost" data-t="atras" aria-label="Atrás">←</button>' : ''}
        ${c.dataset.modo === 'click' ? '<button class="tour-b ghost" data-t="hazlo">Hazlo por mí</button>' : `<button class="tour-b primary" data-t="sig">${i === 0 ? '¡Vamos! →' : ultimo ? 'Terminar 🏁' : 'Siguiente →'}</button>`}
      </div>
    </footer>`;
  animarTexto(c.querySelector('.tour-txt'));
  c.classList.remove('in');
  void c.offsetWidth;
  c.classList.add('in');
  c.querySelector('.tour-b.primary, .tour-b')?.focus({ preventScroll: true });
}

function colocar() {
  if (!T) return;
  const { spot, card, bloq, paw } = T.capas;
  const paso = MISIONES[T.id].pasos[T.i];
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
  // Huella que señala lo que hay que pulsar
  paw.style.opacity = r && paso.accion === 'click' ? 1 : 0;
  if (r) Object.assign(paw.style, { left: `${r.x + r.w - 18}px`, top: `${r.y + r.h - 14}px` });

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

async function banner(texto, sub) {
  const b = nodo('div', 'tour-banner', `<small>${esc(sub)}</small><b>${esc(texto)}</b>`);
  T.capas.raiz.append(b);
  await dormir(reducido() ? 500 : 1300);
  b.classList.add('out');
  setTimeout(() => b.remove(), 400);
}

function ganar(xp, x, y) {
  const p = progreso();
  const antes = rango(p.xp)[1];
  p.xp += xp;
  if (!p.logros.includes('primer')) {
    p.logros.push('primer');
    logro('primer');
  }
  guardar(p);
  const f = nodo('div', 'tour-xp', `+${xp} XP`);
  f.style.left = `${x}px`;
  f.style.top = `${y}px`;
  T?.capas.raiz.append(f);
  setTimeout(() => f.remove(), 1100);
  const despues = rango(p.xp)[1];
  if (despues !== antes) setTimeout(() => logroTexto('⭐', `¡Subes de rango!`, despues), 700);
}

function logroTexto(emo, titulo, sub) {
  const t = nodo('div', 'tour-logro', `<span>${emo}</span><div><small>${esc(titulo)}</small><b>${esc(sub)}</b></div>`);
  document.body.append(t);
  setTimeout(() => t.classList.add('out'), 2800);
  setTimeout(() => t.remove(), 3300);
}
function logro(id) {
  const [emo, nombre] = LOGROS[id];
  logroTexto(emo, 'Logro desbloqueado', nombre);
}

function confeti(canvas, { x, y, n = 160, dur = 2600 } = {}) {
  if (reducido() || !canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const cs = getComputedStyle(document.documentElement);
  const colores = ['--c-skill', '--c-mcp', '--c-metodologia', '--c-conocimiento', '--c-pack', '--ok'].map((v) => cs.getPropertyValue(v).trim() || '#a78bfa');
  const ox = x ?? innerWidth / 2;
  const oy = y ?? innerHeight / 3;
  const ps = Array.from({ length: n }, () => {
    const a = Math.random() * Math.PI * 2;
    const v = 4 + Math.random() * 9;
    return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, r: 3 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: colores[(Math.random() * colores.length) | 0], f: Math.random() < 0.3 };
  });
  const t0 = performance.now();
  const paso = (t) => {
    const k = (t - t0) / dur;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (k >= 1) return;
    for (const p of ps) {
      p.vy += 0.28;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = 1 - k * k;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      if (p.f) ctx.fillText('🐾', -6, 6);
      else ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    }
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

async function irA(i, dir = 1) {
  const m = MISIONES[T.id];
  if (i < 0) return;
  if (i >= m.pasos.length) return terminar();
  const paso = m.pasos[i];
  const prev = m.pasos[T.i];
  T.i = i;
  T.token = (T.token ?? 0) + 1;
  const tok = T.token;
  const p = progreso();
  p.pos = { id: T.id, i };
  guardar(p);
  T.capas.card.classList.add('busy');
  if (paso.ruta && (location.hash || '#/') !== paso.ruta) location.hash = paso.ruta;
  if (dir > 0 && i > 0 && prev && prev.cap !== paso.cap) {
    const caps = [...new Set(m.pasos.map((x) => x.cap))];
    T.capas.card.classList.remove('in');
    confeti(T.capas.fx, { n: 70, dur: 1600 });
    await banner(paso.cap, `Nivel ${caps.indexOf(paso.cap) + 1}`);
  }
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
  const c = T.capas.card.getBoundingClientRect();
  ganar(10, c.left + c.width - 90, c.top + c.height - 40);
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
  const paso = MISIONES[T.id].pasos[T.i];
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
  if (conAviso) logroTexto('💾', 'Progreso guardado', 'Retómalo desde «Tutorial»');
}

function terminar() {
  const id = T.id;
  const m = MISIONES[id];
  const p = progreso();
  const primera = !p.hechas[id];
  p.hechas[id] = true;
  delete p.pos;
  if (primera) p.xp += m.xp;
  const nuevos = [id, ...(Object.keys(MISIONES).every((k) => p.hechas[k]) ? ['todo'] : [])].filter((l) => LOGROS[l] && !p.logros.includes(l));
  p.logros.push(...nuevos);
  guardar(p);
  const fx = T.capas.fx;
  const { card, spot, bloq, paw } = T.capas;
  T.el = null;
  cancelAnimationFrame(T.raf);
  spot.setAttribute('data-vacio', '');
  Object.assign(spot.style, { transform: `translate(${innerWidth / 2}px, ${innerHeight / 2}px)`, width: '2px', height: '2px' });
  paw.style.opacity = 0;
  Object.assign(bloq[0].style, { width: '100%', height: '100%' });
  const [, nombreR, emo] = rango(p.xp);
  card.dataset.modo = 'fin';
  card.innerHTML = `
    <div class="tour-trofeo">${m.emoji}</div>
    <h3>¡Misión cumplida!</h3>
    <p class="tour-txt">${esc(m.titulo)}</p>
    <div class="tour-premios">
      <div><b>${primera ? `+${m.xp}` : '+0'}</b><small>XP de misión</small></div>
      <div><b>${p.xp}</b><small>XP total</small></div>
      <div><b>${emo}</b><small>${esc(nombreR)}</small></div>
    </div>
    ${nuevos.length ? `<div class="tour-badges">${nuevos.map((l) => `<span>${LOGROS[l][0]} ${esc(LOGROS[l][1])}</span>`).join('')}</div>` : ''}
    <footer><div class="tour-btns" style="margin-left:auto">
      <button class="tour-b ghost" data-t="salir">Cerrar</button>
      <button class="tour-b primary" data-fin="centro">Más misiones →</button>
    </div></footer>`;
  card.classList.remove('in');
  void card.offsetWidth;
  card.classList.add('in');
  card.style.transform = `translate(${(innerWidth - card.offsetWidth) / 2}px, ${(innerHeight - card.offsetHeight) / 2}px)`;
  card.querySelector('[data-fin]').addEventListener('click', () => {
    cerrar(false);
    abrirCentro();
  });
  confeti(fx, { n: 220, dur: 3200 });
  nuevos.forEach((l, k) => setTimeout(() => logro(l), 600 + k * 900));
}

// ── Centro de misiones ─────────────────────────────────────────────────────────
export function abrirCentro() {
  if (T) cerrar(false);
  document.querySelector('.tour-centro')?.remove();
  const p = progreso();
  p.visto = true;
  guardar(p);
  const [min, nombreR, emo] = rango(p.xp);
  const sig = RANGOS.find(([m]) => m > p.xp);
  const pct = sig ? Math.round(((p.xp - min) / (sig[0] - min)) * 100) : 100;
  const c = nodo('div', 'tour-centro');
  c.innerHTML = `
    <div class="tc-panel" role="dialog" aria-modal="true" aria-label="Centro de misiones">
      <button class="tour-x" data-c="x" aria-label="Cerrar">✕</button>
      <div class="tc-head">
        <span class="tour-ava big" aria-hidden="true"></span>
        <div>
          <small>Centro de misiones</small>
          <h2>¿Qué aprendemos hoy?</h2>
          <div class="tc-rank"><span>${emo} ${esc(nombreR)}</span><div class="tour-bar"><i style="width:${pct}%"></i></div><span class="faint">${p.xp} XP${sig ? ` / ${sig[0]}` : ''}</span></div>
        </div>
      </div>
      <div class="tc-list">
        ${Object.entries(MISIONES).map(([id, m], k) => {
          const enCurso = p.pos?.id === id && p.pos.i > 0;
          return `<button class="tc-mision ${p.hechas[id] ? 'hecha' : ''}" data-m="${id}" style="--k:${k}">
            <span class="tc-emo">${m.emoji}</span>
            <span class="tc-body"><b>${esc(m.titulo)}</b><small>${esc(m.sub)} · ${m.pasos.length} pasos</small></span>
            <span class="tc-tag">${p.hechas[id] ? '✓ Hecha' : enCurso ? `Continuar ${p.pos.i + 1}/${m.pasos.length}` : `+${m.xp} XP`}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="tc-logros">${Object.entries(LOGROS).map(([id, [e, n, d]]) => `<span class="${p.logros.includes(id) ? 'on' : ''}" title="${esc(d)}">${e}<small>${esc(n)}</small></span>`).join('')}</div>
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
