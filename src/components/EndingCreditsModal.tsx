// The programme one is given at the end of the evening: who played what, how many fell, and the cards that are missing.
import React, { useEffect } from 'react';
import { ChapterSummary, formatDuration } from '../game/chapterStats';
import { CARDS } from '../game/doublure/cards';
import { t, useLang, zoneLabel } from '../game/i18n';

interface EndingCreditsModalProps {
  totalTime: number;
  totalDeaths: number;
  totalShards: number;
  totalShardsMax: number;
  assistUsed: boolean;
  /** Cards from S. found, out of twelve. */
  cards: number;
  chapters: ChapterSummary[];
  onReplayFinale: () => void;
  onOpenChapters: () => void;
  onReturnTitle: () => void;
}

export const EndingCreditsModal: React.FC<EndingCreditsModalProps> = ({ totalTime, totalDeaths, totalShards, totalShardsMax, assistUsed, cards, chapters, onReplayFinale, onOpenChapters, onReturnTitle }) => {
  useLang();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onReturnTitle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onReturnTitle]);

  const cast: Array<[string, string]> = [
    [t('ending.nova'), t('ending.novaBy', { n: totalDeaths + 1 })],
    [t('ending.starting'), t('ending.standby')],
    [t('ending.roles'), t('ending.rolesBy')],
    [t('ending.lady'), t('ending.ladyBy')],
    [t('ending.cat'), t('ending.catBy')],
  ];
  const left = Math.max(0, CARDS.length - cards);
  return (
    <div className="playbill-veil animate-gp-backdrop-in" role="dialog" aria-modal="true" aria-label={t('ending.title')} data-testid="ending-credits-modal">
      <div className="playbill gp-scroll">
        <section>
          <p className="playbill-kicker">{t('ending.eyebrow')}</p>
          <h1>{t('ending.title')}</h1>
          <p>{t('ending.epilogue')}</p>
          <h2>{t('ending.creditsTitle')}</h2>
          <dl className="playbill-cast">
            {cast.map(([role, by]) => (
              <div key={role}>
                <dt>{role}</dt>
                <dd>{by}</dd>
              </div>
            ))}
          </dl>
          <p className="playbill-small">{t('ending.creditStudio')}</p>
          <p className="playbill-small">{t('ending.creditEngine')}</p>
          <p className="playbill-small">{t('ending.creditMusic')}</p>
        </section>
        <section>
          <dl className="playbill-totals">
            <div><dt>{t('ending.totalTime')}</dt><dd>{formatDuration(totalTime)}</dd></div>
            <div><dt>{t('ending.totalDeaths')}</dt><dd>{totalDeaths}</dd></div>
            <div><dt>{t('ending.totalShards')}</dt><dd>{totalShards}/{totalShardsMax}</dd></div>
            <div><dt>{t('ending.cards')}</dt><dd>{cards}/{CARDS.length}</dd></div>
          </dl>
          <p className="playbill-hand">{left ? t('ending.cardsLeft', { n: left }) : t('ending.cardsAll')}</p>
          <h2>{t('ending.breakdownTitle')}</h2>
          <ol className="playbill-runs">
            {chapters.map((c) => (
              <li key={c.chapter.index}>
                <span>{28 + c.chapter.index}e</span>
                <b>{c.chapter.title || zoneLabel(c.chapter.zone)}</b>
                <i>{c.deaths}</i>
                <i>{formatDuration(c.record ? c.record.bestTime : c.time)}</i>
              </li>
            ))}
          </ol>
          <p className="playbill-small">{assistUsed ? t('ending.assistNote') : t('ending.pureNote')}</p>
          <p className="playbill-hand">{t('ending.creditThanks')}</p>
          <div className="playbill-acts">
            <button type="button" autoFocus onClick={onReturnTitle}>{t('ending.titleScreen')}</button>
            <button type="button" onClick={onReplayFinale}>{t('ending.replayFinale')}</button>
            <button type="button" onClick={onOpenChapters}>{t('ending.chapters')}</button>
          </div>
        </section>
      </div>
    </div>
  );
};
