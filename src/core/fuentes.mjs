// Fuentes: carpetas de Markdown externas (p. ej. un vault de Obsidian) conectadas en SOLO LECTURA.
// No se copian: Collie las indexa y la IA las consulta por MCP, nota a nota, cuando las necesita.
//
// Control de acceso por carpeta:
//  - excluir:  nunca se indexan (p. ej. plantillas, .trash)
//  - privadas: solo las ve un pack que lo pida expresamente (`acceso_privado: [<fuente>]`)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { parseFrontmatter, extractWikilinks } from './frontmatter.mjs';

const ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const IGNORAR = new Set(['.obsidian', '.git', '.trash', 'node_modules', '.collie']);
const MAX_NOTA = 400_000;
const MAX_NOTAS = 5000;
const CACHE_MS = 5000;

const expandir = (p) => path.resolve(String(p).replace(/^~(?=$|\/)/, os.homedir()));
const normCarpeta = (c) => String(c).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
const enCarpeta = (rel, carpetas) => carpetas.some((c) => rel === c || rel.startsWith(c + '/'));

export class Fuentes {
  constructor(configFile) {
    this.configFile = configFile;
    this.cache = new Map(); // id → { firma, notas }
  }

  lista() {
    try {
      const l = JSON.parse(fs.readFileSync(this.configFile, 'utf8'));
      return Array.isArray(l) ? l : [];
    } catch {
      return [];
    }
  }

