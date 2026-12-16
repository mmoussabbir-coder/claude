import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Volume2, VolumeX, Film } from 'lucide-react';
import { t, useLang, zoneLabel } from '../game/i18n';
import { audioEngine, computeDialogueCharAudio } from '../game/audio';
import { getCutsceneMediaObjectUrl } from '../game/cutsceneMedia';
import { speakerAnchor, worldToScreen } from '../game/cutsceneAnchors';
import { getViewScale } from '../game/viewScale';
import { DialogueBox, isWordless, SpeechBubble } from './cutscene/DialogueParts';
import { GameSimulation } from '../game/simulation';
import { CutsceneMood, CutsceneSequence, CutsceneSpeakerId, CutsceneStep, TILE_SIZE, ZONES } from '../game/types';

interface CutsceneOverlayProps {
  sequence: CutsceneSequence;
  sim: GameSimulation | null;
  muted?: boolean;
  onToggleMute?: () => void;
  onComplete: () => void;
}

const LETTER = /[A-Za-zÀ-ÿ]/;

/**
 * Typing pace multiplier per speaker: the system is quick, Helios measured, Echo slow (old tape),
 * Perigee erratic; alert lines hurry and corrupted ones sometimes stall.
 */
function typingPace(speaker: CutsceneSpeakerId, mood: CutsceneMood): number {
  let k = speaker === 'system' ? 0.7 : speaker === 'ai' ? 1.15 : speaker === 'echo' ? 1.35 : 1;
  if (speaker === 'perigee') k = 0.55 + Math.random() * 1.4;
  if (mood === 'alert') k *= 0.8;
  if (mood === 'corrupted' && Math.random() < 0.08) k *= 4;
  return k;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  sequence,
  sim,
  muted,
  onToggleMute,
  onComplete,
}) => {
  useLang();
  const [stepIdx, setStepIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [flashAlpha, setFlashAlpha] = useState(0);
  const [resolvedMediaUrl, setResolvedMediaUrl] = useState<string | null>(null);
  const [resolvedAudioUrl, setResolvedAudioUrl] = useState<string | null>(null);
  const [mediaMuted, setMediaMuted] = useState(false);
  const [localSfxMuted, setLocalSfxMuted] = useState(() => audioEngine.muted);
  const effectiveMuted = muted ?? localSfxMuted;
  const completedRef = useRef(false);
  const stepEnteredAtRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : Date.now());

  const step: CutsceneStep | undefined = sequence.steps[stepIdx];

  const finishSequence = (skipped = false) => {
    if (completedRef.current) return;
    completedRef.current = true;
    audioEngine.init();
    audioEngine.cutsceneEnd(skipped);
    sim?.setCutsceneMode(false);
    onComplete();
  };

  const advanceStep = (manual = false) => {
    if (manual) audioEngine.init();
    if (step?.type === 'dialogue' && typedLen < step.text.length) {
      setTypedLen(step.text.length);
      if (manual) audioEngine.cutsceneLineComplete();
      return;
    }
    if (stepIdx + 1 >= sequence.steps.length) {
      finishSequence(false);
    } else {
      if (manual && step?.type === 'dialogue') {
        audioEngine.cutsceneAdvance(step.mood ?? 'calm');
      }
      setTypedLen(0);
      setStepIdx((i) => i + 1);
    }
  };

  useEffect(() => {
    completedRef.current = false;
    stepEnteredAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
    setStepIdx(0);
    setTypedLen(0);
    audioEngine.init();
    audioEngine.cutsceneStart();
  }, [sequence.id]);

  useEffect(() => {
    stepEnteredAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
  }, [stepIdx]);

  useEffect(() => {
    sim?.setCutsceneMode(true);
    return () => {
      sim?.setCutsceneMode(false);
    };
  }, [sim]);

  // Resolve IndexedDB or URL media sources whenever entering media_video or media_image step
  useEffect(() => {
    let cancelled = false;
    setResolvedMediaUrl(null);
    setResolvedAudioUrl(null);
    if (!step || (step.type !== 'media_video' && step.type !== 'media_image')) return;

    const load = async () => {
      if (step.mediaId) {
        const blobUrl = await getCutsceneMediaObjectUrl(step.mediaId);
        if (!cancelled && blobUrl) {
          setResolvedMediaUrl(blobUrl);
        } else if (!cancelled && step.url) {
          setResolvedMediaUrl(step.url);
        }
      } else if (step.url) {
        setResolvedMediaUrl(step.url);
      }

      if (step.type === 'media_image' && step.audioMediaId) {
        const aud = await getCutsceneMediaObjectUrl(step.audioMediaId);
        if (!cancelled && aud) setResolvedAudioUrl(aud);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [step]);

  // Execute current step side-effects & auto-advance timers
  useEffect(() => {
    if (!step) {
      finishSequence();
      return;
    }

    if (step.type === 'camera') {
      audioEngine.cutsceneCameraMove(step.zoom ?? 1);
      sim?.setCutsceneMode(true, {
        col: step.col,
        row: step.row,
        zoom: step.zoom ?? 1,
        actorCmd: null,
      });
      const totalMs = Math.round(((step.durationSec ?? 0.9) + (step.holdSec ?? 0.25)) * 1000);
      const t = window.setTimeout(() => advanceStep(false), Math.max(250, totalMs));
      return () => window.clearTimeout(t);
    }

    if (step.type === 'wait') {
      const t = window.setTimeout(() => advanceStep(false), Math.max(100, Math.round((step.durationSec || 0.8) * 1000)));
      return () => window.clearTimeout(t);
    }

    if (step.type === 'title_card' || step.type === 'cg_card') {
      audioEngine.cutsceneTitleCard();
      const t = window.setTimeout(() => advanceStep(false), Math.max(500, Math.round((step.durationSec ?? 2.2) * 1000)));
      return () => window.clearTimeout(t);
    }

    if (step.type === 'fx') {
      audioEngine.cutsceneFx(step.effect);
      if (sim) {
        if (step.effect === 'shake') {
          sim.trauma = Math.min(1, sim.trauma + 0.78);
        } else if (step.effect === 'shockwave') {
          const sx = step.col !== undefined ? (step.col + 0.5) * TILE_SIZE : sim.player.x;
          const sy = step.row !== undefined ? (step.row + 0.5) * TILE_SIZE : sim.player.y;
          sim.addShockwave(sx, sy, 230, step.color ?? '#8affc8', 460);
          sim.spawnParticles(sx, sy, 26, step.color ?? '#8affc8', 220, 0.5, 4, 0);
        } else if (step.effect === 'flash') {
          setFlashAlpha(0.75);
          window.setTimeout(() => setFlashAlpha(0), 200);
        } else if (step.effect === 'slowmo') {
          sim.player.slowTimer = Math.max(sim.player.slowTimer, step.durationSec ?? 1.1);
        }
      }
      const t = window.setTimeout(() => advanceStep(false), Math.max(180, Math.round((step.durationSec ?? 0.3) * 1000)));
      return () => window.clearTimeout(t);
    }

    if (step.type === 'actor') {
      audioEngine.cutsceneActorCue(step.action ?? 'walk');
      const dur = step.durationSec ?? 0.7;
      const inferredCol =
        step.targetCol !== undefined
          ? step.targetCol
          : step.moveDx && sim
          ? (sim.player.x + step.moveDx) / TILE_SIZE - 0.5
          : undefined;
      sim?.setCutsceneMode(true, {
        actorCmd: {
          action: step.action ?? 'walk',
          targetCol: inferredCol,
          facing: step.facing,
          durationSec: dur,
        },
      });
      const t = window.setTimeout(() => advanceStep(false), Math.max(150, Math.round(dur * 1000)));
      return () => window.clearTimeout(t);
    }

    if (step.type === 'media_image') {
      const t = window.setTimeout(() => advanceStep(false), Math.max(500, Math.round((step.durationSec ?? 3.5) * 1000)));
      return () => window.clearTimeout(t);
    }

    if (step.type === 'dialogue') {
      sim?.setCutsceneMode(true, { actorCmd: null });
      // Wordless lines ("…", "...") appear at once; Nova answers them with a little hum.
      if (isWordless(step.text)) {
        setTypedLen(step.text.length);
        if (step.speaker === 'nova') audioEngine.novaHum();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, sequence.id]);

  // Typewriter: letters inside a word come two at a time, punctuation and ellipses breathe, each
  // speaker has its own pace (see typingPace), and "█" glyphs crackle with static.
  useEffect(() => {
    if (!step || step.type !== 'dialogue') return;
    if (typedLen >= step.text.length) return;
    const ch = step.text[typedLen] ?? '';
    const mood = step.mood ?? 'calm';
    const { pauseMs } = computeDialogueCharAudio(ch, typedLen, step.speaker, mood);
    const pair = LETTER.test(ch) && LETTER.test(step.text[typedLen + 1] ?? '');
    const special = ch === '…' ? 420 : ch === '.' && step.text[typedLen + 1] === '.' ? 160 : ch === '█' ? 260 : 0;
    const delay = Math.round((special || (pair ? pauseMs * 2 : pauseMs)) * typingPace(step.speaker, mood));
    const t = window.setTimeout(() => {
      if (ch === '█') audioEngine.glitchCrackle();
      else audioEngine.dialogueTypeTick(step.speaker, mood, ch, typedLen);
      setTypedLen((n) => Math.min(step.text.length, n + (pair ? 2 : 1)));
    }, delay);
    return () => window.clearTimeout(t);
  }, [step, typedLen]);

  // Keyboard navigation during cutscene (ignore repeats & initial 320ms transition window)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        finishSequence(true);
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - stepEnteredAtRef.current;
        if (elapsed < 320) return;
        advanceStep(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, typedLen, sequence.id]);

  // Speech bubble mode: when the speaker stands in the scene, follow it on screen every frame.
  const bubbleRef = useRef<HTMLDivElement>(null);
  const bubbleMode = step?.type === 'dialogue' && speakerAnchor(sim, sequence.id, step.speaker) !== null;
  useEffect(() => {
    if (!bubbleMode || !step || step.type !== 'dialogue' || !sim) return;
    let raf = 0;
    const follow = () => {
      const el = bubbleRef.current;
      const anchor = speakerAnchor(sim, sequence.id, step.speaker);
      if (el && anchor) {
        const p = worldToScreen(sim, anchor.x, anchor.y, window.innerWidth, window.innerHeight, getViewScale());
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        // Keep the bubble on screen; the tail slides so it still points at the speaker.
        const left = Math.max(16 + w / 2, Math.min(window.innerWidth - 16 - w / 2, p.x));
        const top = Math.max(64 + h, Math.min(window.innerHeight - 90, p.y));
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
        el.style.setProperty('--tail-x', `${Math.max(18, Math.min(w - 18, w / 2 + (p.x - left)))}px`);
        el.style.opacity = '1';
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bubbleMode, stepIdx, sequence.id, sim]);

  if (!step) return null;

  const cgZone =
    step.type === 'cg_card' || step.type === 'title_card'
      ? ZONES[step.zone ?? sim?.level.zone ?? 0]
      : null;

  const panStyle =
    step.type === 'media_image'
      ? step.pan === 'zoom_in'
        ? { transform: 'scale(1.09)', transition: `transform ${step.durationSec ?? 3.5}s ease-out` }
        : step.pan === 'zoom_out'
        ? { transform: 'scale(1.0)', transition: `transform ${step.durationSec ?? 3.5}s ease-out` }
        : step.pan === 'pan_right'
        ? { transform: 'translateX(-3%) scale(1.07)', transition: `transform ${step.durationSec ?? 3.5}s linear` }
        : undefined
      : undefined;

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-auto flex flex-col justify-between select-none"
      onClick={() => advanceStep(true)}
    >
      {/* Screen flash pulse */}
      {flashAlpha > 0 && (
        <div
          className="fixed inset-0 bg-white pointer-events-none transition-opacity duration-200"
          style={{ opacity: flashAlpha }}
        />
      )}

      {/* Real Fullscreen Cinema Video Layer (.mp4 / .webm) */}
      {step.type === 'media_video' && (
        <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-0" onClick={(e) => e.stopPropagation()}>
          {resolvedMediaUrl ? (
            <video
              key={resolvedMediaUrl}
              src={resolvedMediaUrl}
              autoPlay
              playsInline
              muted={mediaMuted || step.muted}
              onEnded={() => advanceStep(false)}
              onError={() => advanceStep(false)}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="flex flex-col items-center gap-3 p-8 text-center">
              <Film className="w-12 h-12 text-[#8affc8] opacity-80" />
              <div className="text-sm font-display text-white">
                {t('cs.noVideo', { title: step.title || t('cs.videoTitle') })}
              </div>
              <div className="text-xs text-[#95a8d4]">
                {t('cs.noVideoHelp')}
              </div>
              <button
                type="button"
                onClick={() => advanceStep(true)}
                className="mt-2 px-4 py-1.5 rounded bg-[#18234a] border border-[#8affc8] text-xs text-[#8affc8] cursor-pointer"
              >
                {t('cs.continue')}
              </button>
            </div>
          )}
          {step.caption && (
            <div className="fixed bottom-16 inset-x-0 flex justify-center pointer-events-none px-6">
              <div className="px-5 py-2 rounded-lg bg-black/80 border border-white/15 text-sm md:text-base text-white shadow-lg">
                {step.caption}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Real Illustrated Image / Storyboard + Optional Audio */}
      {step.type === 'media_image' && (
        <div className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden z-0">
          {resolvedMediaUrl ? (
            <img
              src={resolvedMediaUrl}
              alt={step.title ?? ''}
              style={panStyle}
              className="w-full h-full object-cover opacity-95"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-center p-6">
              <Film className="w-10 h-10 text-[#57d2ff]" />
              <div className="text-sm text-white">{t('cs.noImage', { title: step.title ?? 'CG' })}</div>
            </div>
          )}
          {resolvedAudioUrl && <audio src={resolvedAudioUrl} autoPlay />}
          {step.caption && (
            <div className="fixed bottom-16 inset-x-0 flex justify-center pointer-events-none px-6">
              <div className="px-5 py-2 rounded-lg bg-[#050814]/88 border border-[#3a4882] text-sm md:text-base text-white shadow-xl">
                {step.caption}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hollow Knight-style Floating Chapter / Boss Title Card over live canvas */}
      {step.type === 'title_card' && cgZone && (
        <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center px-6">
          <div
            key={stepIdx}
            className="px-10 py-6 rounded-2xl bg-[#050814]/72 border-y border-[#8affc8]/40 backdrop-blur-[2px] text-center shadow-[0_18px_60px_rgba(0,0,0,0.75)] animate-gp-modal-in"
          >
            {step.kicker && (
              <div className="text-[11px] font-mono-tabular uppercase tracking-[0.34em] mb-2" style={{ color: cgZone.accent }}>
                {step.kicker}
              </div>
            )}
            <div className="flex items-center justify-center gap-4 mb-2">
              <span className="h-[1px] w-14 bg-gradient-to-r from-transparent to-[#8affc8]" />
              <h2 className="font-display text-3xl md:text-5xl font-bold text-white tracking-[0.16em]">
                {step.title}
              </h2>
              <span className="h-[1px] w-14 bg-gradient-to-l from-transparent to-[#8affc8]" />
            </div>
            {step.subtitle && <p className="text-xs md:text-sm text-[#c8d8fb] tracking-wide">{step.subtitle}</p>}
          </div>
        </div>
      )}

      {/* Fullscreen Illustrated Narrative Card (legacy cg_card) */}
      {step.type === 'cg_card' && cgZone && (
        <div
          className="fixed inset-0 flex flex-col items-center justify-center p-8 text-center animate-gp-backdrop-in"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${cgZone.tint} 0%, ${cgZone.voidDeep} 78%)`,
          }}
        >
          <div key={stepIdx} className="max-w-xl p-8 rounded-2xl border border-[#3a4882] bg-[#070b1a]/80 shadow-2xl animate-gp-modal-in">
            <div className="text-xs font-mono-tabular uppercase tracking-[0.26em] mb-2" style={{ color: cgZone.accent }}>
              {zoneLabel(cgZone.id) || cgZone.name}
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-white tracking-wide mb-3">
              {step.title}
            </h2>
            <p className="text-sm md:text-base text-[#d2dffb] leading-relaxed">{step.subtitle}</p>
            <div className="mt-6 text-xs font-mono-tabular text-[#8affc8]">{t('cs.cardContinue')}</div>
          </div>
        </div>
      )}

      {/* Top Cinema Letterbox Bar */}
      <div className="relative z-10 h-12 bg-[#03050d]/95 border-b border-[#232d59] px-5 flex items-center justify-between animate-gp-letterbox-top">
        <span className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">
          {sequence.title} · {stepIdx + 1}/{sequence.steps.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              if (onToggleMute) {
                onToggleMute();
              } else {
                audioEngine.init();
                const next = !localSfxMuted;
                audioEngine.setMuted(next);
                setLocalSfxMuted(next);
                if (!next) audioEngine.cutsceneAdvance('calm');
              }
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#141c3b] border border-[#3a4882] text-xs font-mono-tabular text-[#d4e2ff] hover:border-[#8affc8] cursor-pointer"
            title={effectiveMuted ? t('cs.unmute') : t('cs.mute')}
          >
            {effectiveMuted ? <VolumeX className="w-3.5 h-3.5 text-[#ff6a98]" /> : <Volume2 className="w-3.5 h-3.5 text-[#8affc8]" />}
            <span>{effectiveMuted ? t('cs.muted') : t('cs.sound')}</span>
          </button>
          {step.type === 'media_video' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                setMediaMuted((m) => !m);
              }}
              className="p-1.5 rounded bg-[#141c3b] border border-[#3a4882] text-[#d4e2ff] hover:border-[#8affc8] cursor-pointer"
              title={t('cs.videoSound')}
            >
              {mediaMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finishSequence(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#141c3b] border border-[#3a4882] text-xs font-mono-tabular text-[#d4e2ff] hover:border-[#8affc8] hover:text-white cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5" />
            {t('cs.skip')}
          </button>
        </div>
      </div>

      {/* Bottom Cinema Bar + Expressive Dialogue */}
      <div className="relative z-10 bg-[#03050d]/95 border-t border-[#232d59] px-4 py-3.5 md:py-4 flex justify-center animate-gp-letterbox-bot">
        {step.type === 'dialogue' ? (
          bubbleMode ? (
            <div className="text-[11px] font-mono-tabular text-[#8d9ec9]">{t('cs.next')}</div>
          ) : (
            <DialogueBox key={stepIdx} step={step} typedLen={typedLen} />
          )
        ) : (
          <div className="text-xs font-mono-tabular text-[#95a8d4]">
            {step.type === 'camera'
              ? t('cs.camera')
              : step.type === 'actor'
              ? t('cs.actor')
              : step.type === 'media_video'
              ? t('cs.video')
              : t('cs.running')}
          </div>
        )}
      </div>

      {step.type === 'dialogue' && bubbleMode && <SpeechBubble key={`b${stepIdx}`} ref={bubbleRef} step={step} typedLen={typedLen} />}
    </div>
  );
};
