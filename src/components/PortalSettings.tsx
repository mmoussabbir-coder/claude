// Portal settings in the studio: channel (colour + symbol), exit only, world portal. Used by the
// Portail brush panel and by the cell inspector of a placed portal.

import { PORTAL_CHANNELS } from '../game/portals';
import { portalSymbolSvgPath } from '../game/renderer/portalSymbols';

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
  disabled?: boolean;
}

export function PortalSettingsControls({ value, onChange, disabled = false }: Props) {
  const style = PORTAL_CHANNELS[value.channel];
  const toggle = (key: 'exitOnly' | 'world', label: string, hint: string) => {
    const on = value[key];
    return (
      <button
        type="button"
        disabled={disabled}
        aria-pressed={on}
        onClick={() => onChange({ ...value, [key]: !on })}
        title={hint}
        className={`w-full flex items-start gap-2 px-2 py-1.5 rounded border text-left cursor-pointer disabled:cursor-default disabled:opacity-50 ${
          on ? 'bg-[#13283a] border-[#8affc8]/70 text-white' : 'bg-[#121a38] border-[#2c386e] text-[#a9bce6] hover:text-white'
        }`}
      >
        <span
          className={`mt-0.5 w-3.5 h-3.5 shrink-0 rounded-sm border flex items-center justify-center text-[9px] font-bold ${
            on ? 'bg-[#8affc8] border-[#8affc8] text-[#07131e]' : 'border-[#4a5a92]'
          }`}
        >
          {on ? '✓' : ''}
        </span>
        <span className="min-w-0">
          <span className="block text-[11px] font-mono-tabular">{label}</span>
          <span className="block text-[10px] text-[#8d9ec9] leading-snug">{hint}</span>
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-2">
      <div>
        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#c9d8f8] mb-1.5">
          <span>Canal [C]</span>
          <span className="font-bold" style={{ color: style.primary }}>
            {style.name}
          </span>
        </div>
        <div className="grid grid-cols-8 gap-1" role="radiogroup" aria-label="Canal du portail">
          {PORTAL_CHANNELS.map((ch, i) => {
            const active = i === value.channel;
            return (
              <button
                key={ch.name}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`Canal ${ch.name}`}
                title={`Canal ${ch.name}`}
                disabled={disabled}
                onClick={() => onChange({ ...value, channel: i })}
                className={`h-7 flex items-center justify-center rounded border cursor-pointer disabled:cursor-default ${
                  active ? 'bg-[#1b2650]' : 'bg-[#0e1530] border-[#2c386e] hover:bg-[#162048]'
                }`}
                style={active ? { borderColor: ch.primary, boxShadow: `0 0 0 1px ${ch.primary}` } : undefined}
              >
                <PortalChannelSwatch channel={i} size={18} />
              </button>
            );
          })}
        </div>
      </div>
      {toggle('exitOnly', 'Sortie seule', 'On peut y arriver, jamais y entrer : pour un trajet à sens unique.')}
      {toggle('world', 'Portail de monde', 'Relié aux portails de monde du même canal dans toutes les salles, pas seulement celle-ci.')}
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
