// Pruebas de integración: el servidor MCP por stdio (como lo arranca Claude Code) y la API HTTP.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canalEnArgumentos } from '../src/mcp.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function entornoAislado() {
  // Copia del proyecto mínima: bóveda propia y estado propio para no tocar el real.
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'collie-int-'));
  fs.cpSync(path.join(RAIZ, 'test/fixtures/vault'), path.join(d, 'vault'), { recursive: true });
  return d;
}

function mcp(collieDir) {
  const p = spawn(process.execPath, [path.join(RAIZ, 'src/mcp.mjs')], { env: { ...process.env, COLLIE_DIR: collieDir }, stdio: ['pipe', 'pipe', 'inherit'] });
  let buf = '';
  const pend = new Map();
  const notifs = [];
  p.stdout.on('data', (c) => {
    buf += c;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      if (m.id !== undefined && pend.has(m.id)) pend.get(m.id)(m);
      else if (m.method) notifs.push(m);
    }
  });
  let id = 0;
  const call = (method, params = {}) =>
    new Promise((res) => {
      const n = ++id;
      pend.set(n, res);
      p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n');
    });
  return { p, call, notifs, close: () => p.kill() };
}

const procs = [];
after(() => procs.forEach((x) => x.close()));

test('MCP: handshake, herramientas, prompts y recursos', async () => {
  const dir = entornoAislado();
  const s = mcp(dir);
  procs.push(s);
  const init = await s.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } });
  assert.equal(init.result.serverInfo.name, 'collie');
  assert.ok(init.result.capabilities.experimental['claude/channel']);
  const tools = (await s.call('tools/list')).result.tools.map((t) => t.name);
  assert.deepEqual(tools.sort(), ['collie_buscar', 'collie_escanear', 'collie_fuentes', 'collie_guardar_borrador', 'collie_leer', 'collie_listar_packs', 'collie_responder']);

  const b = await s.call('tools/call', { name: 'collie_buscar', arguments: { q: 'correo' } });
  assert.match(b.result.content[0].text, /skill\/redactar-correos/);

  const l = await s.call('tools/call', { name: 'collie_leer', arguments: { id: 'skill/redactar-correos' } });
  assert.match(l.result.content[0].text, /Enlazado desde: .*pack\/oficina/);

  const esc = await s.call('tools/call', { name: 'collie_escanear', arguments: { id: 'skill/optimizador-rapido' } });
  assert.match(esc.result.content[0].text, /Nivel de riesgo: alto/);

  const prompts = (await s.call('prompts/list')).result.prompts.map((x) => x.name);
  assert.ok(prompts.includes('metodologia-trabajo-con-ia'));
  const pg = await s.call('prompts/get', { name: 'revision-en-dos-pasos', arguments: { tarea: 'revisar contrato' } });
  assert.match(pg.result.messages[0].content.text, /Borrador[\s\S]*revisar contrato/);

  const res = (await s.call('resources/list')).result.resources;
  assert.ok(res.some((r) => r.uri === 'collie://conocimiento/glosario-ia'));
});

test('MCP: guardar borrador crea nota en estado borrador y no sobrescribe', async () => {
  const dir = entornoAislado();
  const s = mcp(dir);
  procs.push(s);
  await s.call('initialize', {});
  const r = await s.call('tools/call', { name: 'collie_guardar_borrador', arguments: { tipo: 'skill', titulo: 'Actas de reunión', descripcion: 'Prepara actas. Úsala cuando…', cuerpo: '# Pasos\nVer [[revision-en-dos-pasos]]', tags: ['oficina'] } });
  assert.match(r.result.content[0].text, /skill\/actas-de-reunion/);
  const txt = fs.readFileSync(path.join(dir, 'vault/skills/actas-de-reunion/SKILL.md'), 'utf8');
  assert.match(txt, /estado: borrador/);
  assert.match(txt, /name: actas-de-reunion/);
  const dup = await s.call('tools/call', { name: 'collie_guardar_borrador', arguments: { tipo: 'skill', slug: 'redactar-correos', titulo: 'x', descripcion: 'x', cuerpo: 'x' } });
  assert.equal(dup.result.isError, true);
  const mal = await s.call('tools/call', { name: 'collie_guardar_borrador', arguments: { tipo: 'skill', slug: '../../x', titulo: 'x', descripcion: 'x', cuerpo: 'x' } });
  assert.equal(mal.result.isError, true);
});

