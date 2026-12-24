// The notebook: what I am after, what I know, and what was said. Opened from the pause menu.

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useLang } from '../game/i18n';
import { notesFor } from '../game/doublure/notebook';
import { SPEAKERS } from '../game/doublure/people';
import { FolkPortrait } from './cutscene/FolkPortrait';
import { isFolk } from '../game/renderer/folk';
import { useStyle } from './styles/look';

interface Props {
  played: ReadonlySet<string>;
  chapter: number;
  onClose: () => void;
}

export const Notebook: React.FC<Props> = ({ played, chapter, onClose }) => {
  const k = useLang() === 'fr' ? 0 : 1;
  const look = useStyle();
  // The narrow letters of the paper theatre need more height to be read as easily.
  const big = look === 'theatre' ? 'text-[23px]' : 'text-[18px]';
  const notes = notesFor(played, chapter);
  const [open, setOpen] = useState<string | null>(null);
  const page = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => page.current?.scrollTo(0, 0), [open]);
  const scene = notes.chapters.flatMap((c) => c.scenes).find((s) => s.id === open);
  const tab = (id: string | null, name: string) => (
    <button
      key={id ?? 'known'}
      type="button"
      aria-pressed={open === id}
      onClick={() => setOpen(id)}
      className={`block w-full rounded-ui px-3 py-1.5 text-left ${look === 'theatre' ? 'text-lg' : 'text-sm'} cursor-pointer ${open === id ? 'bg-ui-accent text-ui-on font-bold' : 'text-ui-ink hover:text-ui-accent'}`}
    >
      {name}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div role="dialog" aria-modal="true" aria-label={k ? 'The notebook' : 'Le carnet'} className="flex h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-ui bg-ui-panel border border-ui-line animate-gp-modal-in">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-ui-line">
          <h2 className="font-display text-2xl font-bold tracking-normal text-ui-ink">{k ? 'The notebook' : 'Le carnet'}</h2>
          <button type="button" onClick={onClose} className="h-9 px-3 inline-flex items-center gap-1.5 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer text-xs uppercase tracking-normal">
            <X className="w-4 h-4" /> {k ? 'Close' : 'Fermer'}
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <nav aria-label={k ? 'What was said' : 'Ce qui s’est dit'} className="gp-scroll max-h-40 shrink-0 overflow-y-auto border-b border-ui-line p-3 md:max-h-none md:w-64 md:border-b-0 md:border-r">
            {tab(null, k ? 'What I know' : 'Ce que je sais')}
            {[...notes.chapters].reverse().map((c) => (
              <div key={c.number} className="mt-3">
                <div className="px-3 pb-1 text-xs font-bold text-ui-dim">{c.number}. {c.title[k]}</div>
                {c.scenes.map((s) => tab(s.id, s.title[k]))}
              </div>
            ))}
          </nav>
          <div ref={page} tabIndex={0} className="gp-scroll min-h-0 flex-1 overflow-y-auto px-7 py-6 text-ui-ink">
            {scene ? (
              <>
                <h3 className="mb-4 font-display text-xl font-bold tracking-normal">{scene.title[k]}</h3>
                {scene.beats.map((b, i) => 'say' in b && (
                  <div key={i} className="mb-3.5 flex items-start gap-3">
                    <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-ui">
                      {isFolk(b.say) && <FolkPortrait who={b.say} look={look} feel={b.feel} className="block h-11 w-11" />}
                    </span>
                    <p className={`max-w-[60ch] ${big} leading-snug`}>
                      <b className="block text-sm text-ui-accent">{(b.name ?? SPEAKERS[b.say])[k]}</b>
                      {b.text[k]}
                    </p>
                  </div>
                ))}
              </>
            ) : (
              <>
                {notes.goal && (
                  <div className="mb-6 border-l-4 border-ui-accent pl-4">
                    <div className="text-sm text-ui-dim">{k ? 'What I have to do' : 'Ce que je dois faire'}</div>
                    <div className="font-display text-2xl font-bold tracking-normal leading-tight">{notes.goal[k]}</div>
                  </div>
                )}
                <h3 className="mb-3 font-display text-lg font-bold tracking-normal">{k ? 'What I know' : 'Ce que je sais'}</h3>
                {notes.facts.length ? (
                  <ul className="space-y-2.5">
                    {notes.facts.map((f) => <li key={f[0]} className={`max-w-[62ch] ${big} leading-snug`}>{f[k]}</li>)}
                  </ul>
                ) : (
                  <p className="text-ui-dim">{k ? 'Nothing yet. The evening is only starting.' : 'Rien encore. La soirée commence à peine.'}</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
