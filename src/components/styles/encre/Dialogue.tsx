// Cutscene dialogue visuals (ported from the Windows demo): speaker portraits, the bottom dialogue
// box, the world-anchored speech bubble and the text effects of each speaker.

import { NOVA_HEAD } from '../../../game/renderer/encre/nova';
import React, { useEffect, useState } from 'react';
import { isFolk } from '../../../game/renderer/folk';
import { FolkPortrait } from '../../cutscene/FolkPortrait';
import { t, type I18nKey } from '../../../game/i18n';
import { isWordless, randomGlyph, scrambleTail } from '../../cutscene/text';
import type { CutsceneMood, Feeling, CutsceneSpeakerId } from '../../../game/types';

interface SpeakerStyle {
  color: string;
  /** Small label after the name ("transmission", "recording"…), or none. */
  tag: I18nKey | null;
  /** Which side of the dialogue box the portrait sits on. */
  side: 'left' | 'right' | 'center';
}

// Ink for everybody. Only the Heart speaks in red: the red pen that strikes the drafts out is hers.
const PEN = 'var(--gp-ink)';
const RED_PEN = '#b81c13';
const SPEAKER_STYLE: Record<CutsceneSpeakerId, SpeakerStyle> = {
  ai: { color: RED_PEN, tag: 'cs.tag.ai', side: 'left' },
  perigee: { color: PEN, tag: 'cs.tag.perigee', side: 'right' },
  system: { color: PEN, tag: 'cs.tag.system', side: 'center' },
  echo: { color: PEN, tag: 'cs.tag.echo', side: 'left' },
  nova: { color: PEN, tag: null, side: 'right' },
  sentinel: { color: PEN, tag: null, side: 'right' },
  anselme: { color: PEN, tag: 'cs.tag.anselme', side: 'left' },
  miette: { color: PEN, tag: 'cs.tag.miette', side: 'left' },
  pelagie: { color: PEN, tag: null, side: 'right' },
  falot: { color: PEN, tag: null, side: 'right' },
  colleur: { color: RED_PEN, tag: null, side: 'right' },
  suzanne: { color: PEN, tag: null, side: 'right' },
};

const SignPortrait: React.FC<{ speaker: CutsceneSpeakerId; mood?: CutsceneMood; isTalking?: boolean; size?: string }> = ({
  speaker,
  mood = 'calm',
  isTalking = false,
  size = 'w-14 h-14',
}) => {
  const cls = `${size} shrink-0 ${isTalking ? 'animate-gp-portrait-talk' : ''}`;
  // Her head, enlarged to the frame.
  const at = 'translate(1 5) scale(1.26)';
  const eyes = (fill: string, wide = mood === 'alert') => (
    <g fill={fill}>
      <ellipse cx="37" cy="38.5" rx="2.6" ry={wide ? 5.6 : 4.4} />
      <ellipse cx="46.4" cy="38.5" rx="2.6" ry={wide ? 5.6 : 4.4} />
    </g>
  );
  if (speaker === 'nova')
    return (
      <svg viewBox="0 0 56 56" className={cls}>
        <path d={NOVA_HEAD} transform={at} fill={PEN} />
        <g transform={at}>
          <ellipse cx="31.5" cy="25" rx="9.6" ry="8.2" fill="#fffdf3" />
          <path d="M19 24 20 14 32 12 41 17 42 23 38 19.5 34 18.6 31 21.6 27.5 19.2 23.5 25Z" fill={PEN} />
        </g>
        {eyes(PEN)}
      </svg>
    );
  if (speaker === 'echo')
    // An earlier draft: only the contour is left, and the stroke that ended it.
    return (
      <svg viewBox="0 0 56 56" className={cls}>
        <path d={NOVA_HEAD} transform={at} fill="none" stroke={PEN} strokeWidth="2.1" strokeLinejoin="round" />
        {eyes(PEN, false)}
        <path d="M4 50C18 40 36 22 53 9L52 14C38 26 20 44 6 53Z" fill={RED_PEN} />
      </svg>
    );
  if (speaker === 'perigee')
    // A head torn in two, the halves badly put back together.
    return (
      <svg viewBox="0 0 56 56" className={cls}>
        <defs>
          <clipPath id="gp-torn-a"><path d="M-9-9H27L23 9 28 17 22 25 27 45H-9Z" /></clipPath>
          <clipPath id="gp-torn-b"><path d="M60-9H27L23 9 28 17 22 25 27 45H60Z" /></clipPath>
        </defs>
        <g transform="translate(-2 1) scale(1.26)" clipPath="url(#gp-torn-a)"><path d={NOVA_HEAD} fill={PEN} /></g>
        <g transform="translate(3 9) scale(1.2)">
          <path d={NOVA_HEAD} fill="none" stroke={PEN} strokeWidth="2.1" strokeLinejoin="round" clipPath="url(#gp-torn-b)" />
          <path d="M27-1 23 9 28 17 22 25 25 36" fill="none" stroke={PEN} strokeWidth="1.6" />
          <circle cx="35" cy="24" r="2.4" fill={PEN} />
        </g>
      </svg>
    );
  if (speaker === 'sentinel')
    return (
      <svg viewBox="0 0 56 56" className={cls}>
        <path d="M28 2 34 16 47 8 43 22 55 27 43 33 49 47 34 41 29 55 22 41 8 48 13 33 1 28 13 22 8 9 22 15Z" fill={PEN} />
        <circle cx="28" cy="28" r="6" fill={RED_PEN} />
      </svg>
    );
  if (speaker === 'system')
    return (
      <svg viewBox="0 0 56 56" className={cls}>
        <path d="M6 8 51 6 50 50 5 51Z" fill={PEN} />
        <path d="M27 14 31 14 30.4 34 26.4 34ZM26 39 30.6 39 30.4 43.6 26 43.4Z" fill="#fffdf3" />
      </svg>
    );
  // The Heart: the red pen going round and round the same place.
  return (
    <svg viewBox="0 0 56 56" className={cls} fill="none" stroke={RED_PEN} strokeLinecap="round">
      <path d="M44 14C32 2 9 9 7 27 5 46 25 55 39 47 53 38 51 18 36 13 21 9 11 21 14 33 17 44 32 45 38 36 43 28 36 20 28 21 21 22 20 31 26 33" strokeWidth={mood === 'alert' ? 5.4 : 3.8} />
    </svg>
  );
};

