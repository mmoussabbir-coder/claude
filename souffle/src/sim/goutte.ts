// Goutte herself: what the hand asks, what heat and cold make of it.
import { Cell, STEP } from '../core/types.ts';
import { T } from './tuning.ts';
import { E, holdable, Mode, type World } from './world.ts';

const S2 = Math.SQRT1_2;
const dt = STEP;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Bring v to `to`, at most `by`. */
const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

/** A stick has a dead middle and reaches full before its rim; keys give 0 or 1. */
const axis = (v: number) => (Math.abs(v) < 0.3 ? 0 : clamp(v * 1.15, -1, 1));

export function stepGoutte(w: World): void {
  const me = w.me, p = w.p, i = w.input;
  const jump = i.jump && !p.wasJump, turn = i.turn && !p.wasTurn;
  p.wasJump = i.jump; p.wasTurn = i.turn;

  if (!me.alive) {
    me.sinceDeath += dt;
    // A jump asked while she is away is honoured when she is back.
    p.buffer = jump ? T.buffer : Math.max(0, p.buffer - dt);
    if (me.sinceDeath >= T.rebirth) { const b = p.buffer, j = p.wasJump, t = p.wasTurn; w.rebirth(); p.buffer = b; p.wasJump = j; p.wasTurn = t; me.sinceDeath = T.rebirth; }
    return;
  }

  me.sinceDeath += dt; me.sinceTurn += dt;
  p.buffer = jump ? T.buffer : Math.max(0, p.buffer - dt);
  if (p.lock > 0) p.lock -= dt;
  if (p.noCling > 0) p.noCling -= dt;
  if (p.hangCool > 0) p.hangCool -= dt;
  if (p.wallT > 0) p.wallT -= dt;
  if (p.embers > 0) p.embers -= dt;
  const ix = axis(i.x), iy = axis(i.y);

  if (turn) {
    if (me.heat === 'hot') { if (p.embers <= 0) freeze(w); }
    else melt(w, ix);
  }
  me.warmth = toward(me.warmth, me.heat === 'hot' ? 1 : 0, dt / 0.12);

  if (ix !== 0 && p.lock <= 0 && p.mode !== Mode.Stretch) me.facing = ix > 0 ? 1 : -1;
  look(w, ix, iy);

  switch (p.mode) {
    case Mode.Cling: cling(w, ix, iy, jump || p.buffer > 0); break;
    case Mode.Stretch: stretch(w, i.x, i.y, jump); break;
    case Mode.Hang: hang(w, jump, ix); break;
    default: free(w, ix, iy);
  }
  if (!me.alive) return;

  fit(w);
  water(w);
  heatOfThings(w);
  warn(w);
}

// ------------------------------------------------------------------ hot and cold

function freeze(w: World): void {
  const me = w.me, p = w.p;
  me.heat = 'cold'; me.sinceTurn = 0; me.puff = 0;
  w.emit('turnCold', me.x, me.y, 1);
  // Frozen while pulled: the hold snaps and she flies, already hard. The fastest way across a pane.
  if (p.mode === Mode.Stretch && me.pull > 0.2) sling(w);
  else if (p.mode === Mode.Cling || p.mode === Mode.Stretch) {
    const side = me.cling;
    letGo(w);
    me.vx = side === 'left' ? 1.2 : side === 'right' ? -1.2 : 0;
    me.vy = 0;
  }
  if (p.mode === Mode.Hang) unhang(w, false, 0);
}

function melt(w: World, ix: number): void {
  const me = w.me, p = w.p;
  me.heat = 'hot'; me.sinceTurn = 0; me.danger = 0;
  p.fuseT = 0;
  w.emit('turnHot', me.x, me.y, 1);
  // She hit a wall a blink ago and bounced: turning hot now still catches it.
  if (p.wallT > 0 && !me.grounded && p.mode === Mode.Free && ix !== -p.wallSide) {
    w.soft = true;
    const gap = w.castX(p.wallSide * 0.6);
    if (holdable(w.hit)) {
      const x = me.x;
      me.x += p.wallSide * gap;
      if (w.free(me.x, me.y, me.hw, me.hh) && w.grip(p.wallSide > 0 ? 'right' : 'left')) hold(w, p.wallSide > 0 ? 'right' : 'left', p.wallV);
      else me.x = x;
    }
  }
}

/** Embers, and whatever else is burning. */
export function heatUp(w: World): void {
  if (w.me.heat === 'cold') melt(w, 0);
}

