// LevelSelectMap — Single responsive world map with stage selection.
// Works on: phone landscape (360-412px height), tablets (768x1024), PC (1366x768, 1920x1080, 2560x1080).
// Uses dvh/dvw units and safe-area insets. One layout adapts via CSS, not device detection.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Gem, Lock, Play, RotateCcw, Shield } from "lucide-react";
import { PixelBackdrop } from "@/components/game/GameUI";
import PixelFontText from "@/components/game/PixelFontText";
import { LEVELS } from "@/game/world";
import {
  CHARACTERS,
  isStageUnlocked,
  loadSave,
  sfx,
  stageStars,
  MAIN_STAGES,
  STAR_SECRETS,
  isLevelSelectUnlocked,
} from "@/game/core";

const RANKS = [
  { grade: "S", minScore: 5000, color: "#ff3d8b" },
  { grade: "A", minScore: 4000, color: "#4be3ff" },
  { grade: "B", minScore: 3000, color: "#7af6c8" },
  { grade: "C", minScore: 2000, color: "#ffd166" },
  { grade: "D", minScore: 0, color: "#c6d2f2" },
];

function rankForScore(score) {
  for (const rank of RANKS) if (score >= rank.minScore) return rank;
  return RANKS[RANKS.length - 1];
}

// --- StageNode: single reusable node for main, rift, vault stages ---
function StageNode({
  stage,
  name,
  x,
  y,
  accent,
  unlocked,
  cleared,
  shards,
  selected,
  isRift,
  isVault,
  reward,
  requiredStage,
  requiredShards,
  onSelect,
  onOpen,
  onFocus,
}) {
  const isSecret = isRift || isVault;
  const label = isSecret
    ? isRift
      ? `Rift ${String(stage - 10).padStart(2, "0")}`
      : `Vault ${String(stage - 15).padStart(2, "0")}`
    : `Stage ${String(stage).padStart(2, "0")}`;

  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
      {/* Tooltip on hover/focus (desktop) */}
      {selected && !isSecret && (
        <div className="pointer-events-none absolute bottom-full left-1/2 mb-3 hidden w-max -translate-x-1/2 border border-[#4be3ff]/60 bg-[#070a18]/95 px-2.5 py-1.5 sm:block">
          <p className="pa-pixel text-[7px] text-white">{name}</p>
          <p className="pa-pixel mt-1 flex items-center gap-1 text-[7px]" style={{ color: accent }}>
            <Gem className="h-2.5 w-2.5 fill-current" /> Shards: {shards}/6
          </p>
        </div>
      )}
      <button
        type="button"
        onMouseEnter={onSelect}
        onFocus={onSelect}
        onClick={onOpen}
        onKeyDown={onFocus}
        aria-label={`${label} ${unlocked ? "" : "(locked)"} ${cleared ? "cleared" : ""}`}
        style={
          selected
            ? { borderColor: accent, backgroundColor: `${accent}15`, boxShadow: `0 0 26px ${accent}55` }
            : undefined
        }
        className={`world-map__stage-node group relative grid place-items-center border-2 transition-all duration-200 focus-visible:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd166] ${
          isSecret
            ? "h-10 w-10 sm:h-12 sm:w-12"
            : "h-11 w-11 sm:h-14 sm:w-14"
        } touch-manipulation ${
          selected
            ? "scale-110 border-[#4be3ff] bg-[#4be3ff]/15 shadow-[0_0_26px_rgba(75,227,255,0.5)]"
            : unlocked
            ? "border-[#2a2f52] bg-[#0c0e1c] hover:border-[#4be3ff]/60"
            : "border-[#1b2038] bg-[#080a14]"
        }`}
      >
        {unlocked ? (
          <PixelFontText
            text={isSecret ? (isRift ? String(stage - 10).padStart(2, "0") : String(stage - 15).padStart(2, "0")) : String(stage).padStart(2, "0")}
            className={`flex-nowrap text-[12px] sm:text-[16px] ${cleared ? "opacity-100" : "opacity-80"}`}
            style={{ color: accent }}
            spacing={0.04}
          />
        ) : (
          <Lock className="h-4 w-4 text-[#c6d2f2]/25 sm:h-5 sm:w-5" />
        )}
        {unlocked && shards > 0 ? (
          <span className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-0.5 border border-[#2a2f52] bg-[#070a18] px-1 py-0.5">
            <Gem className="h-2 w-2 fill-current" style={{ color: accent }} />
            <span className="pa-pixel text-[5px]" style={{ color: accent }}>{shards}</span>
          </span>
        ) : null}
        {cleared ? <span className="absolute -right-1 -top-1 h-2 w-2 bg-[#7af6c8]" /> : null}
      </button>
      {/* Locked requirement hint on hover/focus for secret stages */}
      {!unlocked && isSecret && (
        <div className="pointer-events-none absolute top-full left-1/2 mt-2 hidden w-max -translate-x-1/2 border border-[#ff3d8b]/60 bg-[#1a0508]/95 px-2 py-1.5 sm:block">
          <p className="pa-pixel text-[6px] text-[#ff3d8b]">LOCKED</p>
          <p className="pa-pixel mt-0.5 text-[6px] text-[#c6d2f2]/80">
            Need {requiredShards} shards on Stage {requiredStage}
          </p>
        </div>
      )}
    </div>
  );
}

