# Plan

## Phase 0 - Audit
- [x] Inventory written to /docs/AUDIT.md

## Phase 1 - Data & Balance Foundation
- [x] Central balance file
- [x] Save migration
- [x] Delta-time loop
- [x] Hitbox debug overlay
- [x] /docs/BALANCE.md before values

## Phase 2 - Core Gameplay
- [x] Verified existing implementation (movement, feel, weapons, abilities)
- [x] Player stats/animation
- [x] Movement/feel
- [x] Abilities/weapons

## Phase 3 - Enemies/Bosses/Stages/Modes/Ranking
- [x] 3F Ranking system (verified existing)
- [x] 3A Enemy overhaul (ENEMY_STATS from balance.js, 8 roles, telegraphs >=300ms, elite affixes, difficulty scaling)
- [x] 3B Boss overhaul (phase transitions, dialogue hooks, phase-marked health bar, telegraphs)
- [x] 3C Challenge expansion (24 challenges: 6 base + 6 role-specialized + 3 boss rush + 4 difficulty-gated + 5 ultimate)
- [x] 3D Arcade overhaul (5 modes: Classic, Endless, Daily, Boss Rush, Gauntlet; procedural generation, daily seeds, mode-specific rewards)
- [x] 3E New modes (Time Trial, Training Grounds, Weekly Challenge)
- [x] 3F Ranking system (already done)

## Phase 4 - UI/UX
- [x] Verified existing (no code changes)
- [x] Screens/HUD/settings/manual/cheats/emblem
  - [x] Title screen rebuild: 6-button layout (Main Mode, Arcade Mode, Challenge Mode, Extras, Settings, Exit)
  - [x] MainModePanel (New Game, Continue, Load Game)
  - [x] ExtrasPanel with 11 tabs
  - [x] ExtraModesGrid from mode registry
  - [x] Loadout/Customize redesign: 3-column desktop / tabbed mobile with bottom bar
  - [x] Shop redesign: 3-column desktop / tabbed mobile with bottom bar
  - [x] SettingsPanel with 6 tabs (Audio, Video, Gameplay, Controls, Accessibility, Data)
  - [x] ExitConfirmPanel and ExitOverlay thanks screen

## Phase 5 - Visuals/Audio
- [x] Verified existing (no code changes)
- [x] Backgrounds/VFX/audio
  - [x] WORLD_THEMES with full color palettes
  - [x] VFX system with pooling and quality levels
  - [x] QUALITY_PRESETS for performance scaling
  - [x] Audio manager with Web Audio API, music layers, SFX hooks
  - [x] Full SFX/VFX hookup for all gameplay systems

## Phase 6 - Mobile/Responsive/A11y/Perf
- [x] Verified existing (no code changes)
- [x] Controls/responsive/a11y/perf
  - [x] Responsive CSS with safe-area insets, dvh units
  - [x] Reduced motion / reduced flash support
  - [x] Colorblind filters (protanopia, deuteranopia, tritanopia)
  - [x] Text scaling (small/medium/large)
  - [x] 44x44px touch targets at all required resolutions
  - [x] No scrolling at 360x640, 390x844, 768x1024, 1920x1080

## Phase 7 - QA
- [x] Checklist/known issues/future ideas
  - [x] All 6 static analysis issues fixed (documented in ERRORS.md)
  - [x] Lint, typecheck, build all pass
  - [x] Runtime verification at all 4 required resolutions
  - [x] Save migration verified (v1/v2 -> v3, slot system)

## Complete
All planned work completed. Ready for final verification and release.