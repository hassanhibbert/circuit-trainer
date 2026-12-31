import { solve, rot, app, V } from './rig.js';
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
const sideL = (o = {}) => stand({ p: [0.3, 0.56, -0.17], pr: [30, 0, 0], ch: [8, 0, 0], hd: [-22, 0, 0], ...arms(GUARD), Lf: { a: [0.44, 0.08, 0], yaw: 14 }, Rf: { a: [-0.44, 0.08, 0], yaw: -8 }, ...o });

const march = (h, sideArms) => {
  const z = h > 0.9 ? 0.24 : 0.25;
  return stand({ Lf: { a: [0.1, h - 0.4, z], yaw: 0, pitch: 8 }, L: sideArms ?? { c: [0.2, 0.05, -0.16], e: [0.4, 0, -1] }, R: { c: [-0.17, 0.26, 0.26], e: [-0.4, -1, -0.2] } });
};
const F = (cue, pose, x = {}) => ({ cue, pose, ...x });
const ex = (id, name, cam, body, mus, frames, x = {}) => EX.push({ id, name, cam, body, mus: mus.split(' '), frames, ...x });
export const EX = [];

/* standing, no equipment */
const bw = { c: [0.13, 0.33, 0.47], e: [1, -0.5, 0] , palm: 1 };
const bwDown = { c: [0.13, 0.42, 0.44], e: [1, -0.5, 0], palm: 1 };
ex('squat', 'Bodyweight squat', -48, 'f', 'quads glutes', [
  F('Stand tall, feet shoulder width', stand({ ...WIDE, ...arms(HANG) }), { trail: ['P'], off: { P: [-130, 0] } }),
  F('Sit back, chest up', squat(arms(bwDown)), { trail: ['P'], off: { P: [-130, 0] } }),
]);
ex('march', 'March in place', -52, 'm', 'hips quads', [F('Lift one knee to hip height', march(1.0)), F('Switch, swing your arms', swap(march(1.0)))]);
ex('high-knees', 'High knees', -58, 'f', 'hips quads calves', [
  F('Drive the knee up fast', { ...march(1.13), p: [0, 1.03, 0], Rf: { a: [-0.1, toe(35), 0], pitch: 35, yaw: 0 }, Lf: { a: [0.1, 0.8, 0.2], yaw: 0, pitch: 20 } }),
  F('Switch, stay on your toes', swap({ ...march(1.13), p: [0, 1.03, 0], Rf: { a: [-0.1, toe(35), 0], pitch: 35, yaw: 0 }, Lf: { a: [0.1, 0.8, 0.2], yaw: 0, pitch: 20 } }))]);
const bk = stand({ pr: [4, 0, 0], p: [0, 0.975, 0], Rf: { a: [-0.1, toe(22), 0], pitch: 22, yaw: 0 }, Lf: { a: [0.1, 0.83, -0.27], pitch: 120, yaw: 0, k: [0, -0.4, 1] }, L: { c: [0.2, 0.06, -0.14], e: [0.4, 0, -1] }, R: { c: [-0.17, 0.26, 0.26], e: [-0.4, -1, -0.2] } });
ex('butt-kicks', 'Butt kicks', -78, 'm', 'hamstrings calves', [F('Heel to glute', bk, {}), F('Switch, light on your feet', swap(bk))]);
ex('jumping-jack', 'Jumping jack', -12, 'f', 'shoulders calves hips', [
  F('Feet together, arms down', stand(legs({ a: [0.075, 0.08, 0], yaw: 6 })), { trail: ['L', 'R'] }),
  F('Jump wide, arms overhead', stand({ p: [0, 0.93, 0], ...arms({ c: [0.2, 0.9, 0.02], e: [1, 0, 0] }), ...legs({ a: [0.38, toe(28), 0], yaw: 20, pitch: 28 }) }), { trail: ['L', 'R'] })]);
