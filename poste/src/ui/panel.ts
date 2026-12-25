// Words, written by hand on the same paper. No boxes, no frames.
export interface Settings { lang: 'fr' | 'en'; music: number; effects: number; shake: boolean; calm: boolean }
const T = {
  fr: { go: 'Continuer', start: 'Commencer', again: 'Recommencer du début', sure: 'Tout effacer ? Appuie encore une fois', settings: 'Réglages', back: 'Retour', resume: 'Reprendre', title: 'Revenir au titre', retry: 'Repartir de la boîte', music: 'Musique', effects: 'Bruitages', shake: 'Secousses', calm: 'Image plus calme', lang: 'Langue', on: 'oui', off: 'non', full: 'Plein écran', name: 'Français', keys: 'Bouger : flèches ou ZQSD   ·   Sauter : Espace   ·   Plonger : Maj, X ou J', pad: 'Bouger : stick   ·   Sauter : A   ·   Plonger : X ou RT', end: 'Fin de l’essai', endMore: 'La suite de la tournée arrive.', letters: 'Lettres retrouvées', falls: 'Chutes', broken: 'Ce navigateur ne sait pas dessiner ce jeu. Essaie avec Chrome, Edge ou Firefox à jour.', load: 'On taille la craie…' },
  en: { go: 'Continue', start: 'Begin', again: 'Start over', sure: 'Erase everything? Press again', settings: 'Settings', back: 'Back', resume: 'Resume', title: 'Back to title', retry: 'Back to the box', music: 'Music', effects: 'Sounds', shake: 'Shaking', calm: 'Calmer picture', lang: 'Language', on: 'yes', off: 'no', full: 'Full screen', name: 'English', keys: 'Move: arrows or WASD   ·   Jump: Space   ·   Dive: Shift, X or J', pad: 'Move: stick   ·   Jump: A   ·   Dive: X or RT', end: 'End of the trial', endMore: 'The rest of the round is coming.', letters: 'Letters found', falls: 'Falls', broken: 'This browser can’t draw this game. Try an up-to-date Chrome, Edge or Firefox.', load: 'Sharpening the chalk…' },
} as const;
export type Word = keyof (typeof T)['fr'];
export interface Choice { say: () => string; value?: () => string; act?: () => void; side?: (d: 1 | -1) => void }

/** The tooth of the paper, for letters. */
function tooth(): string { const n = 220, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!, d = g.createImageData(n, n); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, a = Array.from({ length: 110 * 110 }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = a[(y >> 1) * 110 + (x >> 1)] * 0.7 + r() * 0.3; d.data[(y * n + x) * 4 + 3] = v > 0.80 ? 70 : v > 0.66 ? 175 : 255; } g.putImageData(d, 0, 0); return c.toDataURL(); }

const CSS = (m: string) => `@font-face{font-family:Titre;src:url(./title.woff2) format('woff2');font-display:block}@font-face{font-family:Main;src:url(./hand.woff2) format('woff2');font-display:block}
#ui{position:fixed;inset:0;font:400 clamp(17px,1.72vw,30px)/1.35 Main,'Comic Sans MS',sans-serif;color:#f7f1e2;pointer-events:none;user-select:none;-webkit-user-select:none}
#ui .chalk{-webkit-mask-image:url(${m});mask-image:url(${m})}
#ui h1{position:absolute;left:7.5vw;top:15vh;margin:0;font:400 clamp(52px,9.6vw,190px)/.80 Titre,serif;color:#fff6e2;letter-spacing:.005em;opacity:0;transition:opacity .9s;transform:rotate(-2.2deg);transform-origin:left}
#ui h1 b{font-weight:400;display:block;margin-left:.62em;color:#ff4a3a}#ui.titled h1{opacity:1}
#ui .menu{position:absolute;left:8.6vw;bottom:15vh;display:flex;flex-direction:column;align-items:flex-start;opacity:0;transition:opacity .3s}
#ui .menu.mid{left:0;right:0;bottom:auto;top:50%;transform:translateY(-50%);align-items:center}
#ui .menu.open{opacity:1;pointer-events:auto}
#ui button{all:unset;box-sizing:border-box;cursor:pointer;padding:.13em .5em;font-size:1.28em;color:#c3cee0;position:relative;text-shadow:0 0 .3em #0c0d14,0 0 .7em #0c0d14,0 0 1.1em #0c0d14}
#ui button.at{color:#fff}#ui button.at::before{content:'';position:absolute;left:-.62em;top:.42em;width:.78em;height:.54em;background:#fff4dc;clip-path:polygon(0 0,50% 58%,100% 0,100% 100%,0 100%);transform:rotate(-7deg)}
#ui button.at::after{content:'';position:absolute;left:.4em;right:.4em;bottom:.02em;height:.1em;background:#ff4a3a;border-radius:50%;transform:rotate(-.6deg)}
#ui button i{font-style:normal;color:#ffcf6b;margin-left:.8em}
#ui .keys{position:absolute;left:0;right:0;bottom:4.2vh;text-align:center;font-size:.86em;color:#aebbd0;opacity:0;transition:opacity .4s}#ui .keys.open{opacity:1}
#ui .veil{position:absolute;inset:0;background:#0c0d14d8;opacity:0;transition:opacity .2s}#ui .veil.open{opacity:1}
#ui .say{position:absolute;left:10vw;right:10vw;top:11vh;text-align:center;font-size:1.22em;opacity:0;transition:opacity .5s;text-shadow:0 0 .5em #0c0d14,0 0 .2em #0c0d14,0 0 1.2em #0c0d14}
#ui .say kbd{font:inherit;color:#ffcf6b;border-bottom:.09em solid #ffcf6b}
#ui .place{position:absolute;left:4vw;bottom:5vh;font:400 1.5em/1 Titre,serif;opacity:0;transition:opacity .8s;text-shadow:0 0 .5em #0c0d14,0 0 .2em #0c0d14}
#ui .end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5em;text-align:center;opacity:0;transition:opacity 1.2s;pointer-events:none}#ui .end.open{opacity:1}#ui .end strong{font:400 clamp(38px,5.4vw,100px)/1 Titre,serif}#ui .end em{font-style:normal;color:#ffcf6b}
#ui.asking .say,#ui.asking .place{visibility:hidden}
#ui .load{position:absolute;left:0;right:0;top:47vh;text-align:center;transition:opacity .4s}
@media (prefers-reduced-motion:reduce){#ui *{transition-duration:.01s!important}}`;

