// Plays what happened. Under the snow everything closes: the music goes far away, one hears only him.
import type { BossKind } from '../sim/boss/index.ts';
import type { Event, Room, World } from '../sim/world.ts';
import type { Settings } from '../ui/panel.ts';
import { BANK, cook } from './bank.ts';
import { MORE } from './more/index.ts';
Object.assign(BANK, MORE);

/** Files (the second one is the song, which waits for him when he stops) and exact length, in seconds. */
const TUNES = {
  waltz: { files: ['waltz-low', 'waltz-song'], long: 60 }, slide: { files: ['slide'], long: 24 * 3 * 60 / 184 },
  road: { files: ['road-low', 'road-song'], long: 24 * 4 * 60 / 108 }, plough: { files: ['plough'], long: 24 * 4 * 60 / 164 },
  forest: { files: ['forest-low', 'forest-song'], long: 20 * 5 * 60 / 100 }, owl: { files: ['owl'], long: 32 * 5 * 60 / 252 },
  dawn: { files: ['dawn-low', 'dawn-song'], long: 32 * 3 * 60 / 126 }, home: { files: ['home'], long: 24 * 3 * 60 / 84 },
} as const; type Tune = keyof typeof TUNES; const ROUND: Tune[] = ['waltz', 'road', 'forest', 'dawn', 'dawn', 'waltz', 'road', 'forest'];
/** What is played during each fight. */
const FIGHT: Record<BossKind, Tune> = { fox: 'owl', plough: 'plough', owl: 'owl', train: 'plough', bear: 'plough', pike: 'owl', slope: 'slide', rousse: 'owl' };
/** How each one's chalk sounds. */
const VOICE: Record<string, number> = { leon: 1.15, anatole: 0.72, firmin: 1.32, gaspard: 0.6, hortense: 0.88, margot: 1.02, rousse: 1.22, berthe: 0.95, barnabe: 0.55, ondine: 1.28, aristide: 0.8 };
export function createSound(set: Settings) {
  type AC = AudioContext; const make = (window as unknown as { AudioContext?: new (o?: object) => AC; webkitAudioContext?: new () => AC }); const Ctx = make.AudioContext ?? make.webkitAudioContext; let ac: AC | null = null; try { ac = Ctx ? new Ctx({ latencyHint: 'interactive' }) : null; } catch { ac = null; }
  const nothing = () => {}; if (!ac) return { wake: nothing, play: nothing as (n: string) => void, event: nothing as (e: Event) => void, follow: nothing as (w: World, u: number, dt: number) => void, room: nothing as (r: Room) => void, hush: nothing as (v: boolean) => void, level: nothing, card: nothing as (c: number) => void, scene: nothing as (on: boolean) => void, write: nothing as (who: string) => void, home: nothing };
  const A = ac, out = A.createDynamicsCompressor(), fx = A.createGain(), near = A.createBiquadFilter(), mu = A.createGain(), far = A.createBiquadFilter(), duck = A.createGain(); out.threshold.value = -9; out.ratio.value = 5; out.attack.value = 0.003; out.release.value = 0.18; const head = A.createGain(); head.gain.value = 0.8; out.connect(head).connect(A.destination);
  near.type = far.type = 'lowpass'; near.frequency.value = far.frequency.value = 20000; fx.connect(near).connect(out); mu.connect(far).connect(duck).connect(out);
  const takes = new Map<string, AudioBuffer[]>(), lastTake = new Map<string, number>(), jobs = Object.entries(BANK).flatMap(([n, b]) => Array.from({ length: b.takes }, (_, i) => [n, i] as const)); let awake = false;
  // the noises are made little by little, while the title is on
  (function work() { const j = jobs.shift(); if (!j) return; const a = cook(j[0], j[1], 44100), b = A.createBuffer(1, a.length, 44100); b.copyToChannel(a as Float32Array<ArrayBuffer>, 0); const l = takes.get(j[0]); if (l) l.push(b); else takes.set(j[0], [b]); setTimeout(work, 12); })();
  const loops = new Map<string, GainNode>(); function loop(n: string): GainNode | null { const g = loops.get(n); if (g) return g; const b = takes.get(n)?.[0]; if (!b || !awake) return null; const s = A.createBufferSource(), v = A.createGain(); v.gain.value = 0; s.buffer = b; s.loop = true; s.connect(v).connect(n === 'under' ? out : fx); s.start(); loops.set(n, v); return v; }
  const to = (p: AudioParam, v: number, t: number) => p.setTargetAtTime(v, A.currentTime, t);
  function play(n: string, g = 1, rate = 1): void { const l = takes.get(n); if (!l || !awake || set.effects <= 0) return; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === lastTake.get(n)) i = (i + 1) % l.length; lastTake.set(n, i); const s = A.createBufferSource(), v = A.createGain(); s.buffer = l[i]; s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.07); v.gain.value = g; s.connect(v).connect(fx); s.start(); }
  /* music: each tune is laid end to end by hand, so its last echo runs under its first bar */
  const files = new Map<string, AudioBuffer>(), asked = new Set<string>(); let tune: Tune | null = null, want: Tune = 'waltz', nextAt = 0, stems: { g: GainNode; s: AudioBufferSourceNode }[] = [], song: GainNode | null = null, calm = 1;
  const fetchTune = (t: Tune) => { for (const f of TUNES[t].files) if (!asked.has(f)) { asked.add(f); void fetch(`./music/${f}.mp3`).then((r) => r.arrayBuffer()).then((b) => A.decodeAudioData(b)).then((b) => { files.set(f, b); }).catch(() => {}); } };
  function lay(): void { const T = TUNES[tune!]; stems = stems.slice(-4); T.files.forEach((f, i) => { const s = A.createBufferSource(), g = A.createGain(); s.buffer = files.get(f)!; if (i) { if (!song) { song = A.createGain(); song.connect(mu); } s.connect(g).connect(song); } else s.connect(g).connect(mu); s.start(nextAt); stems.push({ g, s }); }); nextAt += T.long; }
  function music(): void { if (!awake) return; fetchTune(want); const ok = TUNES[want].files.every((f) => files.has(f)); if (want !== tune && ok) { const n = A.currentTime; for (const { g, s } of stems) { g.gain.setTargetAtTime(0, n, 0.35); s.stop(n + 2); } stems = []; tune = want; nextAt = n + (TUNES[tune].files.length === 1 && tune !== 'home' ? 0.05 : 0.6); lay(); } else if (tune && A.currentTime > nextAt - 1.5) { if (nextAt < A.currentTime) nextAt = A.currentTime + 0.1; lay(); } }
  function level(): void { to(fx.gain, set.effects * 1.05, 0.05); to(mu.gain, set.music * 0.85, 0.05); } level(); fetchTune('waltz'); let heavy = false, own: Tune = 'waltz', last: Tune | null = null, foot = 0;
  return {
    wake(): void { if (!awake || A.state === 'suspended') { void A.resume().then(() => { awake = true; }); } }, play: (n: string) => play(n), level,
    /** The letter gets its postmark. */ card(c: number): void { own = want = ROUND[c - 1] ?? 'waltz'; last = null; fetchTune(own); setTimeout(() => play('stamp'), 900); },
    scene(v: boolean): void { to(duck.gain, v ? 0.55 : 1, 0.3); }, write(who: string): void { play('write', 0.8, VOICE[who] ?? 1); }, home(): void { heavy = false; last = 'home'; want = 'home'; fetchTune('home'); },
    room(r: Room): void { heavy = !!r.slide; last = null; own = ROUND[Number(r.id[0]) - 1] ?? 'waltz'; want = own; if (heavy) fetchTune('slide'); if (r.boss) { want = FIGHT[r.boss]; fetchTune(want); fetchTune(own); } if (r.id === '4-6') { want = 'home'; own = 'home'; } if (r.id === '4-5') fetchTune('home'); }, hush(v: boolean): void { to(duck.gain, v ? 0.35 : 1, 0.12); },
    event(e: Event): void {
      const p = e.power ?? 0; switch (e.type) {
        case 'step': play(ground(e), 0.55 + 0.3 * Math.min(1, p / 10)); break; case 'land': play('land', 0.3 + 0.75 * Math.min(1, p / 19)); break; case 'enter': play('enter', 1); break; case 'burst': play('burst', 0.35 + 0.65 * p); break; case 'bump': play('bump', 0.8); break; case 'die': play('die'); to(duck.gain, 0.3, 0.03); break; case 'back': play('back'); to(duck.gain, 1, 0.3); break; case 'out': break; case 'strike': play('strike', p ? 1 : 0.6); break; case 'crumble': case 'grow': play(e.type, 0.8); break; case 'won': play('won'); want = own; break; case 'boss': play(e.id!, e.power ?? 1); break; default: play(e.type); }
    },
    follow(w: World, under: number, dt: number): void {
      if (!awake) return; const m = w.me, v = Math.hypot(m.vx, m.vy); music(); on = (x, y) => w.cell(Math.floor(x), Math.floor(y + 0.2)); far.frequency.setTargetAtTime(under > 0.4 ? 420 : 20000, A.currentTime, under > 0.4 ? 0.04 : 0.10); near.frequency.setTargetAtTime(under > 0.6 ? 2600 : 20000, A.currentTime, 0.05);
      const wind = loop('wind'); if (wind) { const blown = w.room.air.length ? w.blow() * 1.5 : 0; to(wind.gain, (0.45 + Math.min(0.8, v / 24) + blown) * (1 - under * 0.9), 0.25); } const u = loop('under'); if (u) to(u.gain, m.swim ? (0.35 + v / 18) * set.effects : 0, m.swim ? 0.04 : 0.09);
      // the song is sung when he goes; when he stops, only the plucked strings wait for him
      calm += ((m.ground && Math.abs(m.vx) < 0.5 ? 1 : 0) - calm) * Math.min(1, dt * (m.ground && Math.abs(m.vx) < 0.5 ? 0.35 : 1.4)); if (song) to(song.gain, 1 - 0.75 * calm, 0.4);
      const s = heavy ? loop('slide') : loops.get('slide'); if (s) { const d = Math.max(0, m.x - w.slide); to(s.gain, w.sliding ? Math.max(0.15, 1.15 - d / 20) : 0, 0.2); } if (heavy) want = w.sliding ? 'slide' : 'waltz'; if (last) want = last;
      const b = w.boss?.kind === 'plough' ? w.boss : null, en = b || loops.has('engine') ? loop('engine') : null; if (en) to(en.gain, b && !b.won ? (b.state === 'come' ? Math.max(0.25, 1.25 - Math.abs(b.x - m.x) / 16) : b.state === 'dazed' ? 0.3 : 0.4) : 0, 0.12);
      const tr = w.room.train || w.room.id === '4-6' ? loop('rails') : loops.get('rails') ?? null; if (tr) to(tr.gain, w.room.train ? Math.max(0.12, 0.95 - Math.max(0, Math.abs(w.train - 6 - m.x) - 6) / 26) : 0, 0.3);
      if (w.room.watch && (foot += dt) > 13) { foot = Math.random() * 5; play('hoot', 0.8); }
    },
  };
  function ground(e: Event): string { const c = on(e.x, e.y); return c === 's' ? 'snow' : 'step'; }
}
let on: (x: number, y: number) => string = () => '#';
export type Sound = ReturnType<typeof createSound>;
