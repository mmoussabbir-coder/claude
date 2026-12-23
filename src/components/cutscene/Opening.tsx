// A performance opens: the house is dark, somebody knocks three times, and its name comes up.

import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../../game/audio';
import { useStyle } from '../styles/look';

interface Props { number: string; title: string; subtitle?: string; gap: number; cane?: boolean; onDone: () => void }

const DARK = 0.7;
const SHOWN = 2.6;

export const Opening: React.FC<Props> = ({ number, title, subtitle, gap, cane, onDone }) => {
  const style = useStyle();
  const [knocks, setKnocks] = useState(0);
  const [lit, setLit] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const timers: number[] = [];
    const at = (s: number, f: () => void) => timers.push(window.setTimeout(f, s * 1000));
    for (let i = 0; i < 3; i++)
      at(DARK + i * gap, () => {
        audioEngine.init();
        audioEngine.knock(cane);
        setKnocks(i + 1);
      });
    const name = DARK + 2 * gap + 0.75;
    at(name, () => setLit(true));
    at(name + SHOWN, () => done.current());
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [gap, cane]);
  return (
    <div className={`op op-${style}`} data-lit={lit}>
      <div className="op-dots" aria-hidden="true">
        {[1, 2, 3].map((i) => <span key={i} data-on={knocks >= i} />)}
      </div>
      <div className="op-name">
        <p>{number}</p>
        <h2>{title}</h2>
        {subtitle && <p className="op-sub">{subtitle}</p>}
      </div>
    </div>
  );
};
