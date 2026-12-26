// Lyria 4 専用BGM ＋ 実録音MP3（Web Audio GainNode / AudioBuffer ゼロ遅延SE ＋ 駅員室HVAC環境音） — 18:02 駅員室・信号扱所
// iOS Safari 音量固定対策：BGM / HVAC も HTMLAudioElement.volume ではなく GainNode で制御する
const Sound = (() => {
  const MUTE_KEY = "eh_1802_muted_v1";
  let muted = (() => {
    try { return localStorage.getItem(MUTE_KEY) === "1"; } catch (_) { return false; }
  })();
  let started = false;
  let bgPaused = false;
  let lastEnv = { room: 1, cleared: false };

  const loops = {
    bgm:  { src: "assets/bgm.mp3?v=2",          audio: null, source: null, gain: null, timer: null, currentVol: 0 },
    hvac: { src: "assets/se/hvac_loop.mp3", audio: null, source: null, gain: null, timer: null, currentVol: 0 }
  };

  const SE_MAP = {
    tap:        { src: "assets/se/tap.mp3",         vol: 0.34 },
    move:       { src: "assets/se/tap.mp3",         vol: 0.16 },
    pickup:     { src: "assets/se/pickup.mp3",      vol: 0.50 },
    boxOpen:    { src: "assets/se/box_open.mp3",    vol: 0.62 },
    paper:      { src: "assets/se/paper.mp3",       vol: 0.60 },
    breaker:    { src: "assets/se/breaker.mp3",     vol: 0.74 },
    trip:       { src: "assets/se/trip.mp3",        vol: 0.72 },
    metalClink: { src: "assets/se/metal_clink.mp3", vol: 0.64 },
    unlock:     { src: "assets/se/unlock.mp3",      vol: 0.76 },
    doorLocked: { src: "assets/se/door_locked.mp3", vol: 0.66 },
    error:      { src: "assets/se/error.mp3",       vol: 0.56 },
    clear:      { src: "assets/se/door_open.mp3",   vol: 0.78 }
  };

  let audioCtx = null;
  const decodedBySrc = new Map();
  const pendingBySrc = new Map();

  function getAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function unlockOnGesture() {
    if (audioCtx && audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    if (started && !muted && !bgPaused) {
      Object.keys(loops).forEach((key) => {
        const slot = loops[key];
        if (slot.audio && slot.audio.paused && slot.currentVol > 0.001) {
          slot.audio.play().catch(() => {});
        }
      });
    }
  }
  document.addEventListener("pointerdown", unlockOnGesture, { passive: true });
  document.addEventListener("touchend", unlockOnGesture, { passive: true });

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
      a.preload = "none";
      a.volume = 1; // iOS Safari では無効なため GainNode 側で全制御
      slot.audio = a;
    }
    const ctx = getAudioContext();
    if (ctx && !slot.gain && typeof ctx.createMediaElementSource === "function") {
      try {
        slot.source = ctx.createMediaElementSource(slot.audio);
        slot.gain = ctx.createGain();
        slot.gain.gain.value = 0;
        slot.source.connect(slot.gain);
        slot.gain.connect(ctx.destination);
      } catch (_) {}
    }
    return slot;
  }

  function fadeLoop(key, targetVol, durationMs = 420) {
    const slot = ensureLoop(key);
    const audio = slot.audio;
    const dest = (muted || bgPaused) ? 0 : Math.max(0, Math.min(1, targetVol));
    slot.currentVol = dest;

    if (dest > 0.001 && audio.paused) {
      audio.play().catch(() => {});
    }
    if (slot.timer) {
      clearTimeout(slot.timer);
      slot.timer = null;
    }

    const ctx = getAudioContext();
    if (ctx && slot.gain) {
      const now = ctx.currentTime;
      const g = slot.gain.gain;
      try {
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(dest, now + Math.max(0.05, durationMs / 1000));
      } catch (_) {
        g.value = dest;
      }
      if (dest <= 0.001) {
        slot.timer = setTimeout(() => {
          if (slot.currentVol <= 0.001 && !audio.paused) {
            audio.pause();
          }
          slot.timer = null;
        }, durationMs + 60);
      }
      return;
    }

    // フォールバック（AudioContext 非対応環境のみ）
    audio.volume = dest;
    if (dest <= 0.001 && !audio.paused) audio.pause();
  }

  function applyAmbientLevels() {
    if (!started) return;
    const { room, cleared } = lastEnv;
    const bgmVol = cleared ? 0.36 : 0.26;
    const hvacVol = cleared ? 0.05 : (room === 1 ? 0.13 : 0.10);
    fadeLoop("bgm", bgmVol, 480);
    fadeLoop("hvac", hvacVol, 460);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      bgPaused = true;
      Object.keys(loops).forEach((key) => {
        const slot = loops[key];
        if (slot.timer) { clearTimeout(slot.timer); slot.timer = null; }
        if (slot.audio && !slot.audio.paused) {
          slot.audio.pause();
        }
      });
    } else {
      bgPaused = false;
      if (audioCtx && audioCtx.state !== "running") {
        audioCtx.resume().catch(() => {});
      }
      if (started && !muted) applyAmbientLevels();
    }
  });

  function playSe(key) {
    if (muted || bgPaused) return;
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
      if (!readyBuf || muted || bgPaused) return;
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
    startExperience() {
      getAudioContext();
      preloadSe();
      started = true;
      bgPaused = document.hidden;
      applyAmbientLevels();
    },
    updateEnvironment(env) {
      lastEnv = { ...lastEnv, ...env };
      applyAmbientLevels();
    },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (_) {}
      if (muted) {
        fadeLoop("bgm", 0, 180);
        fadeLoop("hvac", 0, 180);
      } else {
        applyAmbientLevels();
      }
      return muted;
    },
    unlockOnGesture() { this.startExperience(); },
    doorOpen()   { playSe("clear"); },
    tap()        { playSe("tap"); },
    move()       { playSe("move"); },
    pickup()     { playSe("pickup"); },
    boxOpen()    { playSe("boxOpen"); },
    paper()      { playSe("paper"); },
    breaker()    { playSe("breaker"); },
    trip()       { playSe("trip"); },
    metalClink() { playSe("metalClink"); },
    unlock()     { playSe("unlock"); },
    doorLocked() { playSe("doorLocked"); },
    error()      { playSe("error"); },
    clear()      { playSe("clear"); }
  };
})();
