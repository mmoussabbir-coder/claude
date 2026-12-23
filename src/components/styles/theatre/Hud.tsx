// The HUD of the model theatre: tags and props hung on strings from the flies.

import React from 'react';
import { padKeyCap } from '../../../game/controls';
import { t } from '../../../game/i18n';
import { PlayerToken } from '../../PlayerToken';
import type { SoloHudProps } from '../types';
import { TicketMark } from './parts';

const VitalitySocket: React.FC<{ filled: boolean; dangerPulse?: boolean; healPop?: boolean }> = ({
  filled,
  dangerPulse = false,
  healPop = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-5 h-5 transition-transform duration-150 ${
      healPop ? 'animate-gp-heart-heal' : dangerPulse ? 'animate-gp-heart-danger' : ''
    }`}
    aria-hidden="true"
  >
    <polygon
      points="12,2 21,7 21,17 12,22 3,17 3,7"
      fill={filled ? '#ff3e7f' : '#12172f'}
      stroke={filled ? '#ffd1e2' : '#434f82'}
      strokeWidth="1.8"
    />
    {filled && <polygon points="12,5 17,8 17,12 12,15 7,12 7,8" fill="#ff8db5" opacity="0.55" />}
  </svg>
);

/** One power in the HUD: icon, key cap, and a fill that rises with the charge. */
const AbilityChip: React.FC<{
  label: string;
  keyCap: string;
  ready: boolean;
  active?: boolean;
  ratio: number;
  accent: string;
  icon: React.ReactNode;
}> = ({ label, keyCap, ready, active = false, ratio, accent, icon }) => {
  const fill = Math.max(0, Math.min(1, ratio));
  void accent;
  return (
    <div className="th-hung" title={label} aria-label={label}>
      <div className={`th-prop ${ready || active ? '' : 'th-prop-out'} ${active ? 'th-prop-on' : ''}`}>
        <span className="relative block w-7 h-9">
          <span className="absolute inset-0 opacity-30 flex items-center justify-center">{icon}</span>
          <span className="absolute inset-0 flex items-center justify-center" style={{ clipPath: `inset(${(1 - fill) * 100}% 0 0 0)` }}>
            {icon}
          </span>
        </span>
        <span className="th-prop-key">{keyCap}</span>
      </div>
    </div>
  );
};
/** The weight on a line: it hangs the way things fall. */
const PlumbBob: React.FC<{ up: boolean }> = ({ up }) => (
  <g transform={up ? 'rotate(180 14 18)' : undefined}>
    <path d="M11 5h6l1 4c7 2 6 9 2 12l-6 13-6-13C4 18 3 11 10 9Z" fill="currentColor" stroke="#17151a" strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M7 20.500h14" stroke="#17151a" strokeWidth="1.800" />
  </g>
);


export const StageHud: React.FC<SoloHudProps> = ({ hud, padInfo, dashRatio, freezeRatio, slowRatio, hackRatio, slowKey, score, time, scorePop, shardPop, keyPop, healedIdx, me }) => (
          <>
            <div className="flex items-start gap-3">
              {me && (
                <div className="th-hung" style={{ ['--s' as string]: '14px', ['--a' as string]: '-1.4deg' }}>
                  <div className="th-tag"><PlayerToken look="theatre" mark={me} size={42} className="-my-1.5" label={t('hud.meAria', { n: me.n })} /></div>
                </div>
              )}
              {hud.precision ? (
                <>
                  {/* Precision worlds: no hull and no score, only which Nova this is, and the time */}
                  {!me && <div className="th-hung" style={{ ['--s' as string]: '14px', ['--a' as string]: '-1.4deg' }} aria-label={t('hud.deathsAria', { n: hud.deaths })} title={t('hud.deathsAria', { n: hud.deaths })}>
                    <div className="th-tag">
                      <span className="text-[19px]">{t('look.who')}</span> <span className="text-[34px]">{t('look.numero')} {hud.deaths + 1}</span>
                    </div>
                  </div>}
                  <div className="th-hung" style={{ ['--s' as string]: '6px', ['--a' as string]: '0.9deg' }} aria-label={t('hud.timeAria')}>
                    <div className="th-tag tabular-nums text-[34px]">{time}</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="th-hung" style={{ ['--s' as string]: '14px' }} aria-label={t('hud.hullAria', { hp: hud.hp, max: hud.maxHp })}>
                    <div className="th-tag flex items-center gap-1">
                      {Array.from({ length: hud.maxHp }).map((_, i) => (
                        <VitalitySocket key={i} filled={i < hud.hp} dangerPulse={hud.hp === 1 && i === 0} healPop={healedIdx === i} />
                      ))}
                    </div>
                  </div>
                  <div className="th-hung" style={{ ['--s' as string]: '6px' }}>
                    <div className={`th-tag text-[34px] ${scorePop ? 'animate-gp-pop-bump' : ''}`}>{String(score).padStart(6, '0')}</div>
                  </div>
                </>
              )}
              {hud.shardsTotal > 0 && (<div className="th-hung" style={{ ['--s' as string]: '20px', ['--a' as string]: '-0.6deg' }} aria-label={`${t('hud.shards')} ${hud.shardsCollected}/${hud.shardsTotal}`}>
                <div className={`th-tag flex items-center gap-1.5 text-[34px] ${shardPop ? 'animate-gp-pop-bump' : ''}`}>
                  <TicketMark className="w-6 h-6 text-[#b87412]" />
                  {hud.shardsCollected}<span className="text-[22px] opacity-65">/{hud.shardsTotal}</span>
                </div>
              </div>)}
              {hud.keys > 0 && (
                <div className="th-hung" aria-label={`${t('hud.keys')} ${hud.keys}`}>
                  <div className={`th-tag text-[34px] ${keyPop ? 'animate-gp-pop-bump' : ''}`}><span className="text-[19px]">{t('hud.keys')}</span> {hud.keys}</div>
                </div>
              )}
              <div className="w-2" />
            {/* Active powers: one chip per ability, filled from the bottom by its charge */}
            <div className="flex items-start gap-3" role="group" aria-label={t('hud.powersAria')}>
              <AbilityChip
                label={hud.inZeroG ? t('hud.zeroG') : t('hud.gravity', { dir: hud.gravDir === 1 ? t('hud.gravityDown') : t('hud.gravityUp') })}
                keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'flip') : 'F'}
                ready={hud.abilities.gravityFlip || hud.inZeroG}
                active={hud.inZeroG || hud.gravDir === -1}
                ratio={1}
                accent={hud.inZeroG ? '#8affc8' : '#57d2ff'}
                icon={
                  <svg viewBox={hud.inZeroG ? '0 0 20 20' : '0 0 28 36'} className="w-7 h-9" aria-hidden="true">
                    {hud.inZeroG ? (
                      <>
                        <circle cx="10" cy="10" r="3.2" fill="currentColor" />
                        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                      </>
                    ) : (
                      <PlumbBob up={hud.gravDir !== 1} />
                    )}
                  </svg>
                }
              />
              {hud.abilities.dash && (
                <AbilityChip
                  label={t('hud.dash', { state: hud.dashReady ? t('common.ready') : `${hud.dashCooldown.toFixed(1)}s` })}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'dash') : 'SH'}
                  ready={hud.dashReady}
                  ratio={dashRatio}
                  accent="#38f9d7"
                  icon={
                    <svg viewBox="0 0 28 36" className="w-7 h-9" aria-hidden="true">
                      <g fill="none" stroke="#17151a" strokeWidth="7"><ellipse cx="7.6" cy="9.4" rx="5" ry="6" /><ellipse cx="20.4" cy="9.4" rx="5" ry="6" /><path d="M14 10v23M14 28h7" /></g>
                      <g fill="none" stroke="currentColor" strokeWidth="3.6"><ellipse cx="7.6" cy="9.4" rx="5" ry="6" /><ellipse cx="20.4" cy="9.4" rx="5" ry="6" /><path d="M14 10v22M14 28h6" /></g>
                    </svg>
                  }
                />
              )}
              {hud.abilities.freeze && (
                <AbilityChip
                  label={`Cryo [E] ${hud.freezeActive > 0 ? `${hud.freezeActive.toFixed(1)}s` : hud.freezeReady ? t('common.ready') : `${hud.freezeCooldown.toFixed(1)}s`}`}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'freeze') : 'E'}
                  ready={hud.freezeReady}
                  active={hud.freezeActive > 0}
                  ratio={freezeRatio}
                  accent="#8deaff"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M10 2v16M3 6l14 8M17 6L3 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.slowTime && (
                <AbilityChip
                  label={`Slow [${slowKey}] ${hud.slowActive > 0 ? `${hud.slowActive.toFixed(1)}s` : hud.slowReady ? t('common.ready') : `${hud.slowCooldown.toFixed(1)}s`}`}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'slowTime') : slowKey}
                  ready={hud.slowReady}
                  active={hud.slowActive > 0}
                  ratio={slowRatio}
                  accent="#d8b4fe"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M5 3h10M5 17h10M6 3c0 4 4 5 4 7s-4 3-4 7M14 3c0 4-4 5-4 7s4 3 4 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.magnet && (
                <AbilityChip
                  label={`Magnet [X/V] ${hud.magnetMode === 'attract' ? '+' : hud.magnetMode === 'repel' ? '−' : t('common.ready')}`}
                  keyCap="X"
                  ready
                  active={hud.magnetMode !== 'off'}
                  ratio={1}
                  accent={hud.magnetMode === 'repel' ? '#f472b6' : '#8deaff'}
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M5 5v5a5 5 0 0 0 10 0V5M4 5h3M13 5h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.doubleJump && (
                <AbilityChip
                  label={`2x ${hud.airJumpReady ? t('common.ready') : '—'}`}
                  keyCap="2x"
                  ready={hud.airJumpReady}
                  ratio={hud.airJumpReady ? 1 : 0.15}
                  accent="#a8f5d6"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M5 14l5-5 5 5M5 9l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                />
              )}
              {hud.abilities.hacking && (
                <AbilityChip
                  label={`${t('hud.hack.link')} [H] ${hud.hackingActive ? `${hud.hackingBattery.toFixed(1)}s` : hud.hackingCooldown > 0 ? `${hud.hackingCooldown.toFixed(1)}s` : t('common.ready')}`}
                  keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'hack') : 'H'}
                  ready={hud.hackingCooldown <= 0}
                  active={hud.hackingActive || hud.hackingReady}
                  ratio={hackRatio}
                  accent="#38f9d7"
                  icon={
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M2.5 10s3-5 7.5-5 7.5 5 7.5 5-3 5-7.5 5-7.5-5-7.5-5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <circle cx="10" cy="10" r="2.2" fill="currentColor" />
                    </svg>
                  }
                />
              )}
            </div>
            </div>
          </>
);