const circ = (c) => stand(arms({ c, e: [0, -0.4, -1], palm: 1, hn: [0, 1, 0] }));
ex('arm-circles', 'Arm circles', -24, 'm', 'shoulders', [
  F('Arms out, palms down', circ([0.71, 0.34, 0.02]), {}), F('Circle up and forward', circ([0.67, 0.55, 0.12])), F('Down and back, stay tall', circ([0.68, 0.17, 0.02]))]);
const hipc = (x, z, r, pt) => stand({ p: [x, 0.93, z], pr: [pt, 0, r], ch: [-pt, 0, -r], ...arms(HIPS), ...WIDE });
ex('hip-circles', 'Hip circles', -14, 'f', 'hips obliques', [F('Hands on hips, push right', hipc(-0.11, 0, 10, 0)), F('Circle forward', hipc(0, 0.09, 0, -14)), F('Round to the left', hipc(0.11, 0, -10, 0))]);
const khug = stand({ Lf: { a: [0.1, 0.72, 0.2], yaw: 0, pitch: 15 }, L: { w: [0.15, 1.02, 0.33], hd: [-0.7, -0.2, -0.3], e: [1, -0.6, -0.3], ew: 1 }, R: { w: [0.03, 0.98, 0.35], hd: [0.7, -0.2, -0.2], e: [-1, -0.6, -0.2], ew: 1 } });
ex('knee-hugs', 'Knee hug', -58, 'm', 'glutes hips', [F('Pull one knee to your chest', khug), F('Stand tall, then switch', stand()), F('Other knee', swap(khug))]);
const tw = (y) => stand({ ch: [0, y, 0], hd: [0, -y * 0.3, 0], ...WIDE, ...arms({ c: [0.06, 0.3, 0.26], e: [1, 0, 0.2], hd: [-1, 0, 0] }) });
ex('torso-twist', 'Torso twist', -10, 'f', 'obliques', [F('Turn right from the waist', tw(-42)), F('Turn left, hips stay still', tw(42))]);
const sk = stand({ p: [0.32, 0.66, -0.05], pr: [30, -10, -6], ch: [12, -14, 0], hd: [-24, 14, 0], Lf: { a: [0.36, 0.08, 0.02], yaw: 6 }, Rf: { a: [0.02, 0.24, -0.5], pitch: 50, yaw: 10, k: [-0.4, -0.5, 1] }, L: { c: [0.32, 0.02, -0.12], e: [0.6, 0, -1] }, R: { c: [0.02, 0.06, 0.34], e: [-1, -0.5, 0.3] } });
ex('skater', 'Skater jump', -14, 'm', 'glutes quads', [F('Leap sideways, land on one leg', sk, { trail: ['P'] }), F('Back leg sweeps behind', swap(sk), { trail: ['P'] })]);
ex('side-lunge', 'Side lunge', -10, 'f', 'quads glutes hips', [F('Feet wide, stand tall', stand({ p: [0, 0.86, 0], ...arms(GUARD), Lf: { a: [0.44, 0.08, 0], yaw: 14 }, Rf: { a: [-0.44, 0.08, 0], yaw: -14 } }), { trail: ['P'] }), F('Sit into one hip, other leg straight', sideL(), { trail: ['P'] })]);
ex('hip-hinge', 'Hip hinge', -82, 'm', 'hamstrings glutes', [F('Soft knees, hands on hips', stand(arms(HIPS))), F('Push hips back, flat back', hinge(arms({ ...HIPS })), {})]);
const lsw = (z, y, pt) => stand({ L: HIPS, R: { w: [-0.6, 1.15, 0.1], palm: 1, hd: [-1, 0, 0], hn: [0, 0, 1], e: [0, -1, 0], ew: 1 }, Lf: { a: [0.11, y, z], pitch: pt, yaw: 0 }, eq: [{ t: 'box', p: [-0.8, 0.95, 0.05], h: [0.03, 0.95, 0.4] }] });
ex('leg-swing', 'Leg swing', 62, 'm', 'hips hamstrings', [F('Hold a wall, swing forward', lsw(0.56, 0.29, -30), { trail: ['Lf'] }), F('Swing back, stay tall', lsw(-0.46, 0.22, 50), { trail: ['Lf'] })]);
const rl = (a) => lungeBack(arms(a));
ex('reverse-lunge', 'Reverse lunge', -66, 'f', 'quads glutes', [F('Stand tall', stand(arms(HIPS)), { trail: ['Rf'] }), F('Step back, drop the back knee', rl(HIPS), { trail: ['Rf'] })]);
const split = stand({ p: [0, 0.8, -0.13], Lf: { a: [0.1, 0.08, 0.28], yaw: 0 }, Rf: { a: [-0.1, toe(52), -0.56], pitch: 52, yaw: 0 }, ...arms(HIPS) });
ex('stationary-lunge', 'Stationary lunge', -66, 'm', 'quads glutes', [F('Split stance, back heel up', split, { trail: ['P'], off: { P: [-120, 0] } }), F('Drop straight down', rl(HIPS), { trail: ['P'], off: { P: [-120, 0] } })]);

