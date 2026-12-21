# Gravity Protocol — QA Report (Steam Release Candidate)

## 1. Automated Test Suite (`npm test` & `src/game/qa.test.ts`)
- **Total Tests**: **230 / 230 passing** (`0` failures, `0` skipped)
- **TypeScript Check**: `npx tsc --noEmit -p .` — clean (`0` errors)
- **Production Build**: `npm run build` / `compile_applet` — clean
- **Covered Subsystems**:
  - **1P Movement & Physics**: Gravity, dash, coyote time, input buffers, precision respawn, zero-G fields, wind turbines, cryo pistons, Tesla wires, selectors, beat blocks, portals.
  - **Campaign Solver & Integrity**: All **89 precision rooms** across **7 chapters** (`Ch.1 La Chute` through `Ch.7 Le Cœur`, including `La Fonderie` and `L'Abîme`) validated via `validateLevel(..., { inWorld: true })` and `validateWorld(...)` with deterministic solver verification and complete **FR / EN** room titles.
  - **Multiplayer Engine (`src/game/multiplayer.test.ts`)**: Split keyboard (`AZERTY` & `QWERTY` zero key conflicts), 3+ gamepad mapping, independent dash/gravity/step physics, dynamic camera framing (`[0.70, 1.0]` zoom + rubberband catch-up), bubble rescue & total-wipe reset, optional `solidPlayers` head-standing, Race scoring + chapter win persistence, and solo Time-Trial Ghost recording/interpolation.
  - **Localization Parity (`src/game/qa.test.ts`)**: 100% key and `{placeholder}` parity across French (`fr`) and English (`en`) dictionaries in `src/game/i18nStrings.ts`.
  - **Save Compatibility**: Verified preservation of `gravity_protocol_*` (`gravity_protocol_room_edits_v1`, saves, ghosts, settings, race records) and cloud-save merge ordering.

## 2. Live Browser Verification Matrix (Headless Chromium)
| Resolution & Locale | Views Verified | Result |
| --- | --- | --- |
| **1440×900 (EN)** | First-Launch Modal, Title Screen, Options (Audio/Controls/Display/Assist), Couch Play Lobby (Mode, Chapter, Join, Solid Players) | Pass · `0` console errors |
| **1280×800 (FR · Steam Deck)** | Title Screen (`Jouer / Multijoueur local / Créer un monde / Options`), Options Display, Co-Op Gameplay HUD, Race Gameplay HUD, Chapter Title Card | Pass · `0` console errors |

## 3. Issues Found & Fixed During Live QA
1. **French Title CTA Wrapping (`1280×800`)**: The title button container (`max-w-2xl`) caused `Options` to wrap onto a second row in French. Widened container to `max-w-3xl` in `src/components/TitleScreen.tsx` and re-verified (`top: 345px` across all 4 primary buttons).
2. **Spurious `G0` Badge in Early Chapters**: Multiplayer HUD badges displayed `G0` in chapters before the Gravity Flip module was unlocked. Gated `G{gravCharge}` behind `hud.abilities.gravityFlip` in `src/components/GameHUD.tsx` and re-verified live (`P1 / P2` clean badges).
3. **Multiplayer Exit Victory & Finish Freeze**: Fixed `victoryAscension` per-player snapshot coordinates and early return on finished runs in `src/game/simulation/multiplayer.ts` so Co-Op/Race clears lock players cleanly during exit ascension.

## 4. Release Readiness Sign-Off
- **Console / Runtime Errors**: `0` errors, `0` warnings.
- **Status**: **Release Candidate Approved** — ready for packaging and Steam store publishing.
