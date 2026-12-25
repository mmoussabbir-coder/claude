// The opening of a chapter: its poster covers the change of room, and goes up as soon as she can play. A narrow slip
// at the top says its name a little longer.

import type { GameSimulation } from '../../simulation';
import { pick, sectorLabel } from '../../i18n';
import { campaignStyle } from '../../style';
import { WHITE, chapterNumber, clamp01, inksOf, chapterOf, noticeFont, typeFont, canvas, T, type Ctx } from './ink';
import { CAP_HEIGHT, Press } from './press';
import { still } from '../pen';
import { bearing, fan, fins, flange, gear, shackle, stamp, strip, washer } from './parts';

const card = { letter: '', t0: 0, leaving: -1, last: 0, enabled: true, held: false, covering: false, img: null as HTMLCanvasElement | null, key: '' };
/** Seconds: the poster only hides the change of room. */
const HOLD = 0.35;
const LATEST = 1.2;
const SLIP = 2.6;

/** The title screen runs the game behind it: no chapter card there. */
export function setCards(on: boolean): void {
  card.enabled = on;
  if (!on) {
    card.letter = '';
    card.covering = false;
    document.documentElement.removeAttribute('data-poster');
  }
}

/** Kept down while the story names the chapter. */
export function holdChapterCard(on: boolean): void {
  if (on && !card.held && card.leaving >= 0) {
    card.leaving = -1;
    card.t0 = performance.now() / 1000;
  }
  if (!on && card.held && card.leaving < 0) card.leaving = performance.now() / 1000;
  card.held = on;
}

export function stepChapterCard(sim: GameSimulation): void {
  if (!card.enabled) return;
  // A room tried alone, or a world of one's own, opens no chapter.
  const letter = sim.continuousRegions.length ? chapterOf(sim.currentRegionId ?? '') : '';
  const now = performance.now() / 1000;
  if (letter !== card.letter) {
    card.letter = letter;
    card.t0 = now;
    card.leaving = -1;
  }
  const age = now - card.t0;
  if (card.held) return;
  // Nor does it go up blank: when nothing told of this chapter before (a game opened there), it is still being printed.
  const printed = card.img !== null && card.key.split('|')[0] === card.letter;
  if (card.leaving < 0 && age > (printed ? HOLD : LATEST) && !sim.portalJump) card.leaving = now;
}

const NAMES: Record<string, (p: Press) => void> = {
  c: (p) => { stamp(p.a, washer(7.4, 2.5, 0.8, -2), 20.4, 7.2); stamp(p.b, washer(3.2, 1.5, 0.4, -0.5), 11, 12.6); },
  d: (p) => { stamp(p.a, washer(6.6, 1.8, 0, 2), 21, 8.4); stamp(p.b, strip(15, 1.1, 9, 0.24), 21, 2.6, 0.32); },
  e: (p) => { stamp(p.a, gear(7.2, 14, 0.95, 1.5, 5), 20.8, 7.4, 0.1); stamp(p.b, gear(3.8, 9, 0.8, 1), 11.8, 12.4, 0.2); },
  f: (p) => { stamp(p.a, fan(7.4, 7, 1.3), 20.6, 7.6, 0.2); stamp(p.b, washer(3.4, 2.8), 12, 12.2); },
  g: (p) => { stamp(p.a, strip(20, 2.6, 7, 0.7, true), 20, 5, -0.1); stamp(p.b, gear(5, 10, 1, 1.6), 20, 11); },
  h: (p) => { stamp(p.a, washer(7.2, 4.4, 1.4, 0.6), 20.6, 7.6); stamp(p.b, washer(4.4, 1.2, -1.8, 0), 13, 11.4); },
  i: (p) => { stamp(p.a, bearing(7.2, 9), 20.6, 7.6); stamp(p.b, fins(9, 5, 7), 13, 12); },
  j: (p) => { stamp(p.a, strip(16, 5, 14, 0.2, true), 20, 5.5, -0.06); stamp(p.b, strip(16, 5, 11, 0.26, true), 18.6, 10.8, 0.05); },
  k: (p) => { stamp(p.a, fins(15, 11, 11), 20.6, 7.6); stamp(p.b, flange(5, 3, 10, 0.34), 14, 11.6); },
  l: (p) => { stamp(p.a, flange(7.4, 1.4, 12, 1), 20.6, 7.6); stamp(p.b, fan(4, 8, 0.7), 12.6, 12); },
  m: (p) => { stamp(p.a, bearing(7.4, 13), 20.6, 7.6, 0.1); stamp(p.b, washer(10.5, 10), 20.6, 7.6); },
  n: (p) => { stamp(p.a, washer(6.6, 0), 21, 7); stamp(p.b, shackle(3.6, 1.2, 3.4), 14.4, 8.6, 0.5); },
};

/** The colours of a chapter's poster, without its words: printed ahead of time, a strip per step. */
let sheet: { key: string; img: HTMLCanvasElement | null; work: Generator<void> } | null = null;
function sheetFor(letter: string, w: number, h: number, a: number): NonNullable<typeof sheet> {
  const key = `${letter}|${w}x${h}|${a}`;
  if (sheet?.key === key) return sheet;
  const own = { key, img: null } as NonNullable<typeof sheet>;
  own.work = (function* () {
    const u = h / (16 * T);
    const press = new Press(w / u, h / u, a * u, 0);
    NAMES[letter]?.(press);
    yield;
    const [cv, g] = canvas(w * a, h * a);
    yield* press.run(g, inksOf(letter), false);
    press.clear();
    own.img = cv;
  })();
  return (sheet = own);
}
/** Prints a little of the poster of the chapter a room opens. True once there is nothing left to do. */
export function prepareCard(roomId: string, w: number, h: number, a: number): boolean {
  const letter = chapterOf(roomId);
  if (!card.enabled || !letter || letter === card.letter || campaignStyle(roomId) !== 'affiche') return true;
  const own = sheetFor(letter, w, h, a);
  return Boolean(own.img) || Boolean(own.work.next().done);
}

