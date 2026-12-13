import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { createAiServer } from './ia.js';

const root = resolve('dist');
// shortcut: in-memory limit resets when the instance restarts; use a shared durable limiter for wider deployment.
const ai = createAiServer({ maxRequestsPerMinute: 4 });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml', '.data': 'application/octet-stream', '.binarypb': 'application/octet-stream' };

createServer(async (req, res) => {
  if (req.url?.split('?')[0] === '/api/sugerencias') return ai.emit('request', req, res);
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end(); }
  const file = resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); return res.end(); }
  const path = pathname === '/' || !extname(pathname) ? join(root, 'index.html') : file;
  try {
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch { res.writeHead(404); res.end(); }
}).listen(Number(process.env.PORT || 8080), '0.0.0.0');
