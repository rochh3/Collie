// Plugins de Claude Code por perfil: activar los del pack, apagar los globales ajenos, retirar sin rastro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vault } from '../src/core/vault.mjs';
import { planificar, planRetirada, aplicar } from '../src/core/sync.mjs';
import { catalogo, analizar } from '../src/core/plugins.mjs';
import { guion } from '../src/core/lanzador.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), `collie-${p}-`));
const escribir = (f, txt) => (fs.mkdirSync(path.dirname(f), { recursive: true }), fs.writeFileSync(f, typeof txt === 'string' ? txt : JSON.stringify(txt, null, 2)));

// Una instalación de Claude falsa: marketplace «tienda» con 2 plugins; «guardia» descargado y activo en global.
function claudeFalso() {
  const h = tmp('claudehome');
  const mk = path.join(h, '.claude/plugins/marketplaces/tienda');
  escribir(path.join(h, '.claude/plugins/known_marketplaces.json'), { tienda: { source: { source: 'github', repo: 'ejemplo/tienda' }, installLocation: mk } });
  escribir(path.join(mk, '.claude-plugin/marketplace.json'), {
    name: 'tienda',
    plugins: [
      { name: 'guardia', source: './plugins/guardia', description: 'Revisa commits' },
      { name: 'cazador', source: { source: 'github', repo: 'x/cazador' }, description: 'Skills de hunting', category: 'security' },
    ],
  });
  escribir(path.join(mk, 'plugins/guardia/skills/revisar/SKILL.md'), '---\nname: revisar\ndescription: x\n---\nRevisa el diff.');
  escribir(path.join(mk, 'plugins/guardia/hooks/hooks.json'), { hooks: { PreToolUse: [] } });
  escribir(path.join(h, '.claude/plugins/installed_plugins.json'), { version: 2, plugins: { 'guardia@tienda': [{ scope: 'user', installPath: path.join(mk, 'plugins/guardia'), version: '1.0.0' }] } });
  escribir(path.join(h, '.claude/settings.json'), { enabledPlugins: { 'guardia@tienda': true } });
  return h;
}

function entorno(plugins, extra = '') {
  const v = tmp('vault');
  fs.cpSync(path.join(RAIZ, 'test/fixtures/vault'), v, { recursive: true });
  escribir(path.join(v, 'packs/caza.md'), `---\ntitulo: Caza\ntipo: pack\nskills: [redactar-correos]\ndestinos: [claude-code]\n${plugins ? `plugins: [${plugins}]\n` : ''}${extra}---\n`);
  return { vault: new Vault(v), home: tmp('home'), estadoDir: tmp('estado'), collieDir: RAIZ };
}

test('catálogo: lee marketplaces, descargados y activos en global; analiza lo que trae', () => {
  const c = catalogo(claudeFalso());
  assert.deepEqual(c.activosGlobal, ['guardia@tienda']);
  const g = c.plugins.find((p) => p.id === 'guardia@tienda');
  assert.ok(g.descargado && g.activoGlobal);
  const k = c.plugins.find((p) => p.id === 'cazador@tienda');
  assert.equal(k.descargado, false);
  const a = analizar(g);
  assert.equal(a.skills, 1);
  assert.equal(a.hooks, true);
  assert.equal(a.nivel, 'medio', 'los hooks ejecutan comandos: se avisa');
  assert.equal(analizar(k).revisable, false);
});

test('perfil: activa sus plugins, apaga los globales ajenos y declara el marketplace', () => {
  const cat = catalogo(claudeFalso());
  const e = entorno('cazador@tienda');
  const plan = planificar({ ...e, packSlug: 'caza', plugins: cat });
  const ajustes = plan.cambios.find((c) => c.ruta === '.claude/settings.json');
  const obj = JSON.parse(ajustes.despues);
  assert.equal(obj.enabledPlugins['cazador@tienda'], true);
  assert.equal(obj.enabledPlugins['guardia@tienda'], false, 'el plugin global queda apagado en este perfil');
  assert.deepEqual(obj.extraKnownMarketplaces.tienda, { source: { source: 'github', repo: 'ejemplo/tienda' } });
  assert.ok(plan.avisos.some((a) => /aún no está descargado/.test(a)));

  // Retirar deja el fichero sin nada de Collie (también quita los «false»)
  aplicar(plan, { estadoDir: e.estadoDir });
  const ret = planRetirada({ estadoDir: e.estadoDir, clave: plan.clave });
  const tras = JSON.parse(ret.cambios.find((c) => c.ruta === '.claude/settings.json').despues);
  assert.deepEqual(tras.enabledPlugins, {});
  assert.deepEqual(tras.extraKnownMarketplaces, {});
});

test('perfil: sin aislar no apaga nada; y no pisa ajustes hechos a mano', () => {
  const cat = catalogo(claudeFalso());
  const e = entorno('cazador@tienda', 'aislar_plugins: false\n');
  const obj = JSON.parse(planificar({ ...e, packSlug: 'caza', plugins: cat }).cambios.find((c) => c.ruta === '.claude/settings.json').despues);
  assert.equal(obj.enabledPlugins['guardia@tienda'], undefined);

  const e2 = entorno('cazador@tienda');
  const raiz = path.join(e2.home, 'perfiles-ia/caza');
  escribir(path.join(raiz, '.claude/settings.json'), { enabledPlugins: { 'guardia@tienda': true }, permissions: { allow: ['Bash(ls)'] } });
  const plan = planificar({ ...e2, packSlug: 'caza', plugins: cat });
  const o2 = JSON.parse(plan.cambios.find((c) => c.ruta === '.claude/settings.json').despues);
  assert.equal(o2.enabledPlugins['guardia@tienda'], true, 'lo que el usuario puso a mano se respeta');
  assert.deepEqual(o2.permissions, { allow: ['Bash(ls)'] }, 'el resto del fichero se conserva');
  assert.ok(plan.avisos.some((a) => /configurado a mano/.test(a)));
});

test('perfil sin plugins tampoco deja pasar los globales (si está aislado)', () => {
  const cat = catalogo(claudeFalso());
  const e = entorno(null);
  const obj = JSON.parse(planificar({ ...e, packSlug: 'caza', plugins: cat }).cambios.find((c) => c.ruta === '.claude/settings.json').despues);
  assert.deepEqual(obj.enabledPlugins, { 'guardia@tienda': false });
});

test('lanzador: descarga los plugins pendientes en la carpeta, con el id entrecomillado', () => {
  const g = guion('claude-terminal', '/tmp/p', { instalarPlugins: ['cazador@tienda', "mal'; rm -rf ~;@x"] });
  assert.match(g, /^command claude plugin install 'cazador@tienda' -s project/m);
  assert.doesNotMatch(g, /rm -rf/, 'ids que no son de plugin se descartan');
  assert.doesNotMatch(guion('codex-terminal', '/tmp/p', { instalarPlugins: ['cazador@tienda'] }), /plugin install/, 'solo Claude usa plugins');
});
