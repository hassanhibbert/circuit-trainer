import { solve, V, app, lerpPose } from './rig.js';
import { VERT, GEO, POST } from './shaders.js';
import { EX as MOVES, REF } from './poses.js';
const EX = [...MOVES, ...REF];
const OUT = [960, 720], SS = 2, ASPECT = OUT[0] / OUT[1];
const RES = OUT.map((v) => v * SS);
const cv = document.createElement('canvas'); [cv.width, cv.height] = RES;
const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true });
gl.getExtension('EXT_color_buffer_float');
const prog = (fs) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
};
const geo = prog(GEO), post = prog(POST);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
for (const p of [geo, post]) { const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); }
const tex = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ...RES); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; });
const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// 0 line, 1 skin, 2 shorts, 3 top, 4 shoe, 5 sole, 6 hair, 8 hatch, 9 gap, 10+ equipment
const PAL = {
  studio: { 1: '#cfd3d8', 2: '#6d737c', 3: '#6d737c', 4: '#e8eaed', 5: '#8b9099', 6: '#8b9099', 10: '#7d848e', 11: '#b9bec5', 12: '#5c626b', 13: '#4a4f57', 14: '#565b63', 15: '#e8b04a', 16: '#b9bec5', 17: '#8b9099' },
  flat: { 1: '#d99a72', 2: '#5670a0', 3: '#f3efe6', 4: '#f3efe6', 5: '#ff7d5c', 6: '#4a3a44', 10: '#00b7ac', 11: '#d6dbe0', 12: '#7383a8', 13: '#7186b4', 14: '#66749a', 15: '#00d3c6', 16: '#00b7ac', 17: '#8d97ad' },
  flatF: { 1: '#ab6f4b', 2: '#5670a0', 3: '#ff7d5c', 6: '#4b3540' },
  line: { 0: '#ececee', 1: '#2a2a2d', 2: '#4a4a50', 3: '#3a3a3f', 4: '#ececee', 5: '#a1a1a8', 6: '#8b8b93', 7: '#77777f', 8: '#38383d', 9: '#04302c', 10: '#00b7ac', 11: '#00b7ac', 12: '#343438', 13: '#343438', 14: '#343438', 15: '#00b7ac', 16: '#00b7ac', 17: '#343438' },
};
PAL.line[13] = '#343438';
const STY = { studio: 0, flat: 1, line: 2 };
const MUS = ['chest', 'shoulders', 'biceps', 'triceps', 'back', 'abs', 'obliques', 'glutes', 'quads', 'hamstrings', 'calves', 'lowback', 'hips'];

