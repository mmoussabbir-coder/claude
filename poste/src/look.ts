// One picture of the game, to judge the direction by.
import { createRenderer, type View } from './render/index';
import { rng, type V3 } from './render/mesh';
import { hare, type Pose } from './set/hare';
import { burst, DUSK, valley } from './set/valley';

const q = new URLSearchParams(location.search), n = (k: string, d: number) => Number(q.get(k) ?? d);
const canvas = document.createElement('canvas'); document.body.append(canvas);
const picture = createRenderer(canvas); picture.size(Math.round(innerWidth * devicePixelRatio), Math.round(innerHeight * devicePixelRatio));
const { mesh, lamps } = valley(); picture.set(mesh); console.log('set', mesh.n);
const view: View = { x: n('x', 1.0), y: n('y', -1.2), w: n('w', 25), sharp: n('sharp', 5.5), open: n('open', 0.028), lift: n('lift', 2.2), far: n('far', 0.34) };
const px = n('px', 0.1), py = n('py', -1.3);
const tail = (a: number, b: number, len: number): V3[] => Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [px + 0.30 - len * t * Math.cos(a), py - 0.56 + len * t * Math.sin(a) + 0.16 * Math.sin(t * 6 + b) * (0.3 + t), -0.22 + 0.12 * Math.sin(t * 4 + b)]; });
const leap: Pose = { x: px, y: py, face: 1, lean: 0.62, head: -0.42, look: 0.45, ears: [0.74, 0.92], feet: [[-0.62, 0.98, 0], [-0.80, 0.72, 0]], hands: [[0.62, 0.10, 0], [0.70, -0.20, 0]], stretch: 1.10, blink: 0, scarf: [tail(0.14, 0, 2.8), tail(0.32, 1.4, 2.3)], bag: 0.35 };
const gy = n('gy', 2.0), stand: Pose = { x: px, y: gy, face: 1, lean: 0.04, head: 0.02, look: 0.9, ears: [0.05, 0.30], feet: [[0.06, 1.0, 0], [-0.02, 1.0, 0]], hands: [[0.16, 0.16, 0], [0.20, 0.10, 0]], stretch: 1, blink: 0, scarf: [Array.from({ length: 6 }, (_, i) => [px - 0.20 - i * 0.17 * (i / 5), gy - 0.52 + i * 0.18, -0.40] as V3), Array.from({ length: 5 }, (_, i) => [px - 0.30 - i * 0.19, gy - 0.52 + i * 0.15, -0.1] as V3)], bag: 0 };
picture.moving.n = 0; hare(picture.moving, q.get('pose') === 'stand' ? stand : leap);
if (q.get('pose') !== 'stand') burst(picture.moving, -4.2, 2.9, [px - 0.8, py + 0.9, 0], 5);
const r = rng(9), air = new Float32Array(420 * 8);
for (let i = 0; i < 420; i++) { const z = i < 34 ? -14 + r() * 8 : -5 + r() * 40, k = (26 + z) / 26; let fx = view.x + (r() - 0.5) * view.w * 1.1 * k, fy = view.y + (r() - 0.5) * view.w * 0.62 * k; if (z < 0.5 && Math.hypot((fx - view.x) / k + view.x - px, (fy - view.y) / k + view.y - py) < 1.7) fy -= 5; air.set([fx, fy, z, 0.028 + r() * 0.045, 1.05, 0.95, 1.0, 0.85], i * 8); }
picture.draw(1, view, DUSK, lamps, air, -0.4);
Object.assign(window, { ready: true });
