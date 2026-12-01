import test from 'node:test';
import assert from 'node:assert/strict';
import { perfilIncompleto } from './perfiles.js';

test('invita solo cuando la consulta confirma un perfil incompleto', () => {
  assert.equal(perfilIncompleto({ nombre: 'Ana', apellido: 'Pérez' }, null), false);
  assert.equal(perfilIncompleto({ nombre: 'Ana', apellido: ' ' }, null), true);
  assert.equal(perfilIncompleto(null, null), true);
  assert.equal(perfilIncompleto(null, new Error('conexión')), false);
});
