/**
 * MENU DATA — defines the title screen menu and all sub-panels.
 * Single source of truth for menu structure. Adding a button = one entry here.
 * Each entry: id, label, icon (SVG path), description, unlock condition, action (scene/function).
 */
import { Clock, Trophy, Target, Settings, LogOut, BookOpen, Award, Sparkles, ShoppingBag, User, Star, Shield, Zap, HelpCircle, Gamepad2, ChevronRight } from "lucide-react";
import { isLevelSelectUnlocked } from "../game/core";
import { CHALLENGES } from "../game/challenges";

/**
 * Main title screen buttons (exactly 6 in specified order)
 * @type {Array<Object>}
 */
export const TITLE_MENU = [
  {
    id: "main",
    label: "Main Mode",
    icon: Trophy, // Main campaign trophy
    description: "Play the story campaign — 10 stages, bosses, secrets, and unlocks.",
    unlock: () => true, // Always unlocked
    action: "openMainPanel", // Opens Main Mode sub-panel
  },
  {
    id: "arcade",
    label: "Arcade Mode",
    icon: Zap, // Arcade lightning
    description: "5 arcade modes: Classic, Endless, Daily, Boss Rush, Gauntlet.",
    unlock: (save) => !!save, // Requires a save
    action: "navigate:/arcade",
  },
  {
    id: "challenge",
    label: "Challenge Mode",
    icon: Target, // Challenge target
    description: `${CHALLENGES.length} custom trials with unique modifiers. Earn emblems.`,
    unlock: (save) => save && isLevelSelectUnlocked(save), // Requires campaign clear
    action: "navigate:/level-select-map",
  },
  {
    id: "extras",
    label: "Extras",
    icon: Sparkles, // Extras sparkles
    description: "Extra modes, Shop, Loadout, Profile, Leaderboards, Codex, Cheats, Manual, Credits.",
    unlock: (save) => !!save, // Requires a save
    action: "openExtrasPanel",
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings, // Settings gear
    description: "Audio, Graphics, Controls, Accessibility, Gameplay, Data.",
    unlock: () => true, // Always unlocked
    action: "openSettingsPanel",
  },
  {
    id: "exit",
    label: "Exit",
    icon: LogOut, // Exit door
    description: "Save and quit the game.",
    unlock: () => true, // Always unlocked
    action: "openExitConfirm",
  },
];

/**
 * Main Mode sub-panel buttons
 * @type {Array<Object>}
 */
export const MAIN_MODE_PANEL = [
  {
    id: "newGame",
    label: "New Game",
    icon: Sparkles,
    description: "Start a fresh Main Mode save. Choose a slot (overwrites if occupied).",
    unlock: () => true,
    action: "openSaveSlots:new",
  },
  {
    id: "continueGame",
    label: "Continue Game",
    icon: ChevronRight,
    description: "Load the most recent save and jump straight in.",
    unlock: (save) => !!save, // Disabled if no save
    action: "continueGame",
  },
  {
    id: "loadGame",
    label: "Load Game",
    icon: Award,
    description: "Manage save slots — Load, Delete, Export, Import. 3 slots visible.",
    unlock: () => true,
    action: "openSaveSlots:load",
  },
];

/**
 * Extras panel tabs/cards
 * @type {Array<Object>}
 */
export const EXTRAS_TABS = [
  {
    id: "extraModes",
    label: "Extra Game Modes",
    icon: Zap,
    description: "All modes besides Main, Arcade, Challenge.",
    unlock: (save) => !!save, // Requires a save
    action: "openExtraModesGrid",
  },
  {
    id: "shop",
    label: "Shop",
    icon: ShoppingBag,
    description: "Spend orbs on frames, weapons, and palettes.",
    unlock: (save) => !!save, // Requires a save
    action: "navigate:/shop",
  },
  {
    id: "loadout",
    label: "Loadout",
    icon: User,
    description: "Equip weapons, abilities, and frames. Full stat preview.",
    unlock: (save) => !!save, // Requires a save
    action: "navigate:/customize",
  },
  {
    id: "customization",
    label: "Customization",
    icon: Sparkles,
    description: "Change frame, armor colors, and palette.",
    unlock: (save) => !!save, // Requires a save
    action: "navigate:/customize",
  },
  {
    id: "profile",
    label: "Player Profile",
    icon: Award,
    description: "View stats, playtime, emblems, and career rank.",
    unlock: (save) => !!save, // Requires a save
    action: "openProfilePanel",
  },
  {
    id: "leaderboards",
    label: "Leaderboards / Records",
    icon: Star,
    description: "Per-mode best scores, times, and ranks.",
    unlock: () => true, // Always unlocked
    action: "openLeaderboardsPanel",
  },
  {
    id: "achievements",
    label: "Achievements",
    icon: Trophy,
    description: "Track all unlocked emblems and milestones.",
    unlock: (save) => !!save, // Requires a save
    action: "openAchievementsPanel",
  },
  {
    id: "codex",
    label: "Codex / Bestiary",
    icon: BookOpen,
    description: "Enemy, boss, weapon, and ability reference.",
    unlock: () => true, // Always unlocked
    action: "openCodexPanel",
  },
  {
    id: "cheats",
    label: "Cheat Codes",
    icon: Shield,
    description: "Enter codes to toggle cheats (disables records).",
    unlock: (save) => !!save, // Requires a save
    action: "openCheatsPanel",
  },
  {
    id: "manual",
    label: "Manual / Help",
    icon: HelpCircle,
    description: "Controls, items, enemies, and mode rules.",
    unlock: () => true, // Always unlocked
    action: "openManualPanel",
  },
  {
    id: "credits",
    label: "Credits",
    icon: Gamepad2,
    description: "Development team and special thanks.",
    unlock: () => true, // Always unlocked
    action: "openCreditsPanel",
  },
  {
    id: "secretHints",
    label: "Secret Hints",
    icon: HelpCircle,
    description: "Hints for unlocking every secret weapon and ability. Enter the code to unlock.",
    unlock: (save) => !!save && isSecretHintsUnlocked(), // Requires save + global unlock
    action: "openSecretHintsPanel",
  },
];

/**
 * Get menu items filtered by unlock state
 * @param {Array} menuArray - Menu definition array
 * @param {Object} save - Current save data
 * @returns {Array} Filtered menu items with disabled flag
 */
export function getUnlockedMenu(menuArray, save) {
  return menuArray.map((item) => ({
    ...item,
    disabled: !item.unlock(save),
    unlockHint: !item.unlock(save) ? getUnlockHint(item.id, save) : null,
  }));
}

/**
 * Check if Secret Hints is globally unlocked (persisted across all save slots)
 * @returns {boolean} True if unlocked
 */
export function isSecretHintsUnlocked() {
  try {
    return localStorage.getItem("pr_secret_hints_unlocked") === "true";
  } catch {
    return false;
  }
}

/**
 * Set Secret Hints unlocked state globally
 * @param {boolean} unlocked - Whether to unlock
 */
export function setSecretHintsUnlocked(unlocked) {
  try {
    localStorage.setItem("pr_secret_hints_unlocked", String(unlocked));
  } catch {}
}

/**
 * Get unlock hint for a menu item
 * @param {string} id - Menu item id
 * @param {Object} save - Current save data
 * @returns {string} Human-readable unlock requirement
 */
function getUnlockHint(id, save) {
  switch (id) {
    case "arcade":
    case "extras":
    case "loadout":
    case "customization":
      return "Start a save first";
    case "challenge":
      return "Beat all 10 main stages";
    case "secretHints":
      return "Enter the right code in Cheat Codes";
    default:
      return "Locked";
  }
}