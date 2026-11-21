// Import the shared horizontal movement speed and tile size used to estimate a fair stage-clear time.
import { RUN_SPEED, TILE } from "./core";

// Keep rank definitions in descending order so the first threshold the score meets is the earned grade.
const RANKS = [
  { grade: "S", color: "#ff3d8b", floor: 90 }, // Award the top rank at 90 points or higher, using its pink highlight.
  { grade: "A", color: "#4be3ff", floor: 75 }, // Award rank A from 75 points up to the threshold above it.
  { grade: "B", color: "#7af6c8", floor: 60 }, // Award rank B from 60 points up to the threshold above it.
  { grade: "C", color: "#ffd166", floor: 45 }, // Award rank C from 45 points up to the threshold above it.
  { grade: "D", color: "#c6d2f2", floor: 0 }, // Use rank D as the guaranteed fallback for any nonnegative score.
]; // Close the ordered rank lookup table used by the scoring function below.

/** Grade campaign clears using stage length, elapsed time, and deaths; return the grade and timing context for display. */
export function rankStoryRun(seconds, deaths, levelWidth) {
  const expectedSeconds = Math.max(90, (levelWidth * TILE / RUN_SPEED) * 2.8); // Estimate a baseline clear duration from world distance and normal movement speed, with a 90-second minimum.
  const pace = Math.max(0, seconds / expectedSeconds - 0.72); // Measure how far the run exceeds the generous 72%-of-baseline allowance; faster runs receive no pace penalty.
  const points = Math.max(0, Math.round(100 - pace * 70 - deaths * 20)); // Start at 100, subtract time and death penalties, round to an integer, and clamp the result at zero.
  return { ...RANKS.find((rank) => points >= rank.floor), points, expectedSeconds }; // Merge the matching rank's grade/color with raw points and the baseline time for the results UI.
} // Finish the run-ranking function without changing the score or rank rules.
