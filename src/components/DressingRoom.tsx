// La loge: what the tickets have bought. Nova tries costumes on in front of the mirror, and the posters of the encores
// hang beside it, one for each performance whose tickets have all been found.

import React, { useEffect, useRef, useState } from 'react';
import { CircleCheck, Lock, Ticket, X } from 'lucide-react';
import { COSTUMES, owned, wear, wornCostume, type Costume, type CostumeId } from '../game/doublure/wardrobe';
import { ENCORES, type Encore } from '../game/doublure/encores';
import { formatDuration, type ChapterSummary } from '../game/chapterStats';
import { useLang } from '../game/i18n';
import type { LevelRecord } from '../game/storage';
import { drawDressed, drawMirror } from '../game/renderer/dressingRoom';
import { groundOf, whenNumbers } from '../game/renderer/playerFigures';
import { campaignStyle, type GameStyle } from '../game/style';
import { useStyle } from './styles/look';

const LOOKS: ReadonlyArray<readonly [GameStyle, string, string]> = [['theatre', 'Sur scène', 'On stage'], ['affiche', 'Imprimée', 'In print'], ['encre', 'Dessinée', 'In ink']];

function fit(cv: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D | null {
  const k = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
  const c = cv.getContext('2d');
  c?.setTransform(k, 0, 0, k, 0, 0);
  return c;
}

const Mirror: React.FC<{ look: GameStyle; id: CostumeId | null; label: string }> = ({ look, id, label }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const draw = (now: number) => {
      const c = ref.current && fit(ref.current, 340, 430);
      if (c) drawMirror(c, look, 340, 430, id, calm ? 0.6 : now / 1000);
      if (!calm) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [look, id]);
  return <canvas ref={ref} role="img" aria-label={label} className="block w-[340px] h-[430px] max-w-full rounded-ui border border-ui-line" />;
};

/** One costume in its box; its shape alone until it is hers. */
const Tried: React.FC<{ look: GameStyle; id: CostumeId | null; mine: boolean }> = ({ look, id, mine }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => whenNumbers(look, () => {
    const c = ref.current && fit(ref.current, 92, 104);
    if (!c) return;
    c.clearRect(0, 0, 92, 104);
    drawDressed(c, look, id, 46, 68, 1.12, 0.2);
  }), [look, id]);
  return <canvas ref={ref} aria-hidden="true" className="block w-[92px] h-[104px]" style={mine ? undefined : { filter: 'brightness(0)', opacity: 0.34 }} />;
};

interface Props {
  tickets: number;
  ticketsTotal: number;
  chapters: ChapterSummary[];
  records: Record<string, LevelRecord>;
  /** Chapters whose tickets have all been found, now or in an earlier run. */
  complete: ReadonlySet<number>;
  /** Test versions: every costume can be tried. */
  allOpen?: boolean;
  onPlay: (e: Encore) => void;
  onClose: () => void;
}

