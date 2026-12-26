// Lyria 4 BGM ＋ 実録音MP3（Web Audio AudioBuffer ゼロ遅延SE） — 16:45 理科準備室
const Sound = (() => {
  let muted = false;
  let started = false;
  let lastEnv = { room: 0, curtainOpen: false, cleared: false };

  const loops = {
    bgm:       { src: "assets/bgm.mp3?v=2",               audio: null, timer: null },
    courtyard: { src: "assets/se/courtyard_loop.mp3", audio: null, timer: null }
  };

  const SE_MAP = {
    tap:        { src: "assets/se/tap.mp3",          vol: 0.34 },
    move:       { src: "assets/se/tap.mp3",          vol: 0.16 },
    pickup:     { src: "assets/se/pickup.mp3",       vol: 0.48 },
    drawer:     { src: "assets/se/box_open.mp3",     vol: 0.64 },
    paper:      { src: "assets/se/paper.mp3",        vol: 0.62 },
    match:      { src: "assets/se/match_strike.mp3", vol: 0.78 },
    weight:     { src: "assets/se/coin_drop.mp3",    vol: 0.60 },
    pour:       { src: "assets/se/pour.mp3",         vol: 0.72 },
    splash:     { src: "assets/se/splash.mp3",       vol: 0.66 },
    dial:       { src: "assets/se/dial.mp3",         vol: 0.52 },
    curtain:    { src: "assets/se/shutter.mp3",      vol: 0.66 },
    keypadBeep: { src: "assets/se/beep.mp3",         vol: 0.46 },
    unlock:     { src: "assets/se/unlock.mp3",       vol: 0.74 },
    doorLocked: { src: "assets/se/door_locked.mp3",  vol: 0.66 },
    error:      { src: "assets/se/error.mp3",        vol: 0.55 },
    clear:      { src: "assets/se/door_open.mp3",    vol: 0.78 }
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
    if (!started) return;
    const { room, curtainOpen, cleared } = lastEnv;
    const bgmVol = cleared ? 0.50 : (curtainOpen ? 0.44 : 0.36);
    fadeLoop("bgm", bgmVol, 450);

    // 暗幕を開けると遠くの校庭（夕方の部活・環境音）がかすかに届く
    const courtVol = !curtainOpen ? 0 : (cleared ? 0.24 : (room === 2 ? 0.22 : 0.10));
    fadeLoop("courtyard", courtVol, 480);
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
    startExperience() {
      getAudioContext();
      preloadSe();
      started = true;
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
        fadeLoop("courtyard", 0, 180);
      } else {
        applyAmbientLevels();
      }
      return muted;
    },
    tap()        { playSe("tap"); },
    move()       { playSe("move"); },
    pickup()     { playSe("pickup"); },
    drawer()     { playSe("drawer"); },
    paper()      { playSe("paper"); },
    match()      { playSe("match"); },
    weight()     { playSe("weight"); },
    pour()       { playSe("pour"); },
    splash()     { playSe("splash"); },
    dial()       { playSe("dial"); },
    curtain()    { playSe("curtain"); },
    keypadBeep() { playSe("keypadBeep"); },
    unlock()     { playSe("unlock"); },
    doorLocked() { playSe("doorLocked"); },
    error()      { playSe("error"); },
    clear()      { playSe("clear"); }
  };
})();
