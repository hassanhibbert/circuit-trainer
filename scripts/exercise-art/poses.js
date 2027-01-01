import { solve, rot, app, V, lerpPose } from './rig.js';
const D = Math.PI / 180;
const mir = (v) => v && [-v[0], v[1], v[2]];
const flip = (a) => a && { ...a, w: mir(a.w), c: mir(a.c), e: mir(a.e), hd: mir(a.hd), hn: mir(a.hn) };
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const arms = (a) => ({ L: a, R: clean(flip(a)) });
const flipLeg = (l) => clean({ ...l, a: mir(l.a), k: mir(l.k), yaw: l.yaw === undefined ? undefined : -l.yaw, roll: l.roll === undefined ? undefined : -l.roll });
const legs = (l) => ({ Lf: l, Rf: flipLeg(l) });
// swap sides of a whole pose
const swap = (p) => ({ ...p, p: mir(p.p), pr: p.pr && [p.pr[0], -(p.pr[1] ?? 0), -(p.pr[2] ?? 0)], ch: p.ch && [p.ch[0], -(p.ch[1] ?? 0), -(p.ch[2] ?? 0)], hd: p.hd && [p.hd[0], -(p.hd[1] ?? 0), -(p.hd[2] ?? 0)], L: clean(flip(p.R)), R: clean(flip(p.L)), Lf: flipLeg(p.Rf), Rf: flipLeg(p.Lf) });

const HANG = { c: [0.235, -0.17, 0.03] };
const HIPS = { c: [0.175, 0.0, 0.02], e: [1, 0, -0.45], hd: [-0.7, -0.5, 0.5] };
const GUARD = { c: [0.09, 0.25, 0.27], e: [0.5, -1, 0], hd: [-0.6, 0.4, 0.3] };
const FEET = legs({ a: [0.12, 0.08, 0] });
const WIDE = legs({ a: [0.19, 0.08, 0], yaw: 20 });
const stand = (o = {}) => ({ p: [0, 0.955, 0], pr: [0, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], ...arms(HANG), ...FEET, ...o });
const toe = (pitch) => 0.129 * Math.sin(pitch * D) + 0.05 * Math.cos(pitch * D) + 0.031;
const MAT = { t: 'mat' };

const squat = (o = {}) => stand({ p: [0, 0.5, -0.2], pr: [32, 0, 0], ch: [6, 0, 0], hd: [-26, 0, 0], ...WIDE, ...o });
const hinge = (o = {}) => stand({ p: [0, 0.86, -0.2], pr: [68, 0, 0], ch: [6, 0, 0], hd: [-32, 0, 0], ...FEET, ...o });

// straight body from the toes to the shoulders, th is the angle off the floor
const plank = (th, o = {}, z0 = -0.72) => {
  const y0 = toe(76), d = 0.888 + (o.dip ?? 0);
  const p = [0, y0 + d * Math.sin(th * D) + (o.lift ?? 0), z0 + d * Math.cos(th * D)];
  return { p, pr: [90 - th, 0, 0], ch: [0, 0, 0], hd: [-14, 0, 0], ...legs({ a: [0.075, y0, z0], pitch: 76, yaw: 0, k: [0, -1, 0.3] }), ...o };
};
const shoulderZ = (th, z0 = -0.72) => z0 + 1.333 * Math.cos(th * D);
const palms = (z, x = 0.23) => arms({ w: [x, 0.045, z], palm: 1, hd: [0, 0, 1], hn: [0, 1, 0], e: [0.5, 0.2, -1], ew: 1 });
const TOP = 19.5, PZ = shoulderZ(TOP) - 0.0;
const high = (o = {}) => plank(TOP, { ...palms(PZ), ...o });

const supine = (o = {}) => ({ p: [0, 0.135, 0], pr: [-90, 0, 0], ch: [0, 0, 0], hd: [8, 0, 0], ...arms({ w: [0.3, 0.05, -0.02], palm: 1, hd: [0.1, 0, 1], hn: [0, 1, 0], e: [1, 0.1, 0], ew: 1 }), ...legs({ a: [0.12, 0.08, 0.5], k: [0, 1, 0.1], yaw: 0 }), ...o });
const kneel = (o = {}) => ({ p: [0, 0.53, 0], pr: [0, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], ...arms(HIPS),
  Lf: { a: [0.11, 0.08, 0.42], yaw: 0 }, Rf: { a: [-0.1, 0.07, -0.42], pitch: 84, yaw: 0, k: [0, -0.4, 1] }, ...o });

const goblet = { c: [0.055, 0.225, 0.235], e: [0.35, -1, 0.05], hd: [-0.35, 0.75, 0.3] };
const GOB = { t: 'kb', at: 'both', off: [0, 0.03, 0.02], dn: [0, -1, 0], ax: [1, 0, 0], s: 0.92 };
const dbs = (ax) => [{ t: 'db', at: 'L', ax }, { t: 'db', at: 'R', ax }];
const kb = (at, dn, ax) => ({ t: 'kb', at, dn, ax });
const grip = (z, y) => arms({ w: [0.03, y, z], hd: [-0.12, -1, 0.05], e: [1, 0.3, -0.6], ew: 1 });

const lungeBack = (o = {}) => stand({ p: [0, 0.52, -0.1], pr: [6, 0, 0], ch: [2, 0, 0], Lf: { a: [0.1, 0.08, 0.28], yaw: 0 }, Rf: { a: [-0.1, toe(62), -0.56], pitch: 62, yaw: 0, k: [0, -0.5, 1] }, ...o });

const march = (h, sideArms) => {
  const z = h > 0.9 ? 0.24 : 0.25;
  return stand({ Lf: { a: [0.1, h - 0.4, z], yaw: 0, pitch: 8 }, L: sideArms ?? { c: [0.2, 0.05, -0.16], e: [0.4, 0, -1] }, R: { c: [-0.17, 0.26, 0.26], e: [-0.4, -1, -0.2] } });
};
const F = (cue, pose, x = {}) => ({ cue, pose, ...x });
// hands and feet that belong on the floor stay there: lower the hips until they reach
const settle = (pose, body) => {
  for (let i = 0; i < 12; i++) {
    const q = solve(pose, body);
    const gaps = ['L', 'R'].flatMap((k) => [pose[k].palm && pose[k].w?.[1] < 0.06 ? q[k].H[1] - pose[k].w[1] : 0, pose[k + 'f'].a[1] < 0.2 ? q[k + 'f'].A[1] - pose[k + 'f'].a[1] : 0]);
    const gap = Math.max(...gaps);
    if (gap < 0.002) break;
    pose = { ...pose, p: V.add(pose.p, [0, -gap, 0]) };
  }
  return pose;
};
const ex = (id, name, cam, body, mus, frames, x = {}) => EX.push({ id, name, cam, body, mus: mus.split(' '), frames: frames.map((f) => ({ ...f, pose: settle(f.pose, body) })), ...x });
export const EX = [];
// in between two positions. hands go to world space first so both ends agree
const inWorld = (p, b) => { const q = solve(p, b), fix = (k) => ({ ...p[k], w: q[k].H, hd: q[k].hd, hn: q[k].hn, e: p[k].e && !p[k].ew ? app(q.Mc, p[k].e) : p[k].e ?? app(q.Mc, [k === 'L' ? 0.35 : -0.35, -0.35, -1]), ew: 1 }); return { ...p, L: fix('L'), R: fix('R') }; };
const mix = (a, b, t = 0.5, body = 'm') => lerpPose(inWorld(a, body), inWorld(b, body), t);
// moves with more positions than instructions: order says which position plays when,
// steps are [text, when it starts, position to show in the list]
const play = (id, name, cam, body, mus, poses, { order, pace, steps, ...x }) => ex(id, name, cam, body, mus, poses.map((pose) => ({ pose })), { order, pace, steps, ...x });
// left, through the middle, right and back
const both = (a, mid, down, up = down) => [a, down, mid, swap(up), swap(a), swap(down), swap(mid), up];

