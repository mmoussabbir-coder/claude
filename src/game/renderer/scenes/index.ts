// The pictures of the story, chapter by chapter, on the same 1600 × 900 board as tableaux.ts.
//
// What happened forty years ago is always told in shadows, on a lit sheet: the same three seconds, once for each of
// the people who think they are to blame, and one last time as it really was.

import { drawFolk, type Folk } from '../folk';
import { paintPuppet, REST, SKIN, type Pose } from '../theatre/puppet';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const FONT = '"League Gothic", "Arial Narrow", sans-serif';
const HAND = '"La Belle Aurore", cursive';
const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const ease = (x: number): number => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};

const fill = (c: C, color: string | CanvasGradient, x: number, y: number, w: number, h: number): void => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const poly = (c: C, color: string, pts: readonly number[]): void => {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
};
const glow = (c: C, x: number, y: number, r: number, color: string, a: number): void => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${a})`);
  g.addColorStop(1, `rgba(${color},0)`);
  c.save();
  c.globalCompositeOperation = 'screen';
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
};
const lamp = (c: C, x: number, y: number, s: number, t: number, pose: Partial<Pose> = {}): void => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  glow(c, 0, -24, 70, '255,206,120', 0.5);
  paintPuppet(c, { ...REST, ...pose }, SKIN(1, true), 1, { spin: t, filament: 1 });
  c.restore();
};
const person = (c: C, who: Folk, x: number, y: number, s: number, t: number, facing: 1 | -1 = 1, talk = false): void => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  drawFolk(c, who, 'theatre', 0, 0, t, { facing, talk });
  c.restore();
};

/* ---------------------------------------------------------------- the workshop */

function workshop(c: C, t: number): void {
  const g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, '#1d2320');
  g.addColorStop(1, '#39433a');
  fill(c, g, 0, 0, 1600, 900);
  for (let i = 0; i < 14; i++) fill(c, 'rgba(0,0,0,0.16)', i * 122, 0, 5, 720);
  glow(c, 880, 330, 760, '255,190,100', 0.34);
  // The rail: thirty times the same dress, and the number on each.
  fill(c, '#0f1110', 0, 118, 1600, 12);
  for (let i = 0; i < 17; i++) {
    const x = 40 + i * 98;
    const sw = Math.sin(t * 0.8 + i) * 0.02;
    c.save();
    c.translate(x, 124);
    c.rotate(sw);
    c.strokeStyle = '#0f1110';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 26);
    c.moveTo(-34, 44);
    c.lineTo(0, 26);
    c.lineTo(34, 44);
    c.stroke();
    const warm = 0.55 + 0.45 * Math.max(0, 1 - Math.abs(x - 880) / 760);
    c.fillStyle = `rgb(${200 * warm},${148 * warm},${60 * warm})`;
    c.beginPath();
    c.moveTo(-34, 44);
    c.lineTo(34, 44);
    c.lineTo(28, 120);
    c.quadraticCurveTo(60, 230, 58, 276);
    for (let k = 0; k < 6; k++) c.lineTo(58 - (k + 0.5) * 19.3, k % 2 ? 276 : 264);
    c.lineTo(-58, 276);
    c.quadraticCurveTo(-60, 230, -28, 120);
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.2)';
    c.fillRect(-29, 116, 58, 9);
    c.fillStyle = '#f2e7cb';
    c.fillRect(-19, 62, 38, 34);
    c.fillStyle = '#1b1216';
    c.font = `34px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(i + 13), 0, 81);
    c.restore();
  }
  // The table, the machine, the reels.
  fill(c, '#20150f', 0, 742, 1600, 158);
  fill(c, '#5a3a24', 250, 610, 1120, 34);
  fill(c, '#3a2416', 250, 644, 1120, 10);
  for (const x of [290, 1310]) fill(c, '#3a2416', x, 650, 34, 150);
  poly(c, '#15171b', [330, 610, 330, 584, 520, 584, 520, 610]);
  poly(c, '#15171b', [350, 586, 350, 500, 500, 490, 516, 520, 516, 566, 500, 566, 496, 530, 392, 536, 392, 586]);
  c.fillStyle = '#d5a54c';
  c.beginPath();
  c.arc(344, 526, 28, 0, TAU);
  c.fill();
  ['#c4281c', '#f1c04e', '#3d6476', '#8d3a55', '#efe6cf', '#4d5c37'].forEach((k, i) => {
    const x = 1120 + i * 36;
    fill(c, '#efe0bd', x, 578, 26, 32);
    fill(c, k, x + 2, 583, 22, 22);
  });
  person(c, 'pelagie', 1000, 800, 3.6, t, -1, true);
  c.save();
  c.translate(690, 606);
  c.scale(3.1, 3.1);
  glow(c, 0, -30, 80, '255,206,120', 0.45);
  paintPuppet(c, { ...REST, lean: 0.06, head: 0.12 + Math.sin(t * 0.9) * 0.04 }, SKIN(1, true), 1, { spin: t, filament: 1 });
  c.restore();
}

