/**
 * FILE: src/data/balance.js
 * PURPOSE: Central, heavily commented balance data for Project: Resonance — Eclipse Console.
 *          Every gameplay number lives here so values can be tuned without touching logic.
 *          Consumed by: core.js, entities.js, engine.js, UI pages, saveMigration.js.
 * DEPENDS ON: none (pure data module).
 *
 * CONVENTIONS:
 *   - Times in seconds (s). Distances in pixels (px); 1 tile = 16px.
 *   - Speeds in px/s. Rates per second unless noted.
 *   - Every field is commented with: purpose, unit, safe tuning range.
 *   - BALANCE_CHANGELOG records every old -> new value and reason (Ground Rule 7).
 */

// ============================================================================
// 1. META / SCHEMA VERSION
// ============================================================================

/** Schema version of this balance file. Increment when its shape changes.
 *  unit: integer; safe range: 1..99. saveMigration.js validates saves against it. */
export const BALANCE_VERSION = 3;

// ============================================================================
// 2. BALANCE CHANGELOG (old -> new, reason) — Ground Rule 7
// ============================================================================

/** Every balance value changed in the overhaul. unit: mixed (documentation only).
 *  Keep this list in sync with the fields below. */
export const BALANCE_CHANGELOG = [
  { field: "player.maxHealth", old: 1200, new: 1000, reason: "Tighter HP makes healing and dodge meaningful; ~4-6 hits from basic enemies." },
  { field: "player.runSpeed", old: 232, new: 260, reason: "Slightly faster base movement improves platformer feel on long stages." },
  { field: "player.coyote", old: 0.12, new: 0.10, reason: "100 ms coyote time is the standard fair window; 120 ms was slightly generous." },
  { field: "player.jumpBuffer", old: 0.18, new: 0.15, reason: "150 ms jump buffer matches the input-buffering target without feeling slippery." },
  { field: "player.dashIframes", old: 0.08, new: 0.20, reason: "Dash invulnerability raised to 0.20 s (within 0.15-0.25 s target) so dash is a real defensive option." },
  { field: "player.hurtIframes", old: 0.90, new: 1.00, reason: "Post-hit invulnerability set to 1.0 s (within 0.8-1.2 s target) for consistent forgiveness." },
  { field: "enemy.hpMult", old: 0.60, new: 1.00, reason: "Removed hidden 40% enemy HP nerf; enemy HP now explicit per variant in ENEMY_STATS." },
  { field: "rank.tiers", old: "D,C,B,A,S", new: "D,C,B,A,S,SS,VOID", reason: "Added SS and Void ranks for near-perfect runs per ranking overhaul." },
];

// ============================================================================
// 3. DIFFICULTY SETTINGS (Easy / Normal / Hard / Nightmare)
// ============================================================================

export const DIFFICULTIES = {
  easy: {
    id: "easy", name: "Easy",
    enemyHpMult: 0.75,        // × enemy HP. unit: multiplier; range: 0.5-1.5.
    enemyDmgMult: 0.75,       // × enemy contact/projectile damage. unit: multiplier; range: 0.5-1.5.
    playerDmgTakenMult: 0.75, // × damage player receives. unit: multiplier; range: 0.5-1.5.
    playerDmgDealtMult: 1.25, // × damage player deals. unit: multiplier; range: 0.5-1.5.
    rewardMult: 1.10,         // × currency/orb rewards. unit: multiplier; range: 0.5-2.0.
    parTimeMult: 1.25,        // × par time (more lenient). unit: multiplier; range: 0.5-1.5.
    cheatFlags: [],           // cheats forced on (empty = none). unit: array of code ids.
    description: "Reduced enemy pressure, more forgiving par times.",
  },
  normal: {
    id: "normal", name: "Normal",
    enemyHpMult: 1.0, enemyDmgMult: 1.0, playerDmgTakenMult: 1.0,
    playerDmgDealtMult: 1.0, rewardMult: 1.0, parTimeMult: 1.0, cheatFlags: [],
    description: "Balanced baseline. Ranks and records count fully.",
  },
  hard: {
    id: "hard", name: "Hard",
    enemyHpMult: 1.4, enemyDmgMult: 1.3, playerDmgTakenMult: 1.3,
    playerDmgDealtMult: 0.9, rewardMult: 1.3, parTimeMult: 0.85, cheatFlags: [],
    description: "Tougher enemies, tighter par times, better rewards.",
  },
  nightmare: {
    id: "nightmare", name: "Nightmare",
    enemyHpMult: 2.0, enemyDmgMult: 1.7, playerDmgTakenMult: 1.7,
    playerDmgDealtMult: 0.8, rewardMult: 1.6, parTimeMult: 0.7, cheatFlags: [],
    description: "For experts only. Ranks still count (no cheats forced).",
  },
};

/** Default difficulty used when no save preference exists. */
export const DEFAULT_DIFFICULTY = "normal";

// ============================================================================
// 4. PLAYER STATS (base values and per-upgrade scaling)
// ============================================================================

