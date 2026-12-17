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
    enemyHpMult: 1.8, enemyDmgMult: 1.45, playerDmgTakenMult: 1.25,
    playerDmgDealtMult: 0.75, rewardMult: 1.5, parTimeMult: 0.8, cheatFlags: [],
    description: "VOID MODE — harder enemies and bosses, weaker weapons, 1 life only, abilities disabled, heavier damage taken. Story Rifts unlock the Void Emblem and Void Gauge.",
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

/** VOID MODE — the HARD difficulty, rebuilt as a distinct mode (not a flat
 *  settings multiplier). Applies ONLY to Main Campaign Story Stages and
 *  Arcade Mode (see engine runMode gating); never to Challenge or extra modes.
 *  All multipliers are session-only: they are applied to live entities in the
 *  engine constructor and never written back to save stats/weapons/abilities. */
export const VOID_MODE = {
  difficultyId: "hard",
  displayName: "HARD",
  label: "HARD · VOID MODE",
  color: "#a78bfa",
  accent: "#c084fc",
  enemySpeedMult: 1.16,       // enemy movement/attack tempo. range: 1.0-1.4.
  telegraphMult: 0.82,        // shorter telegraphs, floored by engine (fairness). range: 0.6-1.0.
  bossHpMult: 2.0,            // boss max HP. range: 1.5-3.0.
  bossDmgMult: 1.4,           // boss damage taken by player. range: 1.0-2.0.
  bossTempoMult: 1.18,        // boss update dt scale (faster attack cadence, same mechanics). range: 1.0-1.5.
  playerHealthMult: 0.8,      // player max HP for the run. range: 0.6-1.0.
  lives: 1,                   // ONE LIFE ONLY per Void run: death ends the run, checkpoints never respawn.
  abilitiesDisabled: true,    // ALL player abilities disabled (engine empties the ability loadout, save untouched).
  incomingDamageMult: 1.5,    // extra damage taken on top of hard playerDmgTakenMult 1.25 (~1.88x enemy hits; boss hits also x bossDmgMult). range: 1.0-2.0.
  weaponCooldownMult: 1.18,   // weapon fire cooldown (slower). range: 1.0-1.5.
  abilityDamageMult: 0.65,    // burst / dash-strike / overdrive-pulse damage. range: 0.4-1.0.
  abilityCooldownMult: 1.3,   // dash cooldown multiplier. range: 1.0-1.8.
  abilityDurationMult: 0.75,  // overdrive duration. range: 0.5-1.0.
  energyRegenMult: 0.75,      // resonance energy passive regen. range: 0.4-1.0.
  extraEnemyChance: 0.3,      // chance per existing enemy to spawn one extra foe. range: 0-0.5.
  rewardMult: 1.5,            // orb/score reward multiplier. range: 1.0-2.0.
};

/** Main Campaign Story Stages that carry Rifts in Void Mode (ids 1-10). */
export const VOID_RIFT_STAGE_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** Rifts placed in every applicable Void Story Stage. */
export const VOID_RIFTS_PER_STAGE = 3;
/** Total Rifts required for the Void Emblem (10 stages x 3). */
export const VOID_RIFT_TOTAL = VOID_RIFT_STAGE_IDS.length * VOID_RIFTS_PER_STAGE;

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
  /** Camera vertical look-ahead offset. Positive = camera shows more above player (headroom). unit: px; range: 0-60. */
  cameraVerticalLookahead: 24,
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

/** Charge shot meter: fills while holding fire; releases a powerful charged shot when full.
 *  unit: seconds, multiplier. */
export const CHARGE = {
  chargeTime: 1.2,        // seconds to reach full charge. range: 0.5-3.0.
  damageMult: 2.5,        // damage multiplier for charged shot. range: 1.5-5.0.
  speedMult: 1.5,         // projectile speed multiplier for charged shot. range: 1.0-3.0.
  sizeMult: 1.8,          // projectile size multiplier for charged shot. range: 1.2-3.0.
  cooldownMult: 1.5,      // fire cooldown multiplier after charged shot. range: 1.0-3.0.
  color: "#ffd166",       // gauge color (gold/yellow)
};

/** Void mode: high-risk/high-reward toggle that drains HP for massive stat boosts.
 *  unit: HP/s, multipliers. */
