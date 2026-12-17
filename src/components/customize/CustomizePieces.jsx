/**
 * CUSTOMIZE PIECES — loadout screen controls: animated preview, frame picker,
 * armour swatches, weapon picker, ability picker, tab bar, and details panel.
 * Locked items (shop) show a padlock.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Lock } from "lucide-react";
import { drawChar, loadAssets } from "@/game/world";
import { ARMOR_PALETTES, LOCKED_PALETTES } from "@/game/palettes";
import { ABILITIES, ARMOR_RARITY_COLORS, ARMOR_RARITY_ORDER, getArmorPrice, isArmorOwned } from "@/game/core";
import WeaponSprite from "@/components/game/WeaponSprite";

export { ARMOR_PALETTES };

/** Index 0 is always the character's own default colours. */
export function armorIndex(armor, frame) {
  if (!armor) return 0;
  if (frame && armor.body === frame.body) return 0;
  const found = ARMOR_PALETTES.findIndex((palette) => palette.body === armor.body);
  return found >= 0 ? found + 1 : 0;
}

export function SpritePreview({ character, armor, size = 132 }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    loadAssets().then((assets) => {
      if (cancelled) return;
      setReady(true);
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const start = performance.now();
      const render = (now) => {
        const time = (now - start) / 1000;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "rgba(75,227,255,0.08)";
        ctx.beginPath();
        ctx.ellipse(canvas.width / 2, canvas.height - 10, 38, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        drawChar(ctx, assets, character, "idle", time, 6, 8, canvas.width - 12, canvas.height - 22, false, armor);
        raf = requestAnimationFrame(render);
      };
      raf = requestAnimationFrame(render);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [character, armor]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`pa-canvas transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
      style={{ width: size, height: size }}
    />
  );
}

export function CharacterSelect({ characters, index, onSelect, active, lockedIndexes = [] }) {
  return (
    <div className={`border p-3 transition-colors ${active ? "border-[#4be3ff]/70 bg-[#4be3ff]/[0.06]" : "border-[#2a2f52]"}`}>
      <div className="flex items-center justify-between">
        <p className="pa-pixel text-[8px] text-[#c6d2f2]/50">FRAME</p>
        <p className="pa-pixel text-[8px] text-white">
          {index + 1} / {characters.length}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {characters.map((character, i) => {
          const locked = lockedIndexes.includes(i);
          return (
            <button
              key={character.id}
              type="button"
              onClick={() => onSelect(i)}
              className={`relative border px-2 py-2 text-left transition-colors min-h-[44px] ${
                i === index ? "border-[#ff3d8b] bg-[#ff3d8b]/10" : "border-[#2a2f52] hover:border-[#4be3ff]/60"
              } ${locked ? "opacity-60" : ""}`}
            >
              {locked ? <Lock className="absolute right-1 top-1 h-2.5 w-2.5 text-[#ffd166]" /> : null}
              <p className="pa-pixel text-[7px] text-white">{character.name}</p>
              <p className="mt-1 text-[10px] leading-tight text-[#c6d2f2]/45">
                {locked ? "BUY IN SHOP" : character.blurb.split(".")[0]}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const ARMOR_STAT_LABELS = {
  health: "HP",
  energy: "ENERGY",
  speed: "SPEED",
  jump: "JUMP",
  dash: "DASH",
  fireRate: "FIRE RATE",
  damage: "DAMAGE",
};

const ARMOR_MULT_STATS = new Set(["speed", "jump", "dash", "fireRate", "damage"]);

/** Human-readable buff/debuff line, e.g. "HP +50 · SPEED ×0.95". */
export function formatArmorStats(stats, isDebuff = false) {
  if (!stats) return "";
  return Object.entries(stats)
    .map(([key, value]) => {
      const label = ARMOR_STAT_LABELS[key] || key.toUpperCase();
      if (ARMOR_MULT_STATS.has(key)) return `${label} ×${value}`;
      const signed = value > 0 && !isDebuff ? `+${value}` : `${value}`;
      return `${label} ${signed}`;
    })
    .join(" · ");
}

export function armorUnlockHint(piece) {
  if (!piece?.unlock) return "";
  return piece.unlock.kind === "rank"
    ? `RANK ${piece.unlock.value} ON STAGE ${piece.unlock.target}`
    : `COLLECT ${piece.unlock.value} STARS IN STAGE ${piece.unlock.target}`;
}

/** Six rarity buttons (ARMOR_RARITY_ORDER) with per-rarity owned counts. */
export function ArmorRarityButtons({ pieces, save, rarity, onSelect }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Armor rarity">
      {ARMOR_RARITY_ORDER.map((name) => {
        const color = ARMOR_RARITY_COLORS[name] || "#c6d2f2";
        const inRarity = pieces.filter((piece) => piece.rarity === name);
        const ownedInRarity = inRarity.filter((piece) => isArmorOwned(save, piece.id)).length;
        const selected = rarity === name;
        return (
          <button
            key={name}
            type="button"
            onClick={() => onSelect(name)}
            aria-pressed={selected}
            className={`pa-pixel min-h-[44px] min-w-[44px] border px-2 py-1.5 text-[7px] transition-colors ${
              selected ? "text-white" : "border-[#2a2f52] text-[#c6d2f2]/60 hover:border-[#4be3ff]/60 hover:text-white"
            }`}
            style={selected ? { borderColor: color, backgroundColor: `${color}26`, boxShadow: `0 0 12px ${color}33` } : undefined}
          >
            <span style={{ color: selected ? color : undefined }}>{name.toUpperCase()}</span>
            <span className="block text-[6px] opacity-70">{ownedInRarity}/{inRarity.length}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * ARMOR PIECE PICKER — armor pieces grouped by the six rarities
 * (ARMOR_RARITY_ORDER / ARMOR_RARITY_COLORS), one button per rarity.
 * Each piece shows a locked / owned / equipped indicator; owned pieces
 * equip on click, locked pieces (disabled) show shop price or the
 * progression condition when not for sale.
 */
export function ArmorPieceSelect({ pieces, save, equippedArmorId, onEquip, onUnequip, active }) {
  const [rarity, setRarity] = useState(() => {
    const equipped = pieces.find((piece) => piece.id === equippedArmorId);
    if (equipped) return equipped.rarity;
    const firstOwnedRarity = ARMOR_RARITY_ORDER
      .map((name) => pieces.find((piece) => piece.rarity === name && isArmorOwned(save, piece.id)))
      .find(Boolean);
    return firstOwnedRarity?.rarity || ARMOR_RARITY_ORDER[0];
  });
  const ownedCount = useMemo(
    () => pieces.filter((piece) => isArmorOwned(save, piece.id)).length,
    [pieces, save]
  );
  const visible = useMemo(() => {
    const rank = (piece) => {
      if (piece.id === equippedArmorId) return 0;
      if (isArmorOwned(save, piece.id)) return 1;
      return 2;
    };
    return pieces
      .filter((piece) => piece.rarity === rarity)
      .sort((a, b) => rank(a) - rank(b));
  }, [pieces, save, rarity, equippedArmorId]);

  const rarityColor = ARMOR_RARITY_COLORS[rarity] || "#c6d2f2";

  return (
    <div className={`border p-3 transition-colors ${active ? "border-[#4be3ff]/70 bg-[#4be3ff]/[0.06]" : "border-[#2a2f52]"}`}>
      <div className="flex items-center justify-between">
        <p className="pa-pixel text-[8px] text-[#c6d2f2]/50">ARMOR PIECES</p>
        <p className="pa-pixel text-[8px] text-white">{ownedCount}/{pieces.length} OWNED</p>
      </div>
      <div className="mb-3 mt-3">
        <ArmorRarityButtons pieces={pieces} save={save} rarity={rarity} onSelect={setRarity} />
      </div>
      <p className="pa-pixel mb-2 text-[7px]" style={{ color: rarityColor }}>
        {rarity.toUpperCase()} ARMOR · {visible.filter((piece) => isArmorOwned(save, piece.id)).length}/{visible.length} OWNED
      </p>
      <div className="space-y-1.5">
        {onUnequip ? (
          <button
            type="button"
            onClick={onUnequip}
            aria-pressed={!equippedArmorId}
            className={`relative flex min-h-[44px] w-full items-start gap-2.5 border px-2.5 py-2 text-left transition-colors ${
              !equippedArmorId ? "border-[#4be3ff] bg-[#4be3ff]/10" : "border-[#2a2f52] hover:border-[#4be3ff]/50"
            }`}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center border border-[#2a2f52] bg-black/30 text-[10px] text-[#c6d2f2]/60">—</span>
            <span className="min-w-0 flex-1">
              <span className="pa-pixel block text-[8px] text-white">No Armor Piece</span>
              <span className="mt-1 block text-[10px] leading-snug text-[#c6d2f2]/50">Palette colours only — no buffs or debuffs.</span>
            </span>
            <span className={`pa-pixel flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 text-[6px] ${!equippedArmorId ? "text-[#7af6c8]" : "text-[#4be3ff]"}`}>
              {!equippedArmorId ? <><Check className="h-2.5 w-2.5" /> EQUIPPED</> : "EQUIP"}
            </span>
          </button>
        ) : null}
        {visible.map((piece) => {
          const owned = isArmorOwned(save, piece.id);
          const equipped = equippedArmorId === piece.id;
          const price = getArmorPrice(piece.id);
          const rarityColor = ARMOR_RARITY_COLORS[piece.rarity] || "#c6d2f2";
          const buffs = formatArmorStats(piece.buff);
          const debuffs = formatArmorStats(piece.debuff, true);
          return (
            <button
              key={piece.id}
              type="button"
              onClick={() => onEquip(piece)}
              disabled={!owned}
              aria-pressed={equipped}
              aria-label={`${piece.name} armor (${piece.rarity})${equipped ? " (equipped)" : owned ? " (owned)" : " (locked)"}`}
              className={`relative flex min-h-[44px] w-full items-start gap-2.5 border px-2.5 py-2 text-left transition-colors ${
                equipped ? "border-[#4be3ff] bg-[#4be3ff]/10" : "border-[#2a2f52] hover:border-[#4be3ff]/50"
              } ${!owned ? "opacity-60" : ""}`}
            >
              <span
                className="h-8 w-8 shrink-0 border border-[#2a2f52]"
                style={{ background: `linear-gradient(135deg, ${piece.colors.body}, ${piece.colors.accent}, ${piece.colors.glow})` }}
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1">
                  <span className="pa-pixel block text-[8px] text-white">{piece.name}</span>
                  <span className="pa-pixel block text-[6px]" style={{ color: rarityColor }}>{piece.rarity.toUpperCase()}</span>
                </span>
                <span className="mt-1 block text-[10px] leading-snug text-[#c6d2f2]/50">{piece.description}</span>
                {buffs ? <span className="pa-pixel mt-0.5 block text-[6px] text-[#7af6c8]/80">BUFF: {buffs}</span> : null}
                {debuffs ? <span className="pa-pixel block text-[6px] text-[#ff3d8b]/80">DEBUFF: {debuffs}</span> : null}
                {!owned ? (
                  <>
                    <span className="pa-pixel mt-1 block text-[6px] text-[#ffd166]">
                      {price > 0 ? `${price} ORBS · SHOP` : "NOT FOR SALE"}
                    </span>
                    <span className="pa-pixel mt-0.5 block text-[6px] text-[#a78bfa]/70">{armorUnlockHint(piece)}</span>
                  </>
                ) : null}
              </span>
              {equipped ? (
                <span className="pa-pixel flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 text-[6px] text-[#7af6c8]">
                  <Check className="h-2.5 w-2.5" /> EQUIPPED
                </span>
              ) : owned ? (
                <span className="pa-pixel flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 text-[6px] text-[#7af6c8]/80">
                  <Check className="h-2.5 w-2.5" /> OWNED
                </span>
              ) : (
                <span className="pa-pixel flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 text-[6px] text-[#ffd166]">
                  <Lock className="h-2.5 w-2.5" /> LOCKED
                </span>
              )}
            </button>
          );
        })}
        {visible.length === 0 ? (
          <p className="pa-pixel py-4 text-center text-[8px] text-[#c6d2f2]/40">NO ARMOR IN THIS RARITY</p>
        ) : null}
      </div>
    </div>
  );
}

export function ArmorSwatches({ palettes, index, onSelect, active, armor, onColorChange, equippedName = "" }) {
  return (
    <div className={`border p-3 transition-colors ${active ? "border-[#4be3ff]/70 bg-[#4be3ff]/[0.06]" : "border-[#2a2f52]"}`}>
      <div className="flex items-center justify-between">
        <p className="pa-pixel text-[8px] text-[#c6d2f2]/50">CUSTOM RGB PALETTE</p>
        <p className="pa-pixel text-[8px] text-white">{equippedName || palettes[index]?.name}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {palettes.map((palette, i) => (
          <button
            key={palette.name}
            type="button"
            onClick={() => onSelect(i, palette)}
            aria-label={`${palette.name} armor${palette.locked ? " (locked)" : ""}`}
            className={`relative h-9 w-9 border-2 transition-transform min-h-[44px] min-w-[44px] ${
              i === index ? "scale-105 border-white" : "border-transparent hover:scale-105"
            }`}
            style={{ background: `linear-gradient(135deg, ${palette.body}, ${palette.accent}, ${palette.glow || "#fff6c9"})` }}
          >
            {i === index ? <span className="absolute inset-0 border border-[#05060d]" /> : null}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          ["body", "ARMOR"],
          ["accent", "PLATE"],
          ["glow", "GLOW"],
        ].map(([key, label]) => (
          <label key={key} className="flex min-w-0 flex-col gap-1">
            <span className="pa-pixel text-[6px] text-[#c6d2f2]/50">{label}</span>
            <input
              type="color"
              value={armor[key] || "#ffffff"}
              onChange={(event) => onColorChange(key, event.target.value)}
              aria-label={`${label} color`}
              className="h-9 w-full cursor-pointer border border-[#2a2f52] bg-transparent p-1 min-h-[44px]"
            />
            <span className="pa-pixel text-[5px] text-[#c6d2f2]/35">{armor[key]?.toUpperCase()}</span>
          </label>
        ))}
      </div>
      <p className="pa-pixel mt-2 text-[6px] text-[#c6d2f2]/30">
        {Object.keys(LOCKED_PALETTES).length} SHOP PRESETS · CUSTOM COLORS ALWAYS AVAILABLE
      </p>
    </div>
  );
}

export function AbilitySelect({ unlocked, loadout, onToggle, onRankChange, active, focusedId }) {
  const abilities = Object.keys(ABILITIES).filter((id) => Number(unlocked[id]) > 0);

  return (
    <div className={`border p-3 transition-colors ${active ? "border-[#4be3ff]/70 bg-[#4be3ff]/[0.06]" : "border-[#2a2f52]"}`}>
      <div className="flex items-center justify-between">
        <p className="pa-pixel text-[8px] text-[#c6d2f2]/50">ABILITY LOADOUT</p>
        <p className="pa-pixel text-[6px] text-[#7af6c8]/70">{loadout.length} EQUIPPED · NO LIMIT</p>
      </div>
      {abilities.length ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {abilities.map((id) => {
            const ability = ABILITIES[id];
            const unlockedRank = Number(unlocked[id]) || 1;
            const equippedRank = loadout.find((entry) => entry.id === id)?.rank;
            return (
              <div
                key={id}
                className={`border bg-black/20 p-2.5 min-h-[80px] ${
                  focusedId === id ? "border-[#ffd166]/70" : "border-[#2a2f52]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="pa-pixel text-[7px] text-white">{ability.name}</p>
                    <p className="mt-1 text-[10px] leading-snug text-[#c6d2f2]/45">{ability.blurb}</p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={Boolean(equippedRank)}
                    onClick={() => onToggle(id)}
                    className={`pa-pixel shrink-0 border px-2 py-1 text-[6px] min-h-[44px] min-w-[44px] ${
                      equippedRank
                        ? "border-[#7af6c8]/70 bg-[#7af6c8]/10 text-[#7af6c8]"
                        : "border-[#2a2f52] text-[#c6d2f2]/45 hover:border-[#7af6c8]/60"
                    }`}
                  >
                    {equippedRank ? "EQUIPPED" : "EQUIP"}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2].filter((rank) => rank <= unlockedRank).map((rank) => (
                    <button
                      key={rank}
                      type="button"
                      aria-pressed={equippedRank === rank}
                      onClick={() => onRankChange(id, rank)}
                      className={`pa-pixel border px-2 py-1 text-[6px] min-h-[44px] ${
                        equippedRank === rank
                          ? "border-[#4be3ff] text-[#4be3ff]"
                          : "border-[#2a2f52] text-[#c6d2f2]/40 hover:text-white"
                      }`}
                    >
                      RANK {rank}
                    </button>
                  ))}
                  {unlockedRank > 1 ? <span className="pa-pixel text-[5px] text-[#ffd166]/60">RANK 2 UNLOCKED</span> : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-xs tracking-wide text-[#c6d2f2]/40">Select a frame or clear a rift to unlock abilities.</p>
      )}
    </div>
  );
}

function WeaponIcon({ type }) {
  return (
    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center border" style={{ borderColor: type.color, backgroundColor: `${type.color}12` }}>
      <WeaponSprite sprite={type.sprite} size={32} label={`${type.name} weapon`} type={type.type} color={type.color} silhouette={type.silhouette} />
    </span>
  );
}

export function WeaponSelect({ title, value, onChange, active, types, order, lockedIds = [], restrictedIds = [] }) {
  return (
    <div className={`border p-3 transition-colors ${active ? "border-[#4be3ff]/70 bg-[#4be3ff]/[0.06]" : "border-[#2a2f52]"}`}>
      <p className="pa-pixel text-[8px] text-[#c6d2f2]/50">{title}</p>
      <div className="mt-3 space-y-1.5">
        {order.map((id) => {
          const type = types[id];
          const selected = value === id;
          const locked = lockedIds.includes(id);
          const restricted = restrictedIds.includes(id);
          const isMelee = type.type === "melee";
          const ammoLabel = isMelee ? "∞ MELEE" : `${type.clipSize} / ${type.reserveAmmo}`;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative flex w-full items-start gap-2.5 border px-2.5 py-2 text-left transition-colors min-h-[44px] ${
                selected ? "border-[#4be3ff] bg-[#4be3ff]/10" : "border-[#2a2f52] hover:border-[#4be3ff]/50"
              } ${locked || restricted ? "opacity-60" : ""}`}
              disabled={locked || restricted}
            >
              <WeaponIcon type={type} />
              <span className="min-w-0 flex-1">
                <span className="pa-pixel block text-[8px] text-white">
                  {type.name} <span className="text-[#c6d2f2]/35">· {type.type.toUpperCase()}</span>
                </span>
                <span className="mt-1 block text-[11px] leading-snug text-[#c6d2f2]/50">{type.description}</span>
                {locked && type.unlockStage ? (
                  <span className="pa-pixel mt-1 block text-[6px] text-[#c084fc]/90">
                    UNLOCK: {type.unlockTier === "void" ? `VOID RANK (100) ON VOID STAGE ${type.unlockStage}` : type.unlockTier === "ssRifts" ? `SS RANK + ALL 3 RIFTS ON VOID STAGE ${type.unlockStage}` : `SS RANK ON VOID STAGE ${type.unlockStage}`}
                  </span>
                ) : null}
                <span className="pa-pixel mt-1 block text-[6px] text-[#7af6c8]/70">
                  {ammoLabel} · {type.damage} DMG · {type.fireRate?.toFixed(2) || "—"} Hz
                </span>
              </span>
              {locked ? (
                <span className="pa-pixel flex shrink-0 items-center gap-1 text-[6px] text-[#c084fc] min-h-[44px] min-w-[44px]">
                  <Lock className="h-2.5 w-2.5" /> {type.unlockStage ? `VOID ${type.unlockStage}` : "SHOP"}
                </span>
              ) : restricted ? (
                <span className="pa-pixel flex shrink-0 items-center gap-1 text-[6px] text-[#ff3d8b] min-h-[44px] min-w-[44px]">
                  <Lock className="h-2.5 w-2.5" /> RESTRICTED
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * LOADOUT TABS — Horizontal tab bar for mobile/desktop
 */
export function LoadoutTabs({ tabs, activeIndex, onChange, isMobile = false, compact = false }) {
  return (
    <div className={`flex ${isMobile ? "overflow-x-auto gap-1" : "flex-col gap-1"} pb-${compact ? "1" : "2"}`}>
      {tabs.map((tab, i) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(i)}
          className={`flex ${isMobile ? "shrink-0" : "w-full"} items-center gap-2 border px-${compact ? "2" : "3"} py-${compact ? "1" : "2"} text-left transition-colors min-h-[44px] ${
            i === activeIndex
              ? "border-[#4be3ff] bg-[#4be3ff]/10 text-white"
              : "border-[#2a2f52] text-[#c6d2f2]/60 hover:border-[#4be3ff]/60 hover:text-white"
          }`}
        >
          {isMobile ? (
            <span className="pa-pixel text-[7px] text-white">{tab.label}</span>
          ) : (
            <>
              <span className="pa-pixel text-[8px] w-8 text-center">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="pa-pixel flex-1 text-[8px]">{tab.label}</span>
              <ChevronRight className="h-3 w-3 text-[#4be3ff] opacity-0 group-hover:opacity-100 transition-opacity" />
            </>
          )}
        </button>
      ))}
    </div>
  );
}

/**
 * LOADOUT DETAILS — Right panel showing preview and stats for current tab
 */
export function LoadoutDetails({
  tab,
  frame,
  armor,
  primary,
  secondary,
  abilityLoadout,
  unlockedAbilities,
  abilityIds,
  dual,
  maxHealth,
  notice,
  equippedArmorPiece = null,
  WEAPON_TYPES,
  ABILITIES,
  CHARACTERS,
}) {
  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-4">
      {/* Character Preview */}
      {(tab === "frame" || tab === "armor") && (
        <div className="relative flex flex-col items-center border border-[#2a2f52] bg-[#070a18] p-4">
          <div className="absolute inset-0 opacity-25 pa-bg-tile pa-bg-tile--purple" />
          <SpritePreview character={frame.prefix} armor={armor} size={180} />
          <div className="relative mt-2 h-2 w-24 bg-[#1b2140] shadow-[0_0_20px_rgba(75,227,255,0.4)]" />
          <div className="mt-3 text-center">
            <p className="pa-pixel text-[12px] text-white">{frame.name}</p>
            <p className="mt-1 text-sm leading-snug tracking-wide text-[#c6d2f2]/55">{frame.blurb}</p>
          </div>
          {equippedArmorPiece ? (
            <div className="relative mt-3 w-full border border-[#2a2f52] bg-black/20 p-2.5 text-left">
              <p className="pa-pixel text-[7px]" style={{ color: ARMOR_RARITY_COLORS[equippedArmorPiece.rarity] || "#c6d2f2" }}>
                {equippedArmorPiece.rarity.toUpperCase()} ARMOR · EQUIPPED
              </p>
              <p className="pa-pixel mt-1 text-[9px] text-white">{equippedArmorPiece.name}</p>
              <p className="mt-1 text-[10px] leading-snug text-[#c6d2f2]/50">{equippedArmorPiece.description}</p>
              {formatArmorStats(equippedArmorPiece.buff) ? (
                <p className="pa-pixel mt-1 text-[6px] text-[#7af6c8]/80">BUFF: {formatArmorStats(equippedArmorPiece.buff)}</p>
              ) : null}
              {formatArmorStats(equippedArmorPiece.debuff, true) ? (
                <p className="pa-pixel mt-0.5 text-[6px] text-[#ff3d8b]/80">DEBUFF: {formatArmorStats(equippedArmorPiece.debuff, true)}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      {/* Weapon Previews */}
      {tab === "primary" && <WeaponPreview weapon={WEAPON_TYPES[primary]} slot="PRIMARY" />}
      {tab === "secondary" && <WeaponPreview weapon={WEAPON_TYPES[secondary]} slot="SECONDARY" />}

      {/* Ability Preview */}
      {tab === "abilities" && abilityIds.length && (
        <AbilityPreview
          ability={ABILITIES[abilityIds[0]]}
          unlockedRank={Number(unlockedAbilities[abilityIds[0]]) || 1}
          equippedRank={abilityLoadout.find((e) => e.id === abilityIds[0])?.rank}
        />
      )}

      {/* Deployment Summary */}
      <div className="border border-[#2a2f52] bg-black/20 p-3 mt-auto">
        <p className="pa-pixel text-[8px] text-[#4be3ff]/70">DEPLOYMENT</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] tracking-wide text-[#c6d2f2]/65">
          <span className="border border-[#4be3ff]/40 px-2 py-1 text-[#4be3ff]">
            PRIMARY · {WEAPON_TYPES[primary]?.name}
          </span>
          <span className="border border-[#ff3d8b]/40 px-2 py-1 text-[#ff3d8b]">
            SECONDARY · {WEAPON_TYPES[secondary]?.name}
          </span>
          {equippedArmorPiece ? (
            <span className="border border-[#7af6c8]/40 px-2 py-1 text-[#7af6c8]">
              ARMOR · {equippedArmorPiece.name}
            </span>
          ) : null}
          <span className="pa-pixel text-[7px] text-[#7af6c8]">{maxHealth} HP</span>
        </div>
        {dual && (
          <p className="pa-pixel mt-2 flex items-center gap-1.5 text-[7px] text-[#ffd166]">
            <span className="h-3 w-3">◆</span> DUAL WIELD: 1.5× FIRE RATE · +20% DMG · 65% AMMO · 900 HP
          </p>
        )}
        {notice && <p className="pa-pixel mt-2 text-[7px] text-[#ff3d8b]">{notice}</p>}
      </div>
    </div>
  );
}

/**
 * WEAPON PREVIEW — Detailed view for primary/secondary weapon
 */
export function WeaponPreview({ weapon, slot }) {
  if (!weapon) return null;

  const isMelee = weapon.type === "melee";
  const typeLabel = weapon.type.toUpperCase();
  const fireRateLabel = weapon.fireRate ? `${weapon.fireRate.toFixed(2)} Hz` : "—";
  const ammoLabel = isMelee
    ? "∞ MELEE"
    : `${weapon.clipSize} / ${weapon.reserveAmmo} (${weapon.maxAmmo} TOTAL)`;
  const reloadLabel = isMelee ? "N/A" : `${weapon.reloadTime}s`;
  const specialLabel = weapon.signature && weapon.signature !== "none"
    ? weapon.signature.replace(/([A-Z])/g, " $1").trim()
    : "None";

  return (
    <div className="border border-[#2a2f52] bg-black/20 p-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-16 w-16 shrink-0 place-items-center border" style={{ borderColor: weapon.color, backgroundColor: `${weapon.color}12` }}>
          <WeaponSprite sprite={weapon.sprite} size={48} label={`${weapon.name} weapon`} type={weapon.type} color={weapon.color} silhouette={weapon.silhouette} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="pa-pixel text-[8px] text-[#4be3ff]/70">{slot} WEAPON</p>
          <p className="pa-pixel mt-1 text-[11px] text-white">{weapon.name}</p>
          <p className="mt-1 text-[10px] leading-snug text-[#c6d2f2]/50">{weapon.description}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[9px]">
            <span className="text-[#c6d2f2]/50">TYPE</span>
            <span className="pa-pixel text-[#4be3ff] text-right">{typeLabel}</span>
            <span className="text-[#c6d2f2]/50">RANGE</span>
            <span className="pa-pixel text-[#4be3ff] text-right">{weapon.range}</span>
            <span className="text-[#c6d2f2]/50">DAMAGE</span>
            <span className="pa-pixel text-[#ffd166] text-right">{weapon.damage}</span>
            <span className="text-[#c6d2f2]/50">FIRE RATE</span>
            <span className="pa-pixel text-[#a78bfa] text-right">{fireRateLabel}</span>
            <span className="text-[#c6d2f2]/50">AMMO (CLIP / RESERVE)</span>
            <span className="pa-pixel text-[#7af6c8] text-right">{ammoLabel}</span>
            <span className="text-[#c6d2f2]/50">RELOAD</span>
            <span className="pa-pixel text-[#ff3d8b] text-right">{reloadLabel}</span>
            <span className="text-[#c6d2f2]/50">SPECIAL</span>
            <span className="pa-pixel text-[#ffd166] text-right">{specialLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ABILITY PREVIEW — Detailed view for ability
 */
export function AbilityPreview({ ability, unlockedRank, equippedRank }) {
  if (!ability) return null;

  return (
    <div className="border border-[#2a2f52] bg-black/20 p-3">
      <p className="pa-pixel text-[8px] text-[#4be3ff]/70">ABILITY DETAILS</p>
      <p className="pa-pixel mt-1 text-[11px] text-white">{ability.name}</p>
      <p className="mt-1 text-[10px] leading-snug text-[#c6d2f2]/50">{ability.blurb}</p>
      <div className="mt-2 grid grid-cols-2 gap-2 text-[9px]">
        <span className="text-[#c6d2f2]/50">UNLOCKED RANK</span>
        <span className="pa-pixel text-[#ffd166] text-right">{unlockedRank}</span>
        <span className="text-[#c6d2f2]/50">EQUIPPED</span>
        <span className="pa-pixel text-[#7af6c8] text-right">{equippedRank ? `RANK ${equippedRank}` : "NO"}</span>
        <span className="text-[#c6d2f2]/50">TYPE</span>
        <span className="pa-pixel text-[#a78bfa] text-right">{ability.type || "PASSIVE"}</span>
        <span className="text-[#c6d2f2]/50">ENERGY COST</span>
        <span className="pa-pixel text-[#4be3ff] text-right">{ability.energyCost || 0}</span>
      </div>
    </div>
  );
}