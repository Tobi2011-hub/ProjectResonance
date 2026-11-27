# Project: Resonance — Eclipse Console

## Run locally
```bash
npm install
npm run dev
```

## Build for production
```bash
npm run build
# Output in dist/
```

## Deploy to Netlify
```bash
npm run build
# Publish dist/ folder
```

## Folder map
- `src/game`: engine, core, entities, world, challenges, balance
- `src/data`: balance, menu, modes, saveMigration
- `src/debug`: hitboxOverlay
- `docs`: SPEC, AUDIT, PLAN, BALANCE, QA, TESTING, FUTURE, ERRORS

## Key Features
- **9 Game Modes**: Main Campaign, Arcade (5 modes), Challenge (24 trials), Time Trial, Training Grounds, Weekly Challenge, **Mutator Runs**
- **3 Save Slots** with versioned migration (v3)
- **4 Difficulties**: Easy, Normal, Hard, Nightmare
- **Full Responsive UI**: No scrolling at 360×640, 390×844, 768×1024, 1920×1080
- **Accessibility**: Reduced motion/flash, colorblind filters, text scaling, 44×44px touch targets
- **Visuals**: WORLD_THEMES, VFX pooling, quality presets, Web Audio API
- **24 Challenges**: 6 base + 6 role-specialized + 3 boss rush + 4 difficulty-gated + 5 ultimate
- **11 Extras Tabs**: Extra Game Modes, Shop, Loadout, Customization, Player Profile, Leaderboards, Achievements, Codex, Cheat Codes, Manual, Credits

## Commands
- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — ESLint check
- `npm run typecheck` — TypeScript check
- `npm run preview` — Preview production build