// AI and behaviour of the "lattice" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateLattice(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // UNIT F-21 · LATTICE (Grappe Fractale — 4 Shards · Dash Cyan Relay Shard -> Shatter + Instant Dash Reset!)
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  const clampX = (v: number) => clamp(v, TILE_SIZE + 26, worldW - TILE_SIZE - 26);
  const clampY = (v: number) => clamp(v, TILE_SIZE + 26, worldH - TILE_SIZE - 26);

  const aliveIndices: number[] = [];
  for (let i = 0; i < e.latticeShards.length; i++) {
    const s = e.latticeShards[i];
    if (s.alive) {
      aliveIndices.push(i);
      s.hitFlash = Math.max(0, s.hitFlash - dt);
    }
  }
  if (aliveIndices.length === 0) {
    e.alive = false;
    return true;
  }
  if (!e.latticeShards[e.latticeRelayIdx]?.alive) {
    e.latticeRelayIdx = aliveIndices[0];
  }

  // Advance curved cyan Relay Jump animation
  if (e.latticeJump) {
    e.latticeJump.t += dt;
    if (e.latticeJump.t >= e.latticeJump.dur) e.latticeJump = null;
  }

  // Periodic Relay Core hop between living shards
  if (aliveIndices.length > 1) {
    e.latticeRelayTimer -= dt;
    if (e.latticeRelayTimer <= 0) {
      const cur = e.latticeShards[e.latticeRelayIdx];
      const candidates = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
      const nextIdx = candidates[Math.floor(Math.abs(Math.sin(this.worldTime * 11.7 + aliveIndices.length)) * candidates.length) % candidates.length];
      e.latticeJump = { fromX: cur.x, fromY: cur.y, toIdx: nextIdx, t: 0, dur: 0.28 };
      e.latticeRelayIdx = nextIdx;
      e.latticeRelayTimer = 1.3 + aliveIndices.length * 0.14;
      this.audio?.latticeRelayJump();
    }
  }

  // Compute formation targets (only track player with clear line of sight or Alarm alert!)
  const distPlayer = Math.hypot(p.x - e.baseX, p.y - e.baseY);
  const latticeHasLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
  const anchorX = isAlerted
    ? clampX(e.alertTargetX)
    : distPlayer < 460 && latticeHasLos
    ? clamp(p.x, e.baseX - 180, e.baseX + 180)
    : e.baseX;
  const anchorY = isAlerted
    ? clampY(e.alertTargetY - 36)
    : distPlayer < 460 && latticeHasLos
    ? clamp(p.y - 36, e.baseY - 110, e.baseY + 110)
    : e.baseY;

  if (aliveIndices.length === 1) {
    e.latticeFormation = 'APEX';
    e.latticePhase = 'strike';
    e.latticeTethers = [];
    const solo = e.latticeShards[aliveIndices[0]];
    const ang = this.worldTime * 2.8;
    solo.tx = clampX(anchorX + Math.cos(ang) * 78);
    solo.ty = clampY(anchorY + Math.sin(ang * 1.4) * 56);
  } else {
    e.timer -= dt;
    if (e.latticePhase === 'orbit') {
      e.latticeFormation = 'DIAMOND';
      const orbitR = 68;
      aliveIndices.forEach((idx, pos) => {
        const a = this.worldTime * 1.55 + (pos * Math.PI * 2) / aliveIndices.length;
        const s = e.latticeShards[idx];
        s.tx = clampX(anchorX + Math.cos(a) * orbitR);
        s.ty = clampY(anchorY + Math.sin(a) * orbitR);
      });
      // Subtle non-lethal geometric resonance links between armored shards
      const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
      e.latticeTethers = [];
      for (let k = 0; k < armored.length; k++) {
        if (armored.length >= 2) {
          e.latticeTethers.push({ a: armored[k], b: armored[(k + 1) % armored.length], lethal: false });
        }
      }
      if (e.timer <= 0 && distPlayer < 460 && (isAlerted || latticeHasLos)) {
        e.latticePhase = 'telegraph';
        e.latticeFormation = e.patternIndex % 2 === 0 ? 'WALL' : 'PINCER';
        e.patternIndex++;
        e.timer = 0.88; // Generous 0.88s telegraph: shards visibly form start wall/pincer + preview warning fence!
        this.audio?.latticeShift();

        // Build non-lethal warning fence links between armored shards immediately during telegraph!
        const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
        e.latticeTethers = [];
        for (let k = 0; k < armored.length - 1; k++) {
          e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: false });
        }

        if (e.latticeFormation === 'WALL') {
          // Smart WALL start side: form on Lattice's OWN side of the player so shards never sweep across player during setup!
          const startSide = e.x <= p.x ? -1 : 1;
          const wallX = clampX(p.x + startSide * 165);
          const sweepX = clampX(p.x - startSide * 155);
          aliveIndices.forEach((idx, k) => {
            const yOff = (k - (aliveIndices.length - 1) * 0.5) * 58;
            const s = e.latticeShards[idx];
            s.stageX = wallX;
            s.stageY = clampY(anchorY + yOff);
            s.tx = sweepX;
            s.ty = clampY(anchorY + yOff);
          });
        } else {
          // PINCER: stage wide around player during telegraph, then clamp inward smoothly on strike
          aliveIndices.forEach((idx, k) => {
            const s = e.latticeShards[idx];
            const top = k % 2 === 0;
            const side = (k >> 1) === 0 ? -1 : 1;
            s.stageX = clampX(p.x + side * 140);
            s.stageY = clampY(p.y + (top ? -82 : 82));
            s.tx = clampX(p.x + side * 42);
            s.ty = clampY(p.y + (top ? -32 : 32));
          });
        }
      }
    } else if (e.latticePhase === 'telegraph') {
      // Keep warning tethers synced if the Cyan Relay Shard hops mid-telegraph
      const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
      e.latticeTethers = [];
      for (let k = 0; k < armored.length - 1; k++) {
        e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: false });
      }
      if (e.timer <= 0) {
        e.latticePhase = 'strike';
        e.latticeStrikeDur = 0.84;
        e.timer = e.latticeStrikeDur;
        this.audio?.tetherSlice();
        // Start strike with 0.14s non-lethal ignition grace period before plasma tethers become lethal!
        e.latticeTethers = [];
        for (let k = 0; k < armored.length - 1; k++) {
          e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: false });
        }
      }
    } else if (e.latticePhase === 'strike') {
      // Ignite plasma tethers to lethal after 0.14s activation grace delay!
      const elapsed = (e.latticeStrikeDur || 0.84) - e.timer;
      const shouldBeLethal = elapsed >= 0.14;
      const armored = aliveIndices.filter((idx) => idx !== e.latticeRelayIdx);
      e.latticeTethers = [];
      for (let k = 0; k < armored.length - 1; k++) {
        e.latticeTethers.push({ a: armored[k], b: armored[k + 1], lethal: shouldBeLethal });
      }
      if (e.timer <= 0) {
        e.latticePhase = 'orbit';
        e.latticeFormation = 'DIAMOND';
        e.timer = 1.8;
        e.returnGraceTimer = 0.55;
      }
    }
  }

  // Integrate CAPPED shard kinematics (gentle post-strike return, no explosive setup snaps!)
  let sumX = 0;
  let sumY = 0;
  const speedK = e.latticePhase === 'strike' ? 7.2 : e.latticePhase === 'telegraph' ? 7.5 : e.returnGraceTimer > 0 ? 3.8 : 5.6;
  const maxShardSpd = e.latticePhase === 'strike' ? 520 : e.latticePhase === 'telegraph' ? 340 : e.returnGraceTimer > 0 ? 175 : 240;
  for (const idx of aliveIndices) {
    const s = e.latticeShards[idx];
    const prevX = s.x;
    const prevY = s.y;
    if (e.latticePhase === 'telegraph') {
      // Smoothly glide into starting WALL / PINCER staging formation at capped speed (wall-safe!)
      const gx = s.stageX ?? s.x;
      const gy = s.stageY ?? s.y;
      const [nx, ny] = this.moveTowards2D(s.x, s.y, gx, gy, speedK, maxShardSpd, dt);
      this.movePosSlide(s, nx, ny, 13);
    } else {
      const [nx, ny] = this.moveTowards2D(s.x, s.y, s.tx, s.ty, speedK, maxShardSpd, dt);
      this.movePosSlide(s, nx, ny, 13);
    }
    s.vx = (s.x - prevX) / Math.max(0.001, dt);
    s.vy = (s.y - prevY) / Math.max(0.001, dt);
    const spd = Math.hypot(s.vx, s.vy);
    const targetAng = spd > 18 ? Math.atan2(s.vy, s.vx) : Math.atan2(p.y - s.y, p.x - s.x);
    s.ang += this.angleDiff(targetAng, s.ang) * Math.min(1, dt * 10);
    // Independent damped spring rear counter-fin
    const targetFin = clamp(spd * 0.022, 0, 7.5);
    const fAcc = (targetFin - s.finOffset) * 160 - s.finVel * 14;
    s.finVel += fAcc * dt;
    s.finOffset = clamp(s.finOffset + s.finVel * dt, -4, 9);
    // Continuous trail buffer
    s.trail.unshift({ x: s.x, y: s.y });
    if (s.trail.length > 9) s.trail.pop();
    sumX += s.x;
    sumY += s.y;
  }
  e.x = sumX / aliveIndices.length;
  e.y = sumY / aliveIndices.length;

  // 1. Lethal Tether Contact during WALL / PINCER strike
  if (e.latticePhase === 'strike' && p.dashTimer <= 0 && p.slingshotTimer <= 0) {
    for (const link of e.latticeTethers) {
      if (!link.lethal) continue;
      const sa = e.latticeShards[link.a];
      const sb = e.latticeShards[link.b];
      if (sa?.alive && sb?.alive && this.distPointToSegment(p.x, p.y, sa.x, sa.y, sb.x, sb.y) < 12 && this.hasLineOfSight((sa.x + sb.x) * 0.5, (sa.y + sb.y) * 0.5, p.x, p.y)) {
        this.damagePlayer(false, p);
        break;
      }
    }
  }

  // 2. Shard Collision (Cyan Relay Shard = Shatter + Instant Dash Reset! Passive setup during 'telegraph' is non-lethal!)
  for (const idx of aliveIndices) {
    const s = e.latticeShards[idx];
    if (Math.hypot(p.x - s.x, p.y - s.y) < 34) {
      if (p.dashTimer > 0) {
        if (idx === e.latticeRelayIdx) {
          s.alive = false;
          const remaining = e.latticeShards.map((sh, k) => (sh.alive ? k : -1)).filter((k) => k >= 0);
          e.hp = remaining.length;
          p.dashCd = 0; // Signature reward: instant Dash Reset!
          p.dashTimer = 0;
          p.vx = -(p.dashDirX || p.facing) * 190;
          p.vy = -175;
          p.invuln = Math.max(p.invuln, 0.44);
          this.hitstop = 0.056;
          this.trauma = Math.min(1, this.trauma + 0.56);
          this.audio?.latticeShatter();
          this.addShockwave(s.x, s.y, 130, '#38f9d7', 490);
          this.spawnParticles(s.x, s.y, 26, '#38f9d7', 270, 0.48, 4.0, 30);
          this.spawnParticles(s.x, s.y, 14, '#ffffff', 220, 0.35, 3.0, 0);
          if (remaining.length > 0) {
            const nextIdx = remaining[0];
            e.latticeJump = { fromX: s.x, fromY: s.y, toIdx: nextIdx, t: 0, dur: 0.26 };
            e.latticeRelayIdx = nextIdx;
            e.latticeRelayTimer = 1.45;
            this.showToast(`CRITIQUE ! F-21 Relay Shattered · Dash Reset! (${remaining.length}/4 shards)`);
          } else {
            e.alive = false;
            e.koTimer = 0.4;
            this.score += 700;
            this.audio?.destroy();
            this.showToast('Unit F-21 LATTICE dismantled! (+700)');
          }
          break;
        } else {
          // Armored Magenta Shard -> BLINDÉ!
          const away = p.x >= s.x ? 1 : -1;
          p.dashTimer = 0;
          p.vx = away * 320;
          p.vy = -210;
          p.invuln = Math.max(p.invuln, 0.42);
          s.hitFlash = 0.24;
          this.hitstop = 0.045;
          this.trauma = Math.min(1, this.trauma + 0.35);
          this.audio?.armoredParry();
          this.addShockwave(s.x, s.y, 82, '#e040fb', 380);
          this.spawnParticles(s.x, s.y, 16, '#e040fb', 220, 0.35, 3.4, 40);
          this.showToast('BLINDÉ — Dash the glowing Cyan Relay Shard!');
          break;
        }
        } else if (e.latticePhase !== 'telegraph' && e.returnGraceTimer <= 0 && this.hasLineOfSight(s.x, s.y, p.x, p.y)) {
        this.damagePlayer(false, p);
        break;
      }
    }
  }
  return true;
}
