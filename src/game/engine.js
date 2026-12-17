/**
 * ENGINE — the "director" of a stage.
 * Owns the frame loop (requestAnimationFrame), runs the fixed 120Hz physics
 * ticks, the camera, enemies, projectiles, checkpoints, resonance shards, lives, the
 * boss and the level-complete/fail flow.
 *
 * TUNE: gravity/speeds in constants.js. Camera smoothly follows the player —
 * see updateCamera() (CAM_LERP / dead-zone numbers) if the camera feels too
 * lazy or too twitchy. Lives / shard rules: killPlayer() and finishStage().
 * Do not rename this class: pages/Stage.jsx imports it.
 */
import {
  CHARACTERS,
  Input,
  MAX_HEALTH,
  PLAYER_DAMAGE_MULTIPLIER,
  isWeaponOwned,
  SPIKE_DAMAGE,
  START_LIVES,
  STEP,
  TILE,
  VIEW_H,
  VIEW_W,
  ROWS,
  addFlash,
  burst,
  clamp,
  createEffects,
  createWorld,
  drawEffects,
  DEBUG_HITBOXES,
  dust as dustFx,
  overlaps,
  normalizeAbilityLoadout,
  rand,
  ring,
  sfx,
  shake,
  shakeOffset,
  spark,
  updateEffects,
  DIFFICULTY_SETTINGS,
  isVoidRiftStage,
  stageVoidRifts,
  QUALITY_PRESETS,
  entityCap,
  collisionGrid,
  perfMonitor,
  getActiveLoadout,
} from "./core";
import { AIR_COMBO, CHARGE, ENVIRONMENT, FEEL_TUNING, VOID, VOID_MODE, VOID_RIFTS_PER_STAGE } from "../data/balance";
import { Boss, COOLDOWN, Enemy, Player, fireWeapon } from "./entities";
import { DUAL, WEAPONS } from "./weapons";
import { drawAmmo, drawCoins, drawFruit, randomFruitPowerup } from "./collectibles";
import { createHitboxOverlay } from "../debug/hitboxOverlay";
import {
  drawBackground,
  drawBoss,
  drawBouncePads,
  drawBreakables,
  drawDoor,
  drawEnemies,
  drawHazards,
  drawItems,
  drawPlayer,
  drawProjectiles,
  drawRifts,
  drawShards,
  drawTerrain,
} from "./world";
import { updateVFX, drawVFX, clearVFX, createSpark, createSlashTrail, createBurst, createPickupGlint, createVignette, createShockRing } from "./vfx";
import { initAudio, updateAudio, playSFX, playMusic, playAdaptiveMusic, setDucking, stopMusic, isAudioReady } from "./audio";

const NO_HOOKS = {
  onHud: () => {},
  onNarrative: () => {},
  onComplete: () => {},
  onRift: () => {},
  onStar: () => {},
  onCoin: () => {},
  onCheckpoint: () => {},
  onOutOfLives: () => {},
};

export default class GameEngine {
  constructor({ canvas, level, assets, save, hooks, challenge = null, arcade = false, arcadeState = null, difficulty = "normal", gameMode = null }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.level = level;
    this.assets = assets;
    this.save = save;
    // Determine mode for loadout selection. Extra modes reuse the arcade flag,
    // so callers pass an explicit gameMode to keep Void Mode out of them.
    const mode = challenge ? "challenge" : gameMode || (arcade ? "arcade" : "story");
    // Get the appropriate loadout (story vs stage)
    const loadout = getActiveLoadout(save, level.id, mode, level);
    // Trial multipliers are applied as written so the briefing describes the
    // actual rules: player stats are reduced and enemy pressure rises by tier.
    this.challenge = challenge ? { ...challenge } : null;
    // Pull ability/weapon restrictions from level challengeModifiers
    const challengeModifiers = level?.challengeModifiers || {};
    const restrictedAbilities = new Set(challengeModifiers.restrictedAbilities || []);
    const restrictedWeapons = new Set(challengeModifiers.restrictedWeapons || []);
    const noAbilities = challengeModifiers.noAbilities || this.challenge?.noAbilities || false;
    this.arcade = arcade;
    this.arcadeState = arcadeState;
    this.difficulty = difficulty;
    this.gameMode = mode;
    this.voidEligible = !challenge && (mode === "story" || mode === "arcade");
    this.isVoid = this.voidEligible && difficulty === "hard";
    this.diff = !this.voidEligible && difficulty === "hard"
      ? DIFFICULTY_SETTINGS.normal
      : DIFFICULTY_SETTINGS[difficulty] || DIFFICULTY_SETTINGS.normal;
    this.voidSettings = this.isVoid ? VOID_MODE : null;
    this.incomingDamageMult = (this.challenge?.incoming || 1) * (this.diff.playerDamageTakenMult || 1) * (this.isVoid ? VOID_MODE.incomingDamageMult : 1);
    this.damageTaken = 0;
    this.killCount = 0;
    this.voidGaugeUnlocked = Boolean(save.voidGaugeUnlocked || save.voidEmblem);
    this.settings = save.settings || {};
    this.cheatFlags = save.cheatFlags || [];
    this.infiniteAmmo = this.cheatFlags.includes("AMMO");
    this.godMode = this.cheatFlags.includes("GOD");
    this.infiniteEnergy = this.cheatFlags.includes("MANA");
    this.oneHitKill = this.cheatFlags.includes("OHKO");
    this.slowEnemies = this.cheatFlags.includes("SLOW");
    this.fastGame = this.cheatFlags.includes("FAST");
    this.lowGravity = this.cheatFlags.includes("LOWG");
    this.showHitboxes = this.cheatFlags.includes("HITBOXES") || DEBUG_HITBOXES;
    this.bigHead = this.cheatFlags.includes("BIGHEAD");
    this.tinyEnemies = this.cheatFlags.includes("TINY");
    this.rainbowTrail = this.cheatFlags.includes("RAINBOW");
    this.hooks = { ...NO_HOOKS, ...hooks };

    this.world = createWorld(level);
    this.character = CHARACTERS[loadout.character] || CHARACTERS[0];
    this.abilities = Object.fromEntries(
      normalizeAbilityLoadout(
        Array.isArray(loadout.abilityLoadout)
          ? loadout.abilityLoadout
          : Object.entries(save.abilities || {}).map(([id, rank]) => ({ id, rank })),
        save.abilities || {}
      )
      // Filter out restricted abilities. Void Mode disables ALL abilities:
      // the engine-local loadout is emptied (save data untouched, so Normal
      // play restores them). Player and engine both gate every ability
      // effect on these ranks, covering keyboard/controller/touch/automatic.
      .filter(({ id }) => !noAbilities && !this.isVoid && !restrictedAbilities.has(id))
      .map(({ id, rank }) => [id, rank])
    );

    // ---- loadout --------------------------------------------------------
    // Same weapon in both slots = a measured dual-wield boost with less ammo
    // and lower maximum health, keeping mixed loadouts useful.
    const chooseOwnedWeapon = (candidate, fallback) => WEAPONS[candidate] && isWeaponOwned(save, candidate) && !restrictedWeapons.has(candidate) ? candidate : fallback;
    const primary = chooseOwnedWeapon(this.challenge?.weapons?.[0] || loadout.primary, "buster");
    const secondary = chooseOwnedWeapon(this.challenge?.weapons?.[1] || loadout.secondary, "blade");
    this.weapons = [primary, secondary];
    this.dual = primary === secondary;
    this.damageMult = (this.dual ? DUAL.damage : 1) * PLAYER_DAMAGE_MULTIPLIER * (this.challenge?.damage ?? 1) * (this.diff.playerDamageMult || 1);
    this.cooldownMult = (this.dual ? 1 / DUAL.fireRate : 1) * (this.challenge?.cooldown || 1) * (this.isVoid ? VOID_MODE.weaponCooldownMult : 1);
    this.maxHealth = this.dual ? DUAL.health : MAX_HEALTH;
    if (this.challenge) this.maxHealth = Math.round(this.maxHealth * (this.challenge.health || 1));
    if (this.isVoid) this.maxHealth = Math.round(this.maxHealth * VOID_MODE.playerHealthMult);
    this.baseDamageMult = this.damageMult;
    this.offscreenTime = 0;

    this.player = new Player(level.spawn[0], level.spawn[1], {
      character: this.character.prefix,
      armor: loadout.armor,
      armorId: loadout.equippedArmorId,
      abilities: this.abilities,
      maxHealth: this.maxHealth,
      challenge: this.challenge,
      godMode: this.godMode,
      infiniteEnergy: this.infiniteEnergy,
    });
    if (arcadeState?.health > 0) this.player.health = Math.min(this.maxHealth, arcadeState.health);
    if (this.isVoid) {
      this.player.abilityDamageMult = VOID_MODE.abilityDamageMult;
      this.player.abilityCooldownMult = VOID_MODE.abilityCooldownMult;
      this.player.energyRegenMult = VOID_MODE.energyRegenMult;
    }

    this.slot = 0;
    this.ammo = {};
    this.ammoFlash = 0;
    this.reloadsUsed = 0;
    [...new Set(this.weapons)].forEach((id) => {
      if (WEAPONS[id]?.maxAmmo) {
        this.ammo[id] = this.ammoMax(id);
      }
    });
    if (arcade && arcadeState?.ammo) Object.keys(this.ammo).forEach((id) => {
      this.ammo[id] = Math.min(this.ammoMax(id), Math.max(0, Number(arcadeState.ammo[id]) || 0));
    });

    const starState = challenge || arcade ? [] : save.stars?.[level.id] || [];
    this.stars = Array.from({ length: 6 }, (_, i) => Boolean(starState[i]) && (level.id !== 10 || i === 0));
    this.runShards = [false, false, false, false, false];
    this.shardEntities = level.stars.map(([x, y], i) => ({
      x: x * TILE + 8,
      y: y * TILE + 8,
      i,
      taken: false,
      bob: i * 1.7,
    }));
    this.riftsTotalStage = this.isVoid && mode === "story" && isVoidRiftStage(level.id) ? VOID_RIFTS_PER_STAGE : 0;
    this.riftsCollectedBefore = this.riftsTotalStage ? stageVoidRifts(save, level.id).filter(Boolean).length : 0;
    this.riftsTakenThisRun = 0;
    this.riftEntities = this.riftsTotalStage ? this.buildRiftEntities() : [];
    const grandGemPosition = arcade ? null : level.boss?.grandGem;
    this.grandGem = grandGemPosition
      ? { x: grandGemPosition[0] * TILE + 8, y: grandGemPosition[1] * TILE + 8, visible: false, taken: false }
      : null;

this.coinEntities = (level.coins || []).map(([x, y], i) => ({
      x: x * TILE + 8,
      y: y * TILE + 8,
      i,
      taken: false,
    }));
    this.coinsTotal = this.coinEntities.length;
    this.coinsTaken = 0;

    // Unified Resonance Gauge: fills on kills (10 per kill = 10 kills to fill)
    // Serves as both energy for abilities and Burst gauge
    this.resonanceGainPerKill = 10; // 10 kills to fill 100
    this.overdriveThreshold = 25; // 25% for Overdrive
    this.overdriveCost = 25; // 25% cost to activate Overdrive
    this.overdriveDuration = 5.0 * (this.isVoid ? VOID_MODE.abilityDurationMult : 1); // 5 seconds (shorter in Void Mode)
    this.overdriveActive = false;
    this.overdriveTimer = 0;
    this.overdriveBuff = null; // Active buff type
    this.burstActive = false;
    this.burstWeaponCombo = null; // [primary, secondary] when burst activated

    this.ammoEntities = (level.ammo || []).map(([x, y], i) => ({
      x: x * TILE + 8,
      y: y * TILE + 8,
      i,
      taken: false,
    }));
    this.fruitEntities = (level.fruits || []).map(([x, y], i) => ({
      x: x * TILE + 8,
      y: y * TILE + 8,
      i,
      taken: false,
      powerup: randomFruitPowerup(),
    }));

    // Void Mode: exactly ONE life. killPlayer() then ends the run via
    // onOutOfLives on the first death; checkpoints never respawn the player.
    this.lives = this.isVoid
      ? VOID_MODE.lives
      : arcade
      ? Math.max(1, Math.min(3, Number(arcadeState?.lives) || 3))
      : this.challenge ? Math.max(1, Math.min(3, Number(this.challenge.lives) || 2)) : START_LIVES;
    this.deaths = 0;
    this.hitstop = 0;

    // Void Mode ignores saved checkpoints entirely (one life, run restarts at stage start).
    this.checkpointIndex = !this.isVoid && !arcade && !this.challenge && save.checkpoint?.stage === level.id ? save.checkpoint.index || 0 : 0;
    this.checkpoints = level.checkpoints.map(([x, y], i) => ({
      x: x * TILE,
      y: y * TILE,
      index: i + 1,
      active: this.checkpointIndex === i + 1,
      anim: 0,
    }));

    this.spikes = (level.spikes || []).map(([sx, sy, sw]) => {
      const baseY = (sy + 1) * TILE;
      return { x: sx * TILE, baseY, y: baseY - 10, w: sw * TILE, h: 10, tiles: sw };
    });
    this.saws = (level.saws || []).map((saw) => ({ cx: saw.x * TILE, cy: saw.y * TILE, r: saw.r }));
    this.traps = (level.trapSpikes || []).map((trap) => ({
      x: trap.x * TILE,
      baseY: (trap.y + 1) * TILE,
      y: (trap.y + 1) * TILE - 10,
      w: trap.w * TILE,
      h: 10,
      tiles: trap.w,
      period: trap.period,
      onFrac: trap.onFrac,
      phase: trap.phase,
      active: true,
      anim: 1,
    }));

    this.movers = (level.movers || []).map((mover) => ({
      baseX: mover.x * TILE,
      baseY: mover.y * TILE,
      x: mover.x * TILE,
      y: mover.y * TILE,
      w: (mover.w || 3) * TILE,
      h: 8,
      axis: mover.axis,
      range: mover.range * TILE,
      speed: mover.speed,
      phase: mover.phase || 0,
      dx: 0,
      dy: 0,
    }));
    this.rideIndex = null;

    // --- environmental interactions (optional level data) ---
    // Breakable crates shatter when shot and drop a pickup; bounce pads launch
    // the player upward. Levels that define neither simply get empty lists.
    this.breakables = (level.breakables || []).map(([bx, by]) => ({
      x: bx * TILE,
      y: by * TILE,
      w: TILE,
      h: TILE,
      hp: ENVIRONMENT.crateHp,
      taken: false,
    }));
    this.bouncePads = (level.bouncePads || []).map(([px, py]) => ({
      x: px * TILE,
      y: py * TILE,
      w: TILE,
      h: 8,
      cd: 0,
    }));

    this.enemies = (level.enemies || []).map(
      (enemy) => {
        const e = new Enemy(enemy.x, enemy.y, enemy.minX, enemy.maxX, enemy.variant);
        // Apply affixes if present
        if (enemy.affixes && enemy.affixes.length > 0) {
          e.applyAffixes(enemy.affixes);
        }
        // Apply summonMax override
        if (enemy.summonMax !== undefined) {
          e.maxSummons = enemy.summonMax;
        }
        return this.applyDifficultyToEnemy(e);
      }
    );
    if (this.challenge) this.enemies.forEach((enemy) => {
      const pressure = Math.max(0.75, Number(this.challenge.enemy) || 1);
      enemy.speed *= 1 + (pressure - 1) * 0.45;
      enemy.hp = Math.max(1, Math.ceil(enemy.hp * pressure));
      enemy.maxHp = enemy.hp;
      enemy.shieldHp = Math.ceil((Number(enemy.shieldHp) || 0) * pressure);
      enemy.maxShieldHp = enemy.shieldHp;
        enemy.challengeDamageMultiplier = pressure;
    });
    if (this.isVoid && VOID_MODE.extraEnemyChance > 0) {
      const extras = [];
      [...this.enemies].forEach((enemy, index) => {
        if (Math.random() >= VOID_MODE.extraEnemyChance) return;
        const minTile = Math.round(enemy.minX / TILE) + 1;
        const maxTile = Math.round(enemy.maxX / TILE) - 2;
        if (maxTile <= minTile) return;
        const tx = Math.max(minTile, Math.min(maxTile, Math.floor(enemy.x / TILE) + (index % 2 === 0 ? 2 : -2)));
        const groundRow = Math.round((enemy.y + enemy.h) / TILE);
        extras.push(this.applyDifficultyToEnemy(new Enemy(tx, groundRow, minTile, maxTile + 1, enemy.variant)));
      });
      this.enemies.push(...extras);
    }
    // Handle boss from level data
    // Campaign boss stages have full position data (x, y, minX, maxX, arenaMinX, arenaMaxX, cameraX)
    // Challenge boss rushes only have { id, phase } — use createBossFromLevel for those.
    if (level.boss) {
      if (typeof level.boss.x === "number" && typeof level.boss.y === "number") {
        this.boss = this.createBoss();
      } else {
        this.boss = this.createBossFromLevel(level.boss);
      }
      this.bossWorld = this.world;
    } else {
      this.boss = null;
    }
    this.bossTriggered = false;
    this._wasInBossDropZone = false;
    this.bossShieldAdds = [];
    this.phaseAlertTimer = 0;
    this.bossPlatforms = [];
    this.bossFruitSpawnTimer = 12;
    this.bossAmmoSpawnTimer = 18;
    this.doorProgress = 0;
    this.cutsceneTimer = 0;
    this.controlLocked = false;

    this.exitActive = !level.boss;
    this.finished = false;
    this.tutorials = (level.tutorials || []).map((t) => ({ ...t, done: false }));

    this.bullets = [];
    this.blades = [];
    this.explosions = [];
    this.enemyBullets = [];
    this.shockwaves = [];
    this.afterimages = [];
    // Void weapons: lingering rift fields, delayed secondary explosions,
    // Devourer beam ramp stacks (per enemy/boss), Pulse SMG sustained-fire heat.
    this.energyFields = [];
    this.delayedExplosions = [];
    this.beamRamp = new Map();
    this.pulseHeat = 0;
    this.pulseHeatT = 0;

    this.effects = createEffects();
    this.camera = { x: 0, y: 0, locked: false, target: 0 };
    this.debugOverlay = DEBUG_HITBOXES ? createHitboxOverlay() : null;
    this.camera.x = clamp(this.player.centerX - VIEW_W / 2, 0, level.width * TILE - VIEW_W);

    this.input = new Input(this.settings.controls);
    this.time = 0;
    this.hudTimer = 0;
    this.narrativeOpen = false;
    this.userPaused = false;
    this.respawning = false;
    this.respawnTimer = 0;
    this.last = 0;
    this.acc = 0;
    this.raf = 0;
    this.running = false;

    // --- VFX & Audio ---
    this.quality = QUALITY_PRESETS[this.settings.quality] || QUALITY_PRESETS.medium;
    this.vfxPool = { sparks: [], trails: [], bursts: [], glints: [], vignettes: [], rings: [] };
    this.audioInitialized = false;
    this.musicPlaying = false;
    this.bossMusicActive = false;

    // Performance: FPS cap
    this.targetFPS = this.settings.targetFPS || 0; // 0 = uncapped
    perfMonitor.setTargetFPS(this.targetFPS);

    // Performance: Spatial hash for collision broadphase
    this.collisionGrid = collisionGrid;

    // Performance: Entity cap
    this.entityCap = entityCap;
    this.entityCap.reset();

    this.tick = this.tick.bind(this);
  }

  getSpawnPoint() {
    // Void Mode: checkpoints never provide a respawn/spawn point.
    if (!this.isVoid && this.checkpointIndex > 0) {
      const cp = this.checkpoints[this.checkpointIndex - 1];
      if (cp) return [cp.x / TILE, cp.y / TILE];
    }
    // Boss arena respawn (campaign boss)
    if (this.level.boss && this.bossTriggered && !this.bossDefeated && this.level.boss.arenaMinX !== undefined) {
      return [this.level.boss.arenaMinX + 1, this.level.boss.y];
    }
    // Challenge boss rush - spawn at level spawn
    if (this.challenge?.boss && this.bossTriggered && !this.bossDefeated) {
      return this.level.spawn;
    }
    return this.level.spawn;
  }

  abilityMult() {
    return this.isVoid ? VOID_MODE.abilityDamageMult : 1;
  }

  /** Central player-damage entry point: applies challenge + difficulty
   *  incoming multipliers once and tracks total damage taken for Void ranking. */
  hurtPlayer(amount, fromX) {
    if (!this.player) return false;
    const before = this.player.health;
    const dealt = this.player.hurt(Math.max(0, amount || 0) * (this.incomingDamageMult || 1), fromX);
    if (dealt) this.damageTaken += Math.max(0, before - this.player.health);
    return dealt;
  }