/* standing, no equipment */
const bw = { c: [0.13, 0.33, 0.47], e: [1, -0.5, 0] , palm: 1 };
const bwDown = { c: [0.13, 0.42, 0.44], e: [1, -0.5, 0], palm: 1 };
ex('squat', 'Bodyweight squat', -48, 'f', 'quads glutes', [
  F('Stand tall, feet shoulder width', stand({ ...WIDE, ...arms(HANG) }), { trail: ['P'], off: { P: [-130, 0] } }),
  F('Sit back, chest up', squat(arms(bwDown)), { trail: ['P'], off: { P: [-130, 0] } }),
]);
ex('march', 'March in place', -52, 'm', 'hips quads', [F('Lift one knee to hip height', march(1.0)), F('Switch, swing your arms', swap(march(1.0)))]);
const hk = { ...march(1.13), p: [0, 1.05, 0], Rf: { a: [-0.1, toe(35) + 0.03, 0], pitch: 35, yaw: 0 }, Lf: { a: [0.1, 0.8, 0.2], yaw: 0, pitch: 20 } };
const run = { L: { c: [0.2, 0.1, 0.1], e: [0.4, -0.3, -1] }, R: { c: [-0.2, 0.1, 0.1], e: [-0.4, -0.3, -1] } };
const hkLow = { ...hk, ...run, p: [0, 0.97, 0], Rf: { a: [-0.1, toe(20), 0], pitch: 20, yaw: 0 }, Lf: { a: [0.1, 0.42, 0.14], yaw: 0, pitch: 25 } };
const onToes = stand({ ...run, p: [0, 0.95, 0], ...legs({ a: [0.1, toe(24), 0], pitch: 24, yaw: 0 }) });
play('high-knees', 'High knees', -58, 'f', 'hips quads calves', both(hk, onToes, hkLow), { order: [0, 1, 2, 3, 4, 5, 6, 7], pace: 0.3, steps: [['Drive the knee up fast', 0, 0], ['Switch, stay on your toes', 4, 4]] });
const bk = stand({ pr: [6, 0, 0], p: [0, 1.0, 0], Rf: { a: [-0.1, toe(30) + 0.02, 0], pitch: 30, yaw: 0 }, Lf: { a: [0.1, 0.9, -0.24], pitch: 140, yaw: 0, k: [0, -0.5, 1] }, L: { c: [0.24, 0.05, -0.2], e: [0.5, 0, -1] }, R: { c: [-0.15, 0.3, 0.27], e: [-0.4, -1, -0.2] } });
const bkLow = { ...bk, ...run, p: [0, 0.965, 0], Rf: { a: [-0.1, toe(14), 0], pitch: 14, yaw: 0 }, Lf: { a: [0.1, 0.42, -0.36], pitch: 85, yaw: 0, k: [0, -0.4, 1] } };
play('butt-kicks', 'Butt kicks', -72, 'm', 'hamstrings calves', both(bk, { ...onToes, pr: [6, 0, 0] }, bkLow), { order: [0, 1, 2, 3, 4, 5, 6, 7], pace: 0.3, steps: [['Kick your heel to your glute', 0, 0], ['Switch, light on your feet', 4, 4]] });
const jack = (y, arm, x, lift, pitch = 28) => stand({ p: [0, y, 0], ...arms({ c: arm, e: [0.2, 0.2, -1], palm: 1 }), ...legs({ a: [x, toe(pitch) + lift, 0], yaw: 14, pitch }) });
play('jumping-jack', 'Jumping jack', -8, 'f', 'shoulders calves hips', [
  jack(0.95, [0.24, -0.18, 0.02], 0.07, 0, 0), jack(1.02, [0.55, -0.02, 0.02], 0.17, 0.07), jack(1.04, [0.67, 0.42, 0.02], 0.31, 0.1),
  jack(0.96, [0.47, 0.77, 0.02], 0.42, 0.04), jack(0.84, [0.07, 0.86, 0.02], 0.5, 0, 8)],
{ order: [0, 0, 1, 2, 3, 4, 4, 3, 2, 1], pace: 0.24, steps: [['Jump your feet wide, swing your arms up', 0, 4], ['Jump back in, arms down', 6, 0]] });
// one full circle: sides, overhead, down the front
const circ = (x, y, z) => stand(arms({ c: [0.196 + x, 0.335 + y, z], e: [0.3, -0.3, -1], palm: 1 }));
play('arm-circles', 'Arm circles', -28, 'm', 'shoulders', [
  circ(0.0, -0.53, 0.06), circ(0.38, -0.37, -0.02), circ(0.53, 0.03, -0.04), circ(0.38, 0.4, -0.02), circ(0.04, 0.56, 0.04), circ(-0.03, 0.36, 0.42), circ(-0.04, -0.02, 0.55), circ(-0.03, -0.36, 0.4)],
{ order: [0, 1, 2, 3, 4, 5, 6, 7], pace: 0.32, steps: [['Sweep your arms out and up', 0, 2], ['Reach over and down in front', 4, 6]] });
// the hips go round, the shoulders stay over the feet
const hipAt = (d) => {
  const x = -0.17 * Math.cos(d * D), z = 0.17 * Math.sin(d * D), pt = -Math.asin(z / 0.55) / D, r = Math.asin(x / 0.55) / D;
  return stand({ p: [x, 0.91, z], pr: [pt, 0, r], hd: [-pt, 0, -r], ...arms(HIPS), ...WIDE });
};
play('hip-circles', 'Hip circles', -34, 'f', 'hips obliques', [0, 45, 90, 135, 180, 225, 270, 315].map(hipAt), { order: [0, 1, 2, 3, 4, 5, 6, 7], pace: 0.35, steps: [['Hands on hips, push them forward', 0, 2], ['Circle round to the back', 4, 6]], tilt: 22 });
const khug = stand({ Lf: { a: [0.1, 0.72, 0.2], yaw: 0, pitch: 15 }, L: { w: [0.15, 1.02, 0.33], hd: [-0.7, -0.2, -0.3], e: [1, -0.6, -0.3], ew: 1 }, R: { w: [0.03, 0.98, 0.35], hd: [0.7, -0.2, -0.2], e: [-1, -0.6, -0.2], ew: 1 } });
const khLift = stand({ Lf: { a: [0.1, 0.42, 0.16], yaw: 0, pitch: 14 }, L: { c: [0.19, 0.02, 0.2] }, R: { c: [-0.16, 0.02, 0.22] } });
play('knee-hugs', 'Knee hug', -58, 'm', 'glutes hips', [stand(), khLift, khug, swap(khLift), swap(khug)],
  { order: [0, 1, 2, 2, 2, 1, 0, 3, 4, 4, 4, 3], pace: 0.35, steps: [['Pull one knee to your chest', 0, 2], ['Stand tall, then switch', 6, 4]] });
const tw = (y) => stand({ ch: [0, y, 0], hd: [0, -y * 0.3, 0], ...WIDE, ...arms({ c: [0.06, 0.3, 0.26], e: [1, 0, 0.2], hd: [-1, 0, 0] }) });
play('torso-twist', 'Torso twist', -10, 'f', 'obliques', [-46, -23, 0, 23, 46].map(tw), { order: [0, 0, 1, 2, 3, 4, 4, 3, 2, 1], pace: 0.3, steps: [['Turn right from the waist', 0, 0], ['Turn left, hips stay still', 4, 4]] });
// land on the outside leg, free leg crosses behind it
const sk = stand({ p: [0.36, 0.7, -0.1], pr: [34, 0, 0], ch: [10, 16, 0], hd: [-26, -10, 0], Lf: { a: [0.46, 0.08, 0], yaw: 4 }, Rf: { a: [0.72, 0.2, -0.42], pitch: 58, yaw: 0, k: [-0.6, -0.5, 1] }, L: { c: [0.36, 0.06, -0.22], e: [0.6, 0.2, -1] }, R: { c: [0.1, 0.16, 0.38], e: [-1, -0.6, 0.2] } });
const skPush = stand({ p: [0.24, 0.8, -0.04], pr: [22, 0, 0], ch: [6, 0, 0], hd: [-18, 0, 0], Lf: { a: [0.48, 0.09, 0], yaw: 8 }, Rf: { a: [0.02, 0.26, -0.12], pitch: 24, yaw: -6 }, L: { c: [0.36, 0.06, 0.06], e: [0.5, 0, -1] }, R: { c: [-0.32, 0.05, 0.14], e: [-0.5, 0, -1] } });
const skAir = stand({ p: [0, 0.96, 0], pr: [14, 0, 0], ch: [4, 0, 0], hd: [-12, 0, 0], Lf: { a: [0.46, 0.27, -0.06], pitch: 34, yaw: 8 }, Rf: { a: [-0.42, 0.25, 0], pitch: 10, yaw: -8 }, L: { c: [0.42, 0.14, 0.08], e: [0.4, -0.4, -1] }, R: { c: [-0.42, 0.14, 0.08], e: [-0.4, -0.4, -1] } });
const skLand = stand({ p: [-0.27, 0.78, -0.06], pr: [26, 0, 0], ch: [8, -8, 0], hd: [-20, 4, 0], Rf: { a: [-0.46, 0.08, 0], yaw: -4 }, Lf: { a: [-0.16, 0.24, -0.34], pitch: 44, yaw: 0, k: [0.4, -0.5, 1] }, R: { c: [-0.36, 0.06, -0.08], e: [-0.6, 0, -1] }, L: { c: [0.14, 0.14, 0.34], e: [1, -0.6, 0] } });
play('skater', 'Skater jump', -8, 'm', 'glutes quads', [sk, skPush, skAir, skLand, swap(sk), swap(skPush), swap(skAir), swap(skLand)],
  { order: [0, 0, 1, 2, 3, 4, 4, 5, 6, 7], pace: 0.26, steps: [['Leap sideways off one leg', 0, 2], ['Land soft, other leg sweeps behind', 4, 4]] });
