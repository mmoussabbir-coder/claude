// Neural hack: taking control of enemy units and their special actions.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { Rotation, TILE_SIZE, TileType, WireType } from '../types';
import type { GameSimulation, InputState, EnemyEntity } from '../simulation';
import { clamp } from './helpers';

export function isHackableKind(this: GameSimulation, kind: EnemyEntity['kind']): boolean {
  return (
    kind === 'drone' ||
    kind === 'shooter' ||
    kind === 'jumper' ||
    kind === 'shield' ||
    kind === 'blinker' ||
    kind === 'sentinel' ||
    kind === 'parasite' ||
    kind === 'manta' ||
    kind === 'dredge' ||
    kind === 'alarm' ||
    kind === 'turret' ||
    kind === 'magnet' ||
    kind === 'lens' ||
    kind === 'glaive' ||
    kind === 'cutter' ||
    kind === 'coil' ||
    kind === 'horizon'
  );
}

export function canEnemyPushCrates(this: GameSimulation, kind: EnemyEntity['kind']): boolean {
  return (
    kind === 'shield' ||
    kind === 'sentinel' ||
    kind === 'jumper' ||
    kind === 'glaive' ||
    kind === 'cutter' ||
    kind === 'dredge' ||
    kind === 'magnet' ||
    kind === 'horizon' ||
    kind === 'coil' ||
    kind === 'manta'
  );
}

export function canEnemyCarryTube(this: GameSimulation, kind: EnemyEntity['kind']): boolean {
  return kind !== 'turret' && kind !== 'alarm';
}

export function getActiveActor(this: GameSimulation): { x: number; y: number; facing: 1 | -1; enemy: EnemyEntity | null } {
  if (this.hackedEnemyId !== null) {
    const en = this.enemies.find((e) => e.id === this.hackedEnemyId && e.alive) ?? null;
    if (en) {
      return { x: en.x, y: en.y, facing: en.facing >= 0 ? 1 : -1, enemy: en };
    }
  }
  return { x: this.player.x, y: this.player.y, facing: this.player.facing, enemy: null };
}

export function isEnemyHackable(this: GameSimulation, e: EnemyEntity): boolean {
  if (!e.alive || e.hackStunTimer > 0 || !this.isHackableKind(e.kind)) return false;
  if (this.players.some((pl) => pl.hackedEnemyId === e.id)) return false;
  // Cross-ability synergy: a unit inside a Cryo Freeze [E] circle, or any unit during Slow Time [Q], is exposed at once!
  if (this.isFrozenAt(e.x, e.y) || this.player.slowTimer > 0) return true;
  switch (e.kind) {
    case 'shooter':
      return e.shooterCoolingTimer > 0.04;
    case 'blinker':
      return e.vulnTimer > 0.04;
    case 'shield':
      return (
        e.shieldBulwarkTimer > 0 ||
        (this.player.x - e.x) * e.facing < 6 ||
        e.turnDelayTimer > 0.02 ||
        e.hackCyanWindowTimer > 0
      );
    case 'manta':
      return e.state === 'breach' || e.state === 'cooling' || e.hackCyanWindowTimer > 0;
    case 'dredge':
      return (
        e.state === 'breach' ||
        e.state === 'frozen_air' ||
        e.state === 'stun_recover' ||
        e.hackCyanWindowTimer > 0
      );
    case 'alarm':
      return e.state === 'alarm' || e.hackCyanWindowTimer > 0;
    case 'turret':
      return e.state === 'cooldown' || e.hackCyanWindowTimer > 0;
    case 'magnet':
      return e.state === 'repulse' || e.hackCyanWindowTimer > 0;
    case 'lens':
      return e.state === 'overheat' || e.hackCyanWindowTimer > 0;
    case 'cutter':
      return e.state === 'overheat' || e.hackCyanWindowTimer > 0;
    case 'glaive':
      return e.state === 'stun' || e.glaiveBoomerangs.some((b) => b.isCyan) || e.hackCyanWindowTimer > 0;
    case 'coil':
      return e.state === 'anchored' || e.hackCyanWindowTimer > 0;
    case 'horizon':
      return (e.state === 'active' && e.horizonGateLockedTimer <= 0) || e.hackCyanWindowTimer > 0;
    case 'drone':
    case 'sentinel':
    case 'jumper':
    case 'parasite':
      return e.hackCyanWindowTimer > 0;
    default:
      return false;
  }
}

export function getHackedUnitMeta(this: GameSimulation, kind: EnemyEntity['kind']): { name: string; hint: string } {
  switch (kind) {
    case 'drone':
      return { name: 'DRONE D-02', hint: 'WASD: Fly 360° · [Space/Shift]: Cyan Plasma Shot + Pulse' };
    case 'shooter':
      return { name: 'SHOOTER R-08', hint: 'A/D: Glide · W/S: Aim · [Space/Shift]: Tri-Rail Shot' };
    case 'jumper':
      return { name: 'JUMPER J-04', hint: 'A/D: Hop-Move · [Space/Shift]: Extra Hyper Spring Leap' };
    case 'shield':
      return {
        name: 'SHIELD SH-05',
        hint: 'A/D: Advance · [Space/Shift]: Aegis Mirror Bash · [H]: Deploy 14s Bulwark Platform',
      };
    case 'blinker':
      return { name: 'BLINKER B-07', hint: 'WASD: Float · [Space/Shift]: Phase Blink (Walls/Gates)' };
    case 'sentinel':
      return { name: 'SENTINEL S-04', hint: 'A/D: Sprint · [Space]: Hop · [Shift]: Ram Tackle' };
    case 'parasite':
      return { name: 'PARASITE P-06', hint: 'WASD: Hover · [Space/Shift]: Inject 6.5s Conduit Power' };
    case 'manta':
      return { name: 'MANTA H-12', hint: 'WASD: Swim 360° (Water) · [Space/Shift]: Hydro Breach' };
    case 'dredge':
      return {
        name: 'DREDGE D-30',
        hint: 'A/D: Sub-Glide · W/S/[Space]: Breach Ceiling ↔ Floor · [Shift]: Breach + Cyan Mine',
      };
    case 'alarm':
      return { name: 'ALARM A-10', hint: 'WASD: Fly 360° · [Space/Shift]: Sonic Decoy Lure' };
    case 'turret':
      return { name: 'TURRET T-03', hint: 'WASD: Aim 360° · [Space/Shift]: Heavy Siege Plasma Shot' };
    case 'magnet':
      return { name: 'MAGNET M-11', hint: 'WASD: Hover · [Space/X]: Vortex Pull (Crates/Body) · [Shift/V]: Repulse Blast' };
    case 'lens':
      return { name: 'LENS L-14', hint: 'WASD: Move (or Steer Beam) · [Space/Shift]: Sustained Photovoltaic 2-Bounce Laser' };
    case 'glaive':
      return {
        name: 'GLAIVE R-29',
        hint: 'A/D: Move · [Space]: Jump · Hold [Shift]: Charge Boomerang Distance · W/S: Curve',
      };
    case 'cutter':
      return { name: 'CUTTER C-13', hint: 'A/D: Surface Glide · [Space/Shift]: Cyan Saw Slash' };
    case 'coil':
      return { name: 'COIL W-15', hint: 'WASD: Slither & Aim · [Space/Shift]: Hyper Harpoon Launch' };
    case 'horizon':
      return { name: 'HORIZON Z-22', hint: 'WASD: Carry Zero-G Field · [Space]: Gravity Lift · [Shift]: Singularity Surge' };
    default:
      return { name: kind.toUpperCase(), hint: '[H]: Eject' };
  }
}

export function triggerHack(this: GameSimulation, input?: InputState, playerIndex?: number): void {
  if (playerIndex !== undefined && this.players[playerIndex]) {
    return this.withPlayer(this.players[playerIndex], () => this.triggerHack(input));
  }
  if (this.outcome !== 'none' || !this.level.abilities.hacking) return;
  if (this.hackedEnemyId !== null) {
    this.ejectHack('manual');
    return;
  }
  if (this.hackCooldown > 0) return;

  const p = this.player;
  let best: EnemyEntity | null = null;
  let bestDist = 285;
  let blockedNear = false;
  let takenNear = false;
  for (const e of this.enemies) {
    if (!e.alive || !this.isHackableKind(e.kind)) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d <= 285) {
      if (this.players.some((pl) => pl.hackedEnemyId === e.id)) {
        takenNear = true;
        continue;
      }
      if (this.isEnemyHackable(e)) {
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      } else if (e.hackStunTimer <= 0) {
        blockedNear = true;
      }
    }
  }

  if (!best) {
    if (takenNear && !blockedNear) {
      this.showToast('Unité déjà contrôlée par un autre joueur !');
    } else if (blockedNear) {
      this.showToast('Signal verrouillé — Attendez la fenêtre CYAN (ou Cryo [E] / Slow [A/Q])');
    }
    return;
  }

  this.hackedEnemyId = best.id;
  this.hackBattery = this.hackMaxBattery;
  this.hackActionCd = 0.12;
  this.hackLinkVisualTimer = 0.85;
  this.hackBodyDanger = false;
  this.hackCandidateId = null;
  this.lensBeamHitSwitches.clear();
  this.lensBeamHitEnemies.clear();

  // Halt Nova in place (neural link trance — body remains physically here!)
  p.vx = 0;
  p.dashTimer = 0;
  p.jumpBuf = 0;
  p.slingshotTimer = 0;

  // Cleanly reset enemy's hostile attack states on hijack
  best.state =
    best.kind === 'manta' || best.kind === 'dredge'
      ? 'swim'
      : best.kind === 'glaive'
      ? 'ready'
      : 'active';
  best.chargeAmt = 0;
  best.timer = best.kind === 'jumper' || best.kind === 'magnet' ? 0 : 0.8;
  best.vx = 0;
  best.vy = 0;
  best.shooterLaserStart = null;
  best.shooterLaserEnd = null;
  best.shooterCoolingTimer = 0;
  best.shooterBurstStep = 0;
  best.alertedTimer = 0;
  best.breachTarget = null;
  best.alarmRelayTargets = [];
  best.beamSegments = [];
  best.aimLocked = false;
  best.slashTarget = null;
  best.ribbon = [];
  best.glaiveBoomerangs = [];
  best.glaiveDarts = [];
  best.glaiveArmed = true;
  best.glaiveCharge = 0;
  best.shieldBulwarkTimer = 0;
  best.shieldParryTimer = 0;
  best.shellOpen = 0;
  best.strikeTarget = null;
  best.anchorPoint = null;
  best.horizonBlades = [];
  best.horizonInvertedTimer = 0;
  best.horizonTelegraphProg = 0;
  if (best.kind === 'lens' || best.kind === 'drone') {
    best.aimAngle = best.facing >= 0 ? 0 : Math.PI;
  } else if (best.kind === 'coil') {
    best.strikeAngle = best.facing >= 0 ? 0 : Math.PI;
  }
  if (input) {
    const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (ix !== 0) best.facing = ix > 0 ? 1 : -1;
  }

  const meta = this.getHackedUnitMeta(best.kind);
  this.audio?.hackConnect();
  this.addShockwave(p.x, p.y, 92, '#38f9d7', 420);
  this.addShockwave(best.x, best.y, 110, '#38f9d7', 460);
  this.spawnParticles(p.x, p.y, 14, '#38f9d7', 170, 0.36, 3.2, 0);
  this.spawnParticles(best.x, best.y, 20, '#38f9d7', 220, 0.42, 3.6, 0);
  this.showToast(`NEURAL LINK: ${meta.name} — ${meta.hint}`);
}

