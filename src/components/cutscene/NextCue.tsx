import React from 'react';
import { t } from '../../game/i18n';

/** "Space" in the corner of the box, once the sentence is complete. Its place is kept meanwhile. */
export const NextCue: React.FC<{ shown: boolean }> = ({ shown }) => (
  <span className={`mt-1 self-end text-[13px] font-bold leading-none opacity-70 ${shown ? 'animate-pulse' : 'invisible'}`}>{t('cs.next')} ▸</span>
);