/** Her body takes the size it should have, as far as there is room. She never grows into anything. */
function fit(w: World): void {
  const me = w.me, p = w.p;
  const want = p.mode === Mode.Stretch ? T.headHh : me.heat === 'hot' ? T.hotHh : T.coldHh;
  if (me.hh > want + 1e-9) {
    const d = me.hh - want;
    me.hh = want;
    if (me.grounded) me.y += d; else if (me.cling === 'up') me.y -= d;
  } else if (me.hh < want - 1e-9) {
    const g = Math.min((want - me.hh) * 2, T.growSpeed * 2 * dt);
    // A hair of air is left above her in a tunnel, so that she never rubs.
    let up = me.cling === 'up' ? 0 : Math.max(0, w.castUp(g + 0.03) - 0.03), down = me.grounded ? 0 : Math.max(0, w.castDown(g + 0.03) - 0.03);
    if (!me.grounded && me.cling !== 'up') { const half = g / 2; if (up > half && down > half) up = down = half; else if (up < down) down = Math.min(down, g - up); else up = Math.min(up, g - down); }
    const y = me.y + (down - up) / 2, hh = me.hh + (up + down) / 2;
    if (up + down > 1e-7 && w.free(me.x, y, me.hw, hh)) { me.y = y; me.hh = hh; }
  }
  me.squashed = me.heat === 'hot' && p.mode !== Mode.Stretch && me.hh < T.hotHh - 0.05 && me.grounded;
}

function heatOfThings(w: World): void {
  const me = w.me, p = w.p;
  if (p.embers > 0) heatUp(w);
  // From the fifth chapter she is hot enough to melt the sand she touches.
  if (me.heat === 'hot' && me.grounded && p.ground === Cell.Sand && w.room.chapter >= 5) {
    p.fuseT += dt;
    if (p.fuseT >= T.fuseTime) {
      p.fuseT = 0;
      const r = Math.floor(me.y + me.hh + 0.05);
      let done = false;
      for (let c = Math.floor(me.x - me.hw + E); c <= Math.floor(me.x + me.hw - E); c++) if (w.at(c, r) === Cell.Sand && w.inside(c, r)) { w.setCell(c, r, Cell.Fused); done = true; }
      if (done) w.emit('fuse', me.x, me.y + me.hh, 0.6, Cell.Fused);
    }
  } else p.fuseT = 0;
}

// ------------------------------------------------------------------ on the ground and in the air

function free(w: World, ix: number, iy: number): void {
  const me = w.me, p = w.p, hot = me.heat === 'hot';

  const inGrate = w.overlaps(Cell.Grate);
  // Turned cold in the middle of a grate, she goes on through it: it only becomes solid once she is out.
  if (inGrate && !me.oozing && hot) w.emit('ooze', me.x, me.y, Math.hypot(me.vx, me.vy) / T.slingMax, Cell.Grate);
  me.oozing = inGrate;
  w.soft = hot || inGrate;

  // Air blown into her.
  if (hot && p.wind > 0) me.puff = Math.min(1, me.puff + dt * 6);
  else me.puff = Math.max(0, me.puff - dt * (hot ? 1.6 : 20));
  if (hot && p.wind > 0 && p.windY < -1 && me.grounded) leaveGround(w);

  if (p.lock > 0) ix = 0;

  if (p.buffer > 0) {
    if (me.grounded || p.coyote > 0) { leap(w, ix); }
    else if (hot && inGrate) { p.buffer = 0; me.vy = Math.min(me.vy, -T.hotJump * 0.72); p.rising = true; w.emit('jump', me.x, me.y, 0.4, Cell.Grate); }
    else if (hot && p.noCling <= 0 && !me.inWater) {
      // Beside a wall but not yet holding it: the jump still pushes off it.
      const side = nearWall(w);
      if (side !== 0) wallJump(w, side, ix);
    }
  }

  if (me.grounded) ground(w, ix, iy, hot, inGrate);
  else air(w, ix, iy, hot, inGrate);
}

function nearWall(w: World): number {
  for (let s = -1; s <= 1; s += 2) { w.castX(s * 0.16); if (holdable(w.hit)) return s; }
  return 0;
}

function leaveGround(w: World): void {
  const me = w.me, p = w.p;
  me.grounded = false; me.slope = 0; me.sliding = false;
  p.groundBox = -1; p.ground = Cell.Air; p.gs = 0; p.coyote = 0;
}

/** From the ground: straight up whatever the slope, with all the speed she had. */
function leap(w: World, ix: number): void {
  const me = w.me, p = w.p, hot = me.heat === 'hot';
  const sand = p.ground === Cell.Sand;
  const speed = Math.abs(me.vx);
  p.buffer = 0;
  if (me.inWater) me.vy = -T.waterJump;
  else {
    // On an up-slope some of the climb goes into the jump.
    const climb = me.grounded && me.vy < 0 ? me.vy * 0.45 : 0;
    me.vy = -(hot ? T.hotJump : T.coldJump) * (sand ? 0.86 : 1) + climb;
    if (hot) me.vx = clampKeep(me.vx + ix * 0.8, me.vx, T.hotRun);
  }
  if (p.liftT > 0) { me.vx += clamp(p.liftX, -9, 9); me.vy += clamp(p.liftY, -7, 0); }
  me.vx += p.belt;
  leaveGround(w);
  p.rising = true; me.flung = false; p.slingT = 0;
  w.emit('jump', me.x, me.y + me.hh, clamp(0.5 + speed / 40, 0, 1));
}
/** A small push never slows what is already faster. */
const clampKeep = (v: number, had: number, max: number) => (Math.abs(v) > max ? (Math.abs(had) > max ? had : Math.sign(v) * max) : v);

