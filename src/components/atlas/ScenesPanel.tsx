// The world's cutscenes: the list, then one scene shot by shot.

import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, Eye, FileAudio, FileVideo, Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { deleteCutsceneMedia, listCutsceneMedia, saveCutsceneMediaFile, type CutsceneMediaMeta } from '../../game/cutsceneMedia';
import { nextEntityId } from '../../game/levelSchema';
import type { CutsceneMood, CutsceneSequence, CutsceneSpeakerId, CutsceneStep, LevelData, WorldData } from '../../game/types';
import { shortRoomName } from './atlasModel';
import { Button, DIM, FIELD, Fold, IconButton, INK, Label, LINE, MenuItem, Popover } from './ui';
import { PanelShell } from './WorldPanel';

export type SceneKind = 'cinema' | 'video' | 'storyboard';
type StepType = CutsceneStep['type'];

const STEP_NAMES: Record<StepType, string> = {
  title_card: 'Titre',
  opening: 'Trois coups',
  tableau: 'Tableau',
  cg_card: 'Titre',
  camera: 'Caméra',
  actor: 'Nova bouge',
  dialogue: 'Dialogue',
  media_video: 'Vidéo',
  media_image: 'Image',
  fx: 'Effet',
  wait: 'Pause',
};

const ADDABLE: readonly StepType[] = ['dialogue', 'camera', 'actor', 'title_card', 'media_image', 'media_video', 'fx', 'wait'];

const firstOf = (media: CutsceneMediaMeta[], kind: CutsceneMediaMeta['kind']) => media.find((m) => m.kind === kind)?.id;

function newStep(type: StepType, media: CutsceneMediaMeta[], room: LevelData | null): CutsceneStep {
  const id = nextEntityId('step');
  if (type === 'dialogue') return { id, type, speaker: 'nova', name: 'NOVA-09', mood: 'calm', text: 'Réplique...' };
  if (type === 'camera') return { id, type, col: 16, row: 7, zoom: 1.25, durationSec: 0.9, holdSec: 0.25 };
  if (type === 'actor') return { id, type, action: 'walk', targetCol: 10, facing: 1, durationSec: 0.8 };
  if (type === 'media_video') return { id, type, title: 'Vidéo', mediaId: firstOf(media, 'video'), caption: '' };
  if (type === 'media_image') return { id, type, title: 'Image', mediaId: firstOf(media, 'image'), durationSec: 3.5, pan: 'zoom_in', caption: '' };
  if (type === 'fx') return { id, type, effect: 'shake', durationSec: 0.35 };
  if (type === 'wait') return { id, type, durationSec: 0.7 };
  return { id, type: 'title_card', kicker: '', title: room ? shortRoomName(room.name) : 'Titre', zone: room?.zone ?? 0, durationSec: 2 };
}

export function newScene(kind: SceneKind, count: number, media: CutsceneMediaMeta[], room: LevelData | null): CutsceneSequence {
  const id = `cs_${Date.now().toString(36)}`;
  const step = () => nextEntityId('step');
  if (kind === 'video') {
    return { id, title: `Vidéo ${count + 1}`, steps: [{ id: step(), type: 'media_video', title: 'Vidéo', mediaId: firstOf(media, 'video'), caption: '' }] };
  }
  if (kind === 'storyboard') {
    return {
      id,
      title: `Images ${count + 1}`,
      steps: [{ id: step(), type: 'media_image', title: 'Image 1', mediaId: firstOf(media, 'image'), durationSec: 4, pan: 'zoom_in', caption: '' }],
    };
  }
  return {
    id,
    title: `Scène ${count + 1}`,
    steps: [
      { id: step(), type: 'title_card', kicker: 'CHAPITRE', title: room?.name ?? 'Nouvelle salle', zone: room?.zone ?? 0, durationSec: 1.8 },
      { id: step(), type: 'camera', col: Math.round((room?.cols ?? 30) * 0.5), row: Math.round((room?.rows ?? 14) * 0.5), zoom: 1.25, durationSec: 0.9, holdSec: 0.3 },
      { id: step(), type: 'actor', action: 'walk', targetCol: 8, facing: 1, durationSec: 0.8 },
      { id: step(), type: 'dialogue', speaker: 'ai', name: 'STATION AI', mood: 'calm', text: 'Nouvelle scène prête.' },
    ],
  };
}

