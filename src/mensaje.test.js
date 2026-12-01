import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agregarFrase, moverElemento, cambiarPalabra, sugerenciasPara } from './mensaje.js';

test('agrega frases al borrador sin reproducir ni alterar su orden', () => {
  assert.equal(agregarFrase('', 'Quiero agua'), 'Quiero agua');
  assert.equal(agregarFrase('Hola  ', 'necesito ayuda'), 'Hola necesito ayuda');
  assert.equal(agregarFrase('   ', 'Sí'), 'Sí');
});

test('permite mover y quitar palabras sin reproducir el mensaje', () => {
  assert.equal(cambiarPalabra('quiero agua ahora', 1, -1), 'agua quiero ahora');
  assert.equal(cambiarPalabra('quiero agua ahora', 1, 'remove'), 'quiero ahora');
  assert.equal(cambiarPalabra('hola', 5, 'remove'), 'hola');
});

test('las sugerencias locales dependen del texto y se pueden omitir', () => {
  assert.ok(sugerenciasPara('necesito ').includes('ayuda'));
  assert.ok(sugerenciasPara('me siento').includes('bien'));
  assert.ok(sugerenciasPara('quiero', ['jugar']).includes('jugar'));
  assert.equal(sugerenciasPara('', ['Hola']).filter(x => x === 'Hola').length, 1);
  assert.deepEqual(sugerenciasPara('mensaje completo'), []);
});

test('ordena frases sin modificar la lista y respeta sus límites', () => {
  const original = ['sí', 'no', 'ayuda'];
  assert.deepEqual(moverElemento(original, 1, -1), ['no', 'sí', 'ayuda']);
  assert.deepEqual(original, ['sí', 'no', 'ayuda']);
  assert.deepEqual(moverElemento(original, 0, -1), original);
  assert.deepEqual(moverElemento(original, 2, 1), original);
});
