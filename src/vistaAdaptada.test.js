import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vistaAdaptada } from './vistaAdaptada.js';
import { categoriasDisponibles } from './tablero.js';

test('aplica únicamente las categorías y herramientas de la vista guardada', () => {
  assert.equal(vistaAdaptada({}), null);
  assert.equal(vistaAdaptada({ vistaComunicador: { categorias: [] } }), null);
  assert.deepEqual(vistaAdaptada({ vistaComunicador: { categorias: ['Necesidades', 'Palabras', 'Inexistente', 'Palabras'], barrido: true, mirada: false } }), { categorias: ['Palabras', 'Necesidades'], ceguera: false, barrido: true, mirada: false, dictado: true });
  assert.equal(vistaAdaptada({ vistaComunicador: { categorias: ['Palabras'], barrido: true, dictado: false } }).dictado, false);
  assert.equal(vistaAdaptada({ vistaComunicador: { categorias: ['Palabras'], ceguera: true } }).ceguera, true);
});

test('mantiene visibles las categorías personales en una vista adaptada', () => {
  const grupos = [{ name: 'Mis frases', items: [{ text: 'Hola', icon: '💬' }] }, { name: 'Familia', items: [] }];
  assert.deepEqual(categoriasDisponibles(['Necesidades'], grupos, []), ['Necesidades', 'Mis frases', 'personal:Familia']);
  assert.deepEqual(categoriasDisponibles(['Palabras'], [], []), ['Palabras']);
  assert.deepEqual(categoriasDisponibles(['Palabras'], [], ['Hola']), ['Palabras', 'Mis frases']);
});