  #guardar(l) {
    fs.mkdirSync(path.dirname(this.configFile), { recursive: true });
    fs.writeFileSync(this.configFile, JSON.stringify(l, null, 2));
  }

  anadir({ id, nombre, ruta, excluir = [], privadas = [], descripcion = '' }) {
    if (!ID_RE.test(String(id))) throw new Error('identificador no válido (minúsculas, números y guiones)');
    const abs = expandir(ruta);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) throw new Error(`no existe la carpeta ${abs}`);
    const l = this.lista();
    if (l.some((f) => f.id === id)) throw new Error(`ya hay una fuente «${id}»`);
    l.push({ id, nombre: String(nombre || id), ruta: abs, descripcion: String(descripcion), excluir: excluir.map(normCarpeta).filter(Boolean), privadas: privadas.map(normCarpeta).filter(Boolean) });
    this.#guardar(l);
    return this.get(id);
  }

  actualizar(id, cambios) {
    const l = this.lista();
    const f = l.find((x) => x.id === id);
    if (!f) throw new Error('fuente no encontrada');
    if (cambios.nombre !== undefined) f.nombre = String(cambios.nombre);
    if (cambios.descripcion !== undefined) f.descripcion = String(cambios.descripcion);
    if (Array.isArray(cambios.excluir)) f.excluir = cambios.excluir.map(normCarpeta).filter(Boolean);
    if (Array.isArray(cambios.privadas)) f.privadas = cambios.privadas.map(normCarpeta).filter(Boolean);
    this.#guardar(l);
    this.cache.delete(id);
    return this.get(id);
  }

  quitar(id) {
    this.#guardar(this.lista().filter((f) => f.id !== id));
    this.cache.delete(id);
  }

  get(id) {
    return this.lista().find((f) => f.id === id) ?? null;
  }

  // Índice de una fuente (cacheado por fecha de modificación de los ficheros).
  notas(id) {
    const f = this.get(id);
    if (!f) throw new Error(`fuente desconocida: ${id}`);
    // Recorrer y hacer stat de cada nota es caro en discos lentos (p. ej. /mnt/c desde WSL):
    // durante unos segundos se reutiliza el índice sin volver a mirar el disco.
    const reciente = this.cache.get(id);
    if (reciente && Date.now() - reciente.ts < CACHE_MS) return reciente.notas;
    if (!fs.existsSync(f.ruta)) return [];
    const ficheros = [];
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (IGNORAR.has(e.name) || e.name.startsWith('.')) continue;
        const p = path.join(d, e.name);
        const rel = path.relative(f.ruta, p).split(path.sep).join('/');
        if (enCarpeta(rel, f.excluir)) continue;
        if (e.isDirectory()) walk(p);
        else if (e.isFile() && e.name.endsWith('.md') && ficheros.length < MAX_NOTAS) ficheros.push([rel, p]);
      }
    };
    walk(f.ruta);
    const firma = ficheros.map(([rel, p]) => `${rel}:${fs.statSync(p).mtimeMs}`).join('|');
    const c = this.cache.get(id);
    if (c && c.firma === firma) {
      c.ts = Date.now();
      return c.notas;
    }
    const notas = ficheros.map(([rel, p]) => {
      const st = fs.statSync(p);
      const texto = st.size > MAX_NOTA ? '' : fs.readFileSync(p, 'utf8');
      const { data, body } = parseFrontmatter(texto);
      const lista = (v) => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []);
      return {
        id: `fuente:${id}/${rel}`,
        fuente: id,
        ruta: rel,
        carpeta: rel.includes('/') ? rel.slice(0, rel.indexOf('/')) : '',
        titulo: String(data.titulo ?? data.title ?? path.basename(rel, '.md')),
        tipoNota: data.tipo ? String(data.tipo) : null,
        aliases: lista(data.aliases),
        tags: lista(data.tags),
        privada: enCarpeta(rel, f.privadas),
        enlaces: extractWikilinks(texto),
        cuerpo: body,
        texto,
        actualizado: st.mtime.toISOString(),
      };
    });
    this.cache.set(id, { firma, notas, ts: Date.now() });
    return notas;
  }

  resumen(id) {
    const f = this.get(id);
    if (!f) return null;
    let notas = [];
    let error = null;
    try {
      notas = this.notas(id);
    } catch (e) {
      error = e.message;
    }
    const carpetas = {};
    for (const n of notas) carpetas[n.carpeta || '(raíz)'] = (carpetas[n.carpeta || '(raíz)'] ?? 0) + 1;
    return { ...f, total: notas.length, privadasTotal: notas.filter((n) => n.privada).length, carpetas, disponible: fs.existsSync(f.ruta), error };
  }

  // Permisos: qué notas de qué fuentes puede ver un consumidor.
  //   acceso = { fuentes: ['ciber-brain'] | null (todas), privado: ['ciber-brain'] }
  visibles(acceso = {}) {
    const ids = acceso.fuentes ?? this.lista().map((f) => f.id);
    const out = [];
    for (const id of ids) {
      if (!this.get(id)) continue;
      const priv = (acceso.privado ?? []).includes(id);
      for (const n of this.notas(id)) if (!n.privada || priv) out.push(n);
    }
    return out;
  }

  buscar(q, acceso, limite = 20) {
    const terms = String(q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const notas = this.visibles(acceso);
    if (!terms.length) return notas.slice(0, limite);
    return notas
      .map((n) => {
        let s = 0;
        const tit = n.titulo.toLowerCase();
        const cuerpo = n.cuerpo.toLowerCase();
        for (const t of terms) {
          if (tit.includes(t)) s += 6;
          if (n.aliases.some((a) => a.toLowerCase().includes(t))) s += 5;
          if (n.tags.some((a) => a.toLowerCase().includes(t))) s += 3;
          if (n.ruta.toLowerCase().includes(t)) s += 2;
          if (cuerpo.includes(t)) s += 1;
        }
        return [s, n];
      })
      .filter(([s]) => s > 0)
      .sort((a, b) => b[0] - a[0])
      .slice(0, limite)
      .map(([, n]) => n);
  }

  leer(idNota, acceso) {
    const m = String(idNota).match(/^fuente:([a-z0-9-]+)\/(.+)$/);
    if (!m) return null;
    const n = this.visibles({ ...acceso, fuentes: (acceso?.fuentes ?? [m[1]]).filter((x) => x === m[1]) }).find((x) => x.ruta === m[2]);
    return n ?? null;
  }

  // Resuelve un [[wikilink]] dentro de una fuente (por nombre de fichero, título o alias).
  resolver(id, ref, acceso) {
    const r = String(ref).toLowerCase().trim();
    const notas = this.visibles({ ...acceso, fuentes: [id] });
    return (
      notas.find((n) => path.basename(n.ruta, '.md').toLowerCase() === r) ??
      notas.find((n) => n.titulo.toLowerCase() === r) ??
      notas.find((n) => n.aliases.some((a) => a.toLowerCase() === r)) ??
      null
    );
  }
}
