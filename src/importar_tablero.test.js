import test from 'node:test';
import assert from 'node:assert/strict';
import { importarFrasesTablero, tarjetasCategoria } from './tablero.js';

test('copia frases sin duplicar ni modificar los originales', () => {
  const original = [{ name: 'mis frases', items: [{ text: 'Hola', icon: '🙂' }] }];
  const result = importarFrasesTablero(original, ['Hola', 'Agua', 'Agua']);
  assert.deepEqual(original, [{ name: 'mis frases', items: [{ text: 'Hola', icon: '🙂' }] }]);
  assert.deepEqual(result[0].items.map(item => item.text), ['Hola', 'Agua']);
  assert.deepEqual(importarFrasesTablero(result, ['Hola', 'Agua']), result);
  assert.equal(tarjetasCategoria('Mis frases', result, {}, ['Hola', 'Agua']).length, 2);
});

import { frasesPendientes, destinoCategoria, moverCategoria, puedeOrdenarCategorias } from './tablero.js';

test('solo ofrece copiar frases que aún faltan en Mis frases', () => {
  const original = [{ name: 'MIS FRASES', items: [{ text: 'Hola', icon: '🙂' }] }];
  assert.deepEqual(frasesPendientes(original, ['Hola', 'Agua', 'Agua', '']), ['Agua']);
  assert.deepEqual(frasesPendientes(importarFrasesTablero(original, ['Hola', 'Agua']), ['Hola', 'Agua']), []);
  assert.deepEqual(frasesPendientes(original, ['Hola', 'Agua']), ['Agua']);
});

test('reordena categorías personales sin mover la categoría fija', () => {
  const board = [{ name: 'Casa', items: [] }, { name: 'mis frases', items: [] }, { name: 'Escuela', items: [] }, { name: 'Familia', items: [] }];
  assert.equal(destinoCategoria(board, 1, 1), -1);
  assert.equal(destinoCategoria(board, 0, -1), -1);
  assert.equal(destinoCategoria(board, 3, 1), -1);
  assert.deepEqual(moverCategoria(board, 0, 1).map(group => group.name), ['Escuela', 'mis frases', 'Casa', 'Familia']);
  assert.deepEqual(board.map(group => group.name), ['Casa', 'mis frases', 'Escuela', 'Familia']);
  assert.equal(destinoCategoria([{ name: 'Única', items: [] }], 0, 1), -1);
});

test('solo se ofrece ordenar cuando hay al menos dos categorías personales movibles', () => {
  const fixed = { name: 'Mis frases', items: [] };
  const one = { name: 'Casa', items: [] };
  const two = { name: 'Familia', items: [] };
  assert.equal(puedeOrdenarCategorias([fixed]), false);
  assert.equal(puedeOrdenarCategorias([fixed, one]), false);
  assert.equal(puedeOrdenarCategorias([fixed, one, two]), true);
  assert.equal(puedeOrdenarCategorias([one, two, { name: 'Escuela', items: [] }]), true);
});
