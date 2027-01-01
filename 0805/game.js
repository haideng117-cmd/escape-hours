// AM 8:05 の放送室 — 0805 v10 (正対構図・棚統合非分岐・実写透過パーツ・3箇所以上コーナーブラケット明示)
(() => {
  "use strict";

  const SAVE_KEY = "eh_0805_save_v3";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/0805/";
  const V = "v=11";

  const LOCKER_ANSWER = [6, 2, 1]; // 1242 kHz ÷ 2CH
  const COUNTER_ANSWER = [0, 4, 8]; // 96s ÷ 2s
  const OSC_FREQS = ["100Hz", "440Hz", "1kHz", "10kHz"];
  const OSC_LEVELS = ["-20dB", "-10dB", "0dB"];
  const OSC_PHASES = ["oscL", "oscR", "lineL", "lineR"];
  const OSC_PHASE_LABELS = { oscL: "OSC L", oscR: "OSC R", lineL: "LINE L", lineR: "LINE R" };

  // OSC 実写スイッチON・トグルUP＋ジュエルLED発光パーツ座標（2K実測）
  const OSC_PART_RECTS = {
    f0: { left: 14.854, top: 24.372, width: 5.522, height: 6.279 },
    f1: { left: 25.214, top: 24.201, width: 4.752, height: 6.507 },
    f2: { left: 35.574, top: 24.372, width: 5.565, height: 6.279 },
    f3: { left: 45.719, top: 24.087, width: 5.522, height: 6.450 },
    l0: { left: 14.212, top: 34.932, width: 5.693, height: 6.450 },
    l1: { left: 24.529, top: 35.046, width: 6.464, height: 6.107 },
    l2: { left: 34.589, top: 35.103, width: 6.507, height: 6.279 },
    p0: { left: 15.711, top: 42.637, width: 6.336, height: 10.160 },
    p1: { left: 25.471, top: 42.637, width: 7.363, height: 10.160 },
    p2: { left: 36.301, top: 42.637, width: 7.192, height: 10.160 },
    p3: { left: 46.618, top: 42.694, width: 7.277, height: 10.103 }
  };
  const OSC_CRT_RECT = { left: 61.045, top: 11.187, width: 23.202, height: 30.936 };
  const OSC_COL_CENTERS = [17.6, 27.6, 38.3, 48.5];

  // 正面正対 4ch ミキサー実写つまみ軌道（白基準線と水平目盛りが完全一致）
  const FADER_LEVELS = [
    { value: "+6",  cy: 52.9 },
    { value: "0",   cy: 60.9 },
    { value: "-6",  cy: 66.8 },
    { value: "-12", cy: 72.7 },
    { value: "OFF", cy: 81.2 }
  ];
  const FADER_COLS = [
    { key: "ch1",    label: "CH-1",       topX: 26.5, botX: 26.0, hitLeft: 19.5, hitWidth: 13.5, wPct: 4.495, hPct: 8.676, anchorY: 0.474, img: `assets/parts/fader-knob-0.webp?${V}` },
    { key: "ch2",    label: "CH-2",       topX: 42.1, botX: 42.1, hitLeft: 35.3, hitWidth: 13.5, wPct: 4.195, hPct: 8.676, anchorY: 0.474, img: `assets/parts/fader-knob-1.webp?${V}` },
    { key: "ch3",    label: "CH-3 (MIC)", topX: 57.9, botX: 57.9, hitLeft: 51.1, hitWidth: 13.5, wPct: 4.324, hPct: 8.676, anchorY: 0.480, img: `assets/parts/fader-knob-2.webp?${V}` },
    { key: "master", label: "MASTER",     topX: 73.5, botX: 74.0, hitLeft: 66.9, hitWidth: 13.5, wPct: 4.238, hPct: 8.676, anchorY: 0.474, img: `assets/parts/fader-knob-3.webp?${V}` }
  ];

  // 進行表（真上正対）の影込み透過鉛筆パッチ座標
  const SHEET_PENCIL_RECT = { left: 57.344, top: 29.063, width: 42.500, height: 48.542 };

  // 整理棚統合ビューの上段ケーブル透過パッチ座標（locked / open 共用矩形）
  const SHELF_CABLE_RECT = { left: 23.984, top: 8.958, width: 56.016, height: 16.771 };

  // 南京錠超マクロ実写金属刻印タイル座標（1段ピッチ約51px@375px）
  const PADLOCK_DIGIT_RECTS = [
    { left: 61.562, top: 32.083, width: 7.578, height: 9.583, hitTop: 28, hitHeight: 18 },
    { left: 61.562, top: 50.000, width: 7.578, height: 9.583, hitTop: 46, hitHeight: 18 },
    { left: 61.562, top: 68.021, width: 7.578, height: 9.583, hitTop: 64, hitHeight: 18 }
  ];

  // カセットデッキ3桁機械式黒ドラム座標（本体表示＋専用マクロ）
  const DECK_DIGIT_COLS = [64.1, 66.2, 68.3];
  const DECK_COUNTER_MACRO_COLS = [
    { left: 27.727, hitLeft: 18.0, hitWidth: 18.2 },
    { left: 37.273, hitLeft: 36.3, hitWidth: 9.8 },
    { left: 46.818, hitLeft: 46.2, hitWidth: 15.5 }
  ];

  const ROOMS = [
    { id: "scene-studio", name: "調整卓・ブース窓" },
    { id: "scene-rack", name: "機器ラック・デッキ" },
    { id: "scene-door", name: "防音扉・整理棚" }
  ];

  const ITEMS = {
    patch_cable: { id: "patch_cable", name: "パッチケーブル", img: `assets/item-patch-cable.webp?${V}`, desc: "標準プラグ付きの黒いオーディオパッチケーブル。" },
    pencil: { id: "pencil", name: "六角鉛筆", img: `assets/item-pencil.webp?${V}`, desc: "削られた黄色い六角鉛筆。カセットテープのたるみを巻けそうだ。" },
    cassette_tape: { id: "cassette_tape", name: "フィラーテープ", img: `assets/item-cassette-slack.webp?${V}`, desc: "磁気テープがたるんでリールが見えない。" },
    acrylic_scale: { id: "acrylic_scale", name: "校正定規", img: `assets/item-acrylic-scale.webp?${V}`, desc: "透明な校正アクリル定規。進行表の波形の上に重ねられる。" }
  };

  const DEFAULT_STATE = () => ({
    room: 0,
    elapsedSec: 0,
    hintsUsed: 0,
    cleared: false,
    patchCableTaken: false,
    pencilTaken: false,
    lockerDial: [0, 0, 0],
    lockerUnlocked: false,
    lockerTaken: false,
    tapeWound: false,
    sheetScaled: false,
    tapeLoaded: false,
    deckSpeed: "HIGH",
    deckCounter: [0, 0, 5],
    deckPlaying: false,
    oscFreq: "440Hz",
    oscLevel: "-20dB",
    oscPhase: { oscL: false, oscR: false, lineL: false, lineR: false },
    oscCalibrated: false,
    wired: null, // "ch1" | "ch2" | "ch3" | null
    faders: { ch1: "OFF", ch2: "OFF", ch3: "OFF", master: "OFF" },
    unlocked: false,
    inventory: [],
    selectedItem: null
  });

  let state = DEFAULT_STATE();
  let activeZoom = null;
  let timerHandle = null;
  let saveTimer = null;
  let unlockPreviewTimer = null;
  let padlockUnlockTimer = null;
  let inputLocked = false;

  // DOM
  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");
  const clearScreen = document.getElementById("clear-screen");
  const btnStart = document.getElementById("btn-start");
  const btnContinue = document.getElementById("btn-continue");
  const btnTitleMute = document.getElementById("btn-title-mute");
  const btnMute = document.getElementById("btn-mute");
  const btnHint = document.getElementById("btn-hint");
  const btnMenu = document.getElementById("btn-menu");
  const btnShare = document.getElementById("btn-share");
  const btnReplay = document.getElementById("btn-replay");
  const shareFeedback = document.getElementById("share-feedback");

  const roomLabel = document.getElementById("room-label");
  const timerDisplay = document.getElementById("timer-display");
  const messageText = document.getElementById("message-text");
  const invSlotsEl = document.getElementById("inventory-slots");
  const stageEl = document.getElementById("stage");
  const stageFlash = document.getElementById("stage-flash");
  const stageZoom = document.getElementById("stage-zoom");
  const stageZoomContent = document.getElementById("stage-zoom-content");
  const stageNavRooms = document.getElementById("stage-nav-rooms");
  const stageZoomCloseBar = document.getElementById("stage-zoom-close-bar");
  const navLeft = document.getElementById("nav-left");
  const navRight = document.getElementById("nav-right");
  const roomDots = Array.from(document.querySelectorAll(".room-dots .dot"));

  const imgStudio = document.getElementById("img-scene-studio");
  const imgDoor = document.getElementById("img-scene-door");
  const patchDoorCable = document.getElementById("patch-door-cable");
  const patchRackCable = document.getElementById("patch-rack-cable");

  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");

  // ========== 段階プリロード ==========
  const warmed = new Set();
  function warmImages(urls) {
    urls.forEach((u) => {
      if (!u || warmed.has(u)) return;
      warmed.add(u);
      const im = new Image();
      im.decoding = "async";
      im.src = u;
    });
  }

  let bgPreloadStarted = false;
  function startBackgroundPreload() {
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    const queue = [
      `assets/scene-studio-offair.webp?${V}`,
      `assets/scene-door-unlocked.webp?${V}`,
      `assets/zoom-callsign.webp?${V}`,
      `assets/zoom-rules-plate.webp?${V}`,
      `assets/zoom-sheet-nopencil.webp?${V}`,
      `assets/zoom-sheet-scaled.webp?${V}`,
      `assets/parts/sheet-pencil.webp?${V}`,
      `assets/zoom-shelf-locked.webp?${V}`,
      `assets/zoom-shelf-open.webp?${V}`,
      `assets/zoom-shelf-empty.webp?${V}`,
      `assets/parts/shelf-cable-locked.webp?${V}`,
      `assets/parts/shelf-cable-open.webp?${V}`,
      `assets/zoom-padlock-macro.webp?${V}`,
      `assets/zoom-rack-patch-open.webp?${V}`,
      `assets/zoom-rack-patch-ch1.webp?${V}`,
      `assets/zoom-rack-patch-ch2.webp?${V}`,
      `assets/zoom-rack-patch-ch3.webp?${V}`,
      `assets/zoom-deck-empty.webp?${V}`,
      `assets/zoom-deck-high.webp?${V}`,
      `assets/zoom-deck-std.webp?${V}`,
      `assets/zoom-deck-high-play.webp?${V}`,
      `assets/zoom-deck-std-play.webp?${V}`,
      `assets/zoom-deck-counter.webp?${V}`,
      `assets/zoom-osc-base.webp?${V}`,
      `assets/zoom-mixer-base.webp?${V}`,
      `assets/zoom-mixer-base-ok.webp?${V}`
    ];
    let idx = 0;
    function pump() {
      if (idx >= queue.length) return;
      warmImages(queue.slice(idx, idx + 3));
      idx += 3;
      setTimeout(pump, 260);
    }
    setTimeout(pump, 320);
  }

  // ========== セーブ / ロード ==========
  const clampDigit = (v) => (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 9 ? Number(v) : 0);
  function sanitizeState(raw) {
    const b = DEFAULT_STATE();
    if (!raw || typeof raw !== "object") return b;
    b.room = Number.isInteger(Number(raw.room)) && raw.room >= 0 && raw.room < ROOMS.length ? Number(raw.room) : 0;
    b.elapsedSec = Number.isFinite(Number(raw.elapsedSec)) && raw.elapsedSec >= 0 ? Math.floor(raw.elapsedSec) : 0;
    b.hintsUsed = Number.isInteger(Number(raw.hintsUsed)) && raw.hintsUsed >= 0 ? raw.hintsUsed : 0;
    b.patchCableTaken = Boolean(raw.patchCableTaken);
    b.pencilTaken = Boolean(raw.pencilTaken);
    b.lockerDial = Array.isArray(raw.lockerDial) && raw.lockerDial.length === 3 ? raw.lockerDial.map(clampDigit) : [0, 0, 0];
    b.lockerUnlocked = Boolean(raw.lockerUnlocked);
    b.lockerTaken = Boolean(raw.lockerTaken);
    b.tapeWound = Boolean(raw.tapeWound);
    b.sheetScaled = Boolean(raw.sheetScaled);
    b.tapeLoaded = Boolean(raw.tapeLoaded);
    b.deckSpeed = raw.deckSpeed === "STD" ? "STD" : "HIGH";
    b.deckCounter = Array.isArray(raw.deckCounter) && raw.deckCounter.length === 3 ? raw.deckCounter.map(clampDigit) : [0, 0, 5];
    b.deckPlaying = Boolean(raw.deckPlaying);
    b.oscFreq = OSC_FREQS.includes(raw.oscFreq) ? raw.oscFreq : "440Hz";
    b.oscLevel = OSC_LEVELS.includes(raw.oscLevel) ? raw.oscLevel : "-20dB";
    if (raw.oscPhase && typeof raw.oscPhase === "object") {
      OSC_PHASES.forEach((k) => { b.oscPhase[k] = Boolean(raw.oscPhase[k]); });
    }
    b.oscCalibrated = Boolean(raw.oscCalibrated);
    b.wired = ["ch1", "ch2", "ch3"].includes(raw.wired) ? raw.wired : null;
    const validFaderVals = FADER_LEVELS.map((l) => l.value);
    if (raw.faders && typeof raw.faders === "object") {
      FADER_COLS.forEach((c) => {
        if (validFaderVals.includes(raw.faders[c.key])) b.faders[c.key] = raw.faders[c.key];
      });
    }
    b.unlocked = Boolean(raw.unlocked);
    b.inventory = Array.isArray(raw.inventory) ? raw.inventory.filter((id) => Boolean(ITEMS[id])) : [];
    // 自己修復
    if (b.patchCableTaken && !b.wired && !b.inventory.includes("patch_cable")) b.inventory.push("patch_cable");
    if (b.pencilTaken && !b.tapeWound && !b.inventory.includes("pencil")) b.inventory.push("pencil");
    if (b.lockerTaken && !b.tapeLoaded && !b.inventory.includes("cassette_tape")) b.inventory.push("cassette_tape");
    if (b.lockerTaken && !b.sheetScaled && !b.inventory.includes("acrylic_scale")) b.inventory.push("acrylic_scale");
    b.selectedItem = typeof raw.selectedItem === "string" && b.inventory.includes(raw.selectedItem) ? raw.selectedItem : null;
    return b;
  }

  function loadSave() {
    try { const r = localStorage.getItem(SAVE_KEY); return r ? sanitizeState(JSON.parse(r)) : null; } catch (_) { return null; }
  }
  function flushSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (state.cleared) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) {}
  }
  function scheduleSave() {
    if (state.cleared) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 220);
  }
  function clearSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && saveTimer) flushSave(); });
  window.addEventListener("pagehide", () => { if (saveTimer) flushSave(); });

  // ========== 共通ロジック ==========
  const phaseMatchCount = () => [
    state.oscPhase.oscL === false,
    state.oscPhase.oscR === true,
    state.oscPhase.lineL === true,
    state.oscPhase.lineR === false
  ].filter(Boolean).length;

  const checkOscOk = () => state.oscFreq === "1kHz" && state.oscLevel === "0dB" && phaseMatchCount() === 4;
  const checkDeckOk = () => state.oscCalibrated && state.tapeLoaded && state.deckSpeed === "STD" && state.deckPlaying && state.deckCounter.every((v, i) => v === COUNTER_ANSWER[i]);
  const checkFadersOk = () => state.faders.ch1 === "+6" && state.faders.ch2 === "OFF" && state.faders.ch3 === "OFF" && state.faders.master === "-6";

  function resolveOscCrtPatch() {
    const m = phaseMatchCount();
    if (m === 4) {
      if (state.oscLevel === "0dB") {
        if (state.oscFreq === "1kHz") return `assets/parts/osc-crt-max-ok.webp?${V}`;
        if (state.oscFreq === "10kHz") return `assets/parts/osc-crt-highfreq.webp?${V}`;
        return `assets/parts/osc-crt-lowfreq.webp?${V}`;
      }
      return state.oscLevel === "-10dB" ? `assets/parts/osc-crt-mid.webp?${V}` : `assets/parts/osc-crt-weak.webp?${V}`;
    }
    if (m === 3) {
      return state.oscLevel === "0dB" ? `assets/parts/osc-crt-mid.webp?${V}` : `assets/parts/osc-crt-weak.webp?${V}`;
    }
    if (m === 2 && state.oscLevel === "0dB") {
      return `assets/parts/osc-crt-weak.webp?${V}`;
    }
    return null;
  }

  function evaluateInterlock(announce = false) {
    state.oscCalibrated = checkOscOk();
    if (!state.oscCalibrated && state.deckPlaying) {
      state.deckPlaying = false;
    }
    if (!state.unlocked && state.wired === "ch1" && checkDeckOk() && checkFadersOk()) {
      state.unlocked = true;
      syncVisibility();
      Sound.unlock();
      Sound.updateEnvironment({ room: state.room, unlocked: true, cleared: false });
      const mixerImg = document.getElementById("img-mixer");
      if (mixerImg) mixerImg.src = `assets/zoom-mixer-base-ok.webp?${V}`;
      if (announce) {
        setMessage("定格 0 dB・自動フィラー送出へ切替完了！頭上の ON AIR が消灯した——右の防音扉から脱出しよう！");
        inputLocked = true;
        if (unlockPreviewTimer) clearTimeout(unlockPreviewTimer);
        unlockPreviewTimer = setTimeout(() => {
          unlockPreviewTimer = null;
          inputLocked = false;
          if (activeZoom) closeZoom();
          setRoom(0, false);
        }, 700);
      }
      scheduleSave();
      return true;
    }
    return false;
  }

  // 単一情報源：引き図・差分パッチ PNG の一括同期
  function syncVisibility() {
    imgStudio.src = state.unlocked ? `assets/scene-studio-offair.webp?${V}` : `assets/scene-studio.webp?${V}`;
    imgDoor.src = state.unlocked ? `assets/scene-door-unlocked.webp?${V}` : `assets/scene-door-nocable.webp?${V}`;
    patchDoorCable.classList.toggle("hidden", state.patchCableTaken);
    if (state.wired) {
      patchRackCable.src = `assets/parts/rack-patch-${state.wired}.webp?${V}`;
      patchRackCable.classList.remove("hidden");
    } else {
      patchRackCable.classList.add("hidden");
    }
  }

  function cancelPendingTimers() {
    if (unlockPreviewTimer) { clearTimeout(unlockPreviewTimer); unlockPreviewTimer = null; }
    if (padlockUnlockTimer) { clearTimeout(padlockUnlockTimer); padlockUnlockTimer = null; }
    inputLocked = false;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  function setMessage(text) {
    messageText.style.opacity = "0.45";
    messageText.textContent = text;
    requestAnimationFrame(() => { messageText.style.opacity = "1"; });
  }
  function errorFx() {
    stageFlash.classList.add("is-on");
    setTimeout(() => stageFlash.classList.remove("is-on"), 180);
    stageEl.classList.remove("is-shake");
    void stageEl.offsetWidth;
    stageEl.classList.add("is-shake");
  }
  function notifyDev() {
    if (window.__GAME_DEV__ && typeof window.__GAME_DEV__.onContextChange === "function") {
      window.__GAME_DEV__.onContextChange();
    }
  }
  function showScreen(name) {
    titleScreen.classList.toggle("active", name === "title");
    gameScreen.classList.toggle("active", name === "game");
    clearScreen.classList.toggle("active", name === "clear");
    notifyDev();
  }
  function setRoom(idx, playSe = false) {
    const w = (idx + ROOMS.length) % ROOMS.length;
    state.room = w;
    ROOMS.forEach((r, i) => document.getElementById(r.id).classList.toggle("active", i === w));
    roomLabel.textContent = ROOMS[w].name;
    roomDots.forEach((d) => d.classList.toggle("active", Number(d.dataset.room) === w));
    Sound.updateEnvironment({ room: w, unlocked: state.unlocked, cleared: state.cleared });
    if (playSe) Sound.move();
    scheduleSave();
    notifyDev();
  }

  // ========== インベントリ ==========
  function itemImg(id) {
    if (id === "cassette_tape") return state.tapeWound ? `assets/item-cassette-ready.webp?${V}` : `assets/item-cassette-slack.webp?${V}`;
    return ITEMS[id].img;
  }
  function itemLabel(id) {
    if (id === "cassette_tape") return state.tapeWound ? "テープ(巻済)" : "テープ(たるみ)";
    return ITEMS[id].name;
  }
  function addItem(id) {
    if (!state.inventory.includes(id)) state.inventory.push(id);
    renderInventory();
    scheduleSave();
  }
  function removeItem(id) {
    state.inventory = state.inventory.filter((x) => x !== id);
    if (state.selectedItem === id) state.selectedItem = null;
    renderInventory();
    scheduleSave();
  }
  function windTape() {
    state.tapeWound = true;
    removeItem("pencil");
    state.selectedItem = "cassette_tape";
    renderInventory();
    Sound.switchClk();
    setMessage("六角鉛筆でカセットのたるみを巻き取った！ラベル：『FILLER 08:05 / 4.75 cm/s』");
    scheduleSave();
  }
  function renderInventory() {
    invSlotsEl.innerHTML = "";
    for (let i = 0; i < 5; i += 1) {
      const id = state.inventory[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-slot" + (id ? "" : " empty");
      if (id) {
        if (state.selectedItem === id) btn.classList.add("selected");
        btn.innerHTML = `<img src="${itemImg(id)}" alt="${itemLabel(id)}" /><span class="inv-slot-label">${itemLabel(id)}</span>`;
        btn.addEventListener("click", () => {
          if (inputLocked) return;
          Sound.tap();
          if (!state.tapeWound && ((state.selectedItem === "pencil" && id === "cassette_tape") || (state.selectedItem === "cassette_tape" && id === "pencil"))) {
            windTape();
            return;
          }
          if (state.selectedItem === id) {
            inspectItem(id);
          } else {
            state.selectedItem = id;
            renderInventory();
            setMessage(`${itemLabel(id)}を選択中。もう一度タップで詳細確認。`);
          }
          scheduleSave();
        });
      }
      invSlotsEl.appendChild(btn);
    }
  }
  function inspectItem(id) {
    const desc = id === "cassette_tape" && state.tapeWound
      ? "たるみを巻き取り済み。『FILLER 08:05 / 4.75 cm/s（STD）』と読める。"
      : ITEMS[id].desc;
    modalTitle.textContent = itemLabel(id);
    modalBody.innerHTML = `<img class="item-inspect-img" src="${itemImg(id)}" alt="${itemLabel(id)}" /><p style="margin:0;">${desc}</p>`;
    const act = document.createElement("div");
    act.className = "modal-actions";
    if (id === "cassette_tape" && !state.tapeWound && state.inventory.includes("pencil")) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "minimal-btn primary";
      b.textContent = "六角鉛筆で巻き取る";
      b.addEventListener("click", () => { modalBackdrop.classList.add("hidden"); windTape(); notifyDev(); });
      act.appendChild(b);
    }
    if (state.selectedItem === id) {
      const desel = document.createElement("button");
      desel.type = "button";
      desel.className = "minimal-btn";
      desel.textContent = "選択を外す";
      desel.addEventListener("click", () => {
        state.selectedItem = null;
        renderInventory();
        modalBackdrop.classList.add("hidden");
        setMessage("アイテムの選択を外した。");
        scheduleSave();
        notifyDev();
      });
      act.appendChild(desel);
    }
    if (act.children.length) modalBody.appendChild(act);
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  // ========== ズームビュー ==========
  function closeZoom() {
    cancelPendingTimers();
    activeZoom = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    stageZoomContent.innerHTML = "";
    stageNavRooms.classList.remove("hidden");
    stageZoomCloseBar.classList.add("hidden");
    notifyDev();
  }

  function openZoom(id) {
    cancelPendingTimers();
    activeZoom = id;
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    stageNavRooms.classList.add("hidden");
    stageZoomCloseBar.classList.remove("hidden");
    stageZoomCloseBar.textContent = id === "padlock" ? "整理棚へ戻る" : (id === "deck_counter" ? "デッキへ戻る" : "元の視点へ戻る");
    stageZoomContent.innerHTML = "";

    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    if (id === "callsign") {
      // 真正面・局銘板アップ（閲覧物：操作箇所 0）
      box.innerHTML = `<img class="zoom-photo-img" src="assets/zoom-callsign.webp?${V}" alt="局銘板 JO-eh 1242 kHz STEREO (2CH)" draggable="false" />`;
      setMessage("局銘板：『JO-eh 1242 kHz / STEREO (2CH)』。");
    } else if (id === "rules") {
      // 真正面・運用規定プレート（閲覧物：操作箇所 0）
      box.innerHTML = `<img class="zoom-photo-img" src="assets/zoom-rules-plate.webp?${V}" alt="運用規定" draggable="false" />`;
      setMessage("運用規定：保管庫＝周波数÷CH数 ／ 基準信号は1kHz・0dBでMONO SUM最大化 ／ OUT = CH + MASTER = 0dB（MASTER=-6dB固定・空き&MIC=OFF）。");
    } else if (id === "sheet") {
      // 真上フラット正対・番組進行表（操作箇所 最大2 → コーナーブラケット不要、鉛筆は透過パッチ単一フラグ制御）
      warmImages([`assets/zoom-sheet-nopencil.webp?${V}`, `assets/zoom-sheet-scaled.webp?${V}`, `assets/parts/sheet-pencil.webp?${V}`]);
      const baseSrc = () => state.sheetScaled ? `assets/zoom-sheet-scaled.webp?${V}` : `assets/zoom-sheet-nopencil.webp?${V}`;
      box.innerHTML = `<img id="img-sheet" class="zoom-photo-img" src="${baseSrc()}" alt="番組進行表" draggable="false" />`;
      const im = box.querySelector("#img-sheet");

      const pencilImg = document.createElement("img");
      pencilImg.className = "zoom-part-img" + (state.pencilTaken ? " hidden" : "");
      pencilImg.draggable = false;
      pencilImg.alt = "";
      pencilImg.src = `assets/parts/sheet-pencil.webp?${V}`;
      pencilImg.style.cssText = `left:${SHEET_PENCIL_RECT.left}%; top:${SHEET_PENCIL_RECT.top}%; width:${SHEET_PENCIL_RECT.width}%; height:${SHEET_PENCIL_RECT.height}%;`;
      box.appendChild(pencilImg);

      // 波形エリア（鉛筆未取得時は左 14〜58%、取得後は全幅 14〜71% に拡張・完全非重複）
      const waveBtn = document.createElement("button");
      waveBtn.type = "button";
      waveBtn.className = "zoom-hit";
      waveBtn.setAttribute("aria-label", "波形タイムバー");
      const updateWaveRect = () => {
        waveBtn.style.cssText = `left:14%; top:39%; width:${state.pencilTaken ? 57 : 44}%; height:21%;`;
      };
      updateWaveRect();
      waveBtn.addEventListener("click", () => {
        if (state.sheetScaled) {
          Sound.paper();
          setMessage("校正定規：0s〜80s（ジングル）＋無音16s ＝ 96秒地点。1 COUNT = 2 SEC →「048」！");
        } else if (state.selectedItem === "acrylic_scale") {
          state.sheetScaled = true;
          removeItem("acrylic_scale");
          im.src = baseSrc();
          Sound.switchClk();
          setMessage("校正定規を重ねた！96秒地点（1 COUNT = 2 SEC → カウンター「048」）。");
          scheduleSave();
        } else {
          Sound.paper();
          setMessage("波形タイムバー。校正定規を選択して重ねると秒数を計測できそうだ。");
        }
      });
      box.appendChild(waveBtn);

      if (!state.pencilTaken) {
        const pb = document.createElement("button");
        pb.type = "button";
        pb.className = "zoom-hit";
        pb.style.cssText = "left:60%; top:31%; width:38%; height:46%;";
        pb.setAttribute("aria-label", "六角鉛筆");
        pb.addEventListener("click", () => {
          state.pencilTaken = true;
          addItem("pencil");
          pencilImg.classList.add("hidden");
          pb.remove();
          updateWaveRect();
          Sound.pickup();
          setMessage("「六角鉛筆」を手に入れた。");
        });
        box.appendChild(pb);
      }
      setMessage("番組進行表。08:05 自動フィラー送出は CH-1 使用 ／ 1 COUNT = 2 SEC (4.75 cm/s)。");
    } else if (id === "shelf_unit") {
      // 整理棚統合アップ（分岐廃止！上段ケーブルも中段保管庫もこの1画面内でそのまま操作・取得可能）
      warmImages([
        `assets/zoom-shelf-locked.webp?${V}`,
        `assets/zoom-shelf-open.webp?${V}`,
        `assets/zoom-shelf-empty.webp?${V}`,
        `assets/parts/shelf-cable-locked.webp?${V}`,
        `assets/parts/shelf-cable-open.webp?${V}`,
        `assets/zoom-padlock-macro.webp?${V}`
      ]);
      const shelfBaseSrc = () => !state.lockerUnlocked
        ? `assets/zoom-shelf-locked.webp?${V}`
        : (state.lockerTaken ? `assets/zoom-shelf-empty.webp?${V}` : `assets/zoom-shelf-open.webp?${V}`);
      const cablePatchSrc = () => state.lockerUnlocked
        ? `assets/parts/shelf-cable-open.webp?${V}`
        : `assets/parts/shelf-cable-locked.webp?${V}`;

      box.innerHTML = `<img id="img-shelf-unit" class="zoom-photo-img" src="${shelfBaseSrc()}" alt="整理棚とテープ保管庫" draggable="false" />`;
      const baseIm = box.querySelector("#img-shelf-unit");

      // 上段パッチケーブル透過パッチ PNG（単一フラグ制御・開扉時は蓋裏マスク版）
      const cableIm = document.createElement("img");
      cableIm.className = "zoom-part-img" + (state.patchCableTaken ? " hidden" : "");
      cableIm.draggable = false;
      cableIm.alt = "";
      cableIm.src = cablePatchSrc();
      cableIm.style.cssText = `left:${SHELF_CABLE_RECT.left}%; top:${SHELF_CABLE_RECT.top}%; width:${SHELF_CABLE_RECT.width}%; height:${SHELF_CABLE_RECT.height}%;`;
      box.appendChild(cableIm);

      // 上段ケーブル取得ホットスポット（開扉時は蓋の左側領域、施錠時はケーブル全幅）
      if (!state.patchCableTaken) {
        const cableBtn = document.createElement("button");
        cableBtn.type = "button";
        cableBtn.className = "zoom-hit";
        cableBtn.style.cssText = state.lockerUnlocked
          ? "left:22%; top:7%; width:35%; height:19%;"
          : "left:22%; top:7%; width:58%; height:20%;";
        cableBtn.setAttribute("aria-label", "パッチケーブルを取る");
        cableBtn.addEventListener("click", () => {
          if (inputLocked) return;
          state.patchCableTaken = true;
          addItem("patch_cable");
          syncVisibility();
          cableIm.classList.add("hidden");
          cableBtn.remove();
          Sound.pickup();
          setMessage("「パッチケーブル」を手に入れた。");
        });
        box.appendChild(cableBtn);
      }

      // 中段保管庫ホットスポット（施錠→南京錠マクロ、解錠済未取得→中身回収）
      if (!state.lockerUnlocked) {
        const lockBtn = document.createElement("button");
        lockBtn.type = "button";
        lockBtn.className = "zoom-hit";
        lockBtn.style.cssText = "left:53%; top:30%; width:41%; height:38%;";
        lockBtn.setAttribute("aria-label", "3桁ダイヤル南京錠を拡大");
        lockBtn.addEventListener("click", () => { if (!inputLocked) { Sound.tap(); openZoom("padlock"); } });
        box.appendChild(lockBtn);
      } else if (!state.lockerTaken) {
        const lootBtn = document.createElement("button");
        lootBtn.type = "button";
        lootBtn.className = "zoom-hit";
        lootBtn.style.cssText = "left:54%; top:14%; width:40%; height:50%;";
        lootBtn.setAttribute("aria-label", "保管庫の中身を取る");
        lootBtn.addEventListener("click", () => {
          if (inputLocked) return;
          state.lockerTaken = true;
          addItem("cassette_tape");
          addItem("acrylic_scale");
          baseIm.src = shelfBaseSrc();
          lootBtn.remove();
          Sound.pickup();
          setMessage("「たるんだフィラーテープ」と「校正定規」を手に入れた！");
        });
        box.appendChild(lootBtn);
      }

      if (!state.patchCableTaken && !state.lockerUnlocked) {
        setMessage("スチール整理棚。上段にパッチケーブル、中段に3桁南京錠付きの保管庫がある。");
      } else if (!state.lockerUnlocked) {
        setMessage("中段のテープ保管庫は3桁ダイヤル南京錠で施錠されている。");
      } else if (!state.lockerTaken) {
        setMessage("保管庫の蓋が開いている。中にたるんだテープと校正定規がある。");
      } else if (!state.patchCableTaken) {
        setMessage("保管庫は空だ。上段にパッチケーブルが残っている。");
      } else {
        setMessage("整理棚と保管庫はどちらも空だ。");
      }
    } else if (id === "padlock") {
      // 超マクロ南京錠（操作箇所 3 つ → 極細コーナーブラケット明示）
      warmImages(Array.from({ length: 10 }, (_, d) => `assets/parts/padlock-d${d}.webp?${V}`));
      box.innerHTML = `<img class="zoom-photo-img" src="assets/zoom-padlock-macro.webp?${V}" alt="3桁ダイヤル南京錠" draggable="false" />`;
      PADLOCK_DIGIT_RECTS.forEach((rect, i) => {
        const digImg = document.createElement("img");
        digImg.className = "zoom-part-img";
        digImg.draggable = false;
        digImg.alt = "";
        digImg.src = `assets/parts/padlock-d${state.lockerDial[i]}.webp?${V}`;
        digImg.style.cssText = `left:${rect.left}%; top:${rect.top}%; width:${rect.width}%; height:${rect.height}%;`;
        box.appendChild(digImg);

        const wb = document.createElement("button");
        wb.type = "button";
        wb.className = "padlock-wheel-btn guide-corner";
        wb.style.cssText = `left:42%; top:${rect.hitTop}%; width:38%; height:${rect.hitHeight}%;`;
        wb.setAttribute("aria-label", `南京錠 ${i + 1} 桁目（現在 ${state.lockerDial[i]}）`);
        wb.addEventListener("click", () => {
          if (inputLocked || state.lockerUnlocked) return;
          state.lockerDial[i] = (state.lockerDial[i] + 1) % 10;
          digImg.src = `assets/parts/padlock-d${state.lockerDial[i]}.webp?${V}`;
          wb.setAttribute("aria-label", `南京錠 ${i + 1} 桁目（現在 ${state.lockerDial[i]}）`);
          Sound.dial();
          scheduleSave();
          if (state.lockerDial.every((v, idx) => v === LOCKER_ANSWER[idx])) {
            state.lockerUnlocked = true;
            flushSave();
            Sound.unlock();
            setMessage("621（1242 ÷ 2）——カチリと南京錠が外れた！");
            inputLocked = true;
            padlockUnlockTimer = setTimeout(() => {
              padlockUnlockTimer = null;
              inputLocked = false;
              if (activeZoom === "padlock") openZoom("shelf_unit");
            }, 350);
          } else {
            setMessage(`南京錠ダイヤル：${state.lockerDial.join("-")}（局銘板の周波数 ÷ CH数）。`);
          }
        });
        box.appendChild(wb);
      });
      setMessage("3桁ダイヤル南京錠。各段をタップして番号を合わせよう（窓上の局銘板 ÷ CH数）。");
    } else if (id === "patch") {
      // 正面パッチ盤（操作箇所 4 つ → 極細コーナーブラケット明示で 18 列から一目瞭然）
      warmImages([
        `assets/zoom-rack-patch-open.webp?${V}`,
        `assets/zoom-rack-patch-ch1.webp?${V}`,
        `assets/zoom-rack-patch-ch2.webp?${V}`,
        `assets/zoom-rack-patch-ch3.webp?${V}`,
        `assets/parts/rack-patch-ch1.webp?${V}`,
        `assets/parts/rack-patch-ch2.webp?${V}`,
        `assets/parts/rack-patch-ch3.webp?${V}`
      ]);
      const src = () => state.wired ? `assets/zoom-rack-patch-${state.wired}.webp?${V}` : `assets/zoom-rack-patch-open.webp?${V}`;
      box.innerHTML = `
        <img id="img-patch" class="zoom-photo-img" src="${src()}" alt="オーディオパッチ盤" draggable="false" />
        <button class="zoom-hit guide-corner" data-ch="ch1" style="left:19%; top:57%; width:17%; height:14%;" aria-label="CH-1 IN (0dB)"></button>
        <button class="zoom-hit guide-corner" data-ch="ch2" style="left:39%; top:57%; width:17%; height:14%;" aria-label="CH-2 IN (-6dB PAD)"></button>
        <button class="zoom-hit guide-corner" data-ch="ch3" style="left:57%; top:57%; width:17%; height:14%;" aria-label="CH-3 IN (MIC +48V)"></button>
        <button class="zoom-hit guide-corner" data-ch="unplug" style="left:11%; top:71%; width:15%; height:12%;" aria-label="DECK OUT（ケーブル抜去）"></button>
      `;
      const im = box.querySelector("#img-patch");
      const unplugCable = () => {
        if (!state.wired) { Sound.tap(); setMessage("DECK OUT 出力ジャック。接続先の入力（CH-1〜CH-3）をタップしよう。"); return; }
        state.wired = null;
        addItem("patch_cable");
        im.src = src();
        syncVisibility();
        Sound.switchClk();
        setMessage("パッチケーブルを抜いて手元に戻した。");
        scheduleSave();
      };
      box.querySelectorAll("[data-ch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (inputLocked) return;
          if (state.unlocked) { Sound.tap(); setMessage("自動送出にロックされているため変更できない。"); return; }
          const ch = btn.dataset.ch;
          if (ch === "unplug") { unplugCable(); return; }
          if (state.wired === ch) { unplugCable(); return; }
          if (!state.wired && !state.inventory.includes("patch_cable")) {
            Sound.error(); errorFx(); setMessage("パッチケーブルを持っていない。整理棚の上段を確認しよう。"); return;
          }
          if (!state.wired) removeItem("patch_cable");
          state.wired = ch;
          im.src = src();
          syncVisibility();
          if (ch === "ch3") { Sound.error(); errorFx(); setMessage("CH-3 (MIC +48V) に接続。赤警告LEDが点灯——生マイク系統だ！"); }
          else { Sound.switchClk(); setMessage(ch === "ch1" ? "DECK OUT → CH-1 IN (0dB) に接続。" : "DECK OUT → CH-2 IN (-6dB PAD) に接続。（進行表の 08:05 使用系統を確認しよう）"); }
          evaluateInterlock(true);
          scheduleSave();
        });
      });
      setMessage("オーディオパッチ盤。CH-1 (0dB)・CH-2 (-6dB PAD)・CH-3 (MIC +48V) をタップして結線。");
    } else if (id === "deck") {
      // 正面カセットデッキ（操作箇所 4 つ → 極細コーナーブラケット明示）
      warmImages([
        `assets/zoom-deck-empty.webp?${V}`,
        `assets/zoom-deck-high.webp?${V}`,
        `assets/zoom-deck-std.webp?${V}`,
        `assets/zoom-deck-high-play.webp?${V}`,
        `assets/zoom-deck-std-play.webp?${V}`,
        `assets/zoom-deck-counter.webp?${V}`,
        ...Array.from({ length: 10 }, (_, d) => `assets/digits/d${d}.webp?${V}`)
      ]);
      const src = () => !state.tapeLoaded
        ? `assets/zoom-deck-empty.webp?${V}`
        : (state.deckSpeed === "HIGH"
          ? (state.deckPlaying ? `assets/zoom-deck-high-play.webp?${V}` : `assets/zoom-deck-high.webp?${V}`)
          : (state.deckPlaying ? `assets/zoom-deck-std-play.webp?${V}` : `assets/zoom-deck-std.webp?${V}`));
      box.innerHTML = `
        <img id="img-deck" class="zoom-photo-img" src="${src()}" alt="カセットデッキ" draggable="false" />
        <button class="zoom-hit guide-corner" data-p="tape" style="left:3%; top:27%; width:39%; height:40%;" aria-label="カセット装填口"></button>
        <button class="zoom-hit guide-corner" data-p="speed" style="left:43%; top:27%; width:11%; height:15%;" aria-label="速度切替 HIGH/STD"></button>
        <button class="zoom-hit guide-corner" data-p="play" style="left:44%; top:45%; width:14%; height:22%;" aria-label="再生レバー PLAY"></button>
        <button class="zoom-hit guide-corner" data-p="counter" style="left:60%; top:27%; width:20%; height:15%;" aria-label="3桁テープカウンターを拡大"></button>
      `;
      const im = box.querySelector("#img-deck");
      DECK_DIGIT_COLS.forEach((leftPct, i) => {
        const dImg = document.createElement("img");
        dImg.className = "zoom-part-img";
        dImg.draggable = false;
        dImg.alt = "";
        dImg.src = `assets/digits/d${state.deckCounter[i]}.webp?${V}`;
        dImg.style.cssText = `left:${leftPct}%; top:31.9%; width:1.7%; height:3.9%;`;
        box.appendChild(dImg);
      });
      box.querySelector('[data-p="counter"]').addEventListener("click", () => {
        if (inputLocked) return;
        Sound.tap();
        openZoom("deck_counter");
      });
      box.querySelector('[data-p="tape"]').addEventListener("click", () => {
        if (inputLocked) return;
        if (state.tapeLoaded) { Sound.tap(); setMessage("『FILLER 08:05 / 4.75 cm/s』テープが装填されている。"); return; }
        if (!state.inventory.includes("cassette_tape")) { Sound.error(); setMessage("カセットテープを持っていない。保管庫を確認しよう。"); return; }
        if (!state.tapeWound) { Sound.error(); errorFx(); setMessage("テープがたるんで入らない！六角鉛筆で巻き取ろう。"); return; }
        state.tapeLoaded = true;
        removeItem("cassette_tape");
        im.src = src();
        Sound.switchClk();
        setMessage("フィラーテープを装填した。");
        scheduleSave();
      });
      box.querySelector('[data-p="speed"]').addEventListener("click", () => {
        if (inputLocked) return;
        if (state.unlocked) { Sound.tap(); return; }
        if (!state.oscCalibrated) { Sound.error(); errorFx(); setMessage("電源未投入。下段の基準信号発生器を先に校正しよう。"); return; }
        state.deckSpeed = state.deckSpeed === "HIGH" ? "STD" : "HIGH";
        im.src = src();
        Sound.switchClk();
        setMessage(`速度切替：${state.deckSpeed}（テープ規定 4.75 cm/s ＝ STD）。`);
        evaluateInterlock(true);
        scheduleSave();
      });
      box.querySelector('[data-p="play"]').addEventListener("click", () => {
        if (inputLocked) return;
        if (state.unlocked) { Sound.tap(); return; }
        if (!state.oscCalibrated) { Sound.error(); errorFx(); setMessage("電源未投入。下段の基準信号発生器を先に校正しよう。"); return; }
        if (!state.tapeLoaded) { Sound.error(); setMessage("先にテープを装填しよう。"); return; }
        state.deckPlaying = !state.deckPlaying;
        im.src = src();
        Sound.switchClk();
        setMessage(state.deckPlaying
          ? (state.deckSpeed === "HIGH" ? "HIGH 再生中（VU赤振り切れ・赤警告灯）。速度を確認しよう。" : "STD 再生中（VU正常・緑ランプ点灯）。")
          : "停止。");
        evaluateInterlock(true);
        scheduleSave();
      });
      setMessage(state.oscCalibrated
        ? "業務用カセットデッキ。テープ装填・速度（HIGH/STD）・カウンター窓タップで頭出し調整・再生が可能。"
        : "業務用カセットデッキ。先に下段の基準信号発生器を校正すると操作できるようになる。");
    } else if (id === "deck_counter") {
      // 3桁機械式カウンター専用マクロ（操作箇所 4 つ → 極細コーナーブラケット明示）
      warmImages(Array.from({ length: 10 }, (_, d) => `assets/digits/d${d}.webp?${V}`));
      box.innerHTML = `<img class="zoom-photo-img" src="assets/zoom-deck-counter.webp?${V}" alt="3桁テープカウンター" draggable="false" />`;
      const dImgs = [];
      const dBtns = [];
      DECK_COUNTER_MACRO_COLS.forEach((colDef, i) => {
        const dImg = document.createElement("img");
        dImg.className = "zoom-part-img";
        dImg.draggable = false;
        dImg.alt = "";
        dImg.src = `assets/digits/d${state.deckCounter[i]}.webp?${V}`;
        dImg.style.cssText = `left:${colDef.left}%; top:51.818%; width:7.727%; height:17.727%;`;
        box.appendChild(dImg);
        dImgs.push(dImg);

        const colBtn = document.createElement("button");
        colBtn.type = "button";
        colBtn.className = "deck-digit-btn guide-corner";
        colBtn.style.cssText = `left:${colDef.hitLeft}%; top:38%; width:${colDef.hitWidth}%; height:42%;`;
        colBtn.setAttribute("aria-label", `テープカウンター ${i + 1} 桁目（現在 ${state.deckCounter[i]}）`);
        colBtn.addEventListener("click", () => {
          if (inputLocked) return;
          if (state.unlocked) { Sound.tap(); setMessage("自動送出ロック中。"); return; }
          if (!state.oscCalibrated) { Sound.error(); errorFx(); setMessage("電源未投入。下段の基準信号発生器を先に校正しよう。"); return; }
          state.deckCounter[i] = (state.deckCounter[i] + 1) % 10;
          dImg.src = `assets/digits/d${state.deckCounter[i]}.webp?${V}`;
          colBtn.setAttribute("aria-label", `テープカウンター ${i + 1} 桁目（現在 ${state.deckCounter[i]}）`);
          Sound.dial();
          evaluateInterlock(true);
          scheduleSave();
          setMessage(`カウンター：${state.deckCounter.join("")}（1 COUNT = 2 SEC）。`);
        });
        box.appendChild(colBtn);
        dBtns.push(colBtn);
      });
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "transparent-btn guide-corner";
      resetBtn.style.cssText = "left:63%; top:41%; width:22%; height:38%;";
      resetBtn.setAttribute("aria-label", "カウンターを000にリセット");
      resetBtn.addEventListener("click", () => {
        if (inputLocked) return;
        if (state.unlocked) { Sound.tap(); setMessage("自動送出ロック中。"); return; }
        if (!state.oscCalibrated) { Sound.error(); errorFx(); setMessage("電源未投入。下段の基準信号発生器を先に校正しよう。"); return; }
        state.deckCounter = [0, 0, 0];
        dImgs.forEach((imEl, i) => {
          imEl.src = `assets/digits/d0.webp?${V}`;
          dBtns[i].setAttribute("aria-label", `テープカウンター ${i + 1} 桁目（現在 0）`);
        });
        Sound.switchClk();
        evaluateInterlock(true);
        scheduleSave();
        setMessage("カウンターを 000 にリセットした（1 COUNT = 2 SEC）。");
      });
      box.appendChild(resetBtn);
      setMessage(`3桁テープカウンター（現在 ${state.deckCounter.join("")}）。各桁をタップで送り、右の角ボタンで000リセット。`);
    } else if (id === "osc") {
      // 基準信号発生器（操作箇所 11 個 → コンパクトコーナーブラケットで飾り端子と完全区別）
      warmImages([
        ...Object.keys(OSC_PART_RECTS).map((k) => `assets/parts/osc-${k}.webp?${V}`),
        `assets/parts/osc-crt-weak.webp?${V}`,
        `assets/parts/osc-crt-mid.webp?${V}`,
        `assets/parts/osc-crt-lowfreq.webp?${V}`,
        `assets/parts/osc-crt-highfreq.webp?${V}`,
        `assets/parts/osc-crt-max-ok.webp?${V}`
      ]);
      box.innerHTML = `<img id="img-osc" class="zoom-photo-img" src="assets/zoom-osc-base.webp?${V}" alt="基準信号発生器" draggable="false" />`;

      const partImgs = {};
      Object.entries(OSC_PART_RECTS).forEach(([k, r]) => {
        const pImg = document.createElement("img");
        pImg.className = "zoom-part-img hidden";
        pImg.draggable = false;
        pImg.alt = "";
        pImg.src = `assets/parts/osc-${k}.webp?${V}`;
        pImg.style.cssText = `left:${r.left}%; top:${r.top}%; width:${r.width}%; height:${r.height}%;`;
        box.appendChild(pImg);
        partImgs[k] = pImg;
      });
      const crtImg = document.createElement("img");
      crtImg.className = "zoom-part-img hidden";
      crtImg.draggable = false;
      crtImg.alt = "";
      crtImg.style.cssText = `left:${OSC_CRT_RECT.left}%; top:${OSC_CRT_RECT.top}%; width:${OSC_CRT_RECT.width}%; height:${OSC_CRT_RECT.height}%;`;
      box.appendChild(crtImg);

      const syncOscVisuals = () => {
        OSC_FREQS.forEach((fr, i) => partImgs[`f${i}`].classList.toggle("hidden", state.oscFreq !== fr));
        OSC_LEVELS.forEach((lv, i) => partImgs[`l${i}`].classList.toggle("hidden", state.oscLevel !== lv));
        OSC_PHASES.forEach((pk, i) => partImgs[`p${i}`].classList.toggle("hidden", !state.oscPhase[pk]));
        const crtSrc = resolveOscCrtPatch();
        if (crtSrc) {
          if (crtImg.getAttribute("data-src") !== crtSrc) {
            crtImg.setAttribute("data-src", crtSrc);
            crtImg.src = crtSrc;
          }
          crtImg.classList.remove("hidden");
        } else {
          crtImg.classList.add("hidden");
        }
      };

      const refresh = () => {
        const was = state.oscCalibrated;
        evaluateInterlock(true);
        syncOscVisuals();
        if (state.oscCalibrated && !was) {
          Sound.unlock();
          setMessage("位相校正OK（1kHz / 0dB / MONO SUM 最大化）！中段のカセットデッキが通電した。");
        } else if (!state.oscCalibrated && was) {
          Sound.error();
          errorFx();
          setMessage("校正が崩れ、カセットデッキが停止した。");
        } else {
          const invList = OSC_PHASES.filter((k) => state.oscPhase[k]).map((k) => OSC_PHASE_LABELS[k]);
          setMessage(`基準信号：${state.oscFreq} / ${state.oscLevel} ／ 位相反転Ø：${invList.length ? invList.join(", ") : "なし"}（一致 ${phaseMatchCount()}/4）`);
        }
        scheduleSave();
      };

      OSC_FREQS.forEach((fr, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "transparent-btn guide-corner guide-corner-sm";
        b.style.cssText = `left:${OSC_COL_CENTERS[i] - 4.4}%; top:18.0%; width:8.8%; height:12.5%;`;
        b.setAttribute("aria-label", `周波数 ${fr}`);
        b.addEventListener("click", () => { if (inputLocked || state.unlocked) return; state.oscFreq = fr; Sound.switchClk(); refresh(); });
        box.appendChild(b);
      });
      OSC_LEVELS.forEach((lv, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "transparent-btn guide-corner guide-corner-sm";
        b.style.cssText = `left:${OSC_COL_CENTERS[i] - 4.4}%; top:33.0%; width:8.8%; height:9.2%;`;
        b.setAttribute("aria-label", `出力レベル ${lv}`);
        b.addEventListener("click", () => { if (inputLocked || state.unlocked) return; state.oscLevel = lv; Sound.switchClk(); refresh(); });
        box.appendChild(b);
      });
      OSC_PHASES.forEach((k, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "transparent-btn guide-corner guide-corner-sm";
        b.style.cssText = `left:${OSC_COL_CENTERS[i] - 4.4}%; top:44.5%; width:8.8%; height:13.2%;`;
        b.setAttribute("aria-label", `位相反転Ø ${OSC_PHASE_LABELS[k]}`);
        b.addEventListener("click", () => { if (inputLocked || state.unlocked) return; state.oscPhase[k] = !state.oscPhase[k]; Sound.switchClk(); refresh(); });
        box.appendChild(b);
      });

      syncOscVisuals();
      setMessage("基準信号発生器。FREQ・LEVEL・PHASE Ø（OSC L/R・LINE L/R）を調整して MONO SUM 波形を最大化しよう。");
    } else if (id === "mixer") {
      // 正面正対 4ch ミキサー（操作箇所 4 本 → 極細コーナーブラケット明示＋白基準線入り実写つまみ）
      warmImages([
        `assets/zoom-mixer-base.webp?${V}`,
        `assets/zoom-mixer-base-ok.webp?${V}`,
        ...FADER_COLS.map((c) => c.img)
      ]);
      const baseSrc = state.unlocked ? `assets/zoom-mixer-base-ok.webp?${V}` : `assets/zoom-mixer-base.webp?${V}`;
      box.innerHTML = `<img id="img-mixer" class="zoom-photo-img" src="${baseSrc}" alt="アナログミキサー卓" draggable="false" />`;

      FADER_COLS.forEach((col) => {
        const knob = document.createElement("img");
        knob.className = "zoom-part-img fader-knob-img";
        knob.src = col.img;
        knob.alt = "";
        knob.draggable = false;

        const updateKnob = () => {
          const idx = Math.max(0, FADER_LEVELS.findIndex((l) => l.value === state.faders[col.key]));
          const t = idx / (FADER_LEVELS.length - 1);
          const cx = col.topX * (1 - t) + col.botX * t;
          const cy = FADER_LEVELS[idx].cy;
          knob.style.left = `${(cx - col.wPct / 2).toFixed(3)}%`;
          knob.style.top = `${(cy - col.hPct * col.anchorY).toFixed(3)}%`;
          knob.style.width = `${col.wPct.toFixed(3)}%`;
          knob.style.height = `${col.hPct.toFixed(3)}%`;
        };
        updateKnob();
        box.appendChild(knob);

        const track = document.createElement("div");
        track.className = "fader-track guide-corner";
        track.setAttribute("role", "slider");
        track.setAttribute("aria-label", `${col.label} フェーダー`);
        track.style.cssText = `left:${col.hitLeft}%; top:48.5%; width:${col.hitWidth}%; height:38%;`;

        const pick = (clientY) => {
          if (inputLocked || state.unlocked) { if (state.unlocked) setMessage("自動送出ロック中。"); return; }
          const r = track.getBoundingClientRect();
          const p = Math.max(0, Math.min(0.9999, (clientY - r.top) / r.height));
          const idx = Math.floor(p * FADER_LEVELS.length);
          const next = FADER_LEVELS[idx].value;
          if (state.faders[col.key] !== next) {
            state.faders[col.key] = next;
            updateKnob();
            Sound.slide();
            const ch1N = state.faders.ch1 === "OFF" ? null : Number(state.faders.ch1);
            const mN = state.faders.master === "OFF" ? null : Number(state.faders.master);
            const sumNote = (ch1N !== null && mN !== null)
              ? ` ／ OUT(CH-1+MASTER)=${ch1N + mN > 0 ? "+" : ""}${ch1N + mN}dB`
              : "";
            setMessage(`${col.label}: ${next}（CH-1=${state.faders.ch1} / CH-2=${state.faders.ch2} / CH-3=${state.faders.ch3} / MASTER=${state.faders.master}${sumNote}）`);
            evaluateInterlock(true);
            scheduleSave();
          }
        };
        let drag = false;
        track.addEventListener("pointerdown", (e) => { drag = true; track.setPointerCapture(e.pointerId); pick(e.clientY); });
        track.addEventListener("pointermove", (e) => { if (drag) pick(e.clientY); });
        track.addEventListener("pointerup", () => { drag = false; });
        track.addEventListener("pointercancel", () => { drag = false; });
        box.appendChild(track);
      });
      setMessage("4chミキサー卓。各列をタップまたは上下ドラッグで調整（規定：OUT = 0dB で自動送出へ）。");
    }

    stageZoomContent.appendChild(box);
    notifyDev();
  }

  // ========== 引き図ホットスポット ==========
  function handleHotspot(action) {
    if (inputLocked) return;
    if (action === "clock") { Sound.tap(); setMessage("壁掛け時計はちょうど 8:00 を指している。"); }
    else if (action === "onair") { Sound.tap(); setMessage(state.unlocked ? "ON AIR は消灯している。" : "ON AIR が赤く点灯中。自動送出へ切り替えると消えるはずだ。"); }
    else if (action === "door") {
      if (state.unlocked) { triggerClear(); }
      else { Sound.doorLocked(); errorFx(); setMessage("重い遮音グレモン錠ハンドルは電磁ロックされている。"); }
    } else { openZoom(action); }
  }

  function triggerClear() {
    if (state.cleared) return;
    cancelPendingTimers();
    state.cleared = true;
    clearSave();
    stopTimer();
    Sound.clear();
    Sound.updateEnvironment({ room: state.room, unlocked: true, cleared: true });
    setTimeout(() => {
      document.getElementById("clear-time").textContent = formatTime(state.elapsedSec);
      document.getElementById("clear-hints").textContent = String(state.hintsUsed);
      showScreen("clear");
    }, 550);
  }

  const HINTS = [
    "窓上の局銘板は『1242 kHz / 2CH』。運用規定の式『周波数 ÷ CH数』で保管庫の3桁南京錠（621）を開けよう。",
    "進行表の脇で『六角鉛筆』を取り、保管庫の『たるんだテープ』に組み合わせて巻き取ろう。",
    "校正定規を進行表に重ねて『048』（96s ÷ 2）、下段の基準信号発生器を『1kHz / 0dB / OSC R & LINE L 反転Ø』にしてデッキを通電させよう。",
    "デッキを『STD・カウンター048・再生』にし、進行表のとおりパッチ盤は『CH-1 IN (0dB)』へ結線しよう。",
    "運用規定（OUT = CH + MASTER = 0dB、MASTER = -6dB固定、空き・MIC = OFF）より、ミキサーは『CH-1=+6, CH-2=OFF, CH-3=OFF, MASTER=-6』に合わせよう。"
  ];
  function currentHintIdx() {
    if (!state.lockerUnlocked) return 0;
    if (!state.tapeWound) return 1;
    if (!state.oscCalibrated || !state.sheetScaled) return 2;
    if (!checkDeckOk() || state.wired !== "ch1") return 3;
    return 4;
  }

  function stopTimer() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  }
  function startTimer() {
    stopTimer();
    timerDisplay.textContent = formatTime(state.elapsedSec);
    timerHandle = setInterval(() => {
      if (document.hidden) return;
      state.elapsedSec += 1;
      timerDisplay.textContent = formatTime(state.elapsedSec);
    }, 1000);
  }

  function syncMuteBtns() {
    const icon = Sound.isMuted() ? "🔇" : "🔊";
    btnMute.textContent = icon;
    if (btnTitleMute) btnTitleMute.textContent = icon;
  }

  // ========== 結線 ==========
  btnStart.addEventListener("click", () => {
    Sound.startExperience(); Sound.tap();
    startBackgroundPreload();
    clearSave(); cancelPendingTimers(); state = DEFAULT_STATE(); syncVisibility(); renderInventory(); setRoom(0, false); showScreen("game"); startTimer();
    setMessage("午前8時。窓の外は静かな朝の光。まずは卓上と左右の壁を見渡してみよう。");
  });
  btnContinue.addEventListener("click", () => {
    Sound.startExperience(); Sound.tap();
    startBackgroundPreload();
    cancelPendingTimers();
    state = loadSave() || DEFAULT_STATE(); syncVisibility(); renderInventory(); setRoom(state.room, false); showScreen("game"); startTimer();
  });
  const toggleMute = () => { Sound.toggleMute(); syncMuteBtns(); };
  btnMute.addEventListener("click", toggleMute);
  if (btnTitleMute) btnTitleMute.addEventListener("click", toggleMute);

  btnHint.addEventListener("click", () => {
    Sound.tap();
    const idx = currentHintIdx();
    state.hintsUsed += 1;
    modalTitle.textContent = `ヒント (${idx + 1}/${HINTS.length})`;
    modalBody.innerHTML = `<p style="margin:0;">${HINTS[idx]}</p>`;
    modalBackdrop.classList.remove("hidden");
    scheduleSave();
    notifyDev();
  });
  btnMenu.addEventListener("click", () => {
    Sound.tap();
    modalTitle.textContent = "メニュー";
    modalBody.innerHTML = `<div class="modal-actions" style="margin-top:0; flex-direction:column;">
      <button id="m-title" class="minimal-btn" type="button">タイトルへ戻る</button>
      <button id="m-reset" class="minimal-btn" type="button">最初からやり直す</button>
    </div>`;
    modalBackdrop.classList.remove("hidden");
    document.getElementById("m-title").addEventListener("click", () => { modalBackdrop.classList.add("hidden"); stopTimer(); closeZoom(); flushSave(); btnContinue.classList.remove("hidden"); showScreen("title"); });
    document.getElementById("m-reset").addEventListener("click", () => { modalBackdrop.classList.add("hidden"); clearSave(); cancelPendingTimers(); state = DEFAULT_STATE(); closeZoom(); syncVisibility(); renderInventory(); setRoom(0, false); startTimer(); });
    notifyDev();
  });
  modalClose.addEventListener("click", () => { modalBackdrop.classList.add("hidden"); notifyDev(); });
  modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) { modalBackdrop.classList.add("hidden"); notifyDev(); } });

  navLeft.addEventListener("click", () => { if (!inputLocked) setRoom(state.room - 1, true); });
  navRight.addEventListener("click", () => { if (!inputLocked) setRoom(state.room + 1, true); });
  stageZoomCloseBar.addEventListener("click", () => {
    if (inputLocked) return;
    Sound.tap();
    if (activeZoom === "padlock") openZoom("shelf_unit");
    else if (activeZoom === "deck_counter") openZoom("deck");
    else closeZoom();
  });
  document.querySelectorAll(".scene-layer .hotspot").forEach((b) => b.addEventListener("click", () => handleHotspot(b.dataset.action)));

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `AM 8:05 の放送室 — ESCAPED!\nTIME: ${formatTime(state.elapsedSec)} / HINT: ${state.hintsUsed}\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
  }
  function syncPostXLink() {
    if (btnPostX) {
      btnPostX.href = "https://x.com/intent/post?text=" + encodeURIComponent(buildShareText());
    }
  }
  if (btnPostX) {
    ["pointerdown", "touchstart", "mouseenter", "focus"].forEach((evName) =>
      btnPostX.addEventListener(evName, syncPostXLink, { passive: true })
    );
    btnPostX.addEventListener("click", () => {
      Sound.tap();
      syncPostXLink();
    });
    const clearNode = document.getElementById("clear-screen");
    if (clearNode && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        if (clearNode.classList.contains("active")) setTimeout(syncPostXLink, 20);
      }).observe(clearNode, { attributes: true, attributeFilter: ["class"] });
    }
  }
  async function copyShareText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (!ok) throw new Error("copy failed");
  }
  btnShare.addEventListener("click", async () => {
    Sound.tap();
    const text = buildShareText();
    syncPostXLink();
    const fb = document.getElementById("share-feedback");
    try {
      await copyShareText(text);
      if (fb) fb.textContent = "結果をクリップボードにコピーしました";
    } catch (_) {
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/0805/";
    }
  });
  btnReplay.addEventListener("click", () => { Sound.startExperience(); Sound.tap(); clearSave(); cancelPendingTimers(); state = DEFAULT_STATE(); syncVisibility(); renderInventory(); setRoom(0, false); showScreen("game"); startTimer(); });

  // 初期表示
  const saved = loadSave();
  if (saved && !saved.cleared) btnContinue.classList.remove("hidden");
  syncVisibility();
  syncMuteBtns();

  // 開発モード API（localhost かつ ?dev=1 のみ有効）
  const isLocalDev = (location.hostname === "localhost" || location.hostname === "127.0.0.1") && new URLSearchParams(location.search).get("dev") === "1";
  window.__GAME_DEV__ = {
    available: isLocalDev,
    getRoomInfo: () => ({
      index: activeZoom ? `zoom:${activeZoom}` : state.room,
      name: activeZoom ? `拡大:${activeZoom}` : ROOMS[state.room].name,
      sceneId: activeZoom ? "stage-zoom" : ROOMS[state.room].id
    }),
    buildQuickActions: (container) => {
      if (!container) return;
      const actions = [
        { label: "ケーブル取得", run: () => { state.patchCableTaken = true; addItem("patch_cable"); syncVisibility(); } },
        { label: "整理棚開", run: () => { openZoom("shelf_unit"); } },
        { label: "保管庫解錠", run: () => { state.lockerUnlocked = true; state.lockerDial = [...LOCKER_ANSWER]; openZoom("shelf_unit"); } },
        { label: "位相校正OK", run: () => { state.oscFreq = "1kHz"; state.oscLevel = "0dB"; state.oscPhase = { oscL: false, oscR: true, lineL: true, lineR: false }; evaluateInterlock(false); openZoom("osc"); } },
        { label: "デッキ準備済", run: () => { state.oscFreq = "1kHz"; state.oscLevel = "0dB"; state.oscPhase = { oscL: false, oscR: true, lineL: true, lineR: false }; state.oscCalibrated = true; state.tapeWound = true; state.tapeLoaded = true; state.deckSpeed = "STD"; state.deckCounter = [...COUNTER_ANSWER]; state.deckPlaying = true; openZoom("deck"); } },
        { label: "ミキサー開", run: () => { openZoom("mixer"); } },
        { label: "解錠状態", run: () => { state.unlocked = true; syncVisibility(); closeZoom(); setRoom(2, false); } },
        { label: "クリア画面", run: () => triggerClear() }
      ];
      actions.forEach((a) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = a.label;
        b.addEventListener("click", a.run);
        container.appendChild(b);
      });
    },
    buildSoundTests: (container) => {
      if (!container) return;
      Sound.seKeys().forEach((k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = `♪${k}`;
        b.addEventListener("click", () => Sound.playByKey(k));
        container.appendChild(b);
      });
    },
    onContextChange: null
  };
})();
