import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarOrden, ordenarObjetivos, siguienteObjetivo } from './barrido.js';

test('ordena grupos sin modificar los objetivos y respeta la dirección', () => {
  const objetivos = ['acciones', 'frases', 'categorias', 'frases'].map(scanGroup => ({ dataset: { scanGroup } }));
  const orden = ['frases', 'categorias', 'acciones'];
  assert.deepEqual(ordenarObjetivos(objetivos, orden).map(x => x.dataset.scanGroup), ['frases', 'frases', 'categorias', 'acciones']);
  assert.deepEqual(ordenarObjetivos(objetivos, orden, true).map(x => x.dataset.scanGroup), ['acciones', 'categorias', 'frases', 'frases']);
  assert.equal(objetivos[0].dataset.scanGroup, 'acciones');
  assert.deepEqual(normalizarOrden(['frases', 'frases', 'acciones']), ['categorias', 'frases', 'acciones']);
});

test('continúa tras seleccionar una categoría, frase o acción en ambas direcciones', () => {
  const [categoria, frase1, frase2, accion] = ['categorias', 'frases', 'frases', 'acciones'].map(scanGroup => ({ dataset: { scanGroup } }));
  const normal = [categoria, frase1, frase2, accion];
  const inverso = [...normal].reverse();
  assert.equal(siguienteObjetivo(normal, categoria), 1);
  assert.equal(siguienteObjetivo(inverso, categoria), 1);
  assert.equal(siguienteObjetivo(normal, frase1), 2);
  assert.equal(siguienteObjetivo(normal, accion), 0);
  assert.equal(siguienteObjetivo(inverso, frase2), 2);
  assert.equal(siguienteObjetivo([categoria, accion], categoria), 1);
  assert.equal(siguienteObjetivo([], categoria), 0);
});