const lungeAt = (x, y, z, pt, f, fy = 0.08) => stand({ p: [x, y, z], pr: [pt, 0, 0], ch: [pt / 4, 0, 0], hd: [-pt * 0.7, 0, 0], ...arms(GUARD), Lf: { a: [f, fy, 0.02], yaw: 12 }, Rf: { a: [-0.12, 0.08, 0], yaw: -4 } });
const sl = [lungeAt(0, 0.945, 0, 0, 0.12), lungeAt(0.14, 0.92, -0.02, 6, 0.46, 0.2), lungeAt(0.36, 0.78, -0.09, 18, 0.8), lungeAt(0.56, 0.56, -0.18, 32, 0.82)];
play('side-lunge', 'Side lunge', -8, 'f', 'quads glutes hips', [...sl, ...sl.slice(1).map(swap)],
  { order: [0, 1, 2, 3, 3, 3, 2, 1, 0, 4, 5, 6, 6, 6, 5, 4], pace: 0.3, steps: [['Step wide to one side', 0, 1], ['Sit into that hip, other leg straight', 3, 3], ['Push back, then the other side', 7, 6]] });
const stp = (x, l, r, ly = 0.08, ry = 0.08, o = {}) => stand({ p: [x, 0.9, -0.05], pr: [8, 0, 0], hd: [-6, 0, 0], ...arms({ c: [0.17, 0.14, 0.24], e: [0.5, -0.4, -1] }), Lf: { a: [l, ly, 0], yaw: 8 }, Rf: { a: [r, ry, 0], yaw: -8 }, ...o });
const stps = [stp(-0.24, -0.16, -0.32), stp(-0.12, 0.12, -0.32, 0.18), stp(0.04, 0.38, -0.32, 0.08, 0.08, { p: [0.04, 0.86, -0.05], ...arms({ c: [0.3, 0.12, 0.12], e: [0.6, -0.3, -1] }) }), stp(0.2, 0.36, 0.0, 0.08, 0.18)];
play('side-step', 'Side step', -8, 'm', 'glutes hips calves', [...stps, ...stps.map(swap)], { order: [0, 1, 2, 2, 3, 4, 5, 6, 6, 7], pace: 0.3, steps: [['Step wide to the side', 0, 2], ['Feet together, then the other way', 4, 4]] });
ex('hip-hinge', 'Hip hinge', -82, 'm', 'hamstrings glutes', [F('Soft knees, hands on hips', stand(arms(HIPS))), F('Push hips back, flat back', hinge(arms({ ...HIPS })), {})]);
const lsw = (z, y, pt) => stand({ L: HIPS, R: { w: [-0.6, 1.15, 0.1], palm: 1, hd: [-1, 0, 0], hn: [0, 0, 1], e: [0, -1, 0], ew: 1 }, Lf: { a: [0.11, y, z], pitch: pt, yaw: 0 }, eq: [{ t: 'box', p: [-0.8, 0.95, 0.05], h: [0.03, 0.95, 0.4] }] });
play('leg-swing', 'Leg swing', 62, 'm', 'hips hamstrings', [lsw(0.6, 0.33, -30), lsw(0.34, 0.17, -14), lsw(0.0, 0.12, 6), lsw(-0.28, 0.15, 30), lsw(-0.5, 0.27, 56)],
  { order: [0, 0, 1, 2, 3, 4, 4, 3, 2, 1], pace: 0.27, steps: [['Hold a wall, swing forward', 0, 0], ['Swing back, stay tall', 4, 4]] });
const rl = (a) => lungeBack(arms(a));
const lungeStand = (a) => stand({ p: [0, 0.955, 0.22], Lf: { a: [0.1, 0.08, 0.28], yaw: 0 }, Rf: { a: [-0.1, 0.08, 0.2], yaw: 0 }, ...a });
const lungeSteps = (a) => { const st = lungeStand(a), lo = lungeBack(a), mid = mix(st, lo, 0.42); return [st, { ...mid, Rf: { a: [-0.1, 0.24, -0.16], pitch: 42, yaw: 0, k: [0, -0.3, 1] } }, mix(st, lo, 0.72), lo].map((p, i) => (i === 2 ? { ...p, Rf: { a: [-0.1, toe(54), -0.55], pitch: 54, yaw: 0, k: [0, -0.3, 1] } } : p)); };
const LUNGE = { order: [0, 0, 1, 2, 3, 3, 3, 2, 1], pace: 0.3 };
play('reverse-lunge', 'Reverse lunge', -66, 'f', 'quads glutes', lungeSteps(arms(HIPS)), { ...LUNGE, steps: [['Stand tall, step one foot back', 0, 1], ['Drop the back knee, then drive up', 4, 3]] });
const split = stand({ p: [0, 0.8, -0.13], Lf: { a: [0.1, 0.08, 0.28], yaw: 0 }, Rf: { a: [-0.1, toe(52), -0.56], pitch: 52, yaw: 0 }, ...arms(HIPS) });
ex('stationary-lunge', 'Stationary lunge', -66, 'm', 'quads glutes', [F('Split stance, back heel up', split, { trail: ['P'], off: { P: [-120, 0] } }), F('Drop straight down', rl(HIPS), { trail: ['P'], off: { P: [-120, 0] } })]);

