import { owl as hortense } from '../../cast/big.ts';
import { oval, type Pt } from '../../chalk/hand.ts';
import { C } from '../../chalk/things.ts';
import type { Look } from './index.ts';

export const owl: Look = {
  who: 'hortense',
  draw(pen, w, q, h) {
    const { t, boil, hare, talk } = h, dx = hare.x - q.x, dy = hare.y - 0.6 - q.y, l = Math.hypot(dx, dy) || 1, F = w.room.floor, base = { x: q.x, y: q.y, t, boil, look: [dx / l, dy / l] as Pt, talk };
    if (q.won) { const land = Math.abs(q.y - (F - 1.36)) < 0.25; hortense(pen, { ...base, wing: land ? 0 : 0.9, beat: Math.sin(t * 13), eye: 0.75 + (Math.sin(t * 0.8) > 0.93 ? -0.7 : 0), angry: false, turn: 0 }); return; }
    const mark = q.state === 'mark', true_ = w.me.swim && q.feint <= 0;
    if (mark && q.t > 0.05) { const n = 9, k = Math.min(1, q.t / 0.3); for (let i = 1; i < n; i++) { const u = i / n; if (u > k) break; pen.stroke(q.x + (q.tx - q.x) * u, q.y + (q.ty - q.y) * u, Math.atan2(q.ty - q.y, q.tx - q.x), 0.16, 0.07, C.thorn, 0.9); } const o = oval(q.tx, Math.min(q.ty, F), 0.85 - 0.25 * k, 0.24, 0, 18); pen.line([...o, o[0]], 0.07, C.thorn, 0.95, 2); pen.lift(); }
    if (q.state === 'dive') { const a = Math.atan2(q.ty - q.fy, q.tx - q.fx); for (const o of [-0.45, 0, 0.45]) pen.seg(q.x - Math.cos(a) * 1.2 - Math.sin(a) * o, q.y - Math.sin(a) * 1.2 + Math.cos(a) * o, q.x - Math.cos(a) * 3.4 - Math.sin(a) * o, q.y - Math.sin(a) * 3.4 + Math.cos(a) * o, 0.07, C.white, 0.7); pen.lift(); hortense(pen, { ...base, wing: 0.45, beat: 1, eye: 1, angry: true, turn: Math.max(-1.2, Math.min(1.2, (a - 1.5708) * -1 + (q.tx > q.fx ? 0.6 : -0.6))) }); return; }
    if (q.state === 'stuck') { hortense(pen, { ...base, y: q.y - 0.75 + 0.05 * Math.sin(t * 30), wing: 0.55, beat: 0.8 * Math.sin(t * 27), eye: 0.15, angry: false, turn: 3.05 + 0.10 * Math.sin(t * 21) }); for (let i = 0; i < 9; i++) pen.stroke(q.x + (i - 4) * 0.24, F - 0.05 - 0.12 * Math.sin(i * 0.8), 0.1, 0.18, 0.2, C.white, 1); pen.lift(); return; }
    hortense(pen, { ...base, x: q.x + (mark ? 0.04 * Math.sin(t * 60) : 0), wing: 1, beat: mark ? 1 : q.state === 'skim' ? 0.1 : Math.sin(t * (q.state === 'rise' ? 15 : 8)), eye: mark ? (true_ ? 0.55 : 0.9) : 1, angry: mark || q.hits > 0, turn: q.state === 'skim' ? q.dir * 0.35 : 0 });
  },
};
