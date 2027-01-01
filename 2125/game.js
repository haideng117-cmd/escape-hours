// PM 9:25 のイルミイベント — 2125 スマホ縦 3:4 ＆ レイヤー分解・実写透過パーツ版 (v3)
(() => {
  "use strict";

  const SAVE_KEY = "eh_2125_save_v1";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/2125/";
  const V = "?v=3";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  // 正解定義（M1 確定仕様 — アイテム4枠5形態・ギミック5・推理5段・総当たり耐性 12,036通り）
  // 推理1: スノードーム180°逆転（逆さま左から 🏠:6→9, ⛄:4, 🎄:7）× 案内板順 [🎄, ⛄, 🏠] → 749
  const BOARD_ANSWER = [7, 4, 9];
  // 推理3: 切り絵ランタン影絵順 [🔔, 🦌, 🧦, ⛄] × ツリー高コントラスト飾り個数 [4, 3, 5, 2] → 4352
  const POWERBOX_ANSWER = [4, 3, 5, 2];
  // 推理4: 現在 21:25 ではなく定刻 21:20 ちょうどでサンタ窓が開く（0.72秒静止判定）
  const CLOCK_TARGET_MIN = 20;
  // 推理5: サンタ譜面 [1段目, 3段目, 2段目, 4段目, 1段目] × 通電後ツリー4段色 [黄, 赤, 緑, 青] → 黄・緑・赤・青・黄
  const MUSICBOX_ANSWER = ["yellow", "green", "red", "blue", "yellow"];

  // 実測ドラム＆ボタン座標（720×960 基準）
  const BOARD_OVERVIEW_DRUMS = {
    top: "79.38%",
    height: "3.65%",
    width: "2.78%",
    lefts: ["44.17%", "48.75%", "53.33%"]
  };
  const BOARD_LOCK_DRUMS = {
    top: "52.92%",
    height: "9.69%",
    width: "6.80%",
    lefts: ["35.00%", "46.80%", "58.61%"],
    hits: [
      { left: "33.3%", width: "9.8%" },
      { left: "45.1%", width: "9.8%" },
      { left: "56.9%", width: "9.8%" }
    ]
  };
  const POWERBOX_DRUMS = {
    top: "46.56%",
    height: "11.15%",
    width: "7.36%",
    lefts: ["31.11%", "41.25%", "51.53%", "61.81%"],
    hits: [
      { left: "30.1%", width: "8.6%" },
      { left: "40.5%", width: "8.6%" },
      { left: "50.9%", width: "8.6%" },
      { left: "61.3%", width: "8.6%" }
    ]
  };
  const MUSICBOX_LAMPS_LEFT = ["37.22%", "42.92%", "48.47%", "54.16%", "59.79%"];
  const MUSICBOX_BELL_DEFS = [
    { color: "yellow", label: "黄色のベル", left: "24.7%", width: "11.0%" },
    { color: "red",    label: "赤色のベル", left: "37.7%", width: "10.8%" },
    { color: "green",  label: "緑色のベル", left: "50.7%", width: "10.8%" },
    { color: "blue",   label: "青色のベル", left: "63.7%", width: "11.0%" }
  ];

  // Nano Banana 3 trim_layers.py 自動出力座標（assets/layers/manifest.json 完全一致）
  const LAYERS = {
    sceneTreeWalnut: { src: `assets/layers/layer-scene-tree-walnut.webp${V}`, style: "left:45.14%; top:38.23%; width:9.72%; height:10.52%;" },
    zoomTreeWalnut:  { src: `assets/layers/layer-zoom-tree-walnut.webp${V}`,  style: "left:43.06%; top:34.27%; width:13.89%; height:15.31%;" },
    clockPendulum:   { src: `assets/layers/layer-clock-pendulum.webp${V}`,    style: "left:42.22%; top:76.56%; width:15.56%; height:15.94%;" },
    clockKey:        { src: `assets/layers/layer-clock-key.webp${V}`,         style: "left:73.47%; top:52.60%; width:7.22%; height:6.77%;" },
    santaMusicKey:   { src: `assets/layers/layer-santa-musickey.webp${V}`,    style: "left:55.97%; top:44.17%; width:16.53%; height:26.56%;" },
    musicboxKey:     { src: `assets/layers/layer-musicbox-key.webp${V}`,      style: "left:79.03%; top:45.94%; width:10.97%; height:6.15%;" },
    boardCandle:     { src: `assets/layers/layer-board-candle.webp${V}`,      style: "left:45.83%; top:69.48%; width:8.33%; height:4.48%;" }
  };

  const ROOMS = [
    { index: 0, code: "01", sceneId: "scene-shelf", name: "飾り棚・からくり時計" },
    { index: 1, code: "02", sceneId: "scene-tree",  name: "メインツリー・点灯台" },
    { index: 2, code: "03", sceneId: "scene-arch",  name: "光のアーチ出口・案内板" }
  ];

  const ITEMS = {
    golden_walnut: {
      id: "golden_walnut",
      name: "金色のクルミ",
      img: `assets/item-golden-walnut.webp${V}`,
      desc: "ツリーの枝に掛かっていた硬いクルミ飾り。素手では割れそうにないが、中に何か入っている重みがある。"
    },
    star_pendulum: {
      id: "star_pendulum",
      name: "星型の振り子",
      img: `assets/item-star-pendulum.webp${V}`,
      desc: "金色のクルミの中から出てきたずっしりと重い真鍮の星。上部にフックへ掛ける輪が付いている。"
    },
    led_candle: {
      id: "led_candle",
      name: "LEDキャンドル",
      img: `assets/item-led-candle.webp${V}`,
      desc: "受付の小箱に入っていた温かい光のLEDティーライト。ランタンの中に入れられそうだ。"
    },
    clock_key: {
      id: "clock_key",
      name: "時計の針回し鍵",
      img: `assets/item-clock-key.webp${V}`,
      desc: "電源ボックスに収められていた真鍮の蝶ネジ鍵。壁時計の側面にある針回し穴に合いそうだ。"
    },
    music_key: {
      id: "music_key",
      name: "ぜんまい鍵",
      img: `assets/item-music-key.webp${V}`,
      desc: "時計のサンタが持っていた星型のぜんまい巻き鍵。木製オルゴール点灯台の鍵穴に差し込めそうだ。"
    }
  };

  const DEFAULT_STATE = () => ({
    room: 1,
    elapsedSec: 0,
    hintsUsed: 0,
    cleared: false,
    sawCouple: false,
    sawBoard: false,
    sawSnowglobe: false,
    walnutTaken: false,
    walnutInMouth: false,
    walnutCracked: false,
    walnutSlotHint: -1,
    boardDigits: [0, 0, 0],
    boardUnlocked: false,
    candleTaken: false,
    lanternLit: false,
    powerboxDigits: [0, 0, 0, 0],
    powerboxUnlocked: false,
    mainPowerOn: false,
    clockKeyTaken: false,
    pendulumPlaced: false,
    clockKeyPlaced: false,
    clockMinute: 0,
    santaOpened: false,
    musicKeyTaken: false,
    musicKeyInserted: false,
    melodyInput: [],
    showStarted: false,
    inventory: [],
    selectedItem: null
  });

  let state = DEFAULT_STATE();
  let activeZoom = null; // "tree" | "powerbox" | "musicbox" | "clock" | "clock-santa" | "shelf" | "snowglobe" | "lantern" | "board" | "board-lock" | "arch"
  let parentZoom = null;
  let timerHandle = null;
  let saveTimer = null;
  let toastTimer = null;
  let flashTimer = null;
  let shakeTimer = null;
  let clockSettleTimer = null;
  let autoReturnTimer = null;
  let melodyResetTimer = null;

  // DOM 参照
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

  const roomIndexEl = document.getElementById("room-index");
  const roomLabel = document.getElementById("room-label");
  const timerDisplay = document.getElementById("timer-display");
  const messageBox = document.querySelector(".message-box");
  const messageText = document.getElementById("message-text");
  const invSlotsEl = document.getElementById("inventory-slots");
  const stageNav = document.getElementById("stage-nav");
  const navLeft = document.getElementById("nav-left");
  const navRight = document.getElementById("nav-right");
  const stageZoomCloseBar = document.getElementById("stage-zoom-close-bar");
  const roomDots = Array.from(document.querySelectorAll("#room-dots .dot"));

  const imgSceneShelf = document.getElementById("img-scene-shelf");
  const imgSceneTree = document.getElementById("img-scene-tree");
  const imgSceneArch = document.getElementById("img-scene-arch");
  const layerWideWalnut = document.getElementById("layer-wide-walnut");
  const layerWidePendulum = document.getElementById("layer-wide-pendulum");

  const stageZoom = document.getElementById("stage-zoom");
  const stageZoomContent = document.getElementById("stage-zoom-content");
  const zoomTopToast = document.getElementById("zoom-top-toast");
  const zoomFlash = document.getElementById("zoom-flash");

  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");

  const clearTimeEl = document.getElementById("clear-time");
  const clearHintsEl = document.getElementById("clear-hints");

  // ========== 段階プリロード ==========
  const warmed = new Set();
  function warmImages(urls) {
    urls.forEach((src) => {
      if (!src || warmed.has(src)) return;
      warmed.add(src);
      const im = new Image();
      im.decoding = "async";
      im.src = src;
    });
  }

  function preloadTier1() {
    warmImages([
      `assets/scene-tree.webp${V}`,
      `assets/scene-shelf.webp${V}`,
      `assets/scene-arch.webp${V}`,
      LAYERS.sceneTreeWalnut.src
    ]);
  }

  function preloadBackground() {
    const queue = [
      `assets/zoom-tree.webp${V}`,
      LAYERS.zoomTreeWalnut.src,
      `assets/zoom-arch.webp${V}`,
      `assets/zoom-board-locked.webp${V}`,
      `assets/zoom-board-lock.webp${V}`,
      `assets/zoom-shelf.webp${V}`,
      `assets/zoom-snowglobe-inverted.webp${V}`,
      `assets/zoom-clock-bg.webp${V}`,
      `assets/parts/clock-minute-hand.webp${V}`,
      `assets/zoom-lantern-off.webp${V}`,
      `assets/zoom-powerbox-locked.webp${V}`,
      `assets/zoom-musicbox-bg.webp${V}`,
      ...Array.from({ length: 10 }, (_, i) => `assets/parts/d${i}.webp${V}`),
      `assets/zoom-board-open-bg.webp${V}`,
      LAYERS.boardCandle.src,
      `assets/zoom-lantern-lit.webp${V}`,
      `assets/scene-shelf-lit.webp${V}`,
      `assets/zoom-shelf-walnut.webp${V}`,
      `assets/zoom-shelf-cracked.webp${V}`,
      `assets/zoom-powerbox-open-off.webp${V}`,
      `assets/zoom-powerbox-open-on.webp${V}`,
      `assets/scene-tree-sub.webp${V}`,
      `assets/zoom-tree-sub.webp${V}`,
      LAYERS.clockPendulum.src,
      LAYERS.clockKey.src,
      `assets/zoom-clock-open-bg.webp${V}`,
      `assets/zoom-clock-santa-bg.webp${V}`,
      LAYERS.santaMusicKey.src,
      LAYERS.musicboxKey.src,
      `assets/parts/note-lamp-on.webp${V}`,
      `assets/scene-tree-show.webp${V}`,
      `assets/zoom-tree-show.webp${V}`,
      `assets/scene-arch-show.webp${V}`,
      `assets/zoom-arch-show.webp${V}`,
      `assets/item-golden-walnut.webp${V}`,
      `assets/item-star-pendulum.webp${V}`,
      `assets/item-led-candle.webp${V}`,
      `assets/item-clock-key.webp${V}`,
      `assets/item-music-key.webp${V}`
    ];
    let idx = 0;
    const pump = () => {
      const batch = queue.slice(idx, idx + 3);
      if (!batch.length) return;
      warmImages(batch);
      idx += 3;
      setTimeout(pump, 220);
    };
    pump();
  }

  // ========== セーブ / ロード（デバウンス＋自己修復） ==========
  function clampDigit(v) {
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 9 ? n : 0;
  }

  function sanitizeState(raw) {
    const base = DEFAULT_STATE();
    if (!raw || typeof raw !== "object") return base;
    const r = Number(raw.room);
    base.room = Number.isInteger(r) && r >= 0 && r < ROOMS.length ? r : 1;
    base.elapsedSec = Number.isFinite(Number(raw.elapsedSec)) && Number(raw.elapsedSec) >= 0 ? Math.floor(Number(raw.elapsedSec)) : 0;
    base.hintsUsed = Number.isInteger(Number(raw.hintsUsed)) && Number(raw.hintsUsed) >= 0 ? Number(raw.hintsUsed) : 0;
    base.cleared = Boolean(raw.cleared);
    base.sawCouple = Boolean(raw.sawCouple);
    base.sawBoard = Boolean(raw.sawBoard);
    base.sawSnowglobe = Boolean(raw.sawSnowglobe);
    base.walnutTaken = Boolean(raw.walnutTaken);
    base.walnutInMouth = Boolean(raw.walnutInMouth);
    base.walnutCracked = Boolean(raw.walnutCracked);
    base.walnutSlotHint = Number.isInteger(Number(raw.walnutSlotHint)) ? Number(raw.walnutSlotHint) : -1;
    base.boardDigits = Array.isArray(raw.boardDigits) && raw.boardDigits.length === 3
      ? raw.boardDigits.map(clampDigit)
      : [0, 0, 0];
    base.boardUnlocked = Boolean(raw.boardUnlocked);
    base.candleTaken = Boolean(raw.candleTaken);
    base.lanternLit = Boolean(raw.lanternLit);
    base.powerboxDigits = Array.isArray(raw.powerboxDigits) && raw.powerboxDigits.length === 4
      ? raw.powerboxDigits.map(clampDigit)
      : [0, 0, 0, 0];
    base.powerboxUnlocked = Boolean(raw.powerboxUnlocked);
    base.mainPowerOn = Boolean(raw.mainPowerOn);
    base.clockKeyTaken = Boolean(raw.clockKeyTaken);
    base.pendulumPlaced = Boolean(raw.pendulumPlaced);
    base.clockKeyPlaced = Boolean(raw.clockKeyPlaced);
    const cm = Number(raw.clockMinute);
    base.clockMinute = Number.isInteger(cm) && cm >= 0 && cm <= 55 && cm % 5 === 0 ? cm : 0;
    base.santaOpened = Boolean(raw.santaOpened);
    base.musicKeyTaken = Boolean(raw.musicKeyTaken);
    base.musicKeyInserted = Boolean(raw.musicKeyInserted);
    base.showStarted = Boolean(raw.showStarted);
    base.melodyInput = Array.isArray(raw.melodyInput)
      ? raw.melodyInput.filter((c) => ["yellow", "red", "green", "blue"].includes(c)).slice(0, 5)
      : [];
    if (base.showStarted) {
      base.melodyInput = [...MUSICBOX_ANSWER];
    } else if (base.melodyInput.length >= 5) {
      base.melodyInput = [];
    }

    base.inventory = Array.isArray(raw.inventory)
      ? raw.inventory.filter((id) => typeof id === "string" && Boolean(ITEMS[id]))
      : [];

    // 自己修復（詰み防止）
    if (base.walnutTaken && !base.walnutInMouth && !base.walnutCracked && !base.inventory.includes("golden_walnut")) {
      base.inventory.push("golden_walnut");
    }
    if (base.walnutCracked && !base.pendulumPlaced && !base.inventory.includes("star_pendulum")) {
      base.inventory.push("star_pendulum");
    }
    if (base.candleTaken && !base.lanternLit && !base.inventory.includes("led_candle")) {
      base.inventory.push("led_candle");
    }
    if (base.clockKeyTaken && !base.clockKeyPlaced && !base.inventory.includes("clock_key")) {
      base.inventory.push("clock_key");
    }
    if (base.musicKeyTaken && !base.musicKeyInserted && !base.inventory.includes("music_key")) {
      base.inventory.push("music_key");
    }

    base.selectedItem = typeof raw.selectedItem === "string" && base.inventory.includes(raw.selectedItem)
      ? raw.selectedItem
      : null;
    return base;
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? sanitizeState(parsed) : null;
    } catch (_) { return null; }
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

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && saveTimer) flushSave();
  });
  window.addEventListener("pagehide", () => {
    if (saveTimer) flushSave();
  });

  // ========== ユーティリティ ==========
  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function setMessage(text, pulse = false) {
    messageText.textContent = text;
    if (pulse && messageBox) {
      messageBox.classList.remove("is-pulse");
      void messageBox.offsetWidth;
      messageBox.classList.add("is-pulse");
    }
  }

  function showZoomToast(text, kind = "", durationMs = 2400) {
    if (!zoomTopToast) return;
    if (toastTimer) clearTimeout(toastTimer);
    zoomTopToast.textContent = text;
    zoomTopToast.classList.remove("hidden", "is-error", "is-success");
    if (kind === "error") zoomTopToast.classList.add("is-error");
    if (kind === "success") zoomTopToast.classList.add("is-success");
    toastTimer = setTimeout(() => zoomTopToast.classList.add("hidden"), durationMs);
  }

  function hideZoomToast() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (zoomTopToast) zoomTopToast.classList.add("hidden");
  }

  function cancelPendingAutoTimers() {
    if (autoReturnTimer) {
      clearTimeout(autoReturnTimer);
      autoReturnTimer = null;
    }
    if (clockSettleTimer) {
      clearTimeout(clockSettleTimer);
      clockSettleTimer = null;
    }
    if (melodyResetTimer) {
      clearTimeout(melodyResetTimer);
      melodyResetTimer = null;
      if (!state.showStarted) {
        state.melodyInput = [];
        scheduleSave();
      }
    }
  }

  function triggerErrorFeedback() {
    if (flashTimer) clearTimeout(flashTimer);
    if (shakeTimer) clearTimeout(shakeTimer);
    zoomFlash.classList.remove("hidden");
    flashTimer = setTimeout(() => zoomFlash.classList.add("hidden"), 200);
    stageZoom.classList.remove("is-shake");
    void stageZoom.offsetWidth;
    stageZoom.classList.add("is-shake");
    shakeTimer = setTimeout(() => stageZoom.classList.remove("is-shake"), 340);
  }

  function syncMuteUI() {
    const muted = Sound.isMuted();
    const label = muted ? "音 OFF" : "音 ON";
    [btnMute, btnTitleMute].forEach((b) => {
      if (!b) return;
      b.textContent = label;
      b.classList.toggle("is-muted", muted);
    });
  }

  function addItem(id, preferredSlot = -1) {
    if (!ITEMS[id]) return;
    if (!state.inventory.includes(id)) {
      if (preferredSlot >= 0 && preferredSlot <= state.inventory.length) {
        state.inventory.splice(preferredSlot, 0, id);
      } else {
        state.inventory.push(id);
      }
    }
    renderInventory();
    scheduleSave();
  }

  function replaceItem(oldId, newId) {
    if (!ITEMS[newId]) return;
    const idx = state.inventory.indexOf(oldId);
    if (idx >= 0) {
      state.inventory[idx] = newId;
      if (state.selectedItem === oldId) state.selectedItem = newId;
    } else if (!state.inventory.includes(newId)) {
      const slot = state.walnutSlotHint >= 0 && state.walnutSlotHint <= state.inventory.length
        ? state.walnutSlotHint
        : state.inventory.length;
      state.inventory.splice(slot, 0, newId);
    }
    renderInventory();
    scheduleSave();
  }

  function removeItem(id) {
    const idx = state.inventory.indexOf(id);
    if (idx >= 0 && id === "golden_walnut") state.walnutSlotHint = idx;
    state.inventory = state.inventory.filter((x) => x !== id);
    if (state.selectedItem === id) state.selectedItem = null;
    renderInventory();
    scheduleSave();
  }

  function notifyDev() {
    if (window.__GAME_DEV__ && typeof window.__GAME_DEV__.onContextChange === "function") {
      window.__GAME_DEV__.onContextChange();
    }
  }

  // ========== 画面・部屋・インベントリ描画 ==========
  function showScreen(target) {
    titleScreen.classList.toggle("active", target === "title");
    clearScreen.classList.toggle("active", target === "clear");
    gameScreen.style.visibility = target === "game" ? "visible" : "hidden";
    notifyDev();
  }

  function syncSceneImages() {
    if (state.showStarted) {
      imgSceneShelf.src = `assets/scene-shelf-show.webp${V}`;
    } else if (state.lanternLit) {
      imgSceneShelf.src = `assets/scene-shelf-lit.webp${V}`;
    } else {
      imgSceneShelf.src = `assets/scene-shelf.webp${V}`;
    }
    layerWidePendulum.classList.toggle("hidden", !state.pendulumPlaced);
    layerWidePendulum.classList.toggle("show-dimmed", state.showStarted);

    if (state.showStarted) {
      imgSceneTree.src = `assets/scene-tree-show.webp${V}`;
    } else if (state.mainPowerOn) {
      imgSceneTree.src = `assets/scene-tree-sub.webp${V}`;
    } else {
      imgSceneTree.src = `assets/scene-tree.webp${V}`;
    }
    layerWideWalnut.classList.toggle("hidden", state.walnutTaken);

    imgSceneArch.src = state.showStarted
      ? `assets/scene-arch-show.webp${V}`
      : `assets/scene-arch.webp${V}`;
  }

  function setRoom(idx, playMoveSe = false) {
    const wrapped = (idx + ROOMS.length) % ROOMS.length;
    state.room = wrapped;
    ROOMS.forEach((r) => {
      const el = document.getElementById(r.sceneId);
      if (el) el.classList.toggle("active", r.index === wrapped);
    });
    roomIndexEl.textContent = ROOMS[wrapped].code;
    roomLabel.textContent = ROOMS[wrapped].name;
    roomDots.forEach((d) => {
      d.classList.toggle("active", Number(d.dataset.room) === wrapped);
    });
    if (playMoveSe) Sound.move();
    Sound.updateEnvironment({ room: wrapped, showStarted: state.showStarted, cleared: state.cleared });
    scheduleSave();
    notifyDev();
  }

  function renderInventory() {
    invSlotsEl.innerHTML = "";
    const slotCount = 5;
    for (let i = 0; i < slotCount; i++) {
      const itemId = state.inventory[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-slot" + (itemId ? "" : " empty");
      if (itemId) {
        const item = ITEMS[itemId];
        if (state.selectedItem === itemId) btn.classList.add("selected");
        const im = document.createElement("img");
        im.src = item.img;
        im.alt = item.name;
        im.draggable = false;
        const lb = document.createElement("span");
        lb.className = "inv-slot-label";
        lb.textContent = item.name;
        btn.appendChild(im);
        btn.appendChild(lb);
        btn.addEventListener("click", () => {
          Sound.tap();
          if (state.selectedItem === itemId) {
            inspectItem(itemId);
          } else {
            state.selectedItem = itemId;
            renderInventory();
            setMessage(`${item.name}を選択中。もう一度タップで詳細確認。`);
          }
          scheduleSave();
        });
      }
      invSlotsEl.appendChild(btn);
    }
  }

  function inspectItem(id) {
    const item = ITEMS[id];
    if (!item) return;
    modalTitle.textContent = item.name;
    modalBody.innerHTML = `
      <div class="inspect-art"><img src="${item.img}" alt="${item.name}" draggable="false" /></div>
      <p style="margin:0;">${item.desc}</p>
      <div class="modal-actions">
        <button id="btn-keep-item" class="minimal-btn primary" type="button" style="flex:1; padding:9px 12px; min-height:38px; font-size:0.78rem;">選択したまま閉じる</button>
        <button id="btn-deselect-item" class="minimal-btn" type="button" style="padding:9px 12px; min-height:38px; font-size:0.78rem;">選択解除</button>
      </div>
    `;
    const btnKeep = document.getElementById("btn-keep-item");
    const btnDesel = document.getElementById("btn-deselect-item");
    if (btnKeep) btnKeep.addEventListener("click", closeModal);
    if (btnDesel) {
      btnDesel.addEventListener("click", () => {
        state.selectedItem = null;
        renderInventory();
        scheduleSave();
        closeModal();
      });
    }
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
    notifyDev();
  }

  // ========== ズーム管理（二段マクロ戻り対応） ==========
  function closeZoom() {
    if (!activeZoom) return;
    cancelPendingAutoTimers();
    hideZoomToast();
    if (parentZoom && (activeZoom === "snowglobe" || activeZoom === "clock-santa" || activeZoom === "board-lock")) {
      const backTo = parentZoom;
      parentZoom = null;
      openZoom(backTo);
      return;
    }
    activeZoom = null;
    parentZoom = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    stageZoomContent.innerHTML = "";
    stageNav.classList.remove("is-zoom");
    notifyDev();
  }

  function forceCloseAllZoom() {
    cancelPendingAutoTimers();
    activeZoom = null;
    parentZoom = null;
    hideZoomToast();
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    stageZoomContent.innerHTML = "";
    stageNav.classList.remove("is-zoom");
    notifyDev();
  }

  function showZoomShell() {
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    stageNav.classList.add("is-zoom");
    notifyDev();
  }

  function makePhotoImg(src, alt = "") {
    const im = document.createElement("img");
    const shouldDim = state.showStarted && !src.includes("-show.");
    im.className = shouldDim ? "zoom-photo-img show-dimmed" : "zoom-photo-img";
    im.src = src;
    im.alt = alt;
    im.draggable = false;
    return im;
  }

  function makeLayerImg(def, extraClass = "") {
    const im = document.createElement("img");
    const dimCls = state.showStarted ? " show-dimmed" : "";
    im.className = ("layer-img " + extraClass + dimCls).trim();
    im.src = def.src;
    im.style.cssText = def.style;
    im.alt = "";
    im.draggable = false;
    return im;
  }

  function makeHit(style, devId, devLabel, ariaLabel, onClick, extraClass = "") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = ("zoom-hit " + extraClass).trim();
    b.style.cssText = style;
    b.dataset.devId = devId;
    b.dataset.devLabel = devLabel;
    b.setAttribute("aria-label", ariaLabel);
    b.addEventListener("click", onClick);
    return b;
  }

  // ========== 各拡大ビュー構築（すべてインプレースDOM更新） ==========

  // --- Room 1: ツリー拡大 ---
  function renderZoomTree() {
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    const bgSrc = state.showStarted
      ? `assets/zoom-tree-show.webp${V}`
      : (state.mainPowerOn ? `assets/zoom-tree-sub.webp${V}` : `assets/zoom-tree.webp${V}`);
    box.appendChild(makePhotoImg(bgSrc, "クリスマスツリー拡大"));

    const walnutLayer = makeLayerImg(LAYERS.zoomTreeWalnut);
    if (state.walnutTaken) walnutLayer.classList.add("hidden");
    box.appendChild(walnutLayer);

    if (!state.walnutTaken) {
      const walnutHit = makeHit(
        "left:39%; top:31%; width:22%; height:22%; z-index:7;",
        "ZT1",
        "金色のクルミ飾り",
        "金色のクルミを取る",
        (ev) => {
          ev.stopPropagation();
          if (state.walnutTaken) return;
          state.walnutTaken = true;
          walnutLayer.classList.add("hidden");
          walnutHit.remove();
          syncSceneImages();
          Sound.pickup();
          addItem("golden_walnut");
          showZoomToast("『金色のクルミ』を手に入れた。", "success");
          setMessage("枝に掛かっていた『金色のクルミ』を取った。ずっしり重く、中に何か入っていそうだ。", true);
          scheduleSave();
          notifyDev();
        }
      );
      box.appendChild(walnutHit);
    }

    box.appendChild(makeHit(
      "left:8%; top:6%; width:84%; height:88%; z-index:5;",
      "ZT0",
      "ツリーの飾り観察",
      "ツリーを観察する",
      () => {
        Sound.tap();
        if (state.showStarted) {
          setMessage("てっぺんの大きな星と4色の星ライトが美しく輝いている！出口の様子を見に行こう。");
        } else if (state.mainPowerOn) {
          setMessage("4段の星型ライトが上から『黄・赤・緑・青』に灯っている。てっぺんの大きな星はまだ消えたままだ。");
        } else {
          setMessage("金のベル、白いトナカイ、赤い靴下、水色の雪だるまが飾られている。星ライトはまだ消えている。");
        }
      }
    ));

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);

    if (state.showStarted) {
      setMessage("てっぺんの大きな星まで満天に輝いている！");
    } else if (state.mainPowerOn) {
      setMessage("通電して4段の星型ライトが上から『黄・赤・緑・青』の色に光り始めた。");
    } else {
      setMessage("大きなもみの木だ。4種類のオーナメントがはっきり見える。");
    }
  }

  // --- Room 1: プレゼント箱型電源ボックス拡大 ---
  function renderZoomPowerbox() {
    warmImages([
      `assets/zoom-powerbox-open-off.webp${V}`,
      `assets/zoom-powerbox-open-on.webp${V}`,
      `assets/scene-tree-sub.webp${V}`
    ]);
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    if (!state.powerboxUnlocked) {
      box.appendChild(makePhotoImg(`assets/zoom-powerbox-locked.webp${V}`, "プレゼント箱型の電源ボックス（4桁錠）"));
      const drumImgs = [];
      for (let i = 0; i < 4; i++) {
        const dImg = document.createElement("img");
        dImg.className = "drum-digit-img";
        dImg.src = `assets/parts/d${state.powerboxDigits[i]}.webp${V}`;
        dImg.style.cssText = `left:${POWERBOX_DRUMS.lefts[i]}; top:${POWERBOX_DRUMS.top}; width:${POWERBOX_DRUMS.width}; height:${POWERBOX_DRUMS.height};`;
        dImg.alt = "";
        dImg.draggable = false;
        box.appendChild(dImg);
        drumImgs.push(dImg);

        const hit = document.createElement("button");
        hit.type = "button";
        hit.className = "drum-hit-btn";
        hit.style.cssText = `left:${POWERBOX_DRUMS.hits[i].left}; top:38%; width:${POWERBOX_DRUMS.hits[i].width}; height:28%;`;
        hit.dataset.devId = `ZP_D${i + 1}`;
        hit.dataset.devLabel = `電源箱ダイヤル${i + 1}桁目`;
        hit.setAttribute("aria-label", `4桁ダイヤルの${i + 1}桁目を回す`);
        hit.addEventListener("click", () => {
          if (state.powerboxUnlocked) return;
          state.powerboxDigits[i] = (state.powerboxDigits[i] + 1) % 10;
          drumImgs[i].src = `assets/parts/d${state.powerboxDigits[i]}.webp${V}`;
          Sound.dial();
          scheduleSave();
          if (state.powerboxDigits.every((v, idx) => v === POWERBOX_ANSWER[idx])) {
            state.powerboxUnlocked = true;
            Sound.unlock();
            Sound.boxOpen();
            scheduleSave();
            if (autoReturnTimer) clearTimeout(autoReturnTimer);
            autoReturnTimer = setTimeout(() => {
              autoReturnTimer = null;
              if (activeZoom === "powerbox") {
                renderZoomPowerbox();
                showZoomToast("ロックが外れて蓋が開いた！", "success");
              }
            }, 180);
          }
        });
        box.appendChild(hit);
      }
      setMessage("ツリーの電源コードが繋がった赤い箱だ。4桁のダイヤル錠が掛かっている。");
    } else {
      const bgImg = makePhotoImg(
        state.mainPowerOn ? `assets/zoom-powerbox-open-on.webp${V}` : `assets/zoom-powerbox-open-off.webp${V}`,
        "開いた電源ボックス"
      );
      box.appendChild(bgImg);

      if (!state.mainPowerOn) {
        box.appendChild(makeHit(
          "left:20%; top:31%; width:60%; height:19%;",
          "ZP_SW",
          "主電源レバー＆時計の針回し鍵",
          "主電源をONにして鍵を取る",
          () => {
            if (state.mainPowerOn) return;
            state.mainPowerOn = true;
            state.clockKeyTaken = true;
            bgImg.src = `assets/zoom-powerbox-open-on.webp${V}`;
            syncSceneImages();
            Sound.breaker();
            Sound.pickup();
            addItem("clock_key");
            showZoomToast("主電源をONにして『時計の針回し鍵』を手に入れた！", "success");
            setMessage("主電源をONにするとツリーの4段ライトが灯り、横のクリップから『時計の針回し鍵』が外れた！", true);
            scheduleSave();
            notifyDev();
            autoReturnTimer = setTimeout(() => {
              autoReturnTimer = null;
              if (activeZoom === "powerbox") {
                forceCloseAllZoom();
                setMessage("正面のツリーに、上から『黄・赤・緑・青』4段の星型ライトが灯った！", true);
              }
            }, 700);
          }
        ));
        setMessage("中に主電源のトグルスイッチ（OFF）と、クリップに留められた真鍮の鍵がある。");
      } else {
        setMessage("主電源はONになっており、オレンジ色のパイロットランプが灯っている。");
      }
    }

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    notifyDev();
  }

  // --- Room 1: 木製オルゴール点灯台拡大 ---
  function renderZoomMusicbox() {
    warmImages([
      LAYERS.musicboxKey.src,
      `assets/parts/note-lamp-on.webp${V}`,
      `assets/scene-shelf-show.webp${V}`,
      `assets/scene-tree-show.webp${V}`,
      `assets/scene-arch-show.webp${V}`
    ]);
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    const bgImg = makePhotoImg(`assets/zoom-musicbox-bg.webp${V}`, "木製オルゴール点灯台");
    box.appendChild(bgImg);

    const keyLayer = makeLayerImg(LAYERS.musicboxKey);
    if (!state.musicKeyInserted) keyLayer.classList.add("hidden");
    box.appendChild(keyLayer);

    const lampImgs = [];
    for (let i = 0; i < 5; i++) {
      const lm = document.createElement("img");
      lm.className = "note-lamp-img";
      lm.src = `assets/parts/note-lamp-on.webp${V}`;
      lm.style.left = MUSICBOX_LAMPS_LEFT[i];
      lm.style.opacity = i < state.melodyInput.length ? "1" : "0";
      lm.alt = "";
      lm.draggable = false;
      box.appendChild(lm);
      lampImgs.push(lm);
    }

    function syncLamps() {
      for (let i = 0; i < 5; i++) {
        lampImgs[i].style.opacity = i < state.melodyInput.length ? "1" : "0";
      }
    }

    function tryInsertMusicKey() {
      if (state.musicKeyInserted || state.selectedItem !== "music_key") return false;
      state.musicKeyInserted = true;
      removeItem("music_key");
      keyLayer.classList.remove("hidden");
      Sound.metalClink();
      showZoomToast("『ぜんまい鍵』を差し込んだ！ベルボタンが押せるようになった。", "success");
      setMessage("ぜんまい鍵が噛み合った。4色のベルボタンで5音のメロディを奏でられそうだ。", true);
      scheduleSave();
      notifyDev();
      return true;
    }

    // 鍵選択中はボックス全体どこをタップしても差し込める親切判定
    box.appendChild(makeHit(
      "left:14%; top:32%; width:78%; height:44%; z-index:5;",
      "ZM_BODY",
      "オルゴール本体・鍵穴",
      "オルゴール点灯台を調べる",
      () => {
        if (tryInsertMusicKey()) return;
        Sound.tap();
        if (state.showStarted) {
          setMessage("オルゴールが澄んだ音色を奏で、てっぺんの星へ光を送っている。");
        } else if (!state.musicKeyInserted) {
          setMessage("『STARLIGHT』と書かれた木製オルゴール台だ。右側面にぜんまい鍵の差し込み穴がある。");
        } else {
          setMessage("4色のベルボタンと5つの進行ランプがある。5音の順番でベルを押してみよう。");
        }
      }
    ));

    // 4色のベルボタン（z-index: 6）
    MUSICBOX_BELL_DEFS.forEach((bDef, bIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bell-hit-btn";
      btn.style.cssText = `left:${bDef.left}; top:40.2%; width:${bDef.width}; height:15.0%; z-index:7;`;
      btn.dataset.devId = `ZM_B${bIdx + 1}`;
      btn.dataset.devLabel = bDef.label;
      btn.setAttribute("aria-label", bDef.label);
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (tryInsertMusicKey()) return;
        if (state.showStarted) {
          Sound.bellNote(bDef.color);
          return;
        }
        if (!state.musicKeyInserted) {
          Sound.tap();
          showZoomToast("ぜんまいが巻かれておらずボタンがロックされている。右側に鍵穴がある。");
          setMessage("先に右側面の鍵穴へぜんまい鍵を差し込む必要がありそうだ。");
          return;
        }

        // 不正解リセット待機中に次の入力が来たら即解除して1音目として受け付ける（ノンブロッキング）
        if (melodyResetTimer) {
          clearTimeout(melodyResetTimer);
          melodyResetTimer = null;
          state.melodyInput = [];
        }
        if (state.melodyInput.length >= 5) return;

        state.melodyInput.push(bDef.color);
        syncLamps();
        Sound.bellNote(bDef.color);
        scheduleSave();

        if (state.melodyInput.length === 5) {
          const ok = state.melodyInput.every((c, idx) => c === MUSICBOX_ANSWER[idx]);
          if (ok) {
            state.showStarted = true;
            bgImg.classList.add("show-dimmed");
            keyLayer.classList.add("show-dimmed");
            syncSceneImages();
            Sound.unlock();
            Sound.updateEnvironment({ room: state.room, showStarted: true, cleared: false });
            showZoomToast("室内灯が消え、特別イルミネーションが起動した！", "success", 2800);
            setMessage("メロディが噛み合うと同時に会場の照明が落ち、特別イルミネーションが一斉に輝き出した！", true);
            scheduleSave();
            autoReturnTimer = setTimeout(() => {
              autoReturnTimer = null;
              if (activeZoom === "musicbox") {
                forceCloseAllZoom();
                setMessage("暗くなった会場にてっぺんの星と天井の光が輝いている！出口アーチの二人はどうなっただろう？", true);
              }
            }, 760);
          } else {
            Sound.error();
            triggerErrorFeedback();
            showZoomToast("メロディが違うようだ。最初からやり直そう。", "error", 1900);
            setMessage("5つのランプが点滅して消えた。順番が違うようだ。");
            melodyResetTimer = setTimeout(() => {
              melodyResetTimer = null;
              state.melodyInput = [];
              syncLamps();
              scheduleSave();
            }, 380);
          }
        }
      });
      box.appendChild(btn);
    });

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    if (state.showStarted) {
      setMessage("オルゴールが美しいメロディを奏で、特別イルミネーションが輝いている！");
    } else if (!state.musicKeyInserted) {
      setMessage("てっぺんの星へコードが伸びた木製オルゴール台だ。右側面にぜんまい鍵の穴がある。");
    } else {
      setMessage("ぜんまい鍵をセットした。4色のベルボタンで5音のメロディを奏でよう。");
    }
    notifyDev();
  }

  // --- Room 0: 壁のからくり時計拡大 ---
  function renderZoomClock() {
    warmImages([
      LAYERS.clockPendulum.src,
      LAYERS.clockKey.src,
      `assets/parts/clock-minute-hand.webp${V}`,
      `assets/zoom-clock-open-bg.webp${V}`,
      `assets/zoom-clock-santa-bg.webp${V}`,
      LAYERS.santaMusicKey.src
    ]);
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    const bgImg = makePhotoImg(
      state.santaOpened ? `assets/zoom-clock-open-bg.webp${V}` : `assets/zoom-clock-bg.webp${V}`,
      "サンタのからくり時計"
    );
    box.appendChild(bgImg);

    const handImg = document.createElement("img");
    handImg.className = "clock-minute-hand";
    handImg.src = `assets/parts/clock-minute-hand.webp${V}`;
    handImg.style.transform = `rotate(${state.clockMinute * 6}deg)`;
    handImg.alt = "";
    handImg.draggable = false;
    box.appendChild(handImg);

    const pendLayer = makeLayerImg(
      LAYERS.clockPendulum,
      state.pendulumPlaced ? "pendulum-swinging" : "hidden"
    );
    box.appendChild(pendLayer);

    const keyLayer = makeLayerImg(
      LAYERS.clockKey,
      state.clockKeyPlaced ? "" : "hidden"
    );
    box.appendChild(keyLayer);

    let santaHitBtn = null;
    function ensureSantaHit() {
      if (santaHitBtn) return;
      santaHitBtn = makeHit(
        "left:28%; top:8%; width:44%; height:25%; z-index:8;",
        "ZC_SANTA",
        "開いたサンタ小窓（マクロ拡大へ）",
        "サンタの小窓を詳しく見る",
        (ev) => {
          ev.stopPropagation();
          Sound.tap();
          openZoom("clock-santa", "clock");
        }
      );
      box.appendChild(santaHitBtn);
    }
    if (state.santaOpened) ensureSantaHit();

    function tryAttachClockItem() {
      if (!state.pendulumPlaced && state.selectedItem === "star_pendulum") {
        state.pendulumPlaced = true;
        removeItem("star_pendulum");
        pendLayer.classList.remove("hidden");
        pendLayer.classList.add("pendulum-swinging");
        syncSceneImages();
        Sound.metalClink();
        const readyMsg = state.clockKeyPlaced
          ? "振り子が揺れ始めた！文字盤の左右をタップして時刻を合わせられる。"
          : "下のフックに『星型の振り子』を掛けた！針を回すには右側面にも鍵が要りそうだ。";
        showZoomToast("『星型の振り子』を取り付けた！", "success");
        setMessage(readyMsg, true);
        scheduleSave();
        notifyDev();
        return true;
      }
      if (!state.clockKeyPlaced && state.selectedItem === "clock_key") {
        state.clockKeyPlaced = true;
        removeItem("clock_key");
        keyLayer.classList.remove("hidden");
        Sound.metalClink();
        const readyMsg = state.pendulumPlaced
          ? "針回し鍵を差し込んだ！文字盤の左右をタップして時刻を合わせられる。"
          : "右側面に『時計の針回し鍵』を差し込んだ！下のフックにも振り子が要りそうだ。";
        showZoomToast("『時計の針回し鍵』を差し込んだ！", "success");
        setMessage(readyMsg, true);
        scheduleSave();
        notifyDev();
        return true;
      }
      return false;
    }

    function stepClock(deltaMin) {
      if (tryAttachClockItem()) return;
      if (!state.pendulumPlaced || !state.clockKeyPlaced) {
        Sound.tap();
        if (!state.pendulumPlaced && !state.clockKeyPlaced) {
          showZoomToast("時計は 21:00 で止まっている。下の振り子フックと右側面の鍵穴が空だ。");
          setMessage("『定刻 21:20 自動作動』の銘板がある。下の振り子と右側面の針回し鍵が両方外れている。");
        } else if (!state.pendulumPlaced) {
          showZoomToast("下のフックに振り子が掛かっていないため動かない。");
          setMessage("針回し鍵は挿さっているが、下のフックに振り子を掛けないと時計が作動しない。");
        } else {
          showZoomToast("針を手で直接は回せない。右側面に鍵穴がある。");
          setMessage("振り子は揺れているが、針を進めるための鍵が右側面に挿さっていない。");
        }
        return;
      }

      state.clockMinute = (state.clockMinute + deltaMin + 60) % 60;
      handImg.style.transform = `rotate(${state.clockMinute * 6}deg)`;
      Sound.timerTick();
      const mmStr = String(state.clockMinute).padStart(2, "0");
      setMessage(`長針を 21:${mmStr} に動かした。`);
      scheduleSave();

      if (state.santaOpened) return;
      if (clockSettleTimer) clearTimeout(clockSettleTimer);
      clockSettleTimer = setTimeout(() => {
        clockSettleTimer = null;
        if (activeZoom !== "clock" || state.santaOpened) return;
        const settledMm = String(state.clockMinute).padStart(2, "0");
        if (state.clockMinute === CLOCK_TARGET_MIN) {
          state.santaOpened = true;
          bgImg.src = `assets/zoom-clock-open-bg.webp${V}`;
          ensureSantaHit();
          Sound.cuckooDoor();
          Sound.cuckooCall();
          showZoomToast("21:20 ちょうど！上の小窓が開いてサンタが現れた！", "success", 2800);
          setMessage("定刻 21:20 で上の小窓が開き、からくりサンタが顔を出した！小窓をタップして調べよう。", true);
          scheduleSave();
          notifyDev();
        } else if (state.clockMinute === 25) {
          showZoomToast("21:25 では小窓は開かない。『定刻 21:20 自動作動』の銘板がある。");
          setMessage("21:25 に合わせたが小窓は開かない。銘板には『定刻 21:20 自動作動』と刻まれている。");
        } else {
          setMessage(`現在 21:${settledMm} を指している。上の小窓は閉じたままだ。`);
        }
      }, 720);
    }

    // 文字盤左半分（-5分）＆ 右半分（+5分）
    box.appendChild(makeHit(
      "left:22%; top:33%; width:27%; height:31%; z-index:7;",
      "ZC_MINUS",
      "文字盤左（-5分）",
      "長針を5分戻す",
      (ev) => { ev.stopPropagation(); stepClock(-5); }
    ));
    box.appendChild(makeHit(
      "left:49%; top:33%; width:27%; height:31%; z-index:7;",
      "ZC_PLUS",
      "文字盤右（+5分）",
      "長針を5分進める",
      (ev) => { ev.stopPropagation(); stepClock(5); }
    ));

    // 下部振り子フック専用ヒット＆右側面鍵穴専用ヒット（遮蔽ゼロで確実に反応）
    box.appendChild(makeHit(
      "left:31%; top:66%; width:38%; height:28%; z-index:7;",
      "ZC_HOOK",
      "下部の振り子フック",
      "振り子フックを調べる",
      (ev) => {
        ev.stopPropagation();
        if (tryAttachClockItem()) return;
        Sound.tap();
        setMessage(
          state.pendulumPlaced
            ? "真鍮の『星型の振り子』がフックに掛かって揺れている。"
            : "時計の下に空の真鍮フックがある。重りのある振り子を掛けられそうだ。"
        );
      }
    ));
    box.appendChild(makeHit(
      "left:71%; top:43%; width:22%; height:24%; z-index:7;",
      "ZC_KEYHOLE",
      "右側面の針回し鍵穴",
      "右側面の鍵穴を調べる",
      (ev) => {
        ev.stopPropagation();
        if (tryAttachClockItem()) return;
        Sound.tap();
        setMessage(
          state.clockKeyPlaced
            ? "右側面に『時計の針回し鍵』が差し込まれている。"
            : "時計の右側面に、針を回すための小さな鍵穴がある。"
        );
      }
    ));

    // 時計上部〜外枠（アイテム装着受け＆観察）
    box.appendChild(makeHit(
      "left:16%; top:10%; width:68%; height:23%; z-index:5;",
      "ZC_BODY",
      "時計上部・銘板",
      "からくり時計を調べる",
      () => {
        if (tryAttachClockItem()) return;
        Sound.tap();
        if (state.santaOpened) {
          setMessage("上の小窓が開いてサンタが出ている。小窓をタップして詳しく見てみよう。");
        } else if (state.pendulumPlaced && state.clockKeyPlaced) {
          setMessage("文字盤の右側をタップすると5分進み、左側をタップすると5分戻る。");
        } else {
          setMessage("21:00 で止まった木製時計だ。『定刻 21:20 自動作動』と刻まれている。");
        }
      }
    ));

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    if (state.santaOpened) {
      setMessage("21:20 で上の小窓が開いている！サンタの小窓をタップして調べよう。");
    } else if (state.pendulumPlaced && state.clockKeyPlaced) {
      setMessage("振り子と針回し鍵が揃った。文字盤の右半分で+5分、左半分で-5分動かせる。");
    } else {
      setMessage("壁のからくり時計は 21:00 で止まっている。『定刻 21:20 自動作動』の銘板がある。");
    }
    notifyDev();
  }

  // --- Room 0 Sub-zoom: サンタ小窓＆5音譜面マクロ ---
  function renderZoomClockSanta() {
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    box.appendChild(makePhotoImg(`assets/zoom-clock-santa-bg.webp${V}`, "からくりサンタと5音の譜面"));

    const keyLayer = makeLayerImg(LAYERS.santaMusicKey);
    if (state.musicKeyTaken) keyLayer.classList.add("hidden");
    box.appendChild(keyLayer);

    if (!state.musicKeyTaken) {
      box.appendChild(makeHit(
        "left:50%; top:36%; width:30%; height:38%; z-index:7;",
        "ZCS_KEY",
        "サンタが持つぜんまい鍵",
        "ぜんまい鍵を取る",
        (ev) => {
          ev.stopPropagation();
          state.musicKeyTaken = true;
          keyLayer.classList.add("hidden");
          Sound.pickup();
          addItem("music_key");
          showZoomToast("『ぜんまい鍵』を手に入れた！", "success");
          setMessage("サンタの手から星型の『ぜんまい鍵』を受け取った！下のプレートには4本線と5つの音符が描かれている。", true);
          scheduleSave();
          notifyDev();
        }
      ));
    }

    box.appendChild(makeHit(
      "left:18%; top:68%; width:64%; height:26%; z-index:6;",
      "ZCS_SCORE",
      "4本線・5音符の譜面プレート",
      "譜面プレートを見る",
      () => {
        Sound.tap();
        setMessage("4本の横線の上に、左から『1段目・3段目・2段目・4段目・1段目』の高さで5つの音符が並んでいる。");
      }
    ));

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    setMessage(
      state.musicKeyTaken
        ? "4本の横線の上に5つの音符が並んでいる（上から1段目→3段目→2段目→4段目→1段目）。"
        : "小窓からサンタが現れた！右手には星型の鍵が掛かり、下には5つの音符のプレートがある。"
    );
    notifyDev();
  }

  // --- Room 0: くるみ割り人形＆スノードーム飾り棚 ---
  function renderZoomShelf() {
    warmImages([
      `assets/zoom-shelf-walnut.webp${V}`,
      `assets/zoom-shelf-cracked.webp${V}`,
      `assets/zoom-snowglobe-inverted.webp${V}`
    ]);
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    const initialSrc = state.walnutCracked
      ? `assets/zoom-shelf-cracked.webp${V}`
      : (state.walnutInMouth ? `assets/zoom-shelf-walnut.webp${V}` : `assets/zoom-shelf.webp${V}`);
    const bgImg = makePhotoImg(initialSrc, "くるみ割り人形とスノードーム");
    box.appendChild(bgImg);

    // 左：くるみ割り人形（セット＆レバー下げ2タップ完結）
    box.appendChild(makeHit(
      "left:8%; top:16%; width:34%; height:68%; z-index:7;",
      "ZS_NUT",
      "くるみ割り人形（口＆肩レバー）",
      "くるみ割り人形を操作する",
      () => {
        if (!state.walnutInMouth && !state.walnutCracked) {
          if (state.selectedItem === "golden_walnut") {
            state.walnutInMouth = true;
            bgImg.src = `assets/zoom-shelf-walnut.webp${V}`;
            Sound.woodCrack();
            showZoomToast("くるみ割り人形の口にクルミを挟んだ。肩のレバーを下ろそう！");
            setMessage("口に金色のクルミをセットした。人形をタップして肩の木製レバーを下ろしてみよう。", true);
            scheduleSave();
            return;
          }
          Sound.tap();
          showZoomToast("木製のくるみ割り人形だ。口が開いており、左肩の後ろにレバーがある。");
          setMessage("頑丈なくるみ割り人形だ。硬い木の実なら口に挟んでレバーで割れそうだ。");
          return;
        }
        if (state.walnutInMouth && !state.walnutCracked) {
          state.walnutCracked = true;
          bgImg.src = `assets/zoom-shelf-cracked.webp${V}`;
          Sound.nutCrack();
          Sound.pickup();
          replaceItem("golden_walnut", "star_pendulum");
          showZoomToast("クルミが割れ、中から『星型の振り子』を手に入れた！", "success", 2700);
          setMessage("肩のレバーを下ろすとクルミがパキッと割れ、中から真鍮の『星型の振り子』が出てきた！", true);
          scheduleSave();
          notifyDev();
          return;
        }
        Sound.tap();
        setMessage("割れた金色のクルミの殻が足元に転がっている。");
      }
    ));

    // 右：スノードーム（タップで180°逆さまマクロビューへ）
    box.appendChild(makeHit(
      "left:43%; top:35%; width:51%; height:48%; z-index:7;",
      "ZS_GLOBE",
      "スノードーム（タップで逆さまにする）",
      "スノードームを手に取って逆さまにする",
      () => {
        Sound.tap();
        state.sawSnowglobe = true;
        scheduleSave();
        openZoom("snowglobe", "shelf");
      }
    ));

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    if (state.walnutInMouth && !state.walnutCracked) {
      setMessage("くるみ割り人形の口にクルミが挟まっている。人形をタップしてレバーを下ろそう。");
    } else {
      setMessage("左にくるみ割り人形、右にツリー・雪だるま・家の入ったスノードームが並んでいる。");
    }
    notifyDev();
  }

  // --- Room 0 Sub-zoom: 180°逆さまスノードームマクロ ---
  function renderZoomSnowglobe() {
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    box.appendChild(makePhotoImg(`assets/zoom-snowglobe-inverted.webp${V}`, "逆さまにしたスノードーム"));

    box.appendChild(makeHit(
      "left:10%; top:10%; width:80%; height:80%;",
      "ZSG_0",
      "逆さまのフィギュアと台座の数字",
      "逆さまのスノードームを観察する",
      () => {
        Sound.tap();
        setMessage("逆さまにひっくり返すと雪が落ち、家・雪だるま・ツリーの足元台座に数字が彫られているのが見える。");
      }
    ));

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    setMessage("スノードームを上下逆さまにひっくり返した！白い雪が落ちて足元の台座が現れた。", true);
    notifyDev();
  }

  // --- Room 0: 切り絵のクリスマスランタン ---
  function renderZoomLantern() {
    warmImages([`assets/zoom-lantern-lit.webp${V}`, `assets/scene-shelf-lit.webp${V}`]);
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    const bgImg = makePhotoImg(
      state.lanternLit ? `assets/zoom-lantern-lit.webp${V}` : `assets/zoom-lantern-off.webp${V}`,
      "切り絵のクリスマスランタン"
    );
    box.appendChild(bgImg);

    box.appendChild(makeHit(
      "left:15%; top:12%; width:70%; height:82%;",
      "ZL_0",
      "切り絵ランタンと背後の白壁",
      "切り絵ランタンを調べる",
      () => {
        if (!state.lanternLit && state.selectedItem === "led_candle") {
          state.lanternLit = true;
          removeItem("led_candle");
          bgImg.src = `assets/zoom-lantern-lit.webp${V}`;
          syncSceneImages();
          Sound.switchClick();
          showZoomToast("LEDキャンドルを灯すと、壁に4つの影絵が浮かび上がった！", "success", 2700);
          setMessage("ランタンの光で、上の白壁に左から『ベル・トナカイ・靴下・雪だるま』の影絵が映し出された！", true);
          scheduleSave();
          notifyDev();
          return;
        }
        Sound.tap();
        if (state.lanternLit) {
          setMessage("白壁に左から『ベル・トナカイ・靴下・雪だるま』の4つの影絵がくっきり映っている。");
        } else {
          showZoomToast("真鍮の切り絵ランタンだ。中が空で灯りが入っていない。");
          setMessage("側面に細かい切り抜きがある真鍮ランタンだ。中にキャンドルを入れられそうだ。");
        }
      }
    ));

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    setMessage(
      state.lanternLit
        ? "ランタンの光で、白壁に左から『ベル・トナカイ・靴下・雪だるま』の影絵が浮かんでいる。"
        : "白い漆喰壁の前に切り絵のランタンが置かれている。今は中が空だ。"
    );
    notifyDev();
  }

  // --- Room 2: イベント案内ボード＆受付小箱 ---
  function renderZoomBoard() {
    warmImages([
      `assets/zoom-board-lock.webp${V}`,
      `assets/zoom-board-open-bg.webp${V}`,
      LAYERS.boardCandle.src
    ]);
    state.sawBoard = true;
    scheduleSave();

    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    if (!state.boardUnlocked) {
      box.appendChild(makePhotoImg(`assets/zoom-board-locked.webp${V}`, "イベント案内ボードと受付小箱"));
      // 下段の小箱窓にも現在の数字を同期表示
      for (let i = 0; i < 3; i++) {
        const dImg = document.createElement("img");
        dImg.className = "drum-digit-img";
        dImg.src = `assets/parts/d${state.boardDigits[i]}.webp${V}`;
        dImg.style.cssText = `left:${BOARD_OVERVIEW_DRUMS.lefts[i]}; top:${BOARD_OVERVIEW_DRUMS.top}; width:${BOARD_OVERVIEW_DRUMS.width}; height:${BOARD_OVERVIEW_DRUMS.height};`;
        dImg.alt = "";
        dImg.draggable = false;
        box.appendChild(dImg);
      }

      // 上段：ポスター確認
      box.appendChild(makeHit(
        "left:18%; top:8%; width:64%; height:46%;",
        "ZB_POSTER",
        "イベント案内ポスター",
        "案内ポスターを読む",
        () => {
          Sound.tap();
          setMessage("『特別イルミネーション最終回 21:20–21:30』『定刻 21:20 ちょうどに壁時計のサンタ窓が開きます』と書かれている。");
        }
      ));

      // 下段：3桁錠付き受付小箱 → 押しやすいマクロロック画面へ
      box.appendChild(makeHit(
        "left:18%; top:60%; width:64%; height:34%;",
        "ZB_BOX",
        "受付小箱（3桁ダイヤル錠拡大へ）",
        "受付小箱のダイヤル錠を拡大する",
        () => {
          Sound.tap();
          openZoom("board-lock", "board");
        }
      ));

      setMessage("『特別イルミネーション最終回 21:20–21:30』。下の棚にダイヤル錠付きの小箱がある。");
    } else {
      box.appendChild(makePhotoImg(`assets/zoom-board-open-bg.webp${V}`, "開いた受付小箱"));
      const candleLayer = makeLayerImg(LAYERS.boardCandle);
      if (state.candleTaken) candleLayer.classList.add("hidden");
      box.appendChild(candleLayer);

      if (!state.candleTaken) {
        box.appendChild(makeHit(
          "left:34%; top:63%; width:32%; height:18%; z-index:7;",
          "ZB_CANDLE",
          "小箱の中のLEDキャンドル",
          "LEDキャンドルを取る",
          (ev) => {
            ev.stopPropagation();
            state.candleTaken = true;
            candleLayer.classList.add("hidden");
            Sound.pickup();
            addItem("led_candle");
            showZoomToast("『LEDキャンドル』を手に入れた！", "success");
            setMessage("受付小箱の中から『LEDキャンドル』を手に入れた。", true);
            scheduleSave();
            notifyDev();
          }
        ));
      }

      box.appendChild(makeHit(
        "left:18%; top:8%; width:64%; height:46%;",
        "ZB_POSTER2",
        "イベント案内ポスター",
        "案内ポスターを読む",
        () => {
          Sound.tap();
          setMessage("『定刻 21:20 ちょうどに壁時計のサンタ窓が開きます』と書かれている。");
        }
      ));

      setMessage(
        state.candleTaken
          ? "受付小箱の中は空だ。上の案内には『定刻 21:20 ちょうどに壁時計のサンタ窓が開きます』とある。"
          : "受付小箱が開き、中に白い『LEDキャンドル』が入っている。"
      );
    }

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    notifyDev();
  }

  // --- Room 2 Sub-zoom: 受付小箱 3桁ダイヤル錠マクロ ---
  function renderZoomBoardLock() {
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    box.appendChild(makePhotoImg(`assets/zoom-board-lock.webp${V}`, "受付小箱の3桁ダイヤル錠"));

    const drumImgs = [];
    for (let i = 0; i < 3; i++) {
      const dImg = document.createElement("img");
      dImg.className = "drum-digit-img";
      dImg.src = `assets/parts/d${state.boardDigits[i]}.webp${V}`;
      dImg.style.cssText = `left:${BOARD_LOCK_DRUMS.lefts[i]}; top:${BOARD_LOCK_DRUMS.top}; width:${BOARD_LOCK_DRUMS.width}; height:${BOARD_LOCK_DRUMS.height};`;
      dImg.alt = "";
      dImg.draggable = false;
      box.appendChild(dImg);
      drumImgs.push(dImg);

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "drum-hit-btn";
      hit.style.cssText = `left:${BOARD_LOCK_DRUMS.hits[i].left}; top:42%; width:${BOARD_LOCK_DRUMS.hits[i].width}; height:28%;`;
      hit.dataset.devId = `ZBL_D${i + 1}`;
      hit.dataset.devLabel = `小箱ダイヤル${i + 1}桁目`;
      hit.setAttribute("aria-label", `3桁ダイヤルの${i + 1}桁目を回す`);
      hit.addEventListener("click", () => {
        if (state.boardUnlocked) return;
        state.boardDigits[i] = (state.boardDigits[i] + 1) % 10;
        drumImgs[i].src = `assets/parts/d${state.boardDigits[i]}.webp${V}`;
        Sound.dial();
        scheduleSave();
        if (state.boardDigits.every((v, idx) => v === BOARD_ANSWER[idx])) {
          state.boardUnlocked = true;
          Sound.unlock();
          Sound.boxOpen();
          scheduleSave();
          if (autoReturnTimer) clearTimeout(autoReturnTimer);
          autoReturnTimer = setTimeout(() => {
            autoReturnTimer = null;
            if (activeZoom === "board-lock") {
              parentZoom = null;
              activeZoom = "board";
              renderZoomBoard();
              showZoomToast("受付小箱が開いた！", "success");
            }
          }, 180);
        }
      });
      box.appendChild(hit);
    }

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    setMessage("左から『ツリー・雪だるま・家』の刻印がある3桁ダイヤル錠だ。タップで数字を回せる。");
    notifyDev();
  }

  // --- Room 2: 光のアーチ出口（カップル） ---
  function renderZoomArch() {
    state.sawCouple = true;
    scheduleSave();

    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    box.appendChild(makePhotoImg(
      state.showStarted ? `assets/zoom-arch-show.webp${V}` : `assets/zoom-arch.webp${V}`,
      "光のアーチ出口"
    ));

    if (!state.showStarted) {
      box.appendChild(makeHit(
        "left:14%; top:14%; width:72%; height:78%;",
        "ZA_BLOCKED",
        "手をつないで塞ぐカップル",
        "カップルに声をかける",
        () => {
          Sound.tap();
          showZoomToast("二人の世界に入っていて、こちらの声はまったく届かない。");
          setMessage("「スマホだともう 21:25 だよ？」「21:20 の特別点灯が始まるまで、絶対この手は離さないからね…」", true);
        }
      ));
      setMessage("「スマホだともう 21:25 だよ？」「21:20 の特別点灯が始まるまで、絶対この手は離さないからね…」");
    } else {
      // 真ん中に空いた通り道タップで脱出！
      box.appendChild(makeHit(
        "left:22%; top:16%; width:56%; height:78%;",
        "ZA_ESCAPE",
        "二人の間に空いた出口通路（脱出）",
        "二人の間を通り抜けて脱出する",
        () => {
          triggerEscape();
        }
      ));
      showZoomToast("二人の手がほどけて真ん中が空いている！タップして通り抜けよう。", "success", 2800);
      setMessage("二人とも手を離し、頭上のイルミネーションを見上げてスマホ撮影に夢中だ！真ん中を通り抜けよう！", true);
    }

    stageZoomContent.innerHTML = "";
    stageZoomContent.appendChild(box);
    notifyDev();
  }

  function openZoom(type, fromParent = null) {
    cancelPendingAutoTimers();
    hideZoomToast();
    if (fromParent) parentZoom = fromParent;
    activeZoom = type;
    showZoomShell();

    switch (type) {
      case "tree":        renderZoomTree(); break;
      case "powerbox":    renderZoomPowerbox(); break;
      case "musicbox":    renderZoomMusicbox(); break;
      case "clock":       renderZoomClock(); break;
      case "clock-santa": renderZoomClockSanta(); break;
      case "shelf":       renderZoomShelf(); break;
      case "snowglobe":   renderZoomSnowglobe(); break;
      case "lantern":     renderZoomLantern(); break;
      case "board":       renderZoomBoard(); break;
      case "board-lock":  renderZoomBoardLock(); break;
      case "arch":        renderZoomArch(); break;
      default:            forceCloseAllZoom(); break;
    }
  }

  // ========== クリア遷移 ==========
  function triggerEscape() {
    if (state.cleared) return;
    state.cleared = true;
    stopTimer();
    clearSave();
    gameScreen.classList.add("is-exiting");
    Sound.clear();
    Sound.updateEnvironment({ room: state.room, showStarted: true, cleared: true });

    clearTimeEl.textContent = formatTime(state.elapsedSec);
    clearHintsEl.textContent = String(state.hintsUsed);
    shareFeedback.textContent = "";

    setTimeout(() => {
      forceCloseAllZoom();
      gameScreen.classList.remove("is-exiting");
      showScreen("clear");
    }, 420);
  }

  // ========== 段階ヒント（状況連動3段階） ==========
  function getHintStages() {
    if (!state.boardUnlocked) {
      return [
        "右の画面にある案内ボード下の小箱には『ツリー・雪だるま・家』の3桁錠が付いています。同じ3つが入った置物を左の画面で探してみましょう。",
        "左の画面の飾り棚にある『スノードーム』をタップすると、上下逆さまにひっくり返して台座の裏の数字を見られます。",
        "逆さまなので左右の並びも文字の上下も反転しています。家を正立させると『6』に見える数字は『9』です。ツリー(7)・雪だるま(4)・家(9)の順に入力しましょう。"
      ];
    }
    if (!state.candleTaken) {
      return [
        "開いた受付小箱の中にまだアイテムが残っています。忘れずに取っておきましょう。"
      ];
    }
    if (!state.lanternLit) {
      return [
        "手に入れた『LEDキャンドル』を灯せる場所が左の画面にあります。",
        "左の画面の右テーブルにある『切り絵のランタン』にLEDキャンドルを使うと、背後の白壁に影絵が浮かび上がります。"
      ];
    }
    if (!state.powerboxUnlocked || !state.mainPowerOn) {
      return [
        "ランタンが白壁に映し出した4つのシルエットの順番と、正面ツリーのオーナメントを見比べてみましょう。",
        "壁の影絵は左から『ベル・トナカイ・靴下・雪だるま』です。正面のツリーにそれぞれ何個飾られているか数えてみましょう。",
        "金のベル=4、白いトナカイ=3、赤い靴下=5、水色の雪だるま=2 です。プレゼント箱型の電源ボックスに『4352』を入力し、中の主電源レバーをONにしましょう。"
      ];
    }
    if (!state.walnutCracked) {
      return [
        "壁時計を動かすには、もうひとつ『振り子』が必要です。正面のツリーに1つだけ変わった木の実の飾りが紛れていませんか？",
        "ツリー中央にある『金色のクルミ』を取り、左の画面にいる『くるみ割り人形』にセットしてレバーを下ろしましょう。"
      ];
    }
    if (!state.santaOpened) {
      return [
        "『星型の振り子』と『時計の針回し鍵』の両方を、左の画面の壁時計に取り付けましょう。",
        "今は 21:25 ですが、時計の銘板と案内板には『定刻 21:20 ちょうどでサンタ窓が開く』と書かれています。",
        "文字盤の右半分をタップして長針を『21:20（4の位置）』に合わせ、少し手を止めて待ちましょう。"
      ];
    }
    if (!state.musicKeyTaken) {
      return [
        "壁時計の上部に開いたサンタの小窓をタップして、サンタが持っている鍵と下の譜面を確認しましょう。"
      ];
    }
    if (!state.showStarted) {
      return [
        "サンタから取った『ぜんまい鍵』を正面画面の『木製オルゴール点灯台』に差し込みましょう。",
        "サンタの下にあった譜面は4本の横線（上から1〜4段目）の音符の高さ、通電したツリーには上から4段の『黄・赤・緑・青』の星ライトが灯っています。",
        "譜面の音符は左から『1段目→3段目→2段目→4段目→1段目』です。ツリーの段の色に置き換えて『黄 → 緑 → 赤 → 青 → 黄』の順にベルボタンを押しましょう。"
      ];
    }
    return [
      "特別イルミネーションが起動しました！右の画面の『光のアーチ出口』にいるカップルの様子を見に行きましょう。"
    ];
  }

  function openHintModal() {
    const stages = getHintStages();
    let shown = 0;
    state.hintsUsed += 1;
    scheduleSave();

    modalTitle.textContent = "ヒント";
    function renderHintStep() {
      const canMore = shown < stages.length - 1;
      modalBody.innerHTML = `
        <p style="margin:0 0 8px; font-size:0.72rem; color:var(--accent-amber); font-family:var(--font-mono);">HINT ${shown + 1} / ${stages.length}</p>
        <p style="margin:0;">${stages[shown]}</p>
        <div class="modal-actions">
          ${canMore ? '<button id="btn-next-hint" class="minimal-btn" type="button" style="flex:1; padding:9px 12px; min-height:38px; font-size:0.78rem;">さらに詳しく見る</button>' : ""}
          <button id="btn-close-hint" class="minimal-btn primary" type="button" style="padding:9px 16px; min-height:38px; font-size:0.78rem;">閉じる</button>
        </div>
      `;
      const btnNext = document.getElementById("btn-next-hint");
      const btnCls = document.getElementById("btn-close-hint");
      if (btnNext) {
        btnNext.addEventListener("click", () => {
          Sound.tap();
          shown += 1;
          renderHintStep();
        });
      }
      if (btnCls) btnCls.addEventListener("click", closeModal);
    }
    renderHintStep();
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function openMenuModal() {
    modalTitle.textContent = "メニュー";
    modalBody.innerHTML = `
      <p style="margin:0 0 12px; color:var(--text-muted); font-size:0.8rem;">進行状況は自動でセーブされています。</p>
      <div class="modal-actions" style="flex-direction:column;">
        <button id="btn-menu-title" class="minimal-btn" type="button" style="width:100%;">タイトルへ戻る</button>
        <button id="btn-menu-reset" class="minimal-btn" type="button" style="width:100%; color:#fca5a5; border-color:rgba(220,91,82,0.45);">最初からやり直す</button>
        <a href="/" class="minimal-btn" style="width:100%; text-align:center; text-decoration:none; display:inline-block;">ESCAPE HOURS 一覧へ</a>
      </div>
    `;
    document.getElementById("btn-menu-title").addEventListener("click", () => {
      Sound.tap();
      flushSave();
      stopTimer();
      closeModal();
      refreshContinueButton();
      showScreen("title");
    });
    document.getElementById("btn-menu-reset").addEventListener("click", () => {
      Sound.tap();
      clearSave();
      closeModal();
      startGame(false);
    });
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  // ========== タイマー・ゲーム開始 ==========
  function startTimer() {
    stopTimer();
    timerDisplay.textContent = formatTime(state.elapsedSec);
    timerHandle = setInterval(() => {
      if (document.hidden || state.cleared) return;
      state.elapsedSec += 1;
      timerDisplay.textContent = formatTime(state.elapsedSec);
      if (state.elapsedSec % 10 === 0) scheduleSave();
    }, 1000);
  }

  function stopTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function refreshContinueButton() {
    const saved = loadSave();
    btnContinue.classList.toggle("hidden", !saved || saved.cleared);
  }

  function startGame(fromSave) {
    cancelPendingAutoTimers();
    const saved = fromSave ? loadSave() : null;
    state = saved && !saved.cleared ? saved : DEFAULT_STATE();
    if (!fromSave) clearSave();
    forceCloseAllZoom();
    syncSceneImages();
    renderInventory();
    setRoom(state.room, false);
    showScreen("game");
    Sound.start();
    Sound.updateEnvironment({ room: state.room, showStarted: state.showStarted, cleared: false });
    startTimer();
    preloadBackground();
    if (!fromSave) {
      setMessage("午後9時25分。てっぺんの星が消えたままの温室だ。まずは左右を見渡してみよう。");
    } else {
      setMessage("探索を再開した。");
    }
  }

  // ========== イベント登録 ==========
  btnStart.addEventListener("click", () => {
    Sound.tap();
    startGame(false);
  });
  btnContinue.addEventListener("click", () => {
    Sound.tap();
    startGame(true);
  });

  [btnMute, btnTitleMute].forEach((b) => {
    if (!b) return;
    b.addEventListener("click", () => {
      const nowMuted = Sound.toggleMute();
      syncMuteUI();
      if (!nowMuted) Sound.tap();
    });
  });

  btnHint.addEventListener("click", () => {
    Sound.tap();
    openHintModal();
  });
  btnMenu.addEventListener("click", () => {
    Sound.tap();
    openMenuModal();
  });
  modalClose.addEventListener("click", () => {
    Sound.tap();
    closeModal();
  });
  modalBackdrop.addEventListener("click", (ev) => {
    if (ev.target === modalBackdrop) closeModal();
  });

  navLeft.addEventListener("click", () => setRoom(state.room - 1, true));
  navRight.addEventListener("click", () => setRoom(state.room + 1, true));
  stageZoomCloseBar.addEventListener("click", () => {
    Sound.tap();
    closeZoom();
  });

  document.querySelectorAll(".hotspot[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      Sound.tap();
      openZoom(btn.dataset.action);
    });
  });

  document.addEventListener("keydown", (ev) => {
    if (!modalBackdrop.classList.contains("hidden")) {
      if (ev.key === "Escape") closeModal();
      return;
    }
    if (titleScreen.classList.contains("active") || clearScreen.classList.contains("active")) return;
    if (activeZoom) {
      if (ev.key === "Escape" || ev.key === "Backspace") closeZoom();
      return;
    }
    if (ev.key === "ArrowLeft") setRoom(state.room - 1, true);
    if (ev.key === "ArrowRight") setRoom(state.room + 1, true);
  });

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `『PM 9:25 のイルミイベント』を脱出した！（TIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}）\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/2125/";
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.tap();
    startGame(false);
  });

  // ========== 開発モード連携 API ==========
  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    getRoomInfo() {
      if (activeZoom) {
        return {
          index: state.room,
          contextKey: `zoom:${activeZoom}`,
          name: `拡大:${activeZoom}`,
          element: stageZoomContent
        };
      }
      const r = ROOMS[state.room];
      return {
        index: r.index,
        contextKey: `room:${r.index}`,
        name: r.name,
        element: document.getElementById(r.sceneId)
      };
    },
    quickActions: [
      {
        label: "全アイテム付与",
        run() {
          ["golden_walnut", "star_pendulum", "led_candle", "clock_key", "music_key"].forEach((id) => addItem(id));
        }
      },
      {
        label: "主電源ON切替",
        run() {
          state.powerboxUnlocked = true;
          state.mainPowerOn = !state.mainPowerOn;
          syncSceneImages();
          if (activeZoom) openZoom(activeZoom);
        }
      },
      {
        label: "21:20サンタ開",
        run() {
          state.pendulumPlaced = true;
          state.clockKeyPlaced = true;
          state.clockMinute = 20;
          state.santaOpened = true;
          syncSceneImages();
          openZoom("clock");
        }
      },
      {
        label: "特別イルミON",
        run() {
          state.mainPowerOn = true;
          state.showStarted = !state.showStarted;
          syncSceneImages();
          Sound.updateEnvironment({ room: state.room, showStarted: state.showStarted, cleared: false });
          if (activeZoom) openZoom(activeZoom);
        }
      },
      {
        label: "クリア画面",
        run() {
          triggerEscape();
        }
      }
    ],
    onContextChange: null
  };

  // 初期化
  syncMuteUI();
  refreshContinueButton();
  syncSceneImages();
  renderInventory();
  preloadTier1();
})();
