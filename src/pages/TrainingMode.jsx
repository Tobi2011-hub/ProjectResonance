import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Award, Play, RotateCcw, SlidersHorizontal, Target, Zap } from "lucide-react";
import { GameCanvas, PixelBackdrop } from "@/components/game/GameUI";
import { CHARACTERS, WEAPON_ORDER, WEAPONS, isCharacterOwned, isWeaponOwned, loadSave, writeSave, TRAINING_BALANCE } from "@/game/core";

const TRAINING_LEVEL = {
  id: 999,
  name: "Training Grounds",
  theme: "blue",
  spawn: [2, 10],
  platforms: [
    [0, 15, 40, 2],  // Ground
    [5, 12, 6, 1],   // Platform 1
    [15, 10, 6, 1],  // Platform 2
    [25, 12, 6, 1],  // Platform 3
    [35, 10, 6, 1],  // Platform 4
  ],
  enemies: [],
  movers: [],
  trapSpikes: [],
  spikes: [],
  saws: [],
  stars: [],
  coins: [],
  ammo: [],
  fruits: [],
  checkpoints: [],
  tutorials: [],
  accent: "#4be3ff",
};

function TrainingMode() {
  const navigate = useNavigate();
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
  const [tab, setTab] = useState("enemies");
  const [phase, setPhase] = useState("setup");
  const [attempt, setAttempt] = useState(0);
  const [spawnedEnemies, setSpawnedEnemies] = useState([]);
  const [selectedEnemyType, setSelectedEnemyType] = useState("rusher");
  const [selectedAffix, setSelectedAffix] = useState("none");
  const [enemyCount, setEnemyCount] = useState(1);
  const [infiniteHealth, setInfiniteHealth] = useState(true);
  const [infiniteEnergy, setInfiniteEnergy] = useState(true);
  const [infiniteAmmo, setInfiniteAmmo] = useState(true);
  const [showHitboxes, setShowHitboxes] = useState(true);
  const [showFrameData, setShowFrameData] = useState(true);
  const [dummyHp, setDummyHp] = useState(0);
  const [dummyBehavior, setDummyBehavior] = useState("static");
  const [bossType, setBossType] = useState("voidCore");
  const [bossPhase, setBossPhase] = useState(1);
  const [bossInvincible, setBossInvincible] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordedInputs, setRecordedInputs] = useState([]);
  const [playback, setPlayback] = useState(false);
  
  const ownedWeapons = useMemo(() => WEAPON_ORDER.filter((id) => isWeaponOwned(save, id)), [save]);
  const cleanLevel = useMemo(() => ({ ...TRAINING_LEVEL }), []);
  
  const enemyTypes = TRAINING_BALANCE.spawnControls.availableTypes;
  const affixOptions = ["none", ...TRAINING_BALANCE.spawnControls.availableAffixes];
  const bossTypes = TRAINING_BALANCE.bossPractice.availableBosses;

  if (!save) return null;

  const trainingSave = {
    ...save,
    character,
    primary,
    secondary,
    abilities: { leap: 2, phase: 2, glide: 2, magnet: 2, overdrive: 2, wallcling: 2, resonantShield: 2, dashStrike: 2, energySiphon: 2, quickReload: 2, perfectParry: 2, airDash: 2, gravityWell: 2, chainPulse: 2, voidBlink: 2, pulseWave: 2, criticalFocus: 2, resonanceBurst: 2 },
    abilityLoadout: [
      { id: "leap", rank: 2 }, { id: "phase", rank: 2 }, { id: "glide", rank: 2 },
      { id: "magnet", rank: 2 }, { id: "overdrive", rank: 2 }, { id: "wallcling", rank: 2 },
      { id: "resonantShield", rank: 2 }, { id: "dashStrike", rank: 2 }, { id: "energySiphon", rank: 2 },
      { id: "quickReload", rank: 2 }, { id: "perfectParry", rank: 2 }, { id: "airDash", rank: 2 },
      { id: "gravityWell", rank: 2 }, { id: "chainPulse", rank: 2 }, { id: "voidBlink", rank: 2 },
      { id: "pulseWave", rank: 2 }, { id: "criticalFocus", rank: 2 }, { id: "resonanceBurst", rank: 2 },
    ],
    checkpoint: null,
  };

  const spawnEnemy = () => {
    const spawnX = 10 + Math.random() * 20;
    const newEnemy = {
      id: Date.now() + Math.random(),
      x: spawnX,
      y: 10,
      minX: 5,
      maxX: 35,
      variant: selectedEnemyType,
      affixes: selectedAffix !== "none" ? [selectedAffix] : [],
    };
    setSpawnedEnemies(prev => [...prev.slice(-TRAINING_BALANCE.spawnControls.maxEnemies + 1), newEnemy]);
  };

  const clearEnemies = () => setSpawnedEnemies([]);

  const begin = () => {
    setAttempt((value) => value + 1);
    setPhase("run");
  };

  const handleRecording = () => {
    if (!recording) {
      setRecordedInputs([]);
      setRecording(true);
    } else {
      setRecording(false);
      // Save recording
      const newSave = writeSave({ trainingRecordings: { [primary]: recordedInputs } });
      setSave(newSave);
    }
  };

  if (phase === "run") {
    return (
      <div className="pa-root min-h-screen bg-[#05060d]">
        <GameCanvas 
          key={`training-${attempt}`}
          level={cleanLevel}
          save={trainingSave}
          arcade
          gameMode="extra"
          arcadeState={{ health: infiniteHealth ? 999999 : trainingSave.maxHealth, ammo: infiniteAmmo ? {} : trainingSave.ammo, lives: 999 }}
          timer={0}
          score={0}
          retryGems={0}
          onScore={() => {}}
          onComplete={() => {}}
          onOutOfLives={() => {}}
          onPauseChange={() => {}}
          onQuit={() => navigate("/level-select-map")}
        />
        {/* Training Overlay */}
        <div className="fixed inset-0 z-20 pointer-events-none px-4 py-4">
          {/* Top bar */}
          <div className="fixed top-4 left-4 right-4 flex justify-between pointer-events-auto">
            <div className="pa-panel px-4 py-2 flex items-center gap-4">
              <span className="pa-pixel text-[7px] text-[#4be3ff]">TRAINING GROUNDS</span>
              <span className="pa-pixel text-[8px] text-white">{primary} / {secondary}</span>
            </div>
            <div className="pa-panel px-4 py-2 flex items-center gap-2">
              <button onClick={() => setPhase("setup")} className="pa-pixel px-3 py-1 text-[7px] text-[#c6d2f2] border border-white/20 hover:border-white/40">MENU</button>
              <button onClick={() => setAttempt(v => v + 1)} className="pa-pixel px-3 py-1 text-[7px] text-[#ff3d8b] border border-white/20 hover:border-white/40">RESET</button>
            </div>
          </div>
          
          {/* Side panel - always visible in training */}
          <div className="fixed right-4 top-20 bottom-20 w-64 overflow-y-auto pointer-events-auto">
            <div className="pa-panel p-3">
              <p className="pa-pixel text-[7px] text-[#4be3ff] mb-3">QUICK CONTROLS</p>
              <div className="space-y-2">
                <label className="pa-pixel flex items-center gap-2 text-[7px] text-white cursor-pointer">
                  <input type="checkbox" checked={infiniteHealth} onChange={e => setInfiniteHealth(e.target.checked)} className="accent-[#4be3ff]" /> Infinite Health
                </label>
                <label className="pa-pixel flex items-center gap-2 text-[7px] text-white cursor-pointer">
                  <input type="checkbox" checked={infiniteEnergy} onChange={e => setInfiniteEnergy(e.target.checked)} className="accent-[#4be3ff]" /> Infinite Energy
                </label>
                <label className="pa-pixel flex items-center gap-2 text-[7px] text-white cursor-pointer">
                  <input type="checkbox" checked={infiniteAmmo} onChange={e => setInfiniteAmmo(e.target.checked)} className="accent-[#4be3ff]" /> Infinite Ammo
                </label>
                <label className="pa-pixel flex items-center gap-2 text-[7px] text-white cursor-pointer">
                  <input type="checkbox" checked={showHitboxes} onChange={e => setShowHitboxes(e.target.checked)} className="accent-[#4be3ff]" /> Show Hitboxes
                </label>
                <label className="pa-pixel flex items-center gap-2 text-[7px] text-white cursor-pointer">
                  <input type="checkbox" checked={showFrameData} onChange={e => setShowFrameData(e.target.checked)} className="accent-[#4be3ff]" /> Frame Data
                </label>
              </div>
            </div>
          </div>
          
          {/* Recording indicator */}
          {recording && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 pa-panel px-4 py-2 flex items-center gap-2 animate-pulse" style={{ background: "rgba(255, 61, 139, 0.2)", borderColor: "#ff3d8b" }}>
              <Zap className="h-4 w-4 text-[#ff3d8b]" />
              <span className="pa-pixel text-[8px] text-[#ff3d8b]">RECORDING INPUTS</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pa-root relative min-h-screen overflow-hidden bg-[#05060d] text-white">
      <PixelBackdrop theme={save.settings?.backgrounds?.menu} />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-4">
          <button onClick={() => navigate("/level-select-map")} className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/60">
            <ArrowLeft size={14} /> LEVEL SELECT
          </button>
          <p className="pa-pixel text-[12px] tracking-widest text-[#4be3ff]">TRAINING GROUNDS</p>
        </header>

        {phase === "setup" && (
          <section className="pa-panel pa-fade-up mx-auto mt-8 w-full max-w-5xl p-5 sm:p-8">
            <p className="pa-pixel text-[8px] text-[#4be3ff]">CONFIGURE TRAINING SESSION</p>
            <h1 className="pa-pixel mt-3 text-xl sm:text-2xl">DOJO / PRACTICE MODE</h1>
            <p className="mt-3 text-sm text-[#c6d2f2]/60">
              Full ability access, infinite resources, enemy spawning controls, frame data display, and boss practice.
            </p>

            {/* Tab Bar */}
            <div className="mt-6 border-b border-white/10 flex gap-1">
              {[
                { id: "enemies", label: "ENEMY SPAWNER", icon: Target },
                { id: "boss", label: "BOSS PRACTICE", icon: Award },
                { id: "dummy", label: "COMBO DUMMY", icon: Zap },
                { id: "settings", label: "SETTINGS", icon: SlidersHorizontal },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`pa-pixel flex items-center gap-1 px-4 py-2 text-[7px] transition-colors ${
                    tab === t.id ? "text-[#4be3ff] border-b-2 border-[#4be3ff]" : "text-[#c6d2f2]/50 hover:text-white"
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              ))}
            </div>

            {/* Enemy Spawner Tab */}
            {tab === "enemies" && (
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">ENEMY TYPE</p>
                  <select value={selectedEnemyType} onChange={e => setSelectedEnemyType(e.target.value)} className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                    {enemyTypes.map(type => {
                      const stats = {
                        rusher: "Fast, contact damage",
                        shielded: "Cycles invulnerability",
                        flyer: "Floats, aerial patrol",
                        tank: "High HP, double damage",
                        ranged: "Fires projectiles",
                        support: "Heals allies",
                        explosive: "Charges & explodes",
                        summoner: "Spawns minions",
                      };
                      return <option key={type} value={type}>{type.toUpperCase()} — {stats[type]}</option>;
                    })}
                  </select>
                </div>
                
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">ELITE AFFIX</p>
                  <select value={selectedAffix} onChange={e => setSelectedAffix(e.target.value)} className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                    <option value="none">NONE</option>
                    {TRAINING_BALANCE.spawnControls.availableAffixes.map(affix => {
                      const desc = {
                        armored: "HP ×1.5, shield",
                        regenerating: "HP regen 5/s",
                        explosive: "Explodes on death",
                        shielded: "Extra shield HP",
                        swift: "Speed ×1.3",
                        berserk: "Damage ×1.5",
                      };
                      return <option key={affix} value={affix}>{affix.toUpperCase()} — {desc[affix]}</option>;
                    })}
                  </select>
                </div>
                
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">COUNT</p>
                  <input type="number" value={enemyCount} onChange={e => setEnemyCount(Math.min(TRAINING_BALANCE.spawnControls.maxEnemies, Math.max(1, Number(e.target.value))))} min={1} max={TRAINING_BALANCE.spawnControls.maxEnemies} className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white" />
                </div>

                <div className="pa-panel p-4 sm:col-span-2 lg:col-span-3">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">SPAWN CONTROL</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button onClick={() => { for(let i=0;i<enemyCount;i++) spawnEnemy(); }} className="pa-pixel flex items-center gap-2 bg-[#4be3ff] px-4 py-2 text-[8px] text-[#05060d]"><Play size={14} /> SPAWN {enemyCount}</button>
                    <button onClick={clearEnemies} className="pa-pixel flex items-center gap-2 border border-[#ff3d8b]/50 bg-[#ff3d8b]/10 px-4 py-2 text-[8px] text-[#ff3d8b]">CLEAR ALL</button>
                    <span className="pa-pixel flex items-center text-[7px] text-[#c6d2f2]/60">ACTIVE: {spawnedEnemies.length} / {TRAINING_BALANCE.spawnControls.maxEnemies}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {spawnedEnemies.slice(-8).map((e, i) => (
                      <div key={e.id} className="pa-pixel text-[7px] text-[#c6d2f2]/70 px-2 py-1 border border-white/10 bg-[#080b18]/50">
                        {e.variant.toUpperCase()} {e.affixes?.length ? `[${e.affixes.join(",")}]` : ""}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Boss Practice Tab */}
            {tab === "boss" && (
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">BOSS</p>
                  <select value={bossType} onChange={e => setBossType(e.target.value)} className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                    <option value="voidCore">VOID CORE (World 2 Final)</option>
                    <option value="eclipseHeart">ECLIPSE HEART (World 3 Final - Ultimate)</option>
                  </select>
                </div>
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">PHASE</p>
                  <select value={bossPhase} onChange={e => setBossPhase(Number(e.target.value))} className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                    <option value={1}>PHASE 1 (Dash, Spread, Leap)</option>
                    <option value={2}>PHASE 2 (+ Teleport, Rain, Sweep, Exoshield)</option>
                    <option value={3}>PHASE 3 (+ Void Sweep, Gravity Well)</option>
                    <option value={4}>ALL PHASES (Full Fight)</option>
                  </select>
                </div>
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">OPTIONS</p>
                  <label className="mt-2 pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={bossInvincible} onChange={e => setBossInvincible(e.target.checked)} className="accent-[#4be3ff]" /> Invincible Boss
                  </label>
                  <label className="mt-2 pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={true} disabled className="accent-[#4be3ff]" /> Attack Select (TODO)
                  </label>
                </div>
                <div className="pa-panel p-4 sm:col-span-2 lg:col-span-3">
                  <button onClick={begin} className="pa-pixel flex min-h-12 w-full items-center justify-center gap-2 bg-[#ff3d8b] px-5 py-3 text-[9px] text-[#05060d]">
                    <Award size={15} /> START BOSS PRACTICE
                  </button>
                </div>
              </div>
            )}

            {/* Combo Dummy Tab */}
            {tab === "dummy" && (
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">DUMMY HP</p>
                  <input type="number" value={dummyHp} onChange={e => setDummyHp(Number(e.target.value))} min={0} className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white" />
                  <p className="pa-pixel mt-1 text-[7px] text-[#c6d2f2]/50">0 = Infinite</p>
                </div>
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">BEHAVIOR</p>
                  <select value={dummyBehavior} onChange={e => setDummyBehavior(e.target.value)} className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white">
                    <option value="static">STATIC (Stand still)</option>
                    <option value="moving">MOVING (Patrol)</option>
                    <option value="fighting">FIGHTING (Counter after N hits)</option>
                  </select>
                </div>
                <div className="pa-panel p-4">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">COUNTER AFTER</p>
                  <input type="number" value={0} onChange={e => {}} min={0} disabled className="mt-2 w-full bg-[#0c1024] border border-[#4be3ff]/30 px-3 py-3 text-[9px] text-white" />
                  <p className="pa-pixel mt-1 text-[7px] text-[#c6d2f2]/50">TODO: fighting behavior</p>
                </div>

                <div className="pa-panel p-4 sm:col-span-2 lg:col-span-3">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">RECORDING / PLAYBACK</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button onClick={handleRecording} className={`pa-pixel flex items-center gap-2 px-4 py-2 text-[8px] ${recording ? "bg-[#ff3d8b] text-[#05060d]" : "border border-[#ff3d8b]/50 bg-[#ff3d8b]/10 text-[#ff3d8b]"} `}>
                      <Zap size={14} /> {recording ? "STOP RECORDING" : "START RECORDING"}
                    </button>
                    <button onClick={() => setPlayback(!playback)} disabled={!recordedInputs.length} className={`pa-pixel flex items-center gap-2 px-4 py-2 text-[8px] ${playback ? "bg-[#7af6c8] text-[#05060d]" : "border border-[#7af6c8]/50 bg-[#7af6c8]/10 text-[#7af6c8]"} `}>
                      <RotateCcw size={14} /> {playback ? "STOP PLAYBACK" : "PLAY GHOST"}
                    </button>
                    <span className="pa-pixel flex items-center text-[7px] text-[#c6d2f2]/60">FRAMES: {recordedInputs.length}</span>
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
                    <input type="checkbox" checked={infiniteHealth} onChange={e => setInfiniteHealth(e.target.checked)} className="accent-[#4be3ff]" /> Infinite Health
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={infiniteEnergy} onChange={e => setInfiniteEnergy(e.target.checked)} className="accent-[#4be3ff]" /> Infinite Energy
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={infiniteAmmo} onChange={e => setInfiniteAmmo(e.target.checked)} className="accent-[#4be3ff]" /> Infinite Ammo
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={showHitboxes} onChange={e => setShowHitboxes(e.target.checked)} className="accent-[#4be3ff]" /> Show Hitboxes
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={showFrameData} onChange={e => setShowFrameData(e.target.checked)} className="accent-[#4be3ff]" /> Frame Data Overlay
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={true} disabled className="accent-[#4be3ff]" /> No Cooldowns (TODO)
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={true} disabled className="accent-[#4be3ff]" /> Auto-Save Best Combo
                  </label>
                  <label className="pa-pixel flex items-center gap-2 text-[8px] text-white cursor-pointer">
                    <input type="checkbox" checked={true} disabled className="accent-[#4be3ff]" /> Max Recording: 60s
                  </label>
                </div>
              </div>
            )}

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

            <button onClick={begin} className="pa-pixel mt-7 flex min-h-12 w-full items-center justify-center gap-2 bg-[#4be3ff] px-5 py-3 text-[9px] text-[#05060d]">
              <Target size={15} /> ENTER TRAINING GROUNDS
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default TrainingMode;