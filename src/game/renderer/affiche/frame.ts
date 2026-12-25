// One frame of the game, printed: the posters, what moves on them, the world, Nova, and the sheets that pass in
// front (a new copy, a new chapter).

import { eachSticky } from '../sticky';
import { drawGlue } from './tiles';
import type { GameSimulation, PlayerState } from '../../simulation';
import { drawFallen } from '../fallen';
import { drawBoards, drawChalk, drawTeeth } from '../faceTiles';
import type { GravityRenderer } from '../../renderer';
import { TILE_SIZE, TileType, ZONES, type RenderPipelineFlags, type ZoneTheme } from '../../types';
import { MAX_PARTICLES } from '../../simulation';
import { getPortalSeams } from '../../portalSeams';
import { windStreamCells } from '../precisionFx';
import { redrawn, still } from '../pen';
import { BLACK, BLUE, canvas, CHAPTERS, RED, UNDER, WHITE, chapterNumber, clamp01, easeOut, inks, inksOf, letterOf, noticeFont, typeFont, useInks, T, type Ctx } from './ink';
import { drawMovers } from './moving';
import { drawNova, drawTag, poseOf, robeOf, STAND, type Pose } from './nova';
import { drawGravChargeCue, windStrips } from './things';
import { drawCompany, drawSpark, guestOf } from '../company';
import { playerPowers, screenPowers, shotPowers, untouchable } from '../powers';
import { AFFICHE_POWERS } from './powers';
import { fallenOf, markOf, markOfTrail } from '../players';
import { layOutside, layPart, spoil, useGlass, spoiledOf, titleOf, visibleSheets, type Sheet, type View } from './sheets';
import { drawChapterCard, stepChapterCard } from './cards';
import { facesNow, topSide } from '../faces';
import { rgbOf } from '../helpers';
import { layFaces } from './tear';

/** Seconds the squeegee takes from the old floor to the new one. */
const PULL = 0.3;

const press = { up: 0 as 0 | 1, t0: -10, lastTime: -1, deadAt: -1, pose: { ...STAND } as Pose, copyOf: '' };

/** Number of the Nova now at work: one more than the copies already spoiled. */
export const copyNumber = (sim: GameSimulation): number => sim.deaths + 1;

