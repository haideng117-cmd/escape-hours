// PM 12:15 の純喫茶（『純喫茶 琥珀』） — 本番実装
// スマホ縦 3:4・manifest.json 厳密座標・インプレース DOM 更新・2ルート並列合流
(() => {
  "use strict";

  const SAVE_KEY = "escape_1215_state_v1";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/1215/";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  // 正解・初期定数（M1-R v2 確定仕様・総当たり耐性 13,024 通り）
  // G1 真鍮レジ 4桁（下げ膳空器 ⇔ 食品サンプル）
  const REG_INITIAL = [1, 4, 7, 3];
  const REG_SOLUTION = [8, 9, 2, 6];
  // G3 ジュークボックス 12曲（昼列☀：🍀→🍒→☕）
  const JUKEBOX_SOLUTION = ["1-2", "1-0", "1-1"];
  // G5 ステンドグラス鍵箱 2×2 円形指針（左上緑葉🌿=5 / 右上琥珀光👑=1 / 左下青波🌙=4 / 右下赤花🔔=3）
  const KEYBOX_INITIAL = [2, 4, 0, 5];
  const KEYBOX_SOLUTION = [5, 1, 4, 3];

  const SCENES = {
    A: { id: "scene-a", code: "01", name: "入口・サンプル" },
    B: { id: "scene-b", code: "02", name: "客席・音楽機" },
    C: { id: "scene-c", code: "03", name: "カウンター" }
  };
  const SCENE_ORDER = ["A", "B", "C"];

  const ITEM_META = {
    stencil: {
      name: "ラテ型枠",
      fullName: "真鍮のラテアート型枠",
      img: "assets/item-stencil.webp?v=3",
      desc: "持ち手用の凹溝と細密な網目がある真鍮の型枠。"
    },
    cocoa: {
      name: "ココア缶",
      fullName: "ココアパウダー缶",
      img: "assets/item-cocoa.webp?v=3",
      desc: "細かいココアパウダーが入った小缶。上から振れそう。"
    },
    cabinetKey: {
      name: "飾り棚の鍵",
      fullName: "飾り棚の真鍮小鍵",
      img: "assets/item-cabinet-key.webp?v=3",
      desc: "小さな真鍮の鍵。カウンターの飾り棚に合いそうだ。"
    },
    cupEmpty: {
      name: "白磁カップ",
      fullName: "白磁の珈琲カップ（空）",
      img: "assets/item-cup-empty.webp?v=3",
      desc: "内底にわずかな溝がある空の白磁カップ。"
    },
    entranceKey: {
      name: "真鍮本鍵",
      fullName: "琥珀チャームの真鍮本鍵",
      img: "assets/item-entrance-key.webp?v=3",
      desc: "琥珀飾りの付いた重厚な鍵。正面扉を開けられそうだ。"
    }
  };

  // assets/layers/manifest.json の厳密 % 座標（拡大図用オーバーレイ）
  const ZOOM_LAYERS = {
    "layer-a-door-open":      { src: "assets/layers/layer-a-door-open.webp?v=3",      rect: { x: 9.146,   y: 24.390, w: 85.366,  h: 165.650 } },
    "layer-a-shelf-empty":    { src: "assets/layers/layer-a-shelf-empty.webp?v=3",    rect: { x: 21.687,  y: 1.205,  w: 62.651,  h: 40.964  } },
    "layer-b-juke-lamp-0":    { src: "assets/layers/layer-b-juke-lamp-0.webp?v=3",    rect: { x: 16.528,  y: 21.562, w: 11.111,  h: 8.333   } },
    "layer-b-juke-lamp-1":    { src: "assets/layers/layer-b-juke-lamp-1.webp?v=3",    rect: { x: 43.472,  y: 21.562, w: 11.111,  h: 8.333   } },
    "layer-b-juke-lamp-2":    { src: "assets/layers/layer-b-juke-lamp-2.webp?v=3",    rect: { x: 72.361,  y: 21.562, w: 11.111,  h: 8.333   } },
    "layer-b-juke-zoom-open": { src: "assets/layers/layer-b-juke-zoom-open.webp?v=3", rect: { x: 35.000,  y: 83.125, w: 30.972,  h: 13.646  } },
    "layer-c-register-open":  { src: "assets/layers/layer-c-register-open.webp?v=3",  rect: { x: -3.492,  y: -0.952, w: 103.810, h: 106.190 } },
    "layer-c-cupboard-open":  { src: "assets/layers/layer-c-cupboard-open.webp?v=3",  rect: { x: -12.151, y: 29.677, w: 121.290, h: 50.806  } },
    "layer-c-keybox-open":    { src: "assets/layers/layer-c-keybox-open.webp?v=3",    rect: { x: 18.000,  y: 67.875, w: 84.000,  h: 29.000  } }
  };

  // assets/layers/manifest.json の厳密座標（zoom-jukebox 12ボタン：375×667 でも 44.72px・gap 8.94px 保証）
  const JUKEBOX_COL_NAMES = ["朝", "昼", "夜"];
  const JUKEBOX_ROW_NAMES = ["チェリー", "カップ", "クローバー", "ベル"];
  const JUKEBOX_COLS_X = [8.056, 37.778, 67.292];
  const JUKEBOX_ROWS_Y = [36.875, 48.125, 59.375, 70.625];
  const JUKEBOX_BTN_W = 24.444;
  const JUKEBOX_BTN_H = 9.375;

  // assets/layers/manifest.json の厳密座標（zoom-register 4窓：正方形セル中央揃え＋窓全体タップで+1）
  const ZOOM_REGISTER_WINDOWS = [
    { cx: 32.540, cy: 18.036 },
    { cx: 50.635, cy: 18.036 },
    { cx: 68.571, cy: 18.036 },
    { cx: 86.667, cy: 18.036 }
  ];

  // assets/layers/manifest.json の厳密座標（zoom-keybox 4メーター軸ピン：真鍮4形ベゼル）
  const ZOOM_KEYBOX_METERS = [
    { idx: 0, label: "左上・アーチ枠の針を回す", devLabel: "アーチ枠針", cx: 25.738, cy: 23.826 },
    { idx: 1, label: "右上・ひし形枠の針を回す", devLabel: "ひし形枠針", cx: 60.847, cy: 23.778 },
    { idx: 2, label: "左下・丸枠の針を回す", devLabel: "丸枠針", cx: 25.928, cy: 51.723 },
    { idx: 3, label: "右下・四角枠の針を回す", devLabel: "四角枠針", cx: 60.927, cy: 51.753 }
  ];

  const LATTE_SRCS = [
    "assets/zoom-latte-plain.webp?v=3",
    "assets/zoom-latte-stencil.webp?v=3",
    "assets/zoom-latte-done.webp?v=3"
  ];

  const SIPHON_SRCS = {
    empty:  "assets/zoom-siphon.webp?v=3",
    filled: "assets/zoom-siphon-filled.webp?v=3"
  };

  const ZOOM_CONFIGS = {
    door: {
      base: "assets/zoom-door.webp?v=3",
      layers: ["layer-a-door-open"],
      warm: ["assets/zoom-door.webp?v=3", "assets/layers/layer-a-door-open.webp?v=3"]
    },
    showcase: {
      base: "assets/zoom-showcase.webp?v=3",
      layers: [],
      warm: ["assets/zoom-showcase.webp?v=3"]
    },
    shelf: {
      base: "assets/zoom-shelf.webp?v=3",
      layers: ["layer-a-shelf-empty"],
      warm: ["assets/zoom-shelf.webp?v=3", "assets/layers/layer-a-shelf-empty.webp?v=3"]
    },
    tray: {
      base: "assets/zoom-tray.webp?v=3",
      layers: [],
      warm: ["assets/zoom-tray.webp?v=3"]
    },
    latte: {
      base: LATTE_SRCS[0],
      layers: [],
      warm: LATTE_SRCS.slice()
    },
    jukebox: {
      base: "assets/zoom-jukebox.webp?v=3",
      layers: [
        "layer-b-juke-lamp-0",
        "layer-b-juke-lamp-1",
        "layer-b-juke-lamp-2",
        "layer-b-juke-zoom-open"
      ],
      warm: [
        "assets/zoom-jukebox.webp?v=3",
        "assets/layers/layer-b-juke-lamp-0.webp?v=3",
        "assets/layers/layer-b-juke-lamp-1.webp?v=3",
        "assets/layers/layer-b-juke-lamp-2.webp?v=3",
        "assets/layers/layer-b-juke-zoom-open.webp?v=3",
        "assets/layers/layer-b-jukebox-open.webp?v=3"
      ]
    },
    register: {
      base: "assets/zoom-register.webp?v=3",
      layers: ["layer-c-register-open"],
      warm: [
        "assets/zoom-register.webp?v=3",
        "assets/layers/layer-c-register-open.webp?v=3",
        "assets/layers/dial-digits.webp?v=3"
      ]
    },
    cupboard: {
      base: "assets/zoom-cupboard.webp?v=3",
      layers: ["layer-c-cupboard-open"],
      warm: ["assets/zoom-cupboard.webp?v=3", "assets/layers/layer-c-cupboard-open.webp?v=3"]
    },
    siphon: {
      base: SIPHON_SRCS.empty,
      layers: [],
      warm: [SIPHON_SRCS.empty, SIPHON_SRCS.filled, "assets/layers/layer-c-siphon-cup.webp?v=3"]
    },
    keybox: {
      base: "assets/zoom-keybox.webp?v=3",
      layers: ["layer-c-keybox-open"],
      warm: [
        "assets/zoom-keybox.webp?v=3",
        "assets/layers/layer-c-keybox-open.webp?v=3",
        "assets/layers/needle-brass.webp?v=3"
      ]
    }
  };

  function defaultState() {
    return {
      scene: "A",
      elapsedSec: 0,
      hintsUsed: 0,
      cleared: false,
      items: [null, null, null, null],
      selectedSlot: -1,
      // G1 下げ膳 ⇔ 食品サンプル → 真鍮レジ
      regDigits: REG_INITIAL.slice(),
      registerUnlocked: false,
      pendingRegister: false,
      // G2 ラテアート型枠 ＋ ココア缶 → フォームラテ
      stencilTaken: false,
      cocoaTaken: false,
      latteStage: 0, // 0:plain, 1:stencil, 2:done
      // G3 ジュークボックス
      jukeboxInput: [],
      cupObtained: false,
      pendingJukebox: false,
      // G4 カップ飾り棚 ＆ サイフォン珈琲
      cupboardUnlocked: false,
      siphonPoured: false,
      // G5 ステンドグラス鍵箱 → 正面扉
      keyboxNeedles: KEYBOX_INITIAL.slice(),
      keyboxUnlocked: false,
      pendingKeybox: false,
      doorUnlocked: false
    };
  }

  let state = defaultState();
  let activeZoom = null;
  let zoomRefs = null; // 拡大画面ライブ DOM 参照（連続操作インプレース更新）
  let needleAngles = KEYBOX_INITIAL.map((v) => v * 60);
  let jukeboxResetting = false;

  let timerHandle = null;
  let saveTimer = null;
  let toastTimer = null;
  let flashTimer = null;
  let shakeTimer = null;
  let clearTimer = null;
  let jukeboxTimer = null;
  let bgPreloadStarted = false;

  const $ = (id) => document.getElementById(id);
  const titleScreen = $("title-screen");
  const gameScreen = $("game-screen");
  const clearScreen = $("clear-screen");
  const btnStart = $("btn-start");
  const btnContinue = $("btn-continue");
  const btnTitleMute = $("btn-title-mute");
  const btnMute = $("btn-mute");
  const btnHint = $("btn-hint");
  const btnMenu = $("btn-menu");
  const btnShare = $("btn-share");
  const btnReplay = $("btn-replay");
  const shareFeedback = $("share-feedback");

  const roomIndexEl = $("room-index");
  const roomLabel = $("room-label");
  const timerDisplay = $("timer-display");
  const messageBox = document.querySelector(".message-box");
  const messageText = $("message-text");
  const invSlotsEl = $("inventory-slots");
  const stageWrapper = $("stage-wrapper");
  const stageNav = $("stage-nav");
  const navLeft = $("nav-left");
  const navRight = $("nav-right");
  const roomDots = Array.from(document.querySelectorAll("#room-dots .dot"));
  const zoomBackWrap = $("zoom-back-wrap");
  const stageZoomCloseBar = $("stage-zoom-close-bar");
  const stageZoomCloseTop = $("stage-zoom-close-top");

  const stageZoom = $("stage-zoom");
  const stageZoomContent = $("stage-zoom-content");
  const zoomTopToast = $("zoom-top-toast");
  const zoomFlash = $("zoom-flash");

  const modalBackdrop = $("modal-backdrop");
  const modalTitle = $("modal-title");
  const modalBody = $("modal-body");
  const modalClose = $("modal-close");

  const clearTimeEl = $("clear-time");
  const clearHintsEl = $("clear-hints");

  // 引き図常駐 DOM 参照
  const wideLayers = {
    aDoorOpen:     $("wide-layer-a-door-open"),
    aShelfEmpty:   $("wide-layer-a-shelf-empty"),
    bJukeboxOpen:  $("wide-layer-b-jukebox-open"),
    cCupboardOpen: $("wide-layer-c-cupboard-open"),
    cKeyboxOpen:   $("wide-layer-c-keybox-open"),
    cRegisterOpen: $("wide-layer-c-register-open"),
    cSiphonCup:    $("wide-layer-c-siphon-cup"),
    cCocoa:        $("wide-layer-c-cocoa")
  };
  const hsCCocoa = $("hs-c-cocoa");
  const wideRegEls = [0, 1, 2, 3].map((i) => $(`wide-reg-${i}`));
  const wideNeedleEls = [0, 1, 2, 3].map((i) => $(`wide-needle-${i}`));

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
      "assets/scene-a.webp?v=3",
      "assets/scene-b.webp?v=3",
      "assets/scene-c.webp?v=3",
      "assets/layers/layer-c-cocoa.webp?v=3",
      "assets/layers/dial-digits.webp?v=3",
      "assets/layers/needle-brass.webp?v=3"
    ]);
  }

  function preloadBackground() {
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    const queue = [
      "assets/zoom-door.webp?v=3",
      "assets/zoom-showcase.webp?v=3",
      "assets/zoom-shelf.webp?v=3",
      "assets/zoom-tray.webp?v=3",
      "assets/zoom-latte-plain.webp?v=3",
      "assets/zoom-latte-stencil.webp?v=3",
      "assets/zoom-latte-done.webp?v=3",
      "assets/zoom-jukebox.webp?v=3",
      "assets/zoom-register.webp?v=3",
      "assets/zoom-cupboard.webp?v=3",
      "assets/zoom-siphon.webp?v=3",
      "assets/zoom-siphon-filled.webp?v=3",
      "assets/zoom-keybox.webp?v=3",
      "assets/layers/layer-a-door-open.webp?v=3",
      "assets/layers/layer-a-shelf-empty.webp?v=3",
      "assets/layers/layer-b-jukebox-open.webp?v=3",
      "assets/layers/layer-b-juke-lamp-0.webp?v=3",
      "assets/layers/layer-b-juke-lamp-1.webp?v=3",
      "assets/layers/layer-b-juke-lamp-2.webp?v=3",
      "assets/layers/layer-b-juke-zoom-open.webp?v=3",
      "assets/layers/layer-c-register-open.webp?v=3",
      "assets/layers/layer-c-cupboard-open.webp?v=3",
      "assets/layers/layer-c-siphon-cup.webp?v=3",
      "assets/layers/layer-c-keybox-open.webp?v=3",
      "assets/item-stencil.webp?v=3",
      "assets/item-cocoa.webp?v=3",
      "assets/item-cabinet-key.webp?v=3",
      "assets/item-cup-empty.webp?v=3",
      "assets/item-entrance-key.webp?v=3"
    ];
    let idx = 0;
    function step() {
      if (idx >= queue.length) return;
      warmImages(queue.slice(idx, idx + 3));
      idx += 3;
      setTimeout(step, 160);
    }
    setTimeout(step, 260);
  }

  // ========== セーブ（220ms デバウンス） ==========
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      const merged = Object.assign(defaultState(), parsed);
      if (!Array.isArray(merged.items) || merged.items.length !== 4) merged.items = [null, null, null, null];
      if (!Array.isArray(merged.regDigits) || merged.regDigits.length !== 4) merged.regDigits = REG_INITIAL.slice();
      if (!Array.isArray(merged.keyboxNeedles) || merged.keyboxNeedles.length !== 4) merged.keyboxNeedles = KEYBOX_INITIAL.slice();
      if (!Array.isArray(merged.jukeboxInput)) merged.jukeboxInput = [];
      merged.jukeboxInput = merged.jukeboxInput.slice(0, 3);
      if (!SCENES[merged.scene]) merged.scene = "A";
      merged.latteStage = Math.max(0, Math.min(2, Number(merged.latteStage) || 0));
      return merged;
    } catch (_) {
      return null;
    }
  }

  function flushSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 220);
  }

  function clearSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
  }

  // ========== 共通 UI ヘルパ ==========
  function formatTime(sec) {
    const safe = Math.max(0, Math.floor(sec || 0));
    const m = String(Math.floor(safe / 60)).padStart(2, "0");
    const s = String(safe % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function syncMuteUI() {
    const isMuted = Sound.isMuted();
    const label = isMuted ? "消音" : "音 ON";
    [btnMute, btnTitleMute].forEach((b) => {
      if (!b) return;
      b.textContent = label;
      b.classList.toggle("is-muted", isMuted);
    });
  }

  function showScreen(which) {
    titleScreen.classList.toggle("active", which === "title");
    clearScreen.classList.toggle("active", which === "clear");
    gameScreen.setAttribute("aria-hidden", which === "game" ? "false" : "true");
    notifyDev();
  }

  function setMessage(text, pulse = true) {
    messageText.textContent = text;
    if (pulse && messageBox) {
      messageBox.classList.remove("is-pulse");
      void messageBox.offsetWidth;
      messageBox.classList.add("is-pulse");
    }
  }

  function showToast(msg, tone = "info", ms = 1800) {
    setMessage(msg, true);
    if (!activeZoom) return;
    zoomTopToast.textContent = msg;
    zoomTopToast.classList.remove("hidden", "is-error", "is-success");
    if (tone === "error") zoomTopToast.classList.add("is-error");
    if (tone === "success") zoomTopToast.classList.add("is-success");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      zoomTopToast.classList.add("hidden");
      toastTimer = null;
    }, ms);
  }

  function triggerErrorFeedback(msg) {
    Sound.error();
    showToast(msg, "error", 1800);
    if (activeZoom) {
      zoomFlash.classList.remove("hidden");
      if (flashTimer) clearTimeout(flashTimer);
      flashTimer = setTimeout(() => {
        zoomFlash.classList.add("hidden");
        flashTimer = null;
      }, 170);

      stageZoom.classList.remove("is-shake");
      void stageZoom.offsetWidth;
      stageZoom.classList.add("is-shake");
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => {
        stageZoom.classList.remove("is-shake");
        shakeTimer = null;
      }, 290);
    }
  }

  function notifyDev() {
    if (window.__GAME_DEV__ && typeof window.__GAME_DEV__.onContextChange === "function") {
      requestAnimationFrame(() => window.__GAME_DEV__.onContextChange());
    }
  }

  function rectStyle(r) {
    return `left:${r.x}%; top:${r.y}%; width:${r.w}%; height:${r.h}%;`;
  }

  // ========== インベントリ（4枠・満杯時 Softlock 完全防止） ==========
  function getSelectedItem() {
    if (state.selectedSlot < 0 || state.selectedSlot > 3) return null;
    return state.items[state.selectedSlot] || null;
  }

  function hasEmptySlot() {
    return state.items.indexOf(null) !== -1;
  }

  function addItem(itemId) {
    const idx = state.items.indexOf(null);
    if (idx === -1) {
      triggerErrorFeedback("これ以上は持てない");
      return false;
    }
    state.items[idx] = itemId;
    state.selectedSlot = idx;
    renderInventory();
    return true;
  }

  function consumeSelected() {
    const slot = state.selectedSlot;
    if (slot >= 0 && slot < 4) {
      state.items[slot] = null;
      state.selectedSlot = -1;
      renderInventory();
    }
    return slot;
  }

  function renderInventory() {
    invSlotsEl.innerHTML = "";
    for (let i = 0; i < 4; i += 1) {
      const id = state.items[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.slot = String(i);
      if (!id || !ITEM_META[id]) {
        btn.className = "inv-slot empty";
        btn.disabled = true;
        btn.setAttribute("aria-label", `空き枠${i + 1}`);
      } else {
        const meta = ITEM_META[id];
        btn.className = state.selectedSlot === i ? "inv-slot selected" : "inv-slot";
        btn.setAttribute("aria-label", meta.name);
        const im = document.createElement("img");
        im.src = meta.img;
        im.alt = meta.name;
        im.draggable = false;
        const lbl = document.createElement("span");
        lbl.className = "inv-slot-label";
        lbl.textContent = meta.name;
        btn.appendChild(im);
        btn.appendChild(lbl);
      }
      invSlotsEl.appendChild(btn);
    }
  }

  // ========== ウィジェット インプレース更新（引き図＆拡大図完全連動） ==========
  function digitBgPos(val) {
    const v = ((val % 10) + 10) % 10;
    const col = v % 2;
    const row = Math.floor(v / 2);
    return `${col * 100}% ${row * 25}%`;
  }

  function resetNeedleAnglesFromState() {
    for (let i = 0; i < 4; i += 1) {
      needleAngles[i] = state.keyboxNeedles[i] * 60;
    }
  }

  function syncRegisterDigitInPlace(idx) {
    const pos = digitBgPos(state.regDigits[idx]);
    if (wideRegEls[idx]) wideRegEls[idx].style.backgroundPosition = pos;
    if (activeZoom === "register" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.backgroundPosition = pos;
    }
  }

  function syncKeyboxNeedleInPlace(idx) {
    const tf = `rotate(${needleAngles[idx]}deg)`;
    if (wideNeedleEls[idx]) wideNeedleEls[idx].style.transform = tf;
    if (activeZoom === "keybox" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.transform = tf;
    }
  }

  // ========== 引き図の直交レイヤー同期（インプレース） ==========
  function syncWideScenes() {
    wideLayers.aDoorOpen.classList.toggle("hidden", !state.doorUnlocked);
    wideLayers.aShelfEmpty.classList.toggle("hidden", !state.stencilTaken);

    wideLayers.bJukeboxOpen.classList.toggle("hidden", !state.cupObtained);

    wideLayers.cCupboardOpen.classList.toggle("hidden", !state.cupboardUnlocked);
    wideLayers.cKeyboxOpen.classList.toggle("hidden", !state.keyboxUnlocked);
    wideLayers.cRegisterOpen.classList.toggle("hidden", !state.registerUnlocked);
    wideLayers.cSiphonCup.classList.toggle("hidden", !state.siphonPoured);
    wideLayers.cCocoa.classList.toggle("hidden", state.cocoaTaken);
    if (hsCCocoa) hsCCocoa.classList.toggle("hidden", state.cocoaTaken);

    for (let i = 0; i < 4; i += 1) {
      syncRegisterDigitInPlace(i);
      syncKeyboxNeedleInPlace(i);
    }
  }

  function isLayerVisible(layerId) {
    switch (layerId) {
      case "layer-a-door-open":      return state.doorUnlocked;
      case "layer-a-shelf-empty":    return state.stencilTaken;
      case "layer-b-juke-lamp-0":    return state.cupObtained || state.pendingJukebox || state.jukeboxInput.length >= 1;
      case "layer-b-juke-lamp-1":    return state.cupObtained || state.pendingJukebox || state.jukeboxInput.length >= 2;
      case "layer-b-juke-lamp-2":    return state.cupObtained || state.pendingJukebox || state.jukeboxInput.length >= 3;
      case "layer-b-juke-zoom-open": return state.cupObtained;
      case "layer-c-register-open":  return state.registerUnlocked;
      case "layer-c-cupboard-open":  return state.cupboardUnlocked;
      case "layer-c-keybox-open":    return state.keyboxUnlocked;
      default: return false;
    }
  }

  // ========== 場面切替 ==========
  function setScene(sceneKey, withSound = false) {
    if (!SCENES[sceneKey]) return;
    state.scene = sceneKey;
    Object.keys(SCENES).forEach((k) => {
      const el = $(SCENES[k].id);
      if (el) el.classList.toggle("active", k === sceneKey);
    });
    if (roomIndexEl) roomIndexEl.textContent = SCENES[sceneKey].code;
    roomLabel.textContent = SCENES[sceneKey].name;
    roomDots.forEach((d) => d.classList.toggle("active", d.dataset.scene === sceneKey));
    if (withSound) Sound.move();
    Sound.updateEnvironment({ scene: sceneKey, cleared: state.cleared });
    scheduleSave();
    notifyDev();
  }

  // ========== 拡大ビュー：初回マウント＋インプレース状態同期 ==========
  function createHitButton(opts) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = opts.guided ? "zoom-hit guided" : "zoom-hit";
    btn.style.cssText = opts.style;
    btn.setAttribute("aria-label", opts.label);
    btn.dataset.action = opts.action;
    if (opts.idx !== undefined) btn.dataset.idx = String(opts.idx);
    if (opts.key !== undefined) btn.dataset.key = opts.key;
    if (opts.devId) btn.dataset.devId = opts.devId;
    if (opts.devLabel) btn.dataset.devLabel = opts.devLabel;
    return btn;
  }

  function mountZoom(zoomId) {
    const cfg = ZOOM_CONFIGS[zoomId];
    if (!cfg) return;
    warmImages(cfg.warm);

    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    if (zoomId === "latte") {
      baseImg.src = LATTE_SRCS[state.latteStage] || LATTE_SRCS[0];
    } else if (zoomId === "siphon") {
      baseImg.src = state.siphonPoured ? SIPHON_SRCS.filled : SIPHON_SRCS.empty;
    } else {
      baseImg.src = cfg.base;
    }
    baseImg.alt = "";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const layersMap = {};
    cfg.layers.forEach((lid) => {
      const def = ZOOM_LAYERS[lid];
      const im = document.createElement("img");
      im.className = "layer-img";
      im.src = def.src;
      im.style.cssText = rectStyle(def.rect);
      im.alt = "";
      im.draggable = false;
      box.appendChild(im);
      layersMap[lid] = im;
    });

    const widgets = [];
    const hits = {};

    if (zoomId === "door") {
      const b = createHitButton({
        action: "use-door",
        style: "left:14%; top:24%; width:76%; height:75%;",
        label: "エントランス扉の真鍮錠を操作する",
        devId: "ZD1",
        devLabel: "正面扉錠"
      });
      box.appendChild(b);
      hits.door = b;
    } else if (zoomId === "shelf") {
      const b = createHitButton({
        action: "take-stencil",
        style: "left:34%; top:14%; width:28%; height:20%;",
        label: "真鍮のラテアート型枠を取る",
        devId: "ZS1",
        devLabel: "ラテ型枠"
      });
      box.appendChild(b);
      hits.takeStencil = b;
    } else if (zoomId === "latte") {
      const b = createHitButton({
        action: "latte-interact",
        style: "left:22%; top:32%; width:60%; height:38%;",
        label: "白いフォームラテを調べる",
        devId: "ZL1",
        devLabel: "フォームラテ"
      });
      box.appendChild(b);
      hits.latte = b;
    } else if (zoomId === "jukebox") {
      hits.buttons = [];
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          const key = `${col}-${row}`;
          const b = createHitButton({
            action: "jukebox-btn",
            key,
            style: `left:${JUKEBOX_COLS_X[col]}%; top:${JUKEBOX_ROWS_Y[row]}%; width:${JUKEBOX_BTN_W}%; height:${JUKEBOX_BTN_H}%;`,
            label: `${JUKEBOX_COL_NAMES[col]}・${JUKEBOX_ROW_NAMES[row]}の選曲ボタン`,
            devId: `JB${col}${row}`,
            devLabel: `${JUKEBOX_COL_NAMES[col]}${JUKEBOX_ROW_NAMES[row]}`
          });
          box.appendChild(b);
          hits.buttons.push(b);
        }
      }
      const bClaim = createHitButton({
        action: "jukebox-claim",
        guided: true,
        style: "left:32.5%; top:81.25%; width:36%; height:17.4%;",
        label: "取り出し口から珈琲カップを受け取る",
        devId: "JBC",
        devLabel: "カップ取出"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "register") {
      hits.dials = [];
      ZOOM_REGISTER_WINDOWS.forEach((w, i) => {
        // 180×180 正方形セルを窓中央に配置して文字歪みゼロ
        const dEl = document.createElement("div");
        dEl.className = "widget-digit";
        dEl.style.cssText = `left:${(w.cx - 3.254).toFixed(3)}%; top:15.595%; width:6.508%; height:4.881%;`;
        dEl.style.backgroundPosition = digitBgPos(state.regDigits[i]);
        dEl.setAttribute("aria-hidden", "true");
        box.appendChild(dEl);
        widgets.push(dEl);

        // 窓全体タップで +1 循環（375×667 でも 53.5×50.7px >= 44×44px・gap >= 9.6px）
        const b = createHitButton({
          action: "reg-digit",
          idx: i,
          guided: true,
          style: `left:${(w.cx - 7.6).toFixed(3)}%; top:13.4%; width:15.2%; height:10.8%;`,
          label: `レジ${i + 1}桁目の数字を進める`,
          devId: `ZR${i + 1}`,
          devLabel: `レジ窓${i + 1}`
        });
        box.appendChild(b);
        hits.dials.push(b);
      });
      const bClaim = createHitButton({
        action: "reg-claim",
        guided: true,
        style: "left:14%; top:75%; width:72%; height:18%;",
        label: "ドロワーから真鍮小鍵を受け取る",
        devId: "ZRC",
        devLabel: "ドロワー取出"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "cupboard") {
      const b = createHitButton({
        action: "open-cupboard",
        style: "left:8%; top:30%; width:84%; height:50%;",
        label: "カップ飾り棚の扉を開ける",
        devId: "ZCB1",
        devLabel: "飾り棚扉"
      });
      box.appendChild(b);
      hits.cupboard = b;
    } else if (zoomId === "siphon") {
      const b = createHitButton({
        action: "pour-siphon",
        style: "left:8%; top:58%; width:84%; height:38%;",
        label: "サイフォン手前のトレイにカップを置く",
        devId: "ZSP1",
        devLabel: "サイフォントレイ"
      });
      box.appendChild(b);
      hits.siphon = b;
    } else if (zoomId === "keybox") {
      hits.meters = [];
      ZOOM_KEYBOX_METERS.forEach((m, i) => {
        // 針サイズ：文字盤直径の 88%（17.30% × 12.98%）、pivot は中心 50% 50%
        const nEl = document.createElement("img");
        nEl.className = "widget-needle";
        nEl.src = "assets/layers/needle-brass.webp?v=3";
        nEl.style.cssText = `left:${(m.cx - 8.65).toFixed(3)}%; top:${(m.cy - 6.49).toFixed(3)}%; width:17.300%; height:12.980%;`;
        nEl.style.transform = `rotate(${needleAngles[i]}deg)`;
        nEl.alt = "";
        nEl.draggable = false;
        box.appendChild(nEl);
        widgets.push(nEl);

        const b = createHitButton({
          action: "keybox-needle",
          idx: i,
          guided: true,
          style: `left:${(m.cx - 15.5).toFixed(3)}%; top:${(m.cy - 11.6).toFixed(3)}%; width:31.0%; height:23.2%;`,
          label: m.label,
          devId: `ZK${i + 1}`,
          devLabel: m.devLabel
        });
        box.appendChild(b);
        hits.meters.push(b);
      });
      const bClaim = createHitButton({
        action: "keybox-claim",
        guided: true,
        style: "left:20%; top:69%; width:48%; height:24%;",
        label: "鍵箱から真鍮本鍵を受け取る",
        devId: "ZKC",
        devLabel: "鍵箱取出"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    }

    stageZoomContent.appendChild(box);
    zoomRefs = { zoomId, baseImg, layers: layersMap, widgets, hits };
    syncZoomState();
  }

  function syncZoomState() {
    if (!activeZoom || !zoomRefs) return;

    // ベース画像インプレース切替（ラテ段階 / サイフォン注出）
    if (activeZoom === "latte" && zoomRefs.baseImg) {
      const targetSrc = LATTE_SRCS[state.latteStage] || LATTE_SRCS[0];
      if (!zoomRefs.baseImg.getAttribute("src") || zoomRefs.baseImg.getAttribute("src") !== targetSrc) {
        zoomRefs.baseImg.src = targetSrc;
      }
    } else if (activeZoom === "siphon" && zoomRefs.baseImg) {
      const targetSrc = state.siphonPoured ? SIPHON_SRCS.filled : SIPHON_SRCS.empty;
      if (zoomRefs.baseImg.getAttribute("src") !== targetSrc) {
        zoomRefs.baseImg.src = targetSrc;
      }
    }

    Object.keys(zoomRefs.layers).forEach((lid) => {
      zoomRefs.layers[lid].classList.toggle("hidden", !isLayerVisible(lid));
    });

    const h = zoomRefs.hits;
    if (activeZoom === "door" && h.door) {
      h.door.classList.toggle("hidden", state.doorUnlocked);
    } else if (activeZoom === "shelf" && h.takeStencil) {
      h.takeStencil.classList.toggle("hidden", state.stencilTaken);
    } else if (activeZoom === "latte" && h.latte) {
      h.latte.classList.toggle("hidden", state.latteStage >= 2);
    } else if (activeZoom === "jukebox") {
      if (h.buttons) h.buttons.forEach((b) => b.classList.toggle("hidden", state.cupObtained));
      if (h.claim) h.claim.classList.toggle("hidden", !(state.pendingJukebox && !state.cupObtained));
    } else if (activeZoom === "register") {
      if (h.dials) h.dials.forEach((b) => b.classList.toggle("hidden", state.registerUnlocked));
      if (h.claim) h.claim.classList.toggle("hidden", !(state.pendingRegister && !state.registerUnlocked));
      for (let i = 0; i < 4; i += 1) syncRegisterDigitInPlace(i);
    } else if (activeZoom === "cupboard" && h.cupboard) {
      h.cupboard.classList.toggle("hidden", state.cupboardUnlocked);
    } else if (activeZoom === "siphon" && h.siphon) {
      h.siphon.classList.toggle("hidden", state.siphonPoured);
    } else if (activeZoom === "keybox") {
      if (h.meters) h.meters.forEach((b) => b.classList.toggle("hidden", state.keyboxUnlocked));
      if (h.claim) h.claim.classList.toggle("hidden", !(state.pendingKeybox && !state.keyboxUnlocked));
      for (let i = 0; i < 4; i += 1) syncKeyboxNeedleInPlace(i);
    }
  }

  function openZoom(zoomId) {
    if (!ZOOM_CONFIGS[zoomId]) return;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    zoomTopToast.classList.add("hidden");
    activeZoom = zoomId;
    mountZoom(zoomId);
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    stageNav.classList.add("is-zoom");

    if (zoomId === "door" && !state.doorUnlocked) {
      setMessage("扉の上に四色のステンドグラスが輝く。", false);
    } else if (zoomId === "showcase") {
      setMessage("食品サンプルと番号札が並ぶ。", false);
    } else if (zoomId === "tray") {
      setMessage("下げ膳に四つの空器が並ぶ。", false);
    } else if (zoomId === "cupboard" && state.cupboardUnlocked) {
      setMessage("三色のカップと窯印の受け皿が並ぶ。", false);
    } else if (zoomId === "latte" && state.latteStage === 2) {
      setMessage("泡の上に音符付き矢印が浮かぶ。", false);
    } else if (zoomId === "siphon" && !state.siphonPoured) {
      setMessage("手前に琥珀色の受け皿が置かれている。", false);
    } else if (zoomId === "siphon" && state.siphonPoured) {
      setMessage("琥珀皿の珈琲に王冠が浮かんでいる。", false);
    } else if (zoomId === "keybox" && !state.keyboxUnlocked) {
      setMessage("四つの異なる形の真鍮枠が並んでいる。", false);
    }
    notifyDev();
  }

  function closeZoom(withSound = false) {
    if (!activeZoom) return;
    if (withSound) Sound.tap();
    activeZoom = null;
    zoomRefs = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    zoomTopToast.classList.add("hidden");
    stageNav.classList.remove("is-zoom");
    notifyDev();
  }

  // ========== 自動入手解錠ヘルパ（4枠満杯時保留→空き次第即取得） ==========
  function tryUnlockRegister() {
    if (state.registerUnlocked) return true;
    if (!hasEmptySlot()) {
      state.pendingRegister = true;
      syncZoomState();
      triggerErrorFeedback("これ以上は持てない");
      scheduleSave();
      return false;
    }
    state.registerUnlocked = true;
    state.pendingRegister = false;
    addItem("cabinetKey");
    Sound.drawerOpen();
    setTimeout(() => Sound.unlock(), 90);
    setTimeout(() => Sound.metalClink(), 180);
    syncWideScenes();
    syncZoomState();
    showToast("飾り棚の真鍮小鍵を入手！", "success");
    scheduleSave();
    return true;
  }

  function tryUnlockJukebox() {
    if (state.cupObtained) return true;
    if (!hasEmptySlot()) {
      state.pendingJukebox = true;
      syncZoomState();
      triggerErrorFeedback("これ以上は持てない");
      scheduleSave();
      return false;
    }
    state.cupObtained = true;
    state.pendingJukebox = false;
    state.jukeboxInput = [];
    addItem("cupEmpty");
    Sound.unlock();
    setTimeout(() => Sound.boxOpen(), 120);
    syncWideScenes();
    syncZoomState();
    showToast("白磁の珈琲カップを入手！", "success");
    scheduleSave();
    return true;
  }

  function tryUnlockKeybox() {
    if (state.keyboxUnlocked) return true;
    if (!hasEmptySlot()) {
      state.pendingKeybox = true;
      syncZoomState();
      triggerErrorFeedback("これ以上は持てない");
      scheduleSave();
      return false;
    }
    state.keyboxUnlocked = true;
    state.pendingKeybox = false;
    addItem("entranceKey");
    Sound.unlock();
    setTimeout(() => Sound.boxOpen(), 120);
    syncWideScenes();
    syncZoomState();
    showToast("琥珀の真鍮本鍵を入手！", "success");
    scheduleSave();
    return true;
  }

  function unlockEntranceDoor() {
    if (state.doorUnlocked) return;
    consumeSelected();
    state.doorUnlocked = true;
    Sound.doorOpen();
    setTimeout(() => Sound.metalClink(), 120);
    syncWideScenes();
    syncZoomState();
    showToast("鍵が開きドアベルが鳴った！", "success", 2000);
    scheduleSave();
    if (clearTimer) clearTimeout(clearTimer);
    clearTimer = setTimeout(() => {
      clearTimer = null;
      triggerClear();
    }, 650);
  }

  // ========== ギミック操作ハンドラ（すべてインプレース更新） ==========
  function handleDirectAction(action) {
    if (action === "take-cocoa") {
      if (state.cocoaTaken) return;
      if (!addItem("cocoa")) return;
      state.cocoaTaken = true;
      Sound.pickup();
      syncWideScenes();
      setMessage("ココアパウダー缶を手に入れた。", true);
      scheduleSave();
    }
  }

  function handleZoomAction(btn) {
    const action = btn.dataset.action;
    const sel = getSelectedItem();

    switch (action) {
      case "take-stencil": {
        if (state.stencilTaken) return;
        if (!addItem("stencil")) return;
        state.stencilTaken = true;
        Sound.pickup();
        syncWideScenes();
        syncZoomState();
        showToast("ラテアート型枠を手に入れた", "success");
        scheduleSave();
        return;
      }

      case "latte-interact": {
        if (state.latteStage >= 2) return;
        if (state.latteStage === 0) {
          if (sel === "stencil") {
            consumeSelected();
            state.latteStage = 1;
            Sound.metalClink();
            syncZoomState();
            showToast("型枠が持ち手に嵌まった", "success");
            scheduleSave();
            return;
          }
          if (sel === "cocoa") {
            triggerErrorFeedback("先に型枠が必要そうだ");
            return;
          }
          Sound.tap();
          showToast("白い泡のラテが湯気を立てる", "info");
          return;
        }
        if (state.latteStage === 1) {
          if (sel === "cocoa") {
            consumeSelected();
            state.latteStage = 2;
            Sound.paper();
            syncZoomState();
            showToast("ココアの矢印が浮かんだ！", "success");
            scheduleSave();
            return;
          }
          Sound.tap();
          showToast("細かい網目の上から何か振れそう", "info");
          return;
        }
        return;
      }

      case "jukebox-claim": {
        if (state.pendingJukebox && !state.cupObtained) {
          tryUnlockJukebox();
        }
        return;
      }

      case "jukebox-btn": {
        if (state.cupObtained || jukeboxResetting) return;
        if (state.pendingJukebox) {
          tryUnlockJukebox();
          return;
        }
        const key = btn.dataset.key;
        if (!key) return;
        state.jukeboxInput.push(key);
        Sound.switchClick();
        syncZoomState();

        // 3押下時点で一括判定（途中漏洩ゼロ・耐性 1,728 通り維持）
        if (state.jukeboxInput.length < 3) {
          scheduleSave();
          return;
        }

        const matched = state.jukeboxInput.every((k, i) => k === JUKEBOX_SOLUTION[i]);
        if (matched) {
          tryUnlockJukebox();
          return;
        }

        jukeboxResetting = true;
        triggerErrorFeedback("選曲が違うようだ");
        if (jukeboxTimer) clearTimeout(jukeboxTimer);
        jukeboxTimer = setTimeout(() => {
          jukeboxTimer = null;
          jukeboxResetting = false;
          state.jukeboxInput = [];
          syncZoomState();
          scheduleSave();
        }, 280);
        return;
      }

      case "reg-claim": {
        if (state.pendingRegister && !state.registerUnlocked) {
          tryUnlockRegister();
        }
        return;
      }

      case "reg-digit": {
        if (state.registerUnlocked) return;
        if (state.pendingRegister) {
          tryUnlockRegister();
          return;
        }
        const idx = Number(btn.dataset.idx);
        const nextVal = (state.regDigits[idx] + 1) % 10;
        state.regDigits[idx] = nextVal;
        syncRegisterDigitInPlace(idx);

        if (state.regDigits.every((v, i) => v === REG_SOLUTION[i])) {
          tryUnlockRegister();
          return;
        }

        Sound.dial();
        scheduleSave();
        return;
      }

      case "open-cupboard": {
        if (state.cupboardUnlocked) return;
        if (sel !== "cabinetKey") {
          Sound.doorLocked();
          showToast("小さな鍵が掛かっている", "error");
          return;
        }
        consumeSelected();
        state.cupboardUnlocked = true;
        Sound.unlock();
        setTimeout(() => Sound.boxOpen(), 130);
        syncWideScenes();
        syncZoomState();
        showToast("飾り棚の扉が開いた！", "success");
        scheduleSave();
        return;
      }

      case "pour-siphon": {
        if (state.siphonPoured) return;
        if (sel !== "cupEmpty") {
          Sound.tap();
          showToast("琥珀色の空の受け皿がある", "info");
          return;
        }
        consumeSelected();
        state.siphonPoured = true;
        Sound.pour();
        setTimeout(() => Sound.bonsaiPut(), 160);
        syncWideScenes();
        syncZoomState();
        showToast("珈琲を注ぐと王冠が浮かんだ！", "success");
        scheduleSave();
        return;
      }

      case "keybox-claim": {
        if (state.pendingKeybox && !state.keyboxUnlocked) {
          tryUnlockKeybox();
        }
        return;
      }

      case "keybox-needle": {
        if (state.keyboxUnlocked) return;
        if (state.pendingKeybox) {
          tryUnlockKeybox();
          return;
        }
        const idx = Number(btn.dataset.idx);
        const nextVal = (state.keyboxNeedles[idx] + 1) % 6;
        state.keyboxNeedles[idx] = nextVal;
        needleAngles[idx] += 60;
        syncKeyboxNeedleInPlace(idx);

        if (state.keyboxNeedles.every((v, i) => v === KEYBOX_SOLUTION[i])) {
          tryUnlockKeybox();
          return;
        }

        Sound.dial();
        scheduleSave();
        return;
      }

      case "use-door": {
        if (state.doorUnlocked) return;
        if (sel !== "entranceKey") {
          Sound.doorLocked();
          showToast("重厚な鍵が掛かっている", "error");
          return;
        }
        unlockEntranceDoor();
        return;
      }

      default:
        return;
    }
  }

  // ========== クリア遷移 ==========
  function triggerClear() {
    state.cleared = true;
    stopTimer();
    closeZoom(false);
    clearTimeEl.textContent = formatTime(state.elapsedSec);
    clearHintsEl.textContent = String(state.hintsUsed);
    shareFeedback.textContent = "";
    flushSave();
    Sound.updateEnvironment({ scene: state.scene, cleared: true });
    showScreen("clear");
  }

  // ========== 段階ヒント（すべて 30 文字以内・純喫茶の自然な誘導） ==========
  function getHintStages() {
    if (state.pendingRegister || state.pendingJukebox || state.pendingKeybox) {
      return [
        "持ち物が満杯だ。先に他でアイテムを使おう",
        "枠が空いたらもう一度タップして受け取ろう"
      ];
    }
    if (!state.registerUnlocked) {
      return [
        "客席の下げ膳と入口の食品サンプルを比べよう",
        "脚付き銀器はさくらんぼの軸の本数に注目しよう",
        "レジの4桁を『8・9・2・6』に合わせよう"
      ];
    }
    if (!state.cupboardUnlocked) {
      return [
        "レジで得た小鍵を飾り棚の扉に使ってみよう",
        "カウンター左上の曇りガラス棚を小鍵で開けよう"
      ];
    }
    if (!state.stencilTaken && state.latteStage === 0) {
      return [
        "入口のショーケース下の棚を調べてみよう",
        "真鍮シェルフからラテアート型枠を取ろう"
      ];
    }
    if (state.latteStage === 0) {
      return [
        "客席テーブルの白いラテに型枠を載せてみよう"
      ];
    }
    if (state.latteStage === 1 && !state.cocoaTaken) {
      return [
        "カウンター右端のスパイス盆を調べてみよう",
        "スパイス盆のココアパウダー缶を取ろう"
      ];
    }
    if (state.latteStage === 1) {
      return [
        "型枠を載せたラテにココア缶を振ってみよう"
      ];
    }
    if (!state.cupObtained) {
      return [
        "ラテの矢印先と時刻表示『☀ LUNCH』に注目",
        "昼の列☀を音符の少ない順に3回押してみよう",
        "中列☀で『🍀 → 🍒 → ☕』の順に押そう"
      ];
    }
    if (!state.siphonPoured) {
      return [
        "白磁カップをサイフォン前の琥珀皿へ置こう"
      ];
    }
    if (!state.keyboxUnlocked) {
      return [
        "鍵箱の4枠の形と同じ窓が店内にないか探そう",
        "入口扉の上にある4色のステンドグラスを見よう",
        "飾り棚3色と琥珀皿の紋章を各枠の形に合わせよう",
        "左上🌿・右上👑・左下🌙・右下🔔へ針を回そう"
      ];
    }
    return [
      "琥珀の本鍵を入口の木製扉の鍵穴に使おう"
    ];
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
    notifyDev();
  }

  function inspectItem(itemId) {
    const meta = ITEM_META[itemId];
    if (!meta) return;

    modalTitle.textContent = meta.fullName || meta.name;
    modalBody.innerHTML = "";

    const art = document.createElement("div");
    art.className = "inspect-art";
    const im = document.createElement("img");
    im.src = meta.img;
    im.alt = meta.fullName || meta.name;
    im.draggable = false;
    art.appendChild(im);
    modalBody.appendChild(art);

    const p = document.createElement("p");
    p.style.margin = "0";
    p.textContent = meta.desc || "";
    modalBody.appendChild(p);

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const keepBtn = document.createElement("button");
    keepBtn.type = "button";
    keepBtn.className = "minimal-btn primary";
    keepBtn.textContent = "選択したまま閉じる";
    keepBtn.addEventListener("click", () => {
      Sound.tap();
      closeModal();
    });

    const deselBtn = document.createElement("button");
    deselBtn.type = "button";
    deselBtn.className = "minimal-btn";
    deselBtn.textContent = "選択解除";
    deselBtn.addEventListener("click", () => {
      Sound.tap();
      state.selectedSlot = -1;
      renderInventory();
      setMessage("選択を解除した。", false);
      scheduleSave();
      closeModal();
    });

    actions.appendChild(keepBtn);
    actions.appendChild(deselBtn);
    modalBody.appendChild(actions);

    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function openHintModal() {
    const stages = getHintStages();
    let shown = 0;
    state.hintsUsed += 1;
    scheduleSave();

    modalTitle.textContent = "ヒント";
    function renderHintStep() {
      const canMore = shown < stages.length - 1;
      modalBody.innerHTML = "";
      const tag = document.createElement("p");
      tag.className = "hint-step-tag";
      tag.textContent = `HINT ${shown + 1} / ${stages.length}`;
      const body = document.createElement("p");
      body.style.margin = "0";
      body.textContent = stages[shown];
      const actions = document.createElement("div");
      actions.className = "modal-actions";

      if (canMore) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "minimal-btn";
        nextBtn.style.flex = "1";
        nextBtn.textContent = "さらに詳しく見る";
        nextBtn.addEventListener("click", () => {
          Sound.tap();
          shown += 1;
          renderHintStep();
        });
        actions.appendChild(nextBtn);
      }

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "minimal-btn primary";
      closeBtn.textContent = "閉じる";
      closeBtn.addEventListener("click", () => {
        Sound.tap();
        closeModal();
      });
      actions.appendChild(closeBtn);

      modalBody.appendChild(tag);
      modalBody.appendChild(body);
      modalBody.appendChild(actions);
    }

    renderHintStep();
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function openMenuModal() {
    modalTitle.textContent = "メニュー";
    modalBody.innerHTML = "";

    const info = document.createElement("p");
    info.style.cssText = "margin:0 0 12px; color:var(--text-muted); font-size:0.8rem;";
    info.textContent = "進行状況は自動でセーブされています。";

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    actions.style.flexDirection = "column";

    const btnTitle = document.createElement("button");
    btnTitle.type = "button";
    btnTitle.className = "minimal-btn";
    btnTitle.style.width = "100%";
    btnTitle.textContent = "タイトルへ戻る";
    btnTitle.addEventListener("click", () => {
      Sound.tap();
      flushSave();
      stopTimer();
      closeModal();
      refreshContinueButton();
      showScreen("title");
    });

    const btnReset = document.createElement("button");
    btnReset.type = "button";
    btnReset.className = "minimal-btn";
    btnReset.style.cssText = "width:100%; color:#ffb4ae; border-color:rgba(220,91,82,0.5);";
    btnReset.textContent = "最初からやり直す";
    btnReset.addEventListener("click", () => {
      Sound.tap();
      clearSave();
      closeModal();
      startGame(false);
    });

    const linkPortal = document.createElement("a");
    linkPortal.href = "/";
    linkPortal.className = "minimal-btn";
    linkPortal.style.width = "100%";
    linkPortal.textContent = "ESCAPE HOURS 一覧へ";

    actions.appendChild(btnTitle);
    actions.appendChild(btnReset);
    actions.appendChild(linkPortal);
    modalBody.appendChild(info);
    modalBody.appendChild(actions);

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

  function cancelPendingTimers() {
    if (clearTimer) { clearTimeout(clearTimer); clearTimer = null; }
    if (jukeboxTimer) { clearTimeout(jukeboxTimer); jukeboxTimer = null; }
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; }
    jukeboxResetting = false;
  }

  function refreshContinueButton() {
    const saved = loadSave();
    btnContinue.classList.toggle("hidden", !saved || saved.cleared);
  }

  function startGame(fromSave) {
    cancelPendingTimers();
    const saved = fromSave ? loadSave() : null;
    state = saved && !saved.cleared ? saved : defaultState();
    if (!fromSave) clearSave();
    resetNeedleAnglesFromState();
    closeZoom(false);
    syncWideScenes();
    renderInventory();
    setScene(state.scene, false);
    showScreen("game");
    Sound.start();
    Sound.updateEnvironment({ scene: state.scene, cleared: false });
    startTimer();
    preloadBackground();
    if (!fromSave) {
      setMessage("午後12時15分。正面扉には鍵が掛かっている。", false);
    } else {
      setMessage("探索を再開した。", false);
    }
    scheduleSave();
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

  // 左右の視点切替ボタン
  navLeft.addEventListener("click", () => {
    if (activeZoom) closeZoom(false);
    const idx = SCENE_ORDER.indexOf(state.scene);
    setScene(SCENE_ORDER[(idx + 2) % 3], true);
  });

  navRight.addEventListener("click", () => {
    if (activeZoom) closeZoom(false);
    const idx = SCENE_ORDER.indexOf(state.scene);
    setScene(SCENE_ORDER[(idx + 1) % 3], true);
  });

  // 拡大復帰：右上ボタン ＋ 下部 [‹ もどる] バー ＋ バー左右余白 ＋ ステージ余白
  stageZoomCloseTop.addEventListener("click", () => closeZoom(true));
  stageZoomCloseBar.addEventListener("click", () => closeZoom(true));
  zoomBackWrap.addEventListener("click", (ev) => {
    if (ev.target === zoomBackWrap) closeZoom(true);
  });
  stageWrapper.addEventListener("click", (ev) => {
    if (ev.target === stageWrapper && activeZoom) closeZoom(true);
  });

  // 引き図ホットスポット
  document.querySelectorAll(".hotspot[data-open]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.open;
      if (target === "door" && !state.doorUnlocked && getSelectedItem() === "entranceKey") {
        unlockEntranceDoor();
        return;
      }
      Sound.tap();
      openZoom(target);
    });
  });

  document.querySelectorAll(".hotspot[data-direct]").forEach((btn) => {
    btn.addEventListener("click", () => {
      handleDirectAction(btn.dataset.direct);
    });
  });

  // 拡大ビュー内の操作委譲
  stageZoomContent.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-action]");
    if (!btn || btn.classList.contains("hidden")) return;
    handleZoomAction(btn);
  });

  // インベントリ選択＆再タップで詳細確認モーダル
  invSlotsEl.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".inv-slot");
    if (!btn || btn.disabled) return;
    const idx = Number(btn.dataset.slot);
    const itemId = state.items[idx];
    if (!itemId || !ITEM_META[itemId]) return;
    Sound.tap();
    if (state.selectedSlot === idx) {
      inspectItem(itemId);
    } else {
      state.selectedSlot = idx;
      renderInventory();
      setMessage(`『${ITEM_META[itemId].name}』を選択中（再タップで詳細）`, false);
    }
    scheduleSave();
  });

  // キーボード操作（PCデバッグ・アクセシビリティ）
  document.addEventListener("keydown", (ev) => {
    if (!modalBackdrop.classList.contains("hidden")) {
      if (ev.key === "Escape") closeModal();
      return;
    }
    if (titleScreen.classList.contains("active") || clearScreen.classList.contains("active")) return;
    if (activeZoom) {
      if (ev.key === "Escape" || ev.key === "Backspace") closeZoom(true);
      return;
    }
    const idx = SCENE_ORDER.indexOf(state.scene);
    if (ev.key === "ArrowLeft") setScene(SCENE_ORDER[(idx + 2) % 3], true);
    if (ev.key === "ArrowRight") setScene(SCENE_ORDER[(idx + 1) % 3], true);
  });

  // クリア画面：Xでポスト ＆ 結果をコピー ＆ リプレイ
  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `『PM 12:15 の純喫茶』を脱出した！（TIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}）\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
    try {
      await copyShareText(text);
      shareFeedback.textContent = "結果をクリップボードにコピーしました";
    } catch (_) {
      shareFeedback.textContent = PUBLIC_URL;
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.tap();
    startGame(false);
  });

  // ========== 開発モード連携 API（devmode.js） ==========
  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    getRoomInfo() {
      if (activeZoom) {
        return {
          contextKey: `zoom:${activeZoom}`,
          name: `拡大:${activeZoom}`,
          element: stageZoomContent
        };
      }
      const s = SCENES[state.scene];
      return {
        contextKey: `scene:${state.scene}`,
        name: s.name,
        element: $(s.id)
      };
    },
    sceneActions: [
      { label: "場面A", run() { closeZoom(false); setScene("A", false); } },
      { label: "場面B", run() { closeZoom(false); setScene("B", false); } },
      { label: "場面C", run() { closeZoom(false); setScene("C", false); } },
      { label: "扉", run() { setScene("A", false); openZoom("door"); } },
      { label: "サンプル", run() { setScene("A", false); openZoom("showcase"); } },
      { label: "棚", run() { setScene("A", false); openZoom("shelf"); } },
      { label: "下げ膳", run() { setScene("B", false); openZoom("tray"); } },
      { label: "ラテ", run() { setScene("B", false); openZoom("latte"); } },
      { label: "音楽機", run() { setScene("B", false); openZoom("jukebox"); } },
      { label: "レジ", run() { setScene("C", false); openZoom("register"); } },
      { label: "飾り棚", run() { setScene("C", false); openZoom("cupboard"); } },
      { label: "サイフォン", run() { setScene("C", false); openZoom("siphon"); } },
      { label: "鍵箱", run() { setScene("C", false); openZoom("keybox"); } }
    ],
    quickActions: [
      {
        label: "初期リセット",
        run() { startGame(false); }
      },
      {
        label: "G1 レジ解錠",
        run() {
          state.regDigits = REG_SOLUTION.slice();
          state.registerUnlocked = true;
          state.pendingRegister = false;
          if (!state.items.includes("cabinetKey") && !state.cupboardUnlocked) addItem("cabinetKey");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G2 ラテ完成",
        run() {
          state.stencilTaken = true;
          state.cocoaTaken = true;
          state.latteStage = 2;
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G3 音楽機解錠",
        run() {
          state.jukeboxInput = [];
          state.cupObtained = true;
          state.pendingJukebox = false;
          if (!state.items.includes("cupEmpty") && !state.siphonPoured) addItem("cupEmpty");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G4 棚+珈琲済",
        run() {
          state.registerUnlocked = true;
          state.cupboardUnlocked = true;
          state.cupObtained = true;
          state.siphonPoured = true;
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G5 本鍵入手",
        run() {
          state.keyboxNeedles = KEYBOX_SOLUTION.slice();
          resetNeedleAnglesFromState();
          state.keyboxUnlocked = true;
          state.pendingKeybox = false;
          if (!state.items.includes("entranceKey")) addItem("entranceKey");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "4枠満杯テスト",
        run() {
          state.items = ["stencil", "cocoa", "cabinetKey", "cupEmpty"];
          state.selectedSlot = 0;
          renderInventory();
        }
      },
      {
        label: "クリア画面",
        run() {
          state.doorUnlocked = true;
          syncWideScenes();
          triggerClear();
        }
      }
    ],
    onContextChange: null
  };

  // 初期化
  syncMuteUI();
  refreshContinueButton();
  resetNeedleAnglesFromState();
  syncWideScenes();
  renderInventory();
  preloadTier1();
})();
