// Words on the screen: the menu, the pause, the settings, and what Irène says. Plain letters, thin as the title's glass; no boxes.
import type { Settings } from '../core/types.ts';

const T = {
  fr: { go: 'Continuer', start: 'Commencer', again: 'Recommencer depuis le début', sure: 'Tout effacer et recommencer ? Appuie encore une fois', settings: 'Réglages', back: 'Retour', resume: 'Reprendre', title: 'Revenir au titre', music: 'Musique', effects: 'Bruitages', shake: 'Secousses', calm: 'Moins d’éclairs', lang: 'Langue', on: 'oui', off: 'non', full: 'Plein écran', name: 'Français', keys: 'Bouger : flèches ou ZQSD · Sauter : Espace · Chaud / froid : Maj ou X', skip: 'Garde une touche enfoncée pour passer', load: 'On rallume le four…', tobe: 'Fin du premier chapitre. La suite se passe à la cave.', broken: 'Ce navigateur ne sait pas dessiner ce jeu. Essaie avec Chrome, Edge ou Firefox à jour.' },
  en: { go: 'Continue', start: 'Begin', again: 'Start over', sure: 'Erase everything and start over? Press again', settings: 'Settings', back: 'Back', resume: 'Resume', title: 'Back to title', music: 'Music', effects: 'Sounds', shake: 'Shaking', calm: 'Fewer flashes', lang: 'Language', on: 'yes', off: 'no', full: 'Full screen', name: 'English', keys: 'Move: arrows or WASD · Jump: Space · Hot / cold: Shift or X', skip: 'Hold any key to skip', load: 'Lighting the furnace…', tobe: 'End of the first chapter. The rest is down in the cellar.', broken: 'This browser can’t draw this game. Try an up-to-date Chrome, Edge or Firefox.' },
} as const;
export type Word = keyof (typeof T)['fr'];

const CSS = `@font-face{font-family:Jost;src:url(./jost.woff2) format('woff2');font-weight:100 900;font-display:block}
#ui{position:fixed;inset:0;font:400 clamp(16px,1.55vw,23px)/1.5 Jost,system-ui,sans-serif;color:#eadccb;pointer-events:none;text-shadow:0 0 18px #000,0 1px 3px #000;-webkit-font-smoothing:antialiased;user-select:none}
#ui .say{position:absolute;left:8vw;right:8vw;bottom:9.5vh;text-align:center;font-size:1.28em;font-weight:400;opacity:0;transition:opacity .45s}
#ui .menu{position:absolute;left:0;right:0;bottom:9vh;display:flex;flex-direction:column;align-items:center;gap:.1em;opacity:0;transition:opacity .5s}
#ui .menu.mid{bottom:auto;top:50%;transform:translateY(-50%)}
#ui .menu.open{opacity:1;pointer-events:auto}
#ui button{all:unset;box-sizing:border-box;cursor:pointer;padding:.28em 1.4em;font-size:1.1em;color:#cdbfae;transition:color .18s,letter-spacing .25s;min-width:16em;text-align:center}
#ui button.at{color:#ffb878;letter-spacing:.03em}
#ui button i{font-style:normal;color:#ffb878;margin-left:.7em;font-variant-numeric:tabular-nums}
#ui .keys{margin-top:.9em;font-size:.82em;opacity:.72;text-align:center;padding:0 1em}
#ui .veil{position:absolute;inset:0;background:#07070bd0;opacity:0;transition:opacity .3s}#ui .veil.open{opacity:1}
#ui .ring{position:absolute;right:3vw;bottom:4.5vh;display:flex;gap:.7em;align-items:center;font-size:.85em;opacity:0;transition:opacity .3s}
#ui .ring svg{width:1.7em;height:1.7em;transform:rotate(-90deg)}#ui .load{position:absolute;left:0;right:0;bottom:12vh;text-align:center;transition:opacity .5s}
@media (prefers-reduced-motion:reduce){#ui *{transition-duration:.01s!important}}`;

export interface Choice { say: () => string; value?: () => string; act?: () => void; side?: (d: 1 | -1) => void }

export function createPanel(settings: Settings) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const el = document.createElement('div'); el.id = 'ui';
  el.innerHTML = `<div class="veil"></div><div class="say" aria-live="polite"></div><div class="menu" role="menu"></div><div class="ring"><span></span><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="#ffffff30" stroke-width="2"/><circle class="p" cx="10" cy="10" r="8" fill="none" stroke="#ffb878" stroke-width="2" stroke-dasharray="50.3" stroke-dashoffset="50.3" stroke-linecap="round"/></svg></div><div class="load"></div>`;
  document.body.append(el);
  const $ = <E extends Element>(s: string) => el.querySelector(s) as E;
  const say = $<HTMLElement>('.say'), menu = $<HTMLElement>('.menu'), veil = $<HTMLElement>('.veil'), ring = $<HTMLElement>('.ring'), arc = $<SVGCircleElement>('.p'), load = $<HTMLElement>('.load');
  let list: Choice[] = [], at = 0, sayUntil = 0, now = 0;
  const t = (w: Word) => T[settings.lang][w];

  function paint(): void {
    if (!list.length) return;
    [...menu.querySelectorAll('button')].forEach((b, i) => { b.className = i === at ? 'at' : ''; b.textContent = list[i].say(); const v = list[i].value?.(); if (v) { const k = document.createElement('i'); k.textContent = v; b.append(k); } });
    const keys = menu.querySelector('.keys'); if (keys) keys.textContent = t('keys');
  }
  return {
    t,
    get open() { return list.length > 0; },
    show(choices: Choice[], middle: boolean, dark: boolean, keys: boolean): void {
      list = choices; at = 0;
      menu.replaceChildren(...choices.map((c, i) => { const b = document.createElement('button'); b.setAttribute('role', 'menuitem'); b.onpointerenter = () => { at = i; paint(); }; b.onclick = () => { at = i; (c.act ?? (() => c.side?.(1)))(); paint(); }; return b; }));
      if (keys) { const k = document.createElement('div'); k.className = 'keys'; menu.append(k); }
      menu.className = `menu open${middle ? ' mid' : ''}`; veil.classList.toggle('open', dark); paint();
    },
    hide(): void { list = []; menu.classList.remove('open'); veil.classList.remove('open'); },
    move(d: number): void { if (list.length) { at = (at + d + list.length) % list.length; paint(); } },
    side(d: 1 | -1): void { list[at]?.side?.(d); paint(); },
    press(): void { const c = list[at]; (c?.act ?? (() => c?.side?.(1)))(); paint(); },
    repaint: paint,
    say(text: string, seconds: number): void { say.textContent = text; say.style.opacity = '1'; sayUntil = now + seconds; },
    hush(): void { say.style.opacity = '0'; sayUntil = 0; },
    skip(k: number): void { ring.style.opacity = k > 0.02 ? '1' : '0'; ring.firstElementChild!.textContent = t('skip'); arc.style.strokeDashoffset = String(50.3 * (1 - k)); },
    loading(text: string | null): void { load.textContent = text ?? load.textContent; load.style.opacity = text ? '1' : '0'; },
    step(dt: number): void { now += dt; if (sayUntil && now > sayUntil) this.hush(); },
  };
}
export type Panel = ReturnType<typeof createPanel>;
