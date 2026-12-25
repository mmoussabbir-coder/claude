// The pen that remembers where it has drawn (renderer/pen.ts): what it says must cover all the ink, or part of a
// picture would never reach the screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const NAMES = ['save', 'restore', 'translate', 'scale', 'rotate', 'transform', 'setTransform', 'resetTransform', 'beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'arc', 'ellipse', 'rect', 'roundRect', 'clip', 'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'drawImage', 'fillText', 'strokeText', 'putImageData', 'getTransform'];
class Fake {
  canvas = { width: 300, height: 150 };
  lineWidth = 1;
  lineJoin = 'miter';
  shadowBlur = 0;
  shadowOffsetX = 0;
  shadowOffsetY = 0;
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  font = '20px serif';
}
const drawn: string[] = [];
for (const n of NAMES) (Fake.prototype as unknown as Record<string, unknown>)[n] = () => void drawn.push(n);
Object.assign(globalThis, { CanvasRenderingContext2D: Fake, document: { createElement: () => ({ getContext: () => new Fake() }) } });
const { Inked, plainColour, SQUARE, reaches, still } = await import('./renderer/pen');

const pen = (): InstanceType<typeof Inked> => {
  const p = new Inked(true);
  p.size(1280, 640);
  return p;
};
const covers = (p: InstanceType<typeof Inked>, x0: number, y0: number, x1: number, y1: number): boolean => p.take().some((b) => b[0] <= x0 && b[1] <= y0 && b[2] >= x1 && b[3] >= y1);

test('pen: a blank sheet has nothing to send, and what was taken is not sent twice', () => {
  const p = pen();
  assert.deepEqual(p.take(), []);
  p.ctx.fillRect(10, 10, 5, 5);
  assert.deepEqual(p.take(), [[0, 0, SQUARE, SQUARE]]);
  assert.deepEqual(p.take(), []);
});

test('pen: follows what moves, grows and turns, and comes back', () => {
  const p = pen();
  p.ctx.save();
  p.ctx.translate(400, 300);
  p.ctx.scale(2, 2);
  p.ctx.rotate(Math.PI / 2);
  p.ctx.fillRect(0, 0, 50, 20);
  assert.ok(covers(p, 360, 300, 400, 400));
  p.ctx.restore();
  p.ctx.fillRect(5, 5, 1, 1);
  assert.ok(covers(p, 5, 5, 6, 6));
});

test('pen: a thick line goes past its path, and nothing goes past a clip', () => {
  const p = pen();
  p.ctx.lineWidth = 60;
  p.ctx.beginPath();
  p.ctx.moveTo(300, 200);
  p.ctx.lineTo(500, 200);
  p.ctx.stroke();
  assert.ok(covers(p, 300, 170, 500, 230));
  p.ctx.save();
  p.ctx.beginPath();
  p.ctx.rect(0, 0, 60, 60);
  p.ctx.clip();
  p.ctx.fillRect(0, 0, 1280, 640);
  assert.deepEqual(p.take(), [[0, 0, SQUARE, SQUARE]]);
  p.ctx.restore();
});

test('pen: a kept picture goes to the card, unless ink is under it', () => {
  const p = pen();
  const shown: number[][][] = [];
  let laid = 0;
  p.show = (_cv, corners) => void shown.push(corners);
  p.before = () => {
    laid++;
    p.take();
  };
  const cv = still({ width: 100, height: 100 } as HTMLCanvasElement);
  p.ctx.translate(200, 100);
  p.ctx.drawImage(cv, 0, 0, 100, 100);
  assert.deepEqual(shown[0], [[200, 100], [300, 100], [300, 200], [200, 200]]);
  assert.deepEqual(p.take(), [], 'the pen has not drawn it');
  // A small one over ink: by the pen, in its turn. A large one: the ink is laid first.
  p.ctx.fillRect(0, 0, 20, 20);
  p.ctx.drawImage(cv, 0, 0, 100, 100);
  assert.equal(shown.length, 1);
  const large = still({ width: 400, height: 400 } as HTMLCanvasElement);
  p.ctx.drawImage(large, 0, 0, 400, 400);
  assert.deepEqual([shown.length, laid], [2, 1]);
  // One that is drawn again each time stays with the pen; so does what is cut by a clip the card does not know.
  p.ctx.drawImage({ width: 50, height: 50 } as HTMLCanvasElement, 500, 300, 50, 50);
  p.ctx.save();
  p.ctx.beginPath();
  p.ctx.arc(600, 300, 40, 0, 7);
  p.ctx.clip();
  p.ctx.drawImage(cv, 560, 260, 100, 100);
  p.ctx.restore();
  assert.equal(shown.length, 2);
});

