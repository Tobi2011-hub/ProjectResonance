/**
 * FILE: src/game/challenges.js
 * PURPOSE: Challenge mode stage definitions for Project: Resonance.
 *          Defines 24 challenge stages (6 base + 6 role-specialized + 3 boss rush + 4 difficulty-gated + 5 ultimate).
 *          Each challenge has unique enemy pools, modifiers, and rewards.
 * DEPENDS ON: src/game/core.js (ROWS, DIFFICULTY_SETTINGS).
 */
import { ROWS, DIFFICULTY_SETTINGS } from "./core";

// Ability IDs that can be restricted per challenge
const ALL_ABILITIES = [
  "leap", "phase", "glide", "magnet", "overdrive", "wallcling",
  "resonantShield", "dashStrike", "energySiphon", "quickReload", "overdriveMastery", "airDash",
  "gravityWell", "chainPulse", "voidBlink", "pulseWave", "criticalFocus", "resonanceBurst"
];

// Weapon IDs that can be restricted per challenge
const ALL_WEAPONS = ["buster", "blade", "spread", "homing", "charge", "boomerang", "seeker", "plasma", "laser", "flamethrower", "railgun", "rocket", "grenade", "shotgun", "sniper", "minigun"];

export const CHALLENGES = [
  {
    id: 1, title: "Signal Run", subtitle: "Learn the route. Keep your momentum through measured gaps.",
    damage: 0.9, incoming: 1.05, health: 0.9, speed: 0.96, enemy: 1,
    segments: 30, enemyEvery: 5, hazardEvery: 6, upperEvery: 5,
    heights: [15, 14, 13, 14, 12, 13, 15, 14, 12, 13], gaps: [2, 2, 3, 2, 2, 3, 2, 2, 3, 0],
    code: "NOVA-01", accent: "#4be3ff", theme: "blue", lives: 3,
    // Restrictions: None - all abilities/weapons available
    restrictedAbilities: [],
    restrictedWeapons: [],
  },
  {
    id: 2, title: "Crossfire", subtitle: "Dash is sealed. Read each landing before you commit.",
    damage: 0.84, incoming: 1.15, health: 0.82, speed: 0.92, enemy: 1.08, disableDash: true,
    segments: 34, enemyEvery: 4, hazardEvery: 5, upperEvery: 4,
    heights: [15, 13, 12, 14, 11, 13, 15, 12, 10, 13, 14], gaps: [2, 3, 2, 3, 2, 2, 3, 2, 3, 2, 0],
    code: "ECHO-22", accent: "#7af6c8", theme: "green", lives: 3,
    restrictedAbilities: ["phase", "airDash"], // No dash-based abilities
    restrictedWeapons: [],
  },
  {
    id: 3, title: "Thin Ice", subtitle: "Limited ammunition. Save shots for threats that block your route.",
    damage: 0.8, incoming: 1.2, health: 0.78, speed: 0.9, enemy: 1.12, ammo: 0.65, disableReload: true,
    segments: 36, enemyEvery: 4, hazardEvery: 4, upperEvery: 4,
    heights: [15, 14, 11, 12, 14, 10, 13, 15, 12, 11, 14, 13], gaps: [3, 2, 3, 2, 3, 2, 2, 3, 2, 3, 0],
    code: "VOLT-33", accent: "#ffd166", theme: "blue", lives: 3,
    restrictedAbilities: ["quickReload", "overdriveMastery"], // No reload/energy efficiency
    restrictedWeapons: ["spread", "flamethrower", "minigun"], // High ammo consumption weapons
    // Weapon rules: All ranged types - ammo conservation, pick shots carefully
    weaponRules: { allowedTypes: ["projectile", "beam", "explosive", "guided"], reason: "AMMO CONSERVATION · RANGED ONLY" },
  },
  {
    id: 4, title: "No Safe Ground", subtitle: "Weapon swap is locked. Wall-kick between the rising shelves.",
    damage: 0.76, incoming: 1.25, health: 0.72, speed: 0.86, enemy: 1.16, disableSwap: true,
    segments: 38, enemyEvery: 3, hazardEvery: 5, upperEvery: 3,
    heights: [15, 12, 10, 13, 9, 12, 15, 11, 8, 12, 14, 10], gaps: [3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 0],
    code: "RIFT-44", accent: "#a78bfa", theme: "purple", lives: 2,
    restrictedAbilities: ["magnet", "voidBlink"], // No utility movement
    restrictedWeapons: [],
  },
  {
    id: 5, title: "Overload", subtitle: "Your abilities are offline. Route choice and timing matter.",
    damage: 0.72, incoming: 1.35, health: 0.66, speed: 0.84, enemy: 1.22, noAbilities: true,
    segments: 40, enemyEvery: 3, hazardEvery: 4, upperEvery: 3,
    heights: [15, 12, 9, 11, 14, 10, 8, 12, 15, 11, 9, 13, 10], gaps: [3, 2, 3, 3, 2, 3, 2, 3, 3, 2, 0],
    code: "FLUX-55", accent: "#ff8a3d", theme: "yellow", lives: 2,
    restrictedAbilities: ALL_ABILITIES, // ALL abilities disabled
    restrictedWeapons: [],
  },
  {
    id: 6, title: "Last Resonance", subtitle: "One final push: no dash, no abilities, and a narrow margin for error.",
    damage: 0.68, incoming: 1.5, health: 0.58, speed: 0.82, enemy: 1.28,
    disableDash: true, noAbilities: true, ammo: 0.55,
    segments: 44, enemyEvery: 3, hazardEvery: 3, upperEvery: 3,
    heights: [15, 12, 9, 13, 10, 8, 12, 15, 11, 9, 13, 10, 8, 12], gaps: [3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 0],
    code: "ZENITH-66", accent: "#ff3d8b", theme: "pink", lives: 2,
    restrictedAbilities: ALL_ABILITIES,
    restrictedWeapons: ["spread", "flamethrower", "rocket", "grenade", "shotgun", "minigun"],
  },

  // --- Phase 3C: Enemy-Role Specialized Challenges (7-12) ---
  {
    id: 7, title: "Patrol Circuit", subtitle: "Endless rushers. Read the pattern, don't panic.",
    damage: 0.85, incoming: 1.15, health: 0.85, speed: 1.0, enemy: 1.2,
    segments: 42, enemyEvery: 2, hazardEvery: 8, upperEvery: 6,
    heights: [15, 13, 14, 12, 15, 11, 13, 14, 12, 15, 10, 13, 14, 12],
    gaps: [2, 1, 2, 2, 1, 2, 2, 1, 2, 2, 1, 2, 2, 0],
    enemyPool: ["rusher", "rusher", "rusher", "tank"], // Weighted: mostly rushers, occasional tank
    affixChance: 0.1, // 10% chance for elite affix
    code: "PATROL-07", accent: "#ff5a6e", theme: "red", lives: 3,
    restrictedAbilities: ["glide", "airDash"], // Ground-focused
    restrictedWeapons: ["sniper", "railgun"], // Long-range precision not needed
    // Weapon rules: All ranged types - rushers close distance fast, keep them at range
    weaponRules: { allowedTypes: ["projectile", "beam", "explosive", "guided"], reason: "CLOSE QUARTERS · RANGED ONLY" },
  },
  {
    id: 8, title: "Phase Shift", subtitle: "Shields cycle. Strike only when the guard drops.",
    damage: 0.8, incoming: 1.2, health: 0.75, speed: 0.95, enemy: 1.1,
    segments: 36, enemyEvery: 3, hazardEvery: 6, upperEvery: 4,
    heights: [15, 12, 14, 11, 13, 15, 10, 12, 14, 11, 13, 15],
    gaps: [3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["shielded", "shielded", "rusher", "flyer"],
    affixChance: 0.15,
    code: "PHASE-08", accent: "#4be3ff", theme: "cyan", lives: 3,
    restrictedAbilities: ["resonantShield", "wallcling"], // Shield-focused
    restrictedWeapons: ["spread", "flamethrower"], // Low penetration
  },
  {
    id: 9, title: "High Ground", subtitle: "Flyers dominate the upper path. Anti-air or go low.",
    damage: 0.82, incoming: 1.18, health: 0.8, speed: 0.98, enemy: 1.15,
    segments: 40, enemyEvery: 3, hazardEvery: 5, upperEvery: 3,
    heights: [15, 10, 12, 8, 14, 9, 11, 7, 13, 8, 10, 12, 9, 11],
    gaps: [3, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 0],
    enemyPool: ["flyer", "flyer", "ranged", "support"],
    upperPathEnemyMult: 2.0, // Double enemies on upper routes
    affixChance: 0.12,
    code: "HIGH-09", accent: "#a78bfa", theme: "purple", lives: 3,
    restrictedAbilities: ["magnet", "energySiphon"], // Ground utility
    restrictedWeapons: ["blade", "boomerang", "seeker"], // Short-range
    // Weapon rules: Ranged only - flyers stay out of melee reach
    weaponRules: { allowedTypes: ["beam", "projectile", "guided", "explosive"], reason: "ANTI-AIR · RANGED ONLY" },
  },
  {
    id: 10, title: "Crosshair Alley", subtitle: "Marksmen cover every angle. Move between telegraphs.",
    damage: 0.78, incoming: 1.25, health: 0.7, speed: 0.9, enemy: 1.1,
    segments: 38, enemyEvery: 4, hazardEvery: 4, upperEvery: 3,
    heights: [15, 13, 11, 14, 10, 12, 8, 14, 11, 9, 13, 10, 12],
    gaps: [3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 0],
    enemyPool: ["ranged", "ranged", "shielded", "tank"],
    telegraphOnly: true, // Enemies only attack via telegraph (no contact)
    affixChance: 0.2,
    code: "SIGHT-10", accent: "#ffd166", theme: "yellow", lives: 2,
    restrictedAbilities: ["wallcling", "airDash"], // No wall/air utility
    restrictedWeapons: ["shotgun", "flamethrower", "grenade"], // Short-range
    // Weapon rules: Precision weapons only - marksmen demand accuracy
    weaponRules: { allowedWeapons: ["buster", "rail", "seeker", "sniper", "cyclone", "lance", "stormfork", "thornbow", "frostbell", "sunlance", "astralcore"], reason: "PRECISION REQUIRED · MARKSMAN WEAPONS ONLY" },
  },
  {
    id: 11, title: "Healer's Gauntlet", subtitle: "Medics sustain the horde. Focus fire the support first.",
    damage: 0.8, incoming: 1.2, health: 0.72, speed: 0.92, enemy: 1.15,
    segments: 44, enemyEvery: 3, hazardEvery: 6, upperEvery: 4,
    heights: [15, 12, 14, 10, 13, 11, 15, 9, 12, 14, 10, 13, 11, 12, 10],
    gaps: [2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["support", "rusher", "tank", "explosive"],
    supportPriority: true, // Support enemies spawn in pairs
    affixChance: 0.18,
    code: "MEDIC-11", accent: "#7af6c8", theme: "green", lives: 2,
    restrictedAbilities: ["resonantShield", "overdriveMastery"], // Defensive/sustain
    restrictedWeapons: ["spread", "seeker", "homing"], // Low single-target damage
    // Weapon rules: High burst damage required to kill medics before they heal
    weaponRules: { allowedTypes: ["beam", "explosive", "projectile"], reason: "BURST DAMAGE REQUIRED · NO SUSTAIN WEAPONS" },
  },
  {
    id: 12, title: "Detonation Protocol", subtitle: "Bombers rush in. Parry, dodge, or clear the blast zone.",
    damage: 0.75, incoming: 1.3, health: 0.65, speed: 0.88, enemy: 1.25,
    segments: 36, enemyEvery: 2, hazardEvery: 5, upperEvery: 4,
    heights: [15, 13, 11, 14, 12, 10, 13, 11, 14, 12, 10, 13],
    gaps: [2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 0],
    enemyPool: ["explosive", "explosive", "rusher", "summoner"],
    explosiveSpeedMult: 1.3, // Bombers charge faster
    affixChance: 0.25,
    code: "BLAST-12", accent: "#ff8a3d", theme: "orange", lives: 2,
    restrictedAbilities: ["magnet", "energySiphon", "quickReload"], // No utility
    restrictedWeapons: ["spread", "flamethrower", "shotgun"], // Close-range risky
    // Weapon rules: No explosives - bombers will chain react
    weaponRules: { bannedWeapons: ["grenade", "mortar", "plasma", "spread"], reason: "EXPLOSIVE HAZARD · NO EXPLOSIVES" },
  },

  // --- Phase 3C: Advanced Challenges (13-18) ---
  {
    id: 13, title: "Conduit Nexus", subtitle: "Summoners call reinforcements. Break the chain.",
    damage: 0.78, incoming: 1.22, health: 0.7, speed: 0.9, enemy: 1.2,
    segments: 46, enemyEvery: 3, hazardEvery: 5, upperEvery: 4,
    heights: [15, 12, 14, 10, 13, 11, 15, 9, 12, 14, 10, 13, 11, 12, 10, 13],
    gaps: [2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 0],
    enemyPool: ["summoner", "rusher", "support", "shielded"],
    summonerMaxSummons: 3, // Increased from default 2
    affixChance: 0.2,
    code: "CONDUIT-13", accent: "#c084fc", theme: "violet", lives: 2,
    restrictedAbilities: ["gravityWell", "chainPulse", "voidBlink"], // Anti-summoner tools
    restrictedWeapons: ["seeker", "homing", "plasma"], // Tracking weapons
    // Weapon rules: Precision weapons to target summoners first
    weaponRules: { allowedWeapons: ["buster", "rail", "sniper", "lance", "cyclone", "stormfork", "thornbow", "frostbell", "sunlance", "astralcore"], reason: "PRECISION REQUIRED · TARGET SUMMONERS FIRST" },
  },
  {
    id: 14, title: "Elite Vanguard", subtitle: "Every enemy carries an affix. Adapt or fall.",
    damage: 0.72, incoming: 1.35, health: 0.6, speed: 0.88, enemy: 1.3,
    segments: 40, enemyEvery: 3, hazardEvery: 4, upperEvery: 3,
    heights: [15, 12, 10, 13, 11, 9, 14, 12, 10, 13, 11, 9, 14, 12],
    gaps: [3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["rusher", "shielded", "flyer", "tank", "ranged", "support", "explosive", "summoner"],
    forcedAffix: true, // Every enemy gets a random affix
    affixPool: ["armored", "regenerating", "explosive", "shielded", "swift", "berserk"],
    affixChance: 1.0,
    code: "ELITE-14", accent: "#fff", theme: "white", lives: 2,
    restrictedAbilities: ["magnet", "energySiphon", "quickReload", "overdriveMastery"], // Utility only
    restrictedWeapons: [],
    // Weapon rules: Versatile loadout needed - no restrictions but all types useful
    weaponRules: { allowedTypes: ["beam", "projectile", "guided", "explosive", "melee", "boomerang"], reason: "ALL WEAPON TYPES VIABLE · ADAPT TO AFFIXES" },
  },
  {
    id: 15, title: "Boss Rush: Phase One", subtitle: "Face the Void Core's first phase. Learn the dance.",
    damage: 0.85, incoming: 1.1, health: 0.85, speed: 1.0, enemy: 0, // No regular enemies
    segments: 1, enemyEvery: 999, hazardEvery: 999, upperEvery: 999,
    heights: [15], gaps: [0],
    boss: "voidCore", bossPhase: 1, // Only phase 1 attacks
    code: "RUSH-15", accent: "#ff3d8b", theme: "pink", lives: 1,
    restrictedAbilities: ["magnet", "energySiphon", "quickReload"], // Boss-focused
    restrictedWeapons: [],
    // Weapon rules: Sustained damage for boss fight
    weaponRules: { allowedTypes: ["beam", "projectile", "guided"], reason: "BOSS FIGHT · SUSTAINED DPS REQUIRED" },
  },
  {
    id: 16, title: "Boss Rush: Phase Two", subtitle: "Shield up. Teleport in. The pattern changes.",
    damage: 0.8, incoming: 1.15, health: 0.78, speed: 0.98, enemy: 0,
    segments: 1, enemyEvery: 999, hazardEvery: 999, upperEvery: 999,
    heights: [15], gaps: [0],
    boss: "voidCore", bossPhase: 2, // Phases 1-2
    code: "RUSH-16", accent: "#a78bfa", theme: "purple", lives: 1,
    restrictedAbilities: ["magnet", "energySiphon", "wallcling", "airDash"],
    restrictedWeapons: ["blade", "boomerang", "shotgun", "flamethrower"],
    // Weapon rules: High penetration needed for shield phase
    weaponRules: { allowedTypes: ["beam", "explosive", "projectile"], reason: "SHIELD PHASE · PENETRATION REQUIRED" },
  },
  {
    id: 17, title: "Boss Rush: Full Cycle", subtitle: "All three phases. No checkpoints. One life.",
    damage: 0.75, incoming: 1.2, health: 0.7, speed: 0.95, enemy: 0,
    segments: 1, enemyEvery: 999, hazardEvery: 999, upperEvery: 999,
    heights: [15], gaps: [0],
    boss: "voidCore", bossPhase: 3, // All phases
    code: "RUSH-17", accent: "#7c3aed", theme: "deep-purple", lives: 1,
    restrictedAbilities: ["magnet", "energySiphon", "quickReload", "wallcling", "airDash", "dashStrike"],
    restrictedWeapons: ["blade", "boomerang", "spread", "shotgun", "flamethrower", "grenade"],
    // Weapon rules: Maximum DPS - limited to highest damage weapons
    weaponRules: { allowedWeapons: ["buster", "rail", "sniper", "lance", "cyclone", "stormfork", "thornbow", "frostbell", "sunlance", "astralcore", "plasma", "mortar"], reason: "MAXIMUM DPS REQUIRED · ONE LIFE" },
  },
  {
    id: 18, title: "Eclipse Heart", subtitle: "The ultimate boss. Four phases. Maximum telegraph pressure.",
    damage: 0.7, incoming: 1.3, health: 0.6, speed: 0.9, enemy: 0,
    segments: 1, enemyEvery: 999, hazardEvery: 999, upperEvery: 999,
    heights: [15], gaps: [0],
    boss: "eclipseHeart", bossPhase: 4,
    ultimate: true,
    code: "ECLIPSE-18", accent: "#0ea5e9", theme: "sky", lives: 1,
    restrictedAbilities: ["magnet", "energySiphon", "quickReload", "wallcling", "airDash", "dashStrike", "gravityWell"],
    restrictedWeapons: ["blade", "boomerang", "spread", "shotgun", "flamethrower", "grenade", "seeker", "homing"],
    // Weapon rules: Only the ultimate weapons can pierce the void
    weaponRules: { allowedWeapons: ["buster", "rail", "sniper", "lance", "cyclone", "stormfork", "thornbow", "frostbell", "sunlance", "astralcore", "plasma", "mortar", "nova", "voidBuster"], reason: "ULTIMATE BOSS · ONLY THE STRONGEST WEAPONS" },
  },

  // --- Phase 3C: Difficulty-Gated Challenges (19-24) ---
  {
    id: 19, title: "Signal Run [Easy]", subtitle: "Forgiving version for practice. Longer telegraphs, fewer enemies.",
    damage: 0.95, incoming: 0.9, health: 1.0, speed: 1.0, enemy: 0.7,
    segments: 25, enemyEvery: 7, hazardEvery: 8, upperEvery: 7,
    heights: [15, 14, 13, 14, 12, 13, 15, 14], gaps: [2, 2, 3, 2, 2, 3, 2, 0],
    difficultyLock: "easy", // Only available on Easy+
    code: "NOVA-EZ", accent: "#4be3ff", theme: "blue", lives: 4,
    restrictedAbilities: [],
    restrictedWeapons: [],
    // Weapon rules: Practice mode - all weapons allowed
    weaponRules: { allowedTypes: ["beam", "projectile", "guided", "explosive", "melee", "boomerang"], reason: "PRACTICE MODE · ALL WEAPONS ALLOWED" },
  },
  {
    id: 20, title: "Crossfire [Hard]", subtitle: "Dash sealed, tighter telegraphs, armored elites.",
    damage: 0.8, incoming: 1.3, health: 0.7, speed: 0.88, enemy: 1.2, disableDash: true,
    segments: 36, enemyEvery: 3, hazardEvery: 4, upperEvery: 3,
    heights: [15, 12, 14, 11, 13, 10, 15, 12, 10, 13, 14, 11], gaps: [3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["shielded", "ranged", "tank", "support"],
    forcedAffix: true, affixPool: ["armored", "shielded"],
    difficultyLock: "hard", // Only available on Hard+
    code: "ECHO-HD", accent: "#7af6c8", theme: "green", lives: 2,
    restrictedAbilities: ["phase", "airDash", "dashStrike"],
    restrictedWeapons: [],
    // Weapon rules: Armored enemies need penetration
    weaponRules: { allowedTypes: ["beam", "explosive", "guided"], reason: "ARMORED ELITES · PENETRATION REQUIRED" },
  },
  {
    id: 21, title: "Thin Ice [Nightmare]", subtitle: "No reload, minimal ammo, regenerating enemies.",
    damage: 0.7, incoming: 1.5, health: 0.55, speed: 0.8, enemy: 1.4, ammo: 0.4, disableReload: true,
    segments: 42, enemyEvery: 2, hazardEvery: 3, upperEvery: 2,
    heights: [15, 11, 13, 9, 14, 10, 8, 12, 15, 11, 9, 13, 10, 8, 12, 10], gaps: [3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 3, 2, 0],
    enemyPool: ["rusher", "support", "explosive", "summoner"],
    forcedAffix: true, affixPool: ["regenerating", "swift"],
    difficultyLock: "nightmare",
    code: "VOLT-NM", accent: "#ffd166", theme: "gold", lives: 1,
    restrictedAbilities: ["quickReload", "overdriveMastery", "energySiphon", "magnet"],
    restrictedWeapons: ["spread", "flamethrower", "minigun", "rocket", "grenade", "shotgun"],
    // Weapon rules: Ammo conservation - only efficient ranged weapons
    weaponRules: { allowedTypes: ["beam", "boomerang", "projectile"], reason: "NO RELOAD · AMMO CONSERVATION CRITICAL" },
  },
  {
    id: 22, title: "No Safe Ground [Hard]", subtitle: "Swap locked, swift enemies, exoshield phase.",
    damage: 0.75, incoming: 1.35, health: 0.65, speed: 0.82, enemy: 1.25, disableSwap: true,
    segments: 42, enemyEvery: 3, hazardEvery: 4, upperEvery: 3,
    heights: [15, 11, 9, 12, 8, 11, 14, 10, 8, 12, 13, 9, 11, 8], gaps: [3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["flyer", "ranged", "rusher", "shielded"],
    forcedAffix: true, affixPool: ["swift", "berserk", "explosive"],
    difficultyLock: "hard",
    code: "RIFT-HD", accent: "#a78bfa", theme: "purple", lives: 1,
    restrictedAbilities: ["magnet", "voidBlink", "glide", "airDash"],
    restrictedWeapons: [],
    // Weapon rules: Flyers and swift enemies - need homing/guided
    weaponRules: { allowedTypes: ["guided", "beam", "projectile"], reason: "SWIFT FLYERS · GUIDED WEAPONS RECOMMENDED" },
  },
  {
    id: 23, title: "Overload [Nightmare]", subtitle: "No abilities, berserk tanks, gravity wells.",
    damage: 0.65, incoming: 1.6, health: 0.5, speed: 0.78, enemy: 1.5, noAbilities: true,
    segments: 46, enemyEvery: 2, hazardEvery: 3, upperEvery: 2,
    heights: [15, 10, 8, 11, 13, 9, 7, 12, 14, 10, 8, 11, 9, 7, 10, 8], gaps: [3, 3, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["tank", "summoner", "support", "explosive"],
    forcedAffix: true, affixPool: ["berserk", "armored", "regenerating"],
    difficultyLock: "nightmare",
    code: "FLUX-NM", accent: "#ff8a3d", theme: "orange", lives: 1,
    restrictedAbilities: ALL_ABILITIES,
    restrictedWeapons: ["blade", "boomerang", "spread", "shotgun", "flamethrower", "grenade"],
    // Weapon rules: No abilities, high damage tanks - max DPS
    weaponRules: { allowedWeapons: ["buster", "rail", "sniper", "lance", "cyclone", "stormfork", "thornbow", "frostbell", "sunlance", "astralcore", "plasma", "mortar"], reason: "NO ABILITIES · MAX DPS REQUIRED" },
  },
  {
    id: 24, title: "Last Resonance [Nightmare]", subtitle: "Ultimate test. No dash, no abilities, all affixes active.",
    damage: 0.6, incoming: 1.7, health: 0.45, speed: 0.75, enemy: 1.6,
    disableDash: true, noAbilities: true, ammo: 0.4,
    segments: 50, enemyEvery: 2, hazardEvery: 2, upperEvery: 2,
    heights: [15, 11, 9, 13, 10, 8, 12, 15, 11, 9, 13, 10, 8, 12, 10, 8, 11, 9, 7, 10], gaps: [3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 3, 2, 0],
    enemyPool: ["rusher", "shielded", "flyer", "tank", "ranged", "support", "explosive", "summoner"],
    forcedAffix: true, affixPool: ["armored", "regenerating", "explosive", "shielded", "swift", "berserk"],
    difficultyLock: "nightmare",
    code: "ZENITH-NM", accent: "#ff3d8b", theme: "pink", lives: 1,
    restrictedAbilities: ALL_ABILITIES,
    restrictedWeapons: ["spread", "flamethrower", "rocket", "grenade", "shotgun", "minigun"],
    // Weapon rules: Ultimate challenge - only the strongest ranged weapons
    weaponRules: { allowedWeapons: ["buster", "rail", "lance", "cyclone", "stormfork", "thornbow", "frostbell", "sunlance", "astralcore", "plasma"], reason: "ULTIMATE TEST · ONLY THE STRONGEST SURVIVE" },
  },

  // --- Phase 3D: Expansion Challenges (25-30) ---
  {
    id: 25, title: "Mirror Blitz", subtitle: "Everything reversed. Relearn every route.",
    damage: 0.88, incoming: 1.1, health: 0.9, speed: 1.0, enemy: 1.1, mirrorStage: true,
    segments: 36, enemyEvery: 4, hazardEvery: 6, upperEvery: 5,
    heights: [15, 14, 13, 14, 12, 13, 15, 14, 12, 13, 15, 14], gaps: [2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 0],
    difficultyLock: "normal",
    code: "MIRR-25", accent: "#7af6c8", theme: "green", lives: 3,
    restrictedAbilities: [],
    restrictedWeapons: [],
    weaponRules: { allowedTypes: ["beam", "projectile", "explosive", "guided", "boomerang"], reason: "MIRRORED STAGE · ALL RANGED TYPES" },
  },
  {
    id: 26, title: "Horde Wave", subtitle: "Double enemy spawns. No time to breathe.",
    damage: 0.82, incoming: 1.2, health: 0.78, speed: 0.95, enemy: 1.3, enemyCountMult: 2.0,
    segments: 44, enemyEvery: 2, hazardEvery: 5, upperEvery: 3,
    heights: [15, 12, 14, 10, 13, 11, 15, 9, 12, 14, 10, 13, 11, 12], gaps: [2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 0],
    enemyPool: ["rusher", "rusher", "shielded", "flyer", "tank", "ranged"],
    affixChance: 0.15,
    code: "HORDE-26", accent: "#ffd166", theme: "yellow", lives: 2,
    restrictedAbilities: ["quickReload", "overdriveMastery"],
    restrictedWeapons: [],
    weaponRules: { allowedTypes: ["beam", "projectile", "explosive"], reason: "HORDE MODE · AREA DAMAGE REQUIRED" },
  },
  {
    id: 27, title: "Void Gauntlet", subtitle: "All six elite affixes active simultaneously.",
    damage: 0.75, incoming: 1.35, health: 0.65, speed: 0.88, enemy: 1.35,
    segments: 46, enemyEvery: 3, hazardEvery: 4, upperEvery: 3,
    heights: [15, 11, 13, 9, 14, 10, 8, 12, 15, 11, 9, 13, 10, 8], gaps: [3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["rusher", "shielded", "flyer", "tank", "ranged", "support", "explosive", "summoner"],
    forcedAffix: true, affixPool: ["armored", "regenerating", "explosive", "shielded", "swift", "berserk"], affixChance: 1.0,
    difficultyLock: "hard",
    code: "VOID-27", accent: "#c084fc", theme: "violet", lives: 1,
    restrictedAbilities: ["magnet", "energySiphon", "quickReload"],
    restrictedWeapons: [],
    weaponRules: { allowedTypes: ["beam", "projectile", "explosive", "guided"], reason: "ALL AFFIXES · VERSATILE LOADOUT" },
  },
  {
    id: 28, title: "Sniper's Perch", subtitle: "Long-range engagements only. No close quarters.",
    damage: 0.9, incoming: 1.0, health: 0.95, speed: 1.0, enemy: 0.9,
    segments: 40, enemyEvery: 5, hazardEvery: 8, upperEvery: 6,
    heights: [15, 10, 12, 8, 14, 9, 11, 7, 13, 8, 10, 12], gaps: [4, 4, 3, 4, 3, 4, 3, 4, 3, 4, 0],
    enemyPool: ["ranged", "ranged", "tank", "shielded"],
    telegraphOnly: true,
    code: "SNIP-28", accent: "#4be3ff", theme: "cyan", lives: 3,
    restrictedAbilities: ["dashStrike", "pulseWave"],
    restrictedWeapons: ["stormfork", "thornbow", "frostbell"],
    weaponRules: { allowedWeapons: ["buster", "rail", "lance", "cyclone", "sunlance", "astralcore"], reason: "LONG RANGE · PRECISION WEAPONS ONLY" },
  },
  {
    id: 29, title: "Energy Starved", subtitle: "No energy regeneration. Every ability costs double.",
    damage: 0.85, incoming: 1.15, health: 0.85, speed: 0.96, enemy: 1.1, energyMult: 0.1,
    segments: 42, enemyEvery: 3, hazardEvery: 6, upperEvery: 4,
    heights: [15, 13, 14, 12, 15, 11, 13, 14, 12, 15, 10, 13], gaps: [2, 1, 2, 2, 1, 2, 2, 1, 2, 2, 1, 0],
    enemyPool: ["rusher", "shielded", "flyer"],
    affixChance: 0.1,
    difficultyLock: "normal",
    code: "STAR-29", accent: "#a78bfa", theme: "purple", lives: 3,
    restrictedAbilities: ALL_ABILITIES,
    restrictedWeapons: ["sunhammer", "duskblade", "starfang"],
    weaponRules: { allowedTypes: ["beam", "projectile", "guided"], reason: "NO ENERGY · LOW-COST WEAPONS ONLY" },
  },
  {
    id: 30, title: "Paradox Run", subtitle: "Time flows faster. Par time reduced by 30%.",
    damage: 0.8, incoming: 1.25, health: 0.75, speed: 1.1, enemy: 1.2, timerMult: 2.0,
    segments: 38, enemyEvery: 3, hazardEvery: 4, upperEvery: 3,
    heights: [15, 12, 14, 10, 13, 11, 15, 9, 12, 14, 10, 12], gaps: [3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 0],
    enemyPool: ["rusher", "shielded", "flyer", "tank", "ranged"],
    affixChance: 0.2,
    difficultyLock: "hard",
    code: "PARA-30", accent: "#ff3d8b", theme: "pink", lives: 2,
    restrictedAbilities: [],
    restrictedWeapons: [],
    weaponRules: { allowedTypes: ["beam", "projectile", "explosive", "guided", "boomerang"], reason: "SPEED DEMON · ALL RANGED TYPES" },
  },
];

const ENEMY_TYPES = ["rusher", "shielded", "flyer", "tank", "ranged", "support", "explosive", "summoner"];

// Affix weights for random selection
const AFFIX_WEIGHTS = {
  armored: 1.0,
  regenerating: 0.8,
  explosive: 0.6,
  shielded: 1.0,
  swift: 1.2,
  berserk: 0.8,
};

export function getChallengeLevel(id) {
  const trial = CHALLENGES.find((item) => item.id === Number(id));
  if (!trial) return null;

  // Check difficulty lock
  if (trial.difficultyLock) {
    const currentDiff = (globalThis.__CURRENT_DIFFICULTY__ || "normal");
    const diffOrder = { easy: 0, normal: 1, hard: 2, nightmare: 3 };
    if (diffOrder[currentDiff] < diffOrder[trial.difficultyLock]) {
      return { locked: true, requires: trial.difficultyLock };
    }
  }

  const platforms = [[0, 15, 8, ROWS - 15]];
  const enemies = [];
  const spikes = [];
  const trapSpikes = [];
  const saws = [];
  const movers = [];
  const checkpoints = [];
  const ammo = [];
  const fruits = [];
  let x = 8;

  // Determine enemy pool
  const pool = trial.enemyPool || ENEMY_TYPES;
  const poolSize = pool.length;

  // Determine affix settings
  const useForcedAffix = trial.forcedAffix || false;
  const affixChance = trial.affixChance || 0;
  const affixPool = trial.affixPool || Object.keys(AFFIX_WEIGHTS);

  // Pick weighted random affix
  function pickAffix() {
    const total = affixPool.reduce((sum, a) => sum + (AFFIX_WEIGHTS[a] || 1), 0);
    let r = Math.random() * total;
    for (const a of affixPool) {
      r -= (AFFIX_WEIGHTS[a] || 1);
      if (r <= 0) return a;
    }
    return affixPool[0];
  }

  for (let index = 0; index < trial.segments; index += 1) {
    const patternIndex = index % trial.heights.length;
    const y = trial.heights[patternIndex];
    const length = 8 + ((trial.id + index) % 3);
    platforms.push([x, y, length, ROWS - y]);

    // Checkpoints sit on quiet platforms and split the route into fair runs.
    const checkpointEvery = 10;
    const checkpoint = index > 0 && index % checkpointEvery === 0;
    if (checkpoint) checkpoints.push([x + 2, y]);

    // Enemy placement
    const enemyInterval = trial.enemyEvery || 5;
    if (!checkpoint && index > 1 && index % enemyInterval === trial.id % enemyInterval) {
      const variant = pool[(trial.id + index * 2) % poolSize];
      
      // Determine affixes for this enemy
      let affixes = [];
      if (useForcedAffix) {
        affixes = [pickAffix()];
      } else if (Math.random() < affixChance) {
        affixes = [pickAffix()];
      }
      
      // Special handling for summoner max summons
      let summonMax = undefined;
      if (variant === "summoner" && trial.summonerMaxSummons) {
        summonMax = trial.summonerMaxSummons;
      }
      
      enemies.push({ 
        x: x + Math.floor(length / 2), 
        y, 
        minX: x + 1, 
        maxX: x + length - 1, 
        variant,
        affixes: affixes.length > 0 ? affixes : undefined,
        summonMax,
      });
    }

    if (!checkpoint && index > 2 && index % trial.hazardEvery === 0) {
      const hazardX = x + 3;
      if ((trial.id + index) % 3 === 0) {
        trapSpikes.push({ x: hazardX, y: y - 1, w: 2, period: 1.55, onFrac: 0.42, phase: index * 0.41 });
      } else {
        spikes.push([hazardX, y - 1, 2]);
      }
    }

    if (!checkpoint && index > 4 && index % 7 === 0) {
      saws.push({ x: x + length - 2, y: Math.max(6, y - 3), r: 12 });
    }

    if (index > 0 && index % trial.upperEvery === 0) {
      const shelfY = Math.max(5, y - (trial.id >= 4 ? 4 : 3));
      platforms.push([x + 2, shelfY, 3, 1]);
      if (trial.id >= 3 && index % 2 === 0) {
        movers.push({ x: x + length, y: Math.max(7, shelfY), w: 2, axis: "y", range: 2, speed: 34 + trial.id * 2, phase: index * 0.55 });
      }
    }

    if (trial.ammo && index > 0 && index % 8 === 0) ammo.push([x + 2, y - 1]);
    if (index > 0 && index % 12 === 6) fruits.push([x + 2, y - 1]);

    const gap = trial.gaps[patternIndex] || 0;
    if (gap && index % 3 === 1 && trial.id >= 3) {
      movers.push({ x: x + length, y: Math.max(7, y - 1), w: 2, axis: "y", range: 2, speed: 38 + trial.id * 2, phase: index * 0.7 });
    }
    x += length + gap;
  }

  const finalY = trial.heights[(trial.segments - 1) % trial.heights.length];
  platforms.push([x, finalY, 10, ROWS - finalY]);
  
  // Boss configuration
  let bossConfig = null;
  if (trial.boss) {
    bossConfig = {
      id: trial.boss,
      phase: trial.bossPhase || 3,
      ultimate: trial.ultimate || false,
    };
  }

  return {
    id: trial.id,
    name: trial.title,
    theme: trial.theme,
    width: x + 10,
    spawn: [2, 15],
    platforms,
    movers,
    trapSpikes,
    spikes,
    saws,
    enemies,
    stars: [],
    coins: [],
    ammo,
    fruits,
    checkpoints,
    exit: [x + 6, finalY],
    accent: trial.accent,
    tutorials: [],
    challenge: true,
    boss: bossConfig,
    secretOf: null,
    starOf: null,
    // Pass through challenge modifiers including restrictions
    challengeModifiers: {
      telegraphOnly: trial.telegraphOnly,
      upperPathEnemyMult: trial.upperPathEnemyMult,
      supportPriority: trial.supportPriority,
      explosiveSpeedMult: trial.explosiveSpeedMult,
      summonerMaxSummons: trial.summonerMaxSummons,
      // Ability/weapon restrictions for loadout enforcement
      restrictedAbilities: trial.restrictedAbilities || [],
      restrictedWeapons: trial.restrictedWeapons || [],
      noAbilities: trial.noAbilities || false,
      // Weapon rules for stage loadout screen
      weaponRules: trial.weaponRules || null,
    },
  };
}
