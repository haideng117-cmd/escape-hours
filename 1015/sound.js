// Lyria 4 専用BGM ＋ 境内環境音ループ ＋ 実録音MP3（Web Audio AudioBuffer ゼロ遅延SE） — AM 10:15 の開運おみくじ堂
// AudioBuffer 一度だけデコード＆即時再生・iOS Safari 音量制御のため GainNode 統一
const Sound = (() => {
  const MUTE_KEY = "eh_1015_muted_v1";
  let muted = (() => {
    try { return localStorage.getItem(MUTE_KEY) === "1"; } catch (_) { return false; }
  })();
  let started = false;
  let bgPaused = false;
  let lastEnv = { scene: "A", cleared: false };

  const loops = {
    bgm:       { src: "assets/bgm.mp3",             audio: null, source: null, gain: null, timer: null, currentVol: 0 },
    courtyard: { src: "assets/se/courtyard_loop.mp3", audio: null, source: null, gain: null, timer: null, currentVol: 0 }
  };

  const SE_MAP = {
    tap:         { src: "assets/se/tap.mp3",         vol: 0.34 },
    move:        { src: "assets/se/tap.mp3",         vol: 0.18 },
    pickup:      { src: "assets/se/pickup.mp3",      vol: 0.56 },
    dial:        { src: "assets/se/dial.mp3",        vol: 0.50 },
    box_open:    { src: "assets/se/box_open.mp3",    vol: 0.64 },
    drawer_open: { src: "assets/se/drawer_open.mp3", vol: 0.62 },
    unlock:      { src: "assets/se/unlock.mp3",      vol: 0.72 },
    error:       { src: "assets/se/error.mp3",       vol: 0.52 },
    door_locked: { src: "assets/se/door_locked.mp3", vol: 0.60 },
    door_open:   { src: "assets/se/door_open.mp3",   vol: 0.76 },
    bonsai_put:  { src: "assets/se/bonsai_put.mp3",  vol: 0.62 },
    seal_clack:  { src: "assets/se/seal_clack.mp3",  vol: 0.68 },
    slide:       { src: "assets/se/slide.mp3",       vol: 0.60 }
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
      a.volume = 1;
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
      clearInterval(slot.timer);
      clearTimeout(slot.timer);
      slot.timer = null;
    }

    const ctx = audioCtx;
    if (slot.gain && ctx) {
      const now = ctx.currentTime;
      const g = slot.gain.gain;
      try {
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(dest, now + Math.max(0.04, durationMs / 1000));
      } catch (_) {
        g.value = dest;
      }
      if (dest <= 0.001) {
        slot.timer = setTimeout(() => {
          slot.timer = null;
          if (slot.currentVol <= 0.001 && !audio.paused) audio.pause();
        }, durationMs + 60);
      }
      return;
    }

    const steps = Math.max(1, Math.round(durationMs / 40));
    const startVol = audio.volume;
    let step = 0;
    slot.timer = setInterval(() => {
      step += 1;
      const ratio = Math.min(1, step / steps);
      audio.volume = Math.max(0, Math.min(1, startVol + (dest - startVol) * ratio));
      if (step >= steps) {
        clearInterval(slot.timer);
        slot.timer = null;
        if (dest <= 0.001 && !audio.paused) audio.pause();
      }
    }, 40);
  }

  function playBuffer(buf, vol, rate = 1.0) {
    const ctx = getAudioContext();
    if (!ctx || !buf) return;
    try {
      const srcNode = ctx.createBufferSource();
      srcNode.buffer = buf;
      if (rate !== 1.0) srcNode.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      srcNode.connect(gain);
      gain.connect(ctx.destination);
      srcNode.start(0);
    } catch (_) {}
  }

  function playSe(key, rate = 1.0) {
    if (muted) return;
    const def = SE_MAP[key];
    if (!def) return;
    preloadSe();
    const cached = decodedBySrc.get(def.src);
    if (cached) {
      playBuffer(cached, def.vol, rate);
      return;
    }
    decodeSeSrc(def.src).then((buf) => {
      if (buf && !muted) playBuffer(buf, def.vol, rate);
    });
  }

  function applyLoops() {
    if (!started) return;
    if (muted || bgPaused) {
      fadeLoop("bgm", 0, 260);
      fadeLoop("courtyard", 0, 260);
      return;
    }
    if (lastEnv.cleared) {
      fadeLoop("bgm", 0.24, 520);
      fadeLoop("courtyard", 0.14, 520);
      return;
    }
    // 場面C（引き戸・境内側）は環境音をわずかに高め、屋内A/Bは柔らかく保つ
    const courtyardVol = lastEnv.scene === "C" ? 0.13 : 0.08;
    fadeLoop("bgm", 0.23, 460);
    fadeLoop("courtyard", courtyardVol, 460);
  }

  document.addEventListener("visibilitychange", () => {
    bgPaused = document.hidden;
    applyLoops();
  });

  return {
    isMuted: () => muted,
    setMuted(next) {
      muted = Boolean(next);
      try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (_) {}
      applyLoops();
    },
    toggleMute() {
      this.setMuted(!muted);
      return muted;
    },
    start() {
      started = true;
      getAudioContext();
      preloadSe();
      applyLoops();
    },
    updateEnvironment(env) {
      if (env && typeof env === "object") {
        if (typeof env.scene === "string") lastEnv.scene = env.scene;
        if (typeof env.cleared === "boolean") lastEnv.cleared = env.cleared;
      }
      applyLoops();
    },
    tap:        () => playSe("tap"),
    move:       () => playSe("move"),
    pickup:     () => playSe("pickup"),
    dial:       () => playSe("dial"),
    boxOpen:    () => playSe("box_open"),
    drawerOpen: () => playSe("drawer_open"),
    unlock:     () => playSe("unlock"),
    error:      () => playSe("error"),
    doorLocked: () => playSe("door_locked"),
    doorOpen:   () => playSe("door_open"),
    bonsaiPut:  () => playSe("bonsai_put"),
    sealClack:  () => playSe("seal_clack"),
    slide:      () => playSe("slide"),
    listSeKeys: () => Object.keys(SE_MAP).filter((k) => k !== "move"),
    playByKey:  (k) => playSe(k)
  };
})();
