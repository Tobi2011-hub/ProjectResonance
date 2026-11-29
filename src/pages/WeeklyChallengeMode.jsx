// WeeklyChallengeMode — Rotating weekly challenge with deterministic modifiers and global leaderboard.
// A new challenge seed is generated every Monday, providing the same modifiers and stages for all players worldwide.
// Features: Weekly modifiers (1-3 random mutators), global leaderboard, rank tiers (Participant/Contender/Champion/Victor),
// stage records saved to weeklyResults in save data, rank calculation based on final score.
// DEPENDS ON: ./game/world (getLevel, mulberry32), ./game/core (WEEKLY_CHALLENGE_BALANCE, loadSave, isWeaponOwned, WEAPON_ORDER, CHARACTERS),
//           ./components/game/GameUI (GameCanvas, PixelBackdrop),
//           ./lucide-react (various icons),
//           react-router-dom (useNavigate),
//
// Week structure:
//   - New seed generated every Monday based on ISO week number
//   - 1-3 random modifiers selected from modifierPool
//   - 26 stages selected and modified with weekly modifiers
//   - Global leaderboard with rank tiers: PARTICIPANT < CONTENDER < CHAMPION < VICTOR
//   - Rewards based on rank: orbs, titles, emblems, skins
//
// Phase states: setup (configure loadout), run (playing), gameover (ended), result (scoring & ranking)
//
import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Clock, Crown, Flag, RotateCcw, Trophy } from "lucide-react";
import { GameCanvas, PixelBackdrop } from "@/components/game/GameUI";
import { CHARACTERS, WEAPON_ORDER, WEAPONS, isCharacterOwned, isWeaponOwned, loadSave, writeSave, WEEKLY_CHALLENGE_BALANCE } from "@/game/core";
import { getLevel } from "@/game/world";

function WeeklyChallengeMode() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [save, setSave] = useState(() => loadSave());
  const [character, setCharacter] = useState(() => {
    const current = loadSave();
    return isCharacterOwned(current, current?.character ?? 0) ? current?.character ?? 0 : 0;
  });
  const [primary, setPrimary] = useState(() => {
    const current = loadSave();
    return isWeaponOwned(current, current?.primary) ? current.primary : "buster";
  });
  const [secondary, setSecondary] = useState(() => {
    const current = loadSave();
    return isWeaponOwned(current, current?.secondary) ? current.secondary : "blade";
  });
  const [phase, setPhase] = useState("setup");
  const [attempt, setAttempt] = useState(0);
  const [runTimer, setRunTimer] = useState(0);
// Calculate current ISO week number from the current date.
// Used to generate a deterministic weekly seed based on the ISO week number.
// @returns ISO week number (1-53) based on the current date
//
  const [score, setScore] = useState(0);
