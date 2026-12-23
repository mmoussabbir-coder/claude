import React from 'react';
import {
  ArrowLeft,
  Brush,
  Compass,
  Eraser,
  FileJson,
  Globe,
  Plus,
  Grid3X3,
  Layers,
  Maximize2,
  MousePointer,
  PaintBucket,
  Pipette,
  Play,
  Redo2,
  RotateCw,
  Save,
  Share2,
  Sliders,
  Square,
  Shapes,
  Sun,
  Undo2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { editorPadHintLabels, type EditorHubTab } from '../game/editorGamepad';
import type { PadFamily } from '../game/controls';
import { DRAFT_TEMPLATES, type DraftSummary, type StudioWorldChoice } from '../game/studioWorlds';
import { roomNavigation } from '../game/worldSchema';
import {
  PALETTE_ITEMS,
  ZONE_LIST,
  type AbilityKey,
  type EditorTool,
  type LevelData,
  type PaletteCategory,
  type PaletteItem,
  type Rotation,
  type WorldData,
  type ZoneId,
} from '../game/types';

const CATEGORIES: ReadonlyArray<{ id: PaletteCategory; label: string }> = [
  { id: 'terrain', label: 'Terrain' },
  { id: 'hazards', label: 'Hazards' },
  { id: 'wiring', label: 'Wiring' },
  { id: 'objects', label: 'Objects' },
  { id: 'enemies', label: 'Enemies' },
];

const HUB_TABS: ReadonlyArray<{ id: EditorHubTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'blocks', label: 'Blocs', icon: Layers },
  { id: 'tools', label: 'Outils', icon: Brush },
  { id: 'worlds', label: 'Salles & Mondes', icon: Compass },
  { id: 'settings', label: 'Paramètres', icon: Sliders },
];

const ABILITY_CHIPS: ReadonlyArray<{ key: AbilityKey; label: string }> = [
  { key: 'gravityFlip', label: 'Gravité' },
  { key: 'dash', label: 'Dash' },
  { key: 'freeze', label: 'Gel' },
  { key: 'slowTime', label: 'Ralenti' },
  { key: 'envers', label: 'Envers du décor' },
  { key: 'magnet', label: 'Aimant' },
  { key: 'doubleJump', label: 'Double saut' },
  { key: 'hacking', label: 'Hack' },
];

const TOOL_CHIPS: ReadonlyArray<{ id: EditorTool; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'brush', label: 'Pinceau', icon: Brush },
  { id: 'erase', label: 'Gomme', icon: Eraser },
  { id: 'rect', label: 'Rectangle', icon: Square },
  { id: 'fill', label: 'Remplir', icon: PaintBucket },
  { id: 'select', label: 'Sélection', icon: MousePointer },
  { id: 'rotate', label: 'Pivoter', icon: RotateCw },
  { id: 'eyedropper', label: 'Pipette', icon: Pipette },
];

interface EditorQuickHubProps {
  tab: EditorHubTab;
  onChangeTab: (tab: EditorHubTab) => void;
  family: PadFamily;
  category: PaletteCategory;
  onChangeCategory: (cat: PaletteCategory) => void;
  selectedId: string;
  recentIds: string[];
  renderPaletteIcon: (item: PaletteItem) => React.ReactNode;
  onPickItem: (item: PaletteItem) => void;
  tool: EditorTool;
  onPickTool: (tool: EditorTool) => void;
  brushRotation: Rotation;
  onSetRotation: (rot: Rotation) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFitView: () => void;
  onPlayRoom: () => void;
  onPlayWorld?: () => void;
  onOpenMulti: () => void;
  onSave: () => void;
  onOpenShare: () => void;
  onOpenJson: () => void;
  onOpenAtlas: () => void;
  onOpenFullSettings: () => void;
  onExit: () => void;
  level: LevelData;
  showGrid: boolean;
  showWiring: boolean;
  showLighting: boolean;
  /** The room in plain blocks; undefined when it already is (first look). */
  plainView?: boolean;
  showMpPreview: boolean;
  onToggleGrid: () => void;
  onToggleWiring: () => void;
  onToggleLighting: () => void;
  onTogglePlainView: () => void;
  onToggleMpPreview: () => void;
  stylePicker: React.ReactNode;
  onSetZone: (zone: ZoneId) => void;
  onToggleAbility: (key: AbilityKey) => void;
  world: WorldData | null;
  campaignMode?: boolean;
  drafts?: DraftSummary[];
  onSelectRoom?: (roomId: string) => void;
  onOpenWorld?: (choice: StudioWorldChoice) => void;
  onClose: () => void;
}