function ground(w: World, ix: number, iy: number, hot: boolean, inGrate: boolean): void {
  const me = w.me, p = w.p, sl = me.slope;
  let s = p.gs;
  const sand = p.ground === Cell.Sand, wet = me.inWater;
  if (hot) {
    let run = T.hotRun * Math.abs(ix) * (sand ? T.sandRun : 1) * (me.squashed ? T.crawl : 1) * (inGrate ? 0.55 : 1) * (sl !== 0 ? 1.18 : 1);
    if (p.wind > 0) run += Math.max(0, p.windX * Math.sign(ix || p.windX)) * 0.6;
    if (ix === 0) s = toward(s, p.wind > 0 ? p.windX * 0.5 : 0, T.hotStop * dt);
    else if (s * ix < 0) s += Math.sign(ix) * T.hotTurn * dt;
    else if (Math.abs(s) > run) s = toward(s, Math.sign(ix) * run, T.hotOver * dt);
    else s = toward(s, Math.sign(ix) * run, T.hotAcc * dt);
  } else if (wet) {
    s = toward(s, ix * T.waterWalk, (Math.abs(s) > T.waterWalk ? 30 : T.waterAcc) * dt);
    s -= sl * 6 * dt;
  } else {
    // Up or down held while she is slow: she stands still and only looks. That is how she aims light.
    const plant = Math.abs(iy) > 0.4 && Math.abs(s) < 5 && sl === 0;
    if (plant) s = toward(s, 0, T.coldPlant * dt);
    else if (ix === 0) { if (sl === 0) s = toward(s, 0, (T.coldStop + Math.abs(s) * 0.02) * dt); }
    else if (s * ix < 0) s += ix * T.coldBrake * dt;
    else if (Math.abs(s) < T.coldRun) s = toward(s, ix * T.coldRun, T.coldAcc * dt);
    s -= sl * T.slopeG * dt;
    if (sand) s = toward(s, clamp(s, -T.coldRun * 0.4, T.coldRun * 0.4), T.sandDrag * dt);
    s = clamp(s, -T.coldMax, T.coldMax);
  }
  const k = sl !== 0 ? S2 : 1;
  me.vx = s * k; me.vy = sl !== 0 ? -sl * me.vx : 0;

  const y = me.y;
  const belt = p.belt * (hot ? 1 : 0.2);
  if (belt !== 0) w.moveX(belt * dt, 0, 0);
  p.gs = s;
  const blocked = w.moveX(me.vx * dt, T.step, 0);
  if (blocked) {
    const hit = w.hit, v = Math.abs(p.gs);
    wallTouched(w, me.vx > 0 ? 1 : -1, Math.abs(me.vx), hit);
    if (!hot && v > T.bounceMin && hit !== Cell.Sand) { p.gs = -p.gs * T.bounce; w.emit('land', me.x + Math.sign(me.vx) * me.hw, me.y, v / T.coldMax, hit, 'wall'); }
    else p.gs = 0;
    me.vx = p.gs * k; me.vy = sl !== 0 ? -sl * me.vx : 0;
  } else if (sl !== 0) { me.vx = p.gs * k; me.vy = -sl * me.vx; } else me.vx = p.gs;

  // Stay on the ground: down a slope, over a lip, on a cart.
  const reach = Math.abs(me.vx + belt) * dt + 0.05 + (p.liftT > 0 ? Math.max(0, p.liftY) * dt : 0);
  const gap = w.castDown(reach);
  const rising = sl !== 0 && sl * me.vx > 0;
  const next = w.hitSlope;
  if (w.hit !== Cell.Air && !(rising && next !== sl && !hot && Math.abs(p.gs) > T.launch)) {
    if (w.free(me.x, me.y + gap, me.hw, me.hh)) me.y += gap;
    if (sl !== next && sl !== 0 && next !== 0) p.gs *= 0.9;
    me.slope = next; p.ground = w.hit; p.groundBox = w.hitBox; p.coyote = T.coyote;
    if (next === 0) { me.vx = p.gs; me.vy = 0; }
    touchGround(w, w.hit);
  } else {
    // Off an edge, or off the end of a ramp with all her climb.
    const keep = me.vy;
    const c = rising && !hot ? T.coyote * 0.6 : T.coyote;
    if (p.liftT > 0) me.vx += clamp(p.liftX, -9, 9);
    me.vx += p.belt;
    leaveGround(w);
    p.coyote = c;
    me.vy = rising ? (hot ? keep * 0.6 : keep) : sl !== 0 ? keep : 0;
    p.rising = false;
  }
  if (Math.abs(me.y - y) > 1) me.y = y;

  // The ring of a long slide.
  const slides = !hot && !wet && me.grounded && Math.abs(p.gs) > T.coldRun * 0.55 && !sand;
  if (slides) {
    if (!me.sliding) { w.emit('slide', me.x, me.y + me.hh, Math.abs(p.gs) / T.coldMax, p.ground); p.slideT = 0; }
    else if ((p.slideT += dt) > 0.4) { p.slideT = 0; w.emit('slide', me.x, me.y + me.hh, Math.abs(p.gs) / T.coldMax, p.ground); }
  }
  me.sliding = slides;
}