  /** Apply difficulty scaling to an enemy exactly once, at spawn. Replaces the
   *  old per-frame application that compounded speed/telegraph every tick. */
  applyDifficultyToEnemy(enemy) {
    if (!enemy || enemy._difficultyApplied) return enemy;
    enemy._difficultyApplied = true;
    const d = this.diff;
    const hpMult = d.enemyHealthMult || 1;
    enemy.difficultyMult = hpMult;
    if (hpMult !== 1) {
      enemy.maxHp = Math.max(1, Math.round(enemy.maxHp * hpMult));
      enemy.hp = enemy.maxHp;
      if (enemy.shieldHp > 0) {
        enemy.shieldHp = Math.round(enemy.shieldHp * hpMult);
        enemy.maxShieldHp = enemy.shieldHp;
      }
    }
    enemy.speed *= d.enemySpeedMult || 1;
    if (enemy.telegraphMs > 0 && d.telegraphMult) {
      enemy.telegraphMs = Math.max(150, Math.round(enemy.telegraphMs * d.telegraphMult));
    }
    enemy.contactDamage = Math.round((enemy.contactDamage || 0) * (d.enemyDamageMult || 1));
    enemy.damageMult = (enemy.damageMult || 1) * (d.enemyDamageMult || 1);
    enemy.healMult = (enemy.healMult || 1) * (d.enemyDamageMult || 1);
    return enemy;
  }

  /** Apply boss difficulty scaling exactly once, at creation. */
  applyDifficultyToBoss(boss) {
    if (!boss || boss._difficultyApplied) return boss;
    boss._difficultyApplied = true;
    const hpMult = this.diff.bossHpMult || 1;
    if (hpMult !== 1) {
      boss.maxHp = Math.round(boss.maxHp * hpMult);
      boss.phaseOneMaxHp = Math.round(boss.phaseOneMaxHp * hpMult);
      boss.hp = boss.maxHp;
    }
    if (boss.telegraphMs > 0 && this.diff.telegraphMult) {
      boss.telegraphMs = Math.max(200, Math.round(boss.telegraphMs * this.diff.telegraphMult));
    }
    boss.damageMult = this.diff.bossDamageMult || 1;
    boss.tempoMult = this.diff.bossTempoMult || 1;
    return boss;
  }

  /** Place this stage's 3 Rifts along the route: on the main path, then higher
   *  exploration spots reachable with a skilled jump. Already-collected Rifts
   *  are omitted so replays never duplicate them. */
  buildRiftEntities() {
    const taken = stageVoidRifts(this.save, this.level.id);
    const platforms = (this.level.platforms || []).filter((p) => Array.isArray(p) && (p[2] || 1) >= 2);
    const fractions = [0.22, 0.52, 0.82];
    const lifts = [1, 3, 2];
    const placed = [];
    const entities = [];
    for (let i = 0; i < VOID_RIFTS_PER_STAGE; i += 1) {
      if (taken[i]) continue;
      const target = Math.floor(this.level.width * fractions[i]);
      let surface = null;
      let best = Infinity;
      platforms.forEach((p) => {
        const center = p[0] + (p[2] || 1) / 2;
        const dist = Math.abs(center - target);
        if (dist < best) { best = dist; surface = p; }
      });
      let tx = surface ? clamp(Math.floor(surface[0] + (surface[2] || 1) / 2), 3, this.level.width - 3) : target;
      let ty = surface ? Math.max(2, surface[1] - lifts[i]) : 10;
      let guard = 0;
      while (placed.some(([px, py]) => Math.abs(px - tx) < 4 && Math.abs(py - ty) < 3) && guard < 6) {
        tx += 4;
        guard += 1;
      }
      placed.push([tx, ty]);
      entities.push({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, i, taken: false, bob: i * 2.1 });
    }
    return entities;
  }

  createBoss() {
    return this.applyDifficultyToBoss(new Boss(this.level.boss.x, this.level.boss.y, {
      minX: this.level.boss.minX ?? this.level.door?.x ?? 0,
      maxX: this.level.boss.maxX ?? this.level.width,
      ultimate: Boolean(this.level.boss.ultimate),
    }));
  }

  /** Create boss from level data (used for challenge boss rushes). */
  createBossFromLevel(bossData) {
    // Default arena covers the level width
    const arena = {
      minX: 0,
      maxX: this.level.width,
      ultimate: bossData.ultimate || false,
    };
    // Boss spawns at center of level horizontally, on ground
    const tx = Math.floor(this.level.width / 2);
    const groundRow = 15; // Standard ground row
    const boss = this.applyDifficultyToBoss(new Boss(tx, groundRow, arena));
    
    // Configure boss for specific phase
    if (bossData.phase) {
      if (bossData.phase >= 2) {
        boss.phaseTwo = true;
        boss.defense = 0.18;
        boss.maxHp = Math.round(boss.phaseOneMaxHp * (boss.ultimate ? 1.6 : 2.25));
        boss.exoshield = false;
        boss.shieldCooldown = 5.2;
      }
      if (bossData.phase >= 3) {
        boss.phaseThree = true;
        boss.defense = 0.08;
        boss.maxHp = Math.round(boss.phaseOneMaxHp * 1.2);
      }
      // Reset HP to max for the configured phase
      boss.hp = boss.maxHp;
      boss.history = [];
    }
    
    return boss;
  }

  updateBossPickups(dt) {
    if (this.arcade || !this.bossTriggered || this.bossDefeated || !this.boss?.active) return;

    const activeFruit = this.fruitEntities.some((fruit) => fruit.bossArena && !fruit.taken);
    this.bossFruitSpawnTimer -= dt;
    if (this.bossFruitSpawnTimer <= 0) {
      if (!activeFruit) {
        const tx = this.randomBossArenaTile();
        this.fruitEntities.push({
          x: tx * TILE + TILE / 2,
          y: this.boss.groundY - TILE / 2,
          i: this.fruitEntities.length,
          taken: false,
          powerup: randomFruitPowerup(),
          bossArena: true,
        });
      }
      this.bossFruitSpawnTimer = 12;
    }

    const activeAmmo = this.ammoEntities.some((crate) => crate.bossArena && !crate.taken);
    this.bossAmmoSpawnTimer -= dt;
    if (this.bossAmmoSpawnTimer <= 0) {
      if (!activeAmmo) {
        const tx = this.randomBossArenaTile();
        this.ammoEntities.push({
          x: tx * TILE + TILE / 2,
          y: this.boss.groundY - TILE / 2,
          i: this.ammoEntities.length,
          taken: false,
          bossArena: true,
        });
      }
      this.bossAmmoSpawnTimer = 18;
    }
  }

  randomBossArenaTile() {
    const minX = this.level.boss.arenaMinX + 1;
    const maxX = this.level.boss.arenaMaxX - 2;
    return minX + Math.floor(Math.random() * (maxX - minX + 1));
  }

  start() {
    if (this.running) return;
    clearVFX();
    this.running = true;
    this.input.attach();
    this.last = performance.now();
    this.acc = 0;
    this.pushHud(true);
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.input.detach();
  }

  pause(value) {
    this.userPaused = value;
  }

  closeNarrative() {
    this.narrativeOpen = false;
    this.hooks.onNarrative(null);
  }

  tick(ts) {
    if (!this.running) return;
    perfMonitor.beginFrame();
    let frame = Math.min(0.1, Math.max(0, (ts - this.last) / 1000));
    // FAST cheat: double game speed
    if (this.fastGame) frame *= 2;
    this.last = ts;
    this.acc += frame;
    let steps = 0;
    while (this.acc >= STEP && steps < 16) {
      this.update(STEP);
      this.acc -= STEP;
      steps += 1;
    }
    if (steps >= 16) this.acc = 0;
    this.draw();
    perfMonitor.endFrame();
    this.raf = requestAnimationFrame(this.tick);
  }

  update(dt) {
    this.time += dt;
    if (this.hudTimer > 0) this.hudTimer -= dt;
    if (this.ammoFlash > 0) this.ammoFlash -= dt;
    if (this.phaseAlertTimer > 0) this.phaseAlertTimer = Math.max(0, this.phaseAlertTimer - dt);

    // Poll gamepad input
    this.input.pollGamepad();

    // Clear collision grid for broadphase
    this.collisionGrid.clear();

    // Initialize audio on first update after user gesture
    if (!this.audioInitialized && isAudioReady()) {
      initAudio(this.settings?.sfxIntensity);
      this.audioInitialized = true;
      // Start ambient music based on world theme
      if (this.level.worldTheme && !this.challenge && !this.arcade) {
        playAdaptiveMusic(this.level.worldTheme, 0);
        this.musicPlaying = true;
      }
    }
    updateAudio(dt);

    // Update VFX
    try { updateVFX(dt); } catch (e) { console.error("[VFX] updateVFX error:", e); }

    // Low-health persistent vignette
    if (this.player && this.player.health > 0 && this.player.health <= this.player.maxHealth * 0.25) {
      createVignette(0.3 + 0.2 * Math.sin(this.time * 8), "#ff3d8b", 0.1);
    }

    if (this.narrativeOpen) {
      if (this.input.wasPressed("enter") || this.input.wasPressed("jump")) {
        sfx("select");
        this.closeNarrative();
      }
      updateEffects(this.effects, 0);
      this.input.endFrame();
      return;
    }
    if (this.userPaused || this.finished) {
      this.input.endFrame();
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.input.endFrame();
      return;
    }

    updateEffects(this.effects, dt);
    this.afterimages = this.afterimages.filter((ghost) => {
      ghost.life -= dt;
      ghost.age += dt;
      return ghost.life > 0;
    });
    if (this.effects.afterimage) {
      const ghost = this.effects.afterimage;
      this.effects.afterimage = null;
      this.afterimages.push({ ...ghost, age: 0 });
    }

    if (this.respawning) {
      this.respawnTimer -= dt;
      this.updateProjectiles(dt);
      if (this.respawnTimer <= 0) {
        this.respawning = false;
        this.reloadsUsed = 0;
        const [tx, ty] = this.getSpawnPoint();
        const respawnX = tx * TILE - this.player.w / 2;
        const respawnY = ty * TILE - this.player.h;
        this.player.respawn(tx, ty, true);
        playSFX("levelComplete");
        createBurst(respawnX + this.player.w / 2, respawnY + this.player.h, "#4be3ff", 24, 150, 0.6, true);
        createShockRing(respawnX + this.player.w / 2, respawnY + this.player.h, "#4be3ff", 80, 0.5);
        this.enemyBullets = [];
        this.shockwaves = [];
        this.rideIndex = null;
        this.camera.locked = this.level.boss ? this.bossTriggered && !this.bossDefeated : false;
        this.snapCamera();
        this.pushHud(true);
      }
      this.input.endFrame();
      return;
    }

    this.updateMovers(dt);
    this.updateTraps(dt);

    if (this.cutsceneTimer > 0) {
      this.cutsceneTimer -= dt;
      this.player.vx = 0;
      if (this.cutsceneTimer <= 0) {
        this.controlLocked = false;
        if (this.boss) this.boss.activate();
      }
    } else if (!this.controlLocked) {
      this.player.update(dt, this.input, this.world, this);
      this.applyBounds();
    }

    if (this.player.dead) this.killPlayer();
    if (this.respawning || this.finished) {
      this.input.endFrame();
      return;
    }

    this.updateCombat(dt);
    this.updateEnemies(dt);
    this.updateTriggers(dt);
    this.updateBoss(dt);
    // Check for Resonance Burst gauge activation (disabled in Void Mode)
    if (this.player.burstActivated) {
      this.player.burstActivated = false;
      if (!this.isVoid) this.handleResonanceBurst();
    }
    // Check for Resonance Overdrive activation (disabled in Void Mode)
    if (this.player.overdriveActivated) {
      this.player.overdriveActivated = false;
      if (!this.isVoid) this.activateOverdrive();
    }
    // Update Overdrive timer
    if (this.overdriveActive) {
      this.overdriveTimer -= dt;
      if (this.overdriveTimer <= 0) {
        this.deactivateOverdrive();
      }
    }
    this.handleDashStrike();
    this.updateProjectiles(dt);
    this.updateCamera(dt);
    this.rideIndex = this.findRide();
    this.pushHud();
    this.input.endFrame();
  }

  updateMovers(dt) {
    this.world.clearDynamics();
    this.movers.forEach((mover) => {
      const prevX = mover.x;
      const prevY = mover.y;
      if (mover.bossHazard) {
        const offset = Math.sin(this.time * mover.speed + mover.phase) * mover.range;
        if (mover.axis === "x") mover.x = mover.baseX + offset;
        else mover.y = mover.baseY + offset;
        mover.spikeTimer -= dt;
        if (mover.spikeTimer <= 0) {
          mover.spikeActive = !mover.spikeActive;
          mover.spikeTimer = mover.spikeActive ? 1.1 : 1.8;
        }
      } else {
        const cycle = Math.max(1, mover.range * 2);
        const travel = (this.time * mover.speed + mover.phase * mover.range) % cycle;
        const forward = travel <= mover.range ? travel : cycle - travel;
        if (mover.axis === "x") mover.x = mover.baseX + forward;
        else mover.y = mover.baseY + forward;
      }
      mover.dx = mover.x - prevX;
      mover.dy = mover.y - prevY;
      this.world.addDynamic({ x: mover.x, y: mover.y, w: mover.w, h: mover.h });
    });

    if (this.rideIndex !== null && this.movers[this.rideIndex]) {
      const mover = this.movers[this.rideIndex];
      this.player.x += mover.dx;
      this.player.y += mover.dy;
    }
  }

  findRide() {
    const player = this.player;
    for (let i = 0; i < this.movers.length; i += 1) {
      const mover = this.movers[i];
      if (player.x + player.w > mover.x + 2 && player.x < mover.x + mover.w - 2) {
        const feet = player.y + player.h;
        if (feet >= mover.y - 3 && feet <= mover.y + 6 && player.vy >= 0) return i;
      }
    }
    return null;
  }

  updateTraps(dt) {
    this.traps.forEach((trap) => {
      const phase = (this.time + trap.phase) % trap.period;
      trap.active = phase < trap.period * trap.onFrac;
      trap.anim = clamp(trap.anim + (trap.active ? dt * 6 : -dt * 6), 0, 1);
    });
  }

  updateCombat(dt) {
    if (this.player.fireCd > 0) this.player.fireCd -= dt;
    // Pulse SMG heat decays once sustained fire stops.
    if (this.pulseHeatT > 0) {
      this.pulseHeatT -= dt;
      if (this.pulseHeatT <= 0) this.pulseHeat = 0;
    }
    if (this.input.wasPressed("reload") && !this.controlLocked && !this.challenge?.disableReload) this.useReload();
    if (this.input.wasPressed("swap") && !this.challenge?.disableSwap) {
      this.slot = this.slot === 0 ? 1 : 0;
      sfx("move");
      this.pushHud(true);
    }

    const fireHeld = this.input.isDown("fire");
    const firePressed = this.input.wasPressed("fire");
    const fireReleased = this.input.wasReleased("fire");

    // Charge mechanic: hold fire to charge, release to fire charged shot.
    // Devourer never charges: holding fire streams its beam instead.
    if (fireHeld && this.player.fireCd <= 0 && !this.controlLocked && this.weapons[this.slot] !== "devourer") {
      // Start or continue charging
      if (!this.player.isCharging) {
        this.player.isCharging = true;
        this.player.charge = 0;
      }
      this.player.charge = Math.min(this.player.maxCharge, this.player.charge + this.player.chargeRate * dt);
    }

    // Fire logic: release fire to shoot, or tap fire for quick shot.
    // Devourer: while fire is held, stream beam ticks at its fire rate.
    const devourerHeld = this.weapons[this.slot] === "devourer" && fireHeld && this.player.fireCd <= 0 && !this.controlLocked;
    const shouldFire = devourerHeld || (fireReleased && this.player.isCharging) || (firePressed && !this.player.isCharging && this.player.fireCd <= 0);
    const isChargedShot = fireReleased && this.player.isCharging && this.player.charge >= this.player.maxCharge * 0.95; // 95% = fully charged

    if (shouldFire && this.player.fireCd <= 0 && !this.controlLocked) {
      const type = this.weapons[this.slot];
      const def = WEAPONS[type] || WEAPONS.buster;
      const belt = def.maxAmmo ? this.ammo[type] || 0 : Infinity;

      if (belt <= 0) {
        // dry click: no shot, no cooldown lock, just a quiet warning
        if (this.ammoFlash <= 0) {
          sfx("back");
          this.ammoFlash = 0.4;
          this.pushHud(true);
        }
      } else if (def.energyCost && this.player.energy < def.energyCost) {
        // not enough Resonance energy: same dry feedback as an empty belt
        if (this.ammoFlash <= 0) {
          sfx("back");
          this.ammoFlash = 0.4;
          this.pushHud(true);
        }
      } else {
        // pay the energy cost (if any) now that the shot is definitely firing
        if (def.energyCost) this.player.spendEnergy(def.energyCost);
        // Combo and air-finisher both scale the damage of this shot.
        let comboMult = this.player.comboDamageMult;
        if (this.player.airComboArmed && !this.player.onGround) {
          comboMult *= AIR_COMBO.finisherMult; // armed air finisher
          this.player.airComboArmed = false; // consume the finisher
          this.player.airCombo = 0; // reset the air chain
          this.player.addEnergy(AIR_COMBO.finisherEnergy); // finisher refunds energy
        }
        const shot = fireWeapon(type, this.player, {
          overdrive: Number(this.abilities.overdrive) || 0,
          mult: this.damageMult * (this.player.damageBoost || 1) * (WEAPONS[type]?.passiveDamage || 1) * comboMult * (this.player.armorDmgMult || 1) * (type === "pulsesmg" ? 1 + this.pulseHeat * 0.06 : 1),
          charged: isChargedShot,
        });
        if (type === "pulsesmg") {
          this.pulseHeat = Math.min(12, this.pulseHeat + 1);
          this.pulseHeatT = 0.9;
        }
        if (shot.kind === "blade") this.blades.push(shot);
        else {
          // Multi-projectile Void weapons carry a `shots` group (pellets/blades/dual bolts).
          const allShots = shot.shots?.length ? [shot, ...shot.shots] : [shot];
          for (const s of allShots) {
            if (!this.entityCap.canSpawnBullet()) break;
            delete s.shots;
            this.entityCap.registerBullet();
            this.bullets.push(s);
          }
        }
        if (def.maxAmmo && !this.infiniteAmmo) this.ammo[type] = Math.max(0, belt - 1);

        // Apply charge shot cooldown multiplier
        const chargeCdMult = isChargedShot ? CHARGE.cooldownMult : 1;
        this.player.fireCd = COOLDOWN[type] * this.cooldownMult * (this.player.fireBoost || 1) * chargeCdMult / (this.player.charFireRateMult || 1);
        this.player.fireAnim = 0.16;
        playSFX("fire", type);
        createBurst(shot.originX || shot.x, shot.originY || shot.y, def.category === "melee" ? "#fff6c9" : shot.color, def.category === "melee" ? 10 : 6, 180, 0.2, false);
        if (def.category === "melee") {
          createSlashTrail(this.player.centerX + this.player.facing * 16, this.player.centerY, this.player.facing > 0 ? 0 : Math.PI, def.color, 35, 0.12);
        }
        spark(this.effects, shot.originX || shot.x, (shot.originY || shot.y) + 3, this.player.facing, {
          color: def.category === "melee" ? "#fff6c9" : shot.color,
          count: def.category === "melee" ? 10 : 5,
          speed: def.category === "melee" ? 220 : 160,
        });
        if (def.category === "melee") {
          ring(this.effects, this.player.centerX + this.player.facing * 16, this.player.centerY, 22, "#fff6c9", 0.18);
          shake(this.effects, 2);
          this.hitstop = Math.max(this.hitstop, 0.035);
        }
        this.pushHud(true);

        // Reset charge after firing
        if (this.player.isCharging) {
          this.player.isCharging = false;
          this.player.charge = 0;
        }
      }
    }

    // If fire is released without charging (quick tap), reset charge state
    if (fireReleased && !this.player.isCharging) {
      this.player.charge = 0;
    }

    // Void mode toggle (V key)
    const voidPressed = this.input.wasPressed("void");
    if (voidPressed && !this.controlLocked) {
      if (!(this.save.voidGaugeUnlocked || this.save.voidEmblem)) {
        if (this.player.voidActive) this.player.voidActive = false;
        playSFX("back");
        this.pushHud(true);
      } else if (this.player.voidCooldown <= 0) {
        this.player.voidActive = !this.player.voidActive;
        this.player.voidCooldown = 0.5; // brief cooldown on manual toggle to prevent spam
        if (this.player.voidActive) {
          playSFX("dash"); // activation sound
        } else {
          playSFX("back"); // deactivation sound
        }
        this.pushHud(true);
      }
    }

    // Void mode effects: stat boosts and HP drain
    if (this.player.voidActive) {
      // Apply stat boosts
      this.player.speedBoost = VOID.moveSpeedMult;
      this.player.fireBoost = VOID.fireRateMult;
      this.player.damageBoost = VOID.damageMult;
      // Dash cooldown handled in dash logic via dashCooldownMult
      
      // HP drain
      const hpDrain = VOID.hpDrainPerSec * dt;
      this.player.health = Math.max(0, this.player.health - hpDrain);
      
      // Safety floor: auto-disable at 10% HP
      const safetyFloor = this.player.maxHealth * VOID.safetyFloorPct;
      if (this.player.health <= safetyFloor) {
        this.player.voidActive = false;
        this.player.voidCooldown = 1.0; // 1 second cooldown before can reactivate
        playSFX("hurt"); // warning sound
        this.pushHud(true);
      }
      
      // Visual feedback: create trailing particles
      if (Math.random() < 0.3) {
        createBurst(
          this.player.centerX,
          this.player.centerY,
          VOID.particleColor,
          4,
          60,
          0.15,
          false
        );
      }
    } else {
      // Reset stat boosts when void is off
      this.player.speedBoost = 1;
      this.player.fireBoost = 1;
      this.player.damageBoost = 1;
    }

    // Void cooldown countdown
    if (this.player.voidCooldown > 0) {
      this.player.voidCooldown -= dt;
    }
  }