export const VOID = {
  hpDrainPerSec: 20,           // HP lost per second while active. range: 10-50.
  moveSpeedMult: 1.5,          // movement speed multiplier. range: 1.2-2.0.
  fireRateMult: 1.5,           // fire rate multiplier (cooldown reduction). range: 1.2-2.0.
  dashCooldownMult: 0.5,       // dash cooldown multiplier. range: 0.3-0.8.
  damageMult: 1.5,             // damage multiplier. range: 1.2-2.0.
  safetyFloorPct: 0.10,        // auto-disable at this HP % (10%). range: 0.05-0.25.
  color: "#ff3d8b",            // gauge/icon color (red/pink)
  glowColor: "#ff3d8b",        // aura color
  particleColor: "#ff3d8b",    // trailing particle color
};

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
    damage: 14, cooldown: 0.22, range: 340, knockback: 80, durability: Infinity,
    energyCost: 0, signature: "comboChain", passive: "none",
    unlockSource: "starting", price: 0,
    type: "projectile", clipSize: 8, reserveAmmo: 32, reloadTime: 1.2,
    maxAmmo: 40, fireRate: 4.55,
    hitbox: [10, 10, 0, 0],
    sprite: [0, 0], animFrames: 4, silhouette: "⚡", color: "#ffd166",
    description: "Ranged · Fast · Rapid light bolts that build combo quickly. Each hit adds +2 to combo instead of +1. 40 shots per stage.",
  },
  plasma: {
    id: "plasma", name: "Plasma", role: "area", rarity: "common",
    damage: 22, cooldown: 0.72, range: 200, knockback: 160, durability: Infinity,
    energyCost: 0, signature: "impactExplosion", passive: "none",
    unlockSource: "starting", price: 0,
    type: "explosive", clipSize: 6, reserveAmmo: 24, reloadTime: 1.8,
    maxAmmo: 30, fireRate: 1.39,
    hitbox: [14, 14, 0, 0],
    sprite: [1, 0], animFrames: 2, silhouette: "☄", color: "#4be3ff",
    description: "Ranged · Area · Bolt that detonates into a small explosion on impact. Good for groups. Aim at feet for splash damage. 30 shots per stage.",
  },
  buster: {
    id: "buster", name: "Buster", role: "ranged", rarity: "common",
    damage: 16, cooldown: 0.31, range: 400, knockback: 60, durability: Infinity,
    energyCost: 0, signature: "piercing", passive: "none",
    unlockSource: "starting", price: 0,
    type: "beam", clipSize: 10, reserveAmmo: 40, reloadTime: 1.2,
    maxAmmo: 50, fireRate: 3.23,
    hitbox: [24, 6, 0, 0],
    sprite: [2, 0], animFrames: 3, silhouette: "═", color: "#ff3d8b",
    description: "Ranged · Piercing · Fast piercing laser round; safe distance, low burst. Shots pierce through enemies. 50 shots per stage.",
  },
  cyclone: {
    id: "cyclone", name: "Cyclone", role: "area", rarity: "common",
    damage: 24, cooldown: 0.76, range: 260, knockback: 140, durability: Infinity,
    energyCost: 0, signature: "boomerangReturn", passive: "none",
    unlockSource: "starting", price: 0,
    type: "boomerang", clipSize: 4, reserveAmmo: 16, reloadTime: 1.5,
    maxAmmo: 20, fireRate: 1.32,
    hitbox: [16, 16, 0, 0],
    sprite: [3, 0], animFrames: 6, silhouette: "↻", color: "#7af6c8",
    description: "Ranged · Boomerang · Piercing energy disc that sweeps through enemies and returns. Catches refund 1 ammo. 20 shots per stage.",
  },
  // --- shop weapons ---
  rail: {
    id: "rail", name: "Rail", role: "heavy", rarity: "rare",
    damage: 42, cooldown: 1.05, range: 420, knockback: 260, durability: Infinity,
    energyCost: 0, signature: "armorBreak", passive: "none",
    unlockSource: "shop", price: 150,
    type: "projectile", clipSize: 3, reserveAmmo: 9, reloadTime: 2.5,
    maxAmmo: 12, fireRate: 0.95,
    hitbox: [34, 8, 0, 0],
    sprite: [4, 0], animFrames: 3, silhouette: "══", color: "#ffd166",
    description: "Ranged · Heavy · Charged lance. Punches through a whole line and breaks armor. High damage, slow fire. 12 shots per stage.",
  },
  seeker: {
    id: "seeker", name: "Seeker", role: "ranged", rarity: "rare",
    damage: 30, cooldown: 0.80, range: 380, knockback: 100, durability: Infinity,
    energyCost: 0, signature: "homing", passive: "none",
    unlockSource: "shop", price: 180,
    type: "guided", clipSize: 3, reserveAmmo: 15, reloadTime: 2.0,
    maxAmmo: 18, fireRate: 1.25,
    hitbox: [14, 8, 0, 0],
    sprite: [5, 0], animFrames: 4, silhouette: "🎯", color: "#a78bfa",
    description: "Ranged · Homing · Guided missile that turns toward the nearest enemy. Fire and forget. 18 shots per stage.",
  },
  lance: {
    id: "lance", name: "Lance", role: "ranged", rarity: "rare",
    damage: 26, cooldown: 0.40, range: 440, knockback: 140, durability: Infinity,
    energyCost: 0, signature: "extendedReach", passive: "none",
    unlockSource: "shop", price: 200,
    type: "beam", clipSize: 5, reserveAmmo: 20, reloadTime: 1.6,
    maxAmmo: 25, fireRate: 2.5,
    hitbox: [28, 6, 0, 0],
    sprite: [6, 0], animFrames: 3, silhouette: "══", color: "#ff8a3d",
    description: "Ranged · Piercing · Long beam lance that punches through a whole line and breaks armor. Safe distance, moderate burst. 25 shots per stage.",
  },
  // --- secret-stage weapons (8 unlockables) ---
  starfang: {
    id: "starfang", name: "Starfang", role: "fast", rarity: "secret",
    damage: 20, cooldown: 0.28, range: 360, knockback: 100, durability: 120,
    energyCost: 1, signature: "quickCrescent", passive: "critOnFullCombo",
    unlockSource: "secretStage19", price: 0,
    type: "projectile", clipSize: 6, reserveAmmo: 24, reloadTime: 1.4,
    maxAmmo: 30, fireRate: 3.57,
    hitbox: [10, 10, 0, 0],
    sprite: [7, 0], animFrames: 4, silhouette: "☄", color: "#fff6c9",
    description: "Ranged · Secret · Quick crescent bolts. Crits at full combo; durability drains per hit (120 max). Build combo to 100 for guaranteed crits. 30 shots per stage.",
    weakness: "Limited durability; breaks after 120 hits unless repaired.",
  },
  sunhammer: {
    id: "sunhammer", name: "Sunhammer", role: "area", rarity: "secret",
    damage: 44, cooldown: 1.10, range: 340, knockback: 240, durability: Infinity,
    energyCost: 3, signature: "shockwaveSlam", passive: "none",
    unlockSource: "secretStage20", price: 0,
    type: "explosive", clipSize: 3, reserveAmmo: 12, reloadTime: 2.2,
    maxAmmo: 15, fireRate: 0.91,
    hitbox: [16, 16, 0, 0],
    sprite: [8, 0], animFrames: 2, silhouette: "☀", color: "#ff9f45",
    description: "Ranged · Area · Secret · Heavy bolt that bursts into a shockwave on impact. Shockwave hits all grounded enemies in radius. High energy cost (3/shot). 15 shots per stage.",
    weakness: "Slow projectile; high energy cost per shot.",
  },
  thornbow: {
    id: "thornbow", name: "Thornbow", role: "ranged", rarity: "secret",
    damage: 22, cooldown: 0.55, range: 400, knockback: 80, durability: Infinity,
    energyCost: 1, signature: "bleedOverTime", passive: "none",
    unlockSource: "secretStage21", price: 0,
    type: "projectile", clipSize: 8, reserveAmmo: 32, reloadTime: 1.6,
    maxAmmo: 40, fireRate: 1.82,
    hitbox: [10, 10, 0, 0],
    sprite: [9, 0], animFrames: 3, silhouette: "🏹", color: "#7af6c8",
    description: "Ranged · Secret · Rapid piercing thorn bolt that inflicts bleed. Bleed deals 8 DPS for 4s. 40 shots per stage. Weak vs shields.",
    weakness: "Bleed damage delayed; weak against shielded foes.",
  },
  frostbell: {
    id: "frostbell", name: "Frostbell", role: "area", rarity: "secret",
    damage: 40, cooldown: 0.95, range: 220, knockback: 200, durability: Infinity,
    energyCost: 3, signature: "freezeBurst", passive: "none",
    unlockSource: "secretStage22", price: 0,
    type: "explosive", clipSize: 3, reserveAmmo: 12, reloadTime: 2.2,
    maxAmmo: 15, fireRate: 1.05,
    hitbox: [18, 18, 0, 0],
    sprite: [0, 1], animFrames: 2, silhouette: "❄", color: "#4be3ff",
    description: "Ranged · Area · Secret · Heavy frost orb that bursts and freezes nearby enemies (2s). Freeze doesn't damage, only immobilizes. 15 shots per stage.",
    weakness: "Slow projectile; freeze does not damage, only immobilizes.",
  },
  stormfork: {
    id: "stormfork", name: "Stormfork", role: "ranged", rarity: "secret",
    damage: 18, cooldown: 0.45, range: 360, knockback: 60, durability: Infinity,
    energyCost: 1, signature: "chainLightning", passive: "none",
    unlockSource: "secretStage23", price: 0,
    type: "beam", clipSize: 7, reserveAmmo: 28, reloadTime: 1.4,
    maxAmmo: 35, fireRate: 2.22,
    hitbox: [12, 12, 0, 0],
    sprite: [1, 1], animFrames: 4, silhouette: "⚡", color: "#a78bfa",
    description: "Ranged · Secret · Fast forked bolt that chains to nearby enemies (max 3). Chain damage falls off per target (60%). 35 shots per stage.",
    weakness: "Chain damage falls off per target; low single-shot damage.",
  },
  duskblade: {
    id: "duskblade", name: "Duskblade", role: "ranged", rarity: "secret",
    damage: 28, cooldown: 0.45, range: 380, knockback: 140, durability: 100,
    energyCost: 2, signature: "voidMarkExecute", passive: "none",
    unlockSource: "secretStage24", price: 0,
    type: "projectile", clipSize: 4, reserveAmmo: 16, reloadTime: 1.8,
    maxAmmo: 20, fireRate: 2.22,
    hitbox: [10, 10, 0, 0],
    sprite: [2, 1], animFrames: 3, silhouette: "🌙", color: "#c084fc",
    description: "Ranged · Secret · Long violet bolt that marks enemies; executing a marked target deals 2× damage. Durability drains fast (100 max). 20 shots per stage.",
    weakness: "Durability drains fast; energy cost per shot.",
  },
  sunlance: {
    id: "sunlance", name: "Sunlance", role: "heavy", rarity: "secret",
    damage: 64, cooldown: 1.20, range: 440, knockback: 300, durability: 80,
    energyCost: 5, signature: "chargeShot", passive: "armorPierce",
    unlockSource: "secretStage25", price: 0,
    type: "projectile", clipSize: 2, reserveAmmo: 8, reloadTime: 3.0,
    maxAmmo: 10, fireRate: 0.83,
    hitbox: [36, 8, 0, 0],
    sprite: [3, 1], animFrames: 3, silhouette: "☀", color: "#ffd166",
    description: "Ranged · Heavy · Secret · Charged lance that pierces reinforced targets. Hold fire to charge (drains 5 energy/s). 10 shots per stage.",
    weakness: "Long windup; drains energy while charging.",
  },
  astralcore: {
    id: "astralcore", name: "Astral Core", role: "balanced", rarity: "secret",
    damage: 34, cooldown: 0.48, range: 300, knockback: 100, durability: Infinity,
    energyCost: 2, signature: "orbitingBlades", passive: "damageAura",
    unlockSource: "secretStage26", price: 0,
    type: "beam", clipSize: 5, reserveAmmo: 20, reloadTime: 1.8,
    maxAmmo: 25, fireRate: 2.08,
    hitbox: [16, 16, 0, 0],
    sprite: [4, 1], animFrames: 6, silhouette: "✦", color: "#fff6c9",
    description: "Ranged · Balanced · Secret · Steady star bolt with orbiting blades that damage nearby foes. Blades hurt player on contact (self-risk). 25 shots per stage.",
    weakness: "Orbiting blades hurt the player if they touch them (self-risk).",
  },
  // --- Void weapons (26): earned from SS+/VOID Void Mode story ranks, usable everywhere once owned ---
  oblivion: {
    id: "oblivion", name: "Oblivion", role: "ranged", rarity: "void",
    damage: 38, cooldown: 0.42, range: 440, knockback: 120, durability: Infinity,
    energyCost: 0, signature: "voidPierce", passive: "none",
    unlockSource: "voidStage1SS", unlockStage: 1, unlockTier: "ss", price: 0,
    type: "projectile", clipSize: 8, reserveAmmo: 32, reloadTime: 1.6,
    maxAmmo: 40, fireRate: 2.38,
    hitbox: [16, 10, 0, 0],
    silhouette: "◈", color: "#a855f7",
    description: "Void Rifle · Bullets pierce through every enemy in a line. High damage, steady fire. Unlock: SS rank on Void Stage 1.",
    weakness: "Straight shots only; aim matters.",
  },
  extinction: {
    id: "extinction", name: "Extinction", role: "heavy", rarity: "void",
    damage: 92, cooldown: 1.25, range: 460, knockback: 300, durability: Infinity,
    energyCost: 0, signature: "defenseIgnore", passive: "defenseIgnore",
    unlockSource: "voidStage2SS", unlockStage: 2, unlockTier: "ss", price: 0,
    type: "projectile", clipSize: 3, reserveAmmo: 12, reloadTime: 2.4,
    maxAmmo: 15, fireRate: 0.8,
    hitbox: [26, 10, 0, 0],
    silhouette: "✕", color: "#ff3d8b",
    description: "Execution Rifle · Devastating single shots that ignore 60% of enemy defence and shields. Unlock: SS rank on Void Stage 2.",
    weakness: "Slow fire; misses hurt.",
  },
  annihilator: {
    id: "annihilator", name: "Annihilator", role: "area", rarity: "void",
    damage: 15, cooldown: 0.95, range: 300, knockback: 180, durability: Infinity,
    energyCost: 0, signature: "pelletExplosions", passive: "none",
    unlockSource: "voidStage3SS", unlockStage: 3, unlockTier: "ss", price: 0,
    type: "explosive", clipSize: 5, reserveAmmo: 20, reloadTime: 2.0,
    maxAmmo: 25, fireRate: 1.05,
    hitbox: [12, 12, 0, 0],
    silhouette: "✺", color: "#ff9f45",
    description: "Plasma Shotgun · Fires 5 explosive pellets per shot; each detonates on impact. Point-blank devastation. Unlock: SS rank on Void Stage 3.",
    weakness: "Short range; pellets spread wide.",
  },
  cataclysm: {
    id: "cataclysm", name: "Cataclysm", role: "fast", rarity: "void",
    damage: 13, cooldown: 0.13, range: 420, knockback: 60, durability: Infinity,
    energyCost: 0, signature: "ricochet", passive: "none",
    unlockSource: "voidStage4SS", unlockStage: 4, unlockTier: "ss", price: 0,
    type: "projectile", clipSize: 12, reserveAmmo: 48, reloadTime: 1.8,
    maxAmmo: 60, fireRate: 7.69,
    hitbox: [12, 8, 0, 0],
    silhouette: "↯", color: "#ffd166",
    description: "Heavy Blaster · Extremely rapid rounds that ricochet between nearby enemies (up to 4 bounces). Unlock: SS rank on Void Stage 4.",
    weakness: "Low per-shot damage; needs groups to shine.",
  },
  singularity: {
    id: "singularity", name: "Singularity", role: "area", rarity: "void",
    damage: 44, cooldown: 1.1, range: 320, knockback: 100, durability: Infinity,
    energyCost: 0, signature: "gravityPull", passive: "none",
    unlockSource: "voidStage5SS", unlockStage: 5, unlockTier: "ss", price: 0,
    type: "explosive", clipSize: 4, reserveAmmo: 16, reloadTime: 2.2,
    maxAmmo: 20, fireRate: 0.91,
    hitbox: [18, 18, 0, 0],
    silhouette: "◎", color: "#7c3aed",
    description: "Gravity Cannon · The orb pulls nearby enemies together, then collapses in a heavy explosion. Bosses are too heavy to pull. Unlock: SS rank on Void Stage 5.",
    weakness: "Slow orb; enemies can walk out of the pull.",
  },
  paradox: {
    id: "paradox", name: "Paradox", role: "ranged", rarity: "void",
    damage: 21, cooldown: 0.4, range: 400, knockback: 70, durability: Infinity,
    energyCost: 0, signature: "chainLightning", passive: "none",
    unlockSource: "voidStage6SS", unlockStage: 6, unlockTier: "ss", price: 0,
    type: "beam", clipSize: 8, reserveAmmo: 32, reloadTime: 1.6,
    maxAmmo: 40, fireRate: 2.5,
    hitbox: [14, 10, 0, 0],
    silhouette: "⚡", color: "#4be3ff",
    description: "Arc Blaster · Electrical rounds chain lightning to up to 5 more enemies at 70% damage. Unlock: SS rank on Void Stage 6.",
    weakness: "Weak alone; chains need crowds.",
  },
  apocalypse: {
    id: "apocalypse", name: "Apocalypse", role: "area", rarity: "void",
    damage: 40, cooldown: 1.05, range: 340, knockback: 200, durability: Infinity,
    energyCost: 0, signature: "lingeringField", passive: "none",
    unlockSource: "voidStage7SS", unlockStage: 7, unlockTier: "ss", price: 0,
    type: "explosive", clipSize: 4, reserveAmmo: 16, reloadTime: 2.2,
    maxAmmo: 20, fireRate: 0.95,
    hitbox: [18, 18, 0, 0],
    silhouette: "☄", color: "#c084fc",
    description: "Rift Launcher · Explosive shells burst and leave a damaging rift field burning for 2.5s. Unlock: SS rank on Void Stage 7.",
    weakness: "Arced shells are slow to arrive.",
  },
  devourer: {
    id: "devourer", name: "Devourer", role: "heavy", rarity: "void",
    damage: 10, cooldown: 0.1, range: 460, knockback: 40, durability: Infinity,
    energyCost: 0, signature: "energyRamp", passive: "none",
    unlockSource: "voidStage8SS", unlockStage: 8, unlockTier: "ss", price: 0,
    type: "beam", clipSize: 30, reserveAmmo: 210, reloadTime: 2.6,
    maxAmmo: 240, fireRate: 10,
    hitbox: [40, 10, 0, 0],
    silhouette: "═", color: "#a855f7",
    description: "Energy Cannon · HOLD FIRE for a continuous beam. Damage ramps up +12% per hit on the same enemy (up to +120%). Unlock: SS rank on Void Stage 8.",
    weakness: "Ramp resets when you switch targets.",
  },
  requiem: {
    id: "requiem", name: "Requiem", role: "ranged", rarity: "void",
    damage: 27, cooldown: 0.55, range: 420, knockback: 90, durability: Infinity,
    energyCost: 0, signature: "dualHoming", passive: "none",
    unlockSource: "voidStage9SS", unlockStage: 9, unlockTier: "ss", price: 0,
    type: "guided", clipSize: 6, reserveAmmo: 24, reloadTime: 1.8,
    maxAmmo: 30, fireRate: 1.82,
    hitbox: [14, 8, 0, 0],
    silhouette: "❖", color: "#e9d5ff",
    description: "Phantom Pistols · Fires two homing bolts at once that curve into nearby enemies. Unlock: SS rank on Void Stage 9.",
    weakness: "Homing turns are limited at close range.",
  },
  voidbreaker: {
    id: "voidbreaker", name: "Voidbreaker", role: "heavy", rarity: "void",
    damage: 78, cooldown: 1.35, range: 480, knockback: 260, durability: Infinity,
    energyCost: 0, signature: "voidbreakerPierce", passive: "none",
    unlockSource: "voidStage10SS", unlockStage: 10, unlockTier: "ss", price: 0,
    type: "explosive", clipSize: 3, reserveAmmo: 9, reloadTime: 2.8,
    maxAmmo: 12, fireRate: 0.74,
    hitbox: [44, 44, 0, 0],
    silhouette: "⬢", color: "#f0abfc",
    description: "Reality Destroyer · An enormous orb that pierces every enemy it touches, exploding as it passes. Unlock: SS rank on Void Stage 10.",
    weakness: "Very slow fire; huge target is easy to dodge... for them.",
  },
  aftershock: {
    id: "aftershock", name: "Aftershock", role: "area", rarity: "void",
    damage: 30, cooldown: 0.5, range: 400, knockback: 150, durability: Infinity,
    energyCost: 0, signature: "shockwaveOnHit", passive: "none",
    unlockSource: "voidStage1VOID", unlockStage: 1, unlockTier: "void", price: 0,
    type: "projectile", clipSize: 7, reserveAmmo: 28, reloadTime: 1.8,
    maxAmmo: 35, fireRate: 2,
    hitbox: [14, 10, 0, 0],
    silhouette: "≋", color: "#fb923c",
    description: "Shockwave Rifle · Every hit releases a shockwave dealing 50% damage to nearby enemies. Unlock: VOID rank (100) on Void Stage 1.",
    weakness: "Shockwave is wasted on lone targets.",
  },
  hellfire: {
    id: "hellfire", name: "Hellfire", role: "area", rarity: "void",
    damage: 30, cooldown: 0.8, range: 300, knockback: 140, durability: Infinity,
    energyCost: 0, signature: "infernoBurn", passive: "none",
    unlockSource: "voidStage2VOID", unlockStage: 2, unlockTier: "void", price: 0,
    type: "explosive", clipSize: 5, reserveAmmo: 20, reloadTime: 2.0,
    maxAmmo: 25, fireRate: 1.25,
    hitbox: [16, 16, 0, 0],
    silhouette: "♨", color: "#ff6b35",
    description: "Inferno Cannon · Fireballs explode and burn enemies for 12 DPS over 3s. Unlock: VOID rank (100) on Void Stage 2.",
    weakness: "Burn falls off against shields.",
  },
  frostbite: {
    id: "frostbite", name: "Frostbite", role: "area", rarity: "void",
    damage: 24, cooldown: 0.7, range: 340, knockback: 80, durability: Infinity,
    energyCost: 0, signature: "freezeBurst", passive: "none",
    unlockSource: "voidStage3VOID", unlockStage: 3, unlockTier: "void", price: 0,
    type: "explosive", clipSize: 6, reserveAmmo: 24, reloadTime: 1.8,
    maxAmmo: 30, fireRate: 1.43,
    hitbox: [16, 16, 0, 0],
    silhouette: "❄", color: "#67e8f9",
    description: "Cryo Blaster · Orbs burst and freeze enemies solid; frozen targets take +25% damage. Unlock: VOID rank (100) on Void Stage 3.",
    weakness: "Freeze is brief on bosses (half duration).",
  },
  thunderclap: {
    id: "thunderclap", name: "Thunderclap", role: "fast", rarity: "void",
    damage: 14, cooldown: 0.16, range: 420, knockback: 60, durability: Infinity,
    energyCost: 0, signature: "thunderArc", passive: "none",
    unlockSource: "voidStage4VOID", unlockStage: 4, unlockTier: "void", price: 0,
    type: "beam", clipSize: 10, reserveAmmo: 40, reloadTime: 1.6,
    maxAmmo: 50, fireRate: 6.25,
    hitbox: [14, 8, 0, 0],
    silhouette: "ϟ", color: "#93c5fd",
    description: "Storm Rifle · Rapid lightning rounds arc bonus damage to enemies clustered around the hit. Unlock: VOID rank (100) on Void Stage 4.",
    weakness: "Arcs need nearby targets.",
  },
  bloodmoon: {
    id: "bloodmoon", name: "Bloodmoon", role: "ranged", rarity: "void",
    damage: 26, cooldown: 0.38, range: 400, knockback: 100, durability: Infinity,
    energyCost: 0, signature: "bloodReaper", passive: "lifestealOnKill",
    unlockSource: "voidStage5VOID", unlockStage: 5, unlockTier: "void", price: 0,
    type: "projectile", clipSize: 8, reserveAmmo: 32, reloadTime: 1.6,
    maxAmmo: 40, fireRate: 2.63,
    hitbox: [14, 10, 0, 0],
    silhouette: "☾", color: "#ef4444",
    description: "Blood Reaper · Every kill restores a small amount of health. Unlock: VOID rank (100) on Void Stage 5.",
    weakness: "Healing only triggers on kills.",
  },
  deathstar: {
    id: "deathstar", name: "Deathstar", role: "heavy", rarity: "void",
    damage: 34, cooldown: 0.9, range: 440, knockback: 80, durability: Infinity,
    energyCost: 0, signature: "deathMark", passive: "none",
    unlockSource: "voidStage6VOID", unlockStage: 6, unlockTier: "void", price: 0,
    type: "projectile", clipSize: 5, reserveAmmo: 20, reloadTime: 2.0,
    maxAmmo: 25, fireRate: 1.11,
    hitbox: [14, 10, 0, 0],
    silhouette: "✦", color: "#fbbf24",
    description: "Orbital Cannon · Shots mark an enemy; 0.7s later an orbital strike hits that spot for heavy damage. Unlock: VOID rank (100) on Void Stage 6.",
    weakness: "Strike is delayed; targets can move away... or die first.",
  },
  ragnarok: {
    id: "ragnarok", name: "Ragnarok", role: "area", rarity: "void",
    damage: 36, cooldown: 1.0, range: 340, knockback: 180, durability: Infinity,
    energyCost: 0, signature: "meteorStorm", passive: "none",
    unlockSource: "voidStage7VOID", unlockStage: 7, unlockTier: "void", price: 0,
    type: "explosive", clipSize: 4, reserveAmmo: 16, reloadTime: 2.2,
    maxAmmo: 20, fireRate: 1,
    hitbox: [18, 18, 0, 0],
    silhouette: "☄", color: "#f97316",
    description: "Meteor Launcher · Impacts trigger the main blast plus three delayed secondary explosions around it. Unlock: VOID rank (100) on Void Stage 7.",
    weakness: "Slow shells; secondaries are delayed.",
  },
  phantom: {
    id: "phantom", name: "Phantom", role: "ranged", rarity: "void",
    damage: 28, cooldown: 0.45, range: 500, knockback: 70, durability: Infinity,
    energyCost: 0, signature: "phasePierce", passive: "none",
    unlockSource: "voidStage8VOID", unlockStage: 8, unlockTier: "void", price: 0,
    type: "projectile", clipSize: 7, reserveAmmo: 28, reloadTime: 1.7,
    maxAmmo: 35, fireRate: 2.22,
    hitbox: [16, 8, 0, 0],
    silhouette: "👻", color: "#c4b5fd",
    description: "Spectral Rifle · Shots pass through walls and every enemy in their path. Unlock: VOID rank (100) on Void Stage 8.",
    weakness: "No homing; still needs a clear line.",
  },
  nemesis: {
    id: "nemesis", name: "Nemesis", role: "ranged", rarity: "void",
    damage: 35, cooldown: 0.7, range: 460, knockback: 110, durability: Infinity,
    energyCost: 0, signature: "homing", passive: "none",
    unlockSource: "voidStage9VOID", unlockStage: 9, unlockTier: "void", price: 0,
    type: "guided", clipSize: 5, reserveAmmo: 20, reloadTime: 2.0,
    maxAmmo: 25, fireRate: 1.43,
    hitbox: [16, 10, 0, 0],
    silhouette: "➳", color: "#f472b6",
    description: "Hunter Launcher · Heavy tracking missiles that relentlessly hunt the nearest enemy. Unlock: VOID rank (100) on Void Stage 9.",
    weakness: "Missiles can be dodged by sharp turns.",
  },
  warbringer: {
    id: "warbringer", name: "Warbringer", role: "heavy", rarity: "void",
    damage: 105, cooldown: 1.45, range: 320, knockback: 320, durability: Infinity,
    energyCost: 0, signature: "siegeShell", passive: "none",
    unlockSource: "voidStage10VOID", unlockStage: 10, unlockTier: "void", price: 0,
    type: "explosive", clipSize: 3, reserveAmmo: 9, reloadTime: 2.8,
    maxAmmo: 12, fireRate: 0.69,
    hitbox: [30, 30, 0, 0],
    silhouette: "⬟", color: "#facc15",
    description: "Siege Cannon · Slow, enormous explosive shells with devastating impact. Unlock: VOID rank (100) on Void Stage 10.",
    weakness: "Extremely slow projectile and fire rate.",
  },
  nightfall: {
    id: "nightfall", name: "Nightfall", role: "fast", rarity: "void",
    damage: 14, cooldown: 0.5, range: 420, knockback: 70, durability: Infinity,
    energyCost: 0, signature: "bladeSpread", passive: "none",
    unlockSource: "voidStage3SSR", unlockStage: 3, unlockTier: "ssRifts", price: 0,
    type: "projectile", clipSize: 7, reserveAmmo: 28, reloadTime: 1.7,
    maxAmmo: 35, fireRate: 2,
    hitbox: [18, 6, 0, 0],
    silhouette: "✦", color: "#818cf8",
    description: "Shadow Blades · Launches 4 fast piercing blades in a spread. Unlock: SS rank + all 3 Rifts on Void Stage 3.",
    weakness: "Spread wastes blades on single targets.",
  },
  pulsesmg: {
    id: "pulsesmg", name: "Overdrive", role: "fast", rarity: "void",
    damage: 11, cooldown: 0.09, range: 400, knockback: 40, durability: Infinity,
    energyCost: 0, signature: "sustainedFire", passive: "none",
    unlockSource: "voidStage5SSR", unlockStage: 5, unlockTier: "ssRifts", price: 0,
    type: "projectile", clipSize: 15, reserveAmmo: 75, reloadTime: 2.0,
    maxAmmo: 90, fireRate: 11.1,
    hitbox: [12, 8, 0, 0],
    silhouette: "≫", color: "#38bdf8",
    description: "Pulse SMG · Rapid energy rounds; damage climbs up to +72% while you keep firing. Unlock: SS rank + all 3 Rifts on Void Stage 5.",
    weakness: "Damage drops off the moment you stop.",
  },
  titan: {
    id: "titan", name: "Titan", role: "heavy", rarity: "void",
    damage: 68, cooldown: 0.95, range: 380, knockback: 420, durability: Infinity,
    energyCost: 0, signature: "colossusKnockback", passive: "none",
    unlockSource: "voidStage8SSR", unlockStage: 8, unlockTier: "ssRifts", price: 0,
    type: "projectile", clipSize: 4, reserveAmmo: 16, reloadTime: 2.2,
    maxAmmo: 20, fireRate: 1.05,
    hitbox: [30, 24, 0, 0],
    silhouette: "⬣", color: "#a8a29e",
    description: "Colossus Hammer · Massive energy blocks that send enemies flying backwards. Unlock: SS rank + all 3 Rifts on Void Stage 8.",
    weakness: "Bosses are too heavy to be knocked back.",
  },
  leviathan: {
    id: "leviathan", name: "Leviathan", role: "area", rarity: "void",
    damage: 32, cooldown: 0.85, range: 360, knockback: 160, durability: Infinity,
    energyCost: 0, signature: "tidalWave", passive: "none",
    unlockSource: "voidStage6SSR", unlockStage: 6, unlockTier: "ssRifts", price: 0,
    type: "projectile", clipSize: 5, reserveAmmo: 20, reloadTime: 2.0,
    maxAmmo: 25, fireRate: 1.18,
    hitbox: [26, 52, 0, 0],
    silhouette: "≈", color: "#22d3ee",
    description: "Tidal Cannon · Releases a wide energy wave that floods everything in its path. Unlock: SS rank + all 3 Rifts on Void Stage 6.",
    weakness: "Wave is slow; single targets take the same hit as crowds.",
  },
  soulrender: {
    id: "soulrender", name: "Soulrender", role: "ranged", rarity: "void",
    damage: 29, cooldown: 0.6, range: 380, knockback: 120, durability: Infinity,
    energyCost: 0, signature: "boomerangReturn", passive: "none",
    unlockSource: "voidStage9SSR", unlockStage: 9, unlockTier: "ssRifts", price: 0,
    type: "boomerang", clipSize: 5, reserveAmmo: 20, reloadTime: 1.8,
    maxAmmo: 25, fireRate: 1.67,
    hitbox: [20, 20, 0, 0],
    silhouette: "☽", color: "#c084fc",
    description: "Rift Scythe · Crescent projectiles slice forward, then return for a second pass. Catches refund 1 ammo. Unlock: SS rank + all 3 Rifts on Void Stage 9.",
    weakness: "Return trip needs open space.",
  },
  omega: {
    id: "omega", name: "Omega", role: "heavy", rarity: "void",
    damage: 46, cooldown: 1.15, range: 500, knockback: 200, durability: Infinity,
    energyCost: 0, signature: "omegaBeam", passive: "none",
    unlockSource: "voidStage10SSR", unlockStage: 10, unlockTier: "ssRifts", price: 0,
    type: "beam", clipSize: 4, reserveAmmo: 12, reloadTime: 2.6,
    maxAmmo: 16, fireRate: 0.87,
    hitbox: [56, 14, 0, 0],
    silhouette: "Ω", color: "#e879f9",
    description: "Annihilation Beam · HOLD fire to charge, release to unleash a devastating piercing beam (charged shots hit far harder). Unlock: SS rank + all 3 Rifts on Void Stage 10.",
    weakness: "Charging leaves you vulnerable; tap shots are weak.",
  },
};