/* floor */
const low = plank(9.5, { ...palms(PZ, 0.27) });
low.L.e = [0.7, 0.4, -1]; low.R.e = [-0.7, 0.4, -1];
const mz = (o) => ({ ...o, eq: [MAT, ...(o.eq ?? [])] });
ex('push-up', 'Push-up', -66, 'm', 'chest triceps shoulders', [F('Straight line, hands under shoulders', mz(high()), { trail: ['H'], off: { H: [70, -10] } }), F('Lower until elbows hit 90°', mz(low), { trail: ['H'], off: { H: [70, -10] } })]);
const fore = plank(12.5, arms({ w: [0.17, 0.045, shoulderZ(12.5) + 0.23], hd: [-0.2, 0, 1], e: [0.1, -0.6, -1], ew: 1 }));
ex('plank', 'Plank hold', -66, 'f', 'abs shoulders', [F('Elbows under shoulders', mz(fore)), F('Squeeze glutes, breathe', mz({ ...fore, hd: [-8, 0, 0] }))].slice(0, 1));
const mc = high({ Lf: { a: [0.09, 0.2, 0.14], pitch: 70, yaw: 0, k: [0.2, -0.6, 1] }, p: [0, 0.475, 0.1] });
ex('mountain-climber', 'Mountain climber', -70, 'm', 'abs hips shoulders', [F('Drive one knee to your chest', mz(mc)), F('Switch fast, hips low', mz(swap(mc)))]);
ex('plank-jack', 'Plank jack', -48, 'f', 'abs shoulders hips', [F('High plank, feet together', mz(high({ hd: [-20, 0, 0] })), { trail: ['Lf', 'Rf'] }), F('Hop feet wide, hips level', mz(high({ hd: [-20, 0, 0], ...legs({ a: [0.32, toe(76), -0.69], pitch: 76, yaw: 0, k: [0, -1, 0.3] }) })), { trail: ['Lf', 'Rf'] })]);
const brDown = supine({ p: [0, 0.135, 0], ...legs({ a: [0.12, 0.08, 0.46], yaw: 0, k: [0, 1, 0.1] }) });
const brUp = supine({ p: [0, 0.4, 0.04], pr: [-112, 0, 0], ch: [-6, 0, 0], hd: [30, 0, 0], ...legs({ a: [0.12, 0.08, 0.46], yaw: 0, k: [0, 1, 0.1] }) });
ex('glute-bridge', 'Glute bridge', -74, 'f', 'glutes hamstrings', [F('Heels close, back flat', mz(brDown), { trail: ['P'] }), F('Drive hips up and squeeze', mz(brUp), { trail: ['P'] })]);
const bic = supine({ p: [0, 0.135, 0], pr: [-88, 0, 0], ch: [40, 24, 0], hd: [14, 0, 0], ...arms({ c: [0.15, 0.55, 0.03], e: [1, 0.2, 0.1], hd: [-0.7, 0.3, -0.5] }), Rf: { a: [-0.1, 0.5, 0.36], yaw: 0, pitch: 10, k: [0, 1, -0.7] }, Lf: { a: [0.11, 0.3, 0.84], yaw: 0, pitch: 0, k: [0, 1, 0] } });
ex('bicycle', 'Bicycle crunch', -70, 'm', 'abs obliques', [F('Elbow to opposite knee', mz(bic)), F('Switch, keep shoulders off the floor', mz(swap(bic)))]);
const db0 = supine({ ...arms({ w: [0.17, 0.69, -0.44], hd: [0, 1, 0.1], palm: 1, e: [1, 0, 0], ew: 1 }), ...legs({ a: [0.1, 0.56, 0.36], yaw: 0, pitch: -5, k: [0, 1, -0.4] }) });
const db1 = { ...db0, R: { w: [-0.2, 0.24, -0.95], hd: [0, 0.1, -1], palm: 1, e: [-1, 0, 0], ew: 1 }, Lf: { a: [0.1, 0.2, 0.86], yaw: 0, pitch: -40, k: [0, 1, 0] } };
ex('dead-bug', 'Dead bug', -76, 'f', 'abs', [F('Arms up, knees over hips', mz(db0), { trail: ['R', 'Lf'] }), F('Reach opposite arm and leg', mz(db1), { trail: ['R', 'Lf'] })]);
const brp0 = squat({ p: [0, 0.4, -0.1], pr: [64, 0, 0], ch: [16, 0, 0], hd: [-40, 0, 0], ...legs({ a: [0.15, 0.12, 0], pitch: 22, yaw: 12 }), ...arms({ w: [0.2, 0.03, 0.5], palm: 1, hd: [0, 0, 1], hn: [0, 1, 0], e: [0.6, 0.2, -1], ew: 1 }) });
const shift = (p, z) => ({ ...p, p: V.add(p.p, [0, 0, z]), ...Object.fromEntries(['L', 'R'].map((k) => [k, p[k].w ? { ...p[k], w: V.add(p[k].w, [0, 0, z]) } : p[k]])), ...Object.fromEntries(['Lf', 'Rf'].map((k) => [k, { ...p[k], a: V.add(p[k].a, [0, 0, z]) }])) });
ex('burpee', 'Burpee', -68, 'm', 'chest quads shoulders', [F('Squat, hands on the floor', brp0), F('Jump back to a plank', shift(high(), 0.0)), F('Hop in and jump up', stand({ p: [0, 1.13, 0], ...arms({ c: [0.17, 0.9, 0.03], palm: 1 }), ...legs({ a: [0.1, 0.27, -0.04], pitch: 55, yaw: 0 }) }))]);
const iw0 = stand({ p: [0, 0.93, -0.1], pr: [100, 0, 0], ch: [40, 0, 0], hd: [10, 0, 0], ...arms({ w: [0.18, 0.05, 0.2], palm: 1, hd: [0, -0.4, 1], hn: [0, 1, 0.3], e: [0.5, 0, -1], ew: 1 }) });
const pike = { ...high(), p: [0, 0.865, 0], pr: [131, 0, 0], ch: [6, 0, 0], hd: [10, 0, 0], ...palms(0.42), ...legs({ a: [0.09, 0.12, -0.4], pitch: 30, yaw: 0 }) };
ex('inchworm', 'Inchworm to plank', -76, 'f', 'hamstrings shoulders abs', [F('Fold, hands to the floor', shift(iw0, -0.4)), F('Walk your hands out', pike), F('Plank, then walk back', shift(high(), 0.32))]);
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
const bwk = (l, r, x) => squat({ p: [x, 0.76, -0.16], pr: [24, 0, 0], ch: [4, 0, 0], hd: [-20, 0, 0], ...arms(GUARD), Lf: { a: [l, 0.08, 0], yaw: 6 }, Rf: { a: [r, 0.08, 0], yaw: -6 }, eq: [{ t: 'loop', k: 0.3 }] });
ex('band-walk', 'Lateral band walk', -10, 'm', 'glutes hips', [F('Band above ankles, sit back', bwk(0.08, -0.22, -0.07), { trail: ['Lf'], off: { Lf: [0, -30] } }), F('Step wide, keep tension', bwk(0.4, -0.22, 0.09)), F('Follow slowly, toes forward', bwk(0.4, 0.1, 0.25))]);

