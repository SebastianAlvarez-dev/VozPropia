import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAiServer } from '../server/ia.js';

async function run(server, callback) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await callback(`http://127.0.0.1:${server.address().port}/api/sugerencias`); } finally { await new Promise(resolve => server.close(resolve)); }
}
const options = text => ({ method: 'POST', headers: { Origin: 'http://127.0.0.1:5187', 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });

test('Groq devuelve propuestas simuladas y rechaza orígenes externos', async () => {
  await run(createAiServer({ key: 'test', fetchApi: async (url, init) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(init.headers.Authorization, 'Bearer test');
    assert.equal(JSON.parse(init.body).messages[1].content, 'necesito agua');
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ suggestions: ['Necesito agua.'] }) } }] }) };
  } }), async url => {
    const result = await fetch(url, options('necesito agua'));
    assert.deepEqual((await result.json()).suggestions, ['Necesito agua.']);
    const bad = options('hola'); bad.headers.Origin = 'https://ejemplo.com';
    assert.equal((await fetch(url, bad)).status, 403);
  });
});
test('sin clave, con texto inválido o con error remoto no entrega propuestas', async () => {
  await run(createAiServer({ key: '' }), async url => {
    assert.equal((await fetch(url, options('hola'))).status, 503);
    assert.equal((await fetch(url, options(''))).status, 400);
  });
  await run(createAiServer({ key: 'test', fetchApi: async () => { throw new Error('offline'); } }), async url => assert.equal((await fetch(url, options('hola'))).status, 502));
  await run(createAiServer({ key: 'test', fetchApi: async () => ({ ok: false, status: 429 }) }), async url => { const result = await fetch(url, options('hola')); assert.match((await result.json()).error, /límite/); });
  await run(createAiServer({ key: 'test', fetchApi: async () => ({ ok: false, status: 401 }) }), async url => { const result = await fetch(url, options('hola')); assert.match((await result.json()).error, /clave/); });
});

test('limita solicitudes de IA en la ventana configurada', async () => {
  const fetchApi = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ suggestions: ['Hola.'] }) } }] }) });
  await run(createAiServer({ key: 'test', fetchApi, maxRequestsPerMinute: 1 }), async url => {
    assert.equal((await fetch(url, options('hola'))).status, 200);
    assert.equal((await fetch(url, options('hola'))).status, 429);
  });
});
