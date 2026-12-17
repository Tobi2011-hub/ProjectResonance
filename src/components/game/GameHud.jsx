/**
 * GAME HUD — compact tactical overlay. Everything is drawn from engine.buildHud():
 * HP, lives, resonance shards, ammo, coins, boss health, dash pips and loadout.
 * Repositioned per user layout requirements.
 */
import { useEffect, useState } from "react";
import { Coins, Gem, Heart, RotateCcw, Shield, Clock3, Trophy, Zap, Gauge, Keyboard, Monitor, Activity, Diamond } from "lucide-react";
import PixelFontText from "@/components/game/PixelFontText";
import WeaponSprite from "@/components/game/WeaponSprite";
import { ABILITIES, WEAPONS } from "@/game/core";

function Pip({ on, className = "" }) {
  return <span className={`h-1.5 w-3 ${on ? "bg-[#4be3ff]" : "bg-white/15"} ${className}`} />;
}

function WeaponPanel({ weapon, slot, active, ammo, maxAmmo, infiniteAmmo, ammoEmpty, weaponColor, hud, isMobile = false }) {
  const info = WEAPONS[weapon];
  const isMelee = info?.type === "melee";
  const clip = isMelee ? "\u221e" : info?.clipSize || 0;
  const reserve = isMelee ? "\u221e" : (info?.reserveAmmo || 0) - (info?.clipSize || 0);
  const color = weaponColor || (slot === 0 ? "#4be3ff" : "#a78bfa");
  const weaponType = info?.type || "ranged";
  const typeLabel = weaponType === "melee" ? "MELEE" : weaponType === "heavy" ? "EXPLOSIVE" : "RANGED";

  // Ammo percentage for bar
  const ammoPct = (infiniteAmmo || isMelee) ? 1 : maxAmmo ? Math.max(0, Math.min(1, (ammo || 0) / maxAmmo)) : 0;
  const ammoText = infiniteAmmo ? "∞" : maxAmmo ? (ammoEmpty ? "EMPTY" : `${ammo} / ${maxAmmo}`) : isMelee ? "∞ MELEE" : `${clip} / ${reserve}`;
  const ammoColor = infiniteAmmo ? "#7af6c8" : ammoEmpty ? "#ff3d8b" : color;

return (
    <div
      className={`relative flex items-center gap-3 px-3 py-2 min-w-0 ${
        active ? "bg-white/5 border-2" : "bg-black/30 border"
      } ${active ? `border-${color.replace("#", "")}` : "border-white/10"}`}
      style={{ 
        borderColor: active ? color : "rgba(255,255,255,0.1)", 
        minWidth: isMobile ? "160px" : "220px", 
        maxWidth: active ? (isMobile ? "220px" : "300px") : (isMobile ? "200px" : "280px"), 
        flex: "1 1 0",
        boxShadow: active ? `0 0 12px ${color}40` : "none",
        transform: isMobile ? "scale(0.9)" : "none",
        transformOrigin: "left center"
      }}
    >
      {/* Weapon sprite */}
      <div className="relative flex-shrink-0">
        <WeaponSprite sprite={info?.sprite} size={isMobile ? 22 : 28} label={`${info?.name || weapon} equipped`} type={info?.type} color={info?.color} />
        {active && (
          <div className="absolute -inset-0.5 rounded border" style={{ borderColor: color, boxShadow: `0 0 8px ${color}66` }} />
        )}
      </div>
      
      {/* Name + Type + Ammo Bar in a clean column */}
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        {/* Name + Type row */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex-1 min-w-0 flex flex-col gap-0.25">
            <span className={`pa-pixel truncate ${active ? "text-white" : "text-white/80"}`} style={{ fontSize: isMobile ? "7px" : "8px" }}>
              {info?.name || weapon}
            </span>
            <span className={`pa-pixel font-bold tracking-wider ${active ? "text-current" : "text-white/40"}`} style={{ fontSize: isMobile ? "5px" : "5px", color: active ? color : undefined }}>
              {typeLabel}
            </span>
          </div>
          
          {/* Ammo text - BOLDER, more visible */}
          <span className={`pa-pixel font-bold font-mono tabular-nums whitespace-nowrap ${active ? "" : "text-white/90"}`} style={{ fontSize: isMobile ? "7px" : "8px", color: ammoColor, textShadow: ammoEmpty ? "0 0 8px #ff3d8b" : `0 0 6px ${ammoColor}88` }}>
            {ammoText}
          </span>
        </div>
        
        {/* Ammo Gauge Bar - like the gauge boxes */}
        <div className="relative h-2 w-full border bg-[#0a0d1c]" style={{ borderColor: `${color}55` }}>
          <div
            className="h-full transition-[width] duration-200 ease-out"
            style={{ 
              width: `${ammoPct * 100}%`, 
              background: ammoEmpty 
                ? "linear-gradient(90deg, #ff3d8b, #ff6b6b)"
                : infiniteAmmo
                  ? "linear-gradient(90deg, #7af6c8, #4be3ff)"
                  : isMelee
                    ? "linear-gradient(90deg, #a78bfa, #8b5cf6)"
                    : `linear-gradient(90deg, ${color}, ${color}dd)`
            }}
          />
          {/* Clip markers for ranged weapons */}
          {maxAmmo && !infiniteAmmo && !isMelee && clip > 1 && (
            <>
              {Array.from({ length: clip - 1 }).map((_, i) => (
                <div key={i} className="absolute top-0 bottom-0 w-px" style={{ 
                  left: `${((i + 1) / clip) * 100}%`, 
                  background: "rgba(0,0,0,0.6)" 
                }} />
              ))}
            </>
          )}
          <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_8px,rgba(0,0,0,0.15)_8px_10px)]" />
        </div>
      </div>
      
      {/* Active indicator */}
      {active && (
        <div className="w-2 h-2 rounded-full animate-pulse flex-shrink-0" style={{ 
          background: color, 
          boxShadow: `0 0 8px ${color}, 0 0 16px ${color}66` 
        }} />
      )}
    </div>
  );
}