/* ---------------------------------------------------------------- the street */

/** Rain, a café, a station clock. Then she walks up to it. `true_` goes from 0 to 1. */
function street(c: C, t: number, seen: number): void {
  const g = c.createLinearGradient(0, 0, 0, 760);
  g.addColorStop(0, '#142033');
  g.addColorStop(1, '#4d6377');
  fill(c, g, 0, 0, 1600, 900);
  // Houses, in perspective towards the station.
  const house = (x: number, w: number, h: number, col: string, side: number): void => {
    poly(c, col, [x, 700, x, 700 - h, x + w, 700 - h + side * 40, x + w, 700]);
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < Math.floor(w / 74); k++) {
        const lit = hash(x + r * 7 + k * 3) > 0.62;
        c.fillStyle = lit ? '#f3c768' : 'rgba(10,16,26,0.55)';
        c.fillRect(x + 22 + k * 74, 700 - h + 60 + r * 108, 36, 60);
        c.fillStyle = 'rgba(10,16,26,0.35)';
        c.fillRect(x + 39 + k * 74, 700 - h + 60 + r * 108, 3, 60);
      }
  };
  house(-20, 330, 560, '#2c3e52', 1);
  house(310, 230, 460, '#3a5064', 1);
  house(1060, 230, 470, '#354a5e', -1);
  house(1290, 330, 580, '#283a4d', -1);
  // The station, small, at the end; its clock says ten past eleven.
  fill(c, '#6a7f90', 560, 380, 480, 320);
  poly(c, '#4b5f70', [540, 380, 800, 290, 1060, 380]);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = '#f3d48a';
    c.beginPath();
    c.moveTo(590 + i * 88, 700);
    c.lineTo(590 + i * 88, 540);
    c.arc(620 + i * 88, 540, 30, Math.PI, 0);
    c.lineTo(650 + i * 88, 700);
    c.fill();
  }
  c.fillStyle = '#f7efd8';
  c.beginPath();
  c.arc(800, 366, 42, 0, TAU);
  c.fill();
  c.strokeStyle = '#1b1216';
  c.lineWidth = 5;
  c.stroke();
  c.beginPath();
  c.moveTo(800 + Math.sin(-0.44) * 22, 366 - Math.cos(-0.44) * 22);
  c.lineTo(800, 366);
  c.lineTo(800 + Math.sin(1.05) * 33, 366 - Math.cos(1.05) * 33);
  c.stroke();
  // The café.
  fill(c, '#7a2a20', 60, 500, 250, 200);
  poly(c, '#c4281c', [40, 500, 330, 500, 350, 556, 20, 556]);
  for (let i = 0; i < 5; i++) poly(c, '#efe6cf', [40 + i * 58 + 29, 500, 40 + i * 58 + 58, 500, 20 + i * 66 + 66, 556, 20 + i * 66 + 33, 556]);
  fill(c, '#f7cf7a', 84, 578, 200, 122);
  fill(c, '#1b1216', 44, 432, 282, 70);
  fill(c, '#5c1d18', 50, 438, 270, 58);
  c.font = `46px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#efe6cf';
  c.fillText('CAFÉ DE LA GARE', 185, 484);
  fill(c, '#2a3644', 0, 700, 1600, 200);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = 'rgba(243,212,138,0.13)';
    c.fillRect(140 + i * 160, 704, 60, 120 + hash(i) * 60);
  }
  // The rain falls. Then it stops falling: it was only strokes of paint.
  c.strokeStyle = 'rgba(214,232,244,0.5)';
  c.lineWidth = 2.4;
  const fall = seen > 0 ? 3.1 : t;
  c.beginPath();
  for (let i = 0; i < 260; i++) {
    const x = hash(i) * 1700 - 40;
    const y = ((hash(i + 0.5) + fall * (0.9 + hash(i + 2) * 0.4)) % 1) * 760;
    c.moveTo(x, y);
    c.lineTo(x - 7, y + 34);
  }
  c.stroke();
  if (seen > 0) {
    c.save();
    c.globalAlpha = seen;
    // The light finds the seams, the brush strokes, the bare corner, the battens.
    c.strokeStyle = 'rgba(20,14,10,0.55)';
    c.lineWidth = 3;
    for (const x of [400, 800, 1200]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 3, 806);
      c.stroke();
      for (let y = 12; y < 800; y += 26) {
        c.beginPath();
        c.moveTo(x - 7, y);
        c.lineTo(x + 9, y + 9);
        c.stroke();
      }
    }
    poly(c, '#b79a6c', [1600, 0, 1600, 330, 1520, 250, 1470, 160, 1380, 90, 1350, 0]);
    c.strokeStyle = '#6b4a2a';
    c.lineWidth = 22;
    c.beginPath();
    c.moveTo(1372, 40);
    c.lineTo(1600, 250);
    c.moveTo(1490, 0);
    c.lineTo(1490, 140);
    c.stroke();
    poly(c, '#d9c08e', [1350, 0, 1380, 90, 1470, 160, 1520, 250, 1600, 330, 1560, 330, 1486, 262, 1440, 176, 1352, 110, 1320, 0]);
    c.fillStyle = 'rgba(28,18,12,0.75)';
    c.font = `40px ${HAND}`;
    c.textAlign = 'left';
    c.fillText('Rue, pluie. 12 m × 7. Ne pas plier.', 60, 868);
    c.restore();
    glow(c, 800, 620, 380 + seen * 420, '255,196,110', 0.5 * seen);
    // The floor in front of it: boards.
    c.globalAlpha = seen;
    fill(c, '#4c2c1a', 0, 806, 1600, 94);
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    for (let i = -7; i <= 7; i++) {
      c.beginPath();
      c.moveTo(800 + i * 104, 806);
      c.lineTo(800 + i * 150, 900);
      c.stroke();
    }
    c.fillStyle = 'rgba(28,18,12,0.95)';
    c.globalAlpha = 1;
  }
  lamp(c, 800, 762, 3.4, t, { head: -0.1, af: [-0.35, -0.2 - seen * 1.6], ab: [0.3, 0.1] });
}

/* ---------------------------------------------------------------- shadows */

/** A lit sheet, slightly creased, and its rough round of light. */
function sheet(c: C, t: number, warm = '244,214,150'): void {
  fill(c, '#0a0709', 0, 0, 1600, 900);
  const flick = 1 + Math.sin(t * 11) * 0.012 + Math.sin(t * 23) * 0.008;
  const g = c.createRadialGradient(800, 420, 60, 800, 430, 860 * flick);
  g.addColorStop(0, `rgb(${warm})`);
  g.addColorStop(0.62, `rgba(${warm},0.78)`);
  g.addColorStop(0.86, `rgba(${warm},0.2)`);
  g.addColorStop(1, `rgba(${warm},0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 1600, 900);
  c.strokeStyle = 'rgba(110,60,20,0.16)';
  c.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.moveTo(180 + i * 210, 0);
    c.quadraticCurveTo(200 + i * 210 + Math.sin(t * 0.5 + i) * 8, 450, 170 + i * 214, 900);
    c.stroke();
  }
}

