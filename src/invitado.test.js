import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajustesInvitado, leerInvitado, guardarInvitado } from './invitado.js';

test('las necesidades combinadas adaptan la vista sin activar dispositivos', () => {
  const settings = ajustesInvitado(['Ceguera', 'Movilidad reducida', 'Del habla'], 'No hablo');
  assert.equal(settings.vistaComunicador.ceguera, true);
  assert.equal(settings.vistaComunicador.barrido, true);
  assert.equal(settings.vistaComunicador.dictado, false);
  assert.equal(ajustesInvitado(['Baja visión'], '').tamano, '150');
  assert.equal(ajustesInvitado(['Del habla'], 'Hablo con dificultad').vistaComunicador.dictado, true);
});

test('la sesión se guarda por separado y tolera fallos de almacenamiento', () => {
  let value; const store = { setItem: (key, data) => { value = data; }, getItem: () => value };
  const guest = { profile: { nombre: 'Ana' }, accessibility: {} };
  assert.equal(guardarInvitado(store, guest), true);
  assert.deepEqual(leerInvitado(store), guest);
  assert.equal(guardarInvitado({ setItem() { throw Error(); } }, guest), false);
});
