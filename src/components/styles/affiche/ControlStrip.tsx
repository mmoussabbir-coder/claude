// The HUD of one player: the control strip a printer leaves along the edge of a sheet. The number of the copy,
// then one patch of solid ink per power, full when it is ready.

import React from 'react';
import type { HudSnapshot } from '../../../game/types';
import { padKeyCap, type GamepadScheme, type PadFamily } from '../../../game/controls';
import { t } from '../../../game/i18n';
import type { PlayerMark } from '../../../game/renderer/players';
import { PlayerToken } from '../../PlayerToken';

const BLUE = '#1b35ff';
const PAPER = '#fffdf6';
const KEY = '#15100f';

/** A patch: its ink level is the charge. Shapes are cut paper, without outline. */
const Patch: React.FC<{ label: string; cap: string; ratio: number; on?: boolean; children: React.ReactNode }> = ({ label, cap, ratio, on, children }) => {
  const u = Math.max(0, Math.min(1, ratio));
  return (
    <div className="relative w-10 h-10 overflow-hidden" title={label} aria-label={label} style={{ background: KEY }}>
      <div className="absolute inset-x-0 bottom-0" style={{ height: `${u * 100}%`, background: BLUE }} />
      <svg viewBox="0 0 40 40" className="absolute inset-0" fill={u >= 1 || on ? PAPER : '#8c837c'} aria-hidden="true">
        {children}
      </svg>
      <span className="absolute right-[3px] bottom-[1px] text-[9px] font-bold leading-none font-mono-tabular" style={{ color: PAPER }}>
        {cap}
      </span>
    </div>
  );
};

/** Tickets: found, or still to be found. */
const Tickets: React.FC<{ got: number; total: number }> = ({ got, total }) =>
  total > 0 && total <= 13 ? (
    <svg width={total * 15 + 1} height="12" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <path key={i} transform={`translate(${i * 15})`} d="M0 2H13V4.4A1.6 1.6 0 0 0 13 7.6V10H0V7.6A1.6 1.6 0 0 0 0 4.4Z" fill={i < got ? BLUE : '#cfc6b2'} />
      ))}
    </svg>
  ) : (
    <span className="text-[13px] font-bold font-mono-tabular leading-none">{got}/{total}</span>
  );

export const ControlStrip: React.FC<{
  hud: HudSnapshot;
  padInfo?: { family: PadFamily; scheme: GamepadScheme } | null;
  dashRatio: number;
  freezeRatio: number;
  slowRatio: number;
  hackRatio: number;
  slowKey: string;
  score: number;
  time: string;
  me?: PlayerMark | null;
}> = ({ hud, padInfo, dashRatio, freezeRatio, slowRatio, hackRatio, slowKey, score, time, me }) => {
  const cap = (a: Parameters<typeof padKeyCap>[2], key: string) => (padInfo ? padKeyCap(padInfo.family, padInfo.scheme, a) : key);
  const ab = hud.abilities;
  const copy = String(hud.deaths + 1);
  return (
    <div className="flex items-stretch h-10" style={{ color: KEY }}>
      <div className="flex items-center gap-1.5 pl-3 pr-3" style={{ background: PAPER }} aria-label={t('hud.deathsAria', { n: hud.deaths })}>
        {me ? <PlayerToken look="affiche" mark={me} size={56} className="-m-2.5" label={t('hud.meAria', { n: me.n })} /> : (
          <>
            <span className="text-[13px] font-bold leading-none self-start mt-[9px]">N°</span>
            <span key={copy} className="text-[27px] font-bold tabular-nums tracking-[-0.04em] leading-none animate-gp-stamp">{copy}</span>
          </>
        )}
      </div>
      <div className="flex flex-col justify-center gap-[5px] pl-1 pr-3" style={{ background: PAPER }}>
        <span className="text-[13px] font-bold tabular-nums leading-none" aria-label={t('hud.timeAria')}>{time}</span>
        {hud.shardsTotal > 0 && (
          <span className="flex items-center" aria-label={`${t('hud.shards')} ${hud.shardsCollected}/${hud.shardsTotal}`}>
            <Tickets got={hud.shardsCollected} total={hud.shardsTotal} />
          </span>
        )}
      </div>
      {!hud.precision && (
        <div className="flex items-center gap-3 px-3 font-bold font-mono-tabular text-[13px]" style={{ background: PAPER }}>
          <span className="flex gap-1" aria-label={t('hud.hullAria', { hp: hud.hp, max: hud.maxHp })}>
            {Array.from({ length: hud.maxHp }, (_, i) => (
              <i key={i} className="block w-3 h-5" style={{ background: i < hud.hp ? '#ff3a1d' : '#cfc6b2' }} />
            ))}
          </span>
          <span>{String(score).padStart(6, '0')}</span>
        </div>
      )}
      {hud.keys > 0 && (
        <div className="flex items-center px-3 font-bold text-[13px]" style={{ background: PAPER }}>
          {t('hud.keys')} {hud.keys}
        </div>
      )}
      <div className="flex" role="group" aria-label={t('hud.powersAria')}>
        {(ab.gravityFlip || hud.inZeroG) && (
          <Patch
            label={hud.inZeroG ? t('hud.zeroG') : t('hud.gravity', { dir: hud.gravDir === 1 ? t('hud.gravityDown') : t('hud.gravityUp') })}
            cap={cap('flip', 'F')}
            ratio={1}
            on
          >
            {/* The sheet and its floor: which way is down now. */}
            {hud.inZeroG ? <path d="M12 12h16v16h-16z" /> : <g transform={hud.gravDir === 1 ? undefined : 'rotate(180 20 20)'}><path d="M8 25h24v5H8z" /><circle cx="20" cy="15" r="6" /></g>}
          </Patch>
        )}
        {ab.dash && (
          <Patch label={t('hud.dash', { state: hud.dashReady ? t('common.ready') : `${hud.dashCooldown.toFixed(1)}s` })} cap={cap('dash', '⇧')} ratio={dashRatio}>
            <path d="M8 11h22v4H8zM14 18h18v4H14zM8 25h16v4H8z" />
          </Patch>
        )}
        {ab.doubleJump && (
          <Patch label={`2x ${hud.airJumpReady ? t('common.ready') : '—'}`} cap="2×" ratio={hud.airJumpReady ? 1 : 0}>
            <path d="M9 25h14v4H9zM17 13h14v4H17z" />
          </Patch>
        )}
        {ab.freeze && (
          <Patch label="Cryo" cap={cap('freeze', 'E')} ratio={freezeRatio} on={hud.freezeActive > 0}>
            <path d="M18 7h4v26h-4zM7 18h26v4H7z" />
          </Patch>
        )}
        {ab.slowTime && (
          <Patch label="Slow" cap={cap('slowTime', slowKey)} ratio={slowRatio} on={hud.slowActive > 0}>
            <path d="M9 9h22v4H9zM9 27h22v4H9zM17 13h6v14h-6z" />
          </Patch>
        )}
        {ab.magnet && (
          <Patch label="Magnet" cap="X" ratio={1} on={hud.magnetMode !== 'off'}>
            <path d="M9 9h7v10a4 4 0 0 0 8 0V9h7v10a11 11 0 0 1-22 0z" />
          </Patch>
        )}
        {ab.hacking && (
          <Patch label={t('hud.hack.link')} cap={cap('hack', 'H')} ratio={hackRatio} on={hud.hackingActive}>
            <path fillRule="evenodd" d="M20 9a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 7a4 4 0 1 1 0 8 4 4 0 0 1 0-8z" />
          </Patch>
        )}
      </div>
    </div>
  );
};