function touchGround(w: World, k: Cell): void {
  if (k === Cell.Embers) w.p.embers = 0.06;
}

/** Remember the wall for a blink, and let hot walls... burn. */
function wallTouched(w: World, side: number, v: number, k: Cell): void {
  const p = w.p;
  p.wallSide = side; p.wallT = holdable(k) ? T.wallMemory : 0; p.wallV = v;
  if (k === Cell.Embers) p.embers = 0.06;
}

function air(w: World, ix: number, iy: number, hot: boolean, inGrate: boolean): void {
  const me = w.me, p = w.p, wet = me.inWater;
  p.coyote = Math.max(0, p.coyote - dt);
  let vx = me.vx, vy = me.vy;
  const vy0 = vy;

  // Sideways.
  const flying = p.slingT > 0;
  if (flying) p.slingT -= dt;
  else if (hot && inGrate) {
    vx += (ix * T.grateMove - vx) * T.grateDrag * dt;
  } else if (hot) {
    const run = T.hotRun, v = Math.abs(vx);
    if (p.wind > 0 && p.windX !== 0) vx = toward(vx, p.windX + ix * 3, T.windPull * dt);
    else if (ix === 0) vx = toward(vx, 0, (v > run ? (me.flung ? T.hotAirOver : T.hotAirOverIdle) : p.lock > 0 ? 0 : me.flung ? 8 : T.hotAirStop) * dt);
    else if (vx * ix < 0) vx = toward(vx, ix * run, T.hotAirAcc * dt);
    else if (v > run) vx = toward(vx, Math.sign(vx) * run, T.hotAirOver * dt);
    else vx = toward(vx, ix * run, T.hotAirAcc * dt);
  } else if (wet) {
    vx = toward(vx, ix * T.waterWalk, (Math.abs(vx) > T.waterWalk ? 24 : T.waterAcc) * dt);
  } else {
    if (vx * ix < 0) vx += ix * T.coldAirBrake * dt;
    else if (ix !== 0 && Math.abs(vx) < T.coldRun) vx = toward(vx, ix * T.coldRun, T.coldAirAcc * dt);
    else vx = toward(vx, 0, T.coldAirDrag * dt);
    vx = clamp(vx, -T.coldMax, T.coldMax);
  }

  // Up and down.
  if (flying) { /* straight as a thrown stone */ }
  else if (wet) {
    vy += T.waterG * dt;
    if (vy > T.waterSink) vy = toward(vy, T.waterSink, 60 * dt);
  } else if (hot && inGrate) {
    const want = iy < 0 ? -T.grateMove * 0.8 : iy > 0 ? T.grateMove : T.grateSink;
    vy += (want - vy) * T.grateDrag * dt;
  } else if (hot && p.wind > 0 && p.windY !== 0) {
    vy = toward(vy, p.windY * (iy > 0 ? 0.35 : 1), T.windPull * dt);
  } else {
    let g: number;
    if (vy >= 0) g = vy < T.hang && w.input.jump ? T.gHang : T.gFall;
    else if (me.flung) g = vy > -T.hang ? T.gHang : T.slingG;
    else if (p.rising && !w.input.jump) g = T.gCut;
    else if (p.rising && vy > -T.hang) g = T.gHang;
    else g = T.gUp;
    let max = hot ? (iy > 0 ? T.hotFastFall : T.hotFall) : T.coldFall;
    if (me.puff > 0) { g *= 1 - 0.72 * me.puff; max = max * (1 - me.puff) + 4.5 * me.puff; }
    vy = vy > max ? toward(vy, max, 60 * dt) : Math.min(max, vy + g * dt);
  }
  me.vx = vx; me.vy = vy;

  const fast = Math.abs(vx) > T.coldRun + 0.5;
  const blocked = w.moveX(vx * dt, fast ? T.cornerSide : vy > -2 ? 0.2 : 0.02, fast ? T.cornerSide * 0.85 : 0);
  const climbed = w.climbed;
  if (blocked) {
    const side = vx > 0 ? 1 : -1, v = Math.abs(me.vx), k = w.hit;
    wallTouched(w, side, v, k);
    if (hot) {
      // Pressed against it near the top of a jump or falling, or thrown at it: she sticks.
      const thrown = me.flung && v > 5;
      if (holdable(k) && p.noCling <= 0 && !inGrate && !wet && (thrown || ((ix * side > 0 || v > 5) && me.vy > T.stickVy)) && w.grip(side > 0 ? 'right' : 'left')) {
        hold(w, side > 0 ? 'right' : 'left', v);
        return;
      }
      me.vx = 0;
    } else if (v > T.bounceMin && k !== Cell.Sand && !wet) {
      me.vx = -vx * T.bounce;
      w.emit('land', me.x + side * me.hw, me.y, v / T.coldMax, k, 'wall');
    } else me.vx = 0;
    p.slingT = 0;
  }

  // The rounded corner of a jump under an overhang.
  const dy = (vy0 + me.vy) * 0.5 * dt;
  if (dy < 0) {
    if (w.moveY(dy)) {
      const k = w.hit;
      if (k === Cell.Embers) p.embers = 0.06;
      if (!roundCorner(w, dy, ix)) {
        const thrown = me.flung && me.vy < -5;
        if (hot && holdable(k) && !inGrate && p.noCling <= 0 && (thrown || iy < 0) && w.grip('up')) { hold(w, 'up', -me.vy); return; }
        if (!hot && me.vy < -T.bounceMin) w.emit('land', me.x, me.y - me.hh, -me.vy / T.coldMax, k, 'ceiling');
        me.vy = hot ? 0 : -me.vy * 0.12;
        p.rising = false; p.slingT = 0;
      }
    }
    // Thrown up along a slope: she lands on it running.
    if (climbed !== 0 && me.vy > -Math.abs(me.vx)) { w.castDown(0.06); if (w.hit !== Cell.Air && w.hitSlope !== 0) land(w, w.hit, w.hitBox, w.hitSlope); }
  } else if (w.moveY(dy)) land(w, w.hit, w.hitBox, w.hitSlope);
}

