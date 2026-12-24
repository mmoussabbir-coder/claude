// First thing loaded by the painters' worker (paintWorker.ts): the brushes ask the page for their canvases, and there is
// no page there. These canvases stay in main memory: painting them costs nothing to the graphics card, which is busy
// with the game.

const scope = globalThis as unknown as { document?: unknown };
if (typeof document === 'undefined') {
  class Sheet extends OffscreenCanvas {
    constructor() {
      super(1, 1);
    }
    override getContext(kind: never): never {
      return super.getContext(kind, { willReadFrequently: true }) as never;
    }
  }
  scope.document = { createElement: () => new Sheet() };
}
export {};