test('pen: a ready-made path that says how far it goes is followed there, and holds what is drawn inside it', () => {
  const p = pen();
  const long = {} as Path2D;
  reaches(long, 700, 300, 400, 10);
  p.ctx.stroke(long);
  assert.ok(covers(p, 700, 300, 1100, 310));
  // Two pieces far apart: what is between them is not sent.
  const two = {} as Path2D;
  reaches(two, 10, 10, 20, 20);
  reaches(two, 1200, 600, 20, 20);
  p.ctx.fill(two);
  assert.equal(p.take().length, 2);
  p.ctx.save();
  p.ctx.clip(long);
  p.ctx.fillRect(0, 0, 1280, 640);
  p.ctx.restore();
  const kept = p.take();
  assert.ok(kept.every((b) => b[0] >= 640 && b[1] >= 256 && b[3] <= 320), JSON.stringify(kept));
});

test('pen: a large circle is sent along its line, not with all that is inside it', () => {
  const p = pen();
  p.ctx.lineWidth = 6;
  p.ctx.beginPath();
  p.ctx.arc(640, 320, 300, 0, Math.PI * 2);
  p.ctx.stroke();
  const boxes = p.take();
  const area = boxes.reduce((n, b) => n + (b[2] - b[0]) * (b[3] - b[1]), 0);
  assert.ok(area < 640 * 640 * 0.75, `${area} pixels`);
  for (let i = 0; i < 720; i++) for (const r of [297, 303]) {
    const x = 640 + Math.cos((i * Math.PI) / 360) * r;
    const y = 320 + Math.sin((i * Math.PI) / 360) * r;
    assert.ok(boxes.some((b) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]), `${i}: ${x}, ${y}`);
  }
});

test('pen: a circle with a line joined to it is no circle any more', () => {
  const p = pen();
  p.ctx.beginPath();
  p.ctx.moveTo(100, 100);
  p.ctx.arc(640, 320, 300, 0, Math.PI * 2);
  p.ctx.stroke();
  assert.ok(covers(p, 100, 100, 640, 320));
});

test('pen: a large box of one colour is laid by the card, after what is under it; not inside a cut the card does not know', () => {
  const p = pen();
  const laid: unknown[] = [];
  p.before = () => void laid.push(p.take().length);
  p.flat = (corners, colour) => void laid.push([corners[2], colour]);
  const c = p.ctx as unknown as { fillStyle: string; globalAlpha: number };
  c.fillStyle = 'rgba(255, 0, 0, 0.5)';
  p.ctx.fillRect(10, 10, 20, 20);
  assert.equal(laid.length, 0);
  p.ctx.fillRect(0, 0, 1280, 640);
  assert.deepEqual(laid, [1, [[1280, 640], [1, 0, 0, 0.5]]]);
  p.ctx.beginPath();
  p.ctx.rect(0, 0, 900, 600);
  p.ctx.clip();
  p.ctx.fillRect(0, 0, 1280, 640);
  assert.equal(laid.length, 2);
});

test('pen: the colours it can tell', () => {
  assert.deepEqual(plainColour('#ff0000'), [1, 0, 0, 1]);
  assert.deepEqual(plainColour('rgba(0, 0, 255, 0.25)'), [0, 0, 1, 0.25]);
  assert.equal(plainColour({}), null);
  assert.equal(plainColour('color(srgb 1 0 0)'), null);
});
