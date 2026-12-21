import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampGameSpeedPct,
  isAssistActive,
  sanitizeUserSettings,
} from './settings';
import {
  evaluateGamepadSnapshot,
  resolveKeyboardAction,
  type GamepadLike,
} from './controls';
import { loadAudioSettings } from './audio';

test('settings sanitization clamps game speed 50..100 in 5% steps and guards overrides', () => {
  assert.equal(clampGameSpeedPct(20), 50);
  assert.equal(clampGameSpeedPct(140), 100);
  assert.equal(clampGameSpeedPct(73), 75);

  const clean = sanitizeUserSettings({
    screenShake: false,
    speedrunTimer: 'chapter',
    assist: {
      enabled: true,
      gameSpeedPct: 42,
      infiniteDash: true,
      infiniteFlip: false,
      invincible: true,
    },
    keyOverrides: { jump: 'KeyK', dash: '' },
    padOverrides: { jump: 3, dash: 99, flip: -1 },
  });

  assert.equal(clean.screenShake, false);
  assert.equal(clean.speedrunTimer, 'chapter');
  assert.equal(clean.assist.gameSpeedPct, 50);
  assert.equal(clean.keyOverrides.jump, 'KeyK');
  assert.equal(clean.keyOverrides.dash, undefined);
  assert.equal(clean.padOverrides.jump, 3);
  assert.equal(clean.padOverrides.dash, undefined);
  assert.equal(clean.padOverrides.flip, undefined);

  assert.equal(isAssistActive(clean.assist), true);
  assert.equal(
    isAssistActive({
      enabled: true,
      gameSpeedPct: 100,
      infiniteDash: false,
      infiniteFlip: false,
      invincible: false,
    }),
    false
  );
  assert.equal(
    isAssistActive({
      enabled: false,
      gameSpeedPct: 60,
      infiniteDash: true,
      infiniteFlip: true,
      invincible: true,
    }),
    false
  );
});

test('resolveKeyboardAction honors custom bindings while keeping Escape fallback', () => {
  const overrides = { jump: 'KeyK', dash: 'KeyJ' };
  assert.equal(resolveKeyboardAction('KeyK', 'k', 'qwerty', overrides), 'jump');
  assert.equal(resolveKeyboardAction('Space', ' ', 'qwerty', overrides), null);
  assert.equal(resolveKeyboardAction('KeyJ', 'j', 'azerty', overrides), 'dash');
  assert.equal(resolveKeyboardAction('Escape', 'Escape', 'qwerty', { pause: 'KeyP' }), 'pause');
});

test('evaluateGamepadSnapshot honors custom padOverrides and reports justPressedIndices', () => {
  const mkBtn = (pressed: boolean) => ({ pressed, value: pressed ? 1 : 0 });
  const pad: GamepadLike = {
    connected: true,
    id: 'Xbox Wireless Controller',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, (_, i) => mkBtn(i === 3)),
  };
  const prev = Array.from({ length: 16 }, () => false);
  const res = evaluateGamepadSnapshot(pad, prev, 'precision', { dash: 3 });
  assert.equal(res.edges.dash, true);
  assert.equal(res.held.dashHeld, true);
  assert.deepEqual(res.justPressedIndices, [3]);
});

test('audio settings provide masterVolume default alongside music/sfx/voice', () => {
  const s = loadAudioSettings();
  assert.equal(s.masterVolume, 1.0);
  assert.equal(typeof s.musicVolume, 'number');
  assert.equal(typeof s.sfxVolume, 'number');
  assert.equal(typeof s.voiceVolume, 'number');
});
