// The symbol drawn at the centre of a portal, one per channel (see portals.ts), so linked portals can
// be matched without relying on colour. Plain helper, not attached to the renderer.

import type { PortalSymbol } from '../portals';

/** Traces the symbol, centred on (0, 0), about r pixels from the centre to its tips. */
export function tracePortalSymbol(c: CanvasRenderingContext2D, symbol: PortalSymbol, r: number): void {
  c.beginPath();
  switch (symbol) {
    case 'circle':
      c.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      break;
    case 'diamond':
      c.moveTo(0, -r);
      c.lineTo(r * 0.78, 0);
      c.lineTo(0, r);
      c.lineTo(-r * 0.78, 0);
      c.closePath();
      break;
    case 'triangle':
      c.moveTo(0, -r);
      c.lineTo(r * 0.9, r * 0.62);
      c.lineTo(-r * 0.9, r * 0.62);
      c.closePath();
      break;
    case 'square':
      c.rect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
      break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? r : r * 0.45;
        if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath();
      break;
    case 'plus': {
      const w = r * 0.34;
      c.moveTo(-w, -r);
      c.lineTo(w, -r);
      c.lineTo(w, -w);
      c.lineTo(r, -w);
      c.lineTo(r, w);
      c.lineTo(w, w);
      c.lineTo(w, r);
      c.lineTo(-w, r);
      c.lineTo(-w, w);
      c.lineTo(-r, w);
      c.lineTo(-r, -w);
      c.lineTo(-w, -w);
      c.closePath();
      break;
    }
    case 'hexagon':
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (i * Math.PI) / 3;
        if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      break;
    case 'crescent':
      // Outer disc minus an offset disc, traced as one outline.
      c.arc(0, 0, r * 0.85, Math.PI * 0.32, Math.PI * 1.68, false);
      c.arc(r * 0.42, 0, r * 0.62, Math.PI * 1.25, Math.PI * 0.75, true);
      c.closePath();
      break;
  }
}

/** SVG path of the symbol in a 24×24 box (for the studio's channel buttons). */
export function portalSymbolSvgPath(symbol: PortalSymbol): string {
  switch (symbol) {
    case 'circle':
      return 'M12 5.5a6.5 6.5 0 1 0 0.001 0Z';
    case 'diamond':
      return 'M12 3.5 18.5 12 12 20.5 5.5 12Z';
    case 'triangle':
      return 'M12 4 20 18H4Z';
    case 'square':
      return 'M6 6H18V18H6Z';
    case 'star':
      return 'M12 3.5 14.3 9.3 20.5 9.6 15.6 13.4 17.3 19.5 12 16 6.7 19.5 8.4 13.4 3.5 9.6 9.7 9.3Z';
    case 'plus':
      return 'M9.5 4H14.5V9.5H20V14.5H14.5V20H9.5V14.5H4V9.5H9.5Z';
    case 'hexagon':
      return 'M12 3.8 19.1 7.9V16.1L12 20.2 4.9 16.1V7.9Z';
    case 'crescent':
      return 'M15.5 5.3A7.2 7.2 0 1 0 15.5 18.7 5.6 5.6 0 1 1 15.5 5.3Z';
  }
}
