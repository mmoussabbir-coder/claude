// Audio data and logic ported from the Windows demo (no AudioContext needed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { clampSfxVolume, computeDialogueCharAudio, getCutsceneVoiceProfile, getSceneMusicProfile, loadAudioSettings } from './audio';
import { cueTracks, musicCueFor } from './audio/musicCues';
import { ENEMY_CALLS, enemyDeathCall, footstepPatch, landPatch, SFX } from './audio/sfxPatches';
import { AudioFrameCollector } from './audio/audioFrame';
import { getSceneTimbre, makeWarmthCurve, mulberry32, shardNoteHz, SHARD_LYDIAN_SCALE_HZ } from './audio/soundPalette';
import { createBitcrushCurve, createHardClipCurve, createWavefoldCurve, ENEMY_PERSONALITIES } from './audio/enemyStudio';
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
