// Lyria 4 専用BGM ＋ 実録音MP3（Web Audio GainNode 音量制御・ゼロ遅延SE・iOS Safari 爆音対策） — 15:20 天文台ドーム
const Sound = (() => {
  const MUTE_KEY = "eh_1520_muted_v1";
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (_) {}

  let started = false;
  let bgPaused = false;
  let lastEnv = { room: 0, slitClosed: false, cleared: false };

  const BGM_SRC = "assets/bgm.mp3?v=2";
  const HVAC_SRC = "assets/se/hvac_loop.mp3";

  const SE_MAP = {
    tap:         { src: "assets/se/tap.mp3",          vol: 0.34 },
    move:        { src: "assets/se/tap.mp3",          vol: 0.16 },
    pickup:      { src: "assets/se/pickup.mp3",       vol: 0.48 },
    boxOpen:     { src: "assets/se/box_open.mp3",     vol: 0.60 },
    dial:        { src: "assets/se/dial.mp3",         vol: 0.56 },
    metalClink:  { src: "assets/se/metal_clink.mp3",  vol: 0.62 },
    slide:       { src: "assets/se/slide.mp3",        vol: 0.68 },
    switchClick: { src: "assets/se/switch_click.mp3", vol: 0.64 },
    unlock:      { src: "assets/se/unlock.mp3",       vol: 0.76 },
    doorLocked:  { src: "assets/se/door_locked.mp3",  vol: 0.66 },
    error:       { src: "assets/se/error.mp3",        vol: 0.52 },
    clear:       { src: "assets/se/door_open.mp3",    vol: 0.78 }
  };

  let audioCtx = null;
  const decodedBySrc = new Map();
  const pendingBySrc = new Map();

  // BGM: MediaElementSource -> GainNode（iOS Safari でも GainNode 経由なら音量制御・フェードが効く）
  let bgmAudio = null;
  let bgmSourceNode = null;
  let bgmGain = null;

  // HVAC: AudioBufferSourceNode(loop=true) -> GainNode（シームレス・音量制御完全対応）
  let hvacGain = null;
  let hvacSource = null;
  let hvacLoading = false;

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

  function ensureBgmGraph() {
    const ctx = getAudioContext();
    if (!ctx) return null;
    if (!bgmAudio) {
      bgmAudio = new Audio(BGM_SRC);
      bgmAudio.loop = true;
      bgmAudio.preload = "none";
      bgmAudio.playsInline = true;
      // MediaElement 側は固定1.0にして、音量はすべて GainNode で制御する
      bgmAudio.volume = 1;
    }
    if (!bgmGain) {
      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0;
      bgmGain.connect(ctx.destination);
    }
    if (!bgmSourceNode) {
      try {
        bgmSourceNode = ctx.createMediaElementSource(bgmAudio);
        bgmSourceNode.connect(bgmGain);
      } catch (_) {}
    }
    return { ctx, audio: bgmAudio, gain: bgmGain };
  }

  function rampGain(gainNode, targetVol, durationMs = 420) {
    if (!gainNode || !audioCtx) return;
    const now = audioCtx.currentTime;
    const dest = (muted || bgPaused) ? 0 : Math.max(0, Math.min(1, targetVol));
    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(gainNode.gain.value, now);
    gainNode.gain.linearRampToValueAtTime(dest, now + Math.max(0.02, durationMs / 1000));
  }

  function ensureHvacRunning() {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (!hvacGain) {
      hvacGain = ctx.createGain();
      hvacGain.gain.value = 0;
      hvacGain.connect(ctx.destination);
    }
    if (hvacSource || hvacLoading) return;
    hvacLoading = true;
    decodeSeSrc(HVAC_SRC).then((buf) => {
      hvacLoading = false;
      if (!buf || !audioCtx || hvacSource) return;
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(hvacGain);
      src.start(0);
      hvacSource = src;
      applyAmbientLevels();
    });
  }

  function stopBgmIfMuted() {
    if (bgmAudio && (muted || bgPaused) && !bgmAudio.paused) {
      bgmAudio.pause();
    }
  }

  function unlockOnGesture() {
    if (audioCtx && audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    if (started && !muted && !bgPaused) {
      const bgm = ensureBgmGraph();
      if (bgm && bgm.audio.paused) {
        bgm.audio.play().catch(() => {});
      }
      ensureHvacRunning();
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

  function applyAmbientLevels(durationMs = 460) {
    if (!started) return;
    const { slitClosed, cleared } = lastEnv;
    const bgmVol = cleared ? 0.36 : (slitClosed ? 0.22 : 0.26);
    const hvacVol = cleared ? 0.05 : (slitClosed ? 0.09 : 0.16);

    const bgm = ensureBgmGraph();
    if (bgm) {
      if (!muted && !bgPaused && bgm.audio.paused) {
        bgm.audio.play().catch(() => {});
      }
      rampGain(bgm.gain, bgmVol, durationMs);
      if (muted || bgPaused) {
        setTimeout(stopBgmIfMuted, Math.min(260, durationMs + 40));
      }
    }

    if (!muted && !bgPaused) {
      ensureHvacRunning();
    }
    if (hvacGain) {
      rampGain(hvacGain, hvacVol, durationMs);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      bgPaused = true;
      if (bgmGain) rampGain(bgmGain, 0, 80);
      if (hvacGain) rampGain(hvacGain, 0, 80);
      if (bgmAudio && !bgmAudio.paused) bgmAudio.pause();
    } else {
      bgPaused = false;
      if (audioCtx && audioCtx.state !== "running") {
        audioCtx.resume().catch(() => {});
      }
      if (started && !muted) {
        applyAmbientLevels(320);
      }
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
      applyAmbientLevels(460);
    },
    updateEnvironment(env) {
      lastEnv = { ...lastEnv, ...env };
      applyAmbientLevels(460);
    },
    toggleMute() {
      muted = !muted;
      try {
        localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      } catch (_) {}
      applyAmbientLevels(180);
      return muted;
    },
    tap()         { playSe("tap"); },
    move()        { playSe("move"); },
    pickup()      { playSe("pickup"); },
    boxOpen()     { playSe("boxOpen"); },
    dial()        { playSe("dial"); },
    metalClink()  { playSe("metalClink"); },
    slide()       { playSe("slide"); },
    switchClick() { playSe("switchClick"); },
    unlock()      { playSe("unlock"); },
    doorLocked()  { playSe("doorLocked"); },
    error()       { playSe("error"); },
    clear()       { playSe("clear"); }
  };
})();
