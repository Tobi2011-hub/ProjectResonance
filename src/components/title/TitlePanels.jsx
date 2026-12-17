/**
 * TITLE PANELS — the title screen's building blocks: the logo block, the menu,
 * the pop-up frame and the Load / Settings / Confirm / Exit panels.
 * (These were seven separate files; they only appear on the title screen.)
 */
import { useEffect, useState } from "react";
import { ChevronRight, Lock, Maximize, Play, RotateCcw, Smartphone, Trash2, Copy, Download, Upload, AlertTriangle, HardDrive } from "lucide-react";
import {
  CHARACTERS,
  CONTROL_ROWS,
  DEFAULT_CONTROLS,
  DIFFICULTY_SETTINGS,
  QUALITY_PRESETS,
  DEFAULT_QUALITY,
  WEAPON_TYPES,
  ABILITIES,
  keyLabel,
  sfx,
  stageStars,
  totalStars,
  visibleStoryMaxStars,
  SAVE_KEY,
  SAVE_SLOT_COUNT,
  ACTIVE_SAVE_SLOT_KEY,
  SECRET_WEAPONS,
  SECRET_ABILITIES,
  voidRiftProgress,
} from "@/game/core";
import { CHEAT_CODES } from "@/data/balance";
import { ARCADE_REWARDS } from "@/data/balance";
import { FRUIT_POWERUPS } from "@/game/collectibles";
import { ENEMY_VARIANTS } from "@/game/entities";
import { SECRET_WEAPON_REWARDS } from "@/game/weapons";

export function PanelFrame({ title, tag, children, onBack }) {
  return (
    <div className="pa-panel pa-fade-up w-full max-w-[520px] p-6">
      <div className="flex items-start justify-between gap-4 border-b border-[#2a2f52] pb-4">
        <div>
          <p className="pa-pixel text-[8px] text-[#4be3ff]/70">{tag}</p>
          <h2 className="pa-pixel mt-2 text-[13px] text-white">{title}</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            sfx("back");
            onBack();
          }}
          className="pa-pixel border border-[#2a2f52] px-3 py-2 text-[8px] text-[#c6d2f2]/70 transition-colors hover:border-[#ff3d8b] hover:text-white"
        >
          ESC
        </button>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}

export function TitleLogo() {
  return (
    <div className="pa-fade-up">
      <div className="flex items-center gap-3 text-[9px] pa-pixel text-[#4be3ff]/80">
        <span className="inline-block h-2 w-2 bg-[#ff3d8b]" />
        ACTION PLATFORMER
        <span className="h-px w-10 bg-[#4be3ff]/40" />
        <span className="text-[#c6d2f2]/50">MAIN CAMPAIGN</span>
      </div>
      <h1 className="pa-pixel pa-title mt-3 lg:mt-5 text-[30px] leading-[1.2] sm:text-[40px] lg:text-[50px]">
        PROJECT:
        <br />
        RESONANCE
      </h1>
      <p className="mt-2 lg:mt-4 max-w-md text-sm font-medium tracking-wide text-[#c6d2f2]/70 sm:text-base">
        Dash the gaps, kick off the walls, and face the void core.
      </p>
    </div>
  );
}

export function MenuList({ items, index, onFocus, onSelect }) {
  let lastFocused = -1;
  return (
    <div className="pa-panel mt-4 lg:mt-8 w-full max-w-[430px] px-3 py-2 lg:py-3" role="menu" aria-label="Title screen menu">
      {items.map((item, i) => {
        const active = i === index;
        const disabled = Boolean(item.disabled);
        return (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            disabled={disabled}
            aria-current={active ? "true" : undefined}
            aria-disabled={disabled}
            onMouseEnter={() => {
              if (i !== lastFocused) {
                lastFocused = i;
                sfx("move");
              }
              onFocus(i);
            }}
            onClick={() => onSelect(item.id)}
            className={`group relative flex w-full items-center gap-3 px-3 py-2 lg:py-3 text-left transition-all duration-150 ${
              disabled
                ? "cursor-not-allowed opacity-35"
                : active
                ? "pa-focus-row translate-x-1"
                : "hover:bg-white/[0.03]"
            }`}
          >
            <span
              className={`pa-pixel text-[8px] transition-colors ${
                active ? "text-[#ff3d8b]" : "text-[#c6d2f2]/35"
              }`}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span
              className={`pa-pixel flex-1 text-[11px] transition-colors sm:text-[12px] ${
                disabled ? "text-[#c6d2f2]/30" : active ? "text-white" : "text-[#c6d2f2]/70"
              }`}
            >
              {item.label}
            </span>
            {item.meta ? (
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6d2f2]/40">
                {item.meta}
              </span>
            ) : null}
            {disabled ? <Lock className="h-3 w-3 text-[#c6d2f2]/25" /> : <ChevronRight
              className={`h-4 w-4 transition-all ${
                active ? "translate-x-0 text-[#4be3ff] opacity-100" : "-translate-x-1 opacity-0"
              }`}
            />}
          </button>
        );
      })}
    </div>
  );
}

export function LevelSelectPanel({ levels, onSelect, onBack }) {
  return (
    <PanelFrame tag="100% COMPLETE" title="LEVEL SELECT" onBack={onBack}>
      <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
        {levels.filter((level) => level.id <= 18).map((level) => (
          <button
            key={level.id}
            type="button"
            onClick={() => onSelect(level.id)}
            className="border border-[#2a2f52] bg-black/30 p-3 text-left transition-colors hover:border-[#4be3ff]/70 hover:bg-[#4be3ff]/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffd166]"
          >
            <span className="pa-pixel text-[7px] text-[#4be3ff]">
              {level.id <= 10 ? `STAGE ${String(level.id).padStart(2, "0")}` : `RIFT ${String(level.id - 10).padStart(2, "0")}`}
            </span>
            <span className="mt-1 block text-[11px] leading-snug text-white">{level.name}</span>
          </button>
        ))}
      </div>
    </PanelFrame>
  );
}

