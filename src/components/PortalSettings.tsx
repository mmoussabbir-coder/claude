// Portal settings in the editor: colour (and its sign), exit only, world portal. The same for the portal about to be
// placed and for one already in the room.

import { PORTAL_CHANNELS } from '../game/portals';
import { portalSymbolSvgPath } from '../game/renderer/portalSymbols';
import { DIM, INK, Switch } from './atlas/ui';

export interface PortalBrushSettings {
  channel: number;
  exitOnly: boolean;
  world: boolean;
}

export function PortalChannelSwatch({ channel, size = 18, hollow = false }: { channel: number; size?: number; hollow?: boolean }) {
  const style = PORTAL_CHANNELS[channel];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="11" fill={style.deep} stroke={style.primary} strokeWidth="1.6" />
      <path
        d={portalSymbolSvgPath(style.symbol)}
        transform="translate(12 12) scale(0.62) translate(-12 -12)"
        fill={hollow ? 'none' : style.primary}
        stroke={style.primary}
        strokeWidth={hollow ? 2.4 : 0}
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface Props {
  value: PortalBrushSettings;
  onChange: (next: PortalBrushSettings) => void;
}

export function PortalSettingsControls({ value, onChange }: Props) {
  const toggle = (key: 'exitOnly' | 'world', label: string, hint: string) => (
    <div className="flex items-start justify-between gap-3">
      <span className="min-w-0">
        <span className={`block text-[13px] ${INK}`}>{label}</span>
        <span className={`block text-[12px] leading-4 ${DIM}`}>{hint}</span>
      </span>
      <Switch on={value[key]} label={label} onChange={(on) => onChange({ ...value, [key]: on })} />
    </div>
  );
  return (
    <div className="space-y-3">
      <div>
        <div className={`mb-1.5 text-[12px] ${DIM}`}>
          Couleur : <span className={INK}>{PORTAL_CHANNELS[value.channel].name}</span>
        </div>
        <div className="grid grid-cols-8 gap-1" role="radiogroup" aria-label="Couleur du portail">
          {PORTAL_CHANNELS.map((ch, i) => (
            <button
              key={ch.name}
              type="button"
              role="radio"
              aria-checked={i === value.channel}
              aria-label={ch.name}
              title={ch.name}
              onClick={() => onChange({ ...value, channel: i })}
              className={`h-8 grid place-items-center rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8affc8] ${i === value.channel ? 'bg-[#22305f] ring-2 ring-[#8affc8]' : 'hover:bg-[#172144]'}`}
            >
              <PortalChannelSwatch channel={i} size={20} />
            </button>
          ))}
        </div>
      </div>
      {toggle('exitOnly', 'Sortie seule', 'On en sort, on n’y entre pas.')}
      {toggle('world', 'Relié aux autres salles', 'Mène aux portails de cette couleur dans tout le monde.')}
    </div>
  );
}

/** One line on how the portals of a loop link, by how many there are. */
export function portalLoopSummary(count: number, enterable: number): string {
  if (count === 0) return 'Pose-en 2 pour un aller-retour, 3 ou plus pour une boucle.';
  if (count === 1) return 'Un seul pour l’instant : pose le 2e pour les relier.';
  if (enterable === 0) return 'Que des sorties : aucun ne peut être pris.';
  if (count === 2) return 'Aller-retour entre les deux.';
  return `Boucle : ${Array.from({ length: Math.min(count, 6) }, (_, i) => i + 1).join(' → ')}${count > 6 ? ' → …' : ''} → 1.`;
}
