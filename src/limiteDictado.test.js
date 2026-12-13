import { test } from 'node:test';
import assert from 'node:assert/strict';
import { limitarDictado, nuevosResultados } from './limiteDictado.js';

test('el dictado se detiene manualmente o al agotarse el tiempo', () => {
  let accion; let paradas = 0; let avisos = 0; let cancelaciones = 0;
  const recognition = { stop: () => paradas++, abort: () => assert.fail('no debe abortar') };
  const crear = () => limitarDictado(recognition, () => avisos++, (callback, tiempo) => { assert.equal(tiempo, 60000); accion = callback; return 1; }, () => cancelaciones++);
  const primero = crear(); primero.terminar(); primero.terminar();
  assert.equal(paradas, 1);
  assert.equal(cancelaciones, 1);
  crear(); accion();
  assert.equal(paradas, 2);
  assert.equal(avisos, 1);
  const tercero = crear(); tercero.limpiar(); tercero.terminar();
  assert.equal(paradas, 2);
});

test('agrega cada resultado final una sola vez aunque se repita en eventos', () => {
  const procesados = new Set();
  const resultado = (texto, isFinal = true) => Object.assign([{ transcript: texto }], { isFinal });
  assert.deepEqual(nuevosResultados({ resultIndex: 0, results: [resultado(' hola ')] }, procesados), ['hola']);
  assert.deepEqual(nuevosResultados({ resultIndex: 0, results: [resultado('hola'), resultado('necesito agua'), resultado('pendiente', false)] }, procesados), ['necesito agua']);
  assert.deepEqual(nuevosResultados({ resultIndex: 2, results: [resultado('hola'), resultado('necesito agua'), resultado('ayuda')] }, procesados), ['ayuda']);
});