/* floor */
const low = plank(9.5, { ...palms(PZ, 0.27) });
low.L.e = [0.7, 0.4, -1]; low.R.e = [-0.7, 0.4, -1];
const mz = (o) => ({ ...o, eq: [MAT, ...(o.eq ?? [])] });
ex('push-up', 'Push-up', -66, 'm', 'chest triceps shoulders', [F('Straight line, hands under shoulders', mz(high()), { trail: ['H'], off: { H: [70, -10] } }), F('Lower until elbows hit 90°', mz(low), { trail: ['H'], off: { H: [70, -10] } })]);
const fore = plank(12.5, arms({ w: [0.17, 0.045, shoulderZ(12.5) + 0.23], hd: [-0.2, 0, 1], e: [0.1, -0.6, -1], ew: 1 }));
ex('plank', 'Plank hold', -66, 'f', 'abs shoulders', [F('Elbows under shoulders', mz(fore)), F('Squeeze glutes, breathe', mz({ ...fore, hd: [-8, 0, 0] }))].slice(0, 1));
const mcIn = high({ Lf: { a: [0.09, 0.24, 0.2], pitch: 60, yaw: 0, k: [0.15, -0.4, 1] }, p: [0, 0.5, 0.1] });
const mcOut = { ...mcIn, p: [0, 0.53, 0.07], pr: [77, 0, 0], hd: [-20, 0, 0], Lf: { a: [0.12, 0.31, -0.32], pitch: 84, yaw: 0, k: [0.45, -0.4, 1] } };
play('mountain-climber', 'Mountain climber', -70, 'm', 'abs hips shoulders', both(mcIn, high(), mcOut).map(mz), { order: [0, 1, 2, 3, 4, 5, 6, 7], pace: 0.28, steps: [['Drive one knee to your chest', 0, 0], ['Switch fast, hips low', 4, 4]] });
const pj = (x, lift, y = 0) => mz(high({ hd: [-20, 0, 0], ...legs({ a: [x, toe(76) + lift, -0.72 + x * x * 0.35], pitch: 76, yaw: 0, k: [0, -1, 0.3] }), lift: y }));
play('plank-jack', 'Plank jack', -42, 'f', 'abs shoulders hips', [pj(0.075, 0), pj(0.2, 0.08, 0.02), pj(0.36, 0)], { order: [0, 0, 1, 2, 2, 1], pace: 0.32, steps: [['High plank, hop your feet wide', 0, 0], ['Hop back in, hips level', 3, 2]] });
const brDown = supine({ p: [0, 0.135, 0], ...legs({ a: [0.12, 0.08, 0.46], yaw: 0, k: [0, 1, 0.1] }) });
const brUp = supine({ p: [0, 0.4, 0.04], pr: [-112, 0, 0], ch: [-6, 0, 0], hd: [30, 0, 0], ...legs({ a: [0.12, 0.08, 0.46], yaw: 0, k: [0, 1, 0.1] }) });
ex('glute-bridge', 'Glute bridge', -74, 'f', 'glutes hamstrings', [F('Heels close, back flat', mz(brDown), { trail: ['P'] }), F('Drive hips up and squeeze', mz(brUp), { trail: ['P'] })]);
// opposite elbow and knee meet: left elbow, right knee here
const bic = supine({ pr: [-88, 0, 0], ch: [54, -44, 0], hd: [14, 0, 0], L: { c: [0.12, 0.47, 0.09], e: [0.4, -1, 0.3], hd: [-0.7, 0.3, -0.5] }, R: { c: [-0.13, 0.5, 0.04], e: [-1, 0.2, -0.1], hd: [0.7, 0.3, -0.5] }, Rf: { a: [-0.07, 0.42, 0.32], yaw: 0, pitch: 10, k: [0.1, 1, -0.9] }, Lf: { a: [0.11, 0.24, 0.86], yaw: 0, pitch: -30, k: [0, 1, 0] } });
const bicMid = supine({ pr: [-88, 0, 0], ch: [40, 0, 0], hd: [14, 0, 0], ...arms({ c: [0.13, 0.5, 0.06], e: [1, 0.2, -0.1], hd: [-0.7, 0.3, -0.5] }), ...legs({ a: [0.1, 0.4, 0.56], yaw: 0, pitch: 5, k: [0, 1, -0.3] }) });
const bicTurn = mix(bic, bicMid);
play('bicycle', 'Bicycle crunch', -48, 'm', 'abs obliques', [bic, bicTurn, bicMid, swap(bicTurn), swap(bic)].map(mz), { order: [0, 0, 1, 2, 3, 4, 4, 3, 2, 1], pace: 0.26, steps: [['Elbow to opposite knee', 0, 0], ['Switch, keep shoulders off the floor', 4, 4]], tilt: 30 });
const db0 = supine({ ...arms({ w: [0.17, 0.69, -0.44], hd: [0, 1, 0.1], palm: 1, e: [1, 0, 0], ew: 1 }), ...legs({ a: [0.1, 0.56, 0.36], yaw: 0, pitch: -5, k: [0, 1, -0.4] }) });
const db1 = { ...db0, R: { w: [-0.2, 0.24, -0.95], hd: [0, 0.1, -1], palm: 1, e: [-1, 0, 0], ew: 1 }, Lf: { a: [0.1, 0.2, 0.86], yaw: 0, pitch: -40, k: [0, 1, 0] } };
play('dead-bug', 'Dead bug', -70, 'f', 'abs', [db0, mix(db0, db1, 0.5, 'f'), db1, swap(mix(db0, db1, 0.5, 'f')), swap(db1)].map(mz),
  { order: [0, 1, 2, 2, 2, 1, 0, 3, 4, 4, 4, 3], pace: 0.35, steps: [['Reach opposite arm and leg', 0, 2], ['Back to the middle, then switch', 5, 4]] });
const shift = (p, z) => ({ ...p, p: V.add(p.p, [0, 0, z]), ...Object.fromEntries(['L', 'R'].map((k) => [k, p[k].w ? { ...p[k], w: V.add(p[k].w, [0, 0, z]) } : p[k]])), ...Object.fromEntries(['Lf', 'Rf'].map((k) => [k, { ...p[k], a: V.add(p[k].a, [0, 0, z]) }])) });
const plant = arms({ w: [0.2, 0.045, PZ], palm: 1, hd: [0, 0, 1], hn: [0, 1, 0], e: [0.6, 0.2, -1], ew: 1 });
const brpIn = squat({ p: [0, 0.4, -0.04], pr: [62, 0, 0], ch: [14, 0, 0], hd: [-36, 0, 0], ...legs({ a: [0.15, 0.12, 0.04], pitch: 22, yaw: 12 }), ...plant });
const brpHop = high({ p: [0, 0.6, 0.03], pr: [88, 0, 0], ...plant, ...legs({ a: [0.12, 0.32, -0.5], pitch: 78, yaw: 0, k: [0.2, -0.6, 1] }) });
const brpDip = squat({ ...arms({ c: [0.2, 0.1, 0.34], e: [0.5, -0.6, -1] }), p: [0, 0.68, -0.14] });
const brpUp = stand({ p: [0, 0.95, 0], ...WIDE, ...arms({ c: [0.26, 0.5, 0.36], e: [0.6, -0.8, 0] }), pr: [6, 0, 0] });
const brpAir = stand({ p: [0, 1.12, 0], ...arms({ c: [0.2, 0.86, 0.06], palm: 1, e: [1, 0, 0] }), ...legs({ a: [0.11, 0.27, -0.03], pitch: 55, yaw: 0 }) });
play('burpee', 'Burpee', -62, 'm', 'chest quads shoulders', [stand(WIDE), brpDip, brpIn, brpHop, high(plant), brpUp, brpAir],
  { order: [0, 1, 2, 2, 3, 4, 4, 4, 3, 2, 1, 5, 6, 6, 5], pace: 0.3, steps: [['Squat, hands on the floor', 0, 2], ['Jump back to a plank', 4, 4], ['Hop in and jump up', 8, 6]] });
const brpStep = { ...high(plant), p: [0, 0.5, 0.06], Rf: { a: [-0.14, 0.12, 0.02], pitch: 22, yaw: -10 }, hd: [-24, 0, 0] };
play('step-burpee', 'Step burpee', -62, 'f', 'chest quads shoulders', [stand(WIDE), brpDip, brpIn, brpStep, high(plant), stand({ ...WIDE, ...arms({ c: [0.2, 0.86, 0.06], palm: 1, e: [1, 0, 0] }) })],
  { order: [0, 1, 2, 2, 3, 3, 4, 4, 4, 3, 3, 2, 1, 5, 5], pace: 0.34, steps: [['Squat, hands on the floor', 0, 2], ['Step back one foot at a time', 4, 3], ['Step in, stand and reach up', 9, 5]] });
// feet stay put while the hands walk out: hips sit where the legs and the reach meet
const FZ = -0.42;
const inch = (l, r) => {
  const h = (l + r) / 2, d = h - FZ, far = Math.max(0, (d - 0.65) / 0.62), R = 0.95 - 0.33 * far, a = (0.7225 - R * R + d * d) / (2 * d), y = 0.1 + Math.sqrt(0.7225 - a * a);
  const dz = d - a, dy = 0.045 - y, open = Math.acos(Math.min(1, (0.198 + R * R - 0.281) / (0.89 * R))) / D, up = 60 * far;
  const hand = (s, z) => ({ w: [s * 0.18, 0.045, z], palm: 1, hd: [0, -0.1, 1], hn: [0, 1, 0.1], e: [s * 0.5, 0.1, -1], ew: 1 });
  return stand({ p: [0, y, FZ + a], pr: [Math.atan2(dz, dy) / D - open, 0, 0], ch: [6, 0, 0], hd: [6, 0, 0], L: hand(1, l), R: hand(-1, r), ...legs({ a: [0.09, toe(up), FZ], pitch: up, yaw: 0, k: [0, 0.1, 1] }) });
};
const iwP = shift(high(), FZ + 0.72);
play('inchworm', 'Inchworm to plank', -78, 'f', 'hamstrings shoulders abs', [stand({ p: [0, 0.955, FZ], ...legs({ a: [0.1, 0.08, FZ] }) }), stand({ p: [0, 0.94, FZ - 0.1], pr: [66, 0, 0], ch: [16, 0, 0], ...arms({ c: [0.17, 0.2, 0.46], e: [0.4, 0, -1] }), ...legs({ a: [0.1, 0.08, FZ] }) }), inch(-0.14, -0.14), inch(0.2, 0.0), inch(0.26, 0.42), inch(0.7, 0.54), iwP],
  { order: [0, 1, 2, 2, 3, 4, 5, 6, 6, 6, 5, 4, 3, 2, 1], pace: 0.36, steps: [['Fold, hands to the floor', 0, 2], ['Walk your hands out', 4, 4], ['Hold a plank, then walk back', 7, 6]] });
