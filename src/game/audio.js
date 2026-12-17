/**
 * AUDIO MANAGER — WebAudio-based sound system with:
 * - Volume buses (master, music, sfx, ui)
 * - Procedural SFX generation (no audio files needed)
 * - SFX intensity tiers (Low/Normal/High) with cooldowns, pitch variance
 * - Music crossfading per world/boss
 * - Ducking during dialogue/boss intros
 * - Mute on hidden tab, user-gesture unlock
 */

const buses = {
  master: { gain: null, volume: 0.9 },
  music: { gain: null, volume: 0.6 },
  sfx: { gain: null, volume: 0.8 },
  ui: { gain: null, volume: 0.6 },
};

let audioContext = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let uiGain = null;
let analyser = null;

let currentMusic = null;
let nextMusic = null;
let crossfadeTimer = 0;
let crossfadeDuration = 2.0;

let isMuted = false;
let isTabHidden = false;
let userGestureUnlocked = false;
let duckingActive = false;
let duckTarget = 0.2;
let duckSpeed = 3.0;

let currentSFXIntensity = "normal";
let sfxVolume = 0.8;

const INTENSITY_PRESETS = {
  low:    { volumeMult: 0.5, cooldownMult: 2.0, maxVoices: 4, pitchVariance: 0.02 },
  normal: { volumeMult: 1.0, cooldownMult: 1.0, maxVoices: 8, pitchVariance: 0.08 },
  high:   { volumeMult: 1.5, cooldownMult: 0.5, maxVoices: 12, pitchVariance: 0.15 },
};

const SFX_COOLDOWNS = {
  move: 0.09, select: 0.06, back: 0.06, jump: 0.08, land: 0.1,
  dash: 0.15, shoot: 0.07, slash: 0.09, hit: 0.06, enemyDie: 0.08,
  hurt: 0.25, parry: 0.12, pickup: 0.05, coin: 0.04, reload: 0.3,
  noAmmo: 0.4, explosion: 0.15, bossWarn: 1.5, lowHealth: 1.2,
  victory: 0.5, gameOver: 0.5,
  fire: 0.07, heal: 0.1, enemyHit: 0.06, explode: 0.15, bossHit: 0.08,
  abilityActivate: 0.3, damage: 0.25, checkpoint: 0.2, shardReveal: 0.5,
  bossIntro: 1.5, levelComplete: 0.5,
};

const sfxLastPlayed = {};
let activeVoices = 0;

function initAudioContext() {
  if (audioContext) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  audioContext = new AC();
  masterGain = audioContext.createGain();
  musicGain = audioContext.createGain();
  sfxGain = audioContext.createGain();
  uiGain = audioContext.createGain();

  masterGain.connect(audioContext.destination);
  musicGain.connect(masterGain);
  sfxGain.connect(masterGain);
  uiGain.connect(masterGain);

  buses.master.gain = masterGain;
  buses.music.gain = musicGain;
  buses.sfx.gain = sfxGain;
  buses.ui.gain = uiGain;

  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  masterGain.connect(analyser);
  analyser.connect(audioContext.destination);

  updateBusVolumes();

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("focus", onVisibilityChange);
  window.addEventListener("blur", onVisibilityChange);

  const unlock = () => {
    if (audioContext.state === "suspended") audioContext.resume();
    userGestureUnlocked = true;
    document.removeEventListener("click", unlock);
    document.removeEventListener("keydown", unlock);
    document.removeEventListener("touchstart", unlock);
  };
  document.addEventListener("click", unlock, { once: true });
  document.addEventListener("keydown", unlock, { once: true });
  document.addEventListener("touchstart", unlock, { once: true });

  return true;
}

function onVisibilityChange() {
  isTabHidden = document.hidden;
  if (isTabHidden) muteAll(true);
  else if (userGestureUnlocked) muteAll(false);
}

function muteAll(mute) {
  isMuted = mute;
  masterGain.gain.value = mute ? 0 : buses.master.volume;
}

function updateBusVolumes() {
  if (!masterGain) return;
  masterGain.gain.value = isMuted ? 0 : buses.master.volume;
  musicGain.gain.value = buses.music.volume;
  sfxGain.gain.value = buses.sfx.volume;
  uiGain.gain.value = buses.ui.volume;
}

export function setBusVolume(bus, volume) {
  if (buses[bus]) {
    buses[bus].volume = Math.max(0, Math.min(1, volume));
    updateBusVolumes();
  }
}

export function getBusVolume(bus) {
  return buses[bus]?.volume ?? 1;
}

export function setMasterVolume(volume) {
  buses.master.volume = Math.max(0, Math.min(1, volume));
  updateBusVolumes();
}

