# Project: Resonance — Stage 1 Review & Debug Report

## Summary of Checks
- `npm run lint`: Passed (0 errors; 44 unused-var warnings across pages/components).
- `npm run typecheck`: Passed (`tsc -p ./jsconfig.json`).
- `npm run build`: Passed (`vite build`).
- `?validate` startup data check (`src/data/validateData.js`): Passed (`ok: true`, 0 missing IDs after fixing Challenge 22).
- Browser audit (`1920x1080` and `844x390` via Playwright Chromium, since Chrome DevTools remote debugging was not active): All routes, Title panels, Extras, Settings, World Map, extra modes, and stages rendered with 0 page errors after fixes. Only Base44 SDK `/api/apps/undefined/...` 404s appear in local Vite dev without `VITE_BASE44_APP_ID`.

## Issues Found

| File & Line | What Was Wrong | Severity | Status |
| --- | --- | --- | --- |
| `src/pages/TrainingMode.jsx:3,218,429` | Missing `Target` and `Zap` icon imports from `lucide-react` caused `ReferenceError: Target is not defined` and a blank screen on `/training`. | Critical | Fixed (`7718d7f`) |
| `src/pages/WeeklyChallengeMode.jsx:459-464` | `const prev = save.weeklyResults[weekNumber - 1];` was placed as raw JSX text instead of JS, plus missing `]` on `text-[#ff3d8b` and `text-[#7af6c8`. Would print code text and throw `ReferenceError: prev is not defined`. | Critical | Fixed (`1bf1b2b`) |
| `src/components/game/GameHud.jsx:420` | `\u00B7` written in raw JSX text printed literally as `\u00B7` in the controls hint banner. | Medium | Fixed (`5e7a3bc`) |
| `src/game/challenges.js:212` | Challenge 22 `enemyPool` referenced `"swift"` and `"berserk"` (enemy affixes, not enemy types). Caught by `?validate`. | High | Fixed (`b07a93e`) |
| `src/game/vfx.js:9-40,167-211` | `pool` arrays are used for both active particles and the free-list (`getFromPool` pops from `pool.sparks`, `updateVFX` iterates `pool.sparks` without splicing expired items), causing pooled particles to stay in `updateVFX` and `glints` to compute `NaN` scale after expiry. | High | Open (Stage 2) |
| `src/pages/WorldMap.jsx` (header) | Top-left `SIGNAL ARCHIVE / ROUTE INDEX` text overlaps `WORLD MAP` heading at `1920x1080`. | Low | Open |
| `src/components/game/GameHud.jsx` & `GameUI.jsx` | HUD overlaps (`SECONDARY` overlapping `RELOAD 0/1` in top-right), `0 FPS` / watermark / player label clutter, tiny game frame on `1920x1080`, and clipped bottom bar at `844x390` landscape. | High | Open (Stage 4) |
| `src/game/world.js` (Stages 10 & Secret 8) | Stage 10 and Secret Stage 8 still use vertical tower climb / vertical camera scrolling instead of standard two-part horizontal stage + locked boss arena. | High | Open (Stage 3) |
| `src/game/world.js:1,18,30,735,1158,1367,1476,2641` | Mojibake characters (`â€”`, `â€“`, `â†’`) in comments only (no UI strings affected). | Low | Open (cosmetic) |
| `src/pages/*.jsx`, `src/components/title/TitlePanels.jsx` | 44 ESLint `unused-imports/no-unused-vars` warnings (dead variables/props). | Low | Open (Stage 2) |

## Decisions for Me
1. **Secret Weapon Durability (`validate-data.js` warnings):** `thornbow`, `frostbell`, `stormfork`, and `astralcore` have infinite durability while other secret weapons have finite durability — confirm if intentional.
2. **Base44 Local Dev 404s:** Running `npm run dev` without `VITE_BASE44_APP_ID` logs 404s from `@base44/sdk` (`/api/apps/undefined/...`). Decide whether to stub/guard `AuthContext` in standalone local dev or run via `base44 dev`.
3. **Challenge 22 `enemyPool`:** Replaced invalid `"swift"` / `"berserk"` enemy IDs with `["flyer", "ranged", "rusher", "shielded"]` (keeping `affixPool: ["swift", "berserk", "explosive"]`). Confirm if you prefer a different enemy mix.
4. **WorldMap Header Overlap:** Confirm if you want `SIGNAL ARCHIVE / ROUTE INDEX` and `WORLD MAP` stacked or separated on `/world`.