const rn = high({ ...palms(PZ, 0.16) }); const kbf = (x) => ({ t: 'kb', at: [x, 0.245, PZ], ax: [0, 0, 1], s: 0.95 });

/* dumbbells, bench and bands */
const DOWNZ = [0, 0, 1], X = [1, 0, 0];
const rack = { c: [0.25, 0.37, 0.09], e: [0.3, -1, 0.15], hd: [0, 1, 0] };
const over = { c: [0.2, 0.9, 0.02], e: [1, -0.2, 0.3], hd: [0, 1, 0] };
ex('shoulder-press', 'Dumbbell shoulder press', -26, 'm', 'shoulders triceps', [F('Weights at your shoulders', stand({ ...arms(rack), eq: dbs(X) }), { trail: ['L', 'R'], off: { L: [55, 0], R: [-55, 0] } }), F('Press overhead, ribs down', stand({ ...arms(over), eq: dbs(X) }), { trail: ['L', 'R'], off: { L: [70, 0], R: [-70, 0] } })]);
ex('biceps-curl', 'Dumbbell biceps curl', -42, 'f', 'biceps', [F('Arms long, palms forward', stand({ ...arms({ c: [0.23, -0.16, 0.06], e: [0.2, 0, -1] }), eq: dbs(X) }), { trail: ['L'], off: { L: [60, 0] } }), F('Curl up, elbows stay put', stand({ ...arms({ c: [0.2, 0.27, 0.19], e: [0.1, -1, -0.2] }), eq: dbs(X) }), { trail: ['L'], off: { L: [60, 0] } })]);
const rowB = (c) => stand({ p: [0, 0.8, -0.2], pr: [70, 0, 0], ch: [4, 0, 0], hd: [-22, 0, 0], R: { w: [-0.19, 0.53, 0.42], palm: 1, hd: [0, -0.3, 1], hn: [0, 1, 0.3], e: [-0.5, 0, -1], ew: 1 }, L: c, Lf: { a: [0.16, 0.08, -0.12], yaw: 6 }, Rf: { a: [-0.16, 0.51, -0.32], pitch: 88, yaw: 0, k: [0, -0.3, 1] }, eq: [{ t: 'bench', p: [-0.18, 0, 0.12], l: 0.56 }, { t: 'db', at: 'L', ax: DOWNZ }] });
ex('dumbbell-row', 'One-arm dumbbell row', -74, 'm', 'back biceps', [F('Hand and knee on the bench', rowB({ w: [0.23, 0.42, 0.24], hd: [0, -1, 0], e: [0.2, 0, -1], ew: 1 }), { trail: ['L'], off: { L: [70, 0] } }), F('Pull elbow to your hip', rowB({ w: [0.23, 0.74, 0.08], hd: [0, -1, 0], e: [0.15, 1, -0.8], ew: 1 }), { trail: ['L'], off: { L: [90, 0] } })], { cam: 66 });
ex('dumbbell-deadlift', 'Dumbbell deadlift', -62, 'f', 'glutes hamstrings lowback', [F('Weights by your shins, flat back', stand({ p: [0, 0.6, -0.27], pr: [52, 0, 0], ch: [4, 0, 0], hd: [-28, 0, 0], ...arms({ w: [0.24, 0.35, 0.06], hd: [0, -1, 0], e: [0.3, 0, -1], ew: 1 }), eq: dbs(DOWNZ) }), { trail: ['L'], off: { L: [70, 0] } }), F('Push the floor away, stand tall', stand({ ...arms({ c: [0.25, -0.17, 0.03] }), eq: dbs(DOWNZ) }), { trail: ['L'], off: { L: [70, 0] } })]);
const rdlArms = (y, z, w = 0.16) => arms({ w: [w, y, z], hd: [0, -1, 0], e: [0.6, 0, -1], ew: 1 });
ex('dumbbell-rdl', 'Dumbbell Romanian deadlift', -78, 'm', 'hamstrings glutes', [F('Weights at your thighs', stand({ ...rdlArms(0.87, 0.13), eq: dbs(X) }), { trail: ['L'], off: { L: [70, 0] } }), F('Hips back, weights slide down', hinge({ ...rdlArms(0.52, 0.2), eq: dbs(X) }), { trail: ['L'], off: { L: [70, 0] } })]);
ex('thruster', 'Squat to press', -40, 'f', 'quads glutes shoulders', [F('Squat, weights at shoulders', squat({ p: [0, 0.52, -0.16], pr: [22, 0, 0], hd: [-16, 0, 0], ...arms(rack), eq: dbs(X) }), { trail: ['L'], off: { L: [70, 0] } }), F('Drive up and press', stand({ ...WIDE, ...arms(over), eq: dbs(X) }), { trail: ['L'], off: { L: [80, 0] } })]);
const dip = (y, z, pt) => ({ p: [0, y, z], pr: [pt, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], ...arms({ w: [0.21, 0.48, -0.02], palm: 1, hd: [0, -0.25, 1], hn: [0, 1, 0.25], e: [0.15, 0, -1], ew: 1 }), ...legs({ a: [0.12, 0.08, 0.72], yaw: 0, pitch: -8, k: [0, 1, 0.2] }), eq: [{ t: 'bench', p: [0, 0, -0.1], yaw: 90, l: 0.5 }] });
ex('triceps-dip', 'Triceps dip', -64, 'm', 'triceps shoulders', [F('Hands on the bench, hips close', dip(0.56, 0.17, 0), { trail: ['P'], off: { P: [90, 0] } }), F('Bend elbows straight back', dip(0.33, 0.18, 0), { trail: ['P'], off: { P: [90, 0] } })]);
const bandRow = (c) => stand({ p: [0, 0.83, -0.12], pr: [10, 0, 0], ch: [0, 0, 0], hd: [-8, 0, 0], ...WIDE, ...arms(c), eq: [{ t: 'band', pts: ['L', [0, 1.1, 1.0]] }, { t: 'band', pts: ['R', [0, 1.1, 1.0]] }, { t: 'box', p: [0, 0.95, 1.04], h: [0.05, 0.95, 0.05], r: 0.02 }] });
ex('band-row', 'Resistance band row', -72, 'f', 'back biceps', [F('Arms long, slight tension', bandRow({ c: [0.13, 0.24, 0.5], e: [0.6, -0.8, 0], hd: [0, 0, 1] }), { trail: ['L'], off: { L: [0, -50] } }), F('Pull to your ribs, squeeze', bandRow({ c: [0.2, 0.13, 0.13], e: [0.25, -0.2, -1], hd: [0, 0, 1] }), { trail: ['L'], off: { L: [0, -50] } })]);
const bwk = (l, r, x, ly = 0.08, ry = 0.08) => squat({ p: [x, 0.76, -0.16], pr: [24, 0, 0], ch: [4, 0, 0], hd: [-20, 0, 0], ...arms(GUARD), Lf: { a: [l, ly, 0], yaw: 6 }, Rf: { a: [r, ry, 0], yaw: -6 }, eq: [{ t: 'loop', k: 0.7 }] });
const bws = [bwk(-0.1, -0.42, -0.26), bwk(0.14, -0.42, -0.2, 0.17), bwk(0.42, -0.42, 0), bwk(0.42, -0.14, 0.2, 0.08, 0.17)];
play('band-walk', 'Lateral band walk', -8, 'm', 'glutes hips', [...bws, ...bws.map(swap)], { order: [0, 0, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7], pace: 0.32, steps: [['Stay low, step wide', 0, 2], ['Other foot follows, keep tension', 5, 4], ['Then step back the other way', 8, 6]] });

