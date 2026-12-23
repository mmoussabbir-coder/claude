// How the "coil" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';

/** The aim follows her, then no longer moves for the last part. */
const WARNING = 0.85;

export function updateCoil(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Swims in the air, aims, then throws itself in a straight line to the first wall and stays stuck in it.
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;

  if (e.coilSegs.length !== 5) {
    e.coilSegs = [];
    for (let i = 0; i < 5; i++) e.coilSegs.push({ x: e.x - i * 21, y: e.y, ang: 0 });
  }

  const solveChain = (spacing: number, whipAmp = 0) => {
    e.coilSegs[0].x = e.x;
    e.coilSegs[0].y = e.y;
    for (let i = 1; i < e.coilSegs.length; i++) {
      const prev = e.coilSegs[i - 1];
      const curr = e.coilSegs[i];
      const sdx = curr.x - prev.x;
      const sdy = curr.y - prev.y;
      const d = Math.hypot(sdx, sdy) || 0.001;
      let nx = prev.x + (sdx / d) * spacing;
      let ny = prev.y + (sdy / d) * spacing;
      if (whipAmp > 0) {
        const perpX = -sdy / d;
        const perpY = sdx / d;
        const w = Math.sin(this.worldTime * 14 - i * 1.15) * whipAmp * i;
        nx += perpX * w;
        ny += perpY * w;
      }
      curr.x = nx;
      curr.y = ny;
      curr.ang = Math.atan2(prev.y - curr.y, prev.x - curr.x);
    }
  };

  if (e.state === 'active') {
    e.strikeTarget = null;
    e.aimLocked = false;
    if (e.ribbon.length > 0) e.ribbon.pop();
    const tMove = this.worldTime * 2.5 + e.baseX * 0.01;
    // After a strike it goes back along its own line, then on with its round: any other way could be blocked.
    const back = e.breachTarget;
    if (back && Math.hypot(back.startX - e.x, back.startY - e.y) < 12) e.breachTarget = null;
    const targetX = back ? back.startX : isAlerted ? e.alertTargetX : e.baseX + Math.sin(tMove) * 140;
    const targetY = back ? back.startY : isAlerted ? e.alertTargetY : e.baseY + Math.sin(tMove * 2.1) * 40;
    const returnCap = back ? 260 : isAlerted ? 220 : 185;
    const [nextX, nextY] = this.moveTowards2D(e.x, e.y, targetX, targetY, 3.8, returnCap, dt);
    const prevX = e.x;
    const prevY = e.y;
    if (back) Object.assign(e, { x: nextX, y: nextY });
    if (back || this.movePosSlide(e, nextX, nextY, 14)) {
      if (Math.hypot(e.x - prevX, e.y - prevY) > 0.1) {
        e.coilSegs[0].ang = Math.atan2(e.y - prevY, e.x - prevX);
      }
    }
    solveChain(21, 0.32);

    e.timer -= dt;
    if (e.timer <= 0 && !back && dist < (isAlerted ? 700 : 480) && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
      e.state = 'coil';
      e.timer = WARNING;
      e.aimLocked = false;
      e.strikeAngle = Math.atan2(dy, dx);
      const ray = this.raycastSolid(e.x, e.y, e.strikeAngle, 1400);
      e.strikeTarget = { x: ray.x, y: ray.y };
      e.coilSegs[0].ang = e.strikeAngle;
      if (dist < 820) this.audio?.coilTension();
    }
  } else if (e.state === 'coil') {
    if (e.timer > 0.36) {
      e.strikeAngle = Math.atan2(dy, dx);
      const ray = this.raycastSolid(e.x, e.y, e.strikeAngle, 1400);
      e.strikeTarget = { x: ray.x, y: ray.y };
    } else if (!e.aimLocked) {
      e.aimLocked = true;
      if (dist < 820) this.audio?.blinkerPing();
    }
    e.coilSegs[0].ang = e.strikeAngle;
    // The body folds up behind the head, and trembles once the aim is set
    const bx = -Math.cos(e.strikeAngle);
    const by = -Math.sin(e.strikeAngle);
    const px = -by;
    const py = bx;
    const springFreq = e.aimLocked ? 34 : 18;
    const springAmp = e.aimLocked ? 7.5 : 12;
    for (let i = 1; i < 5; i++) {
      const sOff = Math.sin(i * 1.7 + this.worldTime * springFreq) * springAmp;
      const tx = e.x + bx * (i * 13) + px * sOff;
      const ty = e.y + by * (i * 13) + py * sOff;
      const [sx, sy] = this.moveTowards2D(e.coilSegs[i].x, e.coilSegs[i].y, tx, ty, 12, 360, dt);
      e.coilSegs[i].x = sx;
      e.coilSegs[i].y = sy;
      e.coilSegs[i].ang = Math.atan2(e.coilSegs[i - 1].y - e.coilSegs[i].y, e.coilSegs[i - 1].x - e.coilSegs[i].x);
    }
    e.timer -= dt;
    e.chargeAmt = Math.min(1, 1 - e.timer / WARNING);
    if (e.timer <= 0) {
      e.chargeAmt = 0;
      e.state = 'strike';
      e.breachTarget = { startX: e.x, startY: e.y, x: e.x, y: e.y };
      e.aimLocked = false;
      e.vx = Math.cos(e.strikeAngle) * 1160;
      e.vy = Math.sin(e.strikeAngle) * 1160;
      e.ribbon = [{ x: e.x, y: e.y }];
      if (dist < 820) this.audio?.coilStrike();
    }
  } else if (e.state === 'strike') {
    // Sub-step high-speed 1160px/s harpoon so it never tunnels through solid tiles or the player
    const moveDx = e.vx * dt;
    const moveDy = e.vy * dt;
    const moveLen = Math.hypot(moveDx, moveDy);
    const subSteps = Math.max(1, Math.ceil(moveLen / 10));
    let hitWall = false;
    let struckPlayerNonDash = false;
    for (let st = 0; st < subSteps; st++) {
      const nextX = e.x + moveDx / subSteps;
      const nextY = e.y + moveDy / subSteps;
      const outOfBounds =
        nextX < TILE_SIZE + 8 ||
        nextX > worldW - TILE_SIZE - 8 ||
        nextY < TILE_SIZE + 8 ||
        nextY > worldH - TILE_SIZE - 8;
      const solidAhead = !this.isCircleFree(nextX, nextY, 9);
      if (outOfBounds || solidAhead) {
        hitWall = true;
        break;
      }
      e.x = nextX;
      e.y = nextY;
      if (p.dashTimer <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < 32) {
        struckPlayerNonDash = true;
        break;
      }
    }
    e.coilSegs[0].ang = e.strikeAngle;
    solveChain(21, 0);
    e.ribbon.unshift({ x: e.x, y: e.y });
    if (e.ribbon.length > 16) e.ribbon.pop();

    if (struckPlayerNonDash) {
      // Coil caught the player! Deal damage and glide back to active cleanly
      this.damagePlayer(false, p);
      p.vx += Math.cos(e.strikeAngle) * 320;
      p.vy = -210 * p.gravDir;
      e.state = 'active';
      e.timer = 1.05;
      e.returnGraceTimer = 0.65;
      e.vx = 0;
      e.vy = 0;
      e.strikeTarget = null;
      e.anchorPoint = null;
      this.addShockwave(e.x, e.y, 72, '#ff2a85', 360);
      this.spawnParticles(e.x, e.y, 14, '#ff2a85', 220, 0.35, 3.2, 40);
    } else if (hitWall) {
      // Dodged into a solid surface -> embed harpoon and grant cyan anchored punish window!
      e.state = 'anchored';
      e.timer = 1.45;
      e.vx = 0;
      e.vy = 0;
      e.anchorPoint = { x: e.x, y: e.y, nx: -Math.cos(e.strikeAngle), ny: -Math.sin(e.strikeAngle) };
      this.addShockwave(e.x, e.y, 92, '#38f9d7', 380);
      this.spawnParticles(e.x, e.y, 16, '#38f9d7', 200, 0.38, 3.4, 40);
      if (dist < 760) this.audio?.coilAnchor();
    }
  } else if (e.state === 'anchored') {
    if (e.ribbon.length > 0) e.ribbon.pop();
    // Prow pinned in slab while trailing 4 segments wave elastically and glow cyan!
    const bx = -Math.cos(e.strikeAngle);
    const by = -Math.sin(e.strikeAngle);
    const px = -by;
    const py = bx;
    for (let i = 1; i < 5; i++) {
      const wave = Math.sin(this.worldTime * 11 - i * 0.95) * (4 + i * 2.6);
      const tx = e.x + bx * (i * 21) + px * wave;
      const ty = e.y + by * (i * 21) + py * wave;
      e.coilSegs[i].x += (tx - e.coilSegs[i].x) * Math.min(1, dt * 12);
      e.coilSegs[i].y += (ty - e.coilSegs[i].y) * Math.min(1, dt * 12);
      e.coilSegs[i].ang = Math.atan2(e.coilSegs[i - 1].y - e.coilSegs[i].y, e.coilSegs[i - 1].x - e.coilSegs[i].x);
    }
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'active';
      e.timer = 1.15;
      e.returnGraceTimer = 0.65;
      e.anchorPoint = null;
    }
  }
}