/** Her head met a corner, but only just: go round it instead of stopping. */
function roundCorner(w: World, dy: number, ix: number): boolean {
  const me = w.me;
  for (let d = 0.03; d <= T.cornerUp; d += 0.03) for (let s = -1; s <= 1; s += 2) {
    if (ix * s < 0 || (me.vx * s < 0 && Math.abs(me.vx) > 1)) continue;
    if (w.free(me.x + s * d, me.y + dy, me.hw, me.hh) && w.free(me.x + s * d, me.y, me.hw, me.hh)) { me.x += s * d; me.y += dy; return true; }
  }
  return false;
}

/** She meets the ground: what is left of her speed, and whether she survives. */
function land(w: World, k: Cell, box: number, slope: number): void {
  const me = w.me, p = w.p, hot = me.heat === 'hot';
  const rel = box >= 0 ? me.vy - w.boxes[box].vy : me.vy;
  const into = slope === 0 ? rel : (slope * me.vx + rel) * S2;
  if (!hot && !me.inWater && into >= T.shatter && k !== Cell.Sand && k !== Cell.Embers) { w.kill('shatter', 'fall'); return; }
  let along = slope === 0 ? me.vx : (me.vx - slope * me.vy) * S2;
  if (hot && slope !== 0) along = me.vx;
  if (box >= 0) along -= w.boxes[box].vx * (hot ? 1 : 0);
  p.gs = clamp(along, -T.coldMax, T.coldMax);
  me.grounded = true; me.slope = slope; p.ground = k; p.groundBox = box; p.coyote = T.coyote;
  p.rising = false; me.flung = false; p.slingT = 0;
  me.vx = slope === 0 ? along : along * S2; me.vy = slope === 0 ? 0 : -slope * me.vx;
  touchGround(w, k);
  if (hot) w.emit(into > 13 ? 'splat' : 'land', me.x, me.y + me.hh, into / T.hotFastFall, k);
  else w.emit('land', me.x, me.y + me.hh, into / T.shatter, k);
}

// ------------------------------------------------------------------ holding on

function hold(w: World, side: 'left' | 'right' | 'up', power: number): void {
  const me = w.me, p = w.p;
  me.cling = side; p.mode = Mode.Cling; p.clingT = 0; p.freshAim = false;
  p.clingBox = w.hitBox;
  if (me.grounded) leaveGround(w);
  me.vx = me.vy = 0; me.flung = false; p.rising = false; p.slingT = 0; p.coyote = 0;
  if (side !== 'up') me.facing = side === 'left' ? 1 : -1;
  w.emit('cling', me.x + (side === 'left' ? -me.hw : side === 'right' ? me.hw : 0), me.y - (side === 'up' ? me.hh : 0), power / T.slingMax, w.hitBox >= 0 ? w.boxes[w.hitBox].cell : w.hit);
}

function letGo(w: World): void {
  const me = w.me, p = w.p;
  me.cling = null; me.anchor = null; me.pull = 0; p.mode = Mode.Free; p.clingBox = -1; p.ext = 0;
}

