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
  ai: { color: '#8affc8', glow: 'rgba(138,255,200,0.35)', tag: 'cs.tag.ai', side: 'left' },
  perigee: { color: '#ff5ca8', glow: 'rgba(255,92,168,0.38)', tag: 'cs.tag.perigee', side: 'right' },
  system: { color: '#ffd166', glow: 'rgba(255,209,102,0.3)', tag: 'cs.tag.system', side: 'center' },
  echo: { color: '#a9b6d6', glow: 'rgba(169,182,214,0.3)', tag: 'cs.tag.echo', side: 'left' },
  nova: { color: '#38f9d7', glow: 'rgba(56,249,215,0.35)', tag: null, side: 'right' },
  sentinel: { color: '#ff3e7f', glow: 'rgba(255,62,127,0.35)', tag: null, side: 'right' },
  anselme: { color: '#9fb4ff', glow: 'rgba(255,230,180,0.3)', tag: 'cs.tag.anselme', side: 'left' },
  miette: { color: '#c9a6ff', glow: 'rgba(255,230,180,0.3)', tag: 'cs.tag.miette', side: 'left' },
  pelagie: { color: '#ff9dbd', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
  falot: { color: '#ffb38a', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
  colleur: { color: '#a8d8c0', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
  suzanne: { color: '#8fd6f0', glow: 'rgba(255,230,180,0.3)', tag: null, side: 'right' },
};

const SignPortrait: React.FC<{ speaker: CutsceneSpeakerId; mood?: CutsceneMood; isTalking?: boolean; size?: string }> = ({
  speaker,
  mood = 'calm',
  isTalking = false,
  size = 'w-14 h-14',
}) => {
  const moodRing = mood === 'alert' ? 'ring-2 ring-[#ff3e7f]/70 animate-pulse' : mood === 'corrupted' ? 'ring-2 ring-[#c08bff]/70' : '';
  const talk = isTalking ? 'animate-gp-portrait-talk' : '';
  const frame = (bg: string, border: string) => `${size} shrink-0 rounded-lg ${bg} border ${border} p-1 ${moodRing} ${talk}`;
  if (speaker === 'nova') {
    return (
      <svg viewBox="0 0 56 56" className={frame('bg-[#0c142e]', 'border-[#38f9d7]/70')}>
        <circle cx="28" cy="10" r="3" fill="#38f9d7" />
        <line x1="28" y1="13" x2="28" y2="20" stroke="#78aedb" strokeWidth="2.2" />
        <rect x="14" y="20" width="28" height="24" rx="7" fill="#dce8ff" stroke="#57d2ff" strokeWidth="1.5" />
        <rect x="20" y="26" width="20" height="8" rx="3" fill="#070d20" />
        <rect x="24" y="28.5" width="13" height="3" rx="1.5" fill={mood === 'alert' ? '#ff3e7f' : '#38f9d7'} />
      </svg>
    );
  }
  if (speaker === 'sentinel') {
    return (
      <svg viewBox="0 0 56 56" className={frame('bg-[#1d0a1a]', 'border-[#ff3e7f]/70')}>
        <circle cx="28" cy="28" r="18" fill="none" stroke="#e879f9" strokeWidth="1.6" strokeDasharray="4 3" />
        <polygon points="28,10 38,22 34,36 28,46 22,36 18,22" fill="#231630" stroke="#ff3e7f" strokeWidth="1.8" />
        <circle cx="28" cy="27" r="4.5" fill="#ff2a78" />
      </svg>
    );
  }
  if (speaker === 'perigee') {
    // A split, misaligned diamond: the voice that leaks into Helios' channel.
    return (
      <svg viewBox="0 0 56 56" className={frame('bg-[#170c24]', 'border-[#c084fc]/70')}>
        <polygon points="28,8 28,48 12,28" fill="#2a1442" stroke="#ff5ca8" strokeWidth="2" transform="translate(-2,1)" />
        <polygon points="28,8 44,28 28,48" fill="#24123c" stroke="#c084fc" strokeWidth="2" transform="translate(2,-1)" />
        <rect x="10" y="25" width="36" height="2" fill="#ff5ca8" opacity="0.7" />
        <circle cx="28" cy="28" r="4" fill="#e9d5ff" />
      </svg>
    );
  }
  if (speaker === 'echo') {
    // A recording from an earlier Nova unit: grey shell, bent antenna, cracked visor.
    return (
      <svg viewBox="0 0 56 56" className={frame('bg-[#10131c]', 'border-[#7d8aa8]/70')}>
        <line x1="28" y1="13" x2="22" y2="6" stroke="#6b7690" strokeWidth="2" />
        <rect x="14" y="20" width="28" height="24" rx="7" fill="#8f9ab3" stroke="#5c6680" strokeWidth="1.5" />
        <rect x="20" y="26" width="20" height="8" rx="3" fill="#070d20" />
        <rect x="24" y="28.5" width="4" height="3" rx="1.5" fill="#57d2ff" opacity="0.6" />
        <path d="M31 26 L34 30 L32 34" stroke="#c7d0e4" strokeWidth="1" fill="none" />
      </svg>
    );
  }
  if (speaker === 'system') {
    return (
      <svg viewBox="0 0 56 56" className={frame('bg-[#1c150c]', 'border-[#ffd166]/70')}>
        <polygon points="28,10 46,42 10,42" fill="#2b200e" stroke="#ffd166" strokeWidth="2" />
        <rect x="26.5" y="21" width="3" height="11" rx="1.5" fill="#ffd166" />
        <circle cx="28" cy="36.5" r="2" fill="#ffd166" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 56 56" className={frame('bg-[#0c1d28]', 'border-[#8affc8]/70')}>
      <polygon points="28,8 44,28 28,48 12,28" fill="#133342" stroke="#8affc8" strokeWidth="2" />
      <circle cx="28" cy="28" r="6" fill={mood === 'alert' ? '#ff3e7f' : '#8affc8'} />
      <circle cx="28" cy="28" r="11" fill="none" stroke="#57d2ff" strokeWidth="1.4" />
    </svg>
  );
};

/** The people of the theatre show their face; the others their sign. */
const SpeakerPortrait: React.FC<React.ComponentProps<typeof SignPortrait> & { feel?: Feeling }> = ({ feel, ...props }) =>
  isFolk(props.speaker) ? <FolkPortrait who={props.speaker} look="neon" talking={props.isTalking} feel={feel} className={props.size ?? 'w-14 h-14'} /> : <SignPortrait {...props} />;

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
      style={{ color: '#ff5ca8', textShadow: '1.5px 0 rgba(87,210,255,0.8), -1.5px 0 rgba(255,92,168,0.9)' }}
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
  if (speaker === 'perigee') return { textShadow: '1.5px 0 rgba(255,92,168,0.55), -1.5px 0 rgba(87,210,255,0.45)' };
  if (speaker === 'echo') return { color: '#c9d3ea', fontStyle: 'italic' };
  if (speaker === 'system') return { color: '#ffe3a1', letterSpacing: '0.04em' };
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
  const size = step.speaker === 'system' ? 'font-mono-tabular uppercase text-[13px] md:text-sm' : 'text-sm md:text-base';
  return (
    <p className={`leading-relaxed ${size} text-[#edf6ff] ${className}`} style={speakerTextStyle(step.speaker)}>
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
        {style.tag && <span className="text-[9px] font-mono-tabular uppercase tracking-[0.2em] text-[#8d9ec9]">{t(style.tag)}</span>}
      </div>
    );
  }
  return (
    <div className={`flex items-baseline gap-2 mb-1 ${reverse ? 'flex-row-reverse' : ''}`}>
      <span className="font-display text-lg md:text-xl font-bold tracking-wide" style={{ color: style.color }}>
        {step.name}
      </span>
      {style.tag && <span className="text-[10px] font-mono-tabular uppercase tracking-[0.2em] text-[#8d9ec9]">{t(style.tag)}</span>}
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
      className={`w-full max-w-3xl flex items-stretch gap-4 p-3.5 rounded-xl bg-[#0b1128]/95 border-2 animate-gp-card-in ${right ? 'flex-row-reverse text-right' : ''}`}
      style={{ borderColor: style.color, boxShadow: `0 0 28px ${style.glow}, 0 12px 40px rgba(2,4,12,0.85)` }}
    >
      <div className="relative shrink-0">
        <SpeakerPortrait speaker={step.speaker} mood={step.mood} feel={step.feel} isTalking={typing} size="w-24 h-24" />
        <div className={`absolute -bottom-1 ${right ? '-left-1' : '-right-1'} flex items-end gap-[2px] px-1 py-0.5 rounded bg-[#050814]/90`}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={typing ? 'animate-pulse' : ''}
              style={{ width: 3, height: 4 + i * 3, background: style.color, opacity: typing || i < 2 ? 1 : 0.35, animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </div>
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
        className="relative px-4 py-3 rounded-2xl bg-[#0b1128]/95 border-2 animate-gp-card-in"
        style={{ borderColor: style.color, boxShadow: `0 0 22px ${style.glow}, 0 10px 30px rgba(2,4,12,0.8)` }}
      >
        <div className="flex items-center gap-2.5 mb-1">
          <SpeakerPortrait speaker={step.speaker} mood={step.mood} feel={step.feel} isTalking={typing} size="w-9 h-9" />
          <NameLine step={step} compact />
        </div>
        <DialogueText step={step} typedLen={typedLen} />
        <span
          className="absolute -bottom-[9px] w-4 h-4 rotate-45 bg-[#0b1128] border-r-2 border-b-2"
          style={{ left: 'calc(var(--tail-x, 50%) - 8px)', borderColor: style.color }}
        />
      </div>
    </div>
  );
});
SpeechBubble.displayName = 'SpeechBubble';
