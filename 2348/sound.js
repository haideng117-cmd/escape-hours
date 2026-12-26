// Lyria 4 BGM ＋ 実録音MP3（Web Audio AudioBuffer ゼロ遅延SE＆環境音） — 23:48 暗室
const Sound = (() => {
  let muted = false;
  let started = false;
  let soloAmbient = null; // null | "drip" | "none"
  let lastEnv = { room: 0, whiteLight: true, safeLight: false, cleared: false };

  const loops = {
    bgm:  { src: "assets/bgm.mp3?v=2", audio: null, timer: null },
    drip: { src: "assets/se/water_drip.mp3", audio: null, timer: null }
  };

  const SE_MAP = {
    tap:        { src: "assets/se/tap.mp3",         vol: 0.34 },
    move:       { src: "assets/se/tap.mp3",         vol: 0.16 },
    pickup:     { src: "assets/se/pickup.mp3",      vol: 0.48 },
    switchFlip: { src: "assets/se/switch.mp3",      vol: 0.78 },
    dial:       { src: "assets/se/dial.mp3",        vol: 0.56 },
    unlock:     { src: "assets/se/unlock.mp3",      vol: 0.72 },
    boxOpen:    { src: "assets/se/box_open.mp3",    vol: 0.65 },
    paper:      { src: "assets/se/paper.mp3",       vol: 0.58 },
    pour:       { src: "assets/se/pour.mp3",        vol: 0.76 },
    splash:     { src: "assets/se/splash.mp3",      vol: 0.64 },
    shutter:    { src: "assets/se/shutter.mp3",     vol: 0.72 },
    timerTick:  { src: "assets/se/timer_tick.mp3",  vol: 0.54 },
    keypadBeep: { src: "assets/se/beep.mp3",        vol: 0.46 },
    doorLocked: { src: "assets/se/door_locked.mp3", vol: 0.65 },
    error:      { src: "assets/se/error.mp3",       vol: 0.55 },
    clear:      { src: "assets/se/door_open.mp3",   vol: 0.78 }
  };

  // Web Audio API で実録音MP3を一度だけメモリ展開（HTTP 206再通信＆遅延ゼロ）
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
      fadeLoop("drip", soloAmbient === "drip" ? 0.48 : 0, 220);
      return;
    }

    const { room, whiteLight, safeLight, cleared } = lastEnv;
    const isSafelightOnly = !whiteLight && safeLight;
    const isBlackout = !whiteLight && !safeLight;

    const bgmVol = cleared ? 0.50 : (isBlackout ? 0.16 : (isSafelightOnly ? 0.36 : 0.44));
    fadeLoop("bgm", bgmVol, 450);

    const dripVol = cleared ? 0 : (room === 0 ? 0.22 : 0.07);
    fadeLoop("drip", dripVol, 380);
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

    // 初回デコード完了前なら即デコードして鳴らす（1回限り）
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
        fadeLoop("drip", 0, 180);
      } else {
        applyAmbientLevels();
      }
      return muted;
    },
    tap()        { playSe("tap"); },
    move()       { playSe("move"); },
    pickup()     { playSe("pickup"); },
    switchFlip() { playSe("switchFlip"); },
    dial()       { playSe("dial"); },
    unlock()     { playSe("unlock"); },
    boxOpen()    { playSe("boxOpen"); },
    paper()      { playSe("paper"); },
    pour()       { playSe("pour"); },
    splash()     { playSe("splash"); },
    shutter()    { playSe("shutter"); },
    timerTick()  { playSe("timerTick"); },
    keypadBeep() { playSe("keypadBeep"); },
    doorLocked() { playSe("doorLocked"); },
    error()      { playSe("error"); },
    clear()      { playSe("clear"); }
  };
})();