// Positions for main stages 1-10 (percentage-based for responsive scaling)
const MAIN_POSITIONS = [
  { x: 10, y: 84 },
  { x: 22, y: 68 },
  { x: 34, y: 80 },
  { x: 47, y: 60 },
  { x: 60, y: 74 },
  { x: 73, y: 52 },
  { x: 87, y: 64 },
  { x: 90, y: 38 },
  { x: 72, y: 21 },
  { x: 50, y: 12 },
];

// Positions for Rift stages 11-15 (clustered right side)
const RIFT_POSITIONS = [
  { x: 92, y: 88 },
  { x: 88, y: 76 },
  { x: 84, y: 92 },
  { x: 80, y: 80 },
  { x: 76, y: 96 },
];

// Positions for Vault stages 16-18 (below rifts)
const VAULT_POSITIONS = [
  { x: 94, y: 94 },
  { x: 90, y: 98 },
  { x: 86, y: 96 },
];

export default function LevelSelectMap() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [save, setSave] = useState(() => loadSave());
  const [selected, setSelected] = useState(() => {
    const highest = save?.highestStage || 1;
    return Math.min(highest, 18); // Allow selecting up to stage 18
  });
  const [charIndex, setCharIndex] = useState(() => {
    const savedChar = save?.character ?? 0;
    return Number.isInteger(savedChar) && savedChar >= 0 && savedChar < CHARACTERS.length ? savedChar : 0;
  });
  const [notice, setNotice] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [runTimer, setRunTimer] = useState(0);
  const [runScore, setRunScore] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [inputDetected, setInputDetected] = useState({ keyboard: false, gamepad: false });
  const [showTouchHint, setShowTouchHint] = useState(true);
  const mapRef = useRef(null);

  // Detect input methods for hint display
  useEffect(() => {
    const onKeyDown = () => setInputDetected((prev) => ({ ...prev, keyboard: true }));
    const onGamepadConnected = () => setInputDetected((prev) => ({ ...prev, gamepad: true }));
    const onGamepadDisconnected = () => {
      const gamepads = navigator.getGamepads();
      const hasGamepad = Array.from(gamepads).some((gp) => gp !== null);
      setInputDetected((prev) => ({ ...prev, gamepad: hasGamepad }));
    };
    const onTouchStart = () => { setShowTouchHint(false); setInputDetected((prev) => ({ ...prev, keyboard: true })); };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("gamepadconnected", onGamepadConnected);
    window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
    window.addEventListener("touchstart", onTouchStart, { passive: true });

    const gamepads = navigator.getGamepads();
    setInputDetected({
      keyboard: false,
      gamepad: Array.from(gamepads).some((gp) => gp !== null),
    });

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("gamepadconnected", onGamepadConnected);
      window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
      window.removeEventListener("touchstart", onTouchStart);
    };
  }, []);

  useEffect(() => {
    if (!save) navigate("/customize?new=1");
  }, [save, navigate]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!timerActive) return undefined;
    const id = setInterval(() => setRunTimer((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  // Current stage data
  const level = LEVELS[selected - 1];
  const levelSelectUnlocked = isLevelSelectUnlocked(save);
  const unlocked = levelSelectUnlocked || isStageUnlocked(save, selected);
  const cleared = Boolean(save?.cleared?.includes(selected));
  const selectedShards = save?.stars?.[selected] || [];
  const grandGemCollected = Boolean(selectedShards[0]);
  const accent = level?.accent || "#4be3ff";
  const frame = CHARACTERS[charIndex];
  const currentRank = rankForScore(runScore);

  // Determine stage type and unlock requirements
  const isRift = selected >= 11 && selected <= 15;
  const isVault = selected >= 16 && selected <= 18;
  const isSecret = isRift || isVault;

  let requiredStage = null;
  let requiredShards = null;
  let reward = null;
  if (isRift) {
    requiredStage = selected - 10; // Rift 11 needs Stage 1, etc.
    requiredShards = 5;
    reward = level?.reward || "ABILITY";
  } else if (isVault) {
    requiredStage = STAR_SECRETS[selected]; // Vault 16 needs Stage 2, etc.
    requiredShards = 6;
    reward = level?.reward || "ORBS";
  }

  const deploy = (stage = selected) => {
    if (!isLevelSelectUnlocked(save) && !isStageUnlocked(save, stage)) {
      sfx("hurt");
      const target = LEVELS[stage - 1];
      if (target?.starOf) {
        setNotice(`VAULT LOCKED — COLLECT ALL SIX SHARDS ON STAGE ${String(target.starOf).padStart(2, "0")}`);
      } else if (target?.secretOf) {
        setNotice(`RIFT LOCKED — GET FIVE SHARDS ON STAGE ${String(target.secretOf).padStart(2, "0")} IN ONE RUN`);
      } else {
        setNotice(`STAGE ${String(stage).padStart(2, "0")} LOCKED — CLEAR STAGE ${String(stage - 1).padStart(2, "0")} FIRST`);
      }
      return;
    }
    sfx("select");
    setTimerActive(true);
    navigate(`/stage/${stage}?levelSelect=1&char=${charIndex}`);
  };

  const pickChar = (dir) => {
    sfx("move");
    setCharIndex((i) => (i + dir + CHARACTERS.length) % CHARACTERS.length);
  };

  const addScore = (amount) => setRunScore((s) => s + amount);

  // Keyboard/gamepad navigation
  useEffect(() => {
    const onKey = (event) => {
      if (detailsOpen && (event.key === "Escape" || event.key === "KeyB" || event.key === "GamepadButton1")) {
        event.preventDefault();
        setDetailsOpen(false);
        return;
      }
      if (detailsOpen) return;
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " ", "KeyZ", "KeyX"].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        sfx("move");
        setSelected((s) => Math.min(18, s + 1));
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        sfx("move");
        setSelected((s) => Math.max(1, s - 1));
      } else if (event.key === "Enter" || event.key === " ") {
        setDetailsOpen(true);
      } else if (event.key === "KeyZ") {
        pickChar(-1);
      } else if (event.key === "KeyX") {
        pickChar(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detailsOpen, selected, save]);

  // Auto-scroll map to keep selected node visible
  useEffect(() => {
    if (!mapRef.current) return;
    const node = mapRef.current.querySelector(`[data-stage="${selected}"]`);
    if (node) node.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [selected]);

  const pathPoints = useMemo(() => MAIN_POSITIONS.map((p) => `${p.x},${p.y}`).join(" "), []);

  const timerMinutes = Math.floor(runTimer / 60);
  const timerSeconds = runTimer % 60;
  const timerText = `${String(timerMinutes).padStart(2, "0")}:${String(timerSeconds).padStart(2, "0")}`;

  // Total shards collected across all stages
  const totalShards = Object.values(save?.stars || {}).flat().filter(Boolean).length;
  const maxShards = MAIN_STAGES * 6; // 108

  return (
    <div className="pa-root relative min-h-screen bg-[#05060d] overflow-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <PixelBackdrop variant="purple" />
      </div>

      {/* --- TOP BAR: compact, labelled chips, safe-area aware --- */}
      <header className="z-10 sticky top-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-gradient-to-b from-[#05060d]/95 to-transparent sm:px-6 sm:py-3"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 8px)", paddingBottom: "calc(env(safe-area-inset-bottom) + 8px)" }}>
        {/* Left: back + frame */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#2a2f52] bg-[#0a0d1c]/80 rounded px-3 pa-pixel text-[8px] text-[#c6d2f2]/70 hover:border-[#4be3ff] hover:text-white"
            aria-label="Back to Main Menu"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 border border-[#2a2f52] bg-[#070a18]/80 px-3 py-1.5 rounded">
            <button type="button" onClick={() => pickChar(-1)} className="pa-pixel border border-[#2a2f52] px-2 py-1 text-[7px] text-[#c6d2f2]/60 hover:text-white" aria-label="Previous Frame"><ArrowLeft className="h-3 w-3" /></button>
            <div className="flex items-center gap-1.5">
              <div className="h-7 w-7 rounded bg-[#0c0e1c] border border-[#4be3ff]/40 overflow-hidden flex items-center justify-center">
                <div className="pa-pixel text-[5px] text-[#4be3ff]">{frame.prefix.toUpperCase()}</div>
              </div>
              <span className={`pa-pixel text-[8px] ${frame.prefix === "vg" ? "text-[#4be3ff]" : "text-[#c6d2f2]"}`}>{frame.name}</span>
            </div>
            <button type="button" onClick={() => pickChar(1)} className="pa-pixel border border-[#2a2f52] px-2 py-1 text-[7px] text-[#c6d2f2]/60 hover:text-white" aria-label="Next Frame"><ArrowRight className="h-3 w-3" /></button>
          </div>
        </div>

        {/* Center: counters as labelled chips */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="flex items-center gap-1.5 border border-[#4be3ff]/30 bg-[#051a2a]/80 px-2 py-1 rounded" title="Total shards found across all stages / 108 max">
            <Gem className="h-3.5 w-3.5 text-[#4be3ff]" />
            <span className="pa-pixel text-[8px] font-bold text-[#4be3ff]">{totalShards}</span>
            <span className="pa-pixel text-[7px] text-[#c6d2f2]/50">/</span>
            <span className="pa-pixel text-[8px] font-bold text-[#4be3ff]">{maxShards}</span>
            <span className="pa-pixel text-[6px] text-[#c6d2f2]/40">SHARDS</span>
          </div>
          <div className="flex items-center gap-1.5 border border-[#ffd166]/30 bg-[#1a1405]/80 px-2 py-1 rounded" title="Orbs (currency for shop/upgrades)">
            <Gem className="h-3.5 w-3.5 text-[#ffd166]" style={{ transform: "rotate(45deg)" }} />
            <span className="pa-pixel text-[8px] font-bold text-[#ffd166]">{save?.orbs || 0}</span>
            <span className="pa-pixel text-[6px] text-[#c6d2f2]/40">ORBS</span>
          </div>
          <div className="flex items-center gap-1.5 border border-[#7af6c8]/30 bg-[#051a0a]/80 px-2 py-1 rounded" title={`Stage ${selected} of ${MAIN_STAGES} main stages`}>
            <Shield className="h-3.5 w-3.5 text-[#7af6c8]" />
            <span className="pa-pixel text-[8px] font-bold text-[#7af6c8]">{selected}</span>
            <span className="pa-pixel text-[7px] text-[#c6d2f2]/50">/</span>
            <span className="pa-pixel text-[8px] font-bold text-[#7af6c8]">{MAIN_STAGES}</span>
            <span className="pa-pixel text-[6px] text-[#c6d2f2]/40">STAGE</span>
          </div>
        </div>

        {/* Right: timer, score, rank */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex flex-col items-center gap-0.5">
            <PixelFontText text="RUN TIME" className="text-[7px] text-[#ffd166]/70" spacing={0.04} />
            <span className={`pa-pixel text-[11px] font-mono text-[#4be3ff] ${timerActive ? "pa-blink" : ""}`}>{timerText}</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <PixelFontText text="SCORE" className="text-[7px] text-[#ffd166]/70" spacing={0.04} />
            <span className={`pa-pixel text-[11px] font-mono text-[#ffd166]`}>{runScore}</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <PixelFontText text="RANK" className="text-[7px] text-[#ffd166]/70" spacing={0.04} />
            <span className={`pa-pixel text-[11px] font-bold text-[#ffffff] border border-current px-2 py-0.5`} style={{ color: currentRank.color }}>
              {currentRank.grade}
            </span>
          </div>
        </div>
      </header>

      {/* --- MAIN CONTENT: responsive grid --- */}
      <main className="relative z-10 panel-container px-3 pb-20 sm:px-6 sm:pb-16"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 80px)" }}>

        {/* Map area - scrollable horizontally on narrow screens */}
        <div ref={mapRef} className="relative w-full max-w-[1200px] aspect-[16/9] overflow-x-auto overflow-y-hidden scrollbar-hide map-panel"
          style={{ scrollSnapType: "x mandatory" }}>
          <div className="relative w-full h-full min-w-[800px]">
            <svg
              className="absolute inset-0 w-full h-full stroke-[#4be3ff]/10 pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <polyline points={pathPoints} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            {/* Main stages 1-10 */}
            {LEVELS.slice(0, 10).map((level, index) => {
              const stage = index + 1;
              const pos = MAIN_POSITIONS[index];
              const isSelected = selected === stage;
              return (
                <StageNode
                  key={stage}
                  data-stage={stage}
                  stage={stage}
                  name={level.name}
                  x={pos.x}
                  y={pos.y}
                  accent={level.accent}
                  unlocked={isStageUnlocked(save, stage)}
                  cleared={Boolean(save?.cleared?.includes(stage))}
                  shards={stageStars(save, stage)}
                  selected={isSelected}
                  isRift={false}
                  isVault={false}
                  onSelect={() => setSelected(stage)}
                  onOpen={() => deploy(stage)}
                  onFocus={() => setSelected(stage)}
                />
              );
            })}

            {/* Rift stages 11-15 */}
            {LEVELS.slice(10, 15).map((level, index) => {
              const stage = index + 11;
              const pos = RIFT_POSITIONS[index];
              const isSelected = selected === stage;
              return (
                <StageNode
                  key={stage}
                  data-stage={stage}
                  stage={stage}
                  name={level.name}
                  x={pos.x}
                  y={pos.y}
                  accent={level.accent}
                  unlocked={isStageUnlocked(save, stage)}
                  cleared={Boolean(save?.cleared?.includes(stage))}
                  shards={stageStars(save, stage)}
                  selected={isSelected}
                  isRift={true}
                  isVault={false}
                  reward={level.reward}
                  requiredStage={stage - 10}
                  requiredShards={5}
                  onSelect={() => setSelected(stage)}
                  onOpen={() => deploy(stage)}
                  onFocus={() => setSelected(stage)}
                />
              );
            })}

            {/* Vault stages 16-18 */}
            {LEVELS.slice(15, 18).map((level, index) => {
              const stage = index + 16;
              const pos = VAULT_POSITIONS[index];
              const isSelected = selected === stage;
              return (
                <StageNode
                  key={stage}
                  data-stage={stage}
                  stage={stage}
                  name={level.name}
                  x={pos.x}
                  y={pos.y}
                  accent={level.accent}
                  unlocked={isStageUnlocked(save, stage)}
                  cleared={Boolean(save?.cleared?.includes(stage))}
                  shards={stageStars(save, stage)}
                  selected={isSelected}
                  isRift={false}
                  isVault={true}
                  reward={level.reward}
                  requiredStage={STAR_SECRETS[stage]}
                  requiredShards={6}
                  onSelect={() => setSelected(stage)}
                  onOpen={() => deploy(stage)}
                  onFocus={() => setSelected(stage)}
                />
              );
            })}
          </div>
        </div>

        {/* --- STAGE PANEL: below map on wide screens, right side on narrow --- */}
        <section className="panel-panel w-full max-w-[1200px]" aria-label="Stage Details">
          <div className="border border-[#2a2f52] bg-[#070a18]/90 p-4 sm:p-6 rounded shadow-[0_0_40px_rgba(75,227,255,0.15)]">
            <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
              <div className="min-w-0">
                <PixelFontText text={level.name} className="text-[11px] sm:text-[13px] text-white" spacing={0.04} />
                <div className="mt-1 flex items-center gap-2 flex-wrap">
                  <PixelFontText text={`STAGE ${String(selected).padStart(2, "0")}`} className="text-[7px] text-[#4be3ff]" spacing={0.04} />
                  {isRift && <span className="pa-pixel px-1.5 py-0.5 border border-[#a78bfa]/50 bg-[#a78bfa]/10 text-[6px] text-[#a78bfa]">RIFT</span>}
                  {isVault && <span className="pa-pixel px-1.5 py-0.5 border border-[#ffd166]/50 bg-[#ffd166]/10 text-[6px] text-[#ffd166]">VAULT</span>}
                  {grandGemCollected && <Gem className="h-3.5 w-3.5 fill-[#ffd166]" />}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="pa-pixel text-[7px] text-[#c6d2f2]/50">BEST</span>
                <span className="pa-pixel text-[8px] font-mono text-[#4be3ff]">
                  {save?.stageRecords?.[selected]?.bestTime
                    ? `${String(Math.floor(save.stageRecords[selected].bestTime / 60)).padStart(2, "0")}:${String(save.stageRecords[selected].bestTime % 60).padStart(2, "0")}`
                    : "--:--"}
                </span>
                <span className="pa-pixel text-[7px] text-[#c6d2f2]/50">RANK</span>
                <span className={`pa-pixel text-[8px] font-bold border border-current px-1.5 py-0.5`} style={{ color: save?.stageRecords?.[selected]?.bestScore ? rankForScore(save.stageRecords[selected].bestScore).color : "#c6d2f2" }}>
                  {save?.stageRecords?.[selected]?.bestScore ? rankForScore(save.stageRecords[selected].bestScore).grade : "—"}
                </span>
              </div>
            </div>

            {/* Shards & Deathless */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="border border-[#2a2f52] bg-[#070a18]/60 p-3">
                <p className="pa-pixel text-[7px] text-[#c6d2f2]/55">RESONANCE SHARDS</p>
                <div className="mt-2 flex items-center justify-center gap-1 flex-wrap">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Gem
                      key={i}
                      className={`h-4 w-4 ${selectedShards[i] ? "fill-current" : "text-[#2a2f52]"}`}
                      style={selectedShards[i] ? { color: accent } : undefined}
                    />
                  ))}
                  {isRift ? (
                    <Gem className={`h-4 w-4 ${grandGemCollected ? "fill-current" : "text-[#2a2f52]"}`} style={grandGemCollected ? { color: accent } : undefined} />
                  ) : null}
                </div>
                <p className="mt-1 pa-pixel text-[6px] text-[#c6d2f2]/50">
                  {selectedShards.filter(Boolean).length}/6 {isRift && grandGemCollected ? "(+ Grand Gem)" : ""}
                </p>
              </div>
              <div className="border border-[#2a2f52] bg-[#070a18]/60 p-3">
                <p className="pa-pixel text-[7px] text-[#c6d2f2]/55">DEATHLESS CLEAR</p>
                <p className={`pa-pixel mt-2 flex items-center gap-2 text-[7px] ${selectedShards[5] ? "text-[#7af6c8]" : "text-[#c6d2f2]/45"}`}>
                  {selectedShards[5] ? <Check className="h-3 w-3" /> : <Gem className="h-3 w-3" />}
                  {selectedShards[5] ? "FLAWLESS BONUS SECURED" : "CLEAR WITHOUT LOSING A LIFE"}
                </p>
              </div>
            </div>

            {/* Unlock requirement (for locked secret stages) */}
            {!unlocked && isSecret && (
              <div className="mb-4 p-3 border border-[#ff3d8b]/40 bg-[#1a0508]/80 rounded">
                <p className="pa-pixel text-[7px] text-[#ff3d8b] mb-1">LOCKED</p>
                <p className="text-[9px] leading-relaxed text-[#c6d2f2]/80">
                  {isRift
                    ? `Get ${requiredShards} shards on Stage ${requiredStage} in one run to open this Rift and earn ${reward}.`
                    : `Find all ${requiredShards} shards on Stage ${requiredStage} to open this Vault and earn ${reward}.`}
                </p>
              </div>
            )}

            {/* Coin challenge note */}
            {level.challenge ? (
              <p className="pa-pixel mb-3 border border-[#ffd166]/25 bg-[#ffd166]/[0.04] p-2 text-[6px] leading-relaxed text-[#ffd166]">
                COIN CHALLENGE · COLLECT EVERY COIN IN ONE RUN FOR EXTRA ORBS
              </p>
            ) : null}

            {/* Action buttons: PLAY primary, DETAILS and LOADOUT secondary */}
            <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!unlocked) return;
                  deploy(selected);
                }}
                disabled={!unlocked}
                className={`pa-pixel flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 px-5 py-3 text-[8px] transition-transform hover:scale-[1.01] ${
                  unlocked
                    ? "bg-[#4be3ff] text-[#05060d] hover:bg-[#7af6c8]"
                    : "cursor-not-allowed bg-[#1b2140] text-[#c6d2f2]/30"
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                {unlocked ? "PLAY" : "LOCKED"}
              </button>
              <button
                type="button"
                onClick={() => setDetailsOpen(true)}
                className="pa-pixel flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 border border-[#2a2f52] px-5 py-3 text-[8px] text-[#c6d2f2]/70 hover:border-[#4be3ff] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                DETAILS
              </button>
              <button
                type="button"
                onClick={() => navigate("/loadout")}
                className="pa-pixel flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 border border-[#2a2f52] px-5 py-3 text-[8px] text-[#c6d2f2]/70 hover:border-[#4be3ff] hover:text-white"
              >
                <Shield className="h-3.5 w-3.5" />
                LOADOUT
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* --- FOOTER HINT: once, touch-aware --- */}
      <footer className="z-10 border-t border-white/[0.06] pt-3 px-4 text-center">
        {((inputDetected.keyboard || inputDetected.gamepad) && (
          <p className="pa-pixel text-[7px] text-[#c6d2f2]/25">
            ← → CYCLE STAGE · ↑ ↓ CYCLE STAGE · ENTER / A DETAILS · Z / X FRAME · PLAY TO START
          </p>
        )) || (showTouchHint && !inputDetected.keyboard && !inputDetected.gamepad && (
          <p className="pa-pixel text-[7px] text-[#c6d2f2]/25">
            TAP A NODE TO SELECT · TAP PLAY TO START · TAP DETAILS FOR INFO
          </p>
        )) || (
          <p className="pa-pixel text-[7px] text-[#c6d2f2]/25">
            3 LIVES PER STAGE · FLAWLESS CLEAR EARNS BONUS SHARD
          </p>
        )}
      </footer>

      {/* --- NOTICE TOAST --- */}
      {notice ? (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center justify-center px-4"
          style={{ top: "calc(env(safe-area-inset-top) + 80px)" }}>
          <p className="pa-pixel px-4 py-2 border border-[#ff3d8b]/40 bg-[#ff3d8b]/10 text-[8px] text-[#ff3d8b]">
            {notice}
          </p>
        </div>
      ) : null}

      {/* --- DETAILS MODAL (full screen on mobile, centered on desktop) --- */}
      {detailsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#04050b]/95 px-4 py-6 sm:px-6 sm:py-8"
          style={{ paddingTop: "calc(env(safe-area-inset-top) + 16px)", paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}>
          <div className="pa-panel pa-fade-up relative w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <PixelFontText text={level.name} className="text-[12px] text-white" spacing={0.04} />
              <button type="button" onClick={() => setDetailsOpen(false)} className="pa-pixel border border-[#2a2f52] px-3 py-2 text-[8px] text-[#c6d2f2]/70 hover:border-[#ff3d8b] hover:text-white">CLOSE</button>
            </div>
            <div className="space-y-3 text-[10px] leading-relaxed text-[#c6d2f2]/60">
              <p><span className="text-white">Stage:</span> {level.name} ({isRift ? `Rift ${String(selected - 10).padStart(2, "0")}` : isVault ? `Vault ${String(selected - 15).padStart(2, "0")}` : `Stage ${String(selected).padStart(2, "0")}`})</p>
              <p><span className="text-white">Shards found:</span> {stageStars(save, selected)}/6</p>
              <p><span className="text-white">Best time:</span> {save?.stageRecords?.[selected]?.bestTime ? `${String(Math.floor(save.stageRecords[selected].bestTime / 60)).padStart(2, "0")}:${String(save.stageRecords[selected].bestTime % 60).padStart(2, "0")}` : "—"}</p>
              <p><span className="text-white">Best score:</span> {save?.stageRecords?.[selected]?.bestScore || 0}</p>
              <p><span className="text-white">Best rank:</span> {save?.stageRecords?.[selected]?.bestScore ? rankForScore(save.stageRecords[selected].bestScore).grade : "—"}</p>
              {isSecret && !unlocked && (
                <p className="text-[#ff3d8b]">
                  {isRift
                    ? `LOCKED — Get 5 shards on Stage ${requiredStage} in one run to open. Reward: ${reward}.`
                    : `LOCKED — Find all 6 shards on Stage ${requiredStage} to open. Reward: ${reward}.`}
                </p>
              )}
              {level.challenge && <p className="text-[#ffd166]">COIN CHALLENGE: Collect every coin in one run for extra orbs.</p>}
              {isRift && unlocked && <p className="text-[#a78bfa]">REWARD: {reward} ability (Shard Chaser / Phase Dash / etc.)</p>}
              {isVault && unlocked && <p className="text-[#ffd166]">REWARD: {reward} (bonus orbs)</p>}
            </div>
            <div className="mt-6 flex flex-col sm:flex-row sm:justify-end gap-3">
              <button type="button" onClick={() => setDetailsOpen(false)} className="pa-pixel min-h-[48px] border border-[#2a2f52] px-5 py-3 text-[8px] text-[#c6d2f2]/60 hover:text-white">BACK</button>
              <button type="button" onClick={() => { setDetailsOpen(false); deploy(selected); }} disabled={!unlocked} className={`pa-pixel flex min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-[8px] ${unlocked ? "bg-[#4be3ff] text-[#05060d]" : "cursor-not-allowed bg-[#1b2140] text-[#c6d2f2]/30"}`}><Play className="h-3 w-3" />{unlocked ? " PLAY" : " LOCKED"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}