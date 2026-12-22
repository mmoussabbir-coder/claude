// A player outside the game: the same drawing as on the stage, for the lobby, the HUD, the map and the race results.

import type { GameStyle } from '../style';
import type { ZoneId } from '../types';
import { drawNova as printNova, drawPart, STAND } from './affiche/nova';
import { inksOf, letterOf, whenType } from './affiche/ink';
import { PRINT, pageOf } from './encre/ink';
import { drawDab, drawNova as inkNova, type Pose } from './encre/nova';
import type { PlayerMark } from './players';
import { GELS } from './theatre/gels';
import { enamelled, paintPuppet, paintShade, REST, SKIN } from './theatre/puppet';

type Ctx = CanvasRenderingContext2D;

const STILL: Pose = { facing: 1, flip: 1, tilt: 0, state: 'idle', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: true, charge: false, time: 0, take: 0 };

/** Draws her whole, standing, centred like her hitbox (about 64 px tall at scale 1). */
export function drawPlayer(c: Ctx, look: GameStyle, mark: PlayerMark, x: number, y: number, o: { scale?: number; facing?: number; flip?: number; t?: number } = {}): void {
  const { scale = 1, facing = 1, flip = 1 } = o;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  if (look === 'affiche') printNova(c, STAND, 0, 0, facing, flip, { mark });
  if (look === 'theatre') {
    c.scale(facing, flip);
    paintPuppet(c, REST, enamelled(SKIN(1, true), mark), 1, { straight: [facing, flip] });
  }
  if (look === 'encre') {
    inkNova(c, 0, 0, { ...STILL, facing, flip, mark }, '#fffdf3');
    drawDab(c, mark, 0, -48 * flip);
  }
  c.restore();
}

/** Her head alone, about `size` px wide, for small places. */
export function drawToken(c: Ctx, look: GameStyle, mark: PlayerMark, x: number, y: number, size: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size / 46, size / 46);
  if (look === 'affiche') drawPart(c, mark, { trap: true });
  if (look === 'theatre') {
    c.scale(0.94, 0.94);
    c.translate(0, 12);
    paintShade(c, enamelled(SKIN(1, false), mark), 1, 0.6);
  }
  if (look === 'encre') {
    // Head and scarf; her number on its dab, over the shoulder.
    c.save();
    c.beginPath();
    c.rect(-40, -40, 80, 58);
    c.clip();
    c.scale(0.78, 0.78);
    inkNova(c, -3, 14, { ...STILL, mark }, '#fffdf3');
    c.restore();
    drawDab(c, mark, 11, 14, 0.92, '#fffdf3');
  }
  if (look === 'neon') {
    c.fillStyle = mark.ink;
    c.beginPath();
    c.roundRect(-20, -14, 40, 28, 8);
    c.fill();
    c.fillStyle = '#0b1024';
    c.font = '800 20px "JetBrains Mono", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`P${mark.n}`, 0, 1);
  }
  c.restore();
}

/** What a look's players stand in front of in a room: the middle tone of its paper or its stage. */
export function groundOf(look: GameStyle, room?: { id: string; zone: ZoneId } | null): string {
  if (look === 'theatre') return GELS[room?.zone ?? 0].flats[0];
  if (look === 'affiche') return inksOf(room ? letterOf(room.id, room.zone) : 'g').stock;
  if (look === 'encre') return pageOf(room?.id, room?.zone ?? 0).paper;
  return '#0e1530';
}

/** Calls back once the type the numbers are set in is there (at once, then again if it was not). */
export function whenNumbers(look: GameStyle, fn: () => void): () => void {
  let on = true;
  const again = () => void (on && fn());
  fn();
  if (look === 'affiche') whenType(again);
  const face = look === 'theatre' ? '20px "League Gothic"' : look === 'encre' ? `20px ${PRINT}` : null;
  if (face) void document.fonts.load(face, '12345678').then(again, () => undefined);
  return () => void (on = false);
}
