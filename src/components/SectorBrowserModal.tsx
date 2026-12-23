import React from 'react';
import { X, Play, Wrench, Trash2, Pencil } from 'lucide-react';
import { LevelData, ZONES } from '../game/types';
import { LevelRecord } from '../game/storage';

interface SectorBrowserModalProps {
  campaignLevels: LevelData[];
  customLevels: LevelData[];
  bestScores: Record<string, LevelRecord>;
  onClose: () => void;
  onPlayLevel: (level: LevelData, customDescent?: boolean) => void;
  onEditLevel: (level: LevelData) => void;
  onCreateNewLevel: () => void;
  onDeleteCustomLevel: (id: string) => void;
}

export const SectorBrowserModal: React.FC<SectorBrowserModalProps> = ({
  campaignLevels,
  customLevels,
  bestScores,
  onClose,
  onPlayLevel,
  onEditLevel,
  onCreateNewLevel,
  onDeleteCustomLevel,
}) => {
  const orderedCampaign = [...campaignLevels].sort((a, b) => a.id.localeCompare(b.id));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-veil p-4 animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Secteurs et Niveaux Personnalisés"
        className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-ui bg-ui-panel border border-ui-line overflow-hidden animate-gp-modal-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-ui-line">
          <div>
            <h2 className="font-display text-xl font-bold text-ui-ink tracking-normal">
              Secteurs &amp; Niveaux Libres
            </h2>
            <p className="text-xs text-ui-dim mt-0.5">
              Jouez les secteurs autonomes, remixez n’importe quel niveau dans l’éditeur ou lancez vos créations.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer le navigateur de secteurs"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-ui bg-ui-panel border border-ui-line text-ui-ink hover:border-ui-accent hover:text-ui-accent cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto gp-scroll space-y-6">
          {/* Built-in Campaign */}
          <section>
            <h3 className="text-xs font-mono-tabular uppercase tracking-normal text-ui-accent mb-3">
              Secteurs Campagne
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {orderedCampaign.map((lvl) => {
                const theme = ZONES[lvl.zone];
                const rec = bestScores[lvl.id];
                return (
                  <div
                    key={lvl.id}
                    className="p-4 rounded-ui bg-ui-panel border border-ui-line hover:border-ui-line hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular text-ui-dim mb-1">
                        <span style={{ color: theme.accent }}>{theme.name}</span>
                        <span>
                          {lvl.cols}×{lvl.rows} {rec?.cleared ? `· Record ${rec.bestScore}` : ''}
                        </span>
                      </div>
                      <div className="font-display text-base font-bold text-ui-ink">{lvl.name}</div>
                      <p className="text-xs text-ui-dim mt-1 line-clamp-2">{lvl.hint}</p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-ui-line">
                      <button
                        type="button"
                        onClick={() => onPlayLevel(lvl)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-ui bg-ui-accent text-ui-on text-xs font-display font-bold uppercase tracking-normal hover:bg-ui-accent cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Jouer
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditLevel(lvl)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:border-ui-accent hover:text-ui-accent cursor-pointer whitespace-nowrap"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        Remixer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Saved Custom Levels */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-mono-tabular uppercase tracking-normal text-ui-dim">
                Niveaux Personnalisés ({customLevels.length})
              </h3>
              <div className="flex items-center gap-2">
                {customLevels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onPlayLevel(customLevels[0], true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ui bg-ui-panel border border-ui-accent text-ui-dim text-xs font-display font-bold uppercase tracking-normal hover:bg-ui-panel cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Jouer Suite Perso
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCreateNewLevel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:border-ui-accent cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Nouveau Niveau
                </button>
              </div>
            </div>

            {customLevels.length === 0 ? (
              <div className="p-6 rounded-ui bg-ui-card border border-dashed border-ui-line text-center">
                <p className="text-sm text-ui-dim mb-3">
                  Aucun niveau personnalisé sauvegardé. Créez-en un dans l’Éditeur ou remixez un secteur existant.
                </p>
                <button
                  type="button"
                  onClick={onCreateNewLevel}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-ui bg-ui-accent text-ui-on text-xs font-display font-bold uppercase tracking-normal hover:bg-ui-accent cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Ouvrir l’Éditeur
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {customLevels.map((lvl) => {
                  const theme = ZONES[lvl.zone];
                  return (
                    <div
                      key={lvl.id}
                      className="p-4 rounded-ui bg-ui-panel border border-ui-line hover:border-ui-line hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs font-mono-tabular text-ui-dim mb-1">
                          <span style={{ color: theme.accent }}>{theme.name}</span>
                          <span>{lvl.cols}×{lvl.rows}</span>
                        </div>
                        <div className="font-display text-base font-bold text-ui-ink">{lvl.name}</div>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-ui-line">
                        <button
                          type="button"
                          onClick={() => onPlayLevel(lvl)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-ui bg-ui-accent text-ui-on text-xs font-display font-bold uppercase tracking-normal hover:bg-ui-accent cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Jouer
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditLevel(lvl)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-ui bg-ui-panel border border-ui-line text-ui-ink text-xs font-display font-semibold uppercase tracking-normal hover:border-ui-accent cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          Éditer
                        </button>
                        <button
                          type="button"
                          aria-label={`Supprimer ${lvl.name}`}
                          onClick={() => onDeleteCustomLevel(lvl.id)}
                          className="p-2 rounded-ui bg-ui-panel border border-ui-red text-ui-red hover:border-ui-red cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
