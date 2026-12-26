// What the game finds out about the computer it runs on: how many images a second the screen shows, how many the game
// gives it, and whether the browser draws with the graphics card. Shown in the options, and copied with the freeze log.

/** The smallest lasting gap between two images is the beat of the screen: nothing can be shown faster than that. */
export class ScreenPace {
  private times: number[] = [];
  /** Milliseconds between two images of the screen; 60 a second until it is known better. */
  period = 1000 / 60;
  private known = false;
  note(ms: number): void {
    if (!(ms > 2) || ms > 100) return;
    this.times.push(ms);
    if (this.times.length < 60) return;
    const middle = this.times.sort((a, b) => a - b)[15];
    this.times = [];
    // Slower than 60: the game may be what is slow, not the screen.
    if (middle < this.period * 0.97 || (!this.known && middle < 18)) this.period = Math.max(1000 / 360, middle);
    this.known = true;
  }
  get hz(): number {
    return Math.round(1000 / this.period);
  }
}
export const screenPace = new ScreenPace();

export const machine = {
  /** Images a second in play, over the last second. */
  fps: 0,
  size: '',
  /** What lays the large pictures and what draws by hand (see glass.ts), and the time an image takes, in ms. */
  draws: '2D',
  ms: 0,
  /** Name of the graphics card as the browser gives it; null if it does not say. */
  card: undefined as string | null | undefined,
};

/** Names of what draws in the place of a graphics card. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;
export const drawsWithoutCard = (card: string | null | undefined): boolean => !!card && SOFTWARE.test(card);

/** "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)" → "NVIDIA GeForce RTX 3060" */
export function shortCard(name: string): string {
  const inner = /^ANGLE \((.*)\)$/.exec(name)?.[1];
  // What draws without a card says so somewhere in its name, not always at the same place.
  if (SOFTWARE.test(name)) return SOFTWARE.exec(name)![0];
  return (inner ? inner.split(', ')[1] ?? inner : name.split(', ')[0]).replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/\s+(Direct3D|OpenGL|Vulkan|vs_).*$/i, '').trim();
}

export function findCard(): string | null {
  if (machine.card !== undefined) return machine.card;
  try {
    // Asked for as the game asks for it (glass.ts): on a laptop with two cards, the browser may give the other one.
    const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }) ?? document.createElement('canvas').getContext('webgl', { powerPreference: 'high-performance' });
    // No card at all: a recent browser then says it cannot, rather than draw without.
    if (!gl) return (machine.card = 'software');
    const more = gl.getExtension('WEBGL_debug_renderer_info');
    machine.card = shortCard(String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')) || null;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    machine.card = null;
  }
  return machine.card;
}

export const machineText = (): string => `${findCard() ?? '?'}  ${machine.fps || '-'} / ${screenPace.hz} ips  ${machine.size}  ${machine.draws}  ${machine.ms.toFixed(1)} ms`;
