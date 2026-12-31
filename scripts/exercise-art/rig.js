// skeleton: turns a pose into joint positions
const D = Math.PI / 180;
export const V = {
  add: (a, b) => a.map((v, i) => v + b[i]),
  sub: (a, b) => a.map((v, i) => v - b[i]),
  mul: (a, s) => a.map((v) => v * s),
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(...a),
  norm: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); },
  mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
};
// matrices are 3 column vectors
export const rot = ([pitch = 0, yaw = 0, roll = 0, twist = 0] = []) => {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(pitch * D), Math.sin(pitch * D), Math.cos(yaw * D), Math.sin(yaw * D), Math.cos(roll * D), Math.sin(roll * D)];
  const ct = Math.cos(twist * D), st = Math.sin(twist * D);
  const f = ([x0, y, z0]) => {
    const x = x0 * ct + z0 * st, z = -x0 * st + z0 * ct;
    let a = [x * cz - y * sz, x * sz + y * cz, z];
    a = [a[0], a[1] * cx - a[2] * sx, a[1] * sx + a[2] * cx];
    return [a[0] * cy + a[2] * sy, a[1], -a[0] * sy + a[2] * cy];
  };
  return [f([1, 0, 0]), f([0, 1, 0]), f([0, 0, 1])];
};
export const app = (m, v) => [0, 1, 2].map((i) => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2]);
const mm = (a, b) => b.map((c) => app(a, c));

export const BODY = {
  m: { sh: 0.196, up: 0.29, fo: 0.255, th: 0.44, sk: 0.42, hip: 0.09 },
  f: { sh: 0.16, up: 0.285, fo: 0.245, th: 0.44, sk: 0.42, hip: 0.09 },
};

const ik = (S, T, l1, l2, pole, warn, name) => {
  let d = V.sub(T, S), len = V.len(d);
  const dir = V.norm(d), max = (l1 + l2) * 0.9985;
  if (len > max + 0.03) warn.push(`${name} short by ${(len - max).toFixed(2)}`);
  len = Math.max(Math.min(len, max), Math.abs(l1 - l2) + 0.06);
  const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let n = V.sub(pole, V.mul(dir, V.dot(pole, dir)));
  n = V.norm(V.len(n) < 1e-3 ? [0.01, 0.02, 1] : n);
  return { mid: V.add(V.add(S, V.mul(dir, a)), V.mul(n, h)), end: V.add(S, V.mul(dir, len)), n };
};

export const solve = (pose, sex) => {
  const B = BODY[sex], warn = [];
  const Mp = rot(pose.pr), P = pose.p;
  const ch = pose.ch ?? [0, 0, 0];
  const Mw = mm(Mp, rot(ch.map((v) => v / 2))), Mc = mm(Mp, rot(ch));
  const W = V.add(P, app(Mp, [0, 0.11, 0]));
  const Mh = mm(Mc, rot(pose.hd));
  const N = V.add(W, app(Mc, [0, 0.43, -0.012]));
  const H = V.add(N, app(Mh, [0, 0.115, 0.022]));
  const out = { P, Mp, W, Mw, C: W, Mc, H, Mh, N, warn, eq: pose.eq ?? [] };

  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const arm = pose[side];
    const S0 = V.add(W, app(Mc, [s * B.sh, 0.335, -0.005]));
    const toWorld = (v) => V.add(W, app(Mc, v));
    const T = arm.w ?? toWorld(arm.c);
    const dl = V.norm(V.sub(T, S0));
    const up = V.dot(dl, Mc[1]), fw = V.dot(dl, Mc[2]), ac = V.dot(dl, Mc[0]) * -s;
    const S = V.add(S0, app(Mc, [-s * 0.025 * Math.max(0, up) - s * 0.03 * Math.max(0, ac), 0.05 * Math.max(0, up), 0.035 * fw]));
    const pole = arm.e ? (arm.ew ? arm.e : app(Mc, arm.e)) : app(Mc, [s * 0.35, -0.35, -1]);
    const a = ik(S, T, B.up, B.fo, pole, warn, side + ' arm');
    const fore = V.norm(V.sub(a.end, a.mid));
    const hd = arm.hd ? V.norm(arm.hd) : fore;
    let hn = arm.hn ?? V.cross(hd, Math.abs(hd[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
    hn = V.norm(V.sub(hn, V.mul(hd, V.dot(hn, hd))));
    out[side] = { S, E: a.mid, H: a.end, n: V.mul(a.n, -1), hd, hn, palm: arm.palm ? 1 : 0, G: V.add(a.end, V.mul(hd, 0.05)) };

    const leg = pose[side + 'f'];
    const J = V.add(P, app(Mp, [s * B.hip, -0.03, 0]));
    const fr = rot([leg.pitch ?? 0, leg.yaw ?? s * 8, leg.roll ?? 0]);
    const kp = leg.k ?? V.add(fr[2], V.add(V.mul(Mp[2], 0.4), [0, 0.25, 0]));
    const l = ik(J, leg.a, B.th, B.sk, kp, warn, side + ' leg');
    out[side + 'f'] = { J, K: l.mid, A: l.end, n: l.n, t: fr[2], u: fr[1] };
    const low = Math.min(l.end[1], l.mid[1], a.end[1], a.mid[1]);
    if (low < 0.02) warn.push(`${side} below floor ${low.toFixed(2)}`);
  }
  return out;
};

export const lerpPose = (a, b, t) => {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => (b[i] === undefined ? v : lerpPose(v, b[i], t)));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? lerpPose(a[k], b[k], t) : (a[k] ?? b[k]);
    return o;
  }
  return t < 0.5 ? a : b;
};
