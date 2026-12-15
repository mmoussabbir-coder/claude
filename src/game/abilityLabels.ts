import { ABILITY_LABELS } from './simulation';
import { t } from './i18n';
import type { AbilityKey } from './types';

/** Ability title, subtitle and colour; the two campaign abilities are translated. */
export function abilityLabel(key: AbilityKey) {
  const meta = ABILITY_LABELS[key];
  return key === 'gravityFlip' || key === 'dash'
    ? { ...meta, title: t(`ability.${key}.title`), subtitle: t(`ability.${key}.subtitle`) }
    : meta;
}