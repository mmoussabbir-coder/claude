// Audio data and logic ported from the Windows demo (no AudioContext needed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { clampSfxVolume, computeDialogueCharAudio, getCutsceneVoiceProfile, getSceneMusicProfile, GravityAudioEngine, loadAudioSettings } from './audio';
import { cueTracks, musicCueFor } from './audio/musicCues';
import { ENEMY_CALLS, enemyDeathCall, footstepPatch, landPatch, SFX } from './audio/sfxPatches';
import { AudioFrameCollector } from './audio/audioFrame';
import { getSceneTimbre, makeWarmthCurve, mulberry32, shardNoteHz, SHARD_LYDIAN_SCALE_HZ } from './audio/soundPalette';
import { createBitcrushCurve, createHardClipCurve, createWavefoldCurve, ENEMY_PERSONALITIES } from './audio/enemyStudio';
import { PLAYERS, SEATS } from './audio/looks/band';
import { EFFECT_NAMES, EFFECTS } from './audio/looks/effects';
import { PIECE_LEVEL } from './audio/looks/levels';
import { LOOPS, MATTER } from './audio/looks/matter';
import { MOMENT_NAMES, MOMENTS } from './audio/looks/moments';
import { PASSAGE_SOUNDS, SIGNATURES, TURN_SOUNDS } from './audio/looks/passages';
import { computeSound } from './audio/looks/recipes';
import { compile, hasMotif, MODES, noteName } from './audio/looks/score';
import { LOOK_MUSIC } from './audio/looks/sound';
import { TRIMS } from './audio/looks/trims';
import { FLATS, RIP, stringsSnap } from './renderer/passageTimes';
import type { GameSimulation } from './simulation';

test('music cues: menu, Heart, rest rooms, chapter themes, ending, finale, sequencer fallback', () => {
  assert.equal(musicCueFor('title', 3, 'pw_e8_coeur'), 'menu');
  assert.equal(musicCueFor('ending', 5, 'pw_fin_04_core'), 'ending');
  assert.equal(musicCueFor('play', 4, 'pw_fin_01_ascent'), 'finale');
  assert.equal(musicCueFor('play', 3, 'pw_e8_coeur'), 'heart');
  assert.equal(musicCueFor('play', 1, 'pw_d11_repos'), 'rest');
  assert.equal(musicCueFor('play', 0, 'pw_c1_eveil'), 'ch1');
  assert.equal(musicCueFor('play', 1, null), 'ch2');
  assert.equal(musicCueFor('play', 3, 'pw_e1'), 'ch3');
  assert.equal(musicCueFor('play', 2, 'x'), null, 'zones without a recorded theme keep the sequencer');
  assert.deepEqual(cueTracks('ch2'), { base: 'ch2_base', layer: 'ch2_layer' });
  assert.deepEqual(cueTracks('heart'), { base: 'heart' });
});

