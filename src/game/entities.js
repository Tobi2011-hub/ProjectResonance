/**
 * ============================================================================
 *  ENTITIES — everything that moves and fights: the weapon system, the player,
 *  the walking enemy and the Void Core boss. (Four former files, one place.)
 * ============================================================================
 *  SECTIONS:
 *    1. WEAPONS   firing behavior and projectile rendering
 *    2. PLAYER    movement, jumping, wall-slide, dash, glide, shooting, damage
 *    3. ENEMY     the patrolling robot
 *    4. BOSS      the Void Core at the end of Stage 10
 *
 *  TUNE: every number they use lives in core.js (section 1) — start there.
 *  Weapon damage/cooldown is at the top of the WEAPONS section below.
 * ============================================================================
 */
import {
  AIR_ACCEL,
  AIR_DASH_COOLDOWN,
  AIR_FRICTION,
  ACCEL,
  BOSS_DAMAGE,
  COYOTE,
  DASH_IFRAMES,
  ENEMY_DAMAGE,
  ENEMY_DAMAGE_MULTIPLIER,
  ENEMY_HEALTH_MULTIPLIER,
  DASH_COOLDOWN,
  DASH_SPEED,
  DASH_TIME,
  FRICTION,
  GLIDE_SPEED,
  GRAVITY,
  GRAVITY_FALL,
  GRAVITY_RISE,
  HURT_IFRAMES,
  JUMP_BUFFER,
  JUMP_CUT,
  JUMP_V,
  MAX_FALL,
  MAX_HEALTH,
  PLAYER_H,
  PLAYER_W,
  RESPAWN_IFRAMES,
  RUN_SPEED,
  STOP_SPEED,
  TILE,
  TURN_ACCEL,
  WALL_JUMP_VX,
  WALL_JUMP_VY,
  WALL_SLIDE_SPEED,
  clamp,
  moveActorX,
  moveActorY,
  overlaps,
  sfx,
  ring,
  addFlash,
  CHARACTERS,
  ARMOR_PIECES,
  getArmorPiece,
  isArmorOwned,
  getEquippedArmor,
} from "./core";
import { WEAPONS } from "./weapons";
import { AIR_COMBO, CHARGE, COMBO, ENERGY, MELEE_FRAME_DATA, MELEE_LIFE, PARRY, PLAYER_FRAME_DATA, ENEMY_STATS, VOID } from "../data/balance";
import { createBurst, createSlashTrail, createPickupGlint, createVignette, createShockRing, createSpark } from "./vfx";
import { playSFX } from "./audio";

/** Enemy variants derived from ENEMY_STATTS in balance.js.
 *  Each variant has visual properties (body/accent colors) and gameplay stats from balance.
 *  Telegraph = windup flash + sound cue >= 300ms before damaging attack (Normal difficulty). */
