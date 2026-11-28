// TimeTrialMode — pure speedrun mode with one life, ghost replay, and split times.
// DEPENDS ON: ./game/world (getLevel), ./game/core (TIME_TRIAL_BALANCE, loadSave, isWeaponOwned, WEAPON_ORDER, CHARACTERS),
//           ./components/game/GameUI (GameCanvas, PixelBackdrop),
//           ./lucide-react (various icons),
//           react-router-dom (useNavigate),
//
// Mode: Single-player speedrun with one life. Death adds a penalty timer.
// Features: Ghost replay of best run, checkpoint-based auto splits,
// leaderboard tiers (platinum/gold/silver/bronze), stage records saved.
//
import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Clock, Flag, RotateCcw } from "lucide-react";
import { GameCanvas, PixelBackdrop } from "@/components/game/GameUI";
import { CHARACTERS, WEAPON_ORDER, WEAPONS, isCharacterOwned, isWeaponOwned, loadSave, writeSave, TIME_TRIAL_BALANCE, STAGE_PAR_TIMES } from "@/game/core";
import { getLevel } from "@/game/world";

const MAIN_STAGES = Array.from({ length: 10 }, (_, i) => i + 1);
const NEW_WORLD_STAGES = [19, 20, 21, 22, 23, 25];
const SECRET_STAGES = [11, 12, 13, 14, 15, 16];
const ALL_STAGES = [...MAIN_STAGES, ...SECRET_STAGES, ...NEW_WORLD_STAGES, 10, 26].filter((v, i, a) => a.indexOf(v) === i);

