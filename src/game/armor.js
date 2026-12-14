/**
 * ARMOR SYSTEM — 50-piece armor set with names, buffs, debuffs, rarity, prices,
 * and unlock conditions tied to story ranks and collectibles.
 *
 * Each armor piece:
 *   id         unique string key
 *   name       display name
 *   rarity     Common | Uncommon | Rare | Epic | Legendary | Mythic
 *   buff       stat boost applied while equipped (health, speed, jump, dash, fireRate, damage, energy)
 *   debuff     stat penalty applied while equipped (trade-off for the buff)
 *   colors     { body, accent, glow } visual tint
 *   price      orb cost to buy in the shop (0 = not for sale, rank/collectible only)
 *   unlock     { kind: "rank" | "collectible", target: stage number, value: required rank/star count }
 *   description short blurb for UI
 *
 * Unlock progression is ranks + collectibles ONLY. Orbs can buy armor in the shop
 * as an alternative, but are never required to unlock.
 */

export const ARMOR_RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"];

export const ARMOR_RARITY_COLORS = {
  Common: "#8b94a0",
  Uncommon: "#4be3ff",
  Rare: "#a78bfa",
  Epic: "#ff3d8b",
  Legendary: "#ffd166",
  Mythic: "#ff00ff",
};

export const ARMOR_PIECES = [
  // ============ COMMON (1-10) ============
  {
    id: "initiate",
    name: "Initiate Plate",
    rarity: "Common",
    buff: { health: 50 },
    debuff: { speed: 0.95 },
    colors: { body: "#6b7280", accent: "#9ca3af", glow: "#cbd5e1" },
    price: 80,
    unlock: { kind: "collectible", target: 1, value: 3 },
    description: "Starter plating. Modest HP, slight speed penalty.",
  },
  {
    id: "scout",
    name: "Scout Harness",
    rarity: "Common",
    buff: { speed: 1.08 },
    debuff: { health: -40 },
    colors: { body: "#3b82f6", accent: "#60a5fa", glow: "#bfdbfe" },
    price: 100,
    unlock: { kind: "collectible", target: 1, value: 5 },
    description: "Lightweight frame. Faster movement, lower HP.",
  },
  {
    id: "bulwark",
    name: "Bulwark Vest",
    rarity: "Common",
    buff: { health: 80 },
    debuff: { speed: 0.92 },
    colors: { body: "#475569", accent: "#94a3b8", glow: "#e2e8f0" },
    price: 120,
    unlock: { kind: "collectible", target: 2, value: 3 },
    description: "Heavy plates. More HP, slower movement.",
  },
  {
    id: "sprinter",
    name: "Sprintweave",
    rarity: "Common",
    buff: { speed: 1.12 },
    debuff: { health: -60 },
    colors: { body: "#10b981", accent: "#34d399", glow: "#a7f3d0" },
    price: 140,
    unlock: { kind: "collectible", target: 2, value: 5 },
    description: "Aerodynamic weave. Fastest of the common set.",
  },
  {
    id: "glowmail",
    name: "Glowmail",
    rarity: "Common",
    buff: { energy: 20 },
    debuff: { fireRate: 0.96 },
    colors: { body: "#06b6d4", accent: "#22d3ee", glow: "#67e8f9" },
    price: 110,
    unlock: { kind: "collectible", target: 3, value: 3 },
    description: "Luminescent alloy. Extra energy, slower fire.",
  },
  {
    id: "ironshell",
    name: "Ironshell",
    rarity: "Common",
    buff: { health: 60 },
    debuff: { dash: 0.94 },
    colors: { body: "#78716c", accent: "#a8a29e", glow: "#d6d3d1" },
    price: 90,
    unlock: { kind: "collectible", target: 3, value: 5 },
    description: "Cast iron plating. Sturdy but sluggish dash.",
  },
  {
    id: "novaweave",
    name: "Novaweave",
    rarity: "Common",
    buff: { fireRate: 1.08 },
    debuff: { health: -30 },
    colors: { body: "#f59e0b", accent: "#fbbf24", glow: "#fcd34d" },
    price: 130,
    unlock: { kind: "collectible", target: 4, value: 3 },
    description: "Conductive threads. Faster firing, lighter frame.",
  },
  {
    id: "voidmail",
    name: "Voidmail",
    rarity: "Common",
    buff: { dash: 1.10 },
    debuff: { health: -40 },
    colors: { body: "#4f46e5", accent: "#818cf8", glow: "#a5b4fc" },
    price: 150,
    unlock: { kind: "collectible", target: 4, value: 5 },
    description: "Void-infused fabric. Longer dash, fragile HP.",
  },
  {
    id: "sunplate",
    name: "Sunplate",
    rarity: "Common",
    buff: { health: 70 },
    debuff: { speed: 0.96 },
    colors: { body: "#ef4444", accent: "#f87171", glow: "#fca5a5" },
    price: 100,
    unlock: { kind: "collectible", target: 5, value: 3 },
    description: "Solar-forged steel. Balanced HP and speed.",
  },
  {
    id: "stormweave",
    name: "Stormweave",
    rarity: "Common",
    buff: { speed: 1.06 },
    debuff: { health: -50 },
    colors: { body: "#6366f1", accent: "#818cf8", glow: "#c7d2fe" },
    price: 110,
    unlock: { kind: "collectible", target: 5, value: 5 },
    description: "Thunder-threaded cloth. Quick on your feet.",
  },

  // ============ UNCOMMON (11-25) ============
  {
    id: "warden",
    name: "Warden Cuirass",
    rarity: "Uncommon",
    buff: { health: 120 },
    debuff: { speed: 0.90 },
    colors: { body: "#1e293b", accent: "#64748b", glow: "#94a3b8" },
    price: 200,
    unlock: { kind: "rank", target: 1, value: "A" },
    description: "Guard-grade armor. High HP, noticeably slower.",
  },
  {
    id: "ranger",
    name: "Ranger Cloak",
    rarity: "Uncommon",
    buff: { speed: 1.18 },
    debuff: { health: -90 },
    colors: { body: "#15803d", accent: "#4ade80", glow: "#bbf7d0" },
    price: 220,
    unlock: { kind: "rank", target: 2, value: "A" },
    description: "Silent woodland gear. Swift but fragile.",
  },
  {
    id: "cannonmail",
    name: "Cannonmail",
    rarity: "Uncommon",
    buff: { damage: 1.12 },
    debuff: { fireRate: 0.94 },
    colors: { body: "#92400e", accent: "#d97706", glow: "#fcd34d" },
    price: 240,
    unlock: { kind: "rank", target: 3, value: "A" },
    description: "Reinforced for heavy weapons. Hard hits, slow fire.",
  },
  {
    id: "dashmail",
    name: "Dashmail",
    rarity: "Uncommon",
    buff: { dash: 1.20 },
    debuff: { health: -70 },
    colors: { body: "#7c3aed", accent: "#a855f7", glow: "#d8b4fe" },
    price: 210,
    unlock: { kind: "rank", target: 4, value: "A" },
    description: "Dash-optimized plating. Extended dash range.",
  },
  {
    id: "bulwarkplus",
    name: "Bulwark+",
    rarity: "Uncommon",
    buff: { health: 150 },
    debuff: { speed: 0.88 },
    colors: { body: "#334155", accent: "#cbd5e1", glow: "#f1f5f9" },
    price: 260,
    unlock: { kind: "rank", target: 5, value: "A" },
    description: "Upgraded bulwark. Substantial HP boost.",
  },
  {
    id: "energize",
    name: "Energize Suit",
    rarity: "Uncommon",
    buff: { energy: 50 },
    debuff: { fireRate: 0.92 },
    colors: { body: "#0891b2", accent: "#06b6d4", glow: "#22d3ee" },
    price: 230,
    unlock: { kind: "collectible", target: 6, value: 5 },
    description: "Capacitor-weave. Large energy reserve.",
  },
  {
    id: "jumpmail",
    name: "Jumpmail",
    rarity: "Uncommon",
    buff: { jump: 1.12 },
    debuff: { health: -60 },
    colors: { body: "#db2777", accent: "#f472b6", glow: "#fbcfe8" },
    price: 200,
    unlock: { kind: "collectible", target: 6, value: 3 },
    description: "Spring-loaded plates. Higher jumps.",
  },
  {
    id: "irondash",
    name: "Iron Dash",
    rarity: "Uncommon",
    buff: { dash: 1.15 },
    debuff: { speed: 0.94 },
    colors: { body: "#475569", accent: "#e2e8f0", glow: "#f8fafc" },
    price: 190,
    unlock: { kind: "collectible", target: 7, value: 5 },
    description: "Dash-focused ironwork. Long dash, slower run.",
  },
  {
    id: "firestorm",
    name: "Firestorm",
    rarity: "Uncommon",
    buff: { fireRate: 1.15 },
    debuff: { health: -80 },
    colors: { body: "#b91c1c", accent: "#ef4444", glow: "#fca5a5" },
    price: 250,
    unlock: { kind: "collectible", target: 7, value: 3 },
    description: "Heat-treated alloy. Rapid fire, low HP.",
  },
  {
    id: "voidweave",
    name: "Voidweave",
    rarity: "Uncommon",
    buff: { dash: 1.18 },
    debuff: { health: -80 },
    colors: { body: "#312e81", accent: "#6366f1", glow: "#818cf8" },
    price: 220,
    unlock: { kind: "collectible", target: 8, value: 5 },
    description: "Void-touched threads. Extended dash, fragile.",
  },
  {
    id: "solarplate",
    name: "Solar Plate",
    rarity: "Uncommon",
    buff: { health: 100 },
    debuff: { speed: 0.93 },
    colors: { body: "#dc2626", accent: "#f87171", glow: "#fca5a5" },
    price: 180,
    unlock: { kind: "collectible", target: 8, value: 3 },
    description: "Solar alloy. Good HP, moderate speed penalty.",
  },
  {
    id: "thunderclad",
    name: "Thunderclad",
    rarity: "Uncommon",
    buff: { speed: 1.15 },
    debuff: { health: -80 },
    colors: { body: "#1e3a8a", accent: "#3b82f6", glow: "#60a5fa" },
    price: 210,
    unlock: { kind: "collectible", target: 9, value: 5 },
    description: "Storm-forged plating. Swift and shocking.",
  },
  {
    id: "ammunition",
    name: "Ammunition Vest",
    rarity: "Uncommon",
    buff: { fireRate: 1.10 },
    debuff: { health: -50 },
    colors: { body: "#713f12", accent: "#a16207", glow: "#d97706" },
    price: 200,
    unlock: { kind: "collectible", target: 9, value: 3 },
    description: "Bandolier-style plates. Faster weapon cycling.",
  },
  {
    id: "phasemail",
    name: "Phasemail",
    rarity: "Uncommon",
    buff: { dash: 1.12 },
    debuff: { health: -50 },
    colors: { body: "#5b21b6", accent: "#a78bfa", glow: "#c4b5fd" },
    price: 190,
    unlock: { kind: "rank", target: 6, value: "B" },
    description: "Phase-shifted fabric. Slightly longer dash.",
  },
  {
    id: "aegis",
    name: "Aegis Cuirass",
    rarity: "Uncommon",
    buff: { health: 110 },
    debuff: { speed: 0.95 },
    colors: { body: "#0f172a", accent: "#334155", glow: "#64748b" },
    price: 230,
    unlock: { kind: "rank", target: 7, value: "B" },
    description: "Guardian armor. Solid HP protection.",
  },
  {
    id: "skywalk",
    name: "Skywalk Suit",
    rarity: "Uncommon",
    buff: { jump: 1.15 },
    debuff: { health: -70 },
    colors: { body: "#2563eb", accent: "#3b82f6", glow: "#bfdbfe" },
    price: 200,
    unlock: { kind: "rank", target: 8, value: "B" },
    description: "Light gear for aerial movement.",
  },

  // ============ RARE (26-37) ============
  {
    id: "paladin",
    name: "Paladin Plate",
    rarity: "Rare",
    buff: { health: 200 },
    debuff: { speed: 0.85 },
    colors: { body: "#78350f", accent: "#d97706", glow: "#fbbf24" },
    price: 400,
    unlock: { kind: "rank", target: 3, value: "S" },
    description: "Knight-grade armor. Massive HP, slow movement.",
  },
  {
    id: "zephyr",
    name: "Zephyr Wrap",
    rarity: "Rare",
    buff: { speed: 1.25 },
    debuff: { health: -120 },
    colors: { body: "#14532d", accent: "#22c55e", glow: "#4ade80" },
    price: 420,
    unlock: { kind: "rank", target: 4, value: "S" },
    description: "Wind-silk wrap. Very fast, very fragile.",
  },
  {
    id: "battlemage",
    name: "Battlemage Robes",
    rarity: "Rare",
    buff: { energy: 80 },
    debuff: { fireRate: 0.90 },
    colors: { body: "#4338ca", accent: "#6366f1", glow: "#818cf8" },
    price: 440,
    unlock: { kind: "rank", target: 5, value: "S" },
    description: "Arcane fabric. Large energy, slow fire.",
  },
  {
    id: "shadowmail",
    name: "Shadowmail",
    rarity: "Rare",
    buff: { dash: 1.30 },
    debuff: { health: -100 },
    colors: { body: "#1e1b4b", accent: "#4f46e5", glow: "#6366f1" },
    price: 410,
    unlock: { kind: "rank", target: 6, value: "S" },
    description: "Shadow-woven plates. Longest dash of rare set.",
  },
  {
    id: "dragonscale",
    name: "Dragonscale",
    rarity: "Rare",
    buff: { health: 180 },
    debuff: { speed: 0.87 },
    colors: { body: "#7f1d1d", accent: "#ef4444", glow: "#f87171" },
    price: 430,
    unlock: { kind: "rank", target: 7, value: "S" },
    description: "Dragonhide plating. Heavy protection.",
  },
  {
    id: "voidplate",
    name: "Void Plate",
    rarity: "Rare",
    buff: { dash: 1.25 },
    debuff: { health: -90 },
    colors: { body: "#3730a3", accent: "#4f46e5", glow: "#818cf8" },
    price: 400,
    unlock: { kind: "rank", target: 8, value: "S" },
    description: "Void-forged steel. Long dash, low HP.",
  },
  {
    id: "sunforged",
    name: "Sunforged Mail",
    rarity: "Rare",
    buff: { fireRate: 1.20 },
    debuff: { health: -90 },
    colors: { body: "#b45309", accent: "#d97706", glow: "#fbbf24" },
    price: 420,
    unlock: { kind: "rank", target: 9, value: "S" },
    description: "Solar-forged links. Fastest fire of rare set.",
  },
  {
    id: "astralweave",
    name: "Astral Weave",
    rarity: "Rare",
    buff: { jump: 1.20 },
    debuff: { health: -100 },
    colors: { body: "#581c87", accent: "#7c3aed", glow: "#a78bfa" },
    price: 410,
    unlock: { kind: "rank", target: 10, value: "S" },
    description: "Star-threaded cloth. Higher jumps.",
  },
  {
    id: "bulwarkprime",
    name: "Bulwark Prime",
    rarity: "Rare",
    buff: { health: 220 },
    debuff: { speed: 0.83 },
    colors: { body: "#17202a", accent: "#34495e", glow: "#566573" },
    price: 450,
    unlock: { kind: "collectible", target: 10, value: 6 },
    description: "Ultimate bulwark. Massive HP.",
  },
  {
    id: "fluxmail",
    name: "Fluxmail",
    rarity: "Rare",
    buff: { energy: 70 },
    debuff: { speed: 0.94 },
    colors: { body: "#0f766e", accent: "#14b8a6", glow: "#2dd4bf" },
    price: 390,
    unlock: { kind: "collectible", target: 10, value: 5 },
    description: "Flux-capacitor weave. Extra energy.",
  },
  {
    id: "voidshard",
    name: "Void Shard Armor",
    rarity: "Rare",
    buff: { dash: 1.22 },
    debuff: { health: -85 },
    colors: { body: "#2e1065", accent: "#5b21b6", glow: "#7c3aed" },
    price: 380,
    unlock: { kind: "collectible", target: 6, value: 6 },
    description: "Void crystal plating. Long dash.",
  },
  {
    id: "solarmantle",
    name: "Solar Mantle",
    rarity: "Rare",
    buff: { health: 150 },
    debuff: { speed: 0.91 },
    colors: { body: "#991b1b", accent: "#ef4444", glow: "#f87171" },
    price: 370,
    unlock: { kind: "collectible", target: 7, value: 6 },
    description: "Solar-threaded mantle. Balanced defense.",
  },

  // ============ EPIC (38-45) ============
  {
    id: "titan",
    name: "Titan Plate",
    rarity: "Epic",
    buff: { health: 300 },
    debuff: { speed: 0.80 },
    colors: { body: "#111827", accent: "#374151", glow: "#6b7280" },
    price: 700,
    unlock: { kind: "rank", target: 6, value: "SS" },
    description: "Titan-grade armor. Colossal HP, very slow.",
  },
  {
    id: "windwalker",
    name: "Windwalker Silk",
    rarity: "Epic",
    buff: { speed: 1.35 },
    debuff: { health: -160 },
    colors: { body: "#065f46", accent: "#10b981", glow: "#34d399" },
    price: 720,
    unlock: { kind: "rank", target: 7, value: "SS" },
    description: "Wind-woven silk. Extremely fast, glass cannon.",
  },
  {
    id: "arcanemail",
    name: "Arcanemail",
    rarity: "Epic",
    buff: { energy: 120 },
    debuff: { fireRate: 0.86 },
    colors: { body: "#312e81", accent: "#4f46e5", glow: "#6366f1" },
    price: 740,
    unlock: { kind: "rank", target: 8, value: "SS" },
    description: "Arcane plating. Huge energy, slow fire.",
  },
  {
    id: "voidwalker",
    name: "Voidwalker",
    rarity: "Epic",
    buff: { dash: 1.40 },
    debuff: { health: -140 },
    colors: { body: "#1e1b4b", accent: "#312e81", glow: "#4f46e5" },
    price: 710,
    unlock: { kind: "rank", target: 9, value: "SS" },
    description: "Void-walker gear. Extreme dash range.",
  },
  {
    id: "sunbreak",
    name: "Sunbreak Armor",
    rarity: "Epic",
    buff: { fireRate: 1.25 },
    debuff: { health: -130 },
    colors: { body: "#7c2d12", accent: "#b45309", glow: "#d97706" },
    price: 730,
    unlock: { kind: "rank", target: 10, value: "SS" },
    description: "Sunbreak plating. Fastest fire of epic set.",
  },
  {
    id: "dragonlord",
    name: "Dragonlord Scale",
    rarity: "Epic",
    buff: { health: 280 },
    debuff: { speed: 0.82 },
    colors: { body: "#451a03", accent: "#78350f", glow: "#d97706" },
    price: 750,
    unlock: { kind: "collectible", target: 8, value: 6 },
    description: "Ancient dragon scales. Near-titan HP.",
  },
  {
    id: "voidreaver",
    name: "Void Reaver",
    rarity: "Epic",
    buff: { dash: 1.35 },
    debuff: { health: -120 },
    colors: { body: "#111827", accent: "#4f46e5", glow: "#818cf8" },
    price: 690,
    unlock: { kind: "collectible", target: 9, value: 6 },
    description: "Reaver-grade void armor. Long dash.",
  },
  {
    id: "astralknight",
    name: "Astral Knight",
    rarity: "Epic",
    buff: { health: 260 },
    debuff: { speed: 0.84 },
    colors: { body: "#2d1b69", accent: "#5b21b6", glow: "#7c3aed" },
    price: 680,
    unlock: { kind: "collectible", target: 10, value: 6 },
    description: "Astral-forged knight armor.",
  },

  // ============ LEGENDARY (46-49) ============
  {
    id: "voidemperor",
    name: "Void Emperor",
    rarity: "Legendary",
    buff: { dash: 1.50, energy: 100 },
    debuff: { health: -200, fireRate: 0.90 },
    colors: { body: "#0f172a", accent: "#a855f7", glow: "#d8b4fe" },
    price: 1200,
    unlock: { kind: "rank", target: 10, value: "VOID" },
    description: "Emperor's void armor. Extreme dash + energy, costly HP.",
  },
  {
    id: "sundragon",
    name: "Sun Dragon Plate",
    rarity: "Legendary",
    buff: { health: 400 },
    debuff: { speed: 0.75 },
    colors: { body: "#7c2d12", accent: "#f59e0b", glow: "#fbbf24" },
    price: 1300,
    unlock: { kind: "collectible", target: 10, value: 6 },
    description: "Dragon-forged solar plate. Massive HP, very slow.",
  },
  {
    id: "chrono",
    name: "Chrono Weave",
    rarity: "Legendary",
    buff: { fireRate: 1.30, dash: 1.25 },
    debuff: { health: -180 },
    colors: { body: "#1e293b", accent: "#22d3ee", glow: "#67e8f9" },
    price: 1250,
    unlock: { kind: "rank", target: 9, value: "VOID" },
    description: "Time-woven fabric. Fast fire and dash.",
  },
  {
    id: "starfall",
    name: "Starfall Armor",
    rarity: "Legendary",
    buff: { health: 350, energy: 80 },
    debuff: { speed: 0.80, fireRate: 0.92 },
    colors: { body: "#1e1b4b", accent: "#a78bfa", glow: "#c4b5fd" },
    price: 1350,
    unlock: { kind: "collectible", target: 6, value: 6 },
    description: "Star-forged armor. High HP and energy.",
  },

  // ============ MYTHIC (50) ============
  {
    id: "resonance",
    name: "Resonance Prime",
    rarity: "Mythic",
    buff: { health: 200, speed: 1.10, dash: 1.30, fireRate: 1.10, energy: 60 },
    debuff: { jump: 0.92 },
    colors: { body: "#7c3aed", accent: "#22d3ee", glow: "#ffffff" },
    price: 0,
    unlock: { kind: "rank", target: 10, value: "VOID" },
    description: "The ultimate armor. All stats boosted, no orb cost — VOID rank only.",
  },
];