export const PLAYER_STATS = {
  /** Base maximum health. unit: HP; range: 500-2000. */
  maxHealth: 1000,
  /** Health restored per health upgrade level. unit: HP; range: 0-500. */
  healthPerUpgrade: 100,
  /** Base running speed. unit: px/s; range: 150-400. */
  runSpeed: 260,
  /** Speed increase per movement upgrade. unit: px/s; range: 0-100. */
  speedPerUpgrade: 20,
  /** Upward launch speed of a jump (negative = up). unit: px/s; range: -800 to -300. */
  jumpV: -575,
  /** Jump height multiplier when button released early (1 = no cut). unit: factor; range: 1.0-3.0. */
  jumpCut: 1.9,
  /** Coyote time: jumpable after leaving a ledge. unit: s; range: 0.05-0.20. */
  coyote: 0.10,
  /** Jump buffer: jump pressed before landing still jumps. unit: s; range: 0.05-0.20. */
  jumpBuffer: 0.15,
  /** Ground dash burst speed. unit: px/s; range: 250-600. */
  dashSpeed: 430,
  /** Dash duration. unit: s; range: 0.08-0.25. */
  dashTime: 0.16,
  /** Ground dash cooldown. unit: s; range: 0.2-1.0. */
  dashCooldown: 0.34,
  /** Air dash cooldown. unit: s; range: 0.3-1.2. */
  airDashCooldown: 0.50,
  /** Dash invulnerability window. unit: s; range: 0.15-0.25. */
  dashIframes: 0.20,
  /** Wall slide downward speed cap. unit: px/s; range: 20-120. */
  wallSlideSpeed: 62,
  /** Wall jump horizontal push away from wall. unit: px/s; range: 150-450. */
  wallJumpVX: 300,
  /** Wall jump vertical launch (negative = up). unit: px/s; range: -800 to -300. */
  wallJumpVY: -510,
  /** Glide fall speed cap. unit: px/s; range: 20-120. */
  glideSpeed: 54,
  /** Post-hit invulnerability (flicker). unit: s; range: 0.8-1.2. */
  hurtIframes: 1.00,
  /** Base lives per stage / continue. unit: count; range: 1-10. */
  startLives: 3,
  /** Invulnerability on respawn. unit: s; range: 0.5-2.0. */
  respawnIframes: 1.10,
};

// ============================================================================
// 5. FEEL TUNING (movement, combat, camera, hitstop, shake)
// ============================================================================

/** Constants that control game feel. All live here so tweaks never touch logic.
 *  unit: mixed per field; safe ranges noted in comments. */
export const FEEL_TUNING = {
  /** Ground acceleration rate. unit: px/s^2; range: 1000-8000. */
  accel: 3600,
  /** Airborne acceleration rate. unit: px/s^2; range: 1000-6000. */
  airAccel: 2300,
  /** Turn-around acceleration multiplier. unit: factor; range: 1.0-2.5. */
  turnMult: 1.35,
  /** Ground friction (deceleration with no input). unit: px/s^2; range: 1000-8000. */
  friction: 3800,
  /** Air friction (deceleration with no input). unit: px/s^2; range: 500-2000. */
  airFriction: 900,
  /** Speed below which movement snaps to zero. unit: px/s; range: 1-20. */
  stopSpeed: 6,
  /** Gravity while rising (lighter arc). unit: px/s^2; range: 1000-4000. */
  gravityRise: 2300,
  /** Gravity while falling (heavier landings). unit: px/s^2; range: 1000-5000. */
  gravityFall: 2900,
  /** Maximum falling speed cap. unit: px/s; range: 400-1000. */
  maxFall: 740,
  /** Hit-stop duration on a normal hit. unit: s; range: 0.02-0.10. */
  hitstopNormal: 0.045,
  /** Hit-stop duration on a kill / heavy hit. unit: s; range: 0.05-0.15. */
  hitstopHeavy: 0.07,
  /** Hit-stop duration on a boss hit. unit: s; range: 0.08-0.15. */
  hitstopBoss: 0.095,
  /** Screen shake magnitude per light impact. unit: px; range: 1-10. */
  shakeLight: 2,
  /** Screen shake magnitude per heavy impact. unit: px; range: 4-14. */
  shakeHeavy: 9,
  /** Screen shake magnitude when boss hits player. unit: px; range: 6-16. */
  shakeBossHit: 11,
  /** Camera look-ahead offset in facing direction. unit: px; range: 0-80. */
  cameraLookahead: 26,
  /** Camera follow speed when far from target. unit: px/s; range: 4-30. */
  cameraSlowSpeed: 9,
  /** Camera follow speed when close to target. unit: px/s; range: 8-40. */
  cameraFastSpeed: 16,
  /** Distance threshold switching slow/fast camera follow. unit: px; range: 40-200. */
  cameraFastThreshold: 90,
  /** Damage-number float speed upward. unit: px/s; range: 20-120. */
  damageNumberFloatSpeed: 40,
  /** Damage-number lifetime. unit: s; range: 0.5-2.0. */
  damageNumberLife: 1.0,
};

// ============================================================================
// 5b. ANIMATION FRAME DATA (player actions + weapon attack phases)
// ============================================================================

/** Per-action animation timing. fps = playback frames per second; loop = repeat.
 *  The player renderer advances animTime and derives the current frame from fps,
 *  so animation speed is data-driven (Ground Rule 4). unit: fps (1-30), boolean. */
export const PLAYER_FRAME_DATA = {
  idle: { fps: 6, loop: true },   // gentle breathing loop
  run: { fps: 12, loop: true },   // run cycle
  jump: { fps: 8, loop: false },  // launch pose, held on the way up
  fall: { fps: 6, loop: true },   // falling / glide loop
  djump: { fps: 10, loop: false },// extra-jump flip
  wall: { fps: 8, loop: true },   // wall-slide pose
  hit: { fps: 10, loop: false },  // hurt recoil
  dash: { fps: 14, loop: true },  // dash streak
};

/** Melee swing phase timings (seconds). A melee hitbox only deals damage during
 *  the ACTIVE window; before it is WINDUP (no damage) and after it is RECOVERY.
 *  This makes hitboxes match the visible swing (Ground Rule: active-frame hitboxes).
 *  unit: seconds; safe ranges: windup 0.02-0.15, active 0.05-0.20, recovery 0.05-0.25. */
export const MELEE_FRAME_DATA = {
  windup: 0.05,   // wind-up before the blade becomes dangerous
  active: 0.10,   // the damaging frames
  recovery: 0.12, // follow-through, no damage
};

/** Total melee swing lifetime derived from the phases above (seconds). */
export const MELEE_LIFE = MELEE_FRAME_DATA.windup + MELEE_FRAME_DATA.active + MELEE_FRAME_DATA.recovery;

