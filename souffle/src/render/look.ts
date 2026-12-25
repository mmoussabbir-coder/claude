// A still room to look at the picture without the game: look.html?x=14&y=8&hot=1
import { createRenderer, type GoutteLook } from './index';
import { meltingHall } from './places/melting';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d);
const map = [
  '############################################',
  '############################################',
  '####......................................##',
  '###........................................#',
  '###........................................#',
  '##.........................................#',
  '##.........................................#',
  '##..............===........................#',
  '##.........................................#',
  '##...................................#######',
  '##.......................=====......########',
  '#######.............................########',
  '########..........###..............#########',
  '#########.........####.......I..############',
  '##########~~~~~~~######*****#I##############',
  '##########~~~~~~~###########################',
  '############################################',
  '############################################',
];
const code: Record<string, number> = { '.': 0, '#': 1, '=': 2, I: 3, '%': 4, '|': 5, '-': 6, '~': 7, '*': 8, ':': 9, '/': 11, '\\': 12 };
const cells = Uint8Array.from(map.join(''), (c) => code[c]);
const cv = document.getElementById('c') as HTMLCanvasElement;
const w = num('w', 1280), h = num('h', 720);
cv.width = w; cv.height = h;
const r = createRenderer(cv)!;
r.size(w, h);
r.room(cells, map[0].length, map.length, meltingHall(map[0].length, map.length));
const hot = num('hot', 1), gx = num('gx', 19.4), gy = num('gy', 11.45);
const b = new Float32Array(48);
const set = (i: number, x: number, y: number, z: number, R: number) => b.set([gx + x, gy + y, z, R], i * 4);
let n = 0;
if (hot) { set(n++, 0, 0.12, 0, 0.36); set(n++, -0.22, 0.28, 0, 0.26); set(n++, 0.24, 0.28, 0, 0.27); set(n++, 0.03, -0.2, 0, 0.24); set(n++, 0.06, -0.42, 0, 0.12); }
else { set(n++, 0, 0.06, 0, 0.42); set(n++, 0, -0.12, 0, 0.36); set(n++, 0.0, -0.44, 0, 0.12); }
const who: GoutteLook = { balls: b, count: n, melt: hot ? 0.22 : 0.14, heat: hot, tint: [0.72, 0.93, 0.95], lamp: new Float32Array([gx, gy]), neck: new Float32Array(4), thread: new Float32Array(2), crack: 0, pulse: 0.2, air: new Float32Array([gx - 0.06, gy + 0.18, 0.2, 1, gx + 0.08, gy - 0.06, 0.085, 1, gx + 0.27, gy - 0.05, 0.075, 1, 0, 0, 0, 0]) };
const draw = (t: number) => r.draw(t, { x: num('x', 18), y: num('y', 8.6), zoom: num('zoom', 1) }, who, { fade: 1, veil: [0, 0, 0], exposure: num('ex', 1) }, (f) => {
  f.lamp({ x: gx, y: gy, z: -0.2, colour: hot ? [1, 0.42, 0.12] : [0.6, 0.85, 1], power: hot ? 5 : 1.3, reach: 9, haze: 0.8 });
});
draw(1); draw(1.1);
(window as unknown as { ready: boolean }).ready = true;
if (q.has('run')) { const go = (t: number) => { draw(t / 1000); requestAnimationFrame(go); }; requestAnimationFrame(go); }
