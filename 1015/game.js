// AM 10:15 の開運おみくじ堂 — 本番実装（スマホ縦 3:4・manifest.json 厳密座標・インプレース DOM 更新）
(() => {
  "use strict";

  const SAVE_KEY = "escape1015_state_v1";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/1015/";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  // 正解定数（M1-R v7 確定仕様・総当たり耐性 15,392 通り）
  // G2 小槌箱 8方向×4連：結び紙順 [眉→口→目→鼻] ＝ [↗(1), ↑(0), ←(6), ↘(3)]
  const FUKU_SOLUTION = [1, 0, 6, 3];
  // G3 四桁桐箱 10進×4連：連絵馬 [4,2,7,9] × 下部赤丸数 [●,●●●,●●,●●●●] → 4729
  const KIRI_SOLUTION = [4, 7, 2, 9];
  // G5 飾り水引 6縁起物×4連：厨子木札 [翠■→紅●→白▲→金◆] → [亀(1), 鯛(2), 扇(3), 鶴(0)]
  const ENGIMONO_RING = ["tsuru", "kame", "tai", "ogi", "matsu", "ume"];
  const MIZU_SOLUTION = [1, 2, 3, 0];

  const SCENES = {
    A: { id: "scene-a", code: "01", name: "畳と床の間" },
    B: { id: "scene-b", code: "02", name: "だるま・絵馬" },
    C: { id: "scene-c", code: "03", name: "引き戸・水引" }
  };
  const SCENE_ORDER = ["A", "B", "C"];

  const ITEM_META = {
    kyo: {
      name: "凶おみくじ",
      fullName: "凶のおみくじ紙",
      img: "assets/item-kyo.webp",
      desc: "『大凶』と書かれたおみくじ紙。境内の結び掛けに結んで悪運を納めよう。"
    },
    nose: {
      name: "福笑いの鼻",
      fullName: "福笑いの鼻パーツ",
      img: "assets/item-nose.webp?v=2",
      desc: "朱塗りの三角つまみ『▲』が付いた木製の鼻コマ。欠けた福笑い額の中央に収まりそうだ。"
    },
    ema: {
      name: "透かし絵馬",
      fullName: "透かし絵馬",
      img: "assets/item-ema.webp",
      desc: "赤い筆線の一部が透かし彫りになった横長の絵馬。別の絵馬に重ねられそうだ。"
    },
    kuroFude: {
      name: "黒墨の筆",
      fullName: "黒墨の筆",
      img: "assets/item-kuro-fude.webp",
      desc: "つややかな黒墨を含んだ小筆。だるまの目入れに使えそうだ。"
    },
    daidai: {
      name: "葉付き橙",
      fullName: "葉付き橙",
      img: "assets/item-daidai.webp",
      desc: "青々とした葉が付いた小ぶりの橙（だいだい）。床の間の鏡餅に供えられそうだ。"
    },
    kinFude: {
      name: "金墨の筆",
      fullName: "金墨の筆",
      img: "assets/item-kin-fude.webp",
      desc: "まばゆい金泥を含んだ小筆。だるまの目入れに使えそうだ。"
    },
    daikichi: {
      name: "特大《大吉》",
      fullName: "特大《大吉》木札",
      img: "assets/item-daikichi.webp",
      desc: "金文字で『大吉』と彫られた特大の木札。格子戸の『大凶』札と掛け替えられそうだ。"
    }
  };

  // assets/layers/manifest.json の厳密 % 座標（拡大図用）
  const ZOOM_LAYERS = {
    "layer-a-ema-stand":         { src: "assets/layers/layer-a-ema-stand.webp",         rect: { x: 8.106,  y: 47.374, w: 41.569, h: 14.591 } },
    "layer-a-kagami-open":       { src: "assets/layers/layer-a-kagami-open.webp",       rect: { x: 51.881, y: 28.696, w: 39.559, h: 45.720 } },
    "layer-a-nose":              { src: "assets/layers/layer-a-nose.webp?v=2",              rect: { x: 41.880, y: 52.618, w: 24.858, h: 14.850 } },
    "layer-b-daruma-eye-gold":   { src: "assets/layers/layer-b-daruma-eye-gold.webp",   rect: { x: 43.218, y: 42.328, w: 10.345, h: 7.759  } },
    "layer-b-daruma-eye-black":  { src: "assets/layers/layer-b-daruma-eye-black.webp",  rect: { x: 56.322, y: 42.241, w: 10.115, h: 7.586  } },
    "layer-b-daruma-zushi-open": { src: "assets/layers/layer-b-daruma-zushi-open.webp", rect: { x: 28.161, y: 16.810, w: 52.874, h: 12.328 } },
    "layer-ema-front":           { src: "assets/layers/layer-ema-front.webp",           rect: { x: 11.227, y: 24.392, w: 76.620, h: 17.361 } },
    "layer-b-kozuchi-open":      { src: "assets/layers/layer-b-kozuchi-open.webp",      rect: { x: 2.281,  y: 5.592,  w: 96.930, h: 61.513 } },
    "layer-b-kiribako-open":     { src: "assets/layers/layer-b-kiribako-open.webp",     rect: { x: 0.965,  y: 5.592,  w: 96.930, h: 59.671 } },
    "layer-c-omikuji-empty":     { src: "assets/layers/layer-c-omikuji-empty.webp",     rect: { x: 20.486, y: 8.333,  w: 56.944, h: 25.781 } },
    "layer-c-musubi-tied":       { src: "assets/layers/layer-c-musubi-tied.webp?v=3",       rect: { x: 42.333, y: 11.450, w: 14.533, h: 48.450 } },
    "layer-c-yaku-open":         { src: "assets/layers/layer-c-yaku-open.webp",         rect: { x: 25.333, y: 62.750, w: 54.000, h: 23.750 } },
    "layer-c-houno-open":        { src: "assets/layers/layer-c-houno-open.webp",        rect: { x: 16.379, y: 57.026, w: 71.264, h: 42.974 } },
    "layer-c-door-daikichi":     { src: "assets/layers/layer-c-door-daikichi.webp",     rect: { x: 17.361, y: 27.604, w: 66.667, h: 40.885 } }
  };

  // assets/layers/manifest.json の厳密 % 座標（拡大図ウィジェット窓）
  const ZOOM_WIDGET_RECTS = {
    kozuchi: [
      { x: 15.351, y: 67.961, w: 13.509, h: 10.132 },
      { x: 33.421, y: 67.829, w: 13.509, h: 10.132 },
      { x: 51.579, y: 67.961, w: 13.509, h: 10.132 },
      { x: 69.649, y: 67.961, w: 13.509, h: 10.132 }
    ],
    kiribako: [
      { x: 15.439, y: 69.868, w: 12.105, h: 12.368 },
      { x: 34.386, y: 69.803, w: 12.018, h: 12.368 },
      { x: 52.807, y: 69.803, w: 12.456, h: 12.434 },
      { x: 71.930, y: 69.803, w: 12.193, h: 12.368 }
    ],
    mizuhiki: [
      { x: 17.701, y: 42.716, w: 10.690, h: 4.267 },
      { x: 35.000, y: 42.716, w: 10.690, h: 4.267 },
      { x: 52.471, y: 42.716, w: 10.690, h: 4.267 },
      { x: 69.885, y: 42.716, w: 10.690, h: 4.267 }
    ]
  };

  // 各拡大図のホットスポット定義（375×667・390×844 両方で >=44×44px・間隔 >=8px を数学保証）
  const ZOOM_CONFIGS = {
    fukuwarai: {
      base: "assets/zoom-fukuwarai.webp?v=3",
      layers: ["layer-a-nose"],
      warm: ["assets/zoom-fukuwarai.webp?v=3", "assets/layers/layer-a-nose.webp?v=2"]
    },
    kagamimochi: {
      base: "assets/zoom-kagamimochi.webp",
      layers: ["layer-a-ema-stand", "layer-a-kagami-open"],
      warm: ["assets/zoom-kagamimochi.webp", "assets/layers/layer-a-ema-stand.webp", "assets/layers/layer-a-kagami-open.webp"]
    },
    daruma: {
      base: "assets/zoom-daruma.webp?v=2",
      layers: ["layer-b-daruma-eye-gold", "layer-b-daruma-eye-black", "layer-b-daruma-zushi-open"],
      warm: [
        "assets/zoom-daruma.webp?v=2",
        "assets/layers/layer-b-daruma-eye-gold.webp",
        "assets/layers/layer-b-daruma-eye-black.webp",
        "assets/layers/layer-b-daruma-zushi-open.webp"
      ]
    },
    ema: {
      base: "assets/zoom-ema.webp?v=2",
      layers: ["layer-ema-front"],
      warm: ["assets/zoom-ema.webp?v=2", "assets/layers/layer-ema-front.webp"]
    },
    kozuchi: {
      base: "assets/zoom-kozuchi.webp",
      layers: ["layer-b-kozuchi-open"],
      warm: ["assets/zoom-kozuchi.webp", "assets/layers/layer-b-kozuchi-open.webp", "assets/layers/dial-arrow.webp"]
    },
    kiribako: {
      base: "assets/zoom-kiribako.webp",
      layers: ["layer-b-kiribako-open"],
      warm: ["assets/zoom-kiribako.webp", "assets/layers/layer-b-kiribako-open.webp", "assets/layers/dial-digits.webp"]
    },
    omikuji: {
      base: "assets/zoom-omikuji.webp",
      layers: ["layer-c-omikuji-empty"],
      warm: ["assets/zoom-omikuji.webp", "assets/layers/layer-c-omikuji-empty.webp"]
    },
    musubi: {
      base: "assets/zoom-musubi.webp?v=3",
      layers: ["layer-c-musubi-tied", "layer-c-yaku-open"],
      warm: ["assets/zoom-musubi.webp?v=3", "assets/layers/layer-c-musubi-tied.webp?v=3", "assets/layers/layer-c-yaku-open.webp"]
    },
    mizuhiki: {
      base: "assets/zoom-mizuhiki.webp",
      layers: ["layer-c-houno-open"],
      warm: ["assets/zoom-mizuhiki.webp", "assets/layers/layer-c-houno-open.webp", "assets/layers/ring-engimono.webp"]
    },
    door: {
      base: "assets/zoom-door.webp",
      layers: ["layer-c-door-daikichi"],
      warm: [
        "assets/zoom-door.webp",
        "assets/layers/layer-c-door-daikichi.webp",
        "assets/layers/layer-c-door-opened.webp?v=3"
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
      daidaiSlot: -1,
      // G1 おみくじ（開始時点で『大凶』の紙が飛び出している）
      omikujiPulled: true,
      omikujiTaken: false,
      omikujiTied: false,
      noseTaken: false,
      // G2 福笑い ＆ 小槌箱
      nosePlaced: false,
      kozuchiDials: [0, 0, 0, 0],
      kozuchiOpen: false,
      kuroFudeTaken: false,
      // G3 透かし連絵馬 ＆ 4桁桐箱 ＆ 鏡餅
      emaTaken: false,
      emaPlaced: false,
      kiriDials: [0, 0, 0, 0],
      kiriOpen: false,
      daidaiTaken: false,
      daidaiPlaced: false,
      kinFudeTaken: false,
      // G4 大だるま両目開眼
      darumaRightEyeBlack: false,
      darumaLeftEyeGold: false,
      // G5 飾り水引 ＆ 6縁起物4連輪 ＆ 奉納箱 → 引き戸貼替 → 開門 → 脱出
      mizuRings: [0, 0, 0, 0],
      daikichiUnlocked: false,
      daikichiTaken: false,
      daikichiPlaced: false,
      doorOpened: false
    };
  }

  let state = defaultState();
  let activeZoom = null;
  let zoomRefs = null; // 拡大画面のライブ DOM 参照（連続タップ時にインプレース更新）
  let kozuchiAngles = [0, 0, 0, 0];

  let timerHandle = null;
  let saveTimer = null;
  let toastTimer = null;
  let flashTimer = null;
  let shakeTimer = null;
  let clearTimer = null;
  let doorSoundTimer = null;
  let bgPreloadStarted = false;

  // DOM 参照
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

  // 引き図レイヤー・ウィジェット参照（常駐DOM）
  const wideLayers = {
    aEmaStand:        $("wide-layer-a-ema-stand"),
    aKagamiOpen:      $("wide-layer-a-kagami-open"),
    aNose:            $("wide-layer-a-nose"),
    bDarumaEyeGold:   $("wide-layer-b-daruma-eye-gold"),
    bDarumaEyeBlack:  $("wide-layer-b-daruma-eye-black"),
    bDarumaZushiOpen: $("wide-layer-b-daruma-zushi-open"),
    emaFront:         $("wide-layer-ema-front"),
    bKozuchiOpen:     $("wide-layer-b-kozuchi-open"),
    bKiribakoOpen:    $("wide-layer-b-kiribako-open"),
    cOmikujiEmpty:    $("wide-layer-c-omikuji-empty"),
    cMusubiTied:      $("wide-layer-c-musubi-tied"),
    cYakuOpen:        $("wide-layer-c-yaku-open"),
    cHounoOpen:       $("wide-layer-c-houno-open"),
    cDoorDaikichi:    $("wide-layer-c-door-daikichi"),
    cDoorOpened:      $("wide-layer-c-door-opened")
  };
  const hsCDoor = $("hs-c-door");

  const wideKozuchiEls = [0, 1, 2, 3].map((i) => $(`wide-kozuchi-${i}`));
  const wideKiribakoEls = [0, 1, 2, 3].map((i) => $(`wide-kiribako-${i}`));
  const wideMizuhikiEls = [0, 1, 2, 3].map((i) => $(`wide-mizuhiki-${i}`));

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
      "assets/scene-b.webp?v=2",
      "assets/scene-c.webp?v=3",
      "assets/layers/layer-a-ema-stand.webp",
      "assets/layers/dial-arrow.webp",
      "assets/layers/dial-digits.webp",
      "assets/layers/ring-engimono.webp"
    ]);
  }

  function preloadBackground() {
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    const queue = [
      "assets/zoom-kagamimochi.webp",
      "assets/zoom-fukuwarai.webp?v=3",
      "assets/zoom-omikuji.webp",
      "assets/zoom-musubi.webp?v=3",
      "assets/zoom-daruma.webp?v=2",
      "assets/zoom-ema.webp?v=2",
      "assets/zoom-kozuchi.webp",
      "assets/zoom-kiribako.webp",
      "assets/zoom-mizuhiki.webp",
      "assets/zoom-door.webp",
      "assets/layers/layer-a-kagami-open.webp",
      "assets/layers/layer-a-nose.webp?v=2",
      "assets/layers/layer-b-daruma-eye-gold.webp",
      "assets/layers/layer-b-daruma-eye-black.webp",
      "assets/layers/layer-b-daruma-zushi-open.webp",
      "assets/layers/layer-ema-front.webp",
      "assets/layers/layer-b-kozuchi-open.webp",
      "assets/layers/layer-b-kiribako-open.webp",
      "assets/layers/layer-c-omikuji-empty.webp",
      "assets/layers/layer-c-musubi-tied.webp?v=3",
      "assets/layers/layer-c-yaku-open.webp",
      "assets/layers/layer-c-houno-open.webp",
      "assets/layers/layer-c-door-daikichi.webp",
      "assets/layers/layer-c-door-opened.webp?v=3",
      "assets/item-kyo.webp",
      "assets/item-nose.webp?v=2",
      "assets/item-ema.webp",
      "assets/item-kuro-fude.webp",
      "assets/item-daidai.webp",
      "assets/item-kin-fude.webp",
      "assets/item-daikichi.webp"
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
      if (!Array.isArray(merged.kozuchiDials) || merged.kozuchiDials.length !== 4) merged.kozuchiDials = [0, 0, 0, 0];
      if (!Array.isArray(merged.kiriDials) || merged.kiriDials.length !== 4) merged.kiriDials = [0, 0, 0, 0];
      if (!Array.isArray(merged.mizuRings) || merged.mizuRings.length !== 4) merged.mizuRings = [0, 0, 0, 0];
      if (!SCENES[merged.scene]) merged.scene = "A";
      merged.doorOpened = Boolean(merged.doorOpened);
      if (merged.doorOpened && !merged.daikichiPlaced) merged.daikichiPlaced = true;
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

  // ========== 共通UIヘルパ ==========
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

  // ========== インベントリ（4枠・同一スロット置換対応） ==========
  function getSelectedItem() {
    if (state.selectedSlot < 0 || state.selectedSlot > 3) return null;
    return state.items[state.selectedSlot] || null;
  }

  function addItem(itemId, preferredSlot = -1) {
    if (preferredSlot >= 0 && preferredSlot < 4 && !state.items[preferredSlot]) {
      state.items[preferredSlot] = itemId;
      state.selectedSlot = preferredSlot;
      renderInventory();
      return true;
    }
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

  // ========== ウィジェット インプレース更新（引き図＆拡大図同期） ==========
  function digitBgPos(val) {
    const v = ((val % 10) + 10) % 10;
    const col = v % 2;
    const row = Math.floor(v / 2);
    return `${col * 100}% ${row * 25}%`;
  }

  function ringBgPos(val) {
    const len = ENGIMONO_RING.length;
    const v = ((val % len) + len) % len;
    const col = v % 2;
    const row = Math.floor(v / 2);
    return `${col * 100}% ${row * 50}%`;
  }

  function resetKozuchiAnglesFromState() {
    for (let i = 0; i < 4; i += 1) {
      kozuchiAngles[i] = state.kozuchiDials[i] * 45;
    }
  }

  function syncKozuchiDialInPlace(idx) {
    const tf = `rotate(${kozuchiAngles[idx]}deg)`;
    if (wideKozuchiEls[idx]) wideKozuchiEls[idx].style.transform = tf;
    if (activeZoom === "kozuchi" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.transform = tf;
    }
  }

  function syncKiribakoDialInPlace(idx) {
    const pos = digitBgPos(state.kiriDials[idx]);
    if (wideKiribakoEls[idx]) wideKiribakoEls[idx].style.backgroundPosition = pos;
    if (activeZoom === "kiribako" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.backgroundPosition = pos;
    }
  }

  function syncMizuhikiRingInPlace(idx) {
    const pos = ringBgPos(state.mizuRings[idx]);
    if (wideMizuhikiEls[idx]) wideMizuhikiEls[idx].style.backgroundPosition = pos;
    if (activeZoom === "mizuhiki" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.backgroundPosition = pos;
    }
  }

  // ========== 引き図の直交レイヤー同期（インプレース） ==========
  function syncWideScenes() {
    wideLayers.aEmaStand.classList.toggle("hidden", state.emaTaken);
    wideLayers.aKagamiOpen.classList.toggle("hidden", !state.daidaiPlaced);
    wideLayers.aNose.classList.toggle("hidden", !state.nosePlaced);

    wideLayers.bDarumaEyeGold.classList.toggle("hidden", !state.darumaLeftEyeGold);
    wideLayers.bDarumaEyeBlack.classList.toggle("hidden", !state.darumaRightEyeBlack);
    wideLayers.bDarumaZushiOpen.classList.toggle("hidden", !(state.darumaLeftEyeGold && state.darumaRightEyeBlack));
    wideLayers.emaFront.classList.toggle("hidden", !state.emaPlaced);
    wideLayers.bKozuchiOpen.classList.toggle("hidden", !state.kozuchiOpen);
    wideLayers.bKiribakoOpen.classList.toggle("hidden", !state.kiriOpen);

    wideLayers.cOmikujiEmpty.classList.toggle("hidden", !state.omikujiTaken);
    wideLayers.cMusubiTied.classList.toggle("hidden", !state.omikujiTied);
    wideLayers.cYakuOpen.classList.toggle("hidden", !state.omikujiTied);
    wideLayers.cHounoOpen.classList.toggle("hidden", !state.daikichiUnlocked);
    wideLayers.cDoorDaikichi.classList.toggle("hidden", !(state.daikichiPlaced && !state.doorOpened));
    if (wideLayers.cDoorOpened) {
      wideLayers.cDoorOpened.classList.toggle("hidden", !state.doorOpened);
    }
    if (hsCDoor) {
      if (state.doorOpened) {
        hsCDoor.setAttribute("aria-label", "開いた格子引き戸から外の境内へ出る");
      } else if (state.daikichiPlaced) {
        hsCDoor.setAttribute("aria-label", "鍵が外れた格子引き戸を開ける");
      } else {
        hsCDoor.setAttribute("aria-label", "格子引き戸の掛け札を見る");
      }
    }

    for (let i = 0; i < 4; i += 1) {
      syncKozuchiDialInPlace(i);
      syncKiribakoDialInPlace(i);
      syncMizuhikiRingInPlace(i);
    }
  }

  function isLayerVisible(layerId) {
    switch (layerId) {
      case "layer-a-ema-stand":         return !state.emaTaken;
      case "layer-a-kagami-open":       return state.daidaiPlaced;
      case "layer-a-nose":              return state.nosePlaced;
      case "layer-b-daruma-eye-gold":   return state.darumaLeftEyeGold;
      case "layer-b-daruma-eye-black":  return state.darumaRightEyeBlack;
      case "layer-b-daruma-zushi-open": return state.darumaLeftEyeGold && state.darumaRightEyeBlack;
      case "layer-ema-front":           return state.emaPlaced;
      case "layer-b-kozuchi-open":      return state.kozuchiOpen;
      case "layer-b-kiribako-open":     return state.kiriOpen;
      case "layer-c-omikuji-empty":     return state.omikujiTaken;
      case "layer-c-musubi-tied":       return state.omikujiTied;
      case "layer-c-yaku-open":         return state.omikujiTied;
      case "layer-c-houno-open":        return state.daikichiUnlocked;
      case "layer-c-door-daikichi":     return state.daikichiPlaced;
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
    if (opts.delta !== undefined) btn.dataset.delta = String(opts.delta);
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
    baseImg.src = cfg.base;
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

    // 拡大図ごとのウィジェット＆ホットスポット生成（1回だけ生成し以後はインプレース更新）
    if (zoomId === "fukuwarai") {
      const b = createHitButton({
        action: "place-nose",
        style: "left:36%; top:47%; width:29%; height:22%;",
        label: "欠けた鼻の位置",
        devId: "ZF1",
        devLabel: "鼻を置く位置"
      });
      box.appendChild(b);
      hits.placeNose = b;
    } else if (zoomId === "kagamimochi") {
      const bEma = createHitButton({
        action: "take-ema",
        style: "left:8%; top:38%; width:40%; height:30%;",
        label: "皿立ての透かし絵馬を取る",
        devId: "ZK1",
        devLabel: "透かし絵馬"
      });
      const bKagami = createHitButton({
        action: "place-daidai",
        style: "left:52%; top:32%; width:38%; height:38%;",
        label: "鏡餅に橙を供える",
        devId: "ZK2",
        devLabel: "鏡餅・三宝"
      });
      box.appendChild(bEma);
      box.appendChild(bKagami);
      hits.takeEma = bEma;
      hits.placeDaidai = bKagami;
    } else if (zoomId === "daruma") {
      // 両目ボタン：340px幅でも 64.6×68px・水平隙間 12.9px >= 8px
      const bLeft = createHitButton({
        action: "paint-left-eye",
        style: "left:34%; top:39%; width:19%; height:15%;",
        label: "だるまの左目（金縁）",
        devId: "ZD1",
        devLabel: "左目（金）"
      });
      const bRight = createHitButton({
        action: "paint-right-eye",
        style: "left:56.8%; top:39%; width:19%; height:15%;",
        label: "だるまの右目（黒縁）",
        devId: "ZD2",
        devLabel: "右目（黒）"
      });
      box.appendChild(bLeft);
      box.appendChild(bRight);
      hits.leftEye = bLeft;
      hits.rightEye = bRight;
    } else if (zoomId === "ema") {
      const bPlace = createHitButton({
        action: "place-ema",
        style: "left:10%; top:20%; width:80%; height:28%;",
        label: "連絵馬掛けに透かし絵馬を重ねる",
        devId: "ZE1",
        devLabel: "連絵馬掛け"
      });
      box.appendChild(bPlace);
      hits.placeEma = bPlace;
    } else if (zoomId === "kozuchi") {
      const hitLefts = [14.71, 32.78, 50.93, 69.00];
      hits.dials = [];
      ZOOM_WIDGET_RECTS.kozuchi.forEach((r, i) => {
        const arrow = document.createElement("img");
        arrow.className = "widget-arrow";
        arrow.src = "assets/layers/dial-arrow.webp";
        arrow.style.cssText = rectStyle(r);
        arrow.style.transform = `rotate(${kozuchiAngles[i]}deg)`;
        arrow.alt = "";
        arrow.draggable = false;
        box.appendChild(arrow);
        widgets.push(arrow);

        const b = createHitButton({
          action: "kozuchi-dial",
          idx: i,
          guided: true,
          style: `left:${hitLefts[i]}%; top:67.3%; width:14.8%; height:11.4%;`,
          label: `小槌箱${i + 1}番目の矢印を回す`,
          devId: `ZKO${i + 1}`,
          devLabel: `矢印${i + 1}`
        });
        box.appendChild(b);
        hits.dials.push(b);
      });
    } else if (zoomId === "kiribako") {
      const hitLefts = [13.99, 32.90, 51.54, 70.53];
      hits.dials = [];
      ZOOM_WIDGET_RECTS.kiribako.forEach((r, i) => {
        const dEl = document.createElement("div");
        dEl.className = "widget-digit";
        dEl.style.cssText = rectStyle(r);
        dEl.style.backgroundPosition = digitBgPos(state.kiriDials[i]);
        dEl.setAttribute("aria-hidden", "true");
        box.appendChild(dEl);
        widgets.push(dEl);

        const bUp = createHitButton({
          action: "kiri-dial",
          idx: i,
          delta: 1,
          guided: true,
          style: `left:${hitLefts[i]}%; top:63.0%; width:15.0%; height:10.6%;`,
          label: `桐箱${i + 1}桁目を増やす`,
          devId: `ZKI${i + 1}U`,
          devLabel: `桁${i + 1}上`
        });
        const bDown = createHitButton({
          action: "kiri-dial",
          idx: i,
          delta: -1,
          guided: true,
          style: `left:${hitLefts[i]}%; top:76.4%; width:15.0%; height:10.6%;`,
          label: `桐箱${i + 1}桁目を減らす`,
          devId: `ZKI${i + 1}D`,
          devLabel: `桁${i + 1}下`
        });
        box.appendChild(bUp);
        box.appendChild(bDown);
        hits.dials.push(bUp, bDown);
      });
    } else if (zoomId === "omikuji") {
      const bTake = createHitButton({
        action: "take-omikuji",
        style: "left:25%; top:10%; width:50%; height:40%;",
        label: "飛び出た凶おみくじ紙を取る",
        devId: "ZO1",
        devLabel: "大凶おみくじ紙"
      });
      box.appendChild(bTake);
      hits.takeOmikuji = bTake;
    } else if (zoomId === "musubi") {
      const bTie = createHitButton({
        action: "tie-omikuji",
        style: "left:38%; top:14%; width:24%; height:46%;",
        label: "空き枠におみくじ紙を結ぶ",
        devId: "ZM1",
        devLabel: "中央空き枠"
      });
      box.appendChild(bTie);
      hits.tieOmikuji = bTie;
    } else if (zoomId === "mizuhiki") {
      const hitLefts = [16.05, 33.35, 50.82, 68.23];
      hits.rings = [];
      ZOOM_WIDGET_RECTS.mizuhiki.forEach((r, i) => {
        const rEl = document.createElement("div");
        rEl.className = "widget-ring";
        rEl.style.cssText = rectStyle(r);
        rEl.style.backgroundPosition = ringBgPos(state.mizuRings[i]);
        rEl.setAttribute("aria-hidden", "true");
        box.appendChild(rEl);
        widgets.push(rEl);

        const bUp = createHitButton({
          action: "mizu-ring",
          idx: i,
          delta: 1,
          guided: true,
          style: `left:${hitLefts[i]}%; top:33.2%; width:14.0%; height:10.2%;`,
          label: `水引${i + 1}番目の輪を上へ回す`,
          devId: `ZMI${i + 1}U`,
          devLabel: `輪${i + 1}上`
        });
        const bDown = createHitButton({
          action: "mizu-ring",
          idx: i,
          delta: -1,
          guided: true,
          style: `left:${hitLefts[i]}%; top:46.2%; width:14.0%; height:10.2%;`,
          label: `水引${i + 1}番目の輪を下へ回す`,
          devId: `ZMI${i + 1}D`,
          devLabel: `輪${i + 1}下`
        });
        box.appendChild(bUp);
        box.appendChild(bDown);
        hits.rings.push(bUp, bDown);
      });
    } else if (zoomId === "door") {
      const bDoor = createHitButton({
        action: "offer-daikichi",
        style: "left:18%; top:28%; width:64%; height:40%;",
        label: "大凶の掛け札を貼り替える",
        devId: "ZDR1",
        devLabel: "大凶掛け札"
      });
      box.appendChild(bDoor);
      hits.offerDaikichi = bDoor;
    }

    stageZoomContent.appendChild(box);
    zoomRefs = { zoomId, layers: layersMap, widgets, hits };
    syncZoomState();
  }

  function syncZoomState() {
    if (!activeZoom || !zoomRefs) return;
    Object.keys(zoomRefs.layers).forEach((lid) => {
      zoomRefs.layers[lid].classList.toggle("hidden", !isLayerVisible(lid));
    });

    const h = zoomRefs.hits;
    if (activeZoom === "fukuwarai" && h.placeNose) {
      h.placeNose.classList.toggle("hidden", state.nosePlaced);
    } else if (activeZoom === "kagamimochi") {
      if (h.takeEma) h.takeEma.classList.toggle("hidden", state.emaTaken);
      if (h.placeDaidai) h.placeDaidai.classList.toggle("hidden", state.daidaiPlaced);
    } else if (activeZoom === "daruma") {
      if (h.leftEye) h.leftEye.classList.toggle("hidden", state.darumaLeftEyeGold);
      if (h.rightEye) h.rightEye.classList.toggle("hidden", state.darumaRightEyeBlack);
    } else if (activeZoom === "ema" && h.placeEma) {
      h.placeEma.classList.toggle("hidden", state.emaPlaced);
    } else if (activeZoom === "kozuchi" && h.dials) {
      h.dials.forEach((b) => b.classList.toggle("hidden", state.kozuchiOpen));
      for (let i = 0; i < 4; i += 1) syncKozuchiDialInPlace(i);
    } else if (activeZoom === "kiribako" && h.dials) {
      h.dials.forEach((b) => b.classList.toggle("hidden", state.kiriOpen));
      for (let i = 0; i < 4; i += 1) syncKiribakoDialInPlace(i);
    } else if (activeZoom === "omikuji" && h.takeOmikuji) {
      h.takeOmikuji.classList.toggle("hidden", state.omikujiTaken);
    } else if (activeZoom === "musubi" && h.tieOmikuji) {
      h.tieOmikuji.classList.toggle("hidden", state.omikujiTied);
    } else if (activeZoom === "mizuhiki" && h.rings) {
      h.rings.forEach((b) => b.classList.toggle("hidden", state.daikichiUnlocked));
      for (let i = 0; i < 4; i += 1) syncMizuhikiRingInPlace(i);
    } else if (activeZoom === "door" && h.offerDaikichi) {
      h.offerDaikichi.classList.toggle("hidden", state.doorOpened);
      h.offerDaikichi.setAttribute(
        "aria-label",
        state.daikichiPlaced ? "鍵が外れた格子引き戸を開ける" : "大凶の掛け札を貼り替える"
      );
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

  // ========== ギミック操作ハンドラ（すべてインプレース更新） ==========
  function handleZoomAction(btn) {
    const action = btn.dataset.action;
    const sel = getSelectedItem();

    switch (action) {
      case "take-omikuji": {
        if (state.omikujiTaken) return;
        if (!addItem("kyo")) return;
        state.omikujiTaken = true;
        Sound.pickup();
        syncWideScenes();
        syncZoomState();
        showToast("『凶おみくじ』を手に入れた", "success");
        scheduleSave();
        return;
      }

      case "tie-omikuji": {
        if (state.omikujiTied) return;
        if (sel !== "kyo") {
          triggerErrorFeedback("ここには結べるものがなさそうだ");
          return;
        }
        const freed = consumeSelected();
        state.omikujiTied = true;
        if (addItem("nose", freed)) {
          state.noseTaken = true;
        }
        Sound.unlock();
        setTimeout(() => Sound.boxOpen(), 130);
        syncWideScenes();
        syncZoomState();
        showToast("赤い線が繋がり『福笑いの鼻』を入手！", "success");
        scheduleSave();
        return;
      }

      case "place-nose": {
        if (state.nosePlaced) return;
        if (sel !== "nose") {
          triggerErrorFeedback("何かが欠けているようだ");
          return;
        }
        consumeSelected();
        state.nosePlaced = true;
        Sound.bonsaiPut();
        syncWideScenes();
        syncZoomState();
        showToast("おかめの顔が揃った", "success");
        scheduleSave();
        return;
      }

      case "take-ema": {
        if (state.emaTaken) return;
        if (!addItem("ema")) return;
        state.emaTaken = true;
        Sound.pickup();
        syncWideScenes();
        syncZoomState();
        showToast("『透かし絵馬』を手に入れた", "success");
        scheduleSave();
        return;
      }

      case "place-ema": {
        if (state.emaPlaced) return;
        if (sel !== "ema") {
          triggerErrorFeedback("手前の桟が空いている");
          return;
        }
        consumeSelected();
        state.emaPlaced = true;
        Sound.slide();
        syncWideScenes();
        syncZoomState();
        showToast("前後の朱線が重なり合った！", "success");
        scheduleSave();
        return;
      }

      case "kozuchi-dial": {
        if (state.kozuchiOpen) return;
        const idx = Number(btn.dataset.idx);
        const nextVal = (state.kozuchiDials[idx] + 1) % 8;
        const candidate = state.kozuchiDials.slice();
        candidate[idx] = nextVal;

        if (candidate.every((v, i) => v === FUKU_SOLUTION[i])) {
          if (state.items.indexOf(null) === -1) {
            triggerErrorFeedback("これ以上は持てない");
            return;
          }
          state.kozuchiDials[idx] = nextVal;
          kozuchiAngles[idx] += 45;
          syncKozuchiDialInPlace(idx);
          state.kozuchiOpen = true;
          addItem("kuroFude");
          state.kuroFudeTaken = true;
          Sound.unlock();
          setTimeout(() => Sound.boxOpen(), 120);
          syncWideScenes();
          syncZoomState();
          showToast("小槌箱が開き『黒墨の筆』を入手！", "success");
          scheduleSave();
          return;
        }

        // 未解錠：DOM再構築なし・transform のみインプレース更新
        state.kozuchiDials[idx] = nextVal;
        kozuchiAngles[idx] += 45;
        syncKozuchiDialInPlace(idx);
        Sound.dial();
        scheduleSave();
        return;
      }

      case "kiri-dial": {
        if (state.kiriOpen) return;
        const idx = Number(btn.dataset.idx);
        const delta = Number(btn.dataset.delta);
        const nextVal = (state.kiriDials[idx] + delta + 10) % 10;
        const candidate = state.kiriDials.slice();
        candidate[idx] = nextVal;

        if (candidate.every((v, i) => v === KIRI_SOLUTION[i])) {
          if (state.items.indexOf(null) === -1) {
            triggerErrorFeedback("これ以上は持てない");
            return;
          }
          state.kiriDials[idx] = nextVal;
          syncKiribakoDialInPlace(idx);
          state.kiriOpen = true;
          addItem("daidai");
          state.daidaiTaken = true;
          Sound.unlock();
          setTimeout(() => Sound.boxOpen(), 120);
          syncWideScenes();
          syncZoomState();
          showToast("四桁桐箱が開き『葉付き橙』を入手！", "success");
          scheduleSave();
          return;
        }

        // 未解錠：DOM再構築なし・backgroundPosition のみインプレース更新
        state.kiriDials[idx] = nextVal;
        syncKiribakoDialInPlace(idx);
        Sound.dial();
        scheduleSave();
        return;
      }

      case "place-daidai": {
        if (state.daidaiPlaced) return;
        if (sel !== "daidai") {
          triggerErrorFeedback("鏡餅のてっぺんが空いている");
          return;
        }
        state.daidaiSlot = consumeSelected();
        state.daidaiPlaced = true;
        if (addItem("kinFude", state.daidaiSlot >= 0 ? state.daidaiSlot : -1)) {
          state.kinFudeTaken = true;
        }
        Sound.bonsaiPut();
        setTimeout(() => Sound.drawerOpen(), 140);
        syncWideScenes();
        syncZoomState();
        showToast("三宝が開き『金墨の筆』を入手！", "success");
        scheduleSave();
        return;
      }

      case "paint-right-eye": {
        if (state.darumaRightEyeBlack) return;
        if (sel !== "kuroFude") {
          triggerErrorFeedback("色と道具が合わないようだ");
          return;
        }
        consumeSelected();
        state.darumaRightEyeBlack = true;
        const both = state.darumaLeftEyeGold && state.darumaRightEyeBlack;
        if (both) {
          Sound.unlock();
          setTimeout(() => Sound.drawerOpen(), 140);
        } else {
          Sound.pickup();
        }
        syncWideScenes();
        syncZoomState();
        showToast(both ? "両目開眼！上の厨子が開いた！" : "右目に黒墨が入った", "success");
        scheduleSave();
        return;
      }

      case "paint-left-eye": {
        if (state.darumaLeftEyeGold) return;
        if (sel !== "kinFude") {
          triggerErrorFeedback("色と道具が合わないようだ");
          return;
        }
        consumeSelected();
        state.darumaLeftEyeGold = true;
        const both = state.darumaLeftEyeGold && state.darumaRightEyeBlack;
        if (both) {
          Sound.unlock();
          setTimeout(() => Sound.drawerOpen(), 140);
        } else {
          Sound.pickup();
        }
        syncWideScenes();
        syncZoomState();
        showToast(both ? "両目開眼！上の厨子が開いた！" : "左目に金墨が入った", "success");
        scheduleSave();
        return;
      }

      case "mizu-ring": {
        if (state.daikichiUnlocked) return;
        const idx = Number(btn.dataset.idx);
        const delta = Number(btn.dataset.delta);
        const len = ENGIMONO_RING.length;
        const nextVal = (state.mizuRings[idx] + delta + len) % len;
        const candidate = state.mizuRings.slice();
        candidate[idx] = nextVal;

        if (candidate.every((v, i) => v === MIZU_SOLUTION[i])) {
          if (state.items.indexOf(null) === -1) {
            triggerErrorFeedback("これ以上は持てない");
            return;
          }
          state.mizuRings[idx] = nextVal;
          syncMizuhikiRingInPlace(idx);
          state.daikichiUnlocked = true;
          addItem("daikichi");
          state.daikichiTaken = true;
          Sound.unlock();
          setTimeout(() => Sound.boxOpen(), 120);
          syncWideScenes();
          syncZoomState();
          showToast("奉納箱が開き『特大《大吉》』を入手！", "success");
          scheduleSave();
          return;
        }

        // 未解錠：DOM再構築なし・backgroundPosition のみインプレース更新
        state.mizuRings[idx] = nextVal;
        syncMizuhikiRingInPlace(idx);
        Sound.dial();
        scheduleSave();
        return;
      }

      case "offer-daikichi": {
        if (state.doorOpened) return;
        // Step 2: 大吉を飾ったあとの引き戸タップ → 戸を開く
        if (state.daikichiPlaced) {
          openShrineDoor();
          return;
        }
        // Step 1: 特大《大吉》を飾る（自動クリア遷移しない）
        if (sel !== "daikichi") {
          Sound.doorLocked();
          showToast("大凶の札は固く掛かっている", "error");
          return;
        }
        consumeSelected();
        state.daikichiPlaced = true;
        Sound.unlock();
        syncWideScenes();
        syncZoomState();
        showToast("『特大《大吉》』を飾った！カタンと格子戸の鍵が外れた。", "success", 2400);
        scheduleSave();
        return;
      }

      default:
        return;
    }
  }

  // ========== 3段階脱出：Step 2 開門 ＆ Step 3 クリア ==========
  function openShrineDoor() {
    if (!state.daikichiPlaced || state.doorOpened) return;
    state.doorOpened = true;
    Sound.doorOpen();
    if (activeZoom) closeZoom(false);
    if (state.scene !== "C") setScene("C", false);
    syncWideScenes();
    setMessage("格子引き戸が開いた！外の境内へ出よう。", true);
    scheduleSave();
  }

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

  // ========== 段階ヒント（ネタバレ抑制・現在進行に応じた優しい誘導） ==========
  function getHintStages() {
    if (!state.omikujiTaken) {
      return [
        "まずは『引き戸・水引』の左下にある六角おみくじ筒をよく調べてみましょう。",
        "おみくじ筒の口から飛び出ている『大凶』の紙をタップすると手に入れられます。"
      ];
    }
    if (!state.omikujiTied) {
      return [
        "手に入れた『凶おみくじ』を結べそうな場所が、『引き戸・水引』の左上にあります。",
        "『凶おみくじ』を選んだ状態で、おみくじ結び掛けの中央の空き枠をタップして結びましょう。"
      ];
    }
    if (!state.nosePlaced) {
      return [
        "手に入れた『福笑いの鼻』は、『畳・床の間』の壁掛け福笑い額に収まりそうです。",
        "壁掛け福笑い額を拡大し、『福笑いの鼻』を選んで中央の点線位置をタップしましょう。"
      ];
    }
    if (!state.kozuchiOpen) {
      return [
        "完成した福笑いの各木コマには、朱色の三角つまみ『▲』が付いています。向きを『だるま・絵馬』の打ち出の小槌箱へ入力しましょう。",
        "上から順ではなく、『引き戸・水引』のおみくじ結び掛けで繋がった赤い線の順路（●眉 → 口 → 目 → ◎鼻）で向きを並べます。",
        "眉(↗) → 口(↑) → 目(←) → 鼻(↘) の順に、小槌箱の4つの矢印を『↗・↑・←・↘』に合わせましょう。"
      ];
    }
    if (!state.emaTaken) {
      return [
        "『畳・床の間』の左にある床の間もよく調べてみましょう。鏡餅の左側に何か立て掛けてあります。",
        "鏡餅と床の間を拡大し、左の木製皿立てに置かれた『透かし絵馬』を手に入れましょう。"
      ];
    }
    if (!state.emaPlaced) {
      return [
        "手に入れた『透かし絵馬』は、『だるま・絵馬』の右上にある横4枠の連絵馬掛けに重ねられそうです。",
        "連絵馬掛けを拡大し、『透かし絵馬』を選んで手前に重ね掛けしましょう。"
      ];
    }
    if (!state.kiriOpen) {
      return [
        "連絵馬が重なって4つの赤い数字が浮かび上がりました。それぞれの枠の下にある赤い丸（●）の数に注目してみましょう。",
        "連絵馬の赤い丸の数は左から『●(4)・●●●(2)・●●(7)・●●●●(9)』です。四桁桐箱の丸の数（●→●●→●●●→●●●●）の順に並べ替えましょう。",
        "丸の数1〜4の順に並べ替えて、四桁桐箱の4つの数字を左から『4・7・2・9』に合わせましょう。"
      ];
    }
    if (!state.daidaiPlaced) {
      return [
        "手に入れた『葉付き橙』を飾れそうな場所が『畳・床の間』にあります。",
        "『畳・床の間』の鏡餅を拡大し、『葉付き橙』を選んでてっぺんに供えましょう。"
      ];
    }
    if (!state.darumaRightEyeBlack || !state.darumaLeftEyeGold) {
      return [
        "『だるま・絵馬』の開運大だるまの足元にある木札をよく読んでみましょう。",
        "木札の『左に金、右に黒。両目にて開運』に従い、向かって左目に『金墨の筆』、右目に『黒墨の筆』を使いましょう。"
      ];
    }
    if (!state.daikichiUnlocked) {
      return [
        "だるま真上の厨子が開き、4つの色と形の木札が現れました。『引き戸・水引』の飾り水引ボードと見比べてみましょう。",
        "厨子木札の『翠■ → 紅● → 白▲ → 金◆』を、交差する飾り水引の紐で右側の縁起物まで辿ります。",
        "翠■→亀、紅●→鯛、白▲→扇、金◆→鶴です。4つの回転輪を左から『亀・鯛・扇・鶴』に合わせましょう。"
      ];
    }
    if (!state.daikichiPlaced) {
      return [
        "『特大《大吉》』を手に入れました！『引き戸・水引』の右上にある格子引き戸の掛け札を見てみましょう。",
        "『特大《大吉》』を選んだ状態で、『大凶』の掛け札をタップして掛け替えましょう！"
      ];
    }
    if (!state.doorOpened) {
      return [
        "『特大《大吉》』を飾って格子引き戸の鍵が外れました。引き戸をタップして開けましょう。"
      ];
    }
    return [
      "格子引き戸が開きました！開いた引き戸をタップして外の境内へ出ましょう！"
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
    if (doorSoundTimer) { clearTimeout(doorSoundTimer); doorSoundTimer = null; }
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; }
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
    resetKozuchiAnglesFromState();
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
      setMessage("午前10時15分。『大凶』が出て格子戸が閉まってしまった。辺りを調べてみよう。", false);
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

  // 拡大復帰：[もどる] ボタン ＋ 下部バー左右余白 ＋ ステージ上下左右余白
  stageZoomCloseBar.addEventListener("click", () => closeZoom(true));
  zoomBackWrap.addEventListener("click", (ev) => {
    if (ev.target === zoomBackWrap) closeZoom(true);
  });
  stageWrapper.addEventListener("click", (ev) => {
    if (ev.target === stageWrapper && activeZoom) closeZoom(true);
  });

  // 引き図ホットスポット → 拡大ビュー（引き戸は開門/脱出の3段階対応）
  document.querySelectorAll(".hotspot[data-open]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.open;
      if (target === "door") {
        if (state.doorOpened) {
          Sound.doorOpen();
          triggerClear();
          return;
        }
        if (state.daikichiPlaced) {
          openShrineDoor();
          return;
        }
      }
      Sound.tap();
      openZoom(target);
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
      setMessage(`『${ITEM_META[itemId].fullName}』を選択中。もう一度タップで詳細確認。`, false);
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

  // クリア画面：結果コピー・リプレイ
  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `『AM 10:15 の開運おみくじ堂』を脱出した！（TIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}）\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/1015/";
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
    quickActions: [
      {
        label: "初期リセット",
        run() {
          startGame(false);
        }
      },
      {
        label: "G1 結び完了",
        run() {
          state.omikujiTaken = true;
          state.omikujiTied = true;
          state.noseTaken = true;
          if (!state.items.includes("nose") && !state.nosePlaced) addItem("nose");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G2 小槌解錠",
        run() {
          state.nosePlaced = true;
          state.kozuchiDials = FUKU_SOLUTION.slice();
          resetKozuchiAnglesFromState();
          state.kozuchiOpen = true;
          state.kuroFudeTaken = true;
          if (!state.items.includes("kuroFude") && !state.darumaRightEyeBlack) addItem("kuroFude");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G3 桐箱+橙済",
        run() {
          state.emaTaken = true;
          state.emaPlaced = true;
          state.kiriDials = KIRI_SOLUTION.slice();
          state.kiriOpen = true;
          state.daidaiTaken = true;
          state.daidaiPlaced = true;
          state.kinFudeTaken = true;
          if (!state.items.includes("kinFude") && !state.darumaLeftEyeGold) addItem("kinFude");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G4 両目開眼",
        run() {
          state.darumaLeftEyeGold = true;
          state.darumaRightEyeBlack = true;
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G5 大吉入手",
        run() {
          state.mizuRings = MIZU_SOLUTION.slice();
          state.daikichiUnlocked = true;
          state.daikichiTaken = true;
          if (!state.items.includes("daikichi")) addItem("daikichi");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "4枠満杯テスト",
        run() {
          state.items = ["kyo", "nose", "ema", "daidai"];
          state.selectedSlot = 0;
          renderInventory();
        }
      },
      {
        label: "大吉飾済(開門前)",
        run() {
          state.daikichiUnlocked = true;
          state.daikichiTaken = true;
          state.daikichiPlaced = true;
          state.doorOpened = false;
          closeZoom(false);
          setScene("C", false);
          syncWideScenes();
        }
      },
      {
        label: "開門済(脱出前)",
        run() {
          state.daikichiPlaced = true;
          state.doorOpened = true;
          closeZoom(false);
          setScene("C", false);
          syncWideScenes();
        }
      },
      {
        label: "クリア画面",
        run() {
          state.daikichiPlaced = true;
          state.doorOpened = true;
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
  resetKozuchiAnglesFromState();
  syncWideScenes();
  renderInventory();
  preloadTier1();
})();