/** Void weapon rewards: 26 weapons across Void stages 1-10.
 *  ss      → best Void rank on the stage is SS or VOID.
 *  void    → best Void rank on the stage is VOID (100).
 *  ssRifts → SS-or-better Void rank AND all 3 of the stage's Rifts collected. */
export const VOID_WEAPON_REWARDS = [
  { id: "oblivion", stage: 1, tier: "ss" },
  { id: "extinction", stage: 2, tier: "ss" },
  { id: "annihilator", stage: 3, tier: "ss" },
  { id: "cataclysm", stage: 4, tier: "ss" },
  { id: "singularity", stage: 5, tier: "ss" },
  { id: "paradox", stage: 6, tier: "ss" },
  { id: "apocalypse", stage: 7, tier: "ss" },
  { id: "devourer", stage: 8, tier: "ss" },
  { id: "requiem", stage: 9, tier: "ss" },
  { id: "voidbreaker", stage: 10, tier: "ss" },
  { id: "aftershock", stage: 1, tier: "void" },
  { id: "hellfire", stage: 2, tier: "void" },
  { id: "frostbite", stage: 3, tier: "void" },
  { id: "thunderclap", stage: 4, tier: "void" },
  { id: "bloodmoon", stage: 5, tier: "void" },
  { id: "deathstar", stage: 6, tier: "void" },
  { id: "ragnarok", stage: 7, tier: "void" },
  { id: "phantom", stage: 8, tier: "void" },
  { id: "nemesis", stage: 9, tier: "void" },
  { id: "warbringer", stage: 10, tier: "void" },
  { id: "nightfall", stage: 3, tier: "ssRifts" },
  { id: "pulsesmg", stage: 5, tier: "ssRifts" },
  { id: "leviathan", stage: 6, tier: "ssRifts" },
  { id: "titan", stage: 8, tier: "ssRifts" },
  { id: "soulrender", stage: 9, tier: "ssRifts" },
  { id: "omega", stage: 10, tier: "ssRifts" },
];
export const VOID_WEAPONS = VOID_WEAPON_REWARDS.map((r) => r.id);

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
    telegraphMs: 0, accent: "#4be3ff",
    description: "Fast patrol bot; reverses at walls and ledges.",
  },
  shielded: {
    id: "shielded", name: "Phase Guard", role: "shielded",
    baseHp: 150, speed: 58, contactDamage: 80, contactMult: 1.25,
    shieldHp: 90, telegraphMs: 400, accent: "#7af6c8",
    description: "Cycles vulnerable/invulnerable every 1.7s; flashes before vulnerable phase.",
  },
  flyer: {
    id: "flyer", name: "Drifter", role: "flyer",
    baseHp: 125, speed: 68, contactDamage: 72, contactMult: 1.0,
    telegraphMs: 0, accent: "#a78bfa",
    description: "Floats; no ground check, patrols upper routes.",
  },
  tank: {
    id: "tank", name: "Bulwark", role: "tank",
    baseHp: 240, speed: 42, contactDamage: 120, contactMult: 2.0,
    telegraphMs: 0, accent: "#ffd166",
    description: "Heavy tank; double contact damage, slow.",
  },
  ranged: {
    id: "ranged", name: "Marksman", role: "ranged",
    baseHp: 150, speed: 50, contactDamage: 85, contactMult: 1.25,
    projectileDamage: 35, projectileSpeed: 300, fireInterval: 1.7,
    telegraphMs: 400, accent: "#ff3d8b",
    description: "Fires aimed bolts; 400ms windup flash before each shot.",
  },
  support: {
    id: "support", name: "Medic", role: "support/healer",
    baseHp: 100, speed: 50, contactDamage: 60, contactMult: 1.0,
    healAmount: 40, healInterval: 3.0,
    telegraphMs: 500, accent: "#7af6c8",
    description: "Heals nearby allies; glow telegraph before healing pulse.",
  },
  explosive: {
    id: "explosive", name: "Suicide Bomber", role: "suicide/explosive",
    baseHp: 60, speed: 70, contactDamage: 100, contactMult: 1.5,
    explodeDamage: 80, explodeRadius: 40,
    telegraphMs: 600, accent: "#ff5a6e",
    description: "Charges player then explodes; loud beep 600ms before detonation.",
  },
  summoner: {
    id: "summoner", name: "Conduit", role: "summoner",
    baseHp: 130, speed: 45, contactDamage: 72, contactMult: 1.0,
    summonInterval: 5.0, summonMax: 2,
    telegraphMs: 700, accent: "#c084fc",
    description: "Summons small minions; rune telegraph before each summon.",
  },
  sniper: {
    id: "sniper", name: "Longbow", role: "sniper",
    baseHp: 90, speed: 40, contactDamage: 60, contactMult: 1.0,
    projectileDamage: 55, projectileSpeed: 420, fireInterval: 2.5,
    telegraphMs: 700, sightRange: 700, accent: "#c084fc",
    description: "Long-range marksman; slow but high-damage aimed shots with extended telegraph.",
  },
  brute: {
    id: "brute", name: "Brute", role: "brute",
    baseHp: 320, speed: 30, contactDamage: 150, contactMult: 2.5,
    telegraphMs: 0, chargeSpeed: 150, chargeTelegraphMs: 500, accent: "#ff5a6e",
    description: "Heavy hulk; slow but devastating contact damage and charging slam.",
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
  AMMO: { name: "Endless Munitions", description: "Infinite ammo for all weapons.", effect: () => {}, reversible: true, disablesRecords: true },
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
  CPD: { name: "???", description: "Classified.", effect: () => {}, reversible: true, disablesRecords: false, hidden: true },
};