// Gauge box component - each gauge in its own bordered rectangle like health HUD
function GaugeBox({ color, icon: Icon, value, max, label, children, isMobile = false }) {
  const pct = max ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className="relative border bg-[#060a16]/90 px-2 py-1.5 w-full" style={{ borderColor: `${color}55`, boxShadow: `inset 0 0 12px ${color}10`, transform: isMobile ? "scale(0.9)" : "none", transformOrigin: "left center" }}>
      <span className="absolute -left-px -top-px h-1.5 w-1.5 border-l border-t" style={{ borderColor: color }} />
      <span className="absolute -bottom-px -right-px h-1.5 w-1.5 border-b border-r" style={{ borderColor: color }} />
      <div className="flex items-center gap-1.5">
        {/* Label on the left */}
        <div className="flex items-center gap-1 min-w-[45px]">
          <span className="pa-pixel font-bold" style={{ fontSize: isMobile ? "6px" : "7px", color }}>
            {label}
          </span>
          <Icon className={isMobile ? "h-3 w-3 flex-shrink-0" : "h-3.5 w-3.5 flex-shrink-0"} style={{ color }} />
        </div>
        {/* Gauge bar */}
        <div className="flex-1 relative h-2 border border-[#05060d] bg-[#0a0d1c]" style={{ minWidth: 0 }}>
          <div
            className="h-full transition-[width] duration-150"
            style={{ width: `${pct * 100}%`, background: color }}
          />
          <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_6px,#05060d_6px_8px)] opacity-60" />
        </div>
        {/* Percentage value */}
        <span className="pa-pixel font-mono tabular-nums min-w-[30px] text-right" style={{ fontSize: isMobile ? "6px" : "7px", color }}>
          {Math.ceil(pct * 100)}%
        </span>
      </div>
      {children}
    </div>
  );
}