function cling(w: World, ix: number, iy: number, jump: boolean): void {
  const me = w.me, p = w.p, side = me.cling!;
  w.soft = true;
  p.clingT += dt;
  if (!w.grip(side)) { letGo(w); if (p.liftT > 0) { me.vx = clamp(p.liftX, -9, 9); me.vy = clamp(p.liftY, -7, 7); } return; }
  p.clingBox = w.hitBox;
  if (side === 'up') {
    if (iy <= 0) p.freshAim = true;
    if (jump) {
      p.buffer = 0;
      letGo(w);
      me.vy = 5; me.vx = ix * T.hotRun; p.noCling = 0.15;
      w.emit('jump', me.x, me.y - me.hh, 0.3);
      return;
    }
    if (iy > 0 && (p.freshAim || p.clingT > 0.25)) { begin(w, ix, iy); return; }
    me.vx = ix * T.creep; me.vy = 0;
    if (ix !== 0) {
      const x = me.x;
      w.moveX(me.vx * dt, 0, 0);
      if (!w.grip('up')) { me.x = x; me.vx = 0; } // she stops at the lip rather than dropping
    }
    return;
  }
  const d = side === 'right' ? 1 : -1;
  if (iy >= 0) p.freshAim = true;
  if (jump) { wallJump(w, d, ix); return; }
  const away = ix * d < 0;
  if (away || (iy < 0 && (p.freshAim || p.clingT > 0.3))) { begin(w, ix, iy); return; }
  // Slowly down, like honey; quicker if asked.
  const v = iy > 0 ? T.oozeFast : p.clingT < T.oozeWait ? 0 : Math.min(T.ooze, (p.clingT - T.oozeWait) * 2.2);
  me.vx = 0; me.vy = toward(me.vy, v, 60 * dt);
  if (me.vy > 0 && w.moveY(me.vy * dt)) {
    const k = w.hit, box = w.hitBox, sl = w.hitSlope;
    letGo(w);
    land(w, k, box, sl);
    p.noCling = 0.1;
  }
}

function wallJump(w: World, side: number, ix: number): void {
  const me = w.me, p = w.p;
  p.buffer = 0;
  letGo(w);
  // Pressing toward the wall climbs; anything else pushes well away from it.
  const climb = ix * side > 0;
  me.vx = -side * (climb ? T.wallJumpX * 0.62 : T.wallJumpX); me.vy = -T.wallJumpY;
  if (p.liftT > 0) { me.vx += clamp(p.liftX, -9, 9); me.vy += clamp(p.liftY, -7, 0); }
  me.facing = side > 0 ? -1 : 1;
  p.lock = climb ? T.wallJumpLock * 0.8 : T.wallJumpLock; p.rising = true; p.noCling = 0.06; me.flung = false; p.slingT = 0;
  w.emit('jump', me.x + side * me.hw, me.y, 0.7, Cell.Brick);
}

// ------------------------------------------------------------------ the stretch and the sling

/** Where the hand points, straightened: the eight directions are magnets, and she can't pull into what she holds. */
function aim(w: World, x: number, y: number): boolean {
  const me = w.me, p = w.p, len = Math.hypot(x, y);
  if (len < 0.3) return false;
  x /= len; y /= len;
  const q = Math.PI / 4, a = Math.atan2(y, x), n = Math.round(a / q) * q;
  if (Math.abs(a - n) < 0.2) { x = Math.cos(n); y = Math.sin(n); }
  const nx = me.cling === 'left' ? 1 : me.cling === 'right' ? -1 : 0, ny = me.cling === 'up' ? 1 : 0;
  const out = x * nx + y * ny, least = 0.12;
  if (out < least) {
    // Up along the wall is allowed, a finger's breadth away from it. Into the wall means: come back.
    if (nx !== 0 && y > -0.3) return false;
    if (ny !== 0) return false;
    x = nx * least; y = -Math.sqrt(1 - least * least);
  }
  p.wantX = x; p.wantY = y;
  return true;
}

function begin(w: World, ix: number, iy: number): void {
  const me = w.me, p = w.p;
  if (!aim(w, ix, iy)) { return; }
  p.mode = Mode.Stretch;
  // The pulled end is a small round head, whatever she was before.
  if (me.hh > T.headHh) { if (me.cling === 'up') me.y -= me.hh - T.headHh; me.hh = T.headHh; }
  p.baseX = me.x; p.baseY = me.y;
  p.aimX = p.wantX; p.aimY = p.wantY; p.wantT = 0; p.ext = 0;
  w.anchorAt.x = me.x + (me.cling === 'left' ? -me.hw : me.cling === 'right' ? me.hw : 0);
  w.anchorAt.y = me.y - (me.cling === 'up' ? me.hh : 0);
  me.anchor = w.anchorAt; me.pull = 0;
  me.vx = me.vy = 0;
  w.emit('stretch', w.anchorAt.x, w.anchorAt.y, 0.2);
}