// ============================================================================
// 5c. NEW PLAYER MECHANICS (energy, combo, parry, air combos, environment)
// ============================================================================

/** Resonance energy meter: fuels weapon energyCost and some abilities.
 *  unit: energy points (0..max), per-second regen. */
export const ENERGY = {
  max: 100,          // full meter. range: 50-200.
  regenPerSec: 14,   // passive recharge per second. range: 5-40.
  killBonus: 8,      // energy gained per enemy kill. range: 0-30.
  parryBonus: 25,    // energy gained on a perfect parry. range: 0-50.
};

/** Combo meter: consecutive hits raise it; it decays after a timeout.
 *  unit: count, seconds. */
export const COMBO = {
  timeout: 2.2,      // seconds without a hit before the combo resets. range: 1.0-4.0.
  max: 99,           // hard cap on the counter. range: 20-999.
  damageStep: 0.02,  // bonus damage per combo count (x). range: 0-0.05.
  maxDamageBonus: 0.5, // cap on the combo damage bonus (x). range: 0.1-1.0.
};

/** Parry: a short defensive stance. A hit inside perfectWindow is a PERFECT parry
 *  (no damage, attacker staggered, energy + hitstop). Outside it but still in the
 *  stance is a normal block (reduced damage). unit: seconds. */
export const PARRY = {
  stanceTime: 0.35,      // total parry stance length. range: 0.2-0.6.
  perfectWindow: 0.15,   // front portion that counts as perfect. range: 0.05-0.25.
  blockReduction: 0.5,   // damage multiplier while blocking (non-perfect). range: 0-1.
  cooldown: 0.45,        // lockout after a stance ends. range: 0.2-1.0.
  staggerTime: 0.6,      // enemy stun applied on perfect parry. range: 0.2-1.5.
};

/** Air combos: consecutive hits landed while airborne. At the threshold the next
 *  hit is a finisher (bonus damage + energy). unit: count, multiplier. */
export const AIR_COMBO = {
  threshold: 3,          // hits in air before a finisher is armed. range: 2-6.
  finisherMult: 1.5,     // finisher damage multiplier. range: 1.2-2.5.
  finisherEnergy: 12,    // energy granted by a finisher. range: 0-30.
};

/** Environmental interactions: breakable crates drop pickups; bounce pads launch.
 *  unit: HP, px/s, seconds. */
export const ENVIRONMENT = {
  crateHp: 20,           // hits/HP to break a crate. range: 1-60.
  bounceVelocity: -620,  // upward launch of a bounce pad (negative = up). range: -900..-300.
  bounceCooldown: 0.2,   // per-pad retrigger lockout. range: 0.05-0.5.
};

// ============================================================================
// 6. WEAPON SCHEMA + ALL WEAPONS
// ============================================================================

/** Weapon stat schema. Every weapon must conform to this shape.
 *  unit: mixed per field; safe ranges noted below. */
export const WEAPON_SCHEMA = {
  /** Damage per hit / shot. unit: HP; range: 5-120. */
  damage: "number",
  /** Cooldown between attacks (shots/swings). unit: s; range: 0.2-2.0. */
  cooldown: "number",
  /** Effective range. unit: px; range: 40-400. */
  range: "number",
  /** Hitbox size [w, h] with offset [ox, oy] per attack phase. unit: px. */
  hitbox: "[w, h, ox, oy]",
  /** Knockback impulse applied to target. unit: px/s; range: 0-600. */
  knockback: "number",
  /** Durability: swings before the weapon breaks. unit: count; range: 1-∞. */
  durability: "number",
  /** Energy cost per use. unit: energy (0-100); range: 0-100. */
  energyCost: "number",
  /** Signature mechanic id (unique across all weapons). unit: string. */
  signature: "string",
  /** Passive bonus id. unit: string. */
  passive: "string",
  /** Rarity tier. unit: string; one of: common, uncommon, rare, secret. */
  rarity: "string",
  /** How the weapon is unlocked. unit: string. */
  unlockSource: "string",
  /** Shop price in orbs (0 = not for sale). unit: orbs; range: 0-9999. */
  price: "number",
  /** Role tier. unit: string; one of: fast, balanced, heavy, ranged, area. */
  role: "string",
};

/** Role tiers with deliberate tradeoffs (Ground Rule 2.1).
 *  fast:   high mobility/combo uptime, ~55-70% heavy DPS.
 *  balanced: middle ground.
 *  heavy:  slow, armor-break + knockback, highest single-hit DPS.
 *  ranged: safe distance, lower burst, ammo-limited.
 *  area:   wide coverage, lower single-target DPS. */
export const WEAPON_ROLE_TIERS = {
  fast: { dpsTargetPctOfHeavy: 65, mobilityBonus: 1.15, description: "Fast swings, lower per-hit damage, great combo uptime." },
  balanced: { dpsTargetPctOfHeavy: 90, mobilityBonus: 1.0, description: "Middle ground between speed and power." },
  heavy: { dpsTargetPctOfHeavy: 100, mobilityBonus: 0.85, description: "Slow but high damage, armor-break, strong knockback." },
  ranged: { dpsTargetPctOfHeavy: 80, mobilityBonus: 0.9, description: "Attacks from a distance; ammo-limited." },
  area: { dpsTargetPctOfHeavy: 75, mobilityBonus: 0.95, description: "Wide hit coverage; weaker single-target damage." },
};