/** Armor piece lookup by id. */
export function getArmorPiece(id) {
  return ARMOR_PIECES.find((a) => a.id === id) || null;
}

/** All armor piece ids. */
export const ARMOR_IDS = ARMOR_PIECES.map((a) => a.id);

/** Count of armor pieces. */
export const ARMOR_PIECE_COUNT = ARMOR_PIECES.length;

/** Get armor pieces filtered by rarity. */
export function getArmorsByRarity(rarity) {
  return ARMOR_PIECES.filter((a) => a.rarity === rarity);
}

/** Get armor pieces grouped by rarity. */
export function getArmorsGroupedByRarity() {
  return ARMOR_RARITY_ORDER.reduce((acc, rarity) => {
    acc[rarity] = getArmorsByRarity(rarity);
    return acc;
  }, {});
}

/** Compute an effective price: base price adjusted by rarity tier. */
export function getArmorPrice(armorId) {
  const piece = getArmorPiece(armorId);
  if (!piece) return 0;
  const rarityMult = { Common: 1.0, Uncommon: 1.25, Rare: 1.5, Epic: 2.0, Legendary: 3.0, Mythic: 5.0 }[piece.rarity] || 1.0;
  return Math.round(piece.price * rarityMult);
}

/** Check if an armor piece is unlocked in the save (rank or collectible condition). */
export function isArmorUnlocked(save, armorId) {
  if (!save) return false;
  const piece = getArmorPiece(armorId);
  if (!piece) return false;
  const unlocked = save.unlockedArmors || [];
  if (unlocked.includes(armorId)) return true;
  const { kind, target, value } = piece.unlock;
  if (kind === "rank") {
    const rank = save.storyRanks?.[target];
    if (!rank) return false;
    const order = { D: 1, C: 2, B: 3, A: 4, S: 5, SS: 6, VOID: 7 };
    return order[rank] >= (order[value] || 0);
  }
  if (kind === "collectible") {
    const stars = (save.stars?.[target] || []).filter(Boolean).length;
    return stars >= value;
  }
  return false;
}

/** Get all unlocked armor ids for a save. */
export function getUnlockedArmors(save) {
  if (!save) return [];
  return ARMOR_IDS.filter((id) => isArmorUnlocked(save, id));
}

/** Check if an armor piece is owned (unlocked) by the player. */
export function isArmorOwned(save, armorId) {
  return isArmorUnlocked(save, armorId);
}
