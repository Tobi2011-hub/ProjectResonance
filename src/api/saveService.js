import { base44 } from "./base44Client";

const BACKEND_READY = Boolean(base44 && base44.appId && base44.appId !== "undefined");

/**
 * Push the full save object to the Base44 backend.
 * Falls back gracefully when Base44 is not configured.
 */
export async function syncSaveToBackend(save) {
  if (!BACKEND_READY) return { ok: false, reason: "base44_not_configured" };
  try {
    const res = await base44.functions.call("save_game", { save });
    return { ok: true, data: res };
  } catch (err) {
    console.warn("[saveService] syncSaveToBackend failed:", err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Pull the full save object from the Base44 backend.
 * Returns null when Base44 is not configured or no save exists.
 */
export async function syncSaveFromBackend() {
  if (!BACKEND_READY) return null;
  try {
    const res = await base44.functions.call("load_game", {});
    return res?.save || null;
  } catch (err) {
    console.warn("[saveService] syncSaveFromBackend failed:", err.message);
    return null;
  }
}

/**
 * Sync a single challenge rank to the backend.
 */
export async function syncChallengeRank(challengeId, rank) {
  if (!BACKEND_READY) return { ok: false, reason: "base44_not_configured" };
  try {
    const res = await base44.functions.call("record_challenge_rank", { challengeId, rank });
    return { ok: true, data: res };
  } catch (err) {
    console.warn("[saveService] syncChallengeRank failed:", err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Sync inventory (orbs, unlocked weapons, unlocked abilities) to backend.
 */
export async function syncInventory(orbs, unlockedWeapons, unlockedAbilities) {
  if (!BACKEND_READY) return { ok: false, reason: "base44_not_configured" };
  try {
    const res = await base44.functions.call("sync_inventory", { orbs, unlockedWeapons, unlockedAbilities });
    return { ok: true, data: res };
  } catch (err) {
    console.warn("[saveService] syncInventory failed:", err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Sync customization data (character, armor colors, unlocked palettes, unlocked armor pieces, equipped armor) to backend.
 */
export async function syncCustomization(character, armor, unlockedPalettes, unlockedArmors = [], equippedArmorId = null) {
  if (!BACKEND_READY) return { ok: false, reason: "base44_not_configured" };
  try {
    const res = await base44.functions.call("sync_customization", { character, armor, unlockedPalettes, unlockedArmors, equippedArmorId });
    return { ok: true, data: res };
  } catch (err) {
    console.warn("[saveService] syncCustomization failed:", err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Sync armor pieces (unlocked armor IDs + equipped armor ID) to backend.
 */
export async function syncArmor(unlockedArmors, equippedArmorId) {
  if (!BACKEND_READY) return { ok: false, reason: "base44_not_configured" };
  try {
    const res = await base44.functions.call("sync_armor", { unlockedArmors, equippedArmorId });
    return { ok: true, data: res };
  } catch (err) {
    console.warn("[saveService] syncArmor failed:", err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Sync a purchase (orb spend, item unlock) to backend.
 */
export async function syncPurchase(itemId, itemType, cost) {
  if (!BACKEND_READY) return { ok: false, reason: "base44_not_configured" };
  try {
    const res = await base44.functions.call("record_purchase", { itemId, itemType, cost });
    return { ok: true, data: res };
  } catch (err) {
    console.warn("[saveService] syncPurchase failed:", err.message);
    return { ok: false, reason: err.message };
  }
}

/**
 * Check if the backend is configured and reachable.
 */
export function isBackendReady() {
  return BACKEND_READY;
}