// --- Weapon balance table: old -> new value + reason (Ground Rule 7) ---
export const WEAPON_BALANCE_CHANGELOG = [
  { weapon: "blade", field: "damage", old: 23, new: 26, reason: "Fast starter melee; raised slightly to close gap vs heavy weapons." },
  { weapon: "blade", field: "cooldown", old: 0.38, new: 0.34, reason: "Faster swings improve combo uptime for the fast tier." },
  { weapon: "plasma", field: "damage", old: 24, new: 22, reason: "Ranged burst should not out-DPS melee; lowered single-hit damage." },
  { weapon: "plasma", field: "cooldown", old: 0.68, new: 0.72, reason: "Compensate for explosion utility with slower fire rate." },
  { weapon: "buster", field: "damage", old: 14, new: 16, reason: "Piercing long-range baseline; small damage bump for consistency." },
  { weapon: "cyclone", field: "damage", old: 27, new: 24, reason: "Boomerang pierce + return is strong utility; lowered raw damage." },
  { weapon: "rail", field: "damage", old: 46, new: 42, reason: "Heavy piercing shot; tuned so it does not out-DPS tier by >15%." },
  { weapon: "seeker", field: "damage", old: 34, new: 30, reason: "Homing is strong utility; raw damage reduced accordingly." },
  { weapon: "lance", field: "damage", old: 34, new: 38, reason: "Longest melee reach justifies higher single-hit damage." },
  { weapon: "sunhammer", field: "damage", old: 66, new: 58, reason: "Secret weapon; still strongest melee but below 25-40% DPS cap over heavy." },
  { weapon: "astralcore", field: "damage", old: 40, new: 34, reason: "Highest ammo + passive boost made it the top DPS; brought into line." },
];

/** All weapons. No two weapons share a signature mechanic (Ground Rule 2.2).
 *  Secret-stage weapons (starfang...astralcore) are 25-40% stronger than normals
 *  with a unique weakness each (Ground Rule 2.3). */
export const WEAPONS = {
  // --- always available (base) ---
  blade: {
    id: "blade", name: "Blade", role: "fast", rarity: "common",
    damage: 26, cooldown: 0.34, range: 72, knockback: 120, durability: Infinity,
    energyCost: 0, signature: "comboChain", passive: "none",
    unlockSource: "starting", price: 0,
    hitbox: [72, 30, 0, -12],
    description: "Instant slash. Builds combo faster than other melee weapons.",
  },
  plasma: {
    id: "plasma", name: "Plasma", role: "area", rarity: "common",
    damage: 22, cooldown: 0.72, range: 200, knockback: 160, durability: Infinity,
    energyCost: 0, signature: "impactExplosion", passive: "none",
    unlockSource: "starting", price: 0,
    hitbox: [14, 14, 0, 0],
    description: "Bolt that detonates into a small explosion on impact.",
  },
  buster: {
    id: "buster", name: "Buster", role: "ranged", rarity: "common",
    damage: 16, cooldown: 0.31, range: 400, knockback: 60, durability: Infinity,
    energyCost: 0, signature: "piercing", passive: "none",
    unlockSource: "starting", price: 0,
    hitbox: [24, 6, 0, 0],
    description: "Fast piercing laser round; safe distance, low burst.",
  },
  cyclone: {
    id: "cyclone", name: "Cyclone", role: "area", rarity: "common",
    damage: 24, cooldown: 0.76, range: 260, knockback: 140, durability: Infinity,
    energyCost: 0, signature: "boomerangReturn", passive: "none",
    unlockSource: "starting", price: 0,
    hitbox: [16, 16, 0, 0],
    description: "Piercing energy disc that sweeps through enemies and returns.",
  },
  // --- shop weapons ---
  rail: {
    id: "rail", name: "Rail", role: "heavy", rarity: "rare",
    damage: 42, cooldown: 1.05, range: 420, knockback: 260, durability: Infinity,
    energyCost: 0, signature: "armorBreak", passive: "none",
    unlockSource: "shop", price: 150,
    hitbox: [34, 8, 0, 0],
    description: "Charged lance. Punches through a whole line and breaks armor.",
  },
  seeker: {
    id: "seeker", name: "Seeker", role: "ranged", rarity: "rare",
    damage: 30, cooldown: 0.80, range: 380, knockback: 100, durability: Infinity,
    energyCost: 0, signature: "homing", passive: "none",
    unlockSource: "shop", price: 180,
    hitbox: [14, 8, 0, 0],
    description: "Guided missile that turns toward the nearest enemy.",
  },
  lance: {
    id: "lance", name: "Lance", role: "fast", rarity: "rare",
    damage: 38, cooldown: 0.50, range: 86, knockback: 180, durability: Infinity,
    energyCost: 0, signature: "extendedReach", passive: "none",
    unlockSource: "shop", price: 200,
    hitbox: [86, 30, 0, -10],
    description: "Long energy blade. Longest melee reach of any weapon.",
  },
  // --- secret-stage weapons (8 unlockables) ---
  starfang: {
    id: "starfang", name: "Starfang", role: "fast", rarity: "secret",
    damage: 34, cooldown: 0.42, range: 78, knockback: 140, durability: 120,
    energyCost: 2, signature: "quickCrescent", passive: "critOnFullCombo",
    unlockSource: "secretStage19", price: 0,
    hitbox: [78, 32, 0, -14],
    description: "Quick crescent cut. Crits at full combo; durability drains per hit.",
    weakness: "Limited durability; breaks after 120 hits unless repaired.",
  },
  sunhammer: {
    id: "sunhammer", name: "Sunhammer", role: "heavy", rarity: "secret",
    damage: 58, cooldown: 0.85, range: 72, knockback: 340, durability: 90,
    energyCost: 4, signature: "shockwaveSlam", passive: "none",
    unlockSource: "secretStage20", price: 0,
    hitbox: [72, 40, 0, -16],
    description: "Slow heavy strike that emits a ground shockwave.",
    weakness: "Slowest melee; high energy cost per swing.",
  },
  thornbow: {
    id: "thornbow", name: "Thornbow", role: "ranged", rarity: "secret",
    damage: 22, cooldown: 0.55, range: 400, knockback: 80, durability: Infinity,
    energyCost: 1, signature: "bleedOverTime", passive: "none",
    unlockSource: "secretStage21", price: 0,
    hitbox: [10, 10, 0, 0],
    description: "Rapid piercing thorn bolt that inflicts bleed.",
    weakness: "Bleed damage delayed; weak against shielded foes.",
  },
  frostbell: {
    id: "frostbell", name: "Frostbell", role: "area", rarity: "secret",
    damage: 40, cooldown: 0.95, range: 220, knockback: 200, durability: Infinity,
    energyCost: 3, signature: "freezeBurst", passive: "none",
    unlockSource: "secretStage22", price: 0,
    hitbox: [18, 18, 0, 0],
    description: "Heavy frost orb that bursts and freezes nearby enemies.",
    weakness: "Slow projectile; freeze does not damage, only immobilizes.",
  },
  stormfork: {
    id: "stormfork", name: "Stormfork", role: "ranged", rarity: "secret",
    damage: 18, cooldown: 0.45, range: 360, knockback: 60, durability: Infinity,
    energyCost: 1, signature: "chainLightning", passive: "none",
    unlockSource: "secretStage23", price: 0,
    hitbox: [12, 12, 0, 0],
    description: "Fast forked bolt that chains to nearby enemies.",
    weakness: "Chain damage falls off per target; low single-shot damage.",
  },
  duskblade: {
    id: "duskblade", name: "Duskblade", role: "fast", rarity: "secret",
    damage: 44, cooldown: 0.60, range: 92, knockback: 200, durability: 100,
    energyCost: 3, signature: "voidMarkExecute", passive: "none",
    unlockSource: "secretStage24", price: 0,
    hitbox: [92, 34, 0, -12],
    description: "Long violet arc. Marks enemies; executing a marked target deals bonus damage.",
    weakness: "Durability drains fast; energy cost per swing.",
  },
  sunlance: {
    id: "sunlance", name: "Sunlance", role: "heavy", rarity: "secret",
    damage: 64, cooldown: 1.20, range: 440, knockback: 300, durability: 80,
    energyCost: 5, signature: "chargeShot", passive: "armorPierce",
    unlockSource: "secretStage25", price: 0,
    hitbox: [36, 8, 0, 0],
    description: "Charged lance that pierces reinforced targets.",
    weakness: "Long windup; drains energy while charging.",
  },
  astralcore: {
    id: "astralcore", name: "Astral Core", role: "balanced", rarity: "secret",
    damage: 34, cooldown: 0.48, range: 300, knockback: 100, durability: Infinity,
    energyCost: 2, signature: "orbitingBlades", passive: "damageAura",
    unlockSource: "secretStage26", price: 0,
    hitbox: [16, 16, 0, 0],
    description: "Steady star bolt with orbiting blades that damage nearby foes.",
    weakness: "Orbiting blades hurt the player if they touch them (self-risk).",
  },
};

