// ArcadeMode — plays one of several arcade variants: classic, endless, daily, bossRush, gauntlet.
// Each mode has its own rules, stage sequencing, scoring, and emblem requirements.
// DEPENDS ON: ./game/world (getLevel), ./game/core (ARCADE_BALANCE, ARCADE_MODES, ARCADE_REWARDS, loadSave, isWeaponOwned, WEAPON_ORDER),
//           ./components/game/GameUI (GameCanvas, PixelBackdrop),
//           ./lucide-react (various icons),
//           react-router-dom (useNavigate, useSearchParams)
//
// Mode overview:
//   classic    - 9 fixed stages, earn arcade emblem on completion
//   endless    - procedurally generated stages, difficulty scales forever
//   daily      - same seed for all players, one attempt per day
//   bossRush   - pure boss encounters, earn boss emblems
//   gauntlet   - 40% elite affix chance, requires SS rank on all campaign stages
//
// Key functions:
//   generateEndlessStage(seed, index) - creates a procedurally generated stage
//   mulberry32(a) - simple seeded RNG for endless stage generation
//   getDailySeed() - gets seed based on current date
//   begin() - starts a new arcade run
//   finishStage(payload) - handles stage completion and scoring
//   restart() - restarts from stage 1
//   continueWithGem() - continues from current stage using a gem
//
import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Award, Play, RotateCcw, Skull, Trophy, Clock, Zap, Calendar, Repeat } from "lucide-react";
import { GameCanvas, PixelBackdrop } from "@/components/game/GameUI";
import { CHARACTERS, WEAPON_ORDER, WEAPONS, isCharacterOwned, isWeaponOwned, loadSave, writeSave, ARCADE_BALANCE, ARCADE_MODES, ARCADE_REWARDS } from "@/game/core";
import { getLevel } from "@/game/world";

const ARCADE_LEVELS = Array.from({ length: 10 }, (_, i) => getLevel(i + 1));

