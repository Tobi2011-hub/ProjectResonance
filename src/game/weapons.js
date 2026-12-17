/**
 * ============================================================================
 *  WEAPONS — every weapon in the game and the numbers that define it.
 *  All stats are sourced from src/data/balance.js (WEAPONS object) so balance
 *  changes never touch logic. This file only re-exports and adds runtime helpers.
 * ============================================================================
 *  category:
 *    "melee" → instant hitbox in front of you, NO ammo (infinite swings)
 *    "mid"   → travelling shot, uses AMMO
 *    "long"  → fast/piercing shot, uses AMMO
 *
 *  maxAmmo is how many shots fit in a full belt at the start of a stage.
 *  Ammo crates in the stage and enemy kills refill it.
 *  Three advanced weapons are shop locked; ownership is stored in the save.
 * ============================================================================
 */
import { WEAPONS as BALANCE_WEAPONS, VOID_WEAPON_REWARDS } from "../data/balance.js";

/** The 26 Void weapons, in Void-stage order (balance.js is the source). */
export const VOID_WEAPONS = VOID_WEAPON_REWARDS.map((r) => r.id);
export { VOID_WEAPON_REWARDS };

// Re-export the single source of truth for weapon stats.
export const WEAPONS = BALANCE_WEAPONS;

/** Kept for the files that already import WEAPON_TYPES from core. */
export const WEAPON_TYPES = WEAPONS;

/** Display / cycling order in every menu. */
export const SECRET_WEAPON_REWARDS = { 19: "starfang", 20: "sunhammer", 21: "thornbow", 22: "frostbell", 23: "stormfork", 24: "duskblade", 25: "sunlance", 26: "astralcore" };
export const SECRET_WEAPONS = Object.values(SECRET_WEAPON_REWARDS);
export const WEAPON_ORDER = ["blade", "plasma", "buster", "cyclone", "rail", "seeker", "lance", ...SECRET_WEAPONS, ...VOID_WEAPONS];

/** The four you own from the start. */
export const BASE_WEAPONS = ["blade", "plasma", "buster", "cyclone"];

/** Legacy coin reward map, retained only to migrate older save data. */
export const CHALLENGE_WEAPONS = { 1: "rail", 3: "seeker", 5: "lance" };

export const isAmmoWeapon = (id) => Boolean(WEAPONS[id]?.maxAmmo);

/**
 * Same weapon in both slots = DUAL WIELD:
 * faster fire, a modest damage bonus, a smaller magazine, and reduced health.
 */
export const DUAL = { fireRate: 1.5, damage: 1.2, ammo: 0.65, health: 900 };