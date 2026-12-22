// What can be done to a room, from a right click on it or from its panel; and to the empty ground.

import React from 'react';
import { ClipboardCopy, ClipboardPaste, Copy, Flag, Pencil, Play, Plus, RotateCcw, Trash2, Users } from 'lucide-react';
import { MenuItem, MenuLine, Popover } from './ui';

const ICON = 'w-4 h-4';

export const RoomMenu: React.FC<{
  name: string;
  x: number;
  y: number;
  isStart: boolean;
  canPaste: boolean;
  canDelete: boolean;
  onClose: () => void;
  onOpen: () => void;
  onPlay: () => void;
  onPlayTogether?: () => void;
  onDuplicate: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onMakeStart: () => void;
  onRestore?: () => void;
  onDelete: () => void;
}> = (p) => {
  const run = (fn: () => void) => () => {
    p.onClose();
    fn();
  };
  return (
    <Popover label={p.name} onClose={p.onClose} style={{ left: p.x, top: p.y }} className="fixed w-[264px]">
      <MenuItem icon={<Pencil className={ICON} />} keys="Double-clic" onClick={run(p.onOpen)}>
        Ouvrir
      </MenuItem>
      <MenuItem icon={<Play className={ICON} />} onClick={run(p.onPlay)}>
        Jouer ici
      </MenuItem>
      {p.onPlayTogether && (
        <MenuItem icon={<Users className={ICON} />} onClick={run(p.onPlayTogether)}>
          Jouer ici à plusieurs
        </MenuItem>
      )}
      <MenuLine />
      <MenuItem icon={<Copy className={ICON} />} keys="Ctrl+D" onClick={run(p.onDuplicate)}>
        Dupliquer
      </MenuItem>
      <MenuItem icon={<ClipboardCopy className={ICON} />} keys="Ctrl+C" onClick={run(p.onCopy)}>
        Copier
      </MenuItem>
      <MenuItem icon={<ClipboardPaste className={ICON} />} keys="Ctrl+V" disabled={!p.canPaste} onClick={run(p.onPaste)}>
        Coller à côté
      </MenuItem>
      <MenuLine />
      <MenuItem icon={<Flag className={ICON} />} disabled={p.isStart} onClick={run(p.onMakeStart)}>
        Commencer le monde ici
      </MenuItem>
      {p.onRestore && (
        <MenuItem icon={<RotateCcw className={ICON} />} onClick={run(p.onRestore)}>
          Remettre comme dans le jeu
        </MenuItem>
      )}
      <MenuItem icon={<Trash2 className={ICON} />} danger keys="Suppr" disabled={!p.canDelete} title={p.canDelete ? undefined : 'Un monde garde au moins une salle'} onClick={run(p.onDelete)}>
        Supprimer
      </MenuItem>
    </Popover>
  );
};

export const GroundMenu: React.FC<{ x: number; y: number; canPaste: boolean; onClose: () => void; onAdd: () => void; onPaste: () => void }> = ({ x, y, canPaste, onClose, onAdd, onPaste }) => (
  <Popover label="Carte" onClose={onClose} style={{ left: x, top: y }} className="fixed w-[248px]">
    <MenuItem
      icon={<Plus className={ICON} />}
      onClick={() => {
        onClose();
        onAdd();
      }}
    >
      Ajouter une salle ici
    </MenuItem>
    <MenuItem
      icon={<ClipboardPaste className={ICON} />}
      disabled={!canPaste}
      onClick={() => {
        onClose();
        onPaste();
      }}
    >
      Coller la salle ici
    </MenuItem>
  </Popover>
);
