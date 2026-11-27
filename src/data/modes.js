/**
 * MODE REGISTRY — defines all extra game modes (non-Main, non-Arcade, non-Challenge).
 * Single source of truth for extra modes. Adding a mode = one entry here.
 * Each entry: id, name, icon, description, unlock condition, best score/rank, route path, options, NEW badge.
 */
import { Repeat, Clock, Skull, Zap, Flag, Crown, Target, BookOpen, Heart, RotateCcw } from "lucide-react";

/**
 * Extra game modes registry
 * @type {Array<Object>}
 */
export const EXTRA_MODES = [
  {
    id: "timeTrial",
    name: "Time Trial",
    icon: Clock,
    description: "Pure speedrun mode. One life, death adds penalty. Ghost replay of best run. Splits at checkpoints.",
    unlock: (save) => !!save, // Requires a save
    route: "/timetrial",
    options: {
      showGhost: true,
      autoSplits: true,
      deathPenalty: 10, // seconds
      leaderboardTiers: { platinum: 0.7, gold: 0.85, silver: 1.0, bronze: 1.2 },
    },
    bestScore: (save) => {
      // Return best time across all stages
      if (!save?.stageRecords) return null;
      let best = null;
      Object.values(save.stageRecords).forEach((r) => {
        if (r.time && (!best || r.time < best)) best = r.time;
      });
      return best ? `${Math.floor(best / 60)}:${String(best % 60).padStart(2, "0")}` : null;
    },
    rank: (save) => {
      // Highest tier achieved
      if (!save?.stageRecords) return null;
      let bestTier = "bronze";
      Object.values(save.stageRecords).forEach((r) => {
        if (r.tier && ["platinum", "gold", "silver"].includes(r.tier)) {
          if (r.tier === "platinum") bestTier = "platinum";
          else if (r.tier === "gold" && bestTier !== "platinum") bestTier = "gold";
          else if (r.tier === "silver" && bestTier === "bronze") bestTier = "silver";
        }
      });
      return bestTier.toUpperCase();
    },
    isNew: false, // Set to true for newly added modes
  },
  {
    id: "training",
    name: "Training Grounds",
    icon: Target,
    description: "Full ability access, infinite resources, enemy spawner, frame data, boss practice, combo dummy, recording.",
    unlock: (save) => !!save,
    route: "/training",
    options: {
      infiniteHealth: true,
      infiniteEnergy: true,
      infiniteAmmo: true,
      showHitboxes: true,
      showFrameData: true,
      maxEnemies: 10,
      availableTypes: ["rusher", "shielded", "flyer", "tank", "ranged", "support", "explosive", "summoner"],
      availableAffixes: ["armored", "regenerating", "explosive", "shielded", "swift", "berserk"],
      bossPractice: { availableBosses: ["voidCore", "eclipseHeart"] },
    },
    bestScore: () => null, // No scoring in training
    rank: () => null,
    isNew: false,
  },
  {
    id: "weekly",
    name: "Weekly Challenge",
    icon: Flag,
    description: "Rotating weekly modifiers. One seed for all players. Global leaderboard resets every Monday.",
    unlock: (save) => !!save,
    route: "/weekly",
    options: {
      stages: 5,
      lives: 3,
      continues: 1,
      modifierPool: [
        { id: "enemyHpMult", name: "TOUGH ENEMIES", desc: "Enemy HP ×1.5", enemyHpMult: 1.5 },
        { id: "enemySpeedMult", name: "SPEED DEMONS", desc: "Enemy speed ×1.3", enemySpeedMult: 1.3 },
        { id: "enemyDmgMult", name: "HIT HARDER", desc: "Enemy damage ×1.5", enemyDmgMult: 1.5 },
        { id: "forcedAffix", name: "ELITE ONLY", desc: "All enemies have an affix", forcedAffix: true },
        { id: "mirrorStage", name: "MIRROR WORLD", desc: "Stages flipped horizontally", mirrorStage: true },
        { id: "bossesOnly", name: "BOSS GAUNTLET", desc: "No regular enemies, only bosses", bossesOnly: true },
        { id: "disableDash", name: "NO DASH", desc: "Dash ability disabled", disableDash: true },
        { id: "noAbilities", name: "NO ABILITIES", desc: "All abilities disabled", noAbilities: true },
        { id: "ammoMult", name: "SCARCE AMMO", desc: "Ammo ×0.5", ammoMult: 0.5 },
        { id: "disableReload", name: "NO RELOAD", desc: "Reload ability disabled", disableReload: true },
        { id: "playerHpMult", name: "FRAGILE", desc: "Player HP ×0.7", playerHpMult: 0.7 },
        { id: "playerDmgMult", name: "WEAKENED", desc: "Player damage ×0.7", playerDmgMult: 0.7 },
        { id: "disableHealing", name: "NO HEALING", desc: "All healing disabled", disableHealing: true },
      ],
      scoreWeights: { time: 1.0, damageTaken: 1.0, kills: 1.0, combo: 1.0, parryDodge: 1.0 },
      ranks: { VICTOR: 8000, CHAMPION: 6000, CONTENDER: 4000, PARTICIPANT: 0 },
    },
    bestScore: (save) => {
      if (!save?.weeklyResults) return null;
      const weeks = Object.values(save.weeklyResults);
      if (!weeks.length) return null;
      return Math.max(...weeks.map((w) => w.score || 0)).toLocaleString();
    },
    rank: (save) => {
      if (!save?.weeklyResults) return null;
      const currentWeek = getCurrentWeekNumber();
      const result = save.weeklyResults[currentWeek];
      return result?.rank || null;
    },
    isNew: false,
  },
  {
    id: "endlessSurvival",
    name: "Endless Survival",
    icon: Repeat,
    description: "Procedural endless stages. Difficulty scales forever. How long can you survive?",
    unlock: (save) => save?.arcadeEmblem === true, // Unlocked by Arcade Classic clear
    route: "/arcade?mode=endless",
    options: {
      baseLives: 3,
      stageEnemyHpMult: 1.08,
      stageEnemyDmgMult: 1.05,
      stageEnemySpeedMult: 1.02,
      stageScoreMult: 1.15,
    },
    bestScore: (save) => {
      // Would need arcade save tracking
      return save?.arcadeBestScore?.toLocaleString() || null;
    },
    rank: () => null,
    isNew: false,
  },
  {
    id: "bossRush",
    name: "Boss Rush",
    icon: Skull,
    description: "No regular enemies. Pure boss encounters back-to-back. Requires Void Core emblem.",
    unlock: (save) => save?.bossEmblems?.includes("voidCore") === true,
    route: "/arcade?mode=bossRush",
    options: {
      bossList: ["voidCore", "eclipseHeart"],
      lives: 3,
    },
    bestScore: (save) => save?.bossRushBestTime || null,
    rank: (save) => save?.bossEmblems?.includes("bossRush") ? "CLEARED" : null,
    isNew: false,
  },
  {
    id: "gauntlet",
    name: "Gauntlet",
    icon: Zap,
    description: "40% elite affix chance. Requires SS rank on all campaign stages. Ultimate test.",
    unlock: (save) => {
      if (!save?.stageRanks) return false;
      return Object.values(save.stageRanks).every((r) => ["S", "SS", "VOID"].includes(r));
    },
    route: "/arcade?mode=gauntlet",
    options: {
      stages: 12,
      lives: 2,
      eliteChance: 0.4,
    },
    bestScore: (save) => save?.gauntletBestScore?.toLocaleString() || null,
    rank: (save) => save?.gauntletEmblem ? "MASTER" : null,
    isNew: false,
  },
  {
    id: "dailyChallenge",
    name: "Daily Challenge",
    icon: BookOpen,
    description: "Same seed for all players. One attempt per day. Compete for daily leaderboard.",
    unlock: (save) => save?.arcadeEmblem === true,
    route: "/arcade?mode=daily",
    options: {
      stages: 10,
      lives: 3,
    },
    bestScore: (save) => save?.dailyBestScore?.toLocaleString() || null,
    rank: (save) => save?.dailyTop100 ? "TOP 100" : null,
    isNew: false,
  },
  {
    id: "mutatorRuns",
    name: "Mutator Runs",
    icon: RotateCcw,
    description: "Custom modifier combinations. Build your own challenge or play community seeds.",
    unlock: (save) => !!save,
    route: "/mutator",
    options: {
      // Custom mutator builder
    },
    bestScore: () => null,
    rank: () => null,
    isNew: true, // NEW badge for this mode
  },
];

