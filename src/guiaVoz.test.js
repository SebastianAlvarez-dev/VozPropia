import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearGuiaVoz } from './guiaVoz.js';

test('la guía interrumpe solo su propia voz y respeta otra reproducción', () => {
  const mensajes = [];
  let cancelaciones = 0;
  const synth = { speaking: false, pending: false, speak: item => mensajes.push(item), cancel: () => cancelaciones++ };
  let errores = 0;
  const guia = crearGuiaVoz(synth, text => ({ text }), () => errores++);
  guia.leer('Categoría Palabras');
  guia.leer('Agua');
  assert.equal(cancelaciones, 1);
  mensajes[0].onend();
  guia.detener();
  assert.equal(cancelaciones, 2);
  synth.speaking = true;
  guia.leer('No interrumpir');
  guia.detener();
  assert.equal(mensajes.length, 2);
  assert.equal(cancelaciones, 2);
  synth.speaking = false;
  guia.leer('Ayuda');
  mensajes[2].onerror({ error: 'network' });
  assert.equal(errores, 1);
});

test('informa si el navegador bloquea la voz', () => {
  let fallo;
  const synth = { speaking: false, pending: false, cancel() {}, speak() { const error = new Error(); error.name = 'NotAllowedError'; throw error; } };
  crearGuiaVoz(synth, text => ({ text }), error => { fallo = error; }).leer('Hola');
  assert.equal(fallo, 'not-allowed');
});
