import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Gem, Play, ShoppingBag, Zap } from "lucide-react";
import { PixelBackdrop } from "@/components/game/GameUI";
import {
  AbilitySelect,
  ARMOR_PALETTES,
  ArmorPieceSelect,
  ArmorSwatches,
  CharacterSelect,
  WeaponSelect,
  LoadoutTabs,
  LoadoutDetails,
} from "@/components/customize/CustomizePieces";
import {
  ABILITIES,
  ARMOR_PIECES,
  CHARACTERS,
  DUAL,
  MAX_HEALTH,
  WEAPON_ORDER,
  SECRET_WEAPONS,
  WEAPON_TYPES,
  clearSave,
  createDefaultSave,
  getArmorPiece,
  isArmorOwned,
  loadSave,
  normalizeAbilityLoadout,
  isWeaponOwned,
  sfx,
  writeSave,
} from "@/game/core";
import { CHALLENGES } from "@/game/challenges";

const TABS = [
  { id: "frame", label: "FRAME", icon: "character" },
  { id: "armor", label: "ARMOR", icon: "armor" },
  { id: "primary", label: "PRIMARY", icon: "primary" },
  { id: "secondary", label: "SECONDARY", icon: "secondary" },
  { id: "abilities", label: "ABILITIES", icon: "abilities" },
];