export const ENEMY_VARIANTS = {
  rusher: {
    name: "Patroller",
    body: "#59616b",
    accent: "#c5b49b",
    speed: ENEMY_STATS.rusher.speed,
    maxHp: Math.round(ENEMY_STATS.rusher.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.rusher.contactDamage,
    contactMult: ENEMY_STATS.rusher.contactMult,
    telegraphMs: ENEMY_STATS.rusher.telegraphMs,
    description: ENEMY_STATS.rusher.description,
  },
  shielded: {
    name: "Phase Guard",
    body: "#704624",
    accent: "#e9a85d",
    speed: ENEMY_STATS.shielded.speed,
    maxHp: Math.round(ENEMY_STATS.shielded.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.shielded.contactDamage,
    contactMult: ENEMY_STATS.shielded.contactMult,
    shieldHp: Math.round(ENEMY_STATS.shielded.shieldHp * ENEMY_HEALTH_MULTIPLIER),
    telegraphMs: ENEMY_STATS.shielded.telegraphMs,
    description: ENEMY_STATS.shielded.description,
  },
  flyer: {
    name: "Drifter",
    body: "#465263",
    accent: "#c4b99e",
    speed: ENEMY_STATS.flyer.speed,
    maxHp: Math.round(ENEMY_STATS.flyer.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.flyer.contactDamage,
    contactMult: ENEMY_STATS.flyer.contactMult,
    telegraphMs: ENEMY_STATS.flyer.telegraphMs,
    description: ENEMY_STATS.flyer.description,
  },
  tank: {
    name: "Bulwark",
    body: "#713d32",
    accent: "#d99b69",
    speed: ENEMY_STATS.tank.speed,
    maxHp: Math.round(ENEMY_STATS.tank.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.tank.contactDamage,
    contactMult: ENEMY_STATS.tank.contactMult,
    telegraphMs: ENEMY_STATS.tank.telegraphMs,
    description: ENEMY_STATS.tank.description,
  },
  ranged: {
    name: "Marksman",
    body: "#596044",
    accent: "#c2b77b",
    speed: ENEMY_STATS.ranged.speed,
    maxHp: Math.round(ENEMY_STATS.ranged.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.ranged.contactDamage,
    contactMult: ENEMY_STATS.ranged.contactMult,
    projectileDamage: ENEMY_STATS.ranged.projectileDamage,
    projectileSpeed: ENEMY_STATS.ranged.projectileSpeed,
    fireInterval: ENEMY_STATS.ranged.fireInterval,
    telegraphMs: ENEMY_STATS.ranged.telegraphMs,
    description: ENEMY_STATS.ranged.description,
  },
  support: {
    name: "Medic",
    body: "#4a6b5a",
    accent: "#7af6c8",
    speed: ENEMY_STATS.support.speed,
    maxHp: Math.round(ENEMY_STATS.support.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.support.contactDamage,
    contactMult: ENEMY_STATS.support.contactMult,
    healAmount: ENEMY_STATS.support.healAmount,
    healInterval: ENEMY_STATS.support.healInterval,
    telegraphMs: ENEMY_STATS.support.telegraphMs,
    description: ENEMY_STATS.support.description,
  },
  explosive: {
    name: "Suicide Bomber",
    body: "#6b3a3a",
    accent: "#ff5a6e",
    speed: ENEMY_STATS.explosive.speed,
    maxHp: Math.round(ENEMY_STATS.explosive.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.explosive.contactDamage,
    contactMult: ENEMY_STATS.explosive.contactMult,
    explodeDamage: ENEMY_STATS.explosive.explodeDamage,
    explodeRadius: ENEMY_STATS.explosive.explodeRadius,
    telegraphMs: ENEMY_STATS.explosive.telegraphMs,
    description: ENEMY_STATS.explosive.description,
  },
  summoner: {
    name: "Conduit",
    body: "#5a4a6b",
    accent: "#c084fc",
    speed: ENEMY_STATS.summoner.speed,
    maxHp: Math.round(ENEMY_STATS.summoner.baseHp * ENEMY_HEALTH_MULTIPLIER),
    contactDamage: ENEMY_STATS.summoner.contactDamage,
    contactMult: ENEMY_STATS.summoner.contactMult,
    summonInterval: ENEMY_STATS.summoner.summonInterval,
    summonMax: ENEMY_STATS.summoner.summonMax,
    telegraphMs: ENEMY_STATS.summoner.telegraphMs,
    description: ENEMY_STATS.summoner.description,
  },
};

// ---------------------------------------------------------------------------
//  1. WEAPONS
//  COOLDOWN = seconds between shots (lower = faster).
//  Damage/speed numbers are inside fireWeapon() below.
//  Each weapon has a unique SIGNATURE mechanic (no two weapons share one).
// ---------------------------------------------------------------------------

export const COOLDOWN = Object.fromEntries(Object.values(WEAPONS).map((w) => [w.id, w.cooldown]));

/**
 * Build one shot for a weapon.
 *  mult      → dual-wield damage bonus (1.3 when both slots match)
 *  overdrive → secret-stage ability, a flat +15%
 *  charged   → charge shot: more damage, faster, larger
 *  Signature mechanics are attached as properties on the returned shot object
 *  so the engine can process them during updateProjectiles().
 */
export function fireWeapon(type, player, { overdrive = false, mult = 1, charged = false } = {}) {
  const def = WEAPONS[type] || WEAPONS.buster;
  const facing = player.facing || 1;
  const originX = player.centerX + facing * 10;
  const originY = player.y + player.h * 0.45;
  const overdriveRank = Number(overdrive) || (overdrive ? 1 : 0);
  const boost = overdriveRank >= 2 ? 1.2 : overdriveRank ? 1.1 : 1;
  const chargeMult = charged ? CHARGE.damageMult : 1;
  const chargeSpeedMult = charged ? CHARGE.speedMult : 1;
  const chargeSizeMult = charged ? CHARGE.sizeMult : 1;
  const damage = Math.round(def.damage * mult * boost * chargeMult);
  const signature = def.signature || "none";

  // Base melee swing — all melee weapons use this structure.
  if (def.category === "melee") {
    const reach = (def.reach || 68) + (player.character === "pm" ? 8 : 0);
    const hitbox = {
      x: facing > 0 ? player.x + player.w - 4 : player.x - reach + 4,
      y: player.y - 10,
      w: reach,
      h: player.h + 22,
    };
    const blade = {
      kind: "blade",
      weapon: def.id,
      hitbox,
      life: MELEE_LIFE,
      max: MELEE_LIFE,
      windup: MELEE_FRAME_DATA.windup,
      active: MELEE_FRAME_DATA.active,
      facing,
      damage,
      originX,
      originY,
      color: def.color,
      hits: new Set(),
      signature, // unique mechanic id for engine-side handling
    };
    // Signature-specific payloads for melee weapons.
    if (signature === "comboChain") {
      blade.comboBonus = 2; // Blade: each hit adds +2 to combo instead of +1
    } else if (signature === "extendedReach") {
      blade.armorPierce = true; // Lance: ignores enemy shield/armor
    } else if (signature === "quickCrescent") {
      blade.critChance = 0; // Starfang: crit at full combo handled in engine
      blade.durabilityCost = 1; // consumes 1 durability per swing
    } else if (signature === "shockwaveSlam") {
      blade.shockwave = true; // Sunhammer: emits ground shockwave on hit
      blade.durabilityCost = 1;
    } else if (signature === "voidMarkExecute") {
      blade.voidMark = true; // Duskblade: marks targets
      blade.executeMult = 2.0; // execute deals 2x damage
      blade.durabilityCost = 1;
    } else if (signature === "chargeShot") {
      blade.isChargeShot = true; // Sunlance: charge mechanic handled by engine
    }
    return blade;
  }

  // Cyclone: boomerang that returns and refunds ammo on catch.
  if (def.id === "cyclone") {
    return {
      kind: "boomerang",
      weapon: "cyclone",
      x: player.x + (facing > 0 ? player.w : -12),
      y: player.y + player.h * 0.45 - 8,
      w: 16 * chargeSizeMult,
      h: 16 * chargeSizeMult,
      vx: facing * 390 * chargeSpeedMult,
      vy: 0,
      speed: 390 * chargeSpeedMult,
      returnSpeed: 460 * chargeSpeedMult,
      maxDistance: 260 * chargeSizeMult,
      travelled: 0,
      returning: false,
      life: 2.2,
      facing,
      pierce: true,
      hits: new Set(),
      damage,
      color: def.color,
      signature: "boomerangReturn",
      charged,
    };
  }

  // Seeker: homing missile that locks onto nearest enemy.
  if (def.id === "seeker") {
    return {
      kind: "seeker",
      weapon: "seeker",
      x: originX,
      y: originY,
      w: 14 * chargeSizeMult,
      h: 8 * chargeSizeMult,
      vx: facing * 320 * chargeSpeedMult,
      vy: 0,
      speed: 320 * chargeSpeedMult,
      turnRate: 5.2,
      homingRange: 520 * chargeSizeMult,
      life: 2.2,
      facing,
      damage,
      color: def.color,
      signature: "homing",
      charged,
    };
  }

  // Plasma and other mid-range: arcing bolt with impact explosion.
  if (def.category === "mid") {
    const shot = {
      kind: "plasma",
      weapon: def.id,
      x: originX,
      y: originY,
      w: 14 * chargeSizeMult,
      h: 14 * chargeSizeMult,
      vx: facing * 215 * chargeSpeedMult,
      vy: 0,
      life: 0.95,
      facing,
      damage,
      color: def.color,
      detonate: true,
      signature,
      charged,
    };
    if (signature === "impactExplosion") {
      shot.explosionRadius = 36; // Plasma: explosion on impact
    } else if (signature === "freezeBurst") {
      shot.freeze = true; // Frostbell: freezes enemies in radius
      shot.freezeRadius = 48;
      shot.freezeDuration = 2.0;
    } else if (signature === "orbitingBlades") {
      shot.orbiting = true; // Astral Core: spawns orbiting blades
      shot.orbitCount = 4;
      shot.orbitRadius = 40;
      shot.orbitDamage = Math.round(damage * 0.4);
    }
    return shot;
  }

  // Rail: heavy piercing shot that breaks armor/shields.
  if (def.id === "rail") {
    return {
      kind: "buster",
      weapon: "rail",
      x: player.x + (facing > 0 ? player.w : -32),
      y: player.y + player.h * 0.42,
      w: 34 * chargeSizeMult,
      h: 8 * chargeSizeMult,
      vx: facing * 820 * chargeSpeedMult,
      vy: 0,
      life: 1.2,
      facing,
      pierce: true,
      armorBreak: true, // Rail: breaks shield/armor in one hit
      hits: new Set(),
      damage,
      color: def.color,
      signature: "armorBreak",
      charged,
    };
  }

  // Thornbow: rapid piercing bolt that applies bleed.
  if (def.id === "thornbow") {
    return {
      kind: "buster",
      weapon: "thornbow",
      x: player.x + (facing > 0 ? player.w : -20),
      y: player.y + player.h * 0.42,
      w: 20 * chargeSizeMult,
      h: 6 * chargeSizeMult,
      vx: facing * 580 * chargeSpeedMult,
      vy: 0,
      life: 1.8,
      facing,
      pierce: true,
      hits: new Set(),
      damage,
      color: def.color,
      signature: "bleedOverTime",
      bleedDps: 8, // damage per second
      bleedDuration: 4.0,
      charged,
    };
  }

  // Stormfork: forked bolt that chains to nearby enemies.
  if (def.id === "stormfork") {
    return {
      kind: "buster",
      weapon: "stormfork",
      x: originX,
      y: originY,
      w: 12 * chargeSizeMult,
      h: 12 * chargeSizeMult,
      vx: facing * 420 * chargeSpeedMult,
      vy: 0,
      life: 1.4,
      facing,
      pierce: true,
      hits: new Set(),
      damage,
      color: def.color,
      signature: "chainLightning",
      chainTargets: 3, // max extra targets
      chainRange: 80 * chargeSizeMult,
      chainDamageMult: 0.6,
      charged,
    };
  }

  // Blade: rapid light bolts that build combo quickly.
  if (def.id === "blade") {
    return {
      kind: "buster",
      weapon: "blade",
      x: player.x + (facing > 0 ? player.w : -20),
      y: player.y + player.h * 0.42,
      w: 10 * chargeSizeMult,
      h: 10 * chargeSizeMult,
      vx: facing * 640 * chargeSpeedMult,
      vy: 0,
      life: 0.8,
      facing,
      pierce: true,
      hits: new Set(),
      damage,
      color: def.color,
      signature: "comboChain",
      comboBonus: 2, // Blade: each hit adds +2 to combo instead of +1
      charged,
    };
  }

  // Lance: long beam lance that punches through a whole line and breaks armor.
  if (def.id === "lance") {
    return {
      kind: "buster",
      weapon: "lance",
      x: player.x + (facing > 0 ? player.w : -32),
      y: player.y + player.h * 0.42,
      w: 28 * chargeSizeMult,
      h: 6 * chargeSizeMult,
      vx: facing * 780 * chargeSpeedMult,
      vy: 0,
      life: 1.0,
      facing,
      pierce: true,
      armorBreak: true, // Lance: ignores enemy shield/armor
      hits: new Set(),
      damage,
      color: def.color,
      signature: "extendedReach",
      charged,
    };
  }

  // Starfang: quick crescent bolts that crit at full combo.
  if (def.id === "starfang") {
    return {
      kind: "buster",
      weapon: "starfang",
      x: player.x + (facing > 0 ? player.w : -20),
      y: player.y + player.h * 0.42,
      w: 10 * chargeSizeMult,
      h: 10 * chargeSizeMult,
      vx: facing * 700 * chargeSpeedMult,
      vy: 0,
      life: 0.9,
      facing,
      pierce: false,
      hits: new Set(),
      damage,
      color: def.color,
      signature: "quickCrescent",
      critChance: 0, // Starfang: crit at full combo handled in engine
      durabilityCost: 1, // consumes 1 durability per shot
      charged,
    };
  }

  // Sunhammer: heavy bolt that bursts into a shockwave on impact.
  if (def.id === "sunhammer") {
    return {
      kind: "plasma",
      weapon: "sunhammer",
      x: originX,
      y: originY,
      w: 16 * chargeSizeMult,
      h: 16 * chargeSizeMult,
      vx: facing * 260 * chargeSpeedMult,
      vy: 0,
      life: 1.2,
      facing,
      damage,
      color: def.color,
      detonate: true,
      explosionRadius: 48, // Sunhammer: shockwave on impact
      signature: "shockwaveSlam",
      shockwave: true,
      charged,
    };
  }

  // Duskblade: violet bolt that marks enemies; executing marked target deals 2x damage.
  if (def.id === "duskblade") {
    return {
      kind: "buster",
      weapon: "duskblade",
      x: player.x + (facing > 0 ? player.w : -20),
      y: player.y + player.h * 0.42,
      w: 10 * chargeSizeMult,
      h: 10 * chargeSizeMult,
      vx: facing * 660 * chargeSpeedMult,
      vy: 0,
      life: 1.1,
      facing,
      pierce: false,
      hits: new Set(),
      damage,
      color: def.color,
      signature: "voidMarkExecute",
      voidMark: true, // Duskblade: marks targets
      executeMult: 2.0, // execute deals 2x damage
      durabilityCost: 1,
      charged,
    };
  }

  // ---- Void weapons (26) -------------------------------------------------
  // Shared origin for Void projectile weapons.
  const voidShot = (over = {}) => ({
    kind: "buster",
    weapon: def.id,
    x: player.x + (facing > 0 ? player.w : -20),
    y: player.y + player.h * 0.42,
    w: 14 * chargeSizeMult,
    h: 10 * chargeSizeMult,
    vx: facing * 560 * chargeSpeedMult,
    vy: 0,
    life: 1.4,
    facing,
    pierce: false,
    hits: new Set(),
    damage,
    color: def.color,
    signature: def.signature,
    charged,
    ...over,
  });

  if (def.id === "oblivion") {
    return voidShot({ pierce: true, w: 20 * chargeSizeMult, vx: facing * 660 * chargeSpeedMult, life: 1.2 });
  }
  if (def.id === "extinction") {
    return voidShot({ w: 26 * chargeSizeMult, h: 10 * chargeSizeMult, vx: facing * 760 * chargeSpeedMult, life: 1.1, defenseIgnorePct: 0.6, knockbackPow: 26 });
  }
  if (def.id === "annihilator") {
    const pellet = (vyOff) => voidShot({
      kind: "plasma", w: 12 * chargeSizeMult, h: 12 * chargeSizeMult,
      vx: facing * 380 * chargeSpeedMult, vy: vyOff, life: 0.85,
      detonate: true, explosionRadius: 36, pelletSpread: true,
    });
    const lead = pellet(0);
    lead.shots = [pellet(-95), pellet(-48), pellet(48), pellet(95)];
    return lead;
  }
  if (def.id === "cataclysm") {
    return voidShot({ w: 12 * chargeSizeMult, h: 8 * chargeSizeMult, vx: facing * 640 * chargeSpeedMult, life: 1.2, pierce: true, ricochetLeft: 4, ricochetRange: 270 });
  }
  if (def.id === "singularity") {
    return voidShot({
      kind: "plasma", w: 18 * chargeSizeMult, h: 18 * chargeSizeMult,
      vx: facing * 300 * chargeSpeedMult, life: 1.0, detonate: true,
      explosionRadius: 58, gravityPull: 165, gravityRadius: 165,
    });
  }
  if (def.id === "paradox") {
    return voidShot({ w: 14 * chargeSizeMult, vx: facing * 560 * chargeSpeedMult, life: 1.3, chainTargets: 5, chainRange: 125, chainDamageMult: 0.7, pierce: true });
  }
  if (def.id === "apocalypse") {
    return voidShot({
      kind: "plasma", w: 18 * chargeSizeMult, h: 18 * chargeSizeMult,
      vx: facing * 320 * chargeSpeedMult, life: 1.1, detonate: true,
      explosionRadius: 52, lingeringField: { radius: 56, duration: 2.5, dps: 26 },
    });
  }
  if (def.id === "devourer") {
    return voidShot({ w: 46 * chargeSizeMult, h: 10 * chargeSizeMult, vx: facing * 900 * chargeSpeedMult, life: 0.55, pierce: true, beam: true });
  }
  if (def.id === "requiem") {
    const bolt = (vyOff) => voidShot({
      kind: "seeker", w: 14 * chargeSizeMult, h: 8 * chargeSizeMult,
      vx: facing * 380 * chargeSpeedMult, vy: vyOff, speed: 380 * chargeSpeedMult,
      turnRate: 6.5, homingRange: 560, life: 2.0, signature: "homing",
    });
    const lead = bolt(-55);
    lead.shots = [bolt(55)];
    return lead;
  }
  if (def.id === "voidbreaker") {
    return voidShot({ w: 44 * chargeSizeMult, h: 44 * chargeSizeMult, vx: facing * 420 * chargeSpeedMult, life: 1.5, pierce: true, explosionRadius: 66, bossHitOnce: true });
  }
  if (def.id === "aftershock") {
    return voidShot({ w: 16 * chargeSizeMult, vx: facing * 600 * chargeSpeedMult, life: 1.2, shockwaveRadius: 72, shockwaveMult: 0.5 });
  }
  if (def.id === "hellfire") {
    return voidShot({
      kind: "plasma", w: 16 * chargeSizeMult, h: 16 * chargeSizeMult,
      vx: facing * 300 * chargeSpeedMult, life: 1.0, detonate: true,
      explosionRadius: 42, burnDps: 12, burnDuration: 3.0,
    });
  }
  if (def.id === "frostbite") {
    return voidShot({
      kind: "plasma", w: 16 * chargeSizeMult, h: 16 * chargeSizeMult,
      vx: facing * 330 * chargeSpeedMult, life: 1.0, detonate: true,
      explosionRadius: 40, freeze: true, freezeRadius: 78, freezeDuration: 2.0,
    });
  }
  if (def.id === "thunderclap") {
    return voidShot({ w: 14 * chargeSizeMult, h: 8 * chargeSizeMult, vx: facing * 680 * chargeSpeedMult, life: 1.1, thunderRadius: 95, thunderMult: 0.4 });
  }
  if (def.id === "bloodmoon") {
    return voidShot({ w: 16 * chargeSizeMult, h: 12 * chargeSizeMult, vx: facing * 600 * chargeSpeedMult, life: 1.2, killHeal: 7 });
  }
  if (def.id === "deathstar") {
    return voidShot({ w: 16 * chargeSizeMult, vx: facing * 620 * chargeSpeedMult, life: 1.2, deathMarkDelay: 0.7, deathStrikeDamage: Math.round(damage * 3.2), deathStrikeRadius: 62 });
  }
  if (def.id === "ragnarok") {
    return voidShot({
      kind: "plasma", w: 18 * chargeSizeMult, h: 18 * chargeSizeMult,
      vx: facing * 300 * chargeSpeedMult, life: 1.1, detonate: true,
      explosionRadius: 50, meteorSecondaries: 3,
    });
  }
  if (def.id === "phantom") {
    return voidShot({ w: 18 * chargeSizeMult, h: 8 * chargeSizeMult, vx: facing * 780 * chargeSpeedMult, life: 1.4, pierce: true, wallPierce: true });
  }
  if (def.id === "nemesis") {
    return voidShot({ kind: "seeker", w: 16 * chargeSizeMult, h: 10 * chargeSizeMult, vx: facing * 400 * chargeSpeedMult, speed: 430 * chargeSpeedMult, turnRate: 7.5, homingRange: 620, life: 2.2, signature: "homing" });
  }
  if (def.id === "warbringer") {
    return voidShot({
      kind: "plasma", w: 30 * chargeSizeMult, h: 30 * chargeSizeMult,
      vx: facing * 250 * chargeSpeedMult, life: 1.2, detonate: true, explosionRadius: 58,
    });
  }
  if (def.id === "nightfall") {
    const bladeShot = (vyOff) => voidShot({ w: 18 * chargeSizeMult, h: 6 * chargeSizeMult, vx: facing * 640 * chargeSpeedMult, vy: vyOff, life: 1.0, pierce: true });
    const lead = bladeShot(-72);
    lead.shots = [bladeShot(-24), bladeShot(24), bladeShot(72)];
    return lead;
  }
  if (def.id === "pulsesmg") {
    return voidShot({ w: 12 * chargeSizeMult, h: 8 * chargeSizeMult, vx: facing * 700 * chargeSpeedMult, life: 0.75 });
  }
  if (def.id === "titan") {
    return voidShot({ w: 30 * chargeSizeMult, h: 24 * chargeSizeMult, vx: facing * 360 * chargeSpeedMult, life: 1.2, knockbackPow: 34 });
  }
  if (def.id === "leviathan") {
    return voidShot({ w: 26 * chargeSizeMult, h: 52 * chargeSizeMult, vx: facing * 340 * chargeSpeedMult, life: 1.25, pierce: true, tidalWave: true });
  }
  if (def.id === "soulrender") {
    return {
      kind: "boomerang",
      weapon: "soulrender",
      x: player.x + (facing > 0 ? player.w : -12),
      y: player.y + player.h * 0.45 - 10,
      w: 20 * chargeSizeMult,
      h: 20 * chargeSizeMult,
      vx: facing * 400 * chargeSpeedMult,
      vy: 0,
      speed: 400 * chargeSpeedMult,
      returnSpeed: 540 * chargeSpeedMult,
      maxDistance: 310 * chargeSizeMult,
      travelled: 0,
      returning: false,
      life: 2.4,
      facing,
      pierce: true,
      hits: new Set(),
      damage,
      color: def.color,
      signature: "boomerangReturn",
      charged,
    };
  }
  if (def.id === "omega") {
    return voidShot({ w: 56 * chargeSizeMult, h: 14 * chargeSizeMult, vx: facing * 820 * chargeSpeedMult, life: 1.1, pierce: true, bossHitOnce: true, beam: true });
  }

  // Default buster-type: fast piercing laser round.
  return {
    kind: "buster",
    weapon: def.id,
    x: player.x + (facing > 0 ? player.w : -20),
    y: player.y + player.h * 0.42,
    w: 24 * chargeSizeMult,
    h: 6 * chargeSizeMult,
    vx: facing * 560 * chargeSpeedMult,
    vy: 0,
    life: 1.6,
    facing,
    pierce: true,
    hits: new Set(),
    damage,
    color: def.color,
    signature: def.signature || "piercing",
    charged,
  };
}

export function drawBlade(ctx, blade, camX, camY) {
  const t = blade.life / blade.max;
  const cx = (blade.facing > 0 ? blade.hitbox.x + blade.hitbox.w : blade.hitbox.x) - camX;
  const cy = blade.hitbox.y + blade.hitbox.h / 2 - camY;
  const radius = blade.hitbox.w * 0.95;
  const sweep = 1 - t;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(blade.facing, 1);
  ctx.globalAlpha = Math.min(1, t * 2.2);
  ctx.strokeStyle = "#fff6c9";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -1.05 + sweep * 0.55, 1.05 + sweep * 0.55);
  ctx.stroke();
  ctx.globalAlpha = Math.min(1, t * 1.6);
  ctx.strokeStyle = blade.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4, -1.0, 1.0);
  ctx.stroke();
  ctx.globalAlpha = Math.min(1, t * 3);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 5, -0.9, 0.9);
  ctx.stroke();
  ctx.restore();
}

export function drawBullet(ctx, bullet, camX, camY) {
  const x = bullet.x - camX;
  const y = bullet.y - camY;
  
  // Guard against non-finite coordinates
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  
  const bulletColor = bullet.color || "#ffd166"; // fallback yellow
  ctx.save();
  if (bullet.kind === "boomerang") {
    ctx.translate(x + bullet.w / 2, y + bullet.h / 2);
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx) + bullet.life * 11);
    ctx.shadowColor = bulletColor;
    ctx.shadowBlur = 12;
    ctx.fillStyle = bulletColor;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(1, -8);
    ctx.lineTo(10, 0);
    ctx.lineTo(1, 8);
    ctx.lineTo(-10, 5);
    ctx.lineTo(-3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -2, 5, 4);
  } else if (bullet.kind === "seeker") {
    ctx.translate(x + bullet.w / 2, y + bullet.h / 2);
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx));
    ctx.shadowColor = bulletColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = bulletColor;
    ctx.fillRect(-6, -4, 12, 8);
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.lineTo(11, 0);
    ctx.lineTo(6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -2, 7, 4);
    ctx.fillStyle = bulletColor;
    ctx.fillRect(-10, -2, 4, 4);
  } else if (bullet.kind === "plasma") {
    const life = Number.isFinite(bullet.life) ? bullet.life : 0;
    const r = 9 + Math.sin(life * 46) * 1.4;
    if (!Number.isFinite(r) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const gradient = ctx.createRadialGradient(x + 6, y + 6, 1, x + 6, y + 6, r * 2.4);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.35, bulletColor);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillRect(x - bullet.facing * 14, y + 4, 14, 3);
    ctx.fillStyle = "#eafff7";
    ctx.fillRect(x + 3, y + 3, 6, 6);
  } else if (bullet.gravityPull) {
    // Singularity: swirling gravity orb with pulsing rings.
    const cx = x + bullet.w / 2;
    const cy = y + bullet.h / 2;
    const t = Number.isFinite(bullet.life) ? bullet.life : 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = bulletColor;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = bulletColor;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.rotate(t * (2 + i) + i * 2.1);
      ctx.globalAlpha = 0.75 - i * 0.18;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15 + i * 6, 7 + i * 3, 0, 0.3, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (bullet.tidalWave) {
    // Leviathan: tall crescent wave flooding forward.
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.shadowColor = bulletColor;
    ctx.shadowBlur = 12;
    ctx.fillStyle = bulletColor;
    ctx.beginPath();
    const front = bullet.facing > 0 ? x + bullet.w : x;
    ctx.moveTo(front - bullet.facing * 10, y + bullet.h);
    ctx.quadraticCurveTo(front + bullet.facing * 8, y + bullet.h * 0.45, front - bullet.facing * 10, y);
    ctx.lineTo(front - bullet.facing * 22, y);
    ctx.quadraticCurveTo(front - bullet.facing * 6, y + bullet.h * 0.45, front - bullet.facing * 22, y + bullet.h);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bullet.facing > 0 ? front - 3 : front, y + 4, 3, bullet.h - 8);
    ctx.restore();
  } else if (bullet.kind === "buster") {
    // Default buster-type: fast piercing laser round
    ctx.fillStyle = bulletColor;
    ctx.shadowColor = bulletColor;
    ctx.shadowBlur = bullet.beam ? 16 : 6;
    if (bullet.wallPierce) ctx.globalAlpha = 0.65;
    ctx.fillRect(x, y, bullet.w, bullet.h);
    if (bullet.wallPierce) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y + bullet.h / 2 - 1, bullet.w, 2);
    }
    if (bullet.beam) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y + bullet.h / 2 - 1, bullet.w, 2);
      ctx.globalAlpha = 1;
    }
    ctx.shadowBlur = 0;
  } else if (bullet.kind === "enemy") {
    const r = Number.isFinite(bullet.r) ? bullet.r : 5;
    const color = bullet.color || "#ff5aa6";
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(r)) return;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.5, color);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    ctx.fillStyle = color;
    ctx.fillRect(x - r / 2, y - r / 2, r, r);
  } else if (bullet.kind === "orbitingBlade") {
    // Orbiting blades (Astral Core signature): rotating around center point.
    const cx = bullet.centerX - camX;
    const cy = bullet.centerY - camY;
    const angle = bullet.angle + (bullet.max - bullet.life) * bullet.orbitSpeed;
    const bx = cx + Math.cos(angle) * bullet.radius;
    const by = cy + Math.sin(angle) * bullet.radius;
    if (!Number.isFinite(bx) || !Number.isFinite(by) || !Number.isFinite(angle)) return;
    ctx.translate(bx, by);
    ctx.rotate(angle + Math.PI / 2);
    ctx.shadowColor = "#fff28a";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#fff28a";
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(0, -8);
    ctx.lineTo(8, -4);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -3, 4, 3);
  } else {
    const w = bullet.w;
    const h = bullet.h;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) return;
    const gradient = ctx.createLinearGradient(x - bullet.facing * 26, 0, x + w * bullet.facing, 0);
    gradient.addColorStop(0, "rgba(255,255,255,0)");
    gradient.addColorStop(0.45, bullet.color);
    gradient.addColorStop(1, "#ffffff");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - (bullet.facing > 0 ? 0 : 26), y, w + 26, h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bullet.facing > 0 ? x + w - 5 : x, y + 1, 5, h - 2);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = bullet.color;
    ctx.fillRect(bullet.facing > 0 ? x + 2 : x - 6, y + h + 1, w, 1);
  }
  ctx.restore();
}

