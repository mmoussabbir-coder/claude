// Small pieces of the notebook's interface.

import React from 'react';
import { LANGUAGES, setLang, t, useLang } from '../../../game/i18n';
import { formatDuration, type ChapterClearInfo } from '../../../game/chapterStats';
import type { SoloHudProps } from '../types';
import { PlayerToken } from '../../PlayerToken';
import { Brush, DraftCount, InkButton, TicketGlyph } from './ink';

export const LanguageSwitch: React.FC = () => {
  const lang = useLang();
  return (
    <span className="inline-flex gap-[0.7em]" role="group" aria-label={t('common.language')}>
      {LANGUAGES.map((l) => (
        <button key={l.id} type="button" onClick={() => setLang(l.id)} aria-pressed={lang === l.id} className="gp-pick cursor-pointer">
          {l.label}
        </button>
      ))}
    </span>
  );
};

/** The HUD: one brush stroke. Nova wears her own state (white dungarees = dash ready, white hair = gravity held). */
export const InkHud: React.FC<SoloHudProps> = ({ hud, time, score, shardPop, scorePop, me }) => (
  <Brush className="-ml-7 -mt-6" seed={0}>
    <div className="flex items-end gap-7 pl-9 pr-9 pt-5 pb-3 text-[22px] leading-none">
      {me ? <PlayerToken look="encre" mark={me} size={48} className="-my-2" label={t('hud.meAria', { n: me.n })} /> : <DraftCount deaths={hud.deaths} />}
      <span className="pb-1" aria-label={t('hud.timeAria')}>{time}</span>
      {!hud.precision && (
        <>
          <span className="pb-1 flex gap-1" aria-label={t('hud.hullAria', { hp: hud.hp, max: hud.maxHp })}>
            {Array.from({ length: hud.maxHp }, (_, i) => (
              <i key={i} className={`block w-2 h-[22px] -rotate-6 bg-current ${i < hud.hp ? '' : 'opacity-30'}`} />
            ))}
          </span>
          <span className={`pb-1 ${scorePop ? 'animate-gp-pop-bump' : ''}`}>{score}</span>
        </>
      )}
      {hud.shardsTotal > 0 && (
        <span className={`inline-flex items-end gap-1.5 pb-1 ${shardPop ? 'animate-gp-pop-bump' : ''}`} aria-label={t('hud.shards')}>
          <TicketGlyph className="h-[25px] w-auto" />
          {hud.shardsCollected}/{hud.shardsTotal}
        </span>
      )}
      {hud.keys > 0 && <span className="pb-1">{t('hud.keys')} {hud.keys}</span>}
    </div>
  </Brush>
);

export const InkButtons: React.FC<{ muted: boolean; onToggleMute: () => void; onRestart: () => void; onPause: () => void }> = ({ muted, onToggleMute, onRestart, onPause }) => (
  <Brush className="-mr-8 -mt-7" seed={1}>
    <div className="flex items-center gap-1 pl-7 pr-9 pt-5 pb-2">
      <InkButton glyph={muted ? 'mute' : 'sound'} label={muted ? t('hud.unmute') : t('hud.mute')} title={t('hud.muteTitle')} onClick={onToggleMute} />
      <InkButton glyph="again" label={t('hud.safeReset')} title={t('hud.safeResetTitle')} onClick={onRestart} />
      <InkButton glyph="pause" label={t('hud.pauseAria')} title={t('hud.pauseTitle')} onClick={onPause} />
    </div>
  </Brush>
);

export const InkCleared: React.FC<{ info: ChapterClearInfo }> = ({ info }) => (
  <div className="fixed inset-x-0 top-[-6px] z-[45] flex justify-center pointer-events-none select-none" aria-live="polite">
    <Brush seed={1} className="animate-gp-card-in" style={{ animationDelay: '2700ms' }}>
      <div className="flex items-end gap-6 px-10 pt-4 pb-3.5 leading-none">
        <span className="text-[26px]">{t('chapter.cleared', { n: info.index })}</span>
        <DraftCount deaths={info.deaths} />
        <span className="text-[20px] pb-1">{formatDuration(info.time)}</span>
        <span className="inline-flex items-end gap-1.5 text-[20px] pb-1">
          <TicketGlyph />
          {info.shards}/{info.shardsTotal}
        </span>
        {info.bestTime !== null && <span className="text-[18px] pb-1">{info.newBest ? t('chapter.newBest') : formatDuration(info.bestTime)}</span>}
      </div>
    </Brush>
  </div>
);
