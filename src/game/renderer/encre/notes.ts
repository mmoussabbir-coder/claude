// What N-0 wrote in the notebook. Two kinds only: something true about the room (it helps), or something she
// had to put somewhere. Never filler. When gravity turns over, the page is upside down.

import { getLang } from '../../i18n';
import { TILE_SIZE as T } from '../../types';
import { arcPts, curvePts, line, Rng, stroke, write, type Ctx, type Page, type Pt } from './ink';
import type { Area } from './walls';

interface Note {
  /** In tiles, from the top left corner of the room: where the first line starts. */
  at: Pt;
  fr: string[];
  en: string[];
  size?: number;
  rot?: number;
  /** Arrow from the note to what it is about. */
  to?: { from: Pt; via: Pt; end: Pt };
  /** Dimension line between two points, with its figure. */
  span?: { a: Pt; b: Pt; text: string };
}

const NOTES: Record<string, Note[]> = {
  pw_c10_examen: [
    { at: [8.9, 10.9], fr: ['Mur fêlé : la ruée', 'passe au travers.'], en: ['Cracked wall: a dash', 'goes straight through.'], rot: -0.03, to: { from: [13.3, 10.5], via: [15.3, 8.8], end: [17.6, 8.5] } },
  ],
  pw_d6_metronome: [{ at: [9.6, 4.1], fr: ['un temps noir, un temps vide.', 'compte avec moi.'], en: ['one beat black, one beat bare.', 'count with me.'], rot: -0.02 }],
  pw_e3_zigzag: [{ at: [8.4, 6.9], fr: ['le plafond est un plancher', 'à qui on l’a demandé.'], en: ['a ceiling is a floor', 'that somebody asked.'], rot: -0.03 }],
  pw_f11_contrevent: [{ at: [12.6, 3.6], fr: ['contre le vent, garde la ruée', 'pour quand tu ne tiens plus.'], en: ['against the wind, keep the dash', 'for when you cannot hold.'], rot: -0.02 }],
  pw_n8_quai: [{ at: [8.75, 9.4], fr: ['Tiens bien.', 'Je tiens aussi.'], en: ['Hold tight.', 'So do I.'], rot: -0.04, size: 40 }],
};

export function drawNotes(c: Ctx, a: Area, p: Page, grav: 1 | -1): void {
  const list = NOTES[a.id];
  if (!list) return;
  const fr = getLang() === 'fr';
  for (const [i, n] of list.entries()) {
    const r = new Rng(a.id + i);
    const size = n.size ?? 36;
    const text = fr ? n.fr : n.en;
    if (n.span) {
      const [ax, ay] = [n.span.a[0] * T, n.span.a[1] * T];
      const [bx, by] = [n.span.b[0] * T, n.span.b[1] * T];
      line(c, ax, ay, bx, by, 1.8, p.ink, r, { taper: 0.02 });
      for (const [x, y] of [[ax, ay], [bx, by]]) line(c, x - 7, y + 7, x + 7, y - 7, 2.6, p.ink, r, { taper: 0.2 });
      const v = Math.abs(bx - ax) < 4;
      write(c, n.span.text, (ax + bx) / 2 + (v ? 12 : 0), (ay + by) / 2 - (v ? -8 : 12), size * 0.9, p.ink, { align: v ? 'left' : 'center' });
    }
    const x = n.at[0] * T;
    const y = n.at[1] * T;
    c.save();
    if (grav < 0) {
      // Same place, the other way up.
      c.font = `${size}px "La Belle Aurore", cursive`;
      const w = Math.max(...text.map((s) => c.measureText(s).width), 1);
      const h = text.length * size * 1.02;
      c.translate(x + w / 2, y - size * 0.5 + h / 2);
      c.rotate(Math.PI);
      c.translate(-(x + w / 2), -(y - size * 0.5 + h / 2));
    }
    text.forEach((s, k) => write(c, s, x + k * 9, y + k * size * 1.02, size, p.ink, { rot: n.rot ?? 0 }));
    c.restore();
    if (n.to) {
      const q = curvePts([[n.to.from[0] * T, n.to.from[1] * T], [n.to.via[0] * T, n.to.via[1] * T], [n.to.end[0] * T, n.to.end[1] * T]], 16);
      stroke(c, q, 2.3, p.ink, r, { taper: 0.1, wob: 1.2 });
      const e = q[q.length - 1];
      const b = q[q.length - 3];
      const an = Math.atan2(e[1] - b[1], e[0] - b[0]);
      for (const s of [-0.5, 0.55]) line(c, e[0], e[1], e[0] - Math.cos(an + s) * 19, e[1] - Math.sin(an + s) * 19, 2.3, p.ink, r, { taper: 0.05, taperEnd: 0.5 });
    }
  }
  void arcPts;
}
