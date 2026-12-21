// AI and behaviour of the "boss" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, Shockwave, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateBoss(this: GameSimulation, e: EnemyEntity, dt: number, _isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // BOSS FINAL: SENTINEL PRIME (Unit Ω-01 · 6 HP · Phase 2 Overdrive at ≤ 3 HP)
  // 3 Attacks: Aimed 820px Sovereign Laser (Bounce in P2) · Twin Pylon Cross-Fire Barrage · Shockwave Slam
  // Multi-attack combos (2 in P1, 3 in P2) before earned Overheat window + Crit Repositioning!
  e.overdrive = e.hp <= 3;
  e.rotorAngle += dt * (e.overdrive ? 4.4 : 2.3);
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  e.beamActive = false;
  e.beamTelegraph = false;
  const finishBossAttack = () => {
    e.bossComboLeft -= 1;
    e.bossPylonTargets = [];
    if (e.bossComboLeft <= 0) {
      e.state = 'overheat';
      e.timer = e.overdrive ? 1.05 : 1.30;
      e.bossComboLeft = e.overdrive ? 3 : 2;
      this.addShockwave(e.x, e.y, 145, '#38f9d7', 420);
    } else {
      e.state = 'active';
      e.returnGraceTimer = 0.5;
      e.timer = e.overdrive ? 0.52 : 0.72;
    }
  };

  if (e.state === 'active') {
    e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 7);
    e.pylonSpread += (0 - e.pylonSpread) * Math.min(1, dt * 6);
    const hoverX = e.bossAnchorX + Math.sin(this.worldTime * (e.overdrive ? 1.65 : 1.05)) * 115;
    const hoverY = e.baseY + Math.sin(this.worldTime * (e.overdrive ? 2.6 : 1.7)) * 18;
    const maxSpd = e.returnGraceTimer > 0 ? 190 : e.overdrive ? 320 : 255;
    const [bx, by] = this.moveTowards2D(e.x, e.y, hoverX, hoverY, 4.5, maxSpd, dt);
    e.x = bx;
    e.y = by;
    e.facing = dx >= 0 ? 1 : -1;

    // Phase 2 Overdrive: twin floating pylons fire pressure plasma darts while hovering
    const bossHasLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
    if (e.overdrive && dist < 860 && bossHasLos) {
      e.fireCooldown -= dt;
      if (e.fireCooldown <= 0) {
        e.fireCooldown = 1.35;
        for (const side of [-1, 1]) {
          const px = e.x + side * 66;
          const py = e.y - 26;
          const a = Math.atan2(p.y - py, p.x - px);
          this.projectiles.push({
            x: px,
            y: py,
            vx: Math.cos(a) * 390,
            vy: Math.sin(a) * 390,
            life: 2.3,
            radius: 6,
          });
        }
        this.audio?.turretFire();
      }
    }

    if (dist < 860 && bossHasLos) {
      e.timer -= dt;
      if (e.timer <= 0) {
        e.attackToggle = (e.attackToggle + 1) % 3;
        if (e.attackToggle === 1) {
          // Attack 1: Real Aimed 820px Sovereign Laser (sweeps directly THROUGH player's true angle!)
          e.state = 'beam_tele';
          e.timer = e.overdrive ? 0.45 : 0.56;
          e.bossBeamBounce = false;
          const playerAng = Math.atan2(p.y - (e.y + 8), p.x - e.x);
          e.beamSweepDir = e.patternIndex % 2 === 0 ? 1 : -1;
          e.patternIndex++;
          e.beamAngle = playerAng - e.beamSweepDir * 0.44;
          this.audio?.alarmPing();
        } else if (e.attackToggle === 2) {
          // Attack 2: Twin Pylon Cross-Fire Barrage (detached flanking pylons with lock-on sightlines!)
          e.state = 'pylon_tele';
          e.timer = e.overdrive ? 0.58 : 0.68;
          e.aimLocked = false;
          const worldW = this.level.cols * TILE_SIZE;
          const clampArenaX = (v: number) => clamp(v, TILE_SIZE + 54, worldW - TILE_SIZE - 54);
          const pyY = Math.max(TILE_SIZE + 68, e.baseY - 46);
          const lx = clampArenaX(e.x - 175);
          const rx = clampArenaX(e.x + 175);
          e.bossPylonTargets = [
            { x: lx, y: pyY, aimAngle: Math.atan2(p.y - pyY, p.x - lx), locked: false },
            { x: rx, y: pyY, aimAngle: Math.atan2(p.y - pyY, p.x - rx), locked: false },
          ];
          this.audio?.lensAlign();
        } else {
          // Attack 3: Ground-Shattering Sovereign Slam + Twin Floor Shockwaves
          e.state = 'slam_rise';
          e.timer = e.overdrive ? 0.44 : 0.54;
          this.audio?.magnetPull();
        }
      }
    }
  } else if (e.state === 'beam_tele') {
    e.shellOpen += (5 - e.shellOpen) * Math.min(1, dt * 8);
    e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
    e.beamTelegraph = true;
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'beam';
      e.timer = e.overdrive ? 1.28 : 0.88;
      e.bossBeamBounce = false;
      this.audio?.bossBeam();
    }
  } else if (e.state === 'beam') {
    e.shellOpen += (7 - e.shellOpen) * Math.min(1, dt * 8);
    e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
    e.beamActive = true;
    // Phase 2 Overdrive: lethal mid-sweep bounce reversal!
    if (e.overdrive && !e.bossBeamBounce && e.timer <= 0.64) {
      e.bossBeamBounce = true;
      e.beamSweepDir *= -1;
      this.audio?.blinkerPing();
    }
    const sweepSpeed = e.overdrive ? 1.52 : 1.32;
    e.beamAngle += e.beamSweepDir * sweepSpeed * dt;
    e.timer -= dt;

    // Full 820px ray-to-player intersection (clipped by BOTH solid walls AND Shield SH-05 Aegis Bulwarks!)
    if (p.dashTimer <= 0 && p.invuln <= 0) {
      const bx = Math.cos(e.beamAngle);
      const by = Math.sin(e.beamAngle);
      const wallHit = this.raycastSolid(e.x, e.y + 8, e.beamAngle, 820);
      const clipped = this.clipRayAgainstShieldBulwarks(e.x, e.y + 8, wallHit.x, wallHit.y);
      const maxReach = Math.hypot(clipped.x - e.x, clipped.y - (e.y + 8));
      const relX = p.x - e.x;
      const relY = p.y - (e.y + 8);
      const proj = relX * bx + relY * by;
      if (proj > 24 && proj < maxReach) {
        const perp = Math.abs(relX * -by + relY * bx);
        if (perp < 22) {
          this.damagePlayer(false, p);
        }
      }
    }

    if (e.timer <= 0) {
      finishBossAttack();
    }
  } else if (e.state === 'pylon_tele') {
    e.shellOpen += (4 - e.shellOpen) * Math.min(1, dt * 8);
    e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
    // Track player briefly then HARD LOCK cross-fire aim for final 0.35s!
    if (e.timer > 0.35) {
      for (const pt of e.bossPylonTargets) {
        pt.aimAngle = Math.atan2(p.y - pt.y, p.x - pt.x);
        pt.locked = false;
      }
    } else if (!e.aimLocked) {
      e.aimLocked = true;
      for (const pt of e.bossPylonTargets) pt.locked = true;
      this.audio?.blinkerPing();
    }
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'pylon_barrage';
      e.timer = e.overdrive ? 0.86 : 0.68;
      e.fireCooldown = 0;
    }
  } else if (e.state === 'pylon_barrage') {
    e.shellOpen += (6 - e.shellOpen) * Math.min(1, dt * 8);
    e.pylonSpread += (1 - e.pylonSpread) * Math.min(1, dt * 8);
    e.fireCooldown -= dt;
    if (e.fireCooldown <= 0) {
      e.fireCooldown = e.overdrive ? 0.21 : 0.23;
      const spd = e.overdrive ? 540 : 460;
      const spread = e.overdrive ? [-0.14, 0, 0.14] : [-0.1, 0.1];
      for (const pt of e.bossPylonTargets) {
        for (const off of spread) {
          const a = pt.aimAngle + off;
          this.projectiles.push({
            x: pt.x,
            y: pt.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 2.2,
            radius: 6.5,
          });
        }
      }
      this.audio?.turretFire();
    }
    e.timer -= dt;
    if (e.timer <= 0) {
      finishBossAttack();
    }
  } else if (e.state === 'slam_rise') {
    e.pylonSpread += (0.85 - e.pylonSpread) * Math.min(1, dt * 8);
    e.y += (e.baseY - 46 - e.y) * Math.min(1, dt * 8);
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'slam';
      e.timer = 0.24;
    }
  } else if (e.state === 'slam') {
    e.y += (e.floorY - 64 - e.y) * Math.min(1, dt * 18);
    e.timer -= dt;
    if (e.timer <= 0) {
      this.trauma = Math.min(1, this.trauma + 0.72);
      this.audio?.bossSlam();
      this.addShockwave(e.x, e.floorY - 6, 180, e.overdrive ? '#ff2a78' : '#e879f9', 540);
      this.spawnParticles(e.x, e.floorY - 8, 22, e.overdrive ? '#ff2a78' : '#e879f9', 240, 0.48, 4, 240);
      // Emit twin left & right ground shockwaves along the arena floor
      for (const dirX of [-1, 1]) {
        this.enemyWaves.push({
          x: e.x + dirX * 42,
          y: e.floorY - 12,
          r: 18,
          maxR: 460,
          color: e.overdrive ? '#ff2a78' : '#e879f9',
          speed: e.overdrive ? 440 : 340,
          alpha: 0.95,
          pushForce: 280,
          lethal: true,
          floorOnly: true,
          dirX,
        });
      }
      // Phase 2 Slam bonus: twin angled aerial plasma darts so jumping requires timing/direction!
      if (e.overdrive) {
        for (const side of [-1, 1]) {
          const px = e.x + side * 68;
          const py = e.y - 34;
          const a = Math.atan2(p.y - py, p.x - px);
          this.projectiles.push({
            x: px,
            y: py,
            vx: Math.cos(a) * 420,
            vy: Math.sin(a) * 420,
            life: 2.2,
            radius: 6,
          });
        }
      }
      finishBossAttack();
    }
  } else if (e.state === 'overheat') {
    // Vulnerable Overheat Window — All 4 monolith pauldrons split wide open exposing the radiant mint-cyan Singularity Core!
    e.shellOpen += (18 - e.shellOpen) * Math.min(1, dt * 9);
    e.pylonSpread += (0.25 - e.pylonSpread) * Math.min(1, dt * 6);
    e.y += (e.baseY + 26 - e.y) * Math.min(1, dt * 5);
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'active';
      e.timer = e.overdrive ? 0.65 : 0.95;
    }
  }
  return false;
}
