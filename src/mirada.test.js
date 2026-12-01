import { test } from 'node:test';
import assert from 'node:assert/strict';
import { objetivoMirada, puntosCalibracion } from './mirada.js';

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