export function ejectHack(this: GameSimulation, reason: 'manual' | 'battery' | 'body_hit' | 'lost'): void {
  if (this.hackedEnemyId === null) return;
  const controlled = this.enemies.find((e) => e.id === this.hackedEnemyId);
  let deployedShield = false;
  if (controlled && controlled.alive) {
    // Shield SH-05 deploys into a 14s Friendly Aegis Bulwark Platform on eject (blocks fire/lasers + reflects bolts + anti-spike platform!)
    if (controlled.kind === 'shield' && reason !== 'lost') {
      controlled.shieldBulwarkTimer = 14.0;
      controlled.shieldParryTimer = 0;
      controlled.hackStunTimer = 0;
      controlled.aegisPower = 1;
      deployedShield = true;
    } else {
      // Metroidvania-friendly overload stun (2.5s) instead of killing the enemy permanently
      controlled.hackStunTimer = 2.5;
    }
    controlled.vx = 0;
    controlled.vy = 0;
    controlled.state =
      controlled.kind === 'manta' || controlled.kind === 'dredge'
        ? 'swim'
        : controlled.kind === 'turret'
        ? 'cooldown'
        : controlled.kind === 'glaive'
        ? 'ready'
        : 'active';
    controlled.chargeAmt = 0;
    controlled.shooterLaserStart = null;
    controlled.shooterLaserEnd = null;
    controlled.alarmRelayTargets = [];
    controlled.beamSegments = [];
    controlled.aimLocked = false;
    controlled.slashTarget = null;
    controlled.ribbon = [];
    controlled.glaiveBoomerangs = [];
    controlled.glaiveDarts = [];
    controlled.glaiveArmed = true;
    controlled.glaiveCharge = 0;
    controlled.strikeTarget = null;
    controlled.anchorPoint = null;
    controlled.horizonBlades = [];
    controlled.horizonInvertedTimer = 0;
    controlled.horizonTelegraphProg = 0;
    if (
      controlled.kind === 'drone' ||
      controlled.kind === 'alarm' ||
      controlled.kind === 'parasite' ||
      controlled.kind === 'magnet' ||
      controlled.kind === 'lens' ||
      controlled.kind === 'coil' ||
      controlled.kind === 'horizon'
    ) {
      controlled.baseX = controlled.x;
      controlled.baseY = controlled.y;
      if (controlled.kind === 'horizon') {
        controlled.horizonTargetX = controlled.x;
        controlled.horizonTargetY = controlled.y;
      }
    } else if (controlled.kind === 'blinker' && controlled.anchors.length > 0) {
      controlled.anchors[controlled.anchorIdx] = { x: controlled.x, y: controlled.y };
    } else if (controlled.kind === 'dredge') {
      controlled.y = controlled.dredgeSurfaceY + controlled.surface * 8;
      controlled.dredgeAngle = controlled.facing >= 0 ? 0 : Math.PI;
    } else if (controlled.kind === 'cutter') {
      controlled.y = controlled.baseY;
      controlled.bladeSpeed = 4;
      controlled.bladeSpread = 0;
    } else if (controlled.kind === 'glaive') {
      controlled.baseX = controlled.x;
    } else if (controlled.kind === 'turret') {
      controlled.timer = 1.4;
    }
    this.addShockwave(controlled.x, controlled.y, 96, '#38f9d7', 380);
    this.spawnParticles(controlled.x, controlled.y, 16, '#38f9d7', 190, 0.4, 3.4, 40);
  }

  // Handle carried collectibles on eject:
  // - If enemy was destroyed ('lost'), anti-loss safety returns items cleanly to origin!
  // - Otherwise, drop items right where the unit stopped (enabling relay combos across Nova/Drone/Manta!)
  const prevCarrierId = this.hackedEnemyId;
  let droppedCount = 0;
  const carriedByPrev = this.collectibles.filter((c) => !c.collected && c.carriedByEnemyId === prevCarrierId);
  for (let i = 0; i < carriedByPrev.length; i++) {
    const col = carriedByPrev[i];
    col.carriedByEnemyId = null;
    col.deliveringToPlayer = false;
    if (reason === 'lost' || !controlled || !controlled.alive) {
      col.x = col.originX;
      col.y = col.originY;
      this.spawnParticles(col.x, col.y, 10, '#38f9d7', 140, 0.35, 3.0, 0);
    } else {
      const offset = (i - (carriedByPrev.length - 1) * 0.5) * 18;
      const dropX = clamp(controlled.x + offset, TILE_SIZE + 24, (this.level.cols - 1) * TILE_SIZE - 24);
      const dropY = clamp(controlled.y - 6, TILE_SIZE + 24, (this.level.rows - 1) * TILE_SIZE - 24);
      const dc = clamp(Math.floor(dropX / TILE_SIZE), 1, this.level.cols - 2);
      const dr = clamp(Math.floor(dropY / TILE_SIZE), 1, this.level.rows - 2);
      if (!this.isTileSolid(dc, dr, false)) {
        col.x = dropX;
        col.y = dropY;
      } else {
        col.x = controlled.x;
        col.y = controlled.y;
      }
      droppedCount++;
      this.spawnParticles(col.x, col.y, 8, '#38f9d7', 120, 0.3, 2.8, 0);
    }
  }

  // If the hacked unit was carrying an Electric Tube, snap-drop it cleanly nearby or return safely to origin!
  if (this.player.carriedTube && controlled && controlled.alive) {
    let placed = false;
    if (this.player.tubeGhost && this.player.tubeGhost.valid) {
      placed = this.placeCarriedTubeInto(this.player.tubeGhost.col, this.player.tubeGhost.row);
    }
    if (!placed) {
      const ec = clamp(Math.floor(controlled.x / TILE_SIZE), 1, this.level.cols - 2);
      const er = clamp(Math.floor(controlled.y / TILE_SIZE), 1, this.level.rows - 2);
      const fallbacks: Array<[number, number]> = [
        [ec, er],
        [ec + (controlled.facing >= 0 ? 1 : -1), er],
        [ec - (controlled.facing >= 0 ? 1 : -1), er],
        [ec, er - 1],
        [ec, er + 1],
      ];
      for (const [fc, fr] of fallbacks) {
        if (this.canPlaceTubeAt(fc, fr)) {
          placed = this.placeCarriedTubeInto(fc, fr);
          if (placed) break;
        }
      }
    }
    if (!placed) {
      this.returnCarriedTubeToOrigin();
    }
  }

  this.hackedEnemyId = null;
  this.hackBattery = 0;
  this.hackLinkVisualTimer = 0;
  this.hackBodyDanger = false;
  this.hackCooldown = 0.75;
  this.lensBeamHitSwitches.clear();
  this.lensBeamHitEnemies.clear();

  if (reason === 'body_hit') {
    this.audio?.hackAlert();
    this.showToast('LIEN NEURAL COUPÉ — Corps attaqué !');
  } else if (deployedShield) {
    this.audio?.hackEject();
    this.showToast('BOUCLIER SH-05 DÉPLOYÉ (14s) — Pare les lasers et protège des piques !');
  } else if (droppedCount > 0) {
    this.audio?.hackEject();
    this.showToast(`${droppedCount} item${droppedCount > 1 ? 's' : ''} déposé${droppedCount > 1 ? 's' : ''} sur place — Prêt pour relais !`);
  } else if (reason === 'battery') {
    this.audio?.hackEject();
    this.showToast('Batterie neurale épuisée — Retour sur Nova (Unité étourdie 2,5s)');
  } else if (reason === 'manual') {
    this.audio?.hackEject();
    this.showToast('Lien neural déconnecté — Unité étourdie 2,5s');
  }
}

