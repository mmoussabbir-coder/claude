// Several players on one screen (up to 8). Each player has a GameSimulation of their own, so Nova moves
// exactly as she does alone: the engine is not changed, it runs once per player. What the players share
// (the selectors, the cracked walls, the crystals, the shards) is copied from one simulation to the
// others as events, every frame. The renderer draws the first player's simulation and the others' Nova
// on top (see renderer.multiPlayers).
//
// The rules, as in party platformers:
// - Everyone is in the same room. When one player goes on into the next room, the others are brought
//   along (the selectors are one state for the whole world, so two rooms at once could not both be right).
// - Co-op: when one player dies, the room starts again for everyone.
// - Race: a player who dies goes back alone; the first one into a new room scores a point.
// Online play will feed the same events from the network (see docs/multiplayer.md).

import { TileType } from '../types';
import type { GameSimulation, InputState } from '../simulation';

export type MultiMode = 'coop' | 'race';

export const MAX_PLAYERS = 8;

/** One color per player, in join order: easy to tell apart on the dark rooms. */
export const PLAYER_COLORS = ['#38f9d7', '#ff5ca8', '#ffd166', '#7c9cff', '#9cff6b', '#ff8a3d', '#c084fc', '#f4f4f4'];

/** What one player does this frame: held directions and buttons, and the presses that start an action. */
export interface PlayerFrameInput {
  held: InputState;
  jump: boolean;
  dash: boolean;
  flip: boolean;
  /** Give up and go back to the anchor (in co-op: the whole room starts again). */
  respawn: boolean;
}

export const IDLE_FRAME_INPUT: PlayerFrameInput = {
  held: { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false },
  jump: false,
  dash: false,
  flip: false,
  respawn: false,
};

/** A change to the world that every simulation must see. */
export type SharedEvent =
  | { kind: 'switch'; from: number; c: number; r: number }
  | { kind: 'crack'; from: number; c: number; r: number }
  | { kind: 'crystal'; from: number; index: number; timer: number }
  | { kind: 'crystalBack'; from: number; index: number }
  | { kind: 'collect'; from: number; id: string };

export interface SessionPlayer {
  index: number;
  color: string;
  sim: GameSimulation;
  /** Race: rooms entered first. */
  points: number;
  /** Deaths this player caused (in co-op, the others' restarts are not counted against them). */
  deaths: number;
}

export interface RoomWin {
  player: number;
  roomId: string;
  /** Seconds since the session started, for a short banner. */
  at: number;
}

type RespawnPhase = 'burst' | 'reform' | null;

const phaseOf = (sim: GameSimulation): RespawnPhase => sim.celesteRespawn?.phase ?? null;

export class MultiplayerSession {
  readonly players: SessionPlayer[];
  /** The room everyone is in (null until the first frame). */
  roomId: string | null = null;
  /** The player who entered the current room first: the reference for its state. */
  roomLeader = 0;
  lastWin: RoomWin | null = null;
  time = 0;
  /** Events of the frame, kept for online play (sent to the other machines). */
  readonly frameEvents: SharedEvent[] = [];

  private readonly visited = new Set<string>();
  private applying = false;
  private pending: SharedEvent[] = [];
  private prevPhase: RespawnPhase[];
  private resyncAfterRespawn = false;
  private groupRestart = false;
  private followersToSync: number | null = null;

  constructor(
    readonly mode: MultiMode,
    sims: GameSimulation[]
  ) {
    if (sims.length < 1 || sims.length > MAX_PLAYERS) throw new Error(`1 to ${MAX_PLAYERS} players`);
    this.players = sims.map((sim, index) => ({ index, color: PLAYER_COLORS[index], sim, points: 0, deaths: 0 }));
    this.prevPhase = sims.map(phaseOf);
    sims.forEach((sim, i) => this.watch(sim, i));
    this.roomId = sims[0].currentRegionId;
    if (this.roomId) this.visited.add(this.roomId);
  }

  get host(): GameSimulation {
    return this.players[0].sim;
  }

