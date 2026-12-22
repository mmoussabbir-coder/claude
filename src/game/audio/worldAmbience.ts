// World ambience (ported from the Windows demo): what the station sounds like around the player.
//
// - Tension: when enemies are alert, a soft two-beat heartbeat rises in the music bus, then a bass
//   pluck on the zone root and a ticking clock as it climbs. It fades slowly when danger passes.
// - Unease: two slightly detuned sines an octave under the zone root, opened up by tension.
// - Enemy voices: each robot type calls now and then when near (see ENEMY_CALLS), panned by position.
// - Proximity hums: the nearest drone (buzz) and sentinel (tremolo bass) hum continuously.
// - Zone one-shots: a rare distant creak / whir / tinkle… every 14–28 s.

import { ZONES, type ZoneId } from '../types';
import { ENEMY_CALLS, enemyDeathCall, playPatch } from './sfxPatches';
import { playEnemyCallStudio, playFormantVoice, playRingModVoice } from './enemyStudio';
import type { EffectName } from './looks/effects';
import type { EffectOptions, LookSound } from './looks/sound';

export type EnemyVoice = 'heavy' | 'curious' | 'nervous' | 'timid';

export interface AmbienceEvent {
  /**
   * call: idle call of a nearby robot · death: its falling call when destroyed ·
   * notice: it spotted the player · search: it lost sight and looks around · lost: it gave up.
   */
  type: 'call' | 'death' | 'notice' | 'search' | 'lost';
  kind?: string;
  /** Stereo position −1 … 1. */
  pan: number;
  /** 1 next to the player, 0 at the edge of hearing. */
  near: number;
  voice: EnemyVoice;
}

export interface ProximityHum {
  level: number;
  pan: number;
}

/** Everything the ambience needs from one game frame (built by the renderer, which knows the camera). */
export interface AudioFrame {
  /** 0 calm … 1 every robot hunting the player. */
  tension: number;
  events: AmbienceEvent[];
  droneHum: ProximityHum | null;
  sentinelHum: ProximityHum | null;
}

export interface AmbienceBuses {
  ctx: AudioContext;
  sfx: AudioNode;
  music: AudioNode;
  noise: AudioBuffer;
  /** The drawn look being worn, which has its own sounds for all this; null: the first sounds of the game. */
  look?: () => LookSound | null;
  /** Plays a moment of the look at its measured level. */
  moment?: (name: EffectName, o?: EffectOptions) => void;
}

/** Size of the machines, as the pitch of their voice in a drawn look. */
const KIND_PITCH: Record<string, number> = { sentinel: 0.65, turret: 0.9, drone: 1.35, jumper: 1.1, shield: 0.8, blinker: 1.4, shooter: 0.75, parasite: 1.5, magnet: 0.7, manta: 0.65, dredge: 0.55, horizon: 0.6, pendulum: 0.65 };

type OneShot = 'creak' | 'whir' | 'tinkle' | 'crackle' | 'chime' | 'groan' | 'cathedralBell' | 'abyssSong' | 'distantSign' | 'astralGong';

/** The distant sound each zone makes now and then. */
const ZONE_ONE_SHOT: Record<ZoneId, OneShot> = {
  0: 'creak',
  1: 'whir',
  2: 'tinkle',
  3: 'crackle',
  4: 'chime',
  5: 'groan',
  6: 'whir',
  7: 'chime',
  8: 'cathedralBell',
  9: 'abyssSong',
  10: 'distantSign',
  11: 'astralGong',
};

/** Pitch of the little alert chirps, by robot temperament. */
const VOICE_PITCH: Record<EnemyVoice, number> = { heavy: 0.62, curious: 1.25, nervous: 1, timid: 1.5 };

