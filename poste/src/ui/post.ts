// "Courrier": eight people on two shelves, each with the letters that are theirs. Envelopes found are paper, the others only an outline; a letter that has arrived is stamped.
import { PEOPLE } from '../cast/people.ts';
import { noise, oval, type Pt } from '../chalk/hand.ts';
import type { Chalk } from '../chalk/index.ts';
import { ink, Pen, WORDS } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { count, TO, type Bag, type Count } from '../play/post.ts';
import { INSIDE, NAMES } from '../play/story.ts';

/** The page is thought for this width, and shrinks on narrow screens. */
const WIDE = 25.6, CELL = 5.7, FEET = [-1.75, 3.15], STAMP = ink('#6f9fd8'), FAINT = ink('#51607a');
const cell = (i: number): Pt => [((i % 4) - 1.5) * CELL, FEET[Math.floor(i / 4)]];
const SAY = {
  fr: { title: 'Courrier', far: '…', none: (n: string) => `Rien pour ${n}, pour l’instant.`, bag: (k: number) => (k > 1 ? `${k} lettres dans le sac, à remettre.` : 'Une lettre dans le sac, à remettre.'), part: (k: number, m: number) => `${k > 1 ? `${k} lettres remises` : 'Une lettre remise'}. ${m > 1 ? `Il en manque ${m}` : 'Il en manque une'}.`, unknown: 'Quelqu’un, plus loin.', given: 'Lettres remises' },
  en: { title: 'The post', far: '…', none: (n: string) => `Nothing for ${n}, for now.`, bag: (k: number) => (k > 1 ? `${k} letters in the bag, to deliver.` : 'One letter in the bag, to deliver.'), part: (k: number, m: number) => `${k > 1 ? `${k} letters delivered` : 'One letter delivered'}. ${m > 1 ? `${m} are missing` : 'One is missing'}.`, unknown: 'Somebody, further on.', given: 'Letters delivered' },
};
const CSS = `#ui .post{position:absolute;left:50%;top:50%;width:0;height:0;opacity:0;transition:opacity .35s;visibility:hidden}#ui .post.open{opacity:1;visibility:visible;pointer-events:auto}
#ui .post h2{position:absolute;margin:0;left:-11.1em;top:-6.95em;font:400 1em/1 Titre,serif;font-size:1em;color:#fff6e2;white-space:nowrap;transform:rotate(-1.4deg);transform-origin:left}#ui .post h2 span{font-size:1.45em}
#ui .post button{position:absolute;margin:0;width:5.5em;height:4.6em;padding:0;margin-left:-2.75em;font-size:1em;text-shadow:none}#ui .post button.at::before,#ui .post button.at::after{content:none}
#ui .post button b{position:absolute;left:0;right:0;top:3.62em;font-weight:400;text-align:center;white-space:nowrap;line-height:1}#ui .post button b span{font-size:.56em}#ui .post button b i{font-size:.44em;margin-left:.7em;color:#9fb0c8}#ui .post button.whole b i{color:#ffcf6b}
#ui .post button.at b span{border-bottom:.09em solid #ff4a3a}
#ui .post p{position:absolute;margin:0;left:-10.6em;width:21.2em;top:4.78em;text-align:center;line-height:1}#ui .post p span{display:block;font-size:.58em;line-height:1.24;color:#f7f1e2;text-wrap:balance}
#ui .post small{position:absolute;right:-11.1em;top:-6.5em;white-space:nowrap;line-height:1;color:#9fb0c8;font-size:1em;cursor:pointer}#ui .post small span{font-size:.5em}`;

/** The same drawing, smaller, around the middle of the page: place, half length and weight are the first five numbers of a stroke. */
function shrink(p: Pen, k: number): void { if (k >= 1) return; for (let i = 0; i < p.np * 2; i++) p.points[i] *= k; for (let i = 0; i < p.ns; i++) for (let j = 0; j < 5; j++) p.strokes[i * WORDS + j] *= k; for (const o of p.ops) { o.x0 *= k; o.y0 *= k; o.x1 *= k; o.y1 *= k; } }

