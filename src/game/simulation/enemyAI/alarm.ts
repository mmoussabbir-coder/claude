// AI and behaviour of the "alarm" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import type { GameSimulation, EnemyEntity } from '../../simulation';

export function updateAlarm(this: GameSimulation, e: EnemyEntity, dt: number, _isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit A-10: Bi-Rotor Acoustic Beacon — detects player and dispatches ALL nearby enemies to player's exact position!
  e.rotorAngle += dt * (e.state === 'alarm' ? 14 : 7.5);
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);

  const broadcastAlert = (showNotice: boolean) => {
    const targets: Array<{ x: number; y: number }> = [];
    for (const ally of this.enemies) {
      if (!ally.alive || ally.id === e.id || ally.kind === 'parasite') continue;
      const dAlly = Math.hypot(ally.x - e.x, ally.y - e.y);
      if (dAlly <= 960) {
        ally.alertedTimer = Math.max(ally.alertedTimer, 7.5);
        ally.alertTargetX = p.x;
        ally.alertTargetY = p.y;
        targets.push({ x: ally.x, y: ally.y });
        // Immediately rouse idle allies to converge on the player's announced coordinates!
        if (ally.kind === 'drone') {
          ally.fireCooldown = Math.min(ally.fireCooldown, 0.32);
        } else if (ally.kind === 'turret' && ally.state === 'cooldown') {
          ally.timer = Math.min(ally.timer, 0.22);
        } else if (ally.kind === 'jumper' && ally.state === 'active') {
          ally.timer = Math.min(ally.timer, 0.12);
        } else if (
          (ally.kind === 'cutter' ||
            ally.kind === 'lens' ||
            ally.kind === 'coil' ||
            ally.kind === 'magnet' ||
            ally.kind === 'horizon' ||
            ally.kind === 'manta') &&
          (ally.state === 'active' || ally.state === 'swim')
        ) {
          ally.timer = Math.min(ally.timer, 0.12);
        } else if (ally.kind === 'tether' && ally.state === 'sweep') {
          ally.timer = Math.min(ally.timer, 0.14);
        } else if (ally.kind === 'lattice' && ally.latticePhase === 'orbit') {
          ally.timer = Math.min(ally.timer, 0.18);
        } else if (ally.kind === 'pendulum' && ally.state === 'oscillate') {
          ally.pendAttackCd = Math.min(ally.pendAttackCd, 0.22);
        } else if (ally.kind === 'glaive' && ally.state === 'ready') {
          ally.timer = Math.min(ally.timer, 0.18);
        } else if (ally.kind === 'dredge' && ally.state === 'swim') {
          ally.timer = Math.min(ally.timer, 0.22);
        }
      }
    }
    e.alarmRelayTargets = targets;
    if (showNotice && targets.length > 0) {
      this.showToast(`ALERTE A-10 ! ${targets.length} unité${targets.length > 1 ? 's' : ''} convergent sur votre position !`);
    }
  };

  if (e.state === 'active') {
    e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
    e.alarmRelayTargets = [];
    e.timer += dt;
    const wantX = e.baseX + Math.sin(e.timer * 0.95) * 110;
    const wantY = e.baseY + Math.sin(e.timer * 1.9) * 18;
    this.movePosSlide(e, wantX, wantY, 16);
    e.aimAngle = Math.PI * 0.5 + Math.sin(e.timer * 1.25) * 0.46;
    e.facing = Math.cos(e.timer * 0.95) >= 0 ? 1 : -1;

    const angToP = Math.atan2(dy, dx);
    const angDiff = Math.abs(Math.atan2(Math.sin(angToP - e.aimAngle), Math.cos(angToP - e.aimAngle)));
    if (((dist < 360 && angDiff < 0.56 && dy > -18) || dist < 135) && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
      e.state = 'lock';
      e.timer = 0.42;
      e.aimAngle = angToP;
      if (dist < 620) this.audio?.alarmPing();
    }
  } else if (e.state === 'lock') {
    e.shellOpen += (2.5 - e.shellOpen) * Math.min(1, dt * 8);
    e.aimAngle = Math.atan2(dy, dx);
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'alarm';
      e.timer = 2.15;
      e.waveTimer = 0.04;
      broadcastAlert(true);
      if (dist < 680) this.audio?.alarmWave();
    }
  } else if (e.state === 'alarm') {
    e.shellOpen += (10 - e.shellOpen) * Math.min(1, dt * 9);
    e.aimAngle = Math.atan2(dy, dx);
    e.timer -= dt;
    e.waveTimer -= dt;
    if (e.waveTimer <= 0) {
      e.waveTimer = 0.48;
      broadcastAlert(false);
      this.enemyWaves.push({
        x: e.x,
        y: e.y,
        r: 16,
        maxR: 280,
        color: '#ff2a78',
        speed: 350,
        alpha: 0.92,
        pushForce: 340,
      });
      if (dist < 680) this.audio?.alarmWave();
    }
    if (e.timer <= 0) {
      e.state = 'active';
      e.timer = 0;
      e.alarmRelayTargets = [];
    }
  }
  return false;
}
