// The two papers one picks up in the rooms.

export interface TicketInks { paper: string; ink: string; band: string }

/** An admission ticket for that evening, torn at the short sides, turning in the air. `w` is half its width. */
export function drawTicket(c: CanvasRenderingContext2D, x: number, y: number, t: number, k: TicketInks, w = 29): void {
  const u = w / 21;
  const turn = Math.cos(t * 1.9);
  c.save();
  c.translate(x, y);
  c.rotate(-0.3 + Math.sin(t * 1.3) * 0.1);
  c.scale(u * (Math.abs(turn) * 0.4 + 0.6), u);
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-21, -12);
  c.lineTo(21, -12);
  c.lineTo(21, -4.5);
  c.arc(21, 0, 4.5, -Math.PI / 2, Math.PI / 2, true);
  c.lineTo(21, 12);
  c.lineTo(-21, 12);
  c.lineTo(-21, 4.5);
  c.arc(-21, 0, 4.5, Math.PI / 2, -Math.PI / 2, true);
  c.closePath();
  c.lineWidth = 5;
  c.strokeStyle = k.ink;
  c.stroke();
  c.fillStyle = k.paper;
  c.fill();
  c.fillStyle = k.band;
  c.fillRect(-13, -7.5, 17, 15);
  c.fillStyle = k.paper;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 2.6 : 6;
    c.lineTo(-4.5 + Math.cos(a) * r, Math.sin(a) * r);
  }
  c.fill();
  c.strokeStyle = k.ink;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(8, -11);
  c.lineTo(8, 11);
  c.setLineDash([2.6, 2.6]);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  c.moveTo(12, -5);
  c.lineTo(12, 5);
  c.moveTo(15.5, -3);
  c.lineTo(15.5, 3);
  c.stroke();
  c.restore();
}

/** A card from S.: white, with its stamp, the same in every look so that one knows it at once. */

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