const INK = '#140c0c';

/** The girl on the rope. Feet at (x, y). `fall`: arms up. */
function girl(c: C, x: number, y: number, s: number, tilt: number, arms: number, step = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(s, s);
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-3, -34);
  c.lineTo(-6 - step * 10, 0);
  c.moveTo(3, -34);
  c.lineTo(6 + step * 14, -1 - step * 5);
  c.stroke();
  c.beginPath();
  c.moveTo(-6, -72);
  c.lineTo(6, -72);
  c.lineTo(5, -56);
  c.quadraticCurveTo(26, -40, 28, -24);
  c.lineTo(-28, -24);
  c.quadraticCurveTo(-26, -40, -5, -56);
  c.fill();
  c.lineWidth = 4.5;
  c.beginPath();
  c.moveTo(-5, -69);
  c.quadraticCurveTo(-22, -70 - arms * 14, -38, -66 - arms * 26);
  c.moveTo(5, -69);
  c.quadraticCurveTo(22, -70 - arms * 14, 38, -70 - arms * 26);
  c.stroke();
  c.beginPath();
  c.arc(0, -84, 9, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(-7, -90, 5, 0, TAU);
  c.fill();
  c.restore();
}

/** Heads, from behind, looking up. */
function heads(c: C, t: number): void {
  c.fillStyle = INK;
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 18; i++) {
      const k = hash(i + r * 40);
      const x = i * 96 + r * 44 - 20;
      const y = 850 - r * 0 + r * 40 + k * 16 + Math.sin(t * 0.8 + i) * 1.5;
      c.beginPath();
      c.arc(x, y - 44, 24 + k * 5, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(x, y + 26, 46, 48, 0, 0, TAU);
      c.fill();
      if (k > 0.7) c.fillRect(x - 26, y - 92, 52, 34);
    }
}

function rope(c: C, x: number, y: number, slack = 0): void {
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-10, 330);
  c.quadraticCurveTo(x * 0.6, 340 + (y - 340) * 0.9 + slack, x, y);
  c.quadraticCurveTo(x + (1610 - x) * 0.4, 340 + (y - 340) * 0.9 + slack, 1610, 330);
  c.stroke();
}

