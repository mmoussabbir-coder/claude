import React, { useMemo, useState } from 'react';
import { Copy, Download, FilePlus2, Upload } from 'lucide-react';
import { CAMPAIGN_LEVELS, parseLevelJson, serializeLevelJson } from '../../game/levelSchema';
import type { LevelData } from '../../game/types';
import { searchKey, shortRoomName } from '../atlas/atlasModel';
import { RoomThumb } from '../atlas/roomPictures';
import { Button, Dialog, DIM, FIELD, INK } from '../atlas/ui';

/** The room as a file: keep it, send it, bring one back. */
export const CodeDialog: React.FC<{ level: LevelData; onImport: (level: LevelData) => void; onClose: () => void }> = ({ level, onImport, onClose }) => {
  const mine = useMemo(() => serializeLevelJson(level), [level]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const read = (code: string) => {
    const parsed = parseLevelJson(code);
    if (parsed.ok) onImport(parsed.level);
    else setError(`Ce texte n’est pas une salle : ${parsed.error}`);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([mine], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${searchKey(level.name).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'salle'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Dialog title="Fichier de la salle" onClose={onClose}>
      <p className={`text-[13px] leading-5 ${DIM}`}>Garde une copie de cette salle sur ton ordinateur, ou envoie-la à quelqu’un.</p>
      <div className="mt-3 flex gap-2">
        <Button data-start="true" onClick={download}>
          <Download className="w-4 h-4" />
          Télécharger
        </Button>
        <Button
          tone="quiet"
          onClick={() =>
            void navigator.clipboard.writeText(mine).then(
              () => setCopied(true),
              () => setError('Le navigateur refuse de copier : télécharge le fichier à la place.')
            )
          }
        >
          <Copy className="w-4 h-4" />
          {copied ? 'Copié' : 'Copier le texte'}
        </Button>
      </div>
      <h3 className={`mt-7 text-[15px] font-semibold ${INK}`}>Mettre une salle à la place</h3>
      <p className={`mt-1 text-[13px] leading-5 ${DIM}`}>Choisis un fichier ou colle son texte. « Annuler » fait revenir la salle d’avant.</p>
      <textarea
        aria-label="Texte de la salle"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        rows={6}
        spellCheck={false}
        placeholder="Colle ici le texte d’une salle"
        className={`${FIELD} mt-3 py-2.5 font-mono-tabular text-[12px] leading-[18px]`}
      />
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-[#ff9db5]">
          {error}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button disabled={!text.trim()} onClick={() => read(text)}>
          <Upload className="w-4 h-4" />
          Mettre à la place
        </Button>
        <label className="h-9 px-3.5 inline-flex items-center rounded-lg text-[13px] font-semibold text-[#c9d6f7] cursor-pointer hover:bg-[#172144] hover:text-white focus-within:outline-2 focus-within:outline-[#8affc8]">
          Choisir un fichier
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void file.text().then(read);
            }}
          />
        </label>
      </div>
    </Dialog>
  );
};

/** Another room to start again from. */
export const StartFromDialog: React.FC<{ mine: LevelData[]; onEmpty: () => void; onPick: (level: LevelData) => void; onClose: () => void }> = ({ mine, onEmpty, onPick, onClose }) => {
  const models = useMemo(() => [...CAMPAIGN_LEVELS].sort((a, b) => a.id.localeCompare(b.id)), []);
  const card = (level: LevelData) => (
    <button
      key={level.id}
      type="button"
      onClick={() => onPick(level)}
      className="p-2 rounded-xl text-left cursor-pointer hover:bg-[#172144] focus-visible:outline-2 focus-visible:outline-[#8affc8]"
    >
      <RoomThumb level={level} className="w-full aspect-[16/9] rounded-lg object-contain bg-[#070b19]" />
      <span className={`block mt-1.5 text-[13px] truncate ${INK}`}>{shortRoomName(level.name)}</span>
      <span className={`block text-[12px] ${DIM}`}>
        {level.cols} × {level.rows}
      </span>
    </button>
  );
  return (
    <Dialog title="Repartir d’une autre salle" width="max-w-2xl" onClose={onClose}>
      <p className={`text-[13px] leading-5 ${DIM}`}>Son contenu remplace celui de la salle ouverte. « Annuler » le fait revenir.</p>
      <Button data-start="true" className="mt-3" onClick={onEmpty}>
        <FilePlus2 className="w-4 h-4" />
        Tout vider
      </Button>
      {mine.length > 0 && (
        <>
          <h3 className={`mt-6 text-[14px] font-semibold ${INK}`}>Mes salles</h3>
          <div className="mt-1 -mx-2 grid grid-cols-3">{mine.map(card)}</div>
        </>
      )}
      <h3 className={`mt-6 text-[14px] font-semibold ${INK}`}>Modèles</h3>
      <div className="mt-1 -mx-2 grid grid-cols-3">{models.map(card)}</div>
    </Dialog>
  );
};

const KEYS: Array<[string, Array<[string, string]>]> = [
  [
    'Dans la salle',
    [
      ['Clic, ou glisser', 'Poser le bloc en main'],
      ['Clic droit', 'Effacer, avec tous les outils'],
      ['Alt + clic', 'Prendre en main le bloc sous la souris'],
      ['Maj en glissant', 'Tracer tout droit'],
      ['R', 'Tourner le bloc'],
      ['1 à 6', 'Reprendre un des derniers blocs'],
      ['Ctrl+F', 'Chercher un bloc'],
    ],
  ],
  [
    'Ce qui est choisi (S)',
    [
      ['Glisser', 'Encadrer une zone, ou déplacer un objet'],
      ['Alt en glissant', 'Déplacer une copie'],
      ['Flèches', 'Déplacer d’une case'],
      ['Ctrl+C, Ctrl+X, Ctrl+V', 'Copier, couper, coller (même dans une autre salle)'],
      ['Ctrl+D', 'Doubler'],
      ['H, V', 'Miroir gauche-droite, haut-bas'],
      ['Suppr', 'Effacer'],
      ['Ctrl+A', 'Choisir toute la salle'],
      ['Échap', 'Lâcher'],
    ],
  ],
  [
    'Se déplacer et jouer',
    [
      ['Molette', 'Zoomer là où est la souris'],
      ['Espace + glisser', 'Bouger la vue (ou bouton du milieu)'],
      ['0', 'Voir toute la salle'],
      ['Double-clic à côté', 'Ouvrir la salle voisine'],
      ['P', 'Jouer la salle'],
      ['Maj+P', 'Jouer à partir de la souris'],
      ['Ctrl+Z, Ctrl+Y', 'Annuler, rétablir'],
    ],
  ],
];

export const KeysDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Dialog title="Souris et clavier" width="max-w-4xl" onClose={onClose}>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6">
      {KEYS.map(([title, rows]) => (
        <section key={title}>
          <h3 className={`mb-2 text-[14px] font-semibold ${INK}`}>{title}</h3>
          <dl className="space-y-2.5 text-[13px] leading-[18px]">
            {rows.map(([keys, what]) => (
              <div key={keys}>
                <dt className="text-[#8affc8]">{keys}</dt>
                <dd className="text-[#c0cdf0]">{what}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  </Dialog>
);