  /** Wraps the few engine methods that change the shared world, to hear about it. */
  private watch(sim: GameSimulation, i: number): void {
    const session = this;
    const toggle = sim.triggerSwitchBlocks;
    sim.triggerSwitchBlocks = function (this: GameSimulation, c: number, r: number) {
      const before = this.switchBlockOn;
      toggle.call(this, c, r);
      if (!session.applying && this.switchBlockOn !== before) session.pending.push({ kind: 'switch', from: i, c, r });
    };
    const shatter = sim.shatterCrackTile;
    sim.shatterCrackTile = function (this: GameSimulation, c: number, r: number) {
      const before = this.tiles[r]?.[c];
      shatter.call(this, c, r);
      if (!session.applying && before === TileType.CRACK && this.tiles[r][c] !== TileType.CRACK) {
        session.pending.push({ kind: 'crack', from: i, c, r });
      }
    };
  }

  /** Runs `fn` on a simulation without its sounds, its freeze frame, its shake and its messages. */
  private quietly(sim: GameSimulation, fn: () => void): void {
    const { audio, hitstop, trauma, score, toastMessage, toastTimer, lastDashBreakTime } = sim;
    this.applying = true;
    sim.audio = undefined;
    try {
      fn();
    } finally {
      sim.audio = audio;
      sim.hitstop = hitstop;
      sim.trauma = trauma;
      sim.score = score;
      sim.toastMessage = toastMessage;
      sim.toastTimer = toastTimer;
      sim.lastDashBreakTime = lastDashBreakTime;
      this.applying = false;
    }
  }

  /** Applies another player's change to this simulation. */
  applyEvent(sim: GameSimulation, e: SharedEvent): void {
    switch (e.kind) {
      case 'switch':
        // The toggle's own cooldown keeps simulations agreeing when two players strike in the same frame.
        this.quietly(sim, () => sim.triggerSwitchBlocks(e.c, e.r));
        break;
      case 'crack':
        this.quietly(sim, () => sim.shatterCrackTile(e.c, e.r));
        break;
      case 'crystal': {
        const dc = sim.dashCrystals[e.index];
        if (dc && dc.active) {
          dc.active = false;
          dc.respawnTimer = e.timer;
        }
        break;
      }
      case 'crystalBack': {
        const dc = sim.dashCrystals[e.index];
        if (dc && !dc.active) {
          dc.active = true;
          dc.respawnTimer = 0;
        }
        break;
      }
      case 'collect': {
        const col = sim.collectibles.find((c) => c.id === e.id);
        if (col && !col.collected) {
          col.collected = true;
          col.carriedByEnemyId = null;
          col.deliveringToPlayer = false;
        }
        const ap = col ? null : sim.abilityPickups.find((a) => a.id === e.id);
        if (ap && !ap.collected) {
          ap.collected = true;
          sim.level.abilities[ap.abilityKey] = true;
          if (ap.abilityKey === 'doubleJump') sim.player.airJumpsLeft = Math.max(sim.player.airJumpsLeft, 1);
        }
        sim.collectedEntityIds.add(e.id);
        break;
      }
    }
  }

