# Audio License & Attribution — Gravity Protocol

All music and sound effects shipped with **Gravity Protocol** are **100% original compositions and procedural Web Audio API sound synthesis** created specifically for this game.

## License Status

- **External audio assets / third-party samples**: None bundled (`music/music.json` override hook is supported for optional user/soundtrack stems, with zero third-party copyrighted audio shipped in the build).
- **Procedural Synthesizer & Soundtrack Themes** (`src/game/audio.ts`, `src/game/audio/musicThemes.ts`):
  - *Orbital Awakening* — Title Theme
  - *Subterranean Echo* — Chapter 1 (The Fall)
  - *Inversion Lab* — Chapter 2 (Gravity Lab)
  - *Thermal Induction* — Chapter 3 (Magnetic Core)
  - *Orbital Horizon* — Chapter 4 (Zero Point)
  - *The Collapse Spire* — Chapter 5 (The Foundry)
  - *Cryo Nocturne* — Chapter 6 (Frozen Sector / The Abyss)
  - *Heart of the Protocol* — Chapter 7 (Finale Challenge Wing)
  - *Safe Airlock* — Rest Sanctuaries
  - *The Sovereign Core* — Heart Room Resonance
  - *Sentinel Prime / Overdrive* — Boss Encounters
  - *Sovereign Horizon* — Ending & Credits Theme
- **Sound Effects & Ambience** (`src/game/audio/sfxPatches.ts`, `src/game/audio/worldAmbience.ts`, `src/game/audio/dreamHum.ts`, `src/game/audio/teslaCurrent.ts`, `src/game/audio/windFalloff.ts`):
  - Generated dynamically at runtime using Web Audio API oscillators, envelopes, biquad filters, stereo panners, and a procedurally filled white-noise buffer.

All compositions, harmonic progressions, and synthesis patches above are original works licensed freely for commercial distribution with **Gravity Protocol** on Steam and desktop platforms.