export function drawExplosion(ctx, explosion, camX, camY) {
  const t = 1 - explosion.life / explosion.max;
  const radius = (typeof explosion.radius === "number" && isFinite(explosion.radius) && explosion.radius > 0) ? explosion.radius * (0.45 + t * 0.95) : 0;
  if (radius <= 0) return;
  const x = explosion.x - camX;
  const y = explosion.y - camY;
  if (!isFinite(x) || !isFinite(y)) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t);
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.35, "#9bf7d3");
  gradient.addColorStop(0.75, "#3ddc97");
  gradient.addColorStop(1, "rgba(61,220,151,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
//  2. PLAYER
//  USEFUL SPOTS: update() (input → acceleration → collision → animation),
//  the jump block (coyote time + jump buffer), and hurt() (invulnerability
//  window: PLAYER_STATS.hurtIframes = forgiving, 0 = brutal).
// ---------------------------------------------------------------------------

export class Player {
  constructor(tx, ty, { character = "vg", armor, armorId, abilities = {}, maxHealth = MAX_HEALTH, challenge = null, godMode = false, infiniteEnergy = false } = {}) {
    this.w = PLAYER_W;
    this.h = PLAYER_H;
    this.maxHealth = maxHealth;
    this.spawnX = tx * TILE - this.w / 2;
    this.spawnY = ty * TILE - this.h;
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.wallDir = 0;
    this.wallSliding = false;
    this.gliding = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.lockTime = 0;
    this.dashTime = 0;
    this.dashCd = 0;
    this.dashCdMax = 0;
    this.dashDir = 1;
    this.airDashes = 1;
    this.extraJumps = 1;
    this.fireCd = 0;
    this.fireAnim = 0;
    this.health = maxHealth;
    this.invuln = 0;
    this.hitTimer = 0;
    this.dead = false;
    this.anim = "idle";
    this.animTime = 0;
    this.extraJumpActive = false;
    this.character = character;
    this.armor = armor;
    this.abilities = { ...abilities };
    this.challenge = challenge;
    this.godMode = godMode;
    this.infiniteEnergy = infiniteEnergy;
    // Apply per-character statistics (multipliers on base PLAYER_STATS)
    const charStats = CHARACTERS.find((c) => c.id === character)?.stats || { hp: 1, speed: 1, jump: 1, dash: 1, fireRate: 1 };
    this.maxHealth = Math.round(maxHealth * charStats.hp);
    this.health = this.maxHealth;
    this.charSpeedMult = charStats.speed;
    this.charJumpMult = charStats.jump;
    this.charDashMult = charStats.dash;
    this.charFireRateMult = charStats.fireRate;
    // --- Armor buffs/debuffs ---
    this.armorPiece = armorId ? getArmorPiece(armorId) : null;
    this.armorDmgMult = 1;
    if (this.armorPiece) {
      const { buff, debuff } = this.armorPiece;
      if (buff.health) this.maxHealth = Math.round(this.maxHealth + buff.health);
      if (debuff.health) this.maxHealth = Math.round(this.maxHealth + debuff.health);
      if (buff.speed) this.charSpeedMult *= buff.speed;
      if (debuff.speed) this.charSpeedMult *= debuff.speed;
      if (buff.jump) this.charJumpMult *= buff.jump;
      if (debuff.jump) this.charJumpMult *= debuff.jump;
      if (buff.dash) this.charDashMult *= buff.dash;
      if (debuff.dash) this.charDashMult *= debuff.dash;
      if (buff.fireRate) this.charFireRateMult *= buff.fireRate;
      if (debuff.fireRate) this.charFireRateMult *= debuff.fireRate;
      if (buff.damage) this.armorDmgMult = buff.damage;
      if (debuff.damage) this.armorDmgMult *= debuff.damage;
    }
    this.maxHealth = Math.max(100, this.maxHealth);
    this.health = this.maxHealth;
    this.maxExtraJumps = Number(this.abilities.leap) >= 2 ? 2 : 1;
    this.extraJumps = this.maxExtraJumps;
    this.dashVertical = 0;
    this.glideTime = 0;
    this.speedBoost = 1;
    this.speedBoostTimer = 0;
    this.damageBoost = 1;
    this.damageBoostTimer = 0;
    this.fireBoost = 1;
    this.fireBoostTimer = 0;
    this.shieldTimer = 0;
    this.regenTimer = 0;
    // --- new Phase 2 mechanics state ---
    this.maxEnergy = ENERGY.max;          // Resonance energy meter capacity (also Burst gauge)
    this.energy = ENERGY.max;             // current energy (starts full)
    // Armor energy bonus
    if (this.armorPiece?.buff.energy) {
      this.maxEnergy = Math.round(this.maxEnergy + this.armorPiece.buff.energy);
    }
    if (this.armorPiece?.debuff.energy) {
      this.maxEnergy = Math.max(1, Math.round(this.maxEnergy + this.armorPiece.debuff.energy));
    }
    this.energy = Math.min(this.energy, this.maxEnergy);
    if (this.armorPiece) this.energy = this.maxEnergy;
    // Charge shot meter
    this.maxCharge = 100;                 // charge meter capacity (0-100)
    this.charge = 0;                      // current charge level (0-100)
    this.isCharging = false;              // whether player is holding fire to charge
    this.chargeRate = 100 / CHARGE.chargeTime; // charge per second
    // Void mode (high-risk/high-reward toggle)
    this.voidActive = false;              // whether void mode is active
    this.voidCooldown = 0;                // cooldown after auto-disable
    // Session-only VOID MODE difficulty nerfs (set by engine; 1 = Normal).
    this.abilityDamageMult = 1;
    this.abilityCooldownMult = 1;
    this.energyRegenMult = 1;
    this.combo = 0;                       // current combo hit count
    this.comboTimer = 0;                  // time left before combo decays
    this.maxCombo = 0;                    // best combo this run (for ranking)
    // Parry system replaced by Resonance Overdrive
    this.overdriveActivated = false;      // input flag for Overdrive activation
    this.airCombo = 0;                    // consecutive hits landed while airborne
    this.airComboArmed = false;           // finisher is ready on the next air hit
// --- new ability state ---
    this.extraAirDashes = this.abilityRank("airDash"); // airDash ability
    this.dashStrikeActive = false;        // dashStrike: dash deals damage
    this.autoParryTimer = 0;              // overdriveMastery: auto-overdrive on fatal hit
  }

  get tint() {
    return this.armor;
  }

  get centerX() {
    return this.x + this.w / 2;
  }

  get centerY() {
    return this.y + this.h / 2;
  }

  abilityRank(id) {
    return Number(this.abilities[id]) || 0;
  }

  /** Current animation frame index, derived from animTime and the action's fps
   *  (PLAYER_FRAME_DATA). Keeps animation speed data-driven and in sync with play. */
  get animFrame() {
    const data = PLAYER_FRAME_DATA[this.anim] || PLAYER_FRAME_DATA.idle;
    return Math.floor(this.animTime * data.fps);
  }

  /** Try to spend energy; returns true if the cost was paid. */
  spendEnergy(cost) {
    if (this.infiniteEnergy) return true; // infinite energy cheat
    if (!cost || cost <= 0) return true; // free attacks always succeed
    if (this.energy < cost) return false; // not enough energy: attack fails
    this.energy -= cost; // pay the cost
    return true;
  }

  /** Add energy, clamped to the meter size. */
  addEnergy(amount) {
    this.energy = clamp(this.energy + amount, 0, this.maxEnergy);
  }

  /** Record a landed hit: grows the combo and arms air-combo finishers.
   *  airborne = the hit landed while the player was off the ground. */
  registerHit({ killed = false, airborne = false } = {}) {
    // criticalFocus: bonus combo on crit
    let comboGain = 1;
    if (this.abilityRank("criticalFocus") >= 1 && this.combo >= 20) {
      if (Math.random() < (this.abilityRank("criticalFocus") >= 2 ? 0.5 : 0.25)) {
        comboGain = 2; // crit adds double combo
      }
    }
    this.combo = Math.min(COMBO.max, this.combo + comboGain); // grow combo
    this.comboTimer = COMBO.timeout; // reset the decay timer
    this.maxCombo = Math.max(this.maxCombo, this.combo); // remember the best
    if (killed) this.addEnergy(ENERGY.killBonus); // kills refund energy
    if (airborne) {
      this.airCombo += 1; // track consecutive air hits
      if (this.airCombo >= AIR_COMBO.threshold) this.airComboArmed = true; // arm finisher
    }
  }

  /** Damage multiplier from the current combo (capped). */
  get comboDamageMult() {
    return 1 + Math.min(COMBO.maxDamageBonus, this.combo * COMBO.damageStep);
  }

  probeWalls(world) {
    const leftSolid = world.solidPx(this.x - 2, this.y + 4) || world.solidPx(this.x - 2, this.y + this.h - 6);
    const rightSolid = world.solidPx(this.x + this.w + 2, this.y + 4) || world.solidPx(this.x + this.w + 2, this.y + this.h - 6);
    return { leftSolid, rightSolid };
  }

  update(dt, input, world, engine) {
    if (this.invuln > 0) this.invuln -= dt;
    if (this.hitTimer > 0) this.hitTimer -= dt;
    if (this.fireAnim > 0) this.fireAnim -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.lockTime > 0) this.lockTime -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt; else this.speedBoost = 1;
    if (this.damageBoostTimer > 0) this.damageBoostTimer -= dt; else this.damageBoost = 1;
    if (this.fireBoostTimer > 0) this.fireBoostTimer -= dt; else this.fireBoost = 1;
    if (this.shieldTimer > 0) this.shieldTimer -= dt;
    // --- mechanic timers ---
    // Passive energy recharge (boosted during Overdrive energyRegen)
    const energyRegenMult = (this.overdriveActive && this.engine?.overdriveBuff?.type === 'energyRegen') ? this.engine.overdriveBuff.multiplier : 1;
    this.addEnergy(ENERGY.regenPerSec * energyRegenMult * (this.energyRegenMult || 1) * dt);
    if (this.comboTimer > 0) this.comboTimer -= dt; else this.combo = 0; // combo decay
    if (this.regenTimer > 0) {
      this.regenTimer -= dt;
      this.heal(dt * 9);
    }
    this.animTime += dt;

    // --- Ability timers ---
    if (this.autoParryTimer > 0) this.autoParryTimer -= dt;
    // quickReload: reduce reload cooldown (handled in engine via ability rank)
    // energySiphon: handled on hit in engine

    const left = input.isDown("left");
    const right = input.isDown("right");
    const moveDir = (right ? 1 : 0) - (left ? 1 : 0);
    const jumpHeld = input.isDown("jump");
    const glideFloat = !this.onGround && this.vy > 0 && jumpHeld && Number(this.abilities.glide) >= 2;
    const runScale = (this.speedBoost || 1) * (this.challenge?.speed || 1) * (this.charSpeedMult || 1);

    const walls = this.probeWalls(world);
    this.wallDir = walls.leftSolid ? -1 : walls.rightSolid ? 1 : 0;

    const verticalDash =
      Number(this.abilities.phase) >= 2
        ? input.isDown("up")
          ? -1
          : input.isDown("down")
          ? 1
          : 0
        : 0;
    // Resonance Overdrive: activate when gauge >= 25% and input pressed
    if (input.wasPressed("parry") && this.energy >= 25 && !this.challenge?.disableAbilities) {
      this.overdriveActivated = true;
      sfx("select");
      if (engine?.effects) {
        ring(engine.effects, this.centerX, this.centerY, 40, "#00ffff", 0.3);
        addFlash(engine.effects, this.centerX, this.centerY, 32, "#00ffff");
      }
    }

    // Dash: airDash ability grants extra air dashes
    const maxAirDashes = 1 + this.extraAirDashes;
    if (!this.challenge?.disableDash && input.wasPressed("dash") && this.dashCd <= 0 && this.dashTime <= 0 && (this.onGround || this.airDashes > 0)) {
      if (!this.onGround) this.airDashes -= 1;
      this.dashTime = DASH_TIME;
      // Ground dashes recharge fast; air dashes use the longer air cooldown.
      // Apply void mode dash cooldown reduction
      const voidDashMult = this.voidActive ? VOID.dashCooldownMult : 1;
      this.dashCd = (this.onGround ? DASH_COOLDOWN : AIR_DASH_COOLDOWN) * voidDashMult * (this.abilityCooldownMult || 1);
      this.dashCdMax = this.dashCd;
      this.dashVertical = verticalDash;
      this.dashDir = moveDir !== 0 ? moveDir : this.facing;
      // dashStrike: dash deals damage
      if (this.abilityRank("dashStrike") >= 1) {
        this.dashStrikeActive = true;
      }
      if (this.dashVertical) {
        this.vx = 0;
        this.vy = this.dashVertical * DASH_SPEED;
      } else {
        this.facing = this.dashDir;
        this.vy = 0;
      }
      playSFX("dash");
      createBurst(this.centerX, this.centerY, this.dashVertical ? "#ff3d8b" : "#4be3ff", 12, 150, 0.3, true);
      createSlashTrail(this.centerX, this.centerY, this.dashVertical ? -Math.PI/2 : (this.dashDir > 0 ? 0 : Math.PI), this.dashVertical ? "#ff3d8b" : "#4be3ff", 40, 0.15);
      if (engine?.effects) engine.effects.trail = 0.25;
      // phaseDash visual effect
      const phaseDashRank = this.abilityRank("phaseDash");
      if (phaseDashRank >= 1) {
        createVignette(0.4, phaseDashRank >= 2 ? "#a78bfa" : "#4be3ff", 0.3);
        if (engine?.effects) engine.effects.phaseDash = { life: 0.3, rank: phaseDashRank };
      }
      // airDash extra visual
      if (!this.onGround && this.abilityRank("airDash") >= 1) {
        createBurst(this.centerX, this.centerY, "#a78bfa", 8, 120, 0.25, true);
      }
    }

    if (this.dashTime > 0) {
      this.dashTime -= dt;
      if (this.dashVertical) {
        this.vx = 0;
        this.vy = this.dashVertical * DASH_SPEED * (this.charDashMult || 1);
      } else {
        this.vx = this.dashDir * DASH_SPEED * (this.charDashMult || 1);
        this.vy = 0;
      }
      // Everyone gets dash i-frames (not just the Phase ability): the dash is a
      // real defensive option with a fixed invulnerability window from balance.
      // phaseDash rank 1: extended i-frames during dash
      const phaseDashRank = this.abilityRank("phaseDash");
      const dashIframes = phaseDashRank >= 1 ? DASH_IFRAMES * (phaseDashRank >= 2 ? 1.5 : 1.25) : DASH_IFRAMES;
      this.invuln = Math.max(this.invuln, dashIframes);
      // phaseDash trailing effect while dashing
      if (phaseDashRank >= 1 && engine?.effects && Math.random() < 0.4) {
        engine.effects.afterimage = { x: this.x, y: this.y, facing: this.facing, life: 0.18, color: phaseDashRank >= 2 ? "#a78bfa" : "#4be3ff" };
      }
      if (this.dashTime <= 0) {
        this.dashVertical = 0;
        this.dashStrikeActive = false;
      }
    } else {
      if (this.lockTime <= 0) {
        const turning = moveDir !== 0 && Math.sign(this.vx) === -moveDir;
        if (moveDir !== 0) {
          this.facing = moveDir;
          const rate = this.onGround ? (turning ? TURN_ACCEL : ACCEL) : AIR_ACCEL * (turning ? 1.35 : 1);
          this.vx += moveDir * rate * runScale * dt;
        } else if (this.onGround) {
          this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), FRICTION * dt);
        } else if (glideFloat) {
          const target = this.facing * RUN_SPEED * 0.45;
          this.vx += Math.sign(target - this.vx) * Math.min(Math.abs(target - this.vx), 160 * dt);
        } else {
          this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), AIR_FRICTION * dt);
        }

        const maxRun = RUN_SPEED * runScale;
        if (Math.abs(this.vx) > maxRun) {
          this.vx = Math.sign(this.vx) * Math.max(maxRun, Math.abs(this.vx) - FRICTION * dt);
        }
        if (moveDir === 0 && Math.abs(this.vx) < STOP_SPEED) this.vx = 0;
      }

      // Asymmetric gravity: rising is lighter than falling, which reads as a
      // real jump arc instead of the old floaty one.
      const gravityRise = engine?.lowGravity ? GRAVITY_RISE * 0.4 : GRAVITY_RISE;
      const gravityFall = engine?.lowGravity ? GRAVITY_FALL * 0.4 : GRAVITY_FALL;
      const gravity = this.vy < 0 ? gravityRise : gravityFall;
      this.vy = Math.min(MAX_FALL, this.vy + gravity * dt);
      if (!jumpHeld && this.vy < 0) this.vy += gravityRise * (JUMP_CUT - 1) * dt;
    }

    if (input.wasPressed("jump")) this.jumpBuffer = JUMP_BUFFER;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);

    if (this.dashTime <= 0 && this.jumpBuffer > 0) {
      if (this.onGround || this.coyote > 0) {
        this.vy = JUMP_V * (this.charJumpMult || 1);
        this.onGround = false;
        this.coyote = 0;
        this.jumpBuffer = 0;
        this.extraJumps = this.maxExtraJumps;
        this.extraJumpActive = false;
        playSFX("jump");
        createBurst(this.centerX, this.y + this.h, "#4be3ff", 8, 100, 0.2, false);
      } else if (this.wallDir !== 0) {
        this.vy = WALL_JUMP_VY;
        this.vx = -this.wallDir * WALL_JUMP_VX;
        this.facing = -this.wallDir;
        this.lockTime = 0.14;
        this.jumpBuffer = 0;
        this.extraJumps = this.maxExtraJumps;
        this.extraJumpActive = false;
        playSFX("jump");
        createBurst(this.centerX, this.centerY, "#4be3ff", 10, 120, 0.25, false);
        createSlashTrail(this.centerX, this.centerY, this.wallDir > 0 ? Math.PI : 0, "#4be3ff", 30, 0.15);
        if (engine?.effects) engine.effects.wallKick = 0.2;
      } else if (this.abilities.leap && this.extraJumps > 0) {
        this.extraJumps -= 1;
        this.vy = JUMP_V * 0.92 * (this.charJumpMult || 1);
        this.jumpBuffer = 0;
        this.extraJumpActive = true;
        playSFX("jump");
        createBurst(this.centerX, this.y + this.h, "#7af6c8", 10, 130, 0.3, true);
        playSFX("abilityActivate", "leap");
        createSlashTrail(this.centerX, this.y + this.h, -Math.PI/2, "#7af6c8", 35, 0.2);
        if (engine?.effects) {
          engine.effects.wallKick = 0.16;
          if (engine.sparkAt) engine.sparkAt(this.centerX, this.y + this.h, 0, "#4be3ff");
        }
      }
    }

    this.wallSliding = false;
    this.gliding = false;
    if (!this.onGround && this.dashTime <= 0 && this.vy > 0) {
      if (this.wallDir !== 0 && moveDir === this.wallDir) {
        const wallClingRank = this.abilityRank("wallcling");
        this.vy = Math.min(this.vy, wallClingRank >= 2 ? 0 : wallClingRank ? WALL_SLIDE_SPEED * 0.35 : WALL_SLIDE_SPEED);
        this.wallSliding = true;
        // wallcling visual effect
        if (wallClingRank >= 1 && engine?.effects && Math.random() < 0.3) {
          engine.effects.wallCling = { x: this.x + (this.wallDir > 0 ? -2 : this.w + 2), y: this.y, life: 0.1, rank: wallClingRank };
        }
      } else if (this.abilities.glide && jumpHeld && this.vy > (Number(this.abilities.glide) >= 2 ? 8 : GLIDE_SPEED)) {
        this.glideTime += dt;
        const glideSpeed = Number(this.abilities.glide) >= 2 ? Math.min(GLIDE_SPEED, 8 + this.glideTime * 24) : GLIDE_SPEED;
        this.vy = Math.min(this.vy, glideSpeed);
        this.gliding = true;
        // glide visual effect
        if (engine?.effects && Math.random() < 0.2) {
          engine.effects.glideTrail = { x: this.centerX, y: this.centerY, life: 0.15 };
        }
      }
    }
    if (!this.gliding) this.glideTime = 0;

    if (this.dashTime > 0 && engine?.effects && Math.random() < 0.6) {
      engine.effects.afterimage = { x: this.x, y: this.y, facing: this.facing, life: 0.22 };
    }