// --- Cheat balance table ---
export const CHEAT_BALANCE_CHANGELOG = [
  { area: "cheats", old: "none existed", new: "18 codes in central object", reason: "Ground Rule 6: all cheats in one object with fairness flags." },
];

// ============================================================================
// 13. ARCADE MODE BALANCE
// ============================================================================

/** Arcade mode configuration and progression.
 *  unit: mixed per field. */
export const ARCADE_BALANCE = {
  /** Base lives for arcade run. unit: count; range: 1-5. */
  baseLives: 3,
  /** Lives gained per stage clear. unit: count; range: 0-1. */
  livesPerClear: 0,
  /** Max lives cap. unit: count; range: 3-9. */
  maxLives: 3,
  /** Health restored per stage clear (percent of max). unit: 0-1. */
  healthRestorePerClear: 0.25,
  /** Ammo restored per stage clear (percent of max). unit: 0-1. */
  ammoRestorePerClear: 0.5,
  /** Score per enemy kill. unit: points; range: 10-200. */
  scorePerKill: 100,
  /** Score per stage clear. unit: points; range: 500-5000. */
  scorePerClear: 2000,
  /** Score for no-damage stage clear. unit: points; range: 500-5000. */
  scoreNoDamage: 1500,
  /** Score per second under par time. unit: points/s; range: 10-100. */
  scoreTimeBonus: 50,
  /** Retry gem threshold. unit: score; range: 1000-10000. */
  retryGemThreshold: 3000,
  /** Score multiplier per stage (compounding). unit: multiplier; range: 1.0-1.5. */
  stageScoreMult: 1.05,
  /** Enemy HP multiplier per stage. unit: multiplier; range: 1.0-2.0. */
  stageEnemyHpMult: 1.08,
  /** Enemy damage multiplier per stage. unit: multiplier; range: 1.0-2.0. */
  stageEnemyDmgMult: 1.05,
  /** Enemy speed multiplier per stage. unit: multiplier; range: 1.0-1.5. */
  stageEnemySpeedMult: 1.02,
  /** Boss spawns on stage. unit: stage index; 10 = final. */
  bossStage: 10,
  /** Double jump unlocks at this stage. unit: stage index (1-based). */
  leapUnlockStage: 4,
  /** Weapon pick restriction: must pick 2 different weapons. unit: boolean. */
  requireTwoWeapons: true,
};

