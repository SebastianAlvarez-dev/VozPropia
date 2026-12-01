import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imagenValida, normalizarTablero, categoriaActiva, tarjetasCategoria } from './tablero.js';

test('conserva categorías válidas y descarta datos mal formados sin modificar la entrada', () => {
  const source = [{ name: 'Comida', items: [{ text: 'Agua', icon: '💧' }, null, { text: 'sin símbolo' }] }, { name: 'Inválida' }, null];
  assert.deepEqual(normalizarTablero(source), [{ name: 'Comida', items: [{ text: 'Agua', icon: '💧' }] }]);
  assert.equal(source[0].items.length, 3);
  assert.deepEqual(normalizarTablero(null), []);
});

test('conserva solo imágenes compatibles y limita el tamaño', () => {
  const png = 'data:image/png;base64,aGVsbG8=';
  assert.equal(imagenValida(png), true);
  assert.equal(imagenValida('data:image/svg+xml;base64,aGVsbG8='), false);
  assert.equal(imagenValida('data:image/png;base64,' + 'A'.repeat(140001)), false);
  assert.equal(normalizarTablero([{name:'A',items:[{text:'B',icon:'💬',image:png}]}])[0].items[0].image, png);
});


test('integra categorías personales y conserva frases e imágenes en el tablero', () => {
  const board = [{ name: 'Familia', items: [{ text: 'mamá', icon: '👤', image: 'imagen propia' }] }];
  const defaults = { Palabras: [['👤', 'Yo']] };
  assert.equal(categoriaActiva('personal:Familia', board, true), 'personal:Familia');
  assert.deepEqual(tarjetasCategoria('personal:Familia', board, defaults, []), board[0].items);
  assert.deepEqual(tarjetasCategoria('Mis frases', board, defaults, ['Hola']), [{ icon: '💬', text: 'Hola' }]);
  assert.equal(categoriaActiva('personal:Eliminada', board, true), 'Palabras');
  assert.equal(categoriaActiva('personal:Familia', [], false), 'personal:Familia');
});
