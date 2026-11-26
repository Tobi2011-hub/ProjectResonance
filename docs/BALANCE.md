# Balance (before -> after)

`src/data/balance.js` is the single source of truth (Ground Rule 4). This file
records every changed number with its old value, new value and reason
(Ground Rule 7). "Before" = the pre-overhaul runtime value found in the old
`core.js` / `weapons.js`; "After" = the value now in `balance.js`.

## Phase 2 — Player stats & feel (spec 3.1 / 3.2)

| Field | Before | After | Reason |
| --- | --- | --- | --- |
| player.maxHealth | 1200 | 1000 | Tighter HP makes healing/dodge meaningful (~4-6 hits from basic enemies). |
| player.runSpeed | 232 | 260 | Slightly faster base movement improves platformer feel on long stages. |
| player.coyote | 0.12 | 0.10 | 100 ms is the standard fair coyote window; 120 ms was slightly generous. |
| player.jumpBuffer | 0.18 | 0.15 | 150 ms buffer matches the input-buffering target without feeling slippery. |
| player.dashIframes | 0.08 (phase ability only) | 0.20 (everyone) | Dash is now a real defensive option for all frames, not just Phase owners. |
| player.hurtIframes | 0.90 | 1.00 | Consistent post-hit forgiveness across every damage source. |
| player.respawnIframes | 1.10 | 1.10 | Unchanged value, now sourced from balance (no behaviour change). |
| player.airDashCooldown | 0.50 (DASH_COOLDOWN+0.16) | 0.50 | Same value, now an explicit balance field. |
| feel.cameraLookahead | 26 (hardcoded) | 26 | Same value, now data-driven. |
| feel.cameraSlow/FastSpeed | 9 / 16 | 9 / 16 | Same values, now data-driven. |
| feel.cameraFastThreshold | 90 | 90 | Same value, now data-driven. |

_Weapon, secret-weapon and ability tables are filled in their sections below as
those groups land._

## Phase 2 — Animation & hitbox sync (spec 3.1)

| Field | Before | After | Reason |
| --- | --- | --- | --- |
| player.animFrame | not present | derived from `PLAYER_FRAME_DATA` fps | Animation speed is now data-driven per action. |
| melee.hitbox active window | whole 0.22 s swing | windup 0.05 / active 0.10 / recovery 0.12 | Hitbox only damages on active frames, matching the visible arc. |
| melee.life | 0.22 | 0.27 (= windup+active+recovery) | Swing now has a real windup and recovery phase. |
| player.hurtIframes | 0.90 | 1.00 | (repeat) consistent i-frames confirmed across all sources. |

## Phase 2 — New mechanics (spec 3.3)

New data blocks in `balance.js`: `ENERGY`, `COMBO`, `PARRY`, `AIR_COMBO`,
`ENVIRONMENT`. Key values (all tunable there):

| Field | Value | Reason |
| --- | --- | --- |
| energy.max / regenPerSec | 100 / 14 | Resonance meter fuels weapon energyCost; recharges in ~7 s. |
| combo.timeout / maxDamageBonus | 2.2 s / 0.5 | Combo decays after 2.2 s; caps at +50% damage. |
| parry.stanceTime / perfectWindow | 0.35 / 0.15 | 150 ms perfect window rewards timing; 350 ms stance. |
| parry.blockReduction / staggerTime | 0.5 / 0.6 | Non-perfect block halves damage; perfect parry staggers 0.6 s. |
| airCombo.threshold / finisherMult | 3 / 1.5 | 3 air hits arm a 1.5× finisher. |
| environment.crateHp / bounceVelocity | 20 / -620 | Crates break in ~1 melee hit; pads launch ~4 tiles. |

New control binding: `parry` = `KeyV` (rebindable in Settings).