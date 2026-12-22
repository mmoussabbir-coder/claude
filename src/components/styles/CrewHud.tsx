// The HUD of a game with several players, in the three printed looks: one line along the top, whatever their number.
// Each player is her own head, as she walks below, with what she cannot read on herself: falls, dash, flips, rooms won.

import React from 'react';
import { Skull } from 'lucide-react';
import type { GameStyle } from '../../game/style';
import type { HudPlayerBadge, HudSnapshot } from '../../game/types';
import { t } from '../../game/i18n';
import { castOf, type PlayerMark } from '../../game/renderer/players';
import { PlayerToken } from '../PlayerToken';
import { Brush, StarGlyph } from './encre/ink';
import { StarMark } from './theatre/parts';

type Printed = Exclude<GameStyle, 'neon'>;

/** Dash ready or spent, and the flips she holds: a full or an empty ring, and arrows. */
const Pips: React.FC<{ hud: HudSnapshot; pl: HudPlayerBadge }> = ({ hud, pl }) => (
  <span className="flex items-center gap-[3px] h-[10px]">
    {hud.abilities.dash && (
      <svg viewBox="0 0 10 10" className="w-[10px] h-[10px]" role="img" aria-label={t('hud.dash', { state: pl.dashReady ? t('common.ready') : '—' })}>
        <circle cx="5" cy="5" r="3.7" fill={pl.dashReady ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" />
      </svg>
    )}
    {hud.abilities.gravityFlip && (
      <svg viewBox="0 0 10 10" className={`w-[10px] h-[10px] ${pl.gravCharge > 0 ? '' : 'opacity-30'}`} aria-label={`G ${pl.gravCharge}`} role="img">
        <path d="M5 0 9 4H6V6H9L5 10 1 6H4V4H1Z" fill="currentColor" />
      </svg>
    )}
  </span>
);

const Crew: React.FC<{ look: Printed; mark: PlayerMark; hud: HudSnapshot; pl: HudPlayerBadge; tight: boolean }> = ({ look, mark, hud, pl, tight }) => {
  const race = hud.mpMode === 'race';
  return (
    <div data-testid={`mp-player-card-${pl.index}`} className={`flex items-center ${tight ? 'gap-1' : 'gap-1.5'}`} title={pl.inBubble ? t('mp.hudBubble') : undefined}>
      <PlayerToken look={look} mark={mark} size={tight ? 36 : 40} className={pl.inBubble ? 'opacity-45' : ''} />
      <span className={`flex flex-col justify-center gap-[3px] leading-none ${tight ? 'min-w-[25px]' : 'min-w-[30px]'}`}>
        <span className="flex items-center gap-1.5 text-[15px] font-bold tabular-nums leading-none">
          {race && (
            <span aria-label={t('mp.hudWins', { n: pl.raceRoomWins })} className="text-[19px] leading-[15px]">
              {pl.raceRoomWins}
            </span>
          )}
          <span className={`inline-flex items-center gap-[2px] ${race ? 'text-[12px] opacity-70' : ''}`} data-testid={`mp-player-deaths-${pl.index}`} aria-label={`P${pl.index + 1} ${t('hud.deathsAria', { n: pl.deaths ?? 0 })}`} title={t('hud.deathsAria', { n: pl.deaths ?? 0 })}>
            <Skull className="w-[11px] h-[11px]" aria-hidden="true" />
            {pl.deaths ?? 0}
          </span>
        </span>
        {hud.precision ? (
          <Pips hud={hud} pl={pl} />
        ) : (
          <span className="flex items-center gap-[2px]" aria-label={`P${pl.index + 1} ${t('hud.hullAria', { hp: pl.hp, max: pl.maxHp })}`}>
            {Array.from({ length: Math.max(1, pl.maxHp || 1) }, (_, i) => (
              <i key={i} className={`block w-[4px] h-[9px] bg-current ${i < pl.hp ? '' : 'opacity-25'}`} />
            ))}
            <Pips hud={hud} pl={pl} />
          </span>
        )}
      </span>
    </div>
  );
};

export const CrewHud: React.FC<{ look: Printed; hud: HudSnapshot; score: number; time: string; shardPop: boolean }> = ({ look, hud, score, time, shardPop }) => {
  const cast = castOf(look, hud.playersHud.map((p) => ({ slot: p.index, colorHex: p.colorHex })));
  const tight = hud.playersHud.length > 5;
  const common = (
    <div data-testid="mp-shared-bar" className="flex items-center gap-3 leading-none font-bold tabular-nums text-[17px]">
      {hud.mpMode === 'race' && <span className="text-[14px]">{t('mp.hudRoom', { n: hud.raceRoomNumber })}</span>}
      <span aria-label={t('hud.timeAria')}>{time}</span>
      {!hud.precision && <span aria-label={t('hud.score')}>{score}</span>}
      {hud.shardsTotal > 0 && (
        <span className={`inline-flex items-center gap-1 ${shardPop ? 'animate-gp-pop-bump' : ''}`} aria-label={`${t('hud.shards')} ${hud.shardsCollected}/${hud.shardsTotal}`}>
          {look === 'encre' ? <StarGlyph className="h-[19px] w-auto" /> : look === 'theatre' ? <StarMark className="w-5 h-5 text-[#b87412]" /> : <svg viewBox="0 0 12 12" className="w-3.5 h-3.5" aria-hidden="true"><circle cx="6" cy="6" r="3.9" fill="none" stroke="#1b35ff" strokeWidth="3.4" /></svg>}
          {hud.shardsCollected}/{hud.shardsTotal}
        </span>
      )}
      {hud.keys > 0 && <span className="text-[14px]">{t('hud.keys')} {hud.keys}</span>}
    </div>
  );
  const crew = hud.playersHud.map((pl) => {
    const mark = cast.get(pl.index)!;
    return <Crew key={pl.index} look={look} mark={mark} hud={hud} pl={pl} tight={tight} />;
  });

  if (look === 'theatre')
    return (
      <div className="flex items-start gap-2">
        <div className="th-hung" style={{ ['--s' as string]: '6px', ['--a' as string]: '-0.8deg' }}>
          <div className="th-tag !pb-2">{common}</div>
        </div>
        <div data-testid="mp-hud-strip" className={`flex items-start ${tight ? 'gap-1.5' : 'gap-2.5'}`}>
          {crew.map((card, i) => (
            <div key={i} className="th-hung" style={{ ['--s' as string]: `${[2, 7, 4, 8, 3, 6, 2, 5][i % 8]}px`, ['--a' as string]: `${[0.5, -0.7, 0.8, -0.4, 0.6, -0.8, 0.4, -0.6][i % 8]}deg` }}>
              <div className={`th-tag !pt-[7px] !pb-[3px] ${tight ? '!px-[5px]' : '!px-2'}`} style={{ backgroundImage: 'linear-gradient(165deg, #faf3e2, #d9ccb0)' }}>{card}</div>
            </div>
          ))}
        </div>
      </div>
    );
  if (look === 'affiche')
    return (
      <div className="flex items-stretch gap-[3px] h-11" style={{ color: '#15100f' }}>
        <div className="flex items-center px-3 bg-[#fffdf6]">{common}</div>
        <div data-testid="mp-hud-strip" className="flex items-stretch gap-[3px]">
          {crew.map((card, i) => (
            <div key={i} className={`flex items-center bg-[#fffdf6] ${tight ? 'pl-0.5 pr-1.5' : 'pl-1 pr-2.5'}`}>{card}</div>
          ))}
        </div>
      </div>
    );
  return (
    <Brush className="-ml-7 -mt-6" seed={0}>
      <div className={`flex items-center pl-9 pr-9 pt-5 pb-2 ${tight ? 'gap-2.5' : 'gap-4'}`}>
        {common}
        <div data-testid="mp-hud-strip" className={`flex items-center ${tight ? 'gap-2' : 'gap-3'}`}>{crew}</div>
      </div>
    </Brush>
  );
};