/* ------------------------------------------------------------- fields */

const SMALL = `${FIELD} h-9 !px-2.5`;

const Num: React.FC<{ text: string; value: number; step?: number; min?: number; max?: number; onChange: (v: number) => void }> = ({ text, value, onChange, ...rest }) => (
  <Label text={text}>
    <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} className={SMALL} {...rest} />
  </Label>
);

const Txt: React.FC<{ text: string; value: string; placeholder?: string; onChange: (v: string) => void }> = ({ text, value, placeholder, onChange }) => (
  <Label text={text}>
    <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={SMALL} />
  </Label>
);

function Pick<T extends string>({ text, value, options, onChange }: { text: string; value: T; options: ReadonlyArray<readonly [T, string]>; onChange: (v: T) => void }) {
  return (
    <Label text={text}>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={SMALL}>
        {options.map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </Label>
  );
}

const SPEAKERS: ReadonlyArray<readonly [CutsceneSpeakerId, string]> = [
  ['nova', 'Nova'],
  ['ai', 'La voix (haut-parleur)'],
  ['perigee', 'Périgée'],
  ['echo', 'Vieil enregistrement'],
  ['sentinel', 'Sentinelle'],
  ['system', 'Système'],
  ['anselme', 'Anselme'],
  ['miette', 'Miette'],
  ['pelagie', 'Pélagie'],
  ['falot', 'Falot'],
  ['colleur', 'Le Colleur'],
  ['suzanne', 'Suzanne'],
];

const StepFields: React.FC<{ step: CutsceneStep; media: CutsceneMediaMeta[]; onChange: (step: CutsceneStep) => void }> = ({ step: st, media, onChange }) => {
  const pickMedia = (kind: 'video' | 'image', mediaId: string | undefined, set: (id: string | undefined) => void) => (
    <Pick
      text={kind === 'video' ? 'Vidéo importée' : 'Image importée'}
      value={mediaId ?? ''}
      options={[['', 'Aucune'], ...media.filter((m) => m.kind === kind).map((m) => [m.id, m.name] as const)]}
      onChange={(v) => set(v || undefined)}
    />
  );
  switch (st.type) {
    case 'dialogue':
      return (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Pick text="Qui parle" value={st.speaker} options={SPEAKERS} onChange={(speaker) => onChange({ ...st, speaker })} />
            <Txt text="Nom affiché" value={st.name} onChange={(name) => onChange({ ...st, name })} />
          </div>
          <Label text="Texte">
            <textarea rows={3} value={st.text} onChange={(e) => onChange({ ...st, text: e.target.value })} className={`${FIELD} !px-2.5 py-2 leading-5 resize-y`} />
          </Label>
          <Pick<CutsceneMood>
            text="Ton"
            value={st.mood ?? 'calm'}
            options={[
              ['calm', 'Calme'],
              ['alert', 'Alerte'],
              ['corrupted', 'Brouillé'],
            ]}
            onChange={(mood) => onChange({ ...st, mood })}
          />
        </>
      );
    case 'camera':
      return (
        <div className="grid grid-cols-4 gap-2">
          <Num text="Colonne" value={st.col} onChange={(col) => onChange({ ...st, col })} />
          <Num text="Ligne" value={st.row} onChange={(row) => onChange({ ...st, row })} />
          <Num text="Zoom" value={st.zoom ?? 1.2} step={0.05} min={0.7} max={1.9} onChange={(zoom) => onChange({ ...st, zoom })} />
          <Num text="Secondes" value={st.durationSec ?? 0.9} step={0.1} min={0} onChange={(durationSec) => onChange({ ...st, durationSec })} />
        </div>
      );
    case 'actor':
      return (
        <div className="grid grid-cols-3 gap-2">
          <Pick
            text="Mouvement"
            value={st.action ?? 'walk'}
            options={[
              ['walk', 'Marcher'],
              ['run', 'Courir'],
              ['dash', 'Dash'],
              ['flip_gravity', 'Inverser la gravité'],
              ['pose', 'Poser'],
            ]}
            onChange={(action) => onChange({ ...st, action })}
          />
          <Num text="Colonne visée" value={st.targetCol ?? 8} onChange={(targetCol) => onChange({ ...st, targetCol })} />
          <Num text="Secondes" value={st.durationSec ?? 0.8} step={0.1} min={0} onChange={(durationSec) => onChange({ ...st, durationSec })} />
        </div>
      );
    case 'title_card':
    case 'cg_card':
      return (
        <>
          <Txt text="Titre" value={st.title} onChange={(title) => onChange({ ...st, title })} />
          <Txt text="Sous-titre" value={st.subtitle ?? ''} onChange={(subtitle) => onChange({ ...st, subtitle })} />
        </>
      );
    case 'media_video':
      return (
        <>
          {pickMedia('video', st.mediaId, (mediaId) => onChange({ ...st, mediaId }))}
          <Txt text="Ou son adresse" value={st.url ?? ''} placeholder="/cutscenes/intro.mp4" onChange={(url) => onChange({ ...st, url: url || undefined })} />
          <Txt text="Sous-titre" value={st.caption ?? ''} onChange={(caption) => onChange({ ...st, caption })} />
        </>
      );
    case 'media_image':
      return (
        <>
          {pickMedia('image', st.mediaId, (mediaId) => onChange({ ...st, mediaId }))}
          <div className="grid grid-cols-2 gap-2">
            <Pick
              text="Mouvement"
              value={st.pan ?? 'zoom_in'}
              options={[
                ['zoom_in', 'S’approcher'],
                ['zoom_out', 'S’éloigner'],
                ['pan_right', 'Glisser à droite'],
                ['none', 'Fixe'],
              ]}
              onChange={(pan) => onChange({ ...st, pan })}
            />
            <Num text="Secondes" value={st.durationSec ?? 3.5} step={0.5} min={0} onChange={(durationSec) => onChange({ ...st, durationSec })} />
          </div>
          <Txt text="Légende" value={st.caption ?? ''} onChange={(caption) => onChange({ ...st, caption })} />
        </>
      );
    case 'fx':
      return (
        <div className="grid grid-cols-2 gap-2">
          <Pick
            text="Effet"
            value={st.effect}
            options={[
              ['shake', 'Tremblement'],
              ['shockwave', 'Onde de choc'],
              ['flash', 'Éclair'],
              ['slowmo', 'Ralenti'],
            ]}
            onChange={(effect) => onChange({ ...st, effect })}
          />
          <Num text="Secondes" value={st.durationSec ?? 0.35} step={0.05} min={0} onChange={(durationSec) => onChange({ ...st, durationSec })} />
        </div>
      );
    case 'wait':
      return <Num text="Secondes" value={st.durationSec} step={0.1} min={0} onChange={(durationSec) => onChange({ ...st, durationSec })} />;
  }
};

/* ------------------------------------------------------------- media */

const MediaShelf: React.FC<{ media: CutsceneMediaMeta[]; onMedia: (media: CutsceneMediaMeta[]) => void; onSay: (text: string) => void }> = ({ media, onMedia, onSay }) => {
  const [open, setOpen] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const n = files.length;
    try {
      for (const f of Array.from(files)) await saveCutsceneMediaFile(f);
      onSay(n > 1 ? `${n} fichiers ajoutés` : 'Fichier ajouté');
    } catch {
      onSay('Le navigateur refuse d’enregistrer ce fichier');
    }
    onMedia(await listCutsceneMedia());
  };
  return (
    <Fold title="Vidéos, images et sons" count={media.length} open={open} onToggle={() => setOpen((v) => !v)}>
      {media.length === 0 && <p className={`text-[13px] leading-5 ${DIM}`}>Ajoute tes fichiers ici (mp4, webm, png, mp3) pour t’en servir dans les scènes.</p>}
      <ul>
        {media.map((m) => (
          <li key={m.id} className={`h-9 -mr-2.5 flex items-center gap-2.5 text-[13px] ${INK}`}>
            {m.kind === 'video' ? <FileVideo className={`w-4 h-4 shrink-0 ${DIM}`} /> : m.kind === 'image' ? <ImageIcon className={`w-4 h-4 shrink-0 ${DIM}`} /> : <FileAudio className={`w-4 h-4 shrink-0 ${DIM}`} />}
            <span className="flex-1 min-w-0 truncate">{m.name}</span>
            <IconButton label={`Supprimer « ${m.name} »`} onClick={() => void deleteCutsceneMedia(m.id).then(listCutsceneMedia).then(onMedia)}>
              <Trash2 className="w-3.5 h-3.5" />
            </IconButton>
          </li>
        ))}
      </ul>
      <label className="h-9 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1c2850] text-[13px] font-semibold text-[#eaf1ff] cursor-pointer hover:bg-[#26356a] focus-within:outline-2 focus-within:outline-[#8affc8]">
        <Upload className="w-4 h-4" />
        Ajouter des fichiers
        <input
          type="file"
          accept="video/*,image/*,audio/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            const input = e.currentTarget;
            void add(input.files).then(() => {
              input.value = '';
            });
          }}
        />
      </label>
    </Fold>
  );
};

