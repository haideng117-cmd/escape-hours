// Lyria 4 専用BGM ＋ 実録音MP3（Web Audio GainNode 制御 — iOS Safari 音量固定/爆音対策済） — 08:05 放送室
const Sound = (() => {
  const MUTE_KEY = "eh_0805_muted_v1";
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (_) {}

  let started = false;
  let bgPaused = false;
  let lastEnv = { room: 0, unlocked: false, cleared: false };

  const SE_MAP = {
    tap:        { src: "assets/se/tap.mp3",          vol: 0.34 },
    move:       { src: "assets/se/tap.mp3",          vol: 0.16 },
    pickup:     { src: "assets/se/pickup.mp3",       vol: 0.50 },
    paper:      { src: "assets/se/paper.mp3",        vol: 0.62 },
    switchClk:  { src: "assets/se/switch_click.mp3", vol: 0.66 },
    dial:       { src: "assets/se/dial.mp3",         vol: 0.52 },
    slide:      { src: "assets/se/slide.mp3",        vol: 0.58 },
    unlock:     { src: "assets/se/unlock.mp3",       vol: 0.78 },
    doorLocked: { src: "assets/se/door_locked.mp3",  vol: 0.68 },
    error:      { src: "assets/se/error.mp3",        vol: 0.56 },
    clear:      { src: "assets/se/door_open.mp3",    vol: 0.80 }
  };

  let audioCtx = null;
  let bgmAudio = null;
  let bgmSourceNode = null;
  let bgmGainNode = null;
  let hvacGainNode = null;
  let hvacSourceNode = null;
  let hvacLoading = false;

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

  function rampGain(gainNode, targetVol, durationSec = 0.42) {
    if (!gainNode || !audioCtx) return;
    const dest = (muted || bgPaused) ? 0 : Math.max(0, Math.min(1, targetVol));
    const now = audioCtx.currentTime;
    try {
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.linearRampToValueAtTime(dest, now + Math.max(0.04, durationSec));
    } catch (_) {
      gainNode.gain.value = dest;
    }
  }

  function ensureBgmChain() {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (!bgmAudio) {
      bgmAudio = new Audio("assets/bgm.mp3?v=2");
      bgmAudio.loop = true;
      bgmAudio.preload = "none";
      bgmAudio.volume = 1; // 実際の音量は GainNode で制御（iOS Safari 対策）
    }
    if (!bgmGainNode) {
      bgmGainNode = ctx.createGain();
      bgmGainNode.gain.value = 0;
      bgmGainNode.connect(ctx.destination);
    }
    if (!bgmSourceNode) {
      try {
        bgmSourceNode = ctx.createMediaElementSource(bgmAudio);
        bgmSourceNode.connect(bgmGainNode);
      } catch (_) {
        // 一部環境で重複接続例外が出た場合のみフォールバック
      }
    }
  }

  function ensureHvacChain() {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (!hvacGainNode) {
      hvacGainNode = ctx.createGain();
      hvacGainNode.gain.value = 0;
      hvacGainNode.connect(ctx.destination);
    }
    if (hvacSourceNode || hvacLoading) return;
    hvacLoading = true;
    decodeSeSrc("assets/se/hvac_loop.mp3").then((buf) => {
      hvacLoading = false;
      if (!buf || !audioCtx || hvacSourceNode) return;
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(hvacGainNode);
      src.start(0);
      hvacSourceNode = src;
      applyAmbientLevels();
    });
  }

  function unlockOnGesture() {
    if (audioCtx && audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    if (started && !muted && !bgPaused) {
      if (bgmAudio && bgmAudio.paused) {
        bgmAudio.play().catch(() => {});
      }
      applyAmbientLevels();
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

  function applyAmbientLevels() {
    if (!started) return;
    ensureBgmChain();
    ensureHvacChain();

    const { room, unlocked, cleared } = lastEnv;
    const bgmVol = cleared ? 0.36 : (unlocked ? 0.30 : 0.24);
    const hvacVol = cleared ? 0.04 : (room === 1 ? 0.17 : 0.12);

    if (!muted && !bgPaused && bgmAudio && bgmAudio.paused) {
      bgmAudio.play().catch(() => {});
    }
    rampGain(bgmGainNode, bgmVol, 0.45);
    rampGain(hvacGainNode, hvacVol, 0.42);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      bgPaused = true;
      rampGain(bgmGainNode, 0, 0.12);
      rampGain(hvacGainNode, 0, 0.12);
      if (bgmAudio && !bgmAudio.paused) bgmAudio.pause();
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
    seKeys() { return Object.keys(SE_MAP); },
    playByKey(key) { playSe(key); },
    startExperience() {
      getAudioContext();
      preloadSe();
      started = true;
      bgPaused = document.hidden;
      applyAmbientLevels();
    },
    updateEnvironment(env) {
      lastEnv = { ...lastEnv, ...env };
      if (started) applyAmbientLevels();
    },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (_) {}
      if (muted) {
        rampGain(bgmGainNode, 0, 0.16);
        rampGain(hvacGainNode, 0, 0.16);
      } else {
        applyAmbientLevels();
      }
      return muted;
    },
    tap()        { playSe("tap"); },
    move()       { playSe("move"); },
    pickup()     { playSe("pickup"); },
    paper()      { playSe("paper"); },
    switchClk()  { playSe("switchClk"); },
    dial()       { playSe("dial"); },
    slide()      { playSe("slide"); },
    unlock()     { playSe("unlock"); },
    doorLocked() { playSe("doorLocked"); },
    error()      { playSe("error"); },
    clear()      { playSe("clear"); }
  };
})();
