import React, { useEffect, useState } from 'react';
import { Clock, FolderOpen, Pencil, Play, Plus, Skull, Sparkles, Trash2, Check, X } from 'lucide-react';
import { countShards } from '../game/chapterStats';
import { useLang } from '../game/i18n';
import { MAX_SAVE_SLOTS, type SaveSlotRecord } from '../game/storage';
import type { WorldData } from '../game/types';

function formatSlotTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

function formatLastPlayed(ms: number, fr: boolean): string {
  if (!ms) return '';
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return fr ? 'À l’instant' : 'Just now';
  if (diffMin < 60) return fr ? `Il y a ${diffMin} min` : `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return fr ? `Il y a ${diffH} h` : `${diffH}h ago`;
  return new Date(ms).toLocaleDateString(fr ? 'fr-FR' : 'en-US', { month: 'short', day: 'numeric' });
}

function countCollectedShards(world: WorldData, slot: SaveSlotRecord): number {
  const deltas = slot.save.roomDeltas;
  if (!deltas) return 0;
  return countShards(world, deltas, Object.keys(deltas)).got;
}

interface SaveSlotsModalProps {
  world: WorldData;
  slots: SaveSlotRecord[];
  activeSlotId: string | null;
  initialMode?: 'list' | 'create';
  onLoadSlot: (slotId: string) => void;
  onCreateSlot: (name: string) => void;
  onRenameSlot: (slotId: string, nextName: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onClose: () => void;
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  world,
  slots,
  activeSlotId,
  initialMode = 'list',
  onLoadSlot,
  onCreateSlot,
  onRenameSlot,
  onDeleteSlot,
  onClose,
}) => {
  const lang = useLang();
  const fr = lang === 'fr';
  const canCreate = slots.length < MAX_SAVE_SLOTS;

  const suggestedName = fr ? `Partie ${slots.length + 1}` : `Run ${slots.length + 1}`;
  const [creating, setCreating] = useState(initialMode === 'create' && canCreate);
  const [newName, setNewName] = useState(suggestedName);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) return;
    onCreateSlot(newName.trim() || suggestedName);
  };

  const handleCommitRename = (slotId: string) => {
    const trimmed = editDraft.trim();
    if (trimmed) onRenameSlot(slotId, trimmed);
    setEditingId(null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (editingId) {
        setEditingId(null);
      } else if (confirmDeleteId) {
        setConfirmDeleteId(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [editingId, confirmDeleteId, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/88 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={fr ? 'Sauvegardes' : 'Save files'}
        className="w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden rounded-xl bg-[#0c1228] border border-[#3e4f96]/85 shadow-[0_24px_72px_rgba(2,4,14,0.92)] animate-gp-modal-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1f2952] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FolderOpen className="w-4 h-4 text-[#8affc8] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold tracking-wide text-white uppercase leading-tight">
                {creating
                  ? (fr ? 'Nouvelle sauvegarde' : 'New save file')
                  : (fr ? 'Sauvegardes' : 'Save files')}
              </h2>
              <div className="text-[11px] font-mono-tabular text-[#7d91c2]">
                {slots.length} / {MAX_SAVE_SLOTS} · {fr ? 'Toutes vos parties sont conservées' : 'All runs are kept safely'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={fr ? 'Fermer' : 'Close'}
            className="p-1.5 rounded-lg text-[#8ea1cf] hover:text-white hover:bg-[#162044] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Create new named save form */}
        {creating && canCreate && (
          <form onSubmit={handleSubmitCreate} className="px-6 py-4 bg-[#090f24] border-b border-[#243269] shrink-0 space-y-3">
            <label className="block">
              <span className="block text-[11px] font-mono-tabular uppercase tracking-wider text-[#8affc8] mb-1.5">
                {fr ? 'Nom de la nouvelle partie' : 'Name your new run'}
              </span>
              <input
                type="text"
                autoFocus
                maxLength={32}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={suggestedName}
                className="w-full h-10 px-3 rounded-lg bg-[#0d1530] border border-[#3e53a3] text-sm font-display font-semibold text-white placeholder-[#566a9e] focus:border-[#8affc8] focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#7f93c4]">
                {fr
                  ? 'Vos sauvegardes existantes ne seront pas effacées.'
                  : 'Existing saves will stay untouched.'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {slots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="h-9 px-3 rounded-lg text-xs font-display font-semibold uppercase tracking-wider text-[#9db0dc] hover:text-white cursor-pointer"
                  >
                    {fr ? 'Annuler' : 'Cancel'}
                  </button>
                )}
                <button
                  type="submit"
                  data-save-create-submit="true"
                  className="h-9 px-4 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#a6ffd6] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {fr ? 'Créer & Jouer' : 'Create & Play'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Saved slots list */}
        <div className="px-6 py-4 overflow-y-auto gp-scroll space-y-2.5 flex-1">
          {slots.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#7f93c4]">
              {fr ? 'Aucune sauvegarde pour le moment.' : 'No save files yet.'}
            </div>
          ) : (
            slots.map((slot) => {
              const room = world.rooms.find((r) => r.level.id === slot.save.currentRoomId);
              const rawName = room ? room.level.name : slot.save.currentRoomId;
              const shortRoom = rawName.includes('—') ? rawName.split('—').slice(1).join('—').trim() : rawName;
              const isActive = slot.id === activeSlotId;
              const isEditing = editingId === slot.id;
              const isConfirmingDel = confirmDeleteId === slot.id;
              const shards = countCollectedShards(world, slot);

              return (
                <div
                  key={slot.id}
                  data-save-slot={slot.id}
                  className={`rounded-lg border px-4 py-3 transition-colors ${
                    isActive
                      ? 'bg-[#101a3a] border-[#8affc8]/65'
                      : 'bg-[#090e21] border-[#222e5c] hover:border-[#3e53a3]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <form
                          className="flex items-center gap-1.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleCommitRename(slot.id);
                          }}
                        >
                          <input
                            type="text"
                            autoFocus
                            maxLength={32}
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            aria-label={fr ? 'Renommer la sauvegarde' : 'Rename save file'}
                            className="h-7 flex-1 min-w-0 px-2 rounded bg-[#0c142e] border border-[#8affc8] text-xs font-display font-semibold text-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label={fr ? 'Valider' : 'Confirm'}
                            className="p-1 rounded bg-[#8affc8] text-[#07131e] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label={fr ? 'Annuler' : 'Cancel'}
                            className="p-1 rounded text-[#8ea1cf] hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-display font-bold text-sm text-white truncate">
                            {slot.name}
                          </span>
                          {isActive && (
                            <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8affc8] shrink-0">
                              {fr ? 'Active' : 'Active'}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] font-mono-tabular text-[#8da3d4]">
                        <span className="truncate max-w-[160px] text-[#c3d3f5]">{shortRoom}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#6f86bd]" />
                          {formatSlotTime(slot.save.elapsedTime)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Skull className="w-3 h-3 text-[#ff8db5]/80" />
                          {slot.save.deaths ?? 0}
                        </span>
                        {shards > 0 && (
                          <span className="inline-flex items-center gap-1 text-[#8affc8]">
                            <Sparkles className="w-3 h-3" />
                            {shards}
                          </span>
                        )}
                        <span className="text-[#697db0]">{formatLastPlayed(slot.updatedAt, fr)}</span>
                      </div>
                    </div>

                    {/* Row actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isConfirmingDel ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(slot.id);
                              setEditDraft(slot.name);
                              setConfirmDeleteId(null);
                            }}
                            aria-label={`${fr ? 'Renommer' : 'Rename'} ${slot.name}`}
                            title={fr ? 'Renommer' : 'Rename'}
                            className="p-1.5 rounded-md text-[#7e93c4] hover:text-white hover:bg-[#192550] cursor-pointer transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(slot.id)}
                            aria-label={`${fr ? 'Supprimer' : 'Delete'} ${slot.name}`}
                            title={fr ? 'Supprimer' : 'Delete'}
                            className="p-1.5 rounded-md text-[#7e93c4] hover:text-[#ff6b8b] hover:bg-[#2a1627] cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            data-save-load={slot.id}
                            onClick={() => onLoadSlot(slot.id)}
                            className={`h-8 px-3 rounded-md font-display font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-[#8affc8] text-[#07131e] hover:bg-[#a6ffd6]'
                                : 'bg-[#172550] text-[#dce8ff] hover:bg-[#223670] hover:text-white'
                            }`}
                          >
                            <Play className="w-3 h-3 fill-current" />
                            {fr ? 'Jouer' : 'Load'}
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-7 px-2 rounded text-[11px] font-display font-semibold text-[#9db0dc] hover:text-white cursor-pointer"
                          >
                            {fr ? 'Non' : 'No'}
                          </button>
                          <button
                            type="button"
                            data-save-delete-confirm={slot.id}
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteSlot(slot.id);
                            }}
                            className="h-7 px-2.5 rounded bg-[#ff4b6e] text-white text-[11px] font-display font-bold uppercase cursor-pointer hover:bg-[#ff6685]"
                          >
                            {fr ? 'Suppr.' : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 bg-[#080c1d] border-t border-[#1f2952] shrink-0">
          {!creating ? (
            <button
              type="button"
              disabled={!canCreate}
              data-save-new-btn="true"
              onClick={() => {
                setNewName(fr ? `Partie ${slots.length + 1}` : `Run ${slots.length + 1}`);
                setCreating(true);
              }}
              className={`h-9 px-3.5 rounded-lg inline-flex items-center gap-1.5 font-display font-bold text-xs uppercase tracking-wider transition-colors ${
                canCreate
                  ? 'bg-[#8affc8] text-[#07131e] hover:bg-[#a6ffd6] cursor-pointer'
                  : 'bg-[#192140] text-[#5e71a1] cursor-not-allowed'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              {canCreate
                ? (fr ? 'Nouvelle partie' : 'New save')
                : (fr ? 'Limite atteinte (6)' : 'Slots full (6)')}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-[#121a38] border border-[#2a386b] text-[#c5d4f5] text-xs font-display font-semibold uppercase tracking-wider hover:text-white cursor-pointer"
          >
            {fr ? 'Retour' : 'Back'}
          </button>
        </div>
      </div>
    </div>
  );
};