/* ------------------------------------------------------------- panel */

export const ScenesPanel: React.FC<{
  world: WorldData;
  /** The room in hand: a new scene starts from it. */
  room: LevelData | null;
  sceneId: string | null;
  onScene: (id: string | null) => void;
  onAdd: (scene: CutsceneSequence) => void;
  onEdit: (scene: CutsceneSequence, field?: string) => void;
  onWatch: (scene: CutsceneSequence) => void;
  onSay: (text: string) => void;
  onClose: () => void;
}> = ({ world, room, sceneId, onScene, onAdd, onEdit, onWatch, onSay, onClose }) => {
  const [media, setMedia] = useState<CutsceneMediaMeta[]>([]);
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    void listCutsceneMedia().then(setMedia);
  }, []);
  const scene = sceneId ? world.cutscenes.find((c) => c.id === sceneId) ?? null : null;

  if (!scene) {
    const add = (kind: SceneKind) => {
      setAdding(false);
      onAdd(newScene(kind, world.cutscenes.length, media, room));
    };
    const roomsOf = (id: string) => world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'story_trigger' && e.cutsceneId === id));
    return (
      <PanelShell title="Scènes" wide onClose={onClose}>
        <div className="px-5 pb-4 relative">
          <Button className="w-full" data-opener aria-expanded={adding} onClick={() => setAdding((v) => !v)}>
            <Plus className="w-4 h-4" />
            Nouvelle scène
          </Button>
          {adding && (
            <Popover label="Nouvelle scène" onClose={() => setAdding(false)} className="absolute left-5 right-5 top-11">
              <MenuItem onClick={() => add('cinema')}>
                Jouée dans la salle
                <span className={`block text-[12px] ${DIM}`}>Caméra, Nova qui marche, dialogues</span>
              </MenuItem>
              <MenuItem onClick={() => add('video')}>
                Une vidéo
                <span className={`block text-[12px] ${DIM}`}>Un fichier que tu ajoutes</span>
              </MenuItem>
              <MenuItem onClick={() => add('storyboard')}>
                Des images
                <span className={`block text-[12px] ${DIM}`}>L’une après l’autre, avec une légende</span>
              </MenuItem>
            </Popover>
          )}
        </div>
        {world.cutscenes.length === 0 ? (
          <p className={`px-5 pb-5 text-[13px] leading-5 ${DIM}`}>Aucune scène dans ce monde. Une scène raconte quelque chose quand Nova arrive quelque part.</p>
        ) : (
          <ul className="px-3 pb-4">
            {world.cutscenes.map((cs) => {
              const where = roomsOf(cs.id);
              return (
                <li key={cs.id}>
                  <button
                    type="button"
                    onClick={() => onScene(cs.id)}
                    className="w-full px-2 py-2 flex items-center gap-2 rounded-lg text-left cursor-pointer hover:bg-[#172144] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8affc8]"
                  >
                    <span className="flex-1 min-w-0">
                      <span className={`block text-[13px] truncate ${INK}`}>{cs.title || 'Sans titre'}</span>
                      <span className={`block text-[12px] truncate ${DIM}`}>
                        {cs.steps.length} plan{cs.steps.length > 1 ? 's' : ''}
                        {where.length ? `, ${where.map((r) => shortRoomName(r.level.name)).join(', ')}` : ', lancée nulle part'}
                      </span>
                    </span>
                    <ChevronRight className={`w-4 h-4 shrink-0 ${DIM}`} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <MediaShelf media={media} onMedia={setMedia} onSay={onSay} />
      </PanelShell>
    );
  }

  const setSteps = (steps: CutsceneStep[], field?: string) => onEdit({ ...scene, steps }, field);
  return (
    <PanelShell
      title="Scène"
      wide
      onClose={onClose}
      before={
        <IconButton label="Toutes les scènes" onClick={() => onScene(null)}>
          <ArrowLeft className="w-[18px] h-[18px]" />
        </IconButton>
      }
    >
      <div className="px-5 pb-5 flex items-end gap-2">
        <div className="flex-1 min-w-0">
          <Label text="Titre de la scène">
            <input type="text" value={scene.title} maxLength={48} onChange={(e) => onEdit({ ...scene, title: e.target.value }, `scene:${scene.id}`)} className={`${FIELD} h-9 font-semibold`} />
          </Label>
        </div>
        <Button onClick={() => onWatch(scene)}>
          <Eye className="w-4 h-4" />
          Voir
        </Button>
      </div>

      <ol>
        {scene.steps.map((st, i) => (
          <li key={st.id} className={`px-5 py-4 border-t ${LINE}`}>
            <div className="-mr-2.5 -mt-1.5 mb-1 flex items-center">
              <h3 className={`flex-1 text-[13px] font-semibold ${INK}`}>
                <span className={`mr-2 tabular-nums font-normal ${DIM}`}>{i + 1}</span>
                {STEP_NAMES[st.type]}
              </h3>
              <IconButton label="Supprimer ce plan" onClick={() => setSteps(scene.steps.filter((_, n) => n !== i))}>
                <Trash2 className="w-3.5 h-3.5" />
              </IconButton>
            </div>
            <div className="space-y-2.5">
              <StepFields step={st} media={media} onChange={(next) => setSteps(scene.steps.map((s, n) => (n === i ? next : s)), `step:${st.id}`)} />
            </div>
          </li>
        ))}
      </ol>

      <div className={`px-5 py-4 border-t ${LINE}`}>
        <h3 className={`mb-2 text-[13px] font-semibold ${INK}`}>Ajouter un plan</h3>
        <div className="flex flex-wrap gap-1.5">
          {ADDABLE.map((type) => (
            <Button key={type} className="!h-8 !px-3 !font-normal" onClick={() => setSteps([...scene.steps, newStep(type, media, room)])}>
              {STEP_NAMES[type]}
            </Button>
          ))}
        </div>
      </div>
      <MediaShelf media={media} onMedia={setMedia} onSay={onSay} />
    </PanelShell>
  );
};
