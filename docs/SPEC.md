# Project: Resonance — Eclipse Console — Overhaul Spec

(See user prompt PROJECT BRIEF AND SPEC section; saved verbatim.)

GAME
"Project: Resonance — Eclipse Console": a 2D action platformer set at the edge of the void, with a dark navy sci-fi look (theme color #07111D). Live build for reference: https://projectreson.netlify.app. The full source code is in this workspace; read the files directly. It is hosted as a static site on Netlify.

GOAL
A full overhaul that makes the game deeper, fairer, better looking and better on every device, while keeping its identity (name, void/eclipse/resonance theme, core platformer-combat loop) and everything that already works. Nothing that currently works may break.

GROUND RULES
1. Never guess about my code. If a file, asset or value is missing or unclear, ask me first.
2. Edit the files in this workspace directly. Do not paste whole files into the chat. After each change, list the files you created or modified and what changed in each. Read a file fully before editing it. Never leave a file half-edited or broken between steps.
3. Work in phases. Stop after each phase and wait for me to say "continue".
4. All balance values live in one central, heavily commented data file (e.g. /data/balance.js) so I can tweak numbers without touching logic. Weapons, enemies, bosses, abilities, collectibles, shop prices, stage definitions, rank thresholds, dialogue and cheat codes are all data-driven.
5. Keep it a static site with no required build step. If you want a library, load it from a pinned CDN version or vendor it, and justify it.
6. Keep saves backward compatible. Use a versioned save schema with a migration function; never wipe a player's progress.
7. Every number you change must appear in /docs/BALANCE.md (old value, new value, reason).
8. Respect browser rules: audio starts only after a user gesture; no console errors; no blocking loops.
9. COMMENT EVERY LINE. Every single line of code you write or modify must have a comment explaining what it does and how it works, written so a beginner can debug it. Use a short end-of-line comment where it fits, or a comment on the line directly above if the line is long. Do not skip "obvious" lines such as closing braces, imports, variable declarations or return statements (for closing braces, label what they close, e.g. "// end of updatePlayer()"). Comments must explain WHY and HOW, not just repeat the code (bad: "// add 1 to x", good: "// move player one pixel right so the hitbox lines up with the sprite"). Keep each comment to one clear sentence where possible. For data files, comment every field, including its unit (ms, px, per second) and a safe range for tuning. If a file format does not allow comments (such as strict JSON), use a .js data object instead.
10. Before changing anything, make sure git is initialized and commit the current state with the message "pre-overhaul backup". After each phase, commit with a clear message. If git is not set up, tell me and wait.
11. Keep persistent project memory in the repo: /docs/SPEC.md (this spec), /docs/AUDIT.md (the Phase 0 inventory), /docs/PLAN.md (phases with checkboxes) and /docs/BALANCE.md (before -> after tables). Re-read them at the start of every phase and update them at the end.
12. Work in small steps. Do one system at a time, run or syntax-check the game after each step, and fix errors before moving on. If a task is too big for one pass, split it and say so.

PHASES
Phase 0 — AUDIT (no game-code changes)
Phase 1 — DATA & BALANCE FOUNDATION (central balance file, save migration, delta-time loop, hitbox debug overlay)
Phase 2 — CORE GAMEPLAY (player, movement, combat, abilities, weapons)
Phase 3 — ENEMIES, BOSSES, STAGES, MODES (Arcade, Challenge, 2 new modes), collectibles, economy and the RANKING SYSTEM
Phase 4 — UI/UX (every screen, HUD, settings, manual, dialogue, cheat panel, emblem)
Phase 5 — VISUALS & AUDIO (backgrounds, VFX, SFX/music)
Phase 6 — MOBILE, RESPONSIVE, ACCESSIBILITY, PERFORMANCE
Phase 7 — QA PASS (testing checklist, known issues, future ideas)

ACCEPTANCE CRITERIA
- All existing modes, stages and saves still work.
- Challenge mode has at least 2x its original stages and meaningfully more enemy variety and count.
- Two new modes are playable end-to-end with menu entries, results and records.
- All 8 secret-stage weapons outperform normal weapons but have a unique mechanic and tradeoff.
- No two weapons share a signature mechanic.
- Every weapon, enemy and boss appears in the before -> after balance table.
- The ranking system is fully rebuilt: per-stage performance ranks with transparent scoring, a player career rank with unlocks, per-mode records/leaderboards, rank UI on every relevant screen, and cheat runs clearly flagged as unranked.
- All rank thresholds, weights and par times are in the central balance file and in /docs/BALANCE.md.
- Cheat panel works on desktop and mobile with validation and persistence.
- Every screen listed in section 7 is redesigned, consistent and responsive.
- Playable on a 360x640 phone in portrait or landscape with comfortable controls, and on desktop with keyboard and gamepad.
- Steady 60 FPS in a worst-case stage on a mid-range phone, with zero console errors.
- Every line of every new or changed file has an explanatory comment, every function has a JSDoc block, and every file has a header comment.
- README and testing checklist delivered.