export function renderPoster(r: GravityRenderer, ctx: Ctx, sim: GameSimulation, viewW: number, viewH: number, flags: RenderPipelineFlags): void {
  const base = ctx.getTransform();
  // With the card, `ctx` is the pen: glass.ink() before what is drawn with it, and the sheets go under.
  const glass = r.glass && r.glass.works && r.glassOn ? r.glass : null;
  if (r.glass) r.glass.used = !!glass;
  if (glass) {
    glass.begin(ctx.canvas.width, ctx.canvas.height);
    ctx = glass.pen;
    ctx.setTransform(base);
  }
  useGlass(glass);
  const a = base.a || 1;
  const z = Math.max(0.65, Math.min(2, sim.cameraZoom || 1));
  const w = viewW / z;
  const h = viewH / z;
  const amp = flags.screenShake === false ? 0 : sim.trauma * sim.trauma * 8;
  const snap = (v: number) => Math.round(v * a) / a;
  const camX = snap(sim.camera.x + (viewW - w) / 2 + (amp > 0.2 ? (Math.random() - 0.5) * 2 * amp : 0));
  const camY = snap(sim.camera.y + (viewH - h) / 2 + (amp > 0.2 ? (Math.random() - 0.5) * 2 * amp : 0));
  r.audioFrames.camCX = camX + w * 0.5;
  r.audioFrames.halfW = Math.max(200, w * 0.5);
  const theme = ZONES[sim.level.zone];
  const faces = facesNow(sim);
  const k = useInks(sim, faces ? topSide(faces) : 0);
  const v: View = { camX, camY, w, h, scale: a };
  const now = sim.worldTime;

  if (now < press.lastTime - 0.05) press.t0 = now - 10;
  press.lastTime = now;
  const p = sim.player;
  const up: 0 | 1 = p.gravDir < 0 ? 1 : 0;
  if (up !== press.up) {
    press.up = up;
    press.t0 = sim.celesteRespawn ? now - 10 : now;
  }

  // 1. The sheets.
  ctx.save();
  ctx.setTransform(z, 0, 0, z, 0, 0);
  if (glass) glass.zoom = z;
  if (glass) {
    glass.zoom = z;
    glass.plain([0, 0, w * a + 2, h * a + 2], ...rgbOf(k.key));
  } else {
    ctx.fillStyle = k.key;
    ctx.fillRect(0, 0, w * a + 2, h * a + 2);
  }
  if (!faces) layOutside(ctx, sim, v);
  const printed = visibleSheets(sim, v);
  // What is drawn on the sheets later on wears the inks of the one on top.
  const sheets = faces && topSide(faces) ? printed.map((s) => ({ ...s, inks: s.under })) : printed;
  const pull = clamp01((now - press.t0) / PULL);
  if (faces) layFaces(ctx, printed, faces, now, v, glass, (side) => layOutside(ctx, sim, v, side));
  else if (pull >= 1) for (const s of sheets) layPart(ctx, s, press.up, v);
  else {
    // Gravity is reversed: the squeegee is pulled toward the new floor, and the sheet behind it is printed anew.
    const H = h * a;
    const e = pull * pull * (3 - 2 * pull);
    const y = press.up ? H * (1 - e) : H * e;
    for (const s of sheets) {
      layPart(ctx, s, press.up, v, press.up ? y : 0, press.up ? H : y);
      layPart(ctx, s, press.up ? 0 : 1, v, press.up ? 0 : y, press.up ? y : H);
    }
    const bar = 22 * a;
    glass?.ink();
    ctx.fillStyle = k.w;
    ctx.fillRect(0, y - bar / 2, w * a, bar);
    ctx.fillStyle = k.ab;
    ctx.fillRect(0, press.up ? y - bar / 2 : y + bar / 2 - bar * 0.3, w * a, bar * 0.3);
  }
  ctx.restore();
  if (glass) {
    glass.zoom = 1;
    glass.ink();
  }

  ctx.save();
  if (z !== 1) ctx.scale(z, z);
  ctx.translate(-camX, -camY);
  for (const s of sheets) drawMovers(ctx, sim, s, press.up === 1);
  for (const s of sheets) drawSpoiled(ctx, s);
  drawFields(ctx, sim, v);
  for (const s of sheets) drawExitSigns(ctx, sim, s);

  eachSticky(sim, camX, camY, w, h, (x, y, open) => drawGlue(ctx, x, y, open));

  // 2. The world and Nova.
  const face = { x: camX, y: camY, w, h };
  drawBoards('affiche', ctx, sim, face);
  drawTeeth(sim, face, (x, y, rot) => r.drawSpikeTile(ctx, x, y, rot, theme, now));
  drawChalk('affiche', ctx, sim, face);
  drawFallen('affiche', ctx, sim, face);
  r.deferPlayer = true;
  r.drawWorldPass3(ctx, sim, theme, camX, w, camY, h);
  r.deferPlayer = false;
  drawSeams(ctx, sim, v);
  shotPowers(AFFICHE_POWERS, ctx, sim);
  if (!r.hidePlayer) playerPowers(AFFICHE_POWERS, ctx, sim);
  r.drawPlayerLayer(ctx, sim, theme);
  drawCompany(r, ctx, sim, { x: camX, y: camY, w, h });
  r.drawActors(ctx, sim, camX, camY, w, h);
  ctx.restore();

  if (sim.players.some((pl) => pl.hackedEnemyId !== null) && sim.outcome === 'none') {
    ctx.save();
    if (z !== 1) ctx.scale(z, z);
    r.drawNeuralHackScreenHUD(ctx, sim, camX, camY, w, h);
    ctx.restore();
  }

  // 3. What passes in front.
  screenPowers(r, ctx, sim, viewW, viewH);
  if (sim.portalJump) drawPortalSheet(ctx, sim, camX, camY, z, viewW, viewH);
  if (sim.celesteRespawn) drawNewCopy(ctx, sim, viewW, viewH);
  stepChapterCard(sim);
  drawChapterCard(ctx, sim, viewW, viewH);
  glass?.ink();
  r.last?.(ctx);
  glass?.end();
  // Everything that keeps a copy of the set has read it by now.
  sim.autoTileDirty = false;
}

