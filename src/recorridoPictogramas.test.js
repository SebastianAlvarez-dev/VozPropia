import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinoRecorrido } from './recorridoPictogramas.js';

test('el recorrido vuelve al comienzo, permite retroceder y salir con Escape', () => {
  assert.equal(destinoRecorrido('Tab', false, 2, 3), 'primero');
  assert.equal(destinoRecorrido('Tab', true, 0, 3), 'ultimo');
  assert.equal(destinoRecorrido('Tab', false, 1, 3), null);
  assert.equal(destinoRecorrido('Escape', false, 0, 1), 'categoria');
  assert.equal(destinoRecorrido('Tab', false, 0, 1), 'primero');
});