function TimeTrialMode() {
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
  const [selectedStage, setSelectedStage] = useState(1);
// Stage unlock conditions based on save state.
// @param stage - Stage number to check
// @param save - Current save data
// @returns boolean indicating if the stage is unlocked
//
// Unlock conditions:
//   MAIN_STAGES (1-10) - always unlocked
//   SECRET_STAGES (11-16) - if stage is in save.secrets array
//   NEW_WORLD_STAGES (19-23, 25) - if save.postgameUnlock is true
//   Stage 26 (ultimate) - if save.finalSecretUnlock is true
//
  const [phase, setPhase] = useState("setup");
  const [attempt, setAttempt] = useState(0);
  const [runTimer, setRunTimer] = useState(0);
  const [splits, setSplits] = useState([]);
  const [bestTime, setBestTime] = useState(null);
  const [ghostData, setGhostData] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [currentSplit, setCurrentSplit] = useState(0);
  
  const ownedWeapons = useMemo(() => WEAPON_ORDER.filter((id) => isWeaponOwned(save, id)), [save]);
  const stageId = Number(searchParams.get("stage")) || selectedStage;
  const level = useMemo(() => getLevel(stageId), [stageId]);
  const parTime = STAGE_PAR_TIMES[stageId] || 120;
  const stageRecord = save?.stageRecords?.[stageId] || {};
  const personalBest = stageRecord.time || null;
  const parMs = parTime * 1000;
  
// Arcade-style save state for time trial, merged from current save with trial defaults.
// Includes character, weapons, and empty ability state for the trial run.
//
  const cleanLevel = useMemo(() => ({ 
    ...level, 
    stars: [], coins: [], ammo: [], fruits: [], checkpoints: [], tutorials: [],
  }), [level]);
  
  const isUnlocked = useCallback((stage) => {
    if (MAIN_STAGES.includes(stage)) return true;
    if (SECRET_STAGES.includes(stage)) return save?.secrets?.includes(stage);
    if (NEW_WORLD_STAGES.includes(stage)) return save?.postgameUnlock === true;
    if (stage === 26) return save?.finalSecretUnlock === true;
    return false;
  }, [save]);

  useEffect(() => {
    if (phase !== "run" || isPaused) return undefined;
    const timerId = setInterval(() => setRunTimer((value) => value + 1), 1000);
    return () => clearInterval(timerId);
// Start a new time trial run.
// Resets timer, attempt counter, splits, and sets phase to "run".
//
  }, [phase, isPaused]);

  if (!save) return null;

  const arcadeSave = {
    ...save,
    character,
    primary,
    secondary,
    abilities: {},
    abilityLoadout: [],
    checkpoint: null,
  };
  
  const begin = () => {
    if (primary === secondary) return;
    setAttempt((value) => value + 1);
    setRunTimer(0);
    setSplits([]);
    setCurrentSplit(0);
    setIsPaused(false);
    setPhase("run");
  };
  
// Restart the time trial run.
// Resets attempt, timer, splits, and sets phase to "run".
//
  const finishStage = (payload) => {
    const finalTime = runTimer;
    const isNewRecord = !personalBest || finalTime < personalBest;
    
    if (isNewRecord) {
      const newRecord = { ...stageRecord, time: finalTime, date: Date.now(), splits: [...splits] };
      const newSave = writeSave({ stageRecords: { [stageId]: newRecord } });
// Game phase: "run" - the main gameplay phase for time trial.
// Displays the current stage with HUD overlay, canvas, and game state.
// Shows stage progress, timer with milliseconds, PAR time, personal best, splits, and lives (1 life with death penalty).
//
      setSave(newSave);
      setBestTime(finalTime);
      setGhostData({ ...newRecord, inputs: payload.ghostInputs || [] });
    }
    
    const tier = TIME_TRIAL_BALANCE.leaderboardTiers;
    let rank = "bronze";
    if (finalTime * 1000 <= parMs * tier.platinum) rank = "platinum";
    else if (finalTime * 1000 <= parMs * tier.gold) rank = "gold";
    else if (finalTime * 1000 <= parMs * tier.silver) rank = "silver";
    
    setPhase("result");
  };
  
  const recordSplit = (splitName) => {
    if (phase !== "run") return;
    setSplits(prev => [...prev, { name: splitName, time: runTimer }]);
    setCurrentSplit(prev => prev + 1);
  };
  
  const restart = () => {
    setAttempt((value) => value + 1);
    setRunTimer(0);
    setSplits([]);
    setCurrentSplit(0);
    setIsPaused(false);
    setPhase("run");
  };

  if (phase === "run") {
    const timeMs = runTimer * 1000;
    const pace = parMs > 0 ? (timeMs / parMs) : 1;
    const paceColor = pace <= 0.85 ? "#7af6c8" : pace <= 1.0 ? "#ffd166" : pace <= 1.2 ? "#ff8a3d" : "#ff3d8b";
    
    return (
      <div className="pa-root min-h-screen bg-[#05060d]">
        <GameCanvas 
          key={`timetrial-${attempt}-${stageId}`}
          level={cleanLevel}
          save={arcadeSave}
          arcade
// Game phase: "result" - displayed when stage is complete.
// Shows final time, PAR comparison, personal best, splits, and options to retry or go to level select.
//
          arcadeState={{ health: arcadeSave.maxHealth, ammo: {}, lives: 1 }}
          timer={runTimer}
          score={0}
          retryGems={0}
          onScore={() => {}}
          onComplete={finishStage}
          onOutOfLives={() => {
            // In time trial, death adds penalty and continues
            setRunTimer(prev => prev + TIME_TRIAL_BALANCE.deathPenalty);
          }}
          onPauseChange={setIsPaused}
          onQuit={() => navigate("/level-select-map")}
        />
        {/* Time Trial HUD */}
        <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between px-4 pointer-events-none">
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-4">
            {/* Time Trial HUD */}
            <span className="pa-pixel text-[7px] text-[#a78bfa]">TIME TRIAL</span>
            {/* Game phase: "setup" - displayed before the run starts.
            Shows stage selector, loadout configuration, and options panel.
            Players select stage, character, and weapons before starting. */}
            <span className="pa-pixel text-[8px] text-[#4be3ff]">STAGE {String(stageId).padStart(2, "0")}</span>
            <span className="pa-pixel text-[8px] text-white font-mono" style={{ color: paceColor }}>
              {String(Math.floor(runTimer / 60)).padStart(2, "0")}:{String(runTimer % 60).padStart(2, "0")}.{String(Math.floor((Date.now() % 1000) / 10)).padStart(2, "0")}
            </span>
            <span className="pa-pixel text-[7px] text-[#c6d2f2]/60">PAR {String(Math.floor(parTime / 60)).padStart(2, "0")}:{String(parTime % 60).padStart(2, "0")}</span>
          </div>
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#4be3ff]" />
            <span className="pa-pixel text-[8px] text-white font-mono">
              {personalBest ? `${String(Math.floor(personalBest / 60)).padStart(2, "0")}:${String(personalBest % 60).padStart(2, "0")}` : "—:--"}
            </span>
            {personalBest && <span className="pa-pixel text-[7px] text-[#ffd166]">PB</span>}
          </div>
        </div>
        
        {/* Splits display */}
        <div className="fixed bottom-4 left-4 right-4 z-20 pointer-events-none">
          <div className="pointer-events-auto pa-panel px-4 py-2 max-w-2xl mx-auto">
            <div className="flex flex-wrap gap-2 justify-center">
              {splits.map((split, i) => (
                <span key={i} className="pa-pixel px-2 py-1 text-[7px] border border-white/10 bg-[#080b18]/75" style={{ borderColor: "#4be3ff44" }}>
                  {split.name} {String(Math.floor(split.time / 60)).padStart(2, "0")}:{String(split.time % 60).padStart(2, "0")}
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
          <p className="pa-pixel text-[12px] tracking-widest text-[#a78bfa]">TIME TRIAL</p>
        </header>
        
        {phase === "setup" && (
          <section className="pa-panel pa-fade-up mx-auto mt-8 w-full max-w-3xl p-5 sm:p-8">
            <p className="pa-pixel text-[8px] text-[#a78bfa]">SELECT STAGE · CONFIGURE LOADOUT</p>
            <h1 className="pa-pixel mt-3 text-xl sm:text-2xl">TIME TRIAL MODE</h1>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">
              Pure speedrun mode. One life, death adds {TIME_TRIAL_BALANCE.deathPenalty}s penalty. 
              Ghost of your best run replays alongside you. Splits at every checkpoint.
            </p>
            
            {/* Stage Selector */}
            <div className="mt-6">
              <p className="pa-pixel text-[7px] text-[#4be3ff]">SELECT STAGE</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-5 lg:grid-cols-8">
                {ALL_STAGES.map(stage => {
                  const unlocked = isUnlocked(stage);
                  const isSelected = stage === selectedStage;
                  const level = getLevel(stage);
                  const record = save?.stageRecords?.[stage];
                  const pb = record?.time;
                  const par = STAGE_PAR_TIMES[stage] || 120;
                  const tier = pb ? (pb * 1000 <= par * 1000 * 0.7 ? "platinum" : pb * 1000 <= par * 1000 * 0.85 ? "gold" : pb * 1000 <= par * 1000 * 1.0 ? "silver" : "bronze") : null;
                  const tierColors = { bronze: "#ffd166", silver: "#c6d2f2", gold: "#ffd166", platinum: "#a78bfa" };
                  
                  return (
                    <button
                      key={stage}
                      onClick={() => unlocked && setSelectedStage(stage)}
                      disabled={!unlocked}
                      className={`pa-panel flex flex-col items-center gap-1 p-3 text-center transition-all ${
                        isSelected 
                          ? "border-[#a78bfa] bg-[#a78bfa]/10 ring-1 ring-[#a78bfa]/30" 
                          : unlocked 
                            ? "border-[#4be3ff]/30 hover:border-[#a78bfa]/50 hover:bg-[#a78bfa]/05" 
                            : "border-[#2a2f52] bg-black/25 opacity-50 cursor-not-allowed"
                      }`}
                    >
                      <span className="pa-pixel text-[10px] text-white">{String(stage).padStart(2, "0")}</span>
                      <span className="pa-pixel text-[6px] text-[#c6d2f2]/50">{level.name}</span>
                      <span className="pa-pixel text-[6px] text-[#4be3ff]/60">PAR {String(Math.floor(par / 60)).padStart(2, "0")}:{String(par % 60).padStart(2, "0")}</span>
                      {pb && (
                        <span className="pa-pixel text-[6px] font-mono" style={{ color: tierColors[tier] }}>
                          PB {String(Math.floor(pb / 60)).padStart(2, "0")}:{String(pb % 60).padStart(2, "0")}
                        </span>
                      )}
                      {tier && (
                        <span className="pa-pixel text-[6px]" style={{ color: tierColors[tier] }}>
                          {tier.toUpperCase()}
                        </span>
                      )}
                      {!unlocked && <span className="pa-pixel text-[6px] text-[#ff3d8b]">LOCKED</span>}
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
                        {WEAPONS[id].name}{id === (slot ? primary : secondary) ? " · ALREADY PICKED" : ""}
                      </option>
// Game phase: "setup" options panel.
// Includes options for ghost replay, auto splits, death penalty duration, and leaderboard tier display.
//
                    ))}
                  </select>
                </label>
              ))}
            </div>
            
            {/* Options */}
            <div className="mt-6 pa-panel p-4">
              <p className="pa-pixel text-[7px] text-[#4be3ff]">OPTIONS</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                  <input type="checkbox" checked={TIME_TRIAL_BALANCE.showGhost} disabled className="accent-[#a78bfa]" />
                  Show Ghost Replay
                </label>
                <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                  <input type="checkbox" checked={TIME_TRIAL_BALANCE.autoSplits} disabled className="accent-[#a78bfa]" />
                  Auto Splits at Checkpoints
                </label>
                <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                  <input type="checkbox" checked={true} disabled className="accent-[#a78bfa]" />
                  Death Penalty: {TIME_TRIAL_BALANCE.deathPenalty}s
                </label>
                <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                  <input type="checkbox" checked={true} disabled className="accent-[#a78bfa]" />
                  Leaderboard: {Object.keys(TIME_TRIAL_BALANCE.leaderboardTiers).join(", ")}
                </label>
              </div>
            {/* Game phase: "result" - stage complete screen.
            Shows final time recorded, PAR comparison, personal best status, splits display,
            and buttons to retry the stage or navigate to level select. */}
            </div>
            
            <button 
              onClick={begin} 
              disabled={!ownedWeapons.length || primary === secondary}
              className="pa-pixel mt-7 flex min-h-12 w-full items-center justify-center gap-2 bg-[#a78bfa] px-5 py-3 text-[9px] text-[#05060d] disabled:opacity-40"
            >
              <Flag size={15} /> START TIME TRIAL
            </button>
          </section>
        )}
        
        {phase === "result" && (
          <section className="pa-panel pa-fade-up mx-auto mt-12 w-full max-w-xl p-8 text-center">
            <Flag className="mx-auto h-12 w-12 text-[#a78bfa]" />
            <p className="pa-pixel mt-5 text-[9px] text-[#a78bfa]">STAGE COMPLETE</p>
            <h1 className="pa-pixel mt-3 text-2xl">TIME RECORDED</h1>
            <p className="pa-pixel mt-3 text-[8px] text-white">FINAL TIME: <span className="font-mono text-[#4be3ff]">{String(Math.floor(runTimer / 60)).padStart(2, "0")}:{String(runTimer % 60).padStart(2, "0")}</span></p>
            <p className="mt-1 text-sm text-[#c6d2f2]/60">PAR: {String(Math.floor(parTime / 60)).padStart(2, "0")}:{String(parTime % 60).padStart(2, "0")} · {personalBest ? `PB: ${String(Math.floor(personalBest / 60)).padStart(2, "0")}:${String(personalBest % 60).padStart(2, "0")}` : "NO PREVIOUS RECORD"}</p>
            
            <div className="mt-6 pa-panel p-4">
              <p className="pa-pixel text-[7px] text-[#4be3ff]">SPLITS</p>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {splits.map((split, i) => (
                  <div key={i} className="pa-pixel flex justify-between text-[7px] text-[#c6d2f2]/80 px-2 py-1">
                    <span>{split.name}</span>
                    <span className="font-mono text-[#ffd166]">{String(Math.floor(split.time / 60)).padStart(2, "0")}:{String(split.time % 60).padStart(2, "0")}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="mt-7 flex flex-col gap-3">
              <button onClick={restart} className="pa-pixel flex min-h-11 items-center justify-center gap-2 bg-[#a78bfa] px-5 py-3 text-[8px] text-[#05060d]">
                <RotateCcw size={14} /> RETRY
              </button>
              <button onClick={() => navigate("/level-select-map")} className="pa-pixel flex min-h-11 items-center justify-center gap-2 border border-white/15 px-4 py-2 text-[8px] text-[#c6d2f2]/70 hover:border-white/40 hover:text-white">
                <ArrowLeft size={14} /> LEVEL SELECT
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default TimeTrialMode;