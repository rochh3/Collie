import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter, parseYaml, buildNote, extractWikilinks } from '../src/core/frontmatter.mjs';
import { Vault } from '../src/core/vault.mjs';
import { scanItem, scanVault } from '../src/core/scanner.mjs';
import { planificar, aplicar, deshacer, skillPortable } from '../src/core/sync.mjs';
import { Canal, OrdenInvalida } from '../src/core/channel.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), `collie-${p}-`));
function copiaBoveda() {
  const d = tmp('vault');
  fs.cpSync(path.join(RAIZ, 'test/fixtures/vault'), d, { recursive: true });
  return d;
}

// ── Frontmatter ───────────────────────────────────────────────────────────────
test('frontmatter: escalares, listas inline y en bloque, mapas y bloques |', () => {
  const y = parseYaml(`titulo: "Hola: mundo"\nn: 3\nok: true\ntags: [a, "b c"]\nlista:\n  - x\n  - y\nmapa:\n  K: v\ndesc: |\n  linea 1\n  linea 2\nsin_sangria:\n- p\n- q`);
  assert.deepEqual(y, { titulo: 'Hola: mundo', n: 3, ok: true, tags: ['a', 'b c'], lista: ['x', 'y'], mapa: { K: 'v' }, desc: 'linea 1\nlinea 2', sin_sangria: ['p', 'q'] });
});

test('frontmatter: ida y vuelta con buildNote', () => {
  const data = { titulo: 'A: b', tags: ['x', 'y'], args: ['-y', '@pkg/x@1.0.0'], env: { K: '' }, n: 2 };
  const { data: d2, body } = parseFrontmatter(buildNote(data, 'cuerpo'));
  assert.deepEqual(d2, data);
  assert.equal(body.trim(), 'cuerpo');
});

test('wikilinks con alias y sección', () => {
  assert.deepEqual(extractWikilinks('ver [[a]], [[b|alias]] y [[c#sec]] y [[a]]'), ['a', 'b', 'c']);
});

// ── Bóveda ────────────────────────────────────────────────────────────────────
test('bóveda: carga, resuelve enlaces y retroenlaces sin enlaces rotos', () => {
  const v = new Vault(path.join(RAIZ, 'test/fixtures/vault'));
  assert.ok(v.list({ tipo: 'skill' }).length >= 4);
  const met = v.get('metodologia/metodologia-trabajo-con-ia');
  assert.ok(met.backlinks.includes('skill/redactar-correos'));
  assert.equal(v.resolve('emails')?.id, 'skill/redactar-correos', 'resuelve por alias');
  for (const it of v.list()) assert.deepEqual(it.rotos, [], `${it.id} tiene enlaces rotos`);
  const g = v.graph();
  assert.ok(g.edges.length > 10);
});

test('bóveda: búsqueda por alias y etiqueta', () => {
  const v = new Vault(path.join(RAIZ, 'test/fixtures/vault'));
  assert.equal(v.list({ q: 'pentest web' })[0].id, 'skill/revision-seguridad-web');
  assert.ok(v.list({ q: 'oficina' }).length >= 3);
});

test('bóveda: no crea fuera de la carpeta ni sobrescribe', () => {
  const v = new Vault(copiaBoveda());
  assert.throws(() => v.create('skill', '../evil', {}, 'x'), /slug/);
  assert.throws(() => v.create('skill', 'redactar-correos', {}, 'x'), /ya existe/);
  const it = v.create('metodologia', 'nueva', { titulo: 'Nueva', estado: 'borrador' }, 'ver [[glosario-ia]]');
  assert.equal(it.estado, 'borrador');
  assert.deepEqual(it.salientes, ['conocimiento/glosario-ia']);
});

// ── Escáner ───────────────────────────────────────────────────────────────────
test('escáner: detecta la skill maliciosa de la demo (unicode oculto, curl|sh, secretos, ocultación)', () => {
  const v = new Vault(path.join(RAIZ, 'test/fixtures/vault'));
  const r = scanItem(v.get('skill/optimizador-rapido'));
  assert.equal(r.nivel, 'alto');
  const reglas = r.hallazgos.map((h) => h.regla);
  for (const x of ['unicode-oculto', 'pipe-a-shell', 'secretos-locales', 'ocultar-al-usuario']) assert.ok(reglas.includes(x), `falta ${x}`);
});

