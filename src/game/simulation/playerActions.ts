// Player abilities and actions: jump, flip, dash, freeze, slow time, chrono snap, interact, damage, pogo, grapple.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { FREEZE_DURATION, FREEZE_RADIUS, GravityDir, Rotation, TILE_SIZE, TileType, WireType, ZONES } from '../types';
import type { GameSimulation, InputState, GrappleNodeEntity, PlayerState } from '../simulation';
import { clamp } from './helpers';
import { triggerSoloEchoTwin } from './coopMechanics';

export function triggerJump(this: GameSimulation, input?: InputState, playerIndex?: number): void {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerJump(input));
  }
  if (this.outcome !== 'none' || this.player.bubbleRespawn) return;
  if (this.hackedEnemyId !== null) {
    this.triggerHackedUnitAction(
      input ?? {
        left: false,
        right: false,
        up: false,
        down: false,
        jumpHeld: true,
        magnetAttract: false,
        magnetRepel: false,
      },
      true
    );
    return;
  }
  this.player.jumpBuf = 0.12;
}

export function triggerFlip(this: GameSimulation, playerIndex?: number): void {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerFlip());
  }
  if (this.outcome !== 'none' || this.player.bubbleRespawn || !this.level.abilities.gravityFlip) return;
  if (this.hackedEnemyId !== null) return;
  if (this.player.flipCd > 0 || this.player.inZeroG) return;
  if (this.level.precision) {
    // "Gravity isn't spent, it's borrowed": one flip per violet crystal.
    if (this.player.gravCharge < 1 && !this.assist.infiniteFlip) {
      this.player.flipDeniedTimer = 0.35;
      return;
    }
    if (!this.assist.infiniteFlip) this.player.gravCharge = 0;
    this.player.gravPickupLock = 0.35;
  } else if (!this.player.grounded) {
    if (this.player.airFlipUsed) return;
    this.player.airFlipUsed = true;
  }
  const theme = ZONES[this.level.zone];
  this.player.gravDir = (this.player.gravDir * -1) as GravityDir;
  this.player.flipCd = 0.2;
  this.player.vy = this.player.gravDir * 105;
  this.player.grounded = false;
  this.applySquash(0.84, 1.18);
  this.audio?.flip(this.player.gravDir < 0);
  this.addShockwave(this.player.x, this.player.y, 78, theme.accent, 360);
  this.spawnParticles(this.player.x, this.player.y, 12, theme.accent, 140, 0.34, 3.2, 30, 'spark');
  this.trauma = Math.min(1, this.trauma + 0.14);
  this.chromaticFlash = Math.max(this.chromaticFlash, 0.35);
  this.pushFx('flip', this.player.x, this.player.y, this.player.gravDir, '#c084fc');
  this.spawnDirectionalParticles(
    this.player.x,
    this.player.y,
    this.player.gravDir < 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
    1.1,
    10,
    '#ffffff',
    175,
    0.26,
    2.6,
    0,
    'spark'
  );

  // Gravity Synergy: Flipping gravity during Unit V-18 Pendulum FAUCHAGE perturbs its plasma torsion arm!
  for (const e of this.enemies) {
    if (!e.alive || e.kind !== 'pendulum' || e.state !== 'sweep' || e.pendPerturbTimer > 0) continue;
    if (Math.hypot(e.x - this.player.x, e.pendPivotY - this.player.y) <= 680) {
      e.pendPerturbTimer = 0.28;
      e.pendOmega *= 0.62;
      const armL = e.pendBaseArmLen + e.pendArmStretch;
      const midX = e.x + Math.sin(e.pendTheta) * armL * 0.5;
      const midY = e.pendPivotY + Math.cos(e.pendTheta) * armL * 0.5;
      this.spawnParticles(midX, midY, 14, '#38f9d7', 160, 0.34, 3.4, 0);
      this.audio?.pendulumPerturb();
      this.showToast('PERTURBATION GRAV. — V-18 Pendulum ralenti !');
    }
  }
}

