// Cutscene dialogue visuals (ported from the Windows demo): speaker portraits, the bottom dialogue
// box, the world-anchored speech bubble and the text effects of each speaker.

import React, { useEffect, useState } from 'react';
import { isFolk } from '../../../game/renderer/folk';
import { FolkPortrait } from '../../cutscene/FolkPortrait';
import { t, type I18nKey } from '../../../game/i18n';
import { isWordless, randomGlyph, scrambleTail } from '../../cutscene/text';
import type { CutsceneMood, Feeling, CutsceneSpeakerId } from '../../../game/types';

interface SpeakerStyle {
  color: string;
  glow: string;
  /** Small label after the name ("transmission", "recording"…), or none. */
  tag: I18nKey | null;
  /** Which side of the dialogue box the portrait sits on. */
  side: 'left' | 'right' | 'center';
}

const SPEAKER_STYLE: Record<CutsceneSpeakerId, SpeakerStyle> = {
  ai: { color: '#2f4580', glow: 'rgba(138,255,200,0.35)', tag: 'cs.tag.ai', side: 'left' },
  perigee: { color: '#7d1f4f', glow: 'rgba(255,92,168,0.38)', tag: 'cs.tag.perigee', side: 'right' },
  system: { color: '#17151a', glow: 'rgba(255,209,102,0.3)', tag: 'cs.tag.system', side: 'center' },
  echo: { color: '#6a6153', glow: 'rgba(169,182,214,0.3)', tag: 'cs.tag.echo', side: 'left' },
  nova: { color: '#a8691a', glow: 'rgba(56,249,215,0.35)', tag: null, side: 'right' },
  sentinel: { color: '#a81f17', glow: 'rgba(255,62,127,0.35)', tag: null, side: 'right' },
  anselme: { color: '#2f3a5c', glow: 'rgba(255,230,180,0.3)', tag: 'cs.tag.anselme', side: 'left' },
  miette: { color: '#5b4a78', glow: 'rgba(255,230,180,0.3)', tag: 'cs.tag.miette', side: 'left' },
  pelagie: { color: '#8d3a55', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
  falot: { color: '#a03a22', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
  colleur: { color: '#3f5148', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
  suzanne: { color: '#2d5a6c', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
};

const SignPortrait: React.FC<{ speaker: CutsceneSpeakerId; mood?: CutsceneMood; isTalking?: boolean; size?: string }> = ({
  speaker,
  mood = 'calm',
  isTalking = false,
  size = 'w-14 h-14',
}) => {
  // Ink drawings on a square of card: the sign of each voice, never a face.
  const talk = isTalking ? 'animate-gp-portrait-talk' : '';
  const ink = '#17151a';
  const lit = mood === 'alert' ? '#c8281f' : '#f4b62c';
  const pen = { fill: 'none', stroke: ink, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const shade = 'M11 34C12 21 20 17 25 16V11h6v5c5 1 13 5 14 18Z';
  return (
    <svg viewBox="0 0 56 56" className={`${size} shrink-0 ${talk}`} aria-hidden="true">
      {speaker === 'nova' && (
        <>
          <path d={shade} fill={lit} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="29" cy="37" r="6.500" fill="#fff3d2" stroke={ink} strokeWidth="2" />
          <path d="M28 11V2" {...pen} strokeWidth={1.4} />
        </>
      )}
      {speaker === 'echo' && (
        <g transform="rotate(38 28 30)">
          <path d={shade} fill="#a59a85" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="29" cy="37" r="6.500" fill="#6b665c" stroke={ink} strokeWidth="2" />
        </g>
      )}
      {speaker === 'ai' && (
        <>
          {/* the wooden bar that holds the strings */}
          <path d="M6 17 50 11" stroke={ink} strokeWidth="7" strokeLinecap="round" />
          <path d="M6 17 50 11" stroke={mood === 'alert' ? '#c8281f' : '#c79a4b'} strokeWidth="3" strokeLinecap="round" />
          <path d="M7 19v33M28 16v36M49 13v39" {...pen} strokeWidth={1.4} />
        </>
      )}
      {speaker === 'perigee' && (
        <>
          {/* the scissors */}
          <path d="M20 36 40 5M36 36 16 5" {...pen} strokeWidth={4} />
          <circle cx="16" cy="43" r="7" {...pen} />
          <circle cx="40" cy="43" r="7" {...pen} />
          <circle cx="28" cy="24" r="2" fill="#efe5cf" />
        </>
      )}
      {speaker === 'sentinel' && <path d="M8 50V20l10 10 10-22 10 22 10-10v30Z" fill="#c8281f" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />}
      {speaker === 'system' && (
        <>
          {/* the cue light */}
          <rect x="16" y="8" width="24" height="40" fill={ink} />
          <circle cx="28" cy="19" r="7" fill={mood === 'alert' ? '#e0402c' : '#5f594f'} />
          <circle cx="28" cy="37" r="7" fill={mood === 'alert' ? '#5f594f' : '#f4b62c'} />
        </>
      )}
    </svg>
  );
};

/** The people of the theatre show their face; the others their sign. */
const SpeakerPortrait: React.FC<React.ComponentProps<typeof SignPortrait> & { feel?: Feeling }> = ({ feel, ...props }) =>
  isFolk(props.speaker) ? <FolkPortrait who={props.speaker} look="theatre" talking={props.isTalking} feel={feel} className={props.size ?? 'w-14 h-14'} /> : <SignPortrait {...props} />;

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
      style={{ color: '#7d1f4f' }}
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
  // the Heart writes in pencil; the others are printed
  if (speaker === 'ai') return { fontFamily: '"Reenie Beanie", cursive', color: '#2f4580', fontSize: '1.26em', lineHeight: 0.98 };
  if (speaker === 'perigee') return { color: '#5a1239' };
  if (speaker === 'echo') return { color: '#5e574b' };
  // The prompter whispers in the margin of her book; the dresser talks loud; the fireman recites.
  if (speaker === 'miette') return { fontFamily: '"La Belle Aurore", "Segoe Print", cursive', fontSize: 29, lineHeight: 0.98, color: '#4a3b7a' };
  if (speaker === 'falot') return { letterSpacing: '0.035em', color: '#22304f' };
  if (speaker === 'pelagie') return { color: '#6d1f38' };
  if (speaker === 'nova') return { color: '#8a4a08' };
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
  const size = 'th-print text-[23px] md:text-[26px]';
  return (
    <p className={`leading-[1.14] ${size} text-[#17151a] ${className}`} style={{ ...speakerTextStyle(step.speaker), ...(step.feel === 'anger' && step.speaker !== 'miette' ? { fontSize: 29 } : {}) }}>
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
        <span className="th-print text-[21px]" style={{ color: style.color }}>
          {step.name}
        </span>
        {style.tag && <span className="th-print text-[17px] text-[#17151a]/60">{t(style.tag)}</span>}
      </div>
    );
  }
  return (
    <div className={`flex items-baseline gap-2 mb-1 ${reverse ? 'flex-row-reverse' : ''}`}>
      <span className="th-print text-[24px]" style={{ color: style.color }}>
        {step.name}
      </span>
      {style.tag && <span className="th-print text-[17px] text-[#17151a]/60">{t(style.tag)}</span>}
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
      className={`th-card w-full max-w-3xl flex items-stretch gap-5 px-6 py-4 animate-gp-card-in ${right ? 'flex-row-reverse text-right' : ''}`}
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
  const typing = typedLen < step.text.length;
  return (
    <div
      ref={ref}
      className="fixed z-20 pointer-events-none max-w-[min(420px,86vw)] w-max"
      style={{ left: -9999, top: -9999, transform: 'translate(-50%, -100%)', opacity: 0 }}
    >
      <div
        className="relative px-4 py-3 th-card animate-gp-card-in"
      >
        <div className="flex items-center gap-2.5 mb-1">
          <SpeakerPortrait speaker={step.speaker} mood={step.mood} feel={step.feel} isTalking={typing} size="w-9 h-9" />
          <NameLine step={step} compact />
        </div>
        <DialogueText step={step} typedLen={typedLen} />
        <span
          className="absolute -bottom-[9px] w-4 h-4 rotate-45 bg-[#ddd1b7]"
          style={{ left: 'calc(var(--tail-x, 50%) - 8px)' }}
        />
      </div>
    </div>
  );
});
SpeechBubble.displayName = 'SpeechBubble';