/** Level of the held sounds of the drawn looks, next to the player. */
const LOOP_LEVEL = { drone: 0.125, sentinel: 0.112 };

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const midiHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class WorldAmbience {
  private zone: ZoneId | null = null;
  private nextOneShot = 3;
  private tension = 0;
  private uneaseOscs: OscillatorNode[] = [];
  private uneaseHz = 0;
  private beatClock = 0;
  private tickClock = 0;
  private beatCount = 0;

  private readonly bedGain: GainNode;
  private readonly uneaseGain: GainNode;
  private readonly uneaseFilter: BiquadFilterNode;
  private readonly droneGain: GainNode;
  private readonly dronePan: StereoPannerNode;
  private readonly sentGain: GainNode;
  private readonly sentPan: StereoPannerNode;

  constructor(private readonly g: AmbienceBuses) {
    const { ctx } = g;
    // Master gate of the bed: open while playing, closed in menus and pauses.
    this.bedGain = ctx.createGain();
    this.bedGain.gain.value = 0;
    this.bedGain.connect(g.sfx);

    this.uneaseGain = ctx.createGain();
    this.uneaseGain.gain.value = 0;
    this.uneaseFilter = ctx.createBiquadFilter();
    this.uneaseFilter.type = 'lowpass';
    this.uneaseFilter.frequency.value = 200;
    this.uneaseFilter.Q.value = 3;
    this.uneaseFilter.connect(this.uneaseGain);
    this.uneaseGain.connect(g.music);

    // Drone buzz: spinning micro-rotor harmonic flutter through a resonant bandpass.
    this.dronePan = ctx.createStereoPanner();
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;
    const droneBand = ctx.createBiquadFilter();
    droneBand.type = 'bandpass';
    droneBand.frequency.value = 340;
    droneBand.Q.value = 2.0;
    const droneOsc = ctx.createOscillator();
    droneOsc.type = 'sawtooth';
    droneOsc.frequency.value = 118;
    const droneOctave = ctx.createOscillator();
    droneOctave.type = 'triangle';
    droneOctave.frequency.value = 237.2;
    const rotorLfo = ctx.createOscillator();
    rotorLfo.frequency.value = 14.5;
    const rotorDepth = ctx.createGain();
    rotorDepth.gain.value = 110;
    rotorLfo.connect(rotorDepth);
    rotorDepth.connect(droneBand.frequency);
    droneOsc.connect(droneBand);
    droneOctave.connect(droneBand);
    droneBand.connect(this.droneGain);
    this.droneGain.connect(this.dronePan);
    this.dronePan.connect(g.sfx);
    droneOsc.start();
    droneOctave.start();
    rotorLfo.start();

    // Sentinel hum: ominous ring-modulated brass turbine pulsing at 4.8 Hz.
    this.sentPan = ctx.createStereoPanner();
    this.sentGain = ctx.createGain();
    this.sentGain.gain.value = 0;
    const tremolo = ctx.createGain();
    tremolo.gain.value = 0.65;
    const sentLow = ctx.createBiquadFilter();
    sentLow.type = 'lowpass';
    sentLow.frequency.value = 290;
    sentLow.Q.value = 2.2;
    const sentOsc = ctx.createOscillator();
    sentOsc.type = 'sawtooth';
    sentOsc.frequency.value = 72;
    const sentMod = ctx.createOscillator();
    sentMod.type = 'sine';
    sentMod.frequency.value = 36.5;
    const sentRing = ctx.createGain();
    sentRing.gain.value = 0.45;
    sentMod.connect(sentRing.gain);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4.8;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.38;
    lfo.connect(lfoDepth);
    lfoDepth.connect(tremolo.gain);
    sentOsc.connect(sentRing);
    sentRing.connect(sentLow);
    sentLow.connect(tremolo);
    tremolo.connect(this.sentGain);
    this.sentGain.connect(this.sentPan);
    this.sentPan.connect(g.sfx);
    sentOsc.start();
    sentMod.start();
    lfo.start();
  }

  /** The low note of the place: the zone's, or the tonic of the piece a drawn look is playing. */
  private rootHz(zone: ZoneId): number {
    const on = ZONES[zone].midiRoot - 12;
    return this.g.look?.()?.root(on) ?? midiHz(on);
  }

  private setZone(zone: ZoneId): void {
    const root = this.rootHz(zone);
    if (this.zone === zone && root === this.uneaseHz) return;
    this.zone = zone;
    this.uneaseHz = root;
    const t = this.g.ctx.currentTime;
    for (const osc of this.uneaseOscs) osc.stop(t + 1.5);
    this.uneaseOscs = [];
    for (const cents of [-5, 5]) {
      const osc = this.g.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = root;
      osc.detune.value = cents;
      osc.connect(this.uneaseFilter);
      osc.start();
      this.uneaseOscs.push(osc);
    }
  }

  /** `active` is false in menus, pauses and while muted: everything fades out. */
  update(dt: number, zone: ZoneId, frame: AudioFrame | null, active: boolean): void {
    const t = this.g.ctx.currentTime;
    this.setZone(zone);
    this.bedGain.gain.setTargetAtTime(active ? 1 : 0, t, active ? 0.6 : 0.2);

    // Tension rises fast and decays slowly.
    const target = active && frame ? clamp(frame.tension, 0, 1) : 0;
    const rate = target > this.tension ? 2.2 : 0.35;
    this.tension += (target - this.tension) * Math.min(1, dt * rate);
    const k = this.tension;
    this.uneaseGain.gain.setTargetAtTime(k * k * 0.05, t, 0.15);
    this.uneaseFilter.frequency.setTargetAtTime(400 + k * 600, t, 0.15);

    if (active && k > 0.25) {
      const beatPeriod = 60 / (58 + k * 62);
      this.beatClock += dt;
      if (this.beatClock >= beatPeriod) {
        this.beatClock -= beatPeriod;
        this.beatCount++;
        const level = clamp((k - 0.25) / 0.5, 0, 1);
        if (this.g.look?.()) {
          this.g.moment?.('heart1', { gain: level });
          this.g.moment?.('heart2', { gain: level, delay: 0.16 });
        } else {
          this.thump(t, 0.11 * level, 62);
          this.thump(t + 0.16, 0.07 * level, 54);
        }
        if (k > 0.55) {
          this.pluck(t, this.rootHz(zone) * (this.beatCount % 2 === 0 ? 1 : 2 ** (7 / 12)), 0.05 * clamp((k - 0.55) / 0.3, 0, 1));
        }
      }
      if (k > 0.55) {
        this.tickClock += dt;
        const tickPeriod = beatPeriod / 2;
        if (this.tickClock >= tickPeriod) {
          this.tickClock -= tickPeriod;
          this.tick(t, 0.008 + 0.012 * clamp((k - 0.55) / 0.4, 0, 1));
        }
      }
    } else {
      this.beatClock = 0;
    }

    const drone = active && frame?.droneHum ? frame.droneHum : null;
    const sentinel = active && frame?.sentinelHum ? frame.sentinelHum : null;
    const look = this.g.look?.() ?? null;
    look?.loop('drone', drone ? drone.level * LOOP_LEVEL.drone : 0, { pan: drone?.pan, tau: 0.12 });
    look?.loop('sentinel', sentinel ? sentinel.level * LOOP_LEVEL.sentinel : 0, { pan: sentinel?.pan, tau: 0.12 });
    this.droneGain.gain.setTargetAtTime(drone && !look ? drone.level * 0.048 : 0, t, 0.12);
    if (drone) this.dronePan.pan.setTargetAtTime(drone.pan, t, 0.1);
    this.sentGain.gain.setTargetAtTime(sentinel && !look ? sentinel.level * 0.068 : 0, t, 0.12);
    if (sentinel) this.sentPan.pan.setTargetAtTime(sentinel.pan, t, 0.1);

    if (active && frame) for (const ev of frame.events) this.cue(ev);

    if (active) {
      this.nextOneShot -= dt;
      if (this.nextOneShot <= 0) {
        this.nextOneShot = 14 + Math.random() * 14;
        if (look) this.g.moment?.((['far1', 'far2', 'far3'] as const)[Math.floor(Math.random() * 3)], { pan: (Math.random() - 0.5) * 1.65 });
        else this.oneShot(ZONE_ONE_SHOT[zone] ?? 'creak');
      }
    }
  }

  private osc(wave: OscillatorType, f0: number, f1: number, at: number, dur: number, peak: number, out: AudioNode, attack = 0.006): void {
    const { ctx } = this.g;
    const o = ctx.createOscillator();
    const env = ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(f0, at);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    env.gain.setValueAtTime(1e-4, at);
    env.gain.linearRampToValueAtTime(peak, at + attack);
    env.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    o.connect(env);
    env.connect(out);
    o.start(at);
    o.stop(at + dur + 0.03);
  }

  private panned(pan: number): StereoPannerNode {
    const p = this.g.ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    p.connect(this.g.sfx);
    return p;
  }

  private thump(at: number, peak: number, hz: number): void {
    this.osc('sine', hz * 1.6, hz, at, 0.22, peak, this.g.music, 0.004);
  }

  private pluck(at: number, hz: number, peak: number): void {
    if (this.g.look?.()) {
      this.g.moment?.('fearNote', { gain: peak / 0.05, pitch: hz / this.uneaseHz });
      return;
    }
    this.osc('triangle', hz, hz * 0.995, at, 0.32, peak, this.g.music, 0.01);
  }

  private tick(at: number, peak: number): void {
    if (this.g.look?.()) {
      this.g.moment?.('fearTick', { gain: peak / 0.02 });
      return;
    }
    this.osc('sine', 2093, 2093, at, 0.05, peak, this.g.music, 0.002);
  }

  private cue(ev: AmbienceEvent): void {
    const { ctx } = this.g;
    const near = clamp(ev.near, 0, 1);
    if (this.g.look?.()) {
      const pitch = (ev.kind && KIND_PITCH[ev.kind]) || VOICE_PITCH[ev.voice];
      this.g.moment?.(ev.type === 'death' ? 'lost' : ev.type, { pan: ev.pan, gain: 0.45 + 0.55 * near, pitch });
      return;
    }
    // Bold studio vocal/mechanical performances for every robot personality.
    if (ev.kind) {
      const mode = ev.type === 'call' ? 'idle' : ev.type;
      const handled = playEnemyCallStudio(ctx, this.g.sfx, this.g.noise, ev.kind, mode, ev.pan, near);
      if (handled) return;
    }

    const def = ev.kind ? ENEMY_CALLS[ev.kind] : undefined;
    if (ev.type === 'call' || ev.type === 'death') {
      const patch = ev.type === 'call' ? def?.call : ev.kind ? enemyDeathCall(ev.kind) : null;
      if (patch) playPatch(ctx, this.g.sfx, this.g.noise, patch, { pan: ev.pan, gain: 0.7 + 0.9 * near });
      return;
    }
    const p = VOICE_PITCH[ev.voice];
    const peak = 0.09 + 0.12 * near;
    const out = this.panned(ev.pan);
    if (ev.type === 'notice') {
      playRingModVoice(ctx, out, { f0: 440 * p, f1: 880 * p, modHz0: 140 * p, dur: 0.18, vol: peak, fold: 2.0 });
      playFormantVoice(ctx, out, { f0: 520 * p, f1: 980 * p, vowel0: 'i', vowel1: 'squawk', dur: 0.16, vol: peak * 0.85, delay: 0.05 });
    } else if (ev.type === 'search') {
      playFormantVoice(ctx, out, { f0: 540 * p, f1: 380 * p, vowel0: 'o', vowel1: 'e', dur: 0.2, vol: peak * 0.9 });
      playFormantVoice(ctx, out, { f0: 400 * p, f1: 680 * p, vowel0: 'e', vowel1: 'i', dur: 0.22, vol: peak * 0.9, delay: 0.18 });
    } else {
      playFormantVoice(ctx, out, { f0: 360 * p, f1: 220 * p, vowel0: 'sigh', vowel1: 'u', dur: 0.44, vol: peak * 0.7 });
    }
  }

  private oneShot(kind: OneShot): void {
    const { ctx } = this.g;
    const t = ctx.currentTime;
    const out = this.panned((Math.random() - 0.5) * 1.65);
    switch (kind) {
      case 'creak':
        // Resonant steel bulkhead strain (beating harmonic bend)
        this.osc('sawtooth', 165 + Math.random() * 35, 118, t, 1.15, 0.009, out, 0.28);
        this.osc('sine', 330 + Math.random() * 50, 240, t + 0.08, 0.9, 0.007, out, 0.22);
        break;
      case 'whir':
        // Distant gyroscope / elevator servo spooling up & settling
        this.osc('triangle', 340, 680 + Math.random() * 180, t, 0.85, 0.007, out, 0.28);
        this.osc('sine', 680, 420, t + 0.65, 0.95, 0.005, out, 0.25);
        break;
      case 'tinkle':
        // Delicate ice-crystal wind chimes in Lydian intervals
        [2093, 2637, 2960, 3520].forEach((hz, i) => {
          this.osc('sine', hz, hz * 1.002, t + i * 0.11, 0.72, 0.0085, out, 0.004);
          this.osc('sine', hz * 2.756, hz * 2.756, t + i * 0.11, 0.22, 0.0025, out, 0.002);
        });
        break;
      case 'crackle':
        // Distant induction relay arc ticks
        for (let i = 0; i < 4; i++) {
          const f = 1480 + Math.random() * 900;
          this.osc('triangle', f, f * 0.65, t + i * (0.055 + Math.random() * 0.04), 0.06, 0.009, out, 0.002);
        }
        break;
      case 'chime':
        // Vast orbital cathedral harmonic fifth bell
        this.osc('sine', 987.77, 987.77, t, 2.6, 0.009, out, 0.35);
        this.osc('sine', 1479.98, 1479.98, t + 0.06, 2.2, 0.006, out, 0.4);
        this.osc('sine', 2722, 2722, t + 0.06, 1.3, 0.0025, out, 0.15);
        break;
      case 'groan':
        // Deep tectonic hull groan (detuned sub pair)
        this.osc('sine', 82.4, 65.4, t, 2.2, 0.018, out, 0.65);
        this.osc('triangle', 123.6, 98.1, t + 0.12, 1.9, 0.007, out, 0.6);
        break;
      case 'cathedralBell':
        // Distant sunlit bronze bell (D4 + A4 + F5 warm minor-third shimmer)
        this.osc('sine', 293.66, 293.66, t, 3.2, 0.012, out, 0.08);
        this.osc('sine', 440.0, 440.0, t + 0.03, 2.6, 0.007, out, 0.12);
        this.osc('sine', 698.46, 698.46, t + 0.05, 1.9, 0.0035, out, 0.06);
        break;
      case 'abyssSong':
        // Haunting distant deep-sea leviathan harmonic glide
        this.osc('sine', 138.59, 185.0, t, 2.8, 0.014, out, 0.72);
        this.osc('sine', 277.18, 246.94, t + 0.55, 2.4, 0.006, out, 0.68);
        break;
      case 'distantSign':
        // Soft neon transformer sigh & high-speed elevated rail whoosh
        this.osc('triangle', 261.63, 246.94, t, 0.9, 0.008, out, 0.18);
        this.osc('sine', 523.25, 392.0, t + 0.08, 1.1, 0.004, out, 0.25);
        break;
      case 'astralGong':
        // Monumental floating temple harmonic gong
        this.osc('sine', 164.81, 164.0, t, 3.6, 0.015, out, 0.22);
        this.osc('sine', 246.94, 246.94, t + 0.04, 3.1, 0.009, out, 0.3);
        this.osc('sine', 493.88, 491.5, t + 0.09, 2.4, 0.0045, out, 0.35);
        break;
    }
  }
}
