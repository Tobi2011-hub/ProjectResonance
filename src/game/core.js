/**
 * ============================================================================
 *  CORE — tuning, physics, input, sound, effects and the save file.
 *  (These were six separate files; they are kept in one place because they are
 *  all "support" code — nothing here draws a frame.)
 * ============================================================================
 *  SECTIONS, in order:
 *    1. TUNING        every gameplay number (start here to change the feel)
 *    2. PHYSICS       tile + moving-platform collision
 *    3. INPUT         keyboard bindings
 *    4. AUDIO         synthesised sound effects
 *    5. EFFECTS       particles, sparks, screen shake
 *    6. SAVE          progress stored in localStorage
 *
 *  Positions/speeds are PIXELS (one stage tile = 16px), times are SECONDS.
 *  SAFE TO CHANGE: every number in section 1.
 *  NOT SAFE: the export names — other files import them by name.
 * ============================================================================
 */
import { CHALLENGE_WEAPONS, SECRET_WEAPON_REWARDS, SECRET_WEAPONS, VOID_WEAPONS, VOID_WEAPON_REWARDS, WEAPONS, WEAPON_ORDER } from "./weapons";
import { syncSaveToBackend } from "@/api/saveService";
import { LOCKED_CHARACTERS, LOCKED_PALETTES } from "./palettes";
import { ARMOR_PIECES, ARMOR_IDS, getArmorPiece, isArmorUnlocked, getUnlockedArmors } from "./armor";
import { BALANCE_VERSION, FEEL_TUNING, PLAYER_STATS, ARCADE_BALANCE, ARCADE_MODES, ARCADE_REWARDS, TIME_TRIAL_BALANCE, TRAINING_BALANCE, WEEKLY_CHALLENGE_BALANCE, MUTATOR_BALANCE, STAGE_PAR_TIMES, QUALITY_PRESETS, DEFAULT_QUALITY, WORLD_THEMES, VOID_MODE, VOID_RIFT_STAGE_IDS, VOID_RIFTS_PER_STAGE, VOID_RIFT_TOTAL } from "../data/balance";
import { migrateSave } from "../data/saveMigration";

export { QUALITY_PRESETS, DEFAULT_QUALITY, WORLD_THEMES } from "../data/balance";

// ---------------------------------------------------------------------------
//  1. TUNING
// ---------------------------------------------------------------------------

/** Width of the game image in pixels (canvas resolution, not the window).
 *  Keep it a multiple of TILE (16) or the stage grid will not line up. */
export const VIEW_W = 480;

/** Height of the game image in pixels. 272 = 17 rows of 16px tiles. */
export const VIEW_H = 272;

/** Size of one stage tile in pixels. The level maps are written in tiles. */
export const TILE = 16;

/** How many tile rows tall the level grid is. Must match VIEW_H / TILE. */
export const ROWS = 17;

/** Physics tick length. 1/120 = simulate 120 times per second. Keep it fixed. */
export const STEP = 1 / 120;

/** Gravity while RISING: the jump arc stays readable and controllable.
 *  Sourced from balance.js (FEEL_TUNING.gravityRise) so tuning never touches logic. */
export const GRAVITY_RISE = FEEL_TUNING.gravityRise;

/** Gravity while FALLING: heavier, so landings feel weighty instead of floaty.
 *  Sourced from balance.js (FEEL_TUNING.gravityFall). */
export const GRAVITY_FALL = FEEL_TUNING.gravityFall;

/** Base gravity, used by enemies, the boss and loose objects. */
export const GRAVITY = GRAVITY_RISE;

/** Maximum falling speed (caps how fast you can drop). From FEEL_TUNING.maxFall. */
export const MAX_FALL = FEEL_TUNING.maxFall;

/** Top running speed. From PLAYER_STATS.runSpeed (balance.js is source of truth). */
export const RUN_SPEED = PLAYER_STATS.runSpeed;

/** How quickly you reach top speed on the ground. From FEEL_TUNING.accel. */
export const ACCEL = FEEL_TUNING.accel;

/** Same as ACCEL but while airborne. From FEEL_TUNING.airAccel. */
export const AIR_ACCEL = FEEL_TUNING.airAccel;

/** Used when you press the opposite direction (turning around): accel × turnMult. */
export const TURN_ACCEL = ACCEL * FEEL_TUNING.turnMult;

/** How fast you slow to a stop with no input on the ground. From FEEL_TUNING.friction. */
export const FRICTION = FEEL_TUNING.friction;

/** How fast you slow to a stop with no input while airborne. From FEEL_TUNING.airFriction. */
export const AIR_FRICTION = FEEL_TUNING.airFriction;

/** Speeds below this snap to zero, so the character does not creep. From FEEL_TUNING.stopSpeed. */
export const STOP_SPEED = FEEL_TUNING.stopSpeed;

/** Upward launch speed of a jump (negative = up). Climbs ~4 tiles. From PLAYER_STATS.jumpV. */
export const JUMP_V = PLAYER_STATS.jumpV;

/** Releasing the jump button early multiplies upward speed by 1/this. From PLAYER_STATS.jumpCut. */
export const JUMP_CUT = PLAYER_STATS.jumpCut;

/** "Coyote time": how long after walking off a ledge you can still jump. From PLAYER_STATS.coyote. */
export const COYOTE = PLAYER_STATS.coyote;

/** "Jump buffer": pressing jump slightly BEFORE landing still jumps. From PLAYER_STATS.jumpBuffer. */
export const JUMP_BUFFER = PLAYER_STATS.jumpBuffer;

/** Burst speed during a dash. Higher = longer dash distance. From PLAYER_STATS.dashSpeed. */
export const DASH_SPEED = PLAYER_STATS.dashSpeed;

/** How long the dash lasts in seconds. From PLAYER_STATS.dashTime. */
export const DASH_TIME = PLAYER_STATS.dashTime;

/** Wait time after a dash on the ground before you can dash again. From PLAYER_STATS.dashCooldown. */
export const DASH_COOLDOWN = PLAYER_STATS.dashCooldown;

/** Wait time after an air dash. From PLAYER_STATS.airDashCooldown. */
export const AIR_DASH_COOLDOWN = PLAYER_STATS.airDashCooldown;

/** Dash invulnerability window in seconds: everyone is briefly untouchable mid-dash.
 *  From PLAYER_STATS.dashIframes (balance.js is source of truth). */
export const DASH_IFRAMES = PLAYER_STATS.dashIframes;

/** Downward speed while sliding on a wall. From PLAYER_STATS.wallSlideSpeed. */
export const WALL_SLIDE_SPEED = PLAYER_STATS.wallSlideSpeed;

/** Horizontal push away from the wall when you wall-jump. From PLAYER_STATS.wallJumpVX. */
export const WALL_JUMP_VX = PLAYER_STATS.wallJumpVX;

/** Vertical launch of a wall-jump (negative = up). From PLAYER_STATS.wallJumpVY. */
export const WALL_JUMP_VY = PLAYER_STATS.wallJumpVY;

/** Fall speed while gliding (unlocked as a secret-stage ability). From PLAYER_STATS.glideSpeed. */
export const GLIDE_SPEED = PLAYER_STATS.glideSpeed;

/** Collision box width. Keep it a little under TILE (16). */
export const PLAYER_W = 14;

/** Collision box height. 26 fits through 2-tile-high (32px) gaps. */
export const PLAYER_H = 26;

/** Total HP. From PLAYER_STATS.maxHealth (balance.js is source of truth). */
export const MAX_HEALTH = PLAYER_STATS.maxHealth;

/** Post-hit invulnerability (flicker) so a single mistake is not a chain-stun.
 *  From PLAYER_STATS.hurtIframes (consistent across all damage sources). */
export const HURT_IFRAMES = PLAYER_STATS.hurtIframes;

/** Invulnerability granted on respawn so you never spawn into an enemy.
 *  From PLAYER_STATS.respawnIframes. */
export const RESPAWN_IFRAMES = PLAYER_STATS.respawnIframes;

/** Small global boost to player weapon damage. */
export const PLAYER_DAMAGE_MULTIPLIER = 1.1;

/** Lives per stage — RESETS every time a stage starts. */
export const START_LIVES = 3;

/** How many stars are physically placed in each stage (1..5). */
export const STARS_COLLECTIBLE = 5;

/** 5 placed stars + 1 hidden "no-death" star = 6 per stage. */
export const STARS_TOTAL = 6;

/** Global enemy tuning: 1.0 = use raw balance.js values (no hidden nerf). */
export const ENEMY_HEALTH_MULTIPLIER = 1.0;
export const ENEMY_DAMAGE_MULTIPLIER = 1.0;

/** Difficulty settings — compatibility layer for engine.js.
 *  Maps balance.js DIFFICULTIES (enemyHpMult, enemyDmgMult, playerDmgTakenMult, 
 *  playerDmgDealtMult, rewardMult, parTimeMult) to the old format
 *  (enemyHealthMult, enemyDamageMult, enemySpeedMult, telegraphMult, 
 *  playerDamageMult, playerHealthMult) that engine.js expects. */
import { DIFFICULTIES } from "../data/balance";

const mapDifficulty = (key, diff) => {
  const enemySpeedMult = key === "easy" ? 0.9 : key === "hard" ? VOID_MODE.enemySpeedMult : key === "nightmare" ? 1.3 : 1.0;
  const telegraphMult = key === "easy" ? 1.25 : key === "hard" ? VOID_MODE.telegraphMult : key === "nightmare" ? 0.7 : 1.0;
  return {
    name: diff.name,
    enemyHealthMult: diff.enemyHpMult,
    enemyDamageMult: diff.enemyDmgMult,
    enemySpeedMult,
    telegraphMult,
    playerDamageMult: diff.playerDmgDealtMult,
    playerHealthMult: 1 / diff.playerDmgTakenMult, // inverse: higher takenMult = lower healthMult
    playerDamageTakenMult: diff.playerDmgTakenMult,
    rewardMult: diff.rewardMult,
    bossHpMult: key === "hard" ? VOID_MODE.bossHpMult : key === "nightmare" ? 1.6 : 1.0,
    bossDamageMult: key === "hard" ? VOID_MODE.bossDmgMult : key === "nightmare" ? 1.3 : 1.0,
    bossTempoMult: key === "hard" ? VOID_MODE.bossTempoMult : 1.0,
    description: diff.description,
  };
};

export const DIFFICULTY_SETTINGS = {
  easy: mapDifficulty("easy", DIFFICULTIES.easy),
  normal: mapDifficulty("normal", DIFFICULTIES.normal),
  hard: mapDifficulty("hard", DIFFICULTIES.hard),
  nightmare: mapDifficulty("nightmare", DIFFICULTIES.nightmare),
};

/** Damage a normal enemy contact deals. */
export const ENEMY_DAMAGE = Math.round(120 * ENEMY_DAMAGE_MULTIPLIER);

/** Damage the boss body deals. */
export const BOSS_DAMAGE = Math.round(160 * ENEMY_DAMAGE_MULTIPLIER);

/** Damage from spikes, saws, traps, lava and pits. */
export const SPIKE_DAMAGE = 90;

/** Debug overlay flag: when true, the hitbox/hurtbox debug layer draws on top of
 *  the canvas. Toggled by the "show hitboxes" cheat code. Normal play is
 *  unaffected because this defaults to false.
 *  unit: boolean; safe range: true/false; default: false. */
export const DEBUG_HITBOXES = false;

  // ---------------------------------------------------------------------------
  //  2. PHYSICS — tile collision + platform (mover) collision.
//  createWorld() turns a level into a fast lookup grid; moveActorX/Y sweep the
//  actor in small steps so it can never tunnel through a wall at high speed.
// ---------------------------------------------------------------------------

export function createWorld(level) {
  const solids = new Set();
  const addRect = (x, y, w, h) => {
    for (let ty = y; ty < y + h; ty += 1) {
      for (let tx = x; tx < x + w; tx += 1) solids.add(`${tx},${ty}`);
    }
  };
  (level.platforms || []).forEach(([x, y, w, h = 1]) => addRect(x, y, w, h));

  const door = level.door ? { x: level.door.x, y: level.door.y, h: level.door.h, closed: false } : null;
  const dynamics = [];

  const world = {
    width: level.width,
    rows: ROWS,
    solids,
    door,
    dynamics,
    clearDynamics() {
      dynamics.length = 0;
    },
    addDynamic(rect) {
      dynamics.push(rect);
      return rect;
    },
    dynamicAt(px, py) {
      for (let i = 0; i < dynamics.length; i += 1) {
        const d = dynamics[i];
        if (px >= d.x && px < d.x + d.w && py >= d.y && py < d.y + d.h) return d;
      }
      return null;
    },
    solid(tx, ty) {
      if (ty < 0 || ty >= ROWS || tx < 0 || tx >= level.width) return false;
      if (solids.has(`${tx},${ty}`)) return true;
      if (door && door.closed && tx === door.x && ty >= door.y && ty < door.y + door.h) return true;
      return false;
    },
    solidPx(px, py) {
      if (this.dynamicAt(px, py)) return true;
      return this.solid(Math.floor(px / TILE), Math.floor(py / TILE));
    },
    closeDoor() {
      if (door) door.closed = true;
    },
    openDoor() {
      if (door) door.closed = false;
    },
  };
  return world;
}

function resolveDynamicsX(actor, world, dir) {
  for (let i = 0; i < world.dynamics.length; i += 1) {
    const d = world.dynamics[i];
    if (actor.x < d.x + d.w && actor.x + actor.w > d.x && actor.y < d.y + d.h && actor.y + actor.h > d.y) {
      if (dir > 0) actor.x = d.x - actor.w;
      else actor.x = d.x + d.w;
      return true;
    }
  }
  return false;
}

