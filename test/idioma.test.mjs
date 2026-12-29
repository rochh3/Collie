import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { leerJs } from './extraer-textos.mjs';
import { alIngles, clavesDe, porTextos } from '../ui/idioma.js';
import { EN, EN_SERVIDOR } from '../ui/en.js';

const RAIZ = path.resolve(import.meta.dirname, '..');
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const huecos = (s) => s.split('{}').length - 1;

// Se escriben igual en los dos idiomas.
const IGUALES = new Set([
  '{}Tutorial', 'Tutorial', 'Collie', 'Ctrl K', 'local', '{}Global', 'Global', '{}Skills', 'Skill', 'Skills', 'Plugins', 'Plugins:', 'Id:', 'v{}', 'Web3',
  'vault/{}', '~/perfiles-ia/pentesting', 'API_TOKEN', 'GITHUB_TOKEN', 'COLLIE_PERFIL', '{}/.collie/pruebas-home', '.collie/secretos.json',
  'claude mcp add collie -s user -- node {}', 'collie_leer("{}")',
]);
const falta = (k) => !(k in EN) && !IGUALES.has(k);

test('idioma: todos los textos de la interfaz tienen traducción al inglés', () => {
  const claves = new Set(clavesDe([leer('ui/index.html').replace(/^[\s\S]*<body>/, '')]));
  for (const f of ['ui/app.js', 'ui/tour.js', 'ui/md.js']) {
    const { plantillas, cadenas } = leerJs(leer(f));
    for (const p of plantillas) if (['h', 'crudo', 'tr'].includes(p.etiqueta)) clavesDe(p.partes, p.etiqueta !== 'tr').forEach((k) => claves.add(k));
    // tr('…'), avisos, diálogos, tablas de nombres y pasos del tutorial
    for (const c of cadenas) if (/\btr\($|\btoast\($|\b(titulo|texto|ok|sub|cap|one|many|help):$/.test(c.antes)) clavesDe([c.valor], false).forEach((k) => claves.add(k));
  }
  assert.ok(claves.size > 400, `solo ${claves.size} textos: ¿se han leído bien los ficheros?`);
  assert.deepEqual([...claves].filter(falta), []);
});

test('idioma: áreas, subgrupos y colores tienen traducción', () => {
  const areas = [...leer('src/core/categorias.mjs').matchAll(/nombre: '([^']+)'/g)].map((m) => m[1]);
  const colores = [...leer('ui/topo.js').matchAll(/nombre: '([^']+)'/g)].map((m) => m[1]);
  assert.ok(areas.length && colores.length);
  assert.deepEqual([...areas, ...colores].filter(falta), []);
});

test('idioma: los mensajes del servidor se traducen', () => {
  const sin = [];
  for (const f of ['src/server.mjs', ...fs.readdirSync(path.join(RAIZ, 'src/core')).filter((x) => x.endsWith('.mjs')).map((x) => `src/core/${x}`)]) {
    for (const m of leer(f).matchAll(/(?:\badd\('[\w-]+', '\w+', |HttpError\(\d+, |msg: |avisos\.push\(|detalle\.push\()('[^'\n]+'|`(?:[^`$]|\$\{[^}]*\})+`)/g)) {
      const s = m[1].slice(1, -1).replace(/\$\{[^}]*\}/g, 'X');
      if (!/[a-zñ]/.test(s)) continue; // «X»: solo valores
      if (alIngles(s) === null) sin.push(`${f}: ${s}`);
    }
  }
  assert.deepEqual(sin, []);
});

test('idioma: las traducciones conservan los huecos y el formato', () => {
  for (const [es, en] of [...Object.entries(EN), ...Object.entries(EN_SERVIDOR)]) {
    assert.equal(huecos(en), huecos(es), es);
    assert.equal(en.split('**').length, es.split('**').length, es);
    assert.ok(!/[<>]/.test(en.replace('<name>', '')), `sin HTML: ${es}`);
  }
});

test('idioma: solo se traduce el texto visible, nunca clases, enlaces ni acciones', () => {
  const html = '<a class="Abrir" href="#/Abrir" title="Abrir" data-action="Abrir">Abrir</a>';
  assert.equal(porTextos(html, () => 'Open'), '<a class="Abrir" href="#/Abrir" title="Open" data-action="Abrir">Open</a>');
});

test('idioma: los mensajes con valores los conservan', () => {
  assert.equal(alIngles('no existe la carpeta ~/a$&b'), 'the folder ~/a$&b does not exist');
  assert.equal(alIngles('mensaje que nadie ha escrito'), null);
});