/** Arcade mode variants (for future expansion). */
export const ARCADE_MODES = {
  classic: {
    id: "classic", name: "Classic Gauntlet",
    description: "10 stages, 3 lives, no checkpoints. Double jump at stage 4.",
    stages: 10, lives: 3, continues: 0,
    modifiers: {},
    unlock: "default",
  },
  endless: {
    id: "endless", name: "Endless Onslaught",
    description: "Infinite procedural stages. Enemies scale infinitely. High score chase.",
    stages: 999, lives: 3, continues: 0,
    modifiers: { procedural: true, scaling: true },
    unlock: "classicClear",
  },
  daily: {
    id: "daily", name: "Daily Run",
    description: "Same seed for everyone. One attempt per day. Global leaderboard.",
    stages: 15, lives: 3, continues: 0,
    modifiers: { fixedSeed: true, dailySeed: true, noContinues: true },
    unlock: "classicClear",
  },
  bossRush: {
    id: "bossRush", name: "Boss Rush",
    description: "All bosses back-to-back. No regular enemies. Pure skill test.",
    stages: 3, lives: 3, continues: 0,
    modifiers: { bossesOnly: true, bossList: ["voidCore", "eclipseHeart"] },
    unlock: "voidCoreDefeat",
  },
  gauntlet: {
    id: "gauntlet", name: "Resonance Gauntlet",
    description: "Harder classic with elite enemies, faster scaling. SS rank required.",
    stages: 12, lives: 2, continues: 0,
    modifiers: { eliteChance: 0.4, scalingMult: 1.5, noDamageRequiredForSS: true },
    unlock: "S_rank_all_stages",
  },
};