export function getMasterVolume() {
  return buses.master.volume;
}

function tone({ f1, f2 = f1, dur = 0.1, type = "sine", vol = 0.5, cutoff = 2500 }) {
  const t = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  const preset = INTENSITY_PRESETS[currentSFXIntensity];
  const jitter = 1 + (Math.random() - 0.5) * preset.pitchVariance * 2;
  osc.type = type;
  osc.frequency.setValueAtTime(f1 * jitter, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2 * jitter), t + dur);
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const peak = vol * preset.volumeMult;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(filter).connect(gain).connect(sfxGain);
  osc.start(t);
  osc.stop(t + dur + 0.02);
  activeVoices++;
  osc.onended = () => { activeVoices--; };
}

function noise({ dur = 0.12, vol = 0.4, cutoff = 1200, sweepTo = 300 }) {
  const t = audioContext.currentTime;
  const len = Math.floor(audioContext.sampleRate * dur);
  const buffer = audioContext.createBuffer(1, len, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  src.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, t);
  filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const preset = INTENSITY_PRESETS[currentSFXIntensity];
  const peak = vol * preset.volumeMult;
  gain.gain.setValueAtTime(peak, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(sfxGain);
  src.start(t);
  activeVoices++;
  src.onended = () => { activeVoices--; };
}

const SOUNDS = {
  move:     { cd: 0.09,  play: () => tone({ f1: 520, f2: 560, dur: 0.04, vol: 0.12 }) },
  select:   { cd: 0.06,  play: () => tone({ f1: 600, f2: 800, dur: 0.09, vol: 0.25 }) },
  back:     { cd: 0.06,  play: () => tone({ f1: 500, f2: 360, dur: 0.09, vol: 0.2 }) },
  jump:     { cd: 0.08,  play: () => tone({ f1: 260, f2: 420, dur: 0.1, vol: 0.2 }) },
  land:     { cd: 0.1,   play: () => noise({ dur: 0.07, vol: 0.18, cutoff: 600, sweepTo: 200 }) },
  dash:     { cd: 0.15,  play: () => noise({ dur: 0.14, vol: 0.2, cutoff: 2200, sweepTo: 500 }) },
  shoot:    { cd: 0.07,  play: () => tone({ f1: 700, f2: 300, dur: 0.07, vol: 0.18, type: "triangle", cutoff: 1800 }) },
  slash:    { cd: 0.09,  play: () => noise({ dur: 0.1, vol: 0.22, cutoff: 3000, sweepTo: 800 }) },
  hit:      { cd: 0.06,  play: () => { tone({ f1: 200, f2: 120, dur: 0.08, vol: 0.28, type: "triangle", cutoff: 1200 }); noise({ dur: 0.05, vol: 0.12 }); } },
  enemyDie: { cd: 0.08,  play: () => tone({ f1: 320, f2: 90, dur: 0.18, vol: 0.25, type: "triangle", cutoff: 1400 }) },
  hurt:     { cd: 0.25,  play: () => tone({ f1: 240, f2: 140, dur: 0.2, vol: 0.3, type: "triangle", cutoff: 1100 }) },
  parry:    { cd: 0.12,  play: () => { tone({ f1: 880, f2: 1100, dur: 0.12, vol: 0.2 }); tone({ f1: 1320, f2: 1320, dur: 0.1, vol: 0.1 }); } },
  pickup:   { cd: 0.05,  play: () => tone({ f1: 700, f2: 1000, dur: 0.1, vol: 0.18 }) },
  coin:     { cd: 0.04,  play: () => tone({ f1: 900, f2: 1300, dur: 0.08, vol: 0.14 }) },
  reload:   { cd: 0.3,   play: () => { tone({ f1: 300, f2: 340, dur: 0.06, vol: 0.15 }); setTimeout(() => audioContext && tone({ f1: 420, f2: 460, dur: 0.06, vol: 0.15 }), 120); } },
  noAmmo:   { cd: 0.4,   play: () => tone({ f1: 180, f2: 160, dur: 0.08, vol: 0.18, type: "triangle" }) },
  explosion:{ cd: 0.15,  play: () => noise({ dur: 0.35, vol: 0.4, cutoff: 900, sweepTo: 80 }) },
  bossWarn: { cd: 1.5,   play: () => { tone({ f1: 220, f2: 220, dur: 0.3, vol: 0.3 }); setTimeout(() => audioContext && tone({ f1: 165, f2: 165, dur: 0.4, vol: 0.3 }), 320); } },
  lowHealth:{ cd: 1.2,   play: () => tone({ f1: 330, f2: 300, dur: 0.15, vol: 0.2 }) },
  victory:  { cd: 0.5,   play: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => audioContext && tone({ f1: f, dur: 0.18, vol: 0.2 }), i * 110)) },
  gameOver: { cd: 0.5,   play: () => [392, 330, 262].forEach((f, i) => setTimeout(() => audioContext && tone({ f1: f, dur: 0.3, vol: 0.22 }), i * 180)) },

  // Legacy / game-code aliases
  fire:       { cd: 0.07,  play: (weapon = "buster") => {
    // Void weapons get distinct voices: heavy shells boom low, arc weapons crack high.
    const heavy = ["extinction", "warbringer", "voidbreaker", "titan", "omega"];
    const explosive = ["annihilator", "apocalypse", "ragnarok", "hellfire", "singularity", "deathstar"];
    const electric = ["paradox", "thunderclap"];
    const rapid = ["cataclysm", "pulsesmg", "devourer"];
    if (heavy.includes(weapon)) { tone({ f1: 150, f2: 60, dur: 0.16, vol: 0.3, type: "sawtooth", cutoff: 900 }); noise({ dur: 0.12, vol: 0.18, cutoff: 700 }); return; }
    if (explosive.includes(weapon)) { tone({ f1: 220, f2: 90, dur: 0.12, vol: 0.26, type: "triangle", cutoff: 1100 }); noise({ dur: 0.1, vol: 0.14, cutoff: 900, sweepTo: 300 }); return; }
    if (electric.includes(weapon)) { tone({ f1: 950, f2: 500, dur: 0.08, vol: 0.22, type: "square", cutoff: 2600 }); noise({ dur: 0.05, vol: 0.12, cutoff: 3400, sweepTo: 1200 }); return; }
    if (rapid.includes(weapon)) { tone({ f1: 520, f2: 260, dur: 0.05, vol: 0.16, type: "triangle", cutoff: 2200 }); return; }
    tone({ f1: weapon === "blade" ? 300 : weapon === "cyclone" ? 150 : 400, f2: 200, dur: 0.07, vol: 0.22, type: "triangle", cutoff: 1800 });
  } },
  heal:       { cd: 0.1,   play: () => tone({ f1: 600, f2: 800, dur: 0.15, vol: 0.2, type: "sine" }) },
  enemyHit:   { cd: 0.06,  play: () => { tone({ f1: 600, f2: 300, dur: 0.06, vol: 0.2, type: "triangle", cutoff: 1200 }); noise({ dur: 0.04, vol: 0.1 }); } },
  explode:    { cd: 0.15,  play: () => noise({ dur: 0.35, vol: 0.4, cutoff: 900, sweepTo: 80 }) },
  bossHit:    { cd: 0.08,  play: () => { tone({ f1: 300, f2: 200, dur: 0.1, vol: 0.25, type: "triangle" }); noise({ dur: 0.1, vol: 0.12, cutoff: 800, sweepTo: 100 }); } },
  abilityActivate: { cd: 0.3,  play: (ability) => { const freq = ability === "phase" ? 600 : ability === "leap" ? 500 : ability === "shield" ? 400 : ability === "thorns" ? 550 : ability === "resonantShield" ? 650 : ability === "resonanceBurst" ? 700 : ability === "dashStrike" ? 550 : ability === "gravityWell" ? 450 : ability === "overdriveMastery" ? 880 : 550; tone({ f1: freq, f2: freq * 1.5, dur: 0.2, vol: 0.2, type: "sine" }); tone({ f1: freq * 1.5, dur: 0.15, vol: 0.08, type: "sine" }); } },
  damage:     { cd: 0.25,  play: () => tone({ f1: 240, f2: 140, dur: 0.2, vol: 0.3, type: "triangle", cutoff: 1100 }) },
  checkpoint: { cd: 0.2,   play: () => { for (let i = 0; i < 8; i++) tone({ f1: 440 * Math.pow(2, i / 12), dur: 0.06, vol: 0.08, type: "sine" }); } },
  shardReveal:{ cd: 0.5,   play: () => { for (let i = 0; i < 6; i++) tone({ f1: 880 * Math.pow(2, i / 12), dur: 0.3, vol: 0.12 * (1 - i * 0.1), type: "sine" }); } },
  bossIntro:  { cd: 1.5,   play: () => { tone({ f1: 220, f2: 220, dur: 0.3, vol: 0.3 }); setTimeout(() => audioContext && tone({ f1: 165, f2: 165, dur: 0.4, vol: 0.3 }), 320); } },
  levelComplete: { cd: 0.5, play: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => audioContext && tone({ f1: f, dur: 0.18, vol: 0.2 }), i * 110)) },
};

