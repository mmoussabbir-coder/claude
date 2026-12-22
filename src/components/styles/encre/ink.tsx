// The interface in the notebook's hand: brush swatches of ink, the page's own paper left in reserve for words.

import React from 'react';
import { getLang, t } from '../../../game/i18n';
import { NOVA_HEAD } from '../../../game/renderer/encre/nova';

/** One loaded brush stroke, stretched under its content. Ragged where the brush lands and leaves. */
const BRUSH = [
  'M4 9C60 3 180 6 320 3 460 1 700 5 990 2L996 22 985 34 998 52 990 70 997 88C820 97 560 92 380 97 240 99 90 93 8 96L14 80 2 62 12 45 0 28Z',
  'M10 5C200 1 420 7 640 3 800 1 900 4 984 6L998 26 988 44 1000 61 986 82 992 95C720 99 480 92 300 96 160 98 70 95 2 91L10 70 0 52 13 33 3 18Z',
];
export const Brush: React.FC<{ children: React.ReactNode; seed?: number; className?: string; style?: React.CSSProperties }> = ({ children, seed = 0, className = '', style }) => (
  <div className={`relative ${className}`} style={{ color: 'var(--gp-paper)', ...style }}>
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={BRUSH[seed % BRUSH.length]} fill="var(--gp-ink)" />
    </svg>
    <div className="relative">{children}</div>
  </div>
);

const Head: React.FC = () => (
  <svg viewBox="0 0 43 36" className="h-[33px] w-auto" aria-hidden="true">
    <path d={NOVA_HEAD} fill="currentColor" />
    <ellipse cx="27" cy="24" rx="2.4" ry="4.3" fill="var(--gp-ink)" />
    <ellipse cx="35.6" cy="24" rx="2.4" ry="4.3" fill="var(--gp-ink)" />
  </svg>
);

export const StarGlyph: React.FC<{ className?: string }> = ({ className = 'h-6 w-auto' }) => (
  <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
    <path d="M14 1 18.6 10.6 29 11.4 21.4 18.6 24 29 14.6 23.4 5.4 28.4 7.6 18 1 11 11 10.2Z" fill="currentColor" />
  </svg>
);

/**
 * Deaths are not a score: each one is a draft. The last one struck out, then the one being played.
 */
export const DraftCount: React.FC<{ deaths: number }> = ({ deaths }) => (
  <div className="flex items-end gap-2.5" aria-label={t('hud.deathsAria', { n: deaths })}>
    <Head />
    {deaths > 0 && (
      <span className="relative text-[19px] leading-none pb-[5px] opacity-75">
        {deaths}
        <svg className="absolute -left-1.5 -right-1.5 top-0 h-full" style={{ width: 'calc(100% + 12px)' }} viewBox="0 0 40 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M1 16 C12 13 26 8 39 2 L39 6 C27 11 13 16 2 19Z" fill="#e5392c" />
        </svg>
      </span>
    )}
    <span className="text-[30px] leading-none pb-0.5">n°&#8202;{deaths + 1}</span>
  </div>
);

