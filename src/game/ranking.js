// Import the shared horizontal movement speed and tile size used to estimate a fair stage-clear time.
import { RUN_SPEED, TILE } from "./core";

// Configurable rank thresholds (points out of 100). Ground Rule: all thresholds
// live here so rebalancing never touches ranking logic. unit: points (0-100).
export const RANK_CONFIG = {
  D: { floor: 0,  color: "#c6d2f2", description: "Cleared the stage." },
  C: { floor: 35, color: "#ffd166", description: "Solid clear; room to improve." },
  B: { floor: 50, color: "#7af6c8", description: "Good execution, few mistakes." },
  A: { floor: 65, color: "#4be3ff", description: "Strong run; near-optimal." },
  S: { floor: 80, color: "#ff3d8b", description: "Excellent; minimal damage and time." },
  SS: { floor: 95, color: "#ffffff", description: "Near-perfect run." },
  VOID: { floor: 100, color: "#a78bfa", description: "Flawless; top-tier mastery." },
};

// Keep rank definitions in descending order so the first threshold the score meets is the earned grade.
const RANKS = [
  { grade: "VOID", color: RANK_CONFIG.VOID.color, floor: RANK_CONFIG.VOID.floor },
  { grade: "SS", color: RANK_CONFIG.SS.color, floor: RANK_CONFIG.SS.floor },
  { grade: "S", color: RANK_CONFIG.S.color, floor: RANK_CONFIG.S.floor },
  { grade: "A", color: RANK_CONFIG.A.color, floor: RANK_CONFIG.A.floor },
  { grade: "B", color: RANK_CONFIG.B.color, floor: RANK_CONFIG.B.floor },
  { grade: "C", color: RANK_CONFIG.C.color, floor: RANK_CONFIG.C.floor },
  { grade: "D", color: RANK_CONFIG.D.color, floor: RANK_CONFIG.D.floor },
];

/** Grade campaign clears using stage length, elapsed time, and deaths; return the grade and timing context for display. */
export function rankStoryRun(seconds, deaths, levelWidth) {
  const expectedSeconds = Math.max(90, (levelWidth * TILE / RUN_SPEED) * 2.5); // Estimate a baseline clear duration from world distance and normal movement speed, with a 90-second minimum. Made more generous (was 2.8x).
  const pace = Math.max(0, seconds / expectedSeconds - 0.8); // Measure how far the run exceeds the generous 80%-of-baseline allowance (was 72%); faster runs receive no pace penalty.
  const points = Math.max(0, Math.round(100 - pace * 60 - deaths * 15)); // Start at 100, subtract time and death penalties, round to an integer, and clamp the result at zero. Time penalty reduced (was 70), death penalty reduced (was 20).
  return { ...RANKS.find((rank) => points >= rank.floor), points, expectedSeconds }; // Merge the matching rank's grade/color with raw points and the baseline time for the results UI.
} // Finish the run-ranking function without changing the score or rank rules.

/** VOID MODE ranking — separate from Normal ranking and never written into
 *  storyRanks. Stricter pace/death/damage penalties account for the harder
 *  Void enemies and nerfed player, so SS (floor 97) is significantly harder
 *  than a Normal SS yet still achievable with a fast, clean Void clear. */
export const VOID_RANK_CONFIG = {
  D: { floor: 0, color: "#c6d2f2", description: "Cleared the stage in Void Mode." },
  C: { floor: 40, color: "#ffd166", description: "Solid Void clear." },
  B: { floor: 55, color: "#7af6c8", description: "Good Void execution." },
  A: { floor: 70, color: "#4be3ff", description: "Strong Void run." },
  S: { floor: 85, color: "#ff3d8b", description: "Excellent Void run; minimal damage and time." },
  SS: { floor: 97, color: "#ffffff", description: "Near-perfect Void run." },
  VOID: { floor: 100, color: "#a78bfa", description: "Flawless Void mastery." },
};

const VOID_RANKS = Object.entries(VOID_RANK_CONFIG)
  .map(([grade, cfg]) => ({ grade, color: cfg.color, floor: cfg.floor }))
  .sort((a, b) => b.floor - a.floor);

/** Grade a VOID MODE story clear. Points start at 100 and lose for pace
 *  (tighter 65% allowance), deaths, and damage taken (capped); collecting
 *  stage Rifts grants a small bonus. Returns { grade, color, points, expectedSeconds }. */
export function rankVoidStoryRun(seconds, deaths, levelWidth, { damageTaken = 0, maxHealth = 1000, riftsTaken = 0, riftsTotal = 0 } = {}) {
  const expectedSeconds = Math.max(90, (levelWidth * TILE / RUN_SPEED) * 2.5);
  const pace = Math.max(0, seconds / expectedSeconds - 0.65);
  const deathPenalty = deaths * 20;
  const damagePenalty = Math.min(15, (Math.max(0, damageTaken) / Math.max(1, maxHealth)) * 20);
  const riftBonus = riftsTotal > 0 ? Math.min(3, (riftsTaken / riftsTotal) * 3) : 0;
  const points = Math.max(0, Math.min(100, Math.round(100 - pace * 75 - deathPenalty - damagePenalty + riftBonus)));
  return { ...VOID_RANKS.find((rank) => points >= rank.floor), points, expectedSeconds, voidMode: true };
}

/** Grade challenge runs using time, deaths, and score; return the grade for S-rank tracking. */
export function rankChallengeRun(seconds, deaths, score, levelWidth) {
  const expectedSeconds = Math.max(90, (levelWidth * TILE / RUN_SPEED) * 2.2); // Slightly tighter baseline for challenges
  const pace = Math.max(0, seconds / expectedSeconds - 0.85); // 85% of baseline is par
  const deathPenalty = deaths * 25; // Heavier death penalty for challenges
  const scoreBonus = Math.min(30, Math.floor(score / 1000)); // Up to 30 points from score
  const points = Math.max(0, Math.round(100 - pace * 55 - deathPenalty + scoreBonus));
  return { ...RANKS.find((rank) => points >= rank.floor), points, expectedSeconds };
} // Finish the challenge run-ranking function.