/** The three seconds, for each of them. */
function shadow(c: C, t: number, age: number, who: 'loin' | 'falot' | 'pelagie' | 'anselme' | 'miette' | 'vrai'): void {
  sheet(c, t, who === 'vrai' ? '250,226,176' : who === 'falot' ? '240,178,110' : '244,214,150');
  const sway = Math.sin(t * 1.9) * 0.05;
  if (who === 'loin') {
    rope(c, 800, 372);
    girl(c, 800, 370, 1.9, sway, 0.4 + Math.sin(t * 2.3) * 0.2, 0.5);
    heads(c, t);
  } else if (who === 'falot') {
    // Smoke, and the iron coming down on it.
    rope(c, 800, 372);
    girl(c, 800, 370, 1.5, sway * 2, 0.8, 0.4);
    c.strokeStyle = 'rgba(20,12,12,0.5)';
    c.lineWidth = 12;
    c.lineCap = 'round';
    c.beginPath();
    for (let y = 0; y < 440; y += 12) c.lineTo(1235 + Math.sin(y * 0.02 - t * 1.7) * (8 + y * 0.1), 700 - y);
    c.stroke();
    // A cigarette, forgotten on the edge of a table.
    poly(c, INK, [1160, 724, 1400, 724, 1400, 740, 1160, 740]);
    fill(c, INK, 1236, 710, 66, 12);
    c.fillStyle = '#d9261c';
    c.fillRect(1230, 710, 12, 12);
    const down = ease((age - 0.8) / 2.6) * 470;
    fill(c, INK, 0, 0, 1600, down);
    for (let i = 0; i < 14; i++) fill(c, 'rgba(244,190,120,0.18)', 60 + i * 114, 0, 5, down);
    c.save();
    c.translate(250, 940);
    c.scale(5.6, 5.6);
    c.filter = 'brightness(0)';
    drawFolk(c, 'falot', 'theatre', 0, 0, t, {});
    c.restore();
  } else if (who === 'pelagie') {
    // A hem, and a shoe.
    const k = ease((age - 0.8) / 2);
    c.save();
    c.translate(0, 40);
    c.strokeStyle = INK;
    c.lineWidth = 42;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-40, 700);
    c.quadraticCurveTo(800, 740, 1640, 700);
    c.stroke();
    c.save();
    c.translate(k * 40, 0);
    poly(c, INK, [640, 0, 760, 0, 740, 470, 700, 560, 610, 560]);
    c.beginPath();
    c.moveTo(600, 540);
    c.quadraticCurveTo(720, 520, 780, 640);
    c.quadraticCurveTo(870, 660, 900, 694);
    c.lineTo(610, 694);
    c.closePath();
    c.fill();
    c.restore();
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(420, 0);
    c.lineTo(1120, 0);
    c.quadraticCurveTo(1160, 260, 1090, 470);
    for (let i = 0; i <= 9; i++) c.lineTo(1090 - i * 74, 470 + (i % 2 ? 26 : 0) + (i > 3 && i < 7 ? 190 * k : 0) + Math.sin(t * 2 + i) * 5);
    c.quadraticCurveTo(380, 240, 420, 0);
    c.fill();
    c.restore();
    c.strokeStyle = '#c4281c';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(330, 510);
    c.lineTo(330, 566);
    c.moveTo(310, 510);
    c.lineTo(350, 510);
    c.moveTo(310, 566);
    c.lineTo(350, 566);
    c.stroke();
  } else if (who === 'anselme') {
    // Two hands, and the rope going through them.
    const slip = ease((age - 1) / 1.6);
    c.strokeStyle = INK;
    c.lineWidth = 34;
    c.beginPath();
    c.moveTo(-20, 860);
    c.lineTo(1620, 180);
    c.stroke();
    c.strokeStyle = 'rgba(244,214,150,0.55)';
    c.lineWidth = 6;
    const run = slip * t * 420;
    for (let i = -2; i < 40; i++) {
      const u = ((i * 50 + run) % 2000) / 1760;
      const x = -20 + u * 1640;
      const y = 860 - u * 680;
      c.beginPath();
      c.moveTo(x - 6, y - 15);
      c.lineTo(x + 14, y + 11);
      c.stroke();
    }
    c.fillStyle = INK;
    for (const [hx, hy, a] of [[610, 600, 0], [960, 455, 1]] as const) {
      c.save();
      c.translate(hx + slip * Math.sin(t * 40) * 3, hy);
      c.rotate(-0.4);
      c.beginPath();
      c.roundRect(-92, -58, 184, 116, 46);
      c.fill();
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.roundRect(-84 + i * 43, -78 - slip * 16, 38, 104, 18);
        c.fill();
      }
      c.beginPath();
      c.roundRect(a ? 40 : -130, 40, 100, 420, 40);
      c.fill();
      c.restore();
    }
    if (slip > 0.2) for (let i = 0; i < 7; i++) glow(c, 640 + i * 60 + Math.sin(t * 30 + i) * 6, 590 - i * 26, 30, '255,120,60', 0.35 * slip);
    girl(c, 1330, 250 + slip * 26, 0.9, sway * (1 + slip * 5), slip, 0.4);
  } else if (who === 'miette') {
    // The hand that wrote it: "without a net".
    fill(c, INK, 0, 706, 1600, 200);
    c.save();
    c.translate(560, 420);
    c.rotate(-0.05);
    fill(c, 'rgba(255,250,232,0.92)', 0, -220, 640, 520);
    c.strokeStyle = INK;
    c.strokeRect(0, -220, 640, 520);
    c.fillStyle = INK;
    c.font = `58px ${HAND}`;
    c.textAlign = 'left';
    const lines = ['Acte III. La traversée.', 'Elle traverse la salle', 'au-dessus du public.'];
    lines.forEach((l, i) => c.fillText(l, 46, -140 + i * 92));
    const last = 'Sans filet.';
    c.fillStyle = '#c4281c';
    c.font = `92px ${HAND}`;
    c.fillText(last.slice(0, Math.floor(ease((age - 0.9) / 2) * last.length + 0.01)), 46, 180);
    c.restore();
    c.save();
    const hx = 640 + ease((age - 0.9) / 2) * 300;
    c.translate(hx, 590 + Math.sin(t * 18) * 5);
    c.strokeStyle = INK;
    c.lineWidth = 14;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(110, -150);
    c.stroke();
    c.fillStyle = INK;
    c.beginPath();
    c.ellipse(96, -8, 86, 56, 0.4, 0, TAU);
    c.fill();
    c.lineWidth = 92;
    c.beginPath();
    c.moveTo(140, 20);
    c.lineTo(420, 260);
    c.stroke();
    c.restore();
  } else {
    // As it was: she looks down, she cannot, she lets go, and she lands in the curtains. Then the stage door.
    const j = Math.max(0, age - 2.4);
    const fall = Math.min(1, j / 1.1);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = INK;
      c.beginPath();
      c.moveTo(1130 + i * 92, 0);
      c.lineTo(1206 + i * 92, 0);
      c.quadraticCurveTo(1220 + i * 92 + (fall > 0.6 ? Math.sin(t * 6 + i) * 14 * Math.max(0, 1 - (j - 0.8) / 2) : 0), 500, 1190 + i * 92, 830);
      c.lineTo(1112 + i * 92, 830);
      c.fill();
    }
    rope(c, 800, 372, j > 0 ? Math.sin(j * 16) * 40 * Math.exp(-j * 1.5) : 0);
    if (fall < 1) {
      const u = fall;
      girl(c, 800 + u * 400, 370 - Math.sin(u * 2.2) * 130 + u * u * 420, 1.7, j > 0 ? u * 1.3 : sway * 2.6, j > 0 ? 1.2 : 0.1, j > 0 ? 1 : 0.2);
    }
    // She walks out by the left, one shoe on.
    const walk = age - 4.6;
    fill(c, INK, 0, 830, 1600, 70);
    if (walk > 0) {
      const x = 1080 - walk * 150;
      fill(c, 'rgba(255,255,246,0.95)', 150, 520, 170, 310);
      c.strokeStyle = INK;
      c.lineWidth = 12;
      c.strokeRect(150, 520, 170, 312);
      if (x > 236) girl(c, x, 830, 1.7, -0.06, -0.8, Math.sin(walk * 7));
    }
  }
}

