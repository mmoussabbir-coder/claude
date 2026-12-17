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
}

type OneShot = 'creak' | 'whir' | 'tinkle' | 'crackle' | 'chime' | 'groan';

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
};

/** Pitch of the little alert chirps, by robot temperament. */
const VOICE_PITCH: Record<EnemyVoice, number> = { heavy: 0.62, curious: 1.25, nervous: 1, timid: 1.5 };

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const midiHz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class WorldAmbience {
  private zone: ZoneId | null = null;
  private nextOneShot = 3;
  private tension = 0;
  private uneaseOscs: OscillatorNode[] = [];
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

    // Drone buzz: a triangle and its detuned octave through a narrow band.
    this.dronePan = ctx.createStereoPanner();
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;
    const droneBand = ctx.createBiquadFilter();
    droneBand.type = 'bandpass';
    droneBand.frequency.value = 260;
    droneBand.Q.value = 1.6;
    const droneOsc = ctx.createOscillator();
    droneOsc.type = 'triangle';
    droneOsc.frequency.value = 112;
    const droneOctave = ctx.createOscillator();
    droneOctave.type = 'sine';
    droneOctave.frequency.value = 224.8;
    droneOsc.connect(droneBand);
    droneOctave.connect(droneBand);
    droneBand.connect(this.droneGain);
    this.droneGain.connect(this.dronePan);
    this.dronePan.connect(g.sfx);
    droneOsc.start();
    droneOctave.start();

    // Sentinel hum: low sine with a 5.2 Hz tremolo.
    this.sentPan = ctx.createStereoPanner();
    this.sentGain = ctx.createGain();
    this.sentGain.gain.value = 0;
    const tremolo = ctx.createGain();
    tremolo.gain.value = 0.7;
    const sentLow = ctx.createBiquadFilter();
    sentLow.type = 'lowpass';
    sentLow.frequency.value = 170;
    const sentOsc = ctx.createOscillator();
    sentOsc.type = 'sine';
    sentOsc.frequency.value = 110;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.3;
    lfo.connect(lfoDepth);
    lfoDepth.connect(tremolo.gain);
    sentOsc.connect(sentLow);
    sentLow.connect(tremolo);
    tremolo.connect(this.sentGain);
    this.sentGain.connect(this.sentPan);
    this.sentPan.connect(g.sfx);
    sentOsc.start();
    lfo.start();
  }

  private setZone(zone: ZoneId): void {
    if (this.zone === zone) return;
    this.zone = zone;
    const t = this.g.ctx.currentTime;
    for (const osc of this.uneaseOscs) osc.stop(t + 1.5);
    this.uneaseOscs = [];
    const root = ZONES[zone].midiRoot - 12;
    for (const cents of [-5, 5]) {
      const osc = this.g.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = midiHz(root);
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
        this.thump(t, 0.11 * level, 62);
        this.thump(t + 0.16, 0.07 * level, 54);
        if (k > 0.55) {
          const note = ZONES[zone].midiRoot - 12 + (this.beatCount % 2 === 0 ? 0 : 7);
          this.pluck(t, midiHz(note), 0.05 * clamp((k - 0.55) / 0.3, 0, 1));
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
    this.droneGain.gain.setTargetAtTime(drone ? drone.level * 0.025 : 0, t, 0.12);
    if (drone) this.dronePan.pan.setTargetAtTime(drone.pan, t, 0.1);
    const sentinel = active && frame?.sentinelHum ? frame.sentinelHum : null;
    this.sentGain.gain.setTargetAtTime(sentinel ? sentinel.level * 0.03 : 0, t, 0.12);
    if (sentinel) this.sentPan.pan.setTargetAtTime(sentinel.pan, t, 0.1);

    if (active && frame) for (const ev of frame.events) this.cue(ev);

    if (active) {
      this.nextOneShot -= dt;
      if (this.nextOneShot <= 0) {
        this.nextOneShot = 14 + Math.random() * 14;
        this.oneShot(ZONE_ONE_SHOT[zone] ?? 'creak');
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
    this.osc('triangle', hz, hz * 0.995, at, 0.32, peak, this.g.music, 0.01);
  }

  private tick(at: number, peak: number): void {
    this.osc('sine', 2093, 2093, at, 0.05, peak, this.g.music, 0.002);
  }

  private cue(ev: AmbienceEvent): void {
    const { ctx } = this.g;
    const t = ctx.currentTime;
    const def = ev.kind ? ENEMY_CALLS[ev.kind] : undefined;
    if (ev.type === 'call' || ev.type === 'death') {
      const patch = ev.type === 'call' ? def?.call : ev.kind ? enemyDeathCall(ev.kind) : null;
      if (patch) playPatch(ctx, this.g.sfx, this.g.noise, patch, { pan: ev.pan, gain: 0.45 + 0.75 * clamp(ev.near, 0, 1) });
      return;
    }
    if (ev.type === 'notice' && def) {
      // Spotting the player: its own call, slightly higher, right after the alert chirp.
      const patch = def.call.map((v) => ({ ...v, at: (v.at ?? 0) + 0.2 }));
      playPatch(ctx, this.g.sfx, this.g.noise, patch, { pan: ev.pan, pitch: 1.12, gain: 0.6 + 0.6 * clamp(ev.near, 0, 1) });
    }
    const p = VOICE_PITCH[ev.voice];
    const peak = 0.05 + 0.08 * clamp(ev.near, 0, 1);
    const out = this.panned(ev.pan);
    if (ev.type === 'notice') {
      // "!": a short rising double chirp.
      this.osc('triangle', 520 * p, 560 * p, t, 0.07, peak, out);
      this.osc('sine', 780 * p, 900 * p, t + (ev.voice === 'heavy' ? 0.11 : 0.07), 0.12, peak * 1.1, out);
    } else if (ev.type === 'search') {
      // "?": down then up.
      this.osc('sine', 620 * p, 470 * p, t, 0.16, peak * 0.8, out, 0.02);
      this.osc('sine', 470 * p, 700 * p, t + 0.17, 0.2, peak * 0.8, out, 0.02);
    } else {
      // Gave up: a long relieved upward sigh.
      this.osc('triangle', 220 * p, 880 * p, t, 0.42, peak * 0.5, out, 0.05);
      this.osc('sine', 440 * p, 1320 * p, t, 0.42, peak * 0.5, out, 0.05);
    }
  }

  private oneShot(kind: OneShot): void {
    const t = this.g.ctx.currentTime;
    const out = this.panned((Math.random() - 0.5) * 1.6);
    switch (kind) {
      case 'creak':
        this.osc('sine', 180 + Math.random() * 40, 140, t, 0.8, 0.01, out, 0.2);
        break;
      case 'whir':
        this.osc('sine', 400, 700 + Math.random() * 200, t, 1, 0.008, out, 0.3);
        break;
      case 'tinkle':
        for (let i = 0; i < 3; i++) this.osc('sine', 2093 + i * 523, 2093 + i * 523, t + i * 0.09, 0.25, 0.008, out, 0.002);
        break;
      case 'crackle':
        for (let i = 0; i < 3; i++) this.osc('sine', 1568, 1568, t + i * 0.07, 0.06, 0.008, out, 0.002);
        break;
      case 'chime':
        this.osc('sine', 1046, 1046, t, 2, 0.008, out, 0.4);
        break;
      case 'groan':
        this.osc('sine', 98, 82, t, 1.8, 0.015, out, 0.5);
        break;
    }
  }
}
