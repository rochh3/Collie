// Frontmatter YAML (subconjunto) compatible con Obsidian y con el estándar SKILL.md.
// Sin dependencias: soporta escalares, listas (inline y en bloque), mapas anidados y bloques `|` / `>`.

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export function parseFrontmatter(text) {
  const m = String(text).match(FM_RE);
  if (!m) return { data: {}, body: String(text) };
  let data;
  try {
    data = parseYaml(m[1]);
  } catch {
    data = {};
  }
  return { data: data && typeof data === 'object' && !Array.isArray(data) ? data : {}, body: text.slice(m[0].length) };
}

function splitInline(s) {
  const out = [];
  let cur = '';
  let q = null;
  for (const ch of s) {
    if (q) {
      cur += ch;
      if (ch === q) q = null;
    } else if (ch === '"' || ch === "'") {
      q = ch;
      cur += ch;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

export function parseScalar(raw) {
  const v = String(raw).trim();
  if (v === '') return '';
  if (v.startsWith('[') && v.endsWith(']')) return splitInline(v.slice(1, -1)).map(parseScalar);
  if (v.startsWith('{') && v.endsWith('}')) {
    const o = {};
    for (const part of splitInline(v.slice(1, -1))) {
      const [k, val] = splitKV(part.trim());
      if (k) o[k] = parseScalar(val);
    }
    return o;
  }
  if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) {
    try {
      return JSON.parse(v);
    } catch {
      return v.slice(1, -1);
    }
  }
  if (v.length >= 2 && v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v.replace(/\s+#.*$/, '');
}

function splitKV(line) {
  // clave: valor (la clave puede ir entre comillas)
  const m = line.match(/^("[^"]*"|'[^']*'|[^:]+?)\s*:(?:\s+(.*)|\s*$)/);
  if (!m) return [null, ''];
  let k = m[1].trim();
  if (/^["'].*["']$/.test(k)) k = k.slice(1, -1);
  return [k, m[2] ?? ''];
}

const indentOf = (l) => l.search(/\S/);

export function parseYaml(src) {
  const lines = String(src)
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));
  let i = 0;

  function blockScalar(parentIndent, folded) {
    const parts = [];
    while (i < lines.length && indentOf(lines[i]) > parentIndent) {
      parts.push(lines[i].trim());
      i++;
    }
    return parts.join(folded ? ' ' : '\n');
  }

  function block(minIndent) {
    if (i >= lines.length) return null;
    const ind = indentOf(lines[i]);
    if (ind < minIndent) return null;
    const isList = /^-(\s|$)/.test(lines[i].trim());
    if (isList) {
      const arr = [];
      while (i < lines.length && indentOf(lines[i]) === ind && /^-(\s|$)/.test(lines[i].trim())) {
        const rest = lines[i].trim().slice(1).trim();
        i++;
        if (rest === '') arr.push(block(ind + 1));
        else arr.push(parseScalar(rest));
      }
      return arr;
    }
    const obj = {};
    while (i < lines.length) {
      const l = lines[i];
      const li = indentOf(l);
      if (li < ind) break;
      if (li > ind) {
        i++; // línea huérfana: se ignora
        continue;
      }
      if (/^-(\s|$)/.test(l.trim())) break;
      const [k, v] = splitKV(l.trim());
      i++;
      if (k === null) continue;
      if (v === '|' || v === '|-' || v === '>' || v === '>-') {
        obj[k] = blockScalar(ind, v.startsWith('>'));
      } else if (v === '') {
        const nxt = lines[i];
        if (nxt !== undefined && indentOf(nxt) > ind) obj[k] = block(ind + 1);
        else if (nxt !== undefined && indentOf(nxt) === ind && /^-(\s|$)/.test(nxt.trim())) obj[k] = block(ind);
        else obj[k] = '';
      } else obj[k] = parseScalar(v);
    }
    return obj;
  }

  return block(0) ?? {};
}

function fmtScalar(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  const s = String(v);
  if (s === '' || /^[\s\-?:,[\]{}#&*!|>'"%@`]|: |\s#|^(true|false|null|~|-?\d+(\.\d+)?)$|\n|\s$/.test(s)) return JSON.stringify(s);
  return s;
}

export function stringifyYaml(obj, indent = 0) {
  const pad = ' '.repeat(indent);
  let out = '';
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      if (v.length === 0) out += `${pad}${k}: []\n`;
      else if (v.every((x) => typeof x !== 'object' || x === null) && v.join(', ').length < 70)
        out += `${pad}${k}: [${v.map(fmtScalar).join(', ')}]\n`;
      else out += `${pad}${k}:\n` + v.map((x) => `${pad}  - ${fmtScalar(x)}\n`).join('');
    } else if (v && typeof v === 'object') {
      out += `${pad}${k}:\n` + stringifyYaml(v, indent + 2);
    } else out += `${pad}${k}: ${fmtScalar(v)}\n`;
  }
  return out;
}

export function buildNote(data, body) {
  return `---\n${stringifyYaml(data)}---\n\n${String(body ?? '').trim()}\n`;
}

// [[destino]] , [[destino|alias]] , [[destino#sección]] → 'destino'
export function extractWikilinks(text) {
  const out = new Set();
  for (const m of String(text).matchAll(/\[\[([^\]|#\n]+)(?:#[^\]|\n]*)?(?:\|[^\]\n]*)?\]\]/g)) out.add(m[1].trim());
  return [...out];
}