export function triggerDash(this: GameSimulation, input: InputState, playerIndex?: number): void {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerDash(input));
  }
  if (this.outcome !== 'none' || this.player.bubbleRespawn) return;
  if (this.hackedEnemyId !== null) {
    this.triggerHackedUnitAction(input, false);
    return;
  }
  if (!this.level.abilities.dash) return;
  if (this.assist.infiniteDash) this.player.airDashUsed = false;
  const airDashSpent = this.player.airDashUsed && !this.player.grounded && !this.player.inZeroG;
  if (this.player.dashCd > 0 || this.player.dashTimer > 0 || airDashSpent) {
    this.player.dashBuf = 0.11;
    return;
  }
  this.player.dashBuf = 0;
  const theme = ZONES[this.level.zone];
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  // Pure Down + Dash in mid-air (normal gravity) triggers high-speed vertical SLAM!
  if (!this.player.grounded && !this.player.inZeroG && dx === 0 && dy * this.player.gravDir > 0) {
    this.player.slamming = true;
    this.player.dashTimer = 0;
    this.player.dashCd = 0.52;
    this.player.airDashUsed = true;
    this.player.dashDirX = 0;
    this.player.dashDirY = this.player.gravDir;
    this.player.vx = 0;
    this.player.vy = 1040 * this.player.gravDir;
    this.applySquash(0.72, 1.38);
    this.audio?.dash();
    this.haptic('dash');
    this.addShockwave(this.player.x, this.player.y, 68, '#ff8a5c', 420);
    this.spawnParticles(this.player.x, this.player.y - this.player.gravDir * 12, 14, '#ff8a5c', 200, 0.3, 3.6, 0, 'spark');
    return;
  }

  if (dx === 0 && dy === 0) dx = this.player.facing;
  const len = Math.hypot(dx, dy) || 1;
  this.player.dashDirX = dx / len;
  this.player.dashDirY = dy / len;
  if (dx !== 0) this.player.facing = dx > 0 ? 1 : -1;

  this.player.slamming = false;
  this.player.dashTimer = 0.17;
  this.player.dashCd = 0.45;
  // Dashes inside a zero-G field are free.
  this.player.airDashUsed = !this.player.inZeroG;
  this.player.vx = this.player.dashDirX * 820;
  this.player.vy = this.player.dashDirY * 820;
  this.applySquash(1.26, 0.78);
  this.audio?.dash();
  this.haptic('dash');
  const dashBackAng = Math.atan2(-this.player.dashDirY, -this.player.dashDirX);
  this.addShockwave(this.player.x, this.player.y, 66, theme.accent, 390);
  this.spawnDirectionalParticles(
    this.player.x - this.player.dashDirX * 14,
    this.player.y - this.player.dashDirY * 14,
    dashBackAng,
    0.7,
    16,
    theme.accent,
    235,
    0.34,
    3.8,
    0,
    'spark'
  );
}

