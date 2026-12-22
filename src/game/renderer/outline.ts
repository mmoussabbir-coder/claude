// A dark contour around Nova, for the chapters whose scenery is light: she is white, and must be the first
// thing the eye finds. It is made from her real drawing, so it follows every pose.

const SIZE = 112;
const RES = 2;

type Ctx = CanvasRenderingContext2D;
let pose: Ctx | null = null;
let contour: Ctx | null = null;

function pad(): Ctx {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE * RES;
  return c.getContext('2d')!;
}

export function drawContour(ctx: Ctx, x: number, y: number, color: string, width: number, draw: (c: Ctx) => void): void {
  pose ??= pad();
  contour ??= pad();
  const px = SIZE * RES;
  pose.setTransform(1, 0, 0, 1, 0, 0);
  pose.clearRect(0, 0, px, px);
  pose.setTransform(RES, 0, 0, RES, (SIZE / 2 - x) * RES, (SIZE / 2 - y) * RES);
  pose.save();
  draw(pose);
  pose.restore();

  contour.globalCompositeOperation = 'source-over';
  contour.clearRect(0, 0, px, px);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    contour.drawImage(pose.canvas, Math.cos(a) * width * RES, Math.sin(a) * width * RES);
  }
  contour.globalCompositeOperation = 'source-in';
  contour.fillStyle = color;
  contour.fillRect(0, 0, px, px);
  ctx.drawImage(contour.canvas, x - SIZE / 2, y - SIZE / 2, SIZE, SIZE);
}