const hitX = moveActorX(this, this.vx * dt, world);
    if (hitX) {
      // Resonance Burst gauge activation (replaces old resonanceBurst ability)
      // Burst is now gauge-based: fills on kills, unleashes weapon-specific ultimate when full
      if (input.wasPressed("burst") && engine?.burstGauge >= engine?.burstGaugeMax && !this.challenge?.disableAbilities) {
        this.vx = 0;
        this.vy = 0;
        this.dashTime = 0;
        this.dashVertical = 0;
        // Signal engine to activate burst
        this.burstActivated = true;
        sfx("plasma");
        if (engine?.effects) {
          ring(engine.effects, this.centerX, this.centerY, 72, "#ffd166", 0.6);
          addFlash(engine.effects, this.centerX, this.centerY, 64, "#ffd166");
        }
      }

    if (this.dashTime > 0) {
        this.dashTime = 0;
        this.dashVertical = 0;
      }
      this.vx = 0;
    }

    const wasGrounded = this.onGround;
    const impact = this.vy;
    this.onGround = false;
    const hitY = moveActorY(this, this.vy * dt, world);
    if (hitY && this.dashVertical) {
      this.dashTime = 0;
      this.dashVertical = 0;
    }
    if (hitY === "ground") {
      this.vy = 0;
      this.onGround = true;
      this.coyote = COYOTE;
      this.airDashes = 1;
      this.extraAirDashes = this.abilityRank("airDash"); // reset extra air dashes
      this.extraJumps = this.maxExtraJumps;
      this.extraJumpActive = false;
      this.airCombo = 0; // landing ends the air-combo chain
      this.airComboArmed = false; // finisher disarms on landing
      if (!wasGrounded && engine?.effects) engine.effects.landed = Math.min(1, Math.abs(impact) / 420);
    } else if (hitY === "ceiling") {
      this.vy = 40;
    }
    if (this.onGround) {
      this.coyote = COYOTE;
      this.airDashes = 1;
      this.extraAirDashes = this.abilityRank("airDash"); // reset extra air dashes
    }

    this.chooseAnim();
  }

  chooseAnim() {
    let next = "idle";
    if (this.hitTimer > 0) next = "hit";
    else if (this.dashTime > 0) next = "run";
    else if (!this.onGround) {
      if (this.wallSliding) next = "wall";
      else if (this.gliding) next = "fall";
      else if (this.extraJumpActive && this.vy < 0) next = "djump";
      else next = this.vy < 0 ? "jump" : "fall";
    } else if (Math.abs(this.vx) > 12) next = "run";
    if (next !== this.anim) {
      this.anim = next;
      this.animTime = 0;
    }
  }

  hurt(amount, fromX) {
    if (this.godMode) return false;
    if (this.invuln > 0 || this.dead) return false;
    // Shield (from Overdrive or fruit) reduces damage
    let finalAmount = amount;
    if (this.shieldTimer > 0) {
      finalAmount = Math.max(0, amount - 24);
      this.invuln = Math.max(this.invuln, 0.25);
    }
    this.health = Math.max(0, this.health - finalAmount);
    // One consistent post-hit i-frame window (from balance) for every damage source.
    this.invuln = HURT_IFRAMES;
    this.hitTimer = 0.22;
    const dir = fromX === undefined ? -this.facing : Math.sign(this.centerX - fromX) || 1;
    this.vx = dir * 150;
    this.vy = -190;
    this.dashTime = 0;
    playSFX("damage");
    createVignette(0.5, "#ff3d8b", 0.25);
    createBurst(this.centerX, this.centerY, "#ff6b6b", 16, 200, 0.4, true);
    createShockRing(this.centerX, this.centerY, "#ff3d8b", 50, 0.3);
    sfx("hurt");
    if (this.health <= 0) this.dead = true;
    return true;
  }

  applyFruitPowerup(powerup) {
    if (!powerup) return;
    switch (powerup.id) {
      case "apple":
        this.heal(40);
        break;
      case "banana":
        this.speedBoost = 1.4;
        this.speedBoostTimer = 8;
        break;
      case "cherry":
        this.damageBoost = 1.45;
        this.damageBoostTimer = 10;
        break;
      case "kiwi":
        this.shieldTimer = 10;
        this.invuln = Math.max(this.invuln, 0.4);
        break;
      case "melon":
        this.heal(this.maxHealth);
        break;
      case "orange":
        this.fireBoost = 0.7;
        this.fireBoostTimer = 9;
        break;
      case "pineapple":
        this.heal(20);
        this.invuln = Math.max(this.invuln, 3.5);
        break;
      case "strawberry":
        this.regenTimer = 7;
        break;
      default:
        break;
    }
  }

  heal(amount) {
    const oldHealth = this.health;
    this.health = clamp(this.health + amount, 0, this.maxHealth);
    const actualHeal = this.health - oldHealth;
    if (actualHeal > 0) {
      playSFX("pickup");
      createPickupGlint(this.centerX, this.centerY, "#7af6c8", 0.6);
      createBurst(this.centerX, this.centerY, "#7af6c8", Math.min(12, Math.ceil(actualHeal / 10)), 100, 0.4, false);
    }
  }

  respawn(tx, ty, fullHealth = true) {
    this.x = tx * TILE - this.w / 2;
    this.y = ty * TILE - this.h;
    this.vx = 0;
    this.vy = 0;
    this.dashTime = 0;
    this.dashCd = 0;
    this.dead = false;
    this.invuln = RESPAWN_IFRAMES;
    this.hitTimer = 0;
    this.onGround = false;
    this.airDashes = 1;
    this.extraJumps = this.maxExtraJumps;
    if (fullHealth) this.health = this.maxHealth;
    this.anim = "idle";
    this.extraJumpActive = false;
  }
}