/* ---------------------------------------------------------------- the ghost light */

function ghostLight(c: C, t: number, age: number): void {
  const k = ease(age / 3);
  fill(c, '#050406', 0, 0, 1600, 900);
  const boards = c.createLinearGradient(0, 620, 0, 900);
  boards.addColorStop(0, '#120b0a');
  boards.addColorStop(1, '#2a1a12');
  fill(c, boards, 0, 640, 1600, 260);
  glow(c, 800, 430, 300 + k * 460, '255,196,104', 0.35 + k * 0.4);
  c.strokeStyle = 'rgba(0,0,0,0.5)';
  c.lineWidth = 3;
  for (let i = -9; i <= 9; i++) {
    c.beginPath();
    c.moveTo(800 + i * 70, 640);
    c.lineTo(800 + i * 170, 900);
    c.stroke();
  }
  // The shadow it throws is hers.
  c.save();
  c.globalAlpha = 0.8 * k;
  c.translate(800, 768);
  c.transform(1.5, 0, 1.25, 0.42, 0, 0);
  c.fillStyle = '#050304';
  c.strokeStyle = '#050304';
  c.lineCap = 'round';
  c.lineWidth = 17;
  c.beginPath();
  c.moveTo(-16, 90);
  c.lineTo(-20, 0);
  c.moveTo(16, 90);
  c.lineTo(20, 0);
  c.moveTo(-20, 150);
  c.lineTo(-52, 96);
  c.moveTo(20, 150);
  c.lineTo(52, 96);
  c.stroke();
  c.fillRect(-26, 84, 52, 84);
  c.beginPath();
  c.arc(0, 200, 78, 0, Math.PI);
  c.closePath();
  c.fill();
  c.fillRect(-15, 270, 30, 28);
  c.fillRect(-26, 164, 52, 38);
  c.restore();
  // A pole on a foot, a wire cage, a bulb. Nothing else.
  c.strokeStyle = '#1b1216';
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(800, 760);
  c.lineTo(800, 438);
  c.stroke();
  c.fillStyle = '#1b1216';
  c.beginPath();
  c.ellipse(800, 766, 78, 15, 0, 0, TAU);
  c.fill();
  glow(c, 800, 390, 210, '255,226,160', 0.95);
  c.fillStyle = '#fff3cf';
  c.beginPath();
  c.arc(800, 390, 30, 0, TAU);
  c.fill();
  fill(c, '#d5a54c', 784, 416, 32, 26);
  c.strokeStyle = '#1b1216';
  c.lineWidth = 4;
  for (const w of [0, 20, 40]) {
    c.beginPath();
    c.ellipse(800, 392, w || 0.5, 50, 0, 0, TAU);
    c.stroke();
  }
  c.beginPath();
  c.ellipse(800, 392, 46, 9, 0, 0, TAU);
  c.stroke();
}

