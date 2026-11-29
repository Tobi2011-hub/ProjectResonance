/**
 * GAME HUD — compact tactical overlay. Everything is drawn from engine.buildHud():
 * HP, lives, resonance shards, ammo, coins, boss health, dash pips and loadout.
 * Includes mini-map, HEAL indicator, debug FPS overlay, and temporary control hints.
 */
import { useEffect, useState } from "react";
import { Coins, Gem, Heart, RotateCcw, Shield, Clock3, Trophy, Star, Zap, Radio, Gauge, Keyboard, Monitor, Map, Activity } from "lucide-react";
import PixelFontText from "@/components/game/PixelFontText";
import WeaponSprite from "@/components/game/WeaponSprite";
import { ABILITIES, WEAPONS } from "@/game/core";

function Pip({ on, className = "" }) {
  return <span className={`h-1.5 w-3 ${on ? "bg-[#4be3ff]" : "bg-white/15"} ${className}`} />;
}

// Mini-map component - shows player position in level
function MiniMap({ playerX, playerY, levelWidth, levelHeight, accent, bossVisible, bossX, bossY, width = 120, height = 60 }) {
  if (!levelWidth || !levelHeight) return null;
  
  const mapScaleX = width / levelWidth;
  const mapScaleY = height / levelHeight;
  const playerMapX = Math.max(2, Math.min(width - 2, (playerX || 0) * mapScaleX));
  const playerMapY = Math.max(2, Math.min(height - 2, (playerY || 0) * mapScaleY));
  const bossMapX = bossVisible && bossX ? Math.max(2, Math.min(width - 2, bossX * mapScaleX)) : null;
  const bossMapY = bossVisible && bossY ? Math.max(2, Math.min(height - 2, bossY * mapScaleY)) : null;
  
  return (
    <div className="relative border bg-[#060a16]/80" style={{ borderColor: `${accent}55`, width, height }}>
      <span className="absolute -left-px -top-px h-1.5 w-1.5 border-l border-t" style={{ borderColor: accent }} />
      <span className="absolute -bottom-px -right-px h-1.5 w-1.5 border-b border-r" style={{ borderColor: accent }} />
      {/* Level background */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a0d1c] to-[#060a16]" />
      {/* Player position */}
      <div
        className="absolute rounded-full animate-pulse"
        style={{
          left: playerMapX - 3,
          top: playerMapY - 3,
          width: 6,
          height: 6,
          background: accent,
          boxShadow: `0 0 8px ${accent}`,
          zIndex: 10,
        }}
        title="Player"
      />
      {/* Boss position */}
      {bossVisible && bossMapX !== null && bossMapY !== null && (
        <div
          className="absolute rounded-full animate-pulse"
          style={{
            left: bossMapX - 4,
            top: bossMapY - 4,
            width: 8,
            height: 8,
            background: "#ff3d8b",
            boxShadow: "0 0 10px #ff3d8b",
            border: "2px solid #fff",
            zIndex: 10,
          }}
          title="Boss"
        />
      )}
      {/* Direction indicator */}
      <Map className="absolute bottom-1 right-1 h-3 w-3 opacity-20" style={{ color: accent }} />
    </div>
  );
}

function WeaponPanel({ weapon, slot, active, ammo, maxAmmo, infiniteAmmo, ammoEmpty, weaponColor, hud }) {
  const info = WEAPONS[weapon];
  const isMelee = info?.type === "melee";
  const clip = isMelee ? "\u221e" : info?.clipSize || 0;
  const reserve = isMelee ? "\u221e" : (info?.reserveAmmo || 0) - (info?.clipSize || 0);
  const displayAmmo = infiniteAmmo ? "\u221e" : ammoEmpty ? "EMPTY" : `${ammo}`;
  const color = weaponColor || (slot === 0 ? "#4be3ff" : "#a78bfa");

  return (
    <div
      className={`relative border px-2 py-1.5 flex items-center gap-2 min-w-0 ${
        active ? "border-2 bg-white/5" : "border bg-black/30"
      } ${active ? `border-${color.replace("#", "")}` : "border-white/10"}`}
      style={{ borderColor: active ? color : "rgba(255,255,255,0.1)", maxWidth: active ? "180px" : "140px" }}
    >
      <span className={`absolute left-0 top-0 bottom-0 w-0.5 ${active ? "bg-current" : "bg-white/10"}`} style={{ color: active ? color : undefined }} />
      <WeaponSprite sprite={info?.sprite} size={16} label={`${info?.name || weapon} equipped`} type={info?.type} color={info?.color} />
      <div className="flex flex-col min-w-0">
        <span className={`pa-pixel text-[5px] ${active ? "text-current" : "text-white/40"}`} style={{ color: active ? color : undefined }}>
          {slot === 0 ? "PRIMARY" : "SECONDARY"}
        </span>
        <span className={`pa-pixel text-[7px] truncate ${active ? "text-white" : "text-white/60"}`}>
          {info?.name || weapon}
        </span>
      </div>
      <div className="flex items-center gap-1 ml-auto">
        {maxAmmo ? (
          <span className={`pa-pixel text-[7px] font-mono tabular-nums ${infiniteAmmo ? `text-[${color}]` : ammoEmpty ? "text-[#ff3d8b]" : `text-[${color}]`}`}>
            AMMO {displayAmmo} / {maxAmmo}
          </span>
        ) : (
          <span className="pa-pixel text-[5px] font-bold text-[#7af6c8]/70">
            {isMelee ? "\u221e MELEE" : `${clip} / ${reserve}`}
          </span>
        )}
      </div>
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
  const scales = { compact: 0.75, standard: 0.9, large: 1.0 };
  const scale = scales[hudSettings.scale] || scales.standard;
  const opacity = Math.max(0.55, Math.min(1, Number(hudSettings.opacity) || 0.92));
  const mobileScale = isMobile ? 0.85 : 1;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none" style={{ opacity, transform: `scale(${scale * mobileScale})`, transformOrigin: "top center" }}>
      {/* ---------- TOP BAR ---------- */}
      <div className="pa-hud-top absolute inset-x-0 top-0 bg-gradient-to-b from-[#05060d]/90 via-[#05060d]/45 to-transparent px-[clamp(4px,1.5vw,12px)] pb-3 pt-[clamp(4px,1vh,8px)]">
        <div className="flex items-start gap-[clamp(3px,1vw,8px)]">
          {/* MINI-MAP - top left */}
          <div className="pa-hud-minimap hidden sm:block flex-shrink-0 mr-2" style={{ marginTop: "2px" }}>
            <MiniMap
              playerX={hud.playerX}
              playerY={hud.playerY}
              levelWidth={hud.levelWidth}
              levelHeight={hud.levelHeight}
              accent={accent}
              bossVisible={hud.bossVisible}
              bossX={hud.boss?.x}
              bossY={hud.boss?.y}
              width={120}
              height={50}
            />
          </div>
          
          {/* LEFT: HP + lives + shards/coins */}
          <div className="pa-hud-health min-w-0 flex-1 sm:max-w-[260px]">
            <div className="relative border bg-[#060a16]/80 px-1.5 py-1" style={{ borderColor: `${accent}55`, boxShadow: `inset 0 0 12px ${accent}08` }}>
              <span className="absolute -left-px -top-px h-1.5 w-1.5 border-l border-t" style={{ borderColor: accent }} />
              <span className="absolute -bottom-px -right-px h-1.5 w-1.5 border-b border-r" style={{ borderColor: accent }} />
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between">
                  <span className="pa-pixel flex items-center gap-1 text-[7px]" style={{ color: accent }}>
                    <Shield className="h-3 w-3" />
                    <PixelFontText text="HP" className="text-[7px]" style={{ color: accent }} spacing={0.04} />
                    {/* HEAL indicator when health is low */}
                    {healthPct < 0.3 && (
                      <span className="pa-pixel text-[5px] animate-pulse" style={{ color: "#ff3d8b" }}>
                        <Activity className="h-2.5 w-2.5 inline-block mr-0.5" /> HEAL
                      </span>
                    )}
                  </span>
                  <span className="pa-pixel text-[8px] text-white">
                    {Math.ceil(health)}
                    <span className="text-white/30">/{maxHealth}</span>
                  </span>
                </div>
                <div className="relative h-2.5 w-full border border-[#05060d] bg-[#0a0d1c]">
                  <div
                    className="h-full transition-[width] duration-150"
                    style={{ width: `${healthPct * 100}%`, background: `linear-gradient(90deg, #1d8fb5, ${accent}, #7af6c8)` }}
                  />
                  <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_6px,#05060d_6px_8px)] opacity-60" />
                </div>
              </div>
              <div className="mt-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: Math.max(0, hud.lives) }).map((_, i) => (
                    <Heart key={i} className="h-3 w-3 fill-[#ff3d8b] text-[#ff3d8b]" />
                  ))}
                </div>
                {!arcade && !challengeMode ? (
                  <div className="flex items-center gap-0.5 w-full sm:w-auto justify-start sm:justify-end">
                    {hud.stage === 10 ? (
                      <>
                        <Gem
                          className="h-3 w-3"
                          style={{
                            color: hud.collected ? "#ffd166" : "rgba(255,255,255,0.2)",
                            fill: hud.collected ? "#ffd166" : "transparent",
                          }}
                        />
                        <span className="pa-pixel ml-1 text-[6px] text-[#ffd166]">
                          {hud.collected}/1 GRAND GEM
                        </span>
                      </>
                    ) : (
                      <>
                        {Array.from({ length: 6 }).map((_, i) => (
                          hud.starCurrency ? <Star
                            key={i}
                            className="h-3 w-3"
                            style={{
                              color: i < hud.shards ? hud.accent : "rgba(255,255,255,0.2)",
                              fill: i < hud.shards ? hud.accent : "transparent",
                            }}
                          /> : <Gem
                            key={i}
                            className="h-3 w-3"
                            style={{ color: i < hud.shards ? hud.accent : "rgba(255,255,255,0.2)", fill: i < hud.shards ? hud.accent : "transparent" }}
                          />
                        ))}
                        <span className="pa-pixel ml-1 text-[6px]" style={{ color: hud.accent }}>
                          {hud.collected}/{hud.totalShards} {hud.starCurrency ? "STARS" : "SHARDS"}
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <span className="pa-pixel text-[5px] tracking-widest" style={{ color: accent }}>{arcade ? "ARCADE RUN" : "TRIAL RUN"}</span>
                )}
              </div>
            </div>

            {hud.coinsTotal ? (
              <div className="pa-hud-secondary mt-1 inline-flex items-center gap-1 border border-[#ffd166]/30 bg-[#1a1405]/80 px-1.5 py-0.5">
                <Coins className="h-3 w-3 text-[#ffd166]" />
                <span className="pa-pixel text-[7px] text-[#ffd166]">
                  {hud.coins}/{hud.coinsTotal}
                </span>
                <PixelFontText text="COINS" className="text-[5px] text-[#ffd166]/60" spacing={0.04} />
              </div>
            ) : null}
          </div>

          {/* CENTER: Stage name, time, score, boss health */}
          <div className="pa-hud-center min-w-0 flex-1 text-center">
            <div className="inline-flex items-center gap-1.5 bg-[#060a16]/70 px-2 py-0.5">
              <PixelFontText
                text={`S${String(hud.stage).padStart(2, "0")}`}
                className="text-[7px]"
                style={{ color: hud.accent }}
                spacing={0.04}
              />
              <span className="h-2 w-px bg-white/15" />
              <span className="pa-pixel max-w-[120px] truncate text-[7px] text-white sm:max-w-none">{hud.stageName}</span>
              {hud.dual ? (
                <PixelFontText text="DUAL" className="border border-[#ff3d8b]/50 px-1 text-[6px] text-[#ff3d8b]" spacing={0.04} />
              ) : null}
            </div>
            <div className="mt-1 flex justify-center gap-1">
              <div className="pa-hud-metric flex min-w-[56px] items-center gap-1 border px-1.5 py-0.5" style={{ borderColor: `${accent}66`, backgroundColor: `rgba(6,10,22,${opacity * 0.9})` }}>
                <Clock3 className="h-2.5 w-2.5 shrink-0" style={{ color: accent }} />
                <span className="min-w-0"><span className="pa-pixel block text-[4px] tracking-widest text-[#c6d2f2]/45">TIME</span><span className="pa-pixel block font-mono text-[7px] text-white">{timerText}</span></span>
              </div>
              <div className="pa-hud-metric flex min-w-[56px] items-center gap-1 border px-1.5 py-0.5" style={{ borderColor: `${accent}66`, backgroundColor: `rgba(6,10,22,${opacity * 0.9})` }}>
                <Trophy className="h-2.5 w-2.5 shrink-0" style={{ color: accent }} />
                <span className="min-w-0"><span className="pa-pixel block text-[4px] tracking-widest text-[#c6d2f2]/45">SCORE</span><span className="pa-pixel block font-mono text-[7px] text-white">{Math.max(0, Number(score) || 0).toLocaleString()}</span></span>
              </div>
            </div>
            {hud.bossVisible ? (
              <div className="mx-auto mt-1.5 w-[190px] max-w-full sm:w-[300px]">
                <div className="flex items-center justify-between">
                  <span className="pa-pixel flex items-center gap-1 text-[8px] text-[#ff3d8b]">
                    {hud.ultimateBoss ? "ECLIPSE CORE" : "VOID CORE"}
                    {hud.bossPhase === 3 ? <span className="border border-[#7af6c8]/60 bg-[#7af6c8]/15 px-1 text-[7px] text-[#7af6c8]">PHASE 3</span> : null}
                    {hud.bossPhase === 2 ? (
                      <span className="border border-[#ff9f45]/60 bg-[#ff9f45]/15 px-1 text-[7px] text-[#ff9f45]">PHASE 2</span>
                    ) : null}
                    {hud.bossShielded ? (
                      <span className="border border-[#4be3ff]/60 bg-[#4be3ff]/15 px-1 text-[7px] text-[#4be3ff]">
                        SHIELDED
                      </span>
                    ) : null}
                  </span>
                  <span className="pa-pixel text-[8px] text-[#c6d2f2]/50">{Math.ceil(bossPct * 100)}%</span>
                </div>
                <div className="relative mt-1 h-3 border border-[#05060d] bg-[#160a18]">
                  <div
                    className="h-full bg-gradient-to-r from-[#ff3d8b] via-[#ff7ab0] to-[#ffd166] transition-[width] duration-150"
                    style={{ width: `${bossPct * 100}%` }}
                  />
                  <div className="absolute inset-y-0 left-1/2 w-px bg-black/50" />
                </div>
              </div>
            ) : null}
          </div>

          {/* RIGHT: Dash/Energy/Burst meters + Weapon panels (compact, top-right) */}
          <div className="pa-hud-extra flex flex-1 flex-col items-end sm:max-w-[220px]">
            {/* Weapon panels - compact, top-right corner */}
            <div className="flex flex-col items-end gap-1.5 mb-2">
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
                />
              ))}
            </div>

            {/* DASH meter - unified style */}
            <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-20 border border-[#4be3ff]/40 bg-[#0a0d1c]">
                  <div className="h-full bg-[#4be3ff]" style={{ width: `${hud.dashReady ? "100%" : "0%"}` }} />
                </div>
                <Zap className={`h-3 w-3 flex-shrink-0 ${hud.dashReady ? "text-[#4be3ff]" : "text-white/25"}`} />
              </div>
              <div className="flex gap-0.5">
                <Pip on={hud.dashReady} className="h-1.5 w-3" />
                <Pip on={hud.dashReady} className="h-1.5 w-3" />
                <Pip on={hud.dashReady} className="h-1.5 w-3" />
              </div>
            </div>

            {/* RES / COMBO / OVERDRIVE meter - unified style */}
            <div className="mt-2 flex flex-col items-end gap-1">
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-20 border border-[#a78bfa]/40 bg-[#0a0d1c] relative">
                  <div className="h-full bg-[#a78bfa]" style={{ width: `${hud.maxEnergy ? (hud.energy / hud.maxEnergy) * 100 : 0}%` }} />
                  <div className="absolute top-0 bottom-0 w-[1px] bg-[#00ffff]/60" style={{ left: "25%" }} />
                </div>
                <Gauge className="h-3 w-3 flex-shrink-0 text-[#a78bfa]" />
                {hud.combo > 1 ? <span className="pa-pixel text-[6px] text-[#ffd166] whitespace-nowrap">{hud.combo} HIT</span> : null}
                {hud.overdriveReady && !hud.overdriveActive ? (
                  <Zap className="h-3 w-3 flex-shrink-0 text-[#00ffff] animate-pulse" />
                ) : null}
                {hud.overdriveActive ? (
                  <span className="pa-pixel text-[5px] text-[#00ffff] whitespace-nowrap">{Math.ceil(hud.overdriveTimer)}s</span>
                ) : null}
              </div>
            </div>

            {/* Resonance Burst gauge - unified style */}
            <div className="mt-2 flex flex-col items-end gap-1">
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-20 border bg-[#0a0d1c] relative" style={{ borderColor: hud.burstReady ? "#ffd166" : "#ffd166/40" }}>
                  <div
                    className="h-full transition-[width] duration-150"
                    style={{
                      width: `${hud.burstGaugeMax ? (hud.burstGauge / hud.burstGaugeMax) * 100 : 0}%`,
                      background: hud.burstReady
                        ? "linear-gradient(90deg, #ffd166, #ff9f45, #ff3d8b)"
                        : "linear-gradient(90deg, #ffd166/60, #ff9f45/60)"
                    }}
                  />
                  {hud.burstReady && (
                    <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-[#ffd166]/40 via-[#ff9f45]/40 to-[#ffd166]/40" />
                  )}
                </div>
                <Radio className={`h-3 w-3 flex-shrink-0 ${hud.burstReady ? "text-[#ffd166] animate-pulse" : "text-[#ffd166]/50"}`} />
              </div>
            </div>

            {hud.abilities?.length ? (
              <div className="mt-2 hidden flex-wrap justify-end gap-0.5 sm:flex">
                {hud.abilities.map((id) => (
                  <span
                    key={id}
                    title={ABILITIES[id]?.blurb}
                    className="pa-pixel border border-[#7af6c8]/40 bg-[#7af6c8]/10 px-1 py-0.5 text-[5px] text-[#7af6c8]"
                  >
                    {ABILITIES[id]?.glyph}
                  </span>
                ))}
              </div>
            ) : null}
            {arcade ? <div className="pa-hud-metric mt-2 flex items-center gap-1 border border-[#ffd166]/45 bg-[#100d08]/85 px-2 py-1"><Gem className="h-3 w-3 text-[#ffd166]"/><span className="pa-pixel text-[6px] text-[#ffd166]">RETRY {retryGems}</span></div> : null}
          </div>
        </div>
      </div>

      {/* ---------- RELOAD / HEAL BUTTON (top-right, single) ---------- */}
      <button
        type="button"
        onClick={onReload}
        disabled={!hud.reloadReady}
        aria-label={`${hud.reloadLabel || "Reload"}: ${hud.reloadsUsed}/${hud.reloadLimit} used`}
        className={`pointer-events-auto absolute right-2 top-[76px] z-30 flex min-h-8 min-w-[72px] items-center justify-center gap-1 border px-1.5 py-1 backdrop-blur-sm transition-colors sm:right-4 sm:top-[84px] ${
          hud.reloadReady
            ? "border-[#7af6c8]/70 bg-[#07140f]/90 text-[#7af6c8] hover:bg-[#7af6c8]/20"
            : "border-white/10 bg-[#060a16]/70 text-white/25"
        }`}
      >
        <RotateCcw className="h-3 w-3" />
        <span className="pa-pixel text-[6px]">{hud.reloadLabel || "RELOAD"}</span>
        <span className="pa-pixel text-[5px]">{hud.reloadsUsed}/{hud.reloadLimit}</span>
      </button>

      {/* ---------- CONTROLS HINT (bottom center, temporary, desktop only) ---------- */}
      {!isMobile && showControlsHint && hintVisible && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 animate-fade-in animate-fade-out">
          <div className="pa-panel px-4 py-2 flex items-center gap-3 bg-[#05060d]/90 border border-white/10">
            <Keyboard className="h-4 w-4 text-[#4be3ff]/70" />
            <span className="pa-pixel text-[7px] text-[#c6d2f2]/80 whitespace-nowrap">
              SPACE JUMP  \u00B7  Z FIRE  \u00B7  X DASH  \u00B7  C SWAP  \u00B7  R RELOAD
            </span>
          </div>
        </div>
      )}

      {/* ---------- DEBUG OVERLAY (FPS, frame time) - only when debug enabled ---------- */}
      {debugOverlay && (
        <div className="pointer-events-auto absolute right-2 bottom-2 z-40 pa-panel px-2 py-1 bg-[#05060d]/95 border border-[#4be3ff]/30">
          <div className="flex items-center gap-1.5">
            <Monitor className="h-3.5 w-3.5 text-[#4be3ff]" />
            <span className="pa-pixel text-[8px] font-bold text-[#4be3ff]">
              {hud.fps || 0} FPS
            </span>
            <span className="pa-pixel text-[6px] text-[#4be3ff]/60">
              {hud.avgFrameTime ? `${hud.avgFrameTime}ms` : "--"}
            </span>
          </div>
        </div>
      )}

      {hud.respawning ? <div className="absolute inset-0 bg-[#05060d]/70" /> : null}
    </div>
  );
}