  reloadAmmoType() {
    const active = this.weapons[this.slot];
    if (WEAPONS[active]?.maxAmmo && (this.ammo[active] || 0) > 0) return active;
    return [...new Set(this.weapons)].find((id) => WEAPONS[id]?.maxAmmo && (this.ammo[id] || 0) > 0) || null;
  }

  ammoMax(id) {
    if (this.infiniteAmmo) return Infinity;
    return Math.max(1, Math.round((WEAPONS[id]?.maxAmmo || 0) * (this.dual ? DUAL.ammo : 1) * (this.challenge?.ammo || 1)));
  }

  reloadReady() {
    if (this.arcade || this.challenge?.disableReload || this.infiniteAmmo) return false;
    if (this.reloadsUsed >= this.reloadLimit()) return false;
    if (this.abilities.magnet) {
      return this.player.health < this.maxHealth && Boolean(this.reloadAmmoType());
    }
    return (
      this.player.health < this.maxHealth ||
      Object.keys(this.ammo).some((id) => this.ammo[id] < this.ammoMax(id))
    );
  }

  reloadLimit() {
    let limit = this.bossTriggered && !this.bossDefeated ? 2 : 1;
    // quickReload: increase reload limit
    const quickReloadRank = this.player.abilityRank("quickReload");
    if (quickReloadRank >= 1) {
      limit += quickReloadRank >= 2 ? 2 : 1; // +1 at rank 1, +2 at rank 2
    }
    return limit;
  }

  useReload() {
    if (this.arcade || this.challenge?.disableReload) return false;
    if (!this.reloadReady()) return false;
    if (this.abilities.magnet) {
      const ammoType = this.reloadAmmoType();
      const currentAmmo = this.ammo[ammoType];
      const cost = Math.max(1, Math.ceil(currentAmmo * 0.25));
      this.ammo[ammoType] = Math.max(0, currentAmmo - cost);
      this.player.heal(this.maxHealth * 0.25);
    } else {
      Object.keys(this.ammo).forEach((id) => {
        this.ammo[id] = this.ammoMax(id);
      });
      this.player.heal(this.maxHealth);
    }
    this.reloadsUsed += 1;
    sfx("checkpoint");
    burst(this.effects, this.player.centerX, this.player.centerY, { count: 16, color: "#7af6c8", speed: 130, life: 0.45 });
    ring(this.effects, this.player.centerX, this.player.centerY, 26, "#7af6c8", 0.35);
    this.pushHud(true);
    return true;
  }

  /** Enemy kills top the current belt back up so long stages stay playable. */
  refundAmmo(amount, type = this.weapons[this.slot]) {
    if (this.arcade) return;
    const def = WEAPONS[type];
    if (!def?.maxAmmo) return;
    const max = this.ammoMax(type);
    this.ammo[type] = Math.min(max, (this.ammo[type] || 0) + amount);
    this.pushHud(true);
  }