/* ---------------------------------------------------------------- the torn page */

const PAGE: readonly string[] = ['SCÈNE DERNIÈRE', '', 'Elle arrive de l’autre côté.', 'Personne n’applaudit : ils sont déjà partis.', 'Elle descend. Elle dit merci.', '', 'La lampe s’éteint.'];

function tornPage(c: C, _t: number, age: number): void {
  fill(c, '#f3ecd9', 0, 0, 1600, 900);
  c.strokeStyle = 'rgba(40,70,140,0.16)';
  c.lineWidth = 2;
  for (let y = 60; y < 900; y += 46) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(1600, y);
    c.stroke();
  }
  c.save();
  c.translate(800, 440);
  c.rotate(-0.03 + (1 - ease(age / 0.6)) * 0.3);
  c.translate(0, (1 - ease(age / 0.6)) * 700);
  c.shadowColor = 'rgba(20,12,8,0.35)';
  c.shadowOffsetX = 14;
  c.shadowOffsetY = 16;
  c.fillStyle = '#fffdf3';
  c.beginPath();
  c.moveTo(-400, -360);
  for (let i = 0; i <= 30; i++) c.lineTo(-400 + hash(i) * 30, -360 + i * 24.6);
  c.lineTo(400, 378);
  c.lineTo(400, -360);
  c.closePath();
  c.fill();
  c.shadowColor = 'transparent';
  c.textAlign = 'left';
  PAGE.forEach((l, i) => {
    const shown = ease((age - 0.7 - i * 0.35) / 0.5);
    if (!l || shown <= 0) return;
    c.globalAlpha = shown;
    c.fillStyle = i === 6 ? '#d9261c' : '#16110f';
    c.font = i ? `${i === 6 ? 78 : 46}px ${HAND}` : `64px ${FONT}`;
    c.fillText(l, -310, -260 + i * 90);
  });
  // It was struck out, long ago, and very hard.
  const s = ease((age - 3.6) / 0.35);
  c.globalAlpha = 1;
  if (s > 0) {
    c.strokeStyle = '#16110f';
    c.lineWidth = 20;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-330, 262);
    c.lineTo(-330 + s * 560, 250);
    c.stroke();
  }
  c.restore();
}

/* ---------------------------------------------------------------- the door */

function rain(c: C, t: number, x0: number, x1: number, y1: number, a: number): void {
  c.strokeStyle = `rgba(222,236,246,${a})`;
  c.lineWidth = 2.6;
  c.beginPath();
  for (let i = 0; i < 150; i++) {
    const x = x0 + hash(i) * (x1 - x0);
    const y = ((hash(i + 0.5) + t * (1.1 + hash(i + 2) * 0.5)) % 1) * y1;
    c.moveTo(x, y);
    c.lineTo(x - 5, y + 32);
  }
  c.stroke();
}

/** The stage door from inside. `open` 0…1. */
function door(c: C, t: number, open: number, lady: boolean): void {
  fill(c, '#0d0a0d', 0, 0, 1600, 900);
  for (let r = 0; r < 14; r++)
    for (let i = 0; i < 16; i++) {
      c.fillStyle = `rgba(120,80,60,${0.05 + hash(r * 20 + i) * 0.06})`;
      c.fillRect(i * 110 - (r % 2) * 55, r * 56, 104, 50);
    }
  fill(c, '#2a1a12', 0, 784, 1600, 116);
  // What is outside.
  c.save();
  c.beginPath();
  c.rect(560, 150, 480, 634);
  c.clip();
  const g = c.createLinearGradient(0, 150, 0, 784);
  g.addColorStop(0, '#1b2a3e');
  g.addColorStop(1, '#7892a5');
  fill(c, g, 560, 150, 480, 634);
  poly(c, '#24364a', [560, 784, 560, 300, 640, 340, 640, 784]);
  poly(c, '#2c4055', [980, 784, 980, 380, 1040, 350, 1040, 784]);
  glow(c, 930, 330, 150, '255,226,160', 0.8);
  fill(c, '#101820', 926, 330, 7, 460);
  fill(c, '#33475a', 560, 730, 480, 60);
  if (lady && open > 0.3) person(c, 'suzanne', 800, 778, 3.35, t, -1);
  rain(c, t, 540, 1080, 784, 0.6);
  c.restore();
  // The leaf, green, which has been knocked on forty times.
  const w = 480 * (1 - open * 0.86);
  poly(c, '#2f5a45', [560, 150, 560 + w, 150 - open * 60, 560 + w, 784 + open * 70, 560, 784]);
  c.strokeStyle = '#1b3328';
  c.lineWidth = 8;
  if (w > 120) {
    c.strokeRect(560 + w * 0.12, 200, w * 0.76, 230);
    c.strokeRect(560 + w * 0.12, 480, w * 0.76, 250);
  }
  c.fillStyle = '#d5a54c';
  c.beginPath();
  c.arc(560 + w * 0.92, 470, 15, 0, TAU);
  c.fill();
  c.strokeStyle = '#1b1216';
  c.lineWidth = 22;
  c.strokeRect(549, 139, 502, 650);
  c.fillStyle = '#d9c08e';
  c.font = `44px ${FONT}`;
  c.textAlign = 'center';
  c.fillText('ENTRÉE DES ARTISTES', 800, 112);
  // The line of light under it.
  if (open < 0.05) glow(c, 800, 790, 260, '190,216,236', 0.55);
  glow(c, 800, 800, 330 + open * 420, '190,216,236', 0.4 * open);
  lamp(c, lady ? 380 : 470, lady ? 770 : 770, lady ? 3.6 : 3.2, t, { head: lady ? -0.16 : -0.1 });
}

