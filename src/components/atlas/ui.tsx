// The few shapes the whole Atlas is made of. One accent (mint), hairlines instead of boxes, nothing
// under 12 px.

import React, { useEffect, useRef } from 'react';
import { ChevronDown, X } from 'lucide-react';

export const INK = 'text-[#eaf1ff]';
export const DIM = 'text-[#9dadd6]';
export const LINE = 'border-[#94aae6]/14';
export const FIELD =
  'w-full rounded-lg bg-[#070b19] border border-[#94aae6]/18 px-3 text-[13px] text-[#eaf1ff] placeholder:text-[#7485b3] hover:border-[#94aae6]/35 focus:outline-none focus:border-[#8affc8]';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#8affc8]';

export const IconButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; hint?: string; on?: boolean }
> = ({ label, hint, on, className = '', children, ...rest }) => (
  <button
    type="button"
    aria-label={label}
    title={hint ? `${label} (${hint})` : label}
    className={`w-9 h-9 shrink-0 grid place-items-center rounded-lg cursor-pointer disabled:opacity-30 disabled:cursor-default ${FOCUS} ${
      on ? 'bg-[#1b2750] text-white' : 'text-[#b9c8ee] enabled:hover:bg-[#172144] enabled:hover:text-white'
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

/** strong = the one thing to do; quiet = everything else. */
export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'strong' | 'solid' | 'quiet' }> = ({
  tone = 'solid',
  className = '',
  children,
  ...rest
}) => (
  <button
    type="button"
    className={`h-9 px-3.5 inline-flex items-center justify-center gap-2 rounded-lg text-[13px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-default ${FOCUS} ${
      tone === 'strong'
        ? 'bg-[#8affc8] text-[#07131e] enabled:hover:bg-[#a9ffd8]'
        : tone === 'solid'
          ? 'bg-[#1c2850] text-[#eaf1ff] enabled:hover:bg-[#26356a]'
          : 'text-[#c9d6f7] enabled:hover:bg-[#172144] enabled:hover:text-white'
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

/**
 * Closes a floating piece on Escape or on a press outside. data-atlas-layer also tells the editor's
 * controller code that B must close this instead of doing nothing.
 */
export function useDismiss(ref: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      // The button that opened it closes it by itself.
      if (ref.current?.contains(target) || target.closest?.('[data-opener][aria-expanded="true"]')) return;
      closeRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      closeRef.current();
      opener?.focus?.({ preventScroll: true });
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [ref]);
}

export const Popover: React.FC<{
  label: string;
  onClose: () => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ label, onClose, className = '', style, children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useDismiss(ref, onClose);
  // A menu opened by right click near an edge stays on the screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = Math.min(0, window.innerWidth - 8 - r.right) || Math.max(0, 8 - r.left);
    const dy = Math.min(0, window.innerHeight - 8 - r.bottom) || Math.max(0, 8 - r.top);
    if (dx || dy) el.style.translate = `${dx}px ${dy}px`;
  }, []);
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      data-atlas-layer="true"
      style={style}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className={`z-50 rounded-xl bg-[#141d3e] ring-1 ring-[#94aae6]/20 shadow-[0_18px_50px_rgba(0,0,0,0.55)] p-1.5 ${INK} ${className}`}
    >
      {children}
    </div>
  );
};

export const MenuItem: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { icon?: React.ReactNode; keys?: string; danger?: boolean; checked?: boolean }
> = ({ icon, keys, danger, checked, className = '', children, ...rest }) => (
  <button
    type="button"
    role={checked === undefined ? undefined : 'switch'}
    aria-checked={checked}
    className={`w-full min-h-9 px-2.5 py-1.5 flex items-center gap-2.5 rounded-lg text-left text-[13px] cursor-pointer disabled:opacity-35 disabled:cursor-default ${FOCUS} ${
      danger ? 'text-[#ff9db5] enabled:hover:bg-[#3a1830]' : 'enabled:hover:bg-[#22305f]'
    } ${className}`}
    {...rest}
  >
    {icon !== undefined && <span className={`w-4 shrink-0 grid place-items-center ${danger ? '' : 'text-[#9dadd6]'}`}>{icon}</span>}
    <span className="flex-1 min-w-0">{children}</span>
    {keys && <span className="text-[12px] text-[#8b9bc8]">{keys}</span>}
    {checked !== undefined && <Knob on={checked} />}
  </button>
);

export const MenuLine: React.FC = () => <div className={`my-1.5 mx-2.5 border-t ${LINE}`} />;

const Knob: React.FC<{ on: boolean }> = ({ on }) => (
  <span aria-hidden="true" className={`w-8 h-[18px] rounded-full p-0.5 shrink-0 transition-colors ${on ? 'bg-[#8affc8]' : 'bg-[#33416f]'}`}>
    <span className={`block w-3.5 h-3.5 rounded-full transition-transform ${on ? 'translate-x-3.5 bg-[#07131e]' : 'bg-[#c0cdf0]'}`} />
  </span>
);

export const Switch: React.FC<{ on: boolean; onChange: (on: boolean) => void; label: string; children?: React.ReactNode }> = ({ on, onChange, label, children }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    title={label}
    onClick={() => onChange(!on)}
    className={`flex items-center gap-3 rounded-lg cursor-pointer ${FOCUS}`}
  >
    {children}
    <Knob on={on} />
  </button>
);

/** A section that stays folded until it is needed; the panel remembers which ones are open. */
export const Fold: React.FC<{ title: string; count?: number; open: boolean; onToggle: () => void; children: React.ReactNode }> = ({ title, count, open, onToggle, children }) => (
  <section className={`border-t ${LINE}`}>
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className={`w-full h-11 px-5 flex items-center gap-2 text-[13px] font-semibold cursor-pointer hover:bg-white/[0.03] ${INK} ${FOCUS}`}
    >
      <span className="flex-1 text-left">
        {title}
        {count !== undefined && <span className={`ml-2 font-normal ${DIM}`}>{count}</span>}
      </span>
      <ChevronDown className={`w-4 h-4 ${DIM} transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <div className="px-5 pb-5 space-y-3">{children}</div>}
  </section>
);

export const Label: React.FC<{ text: string; children: React.ReactNode }> = ({ text, children }) => (
  <label className="block">
    <span className={`block mb-1.5 text-[12px] ${DIM}`}>{text}</span>
    {children}
  </label>
);

export const Dialog: React.FC<{ title: string; onClose: () => void; width?: string; children: React.ReactNode }> = ({ title, onClose, width = 'max-w-xl', children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useDismiss(ref, onClose);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#04060f]/75 p-4">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-atlas-layer="true"
        className={`w-full ${width} max-h-full flex flex-col rounded-2xl bg-[#111936] ring-1 ring-[#94aae6]/20 shadow-2xl ${INK}`}
      >
        <div className="flex items-center justify-between pl-6 pr-4 pt-4 pb-2">
          <h2 className="font-display text-[18px] font-semibold">{title}</h2>
          <IconButton label="Fermer" onClick={onClose}>
            <X className="w-4 h-4" />
          </IconButton>
        </div>
        <div className="px-6 pb-6 min-h-0 overflow-y-auto gp-scroll">{children}</div>
      </div>
    </div>
  );
};
