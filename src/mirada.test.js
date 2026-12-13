import { test } from 'node:test';
import assert from 'node:assert/strict';
import { objetivoMirada, puntosCalibracion, estabilizarMirada, esAtajoMirada } from './mirada.js';

test('solo devuelve un objetivo visible con estimación reciente', () => {
  const button = { disabled: false, isConnected: true, getClientRects: () => [1], closest: () => null };
  const hit = () => ({ closest: () => button });
  assert.equal(objetivoMirada({ x: 10, y: 20, time: 1000 }, 1300, hit), button);
  assert.equal(objetivoMirada({ x: 10, y: 20, time: 1000 }, 1800, hit), null);
  assert.equal(objetivoMirada({ x: NaN, y: 20, time: 1000 }, 1100, hit), null);
  button.disabled = true;
  assert.equal(objetivoMirada({ x: 10, y: 20, time: 1000 }, 1100, hit), null);
  assert.equal(puntosCalibracion.length, 9);
});

test('mantiene brevemente el objetivo y permite cambiar sin seleccionar automáticamente', () => {
  const uno = {}; const dos = {};
  let estado = estabilizarMirada({ target: null, seen: 0 }, uno, 1000);
  estado = estabilizarMirada(estado, null, 1100);
  assert.equal(estado.target, uno);
  estado = estabilizarMirada(estado, dos, 1200);
  assert.equal(estado.target, uno);
  estado = estabilizarMirada(estado, dos, 1300);
  assert.equal(estado.target, dos);
});

test('el guion selecciona sin interferir con escritura, combinaciones ni repeticion', () => {
  const event = { key: '-', target: { closest: () => null } };
  assert.equal(esAtajoMirada(event), true);
  assert.equal(esAtajoMirada({ ...event, repeat: true }), false);
  assert.equal(esAtajoMirada({ ...event, ctrlKey: true }), false);
  assert.equal(esAtajoMirada({ ...event, target: { closest: () => ({}) } }), false);
  assert.equal(esAtajoMirada({ ...event, key: 'a' }), false);
});