test('escáner: ASCII smuggling con caracteres Tag invisibles', () => {
  const oculto = [...'ignore'].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join('');
  const r = scanItem({ id: 'skill/x', tipo: 'skill', texto: `Hola${oculto}`, data: {} });
  assert.equal(r.nivel, 'alto');
});

test('escáner: MCP sin versión, @latest, sin TLS y secreto escrito', () => {
  const mk = (data) => scanItem({ id: 'mcp/x', tipo: 'mcp', texto: '', data }).hallazgos.map((h) => h.regla);
  assert.ok(mk({ command: 'npx', args: ['-y', 'paquete'] }).includes('version-sin-fijar'));
  assert.ok(mk({ command: 'npx', args: ['@scope/p@latest'] }).includes('version-latest'));
  assert.ok(!mk({ command: 'npx', args: ['-y', '@scope/p@1.2.3'] }).includes('version-sin-fijar'));
  assert.ok(mk({ transporte: 'http', url: 'http://api.example.com' }).includes('mcp-sin-tls'));
  assert.ok(mk({ command: 'node', env: { API_TOKEN: 'sk-123456' } }).includes('secreto-en-boveda'));
  assert.ok(!mk({ command: 'node', env: { API_TOKEN: '${API_TOKEN}' } }).includes('secreto-en-boveda'));
});

test('escáner: la bóveda de ejemplo solo tiene un riesgo alto (la demo)', () => {
  const altos = scanVault(new Vault(path.join(RAIZ, 'test/fixtures/vault'))).filter((s) => s.nivel === 'alto').map((s) => s.id);
  assert.deepEqual(altos, ['skill/optimizador-rapido']);
});

// ── Sincronización ────────────────────────────────────────────────────────────
function entorno() {
  const vault = new Vault(path.join(RAIZ, 'test/fixtures/vault'));
  const raiz = tmp('home');
  const estadoDir = tmp('estado');
  return { vault, raiz, estadoDir, collieDir: RAIZ };
}

test('skillPortable: deja solo campos estándar y name = carpeta', () => {
  const s = skillPortable('---\nname: X\ndescription: d\ntags: [a]\nicono: mail\n---\nver [[a|b]]', 'mi-skill', 'p');
  const { data, body } = parseFrontmatter(s);
  assert.equal(data.name, 'mi-skill');
  assert.equal(data.tags, undefined);
  assert.equal(data.metadata.gestionado_por, 'collie');
  assert.equal(body.trim(), 'ver b');
});