/** Arcade rewards (emblems, titles, cosmetics). */
export const ARCADE_REWARDS = {
  classicClear: { type: "emblem", id: "arcade_classic", name: "Arcade Emblem", code: "ARCADE-01", description: "Cleared Classic Gauntlet." },
  endlessHighScore: { type: "title", id: "endless_survivor", name: "Endless Survivor", thresholds: [50000, 100000, 250000, 500000, 1000000] },
  dailyTop100: { type: "emblem", id: "daily_champion", name: "Daily Champion", code: "DAILY-01", description: "Reached top 100 on a daily run." },
  bossRushClear: { type: "emblem", id: "boss_rush", name: "Boss Rush Emblem", code: "BOSS-01", description: "Defeated all bosses in sequence." },
  gauntletClear: { type: "emblem", id: "gauntlet_master", name: "Gauntlet Master", code: "GAUNT-01", description: "Completed Resonance Gauntlet." },
  perfectRun: { type: "title", id: "flawless", name: "Flawless", description: "Zero damage, zero deaths, under par time on Classic." },
};

// --- Arcade balance changelog ---
export const ARCADE_BALANCE_CHANGELOG = [
  { field: "arcade.baseLives", old: 3, new: 3, reason: "Standard 3-life arcade format." },
  { field: "arcade.modes", old: "single mode", new: "5 modes (classic, endless, daily, bossRush, gauntlet)", reason: "Phase 3D: Arcade overhaul with mode variety." },
];

// ============================================================================
// 13b. EXTRA MODES (Time Trial, Training, Weekly)
// ============================================================================

/** Time Trial / Speedrun mode configuration.
 *  Focused on pure speed with ghost data, split times, and par enforcement.
 *  unit: mixed per field. */
export const TIME_TRIAL_BALANCE = {
  /** Lives for time trial. unit: count; range: 1-3. */
  lives: 1,
  /** Infinite continues but time continues on death. unit: boolean. */
  continuesOnDeath: true,
  /** Time penalty per death. unit: seconds; range: 5-60. */
  deathPenalty: 10,
  /** Show ghost of best run. unit: boolean. */
  showGhost: true,
  /** Ghost data source: "personalBest" | "worldRecord" | "friend". unit: string. */
  ghostSource: "personalBest",
  /** Split points per stage (auto at checkpoints + boss). unit: boolean. */
  autoSplits: true,
  /** Minimum par time to unlock time trial for a stage. unit: multiplier of par. */
  unlockParMult: 1.5,
  /** Score = par time / actual time * 10000 (higher = faster). unit: formula. */
  scoreFormula: "parMs / actualMs * 10000",
  /** Time trial stages available. unit: array of stage IDs. */
  availableStages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
  /** Leaderboard tiers. unit: thresholds in ms. */
  leaderboardTiers: {
    bronze: 1.2,   // 120% of par
    silver: 1.0,   // 100% of par
    gold: 0.85,    // 85% of par
    platinum: 0.7, // 70% of par
    worldRecord: 0.5, // 50% of par
  },
};

/** Training Grounds / Dojo mode configuration.
 *  Practice arena with spawn controls, frame data, and invincibility options.
 *  unit: mixed per field. */
export const TRAINING_BALANCE = {
  /** Infinite health. unit: boolean. */
  infiniteHealth: true,
  /** Infinite energy. unit: boolean. */
  infiniteEnergy: true,
  /** Infinite ammo. unit: boolean. */
  infiniteAmmo: true,
  /** No cooldowns. unit: boolean. */
  noCooldowns: false,
  /** Show hitboxes/hurtboxes. unit: boolean. */
  showHitboxes: true,
  /** Show frame data overlay. unit: boolean. */
  showFrameData: true,
  /** Enemy spawn controls. unit: object. */
  spawnControls: {
    /** Max simultaneous enemies. unit: count; range: 1-20. */
    maxEnemies: 10,
    /** Available enemy types. unit: array of variant IDs. */
    availableTypes: ["rusher", "shielded", "flyer", "tank", "ranged", "support", "explosive", "summoner"],
    /** Available affixes. unit: array of affix IDs. */
    availableAffixes: ["armored", "regenerating", "explosive", "shielded", "swift", "berserk"],
    /** Spawn positions. unit: array of {x, y}. */
    spawnPoints: [
      { x: 10, y: 10 }, { x: 20, y: 10 }, { x: 30, y: 10 },
      { x: 10, y: 5 }, { x: 20, y: 5 }, { x: 30, y: 5 },
    ],
  },
  /** Boss practice. unit: object. */
  bossPractice: {
    /** Available bosses. unit: array of boss IDs. */
    availableBosses: ["voidCore", "eclipseHeart"],
    /** Phase select. unit: boolean. */
    phaseSelect: true,
    /** Attack select. unit: boolean. */
    attackSelect: true,
    /** Invincible boss. unit: boolean. */
    invincibleBoss: false,
  },
  /** Dummy settings for combo practice. unit: object. */
  dummy: {
    /** Dummy HP (0 = infinite). unit: HP. */
    hp: 0,
    /** Dummy behavior: "static" | "moving" | "fighting". unit: string. */
    behavior: "static",
    /** Counterattack after N hits. unit: count. */
    counterAfter: 0,
  },
  /** Recording/playback. unit: object. */
  recording: {
    /** Max recording length. unit: seconds. */
    maxLength: 60,
    /** Auto-save best combo. unit: boolean. */
    autoSaveBest: true,
  },
};

/** Weekly Challenge configuration.
 *  Rotating weekly modifier challenge with global leaderboard.
 *  unit: mixed per field. */
export const WEEKLY_CHALLENGE_BALANCE = {
  /** Challenge rotates weekly (Monday reset). unit: boolean. */
  weeklyRotation: true,
  /** Seed derived from ISO week number. unit: boolean. */
  seededFromWeek: true,
  /** Number of stages. unit: count; range: 3-10. */
  stages: 5,
  /** Lives. unit: count; range: 1-3. */
  lives: 2,
  /** Continues. unit: count; range: 0-2. */
  continues: 1,
  /** Modifiers pool (1-3 applied per weekly). unit: array. */
  modifierPool: [
    { id: "lowHealth", name: "Fragile", desc: "Player HP ×0.5", playerHpMult: 0.5 },
    { id: "noDash", name: "Grounded", desc: "Dash disabled", disableDash: true },
    { id: "noAbilities", name: "Baseline", desc: "Abilities disabled", noAbilities: true },
    { id: "lowAmmo", name: "Scarcity", desc: "Ammo ×0.3, no reload", ammoMult: 0.3, disableReload: true },
    { id: "enemySpeed", name: "Haste", desc: "Enemy speed ×1.5", enemySpeedMult: 1.5 },
    { id: "enemyHp", name: "Tanky", desc: "Enemy HP ×2.0", enemyHpMult: 2.0 },
    { id: "eliteOnly", name: "Elite Corps", desc: "All enemies have affix", forcedAffix: true },
    { id: "oneHit", name: "Glass Cannon", desc: "Player dies in 1 hit, damage ×3", playerHpMult: 0.1, playerDmgMult: 3.0 },
    { id: "noHeal", name: "No Mercy", desc: "No health drops", disableHealing: true },
    { id: "reverse", name: "Mirror", desc: "Stages mirrored horizontally", mirrorStage: true },
    { id: "bossOnly", name: "Boss Gauntlet", desc: "Only boss fights", bossesOnly: true },
    { id: "comboRequired", name: "Chain", desc: "Damage scales with combo (min 10)", comboDamageFloor: 10 },
  ],
  /** Score weights for weekly leaderboard. unit: object. */
  scoreWeights: {
    time: 0.3,
    damageTaken: 0.2,
    kills: 0.2,
    combo: 0.15,
    parries: 0.15,
  },
  /** Rewards for weekly placement. unit: object. */
  rewards: {
    participation: { orbs: 50, xp: 100 },
    top100: { orbs: 500, xp: 1000, title: "Weekly Contender" },
    top10: { orbs: 2000, xp: 5000, title: "Weekly Champion", emblem: "weekly_top10" },
    top1: { orbs: 10000, xp: 25000, title: "Weekly Victor", emblem: "weekly_victor", cosmetic: "victor_skin" },
  },
};
// ============================================================================
// 12b. MUTATOR MODE BALANCE
// ============================================================================