function stretch(w: World, x: number, y: number, jump: boolean): void {
  const me = w.me, p = w.p;
  w.soft = true;
  const side = me.cling!;
  w.anchorAt.x = p.baseX + (side === 'left' ? -me.hw : side === 'right' ? me.hw : 0);
  w.anchorAt.y = p.baseY - (side === 'up' ? T.headHh : 0);
  if (jump || p.buffer > 0) {
    p.buffer = 0;
    // A jump pressed together with "away" is a wall jump: the sling needs a real pull.
    if (me.pull < 0.34 && side !== 'up') { const ax = Math.sign(x); wallJump(w, side === 'right' ? 1 : -1, ax); } else sling(w);
    return;
  }
  const held = Math.hypot(x, y) >= 0.3;
  const ax = p.wantX, ay = p.wantY;
  if (held && !aim(w, x, y)) {
    // Pushing back into the wall: she changes her mind.
    p.ext = Math.max(0, p.ext - 14 * dt);
    if (p.ext <= 0.03) { back(w); return; }
  } else if (!held) {
    if (me.pull >= 0.12) sling(w); else back(w);
    return;
  } else {
    // Two keys are never let go in the same instant: a new direction must last a blink to count.
    if (Math.abs(ax - p.wantX) + Math.abs(ay - p.wantY) > 0.05) p.wantT = p.ext < 0.3 ? T.aimHold : 0;
    p.wantT += dt;
    if (p.wantT >= T.aimHold) {
      const a = Math.atan2(p.aimY, p.aimX);
      let d = Math.atan2(p.wantY, p.wantX) - a;
      if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
      const t = a + clamp(d, -T.reachTurn * dt, T.reachTurn * dt);
      p.aimX = Math.cos(t); p.aimY = Math.sin(t);
    }
    // Like a spring: quick at first, then it resists.
    p.ext = Math.min(T.reach, p.ext + (T.reach * 1.08 - p.ext) * T.reachRate * dt);
  }
  const dx = p.baseX + p.aimX * p.ext - me.x, dy = p.baseY + p.aimY * p.ext - me.y;
  me.vx = me.vy = 0;
  w.moveX(dx, 0.12, 0.12); w.moveY(dy);
  const got = Math.hypot(me.x - p.baseX, me.y - p.baseY);
  // Against something she can't be pulled further, so she doesn't gather more strength either.
  p.ext = Math.min(p.ext, got + 0.12);
  const full = me.pull < 0.98;
  me.pull = clamp(got / T.reach, 0, 1);
  if (full && me.pull >= 0.98) w.emit('stretch', me.x, me.y, 1);
  if (p.aimX !== 0) me.facing = p.aimX > 0 ? 1 : -1;
}

/** Slack again: she is back on her wall. */
function back(w: World): void {
  const me = w.me, p = w.p, side = me.cling!;
  w.moveX(p.baseX - me.x, 0, 0); w.moveY(p.baseY - me.y);
  me.anchor = null; me.pull = 0; p.mode = Mode.Cling; p.ext = 0; p.clingT = Math.min(p.clingT, 0.1);
  if (!w.grip(side)) letGo(w);
}

function sling(w: World): void {
  const me = w.me, p = w.p, pull = me.pull;
  const speed = T.slingMin + (T.slingMax - T.slingMin) * Math.pow(pull, 1.2);
  const box = p.clingBox;
  help(w, speed);
  letGo(w);
  me.vx = p.aimX * speed; me.vy = p.aimY * speed;
  if (box >= 0 && p.liftT > 0) { me.vx += clamp(p.liftX, -9, 9); me.vy += clamp(p.liftY, -7, 7); }
  me.flung = true; p.rising = false; p.slingT = T.slingFree * (0.4 + 0.6 * pull); p.noCling = 0.05; p.coyote = 0; p.buffer = 0;
  if (Math.abs(me.vx) > 1) me.facing = me.vx > 0 ? 1 : -1;
  w.emit('sling', me.x, me.y, pull);
}

/** If a hair more or less would reach a lamp or a drop of colour, she gives that hair. */
function help(w: World, speed: number): void {
  const p = w.p, a = Math.atan2(p.aimY, p.aimX);
  if (misses(w, p.aimX * speed, p.aimY * speed) < 0.85) return;
  for (let k = 2; k <= 9; k++) {
    const off = (k & 1 ? 1 : -1) * (k >> 1) * (T.assist / 4);
    if (misses(w, Math.cos(a + off) * speed, Math.sin(a + off) * speed) < 0.7) { p.aimX = Math.cos(a + off); p.aimY = Math.sin(a + off); return; }
  }
}
/** Flies the sling in thought: by how much does it miss the nearest thing worth reaching? */
function misses(w: World, vx: number, vy: number): number {
  let x = w.me.x, y = w.me.y, best = 99;
  const h = 1 / 60, hot = w.me.heat === 'hot';
  for (let n = 0; n < 45; n++) {
    const v0 = vy;
    if (n * h >= T.slingFree) {
      vy += (vy > -T.hang && vy < 0 ? T.gHang : vy < 0 ? T.slingG : T.gFall) * h;
      if (hot && Math.abs(vx) > T.hotRun) vx -= Math.sign(vx) * T.hotAirOver * h;
    }
    x += vx * h; y += (vy + v0) * 0.5 * h;
    if (w.solidAt(x, y) !== Cell.Air) break;
    for (let j = 0; j < w.things.length; j++) {
      const q = w.actors[j];
      if (q.wanted === undefined || !q.wants!(w)) continue;
      const d = Math.hypot(w.things[j].x - x, w.things[j].y - y) - q.wanted + 0.75;
      if (d < best) best = d;
    }
  }
  return best;
}

// ------------------------------------------------------------------ hanging from a lamp (the lamp itself does the swinging)

