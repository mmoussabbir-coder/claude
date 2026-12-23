// A card from S. lying in a room: white, with its stamp, the same in every look so that one knows it at once.

export function drawLetter(c: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  c.save();
  c.translate(x, y);
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 74);
  g.addColorStop(0, 'rgba(255,240,196,0.5)');
  g.addColorStop(1, 'rgba(255,240,196,0)');
  c.fillStyle = g;
  c.fillRect(-74, -74, 148, 148);
  c.rotate(-0.12 + Math.sin(t * 1.7) * 0.08);
  c.lineWidth = 2.6;
  c.strokeStyle = '#1b1216';
  c.fillStyle = '#fbf4e2';
  c.beginPath();
  c.rect(-28, -19, 56, 38);
  c.fill();
  c.stroke();
  c.fillStyle = '#d9261c';
  c.fillRect(12, -14, 11, 13);
  c.strokeStyle = '#22304a';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    c.moveTo(-22, -9 + i * 8);
    c.quadraticCurveTo(-12, -13 + i * 8, i === 2 ? -6 : 5, -9 + i * 8);
  }
  c.stroke();
  c.restore();
}
