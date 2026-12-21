import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EditorPadCursor,
  computeAutoPan,
  cycleEditorTool,
  cycleHubTab,
  cyclePaletteIndex,
  editorPadHintLabels,
  evaluateEditorGamepadSnapshot,
  nextEditorZoom,
} from './editorGamepad';
import type { GamepadLike } from './controls';

function makePad(overrides?: Partial<GamepadLike> & { pressedIndices?: number[] }): GamepadLike {
  const buttons = Array.from({ length: 16 }, (_, i) => {
    const down = overrides?.pressedIndices?.includes(i) ?? false;
    return { pressed: down, value: down ? 1 : 0 };
  });
  return {
    id: overrides?.id ?? 'Xbox Wireless Controller',
    connected: overrides?.connected ?? true,
    axes: overrides?.axes ?? [0, 0, 0, 0],
    buttons,
  };
}

test('evaluateEditorGamepadSnapshot decodes buttons, rising edges, and stick deadzones cleanly', () => {
  const snap1 = evaluateEditorGamepadSnapshot(
    makePad({ axes: [0.05, -0.04, 0.8, 0], pressedIndices: [0, 4, 8] }),
    []
  );
  assert.equal(snap1.connected, true);
  assert.equal(snap1.family, 'xbox');
  assert.equal(snap1.lx, 0);
  assert.equal(snap1.ly, 0);
  assert.ok(snap1.rx > 0.5);
  assert.equal(snap1.paintHeld, true);
  assert.equal(snap1.paintEdge, true);
  assert.equal(snap1.prevItemEdge, true);
  assert.equal(snap1.toggleModeEdge, true);

  // Next frame holding same buttons -> held stays true, rising edges clear
  const snap2 = evaluateEditorGamepadSnapshot(
    makePad({ pressedIndices: [0, 4, 8] }),
    snap1.nextButtons
  );
  assert.equal(snap2.paintHeld, true);
  assert.equal(snap2.paintEdge, false);
  assert.equal(snap2.prevItemEdge, false);
  assert.equal(snap2.toggleModeEdge, false);
});

test('EditorPadCursor steps cleanly on D-pad with repeat delay and clamps on room bounds', () => {
  const cur = new EditorPadCursor();
  cur.syncCell(0, 0);

  const right = evaluateEditorGamepadSnapshot(makePad({ pressedIndices: [15] }), []);
  const s1 = cur.step(right, 0.016, 1000, 10, 8, 1);
  assert.equal(s1.col, 1);
  assert.equal(s1.moved, true);

  // Before repeat delay -> holds position
  const s2 = cur.step(right, 0.016, 1100, 10, 8, 1);
  assert.equal(s2.col, 1);
  assert.equal(s2.moved, false);

  // After repeat delay -> advances again
  const s3 = cur.step(right, 0.016, 1260, 10, 8, 1);
  assert.equal(s3.col, 2);
  assert.equal(s3.moved, true);

  // Clamping at left/top edges
  cur.syncCell(0, 0);
  const upLeft = evaluateEditorGamepadSnapshot(makePad({ pressedIndices: [12, 14] }), []);
  const s4 = cur.step(upLeft, 0.016, 2000, 10, 8, 1);
  assert.equal(s4.col, 0);
  assert.equal(s4.row, 0);
});

test('EditorPadCursor sweeps smoothly on Left Stick and pans camera on Right Stick', () => {
  const cur = new EditorPadCursor();
  cur.syncCell(2, 2);
  const stick = evaluateEditorGamepadSnapshot(makePad({ axes: [1, 0, -1, 0.5] }), []);
  const s = cur.step(stick, 0.1, 1000, 20, 12, 1);
  assert.ok(s.col >= 3);
  assert.ok(s.panDx < 0);
  assert.ok(s.panDy > 0);
});

test('auto-pan keeps cursor inside viewport margins without shifting when already centered', () => {
  const unchanged = computeAutoPan(5, 5, 64, 0, 0, 1000, 700, 1);
  assert.equal(unchanged.camX, 0);
  assert.equal(unchanged.camY, 0);

  const shifted = computeAutoPan(18, 5, 64, 0, 0, 1000, 700, 1);
  assert.ok(shifted.camX > 0);
});

test('tool cycle, hub tab cycle, palette wrap, zoom cycle, and family-aware labels work accurately', () => {
  assert.equal(cycleEditorTool('brush', 1), 'erase');
  assert.equal(cycleEditorTool('eyedropper', 1), 'brush');
  assert.equal(cycleHubTab('blocks', 1), 'tools');
  assert.equal(cycleHubTab('blocks', -1), 'settings');
  assert.equal(cyclePaletteIndex(0, 10, -1), 9);
  assert.equal(cyclePaletteIndex(9, 10, 1), 0);
  assert.equal(nextEditorZoom(0.7, 0.7), 0.95);
  assert.equal(nextEditorZoom(0.95, 0.7), 1.3);
  assert.equal(nextEditorZoom(1.3, 0.7), 0.7);

  const ps = editorPadHintLabels('playstation');
  assert.equal(ps.paint, '✕');
  assert.equal(ps.erase, '○');
  assert.equal(ps.palette, '△');
  assert.equal(ps.prevTool, 'L1');
  assert.equal(ps.hub, 'Share');

  const xb = editorPadHintLabels('xbox');
  assert.equal(xb.paint, 'A');
  assert.equal(xb.erase, 'B');
  assert.equal(xb.palette, 'Y');
  assert.equal(xb.prevTool, 'LB');
  assert.equal(xb.hub, 'View');
});