export default function GameHud({ hud, onReload, timer = 0, score = 0, retryGems = 0, arcade = false, challengeMode = false, hudSettings = {}, debugOverlay = false }) {
  const [showControlsHint, setShowControlsHint] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const isMobile = typeof window !== "undefined" && /Mobi|Android/i.test(navigator.userAgent);

  useEffect(() => {
    if (isMobile || !hud) return;
    setShowControlsHint(true);
    setHintVisible(true);
    const timer = setTimeout(() => {
      setHintVisible(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, [isMobile, hud?.stage]);

  if (!hud) return null;
  const maxHealth = Math.max(1, Number(hud.maxHealth) || 1000);
  const health = Math.max(0, Math.min(maxHealth, Number(hud.health) || 0));
  const healthPct = health / maxHealth;
  const bossPct = hud.bossMax ? Math.max(0, Math.min(1, hud.bossHp / hud.bossMax)) : 0;
  const elapsed = Math.max(0, Math.floor(Number(timer) || 0));
  const timerMinutes = Math.floor(elapsed / 60);
  const timerSeconds = elapsed % 60;
  const timerText = `${String(timerMinutes).padStart(2, "0")}:${String(timerSeconds).padStart(2, "0")}`;
  const accents = { cyan: "#4be3ff", violet: "#a78bfa", amber: "#ffd166", mint: "#7af6c8" };
  const accent = accents[hudSettings.accent] || accents.cyan;
  const scales = { compact: 0.85, standard: 1.05, large: 1.2 };
  const scale = scales[hudSettings.scale] || scales.standard;
  const opacity = Math.max(0.55, Math.min(1, Number(hudSettings.opacity) || 0.92));
  const mobileScale = isMobile ? 0.75 : 1;

  // Ensure exactly 3 hearts for lives display
  const displayLives = Math.min(3, Math.max(0, hud.lives || 0));

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none" style={{ opacity, transform: `scale(${scale * mobileScale})`, transformOrigin: "top left" }}>
      
      {/* ---------- TOP-LEFT: Health HUD (WIDER, REDUCED LENGTH) ---------- */}
      <div className="pointer-events-auto absolute left-3 top-3 z-20" style={{ maxWidth: isMobile ? "280px" : "380px", minWidth: isMobile ? "240px" : "300px" }}>
        <div className="relative border bg-[#060a16]/90 px-2 py-1" style={{ borderColor: `${accent}55`, boxShadow: `inset 0 0 20px ${accent}15` }}>
          <span className="absolute -left-px -top-px h-1.5 w-1.5 border-l border-t" style={{ borderColor: accent }} />
          <span className="absolute -bottom-px -right-px h-1.5 w-1.5 border-b border-r" style={{ borderColor: accent }} />
          
          {/* HP Label + Value + HEAL (third width) */}
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1">
              <span className="pa-pixel flex items-center gap-1 text-[8px]" style={{ color: accent }}>
                <Shield className="h-3.5 w-3.5" />
                <PixelFontText text="HP" className="text-[8px]" style={{ color: accent }} spacing={0.04} />
              </span>
              {/* HEAL indicator - THIRD WIDTH of health HUD (separate bar) */}
              {healthPct < 0.3 && (
                <div className="ml-1.5 relative border bg-[#160a18]/90 px-1.5 py-0.5" style={{ borderColor: "#ff3d8b55", width: "33%", minWidth: "80px" }}>
                  <span className="absolute -left-px -top-px h-1 w-1 border-l border-t" style={{ borderColor: "#ff3d8b" }} />
                  <span className="absolute -bottom-px -right-px h-1 w-1 border-b border-r" style={{ borderColor: "#ff3d8b" }} />
                  <span className="pa-pixel text-[5px] animate-pulse flex items-center gap-0.5" style={{ color: "#ff3d8b" }}>
                    <Activity className="h-2.5 w-2.5 inline-block" /> HEAL
                  </span>
                </div>
              )}
            </div>
            <span className="pa-pixel text-[10px] text-white font-bold">
              {Math.ceil(health)}
              <span className="text-white/30 text-[8px]">/{maxHealth}</span>
            </span>
          </div>
          
          {/* Health Bar */}
          <div className="relative h-3 w-full border border-[#05060d] bg-[#0a0d1c] mb-1">
            <div
              className="h-full transition-[width] duration-150"
              style={{ width: `${healthPct * 100}%`, background: `linear-gradient(90deg, #1d8fb5, ${accent}, #7af6c8)` }}
            />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_6px,#05060d_6px_8px)] opacity-60" />
          </div>
          
          {/* Lives + Shards + Coins - COMPACT ROW */}
          <div className="flex flex-row items-center justify-between gap-1.5 flex-wrap">
            {/* Exactly 3 red hearts - SMALLER */}
            <div className="flex items-center gap-0.25">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={isMobile ? "h-3 w-3 fill-[#ff3d8b] text-[#ff3d8b]" : "h-4 w-4 fill-[#ff3d8b] text-[#ff3d8b]"}
                  style={{ opacity: i < displayLives ? 1 : 0.2, filter: i < displayLives ? "drop-shadow(0 0 3px #ff3d8b)" : "none" }}
                />
              ))}
            </div>
            
            {!arcade && !challengeMode ? (
              <div className="flex items-center gap-0.5 flex-1 min-w-0">
                {/* Shards as green diamonds - SMALLER */}
                {Array.from({ length: 5 }).map((_, i) => (
                  <Diamond
                    key={i}
                    className={isMobile ? "h-3 w-3 flex-shrink-0" : "h-4 w-4 flex-shrink-0"}
                    style={{
                      color: i < (hud.shards || 0) ? (hud.accent || "#7af6c8") : "rgba(255,255,255,0.2)",
                      fill: i < (hud.shards || 0) ? (hud.accent || "#7af6c8") : "transparent",
                      filter: i < (hud.shards || 0) ? "drop-shadow(0 0 3px #7af6c8)" : "none"
                    }}
                  />
                ))}
                <span className="pa-pixel ml-1 text-[6px] truncate" style={{ color: hud.accent }}>
                  {hud.collected || 0}/{hud.totalShards || 5} {hud.starCurrency ? "STARS" : "SHARDS"}
                </span>
              </div>
            ) : (
              <span className="pa-pixel text-[6px] tracking-widest" style={{ color: accent }}>{arcade ? "ARCADE RUN" : "TRIAL RUN"}</span>
            )}

            {/* Coins inline */}
            {hud.coinsTotal ? (
              <div className="pa-hud-secondary inline-flex items-center gap-1 border border-[#ffd166]/30 bg-[#1a1405]/80 px-1.5 py-0.5">
                <Coins className="h-3 w-3 text-[#ffd166]" />
                <span className="pa-pixel text-[7px] text-[#ffd166] font-bold">
                  {hud.coins}/{hud.coinsTotal}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* ---------- RELOAD BUTTON (below health HUD) ---------- */}
        <button
          type="button"
          onClick={onReload}
          disabled={!hud.reloadReady}
          aria-label={`${hud.reloadLabel || "Reload"}: ${hud.reloadsUsed}/${hud.reloadLimit} used`}
          className={`pointer-events-auto w-full mt-2 flex min-h-9 items-center justify-center gap-1.5 border px-3 py-1.5 backdrop-blur-sm transition-colors ${
            hud.reloadReady
              ? "border-[#7af6c8]/70 bg-[#07140f]/90 text-[#7af6c8] hover:bg-[#7af6c8]/20"
              : "border-white/10 bg-[#060a16]/70 text-white/25"
          }`}
        >
          <RotateCcw className="h-4 w-4" />
          <span className="pa-pixel text-[8px]">{hud.reloadLabel || "RELOAD"}</span>
          <span className="pa-pixel text-[7px]">{hud.reloadsUsed}/{hud.reloadLimit}</span>
        </button>
      </div>

      {/* ---------- TOP-CENTER: Stage, Time, Score, Combo ---------- */}
      <div className="absolute top-3 left-1/2 z-15 flex flex-col items-center gap-1" style={{ transform: `translateX(-50%) scale(${isMobile ? 0.85 : 1})`, transformOrigin: "top center" }}>
        {/* Stage Badge */}
        <div className="inline-flex items-center gap-2 bg-[#060a16]/80 px-3 py-1" style={{ borderColor: `${accent}55`, boxShadow: `inset 0 0 14px ${accent}08` }}>
          <span className="absolute -left-px -top-px h-1.5 w-1.5 border-l border-t" style={{ borderColor: accent }} />
          <span className="absolute -bottom-px -right-px h-1.5 w-1.5 border-b border-r" style={{ borderColor: accent }} />
          <PixelFontText
            text={`S${String(hud.stage).padStart(2, "0")}`}
            className={isMobile ? "text-[7px]" : "text-[9px]"}
            style={{ color: hud.accent }}
            spacing={0.04}
          />
          <span className="h-4 w-px bg-white/15" />
          <span className="pa-pixel max-w-[160px] truncate" style={{ fontSize: isMobile ? "7px" : "9px", color: "white" }}>{hud.stageName}</span>
          {hud.dual ? (
            <PixelFontText text="DUAL" className="border border-[#ff3d8b]/50 px-1.5" style={{ fontSize: isMobile ? "6px" : "8px", color: "#ff3d8b" }} spacing={0.04} />
          ) : null}
          {hud.isVoid ? (
            <span className="pa-pixel border border-[#a855f7]/70 bg-[#2e1065]/70 px-1.5 py-px" style={{ fontSize: isMobile ? "6px" : "8px", color: "#d8b4fe" }}>HARD · VOID</span>
          ) : null}
          {hud.oneLife ? (
            <span className="pa-pixel border border-[#ff3d8b]/60 bg-[#2a0a18]/70 px-1.5 py-px" style={{ fontSize: isMobile ? "6px" : "8px", color: "#fda4af" }}>1 LIFE · NO ABILITIES</span>
          ) : null}
          {hud.riftsTotal > 0 ? (
            <span className="pa-pixel inline-flex items-center gap-1 border border-[#a855f7]/50 bg-[#1e1033]/70 px-1.5 py-px" style={{ fontSize: isMobile ? "6px" : "8px", color: "#c084fc" }}>
              <Diamond className={isMobile ? "h-2.5 w-2.5 fill-[#c084fc] text-[#c084fc]" : "h-3 w-3 fill-[#c084fc] text-[#c084fc]"} />
              RIFT {hud.riftsTaken || 0}/{hud.riftsTotal}
            </span>
          ) : null}
        </div>
        
        {/* Time / Score / Combo */}
        <div className="flex justify-center gap-1.5 flex-wrap">
          <div className="pa-hud-metric flex min-w-[70px] items-center gap-1.5 border px-2 py-0.75" style={{ borderColor: `${accent}66`, backgroundColor: `rgba(6,10,22,${opacity * 0.95})` }}>
            <Clock3 className="h-3 w-3 shrink-0" style={{ color: accent }} />
            <span className="min-w-0"><span className="pa-pixel block text-[4px] tracking-widest text-[#c6d2f2]/45">TIME</span><span className="pa-pixel block font-mono text-white" style={{ fontSize: isMobile ? "7px" : "9px" }}>{timerText}</span></span>
          </div>
          <div className="pa-hud-metric flex min-w-[70px] items-center gap-1.5 border px-2 py-0.75" style={{ borderColor: `${accent}66`, backgroundColor: `rgba(6,10,22,${opacity * 0.95})` }}>
            <Trophy className="h-3 w-3 shrink-0" style={{ color: accent }} />
            <span className="min-w-0"><span className="pa-pixel block text-[4px] tracking-widest text-[#c6d2f2]/45">SCORE</span><span className="pa-pixel block font-mono text-white" style={{ fontSize: isMobile ? "7px" : "9px" }}>{Math.max(0, Number(score) || 0).toLocaleString()}</span></span>
          </div>
          <div className="pa-hud-metric flex min-w-[70px] items-center gap-1.5 border px-2 py-0.75" style={{ borderColor: `${accent}66`, backgroundColor: `rgba(6,10,22,${opacity * 0.95})` }}>
            <Zap className="h-3 w-3 shrink-0" style={{ color: "#ffd166" }} />
            <span className="min-w-0"><span className="pa-pixel block text-[4px] tracking-widest text-[#c6d2f2]/45">COMBO</span><span className="pa-pixel block font-mono font-bold" style={{ fontSize: isMobile ? "7px" : "9px", color: "#ffd166" }}>x{hud.combo || 1}</span></span>
          </div>
        </div>
        
        {/* Boss Health Bar */}
        {hud.bossVisible ? (
          <div className="mx-auto mt-1 w-[220px] max-w-full sm:w-[320px]">
            <div className="relative border bg-[#060a16]/80 px-2 py-1" style={{ borderColor: "#ff3d8b55", boxShadow: "inset 0 0 14px #ff3d8b08" }}>
              <span className="absolute -left-px -top-px h-1.5 w-1.5 border-l border-t" style={{ borderColor: "#ff3d8b" }} />
              <span className="absolute -bottom-px -right-px h-1.5 w-1.5 border-b border-r" style={{ borderColor: "#ff3d8b" }} />
              <div className="flex items-center justify-between mb-1">
                <span className="pa-pixel flex items-center gap-1" style={{ fontSize: isMobile ? "7px" : "9px", color: "#ff3d8b" }}>
                  {hud.ultimateBoss ? "ECLIPSE CORE" : "VOID CORE"}
                  {hud.bossPhase === 3 ? <span className="border border-[#7af6c8]/60 bg-[#7af6c8]/15 px-1" style={{ fontSize: isMobile ? "6px" : "8px", color: "#7af6c8" }}>PHASE 3</span> : null}
                  {hud.bossPhase === 2 ? (
                    <span className="border border-[#ff9f45]/60 bg-[#ff9f45]/15 px-1" style={{ fontSize: isMobile ? "6px" : "8px", color: "#ff9f45" }}>PHASE 2</span>
                  ) : null}
                  {hud.bossShielded ? (
                    <span className="border border-[#4be3ff]/60 bg-[#4be3ff]/15 px-1" style={{ fontSize: isMobile ? "6px" : "8px", color: "#4be3ff" }}>SHIELDED</span>
                  ) : null}
                </span>
                <span className="pa-pixel text-[#c6d2f2]/50" style={{ fontSize: isMobile ? "7px" : "9px" }}>{Math.ceil(bossPct * 100)}%</span>
              </div>
              <div className="relative h-3 border border-[#05060d] bg-[#160a18]">
                <div
                  className="h-full bg-gradient-to-r from-[#ff3d8b] via-[#ff7ab0] to-[#ffd166] transition-[width] duration-150"
                  style={{ width: `${bossPct * 100}%` }}
                />
                <div className="absolute inset-y-0 left-1/2 w-px bg-black/50" />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* ---------- TOP-RIGHT: Gauges + Abilities in ONE CONTAINER ---------- */}
      <div className="pointer-events-auto absolute right-3 top-3 z-15" style={{ width: isMobile ? "240px" : "280px", transform: isMobile ? "scale(0.9)" : "none", transformOrigin: "top right" }}>
        <div className="relative border bg-[#060a16]/90 p-1.5" style={{ borderColor: `${accent}55`, boxShadow: `inset 0 0 16px ${accent}10` }}>
          <span className="absolute -left-px -top-px h-1.5 w-1.5 border-l border-t" style={{ borderColor: accent }} />
          <span className="absolute -bottom-px -right-px h-1.5 w-1.5 border-b border-r" style={{ borderColor: accent }} />
          
          <div className="flex flex-col gap-1">
            {/* DASH Gauge */}
            <GaugeBox
              color="#4be3ff"
              icon={Zap}
              value={1 - (hud.dashCooldownPct || 0)}
              max={1}
              label="DASH"
              isMobile={isMobile}
            />
            {/* CHARGE Gauge */}
            <GaugeBox
              color="#ffd166"
              icon={Gauge}
              value={hud.charge || 0}
              max={hud.maxCharge || 100}
              label="CHARGE"
              isMobile={isMobile}
            />
            {/* VOID Gauge (locked until the Void Emblem is earned) */}
            <GaugeBox
              color={hud.voidActive ? "#ff3d8b" : hud.voidUnlocked ? "#ff3d8b88" : "#5b6478"}
              icon={Activity}
              value={hud.voidUnlocked ? (hud.voidHpPct || 0) : 0}
              max={100}
              label={hud.voidUnlocked ? "VOID" : "LOCKED"}
              isMobile={isMobile}
            />
            
            {/* Abilities inside the same container */}
            {hud.abilities?.length ? (
              <div className="pt-0.5 border-t border-white/10 flex flex-wrap justify-end gap-0.5">
                {hud.abilities.map((id) => (
                  <span
                    key={id}
                    title={ABILITIES[id]?.blurb}
                    className="pa-pixel border border-[#7af6c8]/40 bg-[#7af6c8]/10 px-1.5 py-0.5" style={{ fontSize: isMobile ? "6px" : "7px", color: "#7af6c8" }}
                  >
                    {ABILITIES[id]?.glyph}
                  </span>
                ))}
              </div>
            ) : null}
            {hud.abilitiesDisabled ? (
              <div className="pt-0.5 border-t border-white/10">
                <span className="pa-pixel border border-[#ff3d8b]/40 bg-[#ff3d8b]/10 px-1.5 py-0.5" style={{ fontSize: isMobile ? "6px" : "7px", color: "#fda4af" }}>ABILITIES DISABLED</span>
              </div>
            ) : null}
            {arcade ? (
              <div className="pt-0.5 border-t border-white/10 flex items-center gap-1">
                <Gem className={isMobile ? "h-3 w-3 text-[#ffd166]" : "h-3.5 w-3.5 text-[#ffd166]"} />
                <span className="pa-pixel" style={{ fontSize: isMobile ? "7px" : "8px", color: "#ffd166" }}>RETRY {retryGems}</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* ---------- BOTTOM-LEFT: Weapons SIDE BY SIDE (FULLY VISIBLE) ---------- */}
      <div className="pointer-events-auto absolute left-3 bottom-6 z-20 flex flex-row items-center gap-2" style={{ maxWidth: isMobile ? "440px" : "620px", minWidth: isMobile ? "320px" : "400px", transform: isMobile ? "scale(0.85)" : "none", transformOrigin: "left bottom", bottom: isMobile ? "calc(env(safe-area-inset-bottom) + 80px)" : "1.5rem" }}>
        {hud.weapons.map((weapon, i) => (
          <WeaponPanel
            key={`${weapon}-${i}`}
            weapon={weapon}
            slot={i}
            active={i === hud.slot}
            ammo={hud.ammo}
            maxAmmo={hud.maxAmmo}
            infiniteAmmo={hud.infiniteAmmo}
            ammoEmpty={hud.ammoEmpty}
            weaponColor={i === 0 ? "#4be3ff" : "#a78bfa"}
            hud={hud}
            isMobile={isMobile}
          />
        ))}
      </div>

      {/* ---------- PAUSE BUTTON (top-right, desktop only) ---------- */}
      {!isMobile && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('pause-game'))}
          aria-label="Pause"
          className="pointer-events-auto absolute right-3 top-3 z-30 grid h-10 w-10 place-items-center border border-white/25 bg-[#0a0d1c]/80 text-white/85 backdrop-blur-sm rounded-full hover:border-[#4be3ff] hover:bg-[#4be3ff]/25"
        >
          <Keyboard className="h-5 w-5" />
        </button>
      )}

      {/* ---------- CONTROLS HINT (bottom center, temporary, desktop only) ---------- */}
      {!isMobile && showControlsHint && hintVisible && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 animate-fade-in animate-fade-out">
          <div className="pa-panel px-4 py-2 flex items-center gap-3 bg-[#05060d]/90 border border-white/10">
            <Keyboard className="h-4 w-4 text-[#4be3ff]/70" />
            <span className="pa-pixel text-[7px] text-[#c6d2f2]/80 whitespace-nowrap">
              SPACE JUMP  ·  Z FIRE  ·  X DASH  ·  C SWAP  ·  R RELOAD
            </span>
          </div>
        </div>
      )}

      {/* ---------- DEBUG OVERLAY (FPS, frame time) - only when debug enabled ---------- */}
      {debugOverlay && (
        <div className="pointer-events-auto absolute right-3 bottom-[55px] z-40 pa-panel px-2.5 py-1.5 bg-[#05060d]/95 border border-[#4be3ff]/30">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-[#4be3ff]" />
            <span className="pa-pixel text-[9px] font-bold text-[#4be3ff]">
              {hud.fps || 0} FPS
            </span>
            <span className="pa-pixel text-[7px] text-[#4be3ff]/60">
              {hud.avgFrameTime ? `${hud.avgFrameTime}ms` : "--"}
            </span>
          </div>
        </div>
      )}

      {hud.respawning ? <div className="absolute inset-0 bg-[#05060d]/70" /> : null}
    </div>
  );
}