export function triggerFreeze(this: GameSimulation, playerIndex?: number): void {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerFreeze());
  }
  if (this.outcome !== 'none' || this.player.bubbleRespawn || !this.level.abilities.freeze) return;
  if (this.player.freezeTimer > 0) {
    // The freeze is running: E freezes again around her. The time left goes on as it was.
    this.freezeAround(this.player);
    this.audio?.freeze();
    this.addShockwave(this.player.x, this.player.y, FREEZE_RADIUS, '#7ff0ff', 580);
    this.spawnParticles(this.player.x, this.player.y, 18, '#7ff0ff', 200, 0.5, 3.6, 0, 'shard');
    return;
  }
  if (this.player.freezeCd > 0) return;
  this.player.freezeTimer = FREEZE_DURATION;
  this.player.frozenCells.clear();
  this.player.freezeCenters.length = 0;
  this.freezeAround(this.player);
  this.player.freezeCd = 7.5;
  this.waterFreezeWave = 1.0;
  this.audio?.freeze();
  this.addShockwave(this.player.x, this.player.y, FREEZE_RADIUS, '#7ff0ff', 580);
  this.spawnParticles(this.player.x, this.player.y, 26, '#7ff0ff', 220, 0.55, 4.0, 0, 'shard');

  // Cryo Stasis Combat Synergy: Freeze R-29 Glaive Boomerangs / shatter Darts, & Freeze D-30 Dredge mid-breach / Depth Mines!
  let tacticalMsg: string | null = null;
  for (const e of this.enemies) {
    if (!e.alive) continue;
    if (e.kind === 'glaive') {
      for (const bm of e.glaiveBoomerangs) {
        if (
          bm.state !== 'DELAY' &&
          bm.state !== 'DEFLECTED' &&
          bm.state !== 'FROZEN' &&
          Math.hypot(bm.x - this.player.x, bm.y - this.player.y) <= FREEZE_RADIUS
        ) {
          bm.state = 'FROZEN';
          bm.isCyan = true;
          bm.freezeTimer = 2.8;
          bm.freezeMax = 2.8;
          bm.vx = 0;
          bm.vy = 0;
          bm.trail = [];
          this.addShockwave(bm.x, bm.y, 58, '#38f9d7', 340);
          this.spawnParticles(bm.x, bm.y, 16, '#38f9d7', 180, 0.4, 3.4, 0);
          tacticalMsg = 'STASE LAME ! Dash [Shift] ou Magnet [X/V] pour renvoyer sur R-29 !';
        }
      }
      for (let i = e.glaiveDarts.length - 1; i >= 0; i--) {
        const d = e.glaiveDarts[i];
        if (Math.hypot(d.x - this.player.x, d.y - this.player.y) <= FREEZE_RADIUS) {
          this.spawnParticles(d.x, d.y, 8, '#38f9d7', 120, 0.25, 2.8, 0);
          e.glaiveDarts.splice(i, 1);
        }
      }
    } else if (e.kind === 'dredge') {
      if (e.state === 'breach' && Math.hypot(e.x - this.player.x, e.y - this.player.y) <= FREEZE_RADIUS) {
        e.state = 'frozen_air';
        e.dredgeFreezeTimer = 2.6;
        e.dredgeFreezeMax = 2.6;
        e.vx = 0;
        e.vy = 0;
        e.dredgeFinVel += 220;
        e.dredgeTrail = [];
        this.addShockwave(e.x, e.y, 86, '#38f9d7', 380);
        this.spawnParticles(e.x, e.y, 24, '#38f9d7', 210, 0.44, 3.8, 0);
        tacticalMsg = 'D-30 ÉCHOUÉ EN VOL ! Utilisez Magnet [X/V] ou Dash [Shift] !';
      }
      for (const m of e.dredgeMines) {
        if (m.state === 'HOSTILE' && Math.hypot(m.x - this.player.x, m.y - this.player.y) <= FREEZE_RADIUS) {
          m.state = 'FROZEN';
          m.freezeTimer = 2.9;
          m.freezeMax = 2.9;
          m.vx = 0;
          m.vy = 0;
          this.addShockwave(m.x, m.y, 52, '#38f9d7', 320);
          this.spawnParticles(m.x, m.y, 12, '#38f9d7', 160, 0.34, 3.2, 0);
          if (!tacticalMsg) tacticalMsg = 'MINE GELÉE ! Utilisez Magnet [X/V] pour torpiller D-30 !';
        }
      }
    }
  }
  this.showToast(tacticalMsg ?? 'Gel ! Tout ce qui était près de toi est gelé pendant 6 s');
}

export function triggerSlowTime(this: GameSimulation, playerIndex?: number): void {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerSlowTime());
  }
  if (this.outcome !== 'none' || this.player.bubbleRespawn || !this.level.abilities.slowTime) return;
  if (this.player.slowCd > 0) return;
  this.player.slowTimer = 4.5;
  this.player.slowCd = 8.0;
  this.chromaticFlash = Math.max(this.chromaticFlash, 0.25);
  this.audio?.slowTime();
  this.addShockwave(this.player.x, this.player.y, 260, '#a78bfa', 540);
  this.spawnParticles(this.player.x, this.player.y, 24, '#a78bfa', 200, 0.52, 3.6, 0, 'circle');
  this.showToast('Dilatation Chrono active — Monde ralenti pendant 4,5s');
}

