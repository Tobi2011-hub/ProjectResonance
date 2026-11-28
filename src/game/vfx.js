/**
 * VFX SYSTEM — Object-pooled particle effects for hits, slashes, abilities, deaths, pickups.
 * Quality presets control particle counts and effect complexity.
 */
import { VIEW_W, VIEW_H } from "./core";

const POOL_MAX = 512;

const pool = {
  sparks: [],
  trails: [],
  bursts: [],
  glints: [],
  vignettes: [],
  rings: [],
};

/** Ensure all pool arrays exist (defensive initialization). */
function ensurePool() {
  if (!pool.sparks) pool.sparks = [];
  if (!pool.trails) pool.trails = [];
  if (!pool.bursts) pool.bursts = [];
  if (!pool.glints) pool.glints = [];
  if (!pool.vignettes) pool.vignettes = [];
  if (!pool.rings) pool.rings = [];
}

function getFromPool(arr, factory) {
  if (!arr) return factory();
  if (arr.length) return arr.pop();
  return factory();
}

function returnToPool(arr, obj, reset) {
  if (!arr) return;
  if (arr.length < POOL_MAX) {
    reset(obj);
    arr.push(obj);
  }
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const qualitySettings = {
  low: {
    particleMult: 0.3,
    trailMult: 0.2,
    enableRings: false,
    enableGlow: false,
    enableDistortion: false,
    maxParticles: 64,
  },
  medium: {
    particleMult: 0.7,
    trailMult: 0.5,
    enableRings: true,
    enableGlow: true,
    enableDistortion: false,
    maxParticles: 192,
  },
  high: {
    particleMult: 1.0,
    trailMult: 1.0,
    enableRings: true,
    enableGlow: true,
    enableDistortion: true,
    maxParticles: 512,
  },
};

let currentQuality = "medium";
let activeParticleCount = 0;

export function setVFXQuality(q) {
  if (qualitySettings[q]) {
    currentQuality = q;
  }
}

export function getVFXQuality() {
  return currentQuality;
}

export function getVFXSettings() {
  return qualitySettings[currentQuality];
}

function canSpawn(type) {
  const settings = qualitySettings[currentQuality];
  if (type === "particle") return activeParticleCount < settings.maxParticles;
  return true;
}

function incParticles(n = 1) {
  activeParticleCount += n;
}

function decParticles(n = 1) {
  activeParticleCount = Math.max(0, activeParticleCount - n);
}

export function createSpark(x, y, color, velocity, life = 0.4) {
  if (!canSpawn("particle")) return null;
  const s = getFromPool(pool.sparks, () => ({ x: 0, y: 0, vx: 0, vy: 0, color: "#fff", life: 0, maxLife: 0, size: 2 }));
  s.x = x; s.y = y; s.vx = velocity.x; s.vy = velocity.y; s.color = color; s.life = life; s.maxLife = life; s.size = rand(1.5, 3);
  incParticles();
  return s;
}

export function createSlashTrail(x, y, angle, color, length = 40, life = 0.15) {
  const settings = qualitySettings[currentQuality];
  if (settings.trailMult <= 0) return null;
  const t = getFromPool(pool.trails, () => ({ x: 0, y: 0, angle: 0, color: "#fff", length: 0, life: 0, maxLife: 0, width: 4 }));
  t.x = x; t.y = y; t.angle = angle; t.color = color; t.length = length; t.life = life; t.maxLife = life; t.width = rand(3, 6);
  return t;
}

export function createBurst(x, y, color, count, speed, life = 0.6, ring = false) {
  const settings = qualitySettings[currentQuality];
  const n = Math.floor(count * settings.particleMult);
  if (n <= 0) return [];
  const bursts = [];
  for (let i = 0; i < n; i++) {
    const angle = rand(0, Math.PI * 2);
    const spd = rand(speed * 0.5, speed * 1.5);
    const b = getFromPool(pool.bursts, () => ({ x: 0, y: 0, vx: 0, vy: 0, color: "#fff", life: 0, maxLife: 0, size: 3, ring: false }));
    b.x = x; b.y = y; b.vx = Math.cos(angle) * spd; b.vy = Math.sin(angle) * spd; b.color = color; b.life = life; b.maxLife = life; b.size = rand(2, 5); b.ring = ring && settings.enableRings;
    incParticles();
    bursts.push(b);
  }
  return bursts;
}

export function createPickupGlint(x, y, color, life = 0.8) {
  const g = getFromPool(pool.glints, () => ({ x: 0, y: 0, color: "#fff", life: 0, maxLife: 0, scale: 1, rotation: 0 }));
  g.x = x; g.y = y; g.color = color; g.life = life; g.maxLife = life; g.scale = 1; g.rotation = rand(0, Math.PI * 2);
  return g;
}

export function createVignette(intensity, color, life = 0.3) {
  const settings = qualitySettings[currentQuality];
  if (!settings.enableGlow) return null;
  const v = getFromPool(pool.vignettes, () => ({ intensity: 0, color: "#fff", life: 0, maxLife: 0 }));
  v.intensity = intensity; v.color = color; v.life = life; v.maxLife = life;
  return v;
}

export function createShockRing(x, y, color, maxRadius, life = 0.4) {
  const settings = qualitySettings[currentQuality];
  if (!settings.enableRings) return null;
  const r = getFromPool(pool.rings, () => ({ x: 0, y: 0, color: "#fff", radius: 0, maxRadius: 0, life: 0, maxLife: 0, width: 3 }));
  r.x = x; r.y = y; r.color = color; r.radius = 0; r.maxRadius = maxRadius; r.life = life; r.maxLife = life; r.width = rand(2, 5);
  return r;
}

export function updateVFX(dt) {
  ensurePool();
  const settings = qualitySettings[currentQuality];
  const gravity = 300;

  for (const arr of [pool.sparks || [], pool.bursts || []]) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) {
        returnToPool(arr, p, (obj) => { obj.x = obj.y = obj.vx = obj.vy = 0; });
        decParticles();
        continue;
      }
      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
    }
  }

  for (let i = (pool.trails || []).length - 1; i >= 0; i--) {
    const t = pool.trails[i];
    t.life -= dt;
    if (t.life <= 0) {
      returnToPool(pool.trails, t, (obj) => { obj.x = obj.y = obj.angle = 0; });
    }
  }

  for (let i = (pool.glints || []).length - 1; i >= 0; i--) {
    const g = pool.glints[i];
    g.life -= dt;
    if (g.life <= 0) returnToPool(pool.glints, g, (obj) => { obj.x = obj.y = 0; });
    g.scale = 1 - g.life / g.maxLife;
    g.rotation += dt * 8;
  }

  for (let i = (pool.vignettes || []).length - 1; i >= 0; i--) {
    const v = pool.vignettes[i];
    v.life -= dt;
    if (v.life <= 0) returnToPool(pool.vignettes, v, (obj) => { obj.intensity = 0; });
  }

  for (let i = (pool.rings || []).length - 1; i >= 0; i--) {
    const r = pool.rings[i];
    r.life -= dt;
    if (r.life <= 0) returnToPool(pool.rings, r, (obj) => { obj.radius = 0; });
    r.radius = r.maxRadius * (1 - r.life / r.maxLife);
  }
}

