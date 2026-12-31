import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const dir = path.dirname(new URL(import.meta.url).pathname), cache = process.env.HOME + '/Library/Caches/ms-playwright';
export const open = async () => {
  const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 1500))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 500)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.ready', null, { timeout: 90000 });
  return { p, close: async () => { await b.close(); srv.close(); } };
};
export const save = (url, f) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); };
