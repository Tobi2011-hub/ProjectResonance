/**
 * FILE: src/data/saveMigration.js
 * PURPOSE: Versioned save-schema migration for Project: Resonance — Eclipse Console.
 *          Never wipes player progress; always merges old saves into the new schema.
 * DEPENDS ON: src/data/balance.js (BALANCE_VERSION)
 */

import { BALANCE_VERSION } from "./balance.js";

/** Current save schema version. Increment when the save shape changes.
 *  unit: integer; safe range: 1..99. */
export const SAVE_SCHEMA_VERSION = 3;

/** The v3 default save. Mirrors core.js's v2 shape and adds rank/economy/mode fields.
 *  Any field missing from an old save is filled from here. */
export function createDefaultSave() {
  return {
    version: SAVE_SCHEMA_VERSION,
    character: 0,
    armor: { body: "#4be3ff", accent: "#ff3d8b", glow: "#fff6c9" },
    primary: "buster",
    secondary: "blade",
    highestStage: 1,
    cleared: [],
    storyRanks: {},
    stageRecords: {},
    secrets: [],
    stars: {},
    abilities: {},
    abilityLoadout: [],
    collectedCoins: {},
    orbs: 0,
    unlockedCharacters: [],
    unlockedPalettes: [],
    unlockedWeapons: [],
    unlockedArmors: [],
    equippedArmorId: null,
    stageLoadout: {
      primary: "buster",
      secondary: "blade",
      character: 0,
      armor: { body: "#4be3ff", accent: "#ff3d8b", glow: "#fff6c9" },
      equippedArmorId: null,
      abilityLoadout: [],
      presets: [{}, {}, {}],
      copiedFromStoryAt: null,
    },
    challengeEmblems: [],
    challengeSRanks: {},
    challengeRanks: {},
    challengeVersion: 2,
    arcadeEmblem: false,
    voidRifts: {},
    voidStoryRanks: {},
    voidStageRecords: {},
    voidEmblem: false,
    voidGaugeUnlocked: false,
    checkpoint: null,
    difficulty: "normal",
    // ---- v3 additions (rank, career, modes, cheats) ----
    playerRank: { level: 1, points: 0 },
    careerStats: {
      totalStars: 0,
      totalClears: 0,
      bossDefeats: 0,
      secretsFound: 0,
      playtimeSeconds: 0,
      dailyClears: 0,
      achievements: [],
    },
    modeRecords: {
      arcade: { bestScore: 0, bestWave: 0, bestRankPerStage: {} },
      challenge: { bestScore: 0, starsPerStage: {}, totalStars: 0 },
      survival: { bestWave: 0, bestScore: 0 },
      bossRush: { bestTimePerBoss: {}, totalTime: 0 },
    },
    cheatFlags: { usedThisRun: false, activeCodes: [] },
    weaponLevels: {},
    secretsFound8: [],
    settings: {
      master: 0.9,
      music: 0.6,
      sfx: 0.8,
      sfxIntensity: "normal",
      shake: true,
      touchControls: true,
      touchControlMode: "joystick",
      mobileOrientation: "landscape",
      highContrast: false,
      backgrounds: { menu: "blue", map: "purple", shop: "purple" },
      hud: { scale: "standard", accent: "cyan", opacity: 0.92 },
      controls: { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown", jump: "Space", fire: "KeyZ", dash: "KeyX", parry: "KeyV", swap: "KeyC", reload: "KeyR" },
    },
    savedAt: null,
  };
}

/** Deep-merge defaults into save, preserving all existing values.
 *  unit: object -> object. Never deletes unknown fields. */
export function mergeDefaults(save, defaults) {
  const result = { ...defaults };
  for (const key of Object.keys(save)) {
    if (save[key] !== undefined && save[key] !== null) {
      if (typeof save[key] === "object" && !Array.isArray(save[key]) && typeof result[key] === "object") {
        result[key] = mergeDefaults(save[key], result[key]);
      } else {
        result[key] = save[key];
      }
    }
  }
  return result;
}

/** Migrate a raw parsed save (any version) to the current schema version.
 *  unit: object -> object. Never wipes progress. */
export function migrateSave(raw) {
  if (!raw || typeof raw !== "object") return createDefaultSave();

  let version = Number(raw.version) || 1;
  let save = { ...raw };

  // --- v1 -> v2: rename legacy weapon ids, clamp values ---
  if (version < 2) {
    save = migrateV1toV2(save);
    version = 2;
  }

  // --- v2 -> v3: add rank/career/mode/cheat fields ---
  if (version < 3) {
    save = migrateV2toV3(save);
    version = 3;
  }

  save.version = SAVE_SCHEMA_VERSION;
  // Fill any brand-new fields with defaults without touching existing data.
  save = mergeDefaults(save, createDefaultSave());
  return save;
}

/** Legacy migration: v1 -> v2. Renames old weapon ids, clamps stars/ranks. */
function migrateV1toV2(save) {
  const migrateWeaponId = (id) => ({ scatter: "cyclone", nova: "seeker" }[id] || id);
  save.primary = migrateWeaponId(save.primary);
  save.secondary = migrateWeaponId(save.secondary);
  save.unlockedWeapons = Array.isArray(save.unlockedWeapons)
    ? [...new Set(save.unlockedWeapons.map(migrateWeaponId))]
    : [];
  save.cleared = Array.isArray(save.cleared) ? save.cleared : [];
  save.storyRanks = save.storyRanks && typeof save.storyRanks === "object"
    ? Object.fromEntries(Object.entries(save.storyRanks).filter(([stage, grade]) =>
      ["D", "C", "B", "A", "S", "SS", "VOID"].includes(grade)))
    : {};
  return save;
}

/** Legacy migration: v2 -> v3. Adds new fields with safe defaults. */
function migrateV2toV3(save) {
  save.difficulty = save.difficulty || "normal";
  save.playerRank = save.playerRank || { level: 1, points: 0 };
  save.careerStats = save.careerStats || {
    totalStars: 0, totalClears: 0, bossDefeats: 0, secretsFound: 0,
    playtimeSeconds: 0, dailyClears: 0, achievements: [],
  };
  save.modeRecords = save.modeRecords || {
    arcade: { bestScore: 0, bestWave: 0, bestRankPerStage: {} },
    challenge: { bestScore: 0, starsPerStage: {}, totalStars: 0 },
    survival: { bestWave: 0, bestScore: 0 },
    bossRush: { bestTimePerBoss: {}, totalTime: 0 },
  };
  save.cheatFlags = save.cheatFlags || { usedThisRun: false, activeCodes: [] };
  save.weaponLevels = save.weaponLevels || {};
  save.secretsFound8 = save.secretsFound8 || [];
  return save;
}