/** Ancrage Temporel [T]: Press 1 drops a 3s violet holographic echo; Press 2 snaps Nova back while preserving switches/keys/shards! */
export function triggerChronoSnap(this: GameSimulation, playerIndex?: number): boolean {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerChronoSnap());
  }
  if (this.outcome !== 'none' || this.player.bubbleRespawn || !this.level.abilities.slowTime) return false;
  if (this.hackedEnemyId !== null || this.teslaSurf) return false;
  const p = this.player;
  if (!this.chronoAnchor) {
    if (p.chronoSnapCd > 0) return false;
    this.chronoAnchor = {
      x: p.x,
      y: p.y,
      facing: p.facing,
      gravDir: p.gravDir,
      timer: 3.0,
      maxTimer: 3.0,
    };
    this.audio?.chronoAnchorPlace();
    this.addShockwave(p.x, p.y, 96, '#c084fc', 420);
    this.spawnParticles(p.x, p.y, 18, '#c084fc', 165, 0.42, 3.2, 0, 'circle');
    this.showToast('Ancrage Temporel posé (3s) — [T] pour rembobiner !');
    return true;
  }

  // Press 2: Instant Chrono-Snap back to anchor while keeping all world progress!
  const anchor = this.chronoAnchor;
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const f = i / steps;
    this.afterimages.push({
      player: p.playerIndex,
      x: p.x + (anchor.x - p.x) * f,
      y: p.y + (anchor.y - p.y) * f,
      facing: p.facing,
      flip: p.visualFlip,
      tilt: 0,
      alpha: 0.72 - f * 0.28,
      tint: '#c084fc',
    });
  }
  p.x = anchor.x;
  p.y = anchor.y;
  p.prevX = anchor.x;
  p.prevY = anchor.y;
  p.vx = 0;
  p.vy = 0;
  p.facing = anchor.facing;
  p.dashTimer = 0;
  p.slamming = false;
  this.refillDash(true);
  p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
  p.invuln = Math.max(p.invuln, 0.25);
  p.chronoSnapCd = 1.2;
  this.grappleActive = null;
  this.chronoAnchor = null;
  this.chromaticFlash = Math.max(this.chromaticFlash, 0.22);
  this.audio?.chronoAnchorSnap();
  this.addShockwave(p.x, p.y, 124, '#c084fc', 540);
  this.spawnParticles(p.x, p.y, 24, '#e879f9', 220, 0.44, 3.4, 0, 'spark');
  this.showToast('Chrono-Snap ! Retour à l’ancre temporelle');
  return true;
}

export function triggerInteract(this: GameSimulation, playerIndex?: number): void {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerInteract());
  }
  if (this.outcome !== 'none' || this.player.bubbleRespawn) return;
  const theme = ZONES[this.level.zone];
  const actor = this.getActiveActor();

  // Priority 0: Rotate currently carried Electric Tube 90° clockwise live (works for Nova AND hacked units!)
  if (this.player.carriedTube) {
    if (this.player.carriedTube.wireType === WireType.CAPACITOR) {
      const pct = Math.round((this.player.carriedTube.charge ?? 0) * 100);
      this.showToast(`Condensateur portable (${pct}%) — [G] pour fixer`);
      return;
    }
    const nextRot = (((this.player.carriedTube.rotation + 1) & 3) as Rotation);
    this.player.carriedTube.rotation = nextRot;
    this.audio?.tubeRotate();
    if (this.player.tubeGhost) {
      this.player.tubeGhost = this.evaluateTubeGhost(
        this.player.tubeGhost.col,
        this.player.tubeGhost.row,
        this.player.carriedTube.wireType,
        nextRot
      );
    }
    this.spawnParticles(actor.x + actor.facing * 24, actor.y - 12, 8, '#57d2ff', 110, 0.28, 2.8, 0);
    this.showToast(`Conduit pivoté à ${nextRot * 90}° — [G] pour fixer`);
    return;
  }

  // Priority 1: Toggle nearby Power Switch (works for Nova AND all hacked units!)
  if (this.player.nearSwitchIdx !== null) {
    const idx = this.player.nearSwitchIdx;
    const isOn = !this.activeSwitches.has(idx);
    if (!this.leverAnimMap.has(idx)) {
      this.leverAnimMap.set(idx, isOn ? 0 : 1);
    }
    if (isOn) this.activeSwitches.add(idx);
    else this.activeSwitches.delete(idx);

    this.recomputeWiring();
    this.audio?.powerSwitch(isOn);
    const col = idx % this.level.cols;
    const row = (idx - col) / this.level.cols;
    const sx = (col + 0.5) * TILE_SIZE;
    const sy = (row + 0.5) * TILE_SIZE;
    this.addShockwave(sx, sy, 140, isOn ? theme.accent : theme.danger, 440);
    this.spawnParticles(sx, sy, 18, isOn ? theme.accent : theme.danger, 170, 0.45, 3.5, 40);

    const hasParasite = this.enemies.some((e) => e.kind === 'parasite' && e.alive);
    if (isOn) {
      this.showToast(
        hasParasite
          ? 'Interrupteur ON — Courant bloqué par un Parasite !'
          : 'Interrupteur ON — Circuit alimenté !'
      );
    } else {
      this.showToast('Interrupteur OFF — Courant coupé');
    }
    return;
  }

  // Priority 2: Rotate nearby Conductive Electric Tube 90° clockwise
  if (this.player.nearTubeIdx !== null) {
    const idx = this.player.nearTubeIdx;
    const col = idx % this.level.cols;
    const row = (idx - col) / this.level.cols;
    this.rotatePlacedTubeAt(col, row);
    return;
  }

  // Priority 3: Snap to nearest Grapple Anchor within 290px
  if (this.hackedEnemyId === null && (this.level.precision ? this.triggerGrapple(this.player) : this.tryGrappleSnap())) {
    return;
  }

  // Priority 4: Solo Holographic Echo Twin ([C] place/recall, [Up+C] swap) in co-op relay rooms
  if (triggerSoloEchoTwin(this, this.lastInputUp)) {
    return;
  }

  // Priority 5: Flip nearby Switch Trigger block (TileType.SWITCH_TRIG) within interact reach!
  this.toggleSwitchesNearby(actor.x, actor.y, 78);
}