function resolveDynamicsY(actor, world, dir) {
  for (let i = 0; i < world.dynamics.length; i += 1) {
    const d = world.dynamics[i];
    if (actor.x < d.x + d.w && actor.x + actor.w > d.x && actor.y < d.y + d.h && actor.y + actor.h > d.y) {
      if (dir > 0) {
        actor.y = d.y - actor.h;
        return "ground";
      }
      actor.y = d.y + d.h;
      return "ceiling";
    }
  }
  return null;
}

/**
 * Move an actor horizontally with collision detection against the world.
 * Steps in small increments to prevent tunneling through thin walls.
 * @param {Object} actor - Entity with x, y, w, h, vx properties.
 * @param {number} dx - Desired horizontal movement in pixels.
 * @param {Object} world - World object with solid(tx, ty) method.
 * @returns {boolean} True if a collision occurred.
 */
export function moveActorX(actor, dx, world) {
  if (!dx) return false;
  let remaining = dx;
  const dir = Math.sign(dx);
  const stepSize = 7;
  let hit = false;
  while (Math.abs(remaining) > 0.0001 && !hit) {
    const amount = Math.abs(remaining) > stepSize ? stepSize * dir : remaining;
    actor.x += amount;
    remaining -= amount;
    if (amount > 0) {
      const tx = Math.floor((actor.x + actor.w - 1) / TILE);
      const y0 = Math.floor(actor.y / TILE);
      const y1 = Math.floor((actor.y + actor.h - 1) / TILE);
      for (let ty = y0; ty <= y1; ty += 1) {
        if (world.solid(tx, ty)) {
          actor.x = tx * TILE - actor.w;
          hit = true;
          break;
        }
      }
    } else if (amount < 0) {
      const tx = Math.floor(actor.x / TILE);
      const y0 = Math.floor(actor.y / TILE);
      const y1 = Math.floor((actor.y + actor.h - 1) / TILE);
      for (let ty = y0; ty <= y1; ty += 1) {
        if (world.solid(tx, ty)) {
          actor.x = (tx + 1) * TILE;
          hit = true;
          break;
        }
      }
    }
  }
  if (resolveDynamicsX(actor, world, dir)) hit = true;
  return hit;
}

/**
 * Move an actor vertically with collision detection against the world.
 * Steps in small increments to prevent tunneling through floors/ceilings.
 * @param {Object} actor - Entity with x, y, w, h, vy properties.
 * @param {number} dy - Desired vertical movement in pixels.
 * @param {Object} world - World object with solid(tx, ty) method.
 * @returns {string|null} "ground", "ceiling", or null if no collision.
 */
export function moveActorY(actor, dy, world) {
  if (!dy) return null;
  let remaining = dy;
  const dir = Math.sign(dy);
  const stepSize = 7;
  let hit = null;
  while (Math.abs(remaining) > 0.0001 && !hit) {
    const amount = Math.abs(remaining) > stepSize ? stepSize * dir : remaining;
    actor.y += amount;
    remaining -= amount;
    if (amount > 0) {
      const ty = Math.floor((actor.y + actor.h - 1) / TILE);
      const x0 = Math.floor(actor.x / TILE);
      const x1 = Math.floor((actor.x + actor.w - 1) / TILE);
      for (let tx = x0; tx <= x1; tx += 1) {
        if (world.solid(tx, ty)) {
          actor.y = ty * TILE - actor.h;
          hit = "ground";
          break;
        }
      }
    } else if (amount < 0) {
      const ty = Math.floor(actor.y / TILE);
      const x0 = Math.floor(actor.x / TILE);
      const x1 = Math.floor((actor.x + actor.w - 1) / TILE);
      for (let tx = x0; tx <= x1; tx += 1) {
        if (world.solid(tx, ty)) {
          actor.y = (ty + 1) * TILE;
          hit = "ceiling";
          break;
        }
      }
    }
  }
  if (!hit) hit = resolveDynamicsY(actor, world, dir);
  return hit;
}

/**
 * Check if two axis-aligned rectangles overlap.
 * @param {Object} a - Rectangle with x, y, w, h.
 * @param {Object} b - Rectangle with x, y, w, h.
 * @returns {boolean} True if rectangles intersect.
 */
export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Clamp a value between a minimum and maximum.
 * @param {number} value - Value to clamp.
 * @param {number} min - Minimum allowed value.
 * @param {number} max - Maximum allowed value.
 * @returns {number} Clamped value.
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Move a value toward a target by a fixed step.
 * @param {number} value - Current value.
 * @param {number} target - Target value.
 * @param {number} delta - Maximum step size.
 * @returns {number} New value moved toward target.
 */
export function approach(value, target, delta) {
  if (value < target) return Math.min(value + delta, target);
  return Math.max(value - delta, target);
}

/**
 * Random float in [min, max).
 * @param {number} min - Minimum value.
 * @param {number} max - Maximum value.
 * @returns {number} Random value.
 */
export function rand(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * Random integer in [min, max] inclusive.
 * @param {number} min - Minimum value.
 * @param {number} max - Maximum value.
 * @returns {number} Random integer.
 */
export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ---------------------------------------------------------------------------
//  3. INPUT — physical key codes (works on any keyboard layout).
//  DEFAULT_CONTROLS is only the STARTING layout: every action can be rebound
//  in Settings, and the player's choices are saved.
// ---------------------------------------------------------------------------

export const DEFAULT_CONTROLS = {
  left: "ArrowLeft",
  right: "ArrowRight",
  up: "ArrowUp",
  down: "ArrowDown",
  jump: "Space",
  fire: "KeyZ",
  dash: "KeyX",
  void: "KeyV",
  swap: "KeyC",
  reload: "KeyR",
};

export const CONTROL_ROWS = [
  { key: "left", label: "MOVE LEFT" },
  { key: "right", label: "MOVE RIGHT" },
  { key: "up", label: "MOVE UP" },
  { key: "down", label: "MOVE DOWN" },
  { key: "jump", label: "JUMP" },
  { key: "fire", label: "FIRE" },
  { key: "dash", label: "DASH" },
  { key: "void", label: "VOID MODE" },
  { key: "swap", label: "SWAP WEAPON" },
  { key: "reload", label: "RELOAD / HEAL" },
];

const FIXED = {
  Escape: "pause",
  KeyP: "pause",
  Enter: "enter",
};

const LABELS = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Space: "SPACE",
  ShiftLeft: "L-SHIFT",
  ShiftRight: "R-SHIFT",
  ControlLeft: "L-CTRL",
  ControlRight: "R-CTRL",
  AltLeft: "L-ALT",
  AltRight: "R-ALT",
  Tab: "TAB",
  Backspace: "BKSP",
  CapsLock: "CAPS",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Backslash: "\\",
  BracketLeft: "[",
  BracketRight: "]",
  Backquote: "`",
  Minus: "-",
  Equal: "=",
};

/**
 * Convert a KeyboardEvent.code string to a human-readable label.
 * Handles Key, Digit, Numpad, Arrow prefixes and special keys.
 * @param {string} code - KeyboardEvent.code (e.g., "KeyZ", "ArrowLeft").
 * @returns {string} Display label (e.g., "Z", "LEFT").
 */
export function keyLabel(code) {
  if (!code) return "—";
  if (LABELS[code]) return LABELS[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return `NUM${code.slice(6)}`;
  if (code.startsWith("Arrow")) return code.slice(5).toUpperCase();
  return code.toUpperCase();
}

function buildMap(controls) {
  const map = { ...FIXED };
  const source = { ...DEFAULT_CONTROLS, ...(controls || {}) };
  Object.entries(source).forEach(([action, code]) => {
    if (code) map[code] = action;
  });
  return map;
}

export class Input {
  constructor(controls) {
    this.map = buildMap(controls);
    this.down = new Set();
    this.just = new Set();
    this.released = new Set();
    this.gamepadIndex = -1;
    this.gamepadMapping = {
      // Standard gamepad layout
      0: "fire",       // A / Cross
      1: "dash",       // B / Circle
      2: "jump",       // X / Square
      3: "overdrive",      // Y / Triangle
      4: "swap",       // LB / L1
      5: "reload",     // RB / R1
      6: "burst",      // LT / L2
      7: "start",      // RT / R2
      8: "select",     // Select / Share
      9: "start",      // Start / Options
      10: "left",      // Left stick press
      11: "right",     // Right stick press
      12: "up",        // D-pad up
      13: "down",      // D-pad down
      14: "left",      // D-pad left
      15: "right",     // D-pad right
    };
    this.prevGamepadButtons = [];
    this.prevGamepadAxes = [0, 0];

    this.onKeyDown = (event) => {
      const action = this.map[event.code];
      if (!action || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
      event.preventDefault();
      if (!this.down.has(action)) this.just.add(action);
      this.down.add(action);
    };
    this.onKeyUp = (event) => {
      const action = this.map[event.code];
      if (!action) return;
      this.down.delete(action);
      this.released.add(action);
    };
    this.onBlur = () => this.down.clear();
    this.onGamepadConnected = (event) => {
      this.gamepadIndex = event.gamepad.index;
    };
    this.onGamepadDisconnected = (event) => {
      if (this.gamepadIndex === event.gamepad.index) {
        this.gamepadIndex = -1;
      }
    };
  }

  attach() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    window.addEventListener("gamepadconnected", this.onGamepadConnected);
    window.addEventListener("gamepaddisconnected", this.onGamepadDisconnected);
  }

  detach() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    window.removeEventListener("gamepadconnected", this.onGamepadConnected);
    window.removeEventListener("gamepaddisconnected", this.onGamepadDisconnected);
  }

  /** Touch controls use this instead of real key events. */
  setVirtual(action, down) {
    if (down) {
      if (!this.down.has(action)) this.just.add(action);
      this.down.add(action);
    } else {
      this.down.delete(action);
      this.released.add(action);
    }
  }

  /** Poll gamepad state - call once per frame */
  pollGamepad() {
    if (this.gamepadIndex < 0) return;
    const gamepad = navigator.getGamepads()[this.gamepadIndex];
    if (!gamepad) return;

    const deadzone = 0.3;
    const axes = gamepad.axes;

    // Left stick / D-pad for movement
    const x = axes[0] || 0;
    const y = axes[1] || 0;

    this.setVirtual("left", x < -deadzone);
    this.setVirtual("right", x > deadzone);
    this.setVirtual("up", y < -deadzone);
    this.setVirtual("down", y > deadzone);

    // Buttons
    const buttons = gamepad.buttons;
    for (let i = 0; i < buttons.length; i++) {
      const pressed = buttons[i].pressed;
      const action = this.gamepadMapping[i];
      if (action) {
        if (pressed && !this.prevGamepadButtons[i]) {
          this.just.add(action);
        }
        this.setVirtual(action, pressed);
      }
      this.prevGamepadButtons[i] = pressed;
    }
  }

  isDown(action) {
    return this.down.has(action);
  }

  wasPressed(action) {
    return this.just.has(action);
  }

  wasReleased(action) {
    return this.released.has(action);
  }

  endFrame() {
    this.just.clear();
    this.released.clear();
  }

  /** Check if a gamepad is currently connected */
  hasGamepad() {
    if (this.gamepadIndex >= 0) {
      const gamepad = navigator.getGamepads()[this.gamepadIndex];
      return !!gamepad;
    }
    return navigator.getGamepads().some((gp) => gp !== null);
  }

  /** Get the connected gamepad's ID string for display */
  getGamepadId() {
    if (this.gamepadIndex >= 0) {
      const gamepad = navigator.getGamepads()[this.gamepadIndex];
      if (gamepad) return gamepad.id;
    }
    const gamepads = navigator.getGamepads();
    for (const gp of gamepads) {
      if (gp) return gp.id;
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
//  4. AUDIO — synthesised in the browser, so there are no audio files to ship.
//  TUNE: each sound is a tone/noise in sfx(); change frequency and duration.
// ---------------------------------------------------------------------------

let ctx = null;
let volume = 0.7;

function context() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

/**
 * Set the global SFX volume (0..1).
 * @param {number} value - Volume level.
 */
export function setSfxVolume(value) {
  volume = Math.max(0, Math.min(1, value));
}

/**
 * Play a synthesized sound effect by name.
 * Creates an AudioContext, builds a tone envelope, and plays it.
 * @param {string} name - SFX name (e.g., "jump", "hit", "select", "dash").
 */
export function sfx(name) {
  const audio = context();
  if (!audio || volume <= 0) return;
  const now = audio.currentTime;
  const master = audio.createGain();
  master.gain.value = volume * 0.35;
  master.connect(audio.destination);

  const tone = (freq, start, duration, type = "square", gain = 0.5, slideTo = null) => {
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + start + duration);
    env.gain.setValueAtTime(0.0001, now + start);
    env.gain.exponentialRampToValueAtTime(gain, now + start + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(env);
    env.connect(master);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.02);
  };

  switch (name) {
    case "move":
      tone(520, 0, 0.05, "square", 0.18);
      break;
    case "select":
      tone(660, 0, 0.07, "square", 0.28, 990);
      tone(1320, 0.05, 0.09, "triangle", 0.16);
      break;
    case "back":
      tone(440, 0, 0.08, "square", 0.22, 220);
      break;
    case "jump":
      tone(330, 0, 0.1, "square", 0.22, 660);
      break;
    case "dash":
      tone(880, 0, 0.12, "sawtooth", 0.18, 180);
      break;
    case "guard":
      tone(300, 0, 0.08, "square", 0.2, 520);
      break;
    case "parry":
      tone(1400, 0, 0.06, "square", 0.3, 2200);
      tone(2100, 0.04, 0.1, "triangle", 0.22);
      break;
    case "walljump":
      tone(520, 0, 0.09, "square", 0.2, 900);
      break;
    case "blade":
      tone(1200, 0, 0.08, "sawtooth", 0.22, 300);
      break;
    case "plasma":
      tone(280, 0, 0.16, "triangle", 0.26, 760);
      break;
    case "buster":
      tone(1500, 0, 0.06, "square", 0.2, 700);
      break;
    case "cyclone":
      tone(720, 0, 0.16, "sawtooth", 0.2, 260);
      tone(420, 0.08, 0.13, "triangle", 0.16, 760);
      break;
    case "seeker":
      tone(360, 0, 0.1, "triangle", 0.22, 920);
      tone(1120, 0.06, 0.08, "square", 0.12, 680);
      break;
    case "explode":
      tone(140, 0, 0.24, "sawtooth", 0.3, 40);
      break;
    case "hit":
      tone(180, 0, 0.12, "square", 0.3, 90);
      break;
    case "hurt":
      tone(320, 0, 0.2, "square", 0.28, 80);
      break;
    case "star":
      tone(880, 0, 0.09, "triangle", 0.3);
      tone(1320, 0.07, 0.1, "triangle", 0.26);
      tone(1760, 0.14, 0.16, "triangle", 0.22);
      break;
    case "checkpoint":
      tone(523, 0, 0.12, "square", 0.26);
      tone(784, 0.1, 0.18, "square", 0.22);
      break;
    case "door":
      tone(90, 0, 0.5, "sawtooth", 0.22, 40);
      break;
    case "clear":
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.12, 0.2, "square", 0.24));
      break;
    default:
      break;
  }
}

