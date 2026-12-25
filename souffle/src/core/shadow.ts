// Irène's shadow on the wall: the only way one ever sees her. A few outlines, thrown by the furnace, turned toward the glass (to the right).
// Drawn once per pose into a small picture whose alpha is the shadow; the renderer blurs it and lays it on the bricks.

export type Pose = 'blow' | 'listen' | 'lay' | 'go';
const W = 256, H = 256;
type C = CanvasRenderingContext2D;

/** A limb: two bones with a thickness that changes, round joints, heavy cloth. */
function limb(c: C, pts: [number, number, number][]): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, ar] = pts[i], [bx, by, br] = pts[i + 1], a = Math.atan2(by - ay, bx - ax), s = Math.sin(a), k = Math.cos(a);
    c.beginPath(); c.moveTo(ax + s * ar, ay - k * ar); c.lineTo(bx + s * br, by - k * br); c.lineTo(bx - s * br, by + k * br); c.lineTo(ax - s * ar, ay + k * ar); c.closePath(); c.fill();
    c.beginPath(); c.arc(ax, ay, ar, 0, 7); c.arc(bx, by, br, 0, 7); c.fill();
  }
}

/** Coat to the knee, open at the back, hood up: no face, only the edge of the hood. `lean` moves the shoulders and the head forward. */
function person(c: C, lean: number, arms: [number, number, number][][], stride: number, hoodDown: number): void {
  const hipX = 118, hipY = 150, sx = hipX + 6 + lean * 26, sy = 84 + Math.abs(lean) * 5;
  // boots and legs
  limb(c, [[hipX + 6, 168, 13], [hipX + 8 + stride * 0.5, 205, 10], [hipX + 6 + stride, 243, 8]]);
  limb(c, [[hipX - 6, 168, 13], [hipX - 8 - stride * 0.25, 207, 10], [hipX - 12 - stride, 243, 8]]);
  for (const f of [hipX + 6 + stride, hipX - 12 - stride]) { c.beginPath(); c.ellipse(f + 6, 246, 15, 7, 0, 0, 7); c.fill(); }
  // coat
  c.beginPath();
  c.moveTo(sx - 20, sy - 2);
  c.bezierCurveTo(sx - 34, sy + 18, hipX - 27, hipY - 28, hipX - 25, hipY);
  c.bezierCurveTo(hipX - 30, hipY + 22, hipX - 33 - stride * 0.5, hipY + 44, hipX - 35 - stride * 0.55, hipY + 56);
  c.bezierCurveTo(hipX - 12, hipY + 63, hipX + 12, hipY + 61, hipX + 29 + stride * 0.35, hipY + 54);
  c.bezierCurveTo(hipX + 25, hipY + 30, hipX + 26, hipY + 10, hipX + 23, hipY - 4);
  c.bezierCurveTo(hipX + 29, hipY - 30, sx + 30, sy + 26, sx + 17, sy + 1);
  c.closePath(); c.fill();
  // hood: a round back, a soft point, an opening that hangs a little forward
  const hx = sx + 6 + lean * 11, hy = sy - 19 + hoodDown;
  c.beginPath();
  c.moveTo(sx - 21, sy + 6);
  c.bezierCurveTo(sx - 20, sy - 6, hx - 25, hy + 6, hx - 21, hy - 12);
  c.bezierCurveTo(hx - 17, hy - 24, hx - 2, hy - 25, hx + 8, hy - 20);
  c.bezierCurveTo(hx + 17, hy - 15, hx + 20, hy - 5, hx + 17, hy + 5);
  c.bezierCurveTo(hx + 14, hy + 12, hx + 8, hy + 14, hx + 7, hy + 19);
  c.bezierCurveTo(hx + 8, hy + 23, sx + 17, sy, sx + 18, sy + 7);
  c.closePath(); c.fill();
  for (const a of arms) limb(c, a);
}

const POSES: Record<Pose, (c: C, lean: number) => void> = {
  blow: (c, k) => {
    const s = 124 + 26 * k;
    person(c, k + 0.1, [[[s + 2, 96, 12], [s + 22, 122, 9.5], [s + 46, 88, 6.5]], [[s - 4, 98, 12], [s + 34, 130, 9.5], [s + 78, 102, 6.5]]], 8, 2);
    c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(s + 27 + 6 * k, 76); c.lineTo(250, 124); c.stroke();
  },
  listen: (c, k) => { const s = 124 + 26 * k; person(c, k, [[[s + 2, 96, 12], [s + 24, 128, 9.5], [s + 52, 120, 7]], [[s - 4, 98, 12], [s + 28, 134, 9.5], [s + 76, 124, 7]]], 8, -3); c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(s + 34, 118); c.lineTo(246, 138); c.stroke(); },
  lay: (c, k) => { const s = 124 + 26 * k; person(c, k + 0.3, [[[s + 8, 98, 12], [s + 36, 128, 9.5], [s + 58, 140, 7]], [[s, 98, 12], [s + 40, 134, 9.5], [s + 84, 138, 7]]], 8, 8); },
  go: (c, k) => {
    const s = 124 + 26 * k;
    person(c, k, [[[s + 4, 96, 12], [s + 30, 112, 9.5], [s + 54, 92, 7]], [[s - 8, 100, 12], [s - 30, 126, 9.5], [s - 38, 152, 7]]], 24, -1);
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(s + 54, 92); c.lineTo(s + 56, 108); c.stroke();
    c.beginPath(); c.moveTo(s + 47, 108); c.lineTo(s + 66, 108); c.lineTo(s + 69, 134); c.lineTo(s + 44, 134); c.closePath(); c.fill();
  },
};

export function createShadow() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  let was = '', version = 0;
  const out = { image: cv as TexImageSource, version: 0, x: 0, y: 0, w: 1, h: 1, blur: 0, dark: 0.86 };
  return (pose: Pose, lean: number, x: number, feet: number, size: number, blur: number) => {
    const key = `${pose}${Math.round(lean * 40)}`;
    if (key !== was) { was = key; c.clearRect(0, 0, W, H); c.fillStyle = c.strokeStyle = '#000'; POSES[pose](c, lean); out.version = ++version; }
    out.w = out.h = size * 1.12; out.x = x - (118 / W) * out.w; out.y = feet - (246 / H) * out.h; out.blur = blur;
    return out;
  };
}