export function triggerHackedUnitAction(this: GameSimulation, input: InputState, isJumpKey: boolean): void {
  if (this.hackedEnemyId === null) return;
  const e = this.enemies.find((en) => en.id === this.hackedEnemyId && en.alive);
  if (!e) {
    this.ejectHack('lost');
    return;
  }

  const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (ix !== 0) e.facing = ix > 0 ? 1 : -1;

  // Sentinel [Space] = crisp free ground hop; [Shift] = Ram Tackle
  if (e.kind === 'sentinel' && isJumpKey) {
    const footRow = Math.floor((e.y + 24) / TILE_SIZE);
    const midCol = Math.floor(e.x / TILE_SIZE);
    if (this.isHackedUnitFloorTile(midCol, footRow, e.y + 22) && Math.abs(e.vy) < 30) {
      e.vy = -520;
      this.audio?.jump();
      this.spawnParticles(e.x, e.y + 18, 8, '#38f9d7', 130, 0.25, 2.8, 90);
    }
    return;
  }

  // Glaive R-29 [Space] = crisp platformer Jump (free, no action cooldown!)
  if (e.kind === 'glaive' && isJumpKey) {
    const footRow = Math.floor((e.y + 25) / TILE_SIZE);
    const midCol = Math.floor(e.x / TILE_SIZE);
    if (this.isHackedUnitFloorTile(midCol, footRow, e.y + 20) && Math.abs(e.vy) < 35) {
      e.vy = -565;
      e.glaiveLeanVel -= e.facing * 2.4;
      this.audio?.jump();
      this.spawnParticles(e.x, e.y + 18, 10, '#38f9d7', 150, 0.28, 3.0, 90);
    }
    return;
  }

  if (this.hackActionCd > 0) return;

  if (e.kind === 'drone') {
    // D-02 Cyan Plasma Shot + Short-Range Pulse: fires a real directional Cyan Plasma Bolt AND pulses nearby switches/crates!
    this.hackActionCd = 0.34;
    this.hackBattery = Math.max(0, this.hackBattery - 0.38);
    const fireAng = ix !== 0 || iy !== 0 ? Math.atan2(iy, ix) : e.aimAngle;
    e.aimAngle = fireAng;
    const muzX = e.x + Math.cos(fireAng) * 20;
    const muzY = e.y + Math.sin(fireAng) * 20;
    this.hackBolts.push({
      x: muzX,
      y: muzY,
      vx: Math.cos(fireAng) * 740,
      vy: Math.sin(fireAng) * 740,
      life: 1.7,
      maxLife: 1.7,
      radius: 8,
      sourceId: e.id,
      label: 'D-02 CYAN CANNON',
      trail: [{ x: muzX, y: muzY }],
    });
    this.audio?.turretFire();
    this.addShockwave(e.x, e.y, 118, '#38f9d7', 480);
    this.spawnParticles(muzX, muzY, 16, '#38f9d7', 210, 0.34, 3.4, 0);
    this.toggleSwitchesNearby(e.x, e.y, 110);
    for (const c of this.crates) {
      if (c.dockedPlateId) continue;
      const dx = c.x - e.x;
      const dy = c.y - e.y;
      const d = Math.hypot(dx, dy);
      if (d > 2 && d < 135) {
        c.vx = clamp(c.vx + (dx / d) * 320, -320, 320);
        c.vy = clamp(c.vy + (dy / d) * 240, -320, 320);
      }
    }
    for (const other of this.enemies) {
      if (!other.alive || other.id === e.id) continue;
      const d = Math.hypot(other.x - e.x, other.y - e.y);
      if (d < 125) {
        other.hackStunTimer = Math.max(other.hackStunTimer, 1.4);
        other.hitFlash = 0.2;
        this.spawnParticles(other.x, other.y, 10, '#38f9d7', 160, 0.3, 3.0, 0);
      }
    }
  } else if (e.kind === 'shooter') {
    // R-08 Friendly Tri-Rail Plasma Bolt: damages hostile enemies, shatters CRACK walls, flips switches!
    this.hackActionCd = 0.28;
    this.hackBattery = Math.max(0, this.hackBattery - 0.38);
    const railIdx = e.shooterBurstStep % 3;
    e.shooterBurstStep = (e.shooterBurstStep + 1) % 3;
    e.shooterRailFlash[railIdx] = 1.0;
    e.shooterRailRecoilVel[railIdx] += 130;
    e.shooterBodyPitchVel -= 3.2 * e.facing;
    const aimRad = e.shooterAimPitch;
    const vx = Math.cos(aimRad) * 760 * e.facing;
    const vy = Math.sin(aimRad) * 760;
    const muzX = e.x + e.facing * 26;
    const muzY = e.y - 6 + Math.sin(aimRad) * 18;
    this.hackBolts.push({
      x: muzX,
      y: muzY,
      vx,
      vy,
      life: 1.5,
      maxLife: 1.5,
      radius: 8,
      sourceId: e.id,
      trail: [{ x: muzX, y: muzY }],
    });
    this.audio?.shooterShot(railIdx);
    this.addShockwave(muzX, muzY, 44, '#38f9d7', 340);
    this.spawnParticles(muzX, muzY, 10, '#38f9d7', 190, 0.26, 3.0, 0);
  } else if (e.kind === 'jumper') {
    // J-04 Extra-High Hyper Spring Leap: huge vertical jump (works grounded OR during low movement hop!)
    const footRow = Math.floor((e.y + 26) / TILE_SIZE);
    const midCol = Math.floor(e.x / TILE_SIZE);
    const nearFloor = this.isHackedUnitFloorTile(midCol, footRow, e.y + 22) || Math.abs(e.floorY - (e.y + 22)) < 58;
    if (!nearFloor) return;
    this.hackActionCd = 0.36;
    this.hackBattery = Math.max(0, this.hackBattery - 0.4);
    e.vy = -860;
    e.vx = (ix !== 0 ? ix : e.facing) * 320;
    e.scaleX = 0.68;
    e.scaleY = 1.38;
    e.launchRibbonAlpha = 1;
    e.timer = 0.16;
    this.audio?.bounce();
    this.addShockwave(e.x, e.y + 20, 96, '#38f9d7', 420);
    this.spawnParticles(e.x, e.y + 18, 18, '#38f9d7', 220, 0.38, 3.6, 80);
    this.toggleSwitchesNearby(e.x, e.y, 76);
  } else if (e.kind === 'shield') {
    // SH-05 Aegis Mirror Bash: forward surge + 0.50s Aegis Mirror Parry reflecting incoming hostile shots into Cyan Mirror Bolts!
    this.hackActionCd = 0.44;
    this.hackBattery = Math.max(0, this.hackBattery - 0.45);
    e.vx = e.facing * 540;
    e.blockFlash = 0.46;
    e.blockRipple = 1.0;
    e.shieldParryTimer = 0.5;
    this.audio?.hackAction();
    this.addShockwave(e.x + e.facing * 24, e.y, 98, '#38f9d7', 440);
    this.spawnParticles(e.x + e.facing * 24, e.y, 18, '#38f9d7', 230, 0.36, 3.5, 40);
    this.shatterCrackedNearby(e.x + e.facing * 32, e.y, 48);
    this.toggleSwitchesNearby(e.x + e.facing * 26, e.y, 52);
    // Immediately reflect any nearby hostile projectiles / shooter bolts right in front of the Aegis barrier!
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (Math.hypot(pr.x - (e.x + e.facing * 24), pr.y - e.y) < 92) {
        this.reflectProjectileFromShield(e, pr.x, pr.y, pr.vx, pr.vy);
        this.projectiles.splice(i, 1);
      }
    }
    for (const other of this.enemies) {
      if (!other.alive || other.id === e.id) continue;
      if (other.shooterBolts.length > 0) {
        for (let bi = other.shooterBolts.length - 1; bi >= 0; bi--) {
          const sb = other.shooterBolts[bi];
          if (Math.hypot(sb.x - (e.x + e.facing * 24), sb.y - e.y) < 92) {
            this.reflectProjectileFromShield(e, sb.x, sb.y, sb.vx, sb.vy);
            other.shooterBolts.splice(bi, 1);
          }
        }
      }
    }
    for (const c of this.crates) {
      if (!c.dockedPlateId && Math.hypot(c.x - (e.x + e.facing * 24), c.y - e.y) < 74) {
        c.vx = e.facing * 340;
      }
    }
    for (const other of this.enemies) {
      if (!other.alive || other.id === e.id) continue;
      if (Math.hypot(other.x - (e.x + e.facing * 28), other.y - e.y) < 62) {
        this.damageHostileEnemy(other, 2, e.facing, 'SH-05 AEGIS BASH');
      }
    }
  } else if (e.kind === 'blinker') {
    // B-07 Phase Blink: teleports ~175px right through solid walls, Electric Gates, and Laser Gates!
    this.hackActionCd = 0.5;
    this.hackBattery = Math.max(0, this.hackBattery - 1.15);
    let dx = ix;
    let dy = iy;
    if (dx === 0 && dy === 0) dx = e.facing;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const worldMinX = TILE_SIZE * 1.4;
    const worldMaxX = (this.level.cols - 1.4) * TILE_SIZE;
    const worldMinY = TILE_SIZE * 1.4;
    const worldMaxY = (this.level.rows - 1.4) * TILE_SIZE;
    let landed = false;
    let destX = e.x;
    let destY = e.y;
    for (let dist = 176; dist >= 64; dist -= 16) {
      const tx = clamp(e.x + nx * dist, worldMinX, worldMaxX);
      const ty = clamp(e.y + ny * dist, worldMinY, worldMaxY);
      const tc = Math.floor(tx / TILE_SIZE);
      const tr = Math.floor(ty / TILE_SIZE);
      const tile = this.tiles[tr]?.[tc] ?? TileType.SOLID;
      if (!this.isTileSolid(tc, tr, false) && tile !== TileType.PLASMA && tile !== TileType.SPIKE) {
        destX = tx;
        destY = ty;
        landed = true;
        break;
      }
    }
    this.spawnParticles(e.x, e.y, 16, '#38f9d7', 190, 0.36, 3.4, 0);
    this.addShockwave(e.x, e.y, 72, '#38f9d7', 380);
    if (landed) {
      e.x = destX;
      e.y = destY;
      this.toggleSwitchesNearby(e.x, e.y, 56);
    }
    this.spawnParticles(e.x, e.y, 18, '#38f9d7', 210, 0.4, 3.6, 0);
    this.addShockwave(e.x, e.y, 84, '#38f9d7', 420);
    this.audio?.blinkerWarp();
  } else if (e.kind === 'sentinel') {
    // S-04 Ram Tackle: high-speed ground dash shattering Cracked Walls, flipping switches & damaging hostiles
    this.hackActionCd = 0.45;
    this.hackBattery = Math.max(0, this.hackBattery - 0.75);
    e.vx = e.facing * 580;
    this.audio?.dash();
    this.addShockwave(e.x + e.facing * 18, e.y, 80, '#38f9d7', 420);
    this.spawnParticles(e.x, e.y, 14, '#38f9d7', 200, 0.32, 3.4, 40);
    this.shatterCrackedNearby(e.x + e.facing * 28, e.y, 44);
    this.toggleSwitchesNearby(e.x + e.facing * 22, e.y, 44);
    for (const other of this.enemies) {
      if (!other.alive || other.id === e.id) continue;
      if (Math.hypot(other.x - (e.x + e.facing * 26), other.y - e.y) < 58) {
        this.damageHostileEnemy(other, 2, e.facing, 'S-04 RAM TACKLE');
      }
    }
  } else if (e.kind === 'parasite') {
    // P-06 Power Surge: injects 6.5s of live BFS conduit power into nearby wires, tubes, gates, bridges & capacitors!
    this.hackActionCd = 0.45;
    this.hackBattery = Math.max(0, this.hackBattery - 0.8);
    const rad = 122;
    const c0 = clamp(Math.floor((e.x - rad) / TILE_SIZE), 0, this.level.cols - 1);
    const c1 = clamp(Math.floor((e.x + rad) / TILE_SIZE), 0, this.level.cols - 1);
    const r0 = clamp(Math.floor((e.y - rad) / TILE_SIZE), 0, this.level.rows - 1);
    const r1 = clamp(Math.floor((e.y + rad) / TILE_SIZE), 0, this.level.rows - 1);
    let injected = 0;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const cx = (c + 0.5) * TILE_SIZE;
        const cy = (r + 0.5) * TILE_SIZE;
        if (Math.hypot(cx - e.x, cy - e.y) > rad + 20) continue;
        const wt = this.wires[r][c];
        const tt = this.tiles[r][c];
        if (wt !== WireType.NONE || tt === TileType.E_GATE || tt === TileType.BRIDGE) {
          const idx = r * this.level.cols + c;
          this.hackPowerNodes.set(idx, 6.5);
          if (wt === WireType.CAPACITOR) {
            this.capacitorCharges.set(idx, 1.0);
          }
          injected++;
        }
      }
    }
    this.toggleSwitchesNearby(e.x, e.y, 92);
    this.recomputeWiring();
    this.audio?.powerUp();
    this.addShockwave(e.x, e.y, 132, '#38f9d7', 480);
    this.spawnParticles(e.x, e.y, 22, '#38f9d7', 230, 0.42, 3.6, 0);
    if (injected > 0) {
      this.showToast(`P-06 POWER SURGE — ${injected} conduit${injected > 1 ? 's' : ''} energized (6.5s)!`);
    }
  } else if (e.kind === 'manta') {
    // H-12 Hydro Breach: directional water/air lunge shattering CRACK walls, flipping switches & ramming hostiles!
    this.hackActionCd = 0.42;
    this.hackBattery = Math.max(0, this.hackBattery - 0.75);
    let dx = ix;
    let dy = iy;
    if (dx === 0 && dy === 0) {
      dx = e.facing * 0.65;
      dy = -0.76;
    }
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    e.vx = nx * 560;
    e.vy = ny * 560;
    e.state = 'breach';
    e.wingSpread = 8;
    this.audio?.mantaBreach();
    this.addShockwave(e.x, e.y, 102, '#38f9d7', 460);
    this.spawnParticles(e.x, e.y, 18, '#7ff0ff', 220, 0.4, 3.5, 160);
    this.shatterCrackedNearby(e.x + nx * 28, e.y + ny * 28, 48);
    this.toggleSwitchesNearby(e.x, e.y, 72);
    for (const c of this.crates) {
      if (!c.dockedPlateId && Math.hypot(c.x - e.x, c.y - e.y) < 86) {
        c.vx = clamp(c.vx + nx * 320, -320, 320);
        c.vy = clamp(c.vy + ny * 260, -320, 320);
      }
    }
    for (const other of this.enemies) {
      if (!other.alive || other.id === e.id) continue;
      if (Math.hypot(other.x - (e.x + nx * 24), other.y - (e.y + ny * 24)) < other.radius + 48) {
        this.damageHostileEnemy(other, 2, nx >= 0 ? 1 : -1, 'H-12 HYDRO BREACH');
      }
    }
  } else if (e.kind === 'dredge') {
    // D-30 Ceiling <-> Floor Breach! [Space] = clean Breach Launch across to ceiling/floor; [Shift] = Breach + 96px Cyan Depth Mine!
    const colNow = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
    e.dredgeOppSurfaceY = this.scanDredgeOppSurface(colNow, e.dredgeSurfaceY, e.surface);
    e.state = 'breach';
    e.vy = -e.surface * 760;
    e.vx = (ix !== 0 ? ix : e.facing) * (isJumpKey ? 220 : 260);
    e.dredgeFinVel += 220;
    if (isJumpKey) {
      this.hackActionCd = 0.3;
      this.hackBattery = Math.max(0, this.hackBattery - 0.3);
      this.audio?.dredgeBreach(false);
      this.addShockwave(e.x, e.dredgeSurfaceY, 82, '#38f9d7', 380);
      this.spawnParticles(e.x, e.dredgeSurfaceY, 16, '#38f9d7', 210, 0.36, 3.2, 80);
    } else {
      this.hackActionCd = 0.44;
      this.hackBattery = Math.max(0, this.hackBattery - 0.45);
      const blastX = e.x;
      const blastY = e.y - e.surface * 24;
      e.dredgeCrossBlasts.push({ x: blastX, y: blastY, life: 0.38, maxLife: 0.38, isCyan: true });
      this.audio?.dredgeMineBlast(true);
      this.addShockwave(blastX, blastY, 122, '#38f9d7', 480);
      this.spawnParticles(blastX, blastY, 22, '#38f9d7', 240, 0.42, 3.6, 80);
      this.shatterCrackedNearby(blastX, blastY, 96);
      this.toggleSwitchesNearby(blastX, blastY, 96);
      for (const c of this.crates) {
        if (!c.dockedPlateId && Math.hypot(c.x - blastX, c.y - blastY) < 110) {
          c.vx = clamp(c.vx + (c.x >= blastX ? 1 : -1) * 320, -320, 320);
          c.vy = -220;
        }
      }
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        if (Math.hypot(other.x - blastX, other.y - blastY) < other.radius + 98) {
          this.damageHostileEnemy(other, 2, other.x >= blastX ? 1 : -1, 'D-30 CYAN MINE');
        }
      }
    }
  } else if (e.kind === 'alarm') {
    // A-10 Sonic Decoy Lure: emits a wide cyan acoustic pulse redirecting hostile enemies AWAY from Nova's body!
    this.hackActionCd = 0.5;
    this.hackBattery = Math.max(0, this.hackBattery - 0.8);
    e.shellOpen = 10;
    const relayTargets: Array<{ x: number; y: number }> = [];
    for (const other of this.enemies) {
      if (!other.alive || other.id === e.id || other.kind === 'parasite') continue;
      if (Math.hypot(other.x - e.x, other.y - e.y) <= 480) {
        other.alertedTimer = 5.0;
        other.alertTargetX = e.x;
        other.alertTargetY = e.y;
        relayTargets.push({ x: other.x, y: other.y });
        this.spawnParticles(other.x, other.y, 8, '#38f9d7', 140, 0.3, 3.0, 0);
      }
    }
    e.alarmRelayTargets = relayTargets;
    this.toggleSwitchesNearby(e.x, e.y, 115);
    this.audio?.alarmWave();
    this.addShockwave(e.x, e.y, 340, '#38f9d7', 540);
    this.spawnParticles(e.x, e.y, 22, '#38f9d7', 240, 0.44, 3.4, 0);
    if (relayTargets.length > 0) {
      this.showToast(
        `A-10 SONIC DECOY — ${relayTargets.length} hostile${relayTargets.length > 1 ? 's' : ''} lured away from Nova!`
      );
    }
  } else if (e.kind === 'turret') {
    // T-03 Heavy Siege Plasma Shot: long-range cyan cannon bolt shattering CRACK walls, flipping switches & blasting hostiles!
    this.hackActionCd = 0.34;
    this.hackBattery = Math.max(0, this.hackBattery - 0.4);
    e.recoil = 1;
    const ang = e.aimAngle;
    const muzX = e.x + Math.cos(ang) * 26;
    const muzY = e.y + Math.sin(ang) * 26;
    this.hackBolts.push({
      x: muzX,
      y: muzY,
      vx: Math.cos(ang) * 860,
      vy: Math.sin(ang) * 860,
      life: 2.2,
      maxLife: 2.2,
      radius: 10,
      sourceId: e.id,
      label: 'T-03 SIEGE CANNON',
      trail: [{ x: muzX, y: muzY }],
    });
    this.audio?.turretFire();
    this.addShockwave(muzX, muzY, 56, '#38f9d7', 380);
    this.spawnParticles(muzX, muzY, 14, '#38f9d7', 220, 0.3, 3.4, 0);
  } else if (e.kind === 'magnet') {
    // M-11 Dipole Magnet: [Space/X] Pulls crates, hostiles & even rescues Nova's body! [Shift/V] Violent Repulse Blast!
    if (isJumpKey) {
      this.hackActionCd = 0.36;
      this.hackBattery = Math.max(0, this.hackBattery - 0.35);
      e.shellOpen = -6;
      e.timer = 0.35; // Triggers visible cyan vortex pull rings in renderer
      this.audio?.magnetPull();
      this.addShockwave(e.x, e.y, 170, '#38f9d7', 420);
      this.spawnParticles(e.x, e.y, 20, '#38f9d7', 200, 0.38, 3.3, 0);
      this.toggleSwitchesNearby(e.x, e.y, 125);
      for (const c of this.crates) {
        if (c.dockedPlateId) continue;
        const dx = e.x - c.x;
        const dy = e.y - c.y;
        const d = Math.hypot(dx, dy);
        if (d > 24 && d < 460) {
          c.vx = clamp(c.vx + (dx / d) * 440, -390, 390);
          c.vy = clamp(c.vy + (dy / d) * 340, -350, 350);
        }
      }
      // Pull Nova's own idle body safely toward M-11 (rescue from hazards!)
      const pdx = e.x - this.player.x;
      const pdy = e.y - this.player.y;
      const pd = Math.hypot(pdx, pdy);
      if (pd > 36 && pd < 460) {
        const stepPull = Math.min(115, pd - 32);
        this.moveEntityClamped(this.player, (pdx / pd) * stepPull, (pdy / pd) * stepPull * 0.65, false);
        this.spawnParticles(this.player.x, this.player.y, 12, '#38f9d7', 160, 0.32, 3.2, 0);
      }
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        const dx = e.x - other.x;
        const dy = e.y - other.y;
        const d = Math.hypot(dx, dy);
        if (d > 30 && d < 400) {
          other.vx = clamp(other.vx + (dx / d) * 320, -360, 360);
          other.hackStunTimer = Math.max(other.hackStunTimer, 0.9);
          other.hitFlash = 0.2;
        }
      }
    } else {
      this.hackActionCd = 0.4;
      this.hackBattery = Math.max(0, this.hackBattery - 0.4);
      e.shellOpen = 12;
      e.timer = 0.35;
      this.audio?.magnetRepulse();
      this.addShockwave(e.x, e.y, 260, '#38f9d7', 540);
      this.spawnParticles(e.x, e.y, 26, '#38f9d7', 270, 0.44, 3.6, 0);
      this.shatterCrackedNearby(e.x, e.y, 102);
      this.toggleSwitchesNearby(e.x, e.y, 150);
      for (const c of this.crates) {
        if (c.dockedPlateId) continue;
        const dx = c.x - e.x;
        const dy = c.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 2 && d < 440) {
          c.vx = clamp(c.vx + (dx / d) * 500, -440, 440);
          c.vy = clamp(c.vy + (dy / d) * 340 - 120, -400, 400);
        }
      }
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        const dx = other.x - e.x;
        const dy = other.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d < 245) {
          this.damageHostileEnemy(other, 1, dx >= 0 ? 1 : -1, 'M-11 DIPOLE REPULSE');
          other.hackStunTimer = Math.max(other.hackStunTimer, 1.6);
        }
      }
    }
  } else if (e.kind === 'lens') {
    // L-14 Sustained Steerable Photovoltaic 2-Bounce Prism Laser!
    // Pressing [Space/Shift] anchors L-14 for 1.6s while WASD smoothly steers a live 2-bounce laser that
    // shatters CRACK walls, flips switches, slices hostiles AND remotely ENERGIZES wires/gates/bridges for 5.5s!
    if (e.state === 'fire') {
      e.state = 'active';
      e.timer = 0;
      this.hackActionCd = 0.18;
      return;
    }
    this.hackActionCd = 0.25;
    this.hackBattery = Math.max(0, this.hackBattery - 0.45);
    e.state = 'fire';
    e.timer = 1.6;
    e.shellOpen = 10;
    this.lensBeamHitSwitches.clear();
    this.lensBeamHitEnemies.clear();
    this.audio?.lensFire();
    this.addShockwave(e.x, e.y, 88, '#38f9d7', 420);
    this.spawnParticles(e.x, e.y, 16, '#38f9d7', 210, 0.36, 3.4, 0);
    this.fireHackedPrismBeam(e, e.x, e.y, e.aimAngle, this.lensBeamHitSwitches, this.lensBeamHitEnemies, 0.22);
  } else if (e.kind === 'glaive') {
    // R-29 Hold-to-Charge Cyan Boomerang: hold [Shift] to dial throw distance (155px..560px), release to throw!
    if (e.glaiveBoomerangs.length >= 2) return;
    if (input.dashHeld) {
      e.glaiveCharge = Math.max(e.glaiveCharge, 0.05);
      return;
    }
    this.launchHackedGlaiveBoomerang(e, input, 0.55);
  } else if (e.kind === 'cutter') {
    // C-13 Cyan Saw Slash: high-speed 720px/s saw-dash slicing CRACK walls, flipping switches & bisecting hostiles!
    this.hackActionCd = 0.38;
    this.hackBattery = Math.max(0, this.hackBattery - 0.4);
    let dx = ix;
    let dy = iy;
    if (dx === 0 && dy === 0) dx = e.facing;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    e.state = 'slash';
    e.timer = 0.34;
    e.bladeSpeed = 34;
    e.bladeSpread = -2;
    e.vx = nx * 720;
    e.vy = ny * 720;
    e.ribbon = [{ x: e.x, y: e.y }];
    this.audio?.cutterSlash();
    this.addShockwave(e.x, e.y, 88, '#38f9d7', 440);
    this.spawnParticles(e.x, e.y, 18, '#38f9d7', 230, 0.36, 3.4, 0);
    this.shatterCrackedNearby(e.x + nx * 28, e.y + ny * 28, 48);
    this.toggleSwitchesNearby(e.x + nx * 24, e.y + ny * 24, 56);
    for (const other of this.enemies) {
      if (!other.alive || other.id === e.id) continue;
      if (Math.hypot(other.x - (e.x + nx * 24), other.y - (e.y + ny * 24)) < other.radius + 48) {
        this.damageHostileEnemy(other, 2, nx >= 0 ? 1 : -1, 'C-13 SAW SLASH');
      }
    }
  } else if (e.kind === 'coil') {
    // W-15 Hyper Harpoon Launch: 980px/s serpentine harpoon dash piercing CRACK walls, flipping switches & impaling hostiles!
    this.hackActionCd = 0.4;
    this.hackBattery = Math.max(0, this.hackBattery - 0.42);
    const ang = ix !== 0 || iy !== 0 ? Math.atan2(iy, ix) : e.strikeAngle;
    e.strikeAngle = ang;
    e.state = 'strike';
    e.timer = 0.55;
    e.vx = Math.cos(ang) * 980;
    e.vy = Math.sin(ang) * 980;
    e.ribbon = [{ x: e.x, y: e.y }];
    this.audio?.coilStrike();
    this.addShockwave(e.x, e.y, 92, '#38f9d7', 460);
    this.spawnParticles(e.x, e.y, 18, '#38f9d7', 240, 0.36, 3.4, 0);
    this.shatterCrackedNearby(e.x + Math.cos(ang) * 28, e.y + Math.sin(ang) * 28, 46);
    this.toggleSwitchesNearby(e.x, e.y, 56);
  } else if (e.kind === 'horizon') {
    // Z-22 Horizon Anomaly: [Space] Gravity Lift (floats crates, stuns/lifts hostiles & lifts Nova safely!)
    // [Shift] Singularity Surge (220px cyan zero-G blast shattering CRACK walls, flipping switches & blasting hostiles!)
    if (isJumpKey) {
      this.hackActionCd = 0.38;
      this.hackBattery = Math.max(0, this.hackBattery - 0.38);
      e.horizonRingExpand = 9;
      this.audio?.horizonInvert();
      this.addShockwave(e.x, e.y, e.horizonFieldR, '#38f9d7', 420);
      this.spawnParticles(e.x, e.y, 20, '#38f9d7', 190, 0.4, 3.4, 0);
      this.toggleSwitchesNearby(e.x, e.y, e.horizonFieldR);
      for (const c of this.crates) {
        if (c.dockedPlateId) continue;
        if (Math.hypot(c.x - e.x, c.y - e.y) <= e.horizonFieldR + 40) {
          c.vy = -340;
          c.vx = clamp(c.vx + (e.x - c.x) * 1.4, -300, 300);
        }
      }
      // Gently float Nova's body upward/toward Horizon center when inside bubble!
      const pdx = e.x - this.player.x;
      const pdy = e.y - this.player.y;
      const pd = Math.hypot(pdx, pdy);
      if (pd <= e.horizonFieldR + 60) {
        this.moveEntityClamped(
          this.player,
          pd > 24 ? (pdx / pd) * Math.min(72, pd - 16) : 0,
          -68,
          false
        );
        this.player.vy = -120;
        this.spawnParticles(this.player.x, this.player.y, 12, '#38f9d7', 150, 0.34, 3.2, 0);
      }
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) <= e.horizonFieldR + 30) {
          other.vy = -320;
          other.hackStunTimer = Math.max(other.hackStunTimer, 1.3);
          other.hitFlash = 0.2;
        }
      }
    } else {
      this.hackActionCd = 0.44;
      this.hackBattery = Math.max(0, this.hackBattery - 0.45);
      e.horizonRingExpand = 13;
      this.audio?.horizonTide();
      this.addShockwave(e.x, e.y, e.horizonFieldR + 50, '#38f9d7', 520);
      this.spawnParticles(e.x, e.y, 26, '#38f9d7', 260, 0.45, 3.6, 0);
      this.shatterCrackedNearby(e.x, e.y, e.horizonFieldR + 30);
      this.toggleSwitchesNearby(e.x, e.y, e.horizonFieldR + 20);
      for (const c of this.crates) {
        if (c.dockedPlateId) continue;
        const dx = c.x - e.x;
        const dy = c.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 2 && d < e.horizonFieldR + 50) {
          c.vx = clamp(c.vx + (dx / d) * 420, -400, 400);
          c.vy = -260;
        }
      }
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        const dx = other.x - e.x;
        const dy = other.y - e.y;
        if (Math.hypot(dx, dy) <= e.horizonFieldR + 35) {
          this.damageHostileEnemy(other, 2, dx >= 0 ? 1 : -1, 'Z-22 SINGULARITY SURGE');
          other.vy = -260;
        }
      }
    }
  }
}