// Generate procedural endless stage
function generateEndlessStage(seed, index) {
  const baseLevel = getLevel((index % 10) + 1);
  const rng = mulberry32(seed + index * 1000);
  const level = { ...baseLevel, id: 1000 + index, name: `Sector ${index + 1}` };
  
  // Scale enemy stats
  const scale = Math.pow(ARCADE_BALANCE.stageEnemyHpMult, index);
  const dmgScale = Math.pow(ARCADE_BALANCE.stageEnemyDmgMult, index);
  const speedScale = Math.pow(ARCADE_BALANCE.stageEnemySpeedMult, index);
  
  level.enemies = (baseLevel.enemies || []).map(e => ({
    ...e,
    hp: Math.ceil(e.hp * scale),
    maxHp: Math.ceil(e.maxHp * scale),
    damage: Math.ceil((e.damage || 0) * dmgScale),
    speed: Math.ceil((e.speed || 0) * speedScale),
  }));
  
  // Add more enemies over time
  const extraEnemies = Math.floor(index / 3);
  for (let i = 0; i < extraEnemies; i++) {
    const template = baseLevel.enemies?.[Math.floor(rng() * (baseLevel.enemies?.length || 1))] || { x: 100, y: 10, minX: 10, maxX: 50, variant: "rusher" };
    level.enemies.push({
      ...template,
      x: template.x + i * 8 + rng() * 20,
      variant: ["rusher", "shielded", "flyer", "tank", "ranged", "support", "explosive", "summoner"][Math.floor(rng() * 8)],
    });
  }
  
/**
 * Default character selection for arcade mode.
 * Owns the character if it's unlocked in the save data, otherwise defaults to 0.
 * @param save - Current save data from localStorage
 * @param current - Current character index from save
 * @returns Valid character index (0 if none owned)
 */
  return level;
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

// Get daily seed from date
function getDailySeed() {
// Owned weapons list, computed from save data.
// Filters WEAPON_ORDER to only include weapons the player owns.
// Used for the loadout screen in arcade mode setup.
//
  const today = new Date();
  return today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
}

export default function ArcadeMode() {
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
  const [mode, setMode] = useState("classic");
  const [stageIndex, setStageIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState("setup");
  const [arcadeState, setArcadeState] = useState(null);
  const [score, setScore] = useState(0);
// Mode unlock conditions, checked against current save data.
// @param modeId - The mode identifier string ("classic", "endless", "daily", "bossRush", "gauntlet")
// @param save - Current save data
// @returns boolean indicating if the mode is unlocked
//
// Unlock conditions:
//   classic      - always unlocked
//   endless/daily - requires arcade emblem (beaten classic mode)
//   bossRush     - requires voidCore boss emblem
//   gauntlet     - requires S/SS/VOID rank on all campaign stages
//
  const [gemsSpent, setGemsSpent] = useState(0);
  const [runTimer, setRunTimer] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [totalKills, setTotalKills] = useState(0);
  const [noDamageStages, setNoDamageStages] = useState(0);
  const [runSeed, setRunSeed] = useState(0);
  
  const ownedWeapons = useMemo(() => WEAPON_ORDER.filter((id) => isWeaponOwned(save, id)), [save]);
  const modeConfig = ARCADE_MODES[mode];
// Arcade save state, merged from current save with arcade-specific defaults.
// Includes character, weapons, and abilities unlocked based on stage progress.
// Used when starting or continuing an arcade run.
//
  const modeReward = ARCADE_REWARDS[`${mode}Clear`] || ARCADE_REWARDS.classicClear;
  const maxStages = modeConfig.stages;
  const level = useMemo(() => {
    if (mode === "endless") {
      return generateEndlessStage(runSeed, stageIndex);
    } else if (mode === "daily") {
      const dailySeed = getDailySeed();
      return generateEndlessStage(dailySeed, stageIndex);
    } else if (mode === "bossRush") {
      // Boss rush uses special levels
      return { id: 2000 + stageIndex, name: `Boss ${stageIndex + 1}`, spawn: [2, 15], platforms: [[0, 15, 40, 5]], enemies: [], boss: { id: modeConfig.modifiers.bossList[stageIndex] } };
    } else if (mode === "gauntlet") {
      const baseLevel = getLevel((stageIndex % 10) + 1);
      return { ...baseLevel, id: 3000 + stageIndex, name: `Gauntlet ${stageIndex + 1}` };
    }
    return ARCADE_LEVELS[stageIndex];
  }, [mode, stageIndex, runSeed]);
  
  const cleanLevel = useMemo(() => ({ 
    ...level, 
    stars: [], coins: [], ammo: [], fruits: [], checkpoints: [], tutorials: [],
    challengeModifiers: mode === "gauntlet" ? { eliteChance: 0.4 } : {}
  }), [level, mode]);
  
  const isModeUnlocked = useCallback((modeId) => {
    if (modeId === "classic") return true;
// Stage completion handler.
// Updates score, tracks kills and no-damage stages, advances stage index,
// awards arcade emblem for classic mode victory, or transitions to victory state.
//
// @param payload - Stage completion data: kills, noDamage, health, ammo, lives
//
    if (modeId === "endless" || modeId === "daily") return save.arcadeEmblem === true;
    if (modeId === "bossRush") return save.bossEmblems?.includes("voidCore") === true;
    if (modeId === "gauntlet") {
      // Check if all stages have S rank or higher
      return Object.values(save.stageRanks || {}).every(r => ["S", "SS", "VOID"].includes(r));
    }
    return false;
  }, [save]);

  useEffect(() => {
    if (phase !== "run" || isPaused) return undefined;
    const timerId = setInterval(() => setRunTimer((value) => value + 1), 1000);
    return () => clearInterval(timerId);
  }, [phase, isPaused]);

  if (!save) return null;

  const arcadeSave = {
    ...save,
    character,
    primary,
    secondary,
    abilities: stageIndex >= ARCADE_BALANCE.leapUnlockStage - 1 ? { leap: 1 } : {},
    abilityLoadout: stageIndex >= ARCADE_BALANCE.leapUnlockStage - 1 ? [{ id: "leap", rank: 1 }] : [],
    checkpoint: null,
  };
  
  const retryGems = Math.max(0, Math.floor(score / ARCADE_BALANCE.retryGemThreshold) - gemsSpent);
  
  const begin = () => {
    if (ARCADE_BALANCE.requireTwoWeapons && primary === secondary) return;
    if (!isModeUnlocked(mode)) return;
    setStageIndex(0);
    setArcadeState(null);
    setScore(0);
    setGemsSpent(0);
    setRunTimer(0);
    setTotalKills(0);
    setNoDamageStages(0);
    setIsPaused(false);
    setAttempt((value) => value + 1);
    setRunSeed(Math.floor(Math.random() * 1000000));
    setPhase("run");
  };
// Game phase: "run" - the main gameplay phase.
// Displays the current stage with HUD overlay, canvas, and game state.
// Shows stage progress, timer, score, and lives in the UI overlay.
//
  
  const finishStage = (payload) => {
    setTotalKills(prev => prev + (payload.kills || 0));
    if (payload.noDamage) setNoDamageStages(prev => prev + 1);
    
    const stageMult = Math.pow(ARCADE_BALANCE.stageScoreMult, stageIndex);
    const clearScore = Math.round(ARCADE_BALANCE.scorePerClear * stageMult);
    const killScore = (payload.kills || 0) * ARCADE_BALANCE.scorePerKill;
    const noDamageScore = payload.noDamage ? ARCADE_BALANCE.scoreNoDamage : 0;
    const timeBonus = Math.max(0, (ARCADE_LEVELS[stageIndex]?.parTime || 120) - runTimer) * ARCADE_BALANCE.scoreTimeBonus;
    const stageScore = Math.round((clearScore + killScore + noDamageScore + timeBonus) * stageMult);
    
    setScore(prev => prev + stageScore);
    
    setArcadeState({ 
      health: Math.min(arcadeSave.maxHealth, Math.ceil(payload.health * (1 + ARCADE_BALANCE.healthRestorePerClear))),
      ammo: payload.ammo,
      lives: Math.min(ARCADE_BALANCE.maxLives, (payload.lives || 0) + ARCADE_BALANCE.livesPerClear)
    });
    
    if (stageIndex === maxStages - 1) {
      // Victory
      const newSave = { ...save };
      if (mode === "classic") newSave.arcadeEmblem = true;
      if (mode === "bossRush") newSave.bossEmblems = [...(newSave.bossEmblems || []), "bossRush"];
      if (mode === "gauntlet") newSave.gauntletEmblem = true;
      setSave(writeSave(newSave));
      setPhase("victory");
      return;
    }
    setStageIndex((value) => value + 1);
  };
  
  const restart = () => {
    setStageIndex(0);
    setArcadeState(null);
    setScore(0);
    setGemsSpent(0);
    setRunTimer(0);
    setTotalKills(0);
    setNoDamageStages(0);
    setIsPaused(false);
    setAttempt((value) => value + 1);
    setRunSeed(Math.floor(Math.random() * 1000000));
    setPhase("run");
  };
  
  const continueWithGem = () => {
    if (retryGems < 1) return;
    setGemsSpent((value) => value + 1);
    setAttempt((value) => value + 1);
    setIsPaused(false);
    setPhase("run");
  };
  
  if (phase === "run") {
    const currentStageNum = stageIndex + 1;
    return (
      <div className="pa-root min-h-screen bg-[#05060d]">
        <GameCanvas 
          key={`${attempt}-${stageIndex}-${mode}`}
          level={cleanLevel}
          save={arcadeSave}
          arcade
          arcadeState={arcadeState}
          timer={runTimer}
          score={score}
          retryGems={retryGems}
          onScore={(amount) => setScore((value) => value + amount)}
          onComplete={finishStage}
          onOutOfLives={() => setPhase("gameover")}
          onPauseChange={setIsPaused}
          onQuit={() => navigate("/")}
        />
        {/* Arcade HUD overlay */}
        <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between px-4 pointer-events-none">
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-4">
            <span className="pa-pixel text-[7px] text-[#ffd166]">{modeConfig.name.toUpperCase()}</span>
            <span className="pa-pixel text-[8px] text-[#4be3ff]">STAGE {currentStageNum}/{maxStages === 999 ? "∞" : maxStages}</span>
            <span className="pa-pixel text-[8px] text-[#7af6c8]">SCORE {score.toLocaleString()}</span>
            <span className="pa-pixel text-[8px] text-[#ff3d8b]">❤ {arcadeState?.lives || ARCADE_BALANCE.baseLives}</span>
          </div>
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#4be3ff]" />
            <span className="pa-pixel text-[8px] text-white font-mono">
              {String(Math.floor(runTimer / 60)).padStart(2, "0")}:{String(runTimer % 60).padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>
    );
  }
  
  // Get mode-specific icon
  const getModeIcon = (modeId) => {
    switch (modeId) {
      case "endless": return <Repeat size={18} />;
      case "daily": return <Calendar size={18} />;
      case "bossRush": return <Skull size={18} />;
      case "gauntlet": return <Zap size={18} />;
      default: return <Trophy size={18} />;
    }
  };
  
  return (
    <div className="pa-root relative min-h-screen overflow-hidden bg-[#05060d] text-white">
      <PixelBackdrop theme={save.settings?.backgrounds?.menu} />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-4">
          <button onClick={() => navigate("/")} className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/60">
            <ArrowLeft size={14} /> MAIN MENU
          </button>
          <p className="pa-pixel text-[12px] tracking-widest text-[#ff3d8b]">ARCADE MODE</p>
        </header>
        
        {phase === "setup" && (
          <section className="pa-panel pa-fade-up mx-auto mt-8 w-full max-w-3xl p-5 sm:p-8">
            <p className="pa-pixel text-[8px] text-[#ffd166]">SELECT MODE · CONFIGURE LOADOUT</p>
            <h1 className="pa-pixel mt-3 text-xl sm:text-2xl">THE ARCADE GAUNTLET</h1>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">
              Choose a mode, pick one frame and two different weapons. 
              {modeConfig.description}
            </p>
            
            {/* Mode Selector */}
            <div className="mt-6">
              <p className="pa-pixel text-[7px] text-[#4be3ff]">GAME MODE</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(ARCADE_MODES).map(([modeId, config]) => {
                  const unlocked = isModeUnlocked(modeId);
                  const isSelected = mode === modeId;
                  return (
                    <button
                      key={modeId}
                      onClick={() => unlocked && setMode(modeId)}
                      disabled={!unlocked}
                      className={`pa-panel flex flex-col items-start gap-2 p-4 text-left transition-all ${
                        isSelected 
                          ? "border-[#ff3d8b] bg-[#ff3d8b]/10 ring-1 ring-[#ff3d8b]/30" 
                          : unlocked 
                            ? "border-[#4be3ff]/30 hover:border-[#ff3d8b]/50 hover:bg-[#ff3d8b]/05" 
                            : "border-[#2a2f52] bg-black/25 opacity-50 cursor-not-allowed"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[#ff3d8b]">{getModeIcon(modeId)}</span>
                        <span className="pa-pixel text-[8px] text-white">{config.name}</span>
                      </div>
                      <p className="text-[9px] text-[#c6d2f2]/60 leading-relaxed">{config.description}</p>
                      <div className="flex items-center gap-2 text-[7px] text-[#ffd166]/80">
                        <span>❤ {config.lives}</span>
                        <span>🏃 {config.stages === 999 ? "∞" : config.stages}</span>
                        {!unlocked && <span className="text-[#ff3d8b]">LOCKED</span>}
                      </div>
                    </button>
                  );
                })}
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
// Game phase: "gameover" - displayed when player loses all lives.
// Shows final score, kills, no-damage stages count, and options to continue with gem,
// restart from stage 1, or change mode/loadout.
//
                        {WEAPONS[id].name}{id === (slot ? primary : secondary) ? " · ALREADY PICKED" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            
            {/* Stage Preview */}
            <div className="mt-6">
              <p className="pa-pixel text-[7px] text-[#4be3ff]">STAGE SEQUENCE</p>
              <div className="mt-2 grid grid-cols-5 gap-1 sm:grid-cols-10 lg:grid-cols-12">
                {Array.from({ length: maxStages === 999 ? 12 : maxStages }, (_, i) => (
                  <span key={i} className="pa-pixel border border-[#2a2f52] bg-black/25 px-1 py-2 text-center text-[6px] text-[#c6d2f2]/50">
                    {i === 9 && maxStages > 10 ? "10" : String(i + 1).padStart(2, "0")}
                  </span>
                ))}
                {maxStages === 999 && <span className="pa-pixel border border-[#2a2f52] bg-black/25 px-1 py-2 text-center text-[6px] text-[#4be3ff]">∞</span>}
              </div>
              {mode === "endless" && <p className="pa-pixel mt-2 text-[7px] text-[#ffd166]">ENDLESS: Stages generate procedurally. Difficulty scales forever.</p>}
              {mode === "daily" && <p className="pa-pixel mt-2 text-[7px] text-[#ffd166]">DAILY: Same seed for all players. One attempt per day.</p>}
              {mode === "bossRush" && <p className="pa-pixel mt-2 text-[7px] text-[#ffd166]">BOSS RUSH: No regular enemies. Pure boss encounters.</p>}
              {mode === "gauntlet" && <p className="pa-pixel mt-2 text-[7px] text-[#ffd166]">GAUNTLET: 40% elite affix chance. Requires SS rank on all campaign stages.</p>}
            </div>
            
            <button 
// Game phase: "victory" - displayed when player completes all stages in a mode.
// Shows emblem awarded, final score, kills, no-damage stages, and eligibility notes.
// Provides button to return to main menu.
//
// @param modeConfig - The mode configuration object with name, description, stages, etc.
//
              onClick={begin} 
              disabled={!ownedWeapons.length || (ARCADE_BALANCE.requireTwoWeapons && primary === secondary) || !isModeUnlocked(mode)}
              className="pa-pixel mt-7 flex min-h-12 w-full items-center justify-center gap-2 bg-[#ff3d8b] px-5 py-3 text-[9px] text-[#05060d] disabled:opacity-40"
            >
              <Play size={15} /> START {modeConfig.name.toUpperCase()}
            </button>
            
            {save.arcadeEmblem && mode === "classic" && (
              <p className="pa-pixel mt-4 flex items-center justify-center gap-2 text-[8px] text-[#ffd166]">
                <Award size={16} /> ARCADE EMBLEM EARNED
              </p>
            )}
            {save.bossEmblems?.includes("bossRush") && mode === "bossRush" && (
              <p className="pa-pixel mt-4 flex items-center justify-center gap-2 text-[8px] text-[#ffd166]">
                <Award size={16} /> BOSS RUSH EMBLEM EARNED
              </p>
            )}
            {save.gauntletEmblem && mode === "gauntlet" && (
              <p className="pa-pixel mt-4 flex items-center justify-center gap-2 text-[8px] text-[#ffd166]">
                <Award size={16} /> GAUNTLET MASTER EMBLEM EARNED
              </p>
            )}
          </section>
        )}
        
        {phase === "gameover" && (
          <section className="pa-panel pa-fade-up mx-auto mt-12 w-full max-w-xl p-8 text-center">
            <Skull className="mx-auto h-9 w-9 text-[#ff3d8b]" />
            <p className="pa-pixel pa-gameover-glitch mt-5 text-3xl" data-text="GAME OVER">GAME OVER</p>
            <p className="pa-pixel mt-3 text-[8px] text-[#ffd166]">SCORE {score.toLocaleString()} · KILLS {totalKills} · NO-DAMAGE STAGES {noDamageStages}</p>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">Run ended on stage {stageIndex + 1} of {maxStages === 999 ? "∞" : maxStages}. A retry gem continues from this stage.</p>
            {retryGems > 0 ? (
              <button onClick={continueWithGem} className="pa-pixel mt-6 inline-flex min-h-11 items-center gap-2 border border-[#ffd166]/60 bg-[#ffd166]/10 px-5 py-3 text-[8px] text-[#ffd166]">
                <Award size={14} /> SPEND GEM · CONTINUE STAGE {stageIndex + 1}
              </button>
            ) : (
              <p className="pa-pixel mt-6 text-[7px] text-white/35">EARN {ARCADE_BALANCE.retryGemThreshold.toLocaleString()} POINTS PER RETRY GEM</p>
            )}
            <button onClick={restart} className="pa-pixel mt-4 inline-flex min-h-11 items-center gap-2 bg-[#ff3d8b] px-5 py-3 text-[8px] text-[#05060d]">
              <RotateCcw size={14} /> RESTART FROM STAGE 1
            </button>
            <button onClick={() => setPhase("setup")} className="pa-pixel mt-3 block w-full px-5 py-3 text-[8px] text-[#c6d2f2]/60">
              CHANGE MODE / LOADOUT
            </button>
          </section>
        )}
        
        {phase === "victory" && (
          <section className="pa-panel pa-fade-up mx-auto mt-12 w-full max-w-xl p-8 text-center">
            <Award className="mx-auto h-12 w-12 text-[#ffd166]" />
            <p className="pa-pixel mt-5 text-[9px] text-[#ffd166]">{modeConfig.name.toUpperCase()} COMPLETE</p>
            <h1 className="pa-pixel mt-3 text-2xl">EMBLEM AWARDED</h1>
            <p className="pa-pixel mt-3 text-[8px] text-[#ffd166]">FINAL SCORE {score.toLocaleString()} · KILLS {totalKills} · NO-DAMAGE {noDamageStages}</p>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">Your {modeConfig.name.toLowerCase()} emblem is now displayed on the main menu.</p>
            {mode === "classic" && noDamageStages === maxStages && (
              <p className="pa-pixel mt-4 text-[8px] text-[#a78bfa]">FLAWLESS RUN · VOID RANK ELIGIBLE</p>
            )}
            <button onClick={() => navigate("/")} className="pa-pixel mt-7 bg-[#ffd166] px-5 py-3 text-[8px] text-[#05060d]">
              RETURN TO MAIN MENU
            </button>
          </section>
        )}
      </main>
    </div>
  );
}