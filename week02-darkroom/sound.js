// Lyria 4 BGM ＋ 実録音MP3（効果音＆環境音）オーディオエンジン — Week 02 暗室
const Sound = (() => {
  let muted = false;
  let started = false;
  let soloAmbient = null; // null | "drip" | "none"
  let lastEnv = { room: 0, whiteLight: true, safeLight: false, cleared: false };

  const loops = {
    bgm:  { src: "assets/bgm.mp3", audio: null, timer: null },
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

  const seTemplates = {};
  function preloadSe() {
    Object.entries(SE_MAP).forEach(([key, def]) => {
      if (seTemplates[key]) return;
      const a = new Audio(def.src);
      a.preload = "auto";
      seTemplates[key] = a;
    });
  }

  function ensureLoop(key) {
    const slot = loops[key];
    if (!slot.audio) {
      const a = new Audio(slot.src);
      a.loop = true;
      a.volume = 0;
      a.preload = "auto";
      slot.audio = a;
    }
    return slot;
  }

  function fadeLoop(key, targetVol, durationMs = 450) {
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
    fadeLoop("bgm", bgmVol, 500);

    // シンク側（room=0）で水滴音が少し近づき、他視点では控えめに響く
    const dripVol = cleared ? 0 : (room === 0 ? 0.22 : 0.07);
    fadeLoop("drip", dripVol, 420);
  }

  function playSe(key) {
    if (muted) return;
    const def = SE_MAP[key];
    if (!def) return;
    preloadSe();
    const base = seTemplates[key];
    const node = base ? base.cloneNode(true) : new Audio(def.src);
    node.volume = def.vol;
    node.play().catch(() => {});
  }

  return {
    isMuted() {
      return muted;
    },
    getDebugStatus() {
      return {
        bgmPlaying: Boolean(loops.bgm.audio && !loops.bgm.audio.paused),
        muted,
        soloAmbient
      };
    },
    pauseGameBgm() {
      fadeLoop("bgm", 0, 180);
    },
    setSoloAmbient(mode) {
      soloAmbient = mode; // null | "drip" | "none"
      applyAmbientLevels();
    },
    startExperience() {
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
