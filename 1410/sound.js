// Lyria 4 専用BGM ＋ 実録音MP3（Web Audio AudioBuffer ゼロ遅延SE ＋ 地下書庫HVAC環境音） — 14:10 地下閉架書庫
// P0-6: iOS Safari "interrupted" 復帰対応・バックグラウンド遷移時の自動一時停止/再開対応
const Sound = (() => {
  let muted = false;
  let started = false;
  let bgPaused = false;
  let lastEnv = { room: 0, aislePos: 1, cleared: false };

  const loops = {
    bgm:  { src: "assets/bgm.mp3?v=2",          audio: null, timer: null },
    hvac: { src: "assets/se/hvac_loop.mp3", audio: null, timer: null }
  };

  const SE_MAP = {
    tap:        { src: "assets/se/tap.mp3",          vol: 0.34 },
    move:       { src: "assets/se/tap.mp3",          vol: 0.16 },
    pickup:     { src: "assets/se/pickup.mp3",       vol: 0.48 },
    drawer:     { src: "assets/se/box_open.mp3",     vol: 0.62 },
    paper:      { src: "assets/se/paper.mp3",        vol: 0.62 },
    dial:       { src: "assets/se/dial.mp3",         vol: 0.54 },
    lockToggle: { src: "assets/se/switch_click.mp3", vol: 0.64 },
    stackRoll:  { src: "assets/se/stack_roll.mp3",   vol: 0.66 },
    metalClink: { src: "assets/se/metal_clink.mp3",  vol: 0.68 },
    slide:      { src: "assets/se/slide.mp3",        vol: 0.60 },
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
    // iOS Safari の "interrupted" を含め "running" 以外なら必ず再開を試みる
    if (audioCtx && audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // iOS Safari 復帰後の初回タッチ/クリックで AudioContext と環境音を再開
  function unlockOnGesture() {
    if (audioCtx && audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
    }
    if (started && !muted && !bgPaused) {
      Object.keys(loops).forEach((key) => {
        const a = loops[key].audio;
        if (a && a.paused && a.volume > 0.001) {
          a.play().catch(() => {});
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
      a.volume = 0;
      a.preload = "none";
      slot.audio = a;
    }
    return slot;
  }

  function fadeLoop(key, targetVol, durationMs = 420) {
    const slot = ensureLoop(key);
    const audio = slot.audio;
    const dest = (muted || bgPaused) ? 0 : Math.max(0, Math.min(1, targetVol));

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
    const { room, aislePos, cleared } = lastEnv;
    // Lyria 4 地下書庫BGM（探索中は静かに、脱出後は少し温かく膨らむ）
    const bgmVol = cleared ? 0.38 : (room === 1 && aislePos === 3 ? 0.24 : 0.28);
    fadeLoop("bgm", bgmVol, 480);

    // 地下書庫の静かな空調音（最奥壁面を開くと少し近づく、脱出後は静まる）
    let hvacVol = 0.14;
    if (cleared) {
      hvacVol = 0.05;
    } else if (room === 1 && aislePos === 3) {
      hvacVol = 0.22;
    } else if (room === 1) {
      hvacVol = 0.17;
    }
    fadeLoop("hvac", hvacVol, 460);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      bgPaused = true;
      Object.keys(loops).forEach((key) => {
        const slot = loops[key];
        if (slot.timer) { clearInterval(slot.timer); slot.timer = null; }
        if (slot.audio && !slot.audio.paused) {
          slot.audio.pause();
        }
      });
    } else {
      bgPaused = false;
      if (audioCtx && audioCtx.state !== "running") {
        audioCtx.resume().catch(() => {});
      }
      if (started && !muted) {
        applyAmbientLevels();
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
        fadeLoop("hvac", 0, 180);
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
    dial()       { playSe("dial"); },
    lockToggle() { playSe("lockToggle"); },
    stackRoll()  { playSe("stackRoll"); },
    metalClink() { playSe("metalClink"); },
    slide()      { playSe("slide"); },
    unlock()     { playSe("unlock"); },
    doorLocked() { playSe("doorLocked"); },
    error()      { playSe("error"); },
    clear()      { playSe("clear"); }
  };
})();