// ---------------------------------------------------------------------------
//  5. EFFECTS — particles, sparks, rings and screen shake. Cosmetic only.
//  TUNE: particle counts/lifetimes below; shake strength is the amount passed
//  to shake() (smaller is gentler). Players can turn shake off in Settings.
// ---------------------------------------------------------------------------

/**
 * Create a fresh effects container with empty arrays for particles, sparks, rings, shake, flashes.
 * @returns {Object} Effects state object.
 */
export function createEffects() {
  return {
    particles: [],
    sparks: [],
    rings: [],
    telegraphs: [],
    shake: 0,
    flashes: [],
  };
}

/**
 * Emit a radial burst of particles at a position.
 * @param {Object} effects - Effects container from createEffects().
 * @param {number} x - Center X coordinate.
 * @param {number} y - Center Y coordinate.
 * @param {Object} options - Particle options: count, color, speed, gravity, life, size, spread, angle.
 */
export function burst(effects, x, y, options = {}) {
  const {
    count = 8,
    color = "#ffd166",
    speed = 90,
    gravity = 260,
    life = 0.5,
    size = 2,
    spread = Math.PI * 2,
    angle = 0,
  } = options;
  const particleCount = Math.ceil(count * 1.2);
  const boostedSpeed = speed * 1.12;
  const boostedLife = life * 1.18;
  for (let i = 0; i < particleCount; i += 1) {
    const a = angle + (Math.random() - 0.5) * spread;
    const mag = boostedSpeed * (0.35 + Math.random() * 0.85);
    effects.particles.push({
      x,
      y,
      vx: Math.cos(a) * mag,
      vy: Math.sin(a) * mag - boostedSpeed * 0.2,
      gravity,
      life: boostedLife * (0.6 + Math.random() * 0.7),
      max: boostedLife,
      color,
      size: (size + Math.random() * size) * 1.08,
    });
  }
}

/**
 * Emit directional sparks (short lines) at a position.
 * @param {Object} effects - Effects container.
 * @param {number} x - Center X.
 * @param {number} y - Center Y.
 * @param {number} dir - Direction (1 = right, -1 = left).
 * @param {Object} options - Spark options: color, count, speed, life.
 */