/** The people of the theatre show their face; the others their sign. */
const SpeakerPortrait: React.FC<React.ComponentProps<typeof SignPortrait> & { feel?: Feeling }> = ({ feel, ...props }) =>
  isFolk(props.speaker) ? <FolkPortrait who={props.speaker} look="encre" talking={props.isTalking} feel={feel} className={props.size ?? 'w-14 h-14'} /> : <SignPortrait {...props} />;

/** "█" in a line: a glyph that keeps changing, with a chromatic split. */
const GlitchGlyph: React.FC = () => {
  const [glyph, setGlyph] = useState('▓');
  useEffect(() => {
    const id = window.setInterval(() => setGlyph(randomGlyph()), 90);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span
      className="inline-block animate-gp-glitch-jitter font-mono-tabular"
      style={{ color: RED_PEN }}
      aria-hidden
    >
      {glyph}
    </span>
  );
};

function withGlitchGlyphs(text: string): React.ReactNode {
  if (!text.includes('█')) return text;
  return text.split('█').flatMap((part, i) => (i === 0 ? [part] : [<GlitchGlyph key={i} />, part]));
}

/** Per-speaker text treatment. */
function speakerTextStyle(speaker: CutsceneSpeakerId): React.CSSProperties {
  if (speaker === 'echo') return { fontFamily: "'La Belle Aurore', cursive", fontSize: '1.4em', lineHeight: 1.15 };
  return {};
}

interface DialogueStepLike {
  speaker: CutsceneSpeakerId;
  name: string;
  text: string;
  mood?: CutsceneMood;
  feel?: Feeling;
}

const DialogueText: React.FC<{ step: DialogueStepLike; typedLen: number; className?: string }> = ({ step, typedLen, className = '' }) => {
  const typing = typedLen < step.text.length;
  const style = SPEAKER_STYLE[step.speaker];
  if (isWordless(step.text)) {
    // Silence or hesitation: three bouncing dots in the speaker's colour.
    return (
      <p className={`flex items-center gap-1.5 h-6 ${className}`} aria-label={step.text}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="w-2 h-2 rounded-full animate-bounce" style={{ background: style.color, animationDelay: `${i * 0.15}s` }} />
        ))}
      </p>
    );
  }
  const shown = step.speaker === 'perigee' ? scrambleTail(step.text, typedLen, typing) : step.text.slice(0, typedLen);
  const size = step.speaker === 'system' ? 'text-[18px]' : 'text-[19px]';
  return (
    <p className={`leading-relaxed ${size} text-ui-ink ${className}`} style={speakerTextStyle(step.speaker)}>
      {withGlitchGlyphs(shown)}
      {typing && <span className="inline-block w-2 h-4 ml-0.5 align-middle animate-pulse" style={{ background: style.color }} />}
    </p>
  );
};