const prims = (s) => {
  const L = [];
  const ref = (r) => (typeof r === 'string' ? (r.length === 1 ? s[r].G : s[r.slice(0, 2)][r[2] ?? 'A']) : r);
  const add = (t, a, b, bw, c, m) => L.push([[...a, t], [...b, bw], [...c, m]]);
  for (const e of s.eq) {
    if (e.t === 'kb') {
      const both = e.at === 'both';
      let ax = V.norm(e.ax ?? (both ? V.sub(s.L.G, s.R.G) : [1, 0, 0]));
      const top = Array.isArray(e.at) ? e.at : both ? V.mix(s.L.G, s.R.G, 0.5) : s[e.at].G;
      const dn = V.norm(e.dn ?? [0, -1, 0]); ax = V.norm(V.sub(ax, V.mul(dn, V.dot(ax, dn))));
      add(3, V.add(top, e.off ?? [0, 0, 0]), dn, e.s ?? 1, ax, 10);
    } else if (e.t === 'db') {
      const g = Array.isArray(e.at) ? e.at : s[e.at].G, ax = V.norm(e.ax ?? [0, 0, 1]);
      const pt = (k) => V.add(g, V.mul(ax, k));
      add(1, pt(-0.07), pt(0.07), 0, [0.0155, 0.004, 0], 11);
      for (const k of [-1, 1]) { add(1, pt(k * 0.058), pt(k * 0.102), 0, [0.056, 0.01, 0], 10); add(1, pt(k * 0.1), pt(k * 0.132), 0, [0.044, 0.01, 0], 10); }
    } else if (e.t === 'band') {
      const p = e.pts.map(ref); for (let i = 1; i < p.length; i++) add(0, p[i - 1], p[i], 0, [0.0105, 0.0104, 0], 15);
    } else if (e.t === 'loop') {
      const k = e.k ?? 0.25, l = V.mix(s.Lf.K, s.Lf.A, k), r = V.mix(s.Rf.K, s.Rf.A, k), o = 0.055;
      for (const z of [-o, o]) for (const y of [-0.012, 0.012]) add(0, V.add(l, [0, y, z]), V.add(r, [0, y, z]), 0, [0.011, 0.0109, 0], 15);
      for (const [q, d] of [[l, 1], [r, -1]]) for (const z of [-o, o]) for (const y of [-0.012, 0.012]) add(0, V.add(q, [0, y, z]), V.add(q, [d * 0.055, y, 0]), 0, [0.011, 0.0109, 0], 15);
    } else if (e.t === 'bench') {
      const [x, y, z] = e.p, h = e.h ?? 0.45, hl = e.l ?? 0.55, yaw = (e.yaw ?? 0) * Math.PI / 180;
      add(2, [x, h - 0.045, z], [0.15, 0.045, hl], yaw, [0.03, 0, 0], 12);
      for (const k of [-1, 1]) { const d = hl * 0.72 * k; add(2, [x + Math.sin(yaw) * d, (h - 0.09) / 2, z + Math.cos(yaw) * d], [0.12, (h - 0.09) / 2, 0.022], yaw, [0.01, 0, 0], 17); }
    } else if (e.t === 'mat') add(2, [e.x ?? 0, 0.006, e.z ?? 0], [e.w ?? 0.36, 0.006, e.l ?? 0.98], (e.yaw ?? 0) * Math.PI / 180, [0.005, 0, 0], 13);
    else if (e.t === 'box') add(2, e.p, e.h, 0, [e.r ?? 0.01, 0, 0], e.m ?? 14);
  }
  return L;
};

const cam = (ex) => {
  const y = ex.cam * Math.PI / 180, p = (ex.tilt ?? 9) * Math.PI / 180;
  const cz = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const cx = [Math.cos(y), 0, -Math.sin(y)];
  return { cx, cz, cy: V.cross(cz, cx) };
};
const frameCam = (ex) => {
  const c = cam(ex), b = [9, -9, 9, -9];
  const hit = (p, r) => { const u = V.dot(p, c.cx), v = V.dot(p, c.cy); b[0] = Math.min(b[0], u - r); b[1] = Math.max(b[1], u + r); b[2] = Math.min(b[2], v - r); b[3] = Math.max(b[3], v + r); };
  for (const f of ex.frames) {
    const s = solve(f.pose, ex.body);
    hit(s.H, 0.12); hit(s.P, 0.12); hit(s.W, 0.12);
    for (const k of ['L', 'R']) { hit(s[k].S, 0.05); hit(s[k].E, 0.04); hit(s[k].G, 0.06); if (s[k].palm) hit(V.add(s[k].H, V.mul(s[k].hd, 0.15)), 0.03); }
    for (const k of ['Lf', 'Rf']) { hit(s[k].K, 0.05); hit(s[k].A, 0.08); hit(V.add(s[k].A, V.mul(s[k].t, 0.14)), 0.05); }
    if (ex.hide) b.splice(0, 4, 9, -9, 9, -9);
    if (ex.hide) for (const [a, bb] of prims(s)) if (a[3] === 2) hit([a[0], a[1] - bb[1], a[2]], 0.03);
    for (const [a, bb, cc] of prims(s)) {
      if (a[3] === 2) { if (cc[3] !== 14) { const m = bb; for (const i of [-1, 1]) for (const j of [-1, 1]) hit([a[0] + i * m[0], a[1], a[2] + j * m[2]], 0); } }
      else if (a[3] === 3) hit(V.add(a, V.mul(bb, 0.17 * bb[3])), 0.1); else { hit(a, 0.06); hit(bb, 0.06); }
    }
  }
  const w = b[1] - b[0], h = b[3] - b[2];
  const sc = ex.scale ?? Math.min(2.85, Math.max(1.35, h / 0.88, w / (ASPECT * 0.92)));
  const u = (b[0] + b[1]) / 2, v = b[2] - sc * 0.06 + sc / 2;
  return { ...c, sc, co: V.add(V.mul(c.cx, u), V.mul(c.cy, v)), u, v };
};

