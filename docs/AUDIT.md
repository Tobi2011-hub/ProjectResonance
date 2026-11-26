# Phase 0 Audit

## Top findings
- Dual weapon schemas (weapons.js vs balance.js); engine uses simple one.
- Hidden 0.6 enemy HP/damage multipliers contradict balance.js.
- Player constants drift (MAX_HEALTH 1200 vs 1000, RUN_SPEED 232 vs 260).
- Boss enemy bullets deal hardcoded 2 damage.
- Shop weapon prices mismatch (180/230/280 vs 150/180/200).
- Energy/durability/upgrades/ranks/cheats defined but unwired.
- balance.js changelog malformed (fixed).
- totalStars excludes postgame; highestStage capped at 10.
- Ranking uses only time+deaths; ignores richer RANK_TIERS.

## Issues by severity
High: dual weapon schemas; hidden 0.6 multipliers; player constant drift; boss bullet damage; shop price mismatch; unwired systems; malformed changelog; totalStars/highestStage caps.
Medium: shielded invuln; updateVisibilityDamage; camera Y; ride lag; afterimage init; remote assets; title keydown listener; accessibility; touch controls.
Low: stale dialogue; debug hitboxes; enemy hurt anim size; star count mismatch; postgame highestStage.

Full inventory preserved in prior audit; see git history.
