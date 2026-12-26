// People on a stage: they speak in turn, hold a letter, walk, come and go. What they say is in story.ts.
import { HEIGHT, INKS, type Who } from '../cast/people.ts';
import { CHAPTERS } from '../rooms/index.ts';
import { STILL, type Input, type World } from '../sim/world.ts';
import type { Sound } from '../sound/index.ts';
import type { Panel } from '../ui/panel.ts';
import { BOSSES } from './bosses/index.ts';
import { count, lettersOf, mail } from './post.ts';
import { keep, type Save } from './save.ts';
import type { Actor, Glow, Show } from './show.ts';
import { casts, floorAt, HAND, HOME, near, NIGHT, porchOf, scenesIn, settle, type Line, type Scene } from './story.ts';

/** Words, or something that takes its time in silence. */
type Step = { lines: Line[] } | { start?: () => void; done: (t: number) => boolean };
interface Walk { x: number; y?: number; v: number; then?: Actor['does']; face?: 1 | -1; gone?: boolean }
export interface Around { show: Show; panel: Panel; sound: Sound; save: Save; world(): World; /** Where the picture is, and how near. */ eye(): { x: number; y: number; z: number }; /** Everything is said, and it was the end. */ end(): void }
const spoken = (id: string) => `scene-${id}`;