/** Weapon upgrade path: 3 levels per weapon. Applied at shop.
 *  level: { damageMult, cooldownMult, durabilityAdd, unlockCost }
 *  unit: multipliers (x), px count, orbs. */
export const WEAPON_UPGRADES = {
  1: { damageMult: 1.0, cooldownMult: 1.0, durabilityAdd: 0, unlockCost: 0 },
  2: { damageMult: 1.25, cooldownMult: 0.9, durabilityAdd: 50, unlockCost: 80 },
  3: { damageMult: 1.5, cooldownMult: 0.8, durabilityAdd: 100, unlockCost: 200 },
};

/** Weapon-ability synergies (Ground Rule 2.3). Keyed by weapon id. */
export const WEAPON_SYNERGIES = {
  plasma: { ability: "resonantShield", effect: "Shield block triggers a plasma explosion." },
  frostbell: { ability: "gravityWell", effect: "Frozen enemies are pulled into the gravity well." },
  stormfork: { ability: "chainPulse", effect: "Chain lightning jumps an extra target." },
  duskblade: { ability: "voidBlink", effect: "Blinking through a marked target executes it." },
  starfang: { ability: "pulseWave", effect: "Pulse wave crits count toward Starfang combo." },
};

// ============================================================================
// 7. ENEMY STAT BLOCKS (roles + stats)
// ============================================================================

/** Every enemy role with a stat block and telegraph requirement.
 *  Telegraph = windup flash + sound cue >= 300ms before damaging attack (Normal).
 *  unit: HP, px/s, s; damage = HP. */
export const ENEMY_STATS = {
  rusher: {
    id: "rusher", name: "Patroller", role: "rusher",
    baseHp: 100, speed: 64, contactDamage: 72, contactMult: 1.0,
    telegraphMs: 0,
    description: "Fast patrol bot; reverses at walls and ledges.",
  },
  shielded: {
    id: "shielded", name: "Phase Guard", role: "shielded",
    baseHp: 150, speed: 58, contactDamage: 90, contactMult: 1.25,
    shieldHp: 90, telegraphMs: 400,
    description: "Cycles vulnerable/invulnerable every 1.7s; flashes before vulnerable phase.",
  },
  flyer: {
    id: "flyer", name: "Drifter", role: "flyer",
    baseHp: 125, speed: 68, contactDamage: 72, contactMult: 1.0,
    telegraphMs: 0, description: "Floats; no ground check, patrols upper routes.",
  },
  tank: {
    id: "tank", name: "Bulwark", role: "tank",
    baseHp: 240, speed: 42, contactDamage: 144, contactMult: 2.0,
    telegraphMs: 0, description: "Heavy tank; double contact damage, slow.",
  },
  ranged: {
    id: "ranged", name: "Marksman", role: "ranged",
    baseHp: 150, speed: 50, contactDamage: 90, contactMult: 1.25,
    projectileDamage: 39, projectileSpeed: 300, fireInterval: 1.7,
    telegraphMs: 400,
    description: "Fires aimed bolts; 400ms windup flash before each shot.",
  },
  support: {
    id: "support", name: "Medic", role: "support/healer",
    baseHp: 100, speed: 50, contactDamage: 60, contactMult: 1.0,
    healAmount: 40, healInterval: 3.0,
    telegraphMs: 500,
    description: "Heals nearby allies; glow telegraph before healing pulse.",
  },
  explosive: {
    id: "explosive", name: "Suicide Bomber", role: "suicide/explosive",
    baseHp: 60, speed: 70, contactDamage: 120, contactMult: 1.5,
    explodeDamage: 100, explodeRadius: 40,
    telegraphMs: 600,
    description: "Charges player then explodes; loud beep 600ms before detonation.",
  },
  summoner: {
    id: "summoner", name: "Conduit", role: "summoner",
    baseHp: 130, speed: 45, contactDamage: 72, contactMult: 1.0,
    summonInterval: 5.0, summonMax: 2,
    telegraphMs: 700,
    description: "Summons small minions; rune telegraph before each summon.",
  },
};

