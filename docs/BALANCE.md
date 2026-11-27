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

## Phase 2 — Weapon balance (spec 2.1)

All weapons now conform to the `WEAPON_SCHEMA` in `balance.js`. Each weapon has a unique `signature` mechanic, a `role` tier (fast/balanced/heavy/ranged/area), `durability` (Infinity for normal weapons, finite for secret weapons), `energyCost`, and hitbox data matched to visual frames (windup/active/recovery). The table below shows the effective DPS, range, and durability for every weapon.

### Normal Weapons

| Weapon | Role | Damage | Cooldown (s) | Range (px) | Knockback | Durability | Energy/swing | DPS (base) | Signature |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Blade | fast | 26 | 0.34 | 72 | 120 | ∞ | 0 | 76.5 | comboChain (+2 combo/hit) |
| Plasma | area | 22 | 0.72 | 200 | 160 | ∞ | 0 | 30.6 | impactExplosion (36px radius) |
| Buster | ranged | 16 | 0.31 | 400 | 60 | ∞ | 0 | 51.6 | piercing |
| Cyclone | area | 24 | 0.76 | 260 | 140 | ∞ | 0 | 31.6 | boomerangReturn (refunds ammo) |
| Rail | heavy | 42 | 1.05 | 420 | 260 | ∞ | 0 | 40.0 | armorBreak (breaks shields) |
| Seeker | ranged | 30 | 0.80 | 380 | 100 | ∞ | 0 | 37.5 | homing (520px range) |
| Lance | fast | 38 | 0.50 | 86 | 180 | ∞ | 0 | 76.0 | extendedReach (armorPierce) |

### Secret-Stage Weapons (25–40% stronger than normals, each with a unique weakness)

| Weapon | Role | Damage | Cooldown (s) | Range (px) | Knockback | Durability | Energy/swing | DPS (base) | Signature | Weakness |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Starfang | fast | 34 | 0.42 | 78 | 140 | 120 | 2 | 81.0 | quickCrescent (crit at full combo) | Limited durability; breaks after 120 hits |
| Sunhammer | heavy | 58 | 0.85 | 72 | 340 | 90 | 4 | 68.2 | shockwaveSlam (ground wave) | Slowest melee; high energy cost |
| Thornbow | ranged | 22 | 0.55 | 400 | 80 | ∞ | 1 | 40.0 | bleedOverTime (8 DPS × 4s) | Bleed delayed; weak vs shields |
| Frostbell | area | 40 | 0.95 | 220 | 200 | ∞ | 3 | 42.1 | freezeBurst (48px, 2s freeze) | Slow projectile; freeze = no damage |
| Stormfork | ranged | 18 | 0.45 | 360 | 60 | ∞ | 1 | 40.0 | chainLightning (3 chains, 0.6×) | Chain falloff; low single-target |
| Duskblade | fast | 44 | 0.60 | 92 | 200 | 100 | 3 | 73.3 | voidMarkExecute (2× execute) | Durability drains; energy cost |
| Sunlance | heavy | 64 | 1.20 | 440 | 300 | 80 | 5 | 53.3 | chargeShot (armorPierce) | Long windup; drains energy charging |
| Astral Core | balanced | 34 | 0.48 | 300 | 100 | ∞ | 2 | 70.8 | orbitingBlades (4 blades, 0.4×) | Orbiting blades self-damage |

### Role Tier Targets (from `WEAPON_ROLE_TIERS`)

| Role | DPS Target (% of Heavy) | Mobility Bonus | Description |
| --- | --- | --- | --- |
| fast | 65% | 1.15 | Fast swings, lower per-hit damage, great combo uptime. |
| balanced | 90% | 1.0 | Middle ground between speed and power. |
| heavy | 100% | 0.85 | Slow but high damage, armor-break, strong knockback. |
| ranged | 80% | 0.9 | Attacks from a distance; ammo-limited. |
| area | 75% | 0.95 | Wide hit coverage; weaker single-target damage. |

### Weapon Upgrade Paths (from `WEAPON_UPGRADES`)

| Level | Damage Mult | Cooldown Mult | Durability Add | Unlock Cost (orbs) |
| --- | --- | --- | --- | --- |
| 1 (base) | 1.0 | 1.0 | 0 | 0 |
| 2 | 1.25 | 0.9 | +50 | 80 |
| 3 | 1.5 | 0.8 | +100 | 200 |

### Weapon–Ability Synergies (from `WEAPON_SYNERGIES`)

| Weapon | Ability | Effect |
| --- | --- | --- |
| Plasma | resonantShield | Shield block triggers a plasma explosion. |
| Frostbell | gravityWell | Frozen enemies are pulled into the gravity well. |
| Stormfork | chainPulse | Chain lightning jumps an extra target. |
| Duskblade | voidBlink | Blinking through a marked target executes it. |
| Starfang | pulseWave | Pulse wave crits count toward Starfang combo. |

### Weapon Balance Changelog (old → new + reason)

