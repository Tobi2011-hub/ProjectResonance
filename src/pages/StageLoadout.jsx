import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Lock, Play, Search, Sparkles, Shield, Zap } from "lucide-react";
import { PixelBackdrop } from "@/components/game/GameUI";
import PixelFontText from "@/components/game/PixelFontText";
import {
  AbilitySelect,
  ARMOR_PALETTES,
  ArmorRarityButtons,
  ArmorSwatches,
  CharacterSelect,
  WeaponSelect,
  LoadoutTabs,
  LoadoutDetails,
} from "@/components/customize/CustomizePieces";
import {
  ABILITIES,
  ARMOR_PIECES,
  ARMOR_RARITY_COLORS,
  ARMOR_RARITY_ORDER,
  CHARACTERS,
  DUAL,
  MAX_HEALTH,
  WEAPON_ORDER,
  SECRET_WEAPONS,
  WEAPON_TYPES,
  loadSave,
  writeSave,
  normalizeAbilityLoadout,
  isWeaponOwned,
  isArmorOwned,
  getArmorPiece,
  getArmorPrice,
  sfx,
  getActiveLoadout,
  getAllowedWeapons,
} from "@/game/core";
import { getLevel } from "@/game/world";
import { CHALLENGES } from "@/game/challenges";

const TABS = [
  { id: "frame", label: "FRAME", icon: "character" },
  { id: "armor", label: "ARMOR", icon: "armor" },
  { id: "primary", label: "PRIMARY", icon: "primary" },
  { id: "secondary", label: "SECONDARY", icon: "secondary" },
  { id: "abilities", label: "ABILITIES", icon: "abilities" },
];

const WEAPON_FILTERS = [
  { id: "allowed", label: "ALLOWED", icon: Check },
  { id: "banned", label: "BANNED", icon: Lock },
];

const ABILITY_FILTERS = [
  { id: "allowed", label: "ALLOWED", icon: Check },
  { id: "restricted", label: "RESTRICTED", icon: Lock },
];

