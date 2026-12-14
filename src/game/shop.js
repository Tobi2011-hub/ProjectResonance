/**
 * SHOP — the orb economy. Orbs are earned by clearing stages; the shop sells
 * the fourth frame and five armour palettes.
 * All purchases are written straight into the save file.
 */
import { ARMOR_PALETTES, LOCKED_CHARACTERS, LOCKED_PALETTES } from "./palettes";
import { ABILITIES, ARMOR_PIECES, CHARACTERS, ORBS_PER_SECRET, ORBS_PER_STAGE, ORBS_PER_STAR, SECRET_WEAPONS, WEAPONS, getArmorPiece, getArmorPrice, isAbilityOwned, isArmorOwned, isCharacterOwned, isWeaponOwned, loadSave, writeSave } from "./core";
import { ECONOMY } from "../data/balance";

export { ORBS_PER_SECRET, ORBS_PER_STAGE, ORBS_PER_STAR };

const CONSUMABLES = [
  { id: "consumable-health", kind: "consumable", value: "health", name: "Health Shard", description: "Instant +40 HP heal.", price: ECONOMY.consumablePrice, swatch: ["#ff5a6e", "#ffffff"], icon: "heart" },
  { id: "consumable-energy", kind: "consumable", value: "energy", name: "Energy Cell", description: "Instant +25 Resonance energy.", price: ECONOMY.consumablePrice, swatch: ["#a78bfa", "#ffffff"], icon: "zap" },
  { id: "consumable-orbpack", kind: "consumable", value: "orbpack", name: "Orb Cache", description: "Instant +50 Resonance orbs.", price: ECONOMY.consumablePrice * 2, swatch: ["#ffd166", "#ffffff"], icon: "gem" },
];

const ABILITY_ITEMS = Object.entries(ABILITIES).map(([id, def]) => ({
  id: `ability-${id}`,
  kind: "ability",
  value: id,
  name: def.name,
  description: def.blurb,
  price: ECONOMY.abilityPrice,
  swatch: ["#7af6c8", "#ffffff"],
  icon: "target",
}));

/** Everything for sale, with an `owned` flag computed from the save. */
export function buildShop(save) {
  const ownedPalettes = save?.unlockedPalettes || [];

  const characters = Object.entries(LOCKED_CHARACTERS).map(([index, price]) => {
    const i = Number(index);
    return {
      id: `character-${i}`,
      kind: "character",
      value: i,
      name: CHARACTERS[i]?.name || "Unknown",
      description: CHARACTERS[i]?.blurb || "",
      price,
      swatch: [CHARACTERS[i]?.body, CHARACTERS[i]?.accent],
      owned: isCharacterOwned(save, i),
    };
  });

  const palettes = Object.entries(LOCKED_PALETTES).map(([name, price]) => {
    const palette = ARMOR_PALETTES.find((p) => p.name === name);
    return {
      id: `palette-${name}`,
      kind: "palette",
      value: name,
      name,
      description: "Armour colours for every frame.",
      price,
      swatch: [palette?.body, palette?.accent],
      owned: ownedPalettes.includes(name),
    };
  });

  const weapons = ["rail", "seeker", "lance"].map((id, index) => ({
    id: `weapon-${id}`, kind: "weapon", value: id, name: WEAPONS[id].name,
    description: WEAPONS[id].description, price: [180, 230, 280][index],
    swatch: [WEAPONS[id].color, "#ffffff"], owned: isWeaponOwned(save, id),
  }));

  const earnedWeapons = SECRET_WEAPONS.filter((id) => isWeaponOwned(save, id)).map((id) => ({
    id: `weapon-${id}`, kind: "weapon", value: id, name: WEAPONS[id].name,
    description: WEAPONS[id].description, price: 0,
    swatch: [WEAPONS[id].color, "#ffffff"], owned: true,
  }));

  const armors = ARMOR_PIECES.map((piece) => {
    const owned = isArmorOwned(save, piece.id);
    // Armor can be bought with orbs OR unlocked via ranks/collectibles.
    // If already unlocked via progression, show as owned (free).
    // Otherwise show the orb price.
    return {
      id: `armor-${piece.id}`,
      kind: "armor",
      value: piece.id,
      name: piece.name,
      description: piece.description,
      price: getArmorPrice(piece.id),
      rarity: piece.rarity,
      swatch: [piece.colors.body, piece.colors.accent],
      owned,
      buff: piece.buff,
      debuff: piece.debuff,
    };
  });

  const consumables = CONSUMABLES.map((c) => ({
    ...c,
    owned: false, // consumables are always purchasable
  }));

  const abilities = ABILITY_ITEMS.map((a) => ({
    ...a,
    owned: isAbilityOwned(save, a.value),
  }));

  return [...characters, ...weapons, ...earnedWeapons, ...palettes, ...consumables, ...abilities, ...armors];
}

/** Returns { ok, save, message }. Orbs are only spent when the purchase works. */
export function buyItem(item) {
  const save = loadSave();
  if (!save) return { ok: false, message: "NO SAVE DATA" };

  // ownership is re-read from the save, so a stale card can never double-charge
  const owned =
    item.kind === "character"
      ? isCharacterOwned(save, item.value)
      : item.kind === "weapon"
      ? isWeaponOwned(save, item.value)
      : item.kind === "armor"
      ? isArmorOwned(save, item.value)
      : item.kind === "ability"
      ? isAbilityOwned(save, item.value)
      : (save.unlockedPalettes || []).includes(item.value);
  // Consumables are always purchasable (never "owned")
  if (item.kind !== "consumable" && (item.owned || owned)) return { ok: false, message: "ALREADY OWNED" };

  // Price-0 armor (e.g. the Mythic piece) is progression-only, never sold for orbs.
  if (item.kind === "armor" && getArmorPrice(item.value) <= 0) return { ok: false, message: "NOT FOR SALE · EARN IT IN GAME" };

  const orbs = save.orbs || 0;
  if (orbs < item.price) return { ok: false, message: "NOT ENOUGH ORBS" };

  const patch = { orbs: orbs - item.price };
  if (item.kind === "character") {
    patch.unlockedCharacters = [...(save.unlockedCharacters || []), item.value];
  } else if (item.kind === "weapon") {
    patch.unlockedWeapons = [...(save.unlockedWeapons || []), item.value];
  } else if (item.kind === "ability") {
    patch.abilities = { ...(save.abilities || {}), [item.value]: 1 };
  } else if (item.kind === "armor") {
    patch.unlockedArmors = [...(save.unlockedArmors || []), item.value];
    patch.equippedArmorId = item.value;
    const piece = getArmorPiece(item.value);
    if (piece) patch.armor = { ...piece.colors };
  } else if (item.kind === "consumable") {
    // Consumables grant immediate effect
    if (item.value === "health") {
      patch.orbs = orbs - item.price;
      // Health heal is applied by the engine when the item is used
    } else if (item.value === "energy") {
      patch.orbs = orbs - item.price;
    } else if (item.value === "orbpack") {
      patch.orbs = orbs - item.price + 50; // refund cost + grant 50
    }
  } else {
    patch.unlockedPalettes = [...(save.unlockedPalettes || []), item.value];
  }
  return { ok: true, save: writeSave(patch), message: `${item.name.toUpperCase()} UNLOCKED` };
}
