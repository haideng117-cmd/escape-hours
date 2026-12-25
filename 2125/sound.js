// Lyria 4 専用BGM ＋ オルゴール特別演出ループ ＋ 実録音MP3（Web Audio GainNode / AudioBuffer ゼロ遅延SE） — 21:25 イルミイベント
// iOS Safari 音量固定対策：ループ音源も HTMLAudioElement.volume ではなく GainNode で制御する
const Sound = (() => {
  const MUTE_KEY = "eh_2125_muted_v1";
  let muted = (() => {
    try { return localStorage.getItem(MUTE_KEY) === "1"; } catch (_) { return false; }
  })();
  let started = false;
  let bgPaused = false;
  let lastEnv = { room: 1, showStarted: false, cleared: false };

  const V = "?v=1";
  const loops = {
    bgm:  { src: `assets/bgm.mp3${V}`,              audio: null, source: null, gain: null, timer: null, currentVol: 0 },
    show: { src: `assets/se/musicbox_show.mp3${V}`, audio: null, source: null, gain: null, timer: null, currentVol: 0 },
    hvac: { src: `assets/se/hvac_loop.mp3${V}`,     audio: null, source: null, gain: null, timer: null, currentVol: 0 }
  };

  const SE_MAP = {
    tap:         { src: `assets/se/tap.mp3${V}`,          vol: 0.34 },
    move:        { src: `assets/se/tap.mp3${V}`,          vol: 0.16 },
    pickup:      { src: `assets/se/pickup.mp3${V}`,       vol: 0.52 },
    boxOpen:     { src: `assets/se/box_open.mp3${V}`,     vol: 0.64 },
    dial:        { src: `assets/se/dial.mp3${V}`,         vol: 0.48 },
    switchClick: { src: `assets/se/switch_click.mp3${V}`, vol: 0.58 },
    breaker:     { src: `assets/se/breaker.mp3${V}`,      vol: 0.72 },
    metalClink:  { src: `assets/se/metal_clink.mp3${V}`,  vol: 0.60 },
    nutCrack:    { src: `assets/se/nut_crack.mp3${V}`,    vol: 0.68 },
    woodCrack:   { src: `assets/se/wood_crack.mp3${V}`,   vol: 0.58 },
    timerTick:   { src: `assets/se/timer_tick.mp3${V}`,   vol: 0.46 },
    cuckooDoor:  { src: `assets/se/cuckoo_door.mp3${V}`,  vol: 0.66 },
    cuckooCall:  { src: `assets/se/cuckoo_call.mp3${V}`,  vol: 0.62 },
    unlock:      { src: `assets/se/unlock.mp3${V}`,       vol: 0.76 },
    error:       { src: `assets/se/error.mp3${V}`,        vol: 0.54 },
    clear:       { src: `assets/se/door_open.mp3${V}`,    vol: 0.76 }
  };

  // 実録音チャイム（metal_clink.mp3）の再生速度変更による4色ベル音階（オシレーター合成音ゼロ）
  const BELL_RATES = {
    blue:   0.94,
    green:  1.12,
    red:    1.26,
    yellow: 1.50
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
      step++;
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
    if (muted || bgPaused || lastEnv.cleared) {
      fadeLoop("bgm", 0, 280);
      fadeLoop("show", 0, 280);
      fadeLoop("hvac", 0, 280);
      return;
    }
    if (lastEnv.showStarted) {
      fadeLoop("bgm", 0, 520);
      fadeLoop("show", 0.34, 620);
      fadeLoop("hvac", 0.05, 500);
    } else {
      const bgmVol = lastEnv.room === 1 ? 0.25 : 0.21;
      fadeLoop("bgm", bgmVol, 480);
      fadeLoop("show", 0, 360);
      fadeLoop("hvac", 0.09, 480);
    }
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
        if (typeof env.room === "number") lastEnv.room = env.room;
        if (typeof env.showStarted === "boolean") lastEnv.showStarted = env.showStarted;
        if (typeof env.cleared === "boolean") lastEnv.cleared = env.cleared;
      }
      applyLoops();
    },
    bellNote(color) {
      playSe("metalClink", BELL_RATES[color] || 1.0);
    },
    tap:         () => playSe("tap"),
    move:        () => playSe("move"),
    pickup:      () => playSe("pickup"),
    boxOpen:     () => playSe("boxOpen"),
    dial:        () => playSe("dial"),
    switchClick: () => playSe("switchClick"),
    breaker:     () => playSe("breaker"),
    metalClink:  () => playSe("metalClink"),
    nutCrack:    () => playSe("nutCrack"),
    woodCrack:   () => playSe("woodCrack"),
    timerTick:   () => playSe("timerTick"),
    cuckooDoor:  () => playSe("cuckooDoor"),
    cuckooCall:  () => playSe("cuckooCall"),
    unlock:      () => playSe("unlock"),
    error:       () => playSe("error"),
    clear:       () => playSe("clear"),
    listSeKeys:  () => Object.keys(SE_MAP),
    playByKey:   (k) => playSe(k)
  };
})();