/* kettlebell */
ex('goblet-squat', 'Goblet squat', -46, 'm', 'quads glutes', [F('Hold the bell at your chest', stand({ ...WIDE, ...arms(goblet), eq: [GOB] }), { trail: ['P'], off: { P: [-130, 0] } }), F('Sit between your knees', squat({ p: [0, 0.47, -0.13], pr: [20, 0, 0], ch: [4, 0, 0], hd: [-14, 0, 0], ...arms(goblet), ...legs({ a: [0.2, 0.08, 0], yaw: 26 }), eq: [GOB] }), { trail: ['P'], off: { P: [-130, 0] } })]);
const swBack = hinge({ p: [0, 0.78, -0.2], pr: [62, 0, 0], ch: [4, 0, 0], hd: [-30, 0, 0], ...WIDE, ...arms({ w: [0.03, 0.66, -0.12], hd: [-0.1, -0.5, -1], e: [1, 0, 0], ew: 1 }), eq: [kb('both', [0, -0.35, -1], X)] });
const swUp = stand({ ...WIDE, ...arms({ w: [0.03, 1.3, 0.52], hd: [-0.1, 0, 1], e: [1, -0.5, 0], ew: 1 }), eq: [kb('both', [0, -0.12, 1], X)] });
const swMid = stand({ p: [0, 0.9, -0.08], pr: [26, 0, 0], ch: [2, 0, 0], hd: [-14, 0, 0], ...WIDE, ...arms({ w: [0.03, 0.86, 0.42], hd: [-0.1, -0.6, 0.8], e: [1, -0.3, 0], ew: 1 }), eq: [kb('both', [0, -0.75, 0.65], X)] });
ex('two-hand-swing', 'Two-hand swing', -72, 'm', 'glutes hamstrings lowback', [F('Hike the bell between your legs', swBack, { trail: ['L'], off: { L: [40, 40] }, to: 2 }), F('Snap your hips forward', swMid), F('Bell floats to chest height', swUp)]);
const one = (p, side, out) => { const q = { ...p, [side === 'L' ? 'R' : 'L']: out }; return { ...q, eq: [kb(side, p.eq[0].dn, X)] }; };
ex('single-arm-swing', 'Single-arm swing', -66, 'f', 'glutes hamstrings lowback', [F('Hinge, bell between your legs', one(swBack, 'L', { w: [-0.42, 0.75, -0.1], e: [-0.3, 0, -1], ew: 1 }), { trail: ['L'], off: { L: [40, 40] }, to: 2 }), F('Snap your hips forward', one(swMid, 'L', { w: [-0.42, 0.85, 0.05], e: [-0.4, 0, -1], ew: 1 })), F('Bell to chest, shoulders square', one(swUp, 'L', { w: [-0.42, 0.98, 0.12], e: [-0.5, 0, -1], ew: 1 }))]);
const krow = (c) => stand({ p: [0, 0.72, -0.2], pr: [66, 0, 0], ch: [4, 0, 0], hd: [-24, 0, 0], Rf: { a: [-0.12, 0.08, 0.3], yaw: 0 }, Lf: { a: [0.13, toe(28), -0.62], pitch: 28, yaw: 4 }, R: { w: [-0.12, 0.62, 0.07], palm: 1, hd: [0.1, -0.35, 1], hn: [0, 1, 0.3], e: [-1, 0.2, -0.3], ew: 1 }, L: c, eq: [kb('L', [0, -1, 0], [0, 0, 1])] });
ex('kettlebell-row', 'Single-arm kettlebell row', 64, 'f', 'back biceps', [F('Split stance, hand on your thigh', krow({ w: [0.22, 0.37, 0.2], hd: [0, -1, 0], e: [0.2, 0, -1], ew: 1 }), { trail: ['L'], off: { L: [-70, 0] } }), F('Pull elbow to your hip', krow({ w: [0.22, 0.66, 0.05], hd: [0, -1, 0], e: [0.15, 1, -0.8], ew: 1 }), { trail: ['L'], off: { L: [-90, 0] } })]);
const krack = { c: [0.15, 0.36, 0.14], e: [0.3, -1, 0.1], hd: [-0.25, 1, 0] };
const kover = { c: [0.19, 0.9, 0.0], e: [1, -0.2, 0.3], hd: [0, 1, 0] };
const SIDE_R = { c: [-0.3, -0.14, 0.02], e: [-0.4, 0, -1] };
const RK = kb('L', [0.75, -0.75, 0.1], [0.3, 0.2, 1]), OV = kb('L', [0.5, -0.6, -0.55], [1, 0.4, 0.2]);
ex('kettlebell-press', 'Single-arm overhead press', -22, 'm', 'shoulders triceps', [F('Bell racked at your shoulder', stand({ L: krack, R: SIDE_R, eq: [RK] }), { trail: ['L'], off: { L: [90, 0] } }), F('Press up, biceps by your ear', stand({ L: kover, R: SIDE_R, eq: [OV] }), { trail: ['L'], off: { L: [90, 0] } })]);
const cl0 = one(swBack, 'L', { w: [-0.42, 0.75, -0.1], e: [-0.3, 0, -1], ew: 1 });
ex('clean-press', 'Single-arm clean + press', -48, 'f', 'glutes shoulders triceps', [F('Hinge, bell between your legs', cl0, { trail: ['L'], off: { L: [50, 20] } }), F('Clean it to your shoulder', stand({ ...WIDE, L: krack, R: SIDE_R, eq: [RK] }), { trail: ['L'], off: { L: [90, 0] } }), F('Press overhead', stand({ ...WIDE, L: kover, R: SIDE_R, eq: [OV] }))]);
ex('swing-squat-press', 'Swing, squat, press complex', -48, 'm', 'glutes quads shoulders', [F('Swing to chest height', one(swUp, 'L', { w: [-0.42, 0.98, 0.12], e: [-0.5, 0, -1], ew: 1 })), F('Squat with the bell racked', squat({ p: [0, 0.5, -0.15], pr: [22, 0, 0], hd: [-16, 0, 0], L: krack, R: { c: [-0.4, 0.2, 0.35], e: [-0.5, -1, 0] }, eq: [RK] })), F('Stand and press', stand({ ...WIDE, L: kover, R: SIDE_R, eq: [OV] }))]);
ex('goblet-lunge', 'Goblet reverse lunge', -62, 'm', 'quads glutes', [F('Bell at your chest', stand({ ...arms(goblet), eq: [GOB] }), { trail: ['Rf'] }), F('Step back, knee toward the floor', lungeBack({ ...arms(goblet), eq: [GOB] }), { trail: ['Rf'] })]);
ex('goblet-thruster', 'Goblet thruster', -42, 'f', 'quads glutes shoulders', [F('Squat, bell at your chest', squat({ p: [0, 0.47, -0.13], pr: [20, 0, 0], hd: [-14, 0, 0], ...arms(goblet), eq: [GOB] }), { trail: ['L'], off: { L: [90, 0] } }), F('Drive up and press', stand({ ...WIDE, ...arms({ c: [0.06, 0.88, 0.05], e: [1, -0.2, 0.4], hd: [-0.3, 1, 0] }), eq: [GOB] }), { trail: ['L'], off: { L: [90, 0] } })]);
ex('kettlebell-deadlift', 'Kettlebell deadlift', -46, 'm', 'glutes hamstrings lowback', [F('Bell between your feet, flat back', stand({ p: [0, 0.6, -0.27], pr: [54, 0, 0], ch: [6, 0, 0], hd: [-28, 0, 0], ...WIDE, ...grip(0.05, 0.31), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } }), F('Stand tall, squeeze glutes', stand({ ...WIDE, ...grip(0.17, 0.89), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } })]);
ex('kettlebell-rdl', 'Kettlebell Romanian deadlift', -78, 'f', 'hamstrings glutes', [F('Bell at your thighs, soft knees', stand({ ...grip(0.17, 0.89), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } }), F('Hips back until you feel a stretch', hinge({ ...grip(0.24, 0.5), eq: [kb('both', [0, -1, 0], X)] }), { trail: ['L'], off: { L: [80, 0] } })]);
const carry = (o) => stand({ L: { c: [0.27, -0.17, 0.02] }, R: { c: [-0.3, -0.12, 0.02], e: [-0.4, 0, -1] }, eq: [kb('L', [0, -1, 0], [0, 0, 1])], ...o });
ex('farmers-carry', "Farmer's carry", -46, 'm', 'obliques shoulders back', [F('Bell at your side, stand tall', carry({ Lf: { a: [0.1, 0.09, 0.24], yaw: 0, pitch: -12 }, Rf: { a: [-0.1, toe(38), -0.3], yaw: 0, pitch: 38 }, p: [0, 0.915, 0] })), F("Short steps, don't lean", carry({ Rf: { a: [-0.1, 0.09, 0.24], yaw: 0, pitch: -12 }, Lf: { a: [0.1, toe(38), -0.3], yaw: 0, pitch: 38 }, p: [0, 0.915, 0] }))]);
const sm = { Rf: { a: [-0.1, 0.6, 0.25], yaw: 0, pitch: 8 } };
ex('suitcase-march', 'Suitcase march', -30, 'f', 'obliques hips', [F('Bell in one hand, lift a knee', carry(sm)), F("Switch legs, don't tip", carry({ Lf: { a: [0.1, 0.6, 0.25], yaw: 0, pitch: 8 }, L: { c: [0.33, -0.15, -0.02] } }))]);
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
ex('hamstring-stretch', 'Hamstring stretch', -78, 'f', 'hamstrings', [F('One heel out, toes up, hinge forward', stand({ p: [0, 0.8, -0.2], pr: [50, 0, 0], ch: [8, 0, 0], hd: [-20, 0, 0], Lf: { a: [0.1, 0.09, 0.32], pitch: -38, yaw: 0, k: [0, 1, 0.3] }, Rf: { a: [-0.12, 0.08, -0.1], yaw: -8 }, L: { w: [0.1, 0.67, 0.01], palm: 1, hd: [0, -0.7, 0.6], hn: [0, 0.6, 0.7], e: [1, 0, -1], ew: 1 }, R: { w: [-0.12, 0.7, 0.02], palm: 1, hd: [0, -0.6, 0.6], hn: [0, 0.7, 0.6], e: [-1, 0, -1], ew: 1 } }))]);
ex('hip-flexor-stretch', 'Hip flexor stretch', -74, 'm', 'hips quads', [F('Half kneel, stand tall', mz(kneel())), F('Tuck and shift forward', mz(kneel({ p: [0, 0.49, 0.14], pr: [-4, 0, 0], ch: [-4, 0, 0] })))]);
ex('glute-stretch', 'Glute stretch', -62, 'f', 'glutes', [F('Ankle over knee, pull the thigh in', mz(supine({ ch: [26, 0, 0], hd: [10, 0, 0], Rf: { a: [-0.1, 0.44, 0.34], yaw: 0, pitch: -5, k: [0, 1, -0.6] }, Lf: { a: [-0.07, 0.6, 0.18], yaw: -60, pitch: 0, k: [1, 0.35, 0.3] }, R: { w: [-0.2, 0.42, 0.02], hd: [0.6, 0.1, 0.6], e: [-1, 0, -0.2], ew: 1 }, L: { w: [0.03, 0.42, 0.04], hd: [-0.6, 0.1, 0.6], e: [1, 0, -0.2], ew: 1 } })))]);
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