export function sfx(name, ...args) {
  const s = SOUNDS[name];
  if (!s || sfxVolume <= 0) return;
  if (!initAudioContext()) return;
  if (audioContext.state === "suspended") audioContext.resume();
  const now = performance.now() / 1000;
  const preset = INTENSITY_PRESETS[currentSFXIntensity];
  const cd = (SFX_COOLDOWNS[name] || 0) * preset.cooldownMult;
  if (now - (sfxLastPlayed[name] || 0) < cd) return;
  if (activeVoices >= preset.maxVoices) return;
  sfxLastPlayed[name] = now;
  try { s.play(...args); } catch { }
}

export function setSfxSettings({ volume, intensity }) {
  if (typeof volume === "number") {
    sfxVolume = Math.min(1, Math.max(0, volume));
    buses.sfx.volume = sfxVolume;
    updateBusVolumes();
  }
  if (intensity && INTENSITY_PRESETS[intensity]) {
    currentSFXIntensity = intensity;
  }
}

export function getSFXIntensity() {
  return currentSFXIntensity;
}

export function setSFXIntensity(level) {
  if (INTENSITY_PRESETS[level]) currentSFXIntensity = level;
}

function playMusicInternal(trackName, loop = true, fadeIn = 1.0) {
  initAudioContext();
  if (!userGestureUnlocked) return;
  if (audioContext.state === "suspended") audioContext.resume();

  if (currentMusic && currentMusic.name === trackName) return;

  crossfadeToMusic(trackName, loop, fadeIn);
}

