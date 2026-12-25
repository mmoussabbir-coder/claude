// The few words on the screen before one plays.
export function createHint(lang: 'fr' | 'en') {
  const css = document.createElement('style');
  css.textContent = `@font-face{font-family:Jost;src:url(./jost.woff2) format('woff2');font-weight:100 900}
.hint{position:fixed;left:0;right:0;bottom:7vh;text-align:center;font:400 clamp(15px,1.5vw,21px)/1.7 Jost,system-ui,sans-serif;color:#e9d9c4;transition:opacity .7s;pointer-events:none;text-shadow:0 1px 14px #000}
.hint b{font-weight:500;color:#ffb070}.hint .keys{opacity:.82}`;
  const el = document.createElement('div');
  el.className = 'hint'; el.style.opacity = '0';
  el.innerHTML = lang === 'fr'
    ? '<b>Appuie sur une touche pour commencer</b><br><span class="keys">Flèches ou ZQSD : bouger &nbsp;·&nbsp; Espace : sauter &nbsp;·&nbsp; Maj ou X : chaud / froid</span>'
    : '<b>Press any key to begin</b><br><span class="keys">Arrows or WASD: move &nbsp;·&nbsp; Space: jump &nbsp;·&nbsp; Shift or X: hot / cold</span>';
  document.head.append(css); document.body.append(el);
  return { show(on: boolean) { el.style.opacity = on ? '1' : '0'; } };
}
