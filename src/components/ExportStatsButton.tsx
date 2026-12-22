import React, { useState } from 'react';
import { t } from '../game/i18n';

/** Inside another page (a preview frame) the browser blocks downloads: the stats are copied instead. */
export const STATS_ARE_COPIED = typeof window !== 'undefined' && window.self !== window.top;

/** Gives the player their deaths and time per room, and says so once it is done. */
export const ExportStatsButton: React.FC<{ onExport: () => Promise<boolean>; className: string }> = ({ onExport, className }) => {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const label = state === 'done' ? 'chapter.exportDone' : state === 'failed' ? 'chapter.exportFailed' : STATS_ARE_COPIED ? 'chapter.exportCopy' : 'chapter.export';
  return (
    <button type="button" className={className} onClick={() => void onExport().then((ok) => setState(ok ? 'done' : 'failed'))}>
      {t(label)}
    </button>
  );
};
