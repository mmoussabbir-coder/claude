// The trial page of the two faces: one room, three looks, nothing else of the game. The idea is judged here before
// any room of the campaign is touched. Built alone with `vite build --mode essai`.

import '../fonts.css';
import './trial.css';
import { audioEngine } from '../game/audio';
import { mergeControlInputs, pollBrowserGamepad, resolveKeyboardAction, rumbleForHaptics } from '../game/controls';
import { GravityRenderer } from '../game/renderer';
import { setTwoFaces, twoFaces } from '../game/renderer/faces';
import { GameSimulation, type InputState } from '../game/simulation';
import type { RenderPipelineFlags } from '../game/types';
import { setViewScale, viewScaleFor } from '../game/viewScale';
import { faceRoom } from './faceRoom';

const LOOKS = [
  { id: 'theatre', label: 'Théâtre' },
  { id: 'affiche', label: 'Affiche' },
  { id: 'encre', label: 'Encre' },
] as const;
type Look = (typeof LOOKS)[number]['id'];

const canvas = document.getElementById('play') as HTMLCanvasElement;
const bar = document.getElementById('bar') as HTMLDivElement;
const card = document.getElementById('card') as HTMLDivElement;
const ctx = canvas.getContext('2d', { alpha: false })!;
const flags = { parallax: true, autoTile: true, lightmap: true, emissive: true, foreground: true, grayscale: false, screenShake: true } as RenderPipelineFlags;
const held: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false };
const renderer = new GravityRenderer();

let look: Look = 'theatre';
let playing = false;
let muted = false;
let buttons: boolean[] = [];
let sim = enter();
let wonAt = 0;

function enter(): GameSimulation {
  const s = new GameSimulation(faceRoom('theatre'), audioEngine);
  // Turn over as often as wanted: the point here is to look at it. In the game it still takes a crystal.
  s.assist.infiniteFlip = true;
  return s;
}

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const scale = viewScaleFor(window.innerHeight);
  setViewScale(scale);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  sim.camera.w = window.innerWidth / scale;
  sim.camera.h = window.innerHeight / scale;
}

function wear(next: Look): void {
  look = next;
  renderer.wear(next);
  audioEngine.setStyle(next);
  drawBar();
}

function setFaces(on: boolean): void {
  setTwoFaces(on);
  drawBar();
}

function setMuted(on: boolean): void {
  muted = on;
  audioEngine.setMuted(on);
  drawBar();
}

function drawBar(): void {
  bar.replaceChildren();
  const button = (key: string, label: string, on: boolean, act: () => void): void => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(on));
    const k = document.createElement('kbd');
    k.textContent = key;
    b.append(k, label);
    b.addEventListener('click', () => {
      act();
      (document.activeElement as HTMLElement | null)?.blur();
    });
    bar.append(b);
  };
  const gap = (): void => {
    const s = document.createElement('span');
    s.className = 'gap';
    bar.append(s);
  };
  LOOKS.forEach((l, i) => button(String(i + 1), l.label, look === l.id, () => wear(l.id)));
  gap();
  button('4', twoFaces() ? 'Deux faces : oui' : 'Deux faces : non', twoFaces(), () => setFaces(!twoFaces()));
  button('M', muted ? 'Son : non' : 'Son : oui', !muted, () => setMuted(!muted));
}

function start(): void {
  if (playing) return;
  playing = true;
  card.hidden = true;
  bar.hidden = false;
  audioEngine.init();
}

card.innerHTML = `<div class="in">
  <h1>Le monde à deux faces</h1>
  <p>Retourne la gravité : l’image se retourne aussi. Les murs et les dangers restent à la même place, seul le décor change.</p>
  <dl>
    <dt>F</dt><dd>retourner la gravité, autant que tu veux</dd>
    <dt>Q D ou ← →</dt><dd>marcher</dd>
    <dt>Espace</dt><dd>sauter</dd>
    <dt>Maj</dt><dd>ruée</dd>
    <dt>1, 2, 3</dt><dd>changer de style : théâtre, affiche, encre</dd>
  </dl>
  <button type="button" class="go">Jouer</button>
</div>`;
card.querySelector('.go')!.addEventListener('click', start);

window.addEventListener('resize', resize);
window.addEventListener('blur', () => Object.assign(held, { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false }));
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!playing) {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      start();
    }
    return;
  }
  const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  if (n >= 0 && !e.repeat) {
    if (n < 3) wear(LOOKS[n].id);
    else setFaces(!twoFaces());
    return;
  }
  const act = resolveKeyboardAction(e.code, e.key, 'azerty');
  if (!act) return;
  if (e.code !== 'Tab') e.preventDefault();
  if (act === 'left' || act === 'right' || act === 'up' || act === 'down') held[act] = true;
  if (e.repeat) return;
  if (act === 'jump') {
    held.jumpHeld = true;
    sim.triggerJump(held);
  } else if (act === 'dash') {
    held.dashHeld = true;
    sim.triggerDash(held);
  } else if (act === 'flip') sim.triggerFlip();
  else if (act === 'respawn') sim.smartRespawn();
  else if (act === 'mute') setMuted(!muted);
});
window.addEventListener('keyup', (e) => {
  const act = resolveKeyboardAction(e.code, e.key, 'azerty');
  if (act === 'left' || act === 'right' || act === 'up' || act === 'down') held[act] = false;
  else if (act === 'jump') held.jumpHeld = false;
  else if (act === 'dash') held.dashHeld = false;
});

let last = performance.now();
let moved = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  const pad = pollBrowserGamepad(buttons, 'precision');
  buttons = pad.nextButtons;
  if (!playing && pad.edges.confirm) start();
  else if (playing) {
    const input = mergeControlInputs(held, pad.held);
    if (pad.edges.jump) sim.triggerJump(input);
    if (pad.edges.dash) sim.triggerDash(input);
    if (pad.edges.flip) sim.triggerFlip();
    if (pad.edges.respawn) sim.smartRespawn();
    sim.step(dt, input, false);
    if (sim.haptics.length) {
      if (pad.connectedName) rumbleForHaptics(sim.haptics);
      sim.haptics.length = 0;
    }
    if (sim.outcome !== 'none') {
      wonAt ||= now;
      if (now - wonAt > 1400) {
        wonAt = 0;
        sim = enter();
        resize();
        sim.snapCamera();
      }
    }
    if (Math.abs(sim.player.vx) > 40 || !sim.player.grounded) moved = now;
    audioEngine.setMusicIntensity(now - moved < 2500 ? 1 : 0.3);
  }
  audioEngine.setOtherFace(twoFaces() && sim.player.gravDir < 0, !playing || !!sim.celesteRespawn);
  renderer.grappleKey = 'C';
  renderer.renderSimulation(ctx, sim, sim.camera.w, sim.camera.h, flags);
  audioEngine.updateWorld(dt, sim.level.zone, playing ? renderer.collectAudioFrame(sim) : null, playing);
}

if (import.meta.env.DEV) Object.assign(window, { __essai: { get sim() { return sim; }, wear, start } });
setTwoFaces(true);
resize();
sim.snapCamera();
wear('theatre');
requestAnimationFrame(frame);