// ---------------------------------------------------------------------------
//  3. ENEMY — variant stats and abilities for every stage adversary.
//  TUNE: variant values in ENEMY_VARIANTS (from balance.js ENEMY_STATS) and behavior in Enemy.update().
// ---------------------------------------------------------------------------

export class Enemy {
  constructor(tx, groundRow, minX, maxX, variant = "rusher") {
    this.variant = ENEMY_VARIANTS[variant] ? variant : "rusher";
    this.variantStyle = ENEMY_VARIANTS[this.variant];
    this.w = 22;
    this.h = 24;
    this.x = tx * TILE;
    this.y = groundRow * TILE - this.h;
    this.baseY = this.y;
    this.minX = minX * TILE;
    this.maxX = maxX * TILE;
    this.vx = 0;
    this.vy = 0;
    this.dir = Math.random() > 0.5 ? 1 : -1;
    this.speed = this.variantStyle.speed;
    this.maxHp = this.variantStyle.maxHp;
    this.hp = this.maxHp;
    this.contactDamage = this.variantStyle.contactDamage || 0;
    this.contactMult = this.variantStyle.contactMult || 1.0;
    this.shieldHp = this.variantStyle.shieldHp || 0;
    this.maxShieldHp = this.shieldHp;
    this.flyer = this.variant === "flyer";
    if (this.flyer) this.baseY -= TILE * 4;
    this.flyPhase = Math.random() * Math.PI * 2;
    this.phaseTime = Math.random() * 3.4;
    this.invulnerable = false;
    // Telegraph system: windup before attack (>= 300ms on Normal)
    this.telegraphTimer = 0;
    this.telegraphActive = false;
    this.telegraphMs = this.variantStyle.telegraphMs || 0;
    // Ranged attack properties
    this.shotCooldown = this.variantStyle.fireInterval ? this.variantStyle.fireInterval * 0.5 + Math.random() * this.variantStyle.fireInterval * 0.5 : 0.9 + Math.random() * 0.7;
    // Support/healer properties
    this.healCooldown = this.variantStyle.healInterval ? this.variantStyle.healInterval * 0.5 + Math.random() * this.variantStyle.healInterval * 0.5 : 0;
    // Summoner properties
    this.summonCooldown = this.variantStyle.summonInterval ? this.variantStyle.summonInterval * 0.5 + Math.random() * this.variantStyle.summonInterval * 0.5 : 0;
    this.summons = 0;
    this.maxSummons = this.variantStyle.summonMax || 0;
    // Explosive properties
    this.chargeTimer = 0;
    this.charging = false;
    this.flash = 0;
    this.hitStun = 0;
    this.hitDir = 0;
    this.dying = false;
    this.deathTimer = 0;
    this.animTime = Math.random() * 4;
    this.remove = false;
    this.onGround = false;
    // Contact damage cooldown (prevents damage every frame)
    this.contactCooldown = 0;
    // Elite affixes (for challenge mode)
    this.affixes = [];
    // Difficulty scaling
    this.difficultyMult = 1.0;
  }

