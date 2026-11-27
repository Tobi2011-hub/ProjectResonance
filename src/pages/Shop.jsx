/**
 * SHOP — Orb Exchange with no-scroll layout.
 * Desktop: 3-column (Categories | Items | Details)
 * Mobile: Tabbed single-column with bottom tab bar
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Gem, ChevronRight } from "lucide-react";
import { PixelBackdrop } from "@/components/game/GameUI";
import PixelFontText from "@/components/game/PixelFontText";
import ShopCard from "@/components/shop/ShopCard";
import { loadSave, sfx } from "@/game/core";
import { buildShop, buyItem, ORBS_PER_STAGE, ORBS_PER_STAR } from "@/game/shop";
import { SpritePreview } from "@/components/customize/CustomizePieces";
import { CHARACTERS, WEAPON_TYPES } from "@/game/core";

const TABS = [
  { id: "frames", label: "FRAMES", icon: "character" },
  { id: "weapons", label: "WEAPONS", icon: "weapon" },
  { id: "armor", label: "ARMOR", icon: "armor" },
];

export default function Shop() {
  const navigate = useNavigate();
  const [save, setSave] = useState(() => loadSave());
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    if (!save) navigate("/customize?new=1");
  }, [save, navigate]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 2400);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!save) return null;
  const items = buildShop(save);
  const orbs = save.orbs || 0;

  const handleBuy = (item) => {
    const result = buyItem(item);
    if (result.ok) {
      sfx("select");
      setSave(result.save);
    } else {
      sfx("hurt");
    }
    setNotice(result.message);
  };

  // Filter items by category
  const categoryItems = {
    frames: items.filter((i) => i.kind === "character"),
    weapons: items.filter((i) => i.kind === "weapon"),
    armor: items.filter((i) => i.kind === "armor"),
  };

  const currentTabId = TABS[activeTab].id;
  const currentItems = categoryItems[currentTabId];

  return (
    <div className="pa-root relative min-h-screen overflow-hidden">
      <PixelBackdrop variant="purple" theme={save?.settings?.backgrounds?.shop} />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-3 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => navigate("/world")}
            className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/50 transition-colors hover:text-white shrink-0"
          >
            <ArrowLeft className="h-3 w-3" /> WORLD MAP
          </button>
          <div className="flex items-center gap-2 border border-[#ffd166]/40 bg-[#ffd166]/10 px-3 py-1.5 shrink-0">
            <Gem className="h-3.5 w-3.5 text-[#ffd166]" />
            <PixelFontText text={String(orbs)} className="text-[10px] text-[#ffd166]" spacing={0.04} />
            <PixelFontText text="ORBS" className="text-[6px] text-[#ffd166]/60" spacing={0.04} />
          </div>
        </header>

        <main className="grid flex-1 gap-3 py-3 min-h-0 lg:grid-cols-[200px_1fr_280px]">
          {/* LEFT PANEL — Category Tabs (Desktop only) */}
          <aside className="pa-panel flex flex-col p-3 min-h-0 lg:overflow-y-auto hidden lg:flex">
            <div className="flex items-center justify-between mb-3">
              <p className="pa-pixel text-[8px] text-[#4be3ff]/70">CATEGORIES</p>
              <span className="pa-pixel text-[7px] text-[#c6d2f2]/40">
                {currentItems.length} ITEMS
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {TABS.map((tab, i) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(i)}
                  className={`flex items-center gap-2 border px-3 py-2 text-left transition-colors min-h-[44px] ${
                    i === activeTab
                      ? "border-[#4be3ff] bg-[#4be3ff]/10 text-white"
                      : "border-[#2a2f52] text-[#c6d2f2]/60 hover:border-[#4be3ff]/60 hover:text-white"
                  }`}
                >
                  <span className="pa-pixel text-[8px] w-8 text-center">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="pa-pixel flex-1 text-[8px]">{tab.label}</span>
                  <span className="pa-pixel text-[7px] text-[#ffd166]">
                    {categoryItems[tab.id].filter((it) => it.owned).length}/{categoryItems[tab.id].length}
                  </span>
                  <ChevronRight className="h-3 w-3 text-[#4be3ff] opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
            <div className="mt-4 border-t border-[#2a2f52] pt-3 space-y-2 text-[10px]">
              <p className="flex items-center gap-2 text-[#c6d2f2]/65">
                <Gem className="h-3 w-3 text-[#ffd166]" /> {ORBS_PER_STAGE} ORBS PER STAGE
              </p>
              <p className="flex items-center gap-2 text-[#c6d2f2]/65">
                <Gem className="h-3 w-3 text-[#ffd166]" /> {ORBS_PER_STAR} PER STAR
              </p>
            </div>
          </aside>

          {/* CENTER PANEL — Items Grid (always visible) */}
          <section className="pa-panel flex flex-col p-3 min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <p className="pa-pixel text-[8px] text-[#4be3ff]/70">{TABS[activeTab].label}</p>
              <span className="pa-pixel text-[7px] text-[#c6d2f2]/40">
                {currentItems.filter((i) => i.owned).length}/{currentItems.length} OWNED
              </span>
            </div>
            <div className="flex-1 overflow-y-auto pr-1">
              <div className="grid gap-3 sm:grid-cols-2">
                {currentItems.map((item) => (
                  <ShopCard key={item.id} item={item} orbs={orbs} onBuy={handleBuy} />
                ))}
                {currentItems.length === 0 && (
                  <div className="col-span-2 text-center py-8">
                    <p className="pa-pixel text-[10px] text-[#c6d2f2]/40">NO ITEMS IN THIS CATEGORY</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* RIGHT PANEL — Item Details / Preview (Desktop only) */}
          <aside className="pa-panel flex flex-col p-3 min-h-0 lg:overflow-y-auto hidden lg:flex">
            <div className="flex items-center justify-between mb-3">
              <p className="pa-pixel text-[8px] text-[#4be3ff]/70">DETAILS</p>
              <span className="pa-pixel text-[7px] text-[#c6d2f2]/40">PREVIEW</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4">
              {/* Preview for first item or selected item */}
              {currentItems.length > 0 && (
                <>
                  {currentItems.map((item, idx) => (
                    <ShopItemPreview
                      key={item.id}
                      item={item}
                      save={save}
                      isFirst={idx === 0}
                      WEAPON_TYPES={WEAPON_TYPES}
                      CHARACTERS={CHARACTERS}
                    />
                  ))}
                </>
              )}
              {notice && (
                <div className="border border-[#ffd166]/40 bg-[#ffd166]/10 p-3">
                  <PixelFontText text={notice} className="text-[8px] text-[#ffd166]" spacing={0.04} />
                </div>
              )}
            </div>
          </aside>
        </main>

        {/* MOBILE BOTTOM BAR */}
        <footer className="border-t border-white/[0.06] pt-3 pb-3 flex-shrink-0 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-1 overflow-x-auto">
              {TABS.map((tab, i) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(i)}
                  className={`pa-pixel flex shrink-0 items-center gap-1 border px-2 py-1 text-[7px] transition-colors min-h-[44px] ${
                    i === activeTab
                      ? "border-[#4be3ff] bg-[#4be3ff]/10 text-white"
                      : "border-[#2a2f52] text-[#c6d2f2]/60 hover:border-[#4be3ff]/60"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate("/customize")}
              className="pa-pixel flex-1 items-center justify-center gap-2 px-4 py-2 text-[8px] border border-[#4be3ff]/50 text-[#4be3ff] hover:border-[#4be3ff] min-h-[44px]"
            >
              LOADOUT
            </button>
          </div>
        </footer>

        {/* DESKTOP BOTTOM BAR */}
        <footer className="hidden border-t border-white/[0.06] pt-3 pb-3 flex-shrink-0 lg:flex">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/customize")}
              className="pa-pixel flex items-center gap-2 px-4 py-2 text-[8px] border border-[#4be3ff]/50 text-[#4be3ff] hover:border-[#4be3ff] min-h-[44px]"
            >
              LOADOUT
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

/**
 * SHOP ITEM PREVIEW — Shows preview and details for a shop item
 */
function ShopItemPreview({ item, save, isFirst, WEAPON_TYPES, CHARACTERS }) {
  // Only show first item or we could add selection state
  if (!isFirst) return null;

  if (item.kind === "character") {
    const char = CHARACTERS[item.value];
    return (
      <div className="relative flex flex-col items-center border border-[#2a2f52] bg-[#070a18] p-4">
        <div className="absolute inset-0 opacity-25 pa-bg-tile pa-bg-tile--purple" />
        <SpritePreview character={char.prefix} armor={{ body: char.body, accent: char.accent, glow: char.glow }} size={160} />
        <div className="relative mt-2 h-2 w-24 bg-[#1b2140] shadow-[0_0_20px_rgba(75,227,255,0.4)]" />
        <div className="mt-3 text-center">
          <p className="pa-pixel text-[11px] text-white">{item.name.toUpperCase()}</p>
          <p className="mt-1 text-sm leading-snug tracking-wide text-[#c6d2f2]/55">{char.blurb}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[9px]">
          <span className="text-[#c6d2f2]/50">HEALTH</span>
          <span className="pa-pixel text-[#7af6c8] text-right">{char.health}</span>
          <span className="text-[#c6d2f2]/50">SPEED</span>
          <span className="pa-pixel text-[#4be3ff] text-right">{char.speed}</span>
          <span className="text-[#c6d2f2]/50">DASH</span>
          <span className="pa-pixel text-[#ffd166] text-right">{char.dash}</span>
          <span className="text-[#c6d2f2]/50">STARTING ABILITY</span>
          <span className="pa-pixel text-[#a78bfa] text-right">{char.startingAbility}</span>
        </div>
        <p className="pa-pixel mt-3 text-[7px] text-[#c6d2f2]/30">
          {item.owned ? "OWNED" : `${item.price} ORBS TO UNLOCK`}
        </p>
      </div>
    );
  }

  if (item.kind === "weapon") {
    const weapon = WEAPON_TYPES[item.value];
    return (
      <div className="border border-[#2a2f52] bg-black/20 p-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-16 w-16 shrink-0 place-items-center border" style={{ borderColor: weapon.color, backgroundColor: `${weapon.color}12` }}>
            <span className="text-3xl">{weapon.sprite || "⚔"}</span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="pa-pixel text-[8px] text-[#4be3ff]/70">WEAPON SYSTEM</p>
            <p className="pa-pixel mt-1 text-[11px] text-white">{item.name.toUpperCase()}</p>
            <p className="mt-1 text-[10px] leading-snug text-[#c6d2f2]/50">{item.description}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[9px]">
              <span className="text-[#c6d2f2]/50">RANGE</span>
              <span className="pa-pixel text-[#4be3ff] text-right">{weapon.range}</span>
              <span className="text-[#c6d2f2]/50">DAMAGE</span>
              <span className="pa-pixel text-[#ffd166] text-right">{weapon.damage}</span>
              <span className="text-[#c6d2f2]/50">AMMO</span>
              <span className="pa-pixel text-[#7af6c8] text-right">{weapon.maxAmmo ? `${weapon.maxAmmo} SHOTS` : "∞ MELEE"}</span>
              <span className="text-[#c6d2f2]/50">FIRE RATE</span>
              <span className="pa-pixel text-[#a78bfa] text-right">{weapon.fireRate?.toFixed(2) || "AUTO"} Hz</span>
            </div>
          </div>
        </div>
        <p className="pa-pixel mt-3 text-[7px] text-[#c6d2f2]/30">
          {item.owned ? "OWNED" : `${item.price} ORBS TO UNLOCK`}
        </p>
      </div>
    );
  }

  if (item.kind === "armor") {
    return (
      <div className="relative flex flex-col items-center border border-[#2a2f52] bg-[#070a18] p-4">
        <div className="absolute inset-0 opacity-25 pa-bg-tile pa-bg-tile--purple" />
        <div className="grid h-16 w-16 place-items-center rounded-full border border-[#2a2f52]">
          <div className="absolute inset-0 rounded-full" style={{ background: `linear-gradient(135deg, ${item.swatch[0]}, ${item.swatch[1]}, ${item.swatch[2] || "#fff6c9"})` }} />
        </div>
        <div className="relative mt-2 h-2 w-24 bg-[#1b2140] shadow-[0_0_20px_rgba(75,227,255,0.4)]" />
        <div className="mt-3 text-center">
          <p className="pa-pixel text-[11px] text-white">{item.name.toUpperCase()}</p>
          <p className="mt-1 text-sm leading-snug tracking-wide text-[#c6d2f2]/55">{item.description}</p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-[9px]">
          <span className="text-[#c6d2f2]/50">ARMOR</span>
          <span className="pa-pixel text-right" style={{ color: item.swatch[0] }}>{item.swatch[0]}</span>
          <span className="text-[#c6d2f2]/50">PLATE</span>
          <span className="pa-pixel text-right" style={{ color: item.swatch[1] }}>{item.swatch[1]}</span>
          <span className="text-[#c6d2f2]/50">GLOW</span>
          <span className="pa-pixel text-right" style={{ color: item.swatch[2] || "#fff6c9" }}>{item.swatch[2] || "#fff6c9"}</span>
        </div>
        <p className="pa-pixel mt-3 text-[7px] text-[#c6d2f2]/30">
          {item.owned ? "OWNED" : `${item.price} ORBS TO UNLOCK`}
        </p>
      </div>
    );
  }

  return null;
}