/* ------------------------------------------------------------------ on the sheet */

/** Copies spoiled in this room stay on its sheet, in the pale ink, where each one stopped. */
function drawSpoiled(c: Ctx, s: Sheet): void {
  const list = spoiledOf(s.room.id);
  if (!list.length) return;
  c.font = noticeFont(12);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const m of list) {
    drawNova(c, SPOILED, m.x, m.y, m.facing, m.flip, { flat: s.inks.ab });
    c.fillStyle = s.inks.ab;
    c.fillText(`${m.n}`, m.x, m.y - 44 * m.flip);
  }
}
const SPOILED: Pose = { ...STAND, gx: 0, gy: 0, headX: 3, headY: -14, hbx: -15, hfx: 13, hby: 9, hfy: 8, f1x: -11, f2x: 8, f1y: 21, f2y: 17, bend: 0.4 };

/** Zero gravity and moving air: flat ink over the cells they fill. */
export function drawFields(c: Ctx, sim: GameSimulation, v: View): void {
  const k = inks();
  const t = sim.worldTime;
  const reach = 12;
  const c0 = Math.max(0, Math.floor(v.camX / T) - reach);
  const c1 = Math.min(sim.level.cols - 1, Math.ceil((v.camX + v.w) / T) + reach);
  const r0 = Math.max(0, Math.floor(v.camY / T) - reach);
  const r1 = Math.min(sim.level.rows - 1, Math.ceil((v.camY + v.h) / T) + reach);
  const zg = (col: number, row: number) => sim.tiles[row]?.[col] === TileType.ANTIGRAV;
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      const tile = sim.tiles[row][col];
      if (tile === TileType.WIND) windStrips(c, col, row, sim.rotations[row]?.[col] ?? 0, windStreamCells(sim, col, row), t);
      else if (tile === TileType.ANTIGRAV) {
        const x = col * T;
        const y = row * T;
        // Bare paper: no ink holds here. The two negative chapters have light walls, so there it is ink.
        c.fillStyle = k.stock === CHAPTERS.h.stock || k.stock === CHAPTERS.m.stock || k.stock === UNDER.e.stock ? k.b : k.w;
        c.fillRect(x, y, T, T);
        // Rings that rise: nothing holds them down.
        const u = (t * 0.22 + ((col * 7 + row * 3) % 11) / 11) % 1;
        c.fillStyle = BLUE;
        c.beginPath();
        const cy = y + T - 11 - u * (T - 22);
        const r = 10 * Math.min(1, u * 7, (1 - u) * 7);
        c.arc(x + T / 2, cy, r, 0, Math.PI * 2);
        c.arc(x + T / 2, cy, r * 0.58, 0, Math.PI * 2, true);
        c.fill();
        const e = 5;
        const solid = (cc: number, rr: number) => zg(cc, rr) || sim.tiles[rr]?.[cc] === TileType.SOLID;
        if (!solid(col, row - 1)) c.fillRect(x, y, T, e);
        if (!solid(col, row + 1)) c.fillRect(x, y + T - e, T, e);
        if (!solid(col - 1, row)) c.fillRect(x, y, e, T);
        if (!solid(col + 1, row)) c.fillRect(x + T - e, y, e, T);
      }
    }
  }
}