/* ---------------------------------------------------------------- daylight, and the other theatre */

function daylight(c: C, t: number, age: number): void {
  const k = ease(age / 2.5);
  const g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, '#8fc0d8');
  g.addColorStop(1, '#f7e3b4');
  fill(c, g, 0, 0, 1600, 900);
  glow(c, 1230, 250, 640, '255,246,208', 0.8 * k);
  // The town as it is now, and the harbour cranes.
  for (let i = 0; i < 16; i++) fill(c, i % 2 ? '#6d93a6' : '#7fa4b4', i * 104 - 10, 470 - hash(i) * 190, 108, 400);
  c.strokeStyle = '#557a8c';
  c.lineWidth = 10;
  for (const x of [180, 1390]) {
    c.beginPath();
    c.moveTo(x, 520);
    c.lineTo(x, 130);
    c.lineTo(x + 210, 180);
    c.moveTo(x, 170);
    c.lineTo(x - 80, 210);
    c.stroke();
  }
  // The front of the theatre: shuttered, with grass on the roof.
  fill(c, '#d8b98c', 420, 250, 760, 500);
  poly(c, '#b8916a', [390, 250, 800, 130, 1210, 250]);
  for (let i = 0; i < 24; i++) {
    c.strokeStyle = '#5e8a4a';
    c.lineWidth = 5;
    c.beginPath();
    const x = 420 + i * 33;
    const y = 250 - (1 - Math.abs(x - 800) / 410) * 118;
    c.moveTo(x, y);
    c.lineTo(x + Math.sin(t * 1.4 + i) * 5, y - 18 - hash(i) * 24);
    c.stroke();
  }
  for (let i = 0; i < 5; i++) {
    c.fillStyle = '#7c5a40';
    c.beginPath();
    c.moveTo(470 + i * 140, 750);
    c.lineTo(470 + i * 140, 500);
    c.arc(515 + i * 140, 500, 45, Math.PI, 0);
    c.lineTo(560 + i * 140, 750);
    c.fill();
  }
  fill(c, '#f1e6cc', 520, 296, 560, 84);
  c.fillStyle = '#7c2f22';
  c.font = `78px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('LE CONTREPOIDS', 800, 342);
  c.textBaseline = 'alphabetic';
  fill(c, '#c9b79a', 0, 746, 1600, 154);
  // They come out one by one, and do not know what to do with their hands.
  (['anselme', 'pelagie', 'falot', 'miette', 'colleur'] as const).forEach((who, i) => {
    const u = ease((age - 1.2 - i * 0.55) / 1.6);
    if (u > 0) person(c, who, 700 + (i - 2) * 178 * u, 780 + u * 60, 1.8 + u * 0.3, t, i < 2 ? -1 : 1);
  });
  person(c, 'suzanne', 1400, 850, 2.2, t, -1);
}

function trieste(c: C, t: number): void {
  const g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, '#0b1020');
  g.addColorStop(1, '#2a3560');
  fill(c, g, 0, 0, 1600, 900);
  for (let i = 0; i < 90; i++) fill(c, `rgba(255,255,255,${0.15 + 0.5 * hash(i + 9) * (0.6 + 0.4 * Math.sin(t * 2 + i))})`, hash(i) * 1600, hash(i + 4) * 420, 3, 3);
  // A big closed house on the quay.
  fill(c, '#141a30', 430, 210, 740, 560);
  poly(c, '#101528', [400, 210, 800, 90, 1200, 210]);
  for (let i = 0; i < 6; i++) fill(c, '#0a0e1c', 478 + i * 118, 270, 60, 130);
  c.fillStyle = '#39436e';
  c.font = `84px ${FONT}`;
  c.textAlign = 'center';
  c.fillText('TEATRO DELLA BORA', 800, 484);
  fill(c, '#0a0e1c', 690, 560, 220, 210);
  c.strokeStyle = '#39436e';
  c.lineWidth = 5;
  c.strokeRect(690, 560, 220, 212);
  c.beginPath();
  c.moveTo(800, 560);
  c.lineTo(800, 770);
  c.stroke();
  // Under the door, a light. It moves.
  const x = 800 + Math.sin(t * 0.7) * 54;
  fill(c, '#ffd98a', 694, 764, 212, 6);
  glow(c, x, 768, 190, '255,206,120', 0.85);
  fill(c, '#0c1122', 0, 770, 1600, 130);
  for (let i = 0; i < 22; i++) fill(c, 'rgba(255,214,140,0.22)', x - 60 + hash(i) * 120, 780 + i * 5, 40 * hash(i + 3) + 10, 2);
  person(c, 'suzanne', 330, 846, 2.5, t, 1);
  // What she carries.
  glow(c, 392, 690, 130, '255,206,120', 0.9);
  c.fillStyle = '#fff3cf';
  c.beginPath();
  c.arc(392, 690, 13, 0, TAU);
  c.fill();
}

/** The hands on the rope: everybody, and behind them all the understudies who fell. At the other end, she crosses. */
function everybody(c: C, t: number, age: number): void {
  sheet(c, t, '250,206,130');
  const pull = Math.sin(t * 2.4);
  // Up to the pulley, and across the house.
  c.strokeStyle = '#6b3f1c';
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(-20, 236);
  c.quadraticCurveTo(700, 292 + pull * 5, 1490, 190);
  c.lineTo(1500, 560);
  c.quadraticCurveTo(1460, 716, 1240, 732 + pull * 3);
  c.lineTo(-20, 752);
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(1484, 196, 34, 0, TAU);
  c.fill();
  c.fillRect(1476, 0, 16, 180);
  const x = 260 + Math.min(620, age * 34);
  lamp(c, x, 238 - Math.abs(x - 720) * 0.03 + 6, 2.3, t, { lean: Math.sin(t * 1.7) * 0.05, af: [-1.5, -0.1], ab: [1.5, 0.1], head: 0.05 });
  // Rows and rows of them, each with her small light, all pulling the same way.
  for (let r = 2; r >= 0; r--)
    for (let i = 0; i < 13; i++) {
      const u = ease((age - 0.5 - i * 0.09 - r * 0.5) / 0.6);
      if (u <= 0) continue;
      c.save();
      c.globalAlpha = u;
      c.translate(1120 - i * 96 - r * 34 - pull * 5, 806 - r * 40 + (1 - u) * 60);
      c.scale(2.05 - r * 0.24, 2.05 - r * 0.24);
      paintPuppet(c, { ...REST, lean: -0.34 - pull * 0.05, af: [-1.75, -0.2], ab: [-1.4, -0.35], head: 0.1 }, SKIN(0.9, r > 0), 0.9, { spin: t + i, filament: 1 });
      c.restore();
    }
  (['miette', 'pelagie', 'falot', 'anselme'] as const).forEach((who, i) => person(c, who, 1530 - i * 112, 872 - (i % 2) * 14, 2.4, t, 1, i === Math.floor(t * 1.6) % 4));
}

/** The hand and the poster letters must be there before the first picture. */
if (typeof document !== 'undefined' && document.fonts) for (const f of [`40px ${HAND}`, `40px ${FONT}`]) void document.fonts.load(f).catch(() => undefined);

export type Scene = 'atelier' | 'rue' | 'peinte' | 'ombre_loin' | 'ombre_falot' | 'ombre_pelagie' | 'ombre_anselme' | 'ombre_miette' | 'ombre_vrai' | 'servante' | 'page' | 'porte' | 'porte_ouverte' | 'dame' | 'jour' | 'trieste' | 'tous';
export const SCENES: Record<Scene, (c: C, t: number, age: number) => void> = {
  atelier: (c, t) => workshop(c, t),
  rue: (c, t) => street(c, t, 0),
  peinte: (c, t, age) => street(c, t, ease((age - 0.2) / 1.4)),
  ombre_loin: (c, t, age) => shadow(c, t, age, 'loin'),
  ombre_falot: (c, t, age) => shadow(c, t, age, 'falot'),
  ombre_pelagie: (c, t, age) => shadow(c, t, age, 'pelagie'),
  ombre_anselme: (c, t, age) => shadow(c, t, age, 'anselme'),
  ombre_miette: (c, t, age) => shadow(c, t, age, 'miette'),
  ombre_vrai: (c, t, age) => shadow(c, t, age, 'vrai'),
  servante: (c, t, age) => ghostLight(c, t, age),
  page: (c, t, age) => tornPage(c, t, age),
  porte: (c, t) => door(c, t, 0, false),
  porte_ouverte: (c, t, age) => door(c, t, ease(age / 1.6), true),
  dame: (c, t) => door(c, t, 1, true),
  jour: (c, t, age) => daylight(c, t, age),
  trieste: (c, t) => trieste(c, t),
  tous: (c, t, age) => everybody(c, t, age),
};
