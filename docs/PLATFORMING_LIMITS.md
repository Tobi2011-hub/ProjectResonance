# Platforming Limits Reference

All values derived from `src/data/balance.js` and `src/game/core.js`. 1 tile = 16px.

## Player Movement Constants (Normal Difficulty)

| Constant | Value | Unit | Notes |
|----------|-------|------|-------|
| RUN_SPEED | 260 | px/s | Max horizontal speed |
| JUMP_V | -575 | px/s | Initial jump velocity (upward) |
| JUMP_CUT | 1.9 | multiplier | Early release reduces upward velocity |
| COYOTE | 0.10 | s | Time after leaving ledge to still jump |
| JUMP_BUFFER | 0.15 | s | Pre-landing jump input buffer |
| DASH_SPEED | 430 | px/s | Dash velocity |
| DASH_TIME | 0.16 | s | Dash duration |
| DASH_COOLDOWN | 0.34 | s | Ground dash cooldown |
| AIR_DASH_COOLDOWN | 0.50 | s | Air dash cooldown |
| WALL_JUMP_VX | 300 | px/s | Horizontal push from wall-jump |
| WALL_JUMP_VY | -510 | px/s | Vertical launch from wall-jump |
| WALL_SLIDE_SPEED | 62 | px/s | Max downward speed while wall-sliding |
| GLIDE_SPEED | 54 | px/s | Fall speed cap while gliding (rank 1) |
| GRAVITY_RISE | 2300 | px/s² | Gravity while ascending |
| GRAVITY_FALL | 2900 | px/s² | Gravity while descending |
| MAX_FALL | 740 | px/s | Terminal velocity |
| AIR_ACCEL | 2300 | px/s² | Airborne acceleration |

## Calculated Jump Metrics

### Standard Ground Jump
- **Max height**: ~72 px (4.5 tiles)
  - Time to apex: 0.25s (vy=0 at t = 575/2300)
  - Height = 575 × 0.25 - 0.5 × 2300 × 0.25² ≈ 72px
- **Horizontal distance** (at max run speed, no dash):
  - Total air time ≈ 0.65s (up 0.25s + down from 72px at 2900px/s²)
  - Distance = 260 × 0.65 ≈ 169 px (10.5 tiles)

### Jump with Early Release (Jump Cut)
- **Min height**: ~38 px (2.4 tiles) — release jump immediately
- **Horizontal distance**: ~120 px (7.5 tiles)

### Double Jump (Leap Ability, Rank 1)
- **Extra height**: ~61 px (3.8 tiles) from JUMP_V × 0.92 = -529
- **Total max height** (ground + double): ~133 px (8.3 tiles)
- **Total horizontal distance**: ~220 px (13.7 tiles)

### Triple Jump (Leap Ability, Rank 2)
- **Total max height**: ~194 px (12 tiles)
- **Total horizontal distance**: ~270 px (17 tiles)

### Wall Jump
- **Height**: ~56 px (3.5 tiles) from WALL_JUMP_VY = -510
- **Horizontal reach**: ~47 px (3 tiles) from WALL_JUMP_VX = 300 × 0.14s lock time
- **Wall-jump shaft climb**: 1 wall-jump per ~4 tiles vertical

### Dash
- **Ground dash distance**: 68.8 px (4.3 tiles) = 430 × 0.16
- **Air dash distance**: Same (68.8 px / 4.3 tiles)
- **Vertical dash (Phase rank 2)**: 68.8 px up or down
- **Dash iframe window**: 0.20s (full dash duration)

### Dash + Jump Combo
- **Dash then jump**: 68.8px horizontal + full jump arc
- **Jump then dash**: Full jump arc + 68.8px horizontal at apex
- **Max horizontal (run + jump + dash)**: ~238 px (15 tiles)

### Glide (Rank 1)
- **Fall speed cap**: 54 px/s (vs 740 terminal)
- **Horizontal drift**: 260 × 0.45 = 117 px/s while gliding
- **Glide distance from max height**: ~300 px (19 tiles) horizontal

### Glide (Rank 2)
- **Initial float**: 8 px/s, accelerates to 54 px/s over ~2s
- **Extended horizontal drift**: ~400+ px (25+ tiles)

## Platforming Design Rules

