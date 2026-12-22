// The HUD of the first worlds: dark glass and lit chips.

import React from 'react';
import { padKeyCap } from '../../../game/controls';
import { t } from '../../../game/i18n';
import type { SoloHudProps } from '../types';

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
  return (
    <div
      className="relative flex items-center justify-center w-9 h-9 rounded-lg transition-transform duration-150"
      title={label}
      aria-label={label}
      style={{
        backgroundColor: active ? '#16204a' : '#0b1024',
        border: `1.5px solid ${active ? accent : ready ? `${accent}aa` : '#2a3463'}`,
        boxShadow: active
          ? `0 0 14px ${accent}66, inset 0 0 8px ${accent}33`
          : ready
          ? '0 4px 12px rgba(3, 6, 18, 0.72)'
          : 'inset 0 2px 6px rgba(0, 0, 0, 0.55)',
      }}
    >
      <span className="absolute inset-[2px] rounded-md overflow-hidden pointer-events-none" aria-hidden="true">
        <span
          className="block w-full h-full origin-bottom transition-transform duration-75"
          style={{ transform: `scaleY(${fill})`, backgroundColor: active ? `${accent}44` : ready ? `${accent}1f` : `${accent}24` }}
        />
      </span>
      <span className="relative z-10 flex items-center justify-center" style={{ color: active ? '#ffffff' : ready ? accent : '#5a6894' }}>
        {icon}
      </span>
      <span
        className="absolute -bottom-1.5 -right-1 px-1 py-[1px] rounded text-[9px] font-mono-tabular font-bold leading-none border"
        style={{
          backgroundColor: '#090d1f',
          borderColor: ready || active ? '#8affc888' : '#2a3463',
          color: ready || active ? '#effff8' : '#6b78a3',
        }}
      >
        {keyCap}
      </span>
    </div>
  );
};

export const NeonHud: React.FC<SoloHudProps> = ({ hud, padInfo, dashRatio, freezeRatio, slowRatio, hackRatio, slowKey, score, time, scorePop, shardPop, keyPop, healedIdx }) => (
          <>
            <div className="flex items-center gap-5 px-4 py-2.5 rounded-lg bg-[#0b1024]/92 border border-[#3a4780] shadow-[0_8px_24px_rgba(3,5,14,0.72)]">
              {hud.precision ? (
                <>
                  {/* Precision worlds: no hull and no score, only deaths and time */}
                  <div className="flex flex-col" aria-label={t('hud.deathsAria', { n: hud.deaths })}>
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.deaths')}</span>
                    <span className="inline-block text-xl font-bold font-mono-tabular text-white leading-none hud-text-stroke">{hud.deaths}</span>
                  </div>
                  <div className="w-px h-8 bg-[#2a3463]" />
                  <div className="flex flex-col" aria-label={t('hud.timeAria')}>
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.time')}</span>
                    <span className="inline-block text-xl font-bold font-mono-tabular text-white leading-none hud-text-stroke">{time}</span>
                  </div>
                </>
              ) : (
                <>
                  {/* Vitality sockets */}
                  <div className="flex flex-col gap-0.5" aria-label={t('hud.hullAria', { hp: hud.hp, max: hud.maxHp })}>
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.hull')}</span>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: hud.maxHp }).map((_, i) => (
                        <VitalitySocket
                          key={i}
                          filled={i < hud.hp}
                          dangerPulse={hud.hp === 1 && i === 0}
                          healPop={healedIdx === i}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="w-px h-8 bg-[#2a3463]" />

                  {/* Score hero numeral */}
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.score')}</span>
                    <span
                      className={`inline-block text-xl font-bold font-mono-tabular text-white leading-none hud-text-stroke ${
                        scorePop ? 'animate-gp-pop-bump text-[#8affc8]' : ''
                      }`}
                    >
                      {String(score).padStart(6, '0')}
                    </span>
                  </div>
                </>
              )}

              <div className="w-px h-8 bg-[#2a3463]" />

              {/* Shards & Keys */}
              <div className="flex items-center gap-4">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#8d9ec9]">{t('hud.shards')}</span>
                  <span
                    className={`inline-block text-base font-bold font-mono-tabular text-[#8affc8] leading-none ${
                      shardPop ? 'animate-gp-pop-bump' : ''
                    }`}
                  >
                    {hud.shardsCollected}/{hud.shardsTotal}
                  </span>
                </div>
                {hud.keys > 0 && (
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#ffd166]">{t('hud.keys')}</span>
                    <span
                      className={`inline-block text-base font-bold font-mono-tabular text-[#ffd166] leading-none ${
                        keyPop ? 'animate-gp-pop-bump' : ''
                      }`}
                    >
                      {hud.keys}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Active powers: one chip per ability, filled from the bottom by its charge */}
            <div className="flex items-center gap-2.5 pl-1" role="group" aria-label={t('hud.powersAria')}>
              <AbilityChip
                label={hud.inZeroG ? t('hud.zeroG') : t('hud.gravity', { dir: hud.gravDir === 1 ? t('hud.gravityDown') : t('hud.gravityUp') })}
                keyCap={padInfo ? padKeyCap(padInfo.family, padInfo.scheme, 'flip') : 'F'}
                ready={hud.abilities.gravityFlip || hud.inZeroG}
                active={hud.inZeroG || hud.gravDir === -1}
                ratio={1}
                accent={hud.inZeroG ? '#8affc8' : '#57d2ff'}
                icon={
                  <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                    {hud.inZeroG ? (
                      <>
                        <circle cx="10" cy="10" r="3.2" fill="currentColor" />
                        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                      </>
                    ) : hud.gravDir === 1 ? (
                      <path d="M10 3v12m0 0l-4-4m4 4l4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <path d="M10 17V5m0 0l-4 4m4-4l4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
                    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden="true">
                      <path d="M3 10h10m0 0l-3.5-3.5M13 10l-3.5 3.5M16 6v8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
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
          </>
);