function crossfadeToMusic(trackName, loop, fadeIn) {
  if (currentMusic) {
    nextMusic = { name: trackName, loop, gain: audioContext.createGain(), source: null };
    nextMusic.gain.gain.value = 0;
    nextMusic.gain.connect(musicGain);
    crossfadeTimer = 0;
    crossfadeDuration = fadeIn;
    return;
  }

  const gain = audioContext.createGain();
  gain.gain.value = 0;
  gain.connect(musicGain);

  const osc = audioContext.createOscillator();
  osc.type = "sine";
  osc.frequency.value = 110;
  osc.connect(gain);
  osc.start();
  osc.loop = loop;

  currentMusic = { name: trackName, gain, osc, loop, targetVolume: buses.music.volume };
  animateMusicFadeIn(currentMusic, fadeIn);
}

function animateMusicFadeIn(music, duration) {
  const start = audioContext.currentTime;
  const target = music.targetVolume;
  const animate = () => {
    const elapsed = audioContext.currentTime - start;
    const t = Math.min(1, elapsed / duration);
    music.gain.gain.value = target * t;
    if (t < 1) requestAnimationFrame(animate);
  };
  animate();
}

export function playMusic(trackName, loop = true, fadeIn = 1.0) {
  playMusicInternal(trackName, loop, fadeIn);
}

export function playAdaptiveMusic(worldTheme, intensity = 0) {
  const track = worldTheme === "eclipse" ? "eclipse" : worldTheme || "main";
  playMusicInternal(track, true, 2.0);
}

export function stopMusic() {
  if (currentMusic) {
    currentMusic.osc.stop();
    currentMusic.gain.disconnect();
    currentMusic = null;
  }
  if (nextMusic) {
    nextMusic.gain.disconnect();
    nextMusic = null;
  }
}

export function setDucking(duck, target = 0.2, speed = 3.0) {
  duckingActive = duck;
  duckTarget = target;
  duckSpeed = speed;
}

export function initAudio(intensity) {
  initAudioContext();
  if (intensity && INTENSITY_PRESETS[intensity]) currentSFXIntensity = intensity;
}

export function isAudioReady() {
  return !!audioContext && audioContext.state === "running";
}

export function updateAudio(dt) {
  if (!audioContext) return;
  if (duckingActive && musicGain) {
    const current = musicGain.gain.value;
    const diff = duckTarget - current;
    if (Math.abs(diff) > 0.001) {
      musicGain.gain.value += diff * Math.min(1, duckSpeed * dt);
    }
  }
  if (nextMusic && crossfadeTimer < crossfadeDuration) {
    crossfadeTimer += dt;
    const t = Math.min(1, crossfadeTimer / crossfadeDuration);
    if (currentMusic) currentMusic.gain.gain.value = currentMusic.targetVolume * (1 - t);
    nextMusic.gain.gain.value = nextMusic.targetVolume * t;
    if (t >= 1) {
      if (currentMusic) {
        currentMusic.osc.stop();
        currentMusic.gain.disconnect();
      }
      currentMusic = nextMusic;
      nextMusic = null;
      animateMusicFadeIn(currentMusic, 0.5);
    }
  }
}

export function playSFX(name) {
  sfx(name);
}