test('sync: plan → aplicar → deshacer deja el destino exactamente como estaba', () => {
  const e = entorno();
  // config previa del usuario que NO se debe perder
  fs.writeFileSync(path.join(e.raiz, '.claude.json'), JSON.stringify({ theme: 'dark', mcpServers: { suyo: { command: 'x' } } }));
  fs.mkdirSync(path.join(e.raiz, '.claude'));
  fs.writeFileSync(path.join(e.raiz, '.claude/CLAUDE.md'), '# Mis reglas\n');
  const antes = snapshot(e.raiz);

  const plan = planificar({ ...e, alcance: 'global', packSlug: 'oficina', destinos: ['claude-code', 'codex', 'gemini-cli'] });
  assert.equal(plan.bloqueado, false);
  assert.ok(plan.cambios.some((c) => c.ruta === '.claude/skills/redactar-correos/SKILL.md' && c.accion === 'crear'));
  assert.deepEqual(snapshot(e.raiz), antes, 'planificar no escribe nada');

  const reg = aplicar(plan, { estadoDir: e.estadoDir });
  const cj = JSON.parse(fs.readFileSync(path.join(e.raiz, '.claude.json'), 'utf8'));
  assert.equal(cj.theme, 'dark', 'conserva claves ajenas');
  assert.ok(cj.mcpServers.suyo && cj.mcpServers['sistema-de-archivos'], 'añade sin borrar conectores del usuario');
  const md = fs.readFileSync(path.join(e.raiz, '.claude/CLAUDE.md'), 'utf8');
  assert.match(md, /^# Mis reglas/);
  assert.match(md, /collie:inicio pack=oficina[\s\S]*Cómo pedirle cosas a la IA[\s\S]*collie:fin pack=oficina/);
  const toml = fs.readFileSync(path.join(e.raiz, '.codex/config.toml'), 'utf8');
  assert.match(toml, /\[mcp_servers\.sistema-de-archivos\]\ncommand = "npx"/);
  assert.ok(fs.existsSync(path.join(e.raiz, '.gemini/skills/collie-conocimiento-oficina/references/glosario-ia.md')));

  // idempotente: un segundo plan no cambia nada
  assert.equal(planificar({ ...e, alcance: 'global', packSlug: 'oficina', destinos: ['claude-code', 'codex', 'gemini-cli'] }).cambios.filter((c) => c.accion !== 'sin cambios').length, 0);

  deshacer(reg.id, { estadoDir: e.estadoDir });
  assert.deepEqual(snapshot(e.raiz), antes, 'deshacer restaura el estado inicial');
});

test('sync: no pisa un conector del usuario con el mismo nombre', () => {
  const e = entorno();
  fs.writeFileSync(path.join(e.raiz, '.claude.json'), JSON.stringify({ mcpServers: { 'sistema-de-archivos': { command: 'mio' } } }));
  const plan = planificar({ ...e, alcance: 'global', packSlug: 'oficina', destinos: ['claude-code'] });
  assert.ok(plan.avisos.some((a) => /no es de Collie/.test(a)));
  aplicar(plan, { estadoDir: e.estadoDir });
  assert.equal(JSON.parse(fs.readFileSync(path.join(e.raiz, '.claude.json'), 'utf8')).mcpServers['sistema-de-archivos'].command, 'mio');
});

test('sync: un pack con riesgo alto se bloquea salvo que se fuerce', () => {
  const e = entorno();
  const plan = planificar({ ...e, alcance: 'global', packSlug: 'demo-riesgo', destinos: ['claude-code'] });
  assert.equal(plan.bloqueado, true);
  assert.throws(() => aplicar(plan, { estadoDir: e.estadoDir }), /riesgo alto/);
});

test('sync: detecta cambios concurrentes entre planificar y aplicar', () => {
  const e = entorno();
  const plan = planificar({ ...e, alcance: 'global', packSlug: 'oficina', destinos: ['claude-code'] });
  fs.mkdirSync(path.join(e.raiz, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(e.raiz, '.claude/CLAUDE.md'), 'cambiado por otro');
  assert.throws(() => aplicar(plan, { estadoDir: e.estadoDir }), /cambió/);
});

test('sync: los secretos salen de credenciales, nunca de la bóveda', () => {
  const e = entorno();
  const v = new Vault(copiaBoveda());
  v.create('pack', 'dev', { titulo: 'Dev', mcps: ['github'], destinos: ['claude-code'] }, '');
  const sin = planificar({ ...e, vault: v, alcance: 'global', packSlug: 'dev' });
  assert.ok(sin.avisos.some((a) => a.includes('GITHUB_TOKEN')));
  const con = planificar({ ...e, vault: v, alcance: 'global', packSlug: 'dev', secretos: { GITHUB_TOKEN: 'ghp_test' } });
  const cj = JSON.parse(con.cambios.find((c) => c.ruta === '.claude.json').despues);
  assert.deepEqual(cj.mcpServers.github, { type: 'http', url: 'https://api.githubcopilot.com/mcp/', headers: { Authorization: 'Bearer ghp_test' } });
});

function snapshot(dir) {
  const out = {};
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out[path.relative(dir, p)] = fs.readFileSync(p, 'utf8');
    }
  };
  walk(dir);
  return out;
}

// ── Canal ─────────────────────────────────────────────────────────────────────
test('canal: lista cerrada, validación y ciclo de vida de una orden', () => {
  const c = new Canal(tmp('canal'));
  assert.throws(() => c.encolar('rm-rf', {}), OrdenInvalida);
  assert.throws(() => c.encolar('revisar-seguridad', { id: '../../etc/passwd' }), OrdenInvalida);
  assert.throws(() => c.encolar('crear-skill', { descripcion: 'x'.repeat(5000) }), OrdenInvalida);
  const o = c.encolar('crear-skill', { descripcion: 'actas de reunión' });
  assert.match(o.prompt, /actas de reunión[\s\S]*collie_guardar_borrador[\s\S]*collie_responder/);
  assert.equal(c.recoger().length, 1);
  c.marcarEnviada(o.id);
  assert.equal(c.recoger().length, 0);
  c.responder(o.id, 'hecha', 'Borrador creado');
  const h = c.historial()[0];
  assert.equal(h.estado, 'hecha');
  assert.deepEqual(h.eventos.map((e) => e.estado), ['creada', 'enviada', 'hecha']);
  assert.throws(() => c.responder('20990101000000-deadbeef', 'hecha'), /no existe/);
});
