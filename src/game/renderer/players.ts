// Who is who when several people play. A player is told by three things that never depend on colour alone:
// a shape (by place: the first is a washer, the second a nut...), a number, and an ink of the look being worn.
// The colour picked in the lobby (`colorHex`, the only thing the network knows) names a family; each look has its own
// ink for it, chosen to stay apart from the others for colour-blind eyes and never to be the look's red, which kills.
// Everything that shows a player (canvas, HUD, lobby, map) asks here.

import type { GameStyle } from '../style';

/** The ten colours of the lobbies, as they are stored and sent. The names are what the looks make of them. */
export const PLAYER_COLOURS: ReadonlyArray<{ hex: string; label: string; fr: string }> = [
  { hex: '#ff4d5a', label: 'Red', fr: 'Grenat' },
  { hex: '#ff9429', label: 'Orange', fr: 'Orange' },
  { hex: '#ffe033', label: 'Yellow', fr: 'Jaune' },
  { hex: '#2ee56e', label: 'Green', fr: 'Vert' },
  { hex: '#22e6f0', label: 'Cyan', fr: 'Turquoise' },
  { hex: '#4f8cff', label: 'Blue', fr: 'Bleu' },
  { hex: '#b366ff', label: 'Purple', fr: 'Violet' },
  { hex: '#ff66c4', label: 'Pink', fr: 'Rose' },
  { hex: '#c48a5a', label: 'Brown', fr: 'Brun' },
  { hex: '#f8fafc', label: 'White', fr: 'Blanc' },
];

/** The same ten, in the inks of each look, in the same order. */
export const PLAYER_INKS: Record<GameStyle, readonly string[]> = {
  affiche: ['#84234d', '#ffa746', '#fee338', '#239b4f', '#59dbf7', '#1b35ff', '#5e12b1', '#f867a0', '#4a2502', '#ffffff'],
  theatre: ['#800055', '#d28936', '#f4b62c', '#177021', '#50c9e9', '#497fd5', '#7d2ea6', '#df458a', '#441c00', '#f3f1eb'],
  encre: ['#860f58', '#d67729', '#f1d579', '#1c7020', '#7ae2ff', '#2a75ec', '#4b1c99', '#e194bd', '#4c2103', '#fffdf3'],
  neon: PLAYER_COLOURS.map((c) => c.hex),
};

export interface PlayerMark {
  /** Place at the table, from 0: also which shape (head, lampshade, hair) the look gives her. */
  slot: number;
  /** What is written on her. */
  n: string;
  ink: string;
  /** What reads on that ink. */
  on: string;
  /** True for the inks too pale to stand on pale paper without a dark edge. */
  pale: boolean;
}
export type Cast = ReadonlyMap<number, PlayerMark>;

