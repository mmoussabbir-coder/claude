// Neural hack visuals: world effects and screen HUD while controlling a unit.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { GameSimulation } from '../simulation';
import { TILE_SIZE } from '../types';
import type { GravityRenderer } from '../renderer';
import { clamp } from './helpers';
import { noteFont, tintOf } from './players';

export function drawNeuralHackWorldFX(this: GravityRenderer, c: CanvasRenderingContext2D, sim: GameSimulation): void {
  const t = sim.worldTime;
  const isMulti = sim.players.length > 1;
  const isEnemyHackedByAny = (id: string) => sim.players.some((pl) => pl.hackedEnemyId === id);

  // 0. Hacked Parasite P-06 temporary injected power nodes (glowing cyan conduit surge ring)
  if (sim.hackPowerNodes.size > 0) {
    for (const [idx, rem] of sim.hackPowerNodes.entries()) {
      const col = idx % sim.level.cols;
      const row = (idx - col) / sim.level.cols;
      const cx = (col + 0.5) * TILE_SIZE;
      const cy = (row + 0.5) * TILE_SIZE;
      const frac = clamp(rem / 6.5, 0, 1);
      c.save();
      c.translate(cx, cy);
      c.strokeStyle = '#38f9d7';
      c.globalAlpha = 0.55 + 0.3 * Math.sin(t * 11 + idx);
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, 0, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
      c.stroke();
      c.globalAlpha = 0.16;
      c.fillStyle = '#38f9d7';
      c.beginPath();
      c.arc(0, 0, 15, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  // 0b. Hacked Lens L-14 Refracted Cyan Prism Beams (multi-bounce laser with bright white-cyan core)
  for (const beam of sim.hackBeams) {
    const alpha = clamp(beam.life / Math.max(0.01, beam.maxLife), 0, 1);
    c.save();
    c.lineCap = 'round';
    for (const seg of beam.segments) {
      // Outer cyan aura
      c.strokeStyle = '#38f9d7';
      c.globalAlpha = alpha * 0.42;
      c.lineWidth = 14 * alpha + 3;
      c.beginPath();
      c.moveTo(seg.x1, seg.y1);
      c.lineTo(seg.x2, seg.y2);
      c.stroke();
      // Crisp inner core
      c.strokeStyle = '#e8fffb';
      c.globalAlpha = alpha * 0.96;
      c.lineWidth = 4.2 * alpha + 1.2;
      c.beginPath();
      c.moveTo(seg.x1, seg.y1);
      c.lineTo(seg.x2, seg.y2);
      c.stroke();
      // Bounce refraction diamond spark at endpoint
      c.fillStyle = '#38f9d7';
      c.globalAlpha = alpha * 0.9;
      c.beginPath();
      c.arc(seg.x2, seg.y2, 6 * alpha + 2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // 1. Deployed SH-05 Aegis Bulwarks, Stunned enemies & Cyan Sync Window Pulse on hackable units
  for (const e of sim.enemies) {
    if (!e.alive) continue;

    // Deployed Friendly Shield SH-05 Aegis Bulwark (14s persistent cover + mirror wall + armored top deck!)
    if (e.kind === 'shield' && e.shieldBulwarkTimer > 0 && !isEnemyHackedByAny(e.id)) {
      const frac = clamp(e.shieldBulwarkTimer / 14.0, 0, 1);
      const pulse = 0.72 + 0.25 * Math.sin(t * 7);
      c.save();
      c.translate(e.x, e.y);
      // Armored cyan top-deck platform bar (shows Nova can stand & jump on it!)
      c.fillStyle = 'rgba(10, 34, 48, 0.92)';
      c.fillRect(-29, -27, 58, 6);
      c.strokeStyle = '#38f9d7';
      c.globalAlpha = 0.95;
      c.lineWidth = 2;
      c.strokeRect(-29, -27, 58, 6);
      // Bright cyan Holographic Aegis Mirror Barrier wall in front
      const wx = e.facing * 24;
      c.strokeStyle = '#38f9d7';
      c.globalAlpha = 0.36 * pulse;
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(wx, -26);
      c.lineTo(wx, 22);
      c.stroke();
      c.strokeStyle = '#e8fffb';
      c.globalAlpha = 0.92;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(wx, -26);
      c.lineTo(wx, 22);
      c.stroke();
      // Radial 14s bulwark timer ring & crisp AEGIS tag
      c.strokeStyle = frac < 0.2 ? '#ffb703' : '#38f9d7';
      c.globalAlpha = 0.8;
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0, 0, 34, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
      c.stroke();
      c.fillStyle = 'rgba(6, 20, 34, 0.92)';
      c.fillRect(-24, -46, 48, 14);
      c.strokeStyle = '#38f9d7';
      c.lineWidth = 1.2;
      c.strokeRect(-24, -46, 48, 14);
      c.fillStyle = '#8affef';
      c.font = noteFont(this.look, 9);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('AEGIS', 0, -39);
      c.restore();
      continue;
    }

    if (e.hackStunTimer > 0) {
      const frac = clamp(e.hackStunTimer / 2.5, 0, 1);
      c.save();
      c.translate(e.x, e.y);
      // Subtle overload stun arc
      c.strokeStyle = '#ffd166';
      c.globalAlpha = 0.85;
      c.lineWidth = 2.6;
      c.beginPath();
      c.arc(0, 0, 32, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
      c.stroke();
      // 3 orbiting cyan-amber static sparks
      for (let i = 0; i < 3; i++) {
        const a = t * 6.5 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(a) * 24;
        const sy = -22 + Math.sin(a * 1.4) * 5;
        c.fillStyle = i % 2 === 0 ? '#38f9d7' : '#ffd166';
        c.beginPath();
        c.arc(sx, sy, 2.8, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#091024';
      c.fillRect(-20, -45, 40, 14);
      c.strokeStyle = '#ffd166';
      c.lineWidth = 1.2;
      c.strokeRect(-20, -45, 40, 14);
      c.fillStyle = '#ffd166';
      c.font = noteFont(this.look, 9);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('STUN', 0, -38);
      c.restore();
      continue;
    }

    // Periodic / active Cyan Sync Window ring on basic hackable units when Hacking is enabled
    if (
      sim.level.abilities.hacking &&
      !isEnemyHackedByAny(e.id) &&
      sim.isEnemyHackable(e)
    ) {
      const pulse = 0.55 + 0.35 * Math.sin(t * 9);
      c.save();
      c.translate(e.x, e.y);
      c.strokeStyle = '#38f9d7';
      c.globalAlpha = pulse * 0.65;
      c.lineWidth = 2;
      c.setLineDash([7, 5]);
      c.beginPath();
      c.arc(0, 0, e.radius + 10 + Math.sin(t * 7) * 2, t * 2.2, t * 2.2 + Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }

  // 2. Diegetic [H] HACK Target Lock Bracket + faint sync line per player on nearest hackable candidate
  for (let pi = 0; pi < sim.players.length; pi++) {
    const p = sim.players[pi];
    if (p.hackedEnemyId !== null || p.hackCandidateId === null) continue;
    const cand = sim.enemies.find((en) => en.id === p.hackCandidateId && en.alive);
    if (!cand || isEnemyHackedByAny(cand.id)) continue;
    const col = isMulti ? tintOf(p) || '#38f9d7' : '#38f9d7';
    const pulse = Math.sin(t * 10) * 2.5;
    const r = cand.radius + 16 + pulse;
    const arm = 9;
    c.save();
    // Faint dashed sync-preview filament from player to target
    c.strokeStyle = col;
    c.globalAlpha = 0.32;
    c.lineWidth = 1.6;
    c.setLineDash([6, 6]);
    c.lineDashOffset = -t * 70;
    c.beginPath();
    c.moveTo(p.x, p.y - 6);
    c.lineTo(cand.x, cand.y);
    c.stroke();
    c.setLineDash([]);

    // 4 crisp corner target brackets
    c.translate(cand.x, cand.y);
    c.globalAlpha = 0.95;
    c.strokeStyle = col;
    c.lineWidth = 2.4;
    const corners: Array<[number, number]> = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [cx, cy] of corners) {
      c.beginPath();
      c.moveTo(cx * r, cy * (r - arm));
      c.lineTo(cx * r, cy * r);
      c.lineTo(cx * (r - arm), cy * r);
      c.stroke();
    }

    // Diegetic HACK tag above target
    const tag = isMulti ? `P${pi + 1} HACK` : '[H] HACK';
    const tagW = isMulti ? 62 : 62;
    const tagY = -r - 18;
    c.fillStyle = 'rgba(7, 16, 32, 0.92)';
    c.fillRect(-tagW * 0.5, tagY - 8, tagW, 16);
    c.strokeStyle = col;
    c.lineWidth = 1.4;
    c.strokeRect(-tagW * 0.5, tagY - 8, tagW, 16);
    c.fillStyle = '#e6fffb';
    c.font = noteFont(this.look, 10);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(tag, 0, tagY + 0.5);
    c.restore();
  }

  // 3. Active Neural Link per player: Trance Halo, Curved Tether, & Controlled Unit Circular Battery Arc
  for (let pi = 0; pi < sim.players.length; pi++) {
    const p = sim.players[pi];
    if (p.hackedEnemyId === null) continue;
    const controlled = sim.enemies.find((en) => en.id === p.hackedEnemyId && en.alive);
    if (!controlled) continue;
    const accent = isMulti ? tintOf(p) || '#38f9d7' : '#38f9d7';
    const danger = p.hackBodyDanger;
    const linkColor = danger ? (Math.sin(t * 22) > 0 ? '#ff3e7f' : '#ffb703') : accent;
    const batRatio = clamp(p.hackBattery / Math.max(0.01, sim.hackMaxBattery), 0, 1);
    const batColor = batRatio < 0.18 ? '#ff3e7f' : batRatio < 0.35 ? '#ffb703' : accent;

    // 3a. Player's Neural Trance Halo (around idle vulnerable body)
    c.save();
    c.translate(p.x, p.y);
    c.strokeStyle = danger ? '#ff3e7f' : accent;
    c.globalAlpha = danger ? 0.9 : 0.72;
    c.lineWidth = 2.2;
    c.setLineDash([8, 5]);
    c.beginPath();
    c.arc(0, 0, 31, t * 2.4, t * 2.4 + Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    // The printed looks have no light to put round her, and more on her head.
    const printed = this.look !== 'neon';
    if (!printed) {
      c.globalAlpha = 0.22;
      c.fillStyle = danger ? '#ff3e7f' : accent;
      c.beginPath();
      c.arc(0, 0, 26, 0, Math.PI * 2);
      c.fill();
    }
    const tagY = printed ? -68 : -49;
    // Clear body tag above player
    c.globalAlpha = 0.95;
    const bTagText = danger ? '! DANGER !' : isMulti ? `P${pi + 1} CORPS` : 'CORPS';
    const bTagW = danger ? 72 : isMulti ? 62 : 52;
    c.fillStyle = danger ? 'rgba(48, 8, 22, 0.94)' : 'rgba(8, 16, 34, 0.9)';
    c.fillRect(-bTagW * 0.5, tagY, bTagW, 15);
    c.strokeStyle = danger ? '#ff3e7f' : accent;
    c.lineWidth = 1.3;
    c.strokeRect(-bTagW * 0.5, tagY, bTagW, 15);
    c.fillStyle = printed ? '#ffffff' : danger ? '#ffd4e4' : '#8affc8';
    c.font = noteFont(this.look, 9);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(bTagText, 0, tagY + 7.5);
    c.restore();

    // 3a-extra. Live cyan aim sightline for hacked Turret T-03, Drone D-02, Coil W-15, Magnet M-11 vortex & Lens L-14 2-bounce preview
    if (controlled.kind === 'turret' || controlled.kind === 'drone' || controlled.kind === 'coil') {
      const ang = controlled.kind === 'coil' ? controlled.strikeAngle : controlled.aimAngle;
      const len = controlled.kind === 'turret' ? 320 : 190;
      const aimX = controlled.x + Math.cos(ang) * len;
      const aimY = controlled.y + Math.sin(ang) * len;
        c.save();
        c.strokeStyle = '#38f9d7';
        c.globalAlpha = 0.48;
        c.lineWidth = 1.8;
        c.setLineDash([8, 6]);
        c.lineDashOffset = -t * 90;
        c.beginPath();
        c.moveTo(controlled.x + Math.cos(ang) * 24, controlled.y + Math.sin(ang) * 24);
        c.lineTo(aimX, aimY);
        c.stroke();
        c.setLineDash([]);
        c.restore();
      } else if (controlled.kind === 'lens' && controlled.state !== 'fire') {
        const prevSegs = sim.previewPrismBeam(controlled.x, controlled.y, controlled.aimAngle);
        c.save();
        c.strokeStyle = '#38f9d7';
        c.globalAlpha = 0.44;
        c.lineWidth = 1.8;
        c.setLineDash([7, 6]);
        c.lineDashOffset = -t * 85;
        for (const seg of prevSegs) {
          c.beginPath();
          c.moveTo(seg.x1, seg.y1);
          c.lineTo(seg.x2, seg.y2);
          c.stroke();
        }
        c.setLineDash([]);
        c.restore();
      } else if (controlled.kind === 'magnet' && (Math.abs(controlled.shellOpen) > 1.5 || controlled.timer > 0)) {
        const pulling = controlled.shellOpen < 0;
        c.save();
        c.strokeStyle = '#38f9d7';
        c.lineWidth = 2;
        for (let ri = 0; ri < 2; ri++) {
          const phase = (t * 2.4 + ri * 0.5) % 1;
          const rad = pulling ? 180 * (1 - phase) + 22 : 24 + 180 * phase;
          c.globalAlpha = 0.55 * Math.sin(phase * Math.PI);
          c.beginPath();
          c.arc(controlled.x, controlled.y, rad, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
      } else if (controlled.kind === 'shield' && controlled.shieldParryTimer > 0) {
        // Bright cyan Aegis Mirror Parry arc showing active projectile reflection window
        const pa = clamp(controlled.shieldParryTimer / 0.5, 0, 1);
        c.save();
        c.translate(controlled.x + controlled.facing * 20, controlled.y);
        c.strokeStyle = '#e8fffb';
        c.globalAlpha = 0.85 * pa;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, 32, controlled.facing > 0 ? -1.1 : Math.PI - 1.1, controlled.facing > 0 ? 1.1 : Math.PI + 1.1);
        c.stroke();
        c.strokeStyle = '#38f9d7';
        c.globalAlpha = 0.45 * pa;
        c.lineWidth = 10;
        c.stroke();
        c.restore();
      } else if (controlled.kind === 'glaive' && controlled.glaiveCharge > 0) {
        // Live curved cyan distance-preview arc while holding [Shift] to charge boomerang range!
        const ch = clamp(controlled.glaiveCharge, 0, 1);
        const dist = 155 + ch * 405;
        const curveSign = controlled.surface > 0 ? -1 : 1;
        const worldW = sim.level.cols * TILE_SIZE;
        const worldH = sim.level.rows * TILE_SIZE;
        const apexX = clamp(controlled.x + controlled.facing * dist, TILE_SIZE + 36, worldW - TILE_SIZE - 36);
        const apexY = clamp(controlled.y + curveSign * 26, TILE_SIZE + 36, worldH - TILE_SIZE - 36);
        const ctrlX = (controlled.x + apexX) * 0.52;
        const ctrlY = clamp((controlled.y + apexY) * 0.5 + curveSign * (82 + ch * 54), TILE_SIZE + 30, worldH - TILE_SIZE - 30);
        c.save();
        c.strokeStyle = '#38f9d7';
        c.globalAlpha = 0.65;
        c.lineWidth = 2.2;
        c.setLineDash([7, 6]);
        c.lineDashOffset = -t * 95;
        c.beginPath();
        c.moveTo(controlled.x, controlled.y);
        c.quadraticCurveTo(ctrlX, ctrlY, apexX, apexY);
        c.stroke();
        c.setLineDash([]);
        // Apex distance marker diamond
        c.translate(apexX, apexY);
        c.fillStyle = '#38f9d7';
        c.globalAlpha = 0.85;
        c.beginPath();
        c.moveTo(0, -7);
        c.lineTo(7, 0);
        c.lineTo(0, 7);
        c.lineTo(-7, 0);
        c.closePath();
        c.fill();
        c.restore();
        // Compact charge gauge under Glaive
        c.save();
        c.fillStyle = 'rgba(7, 18, 32, 0.9)';
        c.fillRect(controlled.x - 24, controlled.y + 28, 48, 6);
        c.fillStyle = ch > 0.8 ? '#8affef' : '#38f9d7';
        c.fillRect(controlled.x - 23, controlled.y + 29, 46 * ch, 4);
        c.restore();
      }

      // 3b. Brief 0.85s connection tether flash on hijack (or red alert if Nova's body is in danger), then clean screen!
      const ex = controlled.x;
      const ey = controlled.y;
      const tetherAlpha = danger ? 0.9 : clamp(p.hackLinkVisualTimer / 0.85, 0, 1);
      if (tetherAlpha > 0.02) {
        const sx = p.x;
        const sy = p.y - 6;
        const dx = ex - sx;
        const dy = ey - sy;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / dist;
        const ny = dx / dist;
        const mx = (sx + ex) * 0.5;
        const my = (sy + ey) * 0.5;
        const sway = Math.sin(t * 5.2) * Math.min(28, dist * 0.12);

        c.save();
        c.lineCap = 'round';
        // Soft wide glow strand
        c.strokeStyle = linkColor;
        c.globalAlpha = 0.22 * tetherAlpha;
        c.lineWidth = 10;
        c.beginPath();
        c.moveTo(sx, sy);
        c.quadraticCurveTo(mx + nx * sway, my + ny * sway, ex, ey);
        c.stroke();

        // Primary dashed neural filament
        c.globalAlpha = 0.88 * tetherAlpha;
        c.lineWidth = 2.4;
        c.setLineDash([12, 7]);
        c.lineDashOffset = -t * 140;
        c.beginPath();
        c.moveTo(sx, sy);
        c.quadraticCurveTo(mx + nx * sway, my + ny * sway, ex, ey);
        c.stroke();
        c.setLineDash([]);

        // 5 streaming white-cyan data packets along quadratic Bezier curve
        for (let i = 0; i < 5; i++) {
          const u = (t * 1.15 + i * 0.2) % 1;
          const inv = 1 - u;
          const qx = inv * inv * sx + 2 * inv * u * (mx + nx * sway) + u * u * ex;
          const qy = inv * inv * sy + 2 * inv * u * (my + ny * sway) + u * u * ey;
          c.globalAlpha = 0.9 * tetherAlpha * Math.sin(u * Math.PI);
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(qx, qy, 3.1, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }

      // 3c. Controlled Enemy Friendly Cyan Aura & Circular Battery Depletion Arc
      c.save();
      c.translate(ex, ey);
      const ringR = controlled.radius + 17;
      // Background track
      c.strokeStyle = 'rgba(10, 22, 42, 0.72)';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, ringR, 0, Math.PI * 2);
      c.stroke();
      // Remaining battery arc
      c.strokeStyle = batColor;
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, 0, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * batRatio);
      c.stroke();
      // Subtle inner friendly ring
      c.strokeStyle = accent;
      c.globalAlpha = 0.45;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(0, 0, ringR - 6, 0, Math.PI * 2);
      c.stroke();
      if (isMulti) {
        c.globalAlpha = 0.95;
        c.fillStyle = 'rgba(8, 16, 34, 0.9)';
        c.fillRect(-16, -ringR - 17, 32, 13);
        c.strokeStyle = accent;
        c.lineWidth = 1.2;
        c.strokeRect(-16, -ringR - 17, 32, 13);
        c.fillStyle = '#e6fffb';
        c.font = noteFont(this.look, 9);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(`P${pi + 1}`, 0, -ringR - 10.5);
      }
      c.restore();
  }
}

export function drawNeuralHackScreenHUD(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): void {
  const t = sim.worldTime;
  const isMulti = sim.players.length > 1;
  const hackingEntries = sim.players
    .map((pl, idx) => ({ pl, idx }))
    .filter(({ pl }) => pl.hackedEnemyId !== null);
  if (hackingEntries.length === 0) return;

  const anyDanger = hackingEntries.some(({ pl }) => pl.hackBodyDanger);
  const frameCol = anyDanger ? '#ff3e7f' : hackingEntries.length === 1 && isMulti ? (tintOf(hackingEntries[0].pl) || '#38f9d7') : '#38f9d7';

  // Subtle viewport corner framing (signals neural remote perspective)
  c.save();
  c.strokeStyle = frameCol;
  c.globalAlpha = anyDanger ? 0.45 + 0.35 * Math.abs(Math.sin(t * 14)) : 0.32;
  c.lineWidth = anyDanger ? 3.5 : 2.2;
  const pad = 12;
  const len = 28;
  const corners: Array<[number, number, number, number]> = [
    [pad, pad, 1, 1],
    [viewW - pad, pad, -1, 1],
    [viewW - pad, viewH - pad, -1, -1],
    [pad, viewH - pad, 1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    c.beginPath();
    c.moveTo(cx, cy + dy * len);
    c.lineTo(cx, cy);
    c.lineTo(cx + dx * len, cy);
    c.stroke();
  }

  // Off-screen (or Danger) Directional Indicator pointing back to each hacking player's vulnerable body!
  for (const { pl, idx } of hackingEntries) {
    const danger = pl.hackBodyDanger;
    const bx = pl.x - camX;
    const by = pl.y - camY;
    const offScreen = bx < 36 || bx > viewW - 36 || by < 36 || by > viewH - 36;
    if (!offScreen && !danger) continue;
    const margin = 52;
    const clampedX = clamp(bx, margin, viewW - margin);
    const clampedY = clamp(by, margin + 44, viewH - margin - 44);
    const ang = Math.atan2(by - clampedY, bx - clampedX);
    const badgeCol = danger ? '#ff3e7f' : isMulti ? (tintOf(pl) || '#38f9d7') : '#38f9d7';

    c.save();
    c.translate(clampedX, clampedY);
    c.globalAlpha = 0.96;
    if (offScreen) {
      c.save();
      c.rotate(ang);
      c.fillStyle = badgeCol;
      c.beginPath();
      c.moveTo(22, 0);
      c.lineTo(9, -8);
      c.lineTo(12, 0);
      c.lineTo(9, 8);
      c.closePath();
      c.fill();
      c.restore();
    }
    const label = danger
      ? isMulti ? `P${idx + 1} ALERTE !` : 'CORPS EN DANGER'
      : isMulti ? `P${idx + 1} CORPS` : 'CORPS DE NOVA';
    const w = danger ? 86 : 74;
    c.fillStyle = danger ? 'rgba(42, 7, 20, 0.92)' : 'rgba(8, 16, 34, 0.9)';
    c.fillRect(-w * 0.5, -12, w, 24);
    c.strokeStyle = badgeCol;
    c.lineWidth = 1.8;
    c.strokeRect(-w * 0.5, -12, w, 24);
    c.fillStyle = danger ? '#ffe0ec' : '#e6fffb';
    c.font = noteFont(this.look, 10);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, 0, 0.5);
    c.restore();
  }
  c.restore();
}
