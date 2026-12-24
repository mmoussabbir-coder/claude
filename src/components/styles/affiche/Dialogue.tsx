// Cutscene dialogue visuals (ported from the Windows demo): speaker portraits, the bottom dialogue
// box, the world-anchored speech bubble and the text effects of each speaker.

import React, { useEffect, useState } from 'react';
import { isFolk } from '../../../game/renderer/folk';
import { FolkPortrait } from '../../cutscene/FolkPortrait';
import { t, type I18nKey } from '../../../game/i18n';
import { isWordless, randomGlyph, scrambleTail } from '../../cutscene/text';
import type { CutsceneMood, Feeling, CutsceneSpeakerId } from '../../../game/types';

interface SpeakerStyle {
  /** The ink of the speaker's portrait plate and name. */
  color: string;
  /** Small label after the name ("transmission", "recording"…), or none. */
  tag: I18nKey | null;
  /** Which side of the dialogue box the portrait sits on. */
  side: 'left' | 'right' | 'center';
}

const SPEAKER_STYLE: Record<CutsceneSpeakerId, SpeakerStyle> = {
  ai: { color: '#0d3a37', tag: 'cs.tag.ai', side: 'left' },
  perigee: { color: '#8a2a6b', tag: 'cs.tag.perigee', side: 'right' },
  system: { color: '#15100f', tag: 'cs.tag.system', side: 'center' },
  echo: { color: '#8b8177', tag: 'cs.tag.echo', side: 'left' },
  nova: { color: '#1b35ff', tag: null, side: 'right' },
  sentinel: { color: '#ff3a1d', tag: null, side: 'right' },
  anselme: { color: '#15100f', tag: 'cs.tag.anselme', side: 'left' },
  miette: { color: '#0d3a37', tag: 'cs.tag.miette', side: 'left' },
  pelagie: { color: '#b3275a', tag: null, side: 'right' },
  falot: { color: '#c62a12', tag: null, side: 'right' },
  colleur: { color: '#15100f', tag: null, side: 'right' },
  suzanne: { color: '#1b35ff', tag: null, side: 'right' },
};

/** A face each, cut from the same parts as everything else: whoever speaks is a piece of the station. */
const FACES: Partial<Record<CutsceneSpeakerId, React.ReactNode>> = {
  // The first washer of the box, and its hole.
  nova: <path fillRule="evenodd" d="M23 4h10v7c10 2 17 10 18 21h-8a14 14 0 1 1-28 0H5C6 21 13 13 23 11zM20 32a10 10 0 0 0 20 0zm7 2.500a1.600 2.600 0 1 0 3.200 0 1.600 2.600 0 1 0-3.200 0zm6.500 0a1.600 2.600 0 1 0 3.200 0 1.600 2.600 0 1 0-3.200 0z" />,
  // An earlier copy: the same face, looking away.
  echo: <path fillRule="evenodd" d="M28 8a20 20 0 1 0 0 40 20 20 0 0 0 0-40zm-7 14a9 9 0 1 1 0 18 9 9 0 0 1 0-18z" />,
  // Helios: a flange, seven bolts and one eye.
  ai: (
    <path
      fillRule="evenodd"
      d="M28 5a23 23 0 1 0 0 46 23 23 0 0 0 0-46zm0 15a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM28 8.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM41.300 14.900a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM44.600 29.300a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM35.400 40.800a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM20.600 40.800a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM11.400 29.300a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM14.700 14.900a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"
    />
  ),
  // Perigee: one plate printed twice, out of register.
  perigee: (
    <>
      <path d="M30 6v40a20 20 0 0 1 0-40z" />
      <path d="M28 12v40a20 20 0 0 0 0-40z" fill="#f28ab0" />
    </>
  ),
  system: <path d="M22 8h12v26H22zM22 39h12v9H22z" />,
  sentinel: <path d="M6 10h44v10l-7 16-7-16-8 16-7-16-8 16-7-16z" />,
};

const SignPortrait: React.FC<{ speaker: CutsceneSpeakerId; mood?: CutsceneMood; isTalking?: boolean; size?: string }> = ({
  speaker,
  mood = 'calm',
  isTalking = false,
  size = 'w-14 h-14',
}) => (
  <svg
    viewBox="0 0 56 56"
    className={`${size} shrink-0 ${isTalking ? 'animate-gp-portrait-talk' : ''}`}
    style={{ background: mood === 'alert' ? '#ff3a1d' : SPEAKER_STYLE[speaker].color }}
    fill="#fffdf6"
    aria-hidden="true"
  >
    {FACES[speaker]}
  </svg>
);

/** The people of the theatre show their face; the others their sign. */
const SpeakerPortrait: React.FC<React.ComponentProps<typeof SignPortrait> & { feel?: Feeling }> = ({ feel, ...props }) =>
  isFolk(props.speaker) ? <FolkPortrait who={props.speaker} look="affiche" talking={props.isTalking} feel={feel} className={props.size ?? 'w-14 h-14'} /> : <SignPortrait {...props} />;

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
      style={{ color: '#8a2a6b' }}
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
  // Two impressions that do not meet.
  if (speaker === 'perigee') return { textShadow: '2px 1px 0 #f7b8cf' };
  if (speaker === 'echo') return { color: '#6b5f57' };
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
  const size = step.speaker === 'system' ? 'font-mono-tabular text-[13px] md:text-sm' : 'text-sm md:text-base';
  return (
    <p className={`leading-relaxed ${size} text-[#15100f] ${className}`} style={speakerTextStyle(step.speaker)}>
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
        <span className="font-display text-sm font-bold" style={{ color: style.color }}>
          {step.name}
        </span>
        {style.tag && <span className="text-[9px] font-mono-tabular uppercase text-[#6b5f57]">{t(style.tag)}</span>}
      </div>
    );
  }
  return (
    <div className={`flex items-baseline gap-2 mb-1 ${reverse ? 'flex-row-reverse' : ''}`}>
      <span className="font-display text-lg md:text-xl font-bold" style={{ color: style.color }}>
        {step.name}
      </span>
      {style.tag && <span className="text-[10px] font-mono-tabular uppercase text-[#6b5f57]">{t(style.tag)}</span>}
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
      className={`w-full max-w-3xl flex items-stretch gap-4 bg-[#fffdf6] animate-gp-card-in ${right ? 'flex-row-reverse text-right' : ''}`}
    >
      <div className="relative shrink-0">
        <SpeakerPortrait speaker={step.speaker} mood={step.mood} feel={step.feel} isTalking={typing} size="w-24 h-24" />
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center py-3 px-2">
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
  const typing = typedLen < step.text.length;
  return (
    <div
      ref={ref}
      className="fixed z-20 pointer-events-none max-w-[min(420px,86vw)] w-max"
      style={{ left: -9999, top: -9999, transform: 'translate(-50%, -100%)', opacity: 0 }}
    >
      <div
        className="relative px-4 py-3 bg-[#fffdf6] animate-gp-card-in"
      >
        <div className="flex items-center gap-2.5 mb-1">
          <SpeakerPortrait speaker={step.speaker} mood={step.mood} feel={step.feel} isTalking={typing} size="w-9 h-9" />
          <NameLine step={step} compact />
        </div>
        <DialogueText step={step} typedLen={typedLen} />
        <span
          className="absolute -bottom-[9px] w-4 h-4 rotate-45 bg-[#fffdf6]"
          style={{ left: 'calc(var(--tail-x, 50%) - 8px)' }}
        />
      </div>
    </div>
  );
});
SpeechBubble.displayName = 'SpeechBubble';