// --- Enemy balance table: old -> new + reason ---
export const ENEMY_BALANCE_CHANGELOG = [
  { enemy: "standard", old: "HP ~66 (×0.6 hidden)", new: "HP 100 (explicit)", reason: "Removed hidden 40% nerf; base HP now explicit and tunable." },
  { enemy: "gunner", old: "damage ~39, no telegraph", new: "damage 39, 400ms telegraph", reason: "Added mandatory pre-shot telegraph so ranged attacks are fair." },
  { enemy: "armored/exo", old: "shield HP ~96", new: "shieldHp 90 per variant", reason: "Explicit shield stat; breaks after defined damage." },
  { enemy: "all", old: "no roles/affixes", new: "8 roles + elite affix system", reason: "Challenge mode adds armored/regenerating/explosive/shielded elites." },
];

// ============================================================================
// 8. BOSS STAT BLOCKS
// ============================================================================

/** Boss phases and stats. Each boss: 2-4 phases, HP thresholds, telegraphs.
 *  unit: HP, px/s, s, px. */
export const BOSS_STATS = {
  voidCore: {
    id: "voidCore", name: "Void Core",
    baseHp: 1080,
    phases: [
      { threshold: 1.0, attacks: ["dash", "spread", "leap"], telegraphMs: 550 },
      { threshold: 0.5, attacks: ["teleport", "rain", "sweep"], telegraphMs: 450, addsExoshield: true },
      { threshold: 0.25, attacks: ["voidSweep", "gravityWell"], telegraphMs: 400 },
    ],
    phase2HpMult: 2.25, phase3HpMult: 1.2,
    defense: [0.28, 0.18, 0.08],
    contactDamage: 96,
    ttksSeconds: { normalGear: 120 },
  },
  eclipseHeart: {
    id: "eclipseHeart", name: "Eclipse Heart", ultimate: true,
    baseHp: 2700,
    phases: [
      { threshold: 1.0, attacks: ["dash", "spread", "leap"], telegraphMs: 500 },
      { threshold: 0.5, attacks: ["teleport", "rain", "sweep"], telegraphMs: 400, addsExoshield: true },
      { threshold: 0.25, attacks: ["voidSweep", "gravityWell", "eclipseBeam"], telegraphMs: 350 },
    ],
    phase2HpMult: 1.6, phase3HpMult: 1.2,
    defense: [0.28, 0.18, 0.08],
    contactDamage: 120,
    ttksSeconds: { normalGear: 140 },
  },
};

// --- Boss balance table ---
export const BOSS_BALANCE_CHANGELOG = [
  { boss: "voidCore", field: "hp", old: 1080, new: 1080, reason: "Kept baseline; now explicit with phase HP multipliers." },
  { boss: "voidCore", field: "phases", old: 3, new: 3, reason: "Each phase has distinct attack set + telegraph + HP threshold." },
  { boss: "eclipseHeart", field: "hp", old: 2700, new: 2700, reason: "Ultimate boss HP explicit; final world target 90-150s." },
];
// ============================================================================

/** Collectible definitions. Each has silhouette/color/pickup animation/sfx.
 *  unit: px, s, count. */
export const COLLECTIBLES = {
  health: { id: "health", name: "Health Shard", color: "#ff5a6e", heal: 40, lifetime: 8, sfx: "star", dropRule: "enemyPity" },
  energy: { id: "energy", name: "Energy Cell", color: "#a78bfa", energy: 25, lifetime: 8, sfx: "star", dropRule: "common" },
  currency: { id: "currency", name: "Resonance Orb", color: "#ffd166", value: 5, lifetime: 10, sfx: "star", dropRule: "common" },
  rareCurrency: { id: "rareCurrency", name: "Void Shard", color: "#c084fc", value: 1, lifetime: 12, sfx: "checkpoint", dropRule: "rare" },
  speedBuff: { id: "speedBuff", name: "Speed Charger", color: "#ffd166", effect: "speed", value: 1.4, duration: 8, lifetime: 8, sfx: "star" },
  damageBuff: { id: "damageBuff", name: "Damage Focus", color: "#ff3d8b", effect: "damage", value: 1.45, duration: 10, lifetime: 8, sfx: "star" },
  shieldBuff: { id: "shieldBuff", name: "Resonant Shield", color: "#7af6c8", effect: "shield", value: 24, duration: 10, lifetime: 8, sfx: "checkpoint" },
  magnetBuff: { id: "magnetBuff", name: "Magnet Pulse", color: "#4be3ff", effect: "magnet", radius: 200, duration: 10, lifetime: 8, sfx: "star" },
  scoreItem: { id: "scoreItem", name: "Score Fragment", color: "#ffe066", points: 100, lifetime: 6, sfx: "star", dropRule: "combo" },
  loreItem: { id: "loreItem", name: "Lore Echo", color: "#e18bff", lifetime: 30, sfx: "door", dropRule: "secret", description: "Unlocks a codex entry." },
};

// --- Collectible balance table ---
export const COLLECTIBLE_BALANCE_CHANGELOG = [
  { collectible: "health", old: "fruit-only heal 40", new: "dedicated health shard + pity drops", reason: "Players never go too long without healing (pity rule)." },
  { collectible: "currency", old: "orbs only via stage clear", new: "drop from enemies + pickups", reason: "Economy flows during play, not just at stage end." },
];

