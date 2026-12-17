// Lyria 4 BGM ＋ 本物の生録音MP3（効果音＆環境音）オーディオエンジン
const Sound = (() => {
  let muted = false;
  let started = false;
  let soloAmbient = null; // null | "rain" | "washer" | "none"
  let lastEnv = { room: 0, washersOn: true, uvOn: false, lightOn: true, cleared: false };

  // ループ再生トラック（BGM / 本物の雨音 / 本物の洗濯機音）
  const loops = {
    bgm: { src: "assets/bgm.mp3", audio: null, timer: null },
    rain: { src: "assets/se/rain.mp3", audio: null, timer: null },
    washer: { src: "assets/se/washer_loop.mp3", audio: null, timer: null }
  };

  // 単発SE（すべて実録音・高品質MP3）
  const SE_MAP = {
    tap:         { src: "assets/se/tap.mp3",          vol: 0.35 },
    move:        { src: "assets/se/tap.mp3",          vol: 0.16 },
    pickup:      { src: "assets/se/pickup.mp3",       vol: 0.45 },
    coin:        { src: "assets/se/coin_drop.mp3",    vol: 0.65 },
    coinInsert:  { src: "assets/se/coin_insert.mp3",  vol: 0.72 },
    unlock:      { src: "assets/se/unlock.mp3",       vol: 0.72 },
    switchClick: { src: "assets/se/switch_click.mp3", vol: 0.6  },
    breakerFlip: { src: "assets/se/breaker.mp3",      vol: 0.85 },
    breakerTrip: { src: "assets/se/trip.mp3",         vol: 0.78 },
    uvHum:       { src: "assets/se/breaker.mp3",      vol: 0.6  },
    keypadBeep:  { src: "assets/se/beep.mp3",         vol: 0.48 },
    doorLocked:  { src: "assets/se/door_locked.mp3",  vol: 0.65 },
    error:       { src: "assets/se/error.mp3",        vol: 0.55 },
    clear:       { src: "assets/se/door_open.mp3",    vol: 0.78 }
  };

  // 事前ロード用キャッシュ（連打時は cloneNode で途切れなく重ね鳴らし）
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

    // サウンド試聴モードの単体環境音
    if (soloAmbient !== null) {
      fadeLoop("rain", soloAmbient === "rain" ? 0.52 : 0, 220);
      fadeLoop("washer", soloAmbient === "washer" ? 0.45 : 0, 220);
      return;
    }

    const { room, washersOn, uvOn, lightOn, cleared } = lastEnv;
    const isUvOnly = !lightOn && uvOn;
    const isBlackout = !lightOn && !uvOn;

    // Lyria BGM
    const bgmVol = cleared ? 0.52 : (isBlackout ? 0.16 : (isUvOnly ? 0.34 : 0.46));
    fadeLoop("bgm", bgmVol, 500);

    // 本物の雨音（出入口 room=2 やクリア時に少し広がる）
    const rainVol = cleared ? 0.42 : (room === 2 ? 0.24 : 0.11);
    fadeLoop("rain", rainVol, 450);

    // 本物の洗濯機動作音（洗濯機ブレーカーON時のみ！OFFでピタッと止まる）
    const washerVol = !washersOn || cleared
      ? 0
      : (room === 0 ? 0.26 : 0.09);
    fadeLoop("washer", washerVol, 320);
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
      soloAmbient = mode; // null | "rain" | "washer" | "none"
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
        fadeLoop("rain", 0, 180);
        fadeLoop("washer", 0, 180);
      } else {
        applyAmbientLevels();
      }
      return muted;
    },
    tap()         { playSe("tap"); },
    move()        { playSe("move"); },
    pickup()      { playSe("pickup"); },
    coin()        { playSe("coin"); },
    coinInsert()  { playSe("coinInsert"); },
    unlock()      { playSe("unlock"); },
    switchClick() { playSe("switchClick"); },
    breakerFlip() { playSe("breakerFlip"); },
    breakerTrip() { playSe("breakerTrip"); },
    uvHum()       { playSe("uvHum"); },
    keypadBeep()  { playSe("keypadBeep"); },
    doorLocked()  { playSe("doorLocked"); },
    error()       { playSe("error"); },
    clear()       { playSe("clear"); }
  };
})();