test('MCP: canal — detecta la opción de arranque y empuja órdenes como notificación', async () => {
  assert.equal(canalEnArgumentos(['claude', '--dangerously-load-development-channels', 'server:collie']), true);
  assert.equal(canalEnArgumentos(['claude', '--channels=server:collie']), true);
  assert.equal(canalEnArgumentos(['claude', '--channels', 'plugin:otro']), false);
  assert.equal(canalEnArgumentos(['claude']), false);

  // Lanzado desde node (no desde claude --channels): el canal se considera inactivo y NO debe consumir la cola.
  const dir = entornoAislado();
  const { Canal } = await import('../src/core/channel.mjs');
  const canal = new Canal(path.join(dir, '.collie/canal'));
  const o = canal.encolar('crear-skill', { descripcion: 'prueba' });
  const s = mcp(dir);
  procs.push(s);
  await s.call('initialize', {});
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal(s.notifs.length, 0, 'sin canal no se envía nada');
  assert.equal(canal.recoger().length, 1, 'la orden sigue en cola');
  assert.equal(canal.conexion().conectado, true, 'pero el latido indica MCP vivo');
  assert.equal(canal.conexion().canal, false);

  // La respuesta de Claude llega a la interfaz
  await s.call('tools/call', { name: 'collie_responder', arguments: { id: o.id, estado: 'recibida' } });
  assert.equal(canal.historial()[0].estado, 'recibida');
});

test('MCP: con el canal activo empuja notifications/claude/channel', async () => {
  // Simula que el padre es `claude --channels server:collie` envolviendo el MCP en un proceso con esos argumentos.
  const dir = entornoAislado();
  const { Canal } = await import('../src/core/channel.mjs');
  const canal = new Canal(path.join(dir, '.collie/canal'));
  const o = canal.encolar('revisar-seguridad', { id: 'skill/optimizador-rapido' });
  const wrapper = `const {spawn}=require('child_process');const c=spawn(process.execPath,[${JSON.stringify(path.join(RAIZ, 'src/mcp.mjs'))}],{stdio:'inherit',env:process.env});c.on('exit',x=>process.exit(x??0));`;
  const p = spawn(process.execPath, ['-e', wrapper, '--', '--dangerously-load-development-channels', 'server:collie'], { env: { ...process.env, COLLIE_DIR: dir }, stdio: ['pipe', 'pipe', 'inherit'] });
  procs.push({ close: () => p.kill() });
  const notif = await new Promise((res, rej) => {
    let buf = '';
    const t = setTimeout(() => rej(new Error('sin notificación')), 5000);
    p.stdout.on('data', (c) => {
      buf += c;
      for (const l of buf.split('\n').slice(0, -1)) {
        const m = JSON.parse(l);
        if (m.method === 'notifications/claude/channel') {
          clearTimeout(t);
          res(m);
        }
      }
    });
  });
  assert.equal(notif.params.meta.id, o.id);
  assert.match(notif.params.content, /revisa la seguridad de `skill\/optimizador-rapido`/);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(canal.recoger().length, 0);
  assert.equal(canal.historial()[0].estado, 'enviada');
});

