// Lyria 4 BGM ＋ 実録音MP3（Web Audio AudioBuffer ゼロ遅延SE＆環境音） — 02:14 コインランドリー
const Sound = (() => {
  let muted = false;
  let started = false;
  let soloAmbient = null; // null | "rain" | "washer" | "none"
  let lastEnv = { room: 0, washersOn: true, uvOn: false, lightOn: true, cleared: false };

  const loops = {
    bgm:    { src: "assets/bgm.mp3?v=2", audio: null, timer: null },
    rain:   { src: "assets/se/rain.mp3", audio: null, timer: null },
    washer: { src: "assets/se/washer_loop.mp3", audio: null, timer: null }
  };

  const SE_MAP = {
    tap:         { src: "assets/se/tap.mp3",          vol: 0.35 },
    move:        { src: "assets/se/tap.mp3",          vol: 0.16 },
    pickup:      { src: "assets/se/pickup.mp3",       vol: 0.45 },
    coin:        { src: "assets/se/coin_drop.mp3",    vol: 0.65 },
    coinInsert:  { src: "assets/se/coin_insert.mp3",  vol: 0.72 },
    unlock:      { src: "assets/se/unlock.mp3",       vol: 0.72 },
    switchClick: { src: "assets/se/switch_click.mp3", vol: 0.6  },
    breakerFlip: { src: "assets/se/breaker.mp3",      vol: 0.85 },
    breakerTrip: { src: "assets/se/trip.mp3",         vol: 0.78 },
    uvHum:       { src: "assets/se/breaker.mp3",      vol: 0.6  },
    keypadBeep:  { src: "assets/se/beep.mp3",         vol: 0.48 },
    doorLocked:  { src: "assets/se/door_locked.mp3",  vol: 0.65 },
    error:       { src: "assets/se/error.mp3",        vol: 0.55 },
    clear:       { src: "assets/se/door_open.mp3",    vol: 0.78 }
  };

  let audioCtx = null;
  const decodedBySrc = new Map();
  const pendingBySrc = new Map();

  function getAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function decodeSeSrc(src) {
    if (decodedBySrc.has(src)) return Promise.resolve(decodedBySrc.get(src));
    if (pendingBySrc.has(src)) return pendingBySrc.get(src);
    const ctx = getAudioContext();
    if (!ctx) return Promise.resolve(null);
    const p = fetch(src)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
      .then((buf) => {
        if (buf) decodedBySrc.set(src, buf);
        pendingBySrc.delete(src);
        return buf;
      })
      .catch(() => {
        pendingBySrc.delete(src);
        return null;
      });
    pendingBySrc.set(src, p);
    return p;
  }

  let sePreloaded = false;
  function preloadSe() {
    if (sePreloaded) return;
    sePreloaded = true;
    const uniqueSrcs = new Set(Object.values(SE_MAP).map((d) => d.src));
    uniqueSrcs.forEach((src) => { decodeSeSrc(src); });
  }

  function ensureLoop(key) {
    const slot = loops[key];
    if (!slot.audio) {
      const a = new Audio(slot.src);
      a.loop = true;
      a.volume = 0;
      a.preload = "none";
      slot.audio = a;
    }
    return slot;
  }

  function fadeLoop(key, targetVol, durationMs = 420) {
    const slot = ensureLoop(key);
    const audio = slot.audio;
    const dest = muted ? 0 : Math.max(0, Math.min(1, targetVol));

    if (dest > 0.001 && audio.paused) {
      audio.play().catch(() => {});
    }
    if (slot.timer) clearInterval(slot.timer);

    const startVol = audio.volume;
    const steps = Math.max(1, Math.round(durationMs / 40));
    let step = 0;
    slot.timer = setInterval(() => {
      step += 1;
      const v = startVol + (dest - startVol) * (step / steps);
      audio.volume = Math.max(0, Math.min(1, v));
      if (step >= steps) {
        clearInterval(slot.timer);
        slot.timer = null;
        if (dest <= 0.001 && !audio.paused) {
          audio.pause();
        }
      }
    }, 40);
  }

  function applyAmbientLevels() {
    if (!started && soloAmbient === null) return;

    if (soloAmbient !== null) {
      fadeLoop("rain", soloAmbient === "rain" ? 0.52 : 0, 220);
      fadeLoop("washer", soloAmbient === "washer" ? 0.45 : 0, 220);
      return;
    }

    const { room, washersOn, uvOn, lightOn, cleared } = lastEnv;
    const isUvOnly = !lightOn && uvOn;
    const isBlackout = !lightOn && !uvOn;

    const bgmVol = cleared ? 0.52 : (isBlackout ? 0.16 : (isUvOnly ? 0.34 : 0.46));
    fadeLoop("bgm", bgmVol, 450);

    const rainVol = cleared ? 0.42 : (room === 2 ? 0.24 : 0.11);
    fadeLoop("rain", rainVol, 400);

    const washerVol = !washersOn || cleared
      ? 0
      : (room === 0 ? 0.26 : 0.09);
    fadeLoop("washer", washerVol, 300);
  }

  function playSe(key) {
    if (muted) return;
    const def = SE_MAP[key];
    if (!def) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const buf = decodedBySrc.get(def.src);
    if (buf) {
      const srcNode = ctx.createBufferSource();
      const gain = ctx.createGain();
      srcNode.buffer = buf;
      gain.gain.value = def.vol;
      srcNode.connect(gain);
      gain.connect(ctx.destination);
      srcNode.start(0);
      return;
    }

    decodeSeSrc(def.src).then((readyBuf) => {
      if (!readyBuf || muted) return;
      const srcNode = ctx.createBufferSource();
      const gain = ctx.createGain();
      srcNode.buffer = readyBuf;
      gain.gain.value = def.vol;
      srcNode.connect(gain);
      gain.connect(ctx.destination);
      srcNode.start(0);
    });
  }

  return {
    isMuted() { return muted; },
    getDebugStatus() {
      return {
        bgmPlaying: Boolean(loops.bgm.audio && !loops.bgm.audio.paused),
        muted,
        soloAmbient,
        decodedCount: decodedBySrc.size
      };
    },
    pauseGameBgm() { fadeLoop("bgm", 0, 180); },
    setSoloAmbient(mode) {
      soloAmbient = mode;
      applyAmbientLevels();
    },
    startExperience() {
      getAudioContext();
      preloadSe();
      started = true;
      soloAmbient = null;
      applyAmbientLevels();
    },
    updateEnvironment(env) {
      lastEnv = { ...lastEnv, ...env };
      applyAmbientLevels();
    },
    toggleMute() {
      muted = !muted;
      if (muted) {
        fadeLoop("bgm", 0, 180);
        fadeLoop("rain", 0, 180);
        fadeLoop("washer", 0, 180);
      } else {
        applyAmbientLevels();
      }
      return muted;
    },
    tap()         { playSe("tap"); },
    move()        { playSe("move"); },
    pickup()      { playSe("pickup"); },
    coin()        { playSe("coin"); },
    coinInsert()  { playSe("coinInsert"); },
    unlock()      { playSe("unlock"); },
    switchClick() { playSe("switchClick"); },
    breakerFlip() { playSe("breakerFlip"); },
    breakerTrip() { playSe("breakerTrip"); },
    uvHum()       { playSe("uvHum"); },
    keypadBeep()  { playSe("keypadBeep"); },
    doorLocked()  { playSe("doorLocked"); },
    error()       { playSe("error"); },
    clear()       { playSe("clear"); }
  };
})();
