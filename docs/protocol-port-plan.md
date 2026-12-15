# Porting the Protocol campaign from the Windows demo

Source: `GravityProtocol-Windows.zip` → `resources/app.asar` → `dist/assets/index-BUPmcftF.js`.
The rooms and story are in the bundle as plain data, starting at `var tl=-8,nl=[`.

## Data to port (new file `src/game/protocolWorld.ts`)
- 59 rooms as ASCII maps with a legend (`Xc` tiles, `Zc` entities; `1-9` = ability pickups).
  - THE FALL `pw_c*` (10 rooms, absolute x/y).
  - THE LAB `pw_d*` (22) and THE CORE `pw_e*` (20, list `ll`): placed by entry/exit rows.
  - ZERO POINT `pw_f*` (7).
  - Chapters are separated by a 12-column gap.
- Every room has `precision: true`. The world starts with `{ dash: true }`.
- 13 story scenes (`Cl`). Speakers: ai/Helios, perigee, nova, system, echo (custom name), sentinel.
  - Steps: card / say / fx.
  - Props: `terminal`, `nova_carcass`.
- English names and hints are in `vl`; chapter labels are in `_l`.

## Engine changes (the demo vs our code differ only here)
- Player fields: `airDashUsed`, `airFlipUsed`, `gravCharge`, `flipDeniedTimer`, `gravPickupLock`, `lastWallJumpDir` (and `wallReclimb*`, which the demo never sets).
- `refillDash(resetCd=true)`: sets `airDashUsed=false` and `dashCd=0`. It replaces every `dashCd=0` refill: crystal, bumper, pogo, grapple, dream exit, kinetic, chrono, bounce.
- `triggerDash`:
  - blocked when `airDashUsed && !grounded && !inZeroG`;
  - `dashCd` is .45 (not .68);
  - sets `airDashUsed = !inZeroG`; a slam also sets it.
- `step`:
  - `dashBuf` also requires `(!airDashUsed || grounded || inZeroG)`;
  - on ground or in zero-G: `airFlipUsed=false`, and `airDashUsed=false` once the dash has ended;
  - landing calls `refillDash`; so does riding a platform;
  - wall jump is refused when `wallCoyoteDir === lastWallJumpDir` (reset on the ground);
  - wall probe: 5 px, 3 rows, coyote .13, only when `wallJumpLockTimer <= 0`;
  - falling past the room edge (rows*64+96) kills.
- Precision mode (`level.precision`):
  - any damage → `triggerCelesteRespawn(false,false)`;
  - flipping needs `gravCharge` (else `flipDeniedTimer=.35`); using it empties the charge and sets `gravPickupLock=.35`;
  - ice cannot be climbed; no pogo on spikes;
  - the safe anchor only updates when `precisionAnchorPending` (set on room change) and then stores `anchorGravCharge`;
  - respawn restores `gravCharge` and reactivates all crystals;
  - the camera never crosses into a different zone.
- New entity `gravity_crystal` (in the `dashCrystals` list, `kind: 'gravity'`): radius 36, gives `gravCharge=1`, respawns after 2.4 s.
- Chapter airlocks:
  - `Pn` pairs facing openings between regions of different zones (gap ≤ 24 columns);
  - `checkPortalEntry` starts `portalJump` {t, half: .3}, which moves the player across the gap;
  - drawing: `Ln`/`In`/`Fn` for the airlock, `Rn` for the jump. `startZoneShutter` only spawns particles.
- `assist` = {infiniteDash, infiniteFlip, invincible}.
- `deaths` is restored from the save.
- `storyTrigger.prop`.
- Renderer:
  - `drawGravityCrystalVisual`, `drawGravChargeCue`, `drawStoryProp`;
  - `drawHeartCore` (in `pw_e8_coeur` at col 37.5, row 7);
  - brighter zero-G fields and wind streams;
  - a dark backdrop overlay of .38 in precision mode.
- HUD in precision mode: deaths + time instead of score.
- New sounds: gravityCrystal, portalPass, crumble*, zeroGEnter/Exit.

Diff tools are in the session scratchpad (`tools/min_diff.cjs`, `class_diff.cjs`, `jsscan.cjs`); results are in `simdiff/` and `rdiff/`.

## After the port
List the blocks the campaign never uses, then propose the story after Zero Point (the Heart, the six units, Ilse Varan, Okoro) for the user to approve.
