// Static preview server for site/. usage: node dev/serve.mjs [port=8810]
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { join, extname, normalize } from 'node:path';
const root = join(import.meta.dirname, '../site'), port = +(process.argv[2] || 8810);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
http.createServer(async (q, s) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = normalize(join(root, p)); if (!f.startsWith(root)) { s.writeHead(403).end(); return; }
  try { const b = await readFile(f); s.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); }
  catch { s.writeHead(404, { 'content-type': 'text/plain' }).end('not found'); }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'));