/** Wayfinding by the way out: the number of the next room, and an arrow to it. Painted on the wall, not lit. */
function drawExitSigns(c: Ctx, sim: GameSimulation, s: Sheet): void {
  const next = sim.continuousRegions[s.room.sheet];
  if (!next || letterOf(next.id, next.zone) !== s.room.letter) return;
  const g = s.region;
  const right = next.localCol0 >= g.c0 + g.cols;
  if (!right) return;
  // The opening on the right side, and the wall just above it.
  let row = -1;
  for (let r = g.r0 + g.rows - 1; r > g.r0; r--) if (sim.tiles[r]?.[g.c0 + g.cols - 1] === TileType.AIR && sim.tiles[r - 1]?.[g.c0 + g.cols - 1] === TileType.SOLID) row = r;
  if (row < 0 || sim.tiles[row - 1]?.[g.c0 + g.cols - 2] !== TileType.SOLID) return;
  const x = (g.c0 + g.cols) * T;
  const y = row * T;
  c.fillStyle = s.inks.w;
  c.font = typeFont(34, 0);
  c.textAlign = 'right';
  c.textBaseline = 'alphabetic';
  c.fillText(String(s.room.sheet + 1), x - 48, y - 18);
  c.fillRect(x - 42, y - 33, 18, 8);
  c.beginPath();
  c.moveTo(x - 26, y - 43);
  c.lineTo(x - 9, y - 29);
  c.lineTo(x - 26, y - 15);
  c.fill();
}

/* --------------------------------------------------------------------- effects */

/** Offcuts instead of sparks: round chips of the room's inks that shrink as they fly. */
export function drawChips(c: Ctx, sim: GameSimulation): void {
  const k = inks();
  const colors = [k.a, k.w, k.ab];
  for (let j = 0; j < 3; j++) {
    c.fillStyle = colors[j];
    c.beginPath();
    for (let i = j; i < MAX_PARTICLES; i += 6) {
      const pt = sim.particles[i];
      if (!pt.active) continue;
      const rad = Math.max(0.5, pt.size * 1.25 * clamp01(pt.life / pt.maxLife));
      c.moveTo(pt.x + rad, pt.y);
      c.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
    }
    c.fill();
  }
  c.fillStyle = k.key;
  for (const db of [...sim.enemyDebris, ...sim.crackBreakAnims.map((b) => ({ ...b, w: b.size, h: b.size * 0.75 }))]) {
    const s = clamp01((db.life / Math.max(0.01, db.maxLife)) * 1.6);
    c.save();
    c.translate(db.x, db.y);
    c.rotate(db.rot);
    c.fillRect((-db.w * s) / 2, (-db.h * s) / 2, db.w * s, db.h * s);
    c.restore();
  }
}

export function drawWords(c: Ctx, sim: GameSimulation): void {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = typeFont(17, 0);
  for (const ft of sim.floatingTexts) {
    if (ft.life / Math.max(0.01, ft.maxLife) < 0.08) continue;
    c.strokeStyle = WHITE;
    c.lineWidth = 7;
    c.strokeText(ft.text, ft.x, ft.y);
    c.fillStyle = BLACK;
    c.fillText(ft.text, ft.x, ft.y);
  }
}

/* ------------------------------------------------------------------------ Nova */