export function createPanel(settings: Settings) {
  const style = document.createElement('style'); style.textContent = CSS(tooth()); document.head.append(style); const el = document.createElement('div'); el.id = 'ui';
  el.innerHTML = `<div class="veil"></div><h1 class="chalk">Poste<b>restante</b></h1><div class="place chalk"></div><div class="say" aria-live="polite"></div><div class="end chalk"></div><div class="menu" role="menu"></div><div class="keys"></div><div class="load"></div>`; document.body.append(el);
  const $ = (s: string) => el.querySelector(s) as HTMLElement, say = $('.say'), menu = $('.menu'), veil = $('.veil'), keys = $('.keys'), place = $('.place'), end = $('.end'), load = $('.load'); let list: Choice[] = [], at = 0, sayLeft = 0, placeLeft = 0, pad = false;
  const t = (w: Word) => T[settings.lang][w];
  function paint(): void { [...menu.children].forEach((b, i) => { b.className = `chalk${i === at ? ' at' : ''}`; b.textContent = list[i].say(); const v = list[i].value?.(); if (v) { const k = document.createElement('i'); k.textContent = v; b.append(k); } }); keys.textContent = t(pad ? 'pad' : 'keys'); }
  return {
    t, get open() { return list.length > 0; }, set pad(v: boolean) { if (v !== pad) { pad = v; if (list.length) paint(); } }, get pad() { return pad; },
    show(c: Choice[], o: { mid?: boolean; dark?: boolean; keys?: boolean } = {}): void { list = c; at = 0; el.classList.add('asking'); menu.replaceChildren(...c.map((q, i) => { const b = document.createElement('button'); b.setAttribute('role', 'menuitem'); b.onpointerenter = () => { at = i; paint(); }; b.onclick = () => { at = i; (q.act ?? (() => q.side?.(1)))(); if (list.length) paint(); }; return b; })); menu.className = `menu open${o.mid ? ' mid' : ''}`; veil.classList.toggle('open', !!o.dark); keys.classList.toggle('open', !!o.keys); paint(); },
    hide(): void { list = []; el.classList.remove('asking'); menu.classList.remove('open'); veil.classList.remove('open'); keys.classList.remove('open'); end.classList.remove('open'); },
    titled(v: boolean): void { el.classList.toggle('titled', v); },
    move(d: number): void { if (list.length) { at = (at + d + list.length) % list.length; paint(); } }, side(d: 1 | -1): void { list[at]?.side?.(d); if (list.length) paint(); }, press(): void { const c = list[at]; (c?.act ?? (() => c?.side?.(1)))(); if (list.length) paint(); }, repaint: paint,
    say(text: string, s: number): void { say.innerHTML = ''; for (const p of text.split(/(\[dive\])/)) if (p === '[dive]') { const k = document.createElement('kbd'); k.textContent = pad ? 'X' : settings.lang === 'fr' ? 'Maj' : 'Shift'; say.append(k); } else say.append(p); say.style.opacity = '1'; sayLeft = s; }, hush(): void { say.style.opacity = '0'; sayLeft = 0; },
    where(text: string): void { place.textContent = text; place.style.opacity = '1'; placeLeft = 2.6; },
    over(rows: string[]): void { el.classList.add('asking'); end.replaceChildren(...rows.map((r, i) => { const e = document.createElement(i ? (i > 1 ? 'em' : 'span') : 'strong'); e.textContent = r; return e; })); end.classList.add('open'); veil.classList.add('open'); },
    loading(text: string | null): void { load.textContent = text ?? load.textContent; load.style.opacity = text ? '1' : '0'; },
    step(dt: number): void { if (sayLeft > 0 && (sayLeft -= dt) <= 0) this.hush(); if (placeLeft > 0 && (placeLeft -= dt) <= 0) place.style.opacity = '0'; },
  };
}