  updateEnemies(dt) {
    // Long stages hold well over a hundred bots: only the ones near the player
    // (and anything mid-death) need physics, which keeps phones at full speed.
    const reach = VIEW_W * 1.2;
    
    // Challenge modifiers from level data
    const challengeMods = this.level?.challengeModifiers || {};
    const telegraphOnly = challengeMods.telegraphOnly || false;
    const upperPathEnemyMult = challengeMods.upperPathEnemyMult || 1;
    const supportPriority = challengeMods.supportPriority || false;
    const explosiveSpeedMult = challengeMods.explosiveSpeedMult || 1;
    const summonerMaxSummons = challengeMods.summonerMaxSummons;
    
    // Count active attackers near player for simultaneous cap
    let activeAttackers = 0;
    this.enemies.forEach((enemy) => {
      if (!enemy.dying && Math.abs(enemy.x - this.player.centerX) <= reach && enemy.hitStun <= 0) {
        activeAttackers++;
      }
    });
    
    // Simultaneous attacker cap: limit how many enemies can actively pursue/attack at once
    const MAX_SIMULTANEOUS_ATTACKERS = 4;
    let attackersUsed = 0;
    
    this.enemies.forEach((enemy) => {
      if (!enemy.dying && Math.abs(enemy.x - this.player.centerX) > reach) return;
      
      // Difficulty is applied once at spawn (applyDifficultyToEnemy); never per-frame.

      // Apply challenge modifiers (finite, once-only modifiers)
      if (telegraphOnly && enemy.variant !== "rusher" && enemy.variant !== "tank" && enemy.variant !== "flyer") {
        // Disable contact damage for ranged/support/explosive/summoner
        // They will only attack via telegraph (projectiles, heal, explode, summon)
        enemy.contactDamage = 0;
        enemy.contactMult = 0;
      }
      
      // Upper path enemy multiplier - enemies on higher platforms get speed/damage boost
      if (upperPathEnemyMult > 1 && enemy.y < this.player.y - TILE * 3) {
        enemy.speed *= upperPathEnemyMult;
        enemy.challengeDamageMultiplier = (enemy.challengeDamageMultiplier || 1) * upperPathEnemyMult;
      }
      
      // Support priority - support enemies get more HP (once only)
      if (supportPriority && enemy.variant === "support" && !enemy._supportBoostApplied) {
        enemy._supportBoostApplied = true;
        enemy.hp = Math.ceil(enemy.hp * 1.5);
        enemy.maxHp = enemy.hp;
      }

      // Explosive speed multiplier (once only)
      if (explosiveSpeedMult > 1 && enemy.variant === "explosive" && !enemy._explosiveBoostApplied) {
        enemy._explosiveBoostApplied = true;
        enemy.speed *= explosiveSpeedMult;
      }

      // SLOW cheat: halve enemy speed (once only, cheat flags are fixed per run)
      if (this.slowEnemies && !enemy._slowApplied) {
        enemy._slowApplied = true;
        enemy.speed *= 0.5;
      }
      
      // Summoner max summons override
      if (summonerMaxSummons !== undefined && enemy.variant === "summoner") {
        enemy.maxSummons = summonerMaxSummons;
      }
      
      // Check if this enemy can be an active attacker
      const canAttack = attackersUsed < MAX_SIMULTANEOUS_ATTACKERS && enemy.hitStun <= 0;
      if (canAttack) {
        attackersUsed++;
        enemy._activeAttacker = true;
      } else {
        enemy._activeAttacker = false;
        // Non-active attackers move slower or idle
        if (!enemy.flyer && enemy.onGround) {
          enemy.vx *= 0.3;
        }
      }
      
      const shot = enemy.update(dt, this.world, this.player, this);
      
      // Insert enemy into collision grid for broadphase
      this.collisionGrid.insert(enemy);
      
      // Telegraph visual indicators
      if (enemy.telegraphActive && enemy.telegraphTimer > 0) {
        const progress = 1 - (enemy.telegraphTimer / (enemy.telegraphMs / 1000));
        // Windup flash effect - more subtle
        const flashAlpha = 0.15 + Math.sin(Date.now() * 0.015) * 0.1;
        ring(this.effects, enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 
             8 + progress * 12, enemy.variantStyle?.accent || "#ff5a6e", flashAlpha);
        // Telegraph sound plays in enemy update (sfx calls)
      }
      
      if (shot) {
        // Handle special shot types
        if (shot.kind === "healPulse") {
          // Heal nearby enemies
          this.enemies.forEach((e) => {
            if (e.alive) {
              const dx = e.x + e.w / 2 - shot.x;
              const dy = e.y + e.h / 2 - shot.y;
              if (Math.hypot(dx, dy) <= shot.radius) {
                e.hp = Math.min(e.maxHp, e.hp + shot.healAmount);
                // Visual feedback
                ring(this.effects, e.x + e.w / 2, e.y + e.h / 2, 20, "#7af6c8", 0.3);
              }
            }
          });
          if (this.boss && this.boss.active) {
            const dx = this.boss.x + this.boss.w / 2 - shot.x;
            const dy = this.boss.y + this.boss.h / 2 - shot.y;
            if (Math.hypot(dx, dy) <= shot.radius) {
              this.boss.hp = Math.min(this.boss.maxHp, this.boss.hp + shot.healAmount);
              ring(this.effects, this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, 30, "#7af6c8", 0.3);
            }
          }
          burst(this.effects, shot.x, shot.y, { count: 12, color: shot.color, speed: 100, life: 0.5 });
          sfx("checkpoint");
        } else if (shot.kind === "summon") {
          // Spawn new enemy
          for (let i = 0; i < (shot.count || 1); i++) {
            if (!this.entityCap.canSpawnEnemy()) break;
            const spawnX = shot.x + (Math.random() - 0.5) * 60;
            const spawnY = shot.y - 40;
            const minX = Math.floor((spawnX - 100) / TILE);
            const maxX = Math.floor((spawnX + 100) / TILE);
            this.entityCap.registerEnemy();
            this.enemies.push(this.applyDifficultyToEnemy(new Enemy(
              Math.floor(spawnX / TILE),
              Math.floor(spawnY / TILE),
              minX,
              maxX,
              shot.variant || "rusher"
            )));
          }
          burst(this.effects, shot.x, shot.y, { count: 16, color: shot.color, speed: 150, life: 0.5 });
          ring(this.effects, shot.x, shot.y, 30, shot.color, 0.4);
          sfx("door");
        } else if (shot.kind === "explosion") {
          // Explosion handled in updateProjectiles
          if (this.entityCap.canSpawnEnemyBullet()) {
            this.entityCap.registerEnemyBullet();
            this.enemyBullets.push(shot);
          }
        } else {
          if (this.entityCap.canSpawnEnemyBullet()) {
            this.entityCap.registerEnemyBullet();
            this.enemyBullets.push(shot);
          }
        }
      }
    });
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.remove) {
        this.entityCap.unregisterEnemy();
        return false;
      }
      return true;
    });
  }

  updateBoss(dt) {
    if (!this.boss) return;
    if (this.bossTriggered && !this.bossDefeated) {
      this.doorProgress = Math.min(1, this.doorProgress + dt * 1.8);
    } else if (this.bossDefeated) {
      this.doorProgress = Math.max(0, this.doorProgress - dt * 1.6);
    }
    this.boss.update(dt * (this.diff.bossTempoMult || 1), this.player, this);

    // Void weapon boss effects: Hellfire burn-over-time, Deathstar mark fuse.
    if (this.boss.active && !this.bossDefeated) {
      if (this.boss.burnT > 0) {
        this.boss.burnT -= dt;
        const killed = this.boss.damage((this.boss.burnDps || 12) * dt, this);
        if (killed) this.onBossDefeated();
      }
      if (this.boss.deathMarkT > 0) {
        this.boss.deathMarkT -= dt;
        if (this.boss.deathMarkT <= 0) {
          const strike = this.boss.deathStrike || { damage: 100, radius: 62 };
          this.boss.deathMarkT = 0;
          this.boss.deathStrike = null;
          this.voidExplosionAt(this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, strike.radius, strike.damage, null, "#fbbf24");
        }
      }
    }
    
    // Boss telegraph visual indicators - precise hitbox indicators
    if (this.boss.telegraphActive && this.boss.telegraphTimer > 0) {
      const progress = 1 - (this.boss.telegraphTimer / (this.boss.telegraphMs / 1000));
      this.drawBossTelegraph(this.boss.telegraphAttack, progress, this.boss.telegraphTimer);
    }
    
    if (this.boss.exoshield && this.bossShieldAdds.every((enemy) => !enemy.alive)) {
      this.boss.breakExoshield();
      this.bossShieldAdds = [];
      ring(this.effects, this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, 58, "#4be3ff", 0.45);
      addFlash(this.effects, this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, 46, "#4be3ff");
      this.pushHud(true);
    }
    if (this.boss.state === "dead" && !this.bossDefeated) this.onBossDefeated();
  }
  
  /** Get telegraph color for boss attack type. */
  getAttackTelegraphColor(attack) {
    switch (attack) {
      case "dash": return "#ff3d8b";
      case "spread": return "#ffd166";
      case "leap": return "#4be3ff";
      case "teleport": return "#a78bfa";
      case "rain": return "#c4a2ff";
      case "sweep": return "#ff8a3d";
      case "void-sweep": return "#7c3aed";
      case "gravity-well": return "#0ea5e9";
      default: return "#ff5a6e";
    }
  }

  /** Draw precise telegraph for boss attacks showing actual hitbox areas. */
  drawBossTelegraph(attack, progress, timeRemaining) {
    const boss = this.boss;
    if (!boss) return;
    const cx = boss.x + boss.w / 2;
    const cy = boss.y + boss.h / 2;
    const color = this.getAttackTelegraphColor(attack);
    const flashAlpha = 0.35 + Math.sin(Date.now() * 0.02) * 0.15;
    const warnFlash = timeRemaining < 0.15 && Math.floor(Date.now() * 0.008) % 2 === 0; // Quick flash before hit
    const alpha = warnFlash ? 0.6 : flashAlpha;

    switch (attack) {
      case "dash": {
        // Horizontal line along boss's charge path
        const dashDir = boss.facing;
        const dashDist = boss.phase === 3 ? 520 : boss.phase === 2 ? 440 : 360;
        const endX = cx + dashDir * dashDist * 0.8;
        const y = boss.y + boss.h * 0.6;
        const h = boss.h * 0.4;
        // Danger zone rectangle
        const x1 = Math.min(cx, endX) - 20;
        const x2 = Math.max(cx, endX) + 20;
        this.effects.telegraphs.push({
          type: "telegraphRect",
          x: x1, y: y - h/2, w: x2 - x1, h: h,
          color, alpha, progress, timeRemaining
        });
        // Arrow indicator at boss position
        this.effects.telegraphs.push({
          type: "telegraphArrow",
          x: cx, y: y, dir: dashDir, color, alpha: alpha * 0.8
        });
        break;
      }
      case "spread": {
        // Cone in front of boss showing projectile spread
        const spreadAngle = Math.PI / 3; // 60 degrees
        const range = 400;
        this.effects.telegraphs.push({
          type: "telegraphCone",
          x: cx, y: cy, angle: boss.facing > 0 ? 0 : Math.PI,
          spread: spreadAngle, range, color, alpha, progress
        });
        break;
      }
      case "leap": {
        // Circle at predicted landing point
        const player = this.player;
        const landX = clamp(player.centerX, boss.minX + 80, boss.maxX - 80);
        const landY = boss.groundY - boss.h;
        const radius = 80;
        this.effects.telegraphs.push({
          type: "telegraphCircle",
          x: landX, y: landY, radius, color, alpha, progress, timeRemaining
        });
        // Falling indicator from boss
        this.effects.telegraphs.push({
          type: "telegraphLine",
          x1: cx, y1: cy, x2: landX, y2: landY,
          color, alpha: alpha * 0.4, dashed: true
        });
        break;
      }
      case "teleport": {
        // Show teleport destination + dash path
        const player = this.player;
        const side = player.centerX > cx ? -1 : 1;
        const destX = clamp(player.centerX + side * 150 - boss.w / 2, boss.minX, boss.maxX - boss.w);
        const destY = boss.groundY - boss.h;
        // Destination marker
        this.effects.telegraphs.push({
          type: "telegraphCircle",
          x: destX + boss.w/2, y: destY + boss.h/2, radius: 40, color, alpha, progress
        });
        // Dash path from destination
        const dashDir = -side;
        const endX = destX + boss.w/2 + dashDir * 440 * 0.7;
        this.effects.telegraphs.push({
          type: "telegraphRect",
          x: Math.min(destX + boss.w/2, endX) - 20,
          y: destY + boss.h * 0.2, w: Math.abs(endX - (destX + boss.w/2)) + 40, h: boss.h * 0.5,
          color, alpha: alpha * 0.6, progress
        });
        break;
      }
      case "rain": {
        // Vertical columns where projectiles will fall
        const cols = 6;
        const arenaW = boss.maxX - boss.minX;
        for (let i = 0; i < cols; i++) {
          const colX = boss.minX + (arenaW / cols) * i + (arenaW / cols) * 0.5;
          this.effects.telegraphs.push({
            type: "telegraphRect",
            x: colX - 16, y: boss.groundY - 300, w: 32, h: 300,
            color, alpha: alpha * 0.5, progress
          });
        }
        break;
      }
      case "sweep": {
        // Line from boss to player
        const player = this.player;
        const angle = Math.atan2(player.centerY - cy, player.centerX - cx);
        this.effects.telegraphs.push({
          type: "telegraphLine",
          x1: cx, y1: cy, x2: player.centerX, y2: player.centerY,
          color, alpha, width: 8, timeRemaining
        });
        break;
      }
      case "void-sweep": {
        // Wave pattern - multiple horizontal bands
        const bands = 3;
        for (let i = 0; i < bands; i++) {
          const y = boss.groundY - boss.h * 0.5 - i * 100;
          this.effects.telegraphs.push({
            type: "telegraphRect",
            x: boss.minX, y: y - 30, w: boss.maxX - boss.minX, h: 60,
            color, alpha: alpha * (0.3 + i * 0.1), progress
          });
        }
        break;
      }
      case "gravity-well": {
        // Circle at well center with pull radius
        const player = this.player;
        const wellX = player.centerX;
        const wellY = player.centerY;
        const pullRadius = 180;
        this.effects.telegraphs.push({
          type: "telegraphCircle",
          x: wellX, y: wellY, radius: pullRadius, color, alpha, progress, timeRemaining
        });
        // Inner danger zone
        this.effects.telegraphs.push({
          type: "telegraphCircle",
          x: wellX, y: wellY, radius: pullRadius * 0.4, color, alpha: alpha * 0.8, progress
        });
        break;
      }
    }
  }

  updateProjectiles(dt) {
    // --- Melee blades (active-frame hitboxes) ---
    this.blades = this.blades.filter((blade) => {
      blade.life -= dt;
      // Orbiting blades (Astral Core): update orbit position and damage nearby.
      if (blade.kind === "orbitingBlade" && blade.isOrbiting) {
        const angle = blade.angle + (blade.max - blade.life) * blade.orbitSpeed;
        blade.x = blade.centerX + Math.cos(angle) * blade.radius;
        blade.y = blade.centerY + Math.sin(angle) * blade.radius;
        blade.hitbox = { x: blade.x - 8, y: blade.y - 8, w: 16, h: 16 };
        if (blade.hits) {
          this.damageArea(blade.hitbox, blade.damage, blade.x, blade.y, blade.hits);
        }
        return blade.life > 0;
      }
      // Regular melee blades: update hitbox to follow player during active frames.
      // This ensures the hitbox stays attached to the player's attack animation.
      const isRegularMelee = !blade.isChargeShot && blade.signature !== "orbitingBlade";
      if (isRegularMelee) {
        const facing = this.player.facing || 1;
        const reach = (WEAPONS[blade.weapon]?.reach || 68) + (this.player.character === "pm" ? 8 : 0);
        blade.hitbox = {
          x: facing > 0 ? this.player.x + this.player.w - 4 : this.player.x - reach + 4,
          y: this.player.y - 10,
          w: reach,
          h: this.player.h + 22,
        };
        blade.originX = this.player.centerX + facing * 10;
        blade.originY = this.player.y + this.player.h * 0.45;
      }
      const elapsed = blade.max - blade.life;
      const inActive = elapsed >= blade.windup && elapsed <= blade.windup + blade.active;
      if (inActive && blade.hits) {
        const hitAny = this.damageArea(blade.hitbox, blade.damage, blade.originX, blade.originY, blade.hits);
        // Signature: comboChain (Blade) — each hit adds extra combo.
        if (hitAny && blade.signature === "comboChain" && blade.comboBonus) {
          this.player.combo = Math.min(COMBO.max, this.player.combo + blade.comboBonus);
          this.player.comboTimer = COMBO.timeout;
          this.player.maxCombo = Math.max(this.player.maxCombo, this.player.combo);
        }
        // Signature: shockwaveSlam (Sunhammer) — emit ground shockwave on hit.
        if (hitAny && blade.signature === "shockwaveSlam") {
          this.shockwaves.push({ x: blade.originX, y: this.player.y + this.player.h, dir: -1, r: 40, life: 0.6 });
          this.shockwaves.push({ x: blade.originX, y: this.player.y + this.player.h, dir: 1, r: 40, life: 0.6 });
          burst(this.effects, blade.originX, this.player.y + this.player.h, { count: 12, color: "#ffd166", speed: 180, life: 0.4 });
          shake(this.effects, 6);
          sfx("explode");
        }
        // Signature: voidMarkExecute (Duskblade) — mark targets, execute for bonus.
        if (hitAny && blade.signature === "voidMarkExecute" && blade.voidMark) {
          this.enemies.forEach((enemy) => {
            if (enemy.alive && overlaps(blade.hitbox, enemy)) {
              enemy.voidMarked = true;
              enemy.voidMarkTime = 6.0; // mark lasts 6 seconds
            }
          });
          if (this.boss && this.boss.active && overlaps(blade.hitbox, this.boss)) {
            this.boss.voidMarked = true;
            this.boss.voidMarkTime = 6.0;
          }
        }
        // Signature: armorPierce (Lance) — ignore shield/armor.
        if (hitAny && blade.armorPierce) {
          this.enemies.forEach((enemy) => {
            if (enemy.alive && overlaps(blade.hitbox, enemy) && enemy.shieldHp > 0) {
              enemy.shieldHp = 0; // instantly break shield
              this.breakCrate({ x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h, taken: false }); // visual feedback
            }
          });
        }
      }
      // Durability drain for secret weapons with limited durability.
      if (blade.durabilityCost && blade.life <= blade.max - blade.windup - blade.active) {
        const weaponDef = WEAPONS[blade.weapon];
        if (weaponDef && weaponDef.durability !== Infinity) {
          weaponDef.durability = Math.max(0, weaponDef.durability - blade.durabilityCost);
          if (weaponDef.durability <= 0) {
            this.breakWeapon(blade.weapon);
          }
        }
      }
      return blade.life > 0;
    });

    // --- Projectiles (bullets, boomerangs, seekers, plasma, etc.) ---
    this.bullets = this.bullets.filter((bullet) => {
      bullet.life -= dt;
      let alive = bullet.life > 0;

      // Signature: gravityPull (Singularity) — drag nearby enemies toward the orb.
      if (bullet.gravityPull) {
        const pullR = bullet.gravityRadius || 165;
        const bcx = bullet.x + bullet.w / 2;
        const bcy = bullet.y + bullet.h / 2;
        this.enemies.forEach((enemy) => {
          if (!enemy.alive || enemy.dying || enemy.frozen) return;
          const dx = bcx - (enemy.x + enemy.w / 2);
          const dy = bcy - (enemy.y + enemy.h / 2);
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist <= pullR) {
            const pull = bullet.gravityPull * dt;
            enemy.x += (dx / dist) * Math.min(pull, dist);
            enemy.y += (dy / dist) * Math.min(pull, dist);
          }
        });
      }

      // Signature: homing (Seeker) — steer toward nearest enemy.
      if (bullet.signature === "homing" || bullet.kind === "seeker") {
        let target = null;
        let nearest = bullet.homingRange || 520;
        const considerTarget = (candidate) => {
          const dx = candidate.x + candidate.w / 2 - (bullet.x + bullet.w / 2);
          const dy = candidate.y + candidate.h / 2 - (bullet.y + bullet.h / 2);
          const distance = Math.hypot(dx, dy);
          if (distance < nearest) {
            nearest = distance;
            target = candidate;
          }
        };
        this.enemies.forEach((enemy) => {
          if (enemy.alive) considerTarget(enemy);
        });
        if (this.boss?.active) considerTarget(this.boss);

        if (target) {
          const dx = target.x + target.w / 2 - (bullet.x + bullet.w / 2);
          const dy = target.y + target.h / 2 - (bullet.y + bullet.h / 2);
          const currentAngle = Math.atan2(bullet.vy, bullet.vx);
          const targetAngle = Math.atan2(dy, dx);
          const angleDelta = Math.atan2(
            Math.sin(targetAngle - currentAngle),
            Math.cos(targetAngle - currentAngle)
          );
          const turnRate = bullet.turnRate || 5.2;
          const angle = currentAngle + clamp(angleDelta, -turnRate * dt, turnRate * dt);
          bullet.vx = Math.cos(angle) * bullet.speed;
          bullet.vy = Math.sin(angle) * bullet.speed;
          bullet.facing = bullet.vx < 0 ? -1 : 1;
        }
      }

      // Signature: boomerangReturn (Cyclone) — return to player, refund ammo on catch.
      if (bullet.signature === "boomerangReturn" || bullet.kind === "boomerang") {
        if (bullet.returning) {
          const dx = this.player.centerX - (bullet.x + bullet.w / 2);
          const dy = this.player.centerY - (bullet.y + bullet.h / 2);
          const distance = Math.hypot(dx, dy);
          if (alive && distance < 18) {
            this.refundAmmo(1, bullet.weapon);
            alive = false;
          } else {
            bullet.vx = (dx / distance) * bullet.returnSpeed;
            bullet.vy = (dy / distance) * bullet.returnSpeed;
            bullet.x += bullet.vx * dt;
            bullet.y += bullet.vy * dt;
          }
        } else {
          bullet.x += bullet.vx * dt;
          bullet.y += (bullet.vy || 0) * dt;
          bullet.travelled += bullet.speed * dt;
          if (bullet.travelled >= bullet.maxDistance) {
            bullet.returning = true;
            bullet.hits.clear();
            bullet.bossHit = false;
          }
        }
      } else {
        // Standard projectile movement.
        bullet.x += bullet.vx * dt;
        bullet.y += (bullet.vy || 0) * dt;
}
      
      // Insert bullet into collision grid for broadphase
      this.collisionGrid.insert(bullet);

      // Collision with enemies (broadphase via spatial hash).
      const rect = { x: bullet.x, y: bullet.y, w: bullet.w, h: bullet.h };
      const nearbyEnemies = this.collisionGrid.query(bullet.x, bullet.y, Math.max(bullet.w, bullet.h) + 16);
      for (const enemy of nearbyEnemies) {
        if (!alive) break;
        if (!enemy.alive || enemy.remove) continue;
        if (bullet.hits && bullet.hits.has(enemy)) continue;
        if (overlaps(rect, enemy)) {
          if (bullet.hits) bullet.hits.add(enemy);
          // Signature: armorBreak (Rail) — instantly break shield/armor.
          let damage = bullet.damage;
          if (bullet.armorBreak && enemy.shieldHp > 0) {
            enemy.shieldHp = 0;
            burst(this.effects, enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, { count: 8, color: "#4be3ff", speed: 120, life: 0.3 });
          }
          // Signature: bleedOverTime (Thornbow) — apply bleed DoT.
          if (bullet.signature === "bleedOverTime") {
            enemy.bleed = (enemy.bleed || 0) + (bullet.bleedDps || 8) * (bullet.bleedDuration || 4.0);
            enemy.bleedDps = bullet.bleedDps || 8;
          }
          // Signature: voidMarkExecute (Duskblade) — execute marked targets for 2x damage.
          if (bullet.signature === "voidMarkExecute" && enemy.voidMarked) {
            damage = Math.round(damage * (bullet.executeMult || 2.0));
            enemy.voidMarked = false;
          }
          // Signature: energyRamp (Devourer) — damage grows while the same enemy is held in the beam.
          if (bullet.weapon === "devourer") {
            const ramp = this.beamRamp.get(enemy) || { stacks: 0, t: 0 };
            damage = Math.round(damage * (1 + ramp.stacks * 0.12));
            this.beamRamp.set(enemy, { stacks: Math.min(10, ramp.stacks + 1), t: 1.2 });
          }
          const killedByShot = this.hitEnemy(enemy, damage, bullet.x, bullet.y, bullet.defenseIgnorePct ? { defenseIgnorePct: bullet.defenseIgnorePct } : undefined);
          // --- Void weapon on-hit signatures ---
          if (bullet.signature === "infernoBurn") {
            enemy.bleed = (enemy.bleed || 0) + (bullet.burnDps || 12) * (bullet.burnDuration || 3.0);
            enemy.bleedDps = bullet.burnDps || 12;
          }
          if (bullet.signature === "bloodReaper" && killedByShot) {
            this.player.heal(bullet.killHeal || 7);
            burst(this.effects, enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, { count: 10, color: "#ef4444", speed: 120, life: 0.4 });
          }
          if (bullet.signature === "deathMark" && !enemy.deathMarkT) {
            enemy.deathMarkT = bullet.deathMarkDelay || 0.7;
            enemy.deathStrike = { damage: bullet.deathStrikeDamage || 100, radius: bullet.deathStrikeRadius || 62 };
          }
          if (bullet.knockbackPow && !enemy.frozen) {
            enemy.x += (bullet.facing || 1) * bullet.knockbackPow;
            enemy.hitStun = Math.max(enemy.hitStun || 0, 0.18);
          }
          if (bullet.signature === "shockwaveOnHit") {
            const sr = bullet.shockwaveRadius || 72;
            const ecx = enemy.x + enemy.w / 2;
            const ecy = enemy.y + enemy.h / 2;
            this.damageArea({ x: ecx - sr, y: ecy - sr, w: sr * 2, h: sr * 2 }, Math.round(damage * (bullet.shockwaveMult || 0.5)), ecx, ecy, new Set([enemy]));
            ring(this.effects, ecx, ecy, sr * 0.7, bullet.color, 0.3);
          }
          if (bullet.signature === "thunderArc") {
            const tr = bullet.thunderRadius || 95;
            const ecx = enemy.x + enemy.w / 2;
            const ecy = enemy.y + enemy.h / 2;
            this.enemies.forEach((other) => {
              if (other === enemy || !other.alive) return;
              if (Math.hypot(other.x + other.w / 2 - ecx, other.y + other.h / 2 - ecy) <= tr) {
                this.hitEnemy(other, Math.round(damage * (bullet.thunderMult || 0.4)), ecx, ecy);
              }
            });
            spark(this.effects, ecx, ecy, 1, { color: "#93c5fd", count: 5, speed: 220 });
          }
          if (bullet.signature === "voidbreakerPierce") {
            this.voidExplosionAt(bullet.x + bullet.w / 2, bullet.y + bullet.h / 2, bullet.explosionRadius || 66, Math.round(bullet.damage * 0.5), new Set([enemy]), bullet.color);
          }
          if (bullet.signature === "ricochet" && bullet.ricochetLeft > 0) {
            let next = null;
            let nd = bullet.ricochetRange || 270;
            const bcx = bullet.x + bullet.w / 2;
            const bcy = bullet.y + bullet.h / 2;
            this.enemies.forEach((other) => {
              if (!other.alive || other === enemy || bullet.hits?.has(other)) return;
              const d = Math.hypot(other.x + other.w / 2 - bcx, other.y + other.h / 2 - bcy);
              if (d < nd) { nd = d; next = other; }
            });
            if (next) {
              bullet.ricochetLeft -= 1;
              const spd = Math.hypot(bullet.vx, bullet.vy) || 640;
              const ang = Math.atan2(next.y + next.h / 2 - bcy, next.x + next.w / 2 - bcx);
              bullet.vx = Math.cos(ang) * spd;
              bullet.vy = Math.sin(ang) * spd;
              bullet.facing = bullet.vx < 0 ? -1 : 1;
            }
          }
          // Signature: chainLightning (Stormfork) — chain to nearby enemies.
          if (bullet.signature === "chainLightning" && bullet.chainTargets) {
            this.chainLightning(bullet, enemy);
          }
          // Signature: comboChain (Blade) — bonus combo per hit.
          if (bullet.signature === "comboChain" && bullet.comboBonus) {
            this.player.addCombo(bullet.comboBonus);
          }
          // Signature: quickCrescent (Starfang) — crit at full combo.
          if (bullet.signature === "quickCrescent" && bullet.critChance !== undefined) {
            if (this.player.combo >= 100) damage = Math.round(damage * 2);
          }
          // Signature: voidMarkExecute (Duskblade) — mark targets for execute.
          if (bullet.signature === "voidMarkExecute" && bullet.voidMark) {
            enemy.voidMarked = true;
            enemy.voidMarkTime = 3.0;
          }
          if (!bullet.pierce) {
            alive = false;
            break;
          }
        }
      }
      // Collision with boss.
      if (alive && this.boss && this.boss.active && !(bullet.kind === "boomerang" && bullet.bossHit) && !(bullet.bossHitOnce && bullet.bossHitDone) && overlaps(rect, this.boss)) {
        const wasVulnerable = this.boss.vulnerable;
        let damage = bullet.damage;
        if (this.oneHitKill) damage = this.boss.maxHp + 1;
        if (bullet.armorBreak && this.boss.exoshield) {
          this.boss.exoshield = false;
          this.boss.shieldCooldown = 5.2;
          burst(this.effects, this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, { count: 16, color: "#4be3ff", speed: 150, life: 0.4 });
        }
        if (bullet.weapon === "devourer") {
          const ramp = this.beamRamp.get(this.boss) || { stacks: 0, t: 0 };
          damage = Math.round(damage * (1 + ramp.stacks * 0.12));
          this.beamRamp.set(this.boss, { stacks: Math.min(10, ramp.stacks + 1), t: 1.2 });
        }
        const killed = this.boss.damage(damage, this, bullet.defenseIgnorePct || 0);
        if (bullet.bossHitOnce) bullet.bossHitDone = true;
        if (wasVulnerable) this.hitBoss(bullet.x, bullet.y);
        if (bullet.kind === "boomerang") bullet.bossHit = true;
        if (bullet.signature === "infernoBurn") {
          this.boss.burnDps = bullet.burnDps || 12;
          this.boss.burnT = bullet.burnDuration || 3.0;
        }
        if (bullet.signature === "deathMark" && !this.boss.deathMarkT) {
          this.boss.deathMarkT = bullet.deathMarkDelay || 0.7;
          this.boss.deathStrike = { damage: bullet.deathStrikeDamage || 100, radius: bullet.deathStrikeRadius || 62 };
        }
        if (bullet.signature === "shockwaveOnHit") {
          const sr = bullet.shockwaveRadius || 72;
          const bcx = this.boss.x + this.boss.w / 2;
          const bcy = this.boss.y + this.boss.h / 2;
          this.damageArea({ x: bcx - sr, y: bcy - sr, w: sr * 2, h: sr * 2 }, Math.round(damage * (bullet.shockwaveMult || 0.5)), bcx, bcy, new Set([this.boss]));
          ring(this.effects, bcx, bcy, sr * 0.7, bullet.color, 0.3);
        }
        if (bullet.signature === "voidbreakerPierce") {
          this.voidExplosionAt(bullet.x + bullet.w / 2, bullet.y + bullet.h / 2, bullet.explosionRadius || 66, Math.round(bullet.damage * 0.5), new Set([this.boss]), bullet.color);
        }
        if (killed) this.onBossDefeated();
        if (bullet.signature === "bloodReaper" && killed) this.player.heal(bullet.killHeal || 7);
        if (bullet.signature === "chainLightning") {
          this.chainLightning(bullet, this.boss);
        }
        if (!bullet.pierce) alive = false;
      }
      // Signature: freezeBurst (Frostbell) — on detonation, freeze nearby enemies.
      if (!alive && bullet.signature === "freezeBurst" && bullet.freeze) {
        this.freezeArea(bullet.x, bullet.y, bullet.freezeRadius || 48, bullet.freezeDuration || 2.0);
      }
      // Signature: orbitingBlades (Astral Core) — spawn orbiting blades on impact.
      if (!alive && bullet.signature === "orbitingBlades" && bullet.orbiting) {
        this.spawnOrbitingBlades(bullet.x, bullet.y, bullet.orbitCount || 4, bullet.orbitRadius || 40, bullet.orbitDamage || 14);
      }
      // Standard wall collision.
      if (alive) {
        const probeX = bullet.vx > 0 ? bullet.x + bullet.w : bullet.x;
        if (this.world.solidPx(probeX, bullet.y + bullet.h / 2)) {
          if (bullet.kind === "boomerang" && !bullet.returning) {
            bullet.x -= bullet.vx * dt;
            bullet.y -= bullet.vy * dt;
            bullet.travelled = Math.max(0, bullet.travelled - bullet.speed * dt);
            bullet.vx = 0;
            bullet.vy = 0;
            bullet.returning = true;
            bullet.hits.clear();
            bullet.bossHit = false;
          } else if (!bullet.wallPierce) {
            alive = false;
          }
        }
        if (bullet.x < this.camera.x - 60 || bullet.x > this.camera.x + VIEW_W + 60) alive = false;
      }
      // Standard detonation for plasma-type.
      if (!alive && (bullet.detonate || bullet.kind === "plasma")) {
        this.detonate(bullet);
      }
      if (!alive) this.entityCap.unregisterBullet();
      return alive;
    });

    this.explosions = this.explosions.filter((explosion) => {
      explosion.life -= dt;
      return explosion.life > 0;
    });

    // --- Void weapon timed effects ---
    // Lingering rift fields (Apocalypse): tick damage to anything inside.
    this.energyFields = this.energyFields.filter((field) => {
      field.life -= dt;
      field.tick -= dt;
      if (field.tick <= 0 && field.life > 0) {
        field.tick = 0.25;
        const tickDamage = Math.round(field.dps * 0.25);
        this.enemies.forEach((enemy) => {
          if (enemy.alive && Math.hypot(enemy.x + enemy.w / 2 - field.x, enemy.y + enemy.h / 2 - field.y) <= field.radius) {
            this.hitEnemy(enemy, tickDamage, field.x, field.y);
          }
        });
        if (this.boss && this.boss.active && Math.hypot(this.boss.x + this.boss.w / 2 - field.x, this.boss.y + this.boss.h / 2 - field.y) <= field.radius) {
          const killed = this.boss.damage(tickDamage, this);
          if (killed) this.onBossDefeated();
        }
      }
      return field.life > 0;
    });
    // Delayed secondary explosions (Ragnarok).
    this.delayedExplosions = this.delayedExplosions.filter((boom) => {
      boom.t -= dt;
      if (boom.t <= 0) {
        this.voidExplosionAt(boom.x, boom.y, boom.radius, boom.damage, null, boom.color);
        return false;
      }
      return true;
    });
    // Deathstar marks: strike when the fuse burns down.
    this.enemies.forEach((enemy) => {
      if (!enemy.alive || !enemy.deathMarkT) return;
      enemy.deathMarkT -= dt;
      if (enemy.deathMarkT <= 0) {
        const strike = enemy.deathStrike || { damage: 100, radius: 62 };
        enemy.deathMarkT = 0;
        enemy.deathStrike = null;
        this.voidExplosionAt(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, strike.radius, strike.damage, null, "#fbbf24");
      }
    });
    // Devourer ramp decay.
    this.beamRamp.forEach((entry, key) => {
      entry.t -= dt;
      if (entry.t <= 0) this.beamRamp.delete(key);
    });

    // Enemy projectiles.
    this.enemyBullets = this.enemyBullets.filter((bullet) => {
      bullet.life -= dt;
      // Handle explosion shots (from explosive enemies)
      if (bullet.kind === "explosion") {
        if (bullet.life <= 0) {
          const blast = { x: bullet.x - bullet.radius, y: bullet.y - bullet.radius, w: bullet.radius * 2, h: bullet.radius * 2 };
          if (overlaps(blast, this.player)) this.hurtPlayer(bullet.damage ?? 0, bullet.x);
          this.damageArea(blast, bullet.damage, bullet.x, bullet.y);
          burst(this.effects, bullet.x, bullet.y, { count: 20, color: bullet.color, speed: 200, life: 0.5 });
          ring(this.effects, bullet.x, bullet.y, bullet.radius, bullet.color, 0.4);
          shake(this.effects, 8);
          sfx("explode");
          return false;
        }
        return true;
      }
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.vy += 90 * dt;
      const rect = { x: bullet.x - 5, y: bullet.y - 5, w: 10, h: 10 };
      if (overlaps(rect, this.player) && this.player.invuln <= 0) {
        if (bullet.bossAttack) this.bossHitPlayer(bullet.damage ?? 2, bullet.x, bullet.x, bullet.y);
        else {
          const rawDamage = bullet.damage ?? 2;
          const damage = rawDamage * (this.incomingDamageMult || 1);
          this.hurtPlayer(rawDamage, bullet.x);
          // thorns: reflect damage back to nearby enemies
          const thornsRank = this.player.abilityRank("thorns");
          if (thornsRank >= 1) {
            const reflectDamage = thornsRank >= 2 ? Math.round(damage * 0.75) : Math.round(damage * 0.5);
            this.damageArea(
              { x: this.player.centerX - 48, y: this.player.centerY - 48, w: 96, h: 96 },
              reflectDamage,
              this.player.centerX,
              this.player.centerY
            );
            ring(this.effects, this.player.centerX, this.player.centerY, 48, "#ffd166", 0.4);
            burst(this.effects, this.player.centerX, this.player.centerY, { count: 12, color: "#ffd166", speed: 180, life: 0.4 });
            sfx("parry");
          }
          sfx("hit");
        }
        return false;
      }
      if (this.world.solidPx(bullet.x, bullet.y)) {
        this.entityCap.unregisterEnemyBullet();
        return false;
      }
      const alive = bullet.life > 0 && bullet.x > this.camera.x - 80 && bullet.x < this.camera.x + VIEW_W + 80;
      if (!alive) this.entityCap.unregisterEnemyBullet();
      return alive;
    });

    // Shockwaves (boss ground pounds, Sunhammer).
    this.shockwaves = this.shockwaves.filter((wave) => {
      wave.life -= dt;
      wave.x += wave.dir * 215 * dt;
      const rect = { x: wave.x - 8, y: wave.y - wave.r, w: 16, h: wave.r };
      if (overlaps(rect, this.player) && this.player.invuln <= 0) {
        this.bossHitPlayer(Math.round(4 * 0.6), wave.x, wave.x, wave.y - wave.r / 2);
      }
      if (this.world.solidPx(wave.x, wave.y + 3)) return false;
      return wave.life > 0;
    });
  }

  /** Chain lightning: find nearby enemies and zap them. */
  chainLightning(sourceBullet, initialTarget) {
    let chains = 0;
    const maxChains = sourceBullet.chainTargets || 3;
    const range = sourceBullet.chainRange || 80;
    const damageMult = sourceBullet.chainDamageMult || 0.6;
    const used = new Set([initialTarget]);
    let currentTarget = initialTarget;
    while (chains < maxChains) {
      let nextTarget = null;
      let nearest = range;
      this.enemies.forEach((enemy) => {
        if (!enemy.alive || used.has(enemy)) return;
        const dx = enemy.x + enemy.w / 2 - (currentTarget.x + currentTarget.w / 2);
        const dy = enemy.y + enemy.h / 2 - (currentTarget.y + currentTarget.h / 2);
        const dist = Math.hypot(dx, dy);
        if (dist < nearest) {
          nearest = dist;
          nextTarget = enemy;
        }
      });
      if (this.boss && this.boss.active && !used.has(this.boss)) {
        const dx = this.boss.x + this.boss.w / 2 - (currentTarget.x + currentTarget.w / 2);
        const dy = this.boss.y + this.boss.h / 2 - (currentTarget.y + currentTarget.h / 2);
        const dist = Math.hypot(dx, dy);
        if (dist < nearest) {
          nearest = dist;
          nextTarget = this.boss;
        }
      }
      if (!nextTarget) break;
      used.add(nextTarget);
      const chainDamage = Math.round(sourceBullet.damage * damageMult);
      this.hitEnemy(nextTarget, chainDamage, nextTarget.x, nextTarget.y);
      spark(this.effects, currentTarget.x + currentTarget.w / 2, currentTarget.y + currentTarget.h / 2, 1, { color: "#c4a2ff", count: 6, speed: 200 });
      currentTarget = nextTarget;
      chains += 1;
    }
  }

  /** Freeze enemies in an area (Frostbell). */
  freezeArea(x, y, radius, duration) {
    this.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      const dx = enemy.x + enemy.w / 2 - x;
      const dy = enemy.y + enemy.h / 2 - y;
      if (Math.hypot(dx, dy) <= radius) {
        enemy.frozen = true;
        enemy.freezeTimer = duration;
        enemy.vx = 0;
        enemy.vy = 0;
      }
    });
    if (this.boss && this.boss.active) {
      const dx = this.boss.x + this.boss.w / 2 - x;
      const dy = this.boss.y + this.boss.h / 2 - y;
      if (Math.hypot(dx, dy) <= radius) {
        this.boss.frozen = true;
        this.boss.freezeTimer = duration * 0.5; // bosses freeze for half duration
      }
    }
    burst(this.effects, x, y, { count: 18, color: "#83d9ff", speed: 150, life: 0.5 });
    ring(this.effects, x, y, radius, "#83d9ff", 0.35);
    sfx("plasma");
  }

  /** Spawn orbiting blades around a point (Astral Core). */
  spawnOrbitingBlades(x, y, count, radius, damage) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      this.blades.push({
        kind: "orbitingBlade",
        x: x + Math.cos(angle) * radius,
        y: y + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        w: 16,
        h: 16,
        angle,
        radius,
        centerX: x,
        centerY: y,
        orbitSpeed: 3.5,
        life: 4.0,
        max: 4.0,
        damage,
        facing: 1,
        hits: new Set(),
        isOrbiting: true,
      });
    }
  }

  /** Break a weapon when durability reaches zero. */
  breakWeapon(weaponId) {
    const weaponDef = WEAPONS[weaponId];
    if (!weaponDef) return;
    weaponDef.broken = true;
    // Remove from player loadout if equipped.
    if (this.weapons[0] === weaponId) this.weapons[0] = "buster";
    if (this.weapons[1] === weaponId) this.weapons[1] = "blade";
    this.slot = 0;
    // Visual feedback.
    burst(this.effects, this.player.centerX, this.player.centerY, { count: 20, color: "#ff6b6b", speed: 200, life: 0.6 });
    ring(this.effects, this.player.centerX, this.player.centerY, 30, "#ff6b6b", 0.4);
    addFlash(this.effects, this.player.centerX, this.player.centerY, 40, "#ff6b6b");
    shake(this.effects, 8);
    sfx("explode");
    this.pushHud(true);
  }

  /** Damage every enemy/boss overlapping rect. If a `hits` Set is supplied,
   *  each target is damaged at most once (used by melee active-frame windows). */
  damageArea(rect, amount, fromX, fromY, hits = null) {
    let hitAny = false;
    this.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      if (hits && hits.has(enemy)) return;
      if (overlaps(rect, enemy)) {
        if (hits) hits.add(enemy);
        this.hitEnemy(enemy, amount, fromX, fromY);
        hitAny = true;
      }
    });
    if (this.boss && this.boss.active && overlaps(rect, this.boss)) {
      if (!(hits && hits.has(this.boss))) {
        const wasVulnerable = this.boss.vulnerable;
        this.boss.damage(amount, this);
        if (wasVulnerable) {
          this.hitBoss(fromX, fromY);
          hitAny = true;
        }
        if (hits) hits.add(this.boss);
      }
    }
    // Breakable crates take damage from the same area attacks.
    this.breakables.forEach((crate) => {
      if (crate.taken) return;
      if (!overlaps(rect, crate)) return;
      crate.hp -= amount;
      if (crate.hp <= 0) {
        crate.taken = true;
        this.breakCrate(crate);
      }
    });
    return hitAny;
  }

  /** Shatter a crate: VFX + drop a random pickup where it stood. */
  breakCrate(crate) {
    burst(this.effects, crate.x + 8, crate.y + 8, { count: 14, color: "#c9a36b", speed: 150, life: 0.5 });
    sfx("explode");
    this.fruitEntities.push({
      x: crate.x + 8,
      y: crate.y + 8,
      i: this.fruitEntities.length,
      taken: false,
      powerup: randomFruitPowerup(),
    });
    this.pushHud(true);
  }

  hitEnemy(enemy, amount, x, y, opts = null) {
    // OHKO cheat: instant kill
    if (this.oneHitKill) {
      amount = enemy.maxHp + 1;
    }
    // Frozen targets are vulnerable: +25% damage while frozen (Frostbite).
    if (enemy.frozen) amount = Math.round(amount * 1.25);
    const impactX = enemy.x + enemy.w / 2;
    const impactY = enemy.y + enemy.h / 2;
    const killed = enemy.damage(amount, x ?? this.player.centerX, opts?.defenseIgnorePct || 0);
    // Grow the combo / air-combo chain and maybe refund energy on a kill.
    this.player.registerHit({ killed, airborne: !this.player.onGround });
    // energySiphon: gain energy on hit
    const energySiphonRank = this.player.abilityRank("energySiphon");
    if (energySiphonRank >= 1) {
      const energyGain = energySiphonRank >= 2 ? 8 : 4;
      this.player.addEnergy(energyGain);
      createSpark(this.player.centerX, this.player.centerY, "#4be3ff", { x: rand(-30, 30), y: rand(-60, -10) }, 0.4);
    }
    // vampirism: heal on kill
    const vampirismRank = this.player.abilityRank("vampirism");
    if (killed && vampirismRank >= 1) {
      const healAmount = vampirismRank >= 2 ? 12 : 6;
      this.player.heal(healAmount);
      playSFX("heal");
      createBurst(this.player.centerX, this.player.centerY, "#ff3d8b", 12, 150, 0.5, true);
      createShockRing(this.player.centerX, this.player.centerY, "#ff3d8b", 40, 0.4);
      ring(this.effects, this.player.centerX, this.player.centerY, 20, "#ff3d8b", 0.3);
      burst(this.effects, this.player.centerX, this.player.centerY, { count: 8, color: "#ff3d8b", speed: 100, life: 0.4 });
    }
    // Unified Resonance Gauge: fill on kill (adds to player energy)
    if (killed) {
      const gained = this.player.addEnergy(this.resonanceGainPerKill);
      // Visual feedback on gauge fill
      if (this.player.energy >= this.player.maxEnergy) {
        playSFX("checkpoint");
        createBurst(this.player.centerX, this.player.centerY, "#ffd166", 16, 200, 0.6, true);
        createShockRing(this.player.centerX, this.player.centerY, "#ffd166", 50, 0.5);
      } else if (gained > 0) {
        createSpark(this.player.centerX, this.player.centerY, "#ffd166", { x: rand(-20, 20), y: rand(-40, -10) }, 0.3);
      }
    }
    burst(this.effects, impactX, impactY, { count: killed ? 18 : 10, color: killed ? "#7af6c8" : "#ffffff", speed: killed ? 170 : 120, life: 0.4 });
    spark(this.effects, impactX, impactY, this.player.facing, { color: killed ? "#9bf7d3" : "#ffffff", count: killed ? 12 : 8 });
    addFlash(this.effects, impactX, impactY, killed ? 30 : 22, killed ? "#7af6c8" : "#ffffff");
    this.hitstop = Math.max(this.hitstop, killed ? 0.07 : 0.045);

    // Enemy variant-specific death effects
    if (killed && enemy.variant) {
      switch (enemy.variant) {
        case "shielded":
          playSFX("enemyHit");
          createBurst(impactX, impactY, "#ffd166", 24, 200, 0.6, true);
          createShockRing(impactX, impactY, "#ffd166", 70, 0.5);
          break;
        case "elite":
          playSFX("enemyHit");
          createBurst(impactX, impactY, "#ff9f45", 30, 220, 0.7, true);
          createShockRing(impactX, impactY, "#ff9f45", 80, 0.6);
          createVignette(0.4, "#ff9f45", 0.3);
          break;
        case "bomber":
          playSFX("explode");
          createBurst(impactX, impactY, "#ff6b6b", 36, 250, 0.8, true);
          createShockRing(impactX, impactY, "#ff6b6b", 100, 0.7);
          break;
        case "teleporter":
          playSFX("enemyHit");
          createBurst(impactX, impactY, "#a78bfa", 28, 200, 0.6, true);
          createShockRing(impactX, impactY, "#a78bfa", 70, 0.5);
          createSlashTrail(impactX, impactY, 0, "#a78bfa", 50, 0.3);
          break;
        case "heavy":
          playSFX("enemyHit");
          createBurst(impactX, impactY, "#fff6c9", 20, 180, 0.5, true);
          createShockRing(impactX, impactY, "#fff6c9", 60, 0.4);
          break;
        case "ranged":
          playSFX("enemyHit");
          createBurst(impactX, impactY, "#4be3ff", 22, 190, 0.5, true);
          createShockRing(impactX, impactY, "#4be3ff", 65, 0.45);
          break;
        case "dash":
          playSFX("enemyHit");
          createBurst(impactX, impactY, "#ff3d8b", 24, 200, 0.6, true);
          createShockRing(impactX, impactY, "#ff3d8b", 70, 0.5);
          createSlashTrail(impactX, impactY, enemy.facing > 0 ? 0 : Math.PI, "#ff3d8b", 40, 0.25);
          break;
        default:
          // basic/enemy
          playSFX("enemyHit");
          createBurst(impactX, impactY, "#7af6c8", 20, 180, 0.5, true);
          createShockRing(impactX, impactY, "#7af6c8", 50, 0.4);
      }
    } else if (killed) {
      // fallback for enemies without variant
      playSFX("enemyHit");
      createBurst(impactX, impactY, "#7af6c8", 20, 180, 0.5, true);
      createShockRing(impactX, impactY, "#7af6c8", 50, 0.4);
    } else {
      playSFX("enemyHit");
      createSpark(impactX, impactY, "#ffffff", { x: rand(-50, 50), y: rand(-80, -20) }, 0.3);
    }
    // --------------------

    if (killed) {
      this.killCount += 1;
      sfx("explode");
      shake(this.effects, 4);
      ring(this.effects, impactX, impactY, 18, "#7af6c8", 0.28);
      this.refundAmmo(2);
      // Award score in all modes (arcade gets bonus)
      const scorePerKill = this.arcade ? 500 : 100;
      this.hooks.onScore(scorePerKill);
      this.burstGauge = Math.min(this.burstGaugeMax, this.burstGauge + 5); // Build burst gauge on kills
    } else {
      sfx("hit");
      shake(this.effects, 2.5);
    }
    return killed;
  }

  hitBoss(x, y) {
    if (this.boss) this.boss.hitDirection = Math.sign(this.boss.x + this.boss.w / 2 - x) || 1;
    // Boss hits also build the combo meter.
    this.player.registerHit({ killed: false, airborne: !this.player.onGround });
    // energySiphon: gain energy on hit
    const energySiphonRank = this.player.abilityRank("energySiphon");
    if (energySiphonRank >= 1) {
      const energyGain = energySiphonRank >= 2 ? 8 : 4;
      this.player.addEnergy(energyGain);
    }
    // Award score for boss hits
    this.hooks.onScore(this.arcade ? 200 : 50);
    burst(this.effects, x, y, { count: 16, color: this.boss?.phaseTwo ? "#ff9f45" : "#fff6c9", speed: 190, life: 0.42 });
    spark(this.effects, x, y, Math.sign(x - this.player.centerX) || this.player.facing, { color: "#ffffff", count: 12, speed: 280 });
    ring(this.effects, x, y, 28, this.boss?.phaseTwo ? "#ff9f45" : "#ff3d8b", 0.28);
    addFlash(this.effects, x, y, 42, "#ffffff");
    shake(this.effects, 9);
    this.hitstop = Math.max(this.hitstop, 0.095);

    // energySiphon on boss hit
    const energySiphonRankBoss = this.player.abilityRank("energySiphon");
    if (energySiphonRankBoss >= 1) {
      const energyGain = energySiphonRankBoss >= 2 ? 8 : 4;
      this.player.addEnergy(energyGain);
      createSpark(this.player.centerX, this.player.centerY, "#4be3ff", { x: rand(-30, 30), y: rand(-60, -10) }, 0.4);
    }

    // --- NEW VFX/SFX ---
    playSFX("bossHit");
    createBurst(x, y, this.boss?.phaseTwo ? "#ff9f45" : "#fff6c9", 20, 200, 0.5, true);
    createShockRing(x, y, this.boss?.phaseTwo ? "#ff9f45" : "#ff3d8b", 60, 0.5);
    // --------------------
  }

  bossHitPlayer(amount, fromX, impactX = this.player.centerX, impactY = this.player.centerY) {
    if (!this.hurtPlayer(amount * (this.diff.bossDamageMult || 1), fromX)) return false;
    // thorns: reflect damage back to attacker
    const thornsRank = this.player.abilityRank("thorns");
    if (thornsRank >= 1) {
      const reflectDamage = thornsRank >= 2 ? Math.round(amount * 0.75) : Math.round(amount * 0.5);
      // Damage enemies in a radius around the player
      this.damageArea(
        { x: this.player.centerX - 48, y: this.player.centerY - 48, w: 96, h: 96 },
        reflectDamage,
        this.player.centerX,
        this.player.centerY
      );
      // Visual feedback
      playSFX("abilityActivate", "thorns");
      createBurst(this.player.centerX, this.player.centerY, "#ffd166", 18, 200, 0.5, true);
      createShockRing(this.player.centerX, this.player.centerY, "#ffd166", 60, 0.5);
      ring(this.effects, this.player.centerX, this.player.centerY, 48, "#ffd166", 0.4);
      burst(this.effects, this.player.centerX, this.player.centerY, { count: 12, color: "#ffd166", speed: 180, life: 0.4 });
      sfx("parry");
    }
    burst(this.effects, impactX, impactY, { count: 18, color: "#ff6b6b", speed: 190, life: 0.45 });
    spark(this.effects, impactX, impactY, Math.sign(this.player.centerX - fromX) || 1, {
      color: "#ffd0d0",
      count: 14,
      speed: 300,
    });
    ring(this.effects, impactX, impactY, 34, "#ff3d8b", 0.32);
    addFlash(this.effects, impactX, impactY, 46, "#ff6b6b");
    shake(this.effects, 11);
    this.hitstop = Math.max(this.hitstop, 0.12);
    sfx("hit");

    // --- NEW VFX/SFX ---
    playSFX("damage");
    createVignette(0.6, "#ff3d8b", 0.3);
    createBurst(impactX, impactY, "#ff6b6b", 24, 220, 0.5, true);
    createShockRing(impactX, impactY, "#ff3d8b", 70, 0.4);
    // --------------------

    return true;
  }