/* kettlebell */
ex('goblet-squat', 'Goblet squat', -46, 'm', 'quads glutes', [F('Hold the bell at your chest', stand({ ...WIDE, ...arms(goblet), eq: [GOB] }), { trail: ['P'], off: { P: [-130, 0] } }), F('Sit between your knees', squat({ p: [0, 0.47, -0.13], pr: [20, 0, 0], ch: [4, 0, 0], hd: [-14, 0, 0], ...arms(goblet), ...legs({ a: [0.2, 0.08, 0], yaw: 26 }), eq: [GOB] }), { trail: ['P'], off: { P: [-130, 0] } })]);
const swBack = hinge({ p: [0, 0.78, -0.2], pr: [62, 0, 0], ch: [4, 0, 0], hd: [-30, 0, 0], ...WIDE, ...arms({ w: [0.03, 0.66, -0.12], hd: [-0.1, -0.5, -1], e: [1, 0, 0], ew: 1 }), eq: [kb('both', [0, -0.35, -1], X)] });
const swUp = stand({ ...WIDE, ...arms({ w: [0.03, 1.3, 0.52], hd: [-0.1, 0, 1], e: [1, -0.5, 0], ew: 1 }), eq: [kb('both', [0, -0.12, 1], X)] });
const swMid = stand({ p: [0, 0.9, -0.08], pr: [26, 0, 0], ch: [2, 0, 0], hd: [-14, 0, 0], ...WIDE, ...arms({ w: [0.03, 0.86, 0.42], hd: [-0.1, -0.6, 0.8], e: [1, -0.3, 0], ew: 1 }), eq: [kb('both', [0, -0.75, 0.65], X)] });

const swingPath = (a, m, u, b) => [a, mix(a, m, 0.5, b), m, mix(m, u, 0.5, b), u];
play('two-hand-swing', 'Two-hand swing', -72, 'm', 'glutes hamstrings lowback', swingPath(swBack, swMid, swUp, 'm'), { order: [2, 1, 0, 0, 1, 2, 3, 4, 4, 3], pace: 0.26, steps: [['Hike the bell between your legs', 0, 0], ['Snap your hips, bell to chest height', 5, 4]] });
const one = (p, side, out) => { const q = { ...p, [side === 'L' ? 'R' : 'L']: out }; return { ...q, eq: [kb(side, p.eq[0].dn, X)] }; };
const oneBack = one(swBack, 'L', { w: [-0.42, 0.75, -0.1], e: [-0.3, 0, -1], ew: 1 }), oneMid = one(swMid, 'L', { w: [-0.42, 0.85, 0.05], e: [-0.4, 0, -1], ew: 1 }), oneUp = one(swUp, 'L', { w: [-0.42, 0.98, 0.12], e: [-0.5, 0, -1], ew: 1 });
play('single-arm-swing', 'Single-arm swing', -66, 'f', 'glutes hamstrings lowback', swingPath(oneBack, oneMid, oneUp, 'f'), { order: [2, 1, 0, 0, 1, 2, 3, 4, 4, 3], pace: 0.26, steps: [['Hinge, bell between your legs', 0, 0], ['Snap your hips, shoulders square', 5, 4]] });
const krow = (c) => stand({ p: [0, 0.72, -0.2], pr: [66, 0, 0], ch: [4, 0, 0], hd: [-24, 0, 0], Rf: { a: [-0.12, 0.08, 0.3], yaw: 0 }, Lf: { a: [0.13, toe(28), -0.62], pitch: 28, yaw: 4 }, R: { w: [-0.12, 0.62, 0.07], palm: 1, hd: [0.1, -0.35, 1], hn: [0, 1, 0.3], e: [-1, 0.2, -0.3], ew: 1 }, L: c, eq: [kb('L', [0, -1, 0], [0, 0, 1])] });
ex('kettlebell-row', 'Single-arm kettlebell row', 64, 'f', 'back biceps', [F('Split stance, hand on your thigh', krow({ w: [0.22, 0.37, 0.2], hd: [0, -1, 0], e: [0.2, 0, -1], ew: 1 }), { trail: ['L'], off: { L: [-70, 0] } }), F('Pull elbow to your hip', krow({ w: [0.22, 0.66, 0.05], hd: [0, -1, 0], e: [0.15, 1, -0.8], ew: 1 }), { trail: ['L'], off: { L: [-90, 0] } })]);
const krack = { c: [0.15, 0.36, 0.14], e: [0.3, -1, 0.1], hd: [-0.25, 1, 0] };
const kover = { c: [0.19, 0.9, 0.0], e: [1, -0.2, 0.3], hd: [0, 1, 0] };
const SIDE_R = { c: [-0.3, -0.14, 0.02], e: [-0.4, 0, -1] };
const RK = kb('L', [0.75, -0.75, 0.1], [0.3, 0.2, 1]), OV = kb('L', [0.5, -0.6, -0.55], [1, 0.4, 0.2]);
ex('kettlebell-press', 'Single-arm overhead press', -22, 'm', 'shoulders triceps', [F('Bell racked at your shoulder', stand({ L: krack, R: SIDE_R, eq: [RK] }), { trail: ['L'], off: { L: [90, 0] } }), F('Press up, biceps by your ear', stand({ L: kover, R: SIDE_R, eq: [OV] }), { trail: ['L'], off: { L: [90, 0] } })]);
const racked = stand({ ...WIDE, L: krack, R: SIDE_R, eq: [RK] }), pressed = stand({ ...WIDE, L: kover, R: SIDE_R, eq: [OV] });
const cleanUp = { ...mix(oneBack, racked, 0.6, 'f'), L: { w: [0.2, 0.95, 0.3], hd: [0, -0.4, 1], e: [1, 0.4, -0.4], ew: 1 }, eq: [kb('L', [0.2, -0.8, 0.5], X)] };
play('clean-press', 'Single-arm clean + press', -48, 'f', 'glutes shoulders triceps', [oneBack, cleanUp, racked, mix(racked, pressed, 0.5, 'f'), pressed],
  { order: [0, 0, 1, 2, 2, 3, 4, 4, 4, 3, 2, 1], pace: 0.32, steps: [['Hinge, bell between your legs', 0, 0], ['Clean it to your shoulder', 3, 2], ['Press overhead', 6, 4]] });
const rackSquat = squat({ p: [0, 0.5, -0.15], pr: [22, 0, 0], hd: [-16, 0, 0], L: krack, R: { c: [-0.4, 0.2, 0.35], e: [-0.5, -1, 0] }, eq: [RK] });
play('swing-squat-press', 'Swing, squat, press complex', -48, 'm', 'glutes quads shoulders', [oneBack, oneMid, oneUp, racked, rackSquat, pressed],
  { order: [0, 1, 2, 2, 1, 0, 1, 3, 4, 4, 4, 3, 5, 5, 5, 3], pace: 0.34, steps: [['Swing to chest height', 0, 2], ['Rack the bell and squat', 6, 4], ['Stand and press', 11, 5]] });
