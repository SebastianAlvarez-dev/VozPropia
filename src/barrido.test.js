import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarOrden, ordenarObjetivos } from './barrido.js';

test('ordena grupos sin modificar los objetivos y respeta la dirección', () => {
  const objetivos = ['acciones', 'frases', 'categorias', 'frases'].map(scanGroup => ({ dataset: { scanGroup } }));
  const orden = ['frases', 'categorias', 'acciones'];
  assert.deepEqual(ordenarObjetivos(objetivos, orden).map(x => x.dataset.scanGroup), ['frases', 'frases', 'categorias', 'acciones']);
  assert.deepEqual(ordenarObjetivos(objetivos, orden, true).map(x => x.dataset.scanGroup), ['acciones', 'categorias', 'frases', 'frases']);
  assert.equal(objetivos[0].dataset.scanGroup, 'acciones');
  assert.deepEqual(normalizarOrden(['frases', 'frases', 'acciones']), ['categorias', 'frases', 'acciones']);
});
