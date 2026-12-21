# Gravity Protocol — v1.0 Steam Release Notes

Welcome to **Gravity Protocol v1.0 (Steam Release Candidate)**! Below is a summary of every major system and milestone shipped in this release.

## Desktop & Steamworks Integration
- **Electron Desktop Packaging**: Native Windows x64 (`dist:win`) and Linux x64 (`dist:linux`) builds configured with `electron-builder.yml`, fullscreen/windowed toggle, resolution presets, VSync control, and automatic pause on window focus loss.
- **Steamworks SDK Ready**: Seamless Steam init, Steam Overlay hooks, Steam Cloud saves merged cleanly with local user-data JSON persistence, and achievement triggers — while remaining gracefully playable standalone without Steam running.
- **Steam Deck First-Class Support**: Legible 1280×800 UI scaling and 100% plug-and-play gamepad navigation across all menus, HUD overlays, and gameplay without needing a keyboard.

## 7-Chapter Precision Campaign (89 Rooms)
- **Full Descent Campaign**: *Ch.1 The Fall*, *Ch.2 The Lab*, *Ch.3 The Core*, *Ch.4 Zero Point*, *Ch.5 The Foundry*, *Ch.6 The Abyss*, and *Ch.7 The Heart*, linked continuously by seamless portal airlocks with 22 bilingual story cutscenes and an ending credits sequence.
- **Verified Solvability**: Every campaign room is solver-tested (`src/game/roomSolver.ts`) against the real physics engine.

## 2–4 Player Couch Play, Race Mode & Time-Trial Ghosts
- **Couch Co-Op & Chapter Race**: Play 1–4 players locally on one screen using split keyboard (`AZERTY` or `QWERTY` for 2 players on one keyboard) plus any combination of gamepads.
- **Rescue Bubbles & Solid Players**: Fallen allies float into a rescue bubble that follows teammates and pops on contact; total squad wipe resets the room cleanly. Toggle optional *Solid Players* collision to bounce off teammates' heads.
- **Dynamic Camera Framing & Mixed Audio**: Auto-framing camera zoom (`0.70–1.0×`) keeps the whole squad on screen with gentle catch-up assist, while player audio is mixed cleanly so 4 simultaneous players stay crisp.
- **Solo Time-Trial Ghosts**: Record and race against transparent replays of your fastest chapter runs with live ahead/behind split deltas.

## Options, Assist Mode & Original Procedural Soundtrack
- **Full Options Screen**: Independent Master, Music, and SFX sliders; keyboard & gamepad control remapping; display toggles; screen-shake toggle; chapter/full-run speedrun timer; and **Assist Mode** (50–100% game speed, infinite dash, invincibility).
- **Original Multi-Biome Score**: Procedurally composed, zone-adaptive music themes (`src/game/musicThemes.ts`), musical stingers, and spatialized biome ambiences (`src/game/worldAmbience.ts`) with full bilingual **FR / EN** UI parity.

## Visual Contrast & QA Sign-Off
- **Biome Depth & Hazard Readability**: Added far-horizon silhouettes per zone and crisp dark backing contours on spikes and plasma waves for instant readability in high-speed rooms.
- **230 / 230 Automated Tests Passing** & verified zero-console-error Chromium QA across `1440×900` (EN) and `1280×800` (FR).