// ============================================================================
// 10. SHOP PRICES + ECONOMY
// ============================================================================

export const ECONOMY = {
  /** Base orbs earned per stage clear. unit: orbs; range: 20-200. */
  orbsPerStage: 50,
  /** Orbs per star collected. unit: orbs; range: 1-20. */
  orbsPerStar: 7,
  /** Orbs per secret stage clear. unit: orbs; range: 30-300. */
  orbsPerSecret: 75,
  /** Typical income per world (5 stages). unit: orbs; approximate. */
  incomePerWorld: 300,
  /** Cost of a new weapon (shop). unit: orbs; range: 100-400. */
  weaponPrice: 150,
  /** Cost of an ability unlock/upgrade. unit: orbs; range: 50-300. */
  abilityPrice: 100,
  /** Cost of a consumable. unit: orbs; range: 10-60. */
  consumablePrice: 30,
  /** Pity: max stages without a healing drop before guaranteed heal. unit: stages; range: 1-10. */
  pityHealStages: 3,
};

// --- Economy income vs cost table ---
export const ECONOMY_TABLE = [
  { item: "Basic weapon", cost: 150, incomeSource: "1 world (~5 stages)", affordable: "Every 1-2 worlds" },
  { item: "Weapon upgrade (rank 2)", cost: 80, incomeSource: "~1 stage", affordable: "Frequent" },
  { item: "Weapon upgrade (rank 3)", cost: 200, incomeSource: "~1.5 worlds", affordable: "Every 2 worlds" },
  { item: "Ability unlock", cost: 100, incomeSource: "~1 stage", affordable: "Every stage" },
  { item: "Consumable", cost: 30, incomeSource: "1-2 enemy drops", affordable: "Constant" },
];

// ============================================================================
// 11. RANKING SYSTEM (performance ranks, player rank, mode records)
// ============================================================================

/** Performance rank tiers. Colorblind-safe: each tier has a letter, shape, and color.
 *  unit: points thresholds. */
export const RANK_TIERS = [
  { tier: "D", minScore: 0, color: "#c6d2f2", shape: "triangle", description: "Cleared the stage." },
  { tier: "C", minScore: 2000, color: "#ffd166", shape: "square", description: "Solid clear; room to improve." },
  { tier: "B", minScore: 3500, color: "#7af6c8", shape: "pentagon", description: "Good execution, few mistakes." },
  { tier: "A", minScore: 5000, color: "#4be3ff", shape: "hexagon", description: "Strong run; near-optimal." },
  { tier: "S", minScore: 7000, color: "#ff3d8b", shape: "star", description: "Excellent; minimal damage and time." },
  { tier: "SS", minScore: 9000, color: "#ffffff", shape: "diamond", description: "Near-perfect run." },
  { tier: "VOID", minScore: 11000, color: "#a78bfa", shape: "circle", description: "Flawless; top-tier mastery." },
];

/** Score weights for performance ranking. All weights sum to a base of 1000 before mode/difficulty bonus.
 *  unit: points per factor. */
export const RANK_WEIGHTS = {
  timeVsPar: 250,        // clear time vs par time (faster = more)
  damageTaken: 200,      // less damage taken = more
  kills: 150,            // enemies killed
  killEfficiency: 100,   // kills per second / ammo used
  maxCombo: 100,         // highest combo reached
  parryDodge: 100,       // parry and dodge count
  accuracy: 50,          // shots hitting / shots fired
  collectibles: 50,      // collectibles found
};

/** Per-stage par times (seconds) and score targets. unit: seconds. */
export const STAGE_PAR_TIMES = {
  1: 90, 2: 100, 3: 110, 4: 120, 5: 130, 6: 140, 7: 150, 8: 160, 9: 170, 10: 200,
  11: 60, 12: 70, 13: 80, 14: 90, 15: 100,
  16: 90, 17: 110, 18: 120,
  19: 160, 20: 170, 21: 180, 22: 190, 23: 200, 24: 210, 25: 220, 26: 240,
};

/** Difficulty score multipliers (applied to final rank score). unit: multiplier. */
export const RANK_DIFFICULTY_MULT = { easy: 0.8, normal: 1.0, hard: 1.25, nightmare: 1.5 };

/** Player career rank titles (Resonance theme). unit: level, points needed. */
export const PLAYER_RANKS = [
  { level: 1, title: "Static", pointsNeeded: 0, badge: "static", unlock: "None (starting)" },
  { level: 2, title: "Echo", pointsNeeded: 250, badge: "echo", unlock: "Shop slot +1" },
  { level: 3, title: "Pulse", pointsNeeded: 750, badge: "pulse", unlock: "Codex entry" },
  { level: 4, title: "Harmonic", pointsNeeded: 1750, badge: "harmonic", unlock: "Title customization" },
  { level: 5, title: "Eclipse", pointsNeeded: 3500, badge: "eclipse", unlock: "Emblem upgrade" },
  { level: 6, title: "Void Walker", pointsNeeded: 6500, badge: "voidwalker", unlock: "Secret codex" },
  { level: 7, title: "Resonance", pointsNeeded: 11000, badge: "resonance", unlock: "All cosmetics" },
];

// --- Ranking balance table ---
export const RANKING_BALANCE_CHANGELOG = [
  { area: "rankTiers", old: "D,C,B,A,S (5 tiers)", new: "D,C,B,A,S,SS,VOID (7 tiers)", reason: "Added SS and Void for near-perfect runs." },
  { area: "rankSource", old: "3 inconsistent implementations", new: "single balance.js source of truth", reason: "Ground Rule 4: all rank thresholds in central balance file." },
  { area: "playerRank", old: "none", new: "7-level career rank with titles and unlocks", reason: "Account-wide progression per Ground Rule 5B." },
];

