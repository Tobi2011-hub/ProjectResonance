// ShopCard — Individual shop item display component.
// Renders a single shop listing with: art swatch, item name, description, price in orbs,
// and buy button with affordance states (owned, affordable, need orbs).
// DEPENDS ON: ./lucide-react (Check, Gem icons),
//           ./game/core (WEAPONS for weapon sprite lookup),
//           ./components/game/WeaponSprite (weapon sprite rendering)
// DEFAULT AFFORDANCE STATE:
// Determines button visual state based on item ownership and orb affordability.
// @param orbs — Current orb count from save state
// @param item — Shop item object with price and owned boolean
// @returns 'owned' | 'affordable' | 'needOrbs' — used for button styling and text
//
// Affordance logic:
//   - item.owned: Always shows as owned state regardless of orbs
//   - affordable: orbs >= item.price and not owned
//   - needOrbs: orbs < item.price and not owned
//
//
// Props:
// ITEM RENDERING:
// Renders the shop item UI consisting of:
// - Left panel: Item sprite/art with gradient background
// - Right panel: Item name, kind classification, description
// - Bottom panel: Price display and buy button with affordance states
//
// Left panel gradient: Linear gradient from swatch[0]35 to swatch[1]20
// creates a subtle color transition effect for the art swatch.
//
// Right panel content by kind:
// PURCHASE HANDLING:
// Called when buy button is clicked. Passes the item object to the parent
// component's onBuy handler for purchase processing.
//
// The onBuy callback is expected to handle:
//   - Deducting orbs from save state
//   - Marking item as owned in save state
//   - Potentially unlocking related content (frames, palettes, weapons)
//
// Purchase flow is managed at the parent level (typically Shop or ShopPage component)
// and is not implemented within this component to maintain separation of concerns.
//
// BUTTON AFFORDANCE CONDITIONS:
// Evaluates three possible states for the buy button based on item ownership and orb count:
// 
//   item.owned — Item already purchased
//     → Shows "OWNED" checkmark, disabled button with border/color styling indicating ownership
//
//   affordable — Player can purchase (not owned AND orbs >= price)
//     → Shows "BUY" button with gold bg (#ffd166) and text (#05060d)
//     → Hover state: bg:#ffe08a (lighter gold)
//
//   needOrbs — Player cannot purchase (not owned AND orbs < price)
//     → Shows "NEED ORBS" button with disabled styling
//     → Border: #2a2f52, text: #c6d2f2/25 (dimmed)
//     → Cursor: not-allowed
//
// Button text labels:
//   - OWNED: When item already purchased
//   - BUY: When player can afford the item
//   - NEED ORBS: When player cannot afford the item
//
//   - weapon: Weapon sprite via WeaponSprite component
//   - character: "PLAYABLE FRAME" label
//   - armor: "ARMOR PALETTE" label
//
// Bottom panel shows price in gems (Gem icon) and buy button.
// Button text and styling varies by affordance state.
//
//   item — Shop item object with fields: kind (weapon/character/armor), value, name, description, price, swatch (gradient colors), owned boolean
//   orbs — Current orb count for affordance checking
//   onBuy — Callback function called when buy button is clicked, passes the item object
//
// Visual states:
//   - owned: Item already purchased, shows checkmark and disabled button
//   - affordable: Player has enough orbs, shows BUY button with gold gradient
//   - need orbs: Player lacks orbs, shows NEED ORBS button with disabled styling
//
// Kind types:
//   - "weapon": Weapon sprite rendered via WeaponSprite component
//   - "character": Frame/character description shown
//   - "armor": Palette/armor description shown
//
import { Check, Gem } from "lucide-react";
import { WEAPONS } from "@/game/core";
import WeaponSprite from "@/components/game/WeaponSprite";

/** One shop listing: art swatch, name, price and the buy button. */
export default function ShopCard({ item, orbs, onBuy }) {
  const forSale = item.price > 0;
  const affordable = forSale && orbs >= item.price;
  return (
    <div
      className={`relative border p-4 transition-colors ${
        item.owned ? "border-[#7af6c8]/40 bg-[#7af6c8]/[0.06]" : "border-[#2a2f52] bg-[#0a0c1c]/60"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center border-2 border-[#05060d]" style={{ background: `linear-gradient(135deg, ${item.swatch[0]}35, ${item.swatch[1]}20)` }}>
          {item.kind === "weapon" ? <WeaponSprite sprite={WEAPONS[item.value]?.sprite} size={40} label={`${item.name} weapon`} /> : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="pa-pixel text-[8px] text-white">{item.name.toUpperCase()}</p>
          <p className="pa-pixel mt-1 text-[6px] text-[#4be3ff]/70">
            {item.kind === "character" ? "PLAYABLE FRAME" : item.kind === "weapon" ? "WEAPON SYSTEM" : "ARMOR PALETTE"}
          </p>
          <p className="mt-2 text-[11px] leading-snug tracking-wide text-[#c6d2f2]/50">{item.description}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#2a2f52] pt-3">
        {item.owned ? (
          <span className="pa-pixel flex items-center gap-1 text-[7px] text-[#7af6c8]">
            <Check className="h-3 w-3" /> OWNED
          </span>
        ) : (
          <span className="pa-pixel flex items-center gap-1 text-[7px] text-[#ffd166]">
            <Gem className="h-3 w-3" /> {forSale ? item.price : "RANK ONLY"}
          </span>
        )}
        <button
          type="button"
          disabled={item.owned || !affordable}
          onClick={() => onBuy(item)}
          className={`pa-pixel px-3 py-2 text-[7px] transition-colors ${
            item.owned
              ? "cursor-default border border-[#7af6c8]/30 text-[#7af6c8]/60"
              : affordable
              ? "bg-[#ffd166] text-[#05060d] hover:bg-[#ffe08a]"
              : "cursor-not-allowed border border-[#2a2f52] text-[#c6d2f2]/25"
          }`}
        >
          {item.owned ? "OWNED" : !forSale ? "RANK ONLY" : affordable ? "BUY" : "NEED ORBS"}
        </button>
      </div>
    </div>
  );
}