### Gap Widths (Horizontal)
| Difficulty | Max Gap | Notes |
|------------|---------|-------|
| Standard (no abilities) | 4 tiles (64px) | Requires run + jump |
| With Dash | 7 tiles (112px) | Run + jump + dash |
| With Double Jump | 8 tiles (128px) | Run + jump + double jump |
| With Dash + Double Jump | 11 tiles (176px) | Max reasonable |

### Vertical Spacing
| Scenario | Max Rise | Notes |
|----------|----------|-------|
| Single jump | 4.5 tiles (72px) | Standard |
| Wall-jump ascent | 4 tiles (64px) per jump | Wall-jump height |
| Double jump | 8 tiles (128px) | Ground + air jump |
| Dash up (Phase r2) + jump | 8 tiles (128px) | Vertical dash + jump |
| Bounce pad | 10 tiles (160px) | BOUNCE_VELOCITY = -620 |

### Falling Distances (Safe)
- **Safe fall**: Any (no fall damage)
- **Camera adjustment**: Vertical lookahead shows 24px extra when falling fast (>150px/s)

### Moving Platform Timing
- **Mover speed range**: 20-52 px/s (from buildStage)
- **Mover range**: 1-4 tiles typical
- **Cross timing**: Player at 260px/s crosses 3-tile mover in ~0.18s

## Ability Unlocks by Stage 10

| Ability | Source | Effect |
|---------|--------|--------|
| Leap (Aerial Leap) | Rift 11 | +1 air jump (rank 2: +2) |
| Phase (Phase Dash) | Rift 12 | Dash i-frames + vertical dash (rank 2) |
| Glide (Featherfall) | Rift 13 | Slow fall + horizontal drift (rank 2) |
| Magnet (Shard Chaser) | Rift 14 | Attract pickups (rank 2: 220px radius) |
| Overdrive | Rift 15 | +10%/20% weapon damage |

**By Level 10 (story finale)**: Player may have **all 5 secret abilities** if they completed all rifts. Design must work with base abilities only, but can optionally use secret abilities for shortcuts/rewards.

## Secret Abilities (Post-Game / Ultimate)

| Ability | Effect |
|---------|--------|
| Wall Cling | Hold wall to slow/stop slide |
| Air Dash | Extra air dash(es) |
| Dash Strike | Dash damages enemies |
| Energy Siphon | Melee hits steal energy |
| Quick Reload | Faster reload |
| Overdrive Mastery | Longer/cheaper Overdrive |
| Resonant Shield | Overdrive creates damaging pulse |
| Pulse Wave | Radial wave on Overdrive |
| Gravity Well | Pull enemies |
| Chain Pulse | Extra chain lightning |
| Void Blink | Teleport to marked target |
| Critical Focus | Crit chance at high combo |

## Boss Arena Dimensions (Current)
- **Arena width**: 45 tiles (720px)
- **Arena floor**: 29 tiles wide at row 14-15 (y=224-240px)
- **Boss spawn**: x=29 tiles (464px), y=15 (ground)
- **Boss minX/maxX**: 15-43 tiles (240-688px)
- **Camera lock**: cameraX = 224 tiles (3584px) offset

## Key Measurements for Level Design

```
Tile = 16px
VIEW_W = 480px (30 tiles)
VIEW_H = 272px (17 tiles)
ROWS = 17 (row 0 = top, row 16 = bottom)
Ground typically at row 15 (y=240px)
```

### Reachable Platform Checks
For any two platforms A(x1,y1) and B(x2,y2):
- **Horizontal gap**: |x2 - x1| in tiles
- **Vertical diff**: y2 - y1 in tiles (negative = B is higher)
- **Jump possible if**:
  - Horizontal gap ≤ max for available abilities
  - Vertical diff ≤ max jump height for available abilities
  - Wall-jump possible if vertical wall within 1 tile horizontally

### Checkpoint Spacing
- Current: ~every 20% of stage width (0.2, 0.4, 0.6, 0.8, 0.94)
- Level 10 approach: 260 tiles → checkpoints every ~52 tiles
- Tower climb: Checkpoint every 15-25 seconds of play (~200-400 tiles vertical)

---

*Generated from balance.js v3 and core.js. Update when physics constants change.*