const hideBody = (s) => { const o = (v) => V.add(v, [0, 60, 0]); for (const k of ['P', 'W', 'N', 'H']) s[k] = o(s[k]); for (const k of ['L', 'R']) for (const j of ['S', 'E', 'H']) s[k][j] = o(s[k][j]); for (const k of ['Lf', 'Rf']) for (const j of ['J', 'K', 'A']) s[k][j] = o(s[k][j]); };
const setU = (ex, s, c) => {
  const e = prims(s).slice(0, 20); if (prims(s).length > 20) s.warn.push('too many prims'); if (ex.hide) hideBody(s);
  gl.useProgram(geo); const U = (n) => gl.getUniformLocation(geo, n);
  gl.uniform2f(U('uRes'), ...RES); gl.uniform1f(U('uScale'), c.sc); gl.uniform1f(U('uSex'), ex.body === 'f' ? 1 : 0);
  for (const [n, v] of [['uCx', c.cx], ['uCy', c.cy], ['uCz', c.cz], ['uCo', c.co], ['P', s.P], ['W', s.W], ['N', s.N], ['H', s.H]]) gl.uniform3fv(U(n), v);
  for (const k of ['Mp', 'Mw', 'Mc', 'Mh']) gl.uniformMatrix3fv(U(k), false, s[k].flat());
  const A = (n, f) => gl.uniform3fv(U(n), f.flat());
  const a = [s.L, s.R], l = [s.Lf, s.Rf];
  A('aS', a.map((x) => x.S)); A('aE', a.map((x) => x.E)); A('aH', a.map((x) => x.H)); A('aN', a.map((x) => x.n)); A('aD', a.map((x) => x.hd)); A('aB', a.map((x) => x.hn));
  gl.uniform1fv(U('aPalm'), a.map((x) => x.palm));
  A('lJ', l.map((x) => x.J)); A('lK', l.map((x) => x.K)); A('lA', l.map((x) => x.A)); A('lN', l.map((x) => x.n)); A('lT', l.map((x) => x.t)); A('lU', l.map((x) => x.u));
  gl.uniform1fv(U('uArm'), ['L', 'R'].map((k) => (!ex.side || ex.side === k ? 1 : 0)));
  gl.uniform1fv(U('uMus'), MUS.map((m) => (ex.mus?.includes(m) ? 1 : 0)));
  gl.uniform1i(U('nE'), e.length);
  if (e.length) { gl.uniform4fv(U('eA'), e.flatMap((x) => x[0])); gl.uniform4fv(U('eB'), e.flatMap((x) => x[1])); gl.uniform4fv(U('eC'), e.flatMap((x) => x[2])); }
};

const drawPose = (ex, pose, styles) => {
  const s = solve(pose, ex.body), c = frameCam(ex), res = {};
  setU(ex, s, c);
  let lastTop = -1;
  for (const st of styles) {
    const top = ex.body === 'f' ? 2 : st === 'studio' ? 0 : 1;
    if (top !== lastTop) {
      gl.useProgram(geo); gl.uniform1f(gl.getUniformLocation(geo, 'uTop'), top);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, ...RES); gl.enable(gl.SCISSOR_TEST);
      const n = 6; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { gl.scissor(RES[0] / n * i, RES[1] / n * j, RES[0] / n, RES[1] / n); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); }
      gl.disable(gl.SCISSOR_TEST); lastTop = top;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(post);
    const U = (n) => gl.getUniformLocation(post, n);
    tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U('g' + i), i); });
    gl.uniform2f(U('uRes'), ...RES); gl.uniform1i(U('uStyle'), STY[st]); gl.uniform1f(U('uPx'), SS * 1.5);
    const pal = { ...PAL[st], ...(st === 'flat' && ex.body === 'f' ? PAL.flatF : {}) };
    gl.uniform3fv(U('uPal'), Array.from({ length: 20 }, (_, i) => hex(pal[i] ?? '#000000')).flat());
    gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const o = document.createElement('canvas'); [o.width, o.height] = OUT; const g = o.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, ...OUT);
    res[st] = o;
  }
  return { res, warn: s.warn, c };
};

