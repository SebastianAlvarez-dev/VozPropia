import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarPreferencias } from './preferencias.js';

test('conserva preferencias y categoría personal al recargar', () => {
  const saved = { category: 'personal:Familia', suggestions: false, communication: 'Texto', notes: 'Hablar despacio' };
  assert.deepEqual(normalizarPreferencias(saved), saved);
  assert.deepEqual(normalizarPreferencias({ category: 'inexistente', communication: 'inválido' }), { category: 'Palabras', suggestions: true, communication: 'Pictogramas y texto', notes: '' });
});
