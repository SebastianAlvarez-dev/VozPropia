import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardarDiscapacidades, leerDiscapacidades, cambiarSeleccionVisual } from './discapacidades.js';

test('conserva varias opciones sin interpretar automáticamente datos anteriores', () => {
  const value = guardarDiscapacidades(['Del habla', 'Cognitiva']);
  assert.deepEqual(leerDiscapacidades(value), ['Cognitiva', 'Del habla']);
  assert.deepEqual(leerDiscapacidades('Visual'), []);
  assert.deepEqual(leerDiscapacidades('No especificada'), []);
  assert.equal(guardarDiscapacidades([]), '[]');
  assert.deepEqual(leerDiscapacidades(guardarDiscapacidades(['Ceguera', 'Baja visión', 'TDAH'])), ['TDAH', 'Baja visión', 'Ceguera']);
});

test('cambiar la opción visual conserva las demás selecciones', () => {
  assert.deepEqual(cambiarSeleccionVisual(['Del habla', 'Visual'], 'Baja visión'), ['Del habla', 'Baja visión']);
  assert.deepEqual(cambiarSeleccionVisual(['Baja visión', 'Ceguera', 'Movilidad reducida'], 'Ceguera'), ['Movilidad reducida', 'Ceguera']);
  assert.deepEqual(cambiarSeleccionVisual(['Del habla', 'Ceguera'], ''), ['Del habla']);
});
