// contact sheet: node sheet.mjs out.png style cols width id,id...
import { open, save } from './drive.mjs';
const [out, style, cols, w, ids] = process.argv.slice(2);
const { p, close } = await open(); const t = Date.now();
const r = await p.evaluate(async ({ style, cols, w, ids }) => {
  const list = window.EX.filter((e) => !ids || ids.split(',').includes(e.id)), cells = [], warn = [];
  for (const e of list) for (let i = 0; i < e.frames.length; i++) { const s = window.shot(e.id, i, [style], w); if (s.warn.length) warn.push(e.id + '#' + i + ': ' + s.warn.join('; ')); cells.push([e.id + ' ' + (i + 1), s.out[style]]); }
  const h = w * 0.75, c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(cells.length / cols) * h; const g = c.getContext('2d'); g.fillStyle = '#2a2a2d'; g.fillRect(0, 0, c.width, c.height);
  for (const [i, [n, u]] of cells.entries()) { const im = new Image(); im.src = u; await im.decode(); const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.drawImage(im, x, y); g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.fillText(n, x + 8, y + 18); g.strokeStyle = '#444'; g.strokeRect(x, y, w, h); }
  return { url: c.toDataURL('image/png'), warn, n: list.length, f: cells.length };
}, { style, cols: +cols, w: +w, ids });
save(r.url, out); console.log(r.n, 'moves', r.f, 'frames', Date.now() - t, 'ms'); console.log(r.warn.join('\n')); await close();
