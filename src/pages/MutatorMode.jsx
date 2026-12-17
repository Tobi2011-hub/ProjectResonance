// MutatorMode — Custom modifier combinations for challenging gameplay.
// Build your own challenge by selecting mutators from categories: player, enemy, world, misc.
// Each mutator adds a score multiplier, encouraging strategic stacking for higher scores.
// DEPENDS ON: ./game/world (getLevel, mulberry32), ./game/core (MUTATOR_BALANCE, loadSave, isWeaponOwned, WEAPON_ORDER, CHARACTERS),
//           ./components/game/GameUI (GameCanvas, PixelBackdrop),
//           ./lucide-react (various icons),
//           react-router-dom (useNavigate),
//
// Layout:
//   Three-tab interface: MODIFIERS (left), PREVIEW (top-right), SETTINGS (bottom-right)
//   MODIFIERS tab: Toggle mutators on/off, view active modifiers and score multiplier
//   PREVIEW tab: View seed, stages, lives configuration, stage sequence list
//   SETTINGS tab: Global settings (ghost, save best score, track times, share seed)
//
// Phase states: setup (configure mutators/loadout), run (playing), gameover (ended), result (scoring)
//
// Mutator categories:
//   player: Adjust player stats (HP, damage, abilities)
//   enemy: Modify enemy stats (HP, speed, damage, affixes)
//   world: Stage modifications (mirror, bosses only, dash disable)
//   misc: General gameplay changes (ammo, reload, healing, one-hit)
//
/**
 * MUTATOR MODE — Custom modifier combinations.
 * Build your own challenge or play community seeds.
 * Desktop: 3-column (Modifiers | Preview | Settings)
 * Mobile: Tabbed single-column with bottom tab bar
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Award, Play, RotateCcw, SlidersHorizontal, Zap as ZapIcon, Shield, Skull } from "lucide-react";
import { GameCanvas, PixelBackdrop } from "@/components/game/GameUI";
import { CHARACTERS, WEAPON_ORDER, WEAPONS, isCharacterOwned, isWeaponOwned, loadSave, writeSave, MUTATOR_BALANCE } from "@/game/core";
import { getLevel } from "@/game/world";

const TABS = [
  { id: "modifiers", label: "MODIFIERS", icon: ZapIcon },
  { id: "preview", label: "PREVIEW", icon: SlidersHorizontal },
  { id: "settings", label: "SETTINGS", icon: Award },
];

const MUTATOR_CATEGORIES = {
  player: { label: "PLAYER", color: "#4be3ff", icon: Shield },
  enemy: { label: "ENEMIES", color: "#ff3d8b", icon: Skull },
  world: { label: "WORLD", color: "#ffd166", icon: ZapIcon },
  misc: { label: "MISC", color: "#7af6c8", icon: Award },
};

function MutatorMode() {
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
// All available mutators from balance configuration.
// Pulled from MUTATOR_BALANCE.mutatorPool and grouped by category for UI display.
// Each mutator has: id, name, desc, category, scoreMult, and optional gameplay effects.
//
    const current = loadSave();
    return isWeaponOwned(current, current?.secondary) ? current.secondary : "blade";
  });
  const [tab, setTab] = useState("modifiers");
  const [phase, setPhase] = useState("setup");
  const [attempt, setAttempt] = useState(0);
  const [runTimer, setRunTimer] = useState(0);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [activeMutators, setActiveMutators] = useState([]);
  const [customSeed, setCustomSeed] = useState("");
  const [stages, setStages] = useState(10);
  const [lives, setLives] = useState(3);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [stageResults, setStageResults] = useState([]);

  const ownedWeapons = useMemo(() => WEAPON_ORDER.filter((id) => isWeaponOwned(save, id)), [save]);

  // All available mutators from balance
  const allMutators = useMemo(() => MUTATOR_BALANCE.mutatorPool, []);

// Deterministic seeded RNG for mutator stage generation.
// Uses mulberry32 algorithm with seed constructed from active mutator IDs, stages count, lives, and custom seed.
// Ensures consistent stage generation for the same mutator configuration.
//
  // Group mutators by category
  const groupedMutators = useMemo(() => {
    const groups = { player: [], enemy: [], world: [], misc: [] };
    allMutators.forEach((mut) => {
      const cat = MUTATOR_CATEGORIES[mut.category] ? mut.category : "misc";
      groups[cat].push(mut);
    });
    return groups;
// Apply mutator modifiers to level configuration.
// Iterates through active mutators and applies their effects to the level object.
// Supported mutator effects:
//   enemyHpMult, enemySpeedMult, enemyDmgMult - enemy statistics scaling
//   forcedAffix - adds elite affix to enemies
//   mirrorStage - mirrors the level layout
//   bossesOnly - removes regular enemies, sets challenge mode
//   disableDash, noAbilities, ammoMult, disableReload - challenge flags
//   playerHpMult, playerDmgMult - player statistics scaling
//   disableHealing, oneHit - extreme challenge flags
//
// @param lvl - Base level configuration to modify
// @param mut - Mutator object to apply
// @param field - Field name for enemy stat scaling
// @returns Modified level configuration
//
  }, [allMutators]);

  // Calculate total score multiplier
  const scoreMultiplier = useMemo(() => {
    return activeMutators.reduce((mult, m) => mult + (m.scoreMult || 0), 1.0);
  }, [activeMutators]);

  // Generate deterministic seed from active mutators
  const runSeed = useMemo(() => {
    if (customSeed) return parseInt(customSeed, 10) || Date.now();
    const str = activeMutators.map((m) => m.id).sort().join(",") + stages + lives;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) || Date.now();
  }, [activeMutators, stages, lives, customSeed]);

  // Generate stages for this run
  const runStages = useMemo(() => {
    const stageIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26];
    const rng = mulberry32(runSeed);
    const selected = [...stageIds].sort(() => rng() - 0.5).slice(0, stages);
// Apply enemy statistic multiplier.
// Maps enemy HP, speed, or damage fields to their modified values.
// Uses ceil rounding to ensure values are whole numbers.
// Default base values: HP=100, speed=60, damage=30 if field not found in enemy data.
//
    return selected.map((id, i) => ({ id, index: i, level: getLevel(id) }));
  }, [runSeed, stages]);

  const currentStage = runStages[currentStageIndex];
  const level = currentStage?.level || getLevel(1);

  // Apply mutators to level
  const modifiedLevel = useMemo(() => {
    let lvl = { ...level, stars: [], coins: [], ammo: [], fruits: [], checkpoints: [], tutorials: [] };
    activeMutators.forEach((mut) => {
// Game phase: "run" - the main gameplay phase for mutator run.
// Displays the current modified stage with HUD overlay, canvas, and game state.
// Shows stage progress, timer, score with mutator multiplier, lives, and active mutator display.
//
// Mutator HUD displays: run timer, score with multiplier, lives count, and active mutator list.
//
      if (mut.enemyHpMult) lvl = applyEnemyMult(lvl, mut.enemyHpMult, "hp");
      if (mut.enemySpeedMult) lvl = applyEnemyMult(lvl, mut.enemySpeedMult, "speed");
      if (mut.enemyDmgMult) lvl = applyEnemyMult(lvl, mut.enemyDmgMult, "damage");
      if (mut.forcedAffix) {
        lvl.enemies = (lvl.enemies || []).map((e) => ({
          ...e,
          affixes: [MUTATOR_BALANCE.mutatorPool.find((m) => m.id === "eliteOnly")?.availableAffixes?.[0] || "armored"],
        }));
      }
      if (mut.mirrorStage) lvl = { ...lvl, mirrored: true };
      if (mut.bossesOnly) {
        lvl.enemies = [];
        lvl.challenge = true;
      }
      if (mut.disableDash) lvl.challenge = { ...lvl.challenge, disableDash: true };
      if (mut.noAbilities) lvl.challenge = { ...lvl.challenge, noAbilities: true };
      if (mut.ammoMult !== undefined) lvl.challenge = { ...lvl.challenge, ammo: mut.ammoMult };
      if (mut.disableReload) lvl.challenge = { ...lvl.challenge, disableReload: true };
      if (mut.playerHpMult !== undefined) lvl.challenge = { ...lvl.challenge, playerHpMult: mut.playerHpMult };
      if (mut.playerDmgMult !== undefined) lvl.challenge = { ...lvl.challenge, playerDmgMult: mut.playerDmgMult };
      if (mut.disableHealing) lvl.challenge = { ...lvl.challenge, disableHealing: true };
      if (mut.oneHit) lvl.challenge = { ...lvl.challenge, oneHit: true };
    });
    return lvl;
  }, [level, activeMutators]);

  function applyEnemyMult(lvl, mult, field) {
// Toggle a mutator on or off in the active mutators list.
// @param mut - Mutator object to toggle
// @returns New activeMutators array with the mutator added or removed
//
    return {
      ...lvl,
      enemies: (lvl.enemies || []).map((e) => ({
        ...e,
        [field]: Math.ceil((e[field] || (field === "hp" ? 100 : field === "speed" ? 60 : 30)) * mult),
      })),
    };
  }
// Stage completion handler for mutator runs.
// Calculates stage score based on payload (kills, damageTaken, maxCombo, parries),
// applies the score multiplier from active mutators, and records the result.
// Advances to next stage or marks run as complete.
//

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  useEffect(() => {
    if (phase !== "run" || isPaused) return undefined;
    const timerId = setInterval(() => setRunTimer((v) => v + 1), 1000);
    return () => clearInterval(timerId);
  }, [phase, isPaused]);

  if (!save) return null;

  const mutatorSave = {
    ...save,
    character,
    primary,
    secondary,
    abilities: {},
    abilityLoadout: [],
// Calculate stage score based on performance metrics.
// Uses weights from MUTATOR_BALANCE.scoreWeights to distribute score across:
//   timeScore: Based on remaining time (faster = higher score)
//   damageScore: Based on damage taken (less damage = higher score)
//   killScore: Based on number of kills (more kills = higher score)
//   comboScore: Based on maximum combo count (bigger combo = higher score)
//   parryScore: Based on number of parries (more parries = higher score)
//
// @param payload - Stage completion data: kills, damageTaken, maxCombo, parries
// @returns Rounded total stage score
// Restart the mutator run.
// Resets attempt counter, timer, score, stage results, and sets phase to "run".
// Same as begin() for continuing with the same mutator configuration.
//
//
    checkpoint: null,
  };

  // Apply mutator effects to save
  activeMutators.forEach((mut) => {
    if (mut.disableDash) mutatorSave.challenge = { ...mutatorSave.challenge, disableDash: true };
    if (mut.noAbilities) mutatorSave.challenge = { ...mutatorSave.challenge, noAbilities: true };
// Transition to setup phase.
// Returns to the modifier configuration screen allowing mutator changes.
//
// Game phase: "run" - the main gameplay phase for mutator runs.
// Displays the current modified stage with HUD overlay showing score multiplier, active mutators, timer, and lives.
// Canvas uses modifiedLevel and mutatorSave for gameplay.
//
// Active mutators display shows each mutator name with its score multiplier effect,
// updating dynamically as mutators are toggled on/off.
//
    if (mut.ammoMult !== undefined) mutatorSave.challenge = { ...mutatorSave.challenge, ammo: mut.ammoMult };
    if (mut.disableReload) mutatorSave.challenge = { ...mutatorSave.challenge, disableReload: true };
    if (mut.playerHpMult !== undefined) mutatorSave.maxHealth = Math.ceil(mutatorSave.maxHealth * mut.playerHpMult);
    if (mut.playerDmgMult !== undefined) mutatorSave.challenge = { ...mutatorSave.challenge, damage: mut.playerDmgMult };
    if (mut.disableHealing) mutatorSave.challenge = { ...mutatorSave.challenge, disableHealing: true };
    if (mut.oneHit) mutatorSave.maxHealth = 1;
  });

  const toggleMutator = (mutator) => {
    setActiveMutators((prev) =>
      prev.some((m) => m.id === mutator.id)
        ? prev.filter((m) => m.id !== mutator.id)
        : [...prev, mutator]
    );
  };

  const begin = () => {
    if (primary === secondary) return;
    setAttempt((v) => v + 1);
    setRunTimer(0);
    setScore(0);
    setTotalScore(0);
    setStageResults([]);
    setCurrentStageIndex(0);
    setIsPaused(false);
    setPhase("run");
  };

  const finishStage = (payload) => {
    const stageScore = calculateStageScore(payload);
    const modifiedScore = Math.round(stageScore * scoreMultiplier);
    setScore((prev) => prev + modifiedScore);
    setTotalScore((prev) => prev + modifiedScore);
    setStageResults((prev) => [...prev, { stage: currentStageIndex + 1, score: modifiedScore, time: runTimer, ...payload }]);

    if (currentStageIndex === runStages.length - 1) {
      setPhase("result");
      const newSave = writeSave({
        mutatorResults: {
          ...save.mutatorResults,
          [Date.now()]: {
            seed: runSeed,
            mutators: activeMutators.map((m) => m.id),
            score: totalScore + modifiedScore,
            stages: stages,
            lives: lives,
            date: Date.now(),
          },
// Game phase: "gameover" - displayed when player loses all lives.
// Shows final score with multiplier, modifiers active, and stage breakdown.
// Provides buttons to retry same seed or return to setup for new mutators.
//
        },
      });
      setSave(newSave);
    } else {
      setRunTimer(0);
      setCurrentStageIndex((v) => v + 1);
      setPhase("run");
    }
  };

  const calculateStageScore = (payload) => {
    const weights = MUTATOR_BALANCE.scoreWeights;
    const timeScore = Math.max(0, 1000 - runTimer * 10) * weights.time;
    const damageScore = Math.max(0, 1000 - (payload.damageTaken || 0) * 5) * weights.damageTaken;
    const killScore = (payload.kills || 0) * 50 * weights.kills;
    const comboScore = (payload.maxCombo || 0) * 20 * weights.combo;
    const parryScore = (payload.parries || 0) * 100 * weights.parryDodge;
    return Math.round(timeScore + damageScore + killScore + comboScore + parryScore);
  };

  const restart = () => {
    setAttempt((v) => v + 1);
    setRunTimer(0);
    setScore(0);
    setTotalScore(0);
    setStageResults([]);
    setCurrentStageIndex(0);
    setIsPaused(false);
    setPhase("run");
  };

// Game phase: "result" - displayed when mutator run is complete.
// Shows final total score, multiplier, modifiers list, and stage breakdown.
// Provides buttons to retry same seed or start new mutators.
//
  const goToSetup = () => setPhase("setup");

  if (phase === "run") {
    return (
      <div className="pa-root min-h-screen bg-[#05060d]">
        <GameCanvas
          key={`mutator-${attempt}-${currentStageIndex}`}
          level={modifiedLevel}
          save={mutatorSave}
          arcade
          gameMode="extra"
          arcadeState={{ health: mutatorSave.maxHealth, ammo: mutatorSave.ammo, lives }}
          timer={runTimer}
          score={score}
          retryGems={0}
          onScore={(amount) => setScore((v) => v + amount)}
          onComplete={finishStage}
          onOutOfLives={() => setPhase("gameover")}
          onPauseChange={setIsPaused}
          onQuit={goToSetup}
        />
        {/* Mutator HUD */}
        <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between px-4 pointer-events-none">
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-4 flex-wrap">
            <span className="pa-pixel text-[7px] text-[#ffd166]">MUTATOR RUN</span>
            <span className="pa-pixel text-[8px] text-[#4be3ff]">STAGE {currentStageIndex + 1}/{stages}</span>
            <span className="pa-pixel text-[8px] text-[#ffd166]">SCORE {score.toLocaleString()}</span>
            <span className="pa-pixel text-[8px] text-[#ff3d8b]">❤ {lives}</span>
            <span className="pa-pixel text-[7px] text-[#a78bfa]">×{scoreMultiplier.toFixed(2)}</span>
          </div>
          <div className="pointer-events-auto pa-panel px-4 py-2 flex items-center gap-2">
            <Play className="h-4 w-4 text-[#4be3ff]" />
            <span className="pa-pixel text-[8px] text-white font-mono">
              {String(Math.floor(runTimer / 60)).padStart(2, "0")}:{String(runTimer % 60).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* Active mutators display */}
        <div className="fixed top-20 left-4 right-4 z-20 pointer-events-none">
          <div className="pointer-events-auto pa-panel px-4 py-2 max-w-4xl mx-auto">
            <div className="flex flex-wrap gap-2 justify-center">
              {activeMutators.map((mut, i) => (
                <span key={i} className="pa-pixel px-3 py-1 text-[7px] border border-white/10 bg-[#080b18]/75" style={{ borderColor: `${MUTATOR_CATEGORIES[mut.category]?.color}44`, background: `${MUTATOR_CATEGORIES[mut.category]?.color}10` }}>
                  {mut.name}: {mut.desc}
                </span>
              ))}
              {activeMutators.length === 0 && (
                <span className="pa-pixel px-3 py-1 text-[7px] text-[#c6d2f2]/40">NO MODIFIERS ACTIVE — BASE MULTIPLIER ×1.00</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pa-root relative min-h-screen overflow-hidden bg-[#05060d] text-white">
      <PixelBackdrop theme={save.settings?.backgrounds?.menu} />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-4">
          <button onClick={() => navigate("/")} className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/60">
            <ArrowLeft size={14} /> MAIN MENU
          </button>
          <p className="pa-pixel text-[12px] tracking-widest text-[#ffd166]">MUTATOR RUNS</p>
        </header>

        {phase === "setup" && (
          <section className="pa-panel pa-fade-up mx-auto mt-8 w-full max-w-6xl p-5 sm:p-8">
            <p className="pa-pixel text-[8px] text-[#ffd166]">BUILD YOUR CHALLENGE · CONFIGURE LOADOUT</p>
            <h1 className="pa-pixel mt-3 text-xl sm:text-2xl">MUTATOR RUNS</h1>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">
              Custom modifier combinations. Build your own challenge or play community seeds.
              Each modifier adds a score multiplier. Stack them for higher scores.
            </p>

            {/* Tab Bar */}
            <div className="mt-6 border-b border-white/10 flex gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`pa-pixel flex items-center gap-1 px-4 py-2 text-[7px] transition-colors ${
                    tab === t.id ? "text-[#ffd166] border-b-2 border-[#ffd166]" : "text-[#c6d2f2]/50 hover:text-white"
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              ))}
            </div>

            {/* Modifiers Tab */}
            {tab === "modifiers" && (
              <div className="mt-6">
                <div className="pa-panel p-4 mb-4">
                  <div className="flex items-center justify-between">
                    <p className="pa-pixel text-[7px] text-[#ffd166]">ACTIVE MODIFIERS</p>
                    <span className="pa-pixel text-[8px] text-[#a78bfa]">SCORE MULTIPLIER: ×{scoreMultiplier.toFixed(2)}</span>
                  </div>
                  {activeMutators.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {activeMutators.map((mut, i) => (
                        <span key={i} className="pa-pixel px-3 py-1 text-[7px] border border-white/10" style={{ borderColor: `${MUTATOR_CATEGORIES[mut.category]?.color}66`, background: `${MUTATOR_CATEGORIES[mut.category]?.color}20`, color: MUTATOR_CATEGORIES[mut.category]?.color }}>
                          {mut.name} (+{mut.scoreMult?.toFixed(2) || "0.00"}x)
                          <button onClick={() => toggleMutator(mut)} className="ml-2 text-[#ff3d8b] hover:text-white">×</button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 pa-pixel text-[7px] text-[#c6d2f2]/40">NO MODIFIERS SELECTED — BASE RUN (×1.00)</p>
                  )}
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(MUTATOR_CATEGORIES).map(([catKey, cat]) => (
                    <div key={catKey} className="pa-panel p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <cat.icon className="h-4 w-4" style={{ color: cat.color }} />
                        <p className="pa-pixel text-[7px]" style={{ color: cat.color }}>{cat.label}</p>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {groupedMutators[catKey]?.map((mut) => (
                          <label key={mut.id} className="flex items-center gap-2 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={activeMutators.some((m) => m.id === mut.id)}
                              onChange={() => toggleMutator(mut)}
                              className="accent-[#4be3ff] h-4 w-4"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="pa-pixel text-[7px] text-white truncate">{mut.name}</p>
                              <p className="text-[8px] text-[#c6d2f2]/60 truncate">{mut.desc}</p>
                            </div>
                            <span className="pa-pixel text-[7px] text-[#a78bfa]">+{mut.scoreMult?.toFixed(2) || "0.00"}x</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Preview Tab */}
            {tab === "preview" && (
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">RUN SEED</p>
                  <input
                    type="text"
                    value={customSeed || runSeed}
                    onChange={(e) => setCustomSeed(e.target.value)}
                    placeholder="AUTO-GENERATED"
                    className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white font-mono"
                  />
                  <p className="pa-pixel mt-1 text-[7px] text-[#c6d2f2]/50">Leave blank for auto seed from modifiers</p>
                </div>

                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">STAGES</p>
                  <input
                    type="number"
                    value={stages}
                    onChange={(e) => setStages(Math.min(20, Math.max(1, Number(e.target.value))))}
                    min={1}
                    max={20}
                    className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white"
                  />
                </div>

                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">LIVES</p>
                  <input
                    type="number"
                    value={lives}
                    onChange={(e) => setLives(Math.min(9, Math.max(1, Number(e.target.value))))}
                    min={1}
                    max={9}
                    className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white"
                  />
                </div>

                <div className="pa-panel p-4 sm:col-span-2 lg:col-span-3">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">STAGE SEQUENCE (SEED: {runSeed})</p>
                  <div className="mt-2 grid grid-cols-5 gap-1 sm:grid-cols-10 lg:grid-cols-12">
                    {runStages.map((s, i) => (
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
              </div>
            )}

            {/* Settings Tab */}
            {tab === "settings" && (
              <div className="mt-6 pa-panel p-4">
                <p className="pa-pixel text-[7px] text-[#4be3ff]">GLOBAL SETTINGS</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={MUTATOR_BALANCE.showGhost || false} disabled className="accent-[#ffd166]" /> Show Ghost
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={true} disabled className="accent-[#ffd166]" /> Save Best Score
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={true} disabled className="accent-[#ffd166]" /> Track Per-Stage Times
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={true} disabled className="accent-[#ffd166]" /> Share Seed on Victory
                  </label>
                </div>
              </div>
            )}

            {/* Loadout */}
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              <label className="pa-pixel flex flex-col gap-2 text-[7px] text-[#4be3ff]">
                CHARACTER / FRAME
                <select value={character} onChange={(e) => setCharacter(Number(e.target.value))} className="bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                  {CHARACTERS.map((frame, index) => isCharacterOwned(save, index) ? <option key={frame.id} value={index}>{frame.name}</option> : null)}
                </select>
              </label>
              {[primary, secondary].map((weapon, slot) => (
                <label key={slot} className="pa-pixel flex flex-col gap-2 text-[7px] text-[#4be3ff]">
                  {slot ? "SECONDARY" : "PRIMARY"} WEAPON
                  <select value={weapon} onChange={(e) => (slot ? setSecondary(e.target.value) : setPrimary(e.target.value))} className="bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                    {ownedWeapons.map((id) => (
                      <option key={id} value={id} disabled={id === (slot ? primary : secondary)}>
                        {WEAPONS[id].name}{id === (slot ? primary : secondary) ? " · ALREADY PICKED" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <button onClick={begin} disabled={!ownedWeapons.length || primary === secondary} className="pa-pixel mt-7 flex min-h-12 w-full items-center justify-center gap-2 bg-[#ffd166] px-5 py-3 text-[9px] text-[#05060d] disabled:opacity-40">
              <Play size={15} /> START MUTATOR RUN
            </button>
          </section>
        )}

        {phase === "gameover" && (
          <section className="pa-panel pa-fade-up mx-auto mt-12 w-full max-w-xl p-8 text-center">
            <Skull className="mx-auto h-9 w-9 text-[#ff3d8b]" />
            <p className="pa-pixel pa-gameover-glitch mt-5 text-3xl" data-text="RUN ENDED">RUN ENDED</p>
            <p className="pa-pixel mt-3 text-[8px] text-[#ffd166]">SCORE {score.toLocaleString()} (×{scoreMultiplier.toFixed(2)})</p>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">Run ended on stage {currentStageIndex + 1} of {stages}.</p>
            <button onClick={restart} className="pa-pixel mt-4 inline-flex min-h-11 items-center gap-2 bg-[#ff3d8b] px-5 py-3 text-[8px] text-[#05060d]">
              <RotateCcw size={14} /> RETRY SAME SEED
            </button>
            <button onClick={goToSetup} className="pa-pixel mt-3 block w-full px-5 py-3 text-[8px] text-[#c6d2f2]/60">
              MODIFY MUTATORS
            </button>
          </section>
        )}

        {phase === "result" && (
          <section className="pa-panel pa-fade-up mx-auto mt-12 w-full max-w-xl p-8 text-center">
            <Award className="mx-auto h-12 w-12 text-[#ffd166]" />
            <p className="pa-pixel mt-5 text-[9px] text-[#ffd166]">MUTATOR RUN COMPLETE</p>
            <h1 className="pa-pixel mt-3 text-2xl">FINAL SCORE: {totalScore.toLocaleString()}</h1>
            <p className="pa-pixel mt-3 text-[8px] text-[#a78bfa]">MULTIPLIER: ×{scoreMultiplier.toFixed(2)}</p>
            <p className="pa-pixel mt-1 text-[7px] text-[#7af6c8]">MODIFIERS: {activeMutators.map((m) => m.name).join(", ") || "NONE"}</p>
            <div className="mt-6 pa-panel p-4">
              <p className="pa-pixel text-[7px] text-[#ffd166]">STAGE BREAKDOWN</p>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {stageResults.map((r, i) => (
                  <div key={i} className="pa-pixel flex justify-between text-[7px] text-[#c6d2f2]/80 px-2 py-1">
                    <span>STAGE {r.stage}</span>
                    <span className="font-mono text-[#ffd166]">{r.score.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-7 flex flex-col gap-3">
              <button onClick={restart} className="pa-pixel flex min-h-11 items-center justify-center gap-2 bg-[#ffd166] px-5 py-3 text-[8px] text-[#05060d]">
                <RotateCcw size={14} /> RETRY SAME SEED
              </button>
              <button onClick={goToSetup} className="pa-pixel flex min-h-11 items-center justify-center gap-2 border border-white/15 px-4 py-2 text-[8px] text-[#c6d2f2]/70 hover:border-white/40 hover:text-white">
                <SlidersHorizontal size={14} /> NEW MUTATORS
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default MutatorMode;