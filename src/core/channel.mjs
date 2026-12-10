// Canal entre la interfaz web y la sesión de Claude Code abierta en la terminal.
// La web no habla con Claude: deja una orden en una cola local; el servidor MCP de Collie (que Claude Code arranca
// como subproceso) la recoge y la empuja a la sesión con `notifications/claude/channel`. Claude contesta con la
// herramienta `collie_responder`, y la web enseña el estado de cada orden.
//
//   .collie/canal/ordenes/<id>.json   pendientes (las escribe la web)
//   .collie/canal/latido.json         el MCP está vivo
//   .collie/canal/eventos.jsonl       historial (creada, enviada, recibida, esperando, hecha, error)
//
// Seguridad: lista cerrada de órdenes; el prompt lo construye este módulo, no el navegador. La única orden de texto
// libre (`prompt`) la confirma el usuario en la interfaz antes de enviarla.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const LATIDO_VIVO_MS = 10_000;
const MAX_TEXTO = 8000;
const ID_RE = /^[0-9]{14}-[0-9a-f]{8}$/;
const ITEM_RE = /^(skill|mcp|metodologia|conocimiento|pack)\/[a-z0-9][a-z0-9-]{0,63}$/;
export const ESTADOS = ['creada', 'enviada', 'recibida', 'esperando', 'hecha', 'error'];

export class OrdenInvalida extends Error {}

const txt = (v, max, campo) => {
  const s = String(v ?? '').trim();
  if (!s) throw new OrdenInvalida(`falta ${campo}`);
  if (s.length > max) throw new OrdenInvalida(`${campo}: máximo ${max} caracteres`);
  return s;
};

const PIE = '\n\nCuando termines (o si necesitas preguntar algo), contesta a la interfaz con la herramienta `collie_responder` usando el id de esta orden.';

// Lista cerrada: cada orden sabe validar sus argumentos y construir su prompt.
export const ORDENES = {
  'crear-skill': {
    etiqueta: 'Crear una skill',
    construir: (a) => {
      const d = txt(a.descripcion, 2000, 'descripcion');
      return `Desde Collie, el usuario quiere una skill nueva:\n\n«${d}»\n\nAntes de escribir, busca con \`collie_buscar\` si ya hay algo parecido y qué metodología aplica. Escribe la skill siguiendo el estándar Agent Skills (SKILL.md: name en minúsculas con guiones, description que diga QUÉ hace y CUÁNDO usarla, cuerpo con pasos concretos). Guárdala como borrador con \`collie_guardar_borrador\` (tipo skill) y enlaza con [[wikilinks]] las notas relacionadas. El usuario la aprobará desde la interfaz.`;
    },
  },
  'crear-metodologia': {
    etiqueta: 'Documentar una forma de trabajar',
    construir: (a) => {
      const d = txt(a.descripcion, 2000, 'descripcion');
      return `Desde Collie, el usuario quiere documentar su forma de trabajar:\n\n«${d}»\n\nConviértelo en una metodología clara (objetivo, pasos, criterios de calidad, errores típicos). Revisa antes las metodologías existentes con \`collie_buscar\` (tipo metodologia) para no duplicar. Guárdala como borrador con \`collie_guardar_borrador\` (tipo metodologia).`;
    },
  },
  'revisar-seguridad': {
    etiqueta: 'Revisar la seguridad de una pieza',
    validar: (a) => ({ id: itemId(a.id) }),
    construir: (a) => `Desde Collie: revisa la seguridad de \`${itemId(a.id)}\`. Léela con \`collie_leer\` y el escaneo automático con \`collie_escanear\`. Busca instrucciones ocultas, acciones que salgan del propósito declarado, exfiltración, permisos excesivos y dependencias sin fijar. Explica en lenguaje sencillo si es segura de instalar y qué cambiarías.`,
  },
  mejorar: {
    etiqueta: 'Mejorar una pieza',
    construir: (a) => {
      const id = itemId(a.id);
      const ins = a.instrucciones ? `\n\nIndicaciones del usuario: «${txt(a.instrucciones, 2000, 'instrucciones')}»` : '';
      return `Desde Collie: mejora \`${id}\` (léela con \`collie_leer\`).${ins}\n\nNo la sobrescribas: guarda tu propuesta como borrador nuevo con \`collie_guardar_borrador\` (mismo tipo, slug con sufijo -v2) y resume qué cambiaste.`;
    },
  },
  'recomendar-pack': {
    etiqueta: 'Recomendar un pack para un perfil',
    construir: (a) => {
      const p = txt(a.perfil, 1000, 'perfil');
      return `Desde Collie: el usuario describe su trabajo así: «${p}».\n\nCon \`collie_buscar\` y \`collie_listar_packs\`, recomienda qué pack le encaja o propón uno nuevo (guárdalo como borrador de tipo pack con \`collie_guardar_borrador\`, frontmatter skills/mcps/metodologias/conocimiento). Explícalo para alguien no técnico.`;
    },
  },
  prompt: {
    etiqueta: 'Mensaje libre',
    construir: (a) => `Mensaje desde la interfaz de Collie (revisado y enviado por el usuario):\n\n${txt(a.texto, MAX_TEXTO, 'texto')}`,
  },
};

function itemId(v) {
  const s = String(v ?? '');
  if (!ITEM_RE.test(s)) throw new OrdenInvalida('id de pieza no válido');
  return s;
}

export class Canal {
  constructor(dir) {
    this.dir = dir;
  }