export function launchHackedGlaiveBoomerang(this: GameSimulation, e: EnemyEntity, input: InputState, chargeFrac: number): void {
  if (e.glaiveBoomerangs.length >= 2) return;
  const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const charge = clamp(chargeFrac, 0, 1);
  const throwDist = 155 + charge * 405; // 155px quick tap -> 560px full charge!
  this.hackActionCd = 0.32;
  this.hackBattery = Math.max(0, this.hackBattery - 0.38);
  const curveSign: 1 | -1 = iy < 0 ? -1 : iy > 0 ? 1 : e.surface > 0 ? -1 : 1;
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  const apexX = clamp(e.x + e.facing * throwDist, TILE_SIZE + 36, worldW - TILE_SIZE - 36);
  const apexY = clamp(
    e.y + (iy !== 0 ? iy * (80 + charge * 85) : curveSign * 26),
    TILE_SIZE + 36,
    worldH - TILE_SIZE - 36
  );
  const ctrlX = (e.x + apexX) * 0.52;
  const ctrlY = clamp((e.y + apexY) * 0.5 + curveSign * (82 + charge * 54), TILE_SIZE + 30, worldH - TILE_SIZE - 30);
  const outDur = 0.32 + charge * 0.28;
  const retDur = 0.36 + charge * 0.28;
  e.glaiveArmed = false;
  e.glaiveCharge = 0;
  e.glaiveCradleVel += 220;
  e.glaiveLeanVel -= 3.2 * e.facing;
  e.glaiveBoomerangs.push({
    x: e.x,
    y: e.y,
    startX: e.x,
    startY: e.y,
    ctrlX,
    ctrlY,
    apexX,
    apexY,
    vx: 0,
    vy: 0,
    curveSign,
    scale: 1.04 + charge * 0.16,
    spin: 0,
    state: 'OUTBOUND',
    delayTimer: 0,
    t: 0,
    outDur,
    apexTimer: 0.14,
    apexNotified: false,
    retDur,
    retCtrlOffset: -curveSign * (76 + charge * 54),
    isCyan: true,
    freezeTimer: 0,
    freezeMax: 2.8,
    life: 3.4,
    trail: [],
  });
  this.audio?.glaiveThrow(charge > 0.72);
  this.addShockwave(e.x, e.y, 56 + charge * 36, '#38f9d7', 360);
  this.spawnParticles(e.x, e.y, 12 + Math.round(charge * 8), '#38f9d7', 190, 0.32, 3.2, 0);
}