function hang(w: World, jump: boolean, ix: number): void {
  if ((jump || w.p.buffer > 0) && !w.actors[w.me.hangsOn]?.firm) unhang(w, true, ix);
}
export function unhang(w: World, leaping: boolean, ix: number): void {
  const me = w.me, p = w.p;
  p.mode = Mode.Free; me.hangsOn = -1; p.hangCool = 0.35; p.buffer = 0;
  me.flung = true;
  if (leaping) {
    me.vx = me.vx * 1.08 + ix * 1.6; me.vy = Math.min(me.vy * 0.8, 0) - 10.5;
    w.emit('jump', me.x, me.y, 0.8);
  }
  if (Math.abs(me.vx) > 1) me.facing = me.vx > 0 ? 1 : -1;
}

// ------------------------------------------------------------------ water, light, warning

function water(w: World): void {
  const me = w.me, p = w.p;
  const c = Math.floor(me.x), feet = me.y + me.hh;
  const deep = w.at(c, Math.floor(feet - 0.14)) === Cell.Water || w.at(c, Math.floor(me.y)) === Cell.Water;
  if (me.heat === 'hot') {
    // Hot glass in cold water. The hand has a blink to change its mind.
    if (deep || p.wasWet) { p.shockT += dt; if (deep && p.shockT > T.shockGrace) { me.inWater = true; w.kill('shock', 'water'); p.shockT = 0; return; } }
    if (!deep) p.shockT = 0;
    me.inWater = deep; p.wasWet = deep;
    return;
  }
  p.shockT = 0;
  if (deep && !p.wasWet) {
    const v = Math.abs(me.vx);
    // The surface: the top of the column of water she is entering.
    let r = Math.floor(feet - 0.14);
    while (r > 0 && w.at(c, r - 1) === Cell.Water) r--;
    const over = me.y < r + 0.35;
    if (over && me.vy > 0 && v >= T.skipSpeed && !me.grounded) {
      const hop = w.p.buffer > 0;
      const up = feet - r;
      if (up > 0 && w.castUp(up) >= up - E) me.y -= up;
      me.vy = -(hop ? T.coldJump * 0.92 : T.skipUp + v * 0.1);
      if (!hop) me.vx *= T.skipKeep;
      p.buffer = 0; p.rising = hop;
      w.emit('skip', me.x, r, v / T.coldMax, Cell.Water, hop ? 'jump' : undefined);
      me.inWater = false; p.wasWet = false;
      return;
    }
    w.emit('splash', me.x, r, clamp(Math.hypot(me.vx, me.vy) / T.coldFall, 0.1, 1), Cell.Water);
    if (me.vy > 0) me.vy *= 0.45;
    p.rising = false;
  } else if (!deep && p.wasWet && me.vy < -3) w.emit('splash', me.x, feet, 0.3, Cell.Water);
  me.inWater = deep; p.wasWet = deep;
}

/** Eight directions; held up or down wins, otherwise the way she faces. It stays when the hand lets go, so light stays where she put it. */
function look(w: World, ix: number, iy: number): void {
  const me = w.me, p = w.p;
  if (p.mode === Mode.Stretch) { me.lookX = p.aimX; me.lookY = p.aimY; return; }
  if (ix === 0 && iy === 0) return;
  const sx = ix > 0 ? 1 : ix < 0 ? -1 : 0, sy = iy > 0 ? 1 : iy < 0 ? -1 : 0, k = sx !== 0 && sy !== 0 ? S2 : 1;
  const lx = sx * k, ly = sy * k;
  // Same trick as for the pull: letting go of a diagonal is not a new direction.
  if (lx !== me.lookX || ly !== me.lookY) {
    const wasDiagonal = me.lookX !== 0 && me.lookY !== 0;
    if (wasDiagonal && k === 1 && (p.wantT += dt) < 0.07) return;
    me.lookX = lx; me.lookY = ly;
  }
  p.wantT = 0;
}

/** How dangerous is the fall she is in? Looks at the ground below, so the picture can warn while there is still time. */
function warn(w: World): void {
  const me = w.me;
  let d = 0;
  if (me.heat === 'cold' && !me.grounded && !me.inWater && me.vy > 4) {
    const c = Math.floor(me.x), from = me.y + me.hh;
    for (let r = Math.floor(from); r < w.rows; r++) {
      const k = w.at(c, r);
      if (k === Cell.Air || (k === Cell.Grate && w.soft)) continue;
      const fall = Math.max(0, r - from), v = Math.min(T.coldFall, Math.sqrt(me.vy * me.vy + 2 * T.gFall * fall));
      const soft = k === Cell.Water || k === Cell.Sand || k === Cell.Embers || k === Cell.SlopeUp || k === Cell.SlopeDown || k === Cell.PaneH;
      if (!soft && v >= T.shatter * 0.99) d = 0.55 + 0.45 * clamp((me.vy - 6) / (T.shatter - 6), 0, 1);
      else if (!soft) d = clamp((v / T.shatter - 0.8) * 2, 0, 0.4); // a close call may be felt, a plain jump may not
      break;
    }
  }
  me.danger = d;
  // A square corner rests on the slope; a round drop sinks a little further.
  const settle = me.grounded && me.slope !== 0 ? me.hw + me.hh - Math.SQRT2 * Math.min(me.hh, 0.44) : 0;
  me.settle = toward(me.settle, settle, 3 * dt);
}