  /**
   * One frame for everyone. `inputs[i]` drives player i (missing: idle).
   * Returns the events of the frame (also in `frameEvents`).
   */
  step(rawDt: number, inputs: ReadonlyArray<PlayerFrameInput | undefined>): SharedEvent[] {
    this.frameEvents.length = 0;
    this.time += rawDt;
    const n = this.players.length;

    for (let i = 0; i < n; i++) {
      const { sim } = this.players[i];
      const inp = inputs[i] ?? IDLE_FRAME_INPUT;
      const crystals = sim.dashCrystals.map((dc) => dc.active);
      const collected = sim.collectedEntityIds.size;

      if (inp.respawn && !sim.celesteRespawn && sim.outcome === 'none') sim.triggerCelesteRespawn(false);
      if (inp.jump) sim.triggerJump(inp.held);
      if (inp.flip) sim.triggerFlip();
      if (inp.dash) sim.triggerDash({ ...inp.held, dashHeld: true });
      sim.step(rawDt, inp.held, false);

      // A crystal taken, or back: the first simulation where it comes back tells the others (one taken
      // mid-freeze-frame would otherwise come back a few frames late there). A player in the middle of
      // dying says nothing: their engine puts the room back on its own, see followDeaths.
      if (!sim.celesteRespawn) {
        sim.dashCrystals.forEach((dc, k) => {
          if (crystals[k] && !dc.active) this.pending.push({ kind: 'crystal', from: i, index: k, timer: dc.respawnTimer });
          else if (!crystals[k] && dc.active) this.pending.push({ kind: 'crystalBack', from: i, index: k });
        });
      }
      if (sim.collectedEntityIds.size !== collected) {
        // Shards, and the modules that give a power (everyone gets the power).
        for (const col of [...sim.collectibles, ...sim.abilityPickups]) {
          if (col.collected && !this.players.every((p) => p.sim.collectedEntityIds.has(col.id))) {
            this.pending.push({ kind: 'collect', from: i, id: col.id });
          }
        }
      }
      // Each frame's events reach the players stepped after this one in the same frame, and the
      // ones before at once: nobody plays a frame with the world out of date.
      this.flush();
    }

    this.followDeaths();
    this.followRoom();
    this.aimCamera();
    return this.frameEvents;
  }

  /** Applies the pending events to every simulation but the one they came from. */
  private flush(): void {
    while (this.pending.length > 0) {
      const e = this.pending.shift()!;
      this.frameEvents.push(e);
      for (const p of this.players) if (p.index !== e.from) this.applyEvent(p.sim, e);
    }
  }

  /** Applies events that came from elsewhere (another machine): to every local simulation. */
  applyRemote(events: ReadonlyArray<SharedEvent>): void {
    for (const e of events) for (const p of this.players) this.applyEvent(p.sim, e);
  }

  /** Co-op: one death restarts the room for all. Then everyone takes the room's state from one simulation. */
  private followDeaths(): void {
    const n = this.players.length;
    for (let i = 0; i < n; i++) {
      const { sim } = this.players[i];
      const phase = phaseOf(sim);
      if (phase !== null && this.prevPhase[i] === null) {
        this.players[i].deaths++;
        if (this.mode === 'coop') {
          for (const other of this.players) {
            if (other.index === i || other.sim.celesteRespawn || other.sim.outcome !== 'none') continue;
            other.sim.triggerCelesteRespawn(false);
            other.sim.deaths--; // not their death
            this.prevPhase[other.index] = phaseOf(other.sim);
          }
        }
      }
      // Back from the burst: the engine has put the room back as it was at the anchor.
      if (this.prevPhase[i] === 'burst' && phase === 'reform') this.resyncAfterRespawn = true;
      this.prevPhase[i] = phase;
    }
    if (!this.resyncAfterRespawn) return;
    if (this.players.some((p) => phaseOf(p.sim) === 'burst')) return;
    this.resyncAfterRespawn = false;
    if (this.mode === 'coop' || this.groupRestart) {
      this.groupRestart = false;
      const ref = this.players[this.roomLeader]?.sim ?? this.host;
      for (const p of this.players) if (p.sim !== ref) this.resync(p.sim, ref);
    } else {
      // Race: the one who died rebuilt the room alone; the room as the others play it is the right one.
      const ref = this.players.find((p) => !p.sim.celesteRespawn)?.sim ?? this.host;
      for (const p of this.players) if (p.sim !== ref && p.sim.celesteRespawn) this.resync(p.sim, ref);
    }
  }

