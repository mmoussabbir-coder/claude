import React, { useMemo, useState } from 'react';
import { Copy, Download, FolderOpen, Search, Upload } from 'lucide-react';
import { CAMPAIGN_LEVELS } from '../../game/levelSchema';
import type { LevelData, WorldData } from '../../game/types';
import { parseWorldJson, serializeWorldJson } from '../../game/worldSchema';
import { searchKey } from './atlasModel';
import { RoomThumb } from './roomPictures';
import { Button, Dialog, DIM, FIELD } from './ui';

/** The world as a file: keep it, send it, bring one back. */
export const FileDialog: React.FC<{ world: WorldData; onImport: (world: WorldData) => void; onClose: () => void }> = ({ world, onImport, onClose }) => {
  const mine = useMemo(() => serializeWorldJson(world), [world]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const download = () => {
    const url = URL.createObjectURL(new Blob([mine], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${searchKey(world.name).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'monde'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog title="Fichier du monde" onClose={onClose}>
      <p className={`text-[13px] leading-5 ${DIM}`}>Garde une copie de « {world.name} » sur ton ordinateur, ou envoie-la à quelqu’un.</p>
      <div className="mt-3 flex gap-2">
        <Button data-start="true" onClick={download}>
          <Download className="w-4 h-4" />
          Télécharger
        </Button>
        <Button
          tone="quiet"
          onClick={() => {
            void navigator.clipboard.writeText(mine).then(
              () => setCopied(true),
              () => setError('Le navigateur refuse de copier : télécharge le fichier à la place.')
            );
          }}
        >
          <Copy className="w-4 h-4" />
          {copied ? 'Copié' : 'Copier le texte (JSON)'}
        </Button>
      </div>

      <h3 className="mt-7 text-[15px] font-semibold">Mettre un monde à la place</h3>
      <p className={`mt-1 text-[13px] leading-5 ${DIM}`}>Choisis un fichier ou colle son texte. Il remplace le monde ouvert ; « Annuler » le fait revenir.</p>
      <textarea
        aria-label="Texte du monde"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        rows={7}
        spellCheck={false}
        placeholder="Colle ici le texte d’un monde"
        className={`${FIELD} mt-3 py-2.5 font-mono-tabular text-[12px] leading-[18px]`}
      />
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-[#ff9db5]">
          {error}
        </p>
      )}
      <div className="mt-3 flex items-center gap-2">
        <label className="h-9 px-3.5 inline-flex items-center gap-2 rounded-lg text-[13px] font-semibold text-[#c9d6f7] cursor-pointer hover:bg-[#1c2850] focus-within:outline-2 focus-within:outline-[#8affc8]">
          <FolderOpen className="w-4 h-4" />
          Choisir un fichier
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void file.text().then((t) => (setText(t), setError(null)));
            }}
          />
        </label>
        <span className="flex-1" />
        <Button
          disabled={!text.trim()}
          onClick={() => {
            const res = parseWorldJson(text);
            if (res.ok) onImport(res.world);
            else setError(`Ce texte n’est pas un monde du jeu. Détail : ${(res as { error: string }).error}`);
          }}
        >
          <Upload className="w-4 h-4" />
          Remplacer le monde
        </Button>
      </div>
    </Dialog>
  );
};

/** Copies a room made elsewhere into this world. */
export const ImportRoomDialog: React.FC<{ customLevels: LevelData[]; onImport: (level: LevelData) => void; onClose: () => void }> = ({ customLevels, onImport, onClose }) => {
  const [query, setQuery] = useState('');
  const match = (l: LevelData) => searchKey(l.name).includes(searchKey(query));
  const lists: Array<[string, LevelData[]]> = [
    ['Mes salles', customLevels.filter(match)],
    ['Premières salles du jeu', CAMPAIGN_LEVELS.filter(match)],
  ];
  const any = lists.some(([, l]) => l.length);
  return (
    <Dialog title="Reprendre une salle existante" onClose={onClose}>
      <p className={`text-[13px] leading-5 ${DIM}`}>Une copie est posée sur la carte. Glisse-la ensuite contre une autre salle.</p>
      {customLevels.length + CAMPAIGN_LEVELS.length > 12 && (
        <div className="relative mt-3">
          <Search className={`absolute left-2.5 top-2.5 w-4 h-4 ${DIM}`} />
          <input type="text" aria-label="Chercher une salle" placeholder="Chercher une salle" value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} h-9 pl-8.5`} />
        </div>
      )}
      {!any && <p className={`mt-4 text-[13px] ${DIM}`}>Aucune salle ne porte ce nom.</p>}
      {lists.map(
        ([title, levels]) =>
          levels.length > 0 && (
            <section key={title} className="mt-5">
              <h3 className={`text-[12px] mb-1.5 ${DIM}`}>{title}</h3>
              <div className="grid grid-cols-2 gap-x-2 -mx-2">
                {levels.map((l) => (
                  <button key={l.id} type="button" onClick={() => onImport(l)} className="p-2 flex items-center gap-3 rounded-lg text-left cursor-pointer hover:bg-[#1c2850] focus-visible:outline-2 focus-visible:outline-[#8affc8]">
                    <RoomThumb level={l} className="w-[70px] h-[42px] rounded shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-[13px] leading-[18px]">{l.name}</span>
                      <span className={`block text-[12px] ${DIM}`}>
                        {l.cols} × {l.rows} cases
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )
      )}
    </Dialog>
  );
};

const KEYS: ReadonlyArray<[string, string]> = [
  ['Clic', 'Choisir une salle'],
  ['Double-clic ou Entrée', 'Ouvrir la salle'],
  ['Clic droit', 'Tout ce qu’on peut faire à une salle, ou à cet endroit'],
  ['Glisser une salle', 'La déplacer ; elle se colle à ses voisines'],
  ['Glisser le fond', 'Se promener (aussi avec Espace, le clic droit ou la molette appuyée)'],
  ['Molette, + et -', 'S’approcher, s’éloigner'],
  ['Maj + molette', 'Aller à gauche ou à droite'],
  ['0', 'Voir tout le monde'],
  ['Flèches', 'Pousser la salle d’une case, de quatre avec Maj ; sans salle choisie, se promener'],
  ['Ctrl + C, V, D', 'Copier, coller, dupliquer la salle'],
  ['Suppr', 'Supprimer la salle'],
  ['Ctrl + Z, Ctrl + Y', 'Annuler, rétablir'],
  ['Échap', 'Fermer, ou ne plus choisir de salle'],
];

export const KeysDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Dialog title="Souris et clavier" onClose={onClose}>
    <dl className="grid grid-cols-[170px_1fr] gap-x-5 gap-y-2.5 text-[13px] leading-5">
      {KEYS.map(([k, what]) => (
        <React.Fragment key={k}>
          <dt className="font-semibold">{k}</dt>
          <dd className={DIM}>{what}</dd>
        </React.Fragment>
      ))}
    </dl>
  </Dialog>
);