function nameOf(sim: GameSimulation, letter: string): string {
  const region = sim.continuousRegions.find((g) => chapterOf(g.id) === letter);
  return (region ? sectorLabel(region.name, region.zone) || region.name.split(' — ')[0] : sim.level.name).toUpperCase().replace(/’/g, "'");
}

/** Number and name on a slip pasted along the top edge, between the counters and the plan. */
function drawSlip(c: Ctx, sim: GameSimulation, w: number, age: number): void {
  const k = inksOf(card.letter);
  const shown = Math.min(1, age / 0.18) * Math.min(1, (SLIP - age) / 0.25);
  if (shown <= 0) return;
  const name = nameOf(sim, card.letter);
  const num = String(chapterNumber(card.letter));
  c.save();
  c.font = typeFont(27, 0);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  const nw = c.measureText(num).width + 26;
  const tw = c.measureText(name).width + 30;
  c.translate((w - nw - tw) / 2, -44 * (1 - shown));
  c.fillStyle = k.a;
  c.fillRect(0, 0, nw, 40);
  c.fillStyle = WHITE;
  c.fillRect(nw, 0, tw, 40);
  c.fillText(num, 13, 30);
  c.fillStyle = '#15100f';
  c.fillText(name, nw + 15, 30);
  c.restore();
}

/** Paints the chapter's poster for a screen of this size, in device px. */
/** Null while the press is still at work: a few milliseconds of it per image. */
function build(sim: GameSimulation, letter: string, w: number, h: number, a: number): HTMLCanvasElement | null {
  const k = inksOf(letter);
  const u = h / (16 * T);
  const cols = w / (T * u);
  const s = a * u;
  const printed = sheetFor(letter, w, h, a);
  for (const t = performance.now(); !printed.img; ) {
    if (printed.work.next().done) break;
    if (performance.now() - t > 8) return null;
  }
  if (!printed.img) return null;
  const name = nameOf(sim, letter);
  const [cv, g] = canvas(w * a, h * a);
  g.drawImage(printed.img, 0, 0);
  g.setTransform(s, 0, 0, s, 0, 0);
  // Number, as tall as the sheet allows; name along the bottom.
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.font = typeFont(100, 0);
  const size = Math.min(2.7, ((cols - 2) / (g.measureText(name).width / 100)) * CAP_HEIGHT);
  const base = 14.9;
  const num = String(chapterNumber(letter));
  g.fillStyle = k.key;
  g.font = typeFont((9.4 * T) / CAP_HEIGHT, 0);
  g.fillText(num, 0.7 * T, 10.4 * T);
  g.font = typeFont((size * T) / CAP_HEIGHT, 0);
  g.fillText(name, 0.85 * T, base * T);
  g.font = noticeFont(0.42 * T);
  g.fillText(pick(['THÉÂTRE LE CONTREPOIDS', 'LE CONTREPOIDS THEATRE']), 0.9 * T, 15.65 * T);
  g.textAlign = 'right';
  g.fillText(pick([`DOUBLURE N° ${sim.deaths + 1}`, `UNDERSTUDY NO. ${sim.deaths + 1}`]), (cols - 0.9) * T, 15.65 * T);
  return cv;
}

export function drawChapterCard(c: Ctx, sim: GameSimulation, w: number, h: number): void {
  if (!card.enabled) return;
  if (!card.letter) {
    if (card.covering) document.documentElement.toggleAttribute('data-poster', (card.covering = false));
    return;
  }
  const now = performance.now() / 1000;
  const out = card.leaving < 0 ? 0 : clamp01((now - card.leaving) / 0.42);
  // The control strip belongs to the room's sheet: it waits under the poster.
  const up = out < 0.5;
  if (up !== card.covering) {
    card.covering = up;
    document.documentElement.toggleAttribute('data-poster', up);
  }
  if (out >= 1) {
    const age = now - card.leaving - 0.42;
    if (age < SLIP) drawSlip(c, sim, w, age);
    return;
  }
  const a = c.getTransform().a;
  const key = `${card.letter}|${w}x${h}|${a}|${sim.deaths}|${document.fonts?.status}`;
  if (card.key !== key || !card.img) {
    const img = build(sim, card.letter, w, h, a);
    // The one shown until now stays, if it is the same chapter: only a number has changed on it.
    if (img || card.key.split('|')[0] !== card.letter) card.img = img && still(img);
    if (img) card.key = key;
  }
  const e = out * out;
  c.save();
  c.translate(0, -e * (h + 30));
  c.fillStyle = WHITE;
  c.fillRect(0, h - 2, w, 18);
  if (card.img) c.drawImage(card.img, 0, 0, w, h);
  else {
    // The bare paper first, for a few images.
    c.fillStyle = inksOf(card.letter).stock;
    c.fillRect(0, 0, w, h);
  }
  c.restore();
}