/** Mutator Run configuration.
 *  Custom modifier combinations with score multipliers.
 *  unit: mixed per field. */
export const MUTATOR_BALANCE = {
  /** Available mutators. Each adds a score multiplier.
   *  category: "player" | "enemy" | "world" | "misc"
   *  scoreMult: additional multiplier (e.g. 0.25 = +25% score)
   *  unit: mixed per field. */
  mutatorPool: [
    // Player modifiers (make run harder, increase score)
    { id: "lowHealth", name: "FRAGILE", desc: "Player HP ×0.5", category: "player", playerHpMult: 0.5, scoreMult: 0.25 },
    { id: "oneHit", name: "ONE-HIT", desc: "Player dies in 1 hit, damage ×2", category: "player", playerHpMult: 0.1, playerDmgMult: 2.0, scoreMult: 0.75 },
    { id: "noDash", name: "GROUNDED", desc: "Dash disabled", category: "player", disableDash: true, scoreMult: 0.3 },
    { id: "noAbilities", name: "BASELINE", desc: "All abilities disabled", category: "player", noAbilities: true, scoreMult: 0.4 },
    { id: "lowAmmo", name: "SCARCITY", desc: "Ammo ×0.3, no reload", category: "player", ammoMult: 0.3, disableReload: true, scoreMult: 0.25 },
    { id: "weakDamage", name: "WEAKENED", desc: "Player damage ×0.5", category: "player", playerDmgMult: 0.5, scoreMult: 0.2 },
    { id: "noHeal", name: "NO MERCY", desc: "All healing disabled", category: "player", disableHealing: true, scoreMult: 0.3 },

    // Enemy modifiers (make enemies stronger)
    { id: "enemyHp", name: "TANKY ENEMIES", desc: "Enemy HP ×2.0", category: "enemy", enemyHpMult: 2.0, scoreMult: 0.25 },
    { id: "enemySpeed", name: "HASTE", desc: "Enemy speed ×1.5", category: "enemy", enemySpeedMult: 1.5, scoreMult: 0.2 },
    { id: "enemyDmg", name: "HIT HARDER", desc: "Enemy damage ×1.5", category: "enemy", enemyDmgMult: 1.5, scoreMult: 0.25 },
    { id: "eliteOnly", name: "ELITE CORPS", desc: "All enemies have an affix", category: "enemy", forcedAffix: true, scoreMult: 0.35 },
    { id: "moreEnemies", name: "HORDE", desc: "Double enemy spawns", category: "enemy", enemyCountMult: 2.0, scoreMult: 0.3 },

    // World modifiers (change level structure)
    { id: "mirrorStage", name: "MIRROR WORLD", desc: "Stages flipped horizontally", category: "world", mirrorStage: true, scoreMult: 0.15 },
    { id: "bossesOnly", name: "BOSS GAUNTLET", desc: "No regular enemies, only bosses", category: "world", bossesOnly: true, scoreMult: 0.5 },
    { id: "noCheckpoints", name: "NO SAFETY NET", desc: "Checkpoints disabled", category: "world", noCheckpoints: true, scoreMult: 0.3 },

    // Misc modifiers
    { id: "comboRequired", name: "CHAIN MASTER", desc: "Damage scales with combo (min 10)", category: "misc", comboDamageFloor: 10, scoreMult: 0.2 },
    { id: "speedrun", name: "SPEED DEMON", desc: "Timer counts 2× faster", category: "misc", timerMult: 2.0, scoreMult: 0.15 },
    { id: "lowGravity", name: "LOW GRAVITY", desc: "Jump height ×1.5, fall slower", category: "misc", gravityMult: 0.6, scoreMult: 0.1 },
  ],

  /** Score weights for mutator leaderboard. unit: object. */
  scoreWeights: {
    time: 0.3,
    damageTaken: 0.2,
    kills: 0.2,
    combo: 0.15,
    parryDodge: 0.15,
  },

  /** Show ghost replay of best run. unit: boolean. */
  showGhost: true,
};

// --- Extra modes balance changelog ---
export const EXTRA_MODES_BALANCE_CHANGELOG = [
  { mode: "timeTrial", change: "added: ghost system, splits, par enforcement", reason: "Phase 3E: Dedicated speedrun mode." },
  { mode: "training", change: "added: spawn controls, frame data, boss practice", reason: "Phase 3E: Practice/learning mode." },
  { mode: "weekly", change: "added: rotating modifiers, weekly leaderboard", reason: "Phase 3E: Fresh weekly content." },
];

// ============================================================================
// 14. ABILITY UPGRADES (per-rank effects and unlock costs)
// ============================================================================

/** Ability upgrade definitions. Each ability has 2 ranks with specific effects.
 *  unit: mixed per field; cost in orbs. */
export const ABILITY_UPGRADES = {
  leap: { 1: { effect: "extraJumps=1", cost: 0 }, 2: { effect: "extraJumps=2", cost: 100 } },
  phase: { 1: { effect: "dashIframes=0.20", cost: 0 }, 2: { effect: "verticalDash=true", cost: 150 } },
  glide: { 1: { effect: "glideSpeed=54", cost: 0 }, 2: { effect: "horizontalFloat=true, glideSpeed=48", cost: 120 } },
  magnet: { 1: { effect: "radius=128, speed=190", cost: 0 }, 2: { effect: "radius=220, speed=280", cost: 100 } },
  overdrive: { 1: { effect: "damageMult=1.10", cost: 0 }, 2: { effect: "damageMult=1.20", cost: 200 } },
  wallcling: { 1: { effect: "slideSpeed=0.35x", cost: 0 }, 2: { effect: "slideSpeed=0 (stop)", cost: 120 } },
  resonantShield: { 1: { effect: "perfectParryPulse=true", cost: 80 }, 2: { effect: "reflectProjectiles=true", cost: 200 } },
  dashStrike: { 1: { effect: "dashDamage=30, pierce=true", cost: 100 }, 2: { effect: "dashDamage=50, shockwave=true", cost: 250 } },
  energySiphon: { 1: { effect: "stealEnergy=5", cost: 80 }, 2: { effect: "stealEnergy=12, healHP=2", cost: 200 } },
  quickReload: { 1: { effect: "reloadCdMult=0.7", cost: 80 }, 2: { effect: "reloadCdMult=0.5", cost: 180 } },
  perfectParry: { 1: { effect: "perfectWindow+=0.05", cost: 100 }, 2: { effect: "autoParryFatal=true", cost: 300 } },
  airDash: { 1: { effect: "extraAirDashes=1", cost: 120 }, 2: { effect: "extraAirDashes=2", cost: 280 } },
  gravityWell: { 1: { effect: "radius=120, duration=2.0", cost: 150 }, 2: { effect: "radius=180, duration=3.0", cost: 300 } },
  chainPulse: { 1: { effect: "extraChain=1, chainMult=0.6", cost: 120 }, 2: { effect: "extraChain=2, chainMult=0.8", cost: 280 } },
  voidBlink: { 1: { effect: "blinkToMarked=true", cost: 150 }, 2: { effect: "executeOnBlink=true", cost: 300 } },
  pulseWave: { 1: { effect: "radius=80, damage=40", cost: 100 }, 2: { effect: "radius=160, damage=60", cost: 250 } },
  criticalFocus: { 1: { effect: "critChance=0.25 at combo>20", cost: 150 }, 2: { effect: "critChance=0.50 at combo>40", cost: 300 } },
  resonanceBurst: { 1: { effect: "energyCost=50, radius=400", cost: 200 }, 2: { effect: "energyCost=35, radius=500", cost: 400 } },
};

/** Ability unlock sources and base costs (orbs). */
export const ABILITY_UNLOCKS = {
  leap: { source: "secretStage11", cost: 0 },
  phase: { source: "secretStage12", cost: 0 },
  glide: { source: "secretStage13", cost: 0 },
  magnet: { source: "secretStage14", cost: 0 },
  overdrive: { source: "secretStage15", cost: 0 },
  wallcling: { source: "abilityUpgrade", cost: 50 },
  resonantShield: { source: "shop", cost: 150 },
  dashStrike: { source: "shop", cost: 180 },
  energySiphon: { source: "shop", cost: 120 },
  quickReload: { source: "shop", cost: 100 },
  perfectParry: { source: "shop", cost: 200 },
  airDash: { source: "secretStage16", cost: 0 },
  gravityWell: { source: "shop", cost: 250 },
  chainPulse: { source: "shop", cost: 220 },
  voidBlink: { source: "shop", cost: 250 },
  pulseWave: { source: "shop", cost: 180 },
  criticalFocus: { source: "challengeReward", cost: 0 },
  resonanceBurst: { source: "postgameReward", cost: 0 },
};