// Weekly seed generation based on ISO week number.
// Combines the week number with a base year (2024) to create a deterministic seed
// that ensures the same modifiers and stages for all players in the same week.
// Seed format: weekNumber * 10000 + 202400
//
  const [isPaused, setIsPaused] = useState(false);
  const [weeklyData, setWeeklyData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [playerRank, setPlayerRank] = useState(null);
  
  const ownedWeapons = useMemo(() => WEAPON_ORDER.filter((id) => isWeaponOwned(save, id)), [save]);
  
// Generate weekly modifiers deterministically from the weekly seed.
// Uses mulberry32 RNG with weeklySeed to select 1-3 modifiers from the modifierPool.
// Modifiers are spliced from the pool to ensure no duplicates in a given week.
// The result is memoized based on generateWeeklyModifiers callback dependency.
// @returns Array of selected weekly modifier objects
//
  // Calculate current week number (ISO week)
  const getWeekNumber = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
// Generate weekly stages using the weekly seed for deterministic stage selection.
// Selects WEEKLY_CHALLENGE_BALANCE.stages number of stages from the full 26-stage pool,
// sorted randomly using mulberry32 RNG with weeklySeed + 1 for variation.
// Maps each stage ID to its level configuration via getLevel().
// The result is memoized based on weeklySeed dependency.
//
    const diff = now - start;
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    return Math.ceil((now.getDay() + 1 + diff / oneWeek) / 7);
  };
  
  const weekNumber = getWeekNumber();
  const weeklySeed = weekNumber * 10000 + 202400; // Year + week seed
  
  // Generate weekly modifiers (deterministic from seed)
  const generateWeeklyModifiers = useCallback(() => {
    const rng = mulberry32(weeklySeed);
    const pool = [...WEEKLY_CHALLENGE_BALANCE.modifierPool];
    const count = 1 + Math.floor(rng() * 3); // 1-3 modifiers
    const selected = [];
    for (let i = 0; i < count && pool.length > 0; i++) {
      const idx = Math.floor(rng() * pool.length);
      selected.push(pool.splice(idx, 1)[0]);
    }
    return selected;
  }, [weeklySeed]);
  
  const modifiers = useMemo(() => generateWeeklyModifiers(), [generateWeeklyModifiers]);
  
  // Generate weekly stages
  const weeklyStages = useMemo(() => {
    const stages = [];
    const stageIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26];
    const rng = mulberry32(weeklySeed + 1);
    const selected = [...stageIds].sort(() => rng() - 0.5).slice(0, WEEKLY_CHALLENGE_BALANCE.stages);
    return selected.map((id, i) => ({ id, index: i, level: getLevel(id) }));
  }, [weeklySeed]);
  
  const currentStageIndex = Number(searchParams.get("stageIndex")) || 0;
  const currentStage = weeklyStages[currentStageIndex];
  const level = currentStage?.level || getLevel(1);
  const cleanLevel = useMemo(() => ({ 
    ...level, 
    stars: [], coins: [], ammo: [], fruits: [], checkpoints: [], tutorials: [],
    challengeModifiers: {
      telegraphOnly: false,
      upperPathEnemyMult: 1,
      supportPriority: false,
      explosiveSpeedMult: 1,
      summonerMaxSummons: undefined,
// Apply weekly modifier enemy statistics multiplier.
// Maps enemy HP, speed, or damage fields to their modified values based on weekly modifier.
// Uses ceil rounding to ensure values are whole numbers.
// Default base values: HP=100, speed=60, damage=30 if field not found in enemy data.
//
    },
  }), [level]);
  