export const EditorQuickHub: React.FC<EditorQuickHubProps> = ({
  tab,
  onChangeTab,
  family,
  category,
  onChangeCategory,
  selectedId,
  recentIds,
  renderPaletteIcon,
  onPickItem,
  tool,
  onPickTool,
  brushRotation,
  onSetRotation,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onFitView,
  onPlayRoom,
  onPlayWorld,
  onOpenMulti,
  onSave,
  onOpenShare,
  onOpenJson,
  onOpenAtlas,
  onOpenFullSettings,
  onExit,
  level,
  showGrid,
  showWiring,
  showLighting,
  plainView,
  showMpPreview,
  onToggleGrid,
  onToggleWiring,
  onToggleLighting,
  onTogglePlainView,
  onToggleMpPreview,
  stylePicker,
  onSetZone,
  onToggleAbility,
  world,
  campaignMode,
  drafts,
  onSelectRoom,
  onOpenWorld,
  onClose,
}) => {
  const hints = editorPadHintLabels(family);
  const categoryItems = PALETTE_ITEMS.filter((i) => i.category === category);
  const recentItems = recentIds
    .map((id) => PALETTE_ITEMS.find((p) => p.id === id))
    .filter((p): p is PaletteItem => Boolean(p))
    .slice(0, 6);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#050814]/80 p-4 animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu rapide éditeur"
        data-editor-hub="true"
        className="w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden rounded-xl bg-[#0c1228] border border-[#3e53a3] shadow-[0_24px_80px_rgba(2,4,14,0.92)] animate-gp-modal-in"
      >
        {/* Header with 4 LB/RB tabs */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#090e22] border-b border-[#222e5c] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#142047] border border-[#32458a] text-[10px] font-mono-tabular font-bold text-[#8affc8]">
              {hints.prevTool}
            </span>
            {HUB_TABS.map((tItem) => {
              const Icon = tItem.icon;
              const active = tab === tItem.id;
              return (
                <button
                  key={tItem.id}
                  type="button"
                  data-hub-tab={tItem.id}
                  onClick={() => onChangeTab(tItem.id)}
                  className={`h-9 px-3 rounded-lg inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#8affc8] text-[#07131e]'
                      : 'bg-[#121a38] text-[#9eb2de] hover:text-white border border-[#243266]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tItem.label}
                </button>
              );
            })}
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#142047] border border-[#32458a] text-[10px] font-mono-tabular font-bold text-[#8affc8]">
              {hints.nextTool}
            </span>
          </div>
          <button
            type="button"
            data-pad-skip-default="true"
            onClick={onClose}
            aria-label="Fermer le menu rapide"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#141d3d] border border-[#2d3b70] text-[#9bb0dc] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto gp-scroll p-4 space-y-4">
          {tab === 'blocks' && (
            <>
              {/* Recent strip for instant swap */}
              {recentItems.length > 0 && (
                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-1.5">
                    Récents
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {recentItems.map((item) => {
                      const active = item.id === selectedId;
                      return (
                        <button
                          key={`rec-${item.id}`}
                          type="button"
                          onClick={() => onPickItem(item)}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left cursor-pointer ${
                            active
                              ? 'bg-[#17284d] border-[#8affc8] text-white'
                              : 'bg-[#090e21] border-[#232f5e] text-[#c3d3f5] hover:border-[#4c62b5]'
                          }`}
                        >
                          {renderPaletteIcon(item)}
                          <span className="text-[11px] font-semibold truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Category selector (LT/RT cycles categories!) */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#6f84b5] mr-1">
                  {hints.undo}/{hints.redo} Catégorie :
                </span>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    data-hub-cat={cat.id}
                    onClick={() => onChangeCategory(cat.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
                      category === cat.id
                        ? 'bg-[#1b3456] border border-[#38f9d7] text-[#8affc8]'
                        : 'bg-[#111834] border border-[#243266] text-[#9eb2de] hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Fast 2D grid of blocks */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {categoryItems.map((item, idx) => {
                  const active = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-start={active || (idx === 0 && !categoryItems.some((c) => c.id === selectedId)) ? 'true' : undefined}
                      onClick={() => onPickItem(item)}
                      className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border text-center cursor-pointer ${
                        active
                          ? 'bg-[#18274f] border-[#8affc8] text-white shadow-[0_0_16px_rgba(138,255,200,0.22)]'
                          : 'bg-[#090e21] border-[#222e5c] text-[#c7d6f7] hover:border-[#4e64b8]'
                      }`}
                    >
                      {renderPaletteIcon(item)}
                      <span className="text-[11px] font-semibold leading-tight line-clamp-2">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'tools' && (
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                  Outils de dessin
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TOOL_CHIPS.map((tc) => {
                    const Icon = tc.icon;
                    const active = tool === tc.id;
                    return (
                      <button
                        key={tc.id}
                        type="button"
                        data-start={active ? 'true' : undefined}
                        onClick={() => {
                          onPickTool(tc.id);
                          onClose();
                        }}
                        className={`h-12 px-3 rounded-xl border flex items-center justify-center gap-2 font-display font-bold text-xs uppercase tracking-wider cursor-pointer ${
                          active
                            ? 'bg-[#8affc8] border-[#8affc8] text-[#07131e]'
                            : 'bg-[#0f1633] border-[#293870] text-[#d5e3ff] hover:border-[#5b74cc]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {tc.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                    Orientation du pinceau
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 1, 2, 3] as Rotation[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => onSetRotation(r)}
                        className={`h-10 rounded-lg border font-mono-tabular text-xs font-bold cursor-pointer ${
                          brushRotation === r
                            ? 'bg-[#172840] border-[#8affc8] text-[#8affc8]'
                            : 'bg-[#0f1633] border-[#293870] text-[#b4c6eb]'
                        }`}
                      >
                        {r * 90}° {['↑', '→', '↓', '←'][r]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                    Historique &amp; Vue
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={!canUndo}
                      onClick={onUndo}
                      className="h-10 rounded-lg bg-[#0f1633] border border-[#293870] text-xs font-display font-bold text-[#d5e3ff] inline-flex items-center justify-center gap-1 disabled:opacity-35 cursor-pointer"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={!canRedo}
                      onClick={onRedo}
                      className="h-10 rounded-lg bg-[#0f1633] border border-[#293870] text-xs font-display font-bold text-[#d5e3ff] inline-flex items-center justify-center gap-1 disabled:opacity-35 cursor-pointer"
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                      Rétablir
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onFitView();
                        onClose();
                      }}
                      className="h-10 rounded-lg bg-[#0f1633] border border-[#293870] text-xs font-display font-bold text-[#d5e3ff] inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      Cadrer
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                  Actions rapides
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={onPlayRoom}
                    className="gp-btn-glow h-11 px-3 rounded-xl bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Tester la salle
                  </button>
                  {onPlayWorld && (
                    <button
                      type="button"
                      onClick={onPlayWorld}
                      className="h-11 px-3 rounded-xl bg-[#142947] border border-[#38f9d7] text-[#38f9d7] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Tester le monde
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMulti();
                    }}
                    className="h-11 px-3 rounded-xl bg-[#142847] border border-[#57d2ff]/80 text-[#57d2ff] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Multijoueur
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSave();
                      onClose();
                    }}
                    className="h-11 px-3 rounded-xl bg-[#172447] border border-[#4b59a5] text-white font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Sauvegarder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenShare();
                    }}
                    className="h-11 px-3 rounded-xl bg-[#241c3d] border border-[#facc15]/70 text-[#ffe784] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Partager / Codes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenJson();
                    }}
                    className="h-11 px-3 rounded-xl bg-[#141c3b] border border-[#324078] text-[#c9d8f8] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    JSON
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'worlds' && (
            <div className="space-y-4">
              {world && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4]">
                      Monde actif
                    </div>
                    <div className="font-display font-bold text-base text-white">{world.name}</div>
                  </div>
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => {
                      onOpenAtlas();
                      onClose();
                    }}
                    className="gp-btn-glow h-10 px-4 rounded-xl bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    Ouvrir l’Atlas
                  </button>
                </div>
              )}

              {/* Fast Previous / Next room stepper (matches LT/RT on gamepad) */}
              {world && onSelectRoom && (() => {
                const nav = roomNavigation(world, level.id);
                const shortName = (n: string) => (n.includes('—') ? n.split('—').slice(1).join('—').trim() : n);
                const roomIdx = world.rooms.findIndex((r) => r.level.id === level.id);
                return (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-2 rounded-xl bg-[#090e21] border border-[#243266]">
                    <button
                      type="button"
                      data-hub-room-nav="prev"
                      disabled={!nav.prev}
                      onClick={() => {
                        if (!nav.prev) return;
                        onSelectRoom(nav.prev.roomId);
                      }}
                      className="h-10 px-3 rounded-lg border border-[#3a4d8f] bg-[#111938] text-[#d5e3ff] text-xs font-mono-tabular inline-flex items-center justify-start gap-2 min-w-0 cursor-pointer hover:border-[#8affc8] disabled:opacity-35 disabled:cursor-default"
                    >
                      <span className="px-1.5 py-0.5 rounded bg-[#18274f] text-[10px] font-bold text-[#57d2ff] shrink-0">
                        {hints.undo}
                      </span>
                      <span className="truncate">‹ {nav.prev ? shortName(nav.prev.name) : 'Début'}</span>
                    </button>
                    <div className="px-2 text-center">
                      <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4]">
                        Salle
                      </div>
                      <div className="text-xs font-mono-tabular font-bold text-[#8affc8]">
                        {roomIdx >= 0 ? roomIdx + 1 : '—'} / {world.rooms.length}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-hub-room-nav="next"
                      disabled={!nav.next}
                      onClick={() => {
                        if (!nav.next) return;
                        onSelectRoom(nav.next.roomId);
                      }}
                      className="h-10 px-3 rounded-lg border border-[#3a4d8f] bg-[#111938] text-[#d5e3ff] text-xs font-mono-tabular inline-flex items-center justify-end gap-2 min-w-0 cursor-pointer hover:border-[#8affc8] disabled:opacity-35 disabled:cursor-default"
                    >
                      <span className="truncate">{nav.next ? shortName(nav.next.name) : 'Fin'} ›</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#18274f] text-[10px] font-bold text-[#57d2ff] shrink-0">
                        {hints.redo}
                      </span>
                    </button>
                  </div>
                );
              })()}

              {/* Jump straight to any room in the current world */}
              {world && onSelectRoom && (
                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                    Salles du monde ({world.rooms.length})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto gp-scroll pr-1">
                    {world.rooms.map((r) => {
                      const active = r.level.id === level.id;
                      const shortName = r.level.name.includes('—')
                        ? r.level.name.split('—').slice(1).join('—').trim()
                        : r.level.name;
                      return (
                        <button
                          key={r.level.id}
                          type="button"
                          onClick={() => {
                            onSelectRoom(r.level.id);
                            onClose();
                          }}
                          className={`h-9 px-2.5 rounded-lg border text-left text-[11px] font-mono-tabular truncate cursor-pointer ${
                            active
                              ? 'bg-[#18274f] border-[#8affc8] text-[#8affc8] font-bold'
                              : 'bg-[#090e21] border-[#222e5c] text-[#c7d6f7] hover:border-[#4c62b5]'
                          }`}
                        >
                          {shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Switch between Campaign / Drafts / Templates */}
              {onOpenWorld && (
                <div>
                  <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                    Changer de monde
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenWorld({ kind: 'game' });
                        onClose();
                      }}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer flex items-center gap-2.5 ${
                        campaignMode
                          ? 'bg-[#17284d] border-[#8affc8] text-white'
                          : 'bg-[#090e21] border-[#232f5e] text-[#c9d8f8] hover:border-[#4b59a5]'
                      }`}
                    >
                      <Globe className="w-4 h-4 text-[#8affc8] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-display font-bold truncate">Campagne officielle</div>
                        <div className="text-[10px] text-[#7f94c4]">Le monde du jeu</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenWorld({ kind: 'new' });
                        onClose();
                      }}
                      className="p-2.5 rounded-xl border text-left cursor-pointer flex items-center gap-2.5 bg-[#2a210d] border-[#ffd166]/70 text-[#ffe6a3] hover:border-[#ffd166]"
                    >
                      <Plus className="w-4 h-4 text-[#ffd166] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-display font-bold truncate">Créer un nouveau monde</div>
                        <div className="text-[10px] text-[#c9b37a]">Une salle vide pour commencer</div>
                      </div>
                    </button>

                    {(drafts ?? []).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onOpenWorld({ kind: 'draft', id: d.id });
                          onClose();
                        }}
                        className="p-2.5 rounded-xl border text-left bg-[#090e21] border-[#232f5e] text-[#c9d8f8] hover:border-[#57d2ff] cursor-pointer"
                      >
                        <div className="text-xs font-display font-bold truncate text-white">{d.name}</div>
                        <div className="text-[10px] text-[#7f94c4]">{d.rooms} salle{d.rooms > 1 ? 's' : ''} · Mon monde</div>
                      </button>
                    ))}

                    {DRAFT_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          onOpenWorld({ kind: 'template', template: tpl.id });
                          onClose();
                        }}
                        className="p-2.5 rounded-xl border text-left bg-[#0b1024] border-[#222e5c] text-[#a9bce6] hover:border-[#ffd166] cursor-pointer"
                      >
                        <div className="text-xs font-display font-semibold truncate text-[#e6eeff]">{tpl.label}</div>
                        <div className="text-[10px] text-[#788dbf] truncate">{tpl.detail}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-4">
              {stylePicker}
              <div>
                <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                  Affichage &amp; Aperçus
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    data-start="true"
                    onClick={onToggleGrid}
                    className={`h-10 px-3 rounded-xl border text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      showGrid ? 'bg-[#172840] border-[#8affc8] text-[#8affc8]' : 'bg-[#0f1633] border-[#293870] text-[#9eb2de]'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                    Grille
                  </button>
                  <button
                    type="button"
                    onClick={onToggleWiring}
                    className={`h-10 px-3 rounded-xl border text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      showWiring ? 'bg-[#172840] border-[#8affc8] text-[#8affc8]' : 'bg-[#0f1633] border-[#293870] text-[#9eb2de]'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Câblage
                  </button>
                  <button
                    type="button"
                    onClick={plainView === undefined ? onToggleLighting : onTogglePlainView}
                    className={`h-10 px-3 rounded-xl border text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      (plainView ?? showLighting) ? 'bg-[#172840] border-[#8affc8] text-[#8affc8]' : 'bg-[#0f1633] border-[#293870] text-[#9eb2de]'
                    }`}
                  >
                    {plainView === undefined ? <Sun className="w-3.5 h-3.5" /> : <Shapes className="w-3.5 h-3.5" />}
                    {plainView === undefined ? 'Lumières 2D' : 'Vue simple'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMpPreview}
                    className={`h-10 px-3 rounded-xl border text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      showMpPreview ? 'bg-[#172840] border-[#57d2ff] text-[#57d2ff]' : 'bg-[#0f1633] border-[#293870] text-[#9eb2de]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    Spawns P1–P8
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                  Zone / Ambiance
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ZONE_LIST.map((z) => {
                    const active = level.zone === z.id;
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => onSetZone(z.id)}
                        className={`h-9 px-3 rounded-lg border text-xs font-display font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#17284d] border-[#8affc8] text-white'
                            : 'bg-[#0f1633] border-[#26356b] text-[#a9bce6] hover:text-white'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: z.accent }} />
                        {z.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#7d92c4] mb-2">
                  Capacités autorisées
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ABILITY_CHIPS.map((ab) => {
                    const enabled = Boolean(level.abilities[ab.key]);
                    return (
                      <button
                        key={ab.key}
                        type="button"
                        onClick={() => onToggleAbility(ab.key)}
                        className={`h-9 px-3 rounded-lg border text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
                          enabled
                            ? 'bg-[#8affc8]/18 border-[#8affc8] text-[#8affc8]'
                            : 'bg-[#0f1633] border-[#243266] text-[#7085b8]'
                        }`}
                      >
                        {enabled ? 'ON · ' : 'OFF · '}
                        {ab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1f2952]">
                <button
                  type="button"
                  onClick={() => {
                    onOpenFullSettings();
                    onClose();
                  }}
                  className="h-10 px-4 rounded-xl bg-[#162248] border border-[#3e53a3] text-xs font-display font-bold uppercase tracking-wider text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#8affc8]" />
                  Ouvrir panneau complet (Taille / Liens)
                </button>
                <button
                  type="button"
                  data-pad-skip-default="true"
                  onClick={onExit}
                  className="h-10 px-4 rounded-xl bg-[#2a1627] border border-[#ff4b6e]/60 text-xs font-display font-bold uppercase tracking-wider text-[#ff9bb1] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Retour à l’accueil
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#080c1d] border-t border-[#1f2952] text-[11px] font-mono-tabular text-[#8da3d4] shrink-0">
          <span>
            {hints.prevTool}/{hints.nextTool} Onglet · {hints.paint} Valider · {hints.erase} / {hints.hub} Fermer
            {tab === 'blocks'
              ? ` · ${hints.undo}/${hints.redo} Catégorie`
              : world
              ? ` · ${hints.undo}/${hints.redo} Salle préc./suiv.`
              : ''}
          </span>
          <span className="text-[#8affc8]">
            {level.cols}×{level.rows} · {level.name}
          </span>
        </div>
      </div>
    </div>
  );
};