export default function StageLoadout() {
  const navigate = useNavigate();
  const { stage } = useParams();
  const [searchParams] = useSearchParams();
  const stageId = Number(stage);
  const level = getLevel(stageId);
  const save = useMemo(() => loadSave(), []);
  const mode = searchParams.get("mode") || "challenge"; // challenge, arcade, timeTrial, weekly, mutator
  const fromPage = searchParams.get("from") || "stage";

  // Get stage weapon rules
  const weaponRules = level?.weaponRules || level?.challengeModifiers?.weaponRules || {};
  const hasRules = weaponRules && Object.keys(weaponRules).length > 0;

  // Get challenge data for ability restrictions (from URL params)
  const challengeId = Number(searchParams.get("challenge")) || 0;
  const challenge = CHALLENGES.find(c => c.id === challengeId) || null;
  const restrictedAbilityIds = new Set(challenge?.restrictedAbilities || []);
  const noAbilities = challenge?.noAbilities || false;

  // Get allowed weapons for this stage
  const allowedWeaponsData = useMemo(() => getAllowedWeapons(save, level), [save, level]);
  const allowedWeaponIds = new Set(allowedWeaponsData.filter(w => w.allowed).map(w => w.id));
  const blockedWeaponMap = new Map(allowedWeaponsData.filter(w => !w.allowed).map(w => [w.id, w.reason]));

  // Determine active loadout (stage loadout)
  const activeLoadout = getActiveLoadout(save, stageId, mode, level);
  const initialPrimary = activeLoadout.primary;
  const initialSecondary = activeLoadout.secondary;
  const initialCharacter = activeLoadout.character;
  const initialArmor = activeLoadout.armor;
  const initialAbilityLoadout = activeLoadout.abilityLoadout;

  // Check if equipped weapons are blocked
  const primaryBlocked = blockedWeaponMap.has(initialPrimary);
  const secondaryBlocked = blockedWeaponMap.has(initialSecondary);

  // State
  const [character, setCharacter] = useState(initialCharacter);
  const [armor, setArmor] = useState(() => ({ ...initialArmor }));
  const [equippedArmorId, setEquippedArmorId] = useState(activeLoadout.equippedArmorId || null);
  const [palettePick, setPalettePick] = useState(0);
  const [primary, setPrimary] = useState(initialPrimary);
  const [secondary, setSecondary] = useState(initialSecondary);
  const [abilityLoadout, setAbilityLoadout] = useState(() =>
    normalizeAbilityLoadout(initialAbilityLoadout, save.abilities)
  );
  const [abilityCursor, setAbilityCursor] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [weaponFilter, setWeaponFilter] = useState("allowed");
  const [abilityFilter, setAbilityFilter] = useState("allowed");
  const [searchQuery, setSearchQuery] = useState("");
  const [showBlocked, setShowBlocked] = useState(false);
  const [showCopyPrompt, setShowCopyPrompt] = useState(false);

  // Auto-swap blocked weapons on mount
  useEffect(() => {
    const isWeaponBlocked = (id) => blockedWeaponMap.has(id) || challenge?.restrictedWeapons?.includes(id);
    const findFallback = (preferred) => WEAPON_ORDER.find(id => isWeaponOwned(save, id) && allowedWeaponIds.has(id) && !challenge?.restrictedWeapons?.includes(id)) || preferred;
    
    if (isWeaponBlocked(primary)) {
      const fallback = findFallback("buster");
      setPrimary(fallback);
      setNotice(`PRIMARY WEAPON BLOCKED · AUTO-EQUIPPED ${WEAPON_TYPES[fallback]?.name || fallback.toUpperCase()}`);
      setTimeout(() => setNotice(""), 3000);
    }
    if (isWeaponBlocked(secondary)) {
      const fallback = findFallback("blade");
      setSecondary(fallback);
      setNotice(`SECONDARY WEAPON BLOCKED · AUTO-EQUIPPED ${WEAPON_TYPES[fallback]?.name || fallback.toUpperCase()}`);
      setTimeout(() => setNotice(""), 3000);
    }
    // Auto-unequip restricted abilities
    const restrictedInLoadout = abilityLoadout.filter(entry => restrictedAbilityIds.has(entry.id) || noAbilities);
    if (restrictedInLoadout.length > 0) {
      setAbilityLoadout(current => current.filter(entry => !restrictedAbilityIds.has(entry.id) && !noAbilities));
      setNotice(`AUTO-UNEQUIPPED ${restrictedInLoadout.length} RESTRICTED ABILITIES`);
      setTimeout(() => setNotice(""), 3000);
    }
  }, []);

  // Show copy prompt on first visit if stage loadout is default
  useEffect(() => {
    const sl = save.stageLoadout;
    const isDefault = sl?.copiedFromStoryAt === null && 
      sl?.primary === "buster" && sl?.secondary === "blade";
    if (isDefault && !sl?.copiedFromStoryAt) {
      setShowCopyPrompt(true);
    }
  }, [save]);

  const frame = CHARACTERS[character];
  const palettes = [
    { name: `${frame.name} Default`, body: frame.body, accent: frame.accent, glow: frame.glow },
    ...ARMOR_PALETTES.map((palette) => ({ ...palette, glow: palette.glow || "#fff6c9", locked: false })),
  ];
  const unlockedAbilities = { ...(save.abilities || {}) };
  if (!Number(unlockedAbilities[frame.startingAbility])) unlockedAbilities[frame.startingAbility] = 1;
  const allAbilityIds = Object.keys(ABILITIES).filter((id) => Number(unlockedAbilities[id]) > 0);
  const dual = primary === secondary;
  const maxHealth = dual ? DUAL.health : MAX_HEALTH;

  // Filter weapons for display - only show allowed and banned
  const filteredWeapons = useMemo(() => {
    let weapons = WEAPON_ORDER.filter((id) => !SECRET_WEAPONS.includes(id) || isWeaponOwned(save, id));
    
    // Apply filter - only "allowed" or "banned"
    if (weaponFilter === "allowed") {
      weapons = weapons.filter(id => allowedWeaponIds.has(id));
    } else if (weaponFilter === "banned") {
      weapons = weapons.filter(id => blockedWeaponMap.has(id));
    }
    
    // Apply search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      weapons = weapons.filter(id => 
        WEAPON_TYPES[id]?.name.toLowerCase().includes(q) ||
        WEAPON_TYPES[id]?.type.toLowerCase().includes(q)
      );
    }
    
    // Sort: allowed first, then blocked
    return weapons.sort((a, b) => {
      const aAllowed = allowedWeaponIds.has(a);
      const bAllowed = allowedWeaponIds.has(b);
      if (aAllowed !== bAllowed) return aAllowed ? -1 : 1;
      return WEAPON_ORDER.indexOf(a) - WEAPON_ORDER.indexOf(b);
    });
  }, [weaponFilter, searchQuery, allowedWeaponIds, save]);

  // Armor pieces are grouped by the six rarities; default to the equipped
  // piece's rarity, else the first rarity with an owned piece.
  const [armorRarity, setArmorRarity] = useState(() => {
    const equippedPiece = equippedArmorId ? ARMOR_PIECES.find((p) => p.id === equippedArmorId) : null;
    if (equippedPiece) return equippedPiece.rarity;
    const firstOwned = ARMOR_RARITY_ORDER
      .map((name) => ARMOR_PIECES.find((p) => p.rarity === name && isArmorOwned(save, p.id)))
      .find(Boolean);
    return firstOwned?.rarity || ARMOR_RARITY_ORDER[0];
  });
  const filteredArmors = useMemo(() => {
    const rank = (p) => {
      if (p.id === equippedArmorId) return 0;
      if (isArmorOwned(save, p.id)) return 1;
      return 2;
    };
    return ARMOR_PIECES
      .filter((p) => p.rarity === armorRarity)
      .sort((a, b) => rank(a) - rank(b));
  }, [armorRarity, equippedArmorId, save]);

  // Filter abilities for display - only show allowed and restricted
  const filteredAbilityIds = useMemo(() => {
    let abilities = allAbilityIds;
    
    if (noAbilities) {
      return [];
    }
    
    if (abilityFilter === "allowed") {
      abilities = abilities.filter(id => !restrictedAbilityIds.has(id));
    } else if (abilityFilter === "restricted") {
      abilities = abilities.filter(id => restrictedAbilityIds.has(id));
    }
    
    // Apply search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      abilities = abilities.filter(id => 
        ABILITIES[id]?.name.toLowerCase().includes(q)
      );
    }
    
    return abilities;
  }, [abilityFilter, searchQuery, restrictedAbilityIds, noAbilities, allAbilityIds]);

  const chooseCharacter = (index) => {
    setCharacter(index);
    setPalettePick(0);
    setAbilityCursor(0);
    const equippedPiece = equippedArmorId ? getArmorPiece(equippedArmorId) : null;
    setArmor(equippedPiece
      ? { body: equippedPiece.colors.body, accent: equippedPiece.colors.accent, glow: equippedPiece.colors.glow }
      : { body: CHARACTERS[index].body, accent: CHARACTERS[index].accent, glow: CHARACTERS[index].glow });
    setAbilityLoadout((current) => {
      const alreadyUnlocked = current.filter((entry) => Number(save.abilities?.[entry.id]) > 0);
      return alreadyUnlocked.length ? alreadyUnlocked : [{ id: CHARACTERS[index].startingAbility, rank: 1 }];
    });
  };

  const handleWeapon = (id, setter) => {
    if (!isWeaponOwned(save, id)) {
      setNotice("LOCKED WEAPON · BUY IT IN THE SHOP");
      return;
    }
    const reason = blockedWeaponMap.get(id);
    // Also check challenge restrictedWeapons
    const challengeRestricted = challenge?.restrictedWeapons?.includes(id);
    const isRestricted = reason || challengeRestricted;
    const setterName = setter === setPrimary ? "primary" : "secondary";
    const currentWeapon = setterName === "primary" ? primary : secondary;
    const currentlyRestricted = blockedWeaponMap.has(currentWeapon) || challenge?.restrictedWeapons?.includes(currentWeapon);
    
    // Allow changing FROM a restricted weapon, but not TO a restricted weapon (unless showBlocked)
    if (isRestricted && !showBlocked && !currentlyRestricted) {
      setNotice(`BLOCKED: ${reason || challengeRestricted ? "RESTRICTED IN THIS TRIAL" : ""}`);
      return;
    }
    sfx("move");
    setter(id);
  };

  const handlePalette = (index, palette) => {
    sfx("move");
    setEquippedArmorId(null);
    setPalettePick(index);
    setArmor({ body: palette.body, accent: palette.accent, glow: palette.glow });
  };

  const handleArmor = (piece) => {
    if (!isArmorOwned(save, piece.id)) {
      setNotice("LOCKED ARMOR · EARN VIA RANK OR COLLECTIBLES, OR BUY IN SHOP");
      return;
    }
    sfx("move");
    setEquippedArmorId(piece.id);
    setArmor({ body: piece.colors.body, accent: piece.colors.accent, glow: piece.colors.glow });
    // Find palette index
    const paletteIdx = palettes.findIndex(p => p.body === piece.colors.body && p.accent === piece.colors.accent);
    setPalettePick(paletteIdx >= 0 ? paletteIdx : 0);
  };

  const handleAbilityToggle = (id) => {
    const isRestricted = restrictedAbilityIds.has(id) || noAbilities;
    const isEquipped = abilityLoadout.some((entry) => entry.id === id);
    
    // Allow unequipping restricted abilities, but not equipping them
    if (isRestricted && !isEquipped) {
      setNotice("ABILITY RESTRICTED IN THIS TRIAL");
      return;
    }
    sfx("move");
    setAbilityLoadout((current) =>
      current.some((entry) => entry.id === id)
        ? current.filter((entry) => entry.id !== id)
        : [...current, { id, rank: 1 }]
    );
  };

  const handleAbilityRank = (id, rank) => {
    setAbilityLoadout((current) => [
      ...current.filter((entry) => entry.id !== id),
      { id, rank },
    ]);
  };

  const copyFromStory = () => {
    sfx("select");
    setPrimary(save.primary);
    setSecondary(save.secondary);
    setCharacter(save.character);
    setArmor({ ...save.armor });
    setEquippedArmorId(save.equippedArmorId || null);
    setAbilityLoadout(normalizeAbilityLoadout(save.abilityLoadout, save.abilities));
    setShowCopyPrompt(false);
    writeSave({
      stageLoadout: {
        primary: save.primary,
        secondary: save.secondary,
        character: save.character,
        armor: { ...save.armor },
        equippedArmorId: save.equippedArmorId || null,
        abilityLoadout: normalizeAbilityLoadout(save.abilityLoadout, save.abilities),
        presets: [{}, {}, {}],
        copiedFromStoryAt: new Date().toISOString(),
      }
    });
  };

  const start = () => {
    if (leaving) return;
    
    // Validate loadout against rules
    const primaryReason = blockedWeaponMap.get(primary);
    const secondaryReason = blockedWeaponMap.get(secondary);
    const primaryChallengeRestricted = challenge?.restrictedWeapons?.includes(primary);
    const secondaryChallengeRestricted = challenge?.restrictedWeapons?.includes(secondary);
    const abilityRestricted = abilityLoadout.some(entry => restrictedAbilityIds.has(entry.id) || noAbilities);
    
    if (primaryReason || secondaryReason || primaryChallengeRestricted || secondaryChallengeRestricted || abilityRestricted) {
      setNotice(primaryReason || secondaryReason || (primaryChallengeRestricted ? "PRIMARY RESTRICTED IN THIS TRIAL" : "") || (secondaryChallengeRestricted ? "SECONDARY RESTRICTED IN THIS TRIAL" : "") || "ABILITY RESTRICTED IN THIS TRIAL");
      return;
    }
    
    sfx("select");
    setLeaving(true);
    const loadout = normalizeAbilityLoadout(abilityLoadout, unlockedAbilities);
    writeSave({ 
      stageLoadout: { 
        primary, 
        secondary, 
        character, 
        armor, 
        equippedArmorId,
        abilityLoadout: loadout,
        presets: save.stageLoadout?.presets || [{}, {}, {}],
        copiedFromStoryAt: save.stageLoadout?.copiedFromStoryAt,
      } 
    });
    
    // Navigate to the appropriate destination
    setTimeout(() => {
      if (fromPage === "stage") {
        navigate(`/stage/${stageId}?challenge=${searchParams.get("challenge")}&char=${character}&w1=${primary}&w2=${secondary}`);
      } else if (mode === "arcade") {
        navigate("/arcade");
      } else if (mode === "challenge" || fromPage === "challenge") {
        // Go directly to the challenge stage
        const challengeId = Number(searchParams.get("challenge")) || stageId;
        navigate(`/stage/${challengeId}?challenge=${challengeId}&char=${character}&w1=${primary}&w2=${secondary}`);
      } else {
        navigate("/level-select-map");
      }
    }, 1000);
  };

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  // Keyboard/gamepad navigation
  useEffect(() => {
    const pickWeapon = (current, setter, dir) => {
      const available = filteredWeapons.filter(id => isWeaponOwned(save, id) && (showBlocked || allowedWeaponIds.has(id)));
      const idx = available.indexOf(current);
      if (idx >= 0) setter(available[(idx + dir + available.length) % available.length]);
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
        chooseCharacter((character + dir + CHARACTERS.length) % CHARACTERS.length);
      } else if (TABS[activeTab].id === "armor") {
        const ownedArmors = filteredArmors.filter(p => isArmorOwned(save, p.id));
        if (ownedArmors.length) {
          const idx = ownedArmors.findIndex(p => p.id === equippedArmorId);
          const nextIdx = (idx + dir + ownedArmors.length) % ownedArmors.length;
          handleArmor(ownedArmors[nextIdx]);
        }
      } else if (TABS[activeTab].id === "primary") pickWeapon(primary, setPrimary, dir);
      else if (TABS[activeTab].id === "secondary") pickWeapon(secondary, setSecondary, dir);
      else if (TABS[activeTab].id === "abilities" && filteredAbilityIds.length) {
        setAbilityCursor((abilityCursor + dir + filteredAbilityIds.length) % filteredAbilityIds.length);
      } else if (TABS[activeTab].id === "primary" || TABS[activeTab].id === "secondary") {
        // Filter cycling
        const filterIdx = WEAPON_FILTERS.findIndex(f => f.id === weaponFilter);
        if (filterIdx >= 0) setWeaponFilter(WEAPON_FILTERS[(filterIdx + dir + WEAPON_FILTERS.length) % WEAPON_FILTERS.length].id);
      } else if (TABS[activeTab].id === "abilities") {
        // Ability filter cycling
        const filterIdx = ABILITY_FILTERS.findIndex(f => f.id === abilityFilter);
        if (filterIdx >= 0) setAbilityFilter(ABILITY_FILTERS[(filterIdx + dir + ABILITY_FILTERS.length) % ABILITY_FILTERS.length].id);
      }
    };

    const onKey = (event) => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " ", "Tab", "KeyF", "KeyS", "KeyA"].includes(event.key)) return;
      if ((event.key === "Enter" || event.key === " ") && event.target instanceof HTMLElement && event.target.closest("button, input")) return;
      event.preventDefault();
      
      if (event.key === "ArrowUp") { sfx("move"); cycle(-1); }
      else if (event.key === "ArrowDown") { sfx("move"); cycle(1); }
      else if (event.key === "ArrowLeft") { sfx("move"); cycle(-1); }
      else if (event.key === "ArrowRight") { sfx("move"); cycle(1); }
      else if (event.key === "Enter" || event.key === " ") {
        if (TABS[activeTab].id === "abilities" && filteredAbilityIds.length) toggleAbility(filteredAbilityIds[abilityCursor % filteredAbilityIds.length]);
      } else if (event.key === "Tab") { sfx("move"); setActiveTab((t) => (t + (event.shiftKey ? -1 : 1) + TABS.length) % TABS.length); }
      else if (event.key === "KeyF") { sfx("move"); setWeaponFilter(WEAPON_FILTERS[(WEAPON_FILTERS.findIndex(f => f.id === weaponFilter) + 1) % WEAPON_FILTERS.length].id); }
      else if (event.key === "KeyA") { sfx("move"); setAbilityFilter(ABILITY_FILTERS[(ABILITY_FILTERS.findIndex(f => f.id === abilityFilter) + 1) % ABILITY_FILTERS.length].id); }
      else if (event.key === "KeyS") { sfx("move"); setShowBlocked(!showBlocked); }
    };
    
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTab, abilityCursor, palettePick, primary, secondary, weaponFilter, abilityFilter, showBlocked, filteredWeapons, filteredAbilityIds, save, allowedWeaponIds, blockedWeaponMap]);

  // Build tab data
  const tabData = {
    frame: {
      items: CHARACTERS.map((c, i) => ({ id: i, label: c.name, blurb: c.blurb, locked: false })),
      selected: character,
    },
    armor: {
      items: palettes.map((p, i) => ({ id: i, label: p.name, body: p.body, accent: p.accent, glow: p.glow })),
      selected: palettePick,
    },
    primary: {
      items: filteredWeapons.map((id) => ({
        id,
        ...WEAPON_TYPES[id],
        owned: isWeaponOwned(save, id),
        restricted: blockedWeaponMap.has(id),
        reason: blockedWeaponMap.get(id),
      })),
      selected: primary,
    },
    secondary: {
      items: filteredWeapons.map((id) => ({
        id,
        ...WEAPON_TYPES[id],
        owned: isWeaponOwned(save, id),
        restricted: blockedWeaponMap.has(id),
        reason: blockedWeaponMap.get(id),
      })),
      selected: secondary,
    },
    abilities: {
      items: filteredAbilityIds.map((id) => ({
        id,
        ...ABILITIES[id],
        unlockedRank: Number(unlockedAbilities[id]) || 1,
        equippedRank: abilityLoadout.find((entry) => entry.id === id)?.rank,
        restricted: restrictedAbilityIds.has(id),
      })),
      selected: filteredAbilityIds[abilityCursor % (filteredAbilityIds.length || 1)],
    },
  };

  const currentTabId = TABS[activeTab].id;
  const currentTabData = tabData[currentTabId];

  // Check if loadout is valid for start
  const primaryReason = blockedWeaponMap.get(primary);
  const secondaryReason = blockedWeaponMap.get(secondary);
  const canStart = !primaryReason && !secondaryReason;

  return (
    <div className="pa-root relative min-h-screen overflow-hidden bg-[#05060d] text-white">
      <PixelBackdrop variant="purple" />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-3 sm:px-6">
        <header className="flex items-center justify-between border-b border-white/[0.06] pb-3 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(fromPage === "stage" ? `/stage/${stageId}?challenge=${searchParams.get("challenge")}` : mode === "arcade" ? "/arcade" : "/challenge-mode")}
              className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/50 transition-colors hover:text-white shrink-0"
            >
              <ArrowLeft className="h-3 w-3" /> BACK
            </button>
            <span className="pa-pixel flex items-center gap-1 text-[7px] text-[#ffd166]/60 shrink-0">
              <Sparkles className="h-3 w-3" /> {save.orbs || 0}
            </span>
          </div>
          <div className="text-right shrink-0">
            <p className="pa-pixel text-[8px] text-[#4be3ff]/70">STAGE LOADOUT</p>
            <h1 className="pa-pixel mt-1 text-[10px] text-white sm:text-[13px]">{level.name}</h1>
          </div>
        </header>

        {/* Rules Banner */}
        {hasRules && (
          <div className="mb-4 pa-panel border border-[#a78bfa]/40 bg-[#a78bfa]/10 p-3" role="alert">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#a78bfa]" />
              <PixelFontText text="STAGE WEAPON RULES" className="text-[8px] text-[#a78bfa]"/>
            </div>
            <p className="mt-1 pa-pixel text-[7px] text-[#c6d2f2]/75">{weaponRules.reason || "Special weapon restrictions apply"}</p>
            {weaponRules.allowedTypes && (
              <p className="mt-1 pa-pixel text-[7px] text-[#4be3ff]">ALLOWED TYPES: {weaponRules.allowedTypes.map(t => t.toUpperCase()).join(", ")}</p>
            )}
            {weaponRules.allowedWeapons && (
              <p className="mt-1 pa-pixel text-[7px] text-[#4be3ff]">ALLOWED WEAPONS: {weaponRules.allowedWeapons.length} SPECIFIC WEAPONS</p>
            )}
            {weaponRules.bannedWeapons && (
              <p className="mt-1 pa-pixel text-[7px] text-[#ff3d8b]">BANNED: {weaponRules.bannedWeapons.length} WEAPONS</p>
            )}
            <p className="mt-1 pa-pixel text-[6px] text-[#c6d2f2]/45">THIS DOES NOT AFFECT YOUR STORY LOADOUT</p>
          </div>
        )}

        {/* Copy from Story Prompt */}
        {showCopyPrompt && (
          <div className="mb-4 pa-panel border border-[#4be3ff]/40 bg-[#4be3ff]/10 p-3">
            <div className="flex items-center justify-between">
              <div>
                <PixelFontText text="COPY FROM STORY LOADOUT?" className="text-[8px] text-[#4be3ff]"/>
                <p className="mt-1 pa-pixel text-[7px] text-[#c6d2f2]/65">Your story loadout has {save.primary} / {save.secondary}. Use it as a starting point?</p>
              </div>
              <div className="flex gap-2">
                <button onClick={copyFromStory} className="pa-pixel bg-[#4be3ff] px-3 py-2 text-[8px] text-[#05060d]">COPY</button>
                <button onClick={() => setShowCopyPrompt(false)} className="pa-pixel border border-[#4be3ff]/40 px-3 py-2 text-[8px] text-[#4be3ff]">START FRESH</button>
              </div>
            </div>
          </div>
        )}

        {/* Validation Warning */}
        {(primaryReason || secondaryReason) && (
          <div className="mb-4 pa-panel border border-[#ff3d8b]/40 bg-[#ff3d8b]/10 p-3" role="alert">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#ff3d8b]" />
              <PixelFontText text="LOADOUT BLOCKS STAGE RULES" className="text-[8px] text-[#ff3d8b]"/>
            </div>
            {primaryReason && <p className="mt-1 pa-pixel text-[7px] text-[#ffd166]">PRIMARY: {primaryReason}</p>}
            {secondaryReason && <p className="mt-1 pa-pixel text-[7px] text-[#ffd166]">SECONDARY: {secondaryReason}</p>}
            <p className="mt-1 pa-pixel text-[7px] text-[#c6d2f2]/65">CHANGE WEAPONS OR ENABLE "SHOW BLOCKED" TO OVERRIDE</p>
          </div>
        )}

        <main className="grid flex-1 gap-3 py-3 min-h-0 lg:grid-cols-[280px_1fr_320px]">
          {/* LEFT PANEL — Slot Selection (Desktop only) */}
          <aside className="pa-panel flex flex-col p-3 min-h-0 lg:overflow-y-auto hidden lg:flex">
            <div className="flex items-center justify-between mb-3">
              <p className="pa-pixel text-[8px] text-[#4be3ff]/70">SLOT {String(save.id || 1).padStart(2, "0")}</p>
            </div>
            <LoadoutTabs tabs={TABS} activeIndex={activeTab} onChange={setActiveTab} isMobile={false} />

            {/* Quick summary for desktop */}
            <div className="mt-4 border-t border-[#2a2f52] pt-3 space-y-2 text-[10px]">
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="pa-pixel text-[6px] text-[#4be3ff]/50">FRAME</span>
                <span className="border border-[#4be3ff]/40 px-2 py-1 text-[#4be3ff] flex-1 text-left">{frame.name}</span>
              </div>
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="pa-pixel text-[6px] text-[#ff3d8b]/50">ARMOR</span>
                <span className="border border-[#ff3d8b]/40 px-2 py-1 text-[#ff3d8b] flex-1 text-left">
                  {equippedArmorId ? `${getArmorPiece(equippedArmorId)?.name}` : palettes[palettePick]?.name}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="border border-[#4be3ff]/40 px-2 py-1 text-[#4be3ff]">PRIMARY · {WEAPON_TYPES[primary]?.name}</span>
                {blockedWeaponMap.has(primary) && <Lock className="h-3 w-3 text-[#ff3d8b]" />}
              </div>
              <div className="flex items-center gap-2 text-[#c6d2f2]/65">
                <span className="border border-[#ff3d8b]/40 px-2 py-1 text-[#ff3d8b]">SECONDARY · {WEAPON_TYPES[secondary]?.name}</span>
                {blockedWeaponMap.has(secondary) && <Lock className="h-3 w-3 text-[#ff3d8b]" />}
              </div>
              <span className="pa-pixel text-[7px] text-[#7af6c8]">{maxHealth} HP</span>
              {dual && (
                <p className="pa-pixel flex items-center gap-1.5 text-[7px] text-[#ffd166]">
                  <Zap className="h-3 w-3" /> DUAL WIELD: 1.5× FIRE RATE · +20% DMG · 65% AMMO · 900 HP
                </p>
              )}
              {/* Weapon filter indicator */}
              <div className="pa-pixel flex items-center gap-1 text-[7px] text-[#a78bfa]">
                <Shield className="h-3 w-3" /> FILTER: {WEAPON_FILTERS.find(f => f.id === weaponFilter)?.label || weaponFilter.toUpperCase()}
                {showBlocked && <span className="ml-2 text-[#ff3d8b]">(SHOWING BLOCKED)</span>}
              </div>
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
            
            {/* Weapon/Ability Filter Bar */}
            {(currentTabId === "primary" || currentTabId === "secondary") && (
              <div className="mb-3 flex flex-wrap gap-2 p-2 bg-[#070a18]/50 border border-[#2a2f52]">
                <div className="flex-1 min-w-[200px] relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[#c6d2f2]/30" />
                  <input
                    type="text"
                    placeholder="SEARCH WEAPONS..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pa-pixel w-full pl-8 pr-2 py-1.5 bg-[#0a0d1c] border border-[#2a2f52] text-[8px] text-white placeholder-[#c6d2f2]/30"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {WEAPON_FILTERS.map((filter) => (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => setWeaponFilter(filter.id)}
                      className={`pa-pixel px-2 py-1.5 text-[7px] border min-h-[44px] transition-colors ${
                        weaponFilter === filter.id
                          ? "border-[#4be3ff] bg-[#4be3ff]/10 text-white"
                          : "border-[#2a2f52] text-[#c6d2f2]/60 hover:border-[#4be3ff]/60 hover:text-white"
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {currentTabId === "abilities" && (
              <div className="mb-3 flex flex-wrap gap-2 p-2 bg-[#070a18]/50 border border-[#2a2f52]">
                <div className="flex-1 min-w-[200px] relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[#c6d2f2]/30" />
                  <input
                    type="text"
                    placeholder="SEARCH ABILITIES..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pa-pixel w-full pl-8 pr-2 py-1.5 bg-[#0a0d1c] border border-[#2a2f52] text-[8px] text-white placeholder-[#c6d2f2]/30"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {ABILITY_FILTERS.map((filter) => (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => setAbilityFilter(filter.id)}
                      className={`pa-pixel px-2 py-1.5 text-[7px] border min-h-[44px] transition-colors ${
                        abilityFilter === filter.id
                          ? "border-[#4be3ff] bg-[#4be3ff]/10 text-white"
                          : "border-[#2a2f52] text-[#c6d2f2]/60 hover:border-[#4be3ff]/60 hover:text-white"
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto pr-1">
              {currentTabId === "frame" && (
                <div className="space-y-3">
                  <CharacterSelect
                    characters={CHARACTERS}
                    index={character}
                    onSelect={chooseCharacter}
                    active={true}
                    lockedIndexes={[]}
                  />
                  <ArmorSwatches
                    palettes={palettes}
                    index={equippedArmorId ? -1 : palettePick}
                    onSelect={handlePalette}
                    active={true}
                    armor={armor}
                    equippedName={equippedArmorId ? getArmorPiece(equippedArmorId)?.name || "" : ""}
                    onColorChange={(key, value) => {
                      setEquippedArmorId(null);
                      setArmor((current) => ({ ...current, [key]: value }));
                    }}
                  />
                </div>
              )}
              {currentTabId === "armor" && (
                <div className="border p-3 transition-colors border-[#4be3ff]/70 bg-[#4be3ff]/[0.06]">
                  <div className="flex items-center justify-between mb-3">
                    <p className="pa-pixel text-[8px] text-[#c6d2f2]/50">ARMOR PIECES</p>
                    <p className="pa-pixel text-[8px] text-white">
                      {ARMOR_PIECES.filter((p) => isArmorOwned(save, p.id)).length}/{ARMOR_PIECES.length} OWNED
                    </p>
                  </div>
                  <div className="mb-3 p-2 bg-[#070a18]/50 border border-[#2a2f52]">
                    <ArmorRarityButtons pieces={ARMOR_PIECES} save={save} rarity={armorRarity} onSelect={setArmorRarity} />
                    <p className="pa-pixel mt-2 text-[7px]" style={{ color: ARMOR_RARITY_COLORS[armorRarity] || "#c6d2f2" }}>
                      {armorRarity.toUpperCase()} ARMOR · {filteredArmors.filter((p) => isArmorOwned(save, p.id)).length}/{filteredArmors.length} OWNED
                    </p>
                  </div>
                  <div className="flex-1 overflow-y-auto pr-1 space-y-1">
                    {filteredArmors.map((piece) => {
                      const owned = isArmorOwned(save, piece.id);
                      const rarityColor = ARMOR_RARITY_COLORS[piece.rarity] || "#c6d2f2";
                      const buffs = Object.entries(piece.buff).map(([k, v]) => `${k}: ${v > 1 ? "+" + v : v}`).join(" · ");
                      const debuffs = Object.entries(piece.debuff).map(([k, v]) => `${k}: ${v < 1 ? v : v}`).join(" · ");
                      const isEquipped = equippedArmorId === piece.id;
                      const price = getArmorPrice(piece.id);
                      return (
                        <button
                          key={piece.id}
                          type="button"
                          onClick={() => handleArmor(piece)}
                          className={`relative flex w-full items-start gap-2.5 border px-2.5 py-2 text-left transition-colors min-h-[44px] ${
                            isEquipped
                              ? "border-[#4be3ff] bg-[#4be3ff]/10"
                              : "border-[#2a2f52] hover:border-[#4be3ff]/50"
                          } ${!owned ? "opacity-60" : ""}`}
                          disabled={!owned}
                        >
                          <div className="h-8 w-8 shrink-0 rounded border" style={{ background: `linear-gradient(135deg, ${piece.colors.body}, ${piece.colors.accent}, ${piece.colors.glow})` }} />
                          <span className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="pa-pixel block text-[8px] text-white">{piece.name}</span>
                              <span className="pa-pixel block text-[6px]" style={{ color: rarityColor }}>{piece.rarity}</span>
                            </div>
                            <span className="mt-1 block text-[10px] leading-snug text-[#c6d2f2]/50">{piece.description}</span>
                            {buffs && <span className="pa-pixel mt-0.5 block text-[6px] text-[#7af6c8]/70">BUFF: {buffs}</span>}
                            {debuffs && <span className="pa-pixel block text-[6px] text-[#ff3d8b]/70">DEBUFF: {debuffs}</span>}
                            {!owned && <span className="pa-pixel mt-1 block text-[6px] text-[#ffd166]">{price > 0 ? `${price} ORBS · SHOP` : "NOT FOR SALE"}</span>}
                            {!owned && piece.unlock && (
                              <span className="pa-pixel mt-0.5 block text-[6px] text-[#a78bfa]/60">
                                {piece.unlock.kind === "rank" ? `RANK ${piece.unlock.value} ON STAGE ${piece.unlock.target}` : `COLLECT ${piece.unlock.value} STARS IN STAGE ${piece.unlock.target}`}
                              </span>
                            )}
                          </span>
                          {isEquipped ? (
                            <span className="pa-pixel flex shrink-0 items-center gap-1 text-[6px] text-[#7af6c8] min-h-[44px] min-w-[44px]">
                              <Check className="h-2.5 w-2.5" /> EQUIPPED
                            </span>
                          ) : owned ? (
                            <span className="pa-pixel flex shrink-0 items-center gap-1 text-[6px] text-[#4be3ff] min-h-[44px] min-w-[44px]">
                              EQUIP
                            </span>
                          ) : (
                            <span className="pa-pixel flex shrink-0 items-center gap-1 text-[6px] text-[#ffd166] min-h-[44px] min-w-[44px]">
                              <Lock className="h-2.5 w-2.5" /> LOCKED
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {(currentTabId === "primary" || currentTabId === "secondary") && (
                <WeaponSelect
                  title={currentTabId.toUpperCase()} WEAPON
                  value={currentTabId === "primary" ? primary : secondary}
                  onChange={(id) => handleWeapon(id, currentTabId === "primary" ? setPrimary : setSecondary)}
                  active={true}
                  types={WEAPON_TYPES}
                  order={filteredWeapons}
                  lockedIds={filteredWeapons.filter(id => !isWeaponOwned(save, id))}
                  restrictedIds={filteredWeapons.filter(id => blockedWeaponMap.has(id))}
                />
              )}
              {currentTabId === "abilities" && (
                <AbilitySelect
                  unlocked={unlockedAbilities}
                  loadout={abilityLoadout}
                  onToggle={handleAbilityToggle}
                  onRankChange={handleAbilityRank}
                  active={true}
                  focusedId={filteredAbilityIds[abilityCursor % (filteredAbilityIds.length || 1)]}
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
              abilityIds={filteredAbilityIds}
              dual={dual}
              maxHealth={maxHealth}
              notice={notice}
              WEAPON_TYPES={WEAPON_TYPES}
              ABILITIES={ABILITIES}
              CHARACTERS={CHARACTERS}
              restrictedAbilityIds={restrictedAbilityIds}
            />
            
            {/* Blocked weapon detail */}
            {(currentTabId === "primary" || currentTabId === "secondary") && blockedWeaponMap.has(currentTabId === "primary" ? primary : secondary) && (
              <div className="mt-4 pa-panel border border-[#ff3d8b]/40 bg-[#ff3d8b]/10 p-3">
                <p className="pa-pixel flex items-center gap-2 text-[8px] text-[#ff3d8b]">
                  <Lock className="h-3 w-3" /> BLOCKED WEAPON
                </p>
                <p className="mt-2 pa-pixel text-[7px] text-[#ffd166]">
                  {blockedWeaponMap.get(currentTabId === "primary" ? primary : secondary)}
                </p>
                <p className="mt-2 pa-pixel text-[6px] text-[#c6d2f2]/45">
                  ENABLE "SHOW BLOCKED" TO EQUIP ANYWAY (NOT RECOMMENDED)
                </p>
              </div>
            )}
          </aside>
        </main>

        {/* MOBILE BOTTOM BAR */}
        <footer className="border-t border-white/[0.06] pt-3 pb-3 flex-shrink-0 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <LoadoutTabs tabs={TABS} activeIndex={activeTab} onChange={setActiveTab} isMobile={true} compact={true} />
            <button
              type="button"
              onClick={start}
              disabled={!canStart}
              className="pa-pixel flex-1 items-center justify-center gap-2 px-4 py-3 text-[10px] transition-transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: canStart ? "#ff3d8b" : "#2a2f52", color: canStart ? "#05060d" : "#c6d2f2"/30 }}
            >
              <Play className="h-3 w-3" /> {canStart ? "CONFIRM LOADOUT" : "FIX LOADOUT FIRST"}
            </button>
          </div>
        </footer>

        {/* DESKTOP BOTTOM BAR */}
        <footer className="hidden border-t border-white/[0.06] pt-3 pb-3 flex-shrink-0 lg:flex">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={start}
              disabled={!canStart}
              className="pa-pixel flex items-center gap-2 px-6 py-3 text-[10px] transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: canStart ? "#ff3d8b" : "#2a2f52", color: canStart ? "#05060d" : "#c6d2f2"/30 }}
            >
              <Play className="h-3 w-3" /> {canStart ? "CONFIRM LOADOUT" : "FIX LOADOUT FIRST"}
            </button>
          </div>
        </footer>

        {/* Notice toast */}
        {notice && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pa-panel border border-[#ffd166]/40 bg-[#ffd166]/10 px-4 py-2 animate-slide-up">
            <p className="pa-pixel text-[7px] text-[#ffd166]">{notice}</p>
          </div>
        )}

        {leaving ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#04050b] px-5 py-8">
            <div className="pa-panel pa-fade-up w-full max-w-xl p-7 text-center sm:p-10">
              <p className="pa-pixel text-[8px] tracking-[0.25em] text-[#7af6c8]">STAGE LOADOUT SAVED</p>
              <h2 className="pa-pixel mt-5 text-lg leading-relaxed text-white">{level.name}</h2>
              <p className="mt-4 text-sm tracking-wide text-[#c6d2f2]/55">Your stage-specific weapons, frame, and abilities are ready.</p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                <p className="pa-pixel border border-[#4be3ff]/35 bg-[#4be3ff]/[0.05] px-3 py-3 text-[7px] text-[#4be3ff]">PRIMARY · {WEAPON_TYPES[primary]?.name}</p>
                <p className="pa-pixel border border-[#ff3d8b]/35 bg-[#ff3d8b]/[0.05] px-3 py-3 text-[7px] text-[#ff3d8b]">SECONDARY · {WEAPON_TYPES[secondary]?.name}</p>
              </div>
              <p className="pa-pixel pa-blink mt-6 text-[7px] text-[#c6d2f2]/40">LAUNCHING STAGE...</p>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}