export function reflectProjectileFromShield(this: GameSimulation, 
  shield: EnemyEntity,
  px: number,
  py: number,
  inVx: number,
  inVy: number
): void {
  const spd = Math.hypot(inVx, inVy);
  let rvx = shield.facing * 780;
  let rvy = 0;
  if (spd > 20) {
    rvx = (-inVx / spd) * 780;
    rvy = (-inVy / spd) * 780;
  }
  shield.blockFlash = 0.38;
  shield.blockRipple = 1.0;
  this.audio?.armoredParry();
  this.addShockwave(px, py, 64, '#38f9d7', 380);
  this.spawnParticles(px, py, 14, '#38f9d7', 210, 0.32, 3.3, 0);
  this.hackBolts.push({
    x: px + Math.sign(rvx || shield.facing) * 10,
    y: py,
    vx: rvx,
    vy: rvy,
    life: 1.9,
    maxLife: 1.9,
    radius: 9,
    sourceId: shield.id,
    label: 'SH-05 AEGIS MIRROR',
    trail: [{ x: px, y: py }],
  });
}

export function clipRayAgainstShieldBulwarks(this: GameSimulation, 
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { x: number; y: number; shield: EnemyEntity | null } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1) return { x: x2, y: y2, shield: null };
  let bestT = 1;
  let hitShield: EnemyEntity | null = null;
  for (const s of this.enemies) {
    if (!s.alive || s.kind !== 'shield') continue;
    if (!this.players.some((pl) => pl.hackedEnemyId === s.id) && s.shieldBulwarkTimer <= 0) continue;
    const sx = s.x + s.facing * 12;
    const sy = s.y;
    const proj = clamp(((sx - x1) * dx + (sy - y1) * dy) / lenSq, 0, 1);
    const cx = x1 + dx * proj;
    const cy = y1 + dy * proj;
    if (Math.hypot(cx - sx, cy - sy) <= 30 && proj < bestT) {
      bestT = proj;
      hitShield = s;
    }
  }
  if (hitShield) {
    const hx = x1 + dx * bestT;
    const hy = y1 + dy * bestT;
    hitShield.blockFlash = Math.max(hitShield.blockFlash, 0.14);
    hitShield.blockRipple = Math.max(hitShield.blockRipple, 0.65);
    return { x: hx, y: hy, shield: hitShield };
  }
  return { x: x2, y: y2, shield: null };
}

export function scanDredgeOppSurface(this: GameSimulation, col: number, surfaceY: number, surface: 1 | -1): number | null {
  const startRow = clamp(
    Math.floor((surfaceY - surface * 24) / TILE_SIZE),
    0,
    this.level.rows - 1
  );
  for (let step = 1; step < this.level.rows; step++) {
    const r = startRow - surface * step;
    if (r < 0 || r >= this.level.rows) break;
    if (this.isTileSolid(col, r, false)) {
      return surface > 0 ? (r + 1) * TILE_SIZE : r * TILE_SIZE;
    }
  }
  return null;
}

export function previewPrismBeam(this: GameSimulation, 
  startX: number,
  startY: number,
  startAng: number
): Array<{ x1: number; y1: number; x2: number; y2: number }> {
  const segments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  let ox = startX;
  let oy = startY;
  let dx = Math.cos(startAng);
  let dy = Math.sin(startAng);
  const step = 10;

  for (let bounce = 0; bounce < 3; bounce++) {
    let lx = ox;
    let ly = oy;
    let prevC = Math.floor(ox / TILE_SIZE);
    let prevR = Math.floor(oy / TILE_SIZE);
    let hitWall = false;
    const maxLen = bounce === 0 ? 480 : 340;
    for (let d = step; d <= maxLen; d += step) {
      const nx = ox + dx * d;
      const ny = oy + dy * d;
      if (nx <= TILE_SIZE || nx >= worldW - TILE_SIZE || ny <= TILE_SIZE || ny >= worldH - TILE_SIZE) {
        segments.push({ x1: ox, y1: oy, x2: lx, y2: ly });
        hitWall = true;
        if (nx <= TILE_SIZE || nx >= worldW - TILE_SIZE) dx = -dx;
        if (ny <= TILE_SIZE || ny >= worldH - TILE_SIZE) dy = -dy;
        ox = lx;
        oy = ly;
        break;
      }
      const c = Math.floor(nx / TILE_SIZE);
      const r = Math.floor(ny / TILE_SIZE);
      if (this.tiles[r]?.[c] !== TileType.CRACK && this.isTileSolid(c, r, false)) {
        segments.push({ x1: ox, y1: oy, x2: lx, y2: ly });
        hitWall = true;
        if (c !== prevC && r !== prevR) {
          if (this.isTileSolid(c, prevR, false)) dx = -dx;
          else dy = -dy;
        } else if (c !== prevC) {
          dx = -dx;
        } else {
          dy = -dy;
        }
        ox = lx;
        oy = ly;
        break;
      }
      lx = nx;
      ly = ny;
      prevC = c;
      prevR = r;
    }
    if (!hitWall) {
      segments.push({ x1: ox, y1: oy, x2: lx, y2: ly });
      break;
    }
  }
  return segments;
}

export function fireHackedPrismBeam(this: GameSimulation, 
  e: EnemyEntity,
  startX: number,
  startY: number,
  startAng: number,
  hitSwitches = new Set<number>(),
  hitEnemies = new Set<string>(),
  beamDuration = 0.38
): void {
  const segments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  let ox = startX;
  let oy = startY;
  let dx = Math.cos(startAng);
  let dy = Math.sin(startAng);
  const step = 8;
  let energizedCircuit = false;

  for (let bounce = 0; bounce < 3; bounce++) {
    let lx = ox;
    let ly = oy;
    let prevC = Math.floor(ox / TILE_SIZE);
    let prevR = Math.floor(oy / TILE_SIZE);
    let hitWall = false;
    const maxLen = bounce === 0 ? 520 : 380;
    for (let d = step; d <= maxLen; d += step) {
      const nx = ox + dx * d;
      const ny = oy + dy * d;
      if (nx <= TILE_SIZE || nx >= worldW - TILE_SIZE || ny <= TILE_SIZE || ny >= worldH - TILE_SIZE) {
        segments.push({ x1: ox, y1: oy, x2: lx, y2: ly });
        hitWall = true;
        if (nx <= TILE_SIZE || nx >= worldW - TILE_SIZE) dx = -dx;
        if (ny <= TILE_SIZE || ny >= worldH - TILE_SIZE) dy = -dy;
        ox = lx;
        oy = ly;
        break;
      }
      const c = Math.floor(nx / TILE_SIZE);
      const r = Math.floor(ny / TILE_SIZE);
      const cellIdx = r * this.level.cols + c;

      // Shatter Cracked Walls right through the beam path!
      if (this.tiles[r]?.[c] === TileType.CRACK) {
        this.shatterCrackedAt(c, r);
      }

      // Photovoltaic Optical Power Relay: laser energizes any Wire, Capacitor, E-Gate or Energy Bridge it hits for 5.5s!
      const wt = this.wires[r]?.[c] ?? WireType.NONE;
      const tt = this.tiles[r]?.[c] ?? TileType.AIR;
      if (wt !== WireType.NONE || tt === TileType.E_GATE || tt === TileType.BRIDGE) {
        this.hackPowerNodes.set(cellIdx, 5.5);
        if (wt === WireType.CAPACITOR) this.capacitorCharges.set(cellIdx, 1.0);
        energizedCircuit = true;
      }

      // Flip ON/OFF & Wire switches (once per firing cycle)
      if (!hitSwitches.has(cellIdx)) {
        if (tt === TileType.SWITCH_TRIG) {
          hitSwitches.add(cellIdx);
          this.switchToggleCd = 0;
          this.triggerSwitchBlocks(c, r);
        }
        if (wt === WireType.SWITCH) {
          hitSwitches.add(cellIdx);
          if (this.activeSwitches.has(cellIdx)) this.activeSwitches.delete(cellIdx);
          else this.activeSwitches.add(cellIdx);
          this.recomputeWiring();
          this.audio?.powerUp();
          this.addShockwave((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 96, '#38f9d7', 420);
        }
      }

      // Slice hostile enemies along beam
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id || hitEnemies.has(other.id)) continue;
        if (Math.hypot(other.x - nx, other.y - ny) < other.radius + 16) {
          hitEnemies.add(other.id);
          this.damageHostileEnemy(other, 2, dx >= 0 ? 1 : -1, 'L-14 PHOTOVOLTAIC BEAM');
        }
      }

      if (this.isTileSolid(c, r, false)) {
        segments.push({ x1: ox, y1: oy, x2: lx, y2: ly });
        if (Math.random() < 0.35) {
          this.spawnParticles(lx, ly, 3, '#38f9d7', 160, 0.24, 2.8, 0);
        }
        hitWall = true;
        if (c !== prevC && r !== prevR) {
          if (this.isTileSolid(c, prevR, false)) dx = -dx;
          else dy = -dy;
        } else if (c !== prevC) {
          dx = -dx;
        } else {
          dy = -dy;
        }
        ox = lx;
        oy = ly;
        break;
      }
      lx = nx;
      ly = ny;
      prevC = c;
      prevR = r;
    }
    if (!hitWall) {
      segments.push({ x1: ox, y1: oy, x2: lx, y2: ly });
      break;
    }
  }

  if (energizedCircuit) this.recomputeWiring();
  this.hackBeams = [{ segments, life: beamDuration, maxLife: beamDuration }];
}