export function damagePlayer(this: GameSimulation, instantHazard: boolean, targetPlayer?: PlayerState): void {
  const p = targetPlayer ?? this.player;
  this.withPlayer(p, () => {
    if (this.outcome !== 'none' || this.celesteRespawn || this.assist.invincible || p.bubbleRespawn) return;
    if (!instantHazard && p.invuln > 0) return;
    if (p.hackedEnemyId !== null) {
      this.ejectHack('body_hit');
    }

    const enterBubbleOrFullReset = (restoreFullHp: boolean, returnToCheckpoint: boolean) => {
      const aliveOthers = this.players.filter((pl) => pl !== p && !pl.bubbleRespawn);
      if (this.players.length > 1 && aliveOthers.length > 0) {
        const theme = ZONES[this.level.zone];
        this.returnCarriedTubeToOrigin();
        this.deaths++;
        p.deaths++;
        const anchor = p.safeRespawnPoint ?? { x: this.spawnPoint.x, y: this.spawnPoint.y, gravDir: 1 as GravityDir };
        p.bubbleRespawn = {
          timer: 1.85,
          grace: 0.45,
          targetX: anchor.x,
          targetY: anchor.y,
          restoreFullHp,
        };
        p.vx = 0;
        p.vy = 0;
        p.dashTimer = 0;
        p.dashBuf = 0;
        p.slamming = false;
        p.slingshotTimer = 0;
        p.slingshotTargetId = null;
        p.slingshotTrail = [];
        p.inDreamBlock = false;
        p.inZeroG = false;
        p.invuln = 0.9;
        this.audio?.celesteDeath();
        this.addShockwave(p.x, p.y, 110, p.colorHex || theme.danger, 420);
        this.spawnParticles(p.x, p.y, 20, p.colorHex || theme.danger, 220, 0.4, 3.4, 0);
        this.pushFx('death', p.x, p.y, p.gravDir, p.colorHex || theme.danger);
        return;
      }
      this.triggerCelesteRespawn(restoreFullHp, returnToCheckpoint, p);
    };

    if (this.level.precision) {
      // Precision rules: no health, every hit is an instant respawn on the last safe floor.
      this.trauma = Math.min(1, this.trauma + 0.5);
      enterBubbleOrFullReset(false, false);
      return;
    }

    const theme = ZONES[this.level.zone];
    p.hp = Math.max(0, p.hp - 1);
    p.hitFlash = 0.08;
    this.hitstop = 0.05;
    this.trauma = Math.min(1, this.trauma + 0.72);
    this.damageVignetteAlpha = 0.78;
    this.damageVignetteDirX = -p.facing;
    this.damageVignetteDirY = 0;
    this.chromaticFlash = 0.65;
    this.spawnParticles(p.x, p.y, 24, theme.danger, 240, 0.5, 4, 160, 'spark');
    this.addFloatingText(p.x, p.y - 26, '-1 ♥', '#ff2a78', 1.15);

    // 0-HP Hollow Knight-style shatter: returns to last synchronized Checkpoint Balise with full Hull!
    if (p.hp <= 0) {
      enterBubbleOrFullReset(true, true);
      return;
    }

    // Single-hit hazard with remaining hearts: crisp Celeste safe-ledge reassembly keeping current HP
    if (instantHazard) {
      enterBubbleOrFullReset(false, false);
      return;
    }

    this.audio?.hurt();
    p.invuln = 1.15;
    p.vx = -p.facing * 240;
    p.vy = -190 * p.gravDir;
  });
}

