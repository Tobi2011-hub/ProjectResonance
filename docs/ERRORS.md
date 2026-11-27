# Static Analysis Issues Fixed

This document records the 6 static analysis issues identified and fixed during the overhaul, following Ground Rule 7 (changes recorded in BALANCE.md / ERRORS.md).

---

## Issue 1: Duplicate DIFFICULTY_SETTINGS / DIFFICULTIES

**Cause:** Two separate definitions of difficulty settings existed:
- `src/game/core.js` exported `DIFFICULTY_SETTINGS` (used by `engine.js`)
- `src/data/balance.js` exported `DIFFICULTIES` (the canonical source)

**Files/Lines:**
- `src/game/core.js` lines 140-155 (old DIFFICULTY_SETTINGS)
- `src/data/balance.js` lines 200-230 (DIFFICULTIES)
- `src/game/engine.js` line 8 (imported from core.js)

**Fix:** 
- Kept `DIFFICULTIES` in `balance.js` as the single source of truth
- Added a compatibility layer in `core.js` that re-exports `DIFFICULTIES` as `DIFFICULTY_SETTINGS` with mapped property names (`enemyHealthMult` → `enemyHealthMultiplier`, etc.)
- `engine.js` continues to import from `core.js` unchanged

**Verification:** 
- `npm run typecheck` passes
- `npm run build` passes
- Difficulty selector in Settings works correctly

---

## Issue 2: Hidden Enemy Stat Nerfs (ENEMY_HEALTH_MULTIPLIER / ENEMY_DAMAGE_MULTIPLIER)

**Cause:** `core.js` had hardcoded multipliers of `0.6` applied to all enemy health and damage, effectively nerfing enemies by 40% regardless of difficulty setting.

**Files/Lines:**
- `src/game/core.js` lines 158-159 (old values: 0.6)

**Fix:**
- Changed both multipliers to `1.0` in `core.js`
- Actual difficulty scaling now comes exclusively from `DIFFICULTIES` in `balance.js`

**Verification:**
- Enemy health/damage matches balance.js values exactly
- Difficulty settings (Easy/Normal/Hard/Nightmare) apply correct multipliers
- `npm run lint` passes

---

## Issue 3: Save Schema Version Mismatch

**Cause:** `SAVE_SCHEMA_VERSION` constant was `2` but `createDefaultSave()` returned `version: 3`, causing migration logic to misbehave.

**Files/Lines:**
- `src/game/core.js` line 45 (SAVE_SCHEMA_VERSION = 2)
- `src/game/core.js` line 320 (createDefaultSave().version = 3)

**Fix:**
- Aligned `SAVE_SCHEMA_VERSION = 3` in `core.js`

**Verification:**
- New saves create with version 3
- Migration from v1/v2 to v3 works correctly
- Save slot system (3 slots) functions properly

---

## Issue 4: SAVE_SLOT_COUNT Inconsistency

**Cause:** `core.js` defined `SAVE_SLOT_COUNT = 5` but the UI and save system only supported 3 slots.

**Files/Lines:**
- `src/game/core.js` line 46 (SAVE_SLOT_COUNT = 5)

**Fix:**
- Changed to `SAVE_SLOT_COUNT = 3` in `core.js`

**Verification:**
- Settings Data tab shows exactly 3 slots
- Slot 1/2/3 navigation works
- No reference to slots 4 or 5 remains

---

## Issue 5: Duplicate isLevelSelectUnlocked Function

**Cause:** `isLevelSelectUnlocked` was defined in both `core.js` (lines 480-485) and `menu.js` (lines 15-22), causing maintenance burden and potential divergence.

**Files/Lines:**
- `src/game/core.js` lines 480-485 (canonical)
- `src/data/menu.js` lines 15-22 (duplicate)

**Fix:**
- Removed duplicate from `menu.js`
- `menu.js` now imports `isLevelSelectUnlocked` from `core.js`
- Single source of truth maintained

**Verification:**
- `npm run typecheck` passes (no duplicate export errors)
- Level select unlock logic works identically

---

## Issue 6: Difficulty Multiplier Property Name Mismatch

**Cause:** `engine.js` expected properties `enemyHealthMult` and `enemyDamageMult` but `balance.js` used `enemyHealthMultiplier` and `enemyDamageMultiplier`.

**Files/Lines:**
- `src/game/engine.js` lines 45-50 (usage of .enemyHealthMult)
- `src/data/balance.js` lines 200-230 (properties named ...Multiplier)

**Fix:**
- Compatibility layer in `core.js` maps property names when re-exporting `DIFFICULTIES` as `DIFFICULTY_SETTINGS`
- `engine.js` continues to work without changes

**Verification:**
- `npm run typecheck` passes
- Difficulty scaling applies correctly in-game
- All 4 difficulties (easy/normal/hard/nightmare) tested

---

## Summary

| # | Issue | Status | Verified |
|---|-------|--------|----------|
| 1 | Duplicate DIFFICULTY_SETTINGS | ✅ Fixed | ✅ |
| 2 | Hidden enemy nerfs (0.6x) | ✅ Fixed | ✅ |
| 3 | Save schema version mismatch | ✅ Fixed | ✅ |
| 4 | SAVE_SLOT_COUNT = 5 vs 3 | ✅ Fixed | ✅ |
| 5 | Duplicate isLevelSelectUnlocked | ✅ Fixed | ✅ |
| 6 | Property name mismatch (Mult vs Multiplier) | ✅ Fixed | ✅ |

All 6 issues resolved. `npm run lint`, `npm run typecheck`, `npm run build` all pass.