play('goblet-lunge', 'Goblet reverse lunge', -62, 'm', 'quads glutes', lungeSteps({ ...arms(goblet), eq: [GOB] }), { ...LUNGE, steps: [['Bell at your chest, step back', 0, 1], ['Drop the back knee, then drive up', 4, 3]] });
ex('goblet-thruster', 'Goblet thruster', -42, 'f', 'quads glutes shoulders', [F('Squat, bell at your chest', squat({ p: [0, 0.47, -0.13], pr: [20, 0, 0], hd: [-14, 0, 0], ...arms(goblet), eq: [GOB] }), { trail: ['L'], off: { L: [90, 0] } }), F('Drive up and press', stand({ ...WIDE, ...arms({ c: [0.06, 0.88, 0.05], e: [1, -0.2, 0.4], hd: [-0.3, 1, 0] }), eq: [GOB] }), { trail: ['L'], off: { L: [90, 0] } })]);
ex('kettlebell-deadlift', 'Kettlebell deadlift', -46, 'm', 'glutes hamstrings lowback', [F('Bell between your feet, flat back', stand({ p: [0, 0.6, -0.27], pr: [54, 0, 0], ch: [6, 0, 0], hd: [-28, 0, 0], ...WIDE, ...grip(0.05, 0.31), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } }), F('Stand tall, squeeze glutes', stand({ ...WIDE, ...grip(0.17, 0.89), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } })]);
ex('kettlebell-rdl', 'Kettlebell Romanian deadlift', -78, 'f', 'hamstrings glutes', [F('Bell at your thighs, soft knees', stand({ ...grip(0.17, 0.89), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } }), F('Hips back until you feel a stretch', hinge({ ...grip(0.24, 0.5), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } })]);
const carry = (o) => stand({ L: { c: [0.27, -0.17, 0.02] }, R: { c: [-0.3, -0.12, 0.02], e: [-0.4, 0, -1] }, eq: [kb('L', [0, -1, 0], [0, 0, 1])], ...o });
// same bell side, only the legs switch
const legSwap = (p) => ({ ...p, Lf: flipLeg(p.Rf), Rf: flipLeg(p.Lf) });
const fc = [carry({ p: [0, 0.915, 0], Lf: { a: [0.1, 0.09, 0.26], yaw: 0, pitch: -14 }, Rf: { a: [-0.1, toe(40), -0.32], yaw: 0, pitch: 40 } }), carry({ p: [0, 0.945, 0], Lf: { a: [0.1, 0.08, 0.1], yaw: 0 }, Rf: { a: [-0.1, 0.2, -0.24], yaw: 0, pitch: 48 } }), carry({ p: [0, 0.955, 0], Lf: { a: [0.1, 0.08, -0.06], yaw: 0 }, Rf: { a: [-0.1, 0.17, 0.08], yaw: 0, pitch: 8 } })];
play('farmers-carry', "Farmer's carry", 58, 'm', 'obliques shoulders back', [...fc, ...fc.map(legSwap)], { order: [0, 1, 2, 3, 4, 5], pace: 0.36, steps: [['Bell at your side, stand tall', 0, 0], ["Short steps, don't lean", 3, 3]] });
const sm = { Rf: { a: [-0.1, 0.6, 0.25], yaw: 0, pitch: 8 } };
const smLow = carry({ Rf: { a: [-0.1, 0.32, 0.12], yaw: 0, pitch: 14 } }), smUp = carry(sm);
play('suitcase-march', 'Suitcase march', -30, 'f', 'obliques hips', [carry(), smLow, smUp, legSwap(smLow), { ...legSwap(smUp), L: { c: [0.33, -0.15, -0.02] } }], { order: [0, 1, 2, 2, 1, 0, 3, 4, 4, 3], pace: 0.32, steps: [['Bell in one hand, lift a knee', 0, 2], ["Switch legs, don't tip", 5, 4]] });
const RT = 28.5;
const ren = (o = {}) => { const z = shoulderZ(RT); const a = (x) => ({ w: [x, 0.29, z], hd: [0, -1, 0], e: [x * 2, 0.2, -1], ew: 1 }); return plank(RT, { L: a(0.17), R: a(-0.17), ...legs({ a: [0.2, toe(76), -0.72], pitch: 76, yaw: 0, k: [0, -1, 0.3] }), eq: [MAT, kb([0.17, 0.245, z], null, [0, 0, 1]), kb([-0.17, 0.245, z], null, [0, 0, 1])], ...o }); };
const renUp = ren({ L: { w: [0.24, 0.6, shoulderZ(RT) - 0.26], hd: [0, -1, 0], e: [0.2, 1, -0.6], ew: 1 } }); renUp.eq = [MAT, kb('L', null, [0, 0, 1]), renUp.eq[2]];
ex('renegade-row', 'Renegade row', 60, 'm', 'back abs shoulders', [F('Plank on the bells, feet wide', ren(), { trail: ['L'], off: { L: [40, 0] } }), F('Row one side, hips square', renUp, { trail: ['L'], off: { L: [40, 0] } })]);
const up = (x, y, z) => ({ w: [x, y, z], hd: [0, 1, 0], e: [1, 0, 0], ew: 1 });
const TK = kb('L', [0.35, -0.75, -0.5], [0, 0, 1]);
ex('turkish-get-up', 'Turkish get-up', -58, 'm', 'shoulders abs glutes', [
  F('Bell up, one knee bent', supine({ L: up(0.17, 0.7, -0.44), R: { w: [-0.58, 0.05, -0.22], palm: 1, hd: [-0.7, 0, 0.5], hn: [0, 1, 0], e: [-0.2, 0.4, -1], ew: 1 }, Lf: { a: [0.16, 0.08, 0.44], yaw: 6, k: [0.1, 1, 0] }, Rf: { a: [-0.24, 0.09, 0.84], yaw: 0, pitch: -70, k: [0, 1, 0] }, eq: [MAT, TK] })),
  F('Roll up onto your hand', { p: [0, 0.14, 0], pr: [-34, -14, 12], ch: [10, 0, 10], hd: [-10, 24, 0], L: up(0.3, 1.08, -0.3), R: { w: [-0.42, 0.03, -0.4], palm: 1, hd: [-0.8, 0, -0.5], hn: [0, 1, 0], e: [-0.3, 0, -1], ew: 1 }, Lf: { a: [0.2, 0.08, 0.44], yaw: 6, k: [0.1, 1, 0] }, Rf: { a: [-0.24, 0.09, 0.82], yaw: 0, pitch: -70, k: [0, 1, 0] }, eq: [MAT, TK] }),
  F('Sweep through to a half kneel', kneel({ L: { c: kover.c, e: kover.e, hd: [0, 1, 0] }, R: SIDE_R, eq: [MAT, TK] })),
  F('Stand up, eyes on the bell', stand({ L: kover, R: SIDE_R, eq: [MAT, TK] }))]);