/** Handle Resonance Burst activation: unleashes weapon-based ultimate (consumes full gauge). */
  handleResonanceBurst() {
    if (this.isVoid) return;
    if (!this.player.burstReady) return;
    if (this.player.energy < this.player.maxEnergy) return;
    this.player.burstReady = false;
    this.player.energy = 0; // Consume full resonance gauge
    this.burstActive = true;
    this.burstWeaponCombo = [this.weapons[0], this.weapons[1]];
    
    // Determine burst type based on weapon combination
    const primary = this.weapons[0];
    const secondary = this.weapons[1];
    const isDual = primary === secondary;
    
    this.executeWeaponBurst(primary, secondary, isDual);
    playSFX("abilityActivate", "resonanceBurst");
    createBurst(this.player.centerX, this.player.centerY, "#ffd166", 40, 400, 1.0, true);
    createShockRing(this.player.centerX, this.player.centerY, "#ffd166", 120, 0.8);
    createVignette(0.8, "#ffd166", 0.6);
    shake(this.effects, 10);
    this.hitstop = Math.max(this.hitstop, 0.15);
    this.pushHud(true);
  }

  /** Execute weapon-specific burst attack based on primary/secondary combination. */
  executeWeaponBurst(primary, secondary, isDual) {
    const rank = this.player.abilityRank("resonanceBurst") || 1;
    const dmgMult = rank >= 2 ? 1.5 : 1.0;
    const baseDamage = 35 * dmgMult * this.abilityMult();
    const baseRadius = rank >= 2 ? 80 : 60;
    
    // Weapon combination signatures
    const comboKey = isDual ? `${primary}_dual` : `${primary}_${secondary}`;
    
    switch (comboKey) {
      // Buster combinations
      case "buster_buster":
      case "buster_dual": {
        // Overcharge: massive penetrating beam
        const damage = baseDamage * 2;
        const radius = baseRadius * 1.5;
        this.damageArea(
          { x: this.player.centerX - radius, y: this.player.centerY - radius, w: radius * 2, h: radius * 2 },
          damage, this.player.centerX, this.player.centerY
        );
        // Additional horizontal beam
        this.damageArea(
          { x: this.player.x - 400, y: this.player.centerY - 30, w: 800, h: 60 },
          damage, this.player.centerX, this.player.centerY
        );
        ring(this.effects, this.player.centerX, this.player.centerY, radius, "#ffd166", 0.6);
        break;
      }
      case "buster_blade": {
        // Shockwave Slash: forward wave + melee burst
        this.damageArea(
          { x: this.player.centerX, y: this.player.centerY - baseRadius, w: baseRadius * 2, h: baseRadius * 2 },
          baseDamage * 1.5, this.player.centerX, this.player.centerY
        );
        this.damageArea(
          { x: this.player.centerX - baseRadius, y: this.player.centerY - baseRadius, w: baseRadius * 2, h: baseRadius * 2 },
          baseDamage, this.player.centerX, this.player.centerY
        );
        break;
      }
      case "buster_plasma": {
        // Plasma Storm: multiple plasma orbs
        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            const angle = (Math.PI * 2 * i) / 5;
            this.damageArea(
              { x: this.player.centerX + Math.cos(angle) * baseRadius - 40, y: this.player.centerY + Math.sin(angle) * baseRadius - 40, w: 80, h: 80 },
              baseDamage, this.player.centerX, this.player.centerY
            );
          }, i * 80);
        }
        break;
      }
      case "buster_cyclone": {
        // Cyclone Barrage: rapid fire in all directions
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * 2 * i) / 12;
          this.spawnBurstProjectile(angle, baseDamage * 0.6);
        }
        break;
      }
      case "buster_rail": {
        // Railgun Overcharge: piercing beam across screen
        this.damageArea(
          { x: 0, y: this.player.centerY - 40, w: this.level.width * TILE, h: 80 },
          baseDamage * 2, this.player.centerX, this.player.centerY
        );
        break;
      }
      case "buster_seeker": {
        // Seeker Swarm: homing projectiles to all enemies
        this.enemies.forEach((enemy) => {
          if (enemy.alive) {
            this.spawnHomingProjectile(enemy, baseDamage);
          }
        });
        if (this.boss && this.boss.active) {
          this.spawnHomingProjectile(this.boss, baseDamage * 2);
        }
        break;
      }
      case "buster_lance": {
        // Lance Charge: forward thrust with extended reach
        this.damageArea(
          { x: this.player.centerX, y: this.player.centerY - baseRadius * 1.5, w: baseRadius, h: baseRadius * 3 },
          baseDamage * 2, this.player.centerX, this.player.centerY
        );
        break;
      }
      
      // Blade combinations
      case "blade_blade":
      case "blade_dual": {
        // Blade Storm: 360° spinning slash
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            this.damageArea(
              { x: this.player.centerX - baseRadius, y: this.player.centerY - baseRadius, w: baseRadius * 2, h: baseRadius * 2 },
              baseDamage, this.player.centerX, this.player.centerY
            );
            ring(this.effects, this.player.centerX, this.player.centerY, baseRadius * (0.8 + i * 0.2), "#ffd166", 0.4);
          }, i * 120);
        }
        break;
      }
      case "blade_plasma": {
        // Plasma Cutter: plasma-infused melee
        this.damageArea(
          { x: this.player.centerX - baseRadius, y: this.player.centerY - baseRadius, w: baseRadius * 2, h: baseRadius * 2 },
          baseDamage * 1.8, this.player.centerX, this.player.centerY
        );
        // Leave plasma pools
        for (let i = 0; i < 4; i++) {
          const angle = (Math.PI * 2 * i) / 4;
          this.spawnPlasmaPool(
            this.player.centerX + Math.cos(angle) * baseRadius * 0.7,
            this.player.centerY + Math.sin(angle) * baseRadius * 0.7,
            baseDamage
          );
        }
        break;
      }
      case "blade_cyclone": {
        // Cyclone Blade: spinning vortex
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI * 2 * i) / 8;
          this.spawnBurstProjectile(angle, baseDamage * 0.8);
        }
        break;
      }
      case "blade_rail": {
        // Rail Blade: charged slash with armor pierce
        this.damageArea(
          { x: this.player.centerX - baseRadius * 0.5, y: this.player.centerY - baseRadius * 2, w: baseRadius, h: baseRadius * 4 },
          baseDamage * 2.5, this.player.centerX, this.player.centerY
        );
        break;
      }
      case "blade_seeker": {
        // Seeker Blade: teleporting strikes
        const targets = [...this.enemies.filter(e => e.alive)];
        if (this.boss && this.boss.active) targets.push(this.boss);
        targets.slice(0, 5).forEach((target, i) => {
          setTimeout(() => {
            createBurst(target.x + target.w/2, target.y + target.h/2, "#ffd166", 12, 200, 0.5, true);
            this.damageArea({ x: target.x, y: target.y, w: target.w, h: target.h }, baseDamage * 2, this.player.centerX, this.player.centerY);
          }, i * 100);
        });
        break;
      }
      case "blade_lance": {
        // Lance Blade: extended reach combo
        this.damageArea(
          { x: this.player.centerX - baseRadius * 0.5, y: this.player.centerY - baseRadius * 2.5, w: baseRadius, h: baseRadius * 5 },
          baseDamage * 2, this.player.centerX, this.player.centerY
        );
        break;
      }
      
      // Plasma combinations
      case "plasma_plasma":
      case "plasma_dual": {
        // Plasma Nova: massive explosion
        this.damageArea(
          { x: this.player.centerX - baseRadius * 2, y: this.player.centerY - baseRadius * 2, w: baseRadius * 4, h: baseRadius * 4 },
          baseDamage * 1.5, this.player.centerX, this.player.centerY
        );
        // Lingering plasma field
        this.spawnPlasmaPool(this.player.centerX, this.player.centerY, baseDamage * 2, baseRadius * 1.5, 5.0);
        break;
      }
      case "plasma_cyclone": {
        // Plasma Cyclone: rotating plasma beams
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI * 2 * i) / 6;
          this.spawnPlasmaBeam(angle, baseDamage);
        }
        break;
      }
      case "plasma_rail": {
        // Plasma Rail: charged plasma shot
        this.damageArea(
          { x: this.player.centerX, y: this.player.centerY - 30, w: 800, h: 60 },
          baseDamage * 3, this.player.centerX, this.player.centerY
        );
        break;
      }
      case "plasma_seeker": {
        // Plasma Seeker: homing plasma orbs
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI * 2 * i) / 8;
          this.spawnHomingPlasma(angle, baseDamage * 0.8);
        }
        break;
      }
      case "plasma_lance": {
        // Plasma Lance: plasma-infused thrust
        this.damageArea(
          { x: this.player.centerX, y: this.player.centerY - baseRadius * 2, w: baseRadius, h: baseRadius * 4 },
          baseDamage * 2, this.player.centerX, this.player.centerY
        );
        this.spawnPlasmaPool(this.player.centerX + this.player.facing * baseRadius, this.player.centerY, baseDamage * 1.5);
        break;
      }
      
      // Cyclone combinations
      case "cyclone_cyclone":
      case "cyclone_dual": {
        // Cyclone Barrage: 360° bullet hell
        for (let wave = 0; wave < 3; wave++) {
          setTimeout(() => {
            for (let i = 0; i < 16; i++) {
              const angle = (Math.PI * 2 * i) / 16 + wave * 0.2;
              this.spawnBurstProjectile(angle, baseDamage * 0.7);
            }
          }, wave * 200);
        }
        break;
      }
      case "cyclone_rail": {
        // Rail Cyclone: spread of rail shots
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI * 2 * i) / 8;
          this.spawnRailProjectile(angle, baseDamage);
        }
        break;
      }
      case "cyclone_seeker": {
        // Seeker Cyclone: homing spread
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * 2 * i) / 12;
          this.spawnHomingProjectileFromAngle(angle, baseDamage * 0.6);
        }
        break;
      }
      case "cyclone_lance": {
        // Cyclone Lance: spinning thrust
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            this.damageArea(
              { x: this.player.centerX - baseRadius, y: this.player.centerY - baseRadius, w: baseRadius * 2, h: baseRadius * 2 },
              baseDamage * 1.2, this.player.centerX, this.player.centerY
            );
          }, i * 150);
        }
        break;
      }
      
      // Rail combinations
      case "rail_rail":
      case "rail_dual": {
        // Rail Cannon: screen-wide piercing beam
        this.damageArea(
          { x: 0, y: this.player.centerY - 50, w: this.level.width * TILE, h: 100 },
          baseDamage * 3, this.player.centerX, this.player.centerY
        );
        break;
      }
      case "rail_seeker": {
        // Rail Seeker: piercing homing shots
        const targets = [...this.enemies.filter(e => e.alive)];
        if (this.boss && this.boss.active) targets.push(this.boss);
        targets.forEach((target) => {
          this.spawnRailToTarget(target, baseDamage * 2);
        });
        break;
      }
      case "rail_lance": {
        // Rail Lance: charged piercing thrust
        this.damageArea(
          { x: this.player.centerX, y: this.player.centerY - baseRadius * 2, w: baseRadius, h: baseRadius * 4 },
          baseDamage * 3, this.player.centerX, this.player.centerY
        );
        break;
      }
      
      // Seeker combinations
      case "seeker_seeker":
      case "seeker_dual": {
        // Seeker Swarm: massive homing volley
        const targets = [...this.enemies.filter(e => e.alive)];
        if (this.boss && this.boss.active) targets.push(this.boss);
        targets.forEach((target) => {
          for (let i = 0; i < 3; i++) {
            setTimeout(() => this.spawnHomingProjectile(target, baseDamage * 0.6), i * 60);
          }
        });
        break;
      }
      case "seeker_lance": {
        // Seeker Lance: homing thrust
        const targets = [...this.enemies.filter(e => e.alive)];
        if (this.boss && this.boss.active) targets.push(this.boss);
        targets.slice(0, 3).forEach((target) => {
          this.spawnHomingProjectile(target, baseDamage * 1.5);
        });
        break;
      }
      
      // Lance combinations
      case "lance_lance":
      case "lance_dual": {
        // Lance Charge: massive forward thrust
        this.damageArea(
          { x: this.player.centerX, y: this.player.centerY - baseRadius * 3, w: baseRadius, h: baseRadius * 6 },
          baseDamage * 3, this.player.centerX, this.player.centerY
        );
        break;
      }
      
      default: {
        // Generic burst: radial damage
        this.damageArea(
          { x: this.player.centerX - baseRadius, y: this.player.centerY - baseRadius, w: baseRadius * 2, h: baseRadius * 2 },
          baseDamage, this.player.centerX, this.player.centerY
        );
        ring(this.effects, this.player.centerX, this.player.centerY, baseRadius, "#ffd166", 0.5);
        break;
      }
    }
  }
  
  /** Activate Resonance Overdrive: temporary weapon-combo buff for 5s at 25% cost. */
  activateOverdrive() {
    if (this.isVoid) return;
    if (this.overdriveActive) return;
    if (this.player.energy < this.overdriveThreshold) return;
    // overdriveMastery ability: rank 2 reduces cost to 20% (20 energy), rank 1 adds +1s duration
    const masteryRank = this.player.abilityRank("overdriveMastery") || 0;
    const cost = masteryRank >= 2 ? 20 : this.overdriveCost;
    const duration = masteryRank >= 1 ? this.overdriveDuration + 1 : this.overdriveDuration;
    // Spend energy
    this.player.energy = Math.max(0, this.player.energy - cost);
    this.overdriveActive = true;
    this.overdriveTimer = duration;
    // Determine buff based on weapon combination
    const primary = this.weapons[0];
    const secondary = this.weapons[1];
    const isDual = primary === secondary;
    this.overdriveBuff = this.getOverdriveBuff(primary, secondary, isDual);
    // Apply buff
    this.applyOverdriveBuff(this.overdriveBuff, true);
    // resonantShield: perfect parry creates a damaging pulse on Overdrive activation
    const resonantRank = this.player.abilityRank("resonantShield") || 0;
    if (resonantRank >= 1) {
      const pulseDamage = (resonantRank >= 2 ? 30 : 18) * this.abilityMult();
      const pulseRadius = resonantRank >= 2 ? 48 : 36;
      this.damageArea(
        { x: this.player.centerX - pulseRadius, y: this.player.centerY - pulseRadius, w: pulseRadius * 2, h: pulseRadius * 2 },
        pulseDamage,
        this.player.centerX,
        this.player.centerY
      );
      ring(this.effects, this.player.centerX, this.player.centerY, pulseRadius, "#4be3ff", 0.4);
      burst(this.effects, this.player.centerX, this.player.centerY, { count: 20, color: "#4be3ff", speed: 220, life: 0.5 });
      playSFX("abilityActivate", "resonantShield");
    }
    // pulseWave: release a radial wave on Overdrive activation
    const pulseRank = this.player.abilityRank("pulseWave") || 0;
    if (pulseRank >= 1) {
      const waveRadius = pulseRank >= 2 ? 120 : 60;
      this.damageArea(
        { x: this.player.centerX - waveRadius, y: this.player.centerY - waveRadius, w: waveRadius * 2, h: waveRadius * 2 },
        25 * (pulseRank >= 2 ? 1.5 : 1) * this.abilityMult(),
        this.player.centerX,
        this.player.centerY
      );
      ring(this.effects, this.player.centerX, this.player.centerY, waveRadius, "#00ffff", 0.5);
      burst(this.effects, this.player.centerX, this.player.centerY, { count: 30, color: "#00ffff", speed: 300, life: 0.6 });
      playSFX("abilityActivate", "pulseWave");
    }
    // Visual feedback
    playSFX("abilityActivate", "overdrive");
    createBurst(this.player.centerX, this.player.centerY, "#00ffff", 30, 300, 0.8, true);
    createShockRing(this.player.centerX, this.player.centerY, "#00ffff", 80, 0.6);
    createVignette(0.5, "#00ffff", 0.4);
    shake(this.effects, 6);
    this.hitstop = Math.max(this.hitstop, 0.1);
    this.pushHud(true);
  }
  
  /** Deactivate Resonance Overdrive and remove buff. */
  deactivateOverdrive() {
    if (!this.overdriveActive) return;
    this.applyOverdriveBuff(this.overdriveBuff, false);
    this.overdriveActive = false;
    this.overdriveTimer = 0;
    this.overdriveBuff = null;
    this.pushHud(true);
  }
  
  /** Get Overdrive buff type based on weapon combination. */
  getOverdriveBuff(primary, secondary, isDual) {
    const comboKey = isDual ? `${primary}_dual` : `${primary}_${secondary}`;
    // Buff types: 'fireRate', 'dashSpeed', 'shield', 'damage', 'moveSpeed', 'energyRegen'
    switch (comboKey) {
      // Buster combinations - Fire Rate
      case "buster_buster":
      case "buster_dual":
      case "buster_blade":
      case "buster_plasma":
      case "buster_cyclone":
      case "buster_rail":
      case "buster_seeker":
      case "buster_lance":
        return { type: 'fireRate', multiplier: 1.5, color: '#ffd166', name: 'RAPID FIRE' };
      
      // Blade combinations - Dash Speed/Cooldown
      case "blade_blade":
      case "blade_dual":
      case "blade_plasma":
      case "blade_cyclone":
      case "blade_rail":
      case "blade_seeker":
      case "blade_lance":
        return { type: 'dashSpeed', multiplier: 0.5, color: '#ff6b6b', name: 'SWIFT STRIKE' };
      
      // Plasma combinations - Temporary Shield
      case "plasma_plasma":
      case "plasma_dual":
      case "plasma_cyclone":
      case "plasma_rail":
      case "plasma_seeker":
      case "plasma_lance":
        return { type: 'shield', shieldHp: 150, color: '#a78bfa', name: 'VOID BARRIER' };
      
      // Cyclone combinations - Damage Boost
      case "cyclone_cyclone":
      case "cyclone_dual":
      case "cyclone_rail":
      case "cyclone_seeker":
      case "cyclone_lance":
        return { type: 'damage', multiplier: 1.4, color: '#ff8a3d', name: 'OVERCHARGE' };
      
      // Rail combinations - Move Speed
      case "rail_rail":
      case "rail_dual":
      case "rail_seeker":
      case "rail_lance":
        return { type: 'moveSpeed', multiplier: 1.3, color: '#4be3ff', name: 'PHASE SHIFT' };
      
      // Seeker combinations - Energy Regen
      case "seeker_seeker":
      case "seeker_dual":
      case "seeker_lance":
        return { type: 'energyRegen', multiplier: 3.0, color: '#7af6c8', name: 'RESONANCE FLOW' };
      
      // Lance combinations - Fire Rate (default fallback)
      case "lance_lance":
      case "lance_dual":
        return { type: 'fireRate', multiplier: 1.3, color: '#ffd166', name: 'RAPID FIRE' };
      
      default:
        return { type: 'fireRate', multiplier: 1.25, color: '#ffd166', name: 'RAPID FIRE' };
    }
  }
  
  /** Apply or remove Overdrive buff. */
  applyOverdriveBuff(buff, apply) {
    if (!buff) return;
    const p = this.player;
    switch (buff.type) {
      case 'fireRate':
        p.fireBoost = apply ? buff.multiplier : 1;
        if (apply) p.fireBoostTimer = this.overdriveDuration;
        break;
      case 'dashSpeed':
        p.dashCd = apply ? p.dashCd * buff.multiplier : p.dashCd / buff.multiplier;
        break;
      case 'shield':
        if (apply) {
          p.shieldTimer = this.overdriveDuration;
          p.maxShieldHp = buff.shieldHp;
          p.shieldHp = buff.shieldHp;
        } else {
          p.shieldTimer = 0;
          p.shieldHp = 0;
        }
        break;
      case 'damage':
        p.damageBoost = apply ? buff.multiplier : 1;
        if (apply) p.damageBoostTimer = this.overdriveDuration;
        break;
      case 'moveSpeed':
        p.speedBoost = apply ? buff.multiplier : 1;
        if (apply) p.speedBoostTimer = this.overdriveDuration;
        break;
      case 'energyRegen':
        // Handled in player update by checking overdriveActive
        break;
    }
  }
  
  /** Spawn a burst projectile in a direction. */
  spawnBurstProjectile(angle, damage) {
    if (!this.entityCap.canSpawnEnemyBullet()) return;
    this.entityCap.registerEnemyBullet();
    this.enemyBullets.push({
      kind: "burst",
      x: this.player.centerX,
      y: this.player.centerY,
      vx: Math.cos(angle) * 400,
      vy: Math.sin(angle) * 400,
      w: 12,
      h: 12,
      damage: Math.round(damage),
      life: 1.5,
      color: "#ffd166",
      pierce: true,
    });
  }
  
  /** Spawn a homing projectile toward a target. */
  spawnHomingProjectile(target, damage) {
    if (!this.entityCap.canSpawnEnemyBullet()) return;
    this.entityCap.registerEnemyBullet();
    this.enemyBullets.push({
      kind: "homing",
      x: this.player.centerX,
      y: this.player.centerY,
      vx: 0,
      vy: 0,
      w: 16,
      h: 16,
      damage: Math.round(damage),
      life: 3.0,
      target: target,
      speed: 350,
      color: "#ffd166",
      pierce: false,
    });
  }
  
  /** Spawn a homing projectile from an angle. */
  spawnHomingProjectileFromAngle(angle, damage) {
    if (!this.entityCap.canSpawnEnemyBullet()) return;
    this.entityCap.registerEnemyBullet();
    this.enemyBullets.push({
      kind: "homing_angle",
      x: this.player.centerX,
      y: this.player.centerY,
      vx: Math.cos(angle) * 350,
      vy: Math.sin(angle) * 350,
      w: 14,
      h: 14,
      damage: Math.round(damage),
      life: 2.5,
      targetAngle: angle,
      color: "#ffd166",
      pierce: false,
    });
  }
  
  /** Spawn a rail projectile toward a target. */
  spawnRailProjectile(angle, damage) {
    if (!this.entityCap.canSpawnEnemyBullet()) return;
    this.entityCap.registerEnemyBullet();
    this.enemyBullets.push({
      kind: "rail",
      x: this.player.centerX,
      y: this.player.centerY,
      vx: Math.cos(angle) * 800,
      vy: Math.sin(angle) * 800,
      w: 8,
      h: 8,
      damage: Math.round(damage),
      life: 1.0,
      armorBreak: true,
      pierce: true,
      color: "#4be3ff",
    });
  }
  
  /** Spawn a plasma pool at a location. */
  spawnPlasmaPool(x, y, damage, radius = 48, duration = 3.0) {
    this.movers.push({
      x: x - radius,
      y: y - radius,
      w: radius * 2,
      h: radius * 2,
      type: "plasmaPool",
      damage: damage,
      life: duration,
      color: "#a78bfa",
    });
  }
  
  /** Spawn a plasma beam. */
  spawnPlasmaBeam(angle, damage) {
    if (!this.entityCap.canSpawnEnemyBullet()) return;
    this.entityCap.registerEnemyBullet();
    this.enemyBullets.push({
      kind: "plasmaBeam",
      x: this.player.centerX,
      y: this.player.centerY,
      vx: Math.cos(angle) * 500,
      vy: Math.sin(angle) * 500,
      w: 20,
      h: 20,
      damage: Math.round(damage),
      life: 2.0,
      color: "#a78bfa",
      pierce: true,
    });
  }
  
  /** Spawn homing plasma. */
  spawnHomingPlasma(angle, damage) {
    if (!this.entityCap.canSpawnEnemyBullet()) return;
    this.entityCap.registerEnemyBullet();
    this.enemyBullets.push({
      kind: "homingPlasma",
      x: this.player.centerX,
      y: this.player.centerY,
      vx: Math.cos(angle) * 300,
      vy: Math.sin(angle) * 300,
      w: 18,
      h: 18,
      damage: Math.round(damage),
      life: 4.0,
      color: "#a78bfa",
      pierce: false,
    });
  }
  
  /** Spawn rail to specific target. */
  spawnRailToTarget(target, damage) {
    if (!this.entityCap.canSpawnEnemyBullet()) return;
    this.entityCap.registerEnemyBullet();
    const angle = Math.atan2(target.y + target.h/2 - this.player.centerY, target.x + target.w/2 - this.player.centerX);
    this.enemyBullets.push({
      kind: "rail",
      x: this.player.centerX,
      y: this.player.centerY,
      vx: Math.cos(angle) * 1000,
      vy: Math.sin(angle) * 1000,
      w: 10,
      h: 10,
      damage: Math.round(damage),
      life: 1.0,
      armorBreak: true,
      pierce: true,
      color: "#4be3ff",
    });
  }

  /** Handle dashStrike ability: damages enemies the player dashes through. */
  handleDashStrike() {
    if (!this.player.dashStrikeActive) return;
    const rank = this.player.abilityRank("dashStrike");
    if (rank >= 1) {
      const damage = (rank >= 2 ? 24 : 16) * this.abilityMult();
      const rect = { x: this.player.x, y: this.player.y, w: this.player.w, h: this.player.h };
      this.enemies.forEach((enemy) => {
        if (!enemy.alive) return;
        if (overlaps(rect, enemy)) {
          this.hitEnemy(enemy, damage, this.player.centerX, this.player.centerY);
        }
      });
      if (this.boss && this.boss.active && overlaps(rect, this.boss)) {
        const wasVulnerable = this.boss.vulnerable;
        this.boss.damage(damage, this);
        if (wasVulnerable) this.hitBoss(this.player.centerX, this.player.centerY);
      }
      // Visual feedback
      playSFX("abilityActivate", "dashStrike");
      createBurst(this.player.centerX, this.player.centerY, "#ffd166", 12, 180, 0.4, true);
      createSlashTrail(this.player.centerX, this.player.centerY, this.player.facing > 0 ? 0 : Math.PI, "#ffd166", 40, 0.15);
      burst(this.effects, this.player.centerX, this.player.centerY, { count: 8, color: "#ffd166", speed: 150, life: 0.3 });
    }
  }

  attractPickup(item, dt) {
    const rank = Number(this.abilities.magnet) || 0;
    if (!rank) return;
    const dx = this.player.centerX - item.x;
    const dy = this.player.centerY - item.y;
    const distance = Math.hypot(dx, dy);
    const radius = rank >= 2 ? 220 : 128;
    const speed = rank >= 2 ? 280 : 190;
    if (distance < radius && distance > 4) {
      item.x += (dx / distance) * speed * dt;
      item.y += (dy / distance) * speed * dt;
    }
  }

  /** Shared Void-weapon explosion: visual + area damage (optionally excluding targets already hit). */
  voidExplosionAt(x, y, radius, damage, exclude = null, color = "#c084fc") {
    this.explosions.push({ x, y, radius, life: 0.36, max: 0.36 });
    this.damageArea({ x: x - radius, y: y - radius, w: radius * 2, h: radius * 2 }, damage, x, y, exclude);
    burst(this.effects, x, y, { count: 18, color, speed: 200, life: 0.45 });
    ring(this.effects, x, y, radius, color, 0.3);
    shake(this.effects, 5);
    sfx("explode");
  }

  detonate(bullet) {
    const radius = bullet.explosionRadius || 36;
    const damage = bullet.damage || 6;
    this.explosions.push({ x: bullet.x, y: bullet.y, radius, life: 0.36, max: 0.36 });
    this.damageArea({ x: bullet.x - radius, y: bullet.y - radius, w: radius * 2, h: radius * 2 }, damage, bullet.x, bullet.y);
    // Apocalypse: leave a lingering damaging rift field at the impact point.
    if (bullet.lingeringField) {
      this.energyFields.push({
        x: bullet.x, y: bullet.y,
        radius: bullet.lingeringField.radius,
        life: bullet.lingeringField.duration,
        max: bullet.lingeringField.duration,
        dps: bullet.lingeringField.dps,
        tick: 0,
        color: bullet.color || "#c084fc",
      });
    }
    // Ragnarok: schedule delayed secondary explosions around the impact.
    if (bullet.meteorSecondaries) {
      const offsets = [[-52, -24], [44, -38], [10, 34]];
      offsets.slice(0, bullet.meteorSecondaries).forEach(([dx, dy], i) => {
        this.delayedExplosions.push({
          x: bullet.x + dx, y: bullet.y + dy,
          radius: 38,
          damage: Math.round((bullet.damage || 36) * 0.6),
          t: 0.18 + i * 0.16,
          color: bullet.color || "#f97316",
        });
      });
    }
    // Signature: shockwaveSlam (Sunhammer) — shockwave hits all grounded enemies in radius.
    if (bullet.signature === "shockwaveSlam") {
      this.enemies.forEach((enemy) => {
        if (enemy.alive && Math.hypot(enemy.x + enemy.w / 2 - bullet.x, enemy.y + enemy.h / 2 - bullet.y) <= radius) {
          this.hitEnemy(enemy, damage, bullet.x, bullet.y);
        }
      });
      if (this.boss && this.boss.active && Math.hypot(this.boss.x + this.boss.w / 2 - bullet.x, this.boss.y + this.boss.h / 2 - bullet.y) <= radius) {
        this.boss.damage(damage, this);
      }
    }
    burst(this.effects, bullet.x, bullet.y, { count: 20, color: bullet.color || "#7af6c8", speed: 200, life: 0.5 });
    ring(this.effects, bullet.x, bullet.y, radius, bullet.color || "#9bf7d3", 0.3);
    shake(this.effects, 5);
    this.hitstop = Math.max(this.hitstop, 0.05);
    sfx("explode");
  }

  updateTriggers(dt) {
    this.updateBossPickups(dt);

    this.checkpoints.forEach((cp) => {
      if (cp.active) cp.anim = Math.min(1, cp.anim + dt * 3);
      const rect = { x: cp.x - 22, y: cp.y - 150, w: 44, h: 150 };
      if (!cp.active && overlaps(rect, this.player)) {
        this.checkpoints.forEach((other) => {
          other.active = other.index === cp.index;
          other.anim = other.index === cp.index ? 0 : other.anim;
        });
        this.checkpointIndex = cp.index;
        playSFX("checkpoint");
        createPickupGlint(cp.x, cp.y - 30, "#4be3ff", 1.0);
        createBurst(cp.x, cp.y - 30, "#4be3ff", 18, 120, 0.6, true);
        createShockRing(cp.x, cp.y - 30, "#4be3ff", 80, 0.6);
        sfx("checkpoint");
        burst(this.effects, cp.x, cp.y - 30, { count: 10, color: "#4be3ff", speed: 100, life: 0.5 });
        // Void Mode: flags still animate, but no checkpoint is persisted.
        if (!this.isVoid) this.hooks.onCheckpoint(cp.index);
        this.pushHud(true);
      }
    });

    this.shardEntities.forEach((shard) => {
      if (shard.taken) return;
      this.attractPickup(shard, dt);
      const rect = { x: shard.x - 11, y: shard.y - 11, w: 22, h: 22 };
      if (overlaps(rect, this.player)) {
        shard.taken = true;
        this.runShards[shard.i] = true;
        this.stars[shard.i] = true;
        playSFX("pickup");
        playSFX("shardReveal");
        createPickupGlint(shard.x, shard.y, this.level.accent, 1.0);
        createBurst(shard.x, shard.y, this.level.accent, 24, 150, 0.6, true);
        createShockRing(shard.x, shard.y, this.level.accent, 60, 0.5);
        burst(this.effects, shard.x, shard.y, { count: 18, color: this.level.accent, speed: 130, life: 0.6 });
        ring(this.effects, shard.x, shard.y, 26, this.level.accent, 0.34);
        addFlash(this.effects, shard.x, shard.y, 22, this.level.accent);
        this.hitstop = Math.max(this.hitstop, 0.04);
        this.hooks.onStar(shard.i, [...this.stars]);
        this.pushHud(true);
      }
    });

    this.riftEntities.forEach((rift) => {
      if (rift.taken) return;
      const rect = { x: rift.x - 13, y: rift.y - 13, w: 26, h: 26 };
      if (overlaps(rect, this.player)) {
        rift.taken = true;
        this.riftsTakenThisRun += 1;
        this.hooks.onRift(rift.i);
        playSFX("pickup");
        playSFX("shardReveal");
        createPickupGlint(rift.x, rift.y, "#c084fc", 1.0);
        createBurst(rift.x, rift.y, "#c084fc", 28, 170, 0.7, true);
        createShockRing(rift.x, rift.y, "#c084fc", 70, 0.5);
        burst(this.effects, rift.x, rift.y, { count: 20, color: "#c084fc", speed: 140, life: 0.6 });
        ring(this.effects, rift.x, rift.y, 30, "#c084fc", 0.4);
        addFlash(this.effects, rift.x, rift.y, 26, "#c084fc");
        this.hitstop = Math.max(this.hitstop, 0.05);
        this.pushHud(true);
      }
    });

    this.coinEntities.forEach((coin) => {
      if (coin.taken) return;
      this.attractPickup(coin, dt);
      if (overlaps({ x: coin.x - 11, y: coin.y - 11, w: 22, h: 22 }, this.player)) {
        coin.taken = true;
        this.coinsTaken += 1;
        this.hooks.onCoin(coin.i);
        playSFX("coin");
        createPickupGlint(coin.x, coin.y, "#ffd166", 0.8);
        createBurst(coin.x, coin.y, "#ffd166", 16, 150, 0.5, true);
        burst(this.effects, coin.x, coin.y, { count: 12, color: "#ffd166", speed: 130, life: 0.45 });
        ring(this.effects, coin.x, coin.y, 18, "#ffd166", 0.26);
        this.pushHud(true);
      }
    });

    this.ammoEntities.forEach((crate) => {
      if (crate.taken) return;
      this.attractPickup(crate, dt);
      if (overlaps({ x: crate.x - 11, y: crate.y - 17, w: 22, h: 20 }, this.player)) {
        crate.taken = true;
        Object.keys(this.ammo).forEach((id) => {
          const max = this.ammoMax(id);
          this.ammo[id] = Math.min(max, this.ammo[id] + Math.round(max * 0.5));
        });
        playSFX("pickup");
        createPickupGlint(crate.x, crate.y, "#4be3ff", 0.8);
        createBurst(crate.x, crate.y, "#4be3ff", 14, 130, 0.4, true);
        sfx("checkpoint");
        burst(this.effects, crate.x, crate.y, { count: 10, color: "#4be3ff", speed: 120, life: 0.4 });
        this.pushHud(true);
      }
    });

    this.fruitEntities.forEach((fruit) => {
      if (fruit.taken) return;
      this.attractPickup(fruit, dt);
      if (overlaps({ x: fruit.x - 12, y: fruit.y - 12, w: 24, h: 24 }, this.player)) {
        fruit.taken = true;
        this.player.applyFruitPowerup(fruit.powerup);
        playSFX("pickup");
        createPickupGlint(fruit.x, fruit.y, fruit.powerup.color, 0.8);
        createBurst(fruit.x, fruit.y, fruit.powerup.color, 16, 160, 0.5, true);
        burst(this.effects, fruit.x, fruit.y, { count: 12, color: fruit.powerup.color, speed: 150, life: 0.5 });
        ring(this.effects, fruit.x, fruit.y, 20, fruit.powerup.color, 0.3);
        this.pushHud(true);
      }
    });

    this.tutorials.forEach((tutorial) => {
      if (tutorial.done) return;
      const rect = { x: tutorial.x * TILE, y: tutorial.y * TILE, w: tutorial.w * TILE, h: tutorial.h * TILE };
      if (overlaps(rect, this.player) && !this.narrativeOpen) {
        tutorial.done = true;
        this.narrativeOpen = true;
        this.hooks.onNarrative({ title: tutorial.title, text: tutorial.text });
      }
    });

    if (this.player.invuln <= 0) {
      const hitBySpike = this.spikes.some((spike) => overlaps(spike, this.player));
      const hitByBossSpike = this.bossPlatforms.some(
        (mover) => mover.spikeActive && overlaps({ x: mover.x, y: mover.y - 12, w: mover.w, h: 12 }, this.player)
      );
      const hitByTrap = this.traps.some((trap) => trap.active && overlaps(trap, this.player));
      if (hitBySpike || hitByBossSpike || hitByTrap) this.hurtBySpike();

      // Enemy contact damage
      this.enemies.forEach((enemy) => {
        if (!enemy.alive || enemy.dying) return;
        if (enemy.contactDamage <= 0) return;
        if (enemy.contactCooldown > 0) return;
        if (overlaps(enemy, this.player)) {
          this.hurtPlayer(enemy.contactDamage, enemy.x + enemy.w / 2);
          enemy.contactCooldown = 0.5; // 0.5s cooldown between contact damage
        }
      });
    }

    this.saws.forEach((saw) => {
      if (this.player.invuln > 0) return;
      const rect = { x: saw.cx - saw.r * 0.6, y: saw.cy - saw.r * 0.6, w: saw.r * 1.2, h: saw.r * 1.2 };
      if (overlaps(rect, this.player)) {
        this.hurtPlayer(SPIKE_DAMAGE, saw.cx);
        shake(this.effects, 5);
        spark(this.effects, this.player.centerX, this.player.centerY, -this.player.facing, { color: "#ff6b6b", count: 10 });
      }
    });

    // Bounce pads: touching one from above launches the player upward.
    this.bouncePads.forEach((pad) => {
      if (pad.cd > 0) pad.cd -= dt;
      const rect = { x: pad.x, y: pad.y - 4, w: pad.w, h: pad.h + 8 };
      if (pad.cd <= 0 && this.player.vy >= 0 && overlaps(rect, this.player)) {
        this.player.vy = ENVIRONMENT.bounceVelocity; // launch up
        this.player.onGround = false;
        pad.cd = ENVIRONMENT.bounceCooldown; // brief retrigger lockout
        sfx("jump");
        ring(this.effects, pad.x + 8, pad.y, 16, "#7af6c8", 0.25);
      }
    });

    if (this.player.y > VIEW_H + 90) this.killPlayer();

    if (this.exitActive && !this.finished) {
      const exitRect = { x: this.level.exit[0] * TILE - 18, y: this.level.exit[1] * TILE - 46, w: 36, h: 46 };
      if (overlaps(exitRect, this.player)) this.finishStage();
    }

    // Boss trigger: horizontal entrance seal for stages with sealed arena (two-part or three-part)
    const hasSealedArena = this.level.boss &&
      typeof this.level.boss.x === "number" &&
      this.level.entranceSealX;
    if (
      hasSealedArena &&
      !this.bossTriggered &&
      this.player.centerX >= this.level.entranceSealX * TILE &&
      this.player.vx > 0
    ) {
      this.triggerBoss();
    }

    // Campaign boss trigger: player drops into arena (legacy single-arena stages without sealed entrance)
    if (
      !hasSealedArena &&
      this.level.boss &&
      typeof this.level.boss.x === "number" &&
      !this.bossTriggered &&
      this.player.centerY >= this.level.boss.triggerY * TILE &&
      this.player.centerX >= this.level.boss.dropMinX * TILE &&
      this.player.centerX <= this.level.boss.dropMaxX * TILE &&
      (this.player.vy > 0 || !this._wasInBossDropZone)
    ) {
      this.triggerBoss();
    }
    // Challenge boss rush: trigger immediately (no approach section)
    if (
      this.challenge?.boss &&
      !this.bossTriggered &&
      this.boss
    ) {
      this.triggerBoss();
    }
    this._wasInBossDropZone =
      this.level.boss &&
      typeof this.level.boss.x === "number" &&
      this.player.centerX >= this.level.boss.dropMinX * TILE &&
      this.player.centerX <= this.level.boss.dropMaxX * TILE &&
      this.player.centerY >= this.level.boss.triggerY * TILE;

    if (this.grandGem?.visible && !this.grandGem.taken) {
      this.attractPickup(this.grandGem, dt);
      if (overlaps({ x: this.grandGem.x - 13, y: this.grandGem.y - 13, w: 26, h: 26 }, this.player)) {
        this.grandGem.taken = true;
        this.runShards[0] = true;
        this.stars[0] = true;
        sfx("star");
        burst(this.effects, this.grandGem.x, this.grandGem.y, { count: 28, color: "#ffd166", speed: 170, life: 0.7 });
        ring(this.effects, this.grandGem.x, this.grandGem.y, 36, "#ffd166", 0.45);
        addFlash(this.effects, this.grandGem.x, this.grandGem.y, 30, "#ffd166");
        this.hooks.onStar(0, [...this.stars]);
        this.pushHud(true);
      }
    }
  }

  hurtBySpike() {
    const dealt = this.hurtPlayer(SPIKE_DAMAGE, this.player.centerX - 1);
    if (!dealt) return;
    shake(this.effects, 5);
    spark(this.effects, this.player.centerX, this.player.y + this.player.h, -this.player.facing, { color: "#ff6b6b", count: 12 });
    burst(this.effects, this.player.centerX, this.player.y + this.player.h, {
      count: 8,
      color: "#ff6b6b",
      speed: 120,
      life: 0.35,
    });
  }

  sparkAt(x, y, dir, color) {
    spark(this.effects, x, y, dir, { color, count: 8 });
  }

  killPlayer() {
    if (this.respawning || this.finished) return;
    this.player.dead = false;
    this.deaths += 1;
    this.lives -= 1;
    this.player.health = 0;
    sfx("hurt");
    shake(this.effects, 7);
    burst(this.effects, this.player.centerX, this.player.centerY, {
      count: 20,
      color: "#ff6b6b",
      speed: 170,
      life: 0.6,
    });
    if (this.lives <= 0) {
      this.lives = 0;
      this.pushHud(true);
      this.finished = true;
      this.hooks.onOutOfLives({ stage: this.level.id });
      return;
    }
    if (this.bossTriggered && !this.bossDefeated) this.resetBossEncounter();
    this.respawning = true;
    this.respawnTimer = 0.6;
    this.player.vx = 0;
    this.player.vy = 0;
    this.pushHud(true);
  }

  triggerBoss() {
    this.bossTriggered = true;
    this.bossFruitSpawnTimer = 12;
    this.bossAmmoSpawnTimer = 18;
    this.controlLocked = false;
    this.cutsceneTimer = 0;
    this.world.closeDoor();
    this.doorProgress = 0.02;
    this.camera.locked = true;
    // Campaign boss: use cameraX from level data. Challenge boss: center on boss.
    // Clamp to arena bounds (invisible walls) so camera stays in arena during fight
    let camTarget;
    if (typeof this.level.boss?.cameraX === "number") {
      camTarget = this.level.boss.cameraX;
    } else if (this.boss) {
      camTarget = this.boss.x + this.boss.w / 2 - VIEW_W / 2;
    }
    if (this.level.boss && this.level.boss.arenaMinX !== undefined) {
      const leftBound = this.level.boss.arenaMinX * TILE;
      const rightBound = this.level.boss.arenaMaxX * TILE - VIEW_W;
      camTarget = clamp(camTarget, leftBound, rightBound);
    } else {
      camTarget = clamp(camTarget, 0, this.level.width * TILE - VIEW_W);
    }
    this.camera.target = camTarget;
    this.player.vx = 0;
    this.boss.activate(true);
    playSFX("bossIntro");
    setDucking(true, 0.3, 2.0);
    createBurst(this.player.centerX, this.player.centerY, "#ff3d8b", 30, 200, 0.8, true);
    createShockRing(this.player.centerX, this.player.centerY, "#ff3d8b", 120, 0.8);
    createVignette(0.8, "#ff3d8b", 0.5);
    sfx("door");
    shake(this.effects, 7);
    this.pushHud(true);
  }

  resetBossEncounter() {
    // Recreate boss using the same method as initial spawn
    if (typeof this.level.boss.x === "number" && typeof this.level.boss.y === "number") {
      this.boss = this.createBoss();
    } else if (this.challenge?.boss) {
      this.boss = this.createBossFromLevel(this.challenge.boss);
    }
    this.bossTriggered = false;
    this._wasInBossDropZone = false;
    this.bossDefeated = false;
    this.phaseAlertTimer = 0;
    this.bossPlatforms = [];
    this.movers = this.movers.filter((mover) => !mover.bossHazard);
    this.enemies = this.enemies.filter((enemy) => !this.bossShieldAdds.includes(enemy));
    this.bossShieldAdds = [];
    this.world.openDoor();
    this.doorProgress = 0;
    this.camera.locked = false;
    this.bullets = [];
    this.blades = [];
    this.explosions = [];
    this.enemyBullets = [];
    this.shockwaves = [];
    this.energyFields = [];
    this.delayedExplosions = [];
    this.beamRamp.clear();
  }

  onBossDefeated() {
    if (this.bossDefeated) return;
    this.bossDefeated = true;
    if (this.arcade) this.hooks.onScore(500);
    if (this.grandGem) this.grandGem.visible = true;
    this.exitActive = true;
    this.world.openDoor();
    this.camera.locked = false;
    playSFX("levelComplete");
    setDucking(false);
    createBurst(this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, "#ff3d8b", 50, 250, 1.0, true);
    createShockRing(this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, "#ff3d8b", 200, 1.0);
    createVignette(1.0, "#ff3d8b", 0.6);
    sfx("clear");
    shake(this.effects, 9);
    this.hitstop = Math.max(this.hitstop, 0.12);
    burst(this.effects, this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, {
      count: 40,
      color: "#ff3d8b",
      speed: 220,
      life: 0.9,
    });
    addFlash(this.effects, this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, 70, "#ffffff");
  }

  // --- phase two helpers ---------------------------------------------------
  bossPhaseTwo(boss) {
    this.phaseAlertTimer = 2.4;
    this.spawnBossPlatforms();
    playSFX("bossHit");
    playSFX("abilityActivate", "phase");
    setDucking(true, 0.4, 1.5);
    createBurst(boss.x + boss.w / 2, boss.y + boss.h / 2, "#ff9f45", 40, 280, 1.0, true);
    createShockRing(boss.x + boss.w / 2, boss.y + boss.h / 2, "#ff9f45", 150, 0.8);
    createVignette(0.9, "#ff9f45", 0.5);
    sfx("clear");
    shake(this.effects, 14);
    this.hitstop = Math.max(this.hitstop, 0.18);
    addFlash(this.effects, boss.x + boss.w / 2, boss.y + boss.h / 2, 92, "#ff9f45");
    burst(this.effects, boss.x + boss.w / 2, boss.y + boss.h / 2, {
      count: 34,
      color: "#ff9f45",
      speed: 240,
      life: 0.9,
    });
    this.pushHud(true);
  }

  bossPhaseThree(boss) {
    this.phaseAlertTimer = 3.5;
    this.bossShieldAdds = [];
    this.enemyBullets = [];
    playSFX("bossHit");
    playSFX("abilityActivate", "resonanceBurst");
    setDucking(true, 0.3, 2.0);
    createBurst(boss.x + boss.w / 2, boss.y + boss.h / 2, "#a78bfa", 60, 300, 1.2, true);
    createShockRing(boss.x + boss.w / 2, boss.y + boss.h / 2, "#a78bfa", 200, 1.0);
    createVignette(1.0, "#a78bfa", 0.6);
    burst(this.effects, boss.x + boss.w / 2, boss.y + boss.h / 2, { count: 54, color: "#a78bfa", speed: 260, life: 1.1 });
    ring(this.effects, boss.x + boss.w / 2, boss.y + boss.h / 2, 120, "#7af6c8", 0.7);
    addFlash(this.effects, boss.x + boss.w / 2, boss.y + boss.h / 2, 90, "#a78bfa");
    shake(this.effects, 14);
    sfx("explode");
    this.pushHud(true);
  }

  spawnBossPlatforms() {
    if (this.bossPlatforms.length) return;
    const arenaOffset = this.level.boss.arenaMinX - 14;
    this.bossPlatforms = [
      { x: 20, y: 12, axis: "x", range: 2, speed: 0.8, phase: 0, spikeTimer: 1.2 },
      { x: 31, y: 8, axis: "y", range: 1, speed: 1, phase: Math.PI / 2, spikeTimer: 2.4 },
    ].map((config) => ({
      baseX: (config.x + arenaOffset) * TILE,
      baseY: config.y * TILE,
      x: (config.x + arenaOffset) * TILE,
      y: config.y * TILE,
      w: TILE * 3,
      h: 10,
      axis: config.axis,
      range: config.range * TILE,
      speed: config.speed,
      phase: config.phase,
      bossHazard: true,
      spikeTimer: config.spikeTimer,
      spikeActive: false,
      dx: 0,
      dy: 0,
    }));
    this.movers.push(...this.bossPlatforms);
  }

  activateBossShield() {
    if (!this.boss) return;
    const minX = this.level.boss.arenaMinX + 1;
    const maxX = this.level.boss.arenaMaxX;
    const left = clamp(Math.floor(this.boss.x / TILE) - 3, minX, maxX - 2);
    const right = clamp(Math.floor((this.boss.x + this.boss.w) / TILE) + 2, minX, maxX - 2);
    this.bossShieldAdds = [left, right].map((tx) =>
      this.applyDifficultyToEnemy(new Enemy(tx, 15, minX, maxX, "standard"))
    );
    this.enemies.push(...this.bossShieldAdds);
    this.pushHud(true);
  }

  teleportFlash(boss) {
    const cx = boss.x + boss.w / 2;
    const cy = boss.y + boss.h / 2;
    burst(this.effects, cx, cy, { count: 20, color: "#ff3d8b", speed: 190, life: 0.5 });
    ring(this.effects, cx, cy, 42, "#ff3d8b", 0.3);
    shake(this.effects, 6);
  }

  // orbital rain: bolts fall from the ceiling around the player
  fireRain(boss, player) {
    const x = clamp(player.centerX + (Math.random() - 0.5) * 240, 8, this.level.width * TILE - 8);
    this.enemyBullets.push({ kind: "enemy", bossAttack: true, x, y: 6, vx: 0, vy: 240, r: 5, life: 5, damage: Math.round(4 * 0.6) });
    addFlash(this.effects, x, 10, 18, "#ff9f45");
  }

  // aimed fan: a single bolt straight at the player, three times per attack
  fireAimed(boss, player) {
    const originX = boss.x + boss.w / 2;
    const originY = boss.y + boss.h * 0.45;
    const angle = Math.atan2(player.centerY - originY, player.centerX - originX);
    this.enemyBullets.push({
      kind: "enemy",
      bossAttack: true,
      x: originX,
      y: originY,
      vx: Math.cos(angle) * 265,
      vy: Math.sin(angle) * 265,
      r: 5,
      life: 4,
      damage: Math.round(4 * 0.6),
    });
    addFlash(this.effects, originX, originY, 22, "#ff9f45");
    shake(this.effects, 2);
  }

  fireVoidWave(boss, player) {
    const originX = boss.x + boss.w / 2;
    const originY = boss.y + boss.h - 10;
    const angle = Math.atan2(player.centerY - originY, player.centerX - originX);
    [-0.28, 0, 0.28].forEach((offset) => {
      const a = angle + offset;
      this.enemyBullets.push({ kind: "enemy", bossAttack: true, x: originX, y: originY, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210 - 40, r: 7, life: 3.2, damage: Math.round(4 * 0.6) });
    });
    addFlash(this.effects, originX, originY, 28, "#7af6c8");
    shake(this.effects, 3);
  }

  fireGravityWell(boss, player) {
    const x = clamp(player.centerX, this.camera.x + 30, this.camera.x + VIEW_W - 30);
    this.enemyBullets.push({ kind: "enemy", bossAttack: true, x, y: 6, vx: 0, vy: 175, r: 10, life: 5, damage: Math.round(4 * 0.6) });
    playSFX("abilityActivate", "gravityWell");
    createBurst(x, 24, "#a78bfa", 20, 180, 0.5, true);
    createShockRing(x, 24, "#a78bfa", 100, 0.6);
    createVignette(0.6, "#a78bfa", 0.4);
    ring(this.effects, x, 24, 18, "#a78bfa", 0.25);
  }

  fireSpread(boss, player) {
    const originX = boss.x + boss.w / 2;
    const originY = boss.y + boss.h * 0.45;
    const angle = Math.atan2(player.centerY - originY, player.centerX - originX);
    [-0.52, -0.26, 0, 0.26, 0.52].forEach((offset) => {
      const a = angle + offset;
      this.enemyBullets.push({
        kind: "enemy",
        bossAttack: true,
        x: originX,
        y: originY,
        vx: Math.cos(a) * 165,
        vy: Math.sin(a) * 165,
        r: 6,
        life: 4,
        damage: Math.round(4 * 0.6),
      });
    });
    addFlash(this.effects, originX, originY, 26, "#ff3d8b");
    shake(this.effects, 3);
  }

  groundPound(boss) {
    const groundY = boss.y + boss.h;
    this.shockwaves.push({ x: boss.x + boss.w / 2, y: groundY, dir: -1, r: 26, life: 2 });
    this.shockwaves.push({ x: boss.x + boss.w / 2, y: groundY, dir: 1, r: 26, life: 2 });
    burst(this.effects, boss.x + boss.w / 2, groundY, { count: 18, color: "#ff3d8b", speed: 180, life: 0.5 });
    addFlash(this.effects, boss.x + boss.w / 2, groundY, 44, "#ff3d8b");
    shake(this.effects, 10);
    sfx("explode");
  }

  dust(x, y, dir) {
    dustFx(this.effects, x, y, dir);
  }

  finishStage() {
    if (this.finished) return;
    this.finished = true;
    const noDeath = this.deaths === 0;
    if (noDeath && this.level.id !== 10) this.stars[5] = true;
    sfx("clear");
    burst(this.effects, this.player.centerX, this.player.centerY, { count: 30, color: "#ffd166", speed: 180, life: 0.8 });
    this.hooks.onComplete({
      stage: this.level.id,
      stars: [...this.stars],
      shards: [...this.runShards],
      collected: this.runShards.filter(Boolean).length,
      noDeath,
      deaths: this.deaths,
      lives: this.lives,
      coins: this.coinsTaken,
      coinsTotal: this.coinsTotal,
      health: this.player.health,
      ammo: { ...this.ammo },
      // Void Mode payload (story ranking + Rift persistence in Stage.jsx)
      isVoid: this.isVoid,
      difficulty: this.difficulty,
      gameMode: this.gameMode,
      damageTaken: Math.round(this.damageTaken || 0),
      maxHealth: this.maxHealth,
      kills: this.killCount || 0,
      riftsTaken: this.riftsTakenThisRun || 0,
      riftsTotal: this.riftsTotalStage || 0,
      riftsCollectedBefore: this.riftsCollectedBefore || 0,
      riftIndices: this.riftEntities.filter((r) => r.taken).map((r) => r.i),
    });
  }

  snapCamera() {
    if (this.camera.locked) {
      this.camera.x = this.camera.target;
      return;
    }
    this.camera.x = clamp(this.player.centerX - VIEW_W / 2, 0, Math.max(0, this.level.width * TILE - VIEW_W));
  }

  updateCamera(dt) {
    if (this.camera.locked) {
      // When camera is locked (boss fight), constrain to arena bounds
      if (this.level.boss && this.level.boss.arenaMinX !== undefined) {
        const leftBound = this.level.boss.arenaMinX * TILE;
        const rightBound = this.level.boss.arenaMaxX * TILE - VIEW_W;
        this.camera.target = clamp(this.camera.target, leftBound, rightBound);
      }
      this.camera.x += (this.camera.target - this.camera.x) * Math.min(1, dt * 6);
      this.updateVisibilityDamage(dt);
      return;
    }
    // Detect if player is in boss arena (past entrance seal) for vertical camera lock during fight
    const inArena = this.level.boss &&
      this.level.entranceSealX &&
      this.player.centerX >= this.level.entranceSealX * TILE;

    // Look-ahead shifts the camera a little in the direction the player faces,
    // so you can see where you are heading (distance from FEEL_TUNING).
    const lookahead = this.player.facing * FEEL_TUNING.cameraLookahead;
    // Vertical look-ahead: lower the camera to show more headroom when jumping,
    // and raise it slightly when falling to show landing zone.
    const verticalLookahead = FEEL_TUNING.cameraVerticalLookahead;
    const vy = this.player.velY;
    let verticalOffset = 0;
    if (vy < -80) {
      // Rising fast - show more above
      verticalOffset = -verticalLookahead;
    } else if (vy > 150) {
      // Falling fast - show more below
      verticalOffset = verticalLookahead * 0.5;
    } else if (vy < 0) {
      // Rising slowly - small headroom
      verticalOffset = -verticalLookahead * 0.3;
    }
    // When player has entered arena but boss not yet triggered, clamp camera to arena bounds
    const arenaClamped = this.level.boss && this.level.entranceSealX && this.level.exitSealX &&
      this.player.centerX >= this.level.entranceSealX * TILE && !this.bossTriggered;
    const leftClamp = arenaClamped ? this.level.entranceSealX * TILE : 0;
    const rightClamp = arenaClamped 
      ? Math.max(leftClamp, this.level.exitSealX * TILE - VIEW_W) 
      : Math.max(0, this.level.width * TILE - VIEW_W);
    const target = clamp(
      this.player.centerX - VIEW_W / 2 + lookahead,
      leftClamp,
      rightClamp
    );
    // Vertical target: center player vertically with offset
    // In boss arena during fight, lock camera vertically to arena floor
    let targetY;
    if (inArena && this.bossTriggered && !this.bossDefeated) {
      // Lock camera vertically in arena during boss fight
      targetY = 0;
    } else {
      targetY = clamp(
        this.player.centerY - VIEW_H / 2 + verticalOffset,
        0,
        Math.max(0, (this.level.height || ROWS) * TILE - VIEW_H)
      );
    }
    const diff = target - this.camera.x;
    const diffY = targetY - this.camera.y;
    if (Math.abs(diff) < 0.6 && Math.abs(diffY) < 0.6) {
      this.camera.x = target;
      this.camera.y = targetY;
      this.updateVisibilityDamage(dt);
      return;
    }
    // Follow faster when far behind (catch up) and slower when close (smooth).
    const speed = Math.abs(diff) > FEEL_TUNING.cameraFastThreshold ? FEEL_TUNING.cameraFastSpeed : FEEL_TUNING.cameraSlowSpeed;
    this.camera.x += diff * Math.min(1, dt * speed);
    this.camera.y += diffY * Math.min(1, dt * speed);
    this.updateVisibilityDamage(dt);
  }

  updateVisibilityDamage(dt) {
    const screenX = this.player.centerX - this.camera.x;
    const screenY = this.player.centerY - this.camera.y;
    if (screenX < 8 || screenX > VIEW_W - 8 || screenY < 8 || screenY > VIEW_H - 8) {
      this.offscreenTime += dt;
      if (this.offscreenTime > 1) this.damageMult = Math.max(this.baseDamageMult * 0.25, this.damageMult - dt * this.baseDamageMult * 0.08);
    } else {
      this.offscreenTime = Math.max(0, this.offscreenTime - dt * 2);
      this.damageMult = Math.min(this.baseDamageMult, this.damageMult + dt * this.baseDamageMult * 0.03);
    }
  }

  buildHud() {
    const weaponType = this.weapons[this.slot];
    const def = WEAPONS[weaponType] || WEAPONS.buster;
    const perf = perfMonitor.getReport();
    return {
      stage: this.level.id,
      stageName: this.level.name,
      health: this.player.health,
      maxHealth: this.player.maxHealth,
      shards: this.stars.filter(Boolean).length,
      collected: this.runShards.filter(Boolean).length,
      totalShards: this.level.id === 10 ? 1 : 5,
      starCurrency: Boolean(this.level.starCurrency),
      accent: this.level.accent,
      lives: this.lives,
      deaths: this.deaths,
      weapon: weaponType,
      slot: this.slot,
      weapons: [...this.weapons],
      dual: this.dual,
      character: this.player.character,
      ammo: def.maxAmmo ? this.ammo[weaponType] : null,
      maxAmmo: def.maxAmmo ? this.ammoMax(weaponType) : null,
      ammoEmpty: Boolean(def.maxAmmo) && (this.ammo[weaponType] || 0) <= 0,
      infiniteAmmo: this.infiniteAmmo,
      reloadReady: this.reloadReady(),
      reloadsUsed: this.reloadsUsed,
      reloadLimit: this.reloadLimit(),
      reloadSkill: Boolean(this.abilities.magnet),
      reloadLabel: this.abilities.magnet ? "HEAL" : "RELOAD",
      coins: this.coinsTaken,
      coinsTotal: this.coinsTotal,
      challenge: Boolean(this.level.challenge),
      dashReady: this.player.dashCd <= 0,
      dashCooldownPct: this.player.dashCdMax > 0 ? this.player.dashCd / this.player.dashCdMax : 0,
      energy: Math.round(this.player.energy),
      maxEnergy: this.player.maxEnergy,
      // Charge shot gauge (replaces energy gauge visually)
      charge: Math.round(this.player.charge),
      maxCharge: this.player.maxCharge,
      isCharging: this.player.isCharging,
      // Void Gauge (locked until every Rift is collected and the Void Emblem earned)
      voidActive: this.player.voidActive,
      voidUnlocked: Boolean(this.voidGaugeUnlocked),
      voidCooldown: this.player.voidCooldown,
      voidHpPct: this.player.voidActive ? Math.round((this.player.health / this.player.maxHealth) * 100) : 0,
      // Void Mode / Rifts
      isVoid: this.isVoid,
      abilitiesDisabled: this.isVoid,
      oneLife: this.isVoid,
      difficulty: this.difficulty,
      gameMode: this.gameMode,
      riftsTaken: (this.riftsCollectedBefore || 0) + (this.riftsTakenThisRun || 0),
      riftsTotal: this.riftsTotalStage || 0,
      damageTaken: Math.round(this.damageTaken || 0),
      combo: this.player.combo,
      maxCombo: this.player.maxCombo,
      overdriveReady: this.player.energy >= 25,
      overdriveActive: this.overdriveActive,
      overdriveTimer: this.overdriveTimer,
      overdriveDuration: this.overdriveDuration,
      respawning: this.respawning,
      bossVisible: Boolean(this.boss && this.bossTriggered && !this.bossDefeated),
      bossHp: this.boss ? this.boss.hp : 0,
      bossMax: this.boss ? this.boss.maxHp : 1,
      bossPhase: this.boss?.phase || 1,
      phaseAlertLevel: this.boss?.phase || 2,
      ultimateBoss: Boolean(this.boss?.ultimate),
      bossShielded: Boolean(this.boss?.exoshield),
      bossTransitioning: Boolean(this.boss?.state === "phase-transition"),
      phaseAlert: this.phaseAlertTimer > 0,
      abilities: Object.keys(this.abilities).filter((key) => this.abilities[key]),
      fps: perf.fps,
      avgFrameTime: Math.round(perf.avgFrameTime * 10) / 10,
      activeEnemies: entityCap.activeEnemies,
      activeBullets: entityCap.activeBullets,
      activeEnemyBullets: entityCap.activeEnemyBullets,
      // Mini-map data
      playerX: this.player.x,
      playerY: this.player.y,
      levelWidth: this.level.width,
      levelHeight: this.level.height || ROWS * TILE,
      bossX: this.boss ? this.boss.x : null,
      bossY: this.boss ? this.boss.y : null,
    };
  }

  pushHud(force = false) {
    if (!force && this.hudTimer > 0) return;
    this.hudTimer = 0.1;
    const hud = this.buildHud();
    const key = [
      hud.health,
      hud.lives,
      hud.shards,
      hud.collected,
      hud.weapon,
      hud.slot,
      hud.ammo,
      hud.reloadReady,
      hud.reloadsUsed,
      hud.reloadLimit,
      hud.coins,
      hud.dashReady,
      hud.energy,
      hud.combo,
      hud.overdriveReady,
      hud.overdriveActive,
      hud.overdriveTimer,
      hud.voidActive,
      hud.voidCooldown,
      hud.voidUnlocked,
      hud.isVoid,
      hud.riftsTaken,
      Math.round(hud.bossHp),
      hud.respawning,
      hud.bossVisible,
      hud.bossPhase,
      hud.bossShielded,
      hud.bossTransitioning,
      hud.phaseAlert,
      Math.ceil(this.phaseAlertTimer * 10),
    ].join("|");
    if (!force && key === this.hudKey) return;
    this.hudKey = key;
    this.hooks.onHud(hud);
  }

  /** Arena bounds: stage edges plus a sealed arena once the boss wakes up. */
  applyBounds() {
    const player = this.player;
    const sealed = this.level.boss && this.bossTriggered && !this.bossDefeated;
    let left, right;

    if (sealed && this.level.boss.arenaMinX !== undefined) {
      left = (this.level.boss.arenaMinX + 1) * TILE;
      right = this.level.boss.arenaMaxX * TILE - player.w;
    } else {
      left = TILE;
      right = this.level.width * TILE - player.w - TILE;
    }

    if (player.x < left) {
      player.x = left;
      if (player.vx < 0) player.vx = 0;
    }
    if (player.x > right) {
      player.x = right;
      if (player.vx > 0) player.vx = 0;
    }
  }

  draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    const offset = this.settings.shake === false ? { x: 0, y: 0 } : shakeOffset(this.effects);
    const smoothX = this.camera.x;
    this.camera.x = Math.round(this.camera.x + offset.x);
    this.camera.y = Math.round(offset.y);

    drawBackground(ctx, this);
    drawTerrain(ctx, this);
    drawDoor(ctx, this);
    drawHazards(ctx, this);
    drawItems(ctx, this);
    drawBreakables(ctx, this);
    drawBouncePads(ctx, this);
    drawShards(ctx, this);
    drawRifts(ctx, this);
    drawCoins(ctx, this);
    drawAmmo(ctx, this);
    drawFruit(ctx, this);
    drawEnemies(ctx, this);
    drawBoss(ctx, this);
    drawPlayer(ctx, this);
    drawProjectiles(ctx, this);
    drawEffects(ctx, this.effects, this.camera.x, this.camera.y);
    try { drawVFX(ctx, this.camera); } catch (e) { console.error("[VFX] drawVFX error:", e); }
    if (this.debugOverlay) this.debugOverlay.draw(ctx, this);

    this.camera.x = smoothX;
    this.camera.y = 0;
  }
}