  get alive() {
    return !this.dying && !this.remove;
  }

  /** Apply elite affixes for challenge mode. */
  applyAffixes(affixList) {
    this.affixes = affixList || [];
    for (const affix of this.affixes) {
      switch (affix) {
        case "armored":
          this.maxHp = Math.ceil(this.maxHp * 1.5);
          this.hp = this.maxHp;
          this.shieldHp = Math.ceil((this.shieldHp || 0) + this.maxHp * 0.3);
          this.maxShieldHp = this.shieldHp;
          break;
        case "regenerating":
          this.regenRate = 5; // HP per second
          break;
        case "explosive":
          this.explodeOnDeath = true;
          break;
        case "shielded":
          this.shieldHp = Math.ceil((this.shieldHp || 0) + this.maxHp * 0.5);
          this.maxShieldHp = this.shieldHp;
          break;
        case "swift":
          this.speed *= 1.3;
          break;
        case "berserk":
          this.damageMult = 1.5;
          break;
      }
    }
  }

  update(dt, world, player, engine) {
    this.animTime += dt;
    if (this.flash > 0) this.flash -= dt;
    // Contact damage cooldown
    if (this.contactCooldown > 0) this.contactCooldown -= dt;

    // --- Regeneration affix ---
    if (this.regenRate && this.hp < this.maxHp && !this.dying) {
      this.hp = Math.min(this.maxHp, this.hp + this.regenRate * dt);
    }

    // --- Status effects: bleed, freeze, void mark ---
    if (this.bleed && this.bleed > 0) {
      const bleedDamage = this.bleedDps * dt;
      this.hp -= bleedDamage;
      this.bleed -= bleedDamage;
      this.flash = Math.max(this.flash, 0.1);
      if (this.hp <= 0) {
        this.dying = true;
        this.deathTimer = 0;
        return null;
      }
    }
    if (this.frozen) {
      this.freezeTimer -= dt;
      if (this.freezeTimer <= 0) {
        this.frozen = false;
        this.freezeTimer = 0;
      } else {
        this.vx = 0;
        this.vy = 0;
        // Frozen enemies don't move or attack.
        return null;
      }
    }
    if (this.voidMarked) {
      this.voidMarkTime -= dt;
      if (this.voidMarkTime <= 0) {
        this.voidMarked = false;
        this.voidMarkTime = 0;
      }
    }

    if (this.dying) {
      this.deathTimer += dt;
      if (this.deathTimer > 0.7) this.remove = true;
      // Explode on death if affix
      if (this.explodeOnDeath && this.deathTimer > 0.35 && !this.exploded) {
        this.exploded = true;
        return {
          kind: "explosion",
          x: this.x + this.w / 2,
          y: this.y + this.h / 2,
          radius: 48,
          damage: 120,
          color: "#ff5a6e",
        };
      }
      return null;
    }

    // --- Telegraph system: windup before attack ---
    if (this.telegraphActive) {
      this.telegraphTimer -= dt;
      if (this.telegraphTimer <= 0) {
        this.telegraphActive = false;
        // Telegraph ended, attack executes (handled in variant-specific code below)
      }
    }

    // --- Movement (shared) ---
    // Prevent jittering: only recalculate direction when needed
    const aheadX = this.dir > 0 ? this.x + this.w + 3 : this.x - 3;
    const wallAhead = world.solidPx(aheadX, this.y + this.h / 2);
    if (this.flyer) {
      if (wallAhead) this.dir *= -1;
    } else {
      const floorAhead = world.solidPx(aheadX, this.y + this.h + 5);
      if ((!floorAhead && this.onGround) || wallAhead) this.dir *= -1;
    }

    if (this.x < this.minX) this.dir = 1;
    if (this.x + this.w > this.maxX) this.dir = -1;

    // Low-HP retreat: when below 30% HP and player is nearby, flee instead of patrol
    let retreating = false;
    if (player && !this.flyer && !this.charging && this.hp < this.maxHp * 0.3 && !this.hitStun) {
      const dx = player.centerX - (this.x + this.w / 2);
      const dist = Math.abs(dx);
      if (dist < 400) {
        this.dir = dx > 0 ? -1 : 1; // move away from player
        retreating = true;
      }
    }

    if (this.hitStun > 0) this.hitStun = Math.max(0, this.hitStun - dt);
    this.vx = this.hitStun > 0 ? this.hitDir * 190 : this.dir * this.speed * (retreating ? 1.4 : 1.0);
    if (moveActorX(this, this.vx * dt, world)) this.dir *= -1;
    if (this.flyer) {
      this.y = this.baseY + Math.sin(this.animTime * 2 + this.flyPhase) * 18;
      this.onGround = false;
    } else {
      const gravityMult = engine?.lowGravity ? 0.4 : 1.0;
      this.vy = Math.min(500, this.vy + GRAVITY * dt * gravityMult);
      this.onGround = false;
      if (moveActorY(this, this.vy * dt, world) === "ground") {
        this.vy = 0;
        this.onGround = true;
      }
    }

    // --- Variant-specific behavior ---
    let shot = null;

    // Shielded: cycles vulnerable/invulnerable
    if (this.variant === "shielded") {
      this.phaseTime = (this.phaseTime + dt) % 3;
      this.invulnerable = this.phaseTime < 1.7;
    }

    // Ranged (Marksman): fires aimed projectiles with telegraph
    if (this.variant === "ranged" && player && !player.dead) {
      this.shotCooldown -= dt;
      const dx = player.centerX - (this.x + this.w / 2);
      const dy = player.centerY - (this.y + this.h / 2);
      const dist = Math.hypot(dx, dy);
      // Start telegraph when player in range and cooldown ready
      if (this.shotCooldown <= 0 && dist < 500 && !this.telegraphActive) {
        if (this.telegraphMs > 0) {
          this.telegraphActive = true;
          this.telegraphTimer = this.telegraphMs / 1000;
          sfx("guard"); // telegraph sound cue
        } else {
          // No telegraph (Easy difficulty or no telegraph variant)
          this.telegraphActive = false;
        }
      }
      // Execute shot after telegraph
      if (this.telegraphActive && this.telegraphTimer <= 0) {
        const angle = Math.atan2(dy, dx);
        shot = {
          kind: "enemy",
          x: this.x + this.w / 2,
          y: this.y + this.h / 2,
          vx: Math.cos(angle) * (this.variantStyle.projectileSpeed || 300),
          vy: Math.sin(angle) * (this.variantStyle.projectileSpeed || 300),
          r: 5,
          life: 3,
          damage: Math.round((this.variantStyle.projectileDamage || 39) * ENEMY_DAMAGE_MULTIPLIER * (this.challengeDamageMultiplier || 1) * (this.damageMult || 1)),
          color: this.variantStyle.accent,
        };
        this.shotCooldown = this.variantStyle.fireInterval || 1.7;
      }
    }

    // Support (Medic): heals nearby allies with telegraph
    if (this.variant === "support" && !this.frozen) {
      this.healCooldown -= dt;
      if (this.healCooldown <= 0 && !this.telegraphActive) {
        if (this.telegraphMs > 0) {
          this.telegraphActive = true;
          this.telegraphTimer = this.telegraphMs / 1000;
          sfx("checkpoint"); // telegraph sound
        } else {
          this.telegraphActive = false;
        }
      }
      if (this.telegraphActive && this.telegraphTimer <= 0) {
        // Heal nearby enemies
        // This will be processed by engine (enemies don't have access to other enemies)
        // Signal via a special shot type
        shot = {
          kind: "healPulse",
          x: this.x + this.w / 2,
          y: this.y + this.h / 2,
          radius: 120,
          healAmount: Math.round((this.variantStyle.healAmount || 40) * (this.healMult || 1)),
          color: "#7af6c8",
        };
        this.healCooldown = this.variantStyle.healInterval || 3.0;
      }
    }

    // Explosive (Suicide Bomber): charges player, explodes on contact or after timeout
    if (this.variant === "explosive" && player && !player.dead) {
      const dx = player.centerX - (this.x + this.w / 2);
      const dy = player.centerY - (this.y + this.h / 2);
      const dist = Math.hypot(dx, dy);
      if (dist < 300 && !this.charging) {
        this.charging = true;
        this.chargeTimer = 0;
        if (this.telegraphMs > 0) {
          this.telegraphActive = true;
          this.telegraphTimer = this.telegraphMs / 1000;
          sfx("back"); // charging beep
        }
      }
      if (this.charging) {
        this.chargeTimer += dt;
        // Move faster toward player
        this.vx = Math.sign(dx) * this.speed * 1.8;
        // Flash faster as explosion approaches
        this.flash = Math.min(1, this.chargeTimer * 2);
        if (this.telegraphActive && this.telegraphTimer <= 0) {
          this.telegraphActive = false;
        }
        // Explode on contact or after 3 seconds
        if (dist < 24 || this.chargeTimer > 3) {
          this.dying = true;
          this.deathTimer = 0;
          return {
            kind: "explosion",
            x: this.x + this.w / 2,
            y: this.y + this.h / 2,
            radius: this.variantStyle.explodeRadius || 40,
            damage: Math.round((this.variantStyle.explodeDamage || 100) * ENEMY_DAMAGE_MULTIPLIER * (this.challengeDamageMultiplier || 1) * (this.damageMult || 1)),
            color: "#ff5a6e",
          };
        }
      }
    }

    // Summoner (Conduit): summons minions with telegraph
    if (this.variant === "summoner" && !this.frozen) {
      this.summonCooldown -= dt;
      if (this.summonCooldown <= 0 && this.summons < this.maxSummons && !this.telegraphActive) {
        if (this.telegraphMs > 0) {
          this.telegraphActive = true;
          this.telegraphTimer = this.telegraphMs / 1000;
          sfx("door"); // rune telegraph sound
        } else {
          this.telegraphActive = false;
        }
      }
      if (this.telegraphActive && this.telegraphTimer <= 0) {
        shot = {
          kind: "summon",
          x: this.x + this.w / 2,
          y: this.y + this.h / 2,
          variant: "rusher", // summon basic rushers
          count: 1,
          color: "#c084fc",
        };
        this.summons++;
        this.summonCooldown = this.variantStyle.summonInterval || 5.0;
      }
    }

    // Sniper (Longbow): long-range aimed shots with extended telegraph
    if (this.variant === "sniper" && player && !player.dead) {
      this.shotCooldown -= dt;
      const dx = player.centerX - (this.x + this.w / 2);
      const dy = player.centerY - (this.y + this.h / 2);
      const dist = Math.hypot(dx, dy);
      const sight = this.variantStyle.sightRange || 700;
      if (this.shotCooldown <= 0 && dist < sight && !this.telegraphActive) {
        if (this.telegraphMs > 0) {
          this.telegraphActive = true;
          this.telegraphTimer = this.telegraphMs / 1000;
          sfx("guard"); // long telegraph sound cue
        } else {
          this.telegraphActive = false;
        }
      }
      if (this.telegraphActive && this.telegraphTimer <= 0) {
        const angle = Math.atan2(dy, dx);
        shot = {
          kind: "enemy",
          x: this.x + this.w / 2,
          y: this.y + this.h / 2,
          vx: Math.cos(angle) * (this.variantStyle.projectileSpeed || 420),
          vy: Math.sin(angle) * (this.variantStyle.projectileSpeed || 420),
          r: 4,
          life: 4,
          damage: Math.round((this.variantStyle.projectileDamage || 55) * ENEMY_DAMAGE_MULTIPLIER * (this.challengeDamageMultiplier || 1) * (this.damageMult || 1)),
          color: this.variantStyle.accent || "#c084fc",
        };
        this.shotCooldown = this.variantStyle.fireInterval || 2.5;
      }
    }

    // Brute: slow hulk with charging slam attack
    if (this.variant === "brute" && player && !player.dead && !this.frozen) {
      const dx = player.centerX - (this.x + this.w / 2);
      const dy = player.centerY - (this.y + this.h / 2);
      const dist = Math.hypot(dx, dy);
      // Charge when player is close and not already charging
      if (dist < 300 && !this.charging && !this.chargeTimer) {
        this.charging = true;
        this.chargeTimer = 0;
        if (this.variantStyle.chargeTelegraphMs > 0) {
          this.telegraphActive = true;
          this.telegraphTimer = this.variantStyle.chargeTelegraphMs / 1000;
          sfx("back");
        }
      }
      if (this.charging) {
        this.chargeTimer += dt;
        this.vx = Math.sign(dx) * (this.variantStyle.chargeSpeed || 150);
        this.flash = Math.min(1, this.chargeTimer * 2);
        if (this.telegraphActive && this.telegraphTimer <= 0) {
          this.telegraphActive = false;
        }
        // Slam on contact or after charge timeout
        if (dist < 28 || this.chargeTimer > 2.5) {
          this.charging = false;
          this.chargeTimer = 0;
          this.vx = 0;
          if (dist < 28) {
            // Contact slam - signal via high damage contact
            this.contactDamage = this.variantStyle.contactDamage * 1.5;
          }
        }
      } else {
        this.chargeTimer = 0;
      }
    }

    // Rushers, tanks, flyers: contact damage only (no telegraph needed for contact)
    // Contact damage handled in engine after overlaps check

    return shot;
  }