/* stretches */
ex('calf-stretch', 'Calf stretch', -80, 'f', 'calves', [F('Hands on the wall, back heel down', stand({ p: [0, 0.83, 0.02], pr: [16, 0, 0], hd: [-10, 0, 0], ...arms({ w: [0.17, 1.33, 0.67], palm: 1, hd: [0, 1, 0], hn: [0, 0, -1], e: [0.4, -1, 0], ew: 1 }), Lf: { a: [0.1, 0.08, 0.3], yaw: 0 }, Rf: { a: [-0.1, 0.08, -0.45], yaw: 0 }, eq: [{ t: 'box', p: [0, 0.95, 0.73], h: [0.5, 0.95, 0.03] }] }))]);
ex('quad-stretch', 'Quad stretch', -76, 'm', 'quads hips', [F('Heel to glute, knees together', stand({ Rf: { a: [-0.1, 0.83, -0.24], pitch: 150, yaw: 0, k: [0, -0.5, 1] }, R: { w: [-0.14, 0.93, -0.22], hd: [0.2, -0.9, -0.2], e: [-0.6, 0, -1], ew: 1 }, L: { w: [0.24, 1.45, 0.5], palm: 1, hd: [0, 0.2, 1], e: [0.5, -1, 0], ew: 1 } }))], { cam: -100 });
// straight leg on the near side, the other one bends under the hips
const hamLegs = { Rf: { a: [-0.1, 0.085, 0.34], pitch: -32, yaw: 0, k: [0, 1, 0.5] }, Lf: { a: [0.11, 0.08, -0.2], yaw: 6, k: [0.1, 0, 1] } };
const onThigh = (s, z, y) => ({ w: [s, y, z], palm: 1, hd: [0.05, -0.72, 1], hn: [0, 1, 0.72], e: [s > 0.1 ? 1 : -1, 0.3, -0.7], ew: 1 });
play('hamstring-stretch', 'Hamstring stretch', -72, 'f', 'hamstrings', [
  stand({ p: [0, 0.83, -0.13], ...arms(HIPS), ...hamLegs }),
  stand({ p: [0, 0.72, -0.27], pr: [58, 0, 0], ch: [4, 0, 0], hd: [-24, 0, 0], ...hamLegs, L: onThigh(0.14, 0.02, 0.56), R: onThigh(0.07, -0.05, 0.6) }),
], { order: [0, 1, 1, 1], pace: 1.4, steps: [['One heel out, toes up', 0, 0], ['Hips back, lean in with a flat back', 1, 1]] });
ex('hip-flexor-stretch', 'Hip flexor stretch', -74, 'm', 'hips quads', [F('Half kneel, stand tall', mz(kneel())), F('Tuck and shift forward', mz(kneel({ p: [0, 0.49, 0.14], pr: [-4, 0, 0], ch: [-4, 0, 0] })))]);
// near ankle crosses the other thigh, toes the same way the thigh points
play('glute-stretch', 'Glute stretch', -46, 'f', 'glutes', [
  mz(supine({ hd: [4, 0, 0], Lf: { a: [0.1, 0.08, 0.46], yaw: 0, k: [0, 1, 0.1] }, Rf: { a: [0.16, 0.48, 0.14], pitch: -55, yaw: 0, roll: 90, k: [-1, 0.3, 0.2] } })),
  mz(supine({ ch: [8, 0, 0], hd: [6, 0, 0], Lf: { a: [0.1, 0.52, 0.27], yaw: 0, pitch: -5, k: [0, 1, -0.9] }, Rf: { a: [0.16, 0.45, -0.2], pitch: -110, yaw: 0, roll: 90, k: [-1, 0.3, -0.1] },
    L: { w: [0.16, 0.34, 0], hd: [-0.9, 0.3, 0.4], e: [1, -0.3, 0], ew: 1 }, R: { w: [0.02, 0.34, 0], hd: [0.9, 0.3, 0.4], e: [-1, -0.4, 0], ew: 1 } })),
], { tilt: 15, order: [0, 1, 1, 1], pace: 1.4, steps: [['Lie back, ankle over the other knee', 0, 0], ['Hands behind your thigh, pull it in', 1, 1]] });
const cobra = stand({ ch: [-6, 0, 0], hd: [-8, 0, 0], ...arms({ c: [0.5, 0.18, -0.22], e: [0.2, -0.6, -1], palm: 1 }) });
const hug = stand({ ch: [16, 0, 0], hd: [10, 0, 0], ...arms({ c: [0.05, 0.33, 0.5], e: [1, 0, 0.2], hd: [-0.6, 0, 0.8] }) });
ex('chest-back-stretch', 'Chest and upper back stretch', -42, 'm', 'chest back', [F('Open wide, lift your chest', cobra), F('Reach forward, round your back', hug)]);
ex('childs-pose', "Child's pose", -76, 'f', 'back glutes', [F('Hips to heels, reach long', mz({ p: [0, 0.25, -0.36], pr: [99, 0, 0], ch: [8, 0, 0], hd: [6, 0, 0], ...arms({ w: [0.19, 0.045, 0.66], palm: 1, hd: [0, 0, 1], hn: [0, 1, 0], e: [0.8, 0.5, -0.4], ew: 1 }), ...legs({ a: [0.1, 0.075, -0.42], pitch: 172, yaw: 0, k: [0.2, -0.6, 1] }) }))]);
ex('reclined-twist', 'Reclined spinal twist', -38, 'm', 'obliques glutes lowback', [F('Drop one knee across, look away', mz(supine({ p: [0, 0.16, 0], pr: [-90, 0, 0, -58], ch: [0, 58, 0], hd: [0, 40, 0], Lf: { a: [-0.3, 0.1, 0.56], yaw: -50, pitch: 10, k: [-1, 0.1, -0.2] }, Rf: { a: [-0.05, 0.09, 0.84], yaw: -10, pitch: -50, k: [0, 1, 0] }, L: { w: [0.66, 0.06, -0.42], palm: 1, hd: [1, 0, 0], hn: [0, 1, 0], e: [0, -1, 0.1], ew: 1 }, R: { w: [-0.33, 0.25, 0.04], palm: 1, hd: [-0.3, -0.1, 1], hn: [0, 1, 0], e: [-1, 0.2, 0], ew: 1 } })))], { tilt: 28 });
ex('cross-body-stretch', 'Cross body shoulder stretch', -14, 'f', 'shoulders', [F('Arm across, pull it in', stand({ L: { c: [-0.24, 0.31, 0.25], e: [0.3, -0.3, 1], palm: 1 }, R: { c: [-0.0, 0.28, 0.33], e: [-0.5, -1, 0.2], hd: [0.5, 0.8, 0] } }))]);
ex('triceps-stretch', 'Triceps stretch', -160, 'm', 'triceps', [F('Elbow up, hand down your back', stand({ L: { c: [0.05, 0.36, -0.15], e: [0.35, 1, 0], palm: 1, hd: [-0.2, -1, 0] }, R: { c: [0.05, 0.66, -0.03], e: [-1, 0.5, 0], hd: [1, 0, 0] } }))]);
ex('biceps-stretch', 'Biceps stretch', -118, 'f', 'biceps chest', [F('Clasp hands behind you and lift', stand({ ch: [-6, 0, 0], ...arms({ c: [0.04, -0.04, -0.4], e: [1, 0.4, 0.2], hd: [-0.4, -0.6, -0.6] }) }))]);
ex('neck-stretch', 'Neck stretch', -14, 'm', 'shoulders', [F('Ear to shoulder, gentle pull', stand({ hd: [0, 0, 26], R: { c: [-0.05, 0.655, 0.02], e: [-1, 0.2, 0], hd: [0.9, -0.42, 0], palm: 1, hn: [0.2, 1, 0] } })), F('Switch sides', swap(stand({ hd: [0, 0, 26], R: { c: [-0.05, 0.655, 0.02], e: [-1, 0.2, 0], hd: [0.9, -0.42, 0], palm: 1, hn: [0.2, 1, 0] } })))]);
const door = [{ t: 'box', p: [0.52, 0.98, 0.1], h: [0.05, 0.98, 0.07] }, { t: 'box', p: [-0.52, 0.98, 0.1], h: [0.05, 0.98, 0.07] }, { t: 'box', p: [0, 1.98, 0.1], h: [0.57, 0.05, 0.07] }];
ex('doorway-stretch', 'Doorway chest stretch', -9, 'm', 'chest shoulders', [F('Forearms on the frame, lean through', stand({ p: [0, 0.92, 0.1], pr: [6, 0, 0], ...arms({ w: [0.44, 1.6, 0.0], palm: 1, hd: [0, 1, 0], hn: [0, 0, -1], e: [0.3, -1, -0.2], ew: 1 }), Lf: { a: [0.1, 0.08, 0.32], yaw: 0 }, Rf: { a: [-0.1, toe(20), -0.24], pitch: 20, yaw: 0 }, eq: door }))]);
const sit = (pt) => ({ p: [0, 0.15, 0], pr: [0, 0, 0], ch: [pt, 0, 0], hd: [2, 0, 0], ...arms({ w: [0.27, 0.235, 0.2], hd: [0.45, -0.35, 1], hn: [0, 1, 0.3], palm: 1, e: [1, -0.2, -0.6], ew: 1 }), Lf: { a: [-0.1, 0.1, 0.36], yaw: -80, roll: 0, k: [1, 0.12, 0.4] }, Rf: { a: [0.1, 0.09, 0.24], yaw: 80, k: [-1, 0.12, 0.4] }, eq: [{ ...MAT, l: 0.6, w: 0.55 }] });
ex('breathing', 'Slow breathing', -24, 'f', 'abs', [F('Breathe in for 4', sit(-2)), F('Out for 6, shoulders drop', sit(6))]);

const sided = 'dumbbell-row,kettlebell-row,kettlebell-press,single-arm-swing,clean-press,swing-squat-press,turkish-get-up,cross-body-stretch,triceps-stretch,farmers-carry'.split(',');
for (const e of EX) if (sided.includes(e.id)) e.side = 'L';

// reference sheets, not exercises
export const REF = [];
for (const b of ['m', 'f']) for (const [n, c] of [['front', 0], ['three-quarter', -45], ['side', -90], ['back', 180]]) REF.push({ id: `ref-${b}-${n}`, cam: c, body: b, mus: [], scale: 2.05, frames: [{ pose: stand({ ...arms({ c: [0.3, -0.14, 0.03] }) }) }] });
const thing = (id, eq, cam, scale) => REF.push({ id, cam, body: 'm', mus: [], hide: 1, scale, frames: [{ pose: { ...stand(), eq } }] });
thing('eq-kettlebell', [{ t: 'kb', at: [0, 0.25, 0], ax: [1, 0, 0] }], -25, 0.42);
thing('eq-dumbbell', [{ t: 'db', at: [0, 0.056, 0], ax: [1, 0, 0.3] }], -20, 0.42);
thing('eq-band', [{ t: 'loop', k: 0.75 }], -20, 0.5);
thing('eq-bench', [{ t: 'bench', p: [0, 0, 0], yaw: 60 }], 0, 1.45);
thing('eq-mat', [{ t: 'mat', yaw: 60 }], 0, 1.95);
