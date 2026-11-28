# Level Bugs Document

## Fixed Bugs

### 1. Stage 10 (Void Core) Boss Not Triggering
**Status**: FIXED
**Root Cause**: The boss trigger condition in `src/game/engine.js` required `player.vy > 0` (falling downward), but the approach section of stage 10 connects seamlessly to the boss arena floor at the same height (y=15). The player walks across without falling, so the boss never triggers.
**Fix**: Modified the trigger condition to also activate when the player horizontally enters the boss drop zone while at or below the triggerY, regardless of vertical velocity. Added `_wasInBossDropZone` tracking to detect zone entry.
**Files Changed**: `src/game/engine.js` (lines 1906-1920, 281, 2008)

### 2. Melee Weapon Hitboxes Not Following Player
**Status**: FIXED
**Root Cause**: Melee weapon hitboxes were created at the player's position at fire time and remained static. If the player moved during the attack animation, the hitbox would not track the player, causing misses.
**Fix**: Updated the blade update loop in `src/game/engine.js` to recalculate the hitbox position each frame for regular melee blades (Blade, Lance, Starfang, Sunhammer, Duskblade, Sunlance) to follow the player's current position and facing direction. Special melee types (Astral Core orbiting blades, Sunlance charge shots) are excluded.
**Files Changed**: `src/game/engine.js` (lines 1025-1035)

## Potential Issues (Not Verified)

### 3. Stage 26 (Eclipse Heart) Boss Trigger
**Status**: UNVERIFIED - Same boss arena as stage 10, likely has same issue
**Note**: Stage 26 uses `ULTIMATE_STAGE` which spreads `BOSS_STAGE` with `ultimate: true`. The approach section is the same, so the boss trigger fix should apply automatically.

### 4. Challenge Boss Rushes
**Status**: UNVERIFIED - Use `createBossFromLevel` which creates a simpler arena at ground row 15
**Note**: Challenge bosses (Boss Rush challenges 15-17, Eclipse Heart challenge 18) spawn the boss at the center of the level. The trigger logic may differ since they use `createBossFromLevel` instead of the campaign boss trigger.

### 5. Secret Stage Bosses (Stages 19-25)
**Status**: UNVERIFIED - Secret stages may have boss encounters
**Note**: Secret stages 19-25 are postgame stages. Need to verify if any have boss encounters and if the trigger logic works correctly.

## Testing Recommendations

1. Play through Stage 10 (Void Core) to confirm boss triggers when walking into arena
2. Play through Stage 26 (Eclipse Heart) to confirm boss triggers
3. Test all Challenge Boss Rush modes (15-18)
4. Test Secret Stages 19-25 for any boss encounters
5. Test all melee weapons (Blade, Lance, Starfang, Sunhammer, Duskblade, Sunlance, Frostbell, Stormfork, Astral Core) to confirm hitboxes track player movement during swings