test('HTTP: token, host, origen y flujo de API', async () => {
  const dir = entornoAislado();
  const port = 4600 + Math.floor(Math.random() * 300);
  const token = 'x'.repeat(48);
  const p = spawn(process.execPath, [path.join(RAIZ, 'src/server.mjs')], { env: { ...process.env, COLLIE_DIR: dir, COLLIE_PORT: String(port), COLLIE_TOKEN: token }, stdio: 'ignore' });
  procs.push({ close: () => p.kill() });
  fs.cpSync(path.join(RAIZ, 'ui'), path.join(dir, 'ui'), { recursive: true });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 150; i++) {
    try {
      await fetch(base + '/');
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  const H = { 'x-collie-token': token, 'content-type': 'application/json' };
  assert.equal((await fetch(`${base}/api/estado`)).status, 401);
  assert.equal((await fetch(`${base}/api/estado`, { headers: { ...H, origin: 'http://evil.example' } })).status, 403);
  const idx = await fetch(`${base}/`);
  assert.match(idx.headers.get('content-security-policy'), /script-src 'self'/);
  assert.match(await idx.text(), new RegExp(token));
  assert.equal((await fetch(`${base}/../package.json`)).status, 404);

  const st = await (await fetch(`${base}/api/estado`, { headers: H })).json();
  assert.equal(st.config.destino, 'pruebas');
  assert.ok(st.raiz.startsWith(dir), 'por defecto escribe solo en la carpeta de pruebas');

  // pasar a modo real exige confirmación escrita
  assert.equal((await fetch(`${base}/api/config`, { method: 'PUT', headers: H, body: JSON.stringify({ destino: 'real' }) })).status, 400);

  // aplicar un pack y deshacerlo por la API
  const reg = await (await fetch(`${base}/api/packs/oficina/aplicar`, { method: 'POST', headers: H, body: JSON.stringify({ destinos: ['claude-code'], alcance: 'global' }) })).json();
  assert.ok(reg.ficheros.length > 3);
  assert.ok(fs.existsSync(path.join(dir, '.collie/pruebas-home/.claude/skills/redactar-correos/SKILL.md')));
  // la revisión de seguridad es opcional: desactivada por defecto, al activarla bloquea lo de riesgo alto
  assert.equal(st.config.seguridad, false);
  const planRiesgo = await (await fetch(`${base}/api/packs/demo-riesgo/plan`, { method: 'POST', headers: H, body: '{}' })).json();
  assert.equal(planRiesgo.bloqueado, false, 'sin la revisión activada no bloquea');
  assert.equal((await fetch(`${base}/api/config`, { method: 'PUT', headers: H, body: JSON.stringify({ seguridad: 'si' }) })).status, 400);
  await fetch(`${base}/api/config`, { method: 'PUT', headers: H, body: JSON.stringify({ seguridad: true }) });
  const bloqueado = await fetch(`${base}/api/packs/demo-riesgo/aplicar`, { method: 'POST', headers: H, body: '{}' });
  assert.equal(bloqueado.status, 400);
  assert.equal((await (await fetch(`${base}/api/estado`, { headers: H })).json()).config.destino, 'pruebas', 'activar la revisión no cambia el destino');
  await fetch(`${base}/api/aplicaciones/${reg.id}/deshacer`, { method: 'POST', headers: H });
  assert.ok(!fs.existsSync(path.join(dir, '.collie/pruebas-home/.claude/skills')));

  // elegir las piezas de un perfil: valida que existan y no toca lo que no se manda
  const piezas = (b) => fetch(`${base}/api/packs/oficina/piezas`, { method: 'PUT', headers: H, body: JSON.stringify(b) });
  assert.equal((await piezas({ skills: ['no-existe'] })).status, 400);
  assert.equal((await piezas({ skills: ['../../etc'] })).status, 400);
  assert.equal((await piezas({ skills: 'resumir-documentos' })).status, 400);
  assert.equal((await piezas({ fuentes: ['ninguna'] })).status, 400);
  assert.equal((await fetch(`${base}/api/packs/no-existe/piezas`, { method: 'PUT', headers: H, body: '{}' })).status, 404);
  const antes = await (await fetch(`${base}/api/items/pack/oficina`, { headers: H })).json();
  assert.equal((await piezas({ skills: ['resumir-documentos', 'resumir-documentos'], conocimiento: [] })).status, 200);
  const despues = await (await fetch(`${base}/api/items/pack/oficina`, { headers: H })).json();
  assert.deepEqual(despues.componentes.skill, ['resumir-documentos']);
  assert.deepEqual(despues.componentes.conocimiento, []);
  assert.deepEqual(despues.componentes.mcp, antes.componentes.mcp, 'lo que no se manda no cambia');
  assert.equal(despues.titulo, antes.titulo);

  // borrar un perfil: lo retira de donde esté instalado y su nota va a la papelera, no se pierde
  await fetch(`${base}/api/packs/oficina/aplicar`, { method: 'POST', headers: H, body: JSON.stringify({ destinos: ['claude-code'], alcance: 'global' }) });
  assert.ok(fs.existsSync(path.join(dir, '.collie/pruebas-home/.claude/skills/resumir-documentos/SKILL.md')));
  assert.equal((await fetch(`${base}/api/packs/no-existe`, { method: 'DELETE', headers: H })).status, 404);
  assert.equal((await fetch(`${base}/api/packs/oficina`, { method: 'DELETE' })).status, 401, 'sin token no se borra');
  const borrado = await (await fetch(`${base}/api/packs/oficina`, { method: 'DELETE', headers: H })).json();
  assert.equal(borrado.retiradas.length, 1);
  assert.ok(!fs.existsSync(path.join(dir, '.collie/pruebas-home/.claude/skills/resumir-documentos')), 'se retira de la IA');
  assert.ok(!fs.existsSync(path.join(dir, 'vault/packs/oficina.md')));
  assert.ok(fs.existsSync(borrado.papelera) && borrado.papelera.startsWith(path.join(dir, '.collie/papelera')));
  assert.ok(fs.existsSync(path.join(dir, 'vault/skills/resumir-documentos/SKILL.md')), 'las piezas no se tocan');
  assert.equal((await fetch(`${base}/api/items/pack/oficina`, { headers: H })).status, 404);

  // los valores de credenciales nunca vuelven por la API
  await fetch(`${base}/api/secretos`, { method: 'PUT', headers: H, body: JSON.stringify({ nombre: 'GITHUB_TOKEN', valor: 'ghp_secreto' }) });
  const sec = await (await fetch(`${base}/api/secretos`, { headers: H })).text();
  assert.equal(sec, '["GITHUB_TOKEN"]');
  assert.equal((fs.statSync(path.join(dir, '.collie/secretos.json')).mode & 0o777).toString(8), '600');
});