  damage(amount, fromX, defenseIgnorePct = 0) {
    if (this.dying) return false;
    if (this.invulnerable) return false;
    if (this.shieldHp > 0) {
      // Defence-ignore (Extinction): a fraction of the hit bypasses the shield
      // and strikes HP directly; the rest is absorbed by the shield as usual.
      const bypass = Math.round(amount * Math.min(1, Math.max(0, defenseIgnorePct || 0)));
      const shieldPart = amount - bypass;
      this.shieldHp = Math.max(0, this.shieldHp - shieldPart);
      this.flash = 0.28;
      this.hitStun = 0.12;
      this.hitDir = Math.sign(this.x + this.w / 2 - fromX) || 1;
      if (bypass > 0) {
        this.hp -= bypass;
        if (this.hp <= 0) {
          this.dying = true;
          this.deathTimer = 0;
          return true;
        }
      }
      return false;
    }
    // Void mark execute: if marked, take double damage and consume mark.
    let finalAmount = amount;
    if (this.voidMarked) {
      finalAmount = amount * 2.0;
      this.voidMarked = false;
      this.voidMarkTime = 0;
    }
    this.hp -= finalAmount;
    this.flash = 0.28;
    this.hitStun = 0.12;
    this.hitDir = Math.sign(this.x + this.w / 2 - fromX) || 1;
    if (this.hp <= 0) {
      this.dying = true;
      this.deathTimer = 0;
      return true;
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
//  4. BOSS — Void Core. Phases: idle → dash / spread / leap.
//  TUNE: `hp` below and the timings in beginAttack()/toIdle().
// ---------------------------------------------------------------------------

const ATTACKS = ["dash", "spread", "leap"];
/** Second phase adds three attacks and shortens every recovery window. */
const ATTACKS_P2 = ["dash", "spread", "leap", "teleport", "rain", "sweep"];
const ATTACKS_P3 = ["teleport", "rain", "sweep", "void-sweep", "gravity-well"];

/** Boss phase dialogue hooks for narrative integration. */
const PHASE_DIALOGUE = {
  intro: [
    "System: Void Core detected. Resonance unstable.",
    "Operator: Engage with caution. Phase shift imminent.",
  ],
  phase2: [
    "System: Phase transition. Core integrity compromised.",
    "Operator: Adapt. The pattern has changed.",
  ],
  phase3: [
    "System: Critical threshold reached. Final protocol active.",
    "Operator: This is it. No more holding back.",
  ],
  defeat: [
    "System: Void Core neutralized. Resonance stabilized.",
    "Operator: Mission complete. Extraction authorized.",
  ],
};

/** Helper to get random dialogue for a phase. */
function getPhaseDialogue(phaseKey) {
  const lines = PHASE_DIALOGUE[phaseKey] || [];
  return lines[Math.floor(Math.random() * lines.length)] || "";
}

export class Boss {
  constructor(tx, groundRow, arena) {
    this.w = PLAYER_H * 2;
    this.h = PLAYER_H * 2;
    this.x = tx * TILE - this.w / 2;
    this.y = groundRow * TILE - this.h;
    this.spawn = { x: this.x, y: this.y };
    this.minX = (arena?.minX ?? 0) * TILE;
    this.maxX = (arena?.maxX ?? 42) * TILE;
    this.groundY = groundRow * TILE;
    this.ultimate = Boolean(arena?.ultimate);
    this.hp = Math.round(1800 * ENEMY_HEALTH_MULTIPLIER * (this.ultimate ? 2.5 : 1));
    this.maxHp = this.hp;
    this.phaseOneMaxHp = this.maxHp;
    this.defense = 0.28;
    this.state = "dormant";
    this.next = null;
    this.timer = 0;
    this.facing = -1;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.animTime = 0;
    this.flash = 0;
    this.hitReact = 0;
    this.hitDirection = 1;
    this.history = [];
    this.spreadStage = 0;
    this.introTimer = 0;
    this.phaseTwo = false;
    this.phaseThree = false;
    this.phaseTransitionTime = 0;
    this.phaseTransitionDuration = 2.2;
    this.invulnerable = false;
    this.exoshield = false;
    this.shieldCooldown = 5.2;
    this.rainTick = 0;
    this.sweepShots = 0;
    this.tpDone = false;
    // Telegraph system for boss attacks (>= 300ms windup on Normal)
    this.telegraphTimer = 0;
    this.telegraphActive = false;
    this.telegraphAttack = null;
    this.telegraphMs = 500; // Base telegraph time in ms
    // Phase health segments for phase-marked health bar
    this.phaseThresholds = {
      phase1: 1.0,   // 100% - 66%
      phase2: 0.66,  // 66% - 33%
      phase3: 0.33,  // 33% - 0%
    };
    // Dialogue state
    this.lastDialogue = null;
    this.dialogueCooldown = 0;
  }

  get phase() {
    return this.phaseThree ? 3 : this.phaseTwo ? 2 : 1;
  }

  get alive() {
    return this.state !== "dead";
  }

  get vulnerable() {
    return this.active && !this.invulnerable && !this.exoshield && this.state !== "phase-transition";
  }

  get active() {
    return !["dormant", "intro", "dead"].includes(this.state);
  }

  /** Get current health percentage for phase-marked bar. */
  get healthPercent() {
    return this.maxHp > 0 ? this.hp / this.maxHp : 0;
  }

  /** Get current phase based on health (for phase-marked bar). */
  get healthPhase() {
    const pct = this.healthPercent;
    if (pct > this.phaseThresholds.phase2) return 1;
    if (pct > this.phaseThresholds.phase3) return 2;
    return 3;
  }

  /** Fire dialogue hook for narrative integration. */
  fireDialogue(phaseKey, engine) {
    if (this.dialogueCooldown > 0) return;
    const line = getPhaseDialogue(phaseKey);
    if (line) {
      this.lastDialogue = line;
      this.dialogueCooldown = 4.0; // Prevent dialogue spam
      engine?.onBossDialogue?.(line, phaseKey);
    }
  }

  activate(immediate = false) {
    if (this.state !== "dormant") return;
    this.state = immediate ? "idle" : "intro";
    this.introTimer = immediate ? 0 : 0.8;
    if (immediate) this.timer = 0.35;
    this.fireDialogue("intro", null); // Fire intro dialogue
    sfx("door");
  }

  chooseAttack() {
    const table = this.phase === 3 ? ATTACKS_P3 : this.phase === 2 ? ATTACKS_P2 : ATTACKS;
    const pool = table.filter((a) => this.history.slice(-2).every((h) => h !== a) || this.history.length < 2);
    const options = pool.length ? pool : table;
    const pick = options[Math.floor(Math.random() * options.length)];
    this.history = [...this.history, pick].slice(-3);
    return pick;
  }

  update(dt, player, engine) {
    const world = engine.bossWorld || engine.world;
    this.animTime += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.hitReact > 0) this.hitReact = Math.max(0, this.hitReact - dt);
    if (this.dialogueCooldown > 0) this.dialogueCooldown -= dt;

    // --- Status effects: freeze, void mark ---
    if (this.frozen) {
      this.freezeTimer -= dt;
      if (this.freezeTimer <= 0) {
        this.frozen = false;
        this.freezeTimer = 0;
      } else {
        this.vx = 0;
        this.vy = 0;
        // Frozen boss doesn't act.
        return;
      }
    }
    if (this.voidMarked) {
      this.voidMarkTime -= dt;
      if (this.voidMarkTime <= 0) {
        this.voidMarked = false;
        this.voidMarkTime = 0;
      }
    }

    if (this.state === "dormant") return;
    if (this.state === "dead") return;

    if (this.state === "intro") {
      this.introTimer -= dt;
      if (this.introTimer <= 0) {
        this.state = "idle";
        this.timer = 0.9;
      }
      return;
    }

    if (this.state === "phase-transition") {
      this.phaseTransitionTime += dt;
      const progress = clamp(this.phaseTransitionTime / this.phaseTransitionDuration, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      this.hp = this.maxHp * eased;
      if (progress >= 1) {
        this.hp = this.maxHp;
        this.invulnerable = false;
        this.state = "idle";
        this.timer = 1.1;
        // Fire phase transition dialogue
        if (this.phase === 2) this.fireDialogue("phase2", engine);
        else if (this.phase === 3) this.fireDialogue("phase3", engine);
      }
      return;
    }

    if (this.phaseTwo && !this.exoshield) {
      this.shieldCooldown -= dt;
      if (this.shieldCooldown <= 0) {
        this.exoshield = true;
        engine?.activateBossShield?.(this);
      }
    }

    const dirToPlayer = Math.sign(player.centerX - (this.x + this.w / 2)) || 1;
    this.facing = dirToPlayer;

    if (this.state === "idle") {
      this.timer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      if (this.timer <= 0) {
        this.next = this.chooseAttack();
        // Start telegraph for boss attack
        this.telegraphAttack = this.next;
        this.telegraphActive = true;
        this.telegraphTimer = this.telegraphMs / 1000;
        this.state = "telegraph";
        this.timer = this.telegraphMs / 1000;
      }
    } else if (this.state === "telegraph") {
      this.timer -= dt;
      this.telegraphTimer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      if (this.timer <= 0) {
        this.telegraphActive = false;
        this.beginAttack(player, engine);
      }
    } else if (this.state === "dash") {
      this.timer -= dt;
      this.vx = this.facing * (this.phase === 3 ? 520 : this.phase === 2 ? 440 : 360);
      if (moveActorX(this, this.vx * dt, world)) {
        this.vx = 0;
        this.timer = Math.min(this.timer, 0.08);
      }
      this.applyGravity(dt, engine);
      if (Math.random() < 0.4) engine.dust(this.x + this.w / 2, this.y + this.h - 4, -this.facing);
      if (this.timer <= 0) this.toIdle(0.75);
    } else if (this.state === "spread") {
      this.timer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      if (this.spreadStage === 0 && this.timer < 0.65) {
        this.spreadStage = 1;
        engine.fireSpread(this, player);
        sfx("plasma");
      } else if (this.spreadStage === 1 && this.timer < 0.3) {
        this.spreadStage = 2;
        engine.fireSpread(this, player);
        sfx("plasma");
      }
      if (this.timer <= 0) this.toIdle(0.7);
    } else if (this.state === "leap") {
      this.vx = clamp(this.vx, -150, 150);
      const gravityMult = this.engine?.lowGravity ? 0.4 : 1.0;
      this.vy = Math.min(700, this.vy + GRAVITY * dt * gravityMult);
      moveActorX(this, this.vx * dt, world);
      const hit = moveActorY(this, this.vy * dt, world);
      if (hit === "ground") {
        this.vy = 0;
        this.onGround = true;
        // the shockwave fires ONCE per landing, not once per physics tick
        if (!this.leapPounded) {
          this.leapPounded = true;
          engine.groundPound(this);
          this.timer = 0.55;
        }
        this.vx = 0;
        this.timer -= dt;
        if (this.timer <= 0) this.toIdle(0.75);
      } else {
        this.timer -= dt;
        if (this.timer <= 0) this.toIdle(0.75);
      }
    }

    // --- PHASE TWO ATTACKS -------------------------------------------------
    if (this.state === "teleport") {
      this.timer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      if (!this.tpDone && this.timer <= 0.6) {
        this.tpDone = true;
        const side = player.centerX > this.x + this.w / 2 ? -1 : 1;
        this.x = clamp(player.centerX + side * 150 - this.w / 2, this.minX, this.maxX - this.w);
        this.y = this.groundY - this.h;
        this.vy = 0;
        this.facing = -side;
        engine?.teleportFlash?.(this);
        sfx("dash");
      }
      if (this.timer <= 0) {
        this.state = "dash";
        this.timer = 0.55;
        sfx("dash");
      }
    } else if (this.state === "rain") {
      this.timer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      this.rainTick -= dt;
      if (this.rainTick <= 0 && this.timer > 0.25) {
        this.rainTick = 0.16;
        engine?.fireRain?.(this, player);
      }
      if (this.timer <= 0) this.toIdle(0.6);
    } else if (this.state === "sweep") {
      this.timer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      if (this.sweepShots < 3 && this.timer < 1.1 - this.sweepShots * 0.26) {
        this.sweepShots += 1;
        engine?.fireAimed?.(this, player);
        sfx("plasma");
      }
      if (this.timer <= 0) this.toIdle(0.6);
    } else if (this.state === "void-sweep") {
      this.timer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      if (this.sweepShots < 5 && this.timer < 1.45 - this.sweepShots * 0.22) {
        this.sweepShots += 1;
        engine?.fireVoidWave?.(this, player);
      }
      if (this.timer <= 0) this.toIdle(0.52);
    } else if (this.state === "gravity-well") {
      this.timer -= dt;
      this.vx = 0;
      this.applyGravity(dt, engine);
      this.rainTick -= dt;
      if (this.rainTick <= 0 && this.timer > 0.2) {
        this.rainTick = 0.22;
        engine?.fireGravityWell?.(this, player);
      }
      if (this.timer <= 0) this.toIdle(0.52);
    }

    if (this.state === "dash" && overlaps(this, player) && player.invuln <= 0) {
      // phaseDash: player can pass through boss while dashing
      const phaseDashRank = player.abilityRank("phaseDash");
      const isPhaseDashing = phaseDashRank >= 1 && player.dashTime > 0;
      if (!isPhaseDashing) {
        if (engine?.bossHitPlayer) engine.bossHitPlayer(BOSS_DAMAGE, this.x + this.w / 2);
        else player.hurt(BOSS_DAMAGE, this.x + this.w / 2);
      }
    }

    this.x = clamp(this.x, this.minX, this.maxX - this.w);
  }

  applyGravity(dt, engine) {
    const gravityMult = engine?.lowGravity ? 0.4 : 1.0;
    this.vy = Math.min(600, this.vy + GRAVITY * dt * gravityMult);
  }

  beginAttack(player, engine) {
    this.state = this.next;
    this.spreadStage = 0;
    const fast = this.phase > 1;
    if (this.next === "dash") {
      this.timer = fast ? 0.75 : 0.9;
      sfx("dash");
    } else if (this.next === "spread") {
      this.timer = fast ? 0.95 : 1.1;
    } else if (this.next === "teleport") {
      this.timer = 1.15;
      this.tpDone = false;
      this.x = clamp(this.x, this.minX, this.maxX - this.w);
    } else if (this.next === "rain") {
      this.timer = 1.7;
      this.rainTick = 0;
    } else if (this.next === "sweep") {
      this.timer = 1.35;
      this.sweepShots = 0;
    } else if (this.next === "void-sweep") {
      this.timer = 1.65;
      this.sweepShots = 0;
    } else if (this.next === "gravity-well") {
      this.timer = 1.85;
      this.rainTick = 0;
    } else {
      this.timer = 2.4;
      this.vy = -620;
      this.vx = Math.sign(player.centerX - (this.x + this.w / 2)) * 175;
      this.onGround = false;
      this.leapPounded = false;
      sfx("jump");
    }
  }

  toIdle(delay) {
    this.state = "idle";
    this.timer = this.phase === 2 ? delay * 0.7 : delay;
    this.spreadStage = 0;
    this.vx = 0;
  }

  startPhaseTwo(engine) {
    if (this.phaseTwo) return;
    this.phaseTwo = true;
    this.defense = 0.18;
    this.maxHp = Math.round(this.phaseOneMaxHp * (this.ultimate ? 1.6 : 2.25));
    this.hp = 0;
    this.invulnerable = true;
    this.exoshield = false;
    this.shieldCooldown = 5.2;
    this.phaseTransitionTime = 0;
    this.state = "phase-transition";
    this.timer = 0;
    this.vx = 0;
    this.vy = 0;
    this.history = [];
    engine?.bossPhaseTwo?.(this);
  }

  startPhaseThree(engine) {
    if (this.phaseThree) return;
    this.phaseThree = true;
    this.defense = 0.08;
    this.maxHp = Math.round(this.phaseOneMaxHp * 1.2);
    this.hp = 0;
    this.invulnerable = true;
    this.exoshield = false;
    this.phaseTransitionTime = 0;
    this.phaseTransitionDuration = 2.8;
    this.state = "phase-transition";
    this.timer = 0;
    this.vx = 0;
    this.vy = 0;
    this.history = [];
    engine?.bossPhaseThree?.(this);
  }

  breakExoshield() {
    if (!this.exoshield) return;
    this.exoshield = false;
    this.shieldCooldown = 5.2;
  }

  damage(amount, engine, defenseIgnorePct = 0) {
    if (!this.vulnerable) return false;
    let finalAmount = amount;
    // Void mark execute: if marked, take double damage and consume mark.
    if (this.voidMarked) {
      finalAmount = amount * 2.0;
      this.voidMarked = false;
      this.voidMarkTime = 0;
    }
    // Defence-ignore (Extinction) reduces the effective defence percentage.
    const effectiveDefense = this.defense * (1 - Math.min(1, Math.max(0, defenseIgnorePct || 0)));
    const dealt = Math.max(1, finalAmount * (1 - effectiveDefense));
    this.hp = Math.max(0, this.hp - dealt);
    this.flash = 0.14;
    this.hitReact = 0.16;
    this.hitDirection = Math.sign(this.x + this.w / 2 - (engine?.player?.centerX ?? this.x)) || 1;
    if (this.hp <= 0) {
      if (!this.phaseTwo) {
        this.startPhaseTwo(engine);
        return false;
      }
      if (this.ultimate && !this.phaseThree) {
        this.startPhaseThree(engine);
        return false;
      }
      this.state = "dead";
      return true;
    }
    return false;
  }
}
