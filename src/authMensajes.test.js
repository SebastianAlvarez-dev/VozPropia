import test from 'node:test';
import assert from 'node:assert/strict';
import { mensajeAuth } from './authMensajes.js';

test('explica límites de correo y errores habituales sin exponer detalles', () => {
  assert.match(mensajeAuth({ code: 'over_email_send_rate_limit' }), /límite de correos/);
  assert.match(mensajeAuth({ message: 'email rate limit exceeded' }), /límite de correos/);
  assert.match(mensajeAuth({ code: 'invalid_credentials' }), /correo o la contraseña/);
  assert.match(mensajeAuth({ code: 'email_not_confirmed' }), /Confirma tu correo/);
  assert.doesNotMatch(mensajeAuth({ message: 'detalle privado' }), /detalle privado/);
});