function drawSpark(ctx, p, camX, camY) {
  const t = p.life / p.maxLife;
  const alpha = t * 0.9;
  const size = p.size * t;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(Math.round(p.x - camX), Math.round(p.y - camY), Math.max(0.5, size), 0, Math.PI * 2);
  ctx.fill();
}

function drawTrail(ctx, t, camX, camY) {
  const pct = t.life / t.maxLife;
  const alpha = pct * 0.7;
  const len = t.length * pct;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = t.color;
  ctx.lineWidth = t.width * pct;
  ctx.lineCap = "round";
  ctx.beginPath();
  const x1 = t.x - camX;
  const y1 = t.y - camY;
  const x2 = x1 - Math.cos(t.angle) * len;
  const y2 = y1 - Math.sin(t.angle) * len;
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawBurst(ctx, b, camX, camY) {
  const t = b.life / b.maxLife;
  const alpha = t * 0.8;
  const size = b.size * t;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.arc(Math.round(b.x - camX), Math.round(b.y - camY), Math.max(0.5, size), 0, Math.PI * 2);
  ctx.fill();
  if (b.ring) {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 1.5 * t;
    ctx.stroke();
  }
}

function drawGlint(ctx, g, camX, camY) {
  const t = g.life / g.maxLife;
  const alpha = t * 0.9;
  const scale = g.scale;
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(g.x - camX), Math.round(g.y - camY));
  ctx.rotate(g.rotation);
  ctx.fillStyle = g.color;
  const s = 6 * scale;
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.lineTo(0, -s * 2);
  ctx.lineTo(s, 0);
  ctx.lineTo(0, s * 2);
  ctx.closePath();
  ctx.fill();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawVignette(ctx, v, camX, camY) {
  const t = v.life / v.maxLife;
  const alpha = t * v.intensity * 0.4;
  ctx.globalAlpha = alpha;
  const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 0, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.8);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, v.color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawRing(ctx, r, camX, camY) {
  const t = r.life / r.maxLife;
  const alpha = t * 0.6;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = r.color;
  ctx.lineWidth = r.width * (1 - t);
  ctx.beginPath();
  ctx.arc(Math.round(r.x - camX), Math.round(r.y - camY), Math.max(1, r.radius), 0, Math.PI * 2);
  ctx.stroke();
}

export function drawVFX(ctx, camera) {
  ensurePool();
  const camX = camera.x;
  const camY = camera.y;

  ctx.save();

  for (const p of pool.sparks || []) drawSpark(ctx, p, camX, camY);
  for (const t of pool.trails || []) drawTrail(ctx, t, camX, camY);
  for (const b of pool.bursts || []) drawBurst(ctx, b, camX, camY);
  for (const g of pool.glints || []) drawGlint(ctx, g, camX, camY);
  for (const v of pool.vignettes || []) drawVignette(ctx, v, camX, camY);
  for (const r of pool.rings || []) drawRing(ctx, r, camX, camY);

  ctx.globalAlpha = 1;
  ctx.restore();
}

export function clearVFX() {
  ensurePool();
  pool.sparks.length = 0;
  pool.trails.length = 0;
  pool.bursts.length = 0;
  pool.glints.length = 0;
  pool.vignettes.length = 0;
  pool.rings.length = 0;
  activeParticleCount = 0;
}

export function getVFXStats() {
  return {
    sparks: pool.sparks.length,
    trails: pool.trails.length,
    bursts: pool.bursts.length,
    glints: pool.glints.length,
    vignettes: pool.vignettes.length,
    rings: pool.rings.length,
    total: activeParticleCount,
  };
}