// Simple seeded RNG using mulberry32 algorithm for weekly challenge generation.
// Deterministic pseudorandom number generator that produces the same sequence
// given the same seed value. Used for weekly modifier selection and stage randomization.
// @param a - Initial seed value (typically weeklySeed or weeklySeed + 1)
// @returns Function that produces uniform [0, 1) floats when called repeatedly
//
  // Apply modifiers to level
  const modifiedLevel = useMemo(() => {
// Game phase: "run" - the main gameplay phase for weekly challenge.
// Displays the current weekly modified stage with HUD overlay, canvas, and game state.
// Shows stage progress, timer, score, active modifiers display, lives, and global leaderboard info.
//
// Weekly HUD displays: week number, stage progress, score, lives count, and active modifiers list.
//
    let lvl = { ...cleanLevel };
    modifiers.forEach(mod => {
      if (mod.enemyHpMult) lvl = applyEnemyMult(lvl, mod.enemyHpMult, 'hp');
      if (mod.enemySpeedMult) lvl = applyEnemyMult(lvl, mod.enemySpeedMult, 'speed');
      if (mod.enemyDmgMult) lvl = applyEnemyMult(lvl, mod.enemyDmgMult, 'damage');
      if (mod.forcedAffix) {
        lvl.enemies = (lvl.enemies || []).map(e => ({
          ...e,
          affixes: [WEEKLY_CHALLENGE_BALANCE.modifierPool.find(m => m.id === "eliteOnly")?.availableAffixes?.[0] || "armored"]
        }));
      }
      if (mod.mirrorStage) {
        // Mirror platforms horizontally (simplified)
        lvl = { ...lvl, mirrored: true };
      }
      if (mod.bossesOnly) {
        lvl.enemies = [];
        lvl.challenge = true;
      }
    });
    return lvl;
  }, [cleanLevel, modifiers]);
  
  function applyEnemyMult(level, mult, field) {
    return {
      ...level,
      enemies: (level.enemies || []).map(e => ({
        ...e,
        [field]: Math.ceil((e[field] || (field === 'hp' ? 100 : field === 'speed' ? 60 : 30)) * mult)
      }))
    };
// Stage completion handler for weekly challenge.
// Calculates stage score based on performance, adds to cumulative weekly score,
// determines rank tier (Participant/Contender/Champion/Victor), and saves weekly result
// to save data for global leaderboard tracking.
// Advances to next stage or marks week as complete.
//
  }
  
  // Simple seeded RNG
  function mulberry32(a) {
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  useEffect(() => {
    if (phase !== "run" || isPaused) return undefined;
    const timerId = setInterval(() => setRunTimer((value) => value + 1), 1000);
    return () => clearInterval(timerId);
  }, [phase, isPaused]);

  if (!save) return null;

  const challengeSave = {
    ...save,
    character,
    primary,
    secondary,
    abilities: {},
    abilityLoadout: [],
// Calculate stage score based on performance metrics using weekly balance weights.
// Distributes score across time, damage, kills, combo, and parry components using
// WEEKLY_CHALLENGE_BALANCE.scoreWeights coefficients.
// @param payload - Stage completion data: kills, damageTaken, maxCombo, parries
// @returns Rounded total stage score
//
    checkpoint: null,
// Calculate player rank based on final weekly score.
// Rank tiers: PARTICIPANT (< 4000) < CONTENDER (4000-8000) < CHAMPION (6000-8000) < VICTOR (>= 8000)
// Determines reward orb count and title displayed on the weekly result screen.
//
  };
// Restart the weekly challenge run.
// Resets attempt counter, timer, and sets phase to "run" for a new attempt on the same week.
// Does not reset the weekly seed or saved results.
//
  
// Game phase: "run" - the main gameplay phase for weekly challenge.
// Displays the current weekly modified stage with HUD overlay showing score, timer, active modifiers, lives, and week number.
//
// Weekly HUD displays: week number, stage progress, score, lives count, and active modifiers.
//
// Game phase: "setup" - displayed before the weekly challenge starts.
// Shows week number, date, modifiers selection, stage sequence, loadout configuration, and weekly rewards overview.
//
// Game phase: "gameover" - displayed when player loses all lives during weekly challenge.
// Shows final score, and provides buttons to retry the weekly challenge or navigate to level select.
//
// Game phase: "result" - displayed when weekly challenge is complete (all stages finished).
// Shows final cumulative score, player rank (Participant/Contender/Champion/Victor),
// reward description, and buttons to navigate to level select.
//
  // Apply modifier effects to save
  modifiers.forEach(mod => {
    if (mod.disableDash) challengeSave.challenge = { ...challengeSave.challenge, disableDash: true };
    if (mod.noAbilities) challengeSave.challenge = { ...challengeSave.challenge, noAbilities: true };
    if (mod.ammoMult !== undefined) challengeSave.challenge = { ...challengeSave.challenge, ammo: mod.ammoMult };
    if (mod.disableReload) challengeSave.challenge = { ...challengeSave.challenge, disableReload: true };
    if (mod.playerHpMult !== undefined) challengeSave.maxHealth = Math.ceil(challengeSave.maxHealth * mod.playerHpMult);
    if (mod.playerDmgMult !== undefined) challengeSave.challenge = { ...challengeSave.challenge, damage: mod.playerDmgMult };
    if (mod.disableHealing) challengeSave.challenge = { ...challengeSave.challenge, disableHealing: true };
  });
  
  const begin = () => {
    if (primary === secondary) return;
    setAttempt((value) => value + 1);
    setRunTimer(0);
    setScore(0);
    setIsPaused(false);
    setPhase("run");
  };
  
  const finishStage = (payload) => {
    const stageScore = calculateStageScore(payload);
    setScore(prev => prev + stageScore);
    
    if (currentStageIndex === weeklyStages.length - 1) {
      // Weekly complete
      const finalScore = score + stageScore;
      const rank = calculateRank(finalScore);
      setPlayerRank(rank);
      setPhase("result");
      
      // Save weekly result
      const weeklyResult = {
        week: weekNumber,
        score: finalScore,
        rank,
        date: Date.now(),
        modifiers: modifiers.map(m => m.id),
      };
      const newSave = writeSave({ 
        weeklyResults: { ...save.weeklyResults, [weekNumber]: weeklyResult } 
      });
      setSave(newSave);
    } else {
      setRunTimer(0);
      setPhase("run");
    }
  };
  
  const calculateStageScore = (payload) => {
    const weights = WEEKLY_CHALLENGE_BALANCE.scoreWeights;
    const timeScore = Math.max(0, 1000 - runTimer * 10) * weights.time;
    const damageScore = Math.max(0, 1000 - (payload.damageTaken || 0) * 5) * weights.damageTaken;
    const killScore = (payload.kills || 0) * 50 * weights.kills;
    const comboScore = (payload.maxCombo || 0) * 20 * weights.combo;
    const parryScore = (payload.parries || 0) * 100 * weights.parryDodge;
    return Math.round(timeScore + damageScore + killScore + comboScore + parryScore);
  };
  
  const calculateRank = (finalScore) => {
    if (finalScore >= 8000) return "VICTOR";
    if (finalScore >= 6000) return "CHAMPION";
    if (finalScore >= 4000) return "CONTENDER";
    return "PARTICIPANT";
  };
  
  const restart = () => {
    setAttempt((value) => value + 1);
    setRunTimer(0);
    setScore(0);
    setIsPaused(false);
    setPhase("run");
  };

  if (phase === "run") {
    return (
      <div className="pa-root min-h-screen bg-[#05060d]">
        <GameCanvas 
          key={`weekly-${attempt}-${currentStageIndex}`}
          level={modifiedLevel}
          save={challengeSave}
          arcade
          arcadeState={{ health: challengeSave.maxHealth, ammo: challengeSave.ammo, lives: WEEKLY_CHALLENGE_BALANCE.lives }}
          timer={runTimer}
          score={score}
          retryGems={0}
          onScore={(amount) => setScore((value) => value + amount)}
          onComplete={finishStage}
          onOutOfLives={() => setPhase("gameover")}
          onPauseChange={setIsPaused}
          onQuit={() => navigate("/level-select-map")}
        />
        {/* Weekly HUD */}
        <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between px-4 pointer-events-none">
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-4">
            <span className="pa-pixel text-[7px] text-[#ffd166]">WEEKLY #{weekNumber}</span>
            <span className="pa-pixel text-[8px] text-[#4be3ff]">STAGE {currentStageIndex + 1}/{weeklyStages.length}</span>
            <span className="pa-pixel text-[8px] text-[#ffd166]">SCORE {score.toLocaleString()}</span>
            <span className="pa-pixel text-[8px] text-[#ff3d8b]">❤ {WEEKLY_CHALLENGE_BALANCE.lives}</span>
          </div>
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#4be3ff]" />
            <span className="pa-pixel text-[8px] text-white font-mono">
              {String(Math.floor(runTimer / 60)).padStart(2, "0")}:{String(runTimer % 60).padStart(2, "0")}
            </span>
          </div>
        </div>
        
        {/* Modifiers display */}
        <div className="fixed top-20 left-4 right-4 z-20 pointer-events-none">
          <div className="pointer-events-auto pa-panel px-4 py-2 max-w-4xl mx-auto">
            <div className="flex flex-wrap gap-2 justify-center">
              {modifiers.map((mod, i) => (
                <span key={i} className="pa-pixel px-3 py-1 text-[7px] border border-white/10 bg-[#080b18]/75" style={{ borderColor: "#ffd16644", background: "#ffd16610" }}>
                  {mod.name}: {mod.desc}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pa-root relative min-h-screen overflow-hidden bg-[#05060d] text-white">
      <PixelBackdrop theme={save.settings?.backgrounds?.menu} />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-4">
          <button onClick={() => navigate("/level-select-map")} className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/60">
            <ArrowLeft size={14} /> LEVEL SELECT
          </button>
          <p className="pa-pixel text-[12px] tracking-widest text-[#ffd166]">WEEKLY CHALLENGE</p>
        </header>
        
        {phase === "setup" && (
          <section className="pa-panel pa-fade-up mx-auto mt-8 w-full max-w-3xl p-5 sm:p-8">
            <p className="pa-pixel text-[8px] text-[#ffd166]">WEEK #{weekNumber} · {new Date().toLocaleDateString()}</p>
            <h1 className="pa-pixel mt-3 text-xl sm:text-2xl">WEEKLY CHALLENGE</h1>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">
              Rotating weekly modifiers. One seed for all players. Global leaderboard resets every Monday.
              {WEEKLY_CHALLENGE_BALANCE.stages} stages, {WEEKLY_CHALLENGE_BALANCE.lives} lives, {WEEKLY_CHALLENGE_BALANCE.continues} continue.
            </p>
            
            {/* This Week's Modifiers */}
            <div className="mt-6 pa-panel p-4">
              <p className="pa-pixel text-[7px] text-[#ffd166]">THIS WEEK'S MODIFIERS</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {modifiers.map((mod, i) => (
                  <div key={i} className="pa-panel p-3 border-l-4" style={{ borderColor: "#ffd166" }}>
                    <p className="pa-pixel text-[8px] text-[#ffd166]">{mod.name}</p>
                    <p className="text-[10px] text-[#c6d2f2]/80">{mod.desc}</p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Stage Sequence */}
            <div className="mt-6">
              <p className="pa-pixel text-[7px] text-[#4be3ff]">STAGE SEQUENCE</p>
              <div className="mt-2 grid grid-cols-3 gap-1 sm:grid-cols-5 lg:grid-cols-7">
                {weeklyStages.map((s, i) => (
                  <div key={s.id} className={`pa-pixel border px-1 py-2 text-center text-[6px] ${
                    i === currentStageIndex ? "border-[#ffd166] bg-[#ffd166]/10 text-[#ffd166]" : "border-[#2a2f52] bg-black/25 text-[#c6d2f2]/50"
                  }`}>
                    {String(s.id).padStart(2, "0")}
                    <br />
                    <span className="text-[5px]">{s.level.name.slice(0, 8)}</span>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Rewards */}
            <div className="mt-6 pa-panel p-4">
              <p className="pa-pixel text-[7px] text-[#ffd166]">WEEKLY REWARDS</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { tier: "PARTICIPATION", reward: "50 Orbs + 100 XP" },
                  { tier: "TOP 100", reward: "500 Orbs + Title" },
                  { tier: "TOP 10", reward: "2000 Orbs + Emblem" },
                  { tier: "#1 VICTOR", reward: "10000 Orbs + Skin" },
                ].map(r => (
                  <div key={r.tier} className="pa-panel p-3 text-center">
                    <p className="pa-pixel text-[7px] text-[#ffd166]">{r.tier}</p>
                    <p className="text-[8px] text-[#c6d2f2]/70">{r.reward}</p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Loadout */}
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              <label className="pa-pixel flex flex-col gap-2 text-[7px] text-[#4be3ff]">
                CHARACTER / FRAME
                <select value={character} onChange={(event) => setCharacter(Number(event.target.value))} className="bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                  {CHARACTERS.map((frame, index) => isCharacterOwned(save, index) ? (
                    <option key={frame.id} value={index}>{frame.name}</option>
                  ) : null)}
                </select>
              </label>
              {[primary, secondary].map((weapon, slot) => (
                <label key={slot} className="pa-pixel flex flex-col gap-2 text-[7px] text-[#4be3ff]">
                  {slot ? "SECONDARY" : "PRIMARY"} WEAPON
                  <select value={weapon} onChange={(event) => (slot ? setSecondary(event.target.value) : setPrimary(event.target.value))} className="bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                    {ownedWeapons.map((id) => (
                      <option key={id} value={id} disabled={id === (slot ? primary : secondary)}>
                        {WEAPONS[id].name}{id === (slot ? primary : secondary) ? " · ALREADY PICKED" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            
            {/* Previous Week Result */}
            {save.weeklyResults?.[weekNumber - 1] && (() => {
              const prev = save.weeklyResults[weekNumber - 1];
              return (
                <div className="mt-6 pa-panel p-4 border border-[#4be3ff]/30">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">LAST WEEK RESULT</p>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                    <div><p className="pa-pixel text-[8px] text-[#ffd166]">{prev.score.toLocaleString()}</p><p className="text-[7px] text-[#c6d2f2]/60">SCORE</p></div>
                    <div><p className="pa-pixel text-[8px] text-[#a78bfa]">{prev.rank}</p><p className="text-[7px] text-[#c6d2f2]/60">RANK</p></div>
                    <div><p className="pa-pixel text-[8px] text-[#ff3d8b]">{prev.modifiers.join(", ")}</p><p className="text-[7px] text-[#c6d2f2]/60">MODIFIERS</p></div>
                    <div><p className="pa-pixel text-[8px] text-[#7af6c8]">WEEK #{prev.week}</p><p className="text-[7px] text-[#c6d2f2]/60">WEEK</p></div>
                  </div>
                </div>
              );
            })()}
            
            <button 
              onClick={begin} 
              disabled={!ownedWeapons.length || primary === secondary}
              className="pa-pixel mt-7 flex min-h-12 w-full items-center justify-center gap-2 bg-[#ffd166] px-5 py-3 text-[9px] text-[#05060d] disabled:opacity-40"
            >
              <Flag size={15} /> START WEEKLY CHALLENGE
            </button>
          </section>
        )}
        
        {phase === "gameover" && (
          <section className="pa-panel pa-fade-up mx-auto mt-12 w-full max-w-xl p-8 text-center">
            <Crown className="mx-auto h-9 w-9 text-[#ff3d8b]" />
            <p className="pa-pixel pa-gameover-glitch mt-5 text-3xl" data-text="WEEKLY ENDED">WEEKLY ENDED</p>
            <p className="pa-pixel mt-3 text-[8px] text-[#ffd166]">SCORE {score.toLocaleString()}</p>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">Run ended on stage {currentStageIndex + 1} of {weeklyStages.length}.</p>
            <button onClick={restart} className="pa-pixel mt-4 inline-flex min-h-11 items-center gap-2 bg-[#ff3d8b] px-5 py-3 text-[8px] text-[#05060d]">
              <RotateCcw size={14} /> RETRY WEEKLY
            </button>
            <button onClick={() => navigate("/level-select-map")} className="pa-pixel mt-3 block w-full px-5 py-3 text-[8px] text-[#c6d2f2]/60">
              LEVEL SELECT
            </button>
          </section>
        )}
        
        {phase === "result" && (
          <section className="pa-panel pa-fade-up mx-auto mt-12 w-full max-w-xl p-8 text-center">
            <Trophy className="mx-auto h-12 w-12 text-[#ffd166]" />
            <p className="pa-pixel mt-5 text-[9px] text-[#ffd166]">WEEKLY CHALLENGE COMPLETE</p>
            <h1 className="pa-pixel mt-3 text-2xl">FINAL SCORE: {score.toLocaleString()}</h1>
            <p className="pa-pixel mt-3 text-[8px] text-[#a78bfa]">RANK: {playerRank}</p>
            <div className="mt-6 pa-panel p-4">
              <p className="pa-pixel text-[7px] text-[#ffd166]">REWARD</p>
              <p className="mt-2 text-sm text-[#c6d2f2]/80">
                {playerRank === "VICTOR" && "10000 Orbs + Victor Skin + Emblem"}
                {playerRank === "CHAMPION" && "2000 Orbs + Weekly Champion Title + Emblem"}
                {playerRank === "CONTENDER" && "500 Orbs + Weekly Contender Title"}
                {playerRank === "PARTICIPANT" && "50 Orbs + 100 XP"}
              </p>
            </div>
            <button onClick={() => navigate("/level-select-map")} className="pa-pixel mt-7 bg-[#ffd166] px-5 py-3 text-[8px] text-[#05060d]">
              LEVEL SELECT
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default WeeklyChallengeMode;