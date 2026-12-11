// La bóveda: una carpeta de Markdown compatible con Obsidian que es la única fuente de verdad.
//   skills/<slug>/SKILL.md      estándar Agent Skills (+ ficheros de apoyo opcionales)
//   mcp/<slug>.md               un servidor MCP descrito en el frontmatter
//   metodologias/<slug>.md      cómo se trabaja (se inyecta como instrucciones: CLAUDE.md, AGENTS.md…)
//   conocimiento/<slug>.md      material de referencia (se empaqueta como skill de referencia)
//   packs/<slug>.md             un perfil: qué piezas lleva y a qué IAs se envía
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter, extractWikilinks, buildNote } from './frontmatter.mjs';

export const TIPOS = {
  skill: { carpeta: 'skills', etiqueta: 'Skill', plural: 'Skills' },
  mcp: { carpeta: 'mcp', etiqueta: 'Conector MCP', plural: 'Conectores' },
  metodologia: { carpeta: 'metodologias', etiqueta: 'Metodología', plural: 'Metodologías' },
  conocimiento: { carpeta: 'conocimiento', etiqueta: 'Conocimiento', plural: 'Conocimiento' },
  pack: { carpeta: 'packs', etiqueta: 'Pack', plural: 'Packs' },
};

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function slugify(s) {
  return String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

const asList = (v) => (Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v]).map(String);

function notePath(root, tipo, slug) {
  const t = TIPOS[tipo];
  if (!t) throw new Error(`tipo desconocido: ${tipo}`);
  if (!SLUG_RE.test(slug)) throw new Error(`slug no válido: ${slug}`);
  const rel = tipo === 'skill' ? path.join(t.carpeta, slug, 'SKILL.md') : path.join(t.carpeta, `${slug}.md`);
  const abs = path.resolve(root, rel);
  if (!abs.startsWith(path.resolve(root) + path.sep)) throw new Error('ruta fuera de la bóveda');
  return { rel, abs };
}

function readItem(root, tipo, slug) {
  const { rel, abs } = notePath(root, tipo, slug);
  const texto = fs.readFileSync(abs, 'utf8');
  const { data, body } = parseFrontmatter(texto);
  const titulo = String(data.titulo ?? data.title ?? data.name ?? slug);
  const item = {
    id: `${tipo}/${slug}`,
    tipo,
    slug,
    ruta: rel,
    titulo,
    descripcion: String(data.descripcion ?? data.description ?? ''),
    tags: asList(data.tags),
    aliases: asList(data.aliases),
    estado: String(data.estado ?? 'activo'),
    icono: data.icono ? String(data.icono) : null,
    data,
    cuerpo: body,
    texto,
    enlaces: extractWikilinks(texto),
    actualizado: fs.statSync(abs).mtime.toISOString(),
  };
  if (tipo === 'skill') {
    // ficheros de apoyo de la skill (scripts, referencias…)
    const dir = path.dirname(abs);
    item.ficheros = walk(dir)
      .map((f) => path.relative(dir, f))
      .filter((f) => f !== 'SKILL.md');
  }
  if (tipo === 'pack') {
    item.componentes = {
      skill: asList(data.skills),
      mcp: asList(data.mcps),
      metodologia: asList(data.metodologias),
      conocimiento: asList(data.conocimiento),
    };
    item.destinos = asList(data.destinos);
    item.fuentes = asList(data.fuentes);
    item.accesoPrivado = asList(data.acceso_privado);
    item.plugins = asList(data.plugins);
    item.aislarPlugins = data.aislar_plugins !== false;
    item.alcance = data.alcance === 'global' ? 'global' : 'perfil';
  }
  return item;
}

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

export class Vault {
  constructor(root) {
    this.root = path.resolve(root);
    this.items = new Map();
    this.load();
  }

