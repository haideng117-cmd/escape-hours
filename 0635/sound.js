// Lyria 4 専用BGM ＋ 実録音MP3（Web Audio GainNode 音量制御・ゼロ遅延SE・iOS Safari 対応） — AM 6:35 のからくり茶室
const Sound = (() => {
  const MUTE_KEY = "eh_0635_muted_v1";
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (_) {}

  let started = false;
  let bgPaused = false;
  let lastEnv = { room: 0, hibachiLit: false, shishiWaiting: false, cleared: false };

  const V = "?v=2";
  const BGM_SRC = `assets/bgm.mp3${V}`;
  const COURTYARD_SRC = `assets/se/courtyard_loop.mp3${V}`;
  const CHARCOAL_SRC = `assets/se/charcoal_loop.mp3${V}`;

  const SE_MAP = {
    tap:         { src: `assets/se/tap.mp3${V}`,           vol: 0.34 },
    move:        { src: `assets/se/tap.mp3${V}`,           vol: 0.16 },
    pickup:      { src: `assets/se/pickup.mp3${V}`,        vol: 0.48 },
    slide:       { src: `assets/se/slide.mp3${V}`,         vol: 0.62 },
    sealClack:   { src: `assets/se/seal_clack.mp3${V}`,    vol: 0.66 },
    bonsaiPut:   { src: `assets/se/bonsai_put.mp3${V}`,    vol: 0.56 },
    drawerOpen:  { src: `assets/se/drawer_open.mp3${V}`,   vol: 0.60 },
    boxOpen:     { src: `assets/se/box_open.mp3${V}`,      vol: 0.66 },
    dial:        { src: `assets/se/dial.mp3${V}`,          vol: 0.58 },
    metalClink:  { src: `assets/se/metal_clink.mp3${V}`,   vol: 0.60 },
    ceramicBreak:{ src: `assets/se/ceramic_break.mp3${V}`, vol: 0.72 },
    flintIgnite: { src: `assets/se/flint_ignite.mp3${V}`,  vol: 0.68 },
    pour:        { src: `assets/se/pour.mp3${V}`,          vol: 0.64 },
    splash:      { src: `assets/se/splash.mp3${V}`,        vol: 0.58 },
    fireSizzle:  { src: `assets/se/fire_sizzle.mp3${V}`,   vol: 0.72 },
    birdWhistle: { src: `assets/se/bird_whistle.mp3${V}`,  vol: 0.52 },
    shishiClack: { src: `assets/se/shishi_clack.mp3${V}`,  vol: 0.78 },
    cuckoo:      { src: `assets/se/cuckoo_call.mp3${V}`,   vol: 0.28 },
    waterDrip:   { src: `assets/se/water_drip.mp3${V}`,    vol: 0.44 },
    unlock:      { src: `assets/se/unlock.mp3${V}`,        vol: 0.76 },
    doorLocked:  { src: `assets/se/door_locked.mp3${V}`,   vol: 0.64 },
    error:       { src: `assets/se/error.mp3${V}`,         vol: 0.50 },
    clear:       { src: `assets/se/door_open.mp3${V}`,     vol: 0.80 }
  };

  let audioCtx = null;
  const decodedBySrc = new Map();
  const pendingBySrc = new Map();

  let bgmAudio = null;
  let bgmSourceNode = null;
  let bgmGain = null;

  let courtGain = null;
  let courtSource = null;
  let courtLoading = false;

  let fireGain = null;
  let fireSource = null;
  let fireLoading = false;

  let dripGain = null;
  let dripSource = null;
  let dripLoading = false;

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

  function ensureLoop(srcUrl, getter, setter, loadingGetter, loadingSetter) {
    const ctx = getAudioContext();
    if (!ctx) return;
    let nodes = getter();
    if (!nodes.gain) {
      nodes.gain = ctx.createGain();
      nodes.gain.gain.value = 0;
      nodes.gain.connect(ctx.destination);
      setter(nodes);
    }
    if (nodes.source || loadingGetter()) return;
    loadingSetter(true);
    decodeSeSrc(srcUrl).then((buf) => {
      loadingSetter(false);
      if (!buf || !audioCtx || getter().source) return;
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(getter().gain);
      src.start(0);
      const cur = getter();
      cur.source = src;
      setter(cur);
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
      ensureAllLoops();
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

  function ensureAllLoops() {
    ensureLoop(
      COURTYARD_SRC,
      () => ({ gain: courtGain, source: courtSource }),
      (n) => { courtGain = n.gain; courtSource = n.source; },
      () => courtLoading,
      (v) => { courtLoading = v; }
    );
    ensureLoop(
      CHARCOAL_SRC,
      () => ({ gain: fireGain, source: fireSource }),
      (n) => { fireGain = n.gain; fireSource = n.source; },
      () => fireLoading,
      (v) => { fireLoading = v; }
    );
    if (lastEnv.shishiWaiting) {
      ensureLoop(
        SE_MAP.waterDrip.src,
        () => ({ gain: dripGain, source: dripSource }),
        (n) => { dripGain = n.gain; dripSource = n.source; },
        () => dripLoading,
        (v) => { dripLoading = v; }
      );
    }
  }

  function applyAmbientLevels(durationMs = 460) {
    if (!started) return;
    const { room, hibachiLit, shishiWaiting, cleared } = lastEnv;
    const bgmVol = cleared ? 0.36 : (shishiWaiting ? 0.14 : 0.25);
    const courtVol = cleared ? 0.18 : (room === 2 ? 0.17 : 0.08);
    const fireVol = (!cleared && hibachiLit) ? (room === 1 ? 0.22 : 0.07) : 0;
    const dripVol = (!cleared && shishiWaiting && room === 2) ? 0.32 : 0;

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
      ensureAllLoops();
    }
    if (courtGain) rampGain(courtGain, courtVol, durationMs);
    if (fireGain) rampGain(fireGain, fireVol, durationMs);
    if (dripGain) rampGain(dripGain, dripVol, 240);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      bgPaused = true;
      if (bgmGain) rampGain(bgmGain, 0, 80);
      if (courtGain) rampGain(courtGain, 0, 80);
      if (fireGain) rampGain(fireGain, 0, 80);
      if (dripGain) rampGain(dripGain, 0, 80);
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
      applyAmbientLevels(420);
    },
    toggleMute() {
      muted = !muted;
      try {
        localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      } catch (_) {}
      applyAmbientLevels(180);
      return muted;
    },
    play(key)      { playSe(key); },
    tap()          { playSe("tap"); },
    move()         { playSe("move"); },
    pickup()       { playSe("pickup"); },
    slide()        { playSe("slide"); },
    sealClack()    { playSe("sealClack"); },
    bonsaiPut()    { playSe("bonsaiPut"); },
    drawerOpen()   { playSe("drawerOpen"); },
    boxOpen()      { playSe("boxOpen"); },
    dial()         { playSe("dial"); },
    metalClink()   { playSe("metalClink"); },
    ceramicBreak() { playSe("ceramicBreak"); },
    flintIgnite()  { playSe("flintIgnite"); },
    pour()         { playSe("pour"); },
    splash()       { playSe("splash"); },
    fireSizzle()   { playSe("fireSizzle"); },
    birdWhistle()  { playSe("birdWhistle"); },
    shishiClack()  { playSe("shishiClack"); },
    cuckoo()       { playSe("cuckoo"); },
    unlock()       { playSe("unlock"); },
    doorLocked()   { playSe("doorLocked"); },
    error()        { playSe("error"); },
    clear()        { playSe("clear"); }
  };
})();
