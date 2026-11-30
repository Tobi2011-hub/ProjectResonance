// Import the shared horizontal movement speed and tile size used to estimate a fair stage-clear time.
import { RUN_SPEED, TILE } from "./core";

// Keep rank definitions in descending order so the first threshold the score meets is the earned grade.
const RANKS = [
  { grade: "S", color: "#ff3d8b", floor: 80 }, // Award the top rank at 80 points or higher (was 90)
  { grade: "A", color: "#4be3ff", floor: 65 }, // Award rank A from 65 points up to the threshold above it (was 75)
  { grade: "B", color: "#7af6c8", floor: 50 }, // Award rank B from 50 points up to the threshold above it (was 60)
  { grade: "C", color: "#ffd166", floor: 35 }, // Award rank C from 35 points up to the threshold above it (was 45)
  { grade: "D", color: "#c6d2f2", floor: 0 },  // Use rank D as the guaranteed fallback for any nonnegative score.
]; // Close the ordered rank lookup table used by the scoring function below.

/** Grade campaign clears using stage length, elapsed time, and deaths; return the grade and timing context for display. */
export function rankStoryRun(seconds, deaths, levelWidth) {
  const expectedSeconds = Math.max(90, (levelWidth * TILE / RUN_SPEED) * 2.5); // Estimate a baseline clear duration from world distance and normal movement speed, with a 90-second minimum. Made more generous (was 2.8x).
  const pace = Math.max(0, seconds / expectedSeconds - 0.8); // Measure how far the run exceeds the generous 80%-of-baseline allowance (was 72%); faster runs receive no pace penalty.
  const points = Math.max(0, Math.round(100 - pace * 60 - deaths * 15)); // Start at 100, subtract time and death penalties, round to an integer, and clamp the result at zero. Time penalty reduced (was 70), death penalty reduced (was 20).
  return { ...RANKS.find((rank) => points >= rank.floor), points, expectedSeconds }; // Merge the matching rank's grade/color with raw points and the baseline time for the results UI.
} // Finish the run-ranking function without changing the score or rank rules.

/** Grade challenge runs using time, deaths, and score; return the grade for S-rank tracking. */
export function rankChallengeRun(seconds, deaths, score, levelWidth) {
  const expectedSeconds = Math.max(90, (levelWidth * TILE / RUN_SPEED) * 2.2); // Slightly tighter baseline for challenges
  const pace = Math.max(0, seconds / expectedSeconds - 0.85); // 85% of baseline is par
  const deathPenalty = deaths * 25; // Heavier death penalty for challenges
  const scoreBonus = Math.min(30, Math.floor(score / 1000)); // Up to 30 points from score
  const points = Math.max(0, Math.round(100 - pace * 55 - deathPenalty + scoreBonus));
  return { ...RANKS.find((rank) => points >= rank.floor), points, expectedSeconds };
} // Finish the challenge run-ranking function.
