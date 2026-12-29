// Idioma de la interfaz. El español es el texto original y la clave; en.js guarda su traducción.
// Solo se traducen los textos fijos del código: el contenido de la bóveda es de quien lo escribe y no se toca.
import { EN, EN_SERVIDOR } from './en.js';

const CLAVE = 'collie-idioma';
const HUECO = '\u0001'; // marca cada ${valor}; en las claves se escribe {}

function elegido() {
  if (typeof document === 'undefined') return 'es'; // tests
  try {
    const g = localStorage.getItem(CLAVE);
    if (g === 'es' || g === 'en') return g;
  } catch {}
  return globalThis.navigator?.language && !/^(es|ca|gl|eu)\b/i.test(navigator.language) ? 'en' : 'es';
}
export const idioma = elegido();
export const LOCALE = idioma === 'en' ? 'en-GB' : 'es-ES';

export function cambiarIdioma() {
  try {
    localStorage.setItem(CLAVE, idioma === 'en' ? 'es' : 'en');
  } catch {}
  location.reload();
}

const TROZO = /<\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^"'>])*>|[^<]+|</g;
const ATRIBUTO = /\b(title|placeholder|aria-label|data-msg)="([^"]*)"/g;
const claveDe = (s) => s.trim().replace(/\s+/g, ' ').replaceAll(HUECO, '{}');

// Aplica f a cada texto visible de un HTML: los nodos de texto y los atributos que se leen.
export function porTextos(html, f) {
  return html.replace(TROZO, (t) => (/^<\/?[a-zA-Z]/.test(t) ? t.replace(ATRIBUTO, (_, a, v) => `${a}="${f(v)}"`) : f(t)));
}
export const clavesDe = (partes, conHtml = true) => {
  const claves = [];
  const anotar = (t) => {
    const k = claveDe(t);
    if (/\p{L}/u.test(k.replaceAll('{}', ''))) claves.push(k);
    return t;
  };
  const todo = partes.join(HUECO);
  conHtml ? porTextos(todo, anotar) : anotar(todo);
  return claves;
};

function traducir(t) {
  const en = EN[claveDe(t)];
  if (en === undefined) return t;
  return t.match(/^\s*/)[0] + en.replaceAll('{}', HUECO) + t.match(/\s*$/)[0];
}

const memo = new WeakMap();
/** Partes fijas de una plantilla (`strings` de una función etiqueta) en el idioma elegido. */
export function partes(strs, conHtml = true) {
  if (idioma === 'es') return strs;
  if (!memo.has(strs)) {
    const todo = strs.join(HUECO);
    memo.set(strs, (conHtml ? porTextos(todo, traducir) : traducir(todo)).split(HUECO));
  }
  return memo.get(strs);
}

const unir = (p, vals) => p.reduce((acc, s, i) => acc + s + (i < vals.length ? (vals[i] ?? '') : ''), '');

/** tr('texto') o tr`texto con ${valores}`: texto plano. Si no hay traducción, devuelve el original. */
export function tr(s, ...vals) {
  if (Array.isArray(s)) return unir(partes(s, false), vals);
  return idioma === 'es' || typeof s !== 'string' ? s : traducir(s);
}
/** HTML ya escapado por quien lo escribe; solo traduce sus partes fijas. */
export const crudo = (s, ...vals) => unir(partes(s), vals);

// Mensajes que llegan del servidor, que siempre habla español. Las claves con {} casan con cualquier valor.
const PATRONES = Object.entries(EN_SERVIDOR).map(([k, v]) => [new RegExp(`^${k.split('{}').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]+?)')}$`), v]);
export function alIngles(s) {
  for (const [re, v] of PATRONES) {
    const m = s.match(re);
    if (m) {
      let i = 0;
      return v.replaceAll('{}', () => m[++i]);
    }
  }
  return null;
}
export const trServidor = (s) => (idioma === 'es' || typeof s !== 'string' ? s : (alIngles(s) ?? s));

/** Traduce lo que ya viene escrito en index.html. */
export function traducirDocumento() {
  document.documentElement.lang = idioma;
  if (idioma === 'es') return;
  document.title = tr(document.title);
  for (const e of document.querySelectorAll('[placeholder],[title],[aria-label]')) for (const a of ['placeholder', 'title', 'aria-label']) if (e.hasAttribute(a)) e.setAttribute(a, tr(e.getAttribute(a)));
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) w.currentNode.nodeValue = tr(w.currentNode.nodeValue);
}