export const DressingRoom: React.FC<Props> = ({ tickets, ticketsTotal, chapters, records, complete, allOpen, onPlay, onClose }) => {
  const k = useLang() === 'fr' ? 0 : 1;
  const style = useStyle();
  const [look, setLook] = useState<GameStyle>(style === 'neon' ? 'theatre' : style);
  const encores = ENCORES.filter((e) => chapters.some((c) => c.chapter.index === e.chapter));
  const done = encores.filter((e) => records[e.id]?.cleared).length;
  const mine = allOpen ? COSTUMES.map((c) => c.id) : owned(tickets, done);
  const [on, setOn] = useState<CostumeId | null>(() => wornCostume());
  const [seen, setSeen] = useState<CostumeId | null>(on);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pickOne = (id: CostumeId | null) => {
    setSeen(id);
    if (id && !mine.includes(id)) return;
    setOn(id);
    wear(id);
  };
  const shown = COSTUMES.find((c) => c.id === seen);
  const price = (c: Costume) => (c.encores ? (k ? `${done}/${c.encores} encores` : `${done}/${c.encores} rappels`) : k ? `${c.tickets} tickets` : `${c.tickets} billets`);
  const box = (id: CostumeId | null, name: string, note: string, ok: boolean) => (
    <button
      key={id ?? 'own'}
      type="button"
      data-costume={id ?? 'own'}
      onClick={() => pickOne(id)}
      aria-pressed={on === id}
      className={`relative flex flex-col items-center rounded-ui border px-1 pt-1 pb-2 cursor-pointer text-center transition-transform hover:-translate-y-0.5 ${on === id ? 'border-ui-accent' : seen === id ? 'border-ui-ink' : 'border-ui-line'}`}
      style={{ background: groundOf(look), boxShadow: on === id ? 'inset 0 0 0 2px var(--ui-accent)' : undefined }}
    >
      <Tried look={look} id={id} mine={ok} />
      <span className="mt-1 w-full rounded-ui bg-ui-panel px-1 py-1 text-[11px] leading-tight text-ui-ink">
        <span className="block font-bold">{name}</span>
        <span className="inline-flex items-center gap-1 text-ui-dim">{!ok && <Lock className="w-3 h-3" />}{note}</span>
      </span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 pointer-events-auto animate-gp-backdrop-in">
      <div role="dialog" aria-modal="true" aria-label={k ? 'The dressing room' : 'La loge'} className="w-full max-w-5xl max-h-[92vh] overflow-y-auto gp-scroll rounded-ui bg-ui-panel border border-ui-line animate-gp-modal-in">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-ui-line">
          <div>
            <h2 className="font-display text-xl font-bold tracking-normal text-ui-ink">{k ? 'The dressing room' : 'La loge'}</h2>
            <p className="text-xs text-ui-dim">{k ? 'Tickets found in the rooms are exchanged here. A costume changes nothing but the way you look.' : 'Les billets trouvés dans les salles s’échangent ici. Un costume ne change que l’allure.'}</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-2 font-mono-tabular font-bold text-ui-accent whitespace-nowrap"><Ticket className="w-5 h-5" />{tickets}/{ticketsTotal}</span>
          <button type="button" onClick={onClose} className="h-9 px-3 inline-flex items-center gap-1.5 rounded-ui border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer text-xs uppercase tracking-normal">
            <X className="w-4 h-4" /> {k ? 'Close' : 'Fermer'}
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-5 p-5">
          <div className="md:w-[340px] shrink-0 flex flex-col items-center">
            <Mirror look={look} id={seen} label={shown ? shown.name[k] : k ? 'Her own clothes' : 'Ses habits à elle'} />
            <div role="group" aria-label={k ? 'Look' : 'Style'} className="mt-2 grid grid-cols-3 gap-1 w-full max-w-[340px]">
              {LOOKS.map(([id, fr, en]) => (
                <button key={id} type="button" aria-pressed={look === id} onClick={() => setLook(id)} className={`h-8 rounded-ui border text-xs font-bold cursor-pointer ${look === id ? 'bg-ui-accent text-ui-on border-ui-accent' : 'border-ui-line text-ui-ink hover:border-ui-accent'}`}>{k ? en : fr}</button>
              ))}
            </div>
            <p aria-live="polite" className="mt-3 min-h-[44px] text-center text-sm text-ui-ink">
              <b className="block font-display">{shown ? shown.name[k] : k ? 'Her own clothes' : 'Ses habits à elle'}</b>
              <span className="text-ui-dim">{shown ? shown.label[k] : k ? 'Nobody has ever remarked on them.' : 'Personne ne les a jamais remarqués.'}</span>
            </p>
          </div>

          <div className="flex-1 min-w-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {box(null, k ? 'Her own clothes' : 'Ses habits', k ? 'hers' : 'à elle', true)}
              {COSTUMES.filter((c) => !c.encores || encores.length >= c.encores).map((c) => { const ok = mine.includes(c.id); return box(c.id, c.name[k], on === c.id ? (k ? 'worn' : 'porté') : ok ? (k ? 'in the trunk' : 'dans la malle') : price(c), ok); })}
            </div>
          </div>
        </div>

        <div className="px-5 pb-5">
          <h3 className="font-display text-lg font-bold text-ui-ink">{k ? 'The encores' : 'Les rappels'} <span className="font-mono-tabular text-sm text-ui-dim">{done}/{encores.length}</span></h3>
          <p className="mb-3 text-xs text-ui-dim">{k ? 'One very hard room per chapter, with no checkpoint. Find every ticket of a chapter to open its encore.' : 'Une salle très dure par chapitre, sans point de reprise. Trouve tous les billets d’un chapitre pour ouvrir son rappel.'}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {encores.map((e) => {
              const ch = chapters.find((c) => c.chapter.index === e.chapter)!;
              const open = complete.has(e.chapter) || records[e.id]?.cleared;
              const rec = records[e.id];
              return (
                <button
                  key={e.id}
                  type="button"
                  data-encore={e.chapter}
                  disabled={!open}
                  onClick={() => onPlay(e)}
                  className={`flex flex-col text-left rounded-ui border p-3 min-h-[112px] ${open ? 'border-ui-ink cursor-pointer hover:-translate-y-0.5 transition-transform' : 'border-dashed border-ui-line cursor-not-allowed'}`}
                  style={open ? { background: groundOf(campaignStyle(e.id) ?? 'theatre', { id: e.id, zone: e.zone }) } : undefined}
                >
                  <span className={`flex flex-col flex-1 ${open ? 'rounded-ui bg-ui-panel px-2 py-1.5' : ''}`}>
                    <span className="flex items-center justify-between text-[11px] font-mono-tabular text-ui-dim">{k ? 'Chapter' : 'Chapitre'} {e.chapter}{rec?.cleared ? <CircleCheck className="w-4 h-4 text-ui-accent" /> : !open ? <Lock className="w-3.5 h-3.5" /> : null}</span>
                    <b className="font-display text-sm text-ui-ink">{open ? e.name[k] : '? ? ?'}</b>
                    <span className="mt-auto text-[11px] leading-snug text-ui-dim">{!open ? `${ch.shards}/${ch.shardsTotal} ${k ? 'tickets' : 'billets'}` : rec?.cleared ? `${k ? 'Best time' : 'Meilleur temps'} ${formatDuration(rec.bestTime)}` : e.line[k]}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Said while playing: something has just been bought. */
export const TrunkNotice: React.FC<{ costume?: Costume; encore?: Encore; onDone: () => void }> = ({ costume, encore, onDone }) => {
  const k = useLang() === 'fr' ? 0 : 1;
  const style = useStyle();
  const end = useRef(onDone);
  end.current = onDone;
  useEffect(() => {
    const id = window.setTimeout(() => end.current(), 5200);
    return () => window.clearTimeout(id);
  }, [costume, encore]);
  const look = style === 'neon' ? 'theatre' : style;
  return (
    <div role="status" className="fixed right-4 bottom-[126px] z-[46] flex items-center gap-3 rounded-ui border border-ui-line bg-ui-panel p-2 pr-4 pointer-events-none animate-gp-card-in">
      {costume && <span className="rounded-ui" style={{ background: groundOf(look) }}><Tried look={look} id={costume.id} mine /></span>}
      <span>
        <span className="block text-[11px] text-ui-dim">{encore ? (k ? `Encore open: chapter ${encore.chapter}` : `Rappel ouvert : chapitre ${encore.chapter}`) : k ? 'New in the dressing room' : 'Nouveau dans la loge'}</span>
        <b className="font-display text-base text-ui-ink">{encore ? encore.name[k] : costume?.name[k]}</b>
      </span>
    </div>
  );
};
