// node export.mjs [style] [id,id...] : one strip per move, plus a small one for lists
import { open, save } from './drive.mjs'; import fs from 'fs';
const st = process.argv[2] ?? 'flat', only = process.argv[3]?.split(','); const { p, close } = await open();
const all = await p.evaluate(() => [...window.EX, ...window.REF].map((e) => ({ id: e.id, n: e.frames.length, name: e.name, mus: e.mus, cues: e.frames.map((f) => f.cue), order: e.order, pace: e.pace, steps: e.steps })));
for (const { id } of all.filter((e) => !only || only.includes(e.id))) {
  const [big, small] = await p.evaluate(async ({ id, st }) => {
    const e = [...window.EX, ...window.REF].find((x) => x.id === id), n = e.frames.length;
    const strip = (w) => { const c = document.createElement('canvas'); c.width = w * n; c.height = w * 0.75; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return { c, g, w }; };
    const out = [strip(720), strip(240)];
    for (let i = 0; i < n; i++) { const im = new Image(); im.src = window.shot(id, i, [st], 960, null, 0.98).out[st]; await im.decode(); for (const { g, w } of out) g.drawImage(im, i * w, 0, w, w * 0.75); }
    return out.map(({ c }) => c.toDataURL('image/webp', 0.86));
  }, { id, st });
  save(big, `out/${st}/${id}.webp`); save(small, `out/${st}/small/${id}.webp`);
}
fs.writeFileSync('out/moves.json', JSON.stringify(all));
await close();
