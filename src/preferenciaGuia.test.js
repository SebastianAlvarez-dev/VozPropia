import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerPreferenciaGuia, guardarPreferenciaGuia } from './preferenciaGuia.js';

test('la guía usa el perfil visual y recuerda la decisión por cuenta', () => {
  const datos = new Map();
  const storage = { getItem: key => datos.get(key) ?? null, setItem: (key, value) => datos.set(key, value) };
  assert.equal(leerPreferenciaGuia(storage, 'titular-prueba', true).activa, true);
  assert.equal(leerPreferenciaGuia(storage, 'otra-prueba', false).activa, false);
  assert.equal(guardarPreferenciaGuia(storage, 'titular-prueba', false), true);
  assert.equal(leerPreferenciaGuia(storage, 'titular-prueba', true).activa, false);
  assert.equal(leerPreferenciaGuia(storage, 'otra-prueba', true).activa, true);
});

test('si falla el almacenamiento conserva la elección en memoria', () => {
  const storage = { getItem() { throw Error(); }, setItem() { throw Error(); } };
  assert.equal(leerPreferenciaGuia(storage, 'fallo-prueba', true).error, true);
  assert.equal(guardarPreferenciaGuia(storage, 'fallo-prueba', false), false);
  assert.equal(leerPreferenciaGuia(storage, 'fallo-prueba', true).activa, false);
});