export function drawNovaLayer(this: GravityRenderer, c: Ctx, sim: GameSimulation, _theme: ZoneTheme): void {
  if (this.hidePlayer) return;
  const k = inks();
  const t = sim.worldTime;
  if (sim.players.length === 1 && sim.ghostPose) {
    const g = sim.ghostPose;
    drawNova(c, { ...STAND, gx: 0.8 }, g.x, g.y, g.facing, g.gravDir, { flat: k.b });
  }
  const cr = sim.celesteRespawn;
  if (cr) {
    const p = fallenOf(sim.players, cr.deathX, cr.deathY);
    if (press.deadAt !== sim.deaths) {
      press.deadAt = sim.deaths;
      press.pose = poseOf(sim, p, false);
      const roomId = sim.getRegionAtPixel(cr.deathX, cr.deathY)?.id ?? sim.currentRegionId ?? '';
      spoil(roomId, { x: cr.deathX, y: cr.deathY, flip: p.visualFlip < 0 ? -1 : 1, facing: p.facing, n: sim.deaths });
    }
    if (cr.phase === 'burst') {
      // Her plates come apart: the red one shows, that was never meant to.
      const u = easeOut(clamp01((cr.timer + 0.05) / 0.17));
      const o = press.pose;
      const f = p.facing;
      const fl = p.visualFlip < 0 ? -1 : 1;
      const mark = markOf(p);
      drawNova(c, o, cr.deathX - f * 20 * u, cr.deathY - 9 * u, f, fl, { flat: RED, mark });
      drawNova(c, o, cr.deathX + f * 17 * u, cr.deathY + 6 * u, f, fl, { flat: mark?.ink ?? BLUE, mark });
      drawNova(c, o, cr.deathX, cr.deathY, f, fl, { flat: u < 0.35 ? WHITE : BLACK, mark });
    } else for (const pl of sim.players) drawPull(c, sim, pl, clamp01(cr.timer / Math.max(0.01, cr.duration)), cr.targetGravDir);
    return;
  }
  // Dash: the plates of her copy slide out of register behind her.
  sim.afterimages.forEach((ai, i) => {
    if (ai.alpha < 0.1) return;
    drawNova(c, DASH, ai.x, ai.y, ai.facing, ai.flip < 0 ? -1 : 1, { flat: [markOfTrail(ai)?.ink ?? k.a, k.w, k.ab][i % 3], mark: markOfTrail(ai) });
  });
  const one = (pl: PlayerState, waits: boolean, number: number): void => {
    const mark = markOf(pl);
    const o = poseOf(sim, pl, false);
    const robe = robeOf(sim, pl);
    if (waits) {
      // Waiting to be fetched: punched out on a disc of white paper, edged in her ink.
      c.fillStyle = mark?.pale ? BLACK : mark?.ink ?? BLACK;
      c.beginPath();
      c.arc(pl.x, pl.y, 41, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = WHITE;
      c.beginPath();
      c.arc(pl.x, pl.y, 36, 0, Math.PI * 2);
      c.fill();
      drawNova(c, o, pl.x, pl.y, pl.facing, 0.8, { mark, trap: false });
      return;
    }
    if (pl.teslaSurf && mark) return drawSpark(c, 'affiche', pl, mark, t);
    if (pl.teslaSurf) return AFFICHE_POWERS.current(c, pl, t);
    if (pl.freezeTimer > 0) {
      c.strokeStyle = WHITE;
      c.lineWidth = 5;
      c.beginPath();
      c.arc(pl.x, pl.y, 40, 0, Math.PI * 2);
      c.stroke();
    }
    // The first quarter second after a return, the last plate is still settling.
    const fresh = pl.invuln > 0.5 && sim.deaths > 0 ? (pl.invuln - 0.5) / 0.4 : 0;
    drawTag(c, sim, pl, o, mark ? Number(mark.n) : number, mark?.ink);
    if (pl.dashTimer > 0) {
      const dx = pl.dashDirX || pl.facing;
      const dy = pl.dashDirY;
      drawNova(c, o, pl.x - dx * 17, pl.y - dy * 17, pl.facing, pl.visualFlip, { flat: mark?.ink ?? k.ab, trap: false, mark });
      drawNova(c, o, pl.x - dx * 9, pl.y - dy * 9, pl.facing, pl.visualFlip, { flat: WHITE, trap: false, mark });
    }
    // Out through the exit: a smaller and smaller print.
    if (sim.victoryAscension) {
      const s = 1 - 0.82 * clamp01(sim.victoryAscension.timer / Math.max(0.01, sim.victoryAscension.dur));
      c.save();
      c.translate(pl.x, pl.y);
      c.scale(s, s);
      drawNova(c, o, 0, 0, pl.facing, pl.visualFlip, { mark, robe });
      c.restore();
      return;
    }
    const flip = Math.abs(pl.visualFlip) < 0.12 ? 0.12 * Math.sign(pl.visualFlip || 1) : pl.visualFlip;
    if (fresh > 0) {
      const s = fresh * 5;
      drawNova(c, o, pl.x + s, pl.y - s * 0.6, pl.facing, flip, { plates: { blue: true, black: false }, mark });
      drawNova(c, o, pl.x, pl.y, pl.facing, flip, { plates: { blue: false, black: true }, trap: false, mark, robe });
    } else drawNova(c, o, pl.x, pl.y, pl.facing, flip, untouchable(sim, pl) ? { mark, flat: WHITE } : { mark, robe });
    drawGravChargeCue(c, sim, pl.x, pl.y, flip, pl);
  };
  for (const peer of this.remotePeers) one(guestOf(sim, peer), peer.inBubble, peer.deaths + 1);
  // The tag at her hip: which copy she is when she is alone, which player with others.
  for (const pl of sim.players) one(pl, !!pl.bubbleRespawn, copyNumber(sim));
}
const DASH: Pose = { ...STAND, gx: 1, gy: 0, open: 0.8, headX: 9, headY: -11, hbx: -22, hby: 5, hfx: 2, hfy: 13, f1x: -20, f1y: 14, f2x: -12, f2y: 19 };

/** A new copy is pulled: bare paper, then the blue, then the black, each landing nearer its mark. */
function drawPull(c: Ctx, sim: GameSimulation, pl: PlayerState, u: number, flip: number): void {
  const mark = markOf(pl);
  const o = { ...STAND, open: 0.12, gx: 0, gy: 0 };
  if (u > 0.3) drawNova(c, o, pl.x, pl.y, pl.facing, flip, { plates: { blue: false, black: false }, mark });
  if (u > 0.5) {
    const s = (1 - clamp01((u - 0.5) / 0.4)) * 16;
    drawNova(c, o, pl.x + s, pl.y - s * 0.5, pl.facing, flip, { plates: { blue: true, black: false }, trap: false, mark });
  }
  if (u > 0.72) {
    const s = (1 - clamp01((u - 0.72) / 0.28)) * 12;
    drawNova(c, o, pl.x - s, pl.y + s * 0.3, pl.facing, flip, { plates: { blue: false, black: true }, trap: false, mark });
  }
  void sim;
}

/** The next copy's sheet slides over the screen with her number on it, and slides off again. */
function drawNewCopy(c: Ctx, sim: GameSimulation, w: number, h: number): void {
  const cr = sim.celesteRespawn!;
  const frac = clamp01(cr.timer / Math.max(0.01, cr.duration));
  const cov = cr.phase === 'burst' ? clamp01((frac - 0.3) / 0.7) : clamp01(1 - frac / 0.72);
  if (cov <= 0.005) return;
  const k = inks();
  const e = cov * cov * (3 - 2 * cov);
  const dir = cr.wipeDir > 0 ? 1 : -1;
  // In from behind her, out the way she was going.
  const x = cr.phase === 'burst' ? -dir * (1 - e) * (w + 40) : dir * (1 - e) * (w + 40);
  c.save();
  c.translate(x, 0);
  c.fillStyle = BLACK;
  c.fillRect(-14, 0, w + 28, h);
  c.fillStyle = k.w;
  c.fillRect(-8, 0, w + 16, h);
  c.fillStyle = k.stock;
  c.fillRect(24, 24, w - 48, h - 48);
  // With several, it is the number of the one who fell, in her ink: nobody else would know what a copy is.
  const mark = markOf(fallenOf(sim.players, cr.phase === 'burst' ? cr.deathX : cr.targetX, cr.phase === 'burst' ? cr.deathY : cr.targetY));
  const text = mark?.n ?? String(copyNumber(sim));
  const p = bigNumber(text, w - 48, h - 48, k.a, mark?.ink ?? BLUE, c.getTransform().a);
  c.drawImage(p, 24, 24, w - 48, h - 48);
  c.restore();
}

/** Her number as large as the sheet: painted once, then it slides with it. */
let number: { cv: HTMLCanvasElement; g: Ctx; key: string } | null = null;
function bigNumber(text: string, w: number, h: number, under: string, ink: string, s: number): HTMLCanvasElement {
  const key = `${text}|${w}x${h}|${under}|${ink}|${s}`;
  if (number?.key === key) return number.cv;
  if (!number) {
    const [cv, g] = canvas(2, 2);
    number = { cv: still(cv), g, key };
  }
  const { cv, g } = number;
  number.key = key;
  cv.width = Math.round(w * s);
  cv.height = Math.round(h * s);
  g.scale(s, s);
  g.font = typeFont(100, 0);
  const size = Math.min((h * 0.78) / 75, (w * 0.86) / g.measureText(text).width) * 100;
  g.font = typeFont(size, 0);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const y = h / 2 + size * 0.375;
  g.fillStyle = under;
  g.fillText(text, w / 2 + size * 0.028, y - size * 0.022);
  g.fillStyle = ink;
  g.fillText(text, w / 2, y);
  redrawn(cv);
  return cv;
}

/* ----------------------------------------------------------- between two chapters */

/** A way to the next chapter: a round hole in the wall, its paper showing through, its number on it. */
function drawSeams(c: Ctx, sim: GameSimulation, v: View): void {
  if (!sim.continuousRegions.length || !sim.level.precision) return;
  for (const pair of getPortalSeams(sim)) {
    for (const [side, other] of [[pair.a, pair.b], [pair.b, pair.a]] as const) {
      if (side.x < v.camX - 200 || side.x > v.camX + v.w + 200 || side.y1 < v.camY - 200 || side.y0 > v.camY + v.h + 200) continue;
      const letter = letterOf(other.regionId, other.zone);
      const to = inksOf(letter);
      const cy = (side.y0 + side.y1) / 2;
      const ry = (side.y1 - side.y0) / 2;
      c.fillStyle = to.stock;
      c.beginPath();
      c.ellipse(side.x, cy, 62, ry, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = to.a;
      c.beginPath();
      c.ellipse(side.x, cy, 62, ry, 0, 0, Math.PI * 2);
      c.ellipse(side.x, cy, 48, ry * 0.8, 0, 0, Math.PI * 2, true);
      c.fill();
      c.font = typeFont(58, 0);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = to.key;
      c.fillText(String(chapterNumber(letter)), side.x, cy + 3);
    }
  }
}

/** Through the hole: it opens until the next chapter's paper is all there is. */
function drawPortalSheet(c: Ctx, sim: GameSimulation, camX: number, camY: number, z: number, w: number, h: number): void {
  const pj = sim.portalJump!;
  const u = pj.t / pj.half;
  const open = u < 1 ? u * u * (3 - 2 * u) : Math.max(0, 1 - (u - 1) * (u - 1) * (3 - 2 * (u - 1)));
  if (open <= 0.001) return;
  const side = u < 1 ? pj.from : pj.to;
  const sx = (side.x - camX) * z;
  const sy = ((side.y0 + side.y1) / 2 - camY) * z;
  const far = Math.max(Math.hypot(sx, sy), Math.hypot(w - sx, sy), Math.hypot(sx, h - sy), Math.hypot(w - sx, h - sy));
  const to = inksOf(letterOf(pj.to.regionId, pj.to.zone));
  c.fillStyle = to.a;
  c.beginPath();
  c.arc(sx, sy, far * 1.25 * open, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = to.stock;
  c.beginPath();
  c.arc(sx, sy, far * 1.08 * open, 0, Math.PI * 2);
  c.fill();
}

export { titleOf, TILE_SIZE };