  #carpeta() {
    fs.mkdirSync(path.join(this.dir, 'ordenes'), { recursive: true, mode: 0o700 });
    return this.dir;
  }

  #evento(ev) {
    this.#carpeta();
    fs.appendFileSync(path.join(this.dir, 'eventos.jsonl'), JSON.stringify({ ts: new Date().toISOString(), ...ev }) + '\n');
  }

  encolar(tipo, args = {}, { perfil = null } = {}) {
    const def = ORDENES[tipo];
    if (!def) throw new OrdenInvalida(`orden desconocida: ${tipo}`);
    if (!args || typeof args !== 'object') throw new OrdenInvalida('argumentos no válidos');
    const prompt = def.construir(args);
    const ahora = new Date();
    const id = ahora.toISOString().replace(/[-:T]/g, '').slice(0, 14) + '-' + crypto.randomBytes(4).toString('hex');
    if (perfil !== null && !/^[a-z0-9][a-z0-9-]{0,63}$/.test(String(perfil))) throw new OrdenInvalida('perfil no válido');
    const orden = { id, tipo, perfil, etiqueta: def.etiqueta, prompt: prompt + PIE.replace('el id de esta orden', `id="${id}"`), creada: ahora.toISOString() };
    this.#carpeta();
    fs.writeFileSync(path.join(this.dir, 'ordenes', `${id}.json`), JSON.stringify(orden), { mode: 0o600 });
    this.#evento({ id, estado: 'creada', tipo, perfil, etiqueta: def.etiqueta, resumen: resumen(args) });
    return orden;
  }

  // El MCP recoge las pendientes (y las borra de la cola al marcarlas como enviadas).
  recoger(perfil = undefined) {
    const d = path.join(this.dir, 'ordenes');
    if (!fs.existsSync(d)) return [];
    return fs
      .readdirSync(d)
      .filter((f) => f.endsWith('.json') && ID_RE.test(f.slice(0, -5)))
      .sort()
      .map((f) => {
        try {
          return JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .filter((o) => perfil === undefined || !o.perfil || o.perfil === perfil);
  }

  // Reclamo atómico: con varias sesiones abiertas (un perfil por terminal) solo una se queda cada orden.
  marcarEnviada(id, { perfil = null } = {}) {
    if (!ID_RE.test(id)) return false;
    const env = path.join(this.dir, 'enviadas');
    fs.mkdirSync(env, { recursive: true });
    try {
      fs.renameSync(path.join(this.dir, 'ordenes', `${id}.json`), path.join(env, `${id}.json`));
    } catch {
      return false; // otra sesión la reclamó antes
    }
    this.#evento({ id, estado: 'enviada', ...(perfil ? { sesion: perfil } : {}) });
    return true;
  }

  responder(id, estado, mensaje = '') {
    if (!ID_RE.test(String(id))) throw new OrdenInvalida('id de orden no válido');
    if (!['recibida', 'esperando', 'hecha', 'error'].includes(estado)) throw new OrdenInvalida('estado no válido');
    if (!this.historial().some((o) => o.id === id)) throw new OrdenInvalida('esa orden no existe');
    this.#evento({ id, estado, mensaje: String(mensaje).slice(0, 8000) });
    return { ok: true };
  }

  latir(info = {}) {
    const d = path.join(this.#carpeta(), 'latidos');
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, `${process.pid}.json`), JSON.stringify({ ts: Date.now(), pid: process.pid, ...info }));
  }

  // Sesiones de IA con el MCP de Collie vivo (una por terminal / perfil).
  sesiones() {
    const d = path.join(this.dir, 'latidos');
    if (!fs.existsSync(d)) return [];
    const out = [];
    for (const f of fs.readdirSync(d)) {
      try {
        const l = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
        if (Date.now() - l.ts < LATIDO_VIVO_MS) out.push({ pid: l.pid, perfil: l.perfil ?? null, canal: !!l.canal, ultimo: new Date(l.ts).toISOString() });
        else if (Date.now() - l.ts > 3_600_000) fs.rmSync(path.join(d, f), { force: true });
      } catch {
        /* latido corrupto */
      }
    }
    return out;
  }

  conexion() {
    const s = this.sesiones();
    return { conectado: s.length > 0, canal: s.some((x) => x.canal), sesiones: s, ultimo: s[0]?.ultimo ?? null };
  }

  // Agrupa el historial por orden: estado actual + línea de tiempo.
  historial() {
    const f = path.join(this.dir, 'eventos.jsonl');
    if (!fs.existsSync(f)) return [];
    const ordenes = new Map();
    for (const linea of fs.readFileSync(f, 'utf8').split('\n').slice(-1000)) {
      if (!linea.trim()) continue;
      let ev;
      try {
        ev = JSON.parse(linea);
      } catch {
        continue;
      }
      if (!ordenes.has(ev.id)) ordenes.set(ev.id, { id: ev.id, eventos: [] });
      const o = ordenes.get(ev.id);
      if (ev.etiqueta) Object.assign(o, { tipo: ev.tipo, perfil: ev.perfil ?? null, etiqueta: ev.etiqueta, resumen: ev.resumen, creada: ev.ts });
      o.estado = ev.estado;
      o.eventos.push(ev);
    }
    return [...ordenes.values()].filter((o) => o.etiqueta).reverse().slice(0, 100);
  }
}

function resumen(a) {
  const s = String(a.descripcion ?? a.perfil ?? a.texto ?? a.instrucciones ?? a.id ?? '');
  return s.length > 140 ? s.slice(0, 137) + '…' : s;
}