/**
 * Get current ISO week number
 * @returns {number}
 */
function getCurrentWeekNumber() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now - start;
  const oneWeek = 7 * 24 * 60 * 60 * 1000;
  return Math.ceil((now.getDay() + 1 + diff / oneWeek) / 7);
}

/**
 * Get extra modes filtered by unlock state
 * @param {Object} save - Current save data
 * @returns {Array} Filtered modes with locked state and unlock hint
 */
export function getUnlockedExtraModes(save) {
  return EXTRA_MODES.map((mode) => {
    const unlocked = mode.unlock(save);
    return {
      ...mode,
      unlocked,
      unlockHint: unlocked ? null : getModeUnlockHint(mode.id, save),
    };
  });
}

/**
 * Get unlock hint for a mode
 * @param {string} id - Mode id
 * @param {Object} save - Current save data
 * @returns {string}
 */
function getModeUnlockHint(id, save) {
  switch (id) {
    case "endlessSurvival":
    case "dailyChallenge":
      return "Clear Arcade Classic";
    case "bossRush":
      return "Earn Void Core emblem (beat World 2)";
    case "gauntlet":
      return "Achieve SS rank on all campaign stages";
    case "mutatorRuns":
      return "Coming soon";
    default:
      return "Locked";
  }
}

/**
 * Get mode by ID
 * @param {string} id
 * @returns {Object|null}
 */
export function getModeById(id) {
  return EXTRA_MODES.find((m) => m.id === id) || null;
}

/**
 * Get all mode IDs for routing
 * @returns {Array<string>}
 */
export function getAllModeRoutes() {
  return EXTRA_MODES.map((m) => m.route);
}