const NameLine: React.FC<{ step: DialogueStepLike; compact?: boolean; reverse?: boolean }> = ({ step, compact = false, reverse = false }) => {
  const style = SPEAKER_STYLE[step.speaker];
  if (compact) {
    return (
      <div className="flex flex-col leading-tight">
        <span className="font-display text-sm font-bold tracking-wide" style={{ color: style.color }}>
          {step.name}
        </span>
        {style.tag && <span className="text-[9px] font-mono-tabular uppercase tracking-[0.2em] opacity-75">{t(style.tag)}</span>}
      </div>
    );
  }
  return (
    <div className={`flex items-baseline gap-2 mb-1 ${reverse ? 'flex-row-reverse' : ''}`}>
      <span className="font-display text-lg md:text-xl font-bold tracking-wide" style={{ color: style.color }}>
        {step.name}
      </span>
      {style.tag && <span className="text-[10px] font-mono-tabular uppercase tracking-[0.2em] opacity-75">{t(style.tag)}</span>}
    </div>
  );
};

/** Bottom dialogue box: large portrait on the speaker's side, a little voice meter, name and line. */
export const DialogueBox: React.FC<{ step: DialogueStepLike; typedLen: number }> = ({ step, typedLen }) => {
  const style = SPEAKER_STYLE[step.speaker];
  const typing = typedLen < step.text.length;
  const right = style.side === 'right';
  return (
    <div
      className={`gp-slip w-full max-w-3xl flex items-stretch gap-4 p-3.5 rounded-xl animate-gp-card-in ${right ? 'flex-row-reverse text-right' : ''}`}
      style={{ background: 'var(--gp-sheet)', border: '4px solid var(--gp-ink)' }}
    >
      <div className="relative shrink-0">
        <SpeakerPortrait speaker={step.speaker} mood={step.mood} feel={step.feel} isTalking={typing} size="w-24 h-24" />
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <NameLine step={step} reverse={right} />
        <DialogueText step={step} typedLen={typedLen} />
      </div>
    </div>
  );
};

/**
 * Speech bubble above a speaker in the scene. The overlay moves it every frame (left/top and the
 * --tail-x variable, so the tail keeps pointing at the speaker when the bubble is pushed on screen).
 */
export const SpeechBubble = React.forwardRef<HTMLDivElement, { step: DialogueStepLike; typedLen: number }>(({ step, typedLen }, ref) => {
  const style = SPEAKER_STYLE[step.speaker];
  const typing = typedLen < step.text.length;
  return (
    <div
      ref={ref}
      className="fixed z-20 pointer-events-none max-w-[min(420px,86vw)] w-max"
      style={{ left: -9999, top: -9999, transform: 'translate(-50%, -100%)', opacity: 0 }}
    >
      <div
        className="gp-slip relative px-4 py-3 rounded-2xl animate-gp-card-in"
        style={{ background: 'var(--gp-sheet)', border: '4px solid var(--gp-ink)' }}
      >
        <div className="flex items-center gap-2.5 mb-1">
          <SpeakerPortrait speaker={step.speaker} mood={step.mood} feel={step.feel} isTalking={typing} size="w-9 h-9" />
          <NameLine step={step} compact />
        </div>
        <DialogueText step={step} typedLen={typedLen} />
        <span
          className="absolute -bottom-[12px] w-5 h-5 rotate-45 "
          style={{ left: 'calc(var(--tail-x, 50%) - 8px)', background: 'var(--gp-sheet)', borderRight: '4px solid var(--gp-ink)', borderBottom: '4px solid var(--gp-ink)' }}
        />
      </div>
    </div>
  );
});
SpeechBubble.displayName = 'SpeechBubble';
