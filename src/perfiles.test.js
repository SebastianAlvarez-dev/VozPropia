import test from 'node:test';
import assert from 'node:assert/strict';
import { perfilIncompleto, proximoCambioRol } from './perfiles.js';

test('invita solo cuando la consulta confirma un perfil incompleto', () => {
  assert.equal(perfilIncompleto({ nombre: 'Ana', apellido: 'Pérez', rol: 'Persona usuaria del comunicador' }, null), false);
  assert.equal(perfilIncompleto({ nombre: 'Ana', apellido: ' ' }, null), true);
  assert.equal(perfilIncompleto({ nombre: 'Ana', apellido: 'Pérez', rol: '' }, null), true);
  assert.equal(perfilIncompleto(null, null), true);
  assert.equal(perfilIncompleto(null, new Error('conexión')), false);
});

test('calcula seis meses sin desbordar el final del mes', () => {
  assert.equal(proximoCambioRol('2026-08-31T12:00:00Z').toISOString(), '2027-02-28T12:00:00.000Z');
  assert.equal(proximoCambioRol(null), null);
});