export function updateHackedEnemy(this: GameSimulation, e: EnemyEntity, dt: number, input: InputState): void {
  const ix = this.outcome === 'none' ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
  const iy = this.outcome === 'none' ? (input.down ? 1 : 0) - (input.up ? 1 : 0) : 0;
  if (ix !== 0) e.facing = ix > 0 ? 1 : -1;

  if (
    e.kind === 'drone' ||
    e.kind === 'blinker' ||
    e.kind === 'parasite' ||
    e.kind === 'alarm' ||
    e.kind === 'magnet' ||
    e.kind === 'lens' ||
    e.kind === 'horizon'
  ) {
    const lensFiring = e.kind === 'lens' && e.state === 'fire';
    const spd =
      e.kind === 'drone'
        ? 295
        : e.kind === 'alarm'
        ? 285
        : e.kind === 'magnet'
        ? 270
        : e.kind === 'horizon'
        ? 255
        : e.kind === 'parasite'
        ? 255
        : e.kind === 'lens'
        ? 235
        : 240;
    const tvx = lensFiring ? 0 : ix * spd;
    const tvy = lensFiring ? 0 : iy * spd;
    e.vx += (tvx - e.vx) * Math.min(1, dt * 11);
    e.vy += (tvy - e.vy) * Math.min(1, dt * 11);

    const nx = e.x + e.vx * dt;
    const sideCol = Math.floor((nx + Math.sign(e.vx) * 20) / TILE_SIZE);
    const curRow = Math.floor(e.y / TILE_SIZE);
    if (!this.isTileSolid(sideCol, curRow, false)) e.x = nx;
    else e.vx = 0;

    const ny = e.y + e.vy * dt;
    const vertRow = Math.floor((ny + Math.sign(e.vy) * 20) / TILE_SIZE);
    const curCol = Math.floor(e.x / TILE_SIZE);
    if (!this.isTileSolid(curCol, vertRow, false)) e.y = ny;
    else e.vy = 0;

    if (
      e.kind === 'drone' ||
      e.kind === 'parasite' ||
      e.kind === 'alarm' ||
      e.kind === 'magnet' ||
      e.kind === 'lens' ||
      e.kind === 'horizon'
    ) {
      e.baseX = e.x;
      e.baseY = e.y;
    }
    if (e.kind === 'drone') {
      if (ix !== 0 || iy !== 0) {
        const targetAng = Math.atan2(iy, ix);
        const diff = Math.atan2(Math.sin(targetAng - e.aimAngle), Math.cos(targetAng - e.aimAngle));
        e.aimAngle += diff * Math.min(1, dt * 14);
      }
    } else if (e.kind === 'alarm') {
      e.rotorAngle += dt * 11.5;
      e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 5);
      e.aimAngle = Math.PI * 0.5 + ix * 0.35;
    } else if (e.kind === 'magnet') {
      e.rotorAngle += dt * (input.magnetAttract || input.magnetRepel ? 13 : 7.2);
      e.ringAngle2 -= dt * (input.magnetAttract || input.magnetRepel ? 10 : 5.4);
      e.timer = Math.max(0, e.timer - dt);
      if (input.magnetAttract) e.shellOpen += (-6 - e.shellOpen) * Math.min(1, dt * 10);
      else if (input.magnetRepel) e.shellOpen += (11 - e.shellOpen) * Math.min(1, dt * 10);
      else e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 6);
      // Continuous dipole pull/push when holding [X] or [V]
      if (input.magnetAttract || input.magnetRepel) {
        const dirSign = input.magnetAttract ? 1 : -1;
        for (const c of this.crates) {
          if (c.dockedPlateId) continue;
          const dx = e.x - c.x;
          const dy = e.y - c.y;
          const d = Math.hypot(dx, dy);
          if (d > 24 && d < 460) {
            c.vx = clamp(c.vx + (dx / d) * dirSign * 1100 * dt, -390, 390);
            c.vy = clamp(c.vy + (dy / d) * dirSign * 920 * dt, -350, 350);
          }
        }
        const pdx = e.x - this.player.x;
        const pdy = e.y - this.player.y;
        const pd = Math.hypot(pdx, pdy);
        if (pd > 36 && pd < 460) {
          this.moveEntityClamped(
            this.player,
            (pdx / pd) * dirSign * 220 * dt,
            (pdy / pd) * dirSign * 140 * dt,
            false
          );
        }
      }
    } else if (e.kind === 'lens') {
      e.rotorAngle += dt * (lensFiring ? 5.0 : 2.2);
      e.shellOpen += ((lensFiring ? 9 : 0) - e.shellOpen) * Math.min(1, dt * 8);
      if (ix !== 0 || iy !== 0) {
        const targetAng = Math.atan2(iy, ix);
        const diff = Math.atan2(Math.sin(targetAng - e.aimAngle), Math.cos(targetAng - e.aimAngle));
        const maxTurn = (lensFiring ? 3.2 : 12) * dt;
        e.aimAngle += clamp(diff, -maxTurn, maxTurn);
      }
      if (lensFiring) {
        e.timer -= dt;
        this.fireHackedPrismBeam(e, e.x, e.y, e.aimAngle, this.lensBeamHitSwitches, this.lensBeamHitEnemies, 0.14);
        if (e.timer <= 0) {
          e.state = 'active';
          e.timer = 0;
        }
      }
      for (let i = 0; i < e.mirrors.length; i++) {
        const a = e.rotorAngle + i * Math.PI;
        const tx = e.x + Math.cos(a) * 58;
        const ty = e.y + Math.sin(a) * 40;
        e.mirrors[i].x += (tx - e.mirrors[i].x) * Math.min(1, dt * 10);
        e.mirrors[i].y += (ty - e.mirrors[i].y) * Math.min(1, dt * 10);
        e.mirrors[i].rot = a + Math.PI * 0.5;
        e.mirrors[i].locked = lensFiring;
      }
    } else if (e.kind === 'horizon') {
      e.horizonTargetX = e.x;
      e.horizonTargetY = e.y;
      e.horizonOuterRot += dt * 2.1;
      e.horizonInnerRot -= dt * 3.1;
      e.horizonGateAngle = (e.horizonGateAngle + dt * 1.1) % (Math.PI * 2);
      e.horizonRingExpand += (0 - e.horizonRingExpand) * Math.min(1, dt * 6);
      e.horizonInvertedTimer = 0;
      e.horizonGateLockedTimer = 0;
      // Zero-G Carry Field: floats crates gently inside Horizon's bubble as it flies!
      for (const c of this.crates) {
        if (c.dockedPlateId) continue;
        const d = Math.hypot(c.x - e.x, c.y - e.y);
        if (d <= e.horizonFieldR) {
          c.vy *= Math.exp(-dt * 4);
          c.vx += (e.vx - c.vx) * Math.min(1, dt * 3.5);
          c.vy += (e.vy - c.vy) * Math.min(1, dt * 3.5);
        }
      }
    }
  } else if (e.kind === 'coil') {
    // W-15 Serpentine Harpoon: agile 360° slither + blazing 980px/s Hyper Harpoon Launch!
    const worldW = this.level.cols * TILE_SIZE;
    const worldH = this.level.rows * TILE_SIZE;
    if (e.coilSegs.length !== 5) {
      e.coilSegs = [];
      for (let i = 0; i < 5; i++) e.coilSegs.push({ x: e.x - i * 21, y: e.y, ang: 0 });
    }
    if (e.state === 'strike') {
      e.timer -= dt;
      const moveDx = e.vx * dt;
      const moveDy = e.vy * dt;
      const subSteps = Math.max(1, Math.ceil(Math.hypot(moveDx, moveDy) / 10));
      let hitWall = false;
      for (let st = 0; st < subSteps; st++) {
        const nx = e.x + moveDx / subSteps;
        const ny = e.y + moveDy / subSteps;
        const c = clamp(Math.floor(nx / TILE_SIZE), 0, this.level.cols - 1);
        const r = clamp(Math.floor(ny / TILE_SIZE), 0, this.level.rows - 1);
        const out = nx < TILE_SIZE + 12 || nx > worldW - TILE_SIZE - 12 || ny < TILE_SIZE + 12 || ny > worldH - TILE_SIZE - 12;
        if (this.tiles[r]?.[c] === TileType.CRACK) {
          this.shatterCrackedAt(c, r);
        }
        if (out || this.isTileSolid(c, r, false)) {
          hitWall = true;
          break;
        }
        e.x = nx;
        e.y = ny;
        this.toggleSwitchesNearby(e.x, e.y, 40);
        for (const other of this.enemies) {
          if (!other.alive || other.id === e.id) continue;
          if (Math.hypot(other.x - e.x, other.y - e.y) < other.radius + 28) {
            this.damageHostileEnemy(other, 2, e.vx >= 0 ? 1 : -1, 'W-15 HYPER HARPOON');
          }
        }
      }
      e.ribbon.unshift({ x: e.x, y: e.y });
      if (e.ribbon.length > 14) e.ribbon.pop();
      if (hitWall || e.timer <= 0) {
        e.state = 'active';
        e.vx = 0;
        e.vy = 0;
        this.audio?.coilAnchor();
        this.addShockwave(e.x, e.y, 82, '#38f9d7', 400);
        this.spawnParticles(e.x, e.y, 14, '#38f9d7', 200, 0.34, 3.2, 0);
      }
    } else {
      if (e.ribbon.length > 0) e.ribbon.pop();
      const spd = 285;
      e.vx += (ix * spd - e.vx) * Math.min(1, dt * 11);
      e.vy += (iy * spd - e.vy) * Math.min(1, dt * 11);
      const nx = e.x + e.vx * dt;
      if (!this.isTileSolid(Math.floor((nx + Math.sign(e.vx) * 20) / TILE_SIZE), Math.floor(e.y / TILE_SIZE), false)) {
        e.x = nx;
      } else {
        e.vx = 0;
      }
      const ny = e.y + e.vy * dt;
      if (!this.isTileSolid(Math.floor(e.x / TILE_SIZE), Math.floor((ny + Math.sign(e.vy) * 20) / TILE_SIZE), false)) {
        e.y = ny;
      } else {
        e.vy = 0;
      }
      if (ix !== 0 || iy !== 0) {
        const targetAng = Math.atan2(iy, ix);
        const diff = Math.atan2(Math.sin(targetAng - e.strikeAngle), Math.cos(targetAng - e.strikeAngle));
        e.strikeAngle += diff * Math.min(1, dt * 14);
      }
    }
    e.baseX = e.x;
    e.baseY = e.y;
    e.coilSegs[0].x = e.x;
    e.coilSegs[0].y = e.y;
    e.coilSegs[0].ang = e.strikeAngle;
    for (let i = 1; i < e.coilSegs.length; i++) {
      const prev = e.coilSegs[i - 1];
      const curr = e.coilSegs[i];
      const sdx = curr.x - prev.x;
      const sdy = curr.y - prev.y;
      const d = Math.hypot(sdx, sdy) || 0.001;
      curr.x = prev.x + (sdx / d) * 21;
      curr.y = prev.y + (sdy / d) * 21;
      curr.ang = Math.atan2(prev.y - curr.y, prev.x - curr.x);
    }
  } else if (e.kind === 'turret') {
    // T-03 Mounted Siege Turret: stationary mount with crisp 360° barrel aiming!
    e.vx = 0;
    e.vy = 0;
    e.recoil = Math.max(0, e.recoil - dt * 5.2);
    if (ix !== 0 || iy !== 0) {
      const targetAng = Math.atan2(iy, ix);
      const diff = Math.atan2(Math.sin(targetAng - e.aimAngle), Math.cos(targetAng - e.aimAngle));
      const maxTurn = 8.5 * dt;
      e.aimAngle += clamp(diff, -maxTurn, maxTurn);
    }
  } else if (e.kind === 'cutter') {
    // C-13 Surface Reaper: fast floor/ceiling glide + blazing 720px/s Cyan Saw Slash!
    e.bladeAngle += dt * e.bladeSpeed;
    if (e.state === 'slash') {
      e.bladeSpeed = 34;
      e.timer -= dt;
      this.shatterCrackedNearby(e.x + Math.sign(e.vx) * 20, e.y + Math.sign(e.vy) * 20, 30);
      this.toggleSwitchesNearby(e.x, e.y, 44);
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) < other.radius + 32) {
          this.damageHostileEnemy(other, 2, e.vx >= 0 ? 1 : -1, 'C-13 SAW SLASH');
        }
      }
      const nx = e.x + e.vx * dt;
      const ny = e.y + e.vy * dt;
      const cNext = clamp(Math.floor((nx + Math.sign(e.vx) * 18) / TILE_SIZE), 0, this.level.cols - 1);
      const rNext = clamp(Math.floor((ny + Math.sign(e.vy) * 18) / TILE_SIZE), 0, this.level.rows - 1);
      let hitStop = false;
      if (this.tiles[rNext]?.[cNext] === TileType.CRACK) {
        this.shatterCrackedAt(cNext, rNext);
        e.x = nx;
        e.y = ny;
      } else if (!this.isTileSolid(cNext, rNext, false)) {
        e.x = nx;
        e.y = ny;
      } else {
        hitStop = true;
      }
      e.ribbon.unshift({ x: e.x, y: e.y });
      if (e.ribbon.length > 14) e.ribbon.pop();
      if (hitStop || e.timer <= 0) {
        e.state = 'active';
        e.vx = 0;
        e.vy = 0;
      }
    } else {
      e.bladeSpeed += ((ix !== 0 ? 18 : 8) - e.bladeSpeed) * Math.min(1, dt * 8);
      e.bladeSpread += (0 - e.bladeSpread) * Math.min(1, dt * 8);
      if (e.ribbon.length > 0) e.ribbon.pop();
      const glideSpd = 315;
      e.vx += (ix * glideSpd - e.vx) * Math.min(1, dt * 11);
      const nx = e.x + e.vx * dt;
      const sideCol = clamp(Math.floor((nx + Math.sign(e.vx) * 22) / TILE_SIZE), 0, this.level.cols - 1);
      const curRow = clamp(Math.floor(e.y / TILE_SIZE), 0, this.level.rows - 1);
      if (sideCol > 0 && sideCol < this.level.cols - 1 && !this.isTileSolid(sideCol, curRow, false)) {
        e.x = nx;
      } else {
        e.vx = 0;
      }
      e.y += (e.baseY - e.y) * Math.min(1, dt * 7);
    }
  } else if (e.kind === 'glaive') {
    // R-29 Glaive: platformer movement + [Space] jump + Hold [Shift] charge boomerang distance + W/S live curve steering!
    const glideSpd = 275;
    e.vx += (ix * glideSpd - e.vx) * Math.min(1, dt * 10);
    const nx = e.x + e.vx * dt;
    const sideCol = clamp(Math.floor((nx + Math.sign(e.vx) * 22) / TILE_SIZE), 0, this.level.cols - 1);
    const curRow = clamp(Math.floor(e.y / TILE_SIZE), 0, this.level.rows - 1);
    if (sideCol > 0 && sideCol < this.level.cols - 1 && !this.isTileSolid(sideCol, curRow, false)) {
      e.x = nx;
    } else {
      e.vx = 0;
    }

    // Real platformer gravity & solid floor/ceiling collision for Glaive jumping!
    e.vy = clamp(e.vy + 1280 * dt, -680, 720);
    const ny = e.y + e.vy * dt;
    const headRow = Math.floor((ny - 20) / TILE_SIZE);
    const footRow = Math.floor((ny + 20) / TILE_SIZE);
    const midCol = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
    if (e.vy < 0 && this.isTileSolid(midCol, headRow, false)) {
      e.y = (headRow + 1) * TILE_SIZE + 20;
      e.vy = 20;
    } else if (e.vy >= 0 && this.isHackedUnitFloorTile(midCol, footRow, e.y + 20)) {
      e.floorY = footRow * TILE_SIZE;
      e.y = e.floorY - 20;
      e.vy = 0;
      if (this.tiles[footRow]?.[midCol] === TileType.BRIDGE_DECK) {
        this.bridgeSagMap.set(footRow * this.level.cols + midCol, 4.5);
      }
    } else {
      e.y = ny;
    }
    e.baseX = e.x;

    // Hold-to-charge [Shift] boomerang distance -> throw cleanly on release!
    if (input.dashHeld) {
      if (e.glaiveCharge > 0 || (e.glaiveBoomerangs.length < 2 && this.hackActionCd <= 0)) {
        e.glaiveCharge = clamp(e.glaiveCharge + dt / 0.85, 0.05, 1.0);
      }
    } else if (e.glaiveCharge > 0) {
      const chargeSnap = e.glaiveCharge;
      e.glaiveCharge = 0;
      this.launchHackedGlaiveBoomerang(e, input, chargeSnap);
    }

    e.glaiveArmed = e.glaiveBoomerangs.length === 0;
    const tgtCradle = e.glaiveCharge > 0 ? 5.5 * e.glaiveCharge : e.glaiveArmed ? 0 : 4.2;
    e.glaiveCradleVel += ((tgtCradle - e.glaiveCradleSpread) * 210 - e.glaiveCradleVel * 12) * dt;
    e.glaiveCradleSpread = clamp(e.glaiveCradleSpread + e.glaiveCradleVel * dt, -2, 11);
    e.glaiveLeanVel += ((ix * 0.14 - e.glaiveLean) * 160 - e.glaiveLeanVel * 12) * dt;
    e.glaiveLean = clamp(e.glaiveLean + e.glaiveLeanVel * dt, -0.45, 0.45);

    // Advance friendly cyan boomerangs — W/S steers live outbound curve around obstacles!
    const worldH = this.level.rows * TILE_SIZE;
    for (let i = e.glaiveBoomerangs.length - 1; i >= 0; i--) {
      const bm = e.glaiveBoomerangs[i];
      bm.isCyan = true;
      bm.spin -= dt * 24;
      if (bm.state === 'OUTBOUND') {
        if (iy !== 0) {
          bm.ctrlY = clamp(bm.ctrlY + iy * 260 * dt, TILE_SIZE + 28, worldH - TILE_SIZE - 28);
          bm.apexY = clamp(bm.apexY + iy * 220 * dt, TILE_SIZE + 28, worldH - TILE_SIZE - 28);
        }
        bm.t += dt / bm.outDur;
        const u = clamp(bm.t, 0, 1);
        const ease = 1 - Math.pow(1 - u, 1.5);
        const inv = 1 - ease;
        bm.x = inv * inv * bm.startX + 2 * inv * ease * bm.ctrlX + ease * ease * bm.apexX;
        bm.y = inv * inv * bm.startY + 2 * inv * ease * bm.ctrlY + ease * ease * bm.apexY;
        if (bm.t >= 1) {
          bm.state = 'APEX';
          this.audio?.glaiveApex();
          this.addShockwave(bm.x, bm.y, 44, '#38f9d7', 280);
        }
      } else if (bm.state === 'APEX') {
        bm.apexTimer -= dt;
        if (bm.apexTimer <= 0) {
          bm.state = 'RETURN';
          bm.t = 0;
          bm.startX = bm.x;
          bm.startY = bm.y;
        }
      } else {
        bm.t += dt / bm.retDur;
        const u = clamp(bm.t, 0, 1);
        const ease = Math.pow(u, 1.2);
        const inv = 1 - ease;
        const rcX = (bm.startX + e.x) * 0.5;
        const rcY = (bm.startY + e.y) * 0.5 + bm.retCtrlOffset;
        bm.x = inv * inv * bm.startX + 2 * inv * ease * rcX + ease * ease * e.x;
        bm.y = inv * inv * bm.startY + 2 * inv * ease * rcY + ease * ease * e.y;
        if (u >= 0.96 || Math.hypot(bm.x - e.x, bm.y - e.y) < 24) {
          this.audio?.glaiveCatch();
          e.glaiveCradleVel -= 140;
          e.glaiveBoomerangs.splice(i, 1);
          continue;
        }
      }
      bm.trail.unshift({ x: bm.x, y: bm.y });
      if (bm.trail.length > 12) bm.trail.pop();

      // Friendly boomerang interactions along its curved flight path
      this.shatterCrackedNearby(bm.x, bm.y, 26);
      this.toggleSwitchesNearby(bm.x, bm.y, 32);
      for (const c of this.crates) {
        if (!c.dockedPlateId && Math.hypot(c.x - bm.x, c.y - bm.y) < 42) {
          c.vx = clamp(c.vx + e.facing * 260, -300, 300);
        }
      }
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        if (Math.hypot(other.x - bm.x, other.y - bm.y) < other.radius + 26) {
          this.damageHostileEnemy(other, 2, e.facing, 'R-29 CYAN GLAIVE');
        }
      }
    }
  } else if (e.kind === 'manta') {
    // H-12 Manta: agile 360° hydro swim inside Deep Water + ballistic breach glide in air!
    const curC = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
    const curR = clamp(Math.floor(e.y / TILE_SIZE), 0, this.level.rows - 1);
    const inWater = this.tiles[curR][curC] === TileType.WATER && !this.isCellFrozen(curC, curR);

    if (inWater) {
      const swimSpd = 320;
      const isBreaching = Math.hypot(e.vx, e.vy) > swimSpd + 45;
      if (!isBreaching) {
        e.vx += (ix * swimSpd - e.vx) * Math.min(1, dt * 10);
        e.vy += (iy * swimSpd - e.vy) * Math.min(1, dt * 10);
        e.state = 'swim';
      } else {
        e.vx *= Math.exp(-dt * 2.8);
        e.vy *= Math.exp(-dt * 2.8);
      }
      e.wingSpread += (2 - e.wingSpread) * Math.min(1, dt * 8);
    } else {
      // Airborne glide / breach arc
      e.vx += (ix * 280 - e.vx) * Math.min(1, dt * 4.5);
      e.vy = clamp(e.vy + 760 * dt, -680, 620);
      e.wingSpread += (6 - e.wingSpread) * Math.min(1, dt * 8);
    }

    const speedNow = Math.hypot(e.vx, e.vy);
    const isBreachImpact = e.state === 'breach' || speedNow > 300;
    if (isBreachImpact) {
      this.shatterCrackedNearby(e.x + Math.sign(e.vx) * 20, e.y + Math.sign(e.vy) * 20, 26);
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) < other.radius + 26) {
          this.damageHostileEnemy(other, 2, e.vx >= 0 ? 1 : -1, 'H-12 HYDRO BREACH');
        }
      }
    }

    const nx = e.x + e.vx * dt;
    const sideCol = Math.floor((nx + Math.sign(e.vx) * 20) / TILE_SIZE);
    const rowCheck = clamp(Math.floor(e.y / TILE_SIZE), 0, this.level.rows - 1);
    if (this.isTileSolid(sideCol, rowCheck, false)) {
      if (isBreachImpact && this.tiles[rowCheck]?.[sideCol] === TileType.CRACK) {
        this.shatterCrackedAt(sideCol, rowCheck);
        e.x = nx;
      } else {
        e.vx = 0;
      }
    } else {
      e.x = nx;
    }

    const ny = e.y + e.vy * dt;
    const vertRow = Math.floor((ny + Math.sign(e.vy) * 18) / TILE_SIZE);
    const colCheck = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
    if (this.isTileSolid(colCheck, vertRow, false)) {
      if (isBreachImpact && this.tiles[vertRow]?.[colCheck] === TileType.CRACK) {
        this.shatterCrackedAt(colCheck, vertRow);
        e.y = ny;
      } else {
        e.vy = 0;
      }
    } else {
      e.y = ny;
    }

    // Smoothly update trailing 10-point ribbon spine
    if (e.spine.length === 10) {
      e.spine[0].x = e.x;
      e.spine[0].y = e.y;
      const segLen = 5.2;
      for (let i = 1; i < 10; i++) {
        const prev = e.spine[i - 1];
        const curr = e.spine[i];
        const sdx = curr.x - prev.x;
        const sdy = curr.y - prev.y;
        const d = Math.hypot(sdx, sdy) || 0.001;
        curr.x = prev.x + (sdx / d) * segLen;
        curr.y = prev.y + (sdy / d) * segLen;
      }
    }
  } else if (e.kind === 'dredge') {
    // D-30 Dredge: sub-surface glide on FLOOR or CEILING + breach up into the ceiling (W/Space/Shift) and back down (S/Space/Shift)!
    const glideSpd = 315;
    e.vx += (ix * glideSpd - e.vx) * Math.min(1, dt * 10);

    const nx = e.x + e.vx * dt;
    const sideCol = clamp(Math.floor((nx + Math.sign(e.vx) * 24) / TILE_SIZE), 0, this.level.cols - 1);
    const probeRow = clamp(Math.floor((e.dredgeSurfaceY - e.surface * 24) / TILE_SIZE), 0, this.level.rows - 1);
    const hostSolidRow = clamp(Math.floor((e.dredgeSurfaceY + e.surface * 16) / TILE_SIZE), 0, this.level.rows - 1);
    const nextCenterCol = clamp(Math.floor(nx / TILE_SIZE), 0, this.level.cols - 1);
    if (e.state === 'breach') {
      const airRow = clamp(Math.floor(e.y / TILE_SIZE), 0, this.level.rows - 1);
      if (sideCol > 0 && sideCol < this.level.cols - 1 && !this.isTileSolid(sideCol, airRow, false)) {
        e.x = nx;
      } else {
        e.vx = 0;
      }
    } else {
      if (
        sideCol > 0 &&
        sideCol < this.level.cols - 1 &&
        !this.isTileSolid(sideCol, probeRow, false) &&
        this.isTileSolid(nextCenterCol, hostSolidRow, false)
      ) {
        e.x = nx;
      } else {
        e.vx = 0;
      }
    }

    const curCol = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
    e.dredgeOppSurfaceY = this.scanDredgeOppSurface(curCol, e.dredgeSurfaceY, e.surface);

    // Pressing W on floor (surface === 1) or S on ceiling (surface === -1) launches straight toward the opposite surface!
    if (e.state !== 'breach' && ((e.surface > 0 && input.up) || (e.surface < 0 && input.down))) {
      e.state = 'breach';
      e.vy = -e.surface * 760;
      e.vx = ix * 240;
      e.dredgeFinVel += 210;
      this.audio?.dredgeBreach(false);
      this.addShockwave(e.x, e.dredgeSurfaceY, 76, '#38f9d7', 380);
      this.spawnParticles(e.x, e.dredgeSurfaceY, 14, '#38f9d7', 200, 0.34, 3.2, 80);
    }

    const subY = e.dredgeSurfaceY + e.surface * 8;
    if (e.state === 'breach') {
      // Mild gravity when an opposite ceiling/floor exists so Dredge reliably plunges into high ceilings!
      const gravPull = e.dredgeOppSurfaceY !== null ? 210 * e.surface : 980 * e.surface;
      e.vy += gravPull * dt;
      const ny = e.y + e.vy * dt;
      const headCol = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
      const headRow = clamp(Math.floor((ny + Math.sign(e.vy) * 18) / TILE_SIZE), 0, this.level.rows - 1);
      const returnedToSurface =
        (e.surface > 0 && e.vy > 0 && ny >= subY) || (e.surface < 0 && e.vy < 0 && ny <= subY);
      if (returnedToSurface) {
        e.y = subY;
        e.vy = 0;
        e.state = 'swim';
        this.audio?.dredgeDive();
      } else if (this.tiles[headRow]?.[headCol] === TileType.CRACK) {
        this.shatterCrackedAt(headCol, headRow);
        e.y = ny;
      } else if (e.vy * -e.surface > 0 && this.isTileSolid(headCol, headRow, false)) {
        // Plunge directly into the opposite solid CEILING or FLOOR surface!
        const newSurf: 1 | -1 = e.vy < 0 ? -1 : 1;
        const oldSurfY = e.dredgeSurfaceY;
        e.surface = newSurf;
        e.dredgeSurfaceY = newSurf < 0 ? (headRow + 1) * TILE_SIZE : headRow * TILE_SIZE;
        e.dredgeOppSurfaceY = oldSurfY;
        e.floorY = e.dredgeSurfaceY;
        e.y = e.dredgeSurfaceY + e.surface * 8;
        e.vy = 0;
        e.state = 'swim';
        this.audio?.dredgeDive();
        this.addShockwave(e.x, e.dredgeSurfaceY, 86, '#38f9d7', 400);
        this.spawnParticles(e.x, e.dredgeSurfaceY, 16, '#38f9d7', 210, 0.36, 3.2, 80);
      } else {
        e.y = ny;
      }
      e.dredgeAngle = Math.atan2(e.vy, e.vx || e.facing);
      e.dredgeFlipY = Math.cos(e.dredgeAngle) < 0 ? -1 : 1;
      // Breach body contact damages hostiles!
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) < other.radius + 28) {
          this.damageHostileEnemy(other, 2, e.facing, 'D-30 SUB-BREACH');
        }
      }
    } else {
      e.y = subY;
      e.vy = 0;
      e.dredgeAngle = e.facing >= 0 ? 0 : Math.PI;
      e.dredgeFlipY = e.surface > 0 ? (e.facing >= 0 ? 1 : -1) : e.facing >= 0 ? -1 : 1;
    }

    e.dredgeTailWag = Math.sin(this.worldTime * 11) * 4.5;
    e.dredgeTrail.unshift({ x: e.x, y: e.state === 'breach' ? e.y : e.dredgeSurfaceY - e.surface * 3 });
    if (e.dredgeTrail.length > 10) e.dredgeTrail.pop();
    for (let i = e.dredgeCrossBlasts.length - 1; i >= 0; i--) {
      e.dredgeCrossBlasts[i].life -= dt;
      if (e.dredgeCrossBlasts[i].life <= 0) e.dredgeCrossBlasts.splice(i, 1);
    }
  } else if (e.kind === 'shooter') {
    const spd = 215;
    const tvx = ix * spd;
    e.vx += (tvx - e.vx) * Math.min(1, dt * 10);
    const nx = e.x + e.vx * dt;
    const sideCol = Math.floor((nx + Math.sign(e.vx) * 20) / TILE_SIZE);
    const curRow = Math.floor(e.y / TILE_SIZE);
    if (!this.isTileSolid(sideCol, curRow, false)) {
      e.x = nx;
    } else {
      e.vx = 0;
    }
    // Gravity settle onto nearest floor beneath R-08
    e.vy = clamp(e.vy + 1250 * dt, -520, 620);
    const ny = e.y + e.vy * dt;
    const footRow = Math.floor((ny + 24) / TILE_SIZE);
    const midCol = Math.floor(e.x / TILE_SIZE);
    if (e.vy >= 0 && this.isHackedUnitFloorTile(midCol, footRow, e.y + 24)) {
      e.floorY = footRow * TILE_SIZE;
      e.y = e.floorY - 24;
      e.vy = 0;
    } else {
      e.y = ny;
      e.floorY = e.y + 24;
    }
    // Aim pitch control with W/S (±28°)
    const maxRad = (28 * Math.PI) / 180;
    e.shooterAimPitch = clamp(e.shooterAimPitch + iy * 1.8 * dt, -maxRad, maxRad);
    e.shooterAimPitchTarget = e.shooterAimPitch;
    e.shooterHoverY = 8 + Math.sin(this.worldTime * 4.5) * 2.2;
    for (let ri = 0; ri < 3; ri++) {
      e.shooterRailFlash[ri] = Math.max(0, e.shooterRailFlash[ri] - dt * 8.0);
      e.shooterRailRecoil[ri] = Math.max(0, e.shooterRailRecoil[ri] - dt * 36);
    }
    e.shooterBodyPitch *= Math.exp(-dt * 9);
  } else {
    // Ground-based hacked units: sentinel, shield, jumper
    const maxSpd = e.kind === 'sentinel' ? 320 : e.kind === 'jumper' ? 265 : 190;
    const isRamming = (e.kind === 'sentinel' || e.kind === 'shield') && Math.abs(e.vx) > maxSpd + 40;
    if (e.kind === 'jumper') {
      // J-04 moves exclusively by rhythmic spring hops on A/D + full air steering!
      const footCheckRow = Math.floor((e.y + 24) / TILE_SIZE);
      const midCheckCol = Math.floor(e.x / TILE_SIZE);
      const groundedNow = this.isHackedUnitFloorTile(midCheckCol, footCheckRow, e.y + 22) && e.vy >= -5 && e.vy <= 25;
      e.timer = Math.max(0, e.timer - dt);
      if (groundedNow) {
        if (ix !== 0 && e.timer <= 0) {
          e.vy = -345;
          e.vx = ix * 255;
          e.scaleX = 0.84;
          e.scaleY = 1.2;
          e.timer = 0.06;
          this.audio?.jump();
          this.spawnParticles(e.x, e.y + 18, 6, '#38f9d7', 120, 0.22, 2.6, 90);
        } else if (ix === 0) {
          e.vx *= Math.exp(-dt * 14);
        }
      } else {
        // Smooth responsive mid-air steering during hops and Extra Hyper Leaps
        e.vx += (ix * maxSpd - e.vx) * Math.min(1, dt * 6.5);
      }
    } else if (!isRamming) {
      const tvx = ix * maxSpd;
      e.vx += (tvx - e.vx) * Math.min(1, dt * 11);
    } else {
      e.vx *= Math.exp(-dt * 4.5);
      // Active ramming shatters Cracked Walls & damages hostiles on contact!
      this.shatterCrackedNearby(e.x + Math.sign(e.vx) * 26, e.y, 26);
      for (const other of this.enemies) {
        if (!other.alive || other.id === e.id) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) < other.radius + 26) {
          this.damageHostileEnemy(
            other,
            2,
            Math.sign(e.vx) || e.facing,
            e.kind === 'shield' ? 'SH-05 AEGIS BASH' : 'S-04 RAM TACKLE'
          );
        }
      }
    }

    const nx = e.x + e.vx * dt;
    const sideCol = Math.floor((nx + Math.sign(e.vx) * 21) / TILE_SIZE);
    const curRow = Math.floor(e.y / TILE_SIZE);
    if (this.isTileSolid(sideCol, curRow, false)) {
      if (isRamming && this.tiles[curRow]?.[sideCol] === TileType.CRACK) {
        this.shatterCrackedAt(sideCol, curRow);
      } else {
        e.vx = 0;
      }
    } else {
      e.x = nx;
    }

    e.vy = clamp(e.vy + 1280 * dt, -900, 740);
    const ny = e.y + e.vy * dt;
    const headRow = Math.floor((ny - 22) / TILE_SIZE);
    const footRow = Math.floor((ny + 22) / TILE_SIZE);
    const midCol = Math.floor(e.x / TILE_SIZE);
    if (e.vy < 0 && this.isTileSolid(midCol, headRow, false)) {
      if (e.kind === 'jumper' && this.tiles[headRow]?.[midCol] === TileType.CRACK) {
        this.shatterCrackedAt(midCol, headRow);
      } else {
        e.vy = 20;
      }
    } else if (e.vy >= 0 && this.isHackedUnitFloorTile(midCol, footRow, e.y + 22)) {
      const landedFromAir = e.vy > 120;
      e.y = footRow * TILE_SIZE - 22;
      e.floorY = footRow * TILE_SIZE;
      e.vy = 0;
      if (this.tiles[footRow]?.[midCol] === TileType.BRIDGE_DECK) {
        this.bridgeSagMap.set(footRow * this.level.cols + midCol, 4.5);
      }
      if (e.kind === 'jumper' && landedFromAir) {
        e.scaleX = 1.22;
        e.scaleY = 0.78;
        e.timer = Math.max(e.timer, 0.06);
      }
    } else {
      e.y = ny;
    }

    if (e.kind === 'jumper') {
      e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 10);
      e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 10);
    } else if (e.kind === 'shield') {
      e.aegisPower = 1;
      e.shieldParryTimer = Math.max(0, e.shieldParryTimer - dt);
      // Front Aegis blocks incoming hostile projectiles — and REFLECTS them as Cyan Mirror Bolts during Parry!
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (Math.hypot(pr.x - (e.x + e.facing * 20), pr.y - e.y) < 38) {
          if (e.shieldParryTimer > 0) {
            this.reflectProjectileFromShield(e, pr.x, pr.y, pr.vx, pr.vy);
          } else {
            e.blockFlash = 0.28;
            e.blockRipple = 1.0;
            this.audio?.armoredParry();
            this.spawnParticles(pr.x, pr.y, 8, '#38f9d7', 160, 0.25, 2.8, 0);
          }
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  // Carry any grounded hacked robot standing on a Conveyor belt
  this.applyConveyorToEnemy(e, dt);

  // Asymmetric hacked-unit crate pushing: only heavy/solid/force units can shove heavy crates on contact!
  if (this.canEnemyPushCrates(e.kind)) {
    for (const c of this.crates) {
      if (c.dockedPlateId) continue;
      const dx = c.x - e.x;
      const dy = c.y - e.y;
      const ox = 24 + c.w * 0.5 - Math.abs(dx);
      const oy = 22 + c.h * 0.5 - Math.abs(dy);
      if (ox > 0 && oy > 0) {
        const s = Math.sign(dx) || e.facing;
        c.vx = clamp(c.vx + s * 280 * dt * 8, -280, 280);
        this.moveEntityClamped(c, s * Math.min(ox, 9), 0, false);
      }
    }
  }
  const ec = clamp(Math.floor(e.x / TILE_SIZE), 0, this.level.cols - 1);
  const er = clamp(Math.floor(e.y / TILE_SIZE), 0, this.level.rows - 1);
  if (this.tiles[er][ec] === TileType.SWITCH_TRIG) {
    this.triggerSwitchBlocks(ec, er);
  }
}

export function updateHackBolts(this: GameSimulation, dt: number): void {
  for (let i = this.hackBolts.length - 1; i >= 0; i--) {
    const b = this.hackBolts[i];
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.trail.unshift({ x: b.x, y: b.y });
    if (b.trail.length > 7) b.trail.pop();

    const col = Math.floor(b.x / TILE_SIZE);
    const row = Math.floor(b.y / TILE_SIZE);
    if (b.life <= 0 || col < 0 || col >= this.level.cols || row < 0 || row >= this.level.rows) {
      this.hackBolts.splice(i, 1);
      continue;
    }

    const tile = this.tiles[row][col];
    if (tile === TileType.SWITCH_TRIG) {
      this.triggerSwitchBlocks(col, row);
      this.spawnParticles(b.x, b.y, 10, '#38f9d7', 160, 0.28, 3.0, 0);
      this.hackBolts.splice(i, 1);
      continue;
    }
    if (this.wires[row]?.[col] === WireType.SWITCH) {
      const wIdx = row * this.level.cols + col;
      if (this.activeSwitches.has(wIdx)) this.activeSwitches.delete(wIdx);
      else this.activeSwitches.add(wIdx);
      this.recomputeWiring();
      this.audio?.powerUp();
      this.addShockwave((col + 0.5) * TILE_SIZE, (row + 0.5) * TILE_SIZE, 96, '#38f9d7', 420);
      this.spawnParticles(b.x, b.y, 10, '#38f9d7', 160, 0.28, 3.0, 0);
      this.hackBolts.splice(i, 1);
      continue;
    }
    if (tile === TileType.CRACK) {
      this.shatterCrackedAt(col, row);
      this.hackBolts.splice(i, 1);
      continue;
    }
    if (this.isTileSolid(col, row, false)) {
      this.spawnParticles(b.x, b.y, 8, '#38f9d7', 140, 0.25, 2.8, 0);
      this.hackBolts.splice(i, 1);
      continue;
    }

    // Check hit against other hostile enemies!
    let hitHostile = false;
    for (const other of this.enemies) {
      if (!other.alive || other.id === b.sourceId) continue;
      if (Math.hypot(other.x - b.x, other.y - b.y) < other.radius + b.radius + 8) {
        this.damageHostileEnemy(other, 2, Math.sign(b.vx) || 1, b.label ?? 'R-08 HACKED RAIL');
        hitHostile = true;
        break;
      }
    }
    if (hitHostile) {
      this.hackBolts.splice(i, 1);
    }
  }

  for (let i = this.hackBeams.length - 1; i >= 0; i--) {
    this.hackBeams[i].life -= dt;
    if (this.hackBeams[i].life <= 0) this.hackBeams.splice(i, 1);
  }
}

/** Checks whether a hacked ground unit can land on or jump off a tile (solid, ONEWAY up-platform, BRIDGE_DECK, or intact FALL bridge). */
export function isHackedUnitFloorTile(this: GameSimulation, col: number, row: number, prevBottomY: number): boolean {
  if (this.isTileSolid(col, row, false)) return true;
  if (col < 0 || col >= this.level.cols || row < 0 || row >= this.level.rows) return false;
  const t = this.tiles[row][col];
  if (t === TileType.THIN_SOLID) {
    const rect = this.getThinSolidRect(col, row, ((this.rotations[row]?.[col] ?? 0) & 3) as Rotation);
    return prevBottomY <= rect.y0 + 14;
  }
  const rot = (this.rotations[row]?.[col] ?? 0) & 3;
  const isIntactCrumble =
    t === TileType.FALL && this.crumbles.find((b) => b.col === col && b.row === row)?.state !== 'fallen';
  const isThinDeck =
    t === TileType.CONVEY_L ||
    t === TileType.CONVEY_R ||
    (t === TileType.STICKY && !this.isEmbeddedSticky(col, row));
  const isTopPlatform =
    (t === TileType.ONEWAY && rot === 0) ||
    (t === TileType.BRIDGE_DECK && rot !== 2) ||
    isIntactCrumble ||
    isThinDeck;
  return isTopPlatform && prevBottomY <= row * TILE_SIZE + 14;
}
