/**
 * TITLE SCREEN — main menu with 6 buttons: Main, Arcade, Challenge, Extras, Settings, Exit.
 * Data-driven from /data/menu.js. Panels for Main Mode, Extras, Save Slots, Settings, Emblems, Exit.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpDown, CircleDot, Keyboard } from "lucide-react";
import { PixelBackdrop } from "@/components/game/GameUI";
import {
  ConfirmPanel,
  EmblemViewer,
  ExitOverlay,
  MainModePanel,
  ExtrasPanel,
  ExtraModesGrid,
  ExitConfirmPanel,
  MenuList,
  SaveSlotsPanel,
  SettingsPanel,
  TitleLogo,
  ProfilePanel,
  LeaderboardsPanel,
  AchievementsPanel,
  CodexPanel,
  CheatsPanel,
  ManualPanel,
  CreditsPanel,
  SecretHintsPanel,
} from "@/components/title/TitlePanels";
import {
  CHARACTERS,
  DEFAULT_CONTROLS,
  SAVE_SLOT_COUNT,
  clearSave,
  getActiveSaveSlot,
  isLevelSelectUnlocked,
  keyLabel,
  listSaveSlots,
  loadSave,
  setActiveSaveSlot as activateSaveSlot,
  setSfxVolume,
  sfx,
  totalStars,
  visibleStoryMaxStars,
  writeSave,
} from "@/game/core";
import { TITLE_MENU, MAIN_MODE_PANEL, EXTRAS_TABS, getUnlockedMenu, isSecretHintsUnlocked, setSecretHintsUnlocked } from "@/data/menu";
import { getUnlockedExtraModes as getExtraModes } from "@/data/modes";
import { CHALLENGES } from "@/game/challenges";

const buildKeyHints = (controls) => {
  const keys = { ...DEFAULT_CONTROLS, ...(controls || {}) };
  return [
    ["MOVE", `${keyLabel(keys.left)} ${keyLabel(keys.right)}`],
    ["JUMP", keyLabel(keys.jump)],
    ["FIRE", keyLabel(keys.fire)],
    ["DASH", keyLabel(keys.dash)],
  ];
};

export default function Title() {
  const navigate = useNavigate();
  const [save, setSave] = useState(() => loadSave());
  const [activeSlot, setActiveSlot] = useState(() => getActiveSaveSlot());
  const [slots, setSlots] = useState(() => listSaveSlots());
  const [index, setIndex] = useState(0);
  const [panel, setPanel] = useState(null); // null | "main" | "extras" | "load" | "new" | "settings" | "emblems" | "extraModes" | "confirm" | "exitConfirm" | "profile" | "leaderboards" | "achievements" | "codex" | "cheats" | "manual" | "credits"
  const [pendingSlot, setPendingSlot] = useState(null);
  const [notice, setNotice] = useState("");
  const [exited, setExited] = useState(false);
  const keyHints = buildKeyHints(save?.settings?.controls);
  const levelSelectUnlocked = isLevelSelectUnlocked(save);

  const getWeekNumber = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now - start;
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    return Math.ceil((now.getDay() + 1 + diff / oneWeek) / 7);
  };

  useEffect(() => {
    setSfxVolume((save?.settings?.sfx ?? 0.7) * (save?.settings?.master ?? 1));
    document.documentElement.classList.toggle("pa-high-contrast", Boolean(save?.settings?.highContrast));
  }, [save]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  // Build main menu items from data file
  const mainMenuItems = useMemo(
    () => getUnlockedMenu(TITLE_MENU, save).map((item, i) => ({
      ...item,
      // Add meta text for each button
      meta: getMetaText(item.id, save),
    })),
    [save, slots, levelSelectUnlocked]
  );

  // Build Main Mode panel items
  const mainModeItems = useMemo(
    () => getUnlockedMenu(MAIN_MODE_PANEL, save).map((item) => ({
      ...item,
      meta: getMainModeMeta(item.id, save),
    })),
    [save, slots]
  );

  // Build Extras panel items
  const extrasItems = useMemo(
    () => getUnlockedMenu(EXTRAS_TABS, save).map((item) => ({
      ...item,
      meta: getExtrasMeta(item.id, save),
    })),
    [save]
  );

  // Build Extra Modes grid items
  const extraModeItems = useMemo(
    () =>
      getExtraModes(save).map((mode) => {
        const rank = mode.unlocked ? mode.rank(save) : null;
        const bestScore = mode.unlocked ? mode.bestScore(save) : null;
        return {
          id: mode.id,
          label: mode.name,
          meta: mode.unlocked ? (rank ? `RANK ${rank}` : bestScore ? `BEST ${bestScore}` : "") : "LOCKED",
          disabled: !mode.unlocked,
          icon: mode.icon,
          description: mode.description,
          route: mode.route,
          isNew: mode.isNew,
        };
      }),
    [save]
  );

  // Get meta text for main menu buttons
  function getMetaText(id, save) {
    switch (id) {
      case "main":
        return save ? `STAGE ${save.highestStage} / 10` : "NEW SAVE";
      case "arcade":
        return save?.arcadeEmblem ? "5 MODES" : "NEEDS SAVE";
      case "challenge":
        return levelSelectUnlocked ? `${CHALLENGES.length} TRIALS` : "LOCKED";
      case "extras":
        return save ? `${EXTRAS_TABS.length} CATEGORIES` : "NEEDS SAVE";
      case "settings":
        return "SYSTEM CONFIG";
      case "exit":
        return "QUIT GAME";
      default:
        return "";
    }
  }

  // Get meta text for Main Mode panel
  function getMainModeMeta(id, save) {
    switch (id) {
      case "newGame":
        return `${slots.filter((s) => !s.save).length} EMPTY`;
      case "continueGame":
        return save ? `SLOT ${String(activeSlot).padStart(2, "0")}` : "NO SAVE";
      case "loadGame":
        return `${slots.filter((s) => s.save).length}/${SAVE_SLOT_COUNT} USED`;
      default:
        return "";
    }
  }

  // Get meta text for Extras panel
  function getExtrasMeta(id, save) {
    switch (id) {
      case "extraModes":
        const modes = getExtraModes(save);
        return `${modes.filter((m) => m.unlocked).length}/${modes.length} UNLOCKED`;
      case "shop":
        return `${save?.orbs || 0} ORBS`;
      case "loadout":
        return save ? `${save.primary?.toUpperCase()} / ${save.secondary?.toUpperCase()}` : "NEEDS SAVE";
      case "customization":
        return save ? `${Object.keys(save.unlockedFrames || {}).length || 1} FRAMES` : "NEEDS SAVE";
      case "profile":
        return save ? "VIEW STATS" : "NEEDS SAVE";
      case "leaderboards":
        return "PER-MODE RECORDS";
      case "achievements":
        const emblems = save?.challengeEmblems?.length || 0;
        return `${emblems}/12 EMBLEMS`;
      case "codex":
        return "ENEMIES, BOSSES, WEAPONS";
      case "cheats":
        return save?.cheatFlags?.length ? `${save.cheatFlags.length} ACTIVE` : "NONE";
      case "manual":
        return "CONTROLS & RULES";
      case "credits":
        return "TEAM & THANKS";
      default:
        return "";
    }
  }

  const openSlots = (mode) => {
    setSlots(listSaveSlots());
    setPanel(mode);
  };

  const select = (id) => {
    sfx("select");
    // Main menu actions
    if (id === "main") {
      setPanel("main");
      return;
    }
    if (id === "arcade") {
      if (!save) setNotice("START A SAVE BEFORE ENTERING ARCADE MODE");
      else navigate("/arcade");
      return;
    }
    if (id === "challenge") {
      if (!levelSelectUnlocked) {
        setNotice("LOCKED — BEAT ALL 10 MAIN STAGES");
        return;
      }
      navigate("/level-select-map");
      return;
    }
    if (id === "extras") {
      if (!save) setNotice("START A SAVE TO ACCESS EXTRAS");
      else setPanel("extras");
      return;
    }
    if (id === "settings") {
      setPanel("settings");
      return;
    }
    if (id === "exit") {
      setPanel("exitConfirm");
      return;
    }
    // Main Mode panel actions
    if (id === "newGame") {
      openSlots("new");
      return;
    }
    if (id === "continueGame") {
      if (save) navigate("/world");
      else setNotice("NO SAVE DATA — START A NEW GAME");
      return;
    }
    if (id === "loadGame") {
      openSlots("load");
      return;
    }
    // Extras panel actions
    if (id === "extraModes") {
      setPanel("extraModes");
      return;
    }
    if (id === "shop") {
      navigate("/shop");
      return;
    }
    if (id === "loadout" || id === "customization") {
      navigate("/customize");
      return;
    }
    if (id === "profile") {
      setPanel("profile");
      return;
    }
    if (id === "leaderboards") {
      setPanel("leaderboards");
      return;
    }
    if (id === "achievements") {
      setPanel("achievements");
      return;
    }
    if (id === "codex") {
      setPanel("codex");
      return;
    }
    if (id === "cheats") {
      setPanel("cheats");
      return;
    }
    if (id === "manual") {
      setPanel("manual");
      return;
    }
    if (id === "credits") {
      setPanel("credits");
      return;
    }
    // Extra Modes grid - handled by ExtraModesGrid component via onSelect
  };

  useEffect(() => {
    const onKey = (event) => {
      if (panel) {
        if (event.key === "Escape") {
          sfx("back");
          // Navigate back through panel hierarchy
          if (panel === "main" || panel === "extras" || panel === "extraModes" || panel === "settings" || panel === "emblems" || panel === "profile" || panel === "leaderboards" || panel === "achievements" || panel === "codex" || panel === "cheats" || panel === "manual" || panel === "credits" || panel === "exitConfirm") {
            setPanel(null);
          } else if (panel === "load" || panel === "new") {
            setPanel("main");
          } else if (panel === "confirm") {
            setPendingSlot(null);
            openSlots("new");
          }
        }
        return;
      }
      if (["ArrowUp", "ArrowDown", "w", "W", "s", "S", "Enter", " "].includes(event.key)) {
        event.preventDefault();
      }
      if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
        sfx("move");
        setIndex((i) => (i - 1 + mainMenuItems.length) % mainMenuItems.length);
      } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
        sfx("move");
        setIndex((i) => (i + 1) % mainMenuItems.length);
      } else if (event.key === "Enter" || event.key === " ") {
        const item = mainMenuItems[index];
        if (item && !item.disabled) select(item.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, index, mainMenuItems]);

  const updateSettings = (patch) => {
    if (patch.cheatCode) {
      const code = patch.cheatCode;
      if (code === "CPD") {
        // Secret Hints unlock - permanent, global, doesn't disable records
        const alreadyUnlocked = isSecretHintsUnlocked();
        setSecretHintsUnlocked(true);
        const next = writeSave({ cheatCode: code }); // Still track in save for UI
        setSave(next);
        setSlots(listSaveSlots());
        // Show feedback via a notice - we'll need to trigger a re-render
        // The panel will show the feedback based on the global state
        return;
      }
      const next = writeSave({ cheatCode: code });
      setSave(next);
      setSlots(listSaveSlots());
      return;
    }
    const next = writeSave({ settings: { ...(save?.settings || {}), ...patch } });
    setSave(next);
    document.documentElement.classList.toggle("pa-high-contrast", Boolean(next.settings?.highContrast));
    setSlots(listSaveSlots());
  };

  const chooseSlot = (slot, slotSave) => {
    if (panel === "new" && slotSave) {
      setPendingSlot(slot);
      setPanel("confirm");
      return;
    }
    activateSaveSlot(slot);
    setActiveSlot(slot);
    setSave(slotSave);
    navigate(slotSave ? "/world" : "/customize?new=1");
  };

  const startFreshInPendingSlot = () => {
    if (pendingSlot == null) return;
    activateSaveSlot(pendingSlot);
    setActiveSlot(pendingSlot);
    setPendingSlot(null);
    navigate("/customize?new=1");
  };

  const eraseSave = (slot) => {
    clearSave(slot);
    setSlots(listSaveSlots());
    if (slot === activeSlot) setSave(null);
  };

  const handleExitConfirm = (confirmed) => {
    if (confirmed) {
      // Save current state
      if (save) writeSave(save);
      // Stop audio
      try { window.__PA__?.stop?.(); } catch {}
      // Show exit overlay
      setExited(true);
    } else {
      setPanel(null);
    }
  };

  if (exited) return <ExitOverlay onReturn={() => setExited(false)} />;

  return (
    <div className="pa-root relative min-h-screen overflow-hidden">
      <PixelBackdrop theme={save?.settings?.backgrounds?.menu} />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/[0.06] pb-2 lg:pb-3">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center border border-[#4be3ff]/50 bg-[#4be3ff]/10">
              <span className="pa-pixel text-[10px] text-[#4be3ff]">PX</span>
            </span>
            <span className="pa-pixel text-[8px] text-[#c6d2f2]/65">RESONANCE // SIGNAL CONSOLE</span>
          </div>
          <div className="flex items-center gap-2">
            <CircleDot className={`h-3 w-3 ${save ? "text-[#4be3ff]" : "text-[#c6d2f2]/25"}`} />
            <span className="pa-pixel text-[8px] text-[#c6d2f2]/50">{save ? "SAVE ONLINE" : "NO SAVE"}</span>
          </div>
        </header>

        <main className="grid flex-1 items-center gap-4 lg:gap-6 lg:py-3 lg:grid-cols-[1.05fr_0.95fr]">
          <section>
            <TitleLogo />
            {save?.arcadeEmblem ? <div className="pa-fade-up mt-3 inline-flex items-center gap-2 border border-[#ffd166]/40 bg-[#ffd166]/10 px-3 py-2"><span className="pa-pixel text-[7px] tracking-widest text-[#ffd166]">ARCADE GAUNTLET EMBLEM</span></div> : null}
            {save?.voidEmblem ? <div className="pa-fade-up mt-3 inline-flex items-center gap-2 border border-[#a855f7]/50 bg-[#2e1065]/40 px-3 py-2"><span className="pa-pixel text-[7px] tracking-widest text-[#d8b4fe]">VOID EMBLEM · VOID GAUGE UNLOCKED</span></div> : null}
            {save ? (
              <button
                type="button"
                aria-pressed={save.settings?.difficulty === "hard"}
                onClick={() => {
                  sfx("select");
                  updateSettings({ difficulty: save.settings?.difficulty === "hard" ? "normal" : "hard" });
                }}
                className={`pa-fade-up mt-3 flex min-h-11 w-full max-w-[420px] items-center justify-between border px-4 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c084fc] ${
                  save.settings?.difficulty === "hard"
                    ? "border-[#a855f7] bg-[#a855f7] text-white shadow-[0_0_24px_rgba(168,85,247,0.45)]"
                    : "border-[#a855f7]/60 bg-[#2e1065]/40 text-[#d8b4fe] hover:border-[#a855f7] hover:bg-[#2e1065]/70"
                }`}
              >
                <span className="pa-pixel text-[9px] tracking-widest">HARD · VOID MODE</span>
                <span className="pa-pixel text-[7px] tracking-widest opacity-80">
                  {save.settings?.difficulty === "hard" ? "ACTIVE — TAP TO TURN OFF" : "TAP TO ENABLE"}
                </span>
              </button>
            ) : null}
            <MenuList
              items={mainMenuItems}
              index={index}
              onFocus={(i) => { setIndex(i); sfx("move"); }}
              onSelect={select}
            />
            <div className="mt-3 h-4">
              {notice ? <p className="pa-pixel text-[8px] text-[#ffd166]">{notice}</p> : null}
            </div>
            <p className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#c6d2f2]/35">
              <ArrowUpDown className="h-3 w-3" /> Arrows to move · Enter or Space to select
            </p>
          </section>

          <section className="hidden justify-center lg:flex">
            <div className="pa-panel w-full max-w-[360px] p-6">
              <div className="flex items-center justify-between">
                <span className="pa-pixel text-[8px] text-[#4be3ff]/70">LAST SAVE</span>
                <span className="pa-pixel text-[8px] text-[#c6d2f2]/40">SLOT {String(activeSlot).padStart(2, "0")}</span>
              </div>
              <div className="relative mt-5 flex flex-col items-center border border-[#2a2f52] bg-[#070a18] py-6">
                <div className="absolute inset-0 opacity-30 pa-bg-tile" />
                <div
                  className={`pa-cameo relative ${
                    save?.character === 1
                      ? "pa-cameo--nf"
                      : save?.character === 2
                      ? "pa-cameo--pm"
                      : save?.character === 3
                      ? "pa-cameo--en"
                      : save?.character === 4
                      ? "pa-cameo--vx"
                      : ""
                  }`}
                />
                <div className="relative mt-2 h-2 w-24 bg-[#1b2140] shadow-[0_0_18px_rgba(75,227,255,0.35)]" />
              </div>
              <dl className="mt-5 space-y-2 text-[11px] uppercase tracking-[0.16em]">
                <div className="flex justify-between">
                  <dt className="text-[#c6d2f2]/40">Pilot</dt>
                  <dd className="text-white">{save ? CHARACTERS[save.character]?.name : "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#c6d2f2]/40">Stage reached</dt>
                  <dd className="text-white">{save ? `${save.highestStage} / 10` : "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#c6d2f2]/40">Resonance shards</dt>
                  <dd className="text-[#4be3ff]">{save ? `${totalStars(save)} / ${visibleStoryMaxStars(save)}` : "—"}</dd>
                </div>
              </dl>
              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#2a2f52] pt-4">
                {keyHints.map(([label, key]) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="pa-pixel border border-[#2a2f52] px-1.5 py-1 text-[7px] text-[#4be3ff]">{key}</span>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#c6d2f2]/45">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-2 lg:pt-3">
          <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#c6d2f2]/30">
            <Keyboard className="h-3 w-3" /> Keyboard navigation enabled
          </p>
          <p className="pa-pixel text-[7px] text-[#c6d2f2]/25">© PROJECT: RESONANCE</p>
        </footer>
      </div>

      {panel ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04050b]/80 px-5 backdrop-blur-sm">
          {/* Main Mode Panel */}
          {panel === "main" && (
            <MainModePanel
              items={mainModeItems}
              onSelect={select}
              onBack={() => setPanel(null)}
            />
          )}

          {/* Extras Panel */}
          {panel === "extras" && (
            <ExtrasPanel
              items={extrasItems}
              onSelect={select}
              onBack={() => setPanel(null)}
            />
          )}

          {/* Extra Modes Grid */}
          {panel === "extraModes" && (
            <ExtraModesGrid
              modes={extraModeItems}
              onSelect={(modeId) => {
                const mode = extraModeItems.find((m) => m.id === modeId);
                if (mode?.route) navigate(mode.route);
              }}
              onBack={() => setPanel("extras")}
            />
          )}

          {/* Save Slots Panel (Load/New Game) */}
          {(panel === "load" || panel === "new") && (
            <SaveSlotsPanel
              slots={slots}
              activeSlot={activeSlot}
              mode={panel}
              onSelect={chooseSlot}
              onErase={eraseSave}
              onBack={() => setPanel("main")}
            />
          )}

          {/* Settings Panel */}
          {panel === "settings" && (
            <SettingsPanel
              settings={save?.settings || {
                master: 1,
                music: 0.45,
                sfx: 0.7,
                shake: true,
                touchControls: true,
                touchControlMode: "joystick",
                mobileOrientation: "landscape",
                highContrast: false,
              }}
              onChange={updateSettings}
              onBack={() => setPanel(null)}
              secretHintsUnlocked={isSecretHintsUnlocked()}
            />
          )}

          {/* Emblem Viewer */}
          {panel === "emblems" && (
            <EmblemViewer
              save={save}
              onBack={() => setPanel("extras")}
            />
          )}

          {/* Confirm Overwrite Panel */}
          {panel === "confirm" && (
            <ConfirmPanel
              title={`Overwrite Slot ${String(pendingSlot || 1).padStart(2, "0")}?`}
              message="This replaces all progress in the selected slot. Other save slots will remain unchanged."
              confirmLabel="OVERWRITE SLOT"
              onConfirm={startFreshInPendingSlot}
              onBack={() => {
                setPendingSlot(null);
                openSlots("new");
              }}
            />
          )}

          {/* Exit Confirm Panel */}
          {panel === "exitConfirm" && (
            <ExitConfirmPanel
              onConfirm={handleExitConfirm}
              onBack={() => setPanel(null)}
            />
          )}

          {/* Extras sub-panels (replacing placeholders) */}
          {panel === "profile" && <ProfilePanel save={save} onBack={() => setPanel("extras")} />}
          {panel === "leaderboards" && <LeaderboardsPanel save={save} onBack={() => setPanel("extras")} />}
          {panel === "achievements" && <AchievementsPanel save={save} onBack={() => setPanel("extras")} />}
          {panel === "codex" && <CodexPanel save={save} onBack={() => setPanel("extras")} />}
          {panel === "cheats" && <CheatsPanel save={save} onChange={(patch) => {
            const next = writeSave({ settings: { ...(save?.settings || {}), ...patch } });
            setSave(next);
            setSlots(listSaveSlots());
          }} onBack={() => setPanel("extras")} />}
          {panel === "manual" && <ManualPanel save={save} onBack={() => setPanel("extras")} />}
          {panel === "credits" && <CreditsPanel save={save} onBack={() => setPanel("extras")} />}
          {panel === "secretHints" && <SecretHintsPanel save={save} onBack={() => setPanel("extras")} />}
        </div>
      ) : null}
    </div>
  );
}