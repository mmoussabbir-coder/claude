import { ABILITY_LABELS } from './simulation';
import { t } from './i18n';
import type { AbilityKey } from './types';

/** The abilities of the campaign, whose title and subtitle are translated. */
const TOLD = ['gravityFlip', 'dash', 'envers', 'freeze'] as const;

/** Ability title, subtitle and colour. */
export function abilityLabel(key: AbilityKey) {
  const meta = ABILITY_LABELS[key];
  const told = TOLD.find((k) => k === key);
  return told ? { ...meta, title: t(`ability.${told}.title`), subtitle: t(`ability.${told}.subtitle`) } : meta;
}
