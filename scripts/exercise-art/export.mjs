// node export.mjs <style> : a strip per move plus one atlas of every frame
import { open, save } from './drive.mjs'; import fs from 'fs';
const st = process.argv[2] ?? 'flat'; const { p, close } = await open();
const ids = await p.evaluate(() => [...window.EX, ...window.REF].map((e) => ({ id: e.id, n: e.frames.length, name: e.name, mus: e.mus, body: e.body, cues: e.frames.map((f) => f.cue) })));
await p.evaluate((st) => { const n = window.EX.reduce((a, e) => a + e.frames.length, 0); const c = document.createElement('canvas'); c.width = 12 * 320; c.height = Math.ceil(n / 12) * 240; window.at = { c, g: c.getContext('2d'), k: 0 }; }, st);
for (const { id } of ids) {
  const u = await p.evaluate(async ({ id, st }) => {
    const e = [...window.EX, ...window.REF].find((x) => x.id === id), c = document.createElement('canvas'); c.width = 720 * e.frames.length; c.height = 540; const g = c.getContext('2d');
    for (let i = 0; i < e.frames.length; i++) { const im = new Image(); im.src = window.shot(id, i, [st], 960, null, 0.98).out[st]; await im.decode(); g.imageSmoothingQuality = 'high'; g.drawImage(im, i * 720, 0, 720, 540);
      if (e.name) { const a = window.at; a.g.imageSmoothingQuality = 'high'; a.g.drawImage(im, (a.k % 12) * 320, Math.floor(a.k / 12) * 240, 320, 240); a.k++; } }
    return c.toDataURL('image/webp', 0.88);
  }, { id, st });
  save(u, `out/${st}/${id}.webp`);
}
save(await p.evaluate(() => window.at.c.toDataURL('image/webp', 0.85)), `out/atlas-${st}.webp`);
fs.writeFileSync('out/moves.json', JSON.stringify(ids));
await close();