export function spark(effects, x, y, dir, options = {}) {
  const { color = "#ffffff", count = 7, speed = 240, life = 0.28 } = options;
  const sparkCount = Math.ceil(count * 1.2);
  const boostedLife = life * 1.16;
  for (let i = 0; i < sparkCount; i += 1) {
    const a = (dir >= 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.5;
    const mag = speed * 1.1 * (0.4 + Math.random() * 0.9);
    effects.sparks.push({
      x,
      y,
      vx: Math.cos(a) * mag,
      vy: Math.sin(a) * mag,
      life: boostedLife * (0.5 + Math.random() * 0.8),
      max: boostedLife,
      color,
      len: 2 + Math.random() * 5,
    });
  }
}

/**
 * Emit an expanding ring effect at a position.
 * @param {Object} effects - Effects container.
 * @param {number} x - Center X.
 * @param {number} y - Center Y.
 * @param {number} radius - Initial radius.
 * @param {string} color - CSS color string.
 * @param {number} life - Lifetime in seconds.
 */
export function ring(effects, x, y, radius, color = "#ffffff", life = 0.3) {
  const boostedLife = life * 1.18;
  effects.rings.push({ x, y, radius: radius * 1.08, color, life: boostedLife, max: boostedLife });
}

/**
 * Emit small dust particles when landing on ground.
 * @param {Object} effects - Effects container.
 * @param {number} x - X position.
 * @param {number} y - Y position.
 * @param {number} dir - Direction (1 = right, -1 = left).
 */
export function dust(effects, x, y, dir = 0) {
  for (let i = 0; i < 3; i += 1) {
    effects.particles.push({
      x: x - dir * 4,
      y: y - Math.random() * 6,
      vx: -dir * (30 + Math.random() * 50),
      vy: -Math.random() * 40,
      gravity: 120,
      life: 0.3 + Math.random() * 0.2,
      max: 0.45,
      color: "#c9d4f5",
      size: 1.5 + Math.random(),
    });
  }
}

/**
 * Add screen shake to the effects container.
 * @param {Object} effects - Effects container.
 * @param {number} amount - Shake intensity to add (capped at 14).
 */
export function shake(effects, amount) {
  effects.shake = Math.min(14, effects.shake + amount);
}

/**
 * Add a radial flash effect at a position.
 * @param {Object} effects - Effects container.
 * @param {number} x - Center X.
 * @param {number} y - Center Y.
 * @param {number} radius - Flash radius.
 * @param {string} color - CSS color string.
 */
export function addFlash(effects, x, y, radius, color = "#ffe066") {
  effects.flashes.push({ x, y, radius: radius * 1.08, color, life: 0.32, max: 0.32 });
}

/**
 * Update all effect timers and positions for one frame.
 * Removes expired particles, sparks, rings, and flashes.
 * Decays screen shake over time.
 * @param {Object} effects - Effects container.
 * @param {number} dt - Delta time in seconds.
 */
export function updateEffects(effects, dt) {
  effects.shake = Math.max(0, effects.shake - dt * 30);
  effects.particles = effects.particles.filter((p) => {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return p.life > 0;
  });
  effects.sparks = effects.sparks.filter((s) => {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.9;
    s.vy *= 0.9;
    return s.life > 0;
  });
  effects.rings = effects.rings.filter((r) => {
    r.life -= dt;
    return r.life > 0;
  });
  effects.flashes = effects.flashes.filter((f) => {
    f.life -= dt;
    return f.life > 0;
  });
  effects.telegraphs = effects.telegraphs.filter((t) => {
    t.timeRemaining -= dt;
    return t.timeRemaining > 0;
  });
}

/**
 * Draw all active effects to the canvas.
 * Renders flashes, particles, sparks, and rings with camera offset.
 * @param {CanvasRenderingContext2D} ctx - Canvas 2D context.
 * @param {Object} effects - Effects container.
 * @param {number} camX - Camera X offset.
 * @param {number} camY - Camera Y offset.
 */
export function drawEffects(ctx, effects, camX, camY = 0) {
  effects.flashes.forEach((flash) => {
    const t = flash.life / flash.max;
    const flashRadius = (typeof flash.radius === "number" && isFinite(flash.radius) && flash.radius > 0) ? flash.radius * (1.6 - t * 0.6) : 0;
    if (flashRadius <= 0) return;
    const fx = flash.x - camX;
    const fy = flash.y - camY;
    if (!isFinite(fx) || !isFinite(fy)) return;
    ctx.save();
    ctx.globalAlpha = t * 0.75;
    const gradient = ctx.createRadialGradient(fx, fy, 0, fx, fy, flashRadius);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.4, flash.color);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(fx, fy, flashRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  effects.rings.forEach((r) => {
    const t = r.life / r.max;
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x - camX, r.y - camY, r.radius * (1.25 - t * 0.7), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  effects.sparks.forEach((s) => {
    const alpha = Math.max(0, Math.min(1, s.life / s.max));
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.round(s.x - camX), Math.round(s.y - camY));
    ctx.lineTo(Math.round(s.x - s.vx * 0.03 - camX), Math.round(s.y - s.vy * 0.03 - camY));
    ctx.stroke();
  });

  effects.particles.forEach((p) => {
    const alpha = Math.max(0, Math.min(1, p.life / p.max));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.size, p.size);
  });
  
  // Telegraph indicators disabled - not in use
  // drawTelegraphs(ctx, effects.telegraphs, camX);
  
  ctx.globalAlpha = 1;
}

/** Draw telegraph indicators for boss attacks. */
export function drawTelegraphs(ctx, telegraphs, camX) {
  if (!telegraphs || telegraphs.length === 0) return;
  
  telegraphs.forEach((t) => {
    const x = t.x - camX;
    const y = t.y - camX; // Note: using camX for both since we're 2D
    const alpha = t.alpha || 0.3;
    const color = t.color || "#ff5a6e";
    const progress = t.progress || 0;
    const timeRemaining = t.timeRemaining || 0;
    const warnFlash = timeRemaining < 0.15 && Math.floor(Date.now() * 0.008) % 2 === 0;
    const effectiveAlpha = warnFlash ? Math.min(0.8, alpha * 2) : alpha;
    
    ctx.save();
    ctx.globalAlpha = effectiveAlpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    
    switch (t.type) {
      case "telegraphRect": {
        // Rectangle danger zone with progress fill
        const rectX = Math.round(x - camX);
        const rectY = Math.round(t.y - camY);
        const w = t.w;
        const h = t.h;
        // Outline
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(rectX, rectY, w, h);
        // Progress fill from center outward
        const fillW = w * progress;
        const fillX = rectX + (w - fillW) / 2;
        ctx.fillStyle = color + "44"; // 25% opacity
        ctx.fillRect(fillX, rectY, fillW, h);
        // Inner warning line at progress
        if (progress > 0) {
          ctx.strokeStyle = color + "CC";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(fillX, rectY);
          ctx.lineTo(fillX, rectY + h);
          ctx.stroke();
        }
        break;
      }
      case "telegraphCircle": {
        // Circle danger zone with progress ring
        const centerX = Math.round(x - camX);
        const centerY = Math.round(t.y - camY);
        const radius = t.radius;
        // Outer boundary (thin)
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
        // Progress arc
        if (progress > 0) {
          ctx.strokeStyle = color + "CC";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
          ctx.stroke();
        }
        // Inner fill at low alpha
        ctx.fillStyle = color + "22";
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * progress, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "telegraphCone": {
        // Cone in front of boss
        const centerX = Math.round(x - camX);
        const centerY = Math.round(t.y - camY);
        const angle = t.angle;
        const spread = t.spread;
        const range = t.range;
        const p1x = centerX + Math.cos(angle - spread/2) * range;
        const p1y = centerY + Math.sin(angle - spread/2) * range;
        const p2x = centerX + Math.cos(angle + spread/2) * range;
        const p2y = centerY + Math.sin(angle + spread/2) * range;
        // Cone outline
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(p1x, p1y);
        ctx.arc(centerX, centerY, range, angle - spread/2, angle + spread/2);
        ctx.lineTo(centerX, centerY);
        ctx.stroke();
        // Progress fill
        if (progress > 0) {
          ctx.fillStyle = color + "33";
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(centerX + Math.cos(angle - spread/2) * range * progress, centerY + Math.sin(angle - spread/2) * range * progress);
          ctx.arc(centerX, centerY, range * progress, angle - spread/2, angle + spread/2);
          ctx.lineTo(centerX, centerY);
          ctx.fill();
        }
        break;
      }
      case "telegraphLine": {
        // Line from A to B
        const x1 = Math.round(t.x1 - camX);
        const y1 = Math.round(t.y1 - camY);
        const x2 = Math.round(t.x2 - camX);
        const y2 = Math.round(t.y2 - camY);
        const width = t.width || 4;
        // Dashed line for prediction
        if (t.dashed) {
          ctx.setLineDash([8, 6]);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Progress marker
        if (progress > 0) {
          const mx = x1 + (x2 - x1) * progress;
          const my = y1 + (y2 - y1) * progress;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(mx, my, width * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case "telegraphArrow": {
        // Arrow at boss position showing dash direction
        const centerX = Math.round(x - camX);
        const centerY = Math.round(t.y - camY);
        const dir = t.dir || 1;
        const size = 16;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(centerX + dir * size, centerY);
        ctx.lineTo(centerX - dir * size, centerY - size/2);
        ctx.lineTo(centerX - dir * size, centerY + size/2);
        ctx.closePath();
        ctx.fill();
        // Progress bar on arrow
        if (progress > 0) {
          ctx.fillStyle = color + "CC";
          ctx.fillRect(centerX - dir * size * progress, centerY - 4, size * 2 * progress, 8);
        }
        break;
      }
    }
    ctx.restore();
  });
}

/**
 * Get a random screen shake offset for the current frame.
 * @param {Object} effects - Effects container.
 * @returns {Object} Offset with x, y properties (0 if no shake).
 */
export function shakeOffset(effects) {
  if (effects.shake <= 0) return { x: 0, y: 0 };
  const amount = effects.shake;
  return {
    x: (Math.random() - 0.5) * amount,
    y: (Math.random() - 0.5) * amount,
  };
}

// ---------------------------------------------------------------------------
//  6. SAVE — progress in localStorage: character, armour, weapons, stars,
//  unlocked rifts, abilities, checkpoint and settings (volumes, keys).
//  CAREFUL: SAVE_KEY is the storage name. Renaming it orphans every existing
//  save (players would appear to lose progress).
// ---------------------------------------------------------------------------

export const SAVE_KEY = "pixel-adventure-save-v2";
export const SAVE_SCHEMA_VERSION = 3;
export const SAVE_SLOT_COUNT = 3;
export const ACTIVE_SAVE_SLOT_KEY = "pixel-adventure-active-save-slot-v1";
export const MAIN_STAGES = 10;
export const ORBS_PER_STAGE = 50;
export const ORBS_PER_SECRET = 75;
export const ORBS_PER_STAR = 7;
export const SECRET_STAGES = [11, 12, 13, 14, 15, 16, 17, 18];
export const STAR_SECRETS = { 16: 2, 17: 4, 18: 6 };
export const NEW_WORLD_STAGES = [19, 20, 21, 22, 23, 24, 25];
export const NEW_WORLD_FINAL_STAGE = 26;
export const ORIGINAL_STAGES = [...Array.from({ length: MAIN_STAGES }, (_, index) => index + 1), ...SECRET_STAGES];
export const TOTAL_STAGES = NEW_WORLD_FINAL_STAGE;
export const STARS_PER_STAGE = 6;
export const MAX_STARS = ORIGINAL_STAGES.length * STARS_PER_STAGE;
export const COIN_CHALLENGE_STAGES = [1, 3, 5, 8];
export const COINS_PER_CHALLENGE_STAGE = 10;

export const CHARACTERS = [
  { id: "vg", name: "Vanguard", prefix: "vg", body: "#4be3ff", accent: "#ff3d8b", glow: "#fff6c9", blurb: "Balanced frame. Standard dash tuning.", startingAbility: "magnet", stats: { hp: 1.0, speed: 1.0, jump: 1.0, dash: 1.0, fireRate: 1.0 } },
  { id: "nf", name: "Wraith", prefix: "nf", body: "#a78bfa", accent: "#4be3ff", glow: "#e6d9ff", blurb: "Light chassis. Sharper wall-kick arc.", startingAbility: "leap", stats: { hp: 0.85, speed: 1.15, jump: 1.1, dash: 1.1, fireRate: 0.95 } },
  { id: "pm", name: "Ember", prefix: "pm", body: "#ff8a3d", accent: "#ffd166", glow: "#fff0b3", blurb: "Heavy plating. Wider melee reach.", startingAbility: "phase", stats: { hp: 1.25, speed: 0.85, jump: 0.9, dash: 0.9, fireRate: 1.05 } },
  { id: "sx", name: "Sentinel", prefix: "en", body: "#7af6c8", accent: "#ff3d8b", glow: "#d8fff2", blurb: "Salvaged enemy chassis. Wide, low, relentless.", startingAbility: "overdrive", stats: { hp: 1.1, speed: 0.95, jump: 0.95, dash: 1.0, fireRate: 1.0 } },
  { id: "vx", name: "Valkyrie", prefix: "vx", body: "#ffd166", accent: "#7af6c8", glow: "#fff8d6", blurb: "High-altitude frame. Fast recovery and long aerial drift.", startingAbility: "glide", stats: { hp: 0.9, speed: 1.0, jump: 1.2, dash: 1.05, fireRate: 0.95 } },
];

// The armoury lives in weapons.js: one table shared by the engine, HUD and menus.
export {
  WEAPONS,
  WEAPON_TYPES,
  WEAPON_ORDER,
  BASE_WEAPONS,
  CHALLENGE_WEAPONS,
  SECRET_WEAPON_REWARDS,
  SECRET_WEAPONS,
  VOID_WEAPONS,
  VOID_WEAPON_REWARDS,
  DUAL,
  isAmmoWeapon,
} from "./weapons";

// Armor system re-exports
export {
  ARMOR_PIECES,
  ARMOR_IDS,
  ARMOR_PIECE_COUNT,
  ARMOR_RARITY_ORDER,
  ARMOR_RARITY_COLORS,
  getArmorPiece,
  getArmorsByRarity,
  getArmorsGroupedByRarity,
  getArmorPrice,
  isArmorUnlocked,
  getUnlockedArmors,
} from "./armor";

export const ABILITIES = {
  // --- Original movement abilities (retuned) ---
  leap: { id: "leap", name: "Aerial Leap", blurb: "Gain a mid-air jump; rank 2 grants a triple jump.", glyph: "II" },
  phase: { id: "phase", name: "Phase Dash", blurb: "Dash through danger; rank 2 adds vertical dashes.", glyph: "><" },
  glide: { id: "glide", name: "Featherfall", blurb: "Glide while falling; rank 2 adds a horizontal float.", glyph: "~~" },
  magnet: { id: "magnet", name: "Shard Chaser", blurb: "Attract nearby pickups; rank 2 greatly extends its reach.", glyph: "**" },
  overdrive: { id: "overdrive", name: "Overdrive", blurb: "Increase weapon damage by 10%; rank 2 increases it by 20%.", glyph: "!!" },
  wallcling: { id: "wallcling", name: "Wall Cling", blurb: "Grip walls while holding toward them; rank 2 stops your fall completely.", glyph: "||" },

  // --- New Resonance base abilities (always available) ---
  resonantShield: { id: "resonantShield", name: "Resonant Shield", blurb: "Overdrive activation creates a damaging pulse; rank 2 reflects projectiles during Overdrive.", glyph: "[]" },
  dashStrike: { id: "dashStrike", name: "Dash Strike", blurb: "Dashing through enemies deals damage; rank 2 adds a shockwave.", glyph: ">>" },
  energySiphon: { id: "energySiphon", name: "Energy Siphon", blurb: "Melee hits steal 5 energy; rank 2 steals 12 and heals 2 HP.", glyph: "<>" },
  quickReload: { id: "quickReload", name: "Quick Reload", blurb: "Reload cooldown reduced by 30%; rank 2 reduces by 50%.", glyph: "R>" },
  overdriveMastery: { id: "overdriveMastery", name: "Overdrive Mastery", blurb: "Overdrive duration +1s; rank 2 reduces energy cost to 20%.", glyph: "VV" },
  airDash: { id: "airDash", name: "Air Dash", blurb: "Gain an extra air dash; rank 2 grants two extra air dashes.", glyph: "^^" },

  // --- New unlockable combat abilities ---
  gravityWell: { id: "gravityWell", name: "Gravity Well", blurb: "Create a vortex pulling enemies; rank 2 increases radius and duration.", glyph: "@@" },
  chainPulse: { id: "chainPulse", name: "Chain Pulse", blurb: "Chain lightning jumps +1 target; rank 2 increases chain damage to 80%.", glyph: "~~" },
  voidBlink: { id: "voidBlink", name: "Void Blink", blurb: "Blink to marked target; rank 2 executes on arrival.", glyph: "><" },
  pulseWave: { id: "pulseWave", name: "Pulse Wave", blurb: "Release a radial wave on Overdrive activation; rank 2 doubles radius.", glyph: "()" },
  criticalFocus: { id: "criticalFocus", name: "Critical Focus", blurb: "Combo > 20 grants 25% crit chance; rank 2 grants 50% at combo > 40.", glyph: "!!" },
  resonanceBurst: { id: "resonanceBurst", name: "Resonance Burst", blurb: "Spend 50 energy for a screen-clearing blast; rank 2 reduces cost to 35.", glyph: "##" },
};

export const SECRET_ABILITIES = { 11: "leap", 12: "phase", 13: "glide", 14: "magnet", 15: "overdrive" };

export const CHARACTER_SKILLS = Object.fromEntries(CHARACTERS.map((character, index) => [index, character.startingAbility]));
export const MAX_ABILITY_RANK = 2;

function addCharacterStarterAbility(abilities, characterIndex) {
  const result = { ...abilities };
  const starter = CHARACTERS[characterIndex]?.startingAbility;
  if (starter && !Number(result[starter])) result[starter] = 1;
  return result;
}

const emptyStars = () => {
  const stars = {};
  for (let stage = 1; stage <= TOTAL_STAGES; stage += 1) {
    stars[stage] = Array(STARS_PER_STAGE).fill(false);
  }
  return stars;
};

export const createDefaultSave = () => ({
  version: 3,
  character: 0,
  armor: {
    body: "#4be3ff",
    accent: "#ff3d8b",
    glow: "#fff6c9",
  },
  primary: "buster",
  secondary: "blade",
  highestStage: 1,
  cleared: [],
  storyRanks: {},
  stageRecords: {},
  secrets: [],
  stars: emptyStars(),
  abilities: {},
  abilityLoadout: [],
  // Stage loadout (for Challenge, Arcade, Extra Modes with weapon rules)
  stageLoadout: {
    primary: "buster",
    secondary: "blade",
    character: 0,
    armor: { body: "#4be3ff", accent: "#ff3d8b", glow: "#fff6c9" },
    equippedArmorId: null,
    abilityLoadout: [],
    presets: [{}, {}, {}], // 3 presets
    copiedFromStoryAt: null,
  },
  collectedCoins: {},
  orbs: 0,
  unlockedCharacters: [],
  unlockedPalettes: [],
  unlockedWeapons: [],
  unlockedArmors: [],
  equippedArmorId: null,
  challengeEmblems: [],
  challengeSRanks: {}, // Track S-rank achievements per challenge { challengeId: true }
  challengeRanks: {}, // Track best rank per challenge { challengeId: "D"|"C"|"B"|"A"|"S"|"SS"|"VOID" }
  challengeVersion: 2,
  arcadeEmblem: false,
  voidRifts: {},        // { stageId: [bool x VOID_RIFTS_PER_STAGE] } — Main Campaign Void Rifts
  voidStoryRanks: {},   // { stageId: grade } — separate from Normal storyRanks
  voidStageRecords: {}, // { stageId: { bestTime, bestScore } } — Void records only
  voidEmblem: false,    // earned when every canonical Void Rift is collected
  voidGaugeUnlocked: false, // Void Gauge (HP-drain toggle) unlock, follows the Emblem
  cheatFlags: [],
  weeklyEmblems: [],
  checkpoint: null,
  settings: {
    master: 0.9,
    music: 0.6,
    sfx: 0.8,
    sfxIntensity: "normal", // "low" | "normal" | "high"
    shake: true,
    touchControls: true,
    touchControlMode: "joystick",
    mobileOrientation: "landscape",
    highContrast: false,
    backgrounds: { menu: "blue", map: "purple", shop: "purple" },
    hud: { scale: "standard", accent: "cyan", opacity: 0.92 },
    controls: { ...DEFAULT_CONTROLS },
    quality: "medium",
    difficulty: "normal",
    targetFPS: 0,
  },
  savedAt: null,
});

const clone = (value) => JSON.parse(JSON.stringify(value));

const LEGACY_KEYS = ["pixel-adventure-save-v1"];

const saveSlotKey = (slot) => `${SAVE_KEY}-slot-${slot}`;

function isValidSaveSlot(slot) {
  return Number.isInteger(slot) && slot >= 1 && slot <= SAVE_SLOT_COUNT;
}

/**
 * Get the currently active save slot number (1-3).
 * Reads from localStorage, defaults to slot 1.
 * @returns {number} Active save slot (1-3).
 */
export function getActiveSaveSlot() {
  const slot = Number(localStorage.getItem(ACTIVE_SAVE_SLOT_KEY));
  return isValidSaveSlot(slot) ? slot : 1;
}

/**
 * Set the active save slot and load that slot's save.
 * @param {number} slot - Save slot number (1-3).
 * @returns {Object|null} The loaded save data, or null if invalid.
 * @throws {RangeError} If slot is not 1-3.
 */
export function setActiveSaveSlot(slot) {
  if (!isValidSaveSlot(slot)) throw new RangeError(`Save slot must be between 1 and ${SAVE_SLOT_COUNT}.`);
  localStorage.setItem(ACTIVE_SAVE_SLOT_KEY, String(slot));
  return loadSave(slot);
}

/**
 * Get all save slots with their data for the UI.
 * @returns {Array} Array of {id, save} objects for each slot.
 */
export function listSaveSlots() {
  return Array.from({ length: SAVE_SLOT_COUNT }, (_, index) => {
    const id = index + 1;
    return { id, save: loadSave(id) };
  });
}

/**
 * Load a save from localStorage with migration and normalization.
 * Handles v1/v2 -> v3 migration, legacy keys, and empty/corrupted data.
 * @param {number} slot - Save slot to load (1-3), defaults to active slot.
 * @returns {Object|null} Normalized save object, or null if not found/corrupted.
 * @throws {RangeError} If slot is not 1-3.
 */
export function loadSave(slot = getActiveSaveSlot()) {
  if (!isValidSaveSlot(slot)) throw new RangeError(`Save slot must be between 1 and ${SAVE_SLOT_COUNT}.`);
  try {
    let raw = localStorage.getItem(saveSlotKey(slot));
    if (raw) {
      try {
        // Run schema migration so old saves never lose progress when the shape changes.
        raw = JSON.stringify(migrateSave(JSON.parse(raw)));
      } catch {
        // If migration fails, keep the raw string; normalize() will merge defaults.
      }
    }
    if (!raw && slot === 1) {
      raw = localStorage.getItem(SAVE_KEY) || LEGACY_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
      if (raw) localStorage.setItem(saveSlotKey(slot), raw);
    }
    return raw ? normalize(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function normalize(parsed) {
  const base = createDefaultSave();
  const save = { ...base, ...parsed };
  const migrateWeaponId = (id) => ({ scatter: "cyclone", nova: "seeker" }[id] || id);
  save.primary = migrateWeaponId(save.primary);
  save.secondary = migrateWeaponId(save.secondary);
  const frame = CHARACTERS[save.character] || CHARACTERS[0];
  save.armor = {
    ...base.armor,
    ...(parsed.armor || {}),
    glow: parsed.armor?.glow || frame.glow || base.armor.glow,
  };
  save.settings = { ...base.settings, ...(parsed.settings || {}) };
  // Migrate old default audio settings to new slightly louder defaults for saves that never changed them.
  // Old quiet defaults (from Fix 1): master=0.5, music=0.2, sfx=0.15, sfxIntensity="low"
  // Older defaults: master=1, music=0.45, sfx=0.5/0.7, sfxIntensity="normal"/undefined
  // Previous balanced defaults: master=0.8, music=0.5, sfx=0.7, sfxIntensity="normal"
  const ps = parsed.settings || {};
  const hasOldQuietDefaults = ps.master === 0.5 && ps.music === 0.2 && ps.sfx === 0.15 && ps.sfxIntensity === "low";
  const hasOlderDefaults = ps.master === 1 && ps.music === 0.45 && (ps.sfx === 0.5 || ps.sfx === 0.7) && (ps.sfxIntensity === "normal" || ps.sfxIntensity === undefined);
  const hasPreviousDefaults = ps.master === 0.8 && ps.music === 0.5 && ps.sfx === 0.7 && ps.sfxIntensity === "normal";
  if (hasOldQuietDefaults || hasOlderDefaults || hasPreviousDefaults) {
    save.settings.master = 0.9;
    save.settings.music = 0.6;
    save.settings.sfx = 0.8;
    save.settings.sfxIntensity = "normal";
  }
  save.settings.backgrounds = { ...base.settings.backgrounds, ...(parsed.settings?.backgrounds || {}) };
  save.settings.hud = { ...base.settings.hud, ...(parsed.settings?.hud || {}) };
  save.arcadeEmblem = Boolean(parsed.arcadeEmblem);
  save.cheatFlags = Array.isArray(parsed.cheatFlags) ? [...new Set(parsed.cheatFlags.filter((c) => typeof c === "string"))] : [];
  save.weeklyEmblems = Array.isArray(parsed.weeklyEmblems) ? [...new Set(parsed.weeklyEmblems.filter((c) => typeof c === "string"))] : [];
  save.settings.controls = { ...DEFAULT_CONTROLS, ...((parsed.settings || {}).controls || {}) };
  save.abilities = addCharacterStarterAbility(Object.fromEntries(
    Object.entries(parsed.abilities || {}).map(([id, rank]) => [id, Math.max(0, Math.min(MAX_ABILITY_RANK, rank === true ? 1 : Number(rank) || 0))])
  ), save.character);
  save.abilityLoadout = Array.isArray(parsed.abilityLoadout)
    ? normalizeAbilityLoadout(parsed.abilityLoadout, save.abilities)
    : normalizeAbilityLoadout(
        Object.entries(save.abilities).map(([id, rank]) => ({ id, rank })),
        save.abilities
      );
  // Migrate stageLoadout - copy from story loadout on first load if empty
  const baseStageLoadout = base.stageLoadout;
  const parsedStageLoadout = parsed.stageLoadout || {};
  save.stageLoadout = {
    primary: parsedStageLoadout.primary || baseStageLoadout.primary,
    secondary: parsedStageLoadout.secondary || baseStageLoadout.secondary,
    character: Number.isInteger(parsedStageLoadout.character) ? parsedStageLoadout.character : baseStageLoadout.character,
    armor: {
      ...baseStageLoadout.armor,
      ...(parsedStageLoadout.armor || {}),
    },
    abilityLoadout: Array.isArray(parsedStageLoadout.abilityLoadout)
      ? normalizeAbilityLoadout(parsedStageLoadout.abilityLoadout, save.abilities)
      : baseStageLoadout.abilityLoadout,
    equippedArmorId: ARMOR_IDS.includes(parsedStageLoadout.equippedArmorId) ? parsedStageLoadout.equippedArmorId : null,
    presets: Array.isArray(parsedStageLoadout.presets)
      ? parsedStageLoadout.presets.slice(0, 3).map((p) => (p && typeof p === "object" ? { ...baseStageLoadout.presets[0], ...p } : { ...baseStageLoadout.presets[0] }))
      : baseStageLoadout.presets,
    copiedFromStoryAt: parsedStageLoadout.copiedFromStoryAt || null,
  };
  // If stageLoadout is empty (first migration), copy from story loadout
  if (!parsed.stageLoadout) {
    save.stageLoadout = {
      primary: save.primary,
      secondary: save.secondary,
      character: save.character,
      armor: { ...save.armor },
      equippedArmorId: ARMOR_IDS.includes(parsed.equippedArmorId) ? parsed.equippedArmorId : null,
      abilityLoadout: [...save.abilityLoadout],
      presets: [{}, {}, {}],
      copiedFromStoryAt: new Date().toISOString(),
    };
  }
  save.stars = { ...emptyStars(), ...(parsed.stars || {}) };
  Object.keys(save.stars).forEach((key) => {
    const list = [...save.stars[key]];
    while (list.length < STARS_PER_STAGE) list.push(false);
    save.stars[key] = list.slice(0, STARS_PER_STAGE);
  });
  save.cleared = Array.isArray(parsed.cleared) ? parsed.cleared : [];
  save.highestStage = Math.max(1, Math.min(MAIN_STAGES, Math.floor(Number(parsed.highestStage) || 1)));
  save.storyRanks = parsed.storyRanks && typeof parsed.storyRanks === "object"
    ? Object.fromEntries(Object.entries(parsed.storyRanks).filter(([stage, grade]) => Number(stage) >= 1 && Number(stage) <= TOTAL_STAGES && ["D", "C", "B", "A", "S", "SS", "VOID"].includes(grade)))
    : {};
  save.stageRecords = parsed.stageRecords && typeof parsed.stageRecords === "object"
    ? Object.fromEntries(Object.entries(parsed.stageRecords).map(([stage, record]) => [stage, {
        bestTime: Math.max(0, Number(record?.bestTime) || 0),
        bestScore: Math.max(0, Number(record?.bestScore) || 0),
        bestCoins: Math.max(0, Number(record?.bestCoins) || 0),
      }]))
    : {};
  save.secrets = Array.isArray(parsed.secrets) ? parsed.secrets : [];
  save.orbs = Math.max(0, Number(parsed.orbs) || 0);
  save.unlockedCharacters = Array.isArray(parsed.unlockedCharacters) ? parsed.unlockedCharacters : [];
  save.unlockedPalettes = Array.isArray(parsed.unlockedPalettes) ? parsed.unlockedPalettes : [];
  save.unlockedWeapons = Array.isArray(parsed.unlockedWeapons)
    ? [...new Set(parsed.unlockedWeapons.map(migrateWeaponId))]
    : [];
  save.unlockedArmors = Array.isArray(parsed.unlockedArmors)
    ? [...new Set(parsed.unlockedArmors.filter((id) => ARMOR_IDS.includes(id)))]
    : [];
  save.equippedArmorId = ARMOR_IDS.includes(parsed.equippedArmorId) ? parsed.equippedArmorId : null;
  if (save.equippedArmorId && !isArmorUnlocked(save, save.equippedArmorId)) save.equippedArmorId = null;
  if (save.stageLoadout?.equippedArmorId && !isArmorUnlocked(save, save.stageLoadout.equippedArmorId)) save.stageLoadout.equippedArmorId = null;
  // The old ladder had 18 short modifier runs. Preserve earned progress when
  // it migrates into the new six route trials (three legacy clears per tier).
  save.challengeEmblems = Array.isArray(parsed.challengeEmblems)
    ? [...new Set(parsed.challengeEmblems
        .filter((id) => Number.isInteger(id) && id >= 1 && id <= (parsed.challengeVersion === 2 ? 30 : 18))
        .map((id) => parsed.challengeVersion === 2 ? id : Math.ceil(id / 3)))]
    : [];
  save.challengeSRanks = parsed.challengeSRanks && typeof parsed.challengeSRanks === "object"
    ? Object.fromEntries(Object.entries(parsed.challengeSRanks).filter(([id, val]) => Number.isInteger(Number(id)) && Number(id) >= 1 && Number(id) <= 30 && val === true))
    : {};
  save.challengeRanks = parsed.challengeRanks && typeof parsed.challengeRanks === "object"
    ? Object.fromEntries(Object.entries(parsed.challengeRanks).filter(([id, grade]) =>
        Number.isInteger(Number(id)) && Number(id) >= 1 && Number(id) <= 30 && ["D", "C", "B", "A", "S", "SS", "VOID"].includes(grade)))
    : {};
  save.challengeVersion = 2;
  save.voidRifts = Object.fromEntries(
    VOID_RIFT_STAGE_IDS.map((stage) => [
      stage,
      Array.isArray(parsed.voidRifts?.[stage])
        ? Array.from({ length: VOID_RIFTS_PER_STAGE }, (_, i) => Boolean(parsed.voidRifts[stage][i]))
        : Array(VOID_RIFTS_PER_STAGE).fill(false),
    ])
  );
  save.voidStoryRanks = parsed.voidStoryRanks && typeof parsed.voidStoryRanks === "object"
    ? Object.fromEntries(Object.entries(parsed.voidStoryRanks).filter(([stage, grade]) => VOID_RIFT_STAGE_IDS.includes(Number(stage)) && ["D", "C", "B", "A", "S", "SS", "VOID"].includes(grade)))
    : {};
  save.voidStageRecords = parsed.voidStageRecords && typeof parsed.voidStageRecords === "object"
    ? Object.fromEntries(Object.entries(parsed.voidStageRecords).map(([stage, record]) => [stage, {
        bestTime: Math.max(0, Number(record?.bestTime) || 0),
        bestScore: Math.max(0, Number(record?.bestScore) || 0),
      }]))
    : {};
  save.voidEmblem = Boolean(parsed.voidEmblem) || voidRiftProgress(save).complete;
  save.voidGaugeUnlocked = Boolean(parsed.voidGaugeUnlocked) || save.voidEmblem;
  save.collectedCoins = Object.fromEntries(
    COIN_CHALLENGE_STAGES.map((stage) => [
      stage,
      Array.isArray(parsed.collectedCoins?.[stage])
        ? parsed.collectedCoins[stage].slice(0, COINS_PER_CHALLENGE_STAGE).map(Boolean)
        : save.unlockedWeapons.includes(CHALLENGE_WEAPONS[stage])
        ? Array(COINS_PER_CHALLENGE_STAGE).fill(true)
        : [],
    ])
  );
  return save;
}

export function normalizeAbilityLoadout(loadout, unlockedAbilities) {
  const seen = new Set();
  return (Array.isArray(loadout) ? loadout : []).reduce((result, entry) => {
    const id = typeof entry === "string" ? entry : entry?.id;
    const maxRank = Math.floor(Number(unlockedAbilities?.[id]) || 0);
    if (!ABILITIES[id] || maxRank < 1 || seen.has(id)) return result;
    const requestedRank = typeof entry === "string" ? maxRank : Math.floor(Number(entry.rank) || 1);
    seen.add(id);
    result.push({ id, rank: Math.max(1, Math.min(maxRank, requestedRank)) });
    return result;
  }, []);
}

/**
 * Write a partial save update to the active slot.
 * Merges patch with current save, handles cheat flags, stars, armor, settings, abilities, coins.
 * @param {Object} patch - Partial save fields to update.
 * @returns {Object} The new complete save object.
 */
export function writeSave(patch) {
  const current = loadSave() || createDefaultSave();
  const next = { ...current, ...patch, savedAt: new Date().toISOString() };
  if (patch?.cheatCode) {
    const code = patch.cheatCode;
    const flags = [...(current.cheatFlags || [])];
    if (code === "RESET") {
      next.cheatFlags = [];
    } else if (code === "CPD") {
      // CPD is a permanent unlock, not a toggleable cheat - don't add to flags
      next.cheatFlags = flags;
    } else if (flags.includes(code)) {
      next.cheatFlags = flags.filter((c) => c !== code);
    } else {
      next.cheatFlags = [...flags, code];
    }
  }
  if (patch?.stars) next.stars = { ...current.stars, ...patch.stars };
  if (patch?.armor) next.armor = { ...current.armor, ...patch.armor };
  if (patch?.unlockedArmors) next.unlockedArmors = Array.from(new Set([...(current.unlockedArmors || []), ...patch.unlockedArmors]));
  if ("equippedArmorId" in (patch || {})) {
    next.equippedArmorId = ARMOR_IDS.includes(patch.equippedArmorId) ? patch.equippedArmorId : null;
  }
  if (next.equippedArmorId && !isArmorUnlocked(next, next.equippedArmorId)) next.equippedArmorId = null;
  if (patch?.settings) {
    next.settings = { ...current.settings, ...patch.settings };
    next.settings.backgrounds = { ...current.settings.backgrounds, ...(patch.settings.backgrounds || {}) };
    next.settings.controls = { ...current.settings.controls, ...(patch.settings.controls || {}) };
  }
  if (patch?.abilities) next.abilities = { ...current.abilities, ...patch.abilities };
  next.abilities = addCharacterStarterAbility(next.abilities || {}, next.character);
  next.abilityLoadout = normalizeAbilityLoadout(
    patch?.abilityLoadout || current.abilityLoadout,
    next.abilities
  );
  // Handle stageLoadout updates
  if (patch?.stageLoadout) {
    const baseSL = createDefaultSave().stageLoadout;
    next.stageLoadout = {
      primary: patch.stageLoadout.primary ?? current.stageLoadout?.primary ?? baseSL.primary,
      secondary: patch.stageLoadout.secondary ?? current.stageLoadout?.secondary ?? baseSL.secondary,
      character: Number.isInteger(patch.stageLoadout.character) ? patch.stageLoadout.character : current.stageLoadout?.character ?? baseSL.character,
      armor: {
        ...baseSL.armor,
        ...(current.stageLoadout?.armor || {}),
        ...(patch.stageLoadout.armor || {}),
      },
      abilityLoadout: Array.isArray(patch.stageLoadout.abilityLoadout)
        ? normalizeAbilityLoadout(patch.stageLoadout.abilityLoadout, next.abilities)
        : current.stageLoadout?.abilityLoadout || baseSL.abilityLoadout,
      equippedArmorId: "equippedArmorId" in patch.stageLoadout
        ? (ARMOR_IDS.includes(patch.stageLoadout.equippedArmorId) ? patch.stageLoadout.equippedArmorId : null)
        : (current.stageLoadout?.equippedArmorId ?? baseSL.equippedArmorId ?? null),
      presets: Array.isArray(patch.stageLoadout.presets)
        ? patch.stageLoadout.presets.slice(0, 3).map((p, i) => (p && typeof p === "object" ? { ...baseSL.presets[i] || {}, ...p } : { ...baseSL.presets[i] || {} }))
        : current.stageLoadout?.presets || baseSL.presets,
      copiedFromStoryAt: patch.stageLoadout.copiedFromStoryAt ?? current.stageLoadout?.copiedFromStoryAt ?? null,
    };
    if (next.stageLoadout.equippedArmorId && !isArmorUnlocked(next, next.stageLoadout.equippedArmorId)) next.stageLoadout.equippedArmorId = null;
  }
  if (patch?.collectedCoins) {
    next.collectedCoins = { ...current.collectedCoins, ...patch.collectedCoins };
  }
  if (patch?.voidRifts) {
    next.voidRifts = { ...(current.voidRifts || {}), ...patch.voidRifts };
  }
  if (patch?.voidStoryRanks) {
    next.voidStoryRanks = { ...(current.voidStoryRanks || {}), ...patch.voidStoryRanks };
  }
  if (patch?.voidStageRecords) {
    next.voidStageRecords = { ...(current.voidStageRecords || {}), ...patch.voidStageRecords };
  }
  if (next.voidRifts && voidRiftProgress(next).complete) next.voidEmblem = true;
  if (next.voidEmblem) next.voidGaugeUnlocked = true;
  localStorage.setItem(saveSlotKey(getActiveSaveSlot()), JSON.stringify(next));
  syncSaveToBackend(next).catch(() => {});
  return next;
}

/**
 * Check if any save data exists in the active slot.
 * @returns {boolean} True if a save exists.
 */
export function hasSave() {
  const save = loadSave();
  return Boolean(save);
}

/**
 * Get the active loadout for a stage based on mode and stage rules.
 * Main Mode (story) uses the story loadout.
 * Challenge, Arcade, Time Trial, Weekly, Mutator and any stage with weaponRules uses the stage loadout.
 * @param {Object} save - Save object.
 * @param {number} stageId - Stage ID.
 * @param {string} mode - Game mode: "story", "challenge", "arcade", "timeTrial", "weekly", "mutator", etc.
 * @param {Object} level - Level data (optional, for checking weaponRules).
 * @returns {Object} Loadout object with primary, secondary, character, armor, abilityLoadout.
 */
export function getActiveLoadout(save, stageId, mode = "story", level = null) {
  const useStageLoadout = mode !== "story" || (level?.weaponRules && Object.keys(level.weaponRules).length > 0);
  const ownedEquippedArmorId = (id) => (id && isArmorOwned(save, id) ? id : null);
  if (!useStageLoadout) {
    // Story loadout
    return {
      primary: save.primary,
      secondary: save.secondary,
      character: save.character,
      armor: save.armor,
      equippedArmorId: ownedEquippedArmorId(save.equippedArmorId),
      abilityLoadout: save.abilityLoadout,
    };
  }
  // Stage loadout - ensure it exists (migration safety)
  const sl = save.stageLoadout || createDefaultSave().stageLoadout;
  return {
    primary: sl.primary,
    secondary: sl.secondary,
    character: sl.character,
    armor: sl.armor,
    equippedArmorId: ownedEquippedArmorId(sl.equippedArmorId),
    abilityLoadout: sl.abilityLoadout,
  };
}

/**
 * Clear a save slot (and legacy key if slot 1).
 * @param {number} slot - Save slot to clear (1-3), defaults to active slot.
 * @throws {RangeError} If slot is not 1-3.
 */
export function clearSave(slot = getActiveSaveSlot()) {
  if (!isValidSaveSlot(slot)) throw new RangeError(`Save slot must be between 1 and ${SAVE_SLOT_COUNT}.`);
  localStorage.removeItem(saveSlotKey(slot));
  if (slot === 1) {
    localStorage.removeItem(SAVE_KEY);
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  }
}

/**
 * Count how many stars were collected in a specific stage.
 * @param {Object} save - Save object.
 * @param {number} stage - Stage number.
 * @returns {number} Number of stars collected (0-6).
 */
export function stageStars(save, stage) {
  const list = save?.stars?.[stage] || [];
  return list.filter(Boolean).length;
}

/**
 * Count total stars collected across all original campaign stages.
 * @param {Object} save - Save object.
 * @returns {number} Total stars.
 */
export function totalStars(save) {
  return Object.entries(save?.stars || {}).reduce((sum, [stage, list]) => ORIGINAL_STAGES.includes(Number(stage)) ? sum + list.filter(Boolean).length : sum, 0);
}

/**
 * Check if all collectibles (stars + coins) have been collected for a list of stages.
 * @param {Object} save - Save object.
 * @param {Array<number>} stages - Stage numbers to check.
 * @returns {boolean} True if all collectibles found.
 */
export function hasAllStageCollectibles(save, stages) {
  return stages.every((stage) => {
    const needed = stage === 10 ? 1 : 5;
    return (save?.stars?.[stage] || []).slice(0, needed).filter(Boolean).length === needed;
  });
}

/**
 * Check if the postgame (New World) has been unlocked.
 * Requires all original stages cleared with S-rank and all collectibles found.
 * @param {Object} save - Save object.
 * @returns {boolean} True if postgame is unlocked.
 */
export function hasPostgameUnlock(save) {
  if (!save) return false;
  const stages = ORIGINAL_STAGES;
  return stages.every((stage) => (save.cleared || []).includes(stage) && save.storyRanks?.[stage] === "S") && hasAllStageCollectibles(save, stages);
}

/**
 * Check if the final secret content has been unlocked.
 * Requires postgame unlock plus all New World stages cleared with S-rank and collectibles.
 * @param {Object} save - Save object.
 * @returns {boolean} True if final secret is unlocked.
 */
export function hasFinalSecretUnlock(save) {
  if (!save || !hasPostgameUnlock(save)) return false;
  const stages = NEW_WORLD_STAGES;
  return stages.every((stage) => (save.cleared || []).includes(stage) && save.storyRanks?.[stage] === "S") && hasAllStageCollectibles(save, stages);
}

/**
 * Get the number of visible story stages (campaign stages).
 * @param {Object} save - Save object (unused, for API consistency).
 * @returns {number} Number of campaign stages (10).
 */
export function visibleStoryStageCount(save) {
  return MAIN_STAGES;
}

/**
 * Get the maximum possible stars in visible story stages.
 * @param {Object} save - Save object (unused, for API consistency).
 * @returns {number} Maximum stars (60 for 10 stages × 6 stars).
 */
export function visibleStoryMaxStars(save) {
  return MAX_STARS;
}

/**
 * Check if the Challenge Mode / Level Select is unlocked.
 * Requires all 10 campaign stages to be cleared.
 * @param {Object} save - Save object.
 * @returns {boolean} True if level select is unlocked.
 */
export function isLevelSelectUnlocked(save) {
  return Boolean(save && Array.from({ length: MAIN_STAGES }, (_, i) => i + 1).every((stage) => (save.cleared || []).includes(stage)));
}

export const CHALLENGE_TOTAL = 30;
export const CHALLENGE_GROUP_SIZE = 7;
const CHALLENGE_RANK_ORDER = { D: 1, C: 2, B: 3, A: 4, S: 5, SS: 6, VOID: 7 };

/**
 * Mark a challenge as completed and add its emblem to the save.
 * @param {number} id - Challenge ID (1-30).
 * @param {string} [rank] - Rank grade achieved; only stored if it beats the saved best.
 * @returns {Object} Updated save object.
 */
export function completeChallenge(id, rank) {
  if (!Number.isInteger(id) || id < 1 || id > 30) return loadSave();
  const save = loadSave() || createDefaultSave();
  const challengeEmblems = [...new Set([...(save.challengeEmblems || []), id])];
  const updates = { challengeEmblems };
  const existingRank = save.challengeRanks?.[id];
  if (rank && CHALLENGE_RANK_ORDER[rank] && (!existingRank || CHALLENGE_RANK_ORDER[rank] > CHALLENGE_RANK_ORDER[existingRank])) {
    updates.challengeRanks = { ...(save.challengeRanks || {}), [id]: rank };
  }
  return writeSave(updates);
}

/**
 * Record an S-rank achievement for a challenge.
 * @param {number} id - Challenge ID (1-30).
 * @returns {Object} Updated save object.
 */
export function recordChallengeSRank(id) {
  if (!Number.isInteger(id) || id < 1 || id > 30) return loadSave();
  const save = loadSave() || createDefaultSave();
  const challengeSRanks = { ...(save.challengeSRanks || {}), [id]: true };
  return writeSave({ challengeSRanks });
}

/**
 * Record the best rank achieved for a challenge.
 * @param {number} id - Challenge ID (1-30).
 * @param {string} rank - Rank grade (D, C, B, A, S, SS, VOID).
 * @returns {Object} Updated save object.
 */
export function recordChallengeRank(id, rank) {
  if (!Number.isInteger(id) || id < 1 || id > 30) return loadSave();
  if (!rank || !CHALLENGE_RANK_ORDER[rank]) return loadSave();
  const save = loadSave() || createDefaultSave();
  const existing = save.challengeRanks?.[id];
  if (existing && CHALLENGE_RANK_ORDER[existing] >= CHALLENGE_RANK_ORDER[rank]) return save; // Don't downgrade
  const challengeRanks = { ...(save.challengeRanks || {}), [id]: rank };
  return writeSave({ challengeRanks });
}

/**
 * Get the best rank achieved for a challenge.
 * @param {Object} save - Save object.
 * @param {number} id - Challenge ID.
 * @returns {string|null} Rank grade or null if not yet completed.
 */
export function getChallengeRank(save, id) {
  if (!save?.challengeRanks) return null;
  return save.challengeRanks[id] || null;
}

/**
 * Count how many S-ranks have been earned in a challenge batch (1-8, 9-16, 17-24).
 * @param {Object} save - Save object.
 * @param {number} batch - Batch number (1, 2, or 3).
 * @returns {number} Number of S-ranks in that batch.
 */
export function getChallengeBatchSRankCount(save, batch) {
  if (!save?.challengeSRanks) return 0;
  const start = (batch - 1) * 8 + 1;
  const end = Math.min(batch * 8, 30);
  let count = 0;
  for (let id = start; id <= end; id += 1) {
    if (save.challengeSRanks[id]) count += 1;
  }
  return count;
}

/**
 * Check if a challenge batch is unlocked.
 * Batch 1 (1-8): Unlocked after clearing all 10 main stages.
 * Batch 2 (9-16): Unlocked after earning 6 S-ranks in Batch 1.
 * Batch 3 (17-24): Unlocked after earning 6 S-ranks in Batch 2.
 * @param {Object} save - Save object.
 * @param {number} batch - Batch number (1, 2, or 3).
 * @returns {boolean} True if batch is unlocked.
 */
export function isChallengeBatchUnlocked(save, batch) {
  if (!save) return false;
  // Batch 1 requires main campaign completion
  if (batch === 1) return isLevelSelectUnlocked(save);
  // Batch 2 requires 6 S-ranks in Batch 1
  if (batch === 2) return getChallengeBatchSRankCount(save, 1) >= 6;
  // Batch 3 requires 6 S-ranks in Batch 2
  if (batch === 3) return getChallengeBatchSRankCount(save, 2) >= 6;
  // Batch 4 requires 6 S-ranks in Batch 3
  if (batch === 4) return getChallengeBatchSRankCount(save, 3) >= 6;
  return false;
}

/**
 * Get the progressive-unlock group (0-based, CHALLENGE_GROUP_SIZE stages each)
 * for a challenge ID.
 * @param {number} challengeId - Challenge ID (1-30).
 * @returns {number} Group index (0 for challenges 1-7, 1 for 8-14, ...).
 */
export function getChallengeGroup(challengeId) {
  if (!Number.isInteger(challengeId) || challengeId < 1) return 0;
  return Math.floor((challengeId - 1) / CHALLENGE_GROUP_SIZE);
}

/**
 * ID range of a challenge group, clamped to the total challenge count so a
 * final partial group is handled correctly.
 * @param {number} group - 0-based group index.
 * @returns {{start: number, end: number, size: number}} Inclusive ID range.
 */
export function getChallengeGroupRange(group) {
  const start = group * CHALLENGE_GROUP_SIZE + 1;
  const end = Math.min(group * CHALLENGE_GROUP_SIZE + CHALLENGE_GROUP_SIZE, CHALLENGE_TOTAL);
  return { start, end, size: Math.max(0, end - start + 1) };
}

/** Total number of challenge groups (final group may be partial). */
export function getChallengeGroupCount() {
  return Math.ceil(CHALLENGE_TOTAL / CHALLENGE_GROUP_SIZE);
}

/**
 * Count stages in a group whose best rank meets or beats SS (SS or VOID).
 * @param {Object} save - Save object.
 * @param {number} group - 0-based group index.
 * @returns {number} Number of SS-or-better ranks in the group.
 */
export function getChallengeGroupSSCount(save, group) {
  const { start, end } = getChallengeGroupRange(group);
  let count = 0;
  for (let id = start; id <= end; id += 1) {
    if ((CHALLENGE_RANK_ORDER[save?.challengeRanks?.[id]] || 0) >= CHALLENGE_RANK_ORDER.SS) count += 1;
  }
  return count;
}

/**
 * Whether a stage was reachable under the legacy batch system (batch 2+ via
 * 6 S-ranks in the previous batch, then sequentially). Used only to keep
 * previously unlocked stages unlocked after the group-of-7 change.
 */
function legacyChallengeStageUnlocked(save, challengeId) {
  const batch = Math.ceil(challengeId / 8);
  if (batch < 2) return false;
  if (getChallengeBatchSRankCount(save, batch - 1) < 6) return false;
  if (challengeId === (batch - 1) * 8 + 1) return true;
  return (save?.challengeEmblems || []).includes(challengeId - 1);
}

/**
 * Check if a challenge group is unlocked. Group 0 is always available; a
 * later group unlocks once every stage of the previous group has an SS (or
 * better) rank. Groups the player already has progress in — or had reached
 * under the legacy batch rules — stay unlocked.
 * @param {Object} save - Save object.
 * @param {number} group - 0-based group index.
 * @returns {boolean} True if the group is unlocked.
 */
export function isChallengeGroupUnlocked(save, group) {
  if (!save || !Number.isInteger(group) || group < 0) return false;
  if (group === 0) return true;
  const { start, end, size } = getChallengeGroupRange(group);
  if (size === 0) return false;
  if (getChallengeGroupSSCount(save, group - 1) >= getChallengeGroupRange(group - 1).size) return true;
  const emblems = save.challengeEmblems || [];
  for (let id = start; id <= end; id += 1) {
    if (emblems.includes(id) || save.challengeRanks?.[id] || save.challengeSRanks?.[id]) return true;
    if (legacyChallengeStageUnlocked(save, id)) return true;
  }
  return false;
}

/**
 * Check if a specific challenge is unlocked under progressive group unlocking:
 * Group 1 (challenges 1-7) first, then each next group of seven after SS
 * ranks on every stage of the previous group. Challenge Mode only — Main
 * Mode progression is unaffected.
 * @param {Object} save - Save object.
 * @param {number} challengeId - Challenge ID (1-30).
 * @returns {boolean} True if challenge is unlocked.
 */
export function isChallengeUnlocked(save, challengeId) {
  if (!Number.isInteger(challengeId) || challengeId < 1 || challengeId > 30) return false;
  return isChallengeGroupUnlocked(save, getChallengeGroup(challengeId));
}

/**
 * Get the batch number (1-4) for a challenge ID.
 * @param {number} challengeId - Challenge ID (1-30).
 * @returns {number} Batch number (1-4).
 */
export function getChallengeBatch(challengeId) {
  return Math.ceil(challengeId / 8);
}

/**
 * Record a coin collected in a challenge stage.
 * @param {number} stage - Challenge stage number (must be in COIN_CHALLENGE_STAGES).
 * @param {number} index - Coin index (0-based).
 * @returns {Object} Updated save object.
 * @throws {RangeError} If stage or index is invalid.
 */
export function recordCoin(stage, index) {
  if (!COIN_CHALLENGE_STAGES.includes(stage) || !Number.isInteger(index) || index < 0 || index >= COINS_PER_CHALLENGE_STAGE) {
    throw new RangeError("Coin progress must reference a valid challenge stage and coin index.");
  }
  const save = loadSave() || createDefaultSave();
  const coins = [...(save.collectedCoins?.[stage] || [])];
  if (coins[index]) return save;
  while (coins.length <= index) coins.push(false);
  coins[index] = true;
  return writeSave({ collectedCoins: { [stage]: coins } });
}

/**
 * Check if a stage is unlocked for the current save.
 * Considers campaign progression, secret stage requirements, and postgame unlocks.
 * @param {Object} save - Save object.
 * @param {number} stage - Stage number to check.
 * @returns {boolean} True if stage is unlocked.
 */
export function isStageUnlocked(save, stage) {
  if (stage <= 1) return true;
  if (!save) return false;
  if (STAR_SECRETS[stage]) return stageStars(save, STAR_SECRETS[stage]) >= STARS_PER_STAGE;
  if (SECRET_STAGES.slice(0, 5).includes(stage)) return (save.secrets || []).includes(stage);
  if (NEW_WORLD_STAGES.includes(stage)) return hasPostgameUnlock(save);
  if (stage === NEW_WORLD_FINAL_STAGE) return hasFinalSecretUnlock(save);
  if (stage > MAIN_STAGES) return false;
  if ((save.highestStage || 1) >= stage) return true;
  return (save.cleared || []).includes(stage - 1);
}

/**
 * Mark a stage as completed and update all related progress.
 * Handles: cleared stages, secrets, story ranks, stage records, star collection,
 * secret abilities, secret weapons, orb rewards, and highest stage reached.
 * @param {number} stage - Stage number that was completed.
 * @param {Object} opts - Completion options.
 * @param {number} opts.collected - Stars collected this run.
 * @param {boolean} opts.noDeath - True if no death occurred (awards 6th star).
 * @param {number} opts.coins - Coins collected this run.
 * @param {number} opts.coinsTotal - Total coins available in stage.
 * @param {Object|null} opts.rank - Rank object with grade property.
 * @param {number} opts.time - Completion time in seconds.
 * @param {number} opts.score - Score earned.
 * @returns {Object} Updated save object.
 */
export function completeStage(stage, { collected = 0, noDeath = false, coins = 0, coinsTotal = 0, rank = null, time = 0, score = 0, rewardMult = 1 } = {}) {
  const save = loadSave() || createDefaultSave();
  const cleared = new Set([...(save.cleared || []), stage]);
  const secrets = new Set(save.secrets || []);
  const abilities = { ...save.abilities };
  const stars = { ...save.stars };
  const storyRanks = { ...save.storyRanks };
  const stageRecords = { ...save.stageRecords };
  const previousRecord = stageRecords[stage] || {};
  stageRecords[stage] = {
    bestTime: previousRecord.bestTime ? Math.min(previousRecord.bestTime, Math.max(0, time)) : Math.max(0, time),
    bestScore: Math.max(previousRecord.bestScore || 0, Math.max(0, score)),
    bestCoins: Math.max(previousRecord.bestCoins || 0, Math.max(0, coins)),
  };
  const unlockedWeapons = new Set(save.unlockedWeapons || []);
  let unlockedAbility = null;
  let replacementAbility = null;
  let abilityRank = 0;
  let abilityUpgraded = false;
  let unlockedWeapon = null;
  let unlockedSecret = null;

  if (stage >= 1 && stage <= 5 && collected >= STARS_COLLECTIBLE) {
    const secret = stage + 10;
    if (!secrets.has(secret)) {
      secrets.add(secret);
      unlockedSecret = secret;
    }
  }

  if (rank?.grade) {
    const order = ["D", "C", "B", "A", "S", "SS", "VOID"];
    const oldRank = storyRanks[stage];
    if (order.includes(rank.grade) && (!oldRank || order.indexOf(rank.grade) > order.indexOf(oldRank))) storyRanks[stage] = rank.grade;
  }

  if (SECRET_ABILITIES[stage]) {
    const ability = SECRET_ABILITIES[stage];
    const currentRank = Number(abilities[ability]) || 0;
    abilityRank = Math.min(MAX_ABILITY_RANK, currentRank + 1);
    abilityUpgraded = currentRank > 0 && abilityRank > currentRank;
    unlockedAbility = ability;
    abilities[ability] = abilityRank;
    if (currentRank > 0 && !abilities.wallcling) {
      replacementAbility = "wallcling";
      abilities[replacementAbility] = 1;
    }
  }

  if (SECRET_WEAPON_REWARDS[stage]) {
    const reward = SECRET_WEAPON_REWARDS[stage];
    if (!unlockedWeapons.has(reward)) {
      unlockedWeapon = reward;
      unlockedWeapons.add(reward);
    }
  }

  // Coin challenge progress is recorded separately; premium weapons are sold in the shop.

  if (noDeath) {
    const list = [...(stars[stage] || Array(STARS_PER_STAGE).fill(false))];
    list[5] = true;
    stars[stage] = list;
  }

  // Unlock armor pieces tied to this stage's (updated) rank or collectible count.
  const unlockedArmors = new Set(save.unlockedArmors || []);
  for (const id of getUnlockedArmors(save)) unlockedArmors.add(id);
  const newlyUnlockedArmors = [];
  const stageStarCount = (stars[stage] || []).filter(Boolean).length;
  for (const piece of ARMOR_PIECES) {
    if (unlockedArmors.has(piece.id)) continue;
    const { kind, target, value } = piece.unlock;
    if (target !== stage) continue;
    let eligible = false;
    if (kind === "rank") {
      const rankOrder = { D: 1, C: 2, B: 3, A: 4, S: 5, SS: 6, VOID: 7 };
      const bestRank = storyRanks[stage];
      eligible = Boolean(bestRank && rankOrder[bestRank] >= rankOrder[value]);
    } else if (kind === "collectible") {
      eligible = Math.max(stageStarCount, Math.min(collected || 0, STARS_TOTAL)) >= value;
    }
    if (eligible) {
      unlockedArmors.add(piece.id);
      newlyUnlockedArmors.push(piece.id);
    }
  }

  const orbGain = Math.round((
    (stage > MAIN_STAGES && stage <= 18 ? ORBS_PER_SECRET : ORBS_PER_STAGE) +
    collected * ORBS_PER_STAR +
    Math.max(0, coins) * 2 +
    (coinsTotal > 0 && coins >= coinsTotal ? 20 : 0) +
    (unlockedWeapon ? 60 : 0) +
    (unlockedSecret ? 40 : 0)
  ) * Math.max(0, rewardMult || 1));

  const next = writeSave({
    cleared: Array.from(cleared),
    secrets: Array.from(secrets),
    abilities,
    stars,
    storyRanks,
    stageRecords,
    unlockedWeapons: Array.from(unlockedWeapons),
    unlockedArmors: Array.from(unlockedArmors),
    orbs: (save.orbs || 0) + orbGain,
    highestStage: MAIN_STAGES >= stage ? Math.min(MAIN_STAGES, Math.max(save.highestStage || 1, stage + 1)) : save.highestStage,
  });
  return { save: next, unlockedSecret, unlockedAbility, replacementAbility, abilityRank, abilityUpgraded, unlockedWeapon, unlockedArmors: newlyUnlockedArmors, orbGain };
}

/**
 * Record a star collected in a stage.
 * @param {number} stage - Stage number.
 * @param {number} index - Star index (0-5).
 * @returns {Object} Updated save object.
 */
export function recordStar(stage, index) {
  const save = loadSave() || createDefaultSave();
  const list = [...(save.stars[stage] || Array(STARS_PER_STAGE).fill(false))];
  list[index] = true;
  return writeSave({ stars: { [stage]: list } });
}

/** True when a stage carries Rifts in Void Mode (Main Campaign ids 1-10). */
export function isVoidRiftStage(stage) {
  return VOID_RIFT_STAGE_IDS.includes(Number(stage));
}

/** Sanitized Rift flags for one stage: always VOID_RIFTS_PER_STAGE booleans. */
export function stageVoidRifts(save, stage) {
  const list = save?.voidRifts?.[stage];
  return Array.from({ length: VOID_RIFTS_PER_STAGE }, (_, i) => Boolean(list?.[i]));
}

/** Canonical Rift progress across all Void Story Stages. */
export function voidRiftProgress(save) {
  let collected = 0;
  for (const stage of VOID_RIFT_STAGE_IDS) {
    collected += stageVoidRifts(save, stage).filter(Boolean).length;
  }
  return { collected, total: VOID_RIFT_TOTAL, perStage: VOID_RIFTS_PER_STAGE, complete: collected >= VOID_RIFT_TOTAL };
}

/**
 * Record a Rift collected in a Void Story Stage. Idempotent: replays never
 * duplicate a Rift. Completing the full set earns the Void Emblem and
 * unlocks the Void Gauge (both persisted, enforced again in writeSave).
 * @returns {Object} Updated save object.
 */
export function recordRift(stage, index) {
  if (!isVoidRiftStage(stage) || !Number.isInteger(index) || index < 0 || index >= VOID_RIFTS_PER_STAGE) return loadSave() || createDefaultSave();
  const save = loadSave() || createDefaultSave();
  const list = [...stageVoidRifts(save, stage)];
  if (list[index]) return save;
  list[index] = true;
  const voidRifts = { ...(save.voidRifts || {}), [stage]: list };
  const patch = { voidRifts };
  if (voidRiftProgress({ voidRifts }).complete) {
    patch.voidEmblem = true;
    patch.voidGaugeUnlocked = true;
  }
  return writeSave(patch);
}

const VOID_RANK_ORDER = { D: 1, C: 2, B: 3, A: 4, S: 5, SS: 6, VOID: 7 };

/**
 * Record the best Void rank for a stage, separately from Normal storyRanks.
 * Keeps the best time/score in voidStageRecords.
 * @returns {Object} Updated save object.
 */
export function recordVoidStoryRank(stage, grade, { time = 0, score = 0 } = {}) {
  if (!isVoidRiftStage(stage) || !VOID_RANK_ORDER[grade]) return loadSave() || createDefaultSave();
  const save = loadSave() || createDefaultSave();
  const patch = {};
  const existing = save.voidStoryRanks?.[stage];
  if (!existing || VOID_RANK_ORDER[grade] > VOID_RANK_ORDER[existing]) {
    patch.voidStoryRanks = { ...(save.voidStoryRanks || {}), [stage]: grade };
  }
  const prev = save.voidStageRecords?.[stage] || {};
  patch.voidStageRecords = {
    ...(save.voidStageRecords || {}),
    [stage]: {
      bestTime: prev.bestTime ? Math.min(prev.bestTime, Math.max(0, time)) : Math.max(0, time),
      bestScore: Math.max(prev.bestScore || 0, Math.max(0, score)),
    },
  };
  return writeSave(patch);
}

/**
 * Grant any Void weapons whose requirement for `stage` is now met, based on
 * the BEST saved Void rank + collected Rifts (so earlier SS runs count too).
 * Tiers: ss = SS+, void = VOID (100), ssRifts = SS+ and all 3 stage Rifts.
 * @returns {{save: Object, unlocked: string[]}} Newly granted weapon ids.
 */
export function unlockVoidWeaponsForStage(stage) {
  const save = loadSave() || createDefaultSave();
  const rankValue = VOID_RANK_ORDER[save.voidStoryRanks?.[stage]] || 0;
  if (rankValue < VOID_RANK_ORDER.SS) return { save, unlocked: [] };
  const riftsComplete = stageVoidRifts(save, stage).every(Boolean);
  const owned = new Set(save.unlockedWeapons || []);
  const unlocked = [];
  VOID_WEAPON_REWARDS.forEach(({ id, stage: rewardStage, tier }) => {
    if (rewardStage !== Number(stage) || owned.has(id)) return;
    const eligible =
      tier === "ss" ||
      (tier === "void" && rankValue >= VOID_RANK_ORDER.VOID) ||
      (tier === "ssRifts" && riftsComplete);
    if (eligible) {
      owned.add(id);
      unlocked.push(id);
    }
  });
  if (!unlocked.length) return { save, unlocked };
  return { save: writeSave({ unlockedWeapons: Array.from(owned) }), unlocked };
}

/**
 * Save a checkpoint within a stage for resuming later.
 * @param {number} stage - Stage number.
 * @param {number} checkpointIndex - Checkpoint index.
 * @returns {Object} Updated save object.
 */
export function saveCheckpoint(stage, checkpointIndex) {
  return writeSave({ checkpoint: { stage, index: checkpointIndex } });
}

// --- ownership helpers -------------------------------------------------------
// Weapons, the fourth frame and the shop palettes are gated here so every
// screen (loadout, shop, HUD) agrees on what the player actually owns.

/**
 * Check if a weapon is owned by the player.
 * Base weapons are always owned; shop and secret weapons require unlock.
 * @param {Object} save - Save object.
 * @param {string} id - Weapon ID.
 * @returns {boolean} True if weapon is owned.
 */
export function isWeaponOwned(save, id) {
  const weapon = WEAPONS[id];
  if (!weapon) return false;
  if (["rail", "seeker", "lance", ...SECRET_WEAPONS, ...VOID_WEAPONS].includes(id)) return (save?.unlockedWeapons || []).includes(id);
  return true;
}

/**
 * Check if an armor piece is owned by the player.
 * @param {Object} save - Save object.
 * @param {string} id - Armor piece id.
 * @returns {boolean} True if armor is owned/unlocked.
 */
export function isArmorOwned(save, id) {
  return isArmorUnlocked(save, id);
}

/**
 * Get the equipped armor piece for a save (or the equipped armor colors).
 * @param {Object} save - Save object.
 * @returns {Object|null} The armor piece object, or null if none equipped.
 */
export function getEquippedArmor(save) {
  if (!save) return null;
  const id = save.equippedArmorId;
  if (!id || !isArmorOwned(save, id)) return null;
  return getArmorPiece(id);
}

/**
 * Check if a character frame is owned by the player.
 * Checks current save and all other save slots for the unlock.
 * @param {Object} save - Save object.
 * @param {number} index - Character index.
 * @returns {boolean} True if character is owned.
 */
export function isCharacterOwned(save, index) {
  if (!(index in LOCKED_CHARACTERS)) return true;
  if ((save?.unlockedCharacters || []).includes(index)) return true;
  for (let slot = 1; slot <= SAVE_SLOT_COUNT; slot += 1) {
    const slotSave = loadSave(slot);
    if ((slotSave?.unlockedCharacters || []).includes(index)) return true;
  }
  return false;
}

/**
 * Check if an ability is owned by the player.
 * @param {Object} save - Save object.
 * @param {string} id - Ability id.
 * @returns {boolean} True if ability is owned.
 */
export function isAbilityOwned(save, id) {
  return Number((save?.abilities || {})[id] || 0) > 0;
}

/**
 * Check if a palette is owned by the player.
 * @param {Object} save - Save object.
 * @param {string} name - Palette name.
 * @returns {boolean} True if palette is owned.
 */
export function isPaletteOwned(save, name) {
  if (!(name in LOCKED_PALETTES)) return true;
  return (save?.unlockedPalettes || []).includes(name);
}

/**
 * Get allowed weapons for a stage based on weaponRules.
 * Returns an array of owned weapons with allowed status and reason.
 * @param {Object} save - Save object.
 * @param {Object} level - Level data with optional weaponRules.
 * @returns {Array} Array of {id, allowed, reason, weapon} for each owned weapon.
 */
export function getAllowedWeapons(save, level) {
  const ownedWeapons = WEAPON_ORDER.filter((id) => isWeaponOwned(save, id));
  const rules = level?.weaponRules || {};
  
  // No rules = everything allowed
  if (!rules || Object.keys(rules).length === 0) {
    return ownedWeapons.map((id) => ({ id, allowed: true, reason: "", weapon: WEAPONS[id] }));
  }

  const { allowedWeapons, allowedTypes, bannedWeapons, forcedPrimary, forcedSecondary, reason } = rules;

  return ownedWeapons.map((id) => {
    const weapon = WEAPONS[id];
    let allowed = true;
    let blockReason = "";

    // Check banned weapons list
    if (bannedWeapons && bannedWeapons.includes(id)) {
      allowed = false;
      blockReason = reason || `${weapon.name} is banned in this stage`;
    }
    // Check allowed weapons list (whitelist)
    else if (allowedWeapons && allowedWeapons.length > 0 && !allowedWeapons.includes(id)) {
      allowed = false;
      blockReason = reason || `Only specific weapons allowed in this stage`;
    }
    // Check allowed types
    else if (allowedTypes && allowedTypes.length > 0 && !allowedTypes.includes(weapon.type)) {
      allowed = false;
      blockReason = reason || `${weapon.type.toUpperCase()} weapons not allowed in this stage`;
    }
    // Forced primary/secondary (only for specific slots, handled at equip time)
    // We don't block here, the UI will handle slot-specific forcing

    return { id, allowed, reason: blockReason, weapon };
  });
}

// Re-export arcade balance for UI pages
export { ARCADE_BALANCE, ARCADE_MODES, ARCADE_REWARDS, TIME_TRIAL_BALANCE, TRAINING_BALANCE, WEEKLY_CHALLENGE_BALANCE, MUTATOR_BALANCE, STAGE_PAR_TIMES, VOID_MODE, VOID_RIFT_STAGE_IDS, VOID_RIFTS_PER_STAGE, VOID_RIFT_TOTAL };

/**
 * Create a summary object for a save slot (for the load game UI).
 * @param {Object} save - Save object.
 * @returns {Object|null} Summary with stage, stars, character, savedAt, or null if no save.
 */
export function saveSummary(save) {
  if (!save) return null;
  return clone({
    stage: save.highestStage,
    stars: totalStars(save),
    character: CHARACTERS[save.character]?.name || CHARACTERS[0].name,
    savedAt: save.savedAt,
  });
}

// =============================================================================
//  PERFORMANCE UTILITIES (Phase 6)
// =============================================================================

/** Simple entity cap to prevent runaway object counts. */
export const entityCap = {
  maxEnemies: 60,
  maxBullets: 120,
  maxEnemyBullets: 180,
  maxEffects: 300,
  maxPickups: 30,
  reset() {
    this.activeEnemies = 0;
    this.activeBullets = 0;
    this.activeEnemyBullets = 0;
    this.activeEffects = 0;
    this.activePickups = 0;
  },
  canSpawnEnemy() { return this.activeEnemies < this.maxEnemies; },
  canSpawnBullet() { return this.activeBullets < this.maxBullets; },
  canSpawnEnemyBullet() { return this.activeEnemyBullets < this.maxEnemyBullets; },
  canSpawnEffect() { return this.activeEffects < this.maxEffects; },
  canSpawnPickup() { return this.activePickups < this.maxPickups; },
  registerEnemy() { this.activeEnemies++; },
  unregisterEnemy() { this.activeEnemies = Math.max(0, this.activeEnemies - 1); },
  registerBullet() { this.activeBullets++; },
  unregisterBullet() { this.activeBullets = Math.max(0, this.activeBullets - 1); },
  registerEnemyBullet() { this.activeEnemyBullets++; },
  unregisterEnemyBullet() { this.activeEnemyBullets = Math.max(0, this.activeEnemyBullets - 1); },
  registerEffect() { this.activeEffects++; },
  unregisterEffect() { this.activeEffects = Math.max(0, this.activeEffects - 1); },
  registerPickup() { this.activePickups++; },
  unregisterPickup() { this.activePickups = Math.max(0, this.activePickups - 1); },
};

/** Spatial hash grid for collision broadphase (Phase 6). */
export const collisionGrid = {
  cellSize: 64,
  grid: new Map(),
  clear() { this.grid.clear(); },
  _key(x, y) { return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`; },
  insert(entity) {
    const minX = Math.floor((entity.x - (entity.radius || 0)) / this.cellSize);
    const maxX = Math.floor((entity.x + entity.w + (entity.radius || 0)) / this.cellSize);
    const minY = Math.floor((entity.y - (entity.radius || 0)) / this.cellSize);
    const maxY = Math.floor((entity.y + entity.h + (entity.radius || 0)) / this.cellSize);
    for (let gx = minX; gx <= maxX; gx++) {
      for (let gy = minY; gy <= maxY; gy++) {
        const key = `${gx},${gy}`;
        if (!this.grid.has(key)) this.grid.set(key, []);
        this.grid.get(key).push(entity);
      }
    }
  },
  query(x, y, radius = 0) {
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    const results = new Set();
    for (let gx = minX; gx <= maxX; gx++) {
      for (let gy = minY; gy <= maxY; gy++) {
        const cell = this.grid.get(`${gx},${gy}`);
        if (cell) cell.forEach((e) => results.add(e));
      }
    }
    return [...results];
  },
};

/** Lightweight FPS monitor with optional cap (Phase 6). */
export const perfMonitor = {
  frames: [],
  maxFrames: 60,
  targetFPS: 0,
  lastFrameTime: 0,
  frameStart: 0,
  setTargetFPS(fps) { this.targetFPS = fps || 0; },
  beginFrame() { this.frameStart = performance.now(); },
  endFrame() {
    const now = performance.now();
    const frameTime = now - this.frameStart;
    this.frames.push(frameTime);
    if (this.frames.length > this.maxFrames) this.frames.shift();
    this.lastFrameTime = frameTime;
    // Optional FPS cap via busy-wait (coarse)
    if (this.targetFPS > 0) {
      const targetFrameTime = 1000 / this.targetFPS;
      const elapsed = performance.now() - this.frameStart;
      if (elapsed < targetFrameTime) {
        // Spin wait (coarse - for tighter cap would need requestAnimationFrame scheduling)
        while (performance.now() - this.frameStart < targetFrameTime) { /* spin */ }
      }
    }
  },
  getFPS() {
    if (this.frames.length < 2) return 0;
    const avg = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
    return Math.round(1000 / avg);
  },
  getAvgFrameTime() {
    if (this.frames.length === 0) return 0;
    return this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
  },
  getReport() {
    return {
      fps: this.getFPS(),
      avgFrameTime: this.getAvgFrameTime(),
      lastFrameTime: this.lastFrameTime,
      targetFPS: this.targetFPS,
    };
  },
};
