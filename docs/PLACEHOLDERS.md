# Placeholders Audit

This document lists every placeholder screen, stub, or "under construction" entry found in the codebase as of the audit.

## Extras Panel Tabs (11 total)

| # | Entry | File | What It Should Be | Status |
|---|-------|------|-------------------|--------|
| 1 | Extra Game Modes | `src/components/title/TitlePanels.jsx` (ExtraModesGrid) | Grid of 8 extra modes with unlock status | ✅ Done — functional |
| 2 | Shop | `src/pages/Shop.jsx` | Full shop with Frames, Weapons, Armor tabs | ✅ Done — functional |
| 3 | Loadout | `src/pages/Customize.jsx` | Full loadout editor (Frame, Armor, Weapons, Abilities) | ✅ Done — functional |
| 4 | Customization | `src/pages/Customize.jsx` | Same as Loadout (duplicate entry) | ✅ Done — subtitle fixed (shows unlocked frames count) |
| 5 | Player Profile | `src/components/title/TitlePanels.jsx` (ProfilePanel) | Stats, playtime, emblems, career rank, favorite weapon | ✅ Done — `ProfilePanel` component |
| 6 | Leaderboards / Records | `src/components/title/TitlePanels.jsx` (LeaderboardsPanel) | Per-mode tabs, personal bests, best rank per stage, total stars, export score card | ✅ Done — `LeaderboardsPanel` component |
| 7 | Achievements | `src/components/title/TitlePanels.jsx` (AchievementsPanel) | List with locked/unlocked states and progress | ✅ Done — `AchievementsPanel` component |
| 8 | Codex / Bestiary | `src/components/title/TitlePanels.jsx` (CodexPanel) | Enemies, bosses, weapons discovered, secrets found x/8 | ✅ Done — `CodexPanel` component |
| 9 | Cheat Codes | `src/components/title/TitlePanels.jsx` (CheatsPanel) | Input, accepted/invalid feedback, active-code list | ✅ Done — `CheatsPanel` component |
| 10 | Manual / Help | `src/components/title/TitlePanels.jsx` (ManualPanel) | Controls, items, enemies, mode rules | ✅ Done — `ManualPanel` component |
| 11 | Credits | `src/components/title/TitlePanels.jsx` (CreditsPanel) | Development team and special thanks | ✅ Done — `CreditsPanel` component |

## Extra Game Modes (8 total from `/data/modes.js`)

| # | Mode ID | Name | Route | Status |
|---|---------|------|-------|--------|
| 1 | timeTrial | Time Trial | `/timetrial` | ✅ Done — `src/pages/TimeTrialMode.jsx` |
| 2 | training | Training Grounds | `/training` | ✅ Done — `src/pages/TrainingMode.jsx` |
| 3 | weekly | Weekly Challenge | `/weekly` | ✅ Done — `src/pages/WeeklyChallengeMode.jsx` |
| 4 | endlessSurvival | Endless Survival | `/arcade?mode=endless` | ✅ Done — via `ArcadeMode.jsx` |
| 5 | bossRush | Boss Rush | `/arcade?mode=bossRush` | ✅ Done — via `ArcadeMode.jsx` |
| 6 | gauntlet | Gauntlet | `/arcade?mode=gauntlet` | ✅ Done — via `ArcadeMode.jsx` |
| 7 | dailyChallenge | Daily Challenge | `/arcade?mode=daily` | ✅ Done — via `ArcadeMode.jsx` |
| 8 | mutatorRuns | Mutator Runs | `/mutator` | ✅ Done — `src/pages/MutatorMode.jsx` |

## Other Placeholders

| Entry | File | What It Should Be | Status |
|-------|------|-------------------|--------|
| PlaceholderPanel component | `src/pages/Title.jsx:579-592` | Generic fallback used by 7 Extras tabs | ✅ Replaced — removed from Title.jsx, 7 real panels in TitlePanels.jsx |

## Summary

- **Extra Game Modes**: 8/8 playable (Mutator Runs implemented)
- **Extras Tabs**: 11/11 functional (all placeholders replaced with real panels)
- **Customization subtitle bug**: Fixed — shows unlocked frames count
- **Routes missing**: `/mutator` added for Mutator Runs
- **JSX parsing error**: Fixed — "Settings > Accessibility" escaped as `>`

---

## Action Plan

1. ✅ Create `src/pages/MutatorMode.jsx` for Mutator Runs
2. ✅ Add `/mutator` route to `src/App.jsx`
3. ✅ Replace PlaceholderPanel with real panels for: Profile, Leaderboards, Achievements, Codex, Cheats, Manual, Credits
4. ✅ Fix Customization subtitle in `getExtrasMeta` (Title.jsx:169-171)
5. ✅ Fix JSX parsing error in ManualPanel (TitlePanels.jsx:1770)
6. ✅ Update this document as items are completed
7. ✅ Run lint, typecheck, build — all pass