test('composed procedural music profiles exist cleanly for Title, Ending, Finale, Rest, Heart, Boss, and Zones 0..11', () => {
  // Zones 6 and 7 (La Centrale, Les Archives) borrow a grid under their own name; 8..11 are the composed biomes.
  const scenes = ['title', 'ending', 'finale', 'rest', 'heart', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
  const labels = new Set<string>();
  for (const s of scenes) {
    const prof = getSceneMusicProfile(s, false, false);
    assert.ok(prof.label.length > 0, `scene ${s} has label`);
    assert.ok(!labels.has(prof.label), `scene ${s} has unique theme label`);
    labels.add(prof.label);
    assert.ok(prof.padChords.length >= 4, `scene ${s} has multi-bar chord progression`);
    assert.equal(prof.arpOffsets.length, 16);
    assert.equal(prof.leadOffsets.length, 16);
    if (typeof s === 'number' && s >= 8) {
      assert.equal(prof.epic, true, `new zone ${s} should be marked epic`);
      const expectedBars = s === 9 ? 8 : 16;
      assert.equal(prof.padChords.length, expectedBars, `new zone ${s} should have a ${expectedBars}-bar progression`);
      assert.ok(prof.counterPhrases && prof.counterPhrases.length === expectedBars, `new zone ${s} should have ${expectedBars}-bar counter-melody`);
      assert.ok(prof.leadPhrases && prof.leadPhrases.length === expectedBars, `new zone ${s} should have ${expectedBars}-bar lead evolution`);
      if (s !== 9) {
        assert.ok(prof.kickBars && prof.kickBars.every((b) => b >= 4), `zone ${s} intro bars (0-3) should breathe without kick`);
        assert.ok(prof.snareBars && prof.snareBars.every((b) => b >= 4), `zone ${s} intro bars (0-3) should breathe without snare`);
        assert.ok(prof.hatBars && prof.hatBars.every((b) => b >= 4), `zone ${s} intro bars (0-3) should breathe without hats`);
        const maxLeadMidi = Math.max(
          ...prof.leadPhrases.flatMap((bar) => bar.filter((n): n is number => typeof n === 'number').map((n) => prof.midiRoot + n)),
        );
        assert.ok(maxLeadMidi <= 77, `zone ${s} lead ceiling (${maxLeadMidi}) stays warm (<= F5 / MIDI 77)`);
      }
    }
  }
  const boss = getSceneMusicProfile(0, true, false);
  const overdrive = getSceneMusicProfile(0, true, true);
  assert.notEqual(boss.label, overdrive.label);
  assert.ok(overdrive.stepMs < boss.stepMs);
});

test('sound patches: loudness balance, death calls, surfaces', () => {
  assert.ok(Math.abs(ENEMY_CALLS.pendulum.call[0].v - 0.05 * 2.2) < 1e-9, 'thin calls are boosted');
  assert.ok(Math.abs(ENEMY_CALLS.sentinel.call[0].v - 0.16 * 0.85) < 1e-9, 'deep calls are softened');
  assert.equal(ENEMY_CALLS.manta.call[0].v, 0.06, 'unlisted types keep their level');

  const death = enemyDeathCall('drone')!;
  assert.equal(death.length, ENEMY_CALLS.drone.call.length);
  for (const [i, v] of death.entries()) {
    const src = ENEMY_CALLS.drone.call[i];
    assert.ok(v.f1! < v.f0!, 'death calls fall in pitch');
    assert.ok(v.dur >= Math.max(0.25, src.dur * 2) - 1e-9);
  }
  assert.equal(enemyDeathCall('nope'), null);

  const sticky = footstepPatch('sticky');
  assert.ok(!sticky.patch.some((v) => v.w === 'noise'), 'soft surfaces have no click');
  const ice = footstepPatch('ice');
  assert.ok(ice.patch.some((v) => v.f0 === 2637), 'glassy surfaces ring');
  assert.equal(ice.pitch, 1.25);
  assert.equal(landPatch('water_ice').patch.length, 5);
  assert.equal(SFX.death.length, 6);
});

test('voices and dialogue cadence match the demo', () => {
  const perigee = getCutsceneVoiceProfile('perigee');
  assert.equal(perigee.baseHz, 220);
  assert.equal(perigee.wave, 'sine');
  assert.equal(getCutsceneVoiceProfile('echo').baseHz, 400);
  assert.equal(computeDialogueCharAudio(' ', 0, 'nova').pauseMs, 10);
  assert.equal(computeDialogueCharAudio(',', 0, 'nova').pauseMs, 70);
  assert.equal(computeDialogueCharAudio('.', 0, 'nova').pauseMs, 150);
  assert.equal(computeDialogueCharAudio('k', 0, 'nova').pauseMs, 14);
});

test('volume settings: voice volume default, effects up to 200 %', () => {
  const s = loadAudioSettings();
  assert.equal(s.voiceVolume, 0.5);
  assert.equal(clampSfxVolume(3), 2);
  assert.equal(clampSfxVolume(-1), 0);
});

test('audio frame: robots call when due, die with a falling call, drones hum', () => {
  const drone = { id: 'd1', kind: 'drone', x: 300, y: 0, alive: true, hackStunTimer: 0 };
  const sim = {
    player: { x: 0, y: 0 },
    enemies: [drone],
    worldTime: 0,
    hackedEnemyId: null,
  } as unknown as GameSimulation;
  const frames = new AudioFrameCollector();
  frames.camCX = 0;
  frames.halfW = 640;

  const first = frames.collect(sim);
  assert.equal(first.events.length, 0, 'first sight only schedules a call');
  assert.ok(first.droneHum && first.droneHum.level > 0 && first.droneHum.pan > 0, 'drone to the right hums on the right');
  assert.equal(first.sentinelHum, null);
  assert.equal(first.tension, 0);

  (sim as { worldTime: number }).worldTime = 10;
  const second = frames.collect(sim);
  assert.equal(second.events.length, 1);
  assert.equal(second.events[0].type, 'call');
  assert.equal(second.events[0].kind, 'drone');

  (sim as { worldTime: number }).worldTime = 10.2;
  assert.equal(frames.collect(sim).events.length, 0, 'not due again yet');

  drone.alive = false;
  const third = frames.collect(sim);
  assert.equal(third.events.length, 1);
  assert.equal(third.events[0].type, 'death');
  assert.equal(third.droneHum, null, 'dead drones are silent');

  drone.alive = true;
  drone.x = 5000;
  (sim as { worldTime: number }).worldTime = 30;
  assert.equal(frames.collect(sim).events.length, 0, 'out of range: no call');
});

test('sound palette: scene timbres, boss profile, Lydian shard scale, warmth curve, PRNG', () => {
  const scenes = ['title', 'ending', 'finale', 'rest', 'heart', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
  for (const s of scenes) {
    const timbre = getSceneTimbre(s, false);
    assert.ok(timbre.reverbSend >= 0 && timbre.reverbSend <= 0.9);
    assert.ok(timbre.warmth >= 0 && timbre.warmth <= 0.45);
    assert.ok(timbre.brightnessHz > 1000);
  }
  const boss = getSceneTimbre(0, true);
  assert.equal(boss.percussion, 'boss');
  assert.equal(boss.leadInstrument, 'bowedBrass');

  assert.equal(shardNoteHz(-5), SHARD_LYDIAN_SCALE_HZ[0]);
  assert.equal(shardNoteHz(99), SHARD_LYDIAN_SCALE_HZ[SHARD_LYDIAN_SCALE_HZ.length - 1]);
  assert.equal(shardNoteHz(3), 1661.22, 'Lydian #4 (G#6) shimmer');

  const curve = makeWarmthCurve(0.28, 256);
  assert.equal(curve.length, 256);
  assert.ok(Math.abs(curve[0] + 1) < 1e-5, 'curve starts at -1');
  assert.ok(Math.abs(curve[255] - 1) < 1e-5, 'curve ends at +1');
  for (let i = 1; i < curve.length; i++) {
    assert.ok(curve[i] >= curve[i - 1], 'warmth curve is monotonic');
  }

  const a = mulberry32(42);
  const b = mulberry32(42);
  assert.equal(a(), b());
  assert.equal(a(), b());
});

test('enemy studio: 21 robot personalities and DSP curves (bitcrush, wavefold, hard clip)', () => {
  const expectedKinds = Object.keys(ENEMY_CALLS);
  for (const kind of expectedKinds) {
    const meta = ENEMY_PERSONALITIES[kind];
    assert.ok(meta, `enemy ${kind} has personality metadata`);
    assert.ok(meta.archetype.length > 0);
    assert.ok(meta.signatureTools.length >= 2);
  }
  assert.ok(ENEMY_PERSONALITIES.boss, 'boss personality defined');
  assert.ok(Object.keys(ENEMY_PERSONALITIES).length >= 21);

  const crush = createBitcrushCurve(3, 512);
  assert.equal(crush.length, 512);
  assert.ok(crush[0] >= -1 && crush[511] <= 1);
  assert.ok(new Set(Array.from(crush)).size <= 20, 'bitcrush quantizes levels cleanly');

  const fold = createWavefoldCurve(2.4, 1.9, 512);
  assert.equal(fold.length, 512);
  assert.ok(fold.every((v) => v >= -1 && v <= 1), 'wavefolder bounded in [-1, 1]');

  const clip = createHardClipCurve(3.2, 512);
  assert.equal(clip.length, 512);
  assert.ok(clip[511] > clip[0], 'hard clip rises overall');

  const clipOdd = createHardClipCurve(1.0, 513);
  assert.ok(Math.abs(clipOdd[256]) < 1e-5, `hard clip at x=0 must have zero DC offset (got ${clipOdd[256]})`);
});

// ── The drawn looks (audio/looks/): each has its own music and its own effects ──

const DRAWN = ['theatre', 'affiche', 'encre'] as const;
const SCENES = ['title', 'ending', 'finale', 'rest', 'heart', 'boss', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

test('looks: every sound method of the engine has its version in the drawn looks', () => {
  // What is not a one-shot sound: settings, music, and the held sounds, which the engine turns over to the look itself. The knocks and the applause come from the house: the same everywhere.
  const other = /^(constructor|init|set.*|updateWorld|silenceWorld|previewStyle|currentStyle|play|playNamed|playMoment|dialogueTypeTick|makeLook|expectStyle|runLooks|stopHeld|start.*|load.*|persistVolumes|fadeOutVoices|apply.*|fileMusicGain|musicCeiling|mpGainTrim|canPlayDedup|midiHz|enemyBus|tone|fmTone|noise|noiseAt|sweptNoise|softTone|voiceTone|voiceNoise|kick|snare|hat|knock|applause|film)$/;
  const sounds = Object.getOwnPropertyNames(GravityAudioEngine.prototype).filter((n) => !other.test(n));
  assert.ok(sounds.length > 120);
  assert.deepEqual(sounds.filter((n) => !(n in MOMENTS)), [], 'a sound that would stay neon in every look');
  assert.deepEqual(MOMENT_NAMES.filter((n) => !sounds.includes(n)), [], 'an answer to a sound that does not exist');
});

test('looks: every effect exists in every look, is made of known matter, and no two looks share one', () => {
  for (const look of DRAWN) {
    for (const name of EFFECT_NAMES) {
      const hits = EFFECTS[look][name];
      assert.ok(hits?.length, `${look}.${name}`);
      for (const h of [...hits]) {
        assert.ok(MATTER[h.s], `${look}.${name}: ${h.s}`);
        assert.ok(h.v > 0 && h.v <= 1, `${look}.${name}: level`);
        assert.ok(!(h.hz || h.d) || MATTER[h.s].base, `${look}.${name}: ${h.s} has no pitch to change`);
      }
    }
    for (const h of [...SIGNATURES[look], ...TURN_SOUNDS[look][0], ...TURN_SOUNDS[look][1], ...PASSAGE_SOUNDS.fall.before, ...PASSAGE_SOUNDS.fall.after, ...PASSAGE_SOUNDS.tear.before, ...PASSAGE_SOUNDS.tear.after]) assert.ok(MATTER[h.s], h.s);
  }
  const matter = DRAWN.map((l) => new Set(EFFECT_NAMES.flatMap((n) => EFFECTS[l][n].map((h) => h.s))));
  for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) assert.deepEqual([...matter[a]].filter((s) => matter[b].has(s)), []);
});

test('looks: every place has its score in every look, long, in its scale, with the motif of Nova', () => {
  const titles = new Set<string>();
  for (const look of DRAWN)
    for (const scene of SCENES) {
      const piece = LOOK_MUSIC[look][scene];
      const where = `${look} ${scene} « ${piece?.title} »`;
      assert.ok(piece && !titles.has(piece.title), where);
      titles.add(piece.title);
      assert.ok(hasMotif(piece), `${where}: motif`);
      const score = compile(piece);
      assert.ok(score.length > 60, `${where}: a piece, not a loop (${score.length.toFixed(0)} s)`);
      const lastOf = new Map<string, number>();
      score.events.forEach((e, n) => {
        assert.ok(PLAYERS[e.i] && SEATS[look][e.i], `${where}: ${e.i}`);
        assert.equal(e.midi === null, PLAYERS[e.i].kind === 'hit', `${where}: ${e.i}`);
        if (e.midi === null) return;
        assert.ok(e.midi >= 24 && e.midi <= 100, `${where}: ${e.i} ${noteName(e.midi)}`);
        const pc = (((e.midi - piece.tonic) % 12) + 12) % 12;
        const chord = e.chord.notes.map((x) => (e.chord.root + x) % 12).concat(e.chord.bass % 12);
        // Steps towards the next chord are chromatic on purpose; any other foreign note must resolve by step.
        if (!MODES[piece.mode].includes(pc) && !chord.includes(pc) && e.at.kind !== 'step') {
          const next = score.events.slice(n + 1).find((o) => o.i === e.i && o.midi !== null && o.at.kind === e.at.kind);
          const before = lastOf.get(e.i);
          assert.ok(Math.min(Math.abs((next?.midi ?? 99) - e.midi), Math.abs((before ?? 99) - e.midi)) <= 2, `${where}: ${noteName(e.midi)} (${e.i}, ${e.at.section} ${e.at.bar}) is out of the scale and leads nowhere`);
        }
        lastOf.set(e.i, e.midi);
      });
    }
  assert.equal(titles.size, DRAWN.length * SCENES.length);
});

test('looks: levels were measured for every piece and every moment', () => {
  for (const look of DRAWN) for (const s of SCENES) assert.ok(LOOK_MUSIC[look][s].title in PIECE_LEVEL[look], `${look} ${LOOK_MUSIC[look][s].title}`);
  assert.deepEqual(MOMENT_NAMES.filter((n) => !TRIMS[n]), []);
});

test('looks: computed sounds are clean, never too loud, and in tune', () => {
  const sr = 22050;
  const clean = (x: Float32Array, what: string) => {
    let top = 0;
    let sum = 0;
    for (const v of x) {
      top = Math.max(top, Math.abs(v));
      sum += v;
    }
    assert.ok(top > 0.05 && top <= 1.001, `${what}: peak ${top}`);
    assert.ok(Math.abs(sum / x.length) < 0.01, `${what}: offset`);
  };
  for (const name of Object.keys(MATTER)) clean(computeSound(`matter:${name}`, sr, 0, 0, 0), name);
  for (const look of DRAWN) for (const l of Object.keys(LOOPS[look])) clean(computeSound(`loop:${look}.${l}`, sr, 0, 0, 0), l);
  for (const [name, p] of Object.entries(PLAYERS)) {
    const f = 220;
    const x = computeSound(`player:${name}`, sr, f, 1, 0);
    clean(x, name);
    if (p.kind === 'hit') continue;
    // Stronger at the note (or its octave) than a quarter tone beside it.
    const rate = sr * (p.rate ?? 1);
    const at = (hz: number) => {
      let re = 0;
      let im = 0;
      for (let i = Math.floor(rate * 0.08); i < Math.min(x.length, rate * 0.5); i++) {
        re += x[i] * Math.cos((2 * Math.PI * hz * i) / rate);
        im += x[i] * Math.sin((2 * Math.PI * hz * i) / rate);
      }
      return Math.hypot(re, im);
    };
    const q = 2 ** (1 / 24);
    assert.ok([f, 2 * f].some((h) => at(h) > 2 * Math.max(at(h * q), at(h / q))), `${name} is out of tune`);
  }
});

test('looks: the sound of the passages falls on what the picture shows', () => {
  const cuts = PASSAGE_SOUNDS.fall.before.filter((h) => h.s === 'snapped').map((h) => h.at!);
  for (let i = 0; i < FLATS; i++) assert.ok(cuts.includes(stringsSnap(i)), `strings of flat ${i}`);
  assert.equal(PASSAGE_SOUNDS.tear.before.find((h) => h.s === 'tear')?.at, RIP.from);
});

test('looks: without an audio context, putting on a look and playing its sounds is silent and safe', () => {
  const e = new GravityAudioEngine();
  e.setStyle('encre');
  assert.equal(e.currentStyle, 'encre');
  e.jump();
  e.setThrusterHum(true);
  e.previewStyle('affiche');
  e.setStyle('neon', 'fall');
  assert.equal(e.currentStyle, 'neon');
});
