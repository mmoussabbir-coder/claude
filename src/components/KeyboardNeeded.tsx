// A link is often opened on a phone first. The game has no buttons on the screen: better to say so than to let the
// player tap a picture.

import React, { useState } from 'react';
import { pick, useLang } from '../game/i18n';

const onTouchOnly = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: none) and (pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;

export const KeyboardNeeded: React.FC = () => {
  useLang();
  const [open, setOpen] = useState(onTouchOnly);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={pick(['Il faut un clavier', 'A keyboard is needed'])} className="fixed inset-0 z-[70] flex items-center justify-center bg-[#17151a] text-[#f3ead6] p-6 pointer-events-auto">
      <div className="max-w-sm space-y-4 text-center">
        <h2 className="font-display text-3xl font-bold leading-tight">{pick(['Ouvre-moi sur un ordinateur', 'Open me on a computer'])}</h2>
        <p className="text-base leading-relaxed">
          {pick(['La Doublure se joue au clavier ou à la manette. Envoie-toi le lien et ouvre-le sur un ordinateur : il n’y a rien à installer.', 'Understudy is played with a keyboard or a controller. Send yourself the link and open it on a computer: there is nothing to install.'])}
        </p>
        <button type="button" onClick={() => setOpen(false)} className="h-11 px-4 text-sm underline underline-offset-4 cursor-pointer">
          {pick(['J’ai une manette ou un clavier branché', 'I have a controller or a keyboard connected'])}
        </button>
      </div>
    </div>
  );
};