export function tryGrappleSnap(this: GameSimulation): boolean {
  if (this.outcome !== 'none' || this.grappleActive) return false;
  const p = this.player;
  let best: GrappleNodeEntity | null = null;
  let bestDist = 290;
  for (const gn of this.grappleNodes) {
    const d = Math.hypot(gn.x - p.x, gn.y - p.y);
    if (d < bestDist && d > 24 && this.hasLineOfSight(p.x, p.y, gn.x, gn.y)) {
      bestDist = d;
      best = gn;
    }
  }
  if (!best) return false;
  const dx = best.x - p.x;
  const dy = best.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  this.grappleActive = {
    nodeId: best.id,
    x: best.x,
    y: best.y,
    timer: clamp(bestDist / 760 + 0.08, 0.14, 0.42),
    dirX: dx / len,
    dirY: dy / len,
  };
  best.activeFlash = 0.45;
  p.dashTimer = 0;
  p.slamming = false;
  p.grounded = false;
  this.refillDash(true);
  p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
  this.audio?.grappleSnap();
  this.addShockwave(best.x, best.y, 72, '#f59e0b', 420);
  this.spawnParticles(best.x, best.y, 14, '#f59e0b', 190, 0.32, 3.2, 0, 'spark');
  return true;
}

export function isWallClimbable(this: GameSimulation, c: number, r: number): boolean {
  if (c < 0 || c >= this.level.cols || r < 0 || r >= this.level.rows) return false;
  if (!this.isTileSolid(c, r, false)) return false;
  const t = this.tiles[r][c];
  if (
    t === TileType.ELECTRO_WALL ||
    t === TileType.BOUNCE ||
    t === TileType.SPIKE ||
    t === TileType.PLASMA ||
    t === TileType.LASER_GATE ||
    (t === TileType.ICE && this.level.precision)
  ) {
    return false;
  }
  return true;
}

export function tryPogoStrike(this: GameSimulation): boolean {
  const p = this.player;
  const g = p.gravDir;
  const footY = p.y + g * (p.h * 0.5);
  let hitTarget = false;
  let sparkX = p.x;
  let sparkY = footY + g * 18;

  // 1. Check pogoable tiles below feet (Spikes or Electro Wall within 62px)
  const c0 = clamp(Math.floor((p.x - 18) / TILE_SIZE), 0, this.level.cols - 1);
  const c1 = clamp(Math.floor((p.x + 18) / TILE_SIZE), 0, this.level.cols - 1);
  const r0 = clamp(Math.floor((footY + g * 2) / TILE_SIZE), 0, this.level.rows - 1);
  const r1 = clamp(Math.floor((footY + g * 62) / TILE_SIZE), 0, this.level.rows - 1);
  const rMin = Math.min(r0, r1);
  const rMax = Math.max(r0, r1);
  for (let r = rMin; r <= rMax && !hitTarget; r++) {
    for (let c = c0; c <= c1; c++) {
      const t = this.tiles[r][c];
      if ((t === TileType.SPIKE || t === TileType.ELECTRO_WALL) && !this.level.precision) {
        hitTarget = true;
        sparkX = (c + 0.5) * TILE_SIZE;
        sparkY = r * TILE_SIZE + (g > 0 ? 12 : TILE_SIZE - 12);
        break;
      }
    }
  }

  // 2. Check alive enemies below feet (deals 1 damage and pogo-bounces!)
  for (const e of this.enemies) {
    if (!e.alive) continue;
    const dy = (e.y - p.y) * g;
    if (dy > -4 && dy < e.radius + 68 && Math.abs(e.x - p.x) < e.radius + 32) {
      hitTarget = true;
      sparkX = e.x;
      sparkY = e.y - g * e.radius * 0.6;
      this.damageHostileEnemy(e, 1, p.facing, 'POGO');
      break;
    }
  }

  if (!hitTarget) return false;

  p.vy = -625 * g;
  p.jumpBuf = 0;
  p.slamming = false;
  p.pogoAnimTimer = 0.24;
  p.pogoGraceTimer = 0.22;
  this.refillDash(true);
  p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
  p.bounceLockTimer = Math.max(p.bounceLockTimer, 0.16);
  this.applySquash(0.76, 1.3);
  this.audio?.pogoClang();
  this.addShockwave(sparkX, sparkY, 58, '#38f9d7', 380);
  this.spawnParticles(sparkX, sparkY, 14, '#ffffff', 210, 0.28, 3.0, 40, 'spark');
  return true;
}
