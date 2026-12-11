// Lanzador: «▶ Abrir» prepara el perfil en la carpeta elegida y abre el programa (aquí, simulado).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { guion, normalizarCarpeta, limpiarPrompt, lanzar, listarCarpetas, APPS } from '../src/core/lanzador.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const procs = [];
after(() => procs.forEach((p) => p.kill()));

test('guion: carpeta y petición quedan como texto, nunca como código', () => {
  const malo = `x'; touch /tmp/collie-pwn-$RANDOM; echo '`;
  const g = guion('claude-terminal', `/home/u/bb/obj'$(id)`, { prompt: malo, titulo: 'Pentesting;rm -rf /' });
  // bash -n valida la sintaxis; y ejecutando solo las líneas de cd/echo con un "claude" falso comprobamos que no se inyecta nada.
  assert.equal(spawnSync('bash', ['-n'], { input: g }).status, 0);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "collie-lz-obj'$(id)"));
  const fake = fs.mkdtempSync(path.join(os.tmpdir(), 'collie-bin-'));
  fs.writeFileSync(path.join(fake, 'claude'), '#!/bin/sh\nprintf "%s\\n" "$PWD" "$@"\n', { mode: 0o755 });
  const g2 = guion('claude-terminal', dir, { prompt: malo }).replaceAll('exec bash -il', 'exit 0');
  const r = spawnSync('bash', ['-c', g2], { env: { ...process.env, PATH: `${fake}:${process.env.PATH}` }, encoding: 'utf8' });
  const lineas = r.stdout.trim().split('\n');
  assert.equal(lineas.at(-2), dir, 'entra en la carpeta exacta');
  assert.equal(lineas.at(-1), limpiarPrompt(malo), 'la petición llega literal como un único argumento');
  assert.doesNotMatch(g, /Pentesting;rm/, 'el título se limpia');
});

test('guion: cada programa usa su orden y forma de pasar la petición', () => {
  assert.match(guion('gemini-terminal', '/tmp/a', { prompt: 'hola' }), /^gemini '-i' 'hola'$/m);
  assert.match(guion('codex-terminal', '/tmp/a'), /^codex$/m);
  assert.equal(APPS['vscode-claude'].destino, 'claude-code', 'VS Code con Claude usa la configuración de Claude Code');
});

test('carpetas: se normalizan y se limitan a home y discos montados', () => {
  assert.equal(normalizarCarpeta('~/bb/x'), path.join(os.homedir(), 'bb/x'));
  assert.throws(() => normalizarCarpeta('/etc'), /carpeta personal/);
  assert.throws(() => normalizarCarpeta('relativa/x'), /ruta completa/);
  assert.throws(() => normalizarCarpeta('/home/../etc'), /carpeta personal/);
  assert.throws(() => normalizarCarpeta(`${os.homedir()}/a\nb`), /no válidos/);
  const l = listarCarpetas(null);
  assert.equal(l.ruta, os.homedir());
  assert.ok(l.carpetas.every((c) => !c.startsWith('.')), 'no enseña carpetas ocultas');
});

test('lanzar (simulado): terminal vía guion y editor con la carpeta como argumento', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'collie-g-'));
  const t = lanzar('claude-terminal', '/tmp/x', { dirGuiones: d, simular: true, titulo: 'P' });
  assert.equal(t.metodo, 'terminal');
  assert.ok(t.args.at(-1).startsWith(d), 'la terminal solo recibe la ruta del guion');
  assert.equal(fs.readdirSync(d).length, 0, 'en simulación no deja guiones');
  const e = lanzar('vscode-claude', '/tmp/x y', { dirGuiones: d, simular: true });
  assert.deepEqual(e.args, ['/tmp/x y']);
});

test('HTTP: «Abrir» prepara el perfil en otra carpeta, recuerda la elección y no rompe lo instalado', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'collie-ab-'));
  fs.cpSync(path.join(RAIZ, 'test/fixtures/vault'), path.join(dir, 'vault'), { recursive: true });
  fs.cpSync(path.join(RAIZ, 'ui'), path.join(dir, 'ui'), { recursive: true });
  const port = 4900 + Math.floor(Math.random() * 300);
  const token = 'y'.repeat(48);
  const p = spawn(process.execPath, [path.join(RAIZ, 'src/server.mjs')], { env: { ...process.env, COLLIE_DIR: dir, COLLIE_PORT: String(port), COLLIE_TOKEN: token, COLLIE_LANZAR: 'simular' }, stdio: 'ignore' });
  procs.push(p);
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
  const post = async (u, b) => {
    const r = await fetch(base + u, { method: 'POST', headers: H, body: JSON.stringify(b) });
    return { status: r.status, j: await r.json() };
  };
  const trabajo = path.join(os.homedir(), 'bb-objetivo-de-prueba');

  // Programa no válido y carpeta fuera de lo permitido → rechazados
  assert.equal((await post('/api/packs/oficina/abrir', { app: 'rm -rf' })).status, 400);
  assert.equal((await post('/api/packs/oficina/abrir', { app: 'claude-terminal', carpeta: '/etc' })).status, 400);

  // Abrir con Claude en una carpeta de trabajo (modo pruebas → copia aislada)
  const a = await post('/api/packs/oficina/abrir', { app: 'claude-terminal', carpeta: trabajo, prompt: 'hola' });
  assert.equal(a.status, 200, JSON.stringify(a.j));
  assert.ok(a.j.carpeta.startsWith(path.join(dir, '.collie/pruebas-home')), 'en modo pruebas no toca la carpeta real');
  assert.ok(a.j.carpeta.endsWith('bb-objetivo-de-prueba'));
  assert.ok(a.j.cambios > 0);
  assert.ok(fs.existsSync(path.join(a.j.carpeta, '.claude/skills/redactar-correos/SKILL.md')), 'el perfil queda instalado en esa carpeta');
  assert.match(a.j.guion, /'hola'/);
  assert.ok(!fs.existsSync(trabajo), 'la carpeta real no se crea en modo pruebas');

  // Abrir otra vez la misma carpeta con Codex: añade Codex sin quitar lo de Claude
  const b = await post('/api/packs/oficina/abrir', { app: 'codex-terminal', carpeta: trabajo });
  assert.equal(b.status, 200);
  assert.ok(fs.existsSync(path.join(b.j.carpeta, '.claude/skills/redactar-correos/SKILL.md')), 'lo de Claude sigue');
  assert.ok(fs.existsSync(path.join(b.j.carpeta, 'AGENTS.md')), 'y se añade Codex');

  // La elección queda recordada para el «un clic»
  const prefs = await (await fetch(base + '/api/lanzador', { headers: H })).json();
  assert.deepEqual(prefs.oficina, { app: 'codex-terminal', carpeta: trabajo });
  assert.equal(prefs.recientes[0], trabajo);

  // Con la revisión de seguridad activada, un perfil con piezas bloqueadas no se abre
  await fetch(base + '/api/config', { method: 'PUT', headers: H, body: JSON.stringify({ seguridad: true }) });
  assert.equal((await post('/api/packs/demo-riesgo/abrir', { app: 'claude-terminal' })).status, 409);
});