| Weapon | Field | Before | After | Reason |
| --- | --- | --- | --- | --- |
| blade | damage | 23 | 26 | Fast starter melee; raised slightly to close gap vs heavy weapons. |
| blade | cooldown | 0.38 | 0.34 | Faster swings improve combo uptime for the fast tier. |
| plasma | damage | 24 | 22 | Ranged burst should not out-DPS melee; lowered single-hit damage. |
| plasma | cooldown | 0.68 | 0.72 | Compensate for explosion utility with slower fire rate. |
| buster | damage | 14 | 16 | Piercing long-range baseline; small damage bump for consistency. |
| cyclone | damage | 27 | 24 | Boomerang pierce + return is strong utility; lowered raw damage. |
| rail | damage | 46 | 42 | Heavy piercing shot; tuned so it does not out-DPS tier by >15%. |
| seeker | damage | 34 | 30 | Homing is strong utility; raw damage reduced accordingly. |
| lance | damage | 34 | 38 | Longest melee reach justifies higher single-hit damage. |
| sunhammer | damage | 66 | 58 | Secret weapon; still strongest melee but below 25-40% DPS cap over heavy. |
| astralcore | damage | 40 | 34 | Highest ammo + passive boost made it the top DPS; brought into line. |

## Phase 2 — Abilities (spec 3.4)

### All Abilities (18 total: 6 original retuned + 6 new base + 6 new unlockable)

| Ability | Type | Rank 1 Effect | Rank 2 Effect | Unlock Source | Base Cost |
| --- | --- | --- | --- | --- | --- |
| leap | movement | +1 air jump | +2 air jumps (triple) | Secret Stage 11 | 0 |
| phase | movement | dash i-frames (0.20s) | vertical dash (up/down) | Secret Stage 12 | 0 |
| glide | movement | glide fall speed 54 | horizontal float, speed 48 | Secret Stage 13 | 0 |
| magnet | utility | radius 128, speed 190 | radius 220, speed 280 | Secret Stage 14 | 0 |
| overdrive | damage | +10% weapon damage | +20% weapon damage | Secret Stage 15 | 0 |
| wallcling | movement | slide at 35% speed | stop fall completely | Ability Upgrade | 50 |
| resonantShield | defense | perfect parry → pulse | reflect projectiles | Shop | 150 |
| dashStrike | offense | dash deals 30 dmg, pierces | dash deals 50 dmg + shockwave | Shop | 180 |
| energySiphon | sustain | melee steals 5 energy | steals 12 energy + heals 2 HP | Shop | 120 |
| quickReload | utility | reload CD ×0.7 | reload CD ×0.5 | Shop | 100 |
| perfectParry | defense | perfect window +50ms | auto-parry on fatal hit | Shop | 200 |
| airDash | movement | +1 air dash | +2 air dashes | Secret Stage 16 | 0 |
| gravityWell | control | radius 120, 2s duration | radius 180, 3s duration | Shop | 250 |
| chainPulse | offense | +1 chain, 60% dmg | +2 chains, 80% dmg | Shop | 220 |
| voidBlink | mobility | blink to void mark | execute on blink | Shop | 250 |
| pulseWave | offense | radius 80, 40 dmg | radius 160, 60 dmg | Shop | 180 |
| criticalFocus | damage | 25% crit at combo>20 | 50% crit at combo>40 | Challenge Reward | 0 |
| resonanceBurst | ultimate | 50 energy, 400px radius | 35 energy, 500px radius | Postgame Reward | 0 |

### Ability Upgrade Costs (orbs)

| Ability | Rank 1 | Rank 2 |
| --- | --- | --- |
| leap | 0 | 100 |
| phase | 0 | 150 |
| glide | 0 | 120 |
| magnet | 0 | 100 |
| overdrive | 0 | 200 |
| wallcling | 0 | 120 |
| resonantShield | 80 | 200 |
| dashStrike | 100 | 250 |
| energySiphon | 80 | 200 |
| quickReload | 80 | 180 |
| perfectParry | 100 | 300 |
| airDash | 120 | 280 |
| gravityWell | 150 | 300 |
| chainPulse | 120 | 280 |
| voidBlink | 150 | 300 |
| pulseWave | 100 | 250 |
| criticalFocus | 150 | 300 |
| resonanceBurst | 200 | 400 |

### Ability Balance Changelog

| Ability | Change | Reason |
| --- | --- | --- |
| leap | retuned: rank 2 now triple jump | More consistent with other movement abilities. |
| phase | retuned: dash i-frames for all, vertical dash at rank 2 | Phase dash now a real defensive tool for everyone. |
| overdrive | retuned: 10%/20% damage (was 15%/30%) | Toned down to leave room for other damage abilities. |
| resonantShield | new: perfect parry pulse + reflect | Core defensive ability synergizing with parry system. |
| dashStrike | new: dash deals damage + shockwave | Rewards aggressive dash usage. |
| energySiphon | new: melee steals energy/HP | Supports melee builds and energy-heavy weapons. |
| quickReload | new: reload cooldown reduction | Quality of life for ammo-heavy weapons. |
| perfectParry | new: larger window + auto-parry | High-skill ceiling defensive option. |
| airDash | new: extra air dashes | Pure mobility; enables aerial combat chains. |
| gravityWell | new: pulls enemies | Area control; synergizes with Frostbell. |
| chainPulse | new: extra chain targets | Synergizes with Stormfork and Seeker. |
| voidBlink | new: blink to marked target | Synergizes with Duskblade void marks. |
| pulseWave | new: radial wave on perfect parry | Rewards perfect parry timing; synergizes with Starfang. |
| criticalFocus | new: combo-based crit chance | Rewards high combo maintenance. |
| resonanceBurst | new: screen-clear ult | Ultimate ability for energy-rich builds. |