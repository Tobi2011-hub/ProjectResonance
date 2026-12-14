# Missing Assets Documentation

This file documents the 18 image assets referenced in the game's asset manifest (`src/game/world.js`) that are currently missing from the repository. The game now uses canvas-generated fallbacks for these assets, but proper art should replace them.

## Summary

| Category | Count | Status |
|----------|-------|--------|
| Theme Backgrounds | 7 | Fallback: Solid color with label |
| Terrain | 1 | Fallback: Checkerboard pattern |
| Checkpoint/Exit Items | 4 | Fallback: Procedural sprites |
| Traps/Hazards | 3 | Fallback: Procedural sprites |
| FX/Particles | 3 | Fallback: Simple shapes |

**Total: 18 missing files**

---

## 1. Theme Backgrounds (7 files)

**Path:** `public/game/bg/{blue,purple,green,brown,gray,pink,yellow}.png`  
**Manifest keys:** `bg_blue`, `bg_purple`, `bg_green`, `bg_brown`, `bg_gray`, `bg_pink`, `bg_yellow`  
**Expected size:** 512×384 px (or similar 4:3 ratio)  
**Purpose:** Full-screen parallax background images for each world theme. Currently NOT USED in rendering — the game uses procedural parallax layers instead. If art is provided, consider integrating them as a base layer behind the procedural effects.

| File | Theme | Palette | Suggested Style |
|------|-------|---------|-----------------|
| `blue.png` | Orbital Station | Cool blues, teals | Sci-fi station ruins, starfield |
| `purple.png` | Void Rift | Purples, magentas | Cosmic void, energy ribbons |
| `green.png` | (unused) | Greens | Overgrown ruins, nature reclaiming |
| `brown.png` | Eclipse Desert | Browns, oranges | Desert dunes, eclipse sky |
| `gray.png` | (unused) | Grays | Industrial, concrete, steel |
| `pink.png` | Eclipse Heart | Pinks, reds | Corrupted core, ash, embers |
| `yellow.png` | (unused) | Yellows, golds | Ancient ruins, golden hour |

> **Note:** Only `blue`, `purple`, `brown`, `pink` themes are actively used (mapped to `orbital`, `void`, `eclipse`, `postgame` worlds). `green`, `gray`, `yellow` are defined in `THEMES` array but not mapped to world themes.

---

## 2. Terrain (1 file)

**Path:** `public/game/terrain.png`  
**Manifest key:** `terrain`  
**Expected size:** 32×32 px (tileable)  
**Purpose:** Tile texture for ground/platforms. Currently NOT USED — terrain is drawn with colored rectangles from palette colors. If provided, would replace procedural tile drawing in `drawTerrain()`.

---

## 3. Checkpoint / Exit Items (4 files)

**Path:** `public/game/items/{checkpoint_off,checkpoint_on,exit,exit_on}.png`  
**Manifest keys:** `checkpoint_off`, `checkpoint_on`, `exit`, `exit_on`  
**Status:** **ACTUALLY USED** — `checkpoint_off` and `checkpoint_on` are rendered in `drawItems()`. Exit images are loaded but exit is drawn procedurally.

### `checkpoint_off.png`
- **Size:** 44×44 px (rendered at 44×44)
- **Purpose:** Inactive checkpoint flag (red flag down)
- **Fallback:** Gray pole with red triangular flag

### `checkpoint_on.png`
- **Size:** 1664×64 px (26 frames × 64×64, horizontal strip)
- **Purpose:** Animated checkpoint flag (green flag waving up over 26 frames)
- **Animation:** Frame 0 = flag down, Frame 25 = flag fully up + glow
- **Fallback:** Procedural animation from red down → green up with glow

### `exit.png` / `exit_on.png`
- **Size:** 64×96 px (door shape)
- **Purpose:** Level exit door (inactive/active states)
- **Status:** Loaded but NOT USED — exit drawn with canvas primitives in `drawItems()`
- **Fallback:** Simple door shape (gray/green)

---

## 4. Traps / Hazards (3 files)

**Path:** `public/game/traps/{spikes,saw,fire}.png`  
**Manifest keys:** `spikes`, `saw`, `fire`  
**Status:** Loaded but NOT USED — all hazards drawn with canvas primitives in `drawHazards()`

### `spikes.png`
- **Size:** 128×32 px (8 spikes × 16×32 each) or tileable 16×32
- **Purpose:** Spike trap strips

### `saw.png`
- **Size:** 64×64 px (circular saw blade)
- **Purpose:** Rotating saw hazard

### `fire.png`
- **Size:** 128×32 px (4 frames × 32×32 horizontal strip)
- **Purpose:** Animated fire trap

---

## 5. FX / Particles (3 files)

**Path:** `public/game/fx/{confetti,dust,shadow}.png`  
**Manifest keys:** `confetti`, `dust`, `shadow`  
**Status:** Loaded but NOT USED anywhere in rendering code

### `confetti.png`
- **Size:** 32×32 px (6 color variants in 2×3 grid)
- **Purpose:** Confetti particles for celebrations

### `dust.png`
- **Size:** 16×16 px (single particle)
- **Purpose:** Dust puff particles

### `shadow.png`
- **Size:** 64×16 px (elliptical gradient)
- **Purpose:** Character/projectile shadow blob

---

## Implementation Notes

### Current Fallback System
The `loadImage()` function in `src/game/world.js` now generates canvas-based fallbacks for any asset that fails to load. This eliminates 404 errors and ensures the game never crashes from missing images.

### To Replace Fallbacks with Real Art
1. Place properly named PNG files in the correct `public/game/` subdirectory
2. Rebuild (`npm run build`) — Vite will copy them to `dist/game/`
3. The game will automatically use the real images (fallbacks only trigger on load failure)

### Asset Validation
Run the game with `?validate` query parameter (to be implemented) to log all asset loads and verify no fallbacks are active in production.

---

## Priority for Art Creation

| Priority | Assets | Reason |
|----------|--------|--------|
| **HIGH** | `checkpoint_off.png`, `checkpoint_on.png` | Actually rendered in-game, visible to players |
| **MEDIUM** | `bg_blue.png`, `bg_purple.png`, `bg_brown.png`, `bg_pink.png` | Could enhance visual identity of 4 main worlds |
| **LOW** | `terrain.png`, `exit.png`, `exit_on.png` | Would replace procedural drawing, minor visual upgrade |
| **NONE** | `spikes.png`, `saw.png`, `fire.png`, `confetti.png`, `dust.png`, `shadow.png`, `bg_green.png`, `bg_gray.png`, `bg_yellow.png` | Not used in current rendering pipeline |

---

*Generated: 2026-12-01*
*Asset manifest location: `src/game/world.js` lines 248–298*