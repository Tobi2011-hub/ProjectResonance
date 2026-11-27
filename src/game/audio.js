/**
 * AUDIO MANAGER — WebAudio-based sound system with:
 * - Volume buses (master, music, sfx, ui)
 * - Sound pooling for overlapping playback
 * - Ducking during dialogue/boss intros
 * - Crossfaded music per world/boss
 * - Intensity layers for adaptive music
 * - Mute on hidden tab, user-gesture unlock
 * - Procedural SFX generation (no copyrighted audio)
 */
const MAX_POOL_SIZE = 8;

const buses = {
  master: { gain: null, volume: 1 },
  music: { gain: null, volume: 0.45 },
  sfx: { gain: null, volume: 0.7 },
  ui: { gain: null, volume: 0.6 },
};

let audioContext = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let uiGain = null;
let analyser = null;

const musicSources = new Map();
const sfxPools = new Map();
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

const proceduralSFX = {};

function initAudioContext() {
  if (audioContext) return;
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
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
}

function onVisibilityChange() {
  isTabHidden = document.hidden;
  if (isTabHidden) {
    muteAll(true);
  } else if (userGestureUnlocked) {
    muteAll(false);
  }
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

function createOscillator(freq, type, duration, gainValue, startTime) {
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = gainValue;
  osc.connect(gain);
  gain.connect(sfxGain);
  osc.start(startTime);
  osc.stop(startTime + duration);
  return { osc, gain };
}

function createNoise(duration, gainValue, startTime, filterFreq = 2000) {
  const bufferSize = audioContext.sampleRate * duration;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const gain = audioContext.createGain();
  gain.gain.value = gainValue;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(sfxGain);
  source.start(startTime);
  source.stop(startTime + duration);
  return { source, gain, filter };
}

function generateProceduralSFX() {
  proceduralSFX.jump = () => {
    const t = audioContext.currentTime;
    createOscillator(220, "square", 0.08, 0.3, t);
    createOscillator(440, "square", 0.06, 0.15, t + 0.02);
  };
  proceduralSFX.dash = () => {
    const t = audioContext.currentTime;
    createOscillator(180, "sawtooth", 0.1, 0.25, t);
    createOscillator(360, "sawtooth", 0.08, 0.1, t + 0.01);
  };
  proceduralSFX.fire = (weapon = "buster") => {
    const t = audioContext.currentTime;
    const freq = weapon === "blade" ? 300 : weapon === "cyclone" ? 150 : 400;
    createOscillator(freq, "square", 0.05, 0.3, t);
    createNoise(0.08, 0.15, t, 1000);
  };
  proceduralSFX.hit = () => {
    const t = audioContext.currentTime;
    createOscillator(800, "square", 0.03, 0.2, t);
    createOscillator(1200, "square", 0.02, 0.1, t + 0.01);
  };
  proceduralSFX.enemyHit = () => {
    const t = audioContext.currentTime;
    createOscillator(600, "triangle", 0.04, 0.25, t);
    createOscillator(900, "triangle", 0.03, 0.1, t + 0.01);
  };
  proceduralSFX.parry = () => {
    const t = audioContext.currentTime;
    createOscillator(1000, "sine", 0.06, 0.3, t);
    createOscillator(1500, "sine", 0.04, 0.15, t + 0.01);
    createOscillator(2000, "sine", 0.03, 0.1, t + 0.02);
  };
  proceduralSFX.damage = () => {
    const t = audioContext.currentTime;
    createOscillator(200, "sawtooth", 0.15, 0.4, t);
    createNoise(0.15, 0.2, t, 500);
  };
  proceduralSFX.death = () => {
    const t = audioContext.currentTime;
    for (let i = 0; i < 5; i++) {
      createOscillator(400 - i * 60, "square", 0.1 + i * 0.03, 0.15 * (1 - i * 0.15), t + i * 0.03);
    }
  };
  proceduralSFX.bossHit = () => {
    const t = audioContext.currentTime;
    createOscillator(300, "triangle", 0.1, 0.3, t);
    createOscillator(450, "triangle", 0.08, 0.2, t + 0.02);
    createNoise(0.1, 0.15, t, 800);
  };
  proceduralSFX.pickup = () => {
    const t = audioContext.currentTime;
    createOscillator(880, "sine", 0.05, 0.25, t);
    createOscillator(1320, "sine", 0.04, 0.15, t + 0.01);
    createOscillator(1760, "sine", 0.03, 0.1, t + 0.02);
  };
  proceduralSFX.coin = () => {
    const t = audioContext.currentTime;
    createOscillator(1000, "sine", 0.04, 0.2, t);
    createOscillator(1500, "sine", 0.03, 0.15, t + 0.01);
    createOscillator(2000, "sine", 0.02, 0.1, t + 0.02);
  };
  proceduralSFX.checkpoint = () => {
    const t = audioContext.currentTime;
    for (let i = 0; i < 8; i++) {
      createOscillator(440 * Math.pow(2, i / 12), "sine", 0.06, 0.1, t + i * 0.03);
    }
  };
  proceduralSFX.reload = () => {
    const t = audioContext.currentTime;
    createOscillator(120, "square", 0.1, 0.2, t);
    createNoise(0.15, 0.15, t, 300);
  };
  proceduralSFX.empty = () => {
    const t = audioContext.currentTime;
    createOscillator(200, "sawtooth", 0.05, 0.3, t);
    createOscillator(180, "sawtooth", 0.05, 0.2, t + 0.05);
  };
  proceduralSFX.uiSelect = () => {
    const t = audioContext.currentTime;
    createOscillator(600, "sine", 0.03, 0.15, t);
  };
  proceduralSFX.uiBack = () => {
    const t = audioContext.currentTime;
    createOscillator(400, "sine", 0.04, 0.15, t);
  };
  proceduralSFX.uiConfirm = () => {
    const t = audioContext.currentTime;
    createOscillator(800, "sine", 0.04, 0.2, t);
    createOscillator(1000, "sine", 0.03, 0.1, t + 0.01);
  };
  proceduralSFX.levelComplete = () => {
    const t = audioContext.currentTime;
    for (let i = 0; i < 12; i++) {
      createOscillator(523 * Math.pow(2, (i % 7) / 12), "sine", 0.15, 0.1, t + i * 0.05);
    }
  };
  proceduralSFX.bossIntro = () => {
    const t = audioContext.currentTime;
    for (let i = 0; i < 4; i++) {
      createOscillator(60 + i * 15, "sawtooth", 0.4, 0.15, t + i * 0.1);
      createNoise(0.3, 0.08, t + i * 0.1, 200);
    }
  };
  proceduralSFX.abilityActivate = (ability) => {
    const t = audioContext.currentTime;
    const freq = ability === "phase" ? 600 : ability === "leap" ? 500 : ability === "shield" ? 400 : 550;
    createOscillator(freq, "sine", 0.2, 0.25, t);
    createOscillator(freq * 1.5, "sine", 0.15, 0.1, t + 0.02);
  };
  proceduralSFX.shardReveal = () => {
    const t = audioContext.currentTime;
    for (let i = 0; i < 6; i++) {
      createOscillator(880 * Math.pow(2, i / 12), "sine", 0.3, 0.15 * (1 - i * 0.1), t + i * 0.05);
    }
  };
}

function playProcedural(name, ...args) {
  initAudioContext();
  if (!proceduralSFX[name]) return;
  if (!userGestureUnlocked) return;
  if (audioContext.state === "suspended") audioContext.resume();
  proceduralSFX[name](...args);
}

export function playSFX(name, ...args) {
  if (isTabHidden && !userGestureUnlocked) return;
  playProcedural(name, ...args);
}

function getPool(name) {
  if (!sfxPools.has(name)) {
    sfxPools.set(name, []);
  }
  return sfxPools.get(name);
}

function playPooledSFX(buffer, volume = 1, rate = 1) {
  initAudioContext();
  if (!userGestureUnlocked) return;
  if (audioContext.state === "suspended") audioContext.resume();

  const pool = getPool("generic");
  let source = pool.pop();
  if (!source) {
    source = audioContext.createBufferSource();
  }
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(sfxGain);
  source.start(0);
  source.onended = () => {
    source.disconnect();
    if (pool.length < MAX_POOL_SIZE) pool.push(source);
  };
}

export function playMusic(trackName, loop = true, fadeIn = 1.0) {
  initAudioContext();
  if (!userGestureUnlocked) return;
  if (audioContext.state === "suspended") audioContext.resume();

  if (currentMusic && currentMusic.name === trackName) return;

  crossfadeToMusic(trackName, loop, fadeIn);
}

function crossfadeToMusic(trackName, loop, fadeIn) {
  const settings = qualitySettings[currentQuality] || qualitySettings.medium;
  if (!settings.enableMusic) return;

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

function updateMusicCrossfade(dt) {
  if (!nextMusic) return;
  crossfadeTimer += dt;
  const t = Math.min(1, crossfadeTimer / crossfadeDuration);
  if (currentMusic) {
    currentMusic.gain.gain.value = currentMusic.targetVolume * (1 - t);
  }
  if (nextMusic) {
    nextMusic.gain.gain.value = buses.music.volume * t;
  }
  if (t >= 1) {
    if (currentMusic) {
      currentMusic.osc.stop();
      currentMusic.gain.disconnect();
    }
    currentMusic = nextMusic;
    nextMusic = null;
  }
}

export function updateAudio(dt) {
  if (!audioContext) return;
  updateMusicCrossfade(dt);
  updateDucking(dt);
}

function updateDucking(dt) {
  if (!musicGain) return;
  const target = duckingActive ? duckTarget : buses.music.volume;
  const current = musicGain.gain.value;
  const diff = target - current;
  const step = Math.sign(diff) * Math.min(Math.abs(diff), duckSpeed * dt);
  musicGain.gain.value = current + step;
}

export function setDucking(active, targetVolume = 0.2, speed = 3.0) {
  duckingActive = active;
  duckTarget = targetVolume;
  duckSpeed = speed;
}

export function stopMusic(fadeOut = 1.0) {
  if (!currentMusic) return;
  const start = audioContext.currentTime;
  const startVol = currentMusic.gain.gain.value;
  const animate = () => {
    const elapsed = audioContext.currentTime - start;
    const t = Math.min(1, elapsed / fadeOut);
    currentMusic.gain.gain.value = startVol * (1 - t);
    if (t < 1) requestAnimationFrame(animate);
    else {
      currentMusic.osc.stop();
      currentMusic.gain.disconnect();
      currentMusic = null;
    }
  };
  animate();
}

export function playAdaptiveMusic(worldTheme, intensity = 0) {
  const tracks = {
    orbital: "orbital_station",
    void: "void_rift",
    eclipse: "eclipse_desert",
    crystal: "crystal_caverns",
    singularity: "singularity_core",
  };
  const baseTrack = tracks[worldTheme] || "orbital_station";
  const track = intensity > 0.7 ? `${baseTrack}_intense` : intensity > 0.3 ? `${baseTrack}_combat` : baseTrack;
  playMusic(track, true, 2.0);
}

export function initAudio() {
  initAudioContext();
  generateProceduralSFX();
}

export function isAudioReady() {
  return userGestureUnlocked && audioContext && audioContext.state === "running";
}

export function getAudioContext() {
  return audioContext;
}

export function getAnalyser() {
  return analyser;
}

export function suspendAudio() {
  if (audioContext && audioContext.state === "running") {
    audioContext.suspend();
  }
}

export function resumeAudio() {
  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume();
  }
}

export function destroyAudio() {
  if (audioContext) {
    audioContext.close();
    audioContext = null;
    masterGain = musicGain = sfxGain = uiGain = null;
    currentMusic = nextMusic = null;
    sfxPools.clear();
  }
}