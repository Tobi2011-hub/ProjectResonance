/**
 * Startup & ?validate cross-reference data validator.
 * Checks that all IDs referenced by levels, enemies, bosses, weapons, abilities, and modes exist.
 */
import {
  ARCADE_MODES,
  BOSS_STATS,
  ENEMY_STATS,
  STAGE_PAR_TIMES,
  WEAPON_SYNERGIES,
  WEAPONS as BALANCE_WEAPONS,
} from "./balance";
import { EXTRA_MODES } from "./modes";
import { ABILITIES, SECRET_ABILITIES, WEAPONS } from "../game/core";
import { CHALLENGE_WEAPONS, SECRET_WEAPONS } from "../game/weapons";
import { ENEMY_VARIANTS } from "../game/entities";
import { CHALLENGES } from "../game/challenges";
import { LEVELS } from "../game/world";

export function validateGameData({ verbose = false } = {}) {
  const missing = [];
  const addMissing = (source, kind, id) => {
    missing.push({ source, kind, id });
  };

  const enemyIds = new Set([...Object.keys(ENEMY_STATS || {}), ...Object.keys(ENEMY_VARIANTS || {})]);
  const bossIds = new Set(Object.keys(BOSS_STATS || {}));
  const weaponIds = new Set([
    ...Object.keys(WEAPONS || {}),
    ...Object.keys(BALANCE_WEAPONS || {}),
    ...Object.keys(SECRET_WEAPONS || {}),
    ...Object.keys(CHALLENGE_WEAPONS || {}),
  ]);
  const abilityIds = new Set(Object.keys(ABILITIES || {}));
  const levelIds = new Set((LEVELS || []).map((l) => l.id));

  // 1. Levels -> enemy types, boss types, par times
  for (const level of LEVELS || []) {
    if (!(level.id in (STAGE_PAR_TIMES || {}))) {
      addMissing(`level:${level.id}`, "parTime", level.id);
    }
    for (const enemy of level.enemies || []) {
      const type = Array.isArray(enemy) ? enemy[2] : enemy?.type;
      if (type && !enemyIds.has(type)) {
        addMissing(`level:${level.id}`, "enemy", type);
      }
    }
    if (level.boss?.type && !bossIds.has(level.boss.type)) {
      addMissing(`level:${level.id}`, "boss", level.boss.type);
    }
  }

  // 2. Challenges -> enemyPool, bossType
  for (const ch of CHALLENGES || []) {
    for (const type of ch.enemyPool || []) {
      if (!enemyIds.has(type)) addMissing(`challenge:${ch.id}`, "enemy", type);
    }
    if (ch.bossType && !bossIds.has(ch.bossType)) {
      addMissing(`challenge:${ch.id}`, "boss", ch.bossType);
    }
  }

  // 3. Weapons & Synergies -> weapon IDs, secret stage IDs
  for (const [id, w] of Object.entries(BALANCE_WEAPONS || {})) {
    if (!weaponIds.has(id)) addMissing(`balance.weapons`, "weapon", id);
    if (w?.unlockStage && !levelIds.has(w.unlockStage)) {
      addMissing(`weapon:${id}`, "level", w.unlockStage);
    }
  }
  for (const syn of Object.values(WEAPON_SYNERGIES || {})) {
    for (const wid of syn?.weapons || []) {
      if (!weaponIds.has(wid)) addMissing(`synergy:${syn.name || "unknown"}`, "weapon", wid);
    }
  }

  // 4. Secret abilities -> ability IDs and stage IDs
  for (const [stageIdStr, abilityId] of Object.entries(SECRET_ABILITIES || {})) {
    const stageId = Number(stageIdStr);
    if (!levelIds.has(stageId)) addMissing(`SECRET_ABILITIES`, "level", stageId);
    if (!abilityIds.has(abilityId)) addMissing(`SECRET_ABILITIES:${stageId}`, "ability", abilityId);
  }

  // 5. Modes -> route and id checks
  for (const mode of EXTRA_MODES || []) {
    if (!mode?.id) addMissing("EXTRA_MODES", "modeId", String(mode?.name || "unnamed"));
    if (!mode?.route) addMissing(`mode:${mode?.id || "unknown"}`, "route", "missing");
  }
  for (const [id, mode] of Object.entries(ARCADE_MODES || {})) {
    if (!mode?.name) addMissing(`ARCADE_MODES:${id}`, "modeName", id);
  }

  if (missing.length > 0) {
    console.warn(`[validateGameData] Found ${missing.length} missing reference(s):`, missing);
  } else if (verbose) {
    console.info("[validateGameData] All level, enemy, boss, weapon, ability, and mode references are valid.");
  }

  return { ok: missing.length === 0, missing };
}
