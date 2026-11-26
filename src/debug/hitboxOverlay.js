/**
 * FILE: src/debug/hitboxOverlay.js
 * PURPOSE: Hitbox / hurtbox debug overlay for Project: Resonance.
 *          Draws collision boxes on top of the canvas when DEBUG_HITBOXES is true.
 *          Helps verify that hitboxes match sprites and active frames are correct.
 * DEPENDS ON: src/game/core.js (overlaps, clamp), engine state (player, enemies, boss, projectiles).
 */

import { overlaps } from "../game/core.js";

/** Colors for the debug overlay. Colorblind-safe: distinct hues + stroke widths.
 *  unit: CSS color strings. */
const COLORS = {
  player: "#4be3ff",      // cyan
  playerHurtbox: "#ff3d8b", // magenta
  weaponWindup: "#ffd166",  // amber
  weaponActive: "#7af6c8",  // mint
  weaponRecovery: "#c6d2f2", // pale blue
  enemy: "#ff5a6e",       // red
  enemyHurtbox: "#ff3d8b", // magenta
  projectile: "#a78bfa",  // violet
  boss: "#ff9f45",        // orange
  bossHurtbox: "#ff3d8b", // magenta
  ground: "#ffffff",      // white
};

const LINE_WIDTH = 2;

/** Create the debug overlay. Returns an object with a draw(ctx, engine) method.
 *  The overlay reads live entity state from the engine each frame. */
export function createHitboxOverlay() {
  return {
    /** Draw all registered hitboxes/hurtboxes for the current frame.
     *  unit: canvas 2d context + engine instance. Side effect: draws strokes on ctx. */
    draw(ctx, engine) {
      if (!engine) return;
      ctx.save();
      ctx.lineWidth = LINE_WIDTH;
      ctx.imageSmoothingEnabled = false;

      // --- Player hitbox + hurtbox ---
      const p = engine.player;
      if (p) {
        this.drawRect(ctx, p, COLORS.player, "PLAYER");
        // hurtbox slightly smaller than collision box
        const hurt = { x: p.x + 3, y: p.y + 4, w: p.w - 6, h: p.h - 8 };
        this.drawRect(ctx, hurt, COLORS.playerHurtbox, "HURT", 1);
      }

      // --- Weapon hitboxes (active blades) ---
      if (engine.blades) {
        engine.blades.forEach((blade) => {
          const active = blade.life > 0.11 ? "ACTIVE" : blade.life > 0.06 ? "WINDUP" : "RECOVERY";
          const color = active === "ACTIVE" ? COLORS.weaponActive
            : active === "WINDUP" ? COLORS.weaponWindup : COLORS.weaponRecovery;
          this.drawRect(ctx, blade.hitbox, color, `BLADE:${active}`, 1);
        });
      }

      // --- Projectiles (bullets / enemy bullets) ---
      const drawProj = (list, label) => {
        if (!list) return;
        list.forEach((b) => {
          const rect = b.hitbox || { x: b.x, y: b.y, w: b.w || 8, h: b.h || 8 };
          this.drawRect(ctx, rect, COLORS.projectile, `${label}:${b.kind || b.weapon || "?"}`, 1);
        });
      };
      drawProj(engine.bullets, "PLAYER_SHOT");
      drawProj(engine.enemyBullets, "ENEMY_SHOT");

      // --- Enemies ---
      if (engine.enemies) {
        engine.enemies.forEach((e) => {
          if (!e.alive) return;
          this.drawRect(ctx, e, COLORS.enemy, `${e.variant || "enemy"}`);
          const hurt = { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 8 };
          this.drawRect(ctx, hurt, COLORS.enemyHurtbox, "HURT", 1);
        });
      }

      // --- Boss ---
      if (engine.boss && engine.boss.active) {
        const b = engine.boss;
        this.drawRect(ctx, b, COLORS.boss, `BOSS:P${b.phase || 1}`);
        const hurt = { x: b.x + 8, y: b.y + 8, w: b.w - 16, h: b.h - 16 };
        this.drawRect(ctx, hurt, COLORS.bossHurtbox, "HURT", 1);
      }

      ctx.restore();
    },

    /** Draw one rectangle with a label. unit: ctx, rect (x,y,w,h), color, label text, optional scale. */
    drawRect(ctx, rect, color, label, scale = 1) {
      if (!rect) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.strokeRect(Math.round(rect.x), Math.round(rect.y), Math.round(rect.w), Math.round(rect.h));
      ctx.fillStyle = color;
      ctx.globalAlpha = 1;
      ctx.font = `${10 * scale}px monospace`;
      ctx.fillText(label, Math.round(rect.x + 2), Math.round(rect.y + 10 * scale));
      ctx.restore();
    },
  };
}