const channel = (css: string, i: number): number => {
  const v = parseInt(css.slice(i, i + 2), 16) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
/** Relative luminance, 0 to 1. */
export const lumOf = (css: string): number => 0.2126 * channel(css, 1) + 0.7152 * channel(css, 3) + 0.0722 * channel(css, 5);

function apart(a: string, b: string): number {
  let d = 0;
  for (const i of [1, 3, 5]) d += (Math.sqrt(channel(a, i)) - Math.sqrt(channel(b, i))) ** 2;
  return d;
}

const DARK = '#15100f';
const LIGHT = '#fffdf3';

/** The players of a game in one look. Two who picked the same colour get different inks: the second takes the nearest free one. */
export function castOf(look: GameStyle, players: ReadonlyArray<{ slot: number; colorHex: string }>): Cast {
  const inks = PLAYER_INKS[look];
  const list = [...players].sort((a, b) => a.slot - b.slot);
  const got = new Map<number, string>();
  if (look === 'neon') for (const p of list) got.set(p.slot, p.colorHex);
  else {
    const near = (hex: string) => PLAYER_COLOURS.map((c, i) => ({ i, d: apart(c.hex, hex) })).sort((a, b) => a.d - b.d).map((q) => q.i);
    const free = new Set(inks.keys());
    // Everybody whose own colour is free has it before anybody has to make do with another.
    for (const p of list) {
      const own = near(p.colorHex)[0];
      if (free.delete(own)) got.set(p.slot, inks[own]);
    }
    for (const p of list) {
      if (got.has(p.slot)) continue;
      const next = near(p.colorHex).find((i) => free.has(i)) ?? 0;
      free.delete(next);
      got.set(p.slot, inks[next]);
    }
  }
  return new Map(list.map(({ slot }) => {
    const ink = got.get(slot)!;
    const l = lumOf(ink);
    return [slot, { slot, n: String(slot + 1), ink, on: l > 0.26 ? DARK : LIGHT, pale: l > 0.34 }];
  }));
}

/** The hand each look writes its small notes in. */
export const noteFont = (look: GameStyle, px: number): string =>
  look === 'theatre' ? `${px + 5}px "League Gothic", sans-serif` : look === 'affiche' ? `700 ${px + 1}px B612, sans-serif` : look === 'encre' ? `${px + 5}px "Mansalva", cursive` : `bold ${px}px "JetBrains Mono", monospace`;

/* ------------------------------------------------------------- the frame being drawn */

/** The online room: its other players are drawn from the network, and the one at this screen is not always the first. */
export interface Roster {
  self: number;
  players: ReadonlyArray<{ slot: number; colorHex: string }>;
}

let cast: Cast | null = null;
let inksNow = new Set<string>();
let self = 0;
let key = '';

/** Called at the start of each frame. Alone, nobody needs a mark. */
export function setCast(look: GameStyle, players: ReadonlyArray<{ playerIndex: number; colorHex: string }>, roster: Roster | null): void {
  const online = players.length === 1 && roster && roster.players.length > 1 ? roster : null;
  self = online ? online.self : 0;
  const list = online ? online.players : players.length > 1 ? players.map((p) => ({ slot: p.playerIndex, colorHex: p.colorHex })) : [];
  const k = list.length ? `${look}${list.map((p) => p.slot + p.colorHex).join()}` : '';
  if (k === key) return;
  key = k;
  cast = list.length ? castOf(look, list) : null;
  inksNow = new Set(cast ? [...cast.values()].map((m) => m.ink) : []);
}

/** Players from the network are numbered from here in the drawings (see guestOf in company.ts). */
export const GUEST = 100;
/** The mark of a player, or null when she is alone. */
export const markOf = (p: { playerIndex: number }): PlayerMark | null => cast?.get(p.playerIndex >= GUEST ? p.playerIndex - GUEST : p.playerIndex + self) ?? null;
/** Her colour for the drawings shared by all the looks. */
export const tintOf = (p: { playerIndex: number; colorHex: string }): string => markOf(p)?.ink ?? p.colorHex;
/** True for a colour that already is somebody's: it must not be dyed into something else. */
export const isSomebodys = (css: string): boolean => !!cast && inksNow.has(css.slice(0, 7));
/** The mark of somebody playing elsewhere. */
export const markOfPeer = (peer: { slotIndex: number }): PlayerMark | null => cast?.get(peer.slotIndex) ?? null;
/** The one who fell: the closest to where it happened. */
export const fallenOf = <P extends { x: number; y: number }>(players: readonly P[], x: number, y: number): P =>
  players.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
/** Whose trail this is. */
export function markOfTrail(ai: { player?: number }): PlayerMark | null {
  return ai.player === undefined ? null : cast?.get(ai.player + self) ?? null;
}

/* ------------------------------------------------------------------ names above heads */

export interface Label {
  /** Where the head is. */
  x: number;
  y: number;
  /** Width of what is written. */
  w: number;
  /** Which way "above" is: -1 up, 1 down (she walks on the ceiling). */
  up: 1 | -1;
}

/**
 * Where to write above each head so that nothing covers anything: labels of heads close together are spread side by
 * side, in the order of the heads. Returns the x of each label and whether it had to move out of its head's way.
 */
export function spreadLabels(labels: readonly Label[], gap = 3, near = 34, from = -Infinity, to = Infinity): Array<{ x: number; crowded: boolean }> {
  const out = labels.map((l) => ({ x: l.x, crowded: false }));
  const left = new Set(labels.keys());
  while (left.size) {
    // A crowd: heads on about the same line, each closer to the next than what must be written over them.
    const group = [left.values().next().value as number];
    left.delete(group[0]);
    for (let g = 0; g < group.length; g++) {
      const a = labels[group[g]];
      for (const j of left) {
        const b = labels[j];
        if (a.up !== b.up || Math.abs(a.y - b.y) > near || Math.abs(a.x - b.x) > (a.w + b.w) / 2 + gap) continue;
        group.push(j);
        left.delete(j);
      }
    }
    if (group.length < 2) continue;
    group.sort((a, b) => labels[a].x - labels[b].x || a - b);
    const width = group.reduce((s, i) => s + labels[i].w + gap, -gap);
    let x = group.reduce((s, i) => s + labels[i].x, 0) / group.length - width / 2;
    // The whole line stays in view, whoever stands against the edge.
    x = Math.max(from, Math.min(to - width, x));
    for (const i of group) {
      out[i] = { x: x + labels[i].w / 2, crowded: true };
      x += labels[i].w + gap;
    }
  }
  return out;
}

/* ------------------------------------------------------------------ out of view */

export interface Beyond {
  /** Where to put the sign, and which way it points. */
  x: number;
  y: number;
  a: number;
}

/** For somebody outside the view (`w` by `h`, from its top left corner), the place on its edge nearest to her. */
export function beyondEdge(x: number, y: number, w: number, h: number, margin = 34, top = margin): Beyond | null {
  if (x > -14 && x < w + 14 && y > -20 && y < h + 20) return null;
  const ex = Math.max(margin, Math.min(w - margin, x));
  const ey = Math.max(top, Math.min(h - margin, y));
  return { x: ex, y: ey, a: Math.atan2(y - ey, x - ex) };
}