  load() {
    this.items.clear();
    for (const [tipo, t] of Object.entries(TIPOS)) {
      const dir = path.join(this.root, t.carpeta);
      if (!fs.existsSync(dir)) continue;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        let slug = null;
        if (tipo === 'skill' && e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'SKILL.md'))) slug = e.name;
        else if (tipo !== 'skill' && e.isFile() && e.name.endsWith('.md')) slug = e.name.slice(0, -3);
        if (!slug || !SLUG_RE.test(slug)) continue;
        try {
          const it = readItem(this.root, tipo, slug);
          this.items.set(it.id, it);
        } catch {
          /* nota ilegible: se ignora */
        }
      }
    }
    this.#resolveLinks();
    return this;
  }

  // Un wikilink puede apuntar al slug, al título, a un alias o al id completo (tipo/slug).
  resolve(ref) {
    const r = String(ref).trim().toLowerCase();
    if (this.items.has(r)) return this.items.get(r);
    for (const it of this.items.values()) if (it.slug === r) return it;
    for (const it of this.items.values()) if (it.titulo.toLowerCase() === r) return it;
    for (const it of this.items.values()) if (it.aliases.some((a) => a.toLowerCase() === r)) return it;
    return null;
  }

  #resolveLinks() {
    for (const it of this.items.values()) it.backlinks = [];
    for (const it of this.items.values()) {
      const refs = new Set(it.enlaces);
      if (it.tipo === 'pack') for (const lst of Object.values(it.componentes)) lst.forEach((x) => refs.add(x));
      it.salientes = [];
      it.rotos = [];
      for (const ref of refs) {
        const dst = this.resolve(ref);
        if (dst && dst.id !== it.id) {
          if (!it.salientes.includes(dst.id)) it.salientes.push(dst.id);
          if (!dst.backlinks.includes(it.id)) dst.backlinks.push(it.id);
        } else if (!dst) it.rotos.push(ref);
      }
    }
  }

  list({ tipo, q } = {}) {
    let arr = [...this.items.values()];
    if (tipo) arr = arr.filter((x) => x.tipo === tipo);
    if (q) {
      const terms = String(q).toLowerCase().split(/\s+/).filter(Boolean);
      arr = arr
        .map((x) => {
          let s = 0;
          for (const t of terms) {
            if (x.titulo.toLowerCase().includes(t)) s += 5;
            if (x.slug.includes(t)) s += 4;
            if (x.aliases.some((a) => a.toLowerCase().includes(t))) s += 4;
            if (x.tags.some((a) => a.toLowerCase().includes(t))) s += 3;
            if (x.descripcion.toLowerCase().includes(t)) s += 2;
            if (x.cuerpo.toLowerCase().includes(t)) s += 1;
          }
          return [s, x];
        })
        .filter(([s]) => s > 0)
        .sort((a, b) => b[0] - a[0])
        .map(([, x]) => x);
    } else arr.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
    return arr;
  }

  get(id) {
    return this.items.get(id) ?? null;
  }

  graph() {
    const nodes = [...this.items.values()].map((x) => ({ id: x.id, tipo: x.tipo, titulo: x.titulo, grado: x.salientes.length + x.backlinks.length }));
    const edges = [];
    for (const x of this.items.values()) for (const d of x.salientes) edges.push({ from: x.id, to: d });
    return { nodes, edges };
  }

  // Crea una nota nueva. No sobrescribe nunca: para editar se usa save().
  create(tipo, slug, data, body) {
    const { abs } = notePath(this.root, tipo, slug);
    if (fs.existsSync(abs)) throw new Error(`ya existe ${tipo}/${slug}`);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, buildNote(data, body), { flag: 'wx' });
    this.load();
    return this.get(`${tipo}/${slug}`);
  }

  save(tipo, slug, texto) {
    const { abs } = notePath(this.root, tipo, slug);
    if (!fs.existsSync(abs)) throw new Error(`no existe ${tipo}/${slug}`);
    if (typeof texto !== 'string' || texto.length > 200_000) throw new Error('texto no válido');
    fs.writeFileSync(abs, texto);
    this.load();
    return this.get(`${tipo}/${slug}`);
  }

  // Saca una nota de la bóveda moviéndola a `papelera` (no se borra: se puede recuperar a mano).
  aPapelera(tipo, slug, papelera) {
    if (tipo === 'skill') throw new Error('las skills no se borran desde aquí');
    const { abs } = notePath(this.root, tipo, slug);
    if (!fs.existsSync(abs)) throw new Error(`no existe ${tipo}/${slug}`);
    const destino = path.join(papelera, TIPOS[tipo].carpeta, `${slug}-${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}.md`);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.renameSync(abs, destino);
    this.load();
    return destino;
  }

  setEstado(tipo, slug, estado) {
    const it = this.get(`${tipo}/${slug}`);
    if (!it) throw new Error('no existe');
    const data = { ...it.data, estado };
    return this.save(tipo, slug, buildNote(data, it.cuerpo));
  }

  // Ficheros de apoyo de una skill (para exportarla completa)
  skillFiles(slug) {
    const { abs } = notePath(this.root, 'skill', slug);
    const dir = path.dirname(abs);
    return walk(dir).map((f) => ({ rel: path.relative(dir, f), abs: f }));
  }
}