const GLYPHS: Record<string, React.ReactNode> = {
  sound: <path d="M3 10.5 8 10 13 5 13.6 21 8 16.4 3.4 16ZM17 8.6C20 11 20 15.4 17.4 18.2M20.4 5.6C25 10 25 17 20.8 21.4" />,
  mute: <path d="M3 10.5 8 10 13 5 13.6 21 8 16.4 3.4 16ZM17.6 9.4 24 17M24 9 17.4 17.4" />,
  again: <path d="M20.6 7.6C15 2.6 5.6 6 5 13.4 4.6 21 14 25 20 19.6 21.6 18 22.4 16.4 22.6 14.6M21.4 2.4 21 8.4 15 8" />,
  pause: <path d="M9.4 4.6 9 21.6M17 4.4 17.4 21.4" />,
};
export const InkButton: React.FC<{ glyph: keyof typeof GLYPHS; label: string; title: string; onClick: () => void }> = ({ glyph, label, title, onClick }) => (
  <button
    type="button"
    tabIndex={-1}
    aria-label={label}
    title={title}
    onClick={(e) => {
      e.currentTarget.blur();
      onClick();
    }}
    className="w-10 h-10 flex items-center justify-center cursor-pointer hover:-rotate-6 hover:scale-110"
    style={{ color: 'inherit' }}
  >
    <svg viewBox="0 0 27 27" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={glyph === 'pause' ? 5 : 2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {GLYPHS[glyph]}
    </svg>
  </button>
);

/** What N-0 wrote at the head of each chapter, by the letter of its rooms (pw_c… is the first one). */
const HEADS: Record<string, { fr: string; en: string }> = {
  c: { fr: 'On tombe longtemps. J’ai compté.', en: 'It is a long way down. I counted.' },
  d: { fr: 'C’est ici qu’on nous dessine.', en: 'This is where they draw us.' },
  e: { fr: 'Ici tout tourne. Ne t’arrête pas avec.', en: 'Everything turns here. Do not stop when it does.' },
  f: { fr: 'Dehors. Personne ne m’avait dit que c’était beau.', en: 'Outside. Nobody told me it was beautiful.' },
  g: { fr: 'On y refond ce qui a déjà servi.', en: 'They melt down here what has already served.' },
  h: { fr: 'Plus bas, le haut ne veut plus rien dire.', en: 'Further down, up stops meaning anything.' },
  i: { fr: 'Le courant passe. Passe avec lui.', en: 'The current gets through. Go with it.' },
  j: { fr: 'Toutes les fiches portent le même nom.', en: 'Every card has the same name on it.' },
  k: { fr: 'Ils dorment. Marche doucement.', en: 'They are asleep. Walk softly.' },
  l: { fr: 'Du verre partout. On se voit tomber.', en: 'Glass everywhere. You can watch yourself fall.' },
  m: { fr: 'J’ai allumé des étoiles. Elles tiennent.', en: 'I lit some stars. They hold.' },
  n: { fr: 'J’ai dit que je resterais tenir la corde.', en: 'I said I would stay to hold the rope.' },
};

/** The end of a stroke where the brush runs dry: hairs of every length, all pulled the same way. */
const DRY = [3, 11, 29, 47, 61, 83, 97].map((seed) => {
  let n = seed * 7919;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  let d = 'M0 0 L930 1';
  for (let y = 1; y < 99; ) {
    const h = 1.2 + rnd() * 5;
    const x = 1000 - rnd() ** 2.4 * 250 - Math.abs(y - 50) * 0.5;
    const cut = x - 40 - rnd() * 190;
    d += ` L${(x - 14).toFixed(0)} ${y.toFixed(1)} L${x.toFixed(0)} ${(y + h * 0.5).toFixed(1)} L${(x - 20).toFixed(0)} ${(y + h * 0.9).toFixed(1)} L${cut.toFixed(0)} ${(y + h).toFixed(1)}`;
    y += h + rnd() * 1.6;
  }
  return `${d} L0 100Z`;
});

/** Lengths of the strokes that ink the left of the page, from top to bottom. */
const REACH = [66, 58, 71, 63, 75, 60, 52];

export const ChapterCard: React.FC<{ kicker?: string; title: string; subtitle?: string; roomId: string | null }> = ({ kicker, title, subtitle, roomId }) => {
  const head = roomId ? HEADS[/^pw_([a-z])/.exec(roomId)?.[1] ?? ''] : undefined;
  return (
    <div className="gp-chapter fixed inset-0 pointer-events-none overflow-hidden">
      {REACH.map((w, i) => (
        <svg
          key={i}
          className="gp-chapter-stroke"
          style={{ top: `${i * 14.3 - 2}%`, width: `${w}%`, animationDelay: `${i * 45}ms` }}
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={DRY[i % DRY.length]} fill="var(--gp-ink)" />
        </svg>
      ))}
      <div className="gp-chapter-words">
        {kicker && <div className="gp-chapter-kicker">{kicker.toLowerCase().replace(/^./, (c) => c.toUpperCase())}</div>}
        <h2>{title}</h2>
        {head ? <p className="gp-chapter-hand">{head[getLang()]}</p> : subtitle ? <p className="gp-chapter-kicker">{subtitle}</p> : null}
      </div>
    </div>
  );
};
