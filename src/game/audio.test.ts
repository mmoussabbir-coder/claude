// Audio data and logic ported from the Windows demo (no AudioContext needed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { clampSfxVolume, computeDialogueCharAudio, getCutsceneVoiceProfile, loadAudioSettings } from './audio';
import { cueTracks, musicCueFor } from './audio/musicCues';
import { ENEMY_CALLS, enemyDeathCall, footstepPatch, landPatch, SFX } from './audio/sfxPatches';
import { AudioFrameCollector } from './audio/audioFrame';
import type { GameSimulation } from './simulation';

test('music cues: menu, Heart, rest rooms, chapter themes, sequencer fallback', () => {
  assert.equal(musicCueFor('title', 3, 'pw_e8_coeur'), 'menu');
  assert.equal(musicCueFor('play', 3, 'pw_e8_coeur'), 'heart');
  assert.equal(musicCueFor('play', 1, 'pw_d11_repos'), 'rest');
  assert.equal(musicCueFor('play', 0, 'pw_c1_eveil'), 'ch1');
  assert.equal(musicCueFor('play', 1, null), 'ch2');
  assert.equal(musicCueFor('play', 3, 'pw_e1'), 'ch3');
  assert.equal(musicCueFor('play', 2, 'x'), null, 'zones without a recorded theme keep the sequencer');
  assert.deepEqual(cueTracks('ch2'), { base: 'ch2_base', layer: 'ch2_layer' });
  assert.deepEqual(cueTracks('heart'), { base: 'heart' });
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