export function SaveSlotsPanel({ slots, activeSlot, mode, onSelect, onErase, onBack }) {
  const creating = mode === "new";
  return (
    <PanelFrame tag="SAVE ARCHIVE" title={creating ? "New Game" : "Load Game"} onBack={onBack}>
      <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
        {slots.map(({ id, save }) => (
          <div key={id} className="border border-[#2a2f52] bg-black/30 p-3 sm:p-4">
            <div className="flex items-start gap-3">
              {save ? (
                <div
                  className={`pa-cameo !h-12 !w-12 shrink-0 sm:!h-16 sm:!w-16 ${
                    save.character === 1
                      ? "pa-cameo--nf"
                      : save.character === 2
                      ? "pa-cameo--pm"
                      : save.character === 3
                      ? "pa-cameo--en"
                      : save.character === 4
                      ? "pa-cameo--vx"
                      : ""
                  }`}
                />
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center border border-dashed border-[#2a2f52] text-[#c6d2f2]/25 sm:h-16 sm:w-16">
                  <span className="pa-pixel text-[7px]">EMPTY</span>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="pa-pixel text-[9px] text-white">SLOT {String(id).padStart(2, "0")}</p>
                  {id === activeSlot ? <span className="pa-pixel text-[6px] text-[#4be3ff]">ACTIVE</span> : null}
                </div>
                {save ? (
                  <>
                    <p className="mt-1 text-xs uppercase tracking-[0.12em] text-[#c6d2f2]/60">
                      {CHARACTERS[save.character]?.name || "Vanguard"} · Stage {save.highestStage}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] tracking-wide text-[#c6d2f2]/60">
                      <span>Stars: {totalStars(save)}/{visibleStoryMaxStars(save)}</span>
                      <span>Stage 1: {stageStars(save, 1)}/5</span>
                      <span>Primary: {WEAPON_TYPES[save.primary]?.name}</span>
                      <span>Secondary: {WEAPON_TYPES[save.secondary]?.name}</span>
                    </div>
                    <p className="mt-1 text-[9px] uppercase tracking-wide text-[#c6d2f2]/30">
                      {save.savedAt ? new Date(save.savedAt).toLocaleString() : "Newly created"}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-xs uppercase tracking-[0.12em] text-[#c6d2f2]/35">No save data</p>
                )}
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onSelect(id, save)}
                className={`pa-pixel flex min-h-[44px] flex-1 items-center justify-center gap-2 px-3 py-2 text-[8px] transition-colors ${
                  save && creating
                    ? "border border-[#ff3d8b]/50 text-[#ff3d8b] hover:bg-[#ff3d8b]/10"
                    : "bg-[#4be3ff] text-[#05060d] hover:bg-[#7af6c8]"
                }`}
              >
                {save && !creating ? <Play className="h-3 w-3" /> : null}
                {save ? (creating ? "OVERWRITE" : "LOAD") : "NEW GAME"}
              </button>
              {save && !creating ? (
                <button
                  type="button"
                  onClick={() => onErase(id)}
                  className="pa-pixel flex min-h-[44px] items-center gap-2 border border-[#ff3d8b]/60 px-3 py-2 text-[8px] text-[#ff3d8b] transition-colors hover:bg-[#ff3d8b]/10"
                >
                  <Trash2 className="h-3 w-3" /> ERASE
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </PanelFrame>
  );
}

export function SettingsPanel({ settings, onChange, onBack, onFullscreenToggle, secretHintsUnlocked }) {
  const [listening, setListening] = useState(null);
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const [notice, setNotice] = useState("");
  const [cheatNotice, setCheatNotice] = useState("");
  const [activeTab, setActiveTab] = useState(0);
  const controls = { ...DEFAULT_CONTROLS, ...(settings.controls || {}) };
  const hudSettings = { scale: "standard", accent: "cyan", opacity: 0.92, ...(settings.hud || {}) };
  const updateHud = (patch) => onChange({ hud: { ...hudSettings, ...patch } });

  const SETTINGS_TABS = [
    { id: "audio", label: "AUDIO", icon: "🔊" },
    { id: "video", label: "VIDEO", icon: "🖥️" },
    { id: "gameplay", label: "GAMEPLAY", icon: "🎮" },
    { id: "controls", label: "CONTROLS", icon: "⌨️" },
    { id: "accessibility", label: "ACCESSIBILITY", icon: "♿" },
    { id: "data", label: "DATA", icon: "💾" },
  ];

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  useEffect(() => {
    if (!listening) return undefined;
    const onKey = (event) => {
      event.preventDefault();
      if (event.code === "Escape") {
        setListening(null);
        return;
      }
      onChange({ controls: { ...controls, [listening]: event.code } });
      setListening(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listening, controls, onChange]);

  const row = (label, value) => (
    <div className="mb-2 flex items-center justify-between">
      <span className="pa-pixel text-[9px] text-[#c6d2f2]/80">{label}</span>
      <span className="pa-pixel text-[9px] text-[#4be3ff]">{Math.round(value * 100)}</span>
    </div>
  );
  const sliderStyle = (value) => {
    const fill = `${Math.round(value * 100)}%`;
    return { background: `linear-gradient(90deg, var(--pa-cyan) 0%, var(--pa-cyan) ${fill}, #1c2140 ${fill})` };
  };

  const toggleFullscreen = async () => {
    try {
      if (onFullscreenToggle) {
        const changed = await onFullscreenToggle();
        if (changed === false) throw new Error("Fullscreen could not be changed.");
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        await window.screen?.orientation?.lock?.(settings.mobileOrientation || "landscape");
      } else {
        throw new Error("Fullscreen is not supported by this browser.");
      }
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Fullscreen could not be changed.");
    }
  };

  const selectSetting = (label, options, selected, onSelect) => (
    <div className="space-y-2">
      <p className="pa-pixel text-[8px] text-[#c6d2f2]/80">{label}</p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected === option.value}
            onClick={() => {
              sfx("select");
              onSelect(option.value);
            }}
            className={`pa-pixel min-h-11 border px-3 py-2 text-[7px] transition-colors ${
              selected === option.value
                ? "border-[#4be3ff] bg-[#4be3ff]/10 text-[#4be3ff]"
                : "border-[#2a2f52] text-[#c6d2f2]/50 hover:border-[#4be3ff]/60"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );

  const selectOrientation = async (mobileOrientation) => {
    onChange({ mobileOrientation });
    if (onFullscreenToggle) return;
    if (!document.fullscreenElement || !window.screen?.orientation?.lock) return;
    try {
      await window.screen.orientation.lock(mobileOrientation);
      setNotice("");
    } catch {
      setNotice("Preference saved; this browser cannot lock the screen orientation.");
    }
  };

  const toggle = (label, value, onClick, icon = null) => (
    <button
      type="button"
      onClick={() => {
        sfx("select");
        onClick();
      }}
      className="flex min-h-[44px] w-full items-center justify-between gap-3 border border-[#2a2f52] px-4 py-3 text-left transition-colors hover:border-[#4be3ff]/60"
    >
      <span className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/80">
        {icon}
        {label}
      </span>
      <span className={`pa-pixel text-[8px] ${value ? "text-[#4be3ff]" : "text-[#c6d2f2]/30"}`}>
        {value ? "ON" : "OFF"}
      </span>
    </button>
  );

  // Data tab functions
  const exportSave = () => {
    try {
      const slot = Number(localStorage.getItem(ACTIVE_SAVE_SLOT_KEY)) || 1;
      const saveData = localStorage.getItem(`${SAVE_KEY}-slot-${slot}`);
      if (saveData) {
        const blob = new Blob([saveData], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `resonance-save-slot-${slot}-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setNotice("SAVE EXPORTED");
      }
    } catch {
      setNotice("EXPORT FAILED");
    }
  };

  const importSave = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data && data.version) {
          const slot = Number(localStorage.getItem(ACTIVE_SAVE_SLOT_KEY)) || 1;
          localStorage.setItem(`${SAVE_KEY}-slot-${slot}`, JSON.stringify(data));
          onChange({}); // Trigger reload
          setNotice("SAVE IMPORTED \u2014 RELOADING");
          setTimeout(() => window.location.reload(), 1000);
        } else {
          setNotice("INVALID SAVE FILE");
        }
      } catch {
        setNotice("IMPORT FAILED");
      }
    };
    reader.readAsText(file);
  };

  const clearAllSaves = () => {
    if (confirm("DELETE ALL SAVE SLOTS? This cannot be undone.")) {
      for (let i = 1; i <= SAVE_SLOT_COUNT; i += 1) {
        localStorage.removeItem(`${SAVE_KEY}-slot-${i}`);
      }
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(ACTIVE_SAVE_SLOT_KEY);
      setNotice("ALL SAVES CLEARED \u2014 RELOADING");
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  const resetSettings = () => {
    if (confirm("RESET ALL SETTINGS TO DEFAULT?")) {
      onChange({ reset: true });
      setNotice("SETTINGS RESET");
    }
  };

  // Render tab content
  const renderTabContent = (tabId) => {
    switch (tabId) {
      case "audio":
        return (
          <div className="space-y-4">
            <div>
              {row("MASTER", settings.master ?? 1)}
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.master ?? 1}
                onChange={(e) => onChange({ master: Number(e.target.value) })}
                style={sliderStyle(settings.master ?? 1)}
                className="pa-range-slider w-full"
                aria-label="Master volume"
              />
            </div>
            <div>
              {row("MUSIC", settings.music)}
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.music}
                onChange={(e) => onChange({ music: Number(e.target.value) })}
                style={sliderStyle(settings.music)}
                className="pa-range-slider w-full"
                aria-label="Music volume"
              />
            </div>
            <div>
              {row("SFX", settings.sfx)}
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.sfx}
                onChange={(e) => onChange({ sfx: Number(e.target.value) })}
                style={sliderStyle(settings.sfx)}
                className="pa-range-slider w-full"
                aria-label="Sound effect volume"
              />
            </div>
            <div>
              {selectSetting(
                "SFX INTENSITY",
                [
                  { value: "low", label: "LOW — fewer sounds, longer cooldowns, quieter" },
                  { value: "normal", label: "NORMAL — balanced" },
                  { value: "high", label: "HIGH — more sounds, shorter cooldowns, louder" },
                ],
                settings.sfxIntensity || "normal",
                (v) => {
                  onChange({ sfxIntensity: v });
                  // Apply immediately to audio system
                  import("@/game/audio").then((m) => m.setSFXIntensity?.(v));
                }
              )}
            </div>
          </div>
        );
      case "video":
        return (
          <div className="space-y-4">
            {toggle("SCREEN SHAKE", settings.shake, () => onChange({ shake: !settings.shake }))}
            {selectSetting(
              "QUALITY PRESET",
              Object.entries(QUALITY_PRESETS).map(([key, value]) => ({
                value: key,
                label: `${value.name} ${value.description ? `· ${value.description}` : ""}`,
              })),
              settings.quality || DEFAULT_QUALITY,
              (quality) => onChange({ quality })
            )}
            {selectSetting(
              "FPS CAP",
              [
                { value: 0, label: "UNCAPPED" },
                { value: 30, label: "30 FPS" },
                { value: 60, label: "60 FPS" },
                { value: 120, label: "120 FPS" },
              ],
              settings.targetFPS || 0,
              (targetFPS) => onChange({ targetFPS: Number(targetFPS) })
            )}
            {[
              ["menu", "MAIN MENU BACKGROUND"],
              ["map", "WORLD MAP BACKGROUND"],
              ["shop", "SHOP BACKGROUND"],
            ].map(([key, label]) => (
              <div key={key}>
                {selectSetting(label, [
                  { value: "blue", label: "STARFIELD BLUE" },
                  { value: "purple", label: "NEBULA VIOLET" },
                  { value: "teal", label: "DEEP TEAL" },
                  { value: "ember", label: "EMBER GLOW" },
                ], settings.backgrounds?.[key] || (key === "menu" ? "blue" : "purple"), (value) => onChange({ backgrounds: { ...(settings.backgrounds || {}), [key]: value } }))}
              </div>
            ))}
            <div className="space-y-4 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff]">GAME HUD</p>
              {selectSetting(
                "HUD SIZE",
                [
                  { value: "compact", label: "COMPACT" },
                  { value: "standard", label: "STANDARD" },
                  { value: "large", label: "LARGE" },
                ],
                hudSettings.scale,
                (scale) => updateHud({ scale })
              )}
              {selectSetting(
                "HUD ACCENT",
                [
                  { value: "cyan", label: "CYAN" },
                  { value: "violet", label: "VIOLET" },
                  { value: "amber", label: "AMBER" },
                  { value: "mint", label: "MINT" },
                ],
                hudSettings.accent,
                (accent) => updateHud({ accent })
              )}
              <div>
                {row("HUD OPACITY", hudSettings.opacity)}
                <input
                  type="range"
                  min="0.55"
                  max="1"
                  step="0.05"
                  value={hudSettings.opacity}
                  onChange={(event) => updateHud({ opacity: Number(event.target.value) })}
                  style={sliderStyle(hudSettings.opacity)}
                  className="pa-range-slider w-full"
                  aria-label="Game HUD opacity"
                />
              </div>
            </div>
            {toggle("HIGH CONTRAST", Boolean(settings.highContrast), () => onChange({ highContrast: !settings.highContrast }))}
            <div>
              {toggle("FULLSCREEN", fullscreen, toggleFullscreen, <Maximize className="h-3 w-3" />)}
              {notice ? <p className="mt-2 text-xs text-[#ff9f45]">{notice}</p> : null}
            </div>
          </div>
        );
      case "gameplay":
        return (
          <div className="space-y-4">
            {toggle("TOUCH CONTROLS", settings.touchControls !== false, () => onChange({ touchControls: settings.touchControls === false } ), <Smartphone className="h-3 w-3" />)}
            {selectSetting(
              "TOUCH CONTROL STYLE",
              [
                { value: "joystick", label: "ANALOG STICK" },
                { value: "dpad", label: "D-PAD" },
              ],
              settings.touchControlMode || "joystick",
              (touchControlMode) => onChange({ touchControlMode })
            )}
            {selectSetting(
              "TOUCH HANDEDNESS",
              [
                { value: "right", label: "RIGHT-HANDED" },
                { value: "left", label: "LEFT-HANDED" },
              ],
              settings.touchHandedness || "right",
              (touchHandedness) => onChange({ touchHandedness })
            )}
            {toggle("TOUCH HAPTICS", settings.touchHaptics === true, () => onChange({ touchHaptics: settings.touchHaptics !== true }))}
            {toggle("AUTO-HIDE TOUCH", settings.touchAutoHide === true, () => onChange({ touchAutoHide: settings.touchAutoHide !== true }))}
            <div className="space-y-4 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff]">TOUCH VISUALS</p>
              <div>
                {row("TOUCH OPACITY", settings.touchOpacity ?? 0.75)}
                <input
                  type="range"
                  min="0.25"
                  max="1"
                  step="0.05"
                  value={settings.touchOpacity ?? 0.75}
                  onChange={(e) => onChange({ touchOpacity: Number(e.target.value) })}
                  style={sliderStyle(settings.touchOpacity ?? 0.75)}
                  className="pa-range-slider w-full"
                  aria-label="Touch controls opacity"
                />
              </div>
              <div>
                {row("IDLE OPACITY", settings.touchIdleOpacity ?? 0.4)}
                <input
                  type="range"
                  min="0.1"
                  max="0.9"
                  step="0.05"
                  value={settings.touchIdleOpacity ?? 0.4}
                  onChange={(e) => onChange({ touchIdleOpacity: Number(e.target.value) })}
                  style={sliderStyle(settings.touchIdleOpacity ?? 0.4)}
                  className="pa-range-slider w-full"
                  aria-label="Touch controls idle opacity"
                />
              </div>
              {selectSetting(
                "TOUCH SIZE",
                [
                  { value: "compact", label: "COMPACT" },
                  { value: "standard", label: "STANDARD" },
                  { value: "large", label: "LARGE" },
                ],
                settings.touchSize || "standard",
                (touchSize) => onChange({ touchSize })
              )}
            </div>
            {selectSetting(
              "MOBILE ORIENTATION",
              [
                { value: "landscape", label: "LANDSCAPE" },
                { value: "portrait", label: "PORTRAIT" },
              ],
              settings.mobileOrientation || "landscape",
              selectOrientation
            )}
            <div className="space-y-4 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff]">DIFFICULTY</p>
              {selectSetting(
                "GAME DIFFICULTY",
                Object.entries(DIFFICULTY_SETTINGS).map(([key, value]) => ({
                  value: key,
                  label: key === "hard" ? "HARD · VOID MODE" : value.name.toUpperCase(),
                })),
                settings.difficulty || "normal",
                (difficulty) => onChange({ difficulty })
              )}
              <p className="pa-pixel text-[7px] leading-relaxed text-[#a855f7]/80">
                HARD = VOID MODE: tougher enemies and bosses, weaker weapons, 1 life only, abilities disabled, heavier damage taken. Story stages hide collectible Rifts — gather all 30 to earn the Void Emblem and unlock the Void Gauge. Also applies in Arcade.
              </p>
            </div>
            <div className="space-y-4 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff]">CHEAT CODES</p>
              <p className="text-[11px] leading-relaxed text-[#c6d2f2]/50">
                Enter a code to toggle a cheat. Codes that disable records are marked. Cosmetic codes do not affect progress.
              </p>
              {cheatNotice && (
                <p className="pa-pixel text-[8px] text-[#ffd166] mb-2">{cheatNotice}</p>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="ENTER CODE"
                  className="pa-pixel flex-1 border border-[#2a2f52] bg-[#0a0d1c] px-3 py-2 text-[9px] text-white placeholder-[#c6d2f2]/30"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const code = e.currentTarget.value.trim().toUpperCase();
                      if (code && CHEAT_CODES[code]) {
                        if (code === "CPD") {
                          if (secretHintsUnlocked) {
                            setCheatNotice("SECRET HINTS ALREADY UNLOCKED");
                          } else {
                            setCheatNotice("HINTS UNLOCKED — Check Extras > Secret Hints");
                          }
                          onChange({ cheatCode: code });
                        } else {
                          setCheatNotice("");
                          onChange({ cheatCode: code });
                        }
                        e.currentTarget.value = "";
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setCheatNotice("");
                    onChange({ cheatCode: "RESET" });
                  }}
                  className="pa-pixel border border-[#ff3d8b]/60 bg-[#ff3d8b]/10 px-3 py-2 text-[9px] text-[#ff3d8b] hover:bg-[#ff3d8b]/20"
                >
                  CLEAR ALL
                </button>
              </div>
              {settings.cheatFlags?.length ? (
                <div className="space-y-1">
                  <p className="pa-pixel text-[7px] text-[#ffd166]">ACTIVE: {settings.cheatFlags.filter((f) => f !== "CPD").join(", ")}</p>
                  {settings.cheatFlags.map((flag) => {
                    if (flag === "CPD") return null;
                    return (
                      <div key={flag} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#c6d2f2]/70">
                          {CHEAT_CODES[flag]?.name || flag}
                          {CHEAT_CODES[flag]?.disablesRecords ? <span className="ml-2 pa-pixel text-[6px] text-[#ff3d8b]">⚠ NO RECORDS</span> : null}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCheatNotice("");
                            onChange({ cheatCode: flag });
                          }}
                          className="pa-pixel text-[7px] text-[#c6d2f2]/50 hover:text-white"
                        >
                          TOGGLE
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="pa-pixel text-[7px] text-[#c6d2f2]/30">NO ACTIVE CODES</p>
              )}
            </div>
          </div>
        );
      case "controls":
        return (
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="pa-pixel text-[8px] text-[#4be3ff]/70">CONTROL LAYOUT</p>
                <button
                  type="button"
                  onClick={() => onChange({ controls: { ...DEFAULT_CONTROLS } })}
                  className="pa-pixel flex items-center gap-1 text-[7px] text-[#c6d2f2]/40 hover:text-white"
                >
                  <RotateCcw className="h-2.5 w-2.5" /> RESET
                </button>
              </div>
              <div className="space-y-1.5">
                {CONTROL_ROWS.map((control) => {
                  const active = listening === control.key;
                  return (
                    <button
                      key={control.key}
                      type="button"
                      onClick={() => setListening(active ? null : control.key)}
                      className={`flex w-full items-center justify-between border px-3 py-2 text-left transition-colors min-h-[44px] ${
                        active
                          ? "border-[#ffd166] bg-[#ffd166]/10"
                          : "border-[#2a2f52] hover:border-[#4be3ff]/60"
                      }`}
                    >
                      <span className="pa-pixel text-[8px] text-[#c6d2f2]/70">{control.label}</span>
                      <span className={`pa-pixel text-[8px] ${active ? "text-[#ffd166] pa-blink" : "text-[#4be3ff]"}`}>
                        {active ? "PRESS KEY" : keyLabel(controls[control.key])}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed tracking-wide text-[#c6d2f2]/35">
                Click a row, then press the key you want. Escape cancels. Pause stays on ESC / P and messages on Enter.
              </p>
            </div>
            <div className="space-y-4 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff]">GAMEPAD</p>
              {toggle("GAMEPAD ENABLED", settings.gamepadEnabled !== false, () => onChange({ gamepadEnabled: settings.gamepadEnabled === false }))}
              {toggle("GAMEPAD VIBRATION", settings.gamepadVibration === true, () => onChange({ gamepadVibration: settings.gamepadVibration !== true }))}
              <div className="flex items-center justify-between gap-3">
                <span className="pa-pixel text-[8px] text-[#c6d2f2]/80">CONNECTED</span>
                <span className="pa-pixel text-[8px] text-[#4be3ff]">{settings.gamepadName || "NONE"}</span>
              </div>
              <p className="text-[11px] leading-relaxed tracking-wide text-[#c6d2f2]/35">
                Connect a gamepad to see it here. Standard layout: A=Fire, B=Dash, X=Jump, Y=Parry, LB=Swap, RB=Reload, LT=Burst, D-Pad=Move.
              </p>
            </div>
          </div>
        );
      case "accessibility":
        return (
          <div className="space-y-4">
            <div className="space-y-4 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff]">ACCESSIBILITY</p>
              {toggle("REDUCED MOTION", settings.reducedMotion === true, () => onChange({ reducedMotion: settings.reducedMotion !== true }))}
              {toggle("REDUCED FLASH", settings.reducedFlash === true, () => onChange({ reducedFlash: settings.reducedFlash !== true }))}
              {toggle("HOLD FOR DASH", settings.holdDash === true, () => onChange({ holdDash: settings.holdDash !== true }))}
              {toggle("HOLD FOR PARRY", settings.holdParry === true, () => onChange({ holdParry: settings.holdParry !== true }))}
              {selectSetting(
                "COLORBLIND MODE",
                [
                  { value: "off", label: "OFF" },
                  { value: "protanopia", label: "PROTANOPIA (RED-DEFICIENT)" },
                  { value: "deuteranopia", label: "DEUTERANOPIA (GREEN-DEFICIENT)" },
                  { value: "tritanopia", label: "TRITANOPIA (BLUE-DEFICIENT)" },
                ],
                settings.colorblindMode || "off",
                (colorblindMode) => onChange({ colorblindMode })
              )}
              {selectSetting(
                "TEXT SIZE",
                [
                  { value: "small", label: "SMALL" },
                  { value: "medium", label: "MEDIUM" },
                  { value: "large", label: "LARGE" },
                  { value: "xlarge", label: "EXTRA LARGE" },
                ],
                settings.textSize || "medium",
                (textSize) => onChange({ textSize })
              )}
            </div>
            <details className="border border-[#2a2f52] bg-black/20">
              <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff]">
                FIELD MANUAL — CONTROLS, ITEMS & ENEMIES
              </summary>
              <div className="space-y-5 border-t border-[#2a2f52] px-4 py-4">
                <section>
                  <h3 className="pa-pixel text-[8px] text-white">CONTROLS</h3>
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
                    {CONTROL_ROWS.map((control) => (
                      <div key={control.key} className="flex items-center justify-between gap-2">
                        <dt className="text-[#c6d2f2]/55">{control.label}</dt>
                        <dd className="pa-pixel text-[7px] text-[#4be3ff]">{keyLabel(controls[control.key])}</dd>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#c6d2f2]/55">PAUSE</dt>
                      <dd className="pa-pixel text-[7px] text-[#4be3ff]">ESC / P</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#c6d2f2]/45">
                    Jump height depends on how long you hold jump. Dash works in the air; wall-jump by pressing jump against a wall.
                    Reload normally refills ammo and heals once per stage; Star Magnet changes this to an ammo-for-healing trade.
                    On touch devices, use the on-screen controls.
                  </p>
                </section>
                <section>
                  <h3 className="pa-pixel text-[8px] text-white">COLLECTIBLES & STAGE OBJECTS</h3>
                  <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-[#c6d2f2]/50">
                    <li><span className="text-[#ffd166]">Stars:</span> Find five in a stage. A no-death clear earns a sixth star.</li>
                    <li><span className="text-[#ffd166]">Coins:</span> Take every coin in challenge stages 1, 3, and 5 to earn a weapon.</li>
                    <li><span className="text-[#4be3ff]">Ammo crates:</span> Refill your weapon reserves. Defeating enemies also restores a little ammo.</li>
                    <li>
                      <span className="text-[#7af6c8]">Fruit power-ups:</span> Each pickup is random. The eight types are:
                      <div className="mt-1 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
                        {FRUIT_POWERUPS.map((fruit) => (
                          <p key={fruit.id} className="flex items-start gap-1.5">
                            <span className="mt-1 h-2 w-2 shrink-0" style={{ backgroundColor: fruit.color }} aria-hidden="true" />
                            <span><span className="text-[#e8eefc]/80">{fruit.name}:</span> {fruit.description}</span>
                          </p>
                        ))}
                      </div>
                    </li>
                    <li><span className="text-white">Checkpoints:</span> Save your respawn point. Reach the exit to clear the stage; defeat the boss first when a door is sealed.</li>
                  </ul>
                </section>
                <section>
                  <h3 className="pa-pixel text-[8px] text-white">ENEMY TYPES</h3>
                  <div className="mt-2 space-y-2">
                    {Object.entries(ENEMY_VARIANTS).map(([id, enemy]) => (
                      <div key={id} className="flex gap-2 text-[11px] leading-relaxed">
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 border border-white/30"
                          style={{ backgroundColor: enemy.accent }}
                          aria-hidden="true"
                        />
                        <p className="text-[#c6d2f2]/50">
                          <span className="text-white">{enemy.name}:</span> {enemy.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <h3 className="pa-pixel text-[8px] text-white">SURVIVAL</h3>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#c6d2f2]/45">
                    Watch for spikes and saws, and time your crossing of moving platforms. You have three lives per stage.
                    Swap between your two equipped weapons to match the enemy or distance; pause with ESC or P to adjust settings or restart.
                  </p>
                </section>
              </div>
            </details>
          </div>
        );
      case "data":
        return (
          <div className="space-y-4">
            <div className="space-y-3 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff] flex items-center gap-2">
                <HardDrive className="h-3 w-3" /> SAVE MANAGEMENT
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={exportSave}
                  className="pa-pixel border border-[#4be3ff]/50 px-4 py-3 text-[8px] text-[#4be3ff] hover:bg-[#4be3ff]/10 min-h-[44px]"
                >
                  <Download className="h-3 w-3 mr-1" /> EXPORT SAVE
                </button>
                <label className="pa-pixel border border-[#ffd166]/50 px-4 py-3 text-[8px] text-[#ffd166] hover:bg-[#ffd166]/10 min-h-[44px] cursor-pointer">
                  <Upload className="h-3 w-3 mr-1" /> IMPORT SAVE
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => e.target.files[0] && importSave(e.target.files[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={clearAllSaves}
                  className="pa-pixel border border-[#ff3d8b]/50 px-4 py-3 text-[8px] text-[#ff3d8b] hover:bg-[#ff3d8b]/10 min-h-[44px]"
                >
                  <AlertTriangle className="h-3 w-3 mr-1" /> CLEAR ALL SAVES
                </button>
                <button
                  type="button"
                  onClick={resetSettings}
                  className="pa-pixel border border-[#c6d2f2]/30 px-4 py-3 text-[8px] text-[#c6d2f2]/60 hover:bg-[#c6d2f2]/05 min-h-[44px]"
                >
                  <RotateCcw className="h-3 w-3 mr-1" /> RESET SETTINGS
                </button>
              </div>
              <p className="text-[10px] leading-relaxed text-[#c6d2f2]/40">
                Your progress is stored locally in browser storage (localStorage). Export creates a JSON backup file.
                Import restores from a backup file. Clear All Saves removes all three save slots permanently.
              </p>
            </div>
            <div className="space-y-3 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff] flex items-center gap-2">
                <Copy className="h-3 w-3" /> SAVE SLOT INFO
              </p>
              <div className="grid gap-2 text-[10px]">
                <div className="flex items-center justify-between p-2 border border-[#2a2f52] bg-black/30">
                  <span className="text-[#c6d2f2]/60">SLOT 1</span>
                  <span className="pa-pixel text-[#4be3ff]">ACTIVE</span>
                </div>
                <div className="flex items-center justify-between p-2 border border-[#2a2f52] bg-black/30">
                  <span className="text-[#c6d2f2]/60">SLOT 2</span>
                  <span className="pa-pixel text-[#c6d2f2]/40">EMPTY</span>
                </div>
                <div className="flex items-center justify-between p-2 border border-[#2a2f52] bg-black/30">
                  <span className="text-[#c6d2f2]/60">SLOT 3</span>
                  <span className="pa-pixel text-[#c6d2f2]/40">EMPTY</span>
                </div>
              </div>
              <p className="text-[10px] leading-relaxed text-[#c6d2f2]/40">
                Three save slots are available. Each slot stores character, loadout, stage progress, and settings independently.
                Arcade records, challenge emblems, and weekly results are shared across all slots.
              </p>
            </div>
            <div className="space-y-3 border border-[#2a2f52] bg-black/20 p-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff] flex items-center gap-2">
                <AlertTriangle className="h-3 w-3" /> DANGER ZONE
              </p>
              <p className="text-[10px] leading-relaxed text-[#ffd166]/80">
                The following actions are irreversible. Use with caution.
              </p>
              <button
                type="button"
                onClick={clearAllSaves}
                className="pa-pixel w-full border border-[#ff3d8b] bg-[#ff3d8b]/10 px-4 py-3 text-[8px] text-[#ff3d8b] hover:bg-[#ff3d8b]/20 min-h-[44px]"
              >
                DELETE ALL SAVE DATA PERMANENTLY
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <PanelFrame tag="SYSTEM CONFIG" title="Settings" onBack={onBack}>
      {/* Tab Bar */}
      <div className="flex flex-wrap gap-1 mb-4 border-b border-[#2a2f52] pb-2">
        {SETTINGS_TABS.map((tab, i) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(i)}
            className={`flex items-center gap-1 border px-3 py-2 text-[7px] transition-colors min-h-[44px] ${
              i === activeTab
                ? "border-[#4be3ff] bg-[#4be3ff]/10 text-white"
                : "border-[#2a2f52] text-[#c6d2f2]/60 hover:border-[#4be3ff]/60 hover:text-white"
            }`}
          >
            <span>{tab.icon}</span>
            <span className="pa-pixel">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="pa-settings-scroll max-h-[65vh] overflow-y-auto pr-1">
        {renderTabContent(SETTINGS_TABS[activeTab].id)}
      </div>
    </PanelFrame>
  );
}

export function EmblemViewer({ save, onBack }) {
  const challengeEmblems = save?.challengeEmblems || [];
  const arcadeEmblem = save?.arcadeEmblem || false;
  const weeklyEmblems = save?.weeklyEmblems || [];
  const voidProgress = voidRiftProgress(save || {});
  const voidEmblem = Boolean(save?.voidEmblem) || voidProgress.complete;

  const allEmblems = [
    // Challenge emblems (1-6)
    ...Array.from({ length: 6 }, (_, i) => {
      const id = i + 1;
      return {
        id: `challenge_${id}`,
        name: `TRIAL ${String(id).padStart(2, "0")} EMBLEM`,
        code: `TRIAL-${String(id).padStart(2, "0")}`,
        description: `Completed Challenge Trial ${id}.`,
        unlocked: challengeEmblems.includes(id),
        category: "CHALLENGE",
      };
    }),
    // Arcade emblems
    {
      id: "arcade_classic",
      name: ARCADE_REWARDS.classicClear.name,
      code: ARCADE_REWARDS.classicClear.code,
      description: ARCADE_REWARDS.classicClear.description,
      unlocked: arcadeEmblem,
      category: "ARCADE",
    },
    {
      id: "daily_champion",
      name: ARCADE_REWARDS.dailyTop100.name,
      code: ARCADE_REWARDS.dailyTop100.code,
      description: ARCADE_REWARDS.dailyTop100.description,
      unlocked: false,
      category: "ARCADE",
    },
    {
      id: "boss_rush",
      name: ARCADE_REWARDS.bossRushClear.name,
      code: ARCADE_REWARDS.bossRushClear.code,
      description: ARCADE_REWARDS.bossRushClear.description,
      unlocked: false,
      category: "ARCADE",
    },
    {
      id: "gauntlet_master",
      name: ARCADE_REWARDS.gauntletClear.name,
      code: ARCADE_REWARDS.gauntletClear.code,
      description: ARCADE_REWARDS.gauntletClear.description,
      unlocked: false,
      category: "ARCADE",
    },
    // Void emblem — collect every Rift in Void Mode story stages
    {
      id: "void_emblem",
      name: "VOID EMBLEM",
      code: "VOID-EMBLEM",
      description: voidEmblem
        ? "Every Rift recovered. The Void Gauge is unlocked."
        : `Collect all ${voidProgress.total} Rifts in HARD (Void Mode) story stages (${voidProgress.collected}/${voidProgress.total}). Unlocks the Void Gauge.`,
      unlocked: voidEmblem,
      category: "VOID",
    },
    // Weekly emblems
    {
      id: "weekly_top10",
      name: "Weekly Champion",
      code: "WEEKLY-10",
      description: "Reached top 10 in a Weekly Challenge.",
      unlocked: weeklyEmblems.includes("weekly_top10"),
      category: "WEEKLY",
    },
    {
      id: "weekly_victor",
      name: "Weekly Victor",
      code: "WEEKLY-01",
      description: "Won a Weekly Challenge.",
      unlocked: weeklyEmblems.includes("weekly_victor"),
      category: "WEEKLY",
    },
  ];

  const categories = ["CHALLENGE", "ARCADE", "VOID", "WEEKLY"];

  return (
    <PanelFrame tag="COLLECTION" title="Emblem Viewer" onBack={onBack}>
      <div className="pa-settings-scroll max-h-[70vh] space-y-6 overflow-y-auto pr-1">
        {categories.map((cat) => {
          const emblems = allEmblems.filter((e) => e.category === cat);
          return (
            <div key={cat} className="space-y-3">
              <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff] border-b border-[#2a2f52] pb-1">{cat}</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {emblems.map((emblem) => (
                  <div
                    key={emblem.id}
                    className={`pa-panel p-4 text-center transition-colors ${emblem.unlocked ? "border-[#4be3ff]/50 bg-[#4be3ff]/05" : "border-[#2a2f52] opacity-50"}`}
                    style={{ borderColor: emblem.unlocked ? "#4be3ff55" : "#2a2f52" }}
                  >
                    <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full border">
                      {emblem.unlocked ? (
                        <>
                          <div className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, #4be3ff, #7af6c8, #ffd166, #ff3d8b, #a78bfa, #4be3ff)", opacity: 0.3 }} />
                          <span className="relative text-2xl">◆</span>
                        </>
                      ) : (
                        <span className="relative text-xl text-white/20">◇</span>
                      )}
                    </div>
                    <p className={`pa-pixel text-[7px] ${emblem.unlocked ? "text-[#ffd166]" : "text-[#c6d2f2]/30"}`}>{emblem.code}</p>
                    <p className={`pa-pixel mt-1 text-[8px] ${emblem.unlocked ? "text-white" : "text-[#c6d2f2]/40"}`}>{emblem.name}</p>
                    <p className={`mt-2 text-[10px] leading-snug ${emblem.unlocked ? "text-[#c6d2f2]/60" : "text-[#c6d2f2]/25"}`}>{emblem.description}</p>
                    {!emblem.unlocked && <p className="pa-pixel mt-2 text-[6px] text-[#ff3d8b]/60">LOCKED</p>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <p className="pa-pixel text-center text-[7px] text-[#c6d2f2]/30 border-t border-[#2a2f52] pt-4">
          {allEmblems.filter((e) => e.unlocked).length} / {allEmblems.length} EMBLEMS UNLOCKED
        </p>
      </div>
    </PanelFrame>
  );
}

export function ConfirmPanel({ title, message, confirmLabel, onConfirm, onBack }) {
  return (
    <PanelFrame tag="CONFIRM" title={title} onBack={onBack}>
      <p className="text-sm leading-relaxed tracking-wide text-[#c6d2f2]/65">{message}</p>
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={onConfirm}
          className="pa-pixel flex-1 bg-[#ff3d8b] px-4 py-3 text-[9px] text-[#05060d] transition-transform hover:scale-[1.01]"
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="pa-pixel border border-[#2a2f52] px-4 py-3 text-[9px] text-[#c6d2f2]/70 transition-colors hover:border-[#4be3ff] hover:text-white"
        >
          CANCEL
        </button>
      </div>
    </PanelFrame>
  );
}

export function ExitOverlay({ onReturn }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04050b]/95 px-6">
      <div className="pa-fade-up text-center">
        <p className="pa-pixel text-[8px] text-[#ff3d8b]">APPLICATION HALTED</p>
        <h2 className="pa-pixel pa-title mt-5 text-lg sm:text-2xl">THANKS FOR PLAYING</h2>
        <p className="mt-4 text-sm tracking-wide text-[#c6d2f2]/50">
          The game closed cleanly and your progress is stored on this device.
        </p>
        <button
          type="button"
          onClick={onReturn}
          className="pa-pixel mt-8 border border-[#4be3ff] px-6 py-3 text-[9px] text-[#4be3ff] transition-colors hover:bg-[#4be3ff]/10"
        >
          RESTART SYSTEM
        </button>
      </div>
    </div>
  );
}

/**
 * PLAYER PROFILE PANEL — Stats, playtime, emblems, career rank, favorite weapon
 */
export function ProfilePanel({ save, onBack }) {
  const totalPlaytime = save?.playtime || 0;
  const hours = Math.floor(totalPlaytime / 3600);
  const minutes = Math.floor((totalPlaytime % 3600) / 60);
  const totalStarsCount = save ? (save.stageStars ? Object.values(save.stageStars).reduce((a, b) => a + b, 0) : 0) : 0;
  const maxStars = 150; // 25 stages * 6 stars
  const emblemsCount = save?.challengeEmblems?.length || 0;
  const arcadeEmblem = save?.arcadeEmblem ? 1 : 0;
  const gauntletEmblem = save?.gauntletEmblem ? 1 : 0;
  const bossRushEmblem = save?.bossEmblems?.includes("bossRush") ? 1 : 0;
  const totalEmblems = emblemsCount + arcadeEmblem + gauntletEmblem + bossRushEmblem;
  
  // Career rank based on total stars
  let careerRank = "RECRUIT";
  if (totalStarsCount >= 120) careerRank = "VOID WALKER";
  else if (totalStarsCount >= 100) careerRank = "ECLIPSE";
  else if (totalStarsCount >= 80) careerRank = "RESONANT";
  else if (totalStarsCount >= 60) careerRank = "VETERAN";
  else if (totalStarsCount >= 40) careerRank = "SOLDIER";
  else if (totalStarsCount >= 20) careerRank = "CADET";

  // Favorite weapon (most used)
  const weaponStats = save?.weaponStats || {};
  let favoriteWeapon = "—";
  let maxUses = 0;
  Object.entries(weaponStats).forEach(([w, stats]) => {
    if ((stats.uses || 0) > maxUses) {
      maxUses = stats.uses;
      favoriteWeapon = w.toUpperCase();
    }
  });

  return (
    <PanelFrame tag="PILOT DOSSIER" title="Player Profile" onBack={onBack}>
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
        {/* Header with rank and character */}
        <div className="pa-panel p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative flex-shrink-0">
            <div className="pa-cameo pa-cameo--nf" style={{ width: 80, height: 80 }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="pa-pixel text-[8px] text-[#4be3ff]/70">CAREER RANK</p>
            <h2 className="pa-pixel text-[14px] text-white">{careerRank}</h2>
            <p className="mt-1 text-sm text-[#c6d2f2]/60">
              {save?.characterName || CHARACTERS[save?.character || 0]?.name || "VANGUARD"}
            </p>
            <p className="pa-pixel mt-2 text-[7px] text-[#ffd166]">
              {totalEmblems} / 24 EMBLEMS · {totalStarsCount} / {maxStars} STARS
            </p>
          </div>
        </div>

        {/* Main stats grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="PLAYTIME" value={`${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`} icon="⏱" />
          <StatCard label="STAGES CLEARED" value={`${save?.highestStage || 0} / 25`} icon="🏁" />
          <StatCard label="TOTAL DEATHS" value={save?.totalDeaths?.toLocaleString() || "0"} icon="💀" />
          <StatCard label="TOTAL KILLS" value={save?.totalKills?.toLocaleString() || "0"} icon="⚔" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="PERFECT PARRIES" value={save?.perfectParries?.toLocaleString() || "0"} icon="✦" />
          <StatCard label="ORBS COLLECTED" value={save?.totalOrbsCollected?.toLocaleString() || "0"} icon="💎" />
          <StatCard label="FAVORITE WEAPON" value={favoriteWeapon} icon="🎯" />
          <StatCard label="HIGHEST COMBO" value={save?.highestCombo?.toLocaleString() || "0"} icon="🎯" />
        </div>

        {/* Emblem showcase */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#4be3ff] mb-3">EMBLEM COLLECTION</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {[
              { id: "arcade", name: "ARCADE", unlocked: save?.arcadeEmblem, color: "#ffd166" },
              { id: "gauntlet", name: "GAUNTLET", unlocked: save?.gauntletEmblem, color: "#ff3d8b" },
              { id: "bossRush", name: "BOSS RUSH", unlocked: save?.bossEmblems?.includes("bossRush"), color: "#a78bfa" },
            ].map((e) => (
              <div key={e.id} className={`flex items-center gap-2 px-3 py-2 pa-panel ${e.unlocked ? "border" : "border border-dashed opacity-50"}`} style={{ borderColor: e.color }}>
                <span className="text-xl">{e.unlocked ? "◆" : "◇"}</span>
                <span className="pa-pixel text-[7px]" style={{ color: e.unlocked ? e.color : "#c6d2f244" }}>{e.name}</span>
              </div>
            ))}
            {save?.challengeEmblems?.map((id) => (
              <div key={id} className="flex items-center gap-2 px-3 py-2 pa-panel border" style={{ borderColor: "#4be3ff" }}>
                <span className="text-xl text-[#4be3ff]">◆</span>
                <span className="pa-pixel text-[7px] text-[#4be3ff]">TRIAL {String(id).padStart(2, "0")}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent activity */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#4be3ff] mb-3">RECENT ACTIVITY</p>
          <div className="space-y-2 text-[10px] text-[#c6d2f2]/70">
            {save?.recentActivity?.slice(-5).reverse().map((act, i) => (
              <div key={i} className="flex justify-between gap-4 pa-pixel text-[7px]">
                <span>{act.text}</span>
                <span className="text-[#c6d2f2]/40">{new Date(act.time).toLocaleString()}</span>
              </div>
            )) || <p className="text-center text-[#c6d2f2]/40">No recent activity recorded.</p>}
          </div>
        </div>
      </div>
    </PanelFrame>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <div className="pa-panel p-3 text-center">
      <p className="text-xl">{icon}</p>
      <p className="pa-pixel text-[7px] text-[#c6d2f2]/60">{label}</p>
      <p className="pa-pixel mt-1 text-[11px] text-white">{value}</p>
    </div>
  );
}

/**
 * LEADERBOARDS PANEL — Per-mode best scores, times, ranks
 */
export function LeaderboardsPanel({ save, onBack }) {
  return (
    <PanelFrame tag="RECORDS ARCHIVE" title="Leaderboards / Records" onBack={onBack}>
      <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
        {/* Main Campaign Records */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#4be3ff] mb-3">MAIN CAMPAIGN — STAGE RECORDS</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[10px]">
              <thead>
                <tr className="pa-pixel text-[#4be3ff] border-b border-[#2a2f52]">
                  <th className="text-left p-2">STAGE</th>
                  <th className="text-left p-2">BEST TIME</th>
                  <th className="text-left p-2">RANK</th>
                  <th className="text-left p-2">STARS</th>
                  <th className="text-left p-2">NO-DMG</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 25 }, (_, i) => i + 1).map((stage) => {
                  const record = save?.stageRecords?.[stage];
                  const stars = save?.stageStars?.[stage] || 0;
                  const time = record?.time ? `${String(Math.floor(record.time / 60)).padStart(2, "0")}:${String(record.time % 60).padStart(2, "0")}` : "—:--";
                  const tier = record?.tier ? record.tier.toUpperCase() : "—";
                  const noDmg = record?.noDamage ? "YES" : "NO";
                  return (
                    <tr key={stage} className="border-b border-[#1a1f3a] hover:bg-white/[0.02]">
                      <td className="p-2 pa-pixel text-white">STAGE {String(stage).padStart(2, "0")}</td>
                      <td className="p-2 font-mono text-[#4be3ff]">{time}</td>
                      <td className="p-2 pa-pixel" style={{ color: tier === "PLATINUM" ? "#a78bfa" : tier === "GOLD" ? "#ffd166" : tier === "SILVER" ? "#c6d2f2" : "#ffd166" }}>{tier}</td>
                      <td className="p-2 text-[#ffd166]">{stars}/6</td>
                      <td className="p-2 pa-pixel" style={{ color: noDmg === "YES" ? "#7af6c8" : "#ff3d8b" }}>{noDmg}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Arcade Mode Records */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#ffd166] mb-3">ARCADE MODES</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <LeaderboardCard 
              title="CLASSIC" 
              score={save?.arcadeBestScore?.toLocaleString() || "—"} 
              rank={save?.arcadeEmblem ? "CLEARED" : "—"}
              color="#ff3d8b"
            />
            <LeaderboardCard 
              title="ENDLESS" 
              score={save?.endlessBestWave ? `WAVE ${save.endlessBestWave}` : "—"} 
              rank={save?.endlessRank || "—"}
              color="#4be3ff"
            />
            <LeaderboardCard 
              title="BOSS RUSH" 
              score={save?.bossRushBestTime ? `${String(Math.floor(save.bossRushBestTime / 60)).padStart(2, "0")}:${String(save.bossRushBestTime % 60).padStart(2, "0")}` : "—"} 
              rank={save?.bossEmblems?.includes("bossRush") ? "CLEARED" : "—"}
              color="#a78bfa"
            />
            <LeaderboardCard 
              title="GAUNTLET" 
              score={save?.gauntletBestScore?.toLocaleString() || "—"} 
              rank={save?.gauntletEmblem ? "MASTER" : "—"}
              color="#ffd166"
            />
            <LeaderboardCard 
              title="DAILY" 
              score={save?.dailyBestScore?.toLocaleString() || "—"} 
              rank={save?.dailyTop100 ? "TOP 100" : "—"}
              color="#ffd166"
            />
          </div>
        </div>

        {/* Challenge Mode Records */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#7af6c8] mb-3">CHALLENGE MODE — TRIAL BESTS</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 24 }, (_, i) => i + 1).map((trial) => {
              const record = save?.challengeRecords?.[trial];
              return (
                <div key={trial} className="pa-panel p-3">
                  <p className="pa-pixel text-[7px] text-[#7af6c8]">TRIAL {String(trial).padStart(2, "0")}</p>
                  <p className="font-mono text-[#ffd166] text-[11px]">{record?.score?.toLocaleString() || "—"}</p>
                  <p className="pa-pixel text-[6px] text-[#c6d2f2]/50">{record?.emblem ? "EMBLEM EARNED" : "NO EMBLEM"}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Time Trial Records */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#a78bfa] mb-3">TIME TRIAL — PERSONAL BESTS</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 25 }, (_, i) => i + 1).map((stage) => {
              const record = save?.stageRecords?.[stage];
              const time = record?.time ? `${String(Math.floor(record.time / 60)).padStart(2, "0")}:${String(record.time % 60).padStart(2, "0")}` : "—:--";
              return (
                <div key={stage} className="pa-panel p-2 text-center">
                  <p className="pa-pixel text-[7px] text-[#4be3ff]">STAGE {String(stage).padStart(2, "0")}</p>
                  <p className="font-mono text-[#a78bfa] text-[10px]">{time}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Export button */}
        <div className="pa-panel p-4 text-center">
          <button className="pa-pixel flex min-h-[44px] mx-auto items-center justify-center gap-2 border border-[#4be3ff]/50 px-5 py-3 text-[8px] text-[#4be3ff] hover:bg-[#4be3ff]/10">
            <span>📄</span> EXPORT SCORE CARD (JSON)
          </button>
          <p className="mt-2 pa-pixel text-[6px] text-[#c6d2f2]/40">Exports all personal bests across modes to a JSON file.</p>
        </div>
      </div>
    </PanelFrame>
  );
}

function LeaderboardCard({ title, score, rank, color }) {
  return (
    <div className="pa-panel p-4 text-center" style={{ borderColor: `${color}44` }}>
      <p className="pa-pixel text-[7px]" style={{ color }}>{title}</p>
      <p className="mt-2 font-mono text-[14px] text-white">{score}</p>
      <p className="mt-1 pa-pixel text-[7px] text-[#ffd166]">RANK: {rank}</p>
    </div>
  );
}

/**
 * ACHIEVEMENTS PANEL — All emblems and milestones with progress
 */
export function AchievementsPanel({ save, onBack }) {
  const achievements = [
    // Campaign
    { id: "campaign_1", name: "FIRST STEPS", desc: "Clear Stage 1", icon: "1️⃣", unlocked: (save?.highestStage || 0) >= 1, progress: Math.min(100, (save?.highestStage || 0) * 10) },
    { id: "campaign_5", name: "MIDWAY", desc: "Clear Stage 5", icon: "5️⃣", unlocked: (save?.highestStage || 0) >= 5, progress: Math.min(100, (save?.highestStage || 0) * 20) },
    { id: "campaign_10", name: "VOID CORE", desc: "Clear Stage 10 (Beat World 2)", icon: "💀", unlocked: (save?.highestStage || 0) >= 10, progress: Math.min(100, (save?.highestStage || 0) * 10) },
    { id: "campaign_25", name: "ECLIPSE HEART", desc: "Clear Stage 25 (Beat World 3)", icon: "🔥", unlocked: (save?.highestStage || 0) >= 25, progress: Math.min(100, (save?.highestStage || 0) * 4) },
    
    // Stars
    { id: "stars_25", name: "STAR COLLECTOR", desc: "Earn 25 stars", icon: "⭐", unlocked: (save?.totalStars || 0) >= 25, progress: Math.min(100, ((save?.totalStars || 0) / 25) * 100) },
    { id: "stars_50", name: "STAR HUNTER", desc: "Earn 50 stars", icon: "⭐⭐", unlocked: (save?.totalStars || 0) >= 50, progress: Math.min(100, ((save?.totalStars || 0) / 50) * 100) },
    { id: "stars_100", name: "STAR MASTER", desc: "Earn 100 stars", icon: "⭐⭐⭐", unlocked: (save?.totalStars || 0) >= 100, progress: Math.min(100, ((save?.totalStars || 0) / 100) * 100) },
    { id: "stars_150", name: "PERFECT RESONANCE", desc: "Earn all 150 stars", icon: "🌟", unlocked: (save?.totalStars || 0) >= 150, progress: Math.min(100, ((save?.totalStars || 0) / 150) * 100) },

    // Arcade
    { id: "arcade_classic", name: "ARCADE CHAMPION", desc: "Clear Arcade Classic", icon: "🏆", unlocked: save?.arcadeEmblem, progress: save?.arcadeEmblem ? 100 : 0 },
    { id: "arcade_endless", name: "ENDLESS SURVIVOR", desc: "Reach Wave 50 in Endless", icon: "⛨", unlocked: (save?.endlessBestWave || 0) >= 50, progress: Math.min(100, ((save?.endlessBestWave || 0) / 50) * 100) },
    { id: "arcade_bossrush", name: "BOSS SLAYER", desc: "Clear Boss Rush", icon: "👑", unlocked: save?.bossEmblems?.includes("bossRush"), progress: save?.bossEmblems?.includes("bossRush") ? 100 : 0 },
    { id: "arcade_gauntlet", name: "GAUNTLET MASTER", desc: "Clear Gauntlet (SS all stages)", icon: "⚔", unlocked: save?.gauntletEmblem, progress: save?.gauntletEmblem ? 100 : 0 },
    { id: "arcade_daily", name: "DAILY CHAMPION", desc: "Top 100 in Daily", icon: "📅", unlocked: save?.dailyTop100, progress: save?.dailyTop100 ? 100 : 0 },

    // Challenge
    { id: "chal_6", name: "TRIAL INITIATE", desc: "Complete 6 base trials", icon: "🎯", unlocked: (save?.challengeEmblems?.length || 0) >= 6, progress: Math.min(100, ((save?.challengeEmblems?.length || 0) / 6) * 100) },
    { id: "chal_12", name: "TRIAL ADEPT", desc: "Complete 12 trials", icon: "🎯🎯", unlocked: (save?.challengeEmblems?.length || 0) >= 12, progress: Math.min(100, ((save?.challengeEmblems?.length || 0) / 12) * 100) },
    { id: "chal_18", name: "TRIAL MASTER", desc: "Complete 18 trials", icon: "🎯🎯🎯", unlocked: (save?.challengeEmblems?.length || 0) >= 18, progress: Math.min(100, ((save?.challengeEmblems?.length || 0) / 18) * 100) },
    { id: "chal_24", name: "ZENITH", desc: "Complete all 24 trials", icon: "🎯🎯🎯🎯", unlocked: (save?.challengeEmblems?.length || 0) >= 24, progress: Math.min(100, ((save?.challengeEmblems?.length || 0) / 24) * 100) },

    // Combat
    { id: "combo_50", name: "COMBO ARTIST", desc: "Reach 50 combo", icon: "🎯", unlocked: (save?.highestCombo || 0) >= 50, progress: Math.min(100, ((save?.highestCombo || 0) / 50) * 100) },
    { id: "combo_100", name: "COMBO MASTER", desc: "Reach 100 combo", icon: "🎯🎯", unlocked: (save?.highestCombo || 0) >= 100, progress: Math.min(100, ((save?.highestCombo || 0) / 100) * 100) },
    { id: "parry_100", name: "PARRY PERFECTIONIST", desc: "Land 100 perfect parries", icon: "✦", unlocked: (save?.perfectParries || 0) >= 100, progress: Math.min(100, ((save?.perfectParries || 0) / 100) * 100) },
    { id: "nodamage_10", name: "UNTOUCHABLE", desc: "Clear 10 stages no-damage", icon: "🛡", unlocked: Object.values(save?.stageRecords || {}).filter(r => r.noDamage).length >= 10, progress: Math.min(100, (Object.values(save?.stageRecords || {}).filter(r => r.noDamage).length / 10) * 100) },

    // Collection
    { id: "weapons_all", name: "ARSENAL COMPLETE", desc: "Unlock all weapons", icon: "🔫", unlocked: Object.keys(save?.unlockedWeapons || {}).length >= 16, progress: Math.min(100, (Object.keys(save?.unlockedWeapons || {}).length / 16) * 100) },
    { id: "frames_all", name: "FRAME COLLECTOR", desc: "Unlock all frames", icon: "🤖", unlocked: Object.keys(save?.unlockedFrames || {}).length >= 4, progress: Math.min(100, (Object.keys(save?.unlockedFrames || {}).length / 4) * 100) },
    { id: "orbs_100k", name: "ORB HOARDER", desc: "Collect 100,000 orbs total", icon: "💎", unlocked: (save?.totalOrbsCollected || 0) >= 100000, progress: Math.min(100, ((save?.totalOrbsCollected || 0) / 100000) * 100) },
  ];

  const categories = [
    { id: "campaign", label: "CAMPAIGN", items: achievements.filter(a => a.id.startsWith("campaign")) },
    { id: "stars", label: "STARS", items: achievements.filter(a => a.id.startsWith("stars")) },
    { id: "arcade", label: "ARCADE", items: achievements.filter(a => a.id.startsWith("arcade")) },
    { id: "chal", label: "CHALLENGE", items: achievements.filter(a => a.id.startsWith("chal")) },
    { id: "combat", label: "COMBAT", items: achievements.filter(a => a.id.startsWith("combo") || a.id.startsWith("parry") || a.id.startsWith("nodamage")) },
    { id: "collection", label: "COLLECTION", items: achievements.filter(a => a.id.startsWith("weapons") || a.id.startsWith("frames") || a.id.startsWith("orbs")) },
  ];

  const totalUnlocked = achievements.filter(a => a.unlocked).length;
  const totalAchievements = achievements.length;

  return (
    <PanelFrame tag={`ACHIEVEMENTS ${totalUnlocked}/${totalAchievements}`} title="Achievements" onBack={onBack}>
      <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
        <div className="pa-panel p-4 text-center">
          <p className="pa-pixel text-[10px] text-[#ffd166]">{totalUnlocked} / {totalAchievements} UNLOCKED</p>
          <div className="mt-2 h-2 bg-[#1a1f3a] rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#4be3ff] to-[#a78bfa]" style={{ width: `${(totalUnlocked / totalAchievements) * 100}%` }} />
          </div>
        </div>

        {categories.map((cat) => (
          <div key={cat.id} className="space-y-3">
            <p className="pa-pixel text-[8px] tracking-widest text-[#4be3ff] border-b border-[#2a2f52] pb-1">{cat.label}</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {cat.items.map((ach) => (
                <div key={ach.id} className={`pa-panel p-3 transition-colors ${ach.unlocked ? "border-[#4be3ff]/50 bg-[#4be3ff]/05" : "border-[#2a2f52] opacity-60"}`}>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl shrink-0" style={{ opacity: ach.unlocked ? 1 : 0.3 }}>{ach.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`pa-pixel text-[7px] ${ach.unlocked ? "text-[#ffd166]" : "text-[#c6d2f2]/40"}`}>{ach.name}</p>
                      <p className="mt-1 text-[9px] text-[#c6d2f2]/60">{ach.desc}</p>
                      <div className="mt-2 h-1.5 bg-[#1a1f3a] rounded-full overflow-hidden">
                        <div className="h-full" style={{ width: `${ach.progress}%`, background: ach.unlocked ? "linear-gradient(90deg, #4be3ff, #7af6c8)" : "linear-gradient(90deg, #ff3d8b, #ffd166)" }} />
                      </div>
                      <p className="pa-pixel mt-1 text-[6px] text-[#c6d2f2]/40">{Math.round(ach.progress)}%</p>
                    </div>
                  </div>
                  {ach.unlocked && <span className="pa-pixel text-[6px] text-[#7af6c8]">UNLOCKED</span>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </PanelFrame>
  );
}

/**
 * CODEX PANEL — Enemies, bosses, weapons, abilities reference
 */
export function CodexPanel({ save, onBack }) {
  return (
    <PanelFrame tag="DATA ARCHIVE" title="Codex / Bestiary" onBack={onBack}>
      <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
        {/* Enemies */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#4be3ff] mb-3">ENEMIES DISCOVERED</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { id: "rusher", name: "RUSHER", desc: "Fast melee attacker", accent: "#ff5a6e", discovered: true },
              { id: "shielded", name: "SHIELDED", desc: "Cycles invulnerability", accent: "#4be3ff", discovered: true },
              { id: "flyer", name: "FLYER", desc: "Aerial patrol unit", accent: "#a78bfa", discovered: true },
              { id: "tank", name: "TANK", desc: "High HP, heavy damage", accent: "#ff8a3d", discovered: true },
              { id: "ranged", name: "RANGED", desc: "Fires projectiles", accent: "#ffd166", discovered: true },
              { id: "support", name: "SUPPORT", desc: "Heals allies", accent: "#7af6c8", discovered: true },
              { id: "explosive", name: "EXPLOSIVE", desc: "Charges and detonates", accent: "#ff3d8b", discovered: true },
              { id: "summoner", name: "SUMMONER", desc: "Spawns minions", accent: "#c084fc", discovered: true },
            ].map((e) => (
              <div key={e.id} className={`pa-panel p-3 text-center ${e.discovered ? "border" : "border-dashed opacity-50"}`} style={{ borderColor: e.accent }}>
                <div className="mx-auto mb-2 h-10 w-10 rounded-full flex items-center justify-center" style={{ background: `${e.accent}20`, borderColor: e.accent }}>
                  <span className="text-xl">◆</span>
                </div>
                <p className="pa-pixel text-[7px] text-white">{e.name}</p>
                <p className="text-[8px] text-[#c6d2f2]/60">{e.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bosses */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#ff3d8b] mb-3">BOSSES</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { id: "voidCore", name: "VOID CORE", desc: "World 2 Final Boss — 3 phases", phases: 3, defeated: save?.bossEmblems?.includes("voidCore") },
              { id: "eclipseHeart", name: "ECLIPSE HEART", desc: "World 3 Final Boss — 4 phases (Ultimate)", phases: 4, defeated: save?.finalSecretUnlock },
            ].map((b) => (
              <div key={b.id} className={`pa-panel p-4 ${b.defeated ? "border" : "border-dashed opacity-50"}`} style={{ borderColor: "#ff3d8b" }}>
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg flex items-center justify-center" style={{ background: "rgba(255,61,139,0.2)", border: "1px solid #ff3d8b" }}>
                    <span className="text-2xl">👑</span>
                  </div>
                  <div>
                    <p className="pa-pixel text-[9px] text-white">{b.name}</p>
                    <p className="text-[9px] text-[#c6d2f2]/60">{b.desc}</p>
                    <p className="pa-pixel mt-1 text-[7px]" style={{ color: b.defeated ? "#7af6c8" : "#ff3d8b" }}>
                      {b.defeated ? "DEFEATED" : "UNDISCOVERED"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weapons */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#ffd166] mb-3">WEAPONS ({Object.keys(save?.unlockedWeapons || {}).length} / 16 UNLOCKED)</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { id: "buster", name: "BUSTER", type: "Rifle", unlocked: true },
              { id: "blade", name: "BLADE", type: "Melee", unlocked: true },
              { id: "shotgun", name: "SHOTGUN", type: "Spread", unlocked: (save?.unlockedWeapons?.shotgun || false) },
              { id: "sniper", name: "SNIPER", type: "Precision", unlocked: (save?.unlockedWeapons?.sniper || false) },
              { id: "launcher", name: "LAUNCHER", type: "Explosive", unlocked: (save?.unlockedWeapons?.launcher || false) },
              { id: "flamethrower", name: "FLAMETHROWER", type: "AoE", unlocked: (save?.unlockedWeapons?.flamethrower || false) },
              { id: "railgun", name: "RAILGUN", type: "Piercing", unlocked: (save?.unlockedWeapons?.railgun || false) },
              { id: "smg", name: "SMG", type: "Rapid", unlocked: (save?.unlockedWeapons?.smg || false) },
              { id: "stormfork", name: "STORMFORK", type: "Secret - Chain Lightning", unlocked: (save?.unlockedWeapons?.stormfork || false), secret: true },
              { id: "frostbell", name: "FROSTBELL", type: "Secret - Cryo", unlocked: (save?.unlockedWeapons?.frostbell || false), secret: true },
              { id: "duskblade", name: "DUSKBLADE", type: "Secret - Void", unlocked: (save?.unlockedWeapons?.duskblade || false), secret: true },
              { id: "starfang", name: "STARFANG", type: "Secret - Radiant", unlocked: (save?.unlockedWeapons?.starfang || false), secret: true },
              { id: "voidreaver", name: "VOID REAVER", type: "Secret - Ultimate", unlocked: (save?.unlockedWeapons?.voidreaver || false), secret: true },
              { id: "echo", name: "ECHO", type: "Secret - Sonic", unlocked: (save?.unlockedWeapons?.echo || false), secret: true },
              { id: "prism", name: "PRISM", type: "Secret - Light", unlocked: (save?.unlockedWeapons?.prism || false), secret: true },
              { id: "omega", name: "OMEGA", type: "Secret - Final", unlocked: (save?.unlockedWeapons?.omega || false), secret: true },
            ].map((w) => (
              <div key={w.id} className={`pa-panel p-3 text-center ${w.unlocked ? "border" : "border-dashed opacity-50"}`} style={{ borderColor: w.secret ? "#a78bfa" : "#4be3ff" }}>
                <p className="pa-pixel text-[7px] text-white">{w.name}</p>
                <p className="pa-pixel text-[6px] text-[#c6d2f2]/50">{w.type}</p>
                {w.secret && w.unlocked && <span className="pa-pixel text-[6px] text-[#a78bfa]">SECRET</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Secrets */}
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#a78bfa] mb-3">SECRETS FOUND</p>
          <div className="grid gap-2 sm:grid-cols-4">
            {[
              { id: 1, name: "AERIAL LEAP", found: save?.abilities?.leap },
              { id: 2, name: "PHASE DASH", found: save?.abilities?.phase },
              { id: 3, name: "FEATHERFALL", found: save?.abilities?.glide },
              { id: 4, name: "SHARD MAGNET", found: save?.abilities?.magnet },
              { id: 5, name: "OVERDRIVE", found: save?.abilities?.overdrive },
              { id: 6, name: "WALL CLING", found: save?.abilities?.wallcling },
              { id: 7, name: "RESONANT SHIELD", found: save?.abilities?.resonantShield },
              { id: 8, name: "DASH STRIKE", found: save?.abilities?.dashStrike },
            ].map((s) => (
              <div key={s.id} className={`pa-panel p-3 text-center ${s.found ? "border" : "border-dashed opacity-50"}`} style={{ borderColor: "#a78bfa" }}>
                <p className="pa-pixel text-[7px] text-white">{s.name}</p>
                <p className="pa-pixel mt-1 text-[6px]" style={{ color: s.found ? "#7af6c8" : "#ff3d8b" }}>
                  {s.found ? "FOUND" : "HIDDEN"}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 pa-pixel text-center text-[7px] text-[#c6d2f2]/40">
            {Object.values(save?.abilities || {}).filter(Boolean).length} / 8 SECRETS
          </p>
        </div>
      </div>
    </PanelFrame>
  );
}

/**
 * CHEATS PANEL — Input, active codes, validation
 */
export function CheatsPanel({ save, onChange, onBack }) {
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [activeCodes, setActiveCodes] = useState(save?.cheatFlags || []);

  const handleSubmit = (code) => {
    const upper = code.trim().toUpperCase();
    if (!upper) return;
    // This would integrate with the existing cheat system in Settings
    onChange({ cheatCode: upper });
    setInput("");
    setMessage(`CODE "${upper}" SUBMITTED`);
    setTimeout(() => setMessage(""), 2000);
  };

  return (
    <PanelFrame tag="CHEAT CONSOLE" title="Cheat Codes" onBack={onBack}>
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#ff3d8b] mb-3">ENTER CODE</p>
          <p className="text-sm text-[#c6d2f2]/60 mb-3">
            Codes that disable records are marked ⚠. Cosmetic codes do not affect progress.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit(input)}
              placeholder="TYPE CODE HERE"
              className="pa-pixel flex-1 border border-[#2a2f52] bg-[#0a0d1c] px-4 py-3 text-[9px] text-white placeholder-[#c6d2f2]/30"
              autoFocus
            />
            <button
              onClick={() => handleSubmit(input)}
              className="pa-pixel border border-[#4be3ff]/50 px-4 py-3 text-[8px] text-[#4be3ff] hover:bg-[#4be3ff]/10 min-h-[44px]"
            >
              SUBMIT
            </button>
          </div>
          {message && <p className="mt-3 pa-pixel text-[7px] text-[#ffd166]">{message}</p>}
        </div>

        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#4be3ff] mb-3">ACTIVE CODES</p>
          {activeCodes.length > 0 ? (
            <div className="space-y-2">
              {activeCodes.map((flag) => (
                <div key={flag} className="flex items-center justify-between pa-panel p-3">
                  <span className="pa-pixel text-[8px] text-[#ffd166]">{flag}</span>
                  <button
                    onClick={() => onChange({ cheatCode: flag })}
                    className="pa-pixel text-[7px] text-[#ff3d8b] hover:text-white"
                  >
                    DISABLE
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="pa-pixel text-center text-[8px] text-[#c6d2f2]/40">NO ACTIVE CHEATS</p>
          )}
        </div>

        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#4be3ff] mb-3">KNOWN CODES (HINTS)</p>
          <div className="grid gap-2 sm:grid-cols-2 text-[9px] text-[#c6d2f2]/60">
            <div className="pa-panel p-3"><p className="pa-pixel text-[#ffd166]">GODMODE</p>⚠ Infinite health, no records</div>
            <div className="pa-panel p-3"><p className="pa-pixel text-[#ffd166]">INFINITEAMMO</p>⚠ Unlimited ammo, no records</div>
            <div className="pa-panel p-3"><p className="pa-pixel text-[#ffd166]">ONESHOT</p>⚠ One-hit kill, no records</div>
            <div className="pa-panel p-3"><p className="pa-pixel text-[#ffd166]">NODASH</p>⚠ No dash, no records</div>
            <div className="pa-panel p-3"><p className="pa-pixel text-[#4be3ff]">RAINBOW</p>✨ Cosmetic trail</div>
            <div className="pa-panel p-3"><p className="pa-pixel text-[#4be3ff]">BIGHEAD</p>✨ Cosmetic scale</div>
            <div className="pa-panel p-3"><p className="pa-pixel text-[#4be3ff]">MATRIX</p>✨ Green tint filter</div>
            <div className="pa-panel p-3"><p className="pa-pixel text-[#4be3ff]">RESET</p>Clear all codes</div>
          </div>
        </div>
      </div>
    </PanelFrame>
  );
}

/**
 * MANUAL PANEL — Controls, items, enemies, mode rules
 */
export function ManualPanel({ save, onBack }) {
  return (
    <PanelFrame tag="FIELD MANUAL" title="Manual / Help" onBack={onBack}>
      <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
        <details className="border border-[#2a2f52] bg-black/20 open">
          <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff] flex items-center gap-2">
            <span>🏁</span> CONTROLS
          </summary>
          <div className="space-y-5 border-t border-[#2a2f52] px-4 py-4">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10px]">
              {[
                ["MOVE", "← → / A D / L-Stick"],
                ["JUMP", "Space / W / ↑ / A (Gamepad)"],
                ["FIRE", "Z / J / X (Gamepad)"],
                ["DASH", "X / K / B (Gamepad)"],
                ["PARRY", "C / L / Y (Gamepad)"],
                ["SWAP WEAPON", "Q / E / LB (Gamepad)"],
                ["RELOAD / HEAL", "R / RB (Gamepad)"],
                ["BURST", "Shift / LT (Gamepad)"],
                ["PAUSE", "Esc / P / Start"],
                ["MESSAGES", "Enter / A (Gamepad)"],
              ].map(([label, key]) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <dt className="text-[#c6d2f2]/55">{label}</dt>
                  <dd className="pa-pixel text-[7px] text-[#4be3ff]">{key}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[10px] leading-relaxed text-[#c6d2f2]/45">
              Hold jump for higher jumps. Dash works in air; wall-jump by pressing jump against a wall.
              Reload refills ammo and heals once per stage. Star Magnet changes this to ammo-for-healing trade.
              Touch devices use on-screen controls (joystick or D-pad style).
            </p>
          </div>
        </details>

        <details className="border border-[#2a2f52] bg-black/20">
          <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff] flex items-center gap-2">
            <span>⚡</span> ABILITIES
          </summary>
          <div className="space-y-4 border-t border-[#2a2f52] px-4 py-4">
            <p className="text-[10px] leading-relaxed text-[#c6d2f2]/50">
              Abilities are earned by clearing campaign stages. Each has 2 ranks (rank 2 unlocked at stage 10+).
              Characters start with one ability at rank 1. Equip up to 4 in Loadout. Secret abilities (leap, phase, glide, magnet, overdrive) 
              are tied to postgame stages 11-15.
            </p>
            <div className="space-y-3">
              {Object.entries(ABILITIES).map(([id, ability]) => (
                <div key={id} className="border border-[#2a2f52] bg-black/30 p-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center border border-[#4be3ff]/40 bg-black/40 text-center pa-pixel text-[8px] text-[#4be3ff]">
                      {ability.glyph}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="pa-pixel text-[9px] text-white">{ability.name}</p>
                      <p className="mt-1 text-[9px] leading-snug text-[#c6d2f2]/60">{ability.blurb}</p>
                      <div className="mt-1 flex flex-wrap gap-2 text-[8px]">
                        <span className="pa-pixel text-[#4be3ff]/60">ID: {id}</span>
                        {ability.energyCost && <span className="text-[#ffd166]/60">Energy: {ability.energyCost}</span>}
                        <span className="text-[#a78bfa]/60">Max Rank: 2</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </details>

        <details className="border border-[#2a2f52] bg-black/20">
          <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff] flex items-center gap-2">
            <span>🔫</span> WEAPON TYPES & AMMO
          </summary>
          <div className="space-y-4 border-t border-[#2a2f52] px-4 py-4">
            <p className="text-[10px] leading-relaxed text-[#c6d2f2]/50">
              Each weapon has a TYPE that determines its behavior. Ranged weapons use AMMO (clip / reserve).
              Melee weapons have infinite ammo. Press RELOAD (R / RB) to refill clip from reserve and heal.
              Ammo crates in stages and enemy kills restore reserve. Dual Wield reduces reserve to 65%.
            </p>
            <div className="space-y-2 text-[9px] leading-relaxed">
              {[
                ["MELEE (Blade, Lance, Starfang, Sunhammer, Duskblade)", "Close range, infinite swings, builds combo fast. No reload needed."],
                ["BEAM (Buster, Stormfork, Astral Core)", "Fast piercing lasers. High fire rate, medium clip. Pierce through enemies."],
                ["PROJECTILE (Rail, Thornbow, Sunlance)", "Discrete shots with travel time. High damage, slower fire rate. Rail breaks armor."],
                ["EXPLOSIVE (Plasma, Frostbell)", "Area detonation on impact. Splash damage hits groups. Frostbell freezes enemies."],
                ["GUIDED (Seeker)", "Homing missiles that track nearest target. Fire and forget."],
                ["BOOMERANG (Cyclone)", "Returns to player after max range. Catching it refunds 1 ammo."],
              ].map(([type, desc]) => (
                <div key={type} className="flex gap-2">
                  <span className="pa-pixel text-[6px] text-[#4be3ff]/70 shrink-0 w-24">{type.split(" ")[0]}</span>
                  <span className="text-[#c6d2f2]/50">{desc}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 p-3 border border-[#2a2f52] bg-black/30 text-[9px] leading-relaxed text-[#c6d2f2]/60">
              <p className="pa-pixel text-[#ffd166] mb-1">AMMO MECHANICS</p>
              <p>• Clip = shots before reload. Reserve = total ammo for the stage.</p>
              <p>• Reload (R/RB) moves reserve→clip and heals 100% HP (once per stage).</p>
              <p>• Shard Magnet ability: Reload trades 25% current clip for 25% HP heal.</p>
              <p>• Ammo crates restore 50% of max reserve. Enemy kills refund 2 shots.</p>
              <p>• Cyclone catches refund 1 ammo. Dual Wield: 65% reserve, 1.5× fire rate.</p>
              <p>• Infinite Ammo cheat (code: AMMO) disables ammo consumption entirely.</p>
            </div>
          </div>
        </details>

        <details className="border border-[#2a2f52] bg-black/20">
          <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff] flex items-center gap-2">
            <span>⭐</span> COLLECTIBLES & STAGE OBJECTS
          </summary>
          <div className="space-y-4 border-t border-[#2a2f52] px-4 py-4">
            <ul className="space-y-2 text-[10px] leading-relaxed text-[#c6d2f2]/50">
              <li><span className="text-[#ffd166]">Stars:</span> 5 per stage. No-death clear earns 6th star.</li>
              <li><span className="text-[#ffd166]">Coins:</span> Grab every coin in challenge stages 1, 3, 5 for secret weapon.</li>
              <li><span className="text-[#4be3ff]">Ammo Crates:</span> Refill reserves. Enemy kills also restore ammo.</li>
              <li>
                <span className="text-[#7af6c8]">Fruit Power-ups:</span> Random pickup, 8 types:
                <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-[9px]">
                  {[
                    ["HEALTH", "Restores HP"],
                    ["ENERGY", "Restores energy"],
                    ["AMMO", "Refills weapon"],
                    ["SHIELD", "Temporary barrier"],
                    ["SPEED", "Movement boost"],
                    ["DAMAGE", "Damage boost"],
                    ["SCORE", "Bonus points"],
                    ["LIFE", "Extra life"],
                  ].map(([name, desc]) => (
                    <p key={name} className="flex items-center gap-1.5"><span className="text-[#e8eefc]/80">{name}:</span> {desc}</p>
                  ))}
                </div>
              </li>
              <li><span className="text-white">Checkpoints:</span> Save respawn. Reach exit to clear; defeat boss first if door sealed.</li>
            </ul>
          </div>
        </details>

        <details className="border border-[#2a2f52] bg-black/20">
          <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff] flex items-center gap-2">
            <span>👾</span> ENEMY TYPES
          </summary>
          <div className="space-y-3 border-t border-[#2a2f52] px-4 py-4">
            <div className="space-y-2">
              {[
                ["RUSHER", "Fast melee, charges player", "#ff5a6e"],
                ["SHIELDED", "Cycles shield on/off", "#4be3ff"],
                ["FLYER", "Floats, aerial patrol", "#a78bfa"],
                ["TANK", "High HP, double damage", "#ff8a3d"],
                ["RANGED", "Fires projectiles", "#ffd166"],
                ["SUPPORT", "Heals nearby allies", "#7af6c8"],
                ["EXPLOSIVE", "Charges, explodes on death", "#ff3d8b"],
                ["SUMMONER", "Spawns minions", "#c084fc"],
              ].map(([name, desc, color]) => (
                <div key={name} className="flex gap-2 text-[10px] leading-relaxed">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 border border-white/30" style={{ backgroundColor: color }} />
                  <p className="text-[#c6d2f2]/50"><span className="text-white">{name}:</span> {desc}</p>
                </div>
              ))}
            </div>
          </div>
        </details>

        <details className="border border-[#2a2f52] bg-black/20">
          <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff] flex items-center gap-2">
            <span>🏆</span> MODE RULES
          </summary>
          <div className="space-y-4 border-t border-[#2a2f52] px-4 py-4">
            <div className="space-y-3 text-[10px] leading-relaxed">
              {[
                ["MAIN MODE", "10 story stages + 15 postgame. 3 lives/stage. Difficulty selectable."],
                ["ARCADE CLASSIC", "10 stages, escalating difficulty. Earn emblem on clear."],
                ["ARCADE ENDLESS", "Procedural infinite stages. Scaling HP/damage. Retry gems."],
                ["ARCADE BOSS RUSH", "Back-to-back bosses. Limited healing. Requires Void Core emblem."],
                ["ARCADE GAUNTLET", "12 stages, 40% elite chance. Requires SS rank all campaign."],
                ["ARCADE DAILY", "Same seed daily. One scored attempt. Practice unlimited."],
                ["CHALLENGE MODE", "24 custom trials. Unique modifiers. Emblems per trial."],
                ["TIME TRIAL", "Speedrun mode. Death adds time penalty. Ghost replay."],
                ["TRAINING", "Infinite resources. Enemy spawner. Frame data. Boss practice."],
                ["WEEKLY CHALLENGE", "5 stages, rotating modifiers. Global leaderboard weekly."],
                ["MUTATOR RUNS", "Custom modifiers. Stack for score multiplier. Share seeds."],
              ].map(([mode, desc]) => (
                <div key={mode} className="flex gap-3">
                  <span className="pa-pixel text-[7px] text-[#4be3ff] shrink-0 w-28">{mode}</span>
                  <span className="text-[#c6d2f2]/70">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </details>

        <details className="border border-[#2a2f52] bg-black/20">
          <summary className="pa-pixel cursor-pointer px-4 py-3 text-[8px] text-[#4be3ff] flex items-center gap-2">
            <span>♿</span> ACCESSIBILITY
          </summary>
          <div className="space-y-3 border-t border-[#2a2f52] px-4 py-4 text-[10px] leading-relaxed text-[#c6d2f2]/50">
            <p>Settings &gt; Accessibility: Reduced Motion, Reduced Flash, Colorblind modes (Protanopia/Deuteranopia/Tritanopia), Text Size (4 levels), Hold-for-Dash/Parry, Game Speed slider, Aim Assist, Longer Parry Window.</p>
            <p>Assist Options apply across all modes. Runs with assists/cheats are tagged "Assist"/"Unranked" — rewards still granted where appropriate, but never count for leaderboards or rank-up.</p>
          </div>
        </details>
      </div>
    </PanelFrame>
  );
}

/**
 * CREDITS PANEL — Development team and special thanks
 */
export function CreditsPanel({ save, onBack }) {
  return (
    <PanelFrame tag="CREDITS" title="Credits" onBack={onBack}>
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1 text-center">
        <div className="pa-panel p-6">
          <p className="pa-pixel text-[8px] text-[#4be3ff]/70">PROJECT: RESONANCE</p>
          <h2 className="pa-pixel mt-3 text-[18px] text-white">ECLIPSE CONSOLE</h2>
          <p className="mt-3 text-sm text-[#c6d2f2]/60">
            A 2D action platformer at the edge of the void.
          </p>
        </div>

        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#ffd166] mb-3">DEVELOPMENT</p>
          <div className="space-y-2 text-[11px]">
            <p><span className="text-white">Lead Developer:</span> <span className="text-[#4be3ff]">Tobiloba Obisesan</span></p>
            <p><span className="text-white">Architecture:</span> <span className="text-[#4be3ff]">React + Vite + Canvas + AI</span></p>
            <p><span className="text-white">Game Design:</span> <span className="text-[#4be3ff]">Iterative phase-based overhaul</span></p>
            <p><span className="text-white">Balance Data:</span> <span className="text-[#4be3ff]">Centralized in /data/balance.js</span></p>
          </div>
        </div>

        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#7af6c8] mb-3">SPECIAL THANKS</p>
          <div className="space-y-1 text-[10px] text-[#c6d2f2]/70">
            <p>Playtesters who endured the difficulty spikes</p>
            <p>The platformer community for movement inspiration</p>
            <p>Open source libraries: lucide-react, rolldown, react-router-dom</p>
            <p>Netlify for hosting the live build</p>
          </div>
        </div>

        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#a78bfa] mb-3">TECHNOLOGY STACK</p>
          <div className="flex flex-wrap justify-center gap-2 text-[9px] text-[#c6d2f2]/60">
            {["React 18", "Vite 5", "Rolldown", "Canvas API", "Web Audio API", "localStorage", "CSS Grid/Flex", "ESM"].map((t) => (
              <span key={t} className="pa-panel px-3 py-1">{t}</span>
            ))}
          </div>
        </div>

        <div className="pa-panel p-4">
          <p className="pa-pixel text-[7px] text-[#ff3d8b] mb-3">LEGAL</p>
          <p className="text-[9px] text-[#c6d2f2]/50">
            Project: Resonance — Eclipse Console is a fan project.
            All original assets and code are proprietary.
            Not affiliated with any commercial entity.
          </p>
        </div>

        <p className="pa-pixel text-[6px] text-[#c6d2f2]/30">
          Version 1.0.0 · Build {new Date().toISOString().split("T")[0]}
        </p>
      </div>
    </PanelFrame>
  );
}

/**
 * SECRET HINTS PANEL — Shows hints for all secret weapons and abilities
 * Unlocked by entering the CPD cheat code
 */
export function SecretHintsPanel({ save, onBack }) {
  const [activeTab, setActiveTab] = useState("abilities"); // "abilities" | "weapons"
  const tabs = [
    { id: "abilities", label: "SECRET ABILITIES" },
    { id: "weapons", label: "SECRET WEAPONS" },
  ];

  // Get all secret abilities (the 5 from postgame stages 11-15)
  const secretAbilityIds = Object.values(SECRET_ABILITIES);
  const secretAbilities = secretAbilityIds.map((id) => ({
    id,
    ...ABILITIES[id],
    unlocked: Number(save?.abilities?.[id]) > 0,
  }));

  // Get all secret weapons (the 8 from secret stages 19-26)
  const secretWeaponIds = SECRET_WEAPONS;
  const secretWeapons = secretWeaponIds.map((id) => {
    const weapon = WEAPON_TYPES[id];
    return {
      id,
      ...weapon,
      unlocked: save?.unlockedWeapons?.includes(id) || false,
    };
  });

  const renderTabContent = () => {
    if (activeTab === "abilities") {
      return (
        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
          {secretAbilities.map((ability) => (
            <div
              key={ability.id}
              className={`border p-3 ${ability.unlocked ? "border-[#7af6c8]/40 bg-[#7af6c8]/[0.05]" : "border-[#2a2f52] bg-black/20"}`}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center border border-[#4be3ff]/40 bg-black/40 text-center pa-pixel text-[8px] text-[#4be3ff]">
                  {ability.glyph}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="pa-pixel text-[9px] text-white">{ability.name}</p>
                    {ability.unlocked && <span className="pa-pixel text-[6px] text-[#7af6c8] bg-[#7af6c8]/10 px-1.5 py-0.5">FOUND</span>}
                    {!ability.unlocked && <span className="pa-pixel text-[6px] text-[#ff3d8b] bg-[#ff3d8b]/10 px-1.5 py-0.5">HIDDEN</span>}
                  </div>
                  <p className="mt-1 text-[9px] leading-snug text-[#c6d2f2]/60">{ability.blurb}</p>
                  <p className="mt-1 pa-pixel text-[7px] text-[#ffd166]/80">
                    Unlock: Clear Postgame Stage {Object.entries(SECRET_ABILITIES).find(([k, v]) => v === ability.id)?.[0] || "?"} (Stage 11-15)
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
        {secretWeapons.map((weapon) => (
          <div
            key={weapon.id}
            className={`border p-3 ${weapon.unlocked ? "border-[#7af6c8]/40 bg-[#7af6c8]/[0.05]" : "border-[#2a2f52] bg-black/20"}`}
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center border" style={{ borderColor: weapon.color, backgroundColor: `${weapon.color}12` }}>
                <WeaponSprite sprite={weapon.sprite} size={32} label={`${weapon.name} weapon`} type={weapon.type} color={weapon.color} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="pa-pixel text-[9px] text-white">{weapon.name}</p>
                  {weapon.unlocked && <span className="pa-pixel text-[6px] text-[#7af6c8] bg-[#7af6c8]/10 px-1.5 py-0.5">FOUND</span>}
                  {!weapon.unlocked && <span className="pa-pixel text-[6px] text-[#ff3d8b] bg-[#ff3d8b]/10 px-1.5 py-0.5">HIDDEN</span>}
                </div>
                <p className="mt-1 text-[9px] leading-snug text-[#c6d2f2]/60">{weapon.description}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-[7px]">
                  <span className="pa-pixel text-[#4be3ff]/70">Type: {weapon.type.toUpperCase()}</span>
                  <span className="text-[#ffd166]/70">DMG: {weapon.damage}</span>
                  <span className="text-[#4be3ff]/70">Range: {weapon.range}</span>
                  <span className="text-[#a78bfa]/70">Rate: {weapon.fireRate?.toFixed(2) || "—"} Hz</span>
                </div>
                <p className="mt-1 pa-pixel text-[7px] text-[#ffd166]/80">
                  Unlock: Clear New World Stage {Object.entries(SECRET_WEAPON_REWARDS).find(([k, v]) => v === weapon.id)?.[0] || "?"}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <PanelFrame tag="SECRET HINTS" title="Secret Hints" onBack={onBack}>
      <div className="space-y-4">
        {/* Tab bar */}
        <div className="flex gap-1 border-b border-[#2a2f52] pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pa-pixel flex-1 py-2 px-3 text-[8px] transition-colors min-h-[44px] ${
                activeTab === tab.id
                  ? "border-b-2 border-[#4be3ff] text-white"
                  : "text-[#c6d2f2]/50 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {renderTabContent()}
      </div>
    </PanelFrame>
  );
}

/**
 * MAIN MODE PANEL — New Game, Continue, Load Game (multi-slot)
 */
export function MainModePanel({ items, onSelect, onBack }) {
  return (
    <PanelFrame tag="MAIN CAMPAIGN" title="Main Mode" onBack={onBack}>
      <div className="space-y-2">
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled}
            onClick={() => onSelect(item.id)}
            className={`group relative flex w-full items-center gap-3 px-3 py-3 text-left transition-all duration-150 ${
              item.disabled
                ? "cursor-not-allowed opacity-35"
                : "hover:bg-white/[0.03] border border-[#2a2f52]"
            }`}
          >
            <span className="pa-pixel text-[8px] text-[#ff3d8b]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className={`pa-pixel flex-1 text-[11px] ${
              item.disabled ? "text-[#c6d2f2]/30" : "text-white"
            }`}>
              {item.label}
            </span>
            {item.meta ? (
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6d2f2]/40">
                {item.meta}
              </span>
            ) : null}
            {item.disabled ? <Lock className="h-3 w-3 text-[#c6d2f2]/25" /> : <ChevronRight
              className="h-4 w-4 text-[#4be3ff] opacity-0 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-1 transition-all"
            />}
          </button>
        ))}
      </div>
    </PanelFrame>
  );
}

/**
 * EXTRAS PANEL — 11 tabs: Extra Game Modes, Shop, Loadout, Customization, Player Profile, Leaderboards, Achievements, Codex, Cheat Codes, Manual, Credits
 */
export function ExtrasPanel({ items, onSelect, onBack }) {
  return (
    <PanelFrame tag="EXTRAS MENU" title="Extras" onBack={onBack}>
      <div className="space-y-2">
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled}
            onClick={() => onSelect(item.id)}
            className={`group relative flex w-full items-center gap-3 px-3 py-3 text-left transition-all duration-150 ${
              item.disabled
                ? "cursor-not-allowed opacity-35"
                : "hover:bg-white/[0.03] border border-[#2a2f52]"
            }`}
          >
            <span className="pa-pixel text-[8px] text-[#ff3d8b]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className={`pa-pixel flex-1 text-[11px] ${
              item.disabled ? "text-[#c6d2f2]/30" : "text-white"
            }`}>
              {item.label}
            </span>
            {item.meta ? (
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c6d2f2]/40">
                {item.meta}
              </span>
            ) : null}
            {item.disabled ? <Lock className="h-3 w-3 text-[#c6d2f2]/25" /> : <ChevronRight
              className="h-4 w-4 text-[#4be3ff] opacity-0 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-1 transition-all"
            />}
          </button>
        ))}
      </div>
    </PanelFrame>
  );
}

/**
 * EXTRA MODES GRID — displays extra game modes from mode registry
 */
export function ExtraModesGrid({ modes, onSelect, onBack }) {
  return (
    <PanelFrame tag="EXTRA GAME MODES" title="Extra Modes" onBack={onBack}>
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
        {modes.map((mode, i) => (
          <button
            key={mode.id}
            type="button"
            disabled={mode.disabled}
            onClick={() => onSelect(mode.id)}
            className={`group relative flex w-full items-start gap-4 px-3 py-4 text-left transition-all duration-150 ${
              mode.disabled
                ? "cursor-not-allowed opacity-35"
                : "hover:bg-white/[0.03] border border-[#2a2f52]"
            }`}
          >
            <div className="flex items-center justify-center h-10 w-10 shrink-0 rounded-lg border border-[#2a2f52] bg-[#0a0d1c]">
              {mode.icon ? <mode.icon className="h-5 w-5 text-[#4be3ff]" /> : <span className="pa-pixel text-[7px] text-[#4be3ff]">{String(i + 1).padStart(2, "0")}</span>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="pa-pixel text-[11px] text-white">{mode.label}</span>
                {mode.isNew && <span className="pa-pixel text-[6px] bg-[#ffd166] text-[#05060d] px-1.5 py-0.5">NEW</span>}
              </div>
              <p className="mt-1 text-[10px] leading-snug text-[#c6d2f2]/50 line-clamp-2">{mode.description}</p>
              <div className="mt-2 flex items-center gap-3">
                {mode.meta ? <span className="pa-pixel text-[7px] text-[#ffd166]">{mode.meta}</span> : null}
                <span className="pa-pixel text-[7px] text-[#c6d2f2]/30">SELECT</span>
              </div>
            </div>
            {mode.disabled ? <Lock className="h-4 w-4 text-[#c6d2f2]/25" /> : <ChevronRight className="h-4 w-4 text-[#4be3ff]" />}
          </button>
        ))}
        {modes.length === 0 && (
          <div className="text-center py-8">
            <p className="pa-pixel text-[10px] text-[#c6d2f2]/40">NO EXTRA MODES AVAILABLE</p>
          </div>
        )}
      </div>
    </PanelFrame>
  );
}

/**
 * EXIT CONFIRM PANEL — confirms exit to desktop
 */
export function ExitConfirmPanel({ onConfirm, onBack }) {
  return (
    <PanelFrame tag="CONFIRM" title="Exit Game" onBack={onBack}>
      <p className="text-sm leading-relaxed tracking-wide text-[#c6d2f2]/65">
        Return to the desktop? Your progress will be saved automatically.
      </p>
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={() => onConfirm(true)}
          className="pa-pixel flex-1 bg-[#ff3d8b] px-4 py-3 text-[9px] text-[#05060d] transition-transform hover:scale-[1.01]"
        >
          YES, QUIT
        </button>
        <button
          type="button"
          onClick={() => onConfirm(false)}
          className="pa-pixel border border-[#2a2f52] px-4 py-3 text-[9px] text-[#c6d2f2]/70 transition-colors hover:border-[#4be3ff] hover:text-white"
        >
          CANCEL
        </button>
      </div>
    </PanelFrame>
  );
}