export default function Customize() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isNew = searchParams.get("new") === "1";
  const challengeId = Number(searchParams.get("challenge")) || 0;
  const challenge = CHALLENGES.find(c => c.id === challengeId) || null;
  
  // Build restriction sets from challenge
  const restrictedAbilities = new Set(challenge?.restrictedAbilities || []);
  const restrictedWeapons = new Set(challenge?.restrictedWeapons || []);
  const noAbilities = challenge?.noAbilities || false;
  
  const [initial] = useState(() => {
    const existing = isNew ? null : loadSave();
    return { save: existing || createDefaultSave(), existingSave: Boolean(existing) };
  });
  const save = initial.save;
  const isExistingSave = initial.existingSave;
  const initialCharacter = CHARACTERS[save.character] ? save.character : 0;

  const [character, setCharacter] = useState(initialCharacter);
  const [armor, setArmor] = useState(() => ({
    body: CHARACTERS[initialCharacter].body,
    accent: CHARACTERS[initialCharacter].accent,
    glow: CHARACTERS[initialCharacter].glow,
    ...(isNew ? {} : save.armor),
  }));
  const [palettePick, setPalettePick] = useState(0);
  const [equippedArmorId, setEquippedArmorId] = useState(() => {
    const id = isNew ? null : save.equippedArmorId;
    return id && isArmorOwned(save, id) ? id : null;
  });
  const [primary, setPrimary] = useState(WEAPON_TYPES[save.primary] ? save.primary : "buster");
  const [secondary, setSecondary] = useState(WEAPON_TYPES[save.secondary] ? save.secondary : "blade");
  const [abilityLoadout, setAbilityLoadout] = useState(() =>
    isNew
      ? [{ id: CHARACTERS[save.character || 0].startingAbility, rank: 1 }]
      : normalizeAbilityLoadout(save.abilityLoadout, save.abilities)
  );
  const [abilityCursor, setAbilityCursor] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [notice, setNotice] = useState("");

  const frame = CHARACTERS[character];
  const palettes = [
    { name: `${frame.name} Default`, body: frame.body, accent: frame.accent, glow: frame.glow },
    ...ARMOR_PALETTES.map((palette) => ({ ...palette, glow: palette.glow || "#fff6c9", locked: false })),
  ];
  const unlockedAbilities = { ...(save.abilities || {}) };
  if (!Number(unlockedAbilities[frame.startingAbility])) unlockedAbilities[frame.startingAbility] = 1;
  // Filter abilities based on challenge restrictions
  const availableAbilityIds = Object.keys(ABILITIES).filter((id) => 
    Number(unlockedAbilities[id]) > 0 && !noAbilities && !restrictedAbilities.has(id)
  );
  const abilityIds = availableAbilityIds;
  const dual = primary === secondary;
  const maxHealth = dual ? DUAL.health : MAX_HEALTH;
  const equippedArmorPiece = equippedArmorId ? getArmorPiece(equippedArmorId) : null;

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  const chooseCharacter = (index) => {
    if (isExistingSave) {
      setNotice("CHARACTER LOCKED ON THIS SAVE — START A NEW SAVE TO CHANGE FRAME");
      return;
    }
    setCharacter(index);
    setPalettePick(0);
    setEquippedArmorId(null);
    setAbilityCursor(0);
    setArmor({ body: CHARACTERS[index].body, accent: CHARACTERS[index].accent, glow: CHARACTERS[index].glow });
    if (isNew) {
      setAbilityLoadout((current) => {
        const alreadyUnlocked = current.filter((entry) => Number(save.abilities?.[entry.id]) > 0);
        return alreadyUnlocked.length
          ? alreadyUnlocked
          : [{ id: CHARACTERS[index].startingAbility, rank: 1 }];
      });
    }
  };

  const handleEquipArmor = (piece) => {
    if (!piece || !isArmorOwned(save, piece.id)) {
      setNotice("LOCKED ARMOR · BUY IT IN THE SHOP OR EARN IT IN GAME");
      return;
    }
    sfx("select");
    setEquippedArmorId(piece.id);
    setArmor({ body: piece.colors.body, accent: piece.colors.accent, glow: piece.colors.glow });
  };

  const handleUnequipArmor = () => {
    sfx("move");
    setEquippedArmorId(null);
    setPalettePick(0);
    setArmor({ body: frame.body, accent: frame.accent, glow: frame.glow });
  };

  const start = () => {
    if (leaving) return;
    sfx("select");
    setLeaving(true);
    const loadout = normalizeAbilityLoadout(abilityLoadout, unlockedAbilities);
    if (isExistingSave) {
      writeSave({ character, armor, primary, secondary, abilityLoadout: loadout, equippedArmorId });
      setTimeout(() => navigate("/world"), 1600);
      return;
    }
    clearSave();
    writeSave({ character, armor, primary, secondary, abilityLoadout: loadout, equippedArmorId });
    setTimeout(() => navigate("/stage/1"), 1000);
  };

  useEffect(() => {
    const pickPalette = (dir) => {
      const next = (palettePick + dir + palettes.length) % palettes.length;
      setPalettePick(next);
      setArmor({ body: palettes[next].body, accent: palettes[next].accent, glow: palettes[next].glow });
    };
    const pickWeapon = (current, setter, dir) => {
      const available = WEAPON_ORDER.filter((id) => isWeaponOwned(save, id) && !restrictedWeapons.has(id));
      const idx = available.indexOf(current);
      setter(available[(idx + dir + available.length) % available.length]);
    };
    const toggleAbility = (id) => {
      setAbilityLoadout((current) =>
        current.some((entry) => entry.id === id)
          ? current.filter((entry) => entry.id !== id)
          : [...current, { id, rank: 1 }]
      );
    };

    const cycle = (dir) => {
      if (TABS[activeTab].id === "frame") {
        if (isExistingSave) {
          setNotice("CHARACTER LOCKED ON THIS SAVE — START A NEW SAVE TO CHANGE FRAME");
          return;
        }
        chooseCharacter((character + dir + CHARACTERS.length) % CHARACTERS.length);
      } else if (TABS[activeTab].id === "armor") {
        const ownedPieces = ARMOR_PIECES.filter((piece) => isArmorOwned(save, piece.id));
        if (!ownedPieces.length) {
          pickPalette(dir);
        } else {
          const idx = ownedPieces.findIndex((piece) => piece.id === equippedArmorId);
          const nextIdx = idx < 0
            ? (dir > 0 ? 0 : ownedPieces.length - 1)
            : (idx + dir + ownedPieces.length) % ownedPieces.length;
          handleEquipArmor(ownedPieces[nextIdx]);
        }
      }
      else if (TABS[activeTab].id === "primary") pickWeapon(primary, setPrimary, dir);
      else if (TABS[activeTab].id === "secondary") pickWeapon(secondary, setSecondary, dir);
      else if (TABS[activeTab].id === "abilities" && abilityIds.length) {
        setAbilityCursor((abilityCursor + dir + abilityIds.length) % abilityIds.length);
      }
    };

    const onKey = (event) => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " ", "Tab"].includes(event.key)) return;
      if (
        (event.key === "Enter" || event.key === " ") &&
        event.target instanceof HTMLElement &&
        event.target.closest("button, input")
      ) return;
      event.preventDefault();
      if (event.key === "ArrowUp") {
        sfx("move");
        if (window.innerWidth >= 768) {
          // Desktop: cycle up within current panel
          cycle(-1);
        } else {
          // Mobile: switch to previous tab
          setActiveTab((t) => (t - 1 + TABS.length) % TABS.length);
        }
      } else if (event.key === "ArrowDown") {
        sfx("move");
        if (window.innerWidth >= 768) {
          cycle(1);
        } else {
          setActiveTab((t) => (t + 1) % TABS.length);
        }
      } else if (event.key === "ArrowLeft") {
        sfx("move");
        cycle(-1);
      } else if (event.key === "ArrowRight") {
        sfx("move");
        cycle(1);
      } else if (event.key === "Enter" || event.key === " ") {
        if (TABS[activeTab].id === "abilities" && abilityIds.length) {
          toggleAbility(abilityIds[abilityCursor % abilityIds.length]);
        }
      } else if (event.key === "Tab") {
        sfx("move");
        if (event.shiftKey) {
          setActiveTab((t) => (t - 1 + TABS.length) % TABS.length);
        } else {
          setActiveTab((t) => (t + 1) % TABS.length);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTab, abilityCursor, palettePick, primary, secondary, equippedArmorId]);

  const handleCharacter = (index) => {
    sfx("move");
    chooseCharacter(index);
  };

  const handlePalette = (index, palette) => {
    sfx("move");
    setEquippedArmorId(null);
    setPalettePick(index);
    setArmor({ body: palette.body, accent: palette.accent, glow: palette.glow });
  };

  const handleWeapon = (id, setter) => {
    sfx("move");
    if (!isWeaponOwned(save, id)) {
      setNotice("LOCKED WEAPON · BUY IT IN THE SHOP");
      return;
    }
    setter(id);
  };

  const handleAbilityRank = (id, rank) => {
    setAbilityLoadout((current) => [
      ...current.filter((entry) => entry.id !== id),
      { id, rank },
    ]);
  };

  const handleAbilityToggle = (id) => {
    sfx("move");
    setAbilityLoadout((current) =>
      current.some((entry) => entry.id === id)
        ? current.filter((entry) => entry.id !== id)
        : [...current, { id, rank: 1 }]
    );
  };

  // Build tab content data
  const tabData = {
    frame: {
      items: CHARACTERS.map((c, i) => ({
        id: i,
        label: c.name,
        blurb: c.blurb,
        locked: isExistingSave && i !== character,
      })),
      selected: character,
    },
    armor: {
      items: ARMOR_PIECES.map((piece) => ({
        id: piece.id,
        label: piece.name,
        rarity: piece.rarity,
        owned: isArmorOwned(save, piece.id),
        equipped: equippedArmorId === piece.id,
      })),
      selected: equippedArmorId,
    },
    primary: {
      items: WEAPON_ORDER.filter((id) => !SECRET_WEAPONS.includes(id) || isWeaponOwned(save, id)).map((id) => ({
        id,
        ...WEAPON_TYPES[id],
        owned: isWeaponOwned(save, id),
        restricted: restrictedWeapons.has(id),
      })),
      selected: primary,
    },
    secondary: {
      items: WEAPON_ORDER.filter((id) => !SECRET_WEAPONS.includes(id) || isWeaponOwned(save, id)).map((id) => ({
        id,
        ...WEAPON_TYPES[id],
        owned: isWeaponOwned(save, id),
        restricted: restrictedWeapons.has(id),
      })),
      selected: secondary,
    },
    abilities: {
      items: abilityIds.map((id) => ({
        id,
        ...ABILITIES[id],
        unlockedRank: Number(unlockedAbilities[id]) || 1,
        equippedRank: abilityLoadout.find((entry) => entry.id === id)?.rank,
      })),
      selected: abilityIds[abilityCursor % (abilityIds.length || 1)],
    },
  };

  const currentTabId = TABS[activeTab].id;
  const currentTabData = tabData[currentTabId];

  return (
    <div className="pa-root relative min-h-screen overflow-hidden">
      <PixelBackdrop variant="purple" />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-3 sm:px-6">
        <header className="flex items-center justify-between border-b border-white/[0.06] pb-3 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/50 transition-colors hover:text-white shrink-0"
            >
              <ArrowLeft className="h-3 w-3" /> TITLE
            </button>
            <button
              type="button"
              onClick={() => navigate("/shop")}
              className="pa-pixel flex items-center gap-1.5 border border-[#ffd166]/40 px-2 py-1 text-[7px] text-[#ffd166] hover:border-[#ffd166] shrink-0"
            >
              <ShoppingBag className="h-3 w-3" /> SHOP
            </button>
            <span className="pa-pixel flex items-center gap-1 text-[7px] text-[#ffd166]/60 shrink-0">
              <Gem className="h-3 w-3" /> {save.orbs || 0}
            </span>
          </div>
          <div className="text-right shrink-0">
            <p className="pa-pixel text-[8px] text-[#4be3ff]/70">LOADOUT HUB</p>
            <h1 className="pa-pixel mt-1 text-[10px] text-white sm:text-[13px]">CHARACTER CUSTOMIZATION</h1>
          </div>
        </header>

        <main className="grid flex-1 gap-3 py-3 min-h-0 lg:grid-cols-[280px_1fr_320px]">
          {/* LEFT PANEL — Slot Selection (Desktop only) */}
          <aside className="pa-panel flex flex-col p-3 min-h-0 lg:overflow-y-auto hidden lg:flex">
            <div className="flex items-center justify-between mb-3">
              <p className="pa-pixel text-[8px] text-[#4be3ff]/70">SLOT {String(save.id || 1).padStart(2, "0")}</p>
            </div>
            <LoadoutTabs
              tabs={TABS}
              activeIndex={activeTab}
              onChange={setActiveTab}
              isMobile={false}
            />

            {/* Quick summary for desktop */}
            <div className="mt-4 border-t border-[#2a2f52] pt-3 space-y-2 text-[10px]">
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="pa-pixel text-[6px] text-[#4be3ff]/50">FRAME</span>
                <span className="border border-[#4be3ff]/40 px-2 py-1 text-[#4be3ff] flex-1 text-left">{frame.name}</span>
              </div>
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="pa-pixel text-[6px] text-[#ff3d8b]/50">ARMOR</span>
                <span className="border border-[#ff3d8b]/40 px-2 py-1 text-[#ff3d8b] flex-1 text-left">{equippedArmorPiece ? equippedArmorPiece.name : palettes[palettePick]?.name}</span>
              </div>
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="border border-[#4be3ff]/40 px-2 py-1 text-[#4be3ff]">PRIMARY · {WEAPON_TYPES[primary]?.name}</span>
              </div>
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="border border-[#ff3d8b]/40 px-2 py-1 text-[#ff3d8b]">SECONDARY · {WEAPON_TYPES[secondary]?.name}</span>
              </div>
              <span className="pa-pixel text-[7px] text-[#7af6c8]">{maxHealth} HP</span>
              {dual && (
                <p className="pa-pixel flex items-center gap-1.5 text-[7px] text-[#ffd166]">
                  <Zap className="h-3 w-3" /> DUAL WIELD: 1.5× FIRE RATE · +20% DMG · 65% AMMO · 900 HP
                </p>
              )}
            </div>
          </aside>

          {/* CENTER PANEL — Picker (always visible) */}
          <section className="pa-panel flex flex-col p-3 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <p className="pa-pixel text-[8px] text-[#4be3ff]/70">{TABS[activeTab].label}</p>
              <span className="pa-pixel text-[7px] text-[#c6d2f2]/40">
                {currentTabData.items.length} OPTIONS
              </span>
            </div>
            <div className="flex-1 overflow-y-auto pr-1">
              {currentTabId === "frame" && (
                <div className="space-y-3">
                  <CharacterSelect
                    characters={CHARACTERS}
                    index={character}
                    onSelect={handleCharacter}
                    active={true}
                    lockedIndexes={isExistingSave ? CHARACTERS.map((_, i) => i).filter((i) => i !== character) : []}
                  />
                  <ArmorSwatches
                    palettes={palettes}
                    index={equippedArmorId ? -1 : palettePick}
                    onSelect={handlePalette}
                    active={true}
                    armor={armor}
                    equippedName={equippedArmorPiece?.name || ""}
                    onColorChange={(key, value) => {
                      setEquippedArmorId(null);
                      setArmor((current) => ({ ...current, [key]: value }));
                    }}
                  />
                </div>
              )}
              {currentTabId === "armor" && (
                <ArmorPieceSelect
                  pieces={ARMOR_PIECES}
                  save={save}
                  equippedArmorId={equippedArmorId}
                  onEquip={handleEquipArmor}
                  onUnequip={handleUnequipArmor}
                  active={true}
                />
              )}
              {(currentTabId === "primary" || currentTabId === "secondary") && (
                <WeaponSelect
                  title={currentTabId.toUpperCase()} WEAPON
                  value={currentTabId === "primary" ? primary : secondary}
                  onChange={(id) => handleWeapon(id, currentTabId === "primary" ? setPrimary : setSecondary)}
                  active={true}
                  types={WEAPON_TYPES}
                  order={WEAPON_ORDER.filter((id) => !SECRET_WEAPONS.includes(id) || isWeaponOwned(save, id))}
                  lockedIds={WEAPON_ORDER.filter((id) => (!SECRET_WEAPONS.includes(id) || isWeaponOwned(save, id)) && !isWeaponOwned(save, id))}
                  restrictedIds={WEAPON_ORDER.filter((id) => (!SECRET_WEAPONS.includes(id) || isWeaponOwned(save, id)) && restrictedWeapons.has(id))}
                />
              )}
              {currentTabId === "abilities" && (
                <AbilitySelect
                  unlocked={unlockedAbilities}
                  loadout={abilityLoadout}
                  onToggle={handleAbilityToggle}
                  onRankChange={handleAbilityRank}
                  active={true}
                  focusedId={abilityIds[abilityCursor % (abilityIds.length || 1)]}
                />
              )}
            </div>
          </section>

          {/* RIGHT PANEL — Details / Preview (Desktop only) */}
          <aside className="pa-panel flex flex-col p-3 min-h-0 lg:overflow-y-auto hidden lg:flex">
            <div className="flex items-center justify-between mb-3">
              <p className="pa-pixel text-[8px] text-[#4be3ff]/70">DETAILS</p>
              <span className="pa-pixel text-[7px] text-[#c6d2f2]/40">PREVIEW</span>
            </div>
            <LoadoutDetails
              tab={currentTabId}
              frame={frame}
              armor={armor}
              primary={primary}
              secondary={secondary}
              abilityLoadout={abilityLoadout}
              unlockedAbilities={unlockedAbilities}
              abilityIds={abilityIds}
              dual={dual}
              maxHealth={maxHealth}
              notice={notice}
              equippedArmorPiece={equippedArmorPiece}
              WEAPON_TYPES={WEAPON_TYPES}
              ABILITIES={ABILITIES}
              CHARACTERS={CHARACTERS}
            />
          </aside>
        </main>

        {/* MOBILE BOTTOM BAR — Always visible Equip/Start button + Tab navigation */}
        <footer className="border-t border-white/[0.06] pt-3 pb-3 flex-shrink-0 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <LoadoutTabs
              tabs={TABS}
              activeIndex={activeTab}
              onChange={setActiveTab}
              isMobile={true}
              compact={true}
            />
            <button
              type="button"
              onClick={start}
              className="pa-pixel flex-1 items-center justify-center gap-2 px-4 py-3 text-[10px] bg-[#ff3d8b] text-[#05060d] transition-transform active:scale-[0.98]"
            >
              <Play className="h-3 w-3" /> {isExistingSave ? "SAVE LOADOUT" : "START MISSION"}
            </button>
          </div>
        </footer>

        {/* DESKTOP BOTTOM BAR — Start button */}
        <footer className="hidden border-t border-white/[0.06] pt-3 pb-3 flex-shrink-0 lg:flex">
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={start}
              className="pa-pixel flex items-center gap-2 px-6 py-3 text-[10px] bg-[#ff3d8b] text-[#05060d] transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Play className="h-3 w-3" /> {isExistingSave ? "SAVE LOADOUT" : "START MISSION"}
            </button>
          </div>
        </footer>

        {leaving ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#04050b] px-5 py-8">
            <div className="pa-panel pa-fade-up w-full max-w-xl p-7 text-center sm:p-10">
              <p className="pa-pixel text-[8px] tracking-[0.25em] text-[#7af6c8]">
                {isExistingSave ? "LOADOUT UPDATED" : "MISSION INITIALIZED"}
              </p>
              <h2 className="pa-pixel mt-5 text-lg leading-relaxed text-white">
                {isExistingSave ? "CONFIGURATION SAVED" : "STAGE 01 — RUSTLINE RIDGE"}
              </h2>
              {isExistingSave ? (
                <>
                  <p className="mt-4 text-sm tracking-wide text-[#c6d2f2]/55">Your custom frame, palette, weapons, and abilities are ready.</p>
                  <div className="mt-6 grid gap-2 sm:grid-cols-2">
                    <p className="pa-pixel border border-[#4be3ff]/35 bg-[#4be3ff]/[0.05] px-3 py-3 text-[7px] text-[#4be3ff]">
                      PRIMARY · {WEAPON_TYPES[primary]?.name}
                    </p>
                    <p className="pa-pixel border border-[#ff3d8b]/35 bg-[#ff3d8b]/[0.05] px-3 py-3 text-[7px] text-[#ff3d8b]">
                      SECONDARY · {WEAPON_TYPES[secondary]?.name}
                    </p>
                  </div>
                  <p className="pa-pixel pa-blink mt-6 text-[7px] text-[#c6d2f2]/40">RETURNING TO WORLD MAP</p>
                </>
              ) : (
                <p className="pa-pixel pa-blink mt-6 text-[7px] text-[#c6d2f2]/40">PREPARING STAGE</p>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}