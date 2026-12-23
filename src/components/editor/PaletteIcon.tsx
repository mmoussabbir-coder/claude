// The first pictures of the blocks, used in the neon look and for what the play does not show.

import React from 'react';
import type { PaletteItem } from '../../game/types';

export const PaletteIcon: React.FC<{ item: PaletteItem }> = ({ item }) => {
  const c = item.accentColor;
  return (
    <svg viewBox="0 0 28 28" className="w-full h-full" aria-hidden="true">
      <rect x="2" y="2" width="24" height="24" rx="4" fill="#0d132b" stroke="#2c3769" strokeWidth="1.2" />
      {item.layer === 'tile' && item.id === 'tile_solid' && (
        <rect x="5" y="5" width="18" height="18" rx="2" fill="#2a3260" stroke={c} strokeWidth="2" />
      )}
      {item.id === 'tile_thin_solid' && (
        <>
          <rect x="4" y="6" width="20" height="6" rx="1" fill="#2a3260" stroke={c} strokeWidth="1.6" />
          <line x1="6" y1="8.5" x2="22" y2="8.5" stroke="#c8d6ff" strokeWidth="1" />
        </>
      )}
      {item.id === 'tile_oneway' && (
        <>
          <rect x="4" y="8" width="20" height="4.5" rx="1" fill="#1e2a4d" stroke={c} strokeWidth="1.2" />
          <line x1="5" y1="8.5" x2="23" y2="8.5" stroke="#d8f6ff" strokeWidth="1.4" />
          <path d="M9 19 L14 14.5 L19 19" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {item.id === 'tile_bridge_deck' && (
        <>
          <path d="M4 16 Q14 21 24 16" fill="none" stroke="#6c84bd" strokeWidth="1.3" />
          <rect x="4" y="10" width="6" height="5" rx="0.8" fill="#233054" stroke={c} strokeWidth="1.1" />
          <rect x="11" y="10" width="6" height="5" rx="0.8" fill="#233054" stroke={c} strokeWidth="1.1" />
          <rect x="18" y="10" width="6" height="5" rx="0.8" fill="#233054" stroke={c} strokeWidth="1.1" />
        </>
      )}
      {item.id === 'tile_ice' && (
        <>
          <rect x="5" y="5" width="18" height="18" rx="2" fill="#2b86ab" stroke={c} strokeWidth="1.8" />
          <line x1="8" y1="12" x2="15" y2="7" stroke="#e4feff" strokeWidth="1.6" />
        </>
      )}
      {item.id === 'tile_sticky' && (
        <rect x="5" y="5" width="18" height="18" rx="2" fill="#335224" stroke={c} strokeWidth="1.8" />
      )}
      {item.id === 'tile_bounce' && (
        <>
          <rect x="6" y="17" width="16" height="6" rx="1" fill="#1b2542" stroke="#53679e" strokeWidth="1" />
          <path d="M9 17 L19 12 M19 17 L9 12" stroke="#6d82bd" strokeWidth="1.4" />
          <rect x="5" y="9" width="18" height="4" rx="1.2" fill={c} stroke="#fff3c4" strokeWidth="0.9" />
          <path d="M10.5 7 L14 4.2 L17.5 7" fill="none" stroke="#ffe484" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {(item.id === 'tile_convey_l' || item.id === 'tile_convey_r') && (
        <>
          <rect x="4" y="9" width="20" height="10" rx="2" fill="#23283d" stroke={c} strokeWidth="1.4" />
          <path
            d={item.id === 'tile_convey_r' ? 'M11 11 L17 14 L11 17' : 'M17 11 L11 14 L17 17'}
            fill="none"
            stroke={c}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {item.id === 'tile_crack' && (
        <>
          <rect x="5" y="5" width="18" height="18" rx="1.8" fill="#090d1c" stroke="#5c6da8" strokeWidth="1.2" />
          <polygon points="6,6 15,6 13,12 6,13" fill="#2b3866" />
          <polygon points="17,6 22,6 22,14 15,12" fill="#35457a" />
          <polygon points="6,15 12,14 14,22 6,22" fill="#232e54" />
          <polygon points="15,14 22,16 22,22 16,22" fill="#2b3866" />
          <path d="M16 5.5 L14 12.5 L6 14 M14 12.5 L22 15 M12.5 14 L15 22.5" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M16 5.5 L14 12.5 L6 14" fill="none" stroke="#ffe8c6" strokeWidth="0.7" />
        </>
      )}
      {item.id === 'tile_fall' && (
        <rect x="6" y="6" width="16" height="16" rx="2" fill="#5c3c36" stroke={c} strokeWidth="1.8" strokeDasharray="3 2" />
      )}
      {item.id === 'tile_antigrav' && (
        <rect x="5" y="5" width="18" height="18" rx="2" fill="rgba(138,255,200,0.16)" stroke={c} strokeWidth="1.5" strokeDasharray="3 2" />
      )}
      {item.id === 'tile_portal' && (
        <>
          <circle cx="14" cy="14" r="9" fill="#072a30" stroke="#38f9d7" strokeWidth="2.2" strokeDasharray="8 3" />
          <path d="M14 3.6a10.4 10.4 0 0 1 10.4 10.4" fill="none" stroke="#e040fb" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M14 24.4A10.4 10.4 0 0 1 3.6 14" fill="none" stroke="#ffd166" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="14" cy="14" r="3" fill="#ffffff" />
        </>
      )}
      {item.id === 'tile_switch_trig' && (
        <>
          <rect x="5" y="5" width="18" height="18" rx="3" fill="#141c36" stroke={c} strokeWidth="1.6" />
          <rect x="8" y="10" width="5.5" height="8" rx="1" fill="#38f9d7" />
          <rect x="14.5" y="10" width="5.5" height="8" rx="1" fill="#e040fb" opacity="0.7" />
        </>
      )}
      {item.id === 'tile_switch_a' && (
        <>
          <rect x="5" y="5" width="18" height="18" rx="2" fill="#103942" stroke={c} strokeWidth="2" />
          <polygon points="14,9 19,14 14,19 9,14" fill="none" stroke="#ffffff" strokeWidth="1.3" />
        </>
      )}
      {item.id === 'tile_switch_b' && (
        <>
          <rect x="5" y="5" width="18" height="18" rx="2" fill="rgba(224,64,251,0.12)" stroke={c} strokeWidth="1.8" strokeDasharray="4 2.5" />
          <polygon points="14,9 19,14 14,19 9,14" fill="none" stroke={c} strokeWidth="1.3" />
        </>
      )}
      {item.id === 'tile_spike' && (
        <path d="M5 22 L10 8 L14 22 L18 8 L23 22 Z" fill={c} />
      )}
      {item.id === 'tile_plasma' && (
        <rect x="4" y="10" width="20" height="13" rx="2" fill={c} />
      )}
      {item.id === 'tile_water' && (
        <path d="M4 13 Q9 9 14 13 T24 13 V23 H4 Z" fill={c} />
      )}
      {item.id === 'tile_laser' && (
        <line x1="14" y1="4" x2="14" y2="24" stroke={c} strokeWidth="3.5" />
      )}
      {item.id === 'tile_egate' && (
        <>
          <rect x="10" y="4" width="8" height="20" fill="#2b3566" stroke={c} strokeWidth="1.5" />
          <line x1="14" y1="6" x2="14" y2="22" stroke={c} strokeWidth="2" />
        </>
      )}
      {item.id === 'tile_bridge' && (
        <rect x="4" y="11" width="20" height="5" rx="1" fill={c} />
      )}
      {item.id === 'tile_keydoor' && (
        <>
          <rect x="9" y="4" width="10" height="20" rx="1" fill="#3a2d15" stroke={c} strokeWidth="1.6" />
          <circle cx="14" cy="13" r="2.2" fill={c} />
        </>
      )}
      {item.id === 'wire_source' && (
        <circle cx="14" cy="14" r="7" fill="none" stroke={c} strokeWidth="2.4" />
      )}
      {item.id === 'wire_switch' && (
        <>
          <rect x="7" y="18" width="14" height="4" fill="#4b59a5" />
          <line x1="14" y1="18" x2="19" y2="8" stroke={c} strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {item.id === 'wire_conduit' && (
        <path d="M4 14 H24 M14 4 V24" stroke={c} strokeWidth="2.6" />
      )}
      {item.id === 'wire_capacitor' && (
        <rect x="8" y="6" width="12" height="16" rx="2" fill="#172347" stroke={c} strokeWidth="2" />
      )}
      {item.id === 'wire_tube_straight' && (
        <>
          <rect x="4" y="10" width="20" height="8" rx="1.5" fill="#121c38" stroke="#5c72b8" strokeWidth="1.2" />
          <line x1="4" y1="14" x2="24" y2="14" stroke={c} strokeWidth="3" />
          <rect x="3" y="9" width="2.5" height="10" rx="0.8" fill="#4f64a8" />
          <rect x="22.5" y="9" width="2.5" height="10" rx="0.8" fill="#4f64a8" />
        </>
      )}
      {item.id === 'wire_tube_elbow' && (
        <>
          <path d="M14 4 V14 H24" fill="none" stroke="#3c4d85" strokeWidth="7.5" strokeLinejoin="round" />
          <path d="M14 4 V14 H24" fill="none" stroke={c} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="14" cy="14" r="3" fill="#0d1730" stroke={c} strokeWidth="1.2" />
        </>
      )}
      {item.id === 'wire_tube_tee' && (
        <>
          <path d="M4 14 H24 M14 4 V14" fill="none" stroke="#3c4d85" strokeWidth="7" strokeLinejoin="round" />
          <path d="M4 14 H24 M14 4 V14" fill="none" stroke={c} strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="14" cy="14" r="2.8" fill="#0d1730" stroke={c} strokeWidth="1.2" />
        </>
      )}
      {item.id === 'ent_plate' && (
        <rect x="5" y="17" width="18" height="5" rx="1" fill={c} />
      )}
      {item.id === 'ent_spawn' && (
        <>
          <rect x="8" y="6" width="12" height="16" rx="4" fill="#e6f2ff" />
          <rect x="11" y="9" width="7" height="4" rx="1" fill={c} />
        </>
      )}
      {item.id === 'ent_spawn_slot' && (
        <>
          <rect x="6" y="5" width="16" height="18" rx="4" fill="none" stroke={c} strokeWidth="1.8" strokeDasharray="3 2" />
          <text x="14" y="17.5" textAnchor="middle" fill={c} fontSize="9" fontWeight="700" fontFamily="monospace">P+</text>
        </>
      )}
      {item.id === 'ent_exit' && (
        <circle cx="14" cy="14" r="8" fill="none" stroke={c} strokeWidth="2.8" strokeDasharray="6 3" />
      )}
      {item.id === 'ent_checkpoint' && (
        <>
          <rect x="13" y="10" width="2.5" height="13" fill="#5e6fb8" />
          <circle cx="14.2" cy="8" r="3.5" fill={c} />
        </>
      )}
      {(item.id === 'ent_crate' || item.id === 'ent_float_crate') && (
        <rect x="6" y="6" width="16" height="16" rx="3" fill={item.id === 'ent_float_crate' ? '#263469' : '#6e4722'} stroke={c} strokeWidth="1.8" />
      )}
      {(item.id === 'ent_plat_h' || item.id === 'ent_plat_v') && (
        <>
          <rect x="4" y="11" width="20" height="6" rx="1.5" fill="#2b3569" stroke={c} strokeWidth="1.6" />
          <circle cx="14" cy="14" r="2" fill="#8affc8" />
        </>
      )}
      {item.id === 'ent_plat_arc' && (
        <>
          <circle cx="14" cy="8" r="2.2" fill="#202a52" stroke={c} strokeWidth="1.4" />
          <path d="M6.5 16 A9 9 0 0 0 21.5 16" fill="none" stroke={c} strokeWidth="1.3" strokeDasharray="2.5 2" />
          <rect x="7" y="16" width="14" height="5" rx="1.5" fill="#2b3569" stroke={c} strokeWidth="1.5" />
        </>
      )}
      {(item.id === 'ent_shard' || item.id === 'ent_mega_shard') && (
        <polygon points="14,4 21,14 14,24 7,14" fill={c} />
      )}
      {item.id === 'ent_key' && (
        <>
          <circle cx="10" cy="14" r="3.5" fill="none" stroke={c} strokeWidth="2" />
          <line x1="13.5" y1="14" x2="22" y2="14" stroke={c} strokeWidth="2" />
        </>
      )}
      {item.id === 'tile_tesla_node' && (
        <>
          <circle cx="14" cy="14" r="9" fill="#0c1b2e" stroke={c} strokeWidth="2" />
          <circle cx="14" cy="14" r="5.5" fill="none" stroke="#fbbf24" strokeWidth="1.4" strokeDasharray="3 2" />
          <path d="M15 8 L11 14 H14 L13 20 L17 14 H14 Z" fill="#ffffff" />
        </>
      )}
      {item.id === 'tile_cryo_piston' && (
        <>
          <rect x="6" y="13" width="16" height="11" rx="2.5" fill="#0e1e36" stroke={c} strokeWidth="1.8" />
          <rect x="8" y="4" width="12" height="9" rx="2" fill="rgba(125,211,252,0.4)" stroke="#e0faff" strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M14 6 L17 10 H11 Z" fill="#ffffff" />
        </>
      )}
      {item.id === 'tile_star' && (
        <>
          <circle cx="14" cy="14" r="11" fill="none" stroke={c} strokeWidth="1.4" strokeDasharray="3 2.8" />
          <path d="M14 6 L15.8 12.2 L22 14 L15.8 15.8 L14 22 L12.2 15.8 L6 14 L12.2 12.2 Z" fill={c} />
          <circle cx="14" cy="14" r="2.4" fill="#ffffff" />
        </>
      )}
      {item.id === 'tile_kinetic_mem' && (
        <>
          <polygon points="14,3 23,8.5 23,19.5 14,25 5,19.5 5,8.5" fill="rgba(40,28,10,0.75)" stroke={c} strokeWidth="1.8" />
          <path d="M9 14 H18 M15 10 L19 14 L15 18" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {item.id === 'tile_wind' && (
        <>
          <rect x="5" y="10" width="18" height="13" rx="3" fill="#131b36" stroke={c} strokeWidth="1.6" />
          <circle cx="14" cy="16.5" r="3.2" fill="#38f9d7" />
          <path d="M9 8 L9 4 M14 8 L14 3 M19 8 L19 4" stroke="#9ff7ff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {(item.id === 'tile_beat_a' || item.id === 'tile_beat_b') && (
        <>
          <rect x="4" y="4" width="20" height="20" rx="3" fill="#10182b" stroke={c} strokeWidth="1.8" />
          <circle cx="14" cy="14" r="6" fill="none" stroke={c} strokeWidth="1.4" />
          <text x="14" y="17.5" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#ffffff">
            {item.id === 'tile_beat_a' ? '1' : '2'}
          </text>
        </>
      )}
      {item.id === 'tile_bumper' && (
        <>
          <polygon points="10,4 18,4 24,10 24,18 18,24 10,24 4,18 4,10" fill="#181429" stroke={c} strokeWidth="1.8" />
          <path d="M10 18 L18 10 M12 10 H18 V16" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {item.id === 'tile_dream' && (
        <>
          <rect x="4" y="4" width="20" height="20" rx="1.5" fill="#071226" stroke={c} strokeWidth="1.8" />
          <path d="M4 10 Q14 13 24 10 M4 18 Q14 15 24 18 M10 4 Q13 14 10 24 M18 4 Q15 14 18 24" fill="none" stroke="#2dd4bf" strokeWidth="1.1" opacity="0.85" />
          <circle cx="14" cy="14" r="2.4" fill="#cffafe" />
          <path d="M4 8 V4 H8 M20 4 H24 V8 M24 20 V24 H20 M8 24 H4 V20" fill="none" stroke="#f0abfc" strokeWidth="1.6" />
        </>
      )}
      {item.id === 'tile_glass' && (
        <>
          <rect x="4" y="4" width="20" height="20" rx="2" fill="rgba(128,232,255,0.28)" stroke={c} strokeWidth="1.6" />
          <path d="M6 12 L12 6 M10 22 L22 10" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
        </>
      )}
      {item.id === 'tile_electro_wall' && (
        <>
          <rect x="4" y="4" width="20" height="20" rx="2" fill="#181024" stroke={c} strokeWidth="2" />
          <path d="M15 7 L10 15 H14 L13 21 L18 13 H14 Z" fill="#ffd166" />
        </>
      )}
      {item.id === 'ent_chase' && (
        <>
          <rect x="3" y="4" width="9" height="20" fill={c} />
          <path d="M15 9 L21 14 L15 19 M20 9 L26 14 L20 19" fill="none" stroke={c} strokeWidth="2" />
        </>
      )}
      {item.id === 'ent_grapple_node' && (
        <>
          <circle cx="14" cy="14" r="8" fill="none" stroke={c} strokeWidth="1.8" strokeDasharray="5 3" />
          <circle cx="14" cy="14" r="4" fill="#0e1630" stroke="#38f9d7" strokeWidth="1.6" />
          <circle cx="14" cy="14" r="1.6" fill="#ffffff" />
        </>
      )}
      {item.id === 'ent_mite' && (
        <>
          <path d="M14 14 Q4 3 3 12 Q5 18 13 16 Q6 20 9 24 Q14 23 14 17 Q14 23 19 24 Q22 20 15 16 Q23 18 25 12 Q24 3 14 14Z" fill={c} />
          <ellipse cx="14" cy="15" rx="2" ry="6" fill="#1b1216" />
        </>
      )}
      {item.id === 'ent_sac' && (
        <>
          <path d="M14 1 V9" stroke={c} strokeWidth="1.6" />
          <path d="M11 9 H17 Q24 16 21 25 H7 Q4 16 11 9Z" fill={c} />
        </>
      )}
      {item.id === 'ent_ciseaux' && (
        <>
          <path d="M10 13 L26 6 M10 15 L26 22" stroke={c} strokeWidth="2.6" />
          <circle cx="7" cy="9" r="4" fill="none" stroke={c} strokeWidth="2.2" />
          <circle cx="7" cy="19" r="4" fill="none" stroke={c} strokeWidth="2.2" />
        </>
      )}
      {item.id === 'ent_pate' && (
        <>
          <path d="M3 24 Q5 9 14 9 Q23 9 25 24Z" fill={c} />
          <circle cx="11" cy="16" r="2" fill="#fff" />
          <circle cx="17" cy="16" r="2" fill="#fff" />
        </>
      )}
      {item.id === 'ent_aiguille' && (
        <>
          <path d="M7 12 Q12 9 17 13 T26 14" fill="none" stroke="#c4281c" strokeWidth="1.8" />
          <path d="M2 14 Q4 9 9 10 L26 20 L8 18 Q3 18 2 14Z" fill={c} />
          <circle cx="7" cy="14" r="2" fill="#1b1216" />
        </>
      )}
      {item.id === 'ent_masque' && (
        <>
          <path d="M4 5 Q14 1 24 5 Q26 19 14 26 Q2 19 4 5Z" fill={c} />
          <path d="M7 11 Q10 8 12 11 M16 11 Q18 8 21 11 M8 16 Q14 24 20 16 Q14 19 8 16Z" fill="#1b1216" stroke="#1b1216" strokeWidth="1.4" />
        </>
      )}
      {item.id === 'ent_sentinel' && (
        <>
          <path d="M5 11 L10 8 L20 9 L23 14 L21 19 L7 19 Z" fill="#1b2238" stroke="#536599" strokeWidth="1.2" />
          <rect x="13" y="11" width="7" height="4.5" rx="1.5" fill="#04060d" />
          <circle cx="17.5" cy="13.2" r="1.8" fill="#e879f9" />
          <ellipse cx="14" cy="22" rx="7" ry="1.8" fill="rgba(232,121,249,0.45)" />
        </>
      )}
      {item.id === 'ent_drone' && (
        <>
          <ellipse cx="14" cy="6.5" rx="7.5" ry="2" fill="none" stroke="#4ef2d2" strokeWidth="1.4" />
          <circle cx="14" cy="14.5" r="6" fill="#1b2238" stroke="#536599" strokeWidth="1.3" />
          <circle cx="14" cy="14.5" r="3.4" fill="#04060d" />
          <circle cx="14.5" cy="14.5" r="1.8" fill="#e879f9" />
          <path d="M11 20 L11 24 M17 20 L17 24" stroke="#4ef2d2" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {item.id === 'ent_turret' && (
        <>
          <path d="M6 4 H22 L19 9 H9 Z" fill="#232c47" stroke="#536599" strokeWidth="1.1" />
          <rect x="9" y="5.5" width="2.2" height="1.8" fill="#4ef2d2" />
          <rect x="16.8" y="5.5" width="2.2" height="1.8" fill="#4ef2d2" />
          <path d="M8 10 H20 L18 17 Q14 20 10 17 Z" fill="#1b2238" stroke="#536599" strokeWidth="1.2" />
          <circle cx="14" cy="14.5" r="2.2" fill="#e879f9" />
          <line x1="14" y1="18" x2="14" y2="24" stroke="#ff3e7f" strokeWidth="2.2" />
        </>
      )}
      {item.id === 'ent_jumper' && (
        <>
          <path d="M9 6 H19 L22 12 L20.5 18 H7.5 L6 12 Z" fill="#1b2238" stroke="#536599" strokeWidth="1.3" />
          <rect x="9.5" y="9" width="9" height="4.8" rx="1.8" fill="#04060d" />
          <circle cx="15.2" cy="11.4" r="1.9" fill="#e879f9" />
          <ellipse cx="14" cy="21" rx="6.5" ry="2" fill="#121829" stroke="#4ef2d2" strokeWidth="1.3" />
        </>
      )}
      {item.id === 'ent_shield' && (
        <>
          <rect x="5" y="10" width="3" height="8" rx="1.2" fill="#4ef2d2" />
          <path d="M8 6 H16 L18 10 V20 L15 23 H8 Z" fill="#1b2238" stroke="#536599" strokeWidth="1.2" />
          <rect x="11" y="9" width="5" height="4.5" rx="1" fill="#04060d" />
          <circle cx="14" cy="11.2" r="1.5" fill="#e879f9" />
          <path d="M20 5 Q25 14 20 23" fill="none" stroke="#f0abfc" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {item.id === 'ent_parasite' && (
        <>
          <ellipse cx="14" cy="11.5" rx="6.5" ry="4.5" fill="#d946ef" opacity="0.85" />
          <path d="M5 17 Q9 9 13 11 L12 18 H6 Z M15 11 Q20 10 23 16 L21 18 H15 Z" fill="#1b2238" stroke="#536599" strokeWidth="1.1" />
          <circle cx="19" cy="15" r="1.4" fill="#e879f9" />
          <path d="M10 19 L9 23 M14 19 L14 23.5 M18 19 L19 23" stroke="#4ef2d2" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
      {item.id === 'ent_blinker' && (
        <>
          <ellipse cx="14" cy="14.5" rx="9" ry="2.8" fill="none" stroke="#e879f9" strokeWidth="1.4" />
          <polygon points="14,4 20,12 14,10.5 8,12" fill="#1b2238" stroke="#536599" strokeWidth="1.1" />
          <polygon points="9,16.5 14,15 19,16.5 14,24" fill="#1b2238" stroke="#536599" strokeWidth="1.1" />
          <ellipse cx="14" cy="13.8" rx="4" ry="1.6" fill="#4ef2d2" />
          <ellipse cx="14" cy="9" rx="1.2" ry="2" fill="#e879f9" />
        </>
      )}
      {item.id === 'ent_shooter' && (
        <>
          <ellipse cx="10.5" cy="23.5" rx="6.5" ry="1.6" fill="#38f6d2" opacity="0.78" />
          <path d="M4.5 15 L6.2 9.2 Q7.4 7.4 10.5 7.4 L14.5 7.8 Q16.8 8.3 17.6 11 L18.2 15 Z" fill="#1b2238" stroke="#5b70a8" strokeWidth="1.1" />
          <path d="M5.5 16.5 H17.2 L15.6 20.5 H7 Z" fill="#151b2d" stroke="#455582" strokeWidth="1" />
          <rect x="10.5" y="10.2" width="5.2" height="3.2" rx="1.5" fill="#04060d" />
          <circle cx="13.6" cy="11.8" r="1.35" fill="#e879f9" />
          <line x1="18.2" y1="10.2" x2="24.2" y2="10.2" stroke="#7d96c8" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="18.0" y1="13.6" x2="26.2" y2="13.6" stroke="#e879f9" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="18.2" y1="17.0" x2="24.2" y2="17.0" stroke="#7d96c8" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {item.id === 'ent_alarm' && (
        <>
          <line x1="6" y1="5" x2="22" y2="5" stroke="#38f9d7" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="6" y1="23" x2="22" y2="23" stroke="#38f9d7" strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="9,8 19,8 22,14 19,20 9,20 6,14" fill="#1b2238" stroke="#5b70a8" strokeWidth="1.2" />
          <circle cx="14" cy="14" r="3.4" fill="#050814" />
          <circle cx="14" cy="14" r="1.9" fill="#ff2a78" />
        </>
      )}
      {item.id === 'ent_magnet' && (
        <>
          <ellipse cx="14" cy="14" rx="10" ry="3.2" fill="none" stroke="#38f9d7" strokeWidth="1.3" transform="rotate(-24 14 14)" />
          <path d="M8 12 A6 6 0 0 1 20 12 Z" fill="#1b2238" stroke="#ff2e93" strokeWidth="1.4" />
          <path d="M8 16 A6 6 0 0 0 20 16 Z" fill="#1b2238" stroke="#38f9d7" strokeWidth="1.4" />
          <circle cx="14" cy="14" r="2.2" fill="#38f9d7" />
        </>
      )}
      {item.id === 'ent_manta' && (
        <>
          <path d="M23 14 Q14 5 5 8 L9 14 L5 20 Q14 23 23 14 Z" fill="#1b2238" stroke="#5b70a8" strokeWidth="1.2" />
          <path d="M16 12 L9 9.5 M16 16 L9 18.5" stroke="#e879f9" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="18.5" cy="14" r="1.7" fill="#ff2e97" />
        </>
      )}
      {item.id === 'ent_cutter' && (
        <>
          <path d="M5 12 A9 9 0 0 1 16 5" fill="none" stroke="#ff2e97" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M23 14 A9 9 0 0 1 14 23" fill="none" stroke="#ff2e97" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M9 21 A9 9 0 0 1 6 13" fill="none" stroke="#ff2e97" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="14" cy="14" r="5.2" fill="#182036" />
          <circle cx="14" cy="14" r="2.6" fill="#060914" />
          <line x1="10.5" y1="14" x2="17.5" y2="14" stroke="#ff2e97" strokeWidth="1.5" />
          <circle cx="14" cy="14" r="1.2" fill="#ffffff" />
        </>
      )}
      {item.id === 'ent_lens' && (
        <>
          <line x1="4" y1="8" x2="14" y2="14" stroke="#ff2e97" strokeWidth="1.3" strokeDasharray="2 1.5" />
          <line x1="14" y1="14" x2="24" y2="20" stroke="#ff2e97" strokeWidth="1.5" />
          <line x1="3" y1="10" x2="7" y2="6" stroke="#67f2e8" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="21" y1="22" x2="25" y2="18" stroke="#67f2e8" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="14,4 19,10 19,18 14,24 9,18 9,10" fill="#182036" />
          <polygon points="14,10.5 16.5,14 14,17.5 11.5,14" fill="#67f2e8" />
        </>
      )}
      {item.id === 'ent_coil' && (
        <>
          <path d="M22 10 Q16 14 12 12 T4 18" fill="none" stroke="#c06cff" strokeWidth="2" strokeLinecap="round" />
          <polygon points="24,9 18,7 19.5,10.5 17.5,13" fill="#1b2238" />
          <line x1="19" y1="10" x2="22.5" y2="9.3" stroke="#ff2e97" strokeWidth="1.4" />
          <polygon points="15,12.5 11,10.5 12,13 10.5,15" fill="#1b2238" />
          <polygon points="7,17 3,16.5 4.5,18.5 3.5,20" fill="#38f9d7" />
        </>
      )}
      {item.id === 'ent_tether' && (
        <>
          <path d="M14 8 Q17 14 14 20" fill="none" stroke="#e040fb" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M14 8 Q16 14 14 20" fill="none" stroke="#ffffff" strokeWidth="0.9" strokeLinecap="round" />
          <polygon points="6,7 22,7 19,4 9,4" fill="#1e2740" stroke="#95addb" strokeWidth="0.8" />
          <rect x="12" y="5" width="4.5" height="1.3" rx="0.6" fill="#ff2a85" />
          <polygon points="6,21 22,21 19,24 9,24" fill="#1e2740" stroke="#95addb" strokeWidth="0.8" />
          <rect x="12" y="21.7" width="4.5" height="1.3" rx="0.6" fill="#38f9d7" />
        </>
      )}
      {item.id === 'ent_lattice' && (
        <>
          <path d="M8 14 L14 6 L20 14 L14 22 Z" fill="none" stroke="#ff2a85" strokeWidth="1" strokeDasharray="2 1.5" />
          <polygon points="14,3 17,7.5 14,9 11,7.5" fill="#1c2338" stroke="#95addb" strokeWidth="0.8" />
          <polygon points="24.5,14 20,17 18.5,14 20,11" fill="#1c2338" stroke="#38f9d7" strokeWidth="1" />
          <circle cx="20.5" cy="14" r="1.6" fill="#38f9d7" />
          <polygon points="14,25 11,20.5 14,19 17,20.5" fill="#1c2338" stroke="#95addb" strokeWidth="0.8" />
          <polygon points="3.5,14 8,11 9.5,14 8,17" fill="#1c2338" stroke="#95addb" strokeWidth="0.8" />
          <circle cx="7.5" cy="14" r="1.2" fill="#e040fb" />
        </>
      )}
      {item.id === 'ent_horizon' && (
        <>
          <circle cx="14" cy="14" r="11" fill="rgba(56,249,215,0.08)" stroke="rgba(56,249,215,0.35)" strokeWidth="1" strokeDasharray="2.5 2.5" />
          <path d="M5.5 8 A10.8 10.8 0 0 1 19 4.5" fill="none" stroke="#38f9d7" strokeWidth="2.1" strokeLinecap="round" />
          <ellipse cx="14" cy="14" rx="8.5" ry="4.5" fill="none" stroke="#95addb" strokeWidth="1.2" strokeDasharray="6 3" />
          <polygon points="14,5 17,12 16,18 14,23 12,18 11,12" fill="#1b233a" stroke="#95addb" strokeWidth="0.8" />
          <polygon points="14,9 15.2,14 14,19 12.8,14" fill="#e040fb" />
        </>
      )}
      {item.id === 'ent_pendulum' && (
        <>
          <line x1="4" y1="4.5" x2="24" y2="4.5" stroke="#38f9d7" strokeWidth="1.2" strokeLinecap="round" />
          <polygon points="9,4.5 19,4.5 17.5,8.5 10.5,8.5" fill="#1e2740" stroke="#95addb" strokeWidth="0.8" />
          <rect x="11.5" y="6" width="5" height="1.3" rx="0.6" fill="#ff3cac" />
          <path d="M13 8.8 Q11.5 14 13.5 19.5" fill="none" stroke="#e040fb" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M15 8.8 Q13.5 14 15.5 19.5" fill="none" stroke="#ff3cac" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M6.5 18.5 Q14 21 21.5 18.5 Q19 25 14 25.2 Q9 25 6.5 18.5 Z" fill="#1b233a" stroke="#95addb" strokeWidth="0.8" />
          <path d="M7.5 20.5 Q14 26.2 20.5 20.5" fill="none" stroke="#ff3cac" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {item.id === 'ent_glaive' && (
        <>
          <path d="M22 6 C14 6 9 9 7 13 C9 17 14 20 19 21 C15 17 12.5 15 11.5 13 C13 11 16 9 22 6 Z" fill="#1e2740" stroke="#38f9d7" strokeWidth="1.1" />
          <path d="M20.5 7.2 C15.5 9.5 12.5 11 11.5 13 C13 15 15.5 17.2 18.2 20" fill="none" stroke="#38f9d7" strokeWidth="1.3" strokeLinecap="round" />
          <polygon points="10,12 16,8.5 15,15 10.5,21 6.5,18" fill="#1b233a" stroke="#95addb" strokeWidth="0.8" />
          <line x1="8" y1="12.5" x2="13.5" y2="11.5" stroke="#ff3cac" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
      {item.id === 'ent_dredge' && (
        <>
          <line x1="3" y1="21" x2="25" y2="21" stroke="#ff3cac" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M23 19.5 C19 15 15 14 12.5 13 C11 8.5 9 6 7 5 C8.5 9.5 8.8 12.5 7.5 14.5 C5 15.5 4 17 3.5 19.5 Z" fill="#1c243b" stroke="#95addb" strokeWidth="0.9" />
          <path d="M7.3 5.5 C8.6 9.5 8.8 12.2 7.8 14.2" fill="none" stroke="#ff3cac" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="14" y1="17" x2="20.5" y2="18.2" stroke="#38f9d7" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
      {item.id === 'ent_boss' && (
        <>
          <circle cx="14" cy="13" r="10.5" fill="none" stroke="#e879f9" strokeWidth="1.2" strokeDasharray="4 2.5" />
          <polygon points="14,4 19,9 17,15 14,23 11,15 9,9" fill="#1b2238" stroke="#7c94d4" strokeWidth="1.2" />
          <polygon points="4,10 9,9 8,17 4,15" fill="#1b2238" stroke="#ff2a78" strokeWidth="1.1" />
          <polygon points="24,10 19,9 20,17 24,15" fill="#1b2238" stroke="#ff2a78" strokeWidth="1.1" />
          <circle cx="14" cy="11" r="2" fill="#ff2a78" />
          <circle cx="14" cy="16" r="2.1" fill="#38f9d7" />
        </>
      )}
      {item.id === 'ent_room_door' && (
        <>
          <rect x="6" y="5" width="16" height="18" rx="3" fill="#0d2633" stroke="#38f9d7" strokeWidth="1.8" />
          <path d="M11 10 L16 14 L11 18" fill="none" stroke="#38f9d7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {item.id === 'ent_story_trigger' && (
        <>
          <rect x="5" y="6" width="18" height="16" rx="2" fill="#1d1336" stroke="#c08bff" strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="14" cy="14" r="3" fill="#c08bff" />
        </>
      )}
      {item.entityKind === 'ability_pickup' && (
        <>
          <polygon points="14,4 22,9 22,19 14,24 6,19 6,9" fill="#101b38" stroke={c} strokeWidth="2" />
          <circle cx="14" cy="14" r="3.4" fill={c} />
        </>
      )}
    </svg>
  );
};
