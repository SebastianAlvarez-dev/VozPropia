import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { categoriaActiva, tarjetasCategoria } from './tablero.js';
import { normalizarPreferencias } from './preferencias.js';

test('reúne frases y botones de categorías Mis frases sin modificar los datos', () => {
  const groups = [{ name: 'mis frases', items: [{ text: 'brother', icon: '👤', image: 'imagen' }] }];
  const original = structuredClone(groups);
  assert.equal(categoriaActiva('personal:mis frases', groups, true), 'Mis frases');
  assert.deepEqual(tarjetasCategoria('Mis frases', groups, {}, ['Hola']), [{ icon: '💬', text: 'Hola' }, { text: 'brother', icon: '👤', image: 'imagen', personal: true }]);
  assert.deepEqual(groups, original);
});

test('ajusta opciones antiguas y conserva notas guardadas', () => {
  const prefs = normalizarPreferencias({ communication: 'Pictogramas', category: 'personal:mis frases', notes: 'nota' });
  assert.equal(prefs.communication, 'Pictogramas y texto');
  assert.equal(prefs.category, 'Mis frases');
  assert.equal(prefs.notes, 'nota');
});