// ============================================================================
// 13c. ABILITY BALANCE CHANGELOG
// ============================================================================

export const ABILITY_BALANCE_CHANGELOG = [
  { ability: "leap", change: "retuned: rank 2 now triple jump", reason: "More consistent with other movement abilities." },
  { ability: "phase", change: "retuned: dash i-frames for all, vertical dash at rank 2", reason: "Phase dash now a real defensive tool for everyone." },
  { ability: "overdrive", change: "retuned: 10%/20% damage (was 15%/30%)", reason: "Toned down to leave room for other damage abilities." },
  { ability: "resonantShield", change: "new: perfect parry pulse + reflect", reason: "Core defensive ability synergizing with parry system." },
  { ability: "dashStrike", change: "new: dash deals damage + shockwave", reason: "Rewards aggressive dash usage." },
  { ability: "energySiphon", change: "new: melee steals energy/HP", reason: "Supports melee builds and energy-heavy weapons." },
  { ability: "quickReload", change: "new: reload cooldown reduction", reason: "Quality of life for ammo-heavy weapons." },
  { ability: "perfectParry", change: "new: larger window + auto-parry", reason: "High-skill ceiling defensive option." },
  { ability: "airDash", change: "new: extra air dashes", reason: "Pure mobility; enables aerial combat chains." },
  { ability: "gravityWell", change: "new: pulls enemies", reason: "Area control; synergizes with Frostbell." },
  { ability: "chainPulse", change: "new: extra chain targets", reason: "Synergizes with Stormfork and Seeker." },
  { ability: "voidBlink", change: "new: blink to marked target", reason: "Synergizes with Duskblade void marks." },
  { ability: "pulseWave", change: "new: radial wave on perfect parry", reason: "Rewards perfect parry timing; synergizes with Starfang." },
  { ability: "criticalFocus", change: "new: combo-based crit chance", reason: "Rewards high combo maintenance." },
  { ability: "resonanceBurst", change: "new: screen-clear ult", reason: "Ultimate ability for energy-rich builds." },
];

// ============================================================================
// 15. DIALOGUE KEYS (placeholder structure; full lines in dialogue.js)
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
// 16. STAGE DEFINITIONS (par times, unlock conditions)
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

// ============================================================================
// 17. VISUAL QUALITY PRESETS
// ============================================================================

/** Quality presets for particles, parallax, filters. Adjusted in Settings.
 *  unit: mixed per field. */
export const QUALITY_PRESETS = {
  low: {
    name: "Low",
    particleMult: 0.3,
    trailMult: 0.2,
    enableRings: false,
    enableGlow: false,
    enableDistortion: false,
    enableMusic: true,
    maxParticles: 64,
    parallaxLayers: 2,
    enableScanlines: false,
    enableVignette: false,
    description: "Maximum performance. Minimal effects.",
  },
  medium: {
    name: "Medium",
    particleMult: 0.7,
    trailMult: 0.5,
    enableRings: true,
    enableGlow: true,
    enableDistortion: false,
    enableMusic: true,
    maxParticles: 192,
    parallaxLayers: 3,
    enableScanlines: true,
    enableVignette: true,
    description: "Balanced visuals and performance.",
  },
  high: {
    name: "High",
    particleMult: 1.0,
    trailMult: 1.0,
    enableRings: true,
    enableGlow: true,
    enableDistortion: true,
    enableMusic: true,
    maxParticles: 512,
    parallaxLayers: 5,
    enableScanlines: true,
    enableVignette: true,
    description: "Full visual fidelity. Best on desktop.",
  },
};

/** Default quality preset. */
export const DEFAULT_QUALITY = "medium";

// --- Quality changelog ---
export const QUALITY_CHANGELOG = [
  { field: "quality.presets", old: "none", new: "low/medium/high with particle/parallax/filter scaling", reason: "Phase 5C: Quality presets for performance scaling." },
];

// ============================================================================
// 18. WORLD THEMES & BACKGROUND LAYERS (Phase 5A)
// ============================================================================

/** World theme definitions with parallax layer configs.
 *  Each theme has 3-5 parallax layers for depth.
 *  unit: mixed per field. */
export const WORLD_THEMES = {
  orbital: {
    name: "Ruined Orbital Station",
    palette: "blue",
    layers: [
      { type: "color", color: "#0a0e1a", speed: 0, z: -100 },
      { type: "stars", density: 0.002, color: "#ffffff", speed: 0.01, size: 1, twinkle: true, z: -90 },
      { type: "nebula", color: "#1a2a4a", speed: 0.02, scale: 2.0, alpha: 0.3, z: -80 },
      { type: "debris", density: 0.0005, sprites: ["debris1", "debris2"], speed: 0.05, scale: 1.5, z: -60 },
      { type: "horizon", color: "#2a3a5a", speed: 0.1, height: 80, z: -40 },
    ],
    ambientColor: "#1a2a4a",
    fogColor: "#0a0e1a",
    musicBase: "orbital_station",
  },
  void: {
    name: "Void Rift",
    palette: "purple",
    layers: [
      { type: "color", color: "#0d051a", speed: 0, z: -100 },
      { type: "voidStars", density: 0.0015, color: "#8a4fff", speed: 0.005, size: 2, pulse: true, z: -90 },
      { type: "riftMist", color: "#2a0a4a", speed: 0.015, scale: 3.0, alpha: 0.4, z: -80 },
      { type: "energyRibbons", density: 3, color: "#a78bfa", speed: 0.03, width: 4, z: -50 },
      { type: "horizon", color: "#3a1a5a", speed: 0.08, height: 100, z: -30 },
    ],
    ambientColor: "#2a0a4a",
    fogColor: "#0d051a",
    musicBase: "void_rift",
  },
  eclipse: {
    name: "Eclipse Desert",
    palette: "brown",
    layers: [
      { type: "color", color: "#1a0f05", speed: 0, z: -100 },
      { type: "dust", density: 0.003, color: "#4a3a2a", speed: 0.02, size: 1, z: -90 },
      { type: "dunes", color: "#2a1f10", speed: 0.05, height: 60, layers: 3, z: -70 },
      { type: "sunGlow", color: "#ff6b2a", speed: 0.01, radius: 200, alpha: 0.2, z: -60 },
      { type: "horizon", color: "#3a2a15", speed: 0.12, height: 90, z: -40 },
    ],
    ambientColor: "#3a2a15",
    fogColor: "#1a0f05",
    musicBase: "eclipse_desert",
  },
  crystal: {
    name: "Crystal Caverns",
    palette: "cyan",
    layers: [
      { type: "color", color: "#051a1a", speed: 0, z: -100 },
      { type: "crystalShine", density: 0.001, color: "#7af6c8", speed: 0.008, size: 3, refract: true, z: -90 },
      { type: "caveWalls", color: "#1a3a3a", speed: 0.04, height: 120, layers: 2, z: -70 },
      { type: "bioluminescence", density: 0.002, color: "#4be3ff", speed: 0.02, pulse: true, size: 2, z: -50 },
      { type: "horizon", color: "#1a4a4a", speed: 0.1, height: 80, z: -30 },
    ],
    ambientColor: "#1a3a3a",
    fogColor: "#051a1a",
    musicBase: "crystal_caverns",
  },
  singularity: {
    name: "Singularity Core",
    palette: "violet",
    layers: [
      { type: "color", color: "#0a051a", speed: 0, z: -100 },
      { type: "eventHorizon", density: 0.005, color: "#ff3d8b", speed: 0.03, size: 2, spiral: true, z: -90 },
      { type: "gravityLens", color: "#2a0a3a", speed: 0.01, scale: 4.0, alpha: 0.5, distort: true, z: -70 },
      { type: "particleRing", density: 8, color: "#a78bfa", speed: 0.05, radius: 150, z: -50 },
      { type: "horizon", color: "#1a0a2a", speed: 0.05, height: 60, z: -30 },
    ],
    ambientColor: "#1a0a2a",
    fogColor: "#0a051a",
    musicBase: "singularity_core",
  },
  postgame: {
    name: "Eclipse Heart",
    palette: "pink",
    layers: [
      { type: "color", color: "#1a0a1a", speed: 0, z: -100 },
      { type: "ash", density: 0.004, color: "#3a2a2a", speed: 0.015, size: 1, z: -90 },
      { type: "ruinedStructures", color: "#2a1a2a", speed: 0.06, height: 100, layers: 2, z: -70 },
      { type: "emberGlow", density: 0.002, color: "#ff9f45", speed: 0.02, pulse: true, size: 3, z: -50 },
      { type: "horizon", color: "#3a1a2a", speed: 0.1, height: 80, z: -40 },
    ],
    ambientColor: "#2a1a2a",
    fogColor: "#1a0a1a",
    musicBase: "eclipse_heart",
  },
};

// --- World themes changelog ---
export const WORLD_THEMES_CHANGELOG = [
  { field: "worldThemes", old: "simple gradient + clouds", new: "5 themes with 5 parallax layers each", reason: "Phase 5A: Rich parallax backgrounds per world." },
];