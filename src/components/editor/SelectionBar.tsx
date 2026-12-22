// What can be done with what is chosen, right above it.

import React from 'react';
import { Copy, CopyPlus, FlipHorizontal2, FlipVertical2, PaintBucket, Play, RotateCw, Trash2 } from 'lucide-react';

export interface SelectionBarProps {
  barRef: React.RefObject<HTMLDivElement | null>;
  onRotate?: () => void;
  onCopy?: () => void;
  onDuplicate?: () => void;
  onMirror?: (axis: 'h' | 'v') => void;
  onFill?: () => void;
  fillName?: string;
  onPlayHere?: () => void;
  onDelete?: () => void;
}

export const SelectionBar: React.FC<SelectionBarProps> = (p) => {
  const button = (label: string, title: string, Icon: React.FC<{ className?: string }>, act?: () => void, danger = false) =>
    act && (
      <button
        type="button"
        title={title}
        onClick={act}
        className={`h-[50px] min-w-[58px] px-1.5 flex flex-col items-center justify-center gap-1.5 rounded-lg text-[12px] leading-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8affc8] ${danger ? 'text-[#ff9db5] hover:bg-[#3a1830]' : 'text-[#d6e1fb] hover:bg-[#22305f] hover:text-white'}`}
      >
        <Icon className="w-[18px] h-[18px]" />
        {label}
      </button>
    );
  return (
    <div
      ref={p.barRef}
      role="toolbar"
      aria-label="Ce qui est choisi"
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute left-0 top-0 z-10 flex p-1 rounded-xl bg-[#141d3e] ring-1 ring-[#94aae6]/25 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
      style={{ visibility: 'hidden' }}
    >
      {button('Tourner', 'Tourner (R)', RotateCw, p.onRotate)}
      {button('Copier', 'Copier (Ctrl+C), pour coller ici ou dans une autre salle (Ctrl+V)', Copy, p.onCopy)}
      {button('Doubler', 'Doubler (Ctrl+D) : la copie suit la souris', CopyPlus, p.onDuplicate)}
      {button('Miroir', 'Échanger la gauche et la droite (H)', FlipHorizontal2, p.onMirror && (() => p.onMirror!('h')))}
      {button('Renverser', 'Échanger le haut et le bas (V)', FlipVertical2, p.onMirror && (() => p.onMirror!('v')))}
      {button('Remplir', `Remplir avec « ${p.fillName} » (G)`, PaintBucket, p.onFill)}
      {button('Jouer ici', 'Essayer la salle à partir d’ici (Maj+P)', Play, p.onPlayHere)}
      {button('Effacer', 'Effacer (Suppr)', Trash2, p.onDelete, true)}
    </div>
  );
};