  /** Makes `sim` see the shared world as `ref` does. */
  resync(sim: GameSimulation, ref: GameSimulation): void {
    this.quietly(sim, () => {
      sim.setSwitchStateQuiet(ref.switchBlockOn);
      sim.switchToggleCd = ref.switchToggleCd;
      for (const idx of ref.brokenCrackCells) {
        if (!sim.brokenCrackCells.has(idx)) sim.shatterCrackTile(idx % sim.level.cols, Math.floor(idx / sim.level.cols));
      }
      for (const idx of [...sim.brokenCrackCells]) {
        if (ref.brokenCrackCells.has(idx)) continue;
        const c = idx % sim.level.cols;
        const r = Math.floor(idx / sim.level.cols);
        sim.tiles[r][c] = TileType.CRACK;
        sim.brokenCrackCells.delete(idx);
        sim.autoTileDirty = true;
        sim.wiringDirty = true;
        sim.tilesRevision++;
      }
      sim.dashCrystals.forEach((dc, k) => {
        const rc = ref.dashCrystals[k];
        if (!rc) return;
        dc.active = rc.active;
        dc.respawnTimer = rc.respawnTimer;
      });
      for (const id of ref.collectedEntityIds) {
        if (sim.collectedEntityIds.has(id)) continue;
        this.applyEvent(sim, { kind: 'collect', from: -1, id });
      }
    });
  }

  /** The first player into another room brings the others along (and, in a race, scores). */
  private followRoom(): void {
    for (const leader of this.players) {
      const sim = leader.sim;
      const reg = sim.currentRegionId;
      if (!reg || reg === this.roomId || sim.celesteRespawn) continue;
      if (this.mode === 'race' && !this.visited.has(reg)) {
        leader.points++;
        this.lastWin = { player: leader.index, roomId: reg, at: this.time };
      }
      this.visited.add(reg);
      this.roomId = reg;
      this.roomLeader = leader.index;
      const lp = sim.player;
      // Until each one has found a floor in the new room, a death brings them back to its entrance, with
      // the room as it starts (not to the previous room, which would drag the whole group back).
      const entry = { x: lp.x, y: lp.y, gravDir: lp.gravDir };
      for (const other of this.players) {
        const s = other.sim;
        s.safeRespawnPoint = { ...entry };
        s.anchorSwitchOn = true;
        s.anchorGravCharge = s.player.gravCharge;
        s.cracksSinceAnchor = [];
        s.precisionAnchorPending = !!s.level.precision;
        if (other === leader || s.currentRegionId === reg) continue;
        const p = s.player;
        s.celesteRespawn = null;
        p.x = p.prevX = lp.x;
        p.y = p.prevY = lp.y;
        p.vx = lp.vx * 0.5;
        p.vy = 0;
        p.gravDir = lp.gravDir;
        p.visualFlip = lp.visualFlip;
        p.dashTimer = 0;
        p.invuln = Math.max(p.invuln, 0.3);
        s.spawnParticles(p.x, p.y, 14, other.color, 180, 0.4, 3, 0);
        this.prevPhase[other.index] = null;
      }
      // The ones brought along enter the room on their next frame: then they take its state from the leader.
      this.followersToSync = leader.index;
      return;
    }
    if (this.followersToSync !== null) {
      const ref = this.players[this.followersToSync].sim;
      this.followersToSync = null;
      for (const p of this.players) if (p.sim !== ref) this.resync(p.sim, ref);
    }
  }

  /** The camera looks at the middle of the players who are in play. */
  private aimCamera(): void {
    let x = 0;
    let y = 0;
    let vx = 0;
    let k = 0;
    for (const { sim } of this.players) {
      if (sim.celesteRespawn) continue;
      x += sim.player.x;
      y += sim.player.y;
      vx += sim.player.vx;
      k++;
    }
    const host = this.host;
    host.cameraGroupFocus = k > 0 ? { x: x / k, y: y / k, vx: vx / k } : null;
  }

  /** Puts the room back for everyone (when a puzzle can no longer be solved). */
  restartRoom(): void {
    this.groupRestart = true;
    for (const p of this.players) {
      if (!p.sim.celesteRespawn && p.sim.outcome === 'none') {
        p.sim.triggerCelesteRespawn(false);
        p.sim.deaths--;
        this.prevPhase[p.index] = phaseOf(p.sim);
      }
    }
  }

  /** Removes the hooks (the simulations stay usable alone). */
  dispose(): void {
    for (const { sim } of this.players) {
      delete (sim as Partial<GameSimulation>).triggerSwitchBlocks;
      delete (sim as Partial<GameSimulation>).shatterCrackTile;
      sim.cameraGroupFocus = null;
    }
  }
}
