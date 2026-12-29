// Markdown → HTML seguro (todo se escapa antes de dar formato). Soporta lo que usa la bóveda:
// títulos, listas (y casillas), tablas, código, citas, callouts de Obsidian (> [!tip]) y [[wikilinks]].
import { tr } from './idioma.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function inline(s, resolver) {
  let t = esc(s);
  const codes = [];
  t = t.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  t = t.replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, ref, alias) => {
    const r = resolver?.(ref.trim());
    const label = alias ?? (r ? r.titulo : ref);
    return r ? `<a class="wikilink" href="${esc(r.href ?? `#/item/${r.id}`)}" data-tipo="${r.tipo}">${label}</a>` : `<span class="wikilink roto" title="${tr('No existe en la bóveda')}">${label}</span>`;
  });
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>').replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1<em>$2</em>');
  t = t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  return t;
}

const CALLOUTS = { tip: '💡', note: 'ℹ️', info: 'ℹ️', warning: '⚠️', danger: '⛔', example: '🧪', quote: '❝' };

export function renderMarkdown(src, resolver) {
  const lines = String(src).replace(/\r/g, '').split('\n');
  let html = '';
  let i = 0;
  const para = [];
  const flush = () => {
    if (para.length) html += `<p>${inline(para.join(' '), resolver)}</p>`;
    para.length = 0;
  };
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      flush();
      const lang = l.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      html += `<pre class="code" data-lang="${esc(lang)}"><code>${esc(buf.join('\n'))}</code></pre>`;
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      flush();
      html += `<h${m[1].length}>${inline(m[2], resolver)}</h${m[1].length}>`;
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) {
      flush();
      html += '<hr>';
      i++;
      continue;
    }
    if (/^>\s?/.test(l)) {
      flush();
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      const c = buf[0]?.match(/^\[!(\w+)\]\s*(.*)$/);
      if (c) {
        const k = c[1].toLowerCase();
        html += `<div class="callout callout-${esc(k)}"><div class="callout-t">${CALLOUTS[k] ?? 'ℹ️'} ${inline(c[2] || k, resolver)}</div>${renderMarkdown(buf.slice(1).join('\n'), resolver)}</div>`;
      } else html += `<blockquote>${renderMarkdown(buf.join('\n'), resolver)}</blockquote>`;
      continue;
    }
    if (/^\|.*\|\s*$/.test(l) && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) {
      flush();
      const row = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = row(l);
      i += 2;
      let t = `<div class="tabla"><table><thead><tr>${head.map((h) => `<th>${inline(h, resolver)}</th>`).join('')}</tr></thead><tbody>`;
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) t += `<tr>${row(lines[i++]).map((c) => `<td>${inline(c, resolver)}</td>`).join('')}</tr>`;
      html += t + '</tbody></table></div>';
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      flush();
      const ordered = /^\s*\d+\./.test(l);
      let t = ordered ? '<ol>' : '<ul>';
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        let item = lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, '');
        const cb = item.match(/^\[( |x)\]\s+(.*)$/i);
        if (cb) item = `<label class="check"><input type="checkbox" disabled ${cb[1] !== ' ' ? 'checked' : ''}> ${inline(cb[2], resolver)}</label>`;
        else item = inline(item, resolver);
        t += `<li>${item}</li>`;
      }
      html += t + (ordered ? '</ol>' : '</ul>');
      continue;
    }
    if (!l.trim()) {
      flush();
      i++;
      continue;
    }
    para.push(l.trim());
    i++;
  }
  flush();
  return html;
}

export { esc };
