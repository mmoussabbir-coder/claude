import test from 'node:test';
import assert from 'node:assert/strict';
import { pickInDirection, type NavPoint } from './padMenu';

function box(left: number, top: number, right: number, bottom: number): NavPoint {
  return {
    left,
    top,
    right,
    bottom,
    x: (left + right) / 2,
    y: (top + bottom) / 2,
  };
}

// Exact geometry modeled after the Pause menu screenshot:
// full-width RESUME above 2-column RESTART + EDITOR, Options below,
// and Auto / Keyboard / Pad 1 row higher up.
const PAUSE_MENU: Record<string, NavPoint> = {
  controlsTab: box(680, 145, 760, 175),
  audioTab: box(764, 145, 860, 175),
  azerty: box(720, 250, 795, 280),
  qwerty: box(798, 250, 870, 280),
  auto: box(415, 345, 475, 380),
  keyboard: box(483, 345, 585, 380),
  pad1: box(593, 345, 675, 380),
  resume: box(400, 560, 865, 608),
  restart: box(400, 616, 628, 658),
  editor: box(636, 616, 865, 658),
  options: box(400, 670, 495, 695),
};

function nav(fromKey: keyof typeof PAUSE_MENU, dir: 'up' | 'down' | 'left' | 'right'): string | null {
  const from = PAUSE_MENU[fromKey];
  const others = Object.entries(PAUSE_MENU)
    .filter(([k]) => k !== fromKey)
    .map(([item, rect]) => ({ item, ...rect }));
  return pickInDirection(from, dir, others);
}

test('pause menu: Right from RESTART picks EDITOR, never jumps up to RESUME', () => {
  assert.equal(nav('restart', 'right'), 'editor');
  assert.equal(nav('editor', 'left'), 'restart');
});

test('pause menu: Up from RESTART, EDITOR, and Options never skips RESUME', () => {
  assert.equal(nav('restart', 'up'), 'resume');
  assert.equal(nav('editor', 'up'), 'resume');
  assert.equal(nav('options', 'up'), 'restart');
});

test('pause menu: Down from control chips lands on full-width RESUME', () => {
  assert.equal(nav('auto', 'down'), 'resume');
  assert.equal(nav('keyboard', 'down'), 'resume');
  assert.equal(nav('pad1', 'down'), 'resume');
});

test('pause menu: Up from RESUME goes to the row directly above instead of skipping', () => {
  const up = nav('resume', 'up');
  assert.ok(up === 'auto' || up === 'keyboard' || up === 'pad1', `expected control-mode row, got ${up}`);
});

test('pause menu: Down from RESUME enters the RESTART / EDITOR row', () => {
  const down = nav('resume', 'down');
  assert.ok(down === 'restart' || down === 'editor', `expected restart or editor, got ${down}`);
});

test('pause menu: Left/Right on full-width RESUME stays on RESUME', () => {
  assert.equal(nav('resume', 'left'), null);
  assert.equal(nav('resume', 'right'), null);
});