export function createStage({ show, panel, sound, save, world, eye, end }: Around) {
  let steps: Step[] = [], t = 0, at = -1, since = 0, handed = false, finale = false, away = false, dark = -1, leon: number | null = null, wide = 0, told: Who | null = null, forced: 'none' | 'some' | 'all' | null = null; const walks = new Map<Actor, Walk>(), input: Input = { ...STILL };
  const cast = show.cast, who = (w: Who): Actor | undefined => cast.list.find((a) => a.who === w), lines = (): Line[] => { const s = steps[0]; return s && 'lines' in s ? s.lines : []; }, wait = (s: number): Step => ({ done: (q) => q > s });
  /** The fight has its own drawing of whom one has fought. */ const boss = (w: Who): { x: number; y: number } | undefined => { const b = world().boss; return b && BOSSES[b.kind].who === w ? { x: b.x, y: world().me.y } : undefined; };
  const place = (w: Who): { x: number; y: number } => (w === 'leon' ? world().me : who(w) ?? boss(w) ?? world().me);
  const letters = () => ({ taken: [...new Set([...save.taken, ...world().taken])], given: save.given });
  const deliver = (c: number) => { for (const id of count(letters(), c).here) save.given.push(id); };
  function whole(s: Scene): Line[] { const last = s.last ?? []; if (s.gives === undefined) return [...s.lines, ...last]; if (s.gives === 'rest') return [...s.lines, ...(CHAPTERS.slice(0, 7).some((_, c) => count(letters(), c + 1).here.length) ? NIGHT : []), ...last]; return [...s.lines, ...HAND[s.gives][mail(letters(), s.gives)], ...last]; }

  function play(s: Scene): void {
    if (!cast.list.length) cast.list = casts(s, world()); steps = [{ lines: whole(s) }, { start: () => close(s), done: () => true }];
    // after a fight they may be far from each other: one of them comes nearer
    const a = cast.list[0], m = world().me; if (s.from === 'won' && a && Math.abs(a.x - m.x) > 3.6) { const d = a.x > m.x ? 1 : -1, n = near(world(), m.x + d * 2.9, 2.2), does = a.does; steps.unshift({ start: () => go(a, { x: n.x, v: a.who === 'barnabe' ? 2.8 : 4, then: does, face: -d as 1 | -1 }), done: (k) => !walks.has(a) || k > 7 }); }
    for (let q: Scene | undefined = s; (q = scenesIn(s.room).find((n) => typeof n.from === 'object' && n.from.after === q!.id)); ) { const n = q; steps.push(wait((n.from as { pause: number }).pause), { lines: whole(n) }, { start: () => close(n), done: () => true }); } begin();
  }
  function begin(): void { t = 0; at = -1; since = 0; handed = false; leon = null; panel.hush(); sound.scene(true); enter(); }
  /** Whatever a scene leaves behind it, heard to the end or not. */
  function close(s: Scene): void { if (save.heard.includes(spoken(s.id))) return; save.heard.push(spoken(s.id)); if (s.gives === 'rest') for (let c = 1; c < 8; c++) deliver(c); else if (s.gives) deliver(s.gives); if (s.exit) { const a = who(s.exit); if (a) go(a, { x: a.x + 18, v: 7, gone: true }); } keep(save); }
  function enter(): void { t = 0; at = -1; const s = steps[0]; if (!s) return; if ('lines' in s) { if (s.lines.length) say(); else shift(); } else { hush(); s.start?.(); } }
  function shift(): void { steps.shift(); enter(); }
  function hush(): void { panel.quiet(); cast.speaks = null; }
  function say(): void { at++; since = 0; const l = lines()[at]; if (!l) return shift(); cast.speaks = l.who; if (l.who !== 'leon') told = l.who; panel.speak(l[save.settings.lang], INKS[l.who]); cue(l); }
  function cue(l: Line): void {
    const a = who(l.who), to = l.to ? who(l.to) : cast.list.find((q) => q.who === (told ?? '')) ?? cast.list[0];
    if (l.then === 'show' || l.then === 'back') handed = true; else if (l.then) handed = false;
    if ((l.then === 'give' || l.then === 'read' || l.then === 'write' || l.then === 'take') && a) a.does = l.then === 'read' ? 'read' : l.then === 'write' ? 'write' : 'hold'; if (l.then === 'back' && who('margot')) who('margot')!.does = 'idle';
    if (l.then === 'post') { if (to) to.does = 'hold'; sound.play('letter'); } if (l.then === 'read' || l.then === 'take') sound.play('letter');
    if (l.then === 'train') { cast.train = 1; away = false; world().train = -14; sound.play('whistle'); } if (l.then === 'depart') { cast.train = 1; away = true; sound.play('whistle'); }
    if (l.then === 'match' && a) a.does = 'reach';
    // they look at whom they talk to
    if (l.to) { const o = place(l.to), m = place(l.who); if (a && Math.abs(o.x - m.x) > 0.3) a.face = o.x > m.x ? 1 : -1; const b = who(l.to); if (b && !walks.has(b) && Math.abs(o.x - m.x) > 0.3) b.face = m.x > o.x ? 1 : -1; if (l.who === 'leon') world().me.face = o.x > m.x ? 1 : -1; } else if (!finale || l.who !== 'anatole' || at) for (const q of [a, l.who === 'leon' ? to : undefined]) if (q && !walks.has(q) && Math.abs(world().me.x - q.x) > 0.3) q.face = world().me.x > q.x ? 1 : -1;
  }

  /* walking */
  function go(a: Actor, w: Walk): void { walks.set(a, w); a.does = 'walk'; }
  function walk(dt: number): void {
    for (const [a, w] of walks) { const d = w.x - a.x, m = Math.min(Math.abs(d), w.v * dt); if (Math.abs(d) > 0.05) a.face = d > 0 ? 1 : -1; a.x += Math.sign(d) * m; if (w.y !== undefined) a.y += (w.y - a.y) * Math.min(1, dt * 2.4); else { const f = floorAt(world(), a.x, a.y - 0.6); if (f !== null && Math.abs(f - a.y) < 3) a.y += (f - a.y) * Math.min(1, dt * 14); }
      if (Math.abs(w.x - a.x) < 0.02 && (w.y === undefined || Math.abs(w.y - a.y) < 0.08)) { walks.delete(a); a.does = w.then ?? 'idle'; if (w.face) a.face = w.face; if (w.gone) cast.list = cast.list.filter((q) => q !== a); } }
    const m = world().me; input.x = 0; if (leon !== null) { const d = leon - m.x; if (Math.abs(d) < 0.35) leon = null; else input.x = Math.sign(d); }
  }
  const still = (...w: Who[]): boolean => !w.some((q) => { const a = who(q); return a && walks.has(a); }) && leon === null;

  /* the last room */
  function home(): void {
    finale = true; const w = world(), p = porchOf(w), s = p.s, b = letters(), n = (c: number): 'some' | 'all' | null => (forced ? (forced === 'none' ? null : forced) : count(b, c).whole ? 'all' : count(b, c).given ? 'some' : null), edge = (u: number) => Math.max(1.2, Math.min(w.room.cols - 1.2, u)), f = Math.max(0.5, Math.min(1, ((s > 0 ? w.room.cols - p.x : p.x) - 3.3) / 16)), X = (d: number) => edge(p.x + s * (d < 3.6 ? d : 3.6 + (d - 3.6) * f)), off = s > 0 ? w.room.cols + 3 : -3;
    const lamp = who('lamp')!, come = (q: Who, d: number, o: Partial<Walk> = {}): Actor => { const a: Actor = { who: q, x: off, y: floorAt(w, X(d)) ?? p.y, face: -s as 1 | -1 }; { const h = p.x + s * (15.5 + 7 * wide); a.x = s > 0 ? Math.min(off, h) : Math.max(off, h); } cast.list.push(a); go(a, { x: X(d), v: 4.2, face: -s as 1 | -1, ...o }); return a; };
    steps = [{ lines: HOME.door }, { start: () => { lamp.does = 'lit'; sound.play('box'); wide = 0.25; }, done: (q) => { cast.lamps = Math.min(1, q * 1.6); if (q > 1.0) who('anatole')!.does = 'idle'; return q > 1.5; } }];
    const step = (enter_: () => void, l: Line[], ...q: Who[]) => { steps.push({ start: enter_, done: (k) => k > 0.3 && (still(...q) || k > 9) }, { lines: l }); };
    step(() => { leon = X(3.6); come('rousse', 1.6); }, HOME.rousse, 'rousse');
    // from here on, one looks at everybody
    let d = 6.1; const first = { on: false }; for (const [g, c, says] of HOME.guests) { const k = n(c); if (!k) continue; const D = d; step(() => { if (!first.on) { first.on = true; const r = who('rousse')!; go(r, { x: X(4.9), v: 2.4, face: -s as 1 | -1, then: 'hold' }); } wide = Math.max(wide, Math.min(1, D / 9)); if (g === 'hortense') { const roof = w.room.decor.find((q) => q.kind === 'H'); const a = come(g, 0, { x: roof ? roof.x + 0.1 : X(-2.3), y: roof ? p.y - 4.35 : p.y, v: 6.5, face: s }); a.x = p.x + s * 13; a.y = p.y - 7.5; } else come(g, D, { v: g === 'barnabe' ? 3.2 : 4.4 }); }, says[k], g, 'rousse'); if (g !== 'hortense') d += g === 'barnabe' ? 1.8 : g === 'aristide' ? 1.45 : 1.15; }
    const D = d + 0.2, park = p.x + s * (3.6 + (D + 1.9) * f), pl: Actor = { who: 'plough', x: park + s * 17, y: p.y, face: -s as 1 | -1, does: 'walk' }, back = -s as 1 | -1, kb = n(1), kg = n(4);
    steps.push({ start: () => { wide = 1; if (!first.on) go(who('rousse')!, { x: X(4.9), v: 2.4, face: back, then: 'hold' }); cast.list.unshift(pl); go(pl, { x: park, v: 4.6, face: back }); sound.play('horn'); }, done: (k) => still('plough') || k > 9 }, wait(0.5));
    const down = (q: Who, u: number, then?: Actor['does']) => { const a: Actor = { who: q, x: park - s * 2.2, y: p.y, face: back }; cast.list.push(a); go(a, { x: X(u), v: 2.4, face: back, then }); };
    step(() => { down('gaspard', D); if (kb) down('berthe', D + 1.25, kb === 'all' ? 'point' : 'idle'); }, [...(kb ? HOME.berthe[kb] : []), ...(kg ? HOME.gaspard[kg] : []), ...HOME.line], 'gaspard', 'berthe');
    // nobody says anything while she walks past them all
    const km = forced ?? mail(b, 8); steps.push(wait(0.7)); step(() => { down('margot', 1.5); walks.get(who('margot')!)!.v = 1.9; who('anatole')!.face = s; }, km === 'some' || km === 'all' ? HOME.margot[km] : count(b, 8).given ? HOME.margot[count(b, 8).whole ? 'all' : 'some'].slice(1) : [], 'margot'); steps.push(wait(0.9), { lines: HOME.end }, { start: () => { finish(); }, done: (k) => k > 5.2 }, { start: () => end(), done: () => true }); begin();
  }
  function finish(): void { deliver(8); if (!save.heard.includes(spoken('8-9'))) save.heard.push(spoken('8-9')); keep(save); if (dark < 0) dark = 0; }

  /** Skipped: things are at once as they would have been. */
  function skip(): void {
    hush(); if (finale) { const i = steps.length; for (let k = 0; k < i - 2; k++) { const s = steps[k]; if ('lines' in s) continue; if (k) s.start?.(); for (const [a, w] of walks) { a.x = w.x; if (w.y !== undefined) a.y = w.y; a.face = w.face ?? a.face; a.does = w.then ?? 'idle'; } walks.clear(); } if (leon !== null) { world().me.x = leon; leon = null; } who('lamp')!.does = 'lit'; for (const a of cast.list) if (a.who === 'anatole' || a.who === 'plough') a.does = 'idle'; cast.lamps = 1; wide = 1; steps = steps.slice(-2); return enter(); }
    for (const s of steps) if ('lines' in s) { if (s.lines.some((l) => l.then === 'depart') || (cast.train && !away)) { cast.train = 0; world().train = 999; } } else s.start?.(); const m = who('margot'); if (m && world().room.id === '4-6') m.does = 'idle'; steps = [];
  }

  return {
    /** A room has just been opened. */ load(): void { steps = []; walks.clear(); finale = false; away = false; dark = -1; leon = null; wide = 0; handed = false; told = null; settle(show, world(), save.heard); },
    get on(): boolean { return steps.length > 0; }, get words(): boolean { return lines().length > 0; }, get handed(): boolean { return handed; }, get finale(): boolean { return finale; }, input,
    /** Has someone here something to say? */
    ask(): boolean {
      const w = world(), m = w.me; if (!m.ground || !m.alive || steps.length) return false; if (w.room.id === '8-9') { if (finale || Math.abs(m.x - porchOf(w).x) > 2.9 || !who('anatole')) return false; home(); return true; }
      for (const s of scenesIn(w.room.id)) { if (save.heard.includes(spoken(s.id)) || (s.since && !save.heard.includes(spoken(s.since)))) continue;
        if (s.from === 'won') { if (!w.boss?.won || w.boss.t < 1.1) continue; } else if (s.from === 'start') { if (Math.abs(m.x - w.room.start.x) > 4 || Math.abs(m.vx) > 9) continue; } else if (typeof s.from === 'number') { if (m.x < s.from) continue; } else { const o = who(s.lines.find((l) => l.who !== 'leon')!.who); if (!save.heard.includes(spoken(s.from.after)) || !o || Math.abs(o.x - m.x) > 4) continue; }
        play(s); return true; }
      return false;
    },
    /** One more picture. True when this one was the last of the scene. */
    step(dt: number): boolean {
      walk(dt); t += dt; since += dt; const w = world(); if (dark >= 0) { dark += dt; cast.lamps = Math.max(0, 1 - Math.max(0, dark - 1.6) * 0.9); const l = who('lamp'); if (l && dark > 1.9) l.does = 'idle'; if (dark > 0.5 && dark < 2.6 && who('anatole') && finale) who('anatole')!.does = 'reach'; else if (dark >= 2.6 && who('anatole')?.does === 'reach') who('anatole')!.does = 'idle'; }
      if (cast.train === 1) { if (away) { w.train += Math.max(0.6, Math.min(13, (w.train - 15.2) * 0.9)) * dt; if (w.train > w.room.cols + 60) { cast.train = 0; away = false; } } else { const d = 15.5 - w.train; w.train += Math.min(d, Math.max(0.25, Math.min(11, d * 1.15)) * dt); if (d < 0.05) cast.train = 2; } }
      if (!steps.length) return false; const s = steps[0], l = lines()[at];
      if (l) { const p = place(l.who), near = cast.list.filter((a) => Math.abs(a.x - p.x) < 5.5 && HEIGHT[a.who] && Math.abs(a.y - p.y) < 3), tall = Math.min(p.y - HEIGHT[l.who], w.me.y - HEIGHT.leon, ...near.map((a) => a.y - HEIGHT[a.who]), ...(boss(told ?? 'leon') ? [w.me.y - HEIGHT[told!]] : [])), z = eye(), u = (innerHeight / 14.4) * z.z; if (panel.talk(innerWidth / 2 + (p.x - z.x) * u, innerHeight / 2 + (tall - z.y) * u, dt)) sound.write(l.who); }
      else if (!('lines' in s) && s.done(t)) shift(); if (steps.length && lines().length && leon === null && !lines()[at]?.to) { const o = place(told ?? cast.list.find((a) => HEIGHT[a.who])?.who ?? 'leon'); if (Math.abs(o.x - w.me.x) > 0.3) w.me.face = o.x > w.me.x ? 1 : -1; }
      if (steps.length) return false; hush(); handed = false; sound.scene(false); return true;
    },
    /** A key: the rest of the line, or the next one. */ press(): void { if (!lines().length) return; if (!panel.told) panel.tellAll(); else if (since > 0.25) say(); },
    /** False when there is nothing left to skip. */ skip(): void { skip(); if (!steps.length) { hush(); handed = false; sound.scene(false); } },
    /** Where the eye goes, and how near. */
    get focus(): { x: number; y: number; z: number } { const w = world(), o = place(told ?? cast.list.find((a) => HEIGHT[a.who])?.who ?? 'leon'); if (!finale) return { x: Math.abs(o.x - w.me.x) < 9 ? (o.x + w.me.x) / 2 : w.me.x, y: w.me.y - 2.55, z: 0.45 }; const p = porchOf(w); return { x: p.x + p.s * (1 + 7 * wide), y: p.y - 2.55, z: 0.5 * (1 - wide) }; },
    /** Lights that belong to people and not to the room. */
    get glows(): Glow[] { const g: Glow[] = []; for (const a of cast.list) if (a.who === 'lamp' && a.does === 'lit') g.push([a.x + 0.55 * a.face, a.y - 2.1, 4.2, [1, 0.62, 0.24], 0.34 * cast.lamps], [a.x + 0.55 * a.face, a.y - 2.1, 0.9, [1, 0.8, 0.45], 0.45 * cast.lamps]); else if (a.who === 'plough') g.push([a.x + a.face * 3.4, a.y - 1.9, 3.6, [1, 0.78, 0.42], 0.34]); else if (a.who === 'anatole' && a.does === 'reach' && dark < 0) g.push([a.x + 0.5 * a.face, a.y - 1.85, 1.7, [1, 0.7, 0.3], 0.55]); return g; },
    /** For looking: everybody at home has had what was theirs. */ everybody(k: 'none' | 'some' | 'all'): void { forced = k; save.taken = k === 'none' ? [] : lettersOf(8).slice(0, k === 'all' ? 99 : 1); },
  };
}
export type Director = ReturnType<typeof createStage>;