export function createPost(chalk: Chalk, bag: () => Bag & { open: number; settings: { lang: 'fr' | 'en' } }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style); const el = document.createElement('div'); el.className = 'post'; const pen = new Pen(); let at = 0, open = false, since = 0, counts: Count[] = [], back = () => {};
  const mine = () => document.getElementById('ui')!, scale = () => Math.min(1, chalk.wide / WIDE), known = (i: number) => i < bag().open || (counts[i]?.found ?? 0) > 0;
  const status = (i: number): string => { const l = bag().settings.lang, S = SAY[l], c = counts[i], name = NAMES[TO[i]]!; return !known(i) ? S.unknown : c.whole ? INSIDE[i + 1][l] : c.here.length ? S.bag(c.here.length) : c.given ? S.part(c.given, c.all - c.given) : S.none(name); };
  function paint(): void {
    const S = SAY[bag().settings.lang], sum = counts.reduce((n, c) => n + c.given, 0), all = counts.reduce((n, c) => n + c.all, 0), span = (t: string) => { const e = document.createElement('span'); e.textContent = t; return e; };
    const h = document.createElement('h2'), p = document.createElement('p'), sm = document.createElement('small'); h.className = 'chalk'; h.append(span(S.title)); p.append(span(status(at))); sm.append(span(`${S.given} : ${sum} / ${all}`)); sm.onclick = () => back();
    el.replaceChildren(h, ...TO.map((w, i) => { const b = document.createElement('button'), t = document.createElement('b'), [x, y] = cell(i); b.style.left = `${x}em`; b.style.top = `${y - 3.4}em`; b.className = `${i === at ? 'at' : ''}${counts[i].whole ? ' whole' : ''}`; t.append(span(known(i) ? NAMES[w]! : S.far)); if (known(i)) { const n = document.createElement('i'); n.textContent = `${counts[i].found} / ${counts[i].all}`; t.append(n); } b.append(t); b.onpointerenter = () => { if (at !== i) { at = i; mark(); } }; b.onclick = () => { at = i; mark(); }; return b; }), p, sm);
  }
  function mark(): void { [...el.querySelectorAll('button')].forEach((b, i) => b.classList.toggle('at', i === at)); el.querySelector('p span')!.textContent = status(at); }
  function envelope(x: number, y: number, k: 0 | 1 | 2, a: number, n: number): void {
    const P = (u: number, v: number): Pt => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)], box = [P(-0.29, -0.185), P(0.29, -0.185), P(0.29, 0.185), P(-0.29, 0.185)];
    if (!k) { for (let i = 0; i < 4; i++) { const [p, q] = [box[i], box[(i + 1) % 4]]; for (const f of [0.08, 0.42, 0.76]) pen.seg(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[0] + (q[0] - p[0]) * (f + 0.18), p[1] + (q[1] - p[1]) * (f + 0.18), 0.03, FAINT, 0.85, n + i); } pen.lift(); return; }
    pen.shape(box, { fill: C.paper, much: 1.2, rub: 0.72, step: 0.05, edge: C.white, edgeWidth: 0.03, halo: 0.03, seed: n + 1 }); pen.line([P(-0.28, -0.17), P(0, 0.05), P(0.28, -0.17)], 0.028, C.wood, 0.8, n); pen.lift();
    if (k === 1) pen.shape(oval(...P(0, 0.05), 0.06, 0.055, 0, 9), { fill: C.red, much: 1, rub: 1, step: 0.03, edge: C.redEdge, edgeWidth: 0.012 }); else { const c = oval(...P(0.12, -0.03), 0.105, 0.105, 0, 14); pen.line([...c, c[0]], 0.028, STAMP, 0.95, n); for (const v of [-0.06, 0.0, 0.06]) pen.line([P(-0.24, v - 0.01), P(-0.13, v + 0.012), P(-0.02, v - 0.01)], 0.022, STAMP, 0.95, n + v * 9); pen.lift(); }
  }
  function draw(t: number): void {
    const b = Math.floor(t * 8), k = scale(); chalk.begin({ x: 0, y: 0 }); pen.clear();
    // two planks, no uprights
    for (const y of FEET) { const l: Pt[] = [], u: Pt[] = []; for (let i = 0; i <= 24; i++) { const x = -11.5 + (i * 23) / 24; l.push([x, y + 0.02 + 0.02 * noise(i, y)]); u.unshift([x, y + 0.2 + 0.02 * noise(i, y + 5)]); } pen.shape([...l, ...u], { fill: C.wood, much: 0.9, rub: 0.35, step: 0.07, dir: () => 0, edge: C.woodEdge, edgeWidth: 0.045, seed: 3 }); }
    TO.forEach((w, i) => {
      const [x, y] = cell(i), c = counts[i], q = known(i), on = i === at; if (q) PEOPLE[w]?.(pen, { x: x - 1.2, y, face: 1, t: t + i * 1.7, boil: b, talk: false, does: c.whole ? (w === 'hortense' ? 'hold' : 'read') : c.given ? 'hold' : 'idle' });
      const cols = c.all > 9 ? 4 : 3, W = cols === 4 ? 0.62 : 0.72; if (q) for (let n = 0; n < c.all; n++) { const kind = n < c.given ? 2 : n < c.found ? 1 : 0, r = Math.floor(n / cols), lift = on ? 0.03 * Math.sin(t * 3 + n) : 0; envelope(x + 0.72 + (n % cols) * W + 0.04 * noise(n, i), y - 0.24 - r * 0.45 - lift, kind, 0.09 * noise(n * 3, i + 1), n + i * 20); }
      else { const v = 0.05 * Math.sin(t * 1.3 + i); for (const d of [-0.5, 0, 0.5]) pen.stroke(x + d, y - 0.55 + v * (d + 1), d, 0.03, 0.13, FAINT, 0.9); pen.lift(); }
    });
    shrink(pen, k); chalk.now(pen, 1, b, 0.012); const [x, y] = cell(at); chalk.glow(x * k, (y - 1.5) * k, 3.6 * k, [1, 0.72, 0.36], 0.22 + 0.02 * noise(t * 4, 1)); chalk.end({ fade: Math.min(1, since * 4), under: 0, flash: 0 });
  }
  function fit(): void { el.style.fontSize = `${((innerHeight / 14.4) * scale()).toFixed(2)}px`; }
  return {
    get open() { return open; }, show(leave: () => void): void { back = leave; open = true; since = 0; counts = TO.map((_, i) => count(bag(), i + 1)); if (!el.parentNode) mine().append(el); if (!known(at)) at = 0; fit(); paint(); el.classList.add('open'); }, hide(): void { open = false; el.classList.remove('open'); },
    move(dx: number, dy: number): void { at = dy ? (at + 4) % 8 : Math.floor(at / 4) * 4 + (((at % 4) + dx + 4) % 4); mark(); },
    step(dt: number): void { since += dt; fit(); }, draw,
  };
}
