// Clasificación de skills: categorías generales automáticas y corregibles a mano sin tocar la skill.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { clasificar, Categorias } from '../src/core/categorias.mjs';

test('categorías generales: seguridad, ofimática, programación, cloud…', () => {
  assert.deepEqual(clasificar({ slug: 'hunt-sqli' }), { area: 'seguridad', categoria: 'Vulnerabilidades web' });
  assert.equal(clasificar({ slug: 'hunt-cloud-misconfig' }).area, 'seguridad', 'un hunt-* es seguridad aunque hable de cloud');
  assert.equal(clasificar({ slug: 'recon-scope-triage' }).categoria, 'Reconocimiento');
  assert.equal(clasificar({ slug: 'report-writing', descripcion: 'Bug bounty report writing for H1/Bugcrowd' }).categoria, 'Informes y triaje');
  assert.equal(clasificar({ slug: 'redactar-correos' }).area, 'ofimatica');
  assert.equal(clasificar({ slug: 'analizar-hojas-calculo' }).area, 'ofimatica');
  assert.equal(clasificar({ slug: 'refactor-typescript' }).area, 'programacion');
  assert.equal(clasificar({ slug: 'migrar-a-aws', descripcion: 'Plan de migración cloud' }).area, 'cloud');
  assert.equal(clasificar({ slug: 'xyz', descripcion: 'Escribe posts de blog y copys de marketing' }).area, 'contenido');
  assert.equal(clasificar({ slug: 'xyz', descripcion: 'cosas' }).area, 'otras');
  assert.equal(clasificar({ slug: 'redactar-correos' }).categoria, null, 'fuera de Seguridad no hay subgrupo automático');
});

test('corrección manual: se guarda aparte, se valida y se puede deshacer', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'collie-cat-')), 'categorias.json');
  const c = new Categorias(f);
  const it = { id: 'skill/hunt-sqli', slug: 'hunt-sqli' };
  c.fijar(it.id, 'ofimatica', 'Favoritas');
  assert.deepEqual(c.de(it), { area: 'ofimatica', categoria: 'Favoritas', manual: true });
  assert.throws(() => c.fijar(it.id, 'inventada'), /no válida/);
  assert.throws(() => c.fijar('mcp/x', 'seguridad'), /solo se pueden clasificar skills/);
  c.fijar(it.id, null);
  assert.deepEqual(c.de(it), { area: 'seguridad', categoria: 'Vulnerabilidades web', manual: false });
});
