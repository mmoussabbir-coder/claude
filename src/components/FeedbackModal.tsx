// "Donner mon avis", in the version for friends: a few words, a mark, and where the player had got to, made into a message
// they send themselves the way they usually write to the author. Nothing leaves the page on its own.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Send, X } from 'lucide-react';
import { formatDuration } from '../game/chapterStats';
import { pick, useLang } from '../game/i18n';

export interface PlayedSoFar {
  chapter: number | null;
  room: string | null;
  deaths: number;
  time: number;
}

type Pair = readonly [string, string];
const HARD: readonly Pair[] = [['trop facile', 'too easy'], ['bien dosé', 'just right'], ['trop dur', 'too hard']];

export function feedbackMessage(fb: { mark: number | null; hard: number | null; liked: string; disliked: string }, played: PlayedSoFar): string {
  const lines = [pick(['Mon avis sur La Doublure', 'What I think of Understudy'])];
  const first = [fb.mark !== null && `${pick(['Note', 'Mark'])} : ${fb.mark}/10`, fb.hard !== null && `${pick(['Difficulté', 'Difficulty'])} : ${pick(HARD[fb.hard])}`].filter(Boolean);
  if (first.length) lines.push(first.join(' · '));
  if (fb.liked.trim()) lines.push(`${pick(['Ce que j’ai aimé', 'What I liked'])} : ${fb.liked.trim()}`);
  if (fb.disliked.trim()) lines.push(`${pick(['Ce qui m’a gêné', 'What bothered me'])} : ${fb.disliked.trim()}`);
  const where = [
    played.chapter !== null && `${pick(['chapitre', 'chapter'])} ${played.chapter}`,
    played.room && `${pick(['salle', 'room'])} « ${played.room} »`,
    `${played.deaths} ${pick(played.deaths > 1 ? ['chutes', 'falls'] : ['chute', 'fall'])}`,
    formatDuration(played.time),
  ].filter(Boolean);
  lines.push(`(${where.join(', ')})`);
  return lines.join('\n');
}

export const FeedbackModal: React.FC<{ played: PlayedSoFar; onClose: () => void }> = ({ played, onClose }) => {
  const lang = useLang();
  const [mark, setMark] = useState<number | null>(null);
  const [hard, setHard] = useState<number | null>(null);
  const [liked, setLiked] = useState('');
  const [disliked, setDisliked] = useState('');
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const area = useRef<HTMLTextAreaElement>(null);
  const message = useMemo(() => feedbackMessage({ mark, hard, liked, disliked }, played), [mark, hard, liked, disliked, played, lang]);
  useEffect(() => setState('idle'), [message]);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(message);
      setState('copied');
      return;
    } catch {
      // Some pages may not write to the clipboard that way.
    }
    area.current?.focus();
    area.current?.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    setState(ok ? 'copied' : 'manual');
  };
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function' && window.self === window.top;

  const chip = (on: boolean): string =>
    `h-9 min-w-8 px-2.5 rounded-ui border text-sm font-bold cursor-pointer ${on ? 'bg-ui-accent text-ui-on border-ui-accent' : 'bg-ui-card text-ui-ink border-ui-line hover:border-ui-accent'}`;
  const field = 'w-full px-3 py-2 rounded-ui bg-ui-card border border-ui-line text-sm text-ui-ink resize-none focus:outline-none focus:border-ui-accent';
  const label = 'block text-sm font-bold text-ui-ink mb-1.5';

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in"
      // Typing here must not steer the game behind.
      onKeyDown={(e) => {
        e.nativeEvent.stopPropagation();
        if (e.code === 'Escape') onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={pick(['Donner mon avis', 'Give my opinion'])}
        className="w-full max-w-2xl max-h-[96vh] overflow-y-auto gp-scroll rounded-ui bg-ui-panel border border-ui-line p-5 space-y-3 animate-gp-modal-in"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-ui-ink">{pick(['Alors, ce jeu ?', 'So, this game?'])}</h2>
            <p className="text-sm text-ui-dim">
              {pick(['Sois franc, c’est ce qui aide le plus. Copie le message à la fin et envoie-le à la personne qui t’a donné le lien.', 'Be honest, it helps most. Copy the message at the end and send it to whoever gave you the link.'])}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={pick(['Fermer', 'Close'])} className="w-9 h-9 shrink-0 flex items-center justify-center rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3">
        <div>
          <span className={label}>{pick(['Ta note sur 10', 'Your mark out of 10'])}</span>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-pressed={mark === n} onClick={() => setMark(n)} className={chip(mark === n)}>{n}</button>
            ))}
          </div>
        </div>
        <div>
          <span className={label}>{pick(['La difficulté', 'The difficulty'])}</span>
          <div className="flex flex-wrap gap-1.5">
            {HARD.map((h, i) => (
              <button key={h[1]} type="button" aria-pressed={hard === i} onClick={() => setHard(i)} className={chip(hard === i)}>{pick(h)}</button>
            ))}
          </div>
        </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
        <label className="block">
          <span className={label}>{pick(['Ce que tu as aimé', 'What you liked'])}</span>
          <textarea rows={3} maxLength={600} value={liked} onChange={(e) => setLiked(e.target.value)} className={field} />
        </label>
        <label className="block">
          <span className={label}>{pick(['Ce qui t’a gêné ou bloqué', 'What bothered you or got you stuck'])}</span>
          <textarea rows={3} maxLength={600} value={disliked} onChange={(e) => setDisliked(e.target.value)} className={field} />
        </label>
        </div>

        <textarea ref={area} readOnly rows={Math.min(6, message.split('\n').length)} value={message} aria-label={pick(['Le message', 'The message'])} className={`${field} text-ui-dim`} />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void copy()} className="h-11 px-5 inline-flex items-center gap-2 rounded-ui bg-ui-accent text-ui-on font-bold text-sm cursor-pointer">
            {state === 'copied' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {state === 'copied' ? pick(['Copié, plus qu’à l’envoyer', 'Copied, now send it']) : pick(['Copier le message', 'Copy the message'])}
          </button>
          {canShare && (
            <button type="button" onClick={() => void navigator.share({ text: message }).catch(() => {})} className="h-11 px-4 inline-flex items-center gap-2 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent font-bold text-sm cursor-pointer">
              <Send className="w-4 h-4" /> {pick(['Envoyer', 'Send'])}
            </button>
          )}
          {state === 'manual' && <span className="text-sm text-ui-ink">{pick(['Le texte est sélectionné : fais Ctrl + C.', 'The text is selected: press Ctrl + C.'])}</span>}
        </div>
      </div>
    </div>
  );
};
