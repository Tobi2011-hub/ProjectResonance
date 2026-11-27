/**
 * OBJECT POOL — generic object pooling for enemies, bullets, particles, etc.
 * Reduces GC pressure by reusing objects instead of allocating new ones.
 */

export function createPool(factory, reset, initialSize = 0) {
  const pool = [];
  const active = new Set();

  // Pre-populate pool
  for (let i = 0; i < initialSize; i++) {
    pool.push(factory());
  }

  return {
    /** Get an object from the pool, creating a new one if empty */
    acquire() {
      const obj = pool.pop() || factory();
      active.add(obj);
      return obj;
    },

    /** Return an object to the pool */
    release(obj) {
      if (active.delete(obj)) {
        reset(obj);
        if (pool.length < 1024) { // Max pool size cap
          pool.push(obj);
        }
      }
    },

    /** Release all active objects back to the pool */
    releaseAll() {
      for (const obj of active) {
        reset(obj);
        if (pool.length < 1024) {
          pool.push(obj);
        }
      }
      active.clear();
    },

    /** Get all currently active objects */
    getActive() {
      return Array.from(active);
    },

    /** Get pool statistics */
    stats() {
      return {
        poolSize: pool.length,
        activeCount: active.size,
        totalCreated: pool.length + active.size,
      };
    },

    /** Clear the pool completely */
    clear() {
      pool.length = 0;
      active.clear();
    },
  };
}

/** Spatial hash grid for broadphase collision detection */
export class SpatialHash {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.grid = new Map();
    this.cellKeys = new Map(); // object -> [cellKey, ...]
  }

  _getKey(x, y) {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    return `${cx},${cy}`;
  }

  _getKeysForBounds(x, y, w, h) {
    const keys = [];
    const minX = Math.floor(x / this.cellSize);
    const maxX = Math.floor((x + w) / this.cellSize);
    const minY = Math.floor(y / this.cellSize);
    const maxY = Math.floor((y + h) / this.cellSize);
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        keys.push(`${cx},${cy}`);
      }
    }
    return keys;
  }

  /** Insert an object with bounds */
  insert(obj, x, y, w, h) {
    const keys = this._getKeysForBounds(x, y, w, h);
    this.cellKeys.set(obj, keys);
    for (const key of keys) {
      let cell = this.grid.get(key);
      if (!cell) {
        cell = new Set();
        this.grid.set(key, cell);
      }
      cell.add(obj);
    }
  }

  /** Remove an object from the grid */
  remove(obj) {
    const keys = this.cellKeys.get(obj);
    if (!keys) return;
    for (const key of keys) {
      const cell = this.grid.get(key);
      if (cell) {
        cell.delete(obj);
        if (cell.size === 0) this.grid.delete(key);
      }
    }
    this.cellKeys.delete(obj);
  }

  /** Update an object's position */
  update(obj, x, y, w, h) {
    this.remove(obj);
    this.insert(obj, x, y, w, h);
  }

  /** Get potential collision candidates for an object's bounds */
  query(x, y, w, h) {
    const keys = this._getKeysForBounds(x, y, w, h);
    const candidates = new Set();
    for (const key of keys) {
      const cell = this.grid.get(key);
      if (cell) {
        for (const obj of cell) {
          candidates.add(obj);
        }
      }
    }
    return candidates;
  }

  /** Clear the entire grid */
  clear() {
    this.grid.clear();
    this.cellKeys.clear();
  }

  /** Get grid statistics */
  stats() {
    let totalObjects = 0;
    for (const cell of this.grid.values()) {
      totalObjects += cell.size;
    }
    return {
      cells: this.grid.size,
      totalEntries: totalObjects,
      trackedObjects: this.cellKeys.size,
    };
  }
}

/** Entity cap manager - limits total active entities */
export class EntityCap {
  constructor(maxEntities = 256) {
    this.maxEntities = maxEntities;
    this.counts = new Map();
  }

  /** Check if we can add more of this entity type */
  canAdd(type) {
    const current = this.counts.get(type) || 0;
    return current < this.maxEntities;
  }

  /** Increment count for entity type */
  add(type) {
    const current = this.counts.get(type) || 0;
    this.counts.set(type, current + 1);
  }

  /** Decrement count for entity type */
  remove(type) {
    const current = this.counts.get(type) || 0;
    if (current > 0) {
      this.counts.set(type, current - 1);
    }
  }

  /** Get current count for entity type */
  getCount(type) {
    return this.counts.get(type) || 0;
  }

  /** Get all counts */
  getAllCounts() {
    return Object.fromEntries(this.counts);
  }

  /** Reset all counts */
  reset() {
    this.counts.clear();
  }
}

/** FPS monitor and cap */
export class FPSMonitor {
  constructor() {
    this.frames = [];
    this.lastTime = performance.now();
    this.capped = false;
    this.targetFPS = 60;
    this.frameBudget = 1000 / 60;
  }

  /** Set target FPS (0 = uncapped) */
  setTargetFPS(fps) {
    this.targetFPS = fps;
    this.frameBudget = fps > 0 ? 1000 / fps : 0;
    this.capped = fps > 0 && fps < 60;
  }

  /** Call at the start of each frame */
  beginFrame() {
    this.frameStart = performance.now();
  }

  /** Call at the end of each frame, returns whether to yield */
  endFrame() {
    const now = performance.now();
    const frameTime = now - this.lastTime;
    this.frames.push(frameTime);
    if (this.frames.length > 120) this.frames.shift();
    this.lastTime = now;

    if (this.capped && this.frameBudget > 0) {
      const elapsed = now - this.frameStart;
      const remaining = this.frameBudget - elapsed;
      if (remaining > 0) {
        // Busy wait for remaining time (could use scheduler.yield() in modern browsers)
        const end = now + remaining;
        while (performance.now() < end) { /* spin */ }
      }
    }

    return this.capped;
  }

  /** Get current FPS */
  getFPS() {
    if (this.frames.length < 2) return 60;
    const sum = this.frames.reduce((a, b) => a + b, 0);
    return Math.round(1000 / (sum / this.frames.length));
  }

  /** Get frame time statistics */
  getStats() {
    if (this.frames.length === 0) return { fps: 60, avg: 16.67, min: 16.67, max: 16.67 };
    const sorted = [...this.frames].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    return {
      fps: Math.round(1000 / (sum / sorted.length)),
      avg: sum / sorted.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      p99: sorted[Math.floor(sorted.length * 0.99)],
    };
  }
}

/** Global performance monitor instance */
export const perfMonitor = new FPSMonitor();

/** Global spatial hash for collision broadphase */
export const collisionGrid = new SpatialHash(64);

/** Global entity cap */
export const entityCap = new EntityCap(256);