const project = (c, p) => { const u = V.dot(p, c.cx) - c.u, v = V.dot(p, c.cy) - c.v; return [OUT[0] / 2 + (u / c.sc) * OUT[1], OUT[1] / 2 - (v / c.sc) * OUT[1]]; };
// arrow along the path a joint takes to the next position
const arrow = (o, ex, c, i) => {
  const f = ex.frames[i], next = f.to ?? null; if (!f.trail) return;
  const target = ex.frames[next ?? (i + 1) % ex.frames.length].pose;
  const g = o.getContext('2d');
  for (const key of f.trail) {
    const get = (s) => (key === 'P' ? s.P : key === 'H' ? s.H : key.length === 1 ? s[key].G : s[key.slice(0, 2)][key[2] ?? 'A']);
    let pts = Array.from({ length: 25 }, (_, k) => project(c, get(solve(lerpPose(f.pose, target, k / 24), ex.body))));
    let len = 0; for (let k = 1; k < 25; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    if (len < 40) continue;
    const off = f.off?.[key] ?? [0, 0]; pts = pts.slice(3, 22).map(([x, y]) => [x + off[0], y + off[1]]);
    g.strokeStyle = g.fillStyle = '#00b7ac'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
    const [x1, y1] = pts.at(-1), [x0, y0] = pts.at(-4), a = Math.atan2(y1 - y0, x1 - x0);
    for (const pass of [0, 1]) {
      g.strokeStyle = pass ? '#00b7ac' : '#2a2a2d'; g.fillStyle = g.strokeStyle; g.lineWidth = pass ? 7 : 15;
      g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
      g.beginPath(); for (const d of [2.5, -2.5]) { g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(a + d) * 26, y1 + Math.sin(a + d) * 26); } g.stroke();
    }
  }
};

window.EX = MOVES; window.REF = REF;
window.shot = (id, i, styles, w = OUT[0], t = null, q = 0.86) => {
  const ex = EX.find((e) => e.id === id);
  const n = ex.frames.length;
  const pose = t === null ? ex.frames[i].pose : lerpPose(ex.frames[i].pose, ex.frames[(i + 1) % n].pose, t);
  const { res, warn, c } = drawPose(ex, pose, styles);
  const out = {};
  for (const st of styles) {
    if (st === 'line' && t === null) arrow(res[st], ex, c, i);
    const o = document.createElement('canvas'); o.width = w; o.height = Math.round(w / ASPECT);
    const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(res[st], 0, 0, o.width, o.height);
    out[st] = o.toDataURL('image/webp', q);
  }
  return { out, warn };
};
// smooth version: eased steps between the same positions
window.loop = async (id, style, n, w, q = 0.8) => {
  const ex = EX.find((e) => e.id === id), k = ex.frames.length - 1, c = document.createElement('canvas'), h = w * 0.75;
  c.width = w * n; c.height = h; const g = c.getContext('2d');
  for (let j = 0; j < n; j++) {
    const x = (1 - Math.cos((j / n) * 2 * Math.PI)) / 2 * k, i = Math.min(k - 1, Math.floor(x));
    const im = new Image(); im.src = window.shot(id, i, [style], w, x - i, 0.95).out[style]; await im.decode(); g.drawImage(im, j * w, 0);
  }
  return c.toDataURL('image/webp', q);
};
window.ready = true;