// ============================================================================
// 12. CHEAT CODES
// ============================================================================

/** All cheat codes live here. Adding a code = one entry.
 *  effect(): runs when activated. reversible: can be toggled off.
 *  disablesRecords: true blocks leaderboard/record/rank/achievement progress.
 *  unit: mixed per field. */
export const CHEAT_CODES = {
  UNLOCKALL: { name: "Armory Open", description: "Unlock all weapons.", effect: () => {}, reversible: true, disablesRecords: true },
  ABILITYALL: { name: "Resonance Full", description: "Unlock all abilities.", effect: () => {}, reversible: true, disablesRecords: true },
  GOD: { name: "Vessel of the Void", description: "Infinite health.", effect: () => {}, reversible: true, disablesRecords: true },
  MANA: { name: "Infinite Resonance", description: "Infinite energy.", effect: () => {}, reversible: true, disablesRecords: true },
  RICH: { name: "Void Treasury", description: "Add currency.", effect: () => {}, reversible: false, disablesRecords: true },
  SKIP: { name: "Signal Jump", description: "Skip current stage.", effect: () => {}, reversible: false, disablesRecords: true },
  UNLOCKSTAGES: { name: "Open Void", description: "Unlock all stages.", effect: () => {}, reversible: true, disablesRecords: true },
  OHKO: { name: "One Resonance", description: "One-hit-kill enemies.", effect: () => {}, reversible: true, disablesRecords: true },
  SLOW: { name: "Dilated Time", description: "Slow enemies.", effect: () => {}, reversible: true, disablesRecords: true },
  FAST: { name: "Eclipse Speed", description: "Double game speed.", effect: () => {}, reversible: true, disablesRecords: true },
  LOWG: { name: "Low Gravity", description: "Reduced gravity.", effect: () => {}, reversible: true, disablesRecords: true },
  BIGHEAD: { name: "Big Head", description: "Cosmetic: large player head.", effect: () => {}, reversible: true, disablesRecords: false },
  TINY: { name: "Tiny Enemies", description: "Cosmetic: small enemies.", effect: () => {}, reversible: true, disablesRecords: false },
  RAINBOW: { name: "Prism Trail", description: "Cosmetic: rainbow trail.", effect: () => {}, reversible: true, disablesRecords: false },
  HITBOXES: { name: "X-Ray", description: "Show hitboxes/debug overlay.", effect: () => {}, reversible: true, disablesRecords: false },
  RESET: { name: "Clear Codes", description: "Deactivate all cheats.", effect: () => {}, reversible: false, disablesRecords: false },
};

// --- Cheat balance table ---
export const CHEAT_BALANCE_CHANGELOG = [
  { area: "cheats", old: "none existed", new: "18 codes in central object", reason: "Ground Rule 6: all cheats in one object with fairness flags." },
];

// ============================================================================
// 13. DIALOGUE KEYS (placeholder structure; full lines in dialogue.js)
// ============================================================================

/** Dialogue event keys. All dialogue text lives in a data file keyed by stage/event.
 *  unit: string keys. */
export const DIALOGUE_KEYS = {
  intro: "intro",
  preStage: (stage) => `preStage_${stage}`,
  midBoss: (boss) => `midBoss_${boss}`,
  postBoss: (boss) => `postBoss_${boss}`,
  secretStage: (stage) => `secret_${stage}`,
  firstDeath: "firstDeath",
  lowHealth: "lowHealth",
  perfectParry: "perfectParry",
  rankUp: (rank) => `rankUp_${rank}`,
  ending: "ending",
};

// ============================================================================
// 14. STAGE DEFINITIONS (par times, unlock conditions)
// ============================================================================

/** Stage metadata used by select screens and ranking. unit: mixed. */
export const STAGE_META = {
  1: { name: "Rustline Ridge", world: 1, parTime: 90, secretHint: "Look above the first wide gap." },
  2: { name: "Hollow Gallery", world: 1, parTime: 100, secretHint: "The high shelf holds a false wall." },
  3: { name: "Rustline Foundry", world: 1, parTime: 110, secretHint: "Break the crate stack in the foundry." },
  4: { name: "Neon Garden", world: 1, parTime: 120, secretHint: "Follow the pink motes upward." },
  5: { name: "Greywater Docks", world: 1, parTime: 130, secretHint: "A crate floats above the water route." },
  6: { name: "Rose Circuit", world: 2, parTime: 140, secretHint: "The upper conveyor leads off-screen." },
  7: { name: "Sunspire Run", world: 2, parTime: 150, secretHint: "Stand on the sun glyph at the peak." },
  8: { name: "Violet Rift", world: 2, parTime: 160, secretHint: "Phase through the rift wall at mid-height." },
  9: { name: "Skyline Zero", world: 2, parTime: 170, secretHint: "Jump the final gap twice to reveal it." },
  10: { name: "Void Core", world: 2, parTime: 200, secretHint: "Defeat the core without taking damage." },
  19: { name: "Ashen Causeway", world: 3, parTime: 160, secretHint: "The ash path hides a side chamber." },
  20: { name: "Prism Break", world: 3, parTime: 170, secretHint: "Refract the beam at the crystal." },
  21: { name: "Tempest Crown", world: 3, parTime: 180, secretHint: "Ride the lightning to the top spire." },
  22: { name: "Gilded Undertow", world: 3, parTime: 190, secretHint: "Dive under the golden current." },
  23: { name: "Frostline Collapse", world: 3, parTime: 200, secretHint: "Break the ice wall in the back." },
  24: { name: "The Dusk Engine", world: 3, parTime: 210, secretHint: "Stop the engine to open the vault." },
  25: { name: "Solar Rupture", world: 3, parTime: 220, secretHint: "Reach the sun before it sets." },
  26: { name: "Eclipse Heart", world: 3, parTime: 240, secretHint: "The heart beats once per phase." },
};