// AM 9:10 の植物園グラスハウス — 本番実装（スマホ縦 3:4・manifest.json 厳密座標・インプレース DOM 更新）
(() => {
  "use strict";

  const SAVE_KEY = "escape_hours_0910_v1";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/0910/";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  // 正解定数（総当たり耐性 10,000 + 1,296 + 1,296 = 12,592 通り）
  // G1 標本引き出し 10進×4連：片翅のみ金星 ★1→★2→★3→★4 ＝ [7, 3, 9, 4]
  const DRAWER_SOLUTION = [7, 3, 9, 4];
  // G4 ボタニカル陶板パネル 6種×4連（4押下目のみ判定）：花弁少なき順 3弁→4弁→5弁→6弁 ＝ [sun, drop, moon, star]
  const TILES_SOLUTION = ["sun", "drop", "moon", "star"];
  // G5 ワーディアンケース 6葉脈×4連：木箱内蓋 [Ⅱ→Ⅳ→Ⅰ→Ⅲ] ＝ [掌状脈(1), 平行脈(3), 扇脈(0), 羽状脈(2)]
  const VEIN_LABELS = ["扇脈", "掌状脈", "羽状脈", "平行脈", "車輪脈", "格子脈"];
  const WARDIAN_SOLUTION = [1, 3, 0, 2];

  // assets/layers/manifest.json の厳密定義（全座標の単一ソース）
  const CROPS = {
    "zoom-door":        { scene: "scene-a", x: 2.0,  y: 39.0, w: 46.0, h: 46.0, file: "assets/zoom-door.webp" },
    "zoom-pots":        { scene: "scene-a", x: 50.0, y: 30.5, w: 50.0, h: 50.0, file: "assets/zoom-pots.webp" },
    "zoom-butterflies": { scene: "scene-b", x: 5.0,  y: 17.0, w: 46.0, h: 46.0, file: "assets/zoom-butterflies.webp" },
    "zoom-drawer":      { scene: "scene-b", x: 19.2, y: 66.5, w: 16.0, h: 16.0, file: "assets/zoom-drawer.webp" },
    "zoom-herbarium":   { scene: "scene-b", x: 44.064, y: 18.664, w: 62.671, h: 62.671, file: "assets/zoom-herbarium.webp" },
    "zoom-tiles":       { scene: "scene-c", x: 6.0,  y: 20.0, w: 41.5, h: 41.5, file: "assets/zoom-tiles.webp" },
    "zoom-wardian":     { scene: "scene-c", x: 50.5, y: 15.0, w: 46.0, h: 46.0, file: "assets/zoom-wardian.webp" },
    "zoom-sink":        { scene: "scene-c", x: 0.0,  y: 50.0, w: 50.0, h: 50.0, file: "assets/zoom-sink.webp" },
    "zoom-vinebox":     { scene: "scene-c", x: 52.0, y: 55.0, w: 45.0, h: 45.0, file: "assets/zoom-vinebox.webp" },
    "zoom-notebook":    { scene: "scene-c", x: 56.5, y: 89.5, w: 35.0, h: 10.0, file: "assets/zoom-notebook.webp" }
  };

  const LAYER_MANIFEST = {
    "layer-a-door-open":      { file: "assets/layers/layer-a-door-open.webp",      scene: "scene-a", x: 6.535,  y: 13.271, w: 41.553, h: 71.49  },
    "layer-a-pots-bloom":     { file: "assets/layers/layer-a-pots-bloom.webp",     scene: "scene-a", x: 51.319, y: 42.656, w: 47.639, h: 26.302 },
    "layer-b-drawer-open":    { file: "assets/layers/layer-b-drawer-open.webp",    scene: "scene-b", x: 1.684,  y: 67.658, w: 50.428, h: 18.664 },
    "layer-b-slide-lit":      { file: "assets/layers/layer-b-slide-lit.webp",      scene: "scene-b", x: 76.113, y: 41.866, w: 15.04,  h: 16.717 },
    "layer-c-tiles-lamp-1":   { file: "assets/layers/layer-c-tiles-lamp-1.webp",   scene: "scene-c", x: 11.501, y: 27.504, w: 6.935,  h: 5.201  },
    "layer-c-tiles-lamp-2":   { file: "assets/layers/layer-c-tiles-lamp-2.webp",   scene: "scene-c", x: 19.207, y: 27.504, w: 6.935,  h: 5.201  },
    "layer-c-tiles-lamp-3":   { file: "assets/layers/layer-c-tiles-lamp-3.webp",   scene: "scene-c", x: 26.941, y: 27.504, w: 6.935,  h: 5.201  },
    "layer-c-tiles-lamp-4":   { file: "assets/layers/layer-c-tiles-lamp-4.webp",   scene: "scene-c", x: 34.76,  y: 27.504, w: 6.935,  h: 5.201  },
    "layer-c-tiles-open":     { file: "assets/layers/layer-c-tiles-open.webp",     scene: "scene-c", x: 9.874,  y: 48.673, w: 26.256, h: 10.188 },
    "layer-c-vinebox-open":   { file: "assets/layers/layer-c-vinebox-open.webp",   scene: "scene-c", x: 49.971, y: 62.222, w: 49.087, h: 26.177 },
    "layer-c-wardian-handle": { file: "assets/layers/layer-c-wardian-handle.webp", scene: "scene-c", x: 67.894, y: 50.064, w: 12.043, h: 5.993  },
    "layer-c-wardian-open":   { file: "assets/layers/layer-c-wardian-open.webp",   scene: "scene-c", x: 53.282, y: 14.961, w: 39.954, h: 22.795 },
    "layer-c-can":            { file: "assets/layers/layer-c-can.webp",            scene: "scene-c", x: 23.63,  y: 71.41,  w: 21.8,   h: 11.6   }
  };

  const DRAWER_WINDOWS = [
    { scene: "scene-b", x: 22.232, y: 73.545, w: 1.655, h: 1.926 },
    { scene: "scene-b", x: 24.971, y: 73.545, w: 1.655, h: 1.926 },
    { scene: "scene-b", x: 27.74,  y: 73.545, w: 1.655, h: 1.926 },
    { scene: "scene-b", x: 30.479, y: 73.545, w: 1.655, h: 1.926 }
  ];

  const TILE_BUTTON_RECTS = {
    sun:    { scene: "scene-c", x: 12.1, y: 33.8, w: 8.7, h: 6.5, label: "太陽の陶板ボタン" },
    drop:   { scene: "scene-c", x: 22.3, y: 33.8, w: 8.7, h: 6.5, label: "雫の陶板ボタン" },
    moon:   { scene: "scene-c", x: 32.5, y: 33.8, w: 8.7, h: 6.5, label: "三日月の陶板ボタン" },
    star:   { scene: "scene-c", x: 12.1, y: 41.5, w: 8.7, h: 6.5, label: "星の陶板ボタン" },
    wind:   { scene: "scene-c", x: 22.3, y: 41.5, w: 8.7, h: 6.5, label: "風の陶板ボタン" },
    sprout: { scene: "scene-c", x: 32.5, y: 41.5, w: 8.7, h: 6.5, label: "双葉の陶板ボタン" }
  };
  const TILE_DOOR_RECT = { scene: "scene-c", x: 18.5, y: 49.6, w: 16.3, h: 8.3 };

  const WARDIAN_WINDOWS = [
    { scene: "scene-c", x: 58.818, y: 42.658, w: 4.309, h: 5.586 },
    { scene: "scene-c", x: 67.009, y: 42.658, w: 4.338, h: 5.608 },
    { scene: "scene-c", x: 75.314, y: 42.658, w: 4.281, h: 5.608 },
    { scene: "scene-c", x: 83.476, y: 42.637, w: 4.338, h: 5.629 }
  ];

  const SINK_RECTS = {
    faucet:  { scene: "scene-c", x: 9.8,  y: 63.2, w: 10.2, h: 16.4 },
    canSpot: { scene: "scene-c", x: 26.0, y: 67.0, w: 22.0, h: 19.0 }
  };

  const VINEBOX_CLOSED_RECT = { scene: "scene-c", x: 57.5, y: 72.8, w: 32.0, h: 12.4 };

  // optimize_assets.py 自動置換・プルーニング防止のため全配信アセットを明示列挙
  const ASSET_LIST = [
    "assets/title-bg.webp",
    "assets/scene-a.webp",
    "assets/scene-b.webp",
    "assets/scene-c.webp",
    "assets/zoom-door.webp",
    "assets/zoom-pots.webp",
    "assets/zoom-butterflies.webp",
    "assets/zoom-drawer.webp",
    "assets/zoom-herbarium.webp",
    "assets/zoom-tiles.webp",
    "assets/zoom-wardian.webp",
    "assets/zoom-sink.webp",
    "assets/zoom-vinebox.webp",
    "assets/zoom-notebook.webp",
    "assets/layers/layer-a-door-open.webp",
    "assets/layers/layer-a-pots-bloom.webp",
    "assets/layers/layer-b-drawer-open.webp",
    "assets/layers/layer-b-slide-lit.webp",
    "assets/layers/layer-c-can.webp",
    "assets/layers/layer-c-tiles-lamp-1.webp",
    "assets/layers/layer-c-tiles-lamp-2.webp",
    "assets/layers/layer-c-tiles-lamp-3.webp",
    "assets/layers/layer-c-tiles-lamp-4.webp",
    "assets/layers/layer-c-tiles-open.webp",
    "assets/layers/layer-c-vinebox-open.webp",
    "assets/layers/layer-c-wardian-handle.webp",
    "assets/layers/layer-c-wardian-open.webp",
    "assets/layers/dial-digits.webp",
    "assets/layers/ring-veins.webp",
    "assets/item-can-empty.webp",
    "assets/item-can-water.webp",
    "assets/item-shears.webp",
    "assets/item-leaf-slide.webp",
    "assets/item-wardian-handle.webp",
    "assets/item-conservatory-key.webp"
  ];

  const SCENES = {
    A: { id: "scene-a", code: "01", name: "正面扉・花台" },
    B: { id: "scene-b", code: "02", name: "ボタニカル標本壁" },
    C: { id: "scene-c", code: "03", name: "シンク・標本作業壁" }
  };
  const SCENE_ORDER = ["A", "B", "C"];

  const ITEM_META = {
    "can-empty": {
      name: "空のジョウロ",
      fullName: "真鍮の細口ジョウロ（空）",
      img: "assets/item-can-empty.webp",
      desc: "アンティーク調の細口ジョウロ。中身は空っぽだ。蛇口で水を汲めそうだ。"
    },
    "can-water": {
      name: "水入りジョウロ",
      fullName: "水入りの真鍮ジョウロ",
      img: "assets/item-can-water.webp",
      desc: "冷たい水をたっぷり汲んだ真鍮のジョウロ。乾いた鉢花に水やりできそうだ。"
    },
    shears: {
      name: "剪定バサミ",
      fullName: "真鍮の剪定バサミ",
      img: "assets/item-shears.webp",
      desc: "よく手入れされた真鍮の剪定バサミ。太い枯れ蔓もすっきり切れそうだ。"
    },
    "leaf-slide": {
      name: "葉脈スライド",
      fullName: "葉脈標本スライド",
      img: "assets/item-leaf-slide.webp",
      desc: "ガラスに挟まれた楕円形の押し葉標本。暗くて手元では葉脈の模様が見えない。強い光に透かしてみたい。"
    },
    "wardian-handle": {
      name: "温室ハンドル",
      fullName: "真鍮の温室ハンドル",
      img: "assets/item-wardian-handle.webp",
      desc: "六角形の差し込み軸が付いた真鍮ハンドル。小さなガラス温室の鍵箱に取り付けられそうだ。"
    },
    "conservatory-key": {
      name: "正面扉の本鍵",
      fullName: "温室正面扉の真鍮本鍵",
      img: "assets/item-conservatory-key.webp",
      desc: "植物園の紋様が刻まれた重厚な真鍮の本鍵。白鉄アーチの正面ガラス扉を開けられそうだ。"
    }
  };

  const ZOOM_CONFIGS = {
    door: {
      cropKey: "zoom-door",
      layers: ["layer-a-door-open"],
      warm: ["assets/zoom-door.webp", "assets/layers/layer-a-door-open.webp"]
    },
    pots: {
      cropKey: "zoom-pots",
      layers: ["layer-a-pots-bloom"],
      warm: ["assets/zoom-pots.webp", "assets/layers/layer-a-pots-bloom.webp"]
    },
    butterflies: {
      cropKey: "zoom-butterflies",
      layers: [],
      warm: ["assets/zoom-butterflies.webp"]
    },
    drawer: {
      cropKey: "zoom-drawer",
      layers: ["layer-b-drawer-open"],
      warm: ["assets/zoom-drawer.webp", "assets/layers/layer-b-drawer-open.webp", "assets/layers/dial-digits.webp"]
    },
    herbarium: {
      cropKey: "zoom-herbarium",
      layers: ["layer-b-slide-lit"],
      warm: ["assets/zoom-herbarium.webp", "assets/layers/layer-b-slide-lit.webp"]
    },
    tiles: {
      cropKey: "zoom-tiles",
      layers: [
        "layer-c-tiles-lamp-1",
        "layer-c-tiles-lamp-2",
        "layer-c-tiles-lamp-3",
        "layer-c-tiles-lamp-4",
        "layer-c-tiles-open"
      ],
      warm: [
        "assets/zoom-tiles.webp",
        "assets/layers/layer-c-tiles-lamp-1.webp",
        "assets/layers/layer-c-tiles-lamp-2.webp",
        "assets/layers/layer-c-tiles-lamp-3.webp",
        "assets/layers/layer-c-tiles-lamp-4.webp",
        "assets/layers/layer-c-tiles-open.webp"
      ]
    },
    wardian: {
      cropKey: "zoom-wardian",
      layers: ["layer-c-wardian-handle", "layer-c-wardian-open"],
      warm: [
        "assets/zoom-wardian.webp",
        "assets/layers/layer-c-wardian-handle.webp",
        "assets/layers/layer-c-wardian-open.webp",
        "assets/layers/ring-veins.webp"
      ]
    },
    sink: {
      cropKey: "zoom-sink",
      layers: ["layer-c-can"],
      warm: ["assets/zoom-sink.webp", "assets/layers/layer-c-can.webp"]
    },
    vinebox: {
      cropKey: "zoom-vinebox",
      layers: ["layer-c-vinebox-open"],
      warm: ["assets/zoom-vinebox.webp", "assets/layers/layer-c-vinebox-open.webp", "assets/zoom-notebook.webp"]
    },
    notebook: {
      cropKey: "zoom-notebook",
      layers: [],
      warm: ["assets/zoom-notebook.webp"]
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
      // ルートA：標本観察手帖（場面C）＋ 蝶の標本 → 標本引き出し → 蔓の木箱 → 葉脈ボード
      notebookRead: false,
      drawerDials: [0, 0, 0, 0],
      drawerPending: false,
      drawerUnlocked: false,
      vineCut: false,
      vinePending: false,
      slidePlaced: false,
      // ルートB：シンクジョウロ → 水汲み → 乾燥花4鉢 → ボタニカル陶板パネル
      canTaken: false,
      potsWatered: false,
      tileSeq: [],
      tilesPending: false,
      tilesUnlocked: false,
      // 合流 G5：ワーディアンケース → 正面扉解錠
      handlePlaced: false,
      wardianDials: [0, 0, 0, 0],
      wardianPending: false,
      wardianUnlocked: false,
      doorUnlocked: false
    };
  }

  let state = defaultState();
  let activeZoom = null;
  let zoomRefs = null;
  let tileChecking = false;

  let timerHandle = null;
  let saveTimer = null;
  let toastTimer = null;
  let flashTimer = null;
  let shakeTimer = null;
  let tileResetTimer = null;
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
  const btnPostX = $("btn-post-x");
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

  // 引き図常駐レイヤー＆ウィジェット参照
  const wideLayers = {
    "layer-a-door-open":      $("wide-layer-a-door-open"),
    "layer-a-pots-bloom":     $("wide-layer-a-pots-bloom"),
    "layer-b-drawer-open":    $("wide-layer-b-drawer-open"),
    "layer-b-slide-lit":      $("wide-layer-b-slide-lit"),
    "layer-c-tiles-lamp-1":   $("wide-layer-c-tiles-lamp-1"),
    "layer-c-tiles-lamp-2":   $("wide-layer-c-tiles-lamp-2"),
    "layer-c-tiles-lamp-3":   $("wide-layer-c-tiles-lamp-3"),
    "layer-c-tiles-lamp-4":   $("wide-layer-c-tiles-lamp-4"),
    "layer-c-tiles-open":     $("wide-layer-c-tiles-open"),
    "layer-c-wardian-handle": $("wide-layer-c-wardian-handle"),
    "layer-c-wardian-open":   $("wide-layer-c-wardian-open"),
    "layer-c-can":            $("wide-layer-c-can"),
    "layer-c-vinebox-open":   $("wide-layer-c-vinebox-open")
  };

  const wideDrawerEls = [0, 1, 2, 3].map((i) => $(`wide-drawer-${i}`));
  const wideWardianEls = [0, 1, 2, 3].map((i) => $(`wide-wardian-${i}`));

  // ========== 単一ソース座標変換ヘルパ（0px 一致保証） ==========
  function mapRectToView(rect, viewKey) {
    if (!viewKey || viewKey === rect.scene) {
      return { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    }
    const crop = CROPS[viewKey];
    if (!crop) return { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    return {
      x: ((rect.x - crop.x) / crop.w) * 100,
      y: ((rect.y - crop.y) / crop.h) * 100,
      w: (rect.w / crop.w) * 100,
      h: (rect.h / crop.h) * 100
    };
  }

  function placeInView(el, rect, viewKey) {
    if (!el || !rect) return;
    const mapped = mapRectToView(rect, viewKey);
    el.style.left = `${mapped.x.toFixed(4)}%`;
    el.style.top = `${mapped.y.toFixed(4)}%`;
    el.style.width = `${mapped.w.toFixed(4)}%`;
    el.style.height = `${mapped.h.toFixed(4)}%`;
  }

  function initStaticPlacements() {
    Object.keys(wideLayers).forEach((lid) => {
      const el = wideLayers[lid];
      const def = LAYER_MANIFEST[lid];
      if (el && def) placeInView(el, def, def.scene);
    });
    wideDrawerEls.forEach((el, i) => placeInView(el, DRAWER_WINDOWS[i], "scene-b"));
    wideWardianEls.forEach((el, i) => placeInView(el, WARDIAN_WINDOWS[i], "scene-c"));

    const clearDoorEl = $("clear-door-overlay");
    const clearPotsEl = $("clear-pots-overlay");
    if (clearDoorEl) placeInView(clearDoorEl, LAYER_MANIFEST["layer-a-door-open"], "scene-a");
    if (clearPotsEl) placeInView(clearPotsEl, LAYER_MANIFEST["layer-a-pots-bloom"], "scene-a");
  }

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
      "assets/scene-a.webp",
      "assets/scene-b.webp",
      "assets/scene-c.webp",
      "assets/layers/layer-c-can.webp",
      "assets/layers/dial-digits.webp",
      "assets/layers/ring-veins.webp"
    ]);
  }

  function preloadBackground() {
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    let idx = 0;
    function step() {
      if (idx >= ASSET_LIST.length) return;
      warmImages(ASSET_LIST.slice(idx, idx + 3));
      idx += 3;
      setTimeout(step, 150);
    }
    setTimeout(step, 240);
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
      if (!Array.isArray(merged.drawerDials) || merged.drawerDials.length !== 4) merged.drawerDials = [0, 0, 0, 0];
      if (!Array.isArray(merged.wardianDials) || merged.wardianDials.length !== 4) merged.wardianDials = [0, 0, 0, 0];
      if (!Array.isArray(merged.tileSeq)) merged.tileSeq = [];
      if (merged.tileSeq.length >= 4 && !merged.tilesUnlocked && !merged.tilesPending) merged.tileSeq = [];
      if (!SCENES[merged.scene]) merged.scene = "A";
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
    const label = isMuted ? "♪ OFF" : "♪ ON";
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

  // ========== インベントリ（4枠・同一スロット置換・満杯保護） ==========
  function getSelectedItem() {
    if (state.selectedSlot < 0 || state.selectedSlot > 3) return null;
    return state.items[state.selectedSlot] || null;
  }

  function hasInventorySpace() {
    return state.items.indexOf(null) !== -1;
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

  function replaceItem(oldId, newId) {
    const idx = state.items.indexOf(oldId);
    if (idx === -1) return addItem(newId);
    state.items[idx] = newId;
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
        btn.setAttribute("aria-label", meta.fullName);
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

  // ========== スプライト背景位置（2×5 数字 / 2×3 葉脈） ==========
  function digitBgPos(val) {
    const v = ((val % 10) + 10) % 10;
    const col = v % 2;
    const row = Math.floor(v / 2);
    return `${col * 100}% ${row * 25}%`;
  }

  function veinBgPos(val) {
    const len = VEIN_LABELS.length;
    const v = ((val % len) + len) % len;
    const col = v % 2;
    const row = Math.floor(v / 2);
    return `${col * 100}% ${row * 50}%`;
  }

  // ========== インプレース更新（引き図＆拡大図同期） ==========
  function syncDrawerDialInPlace(idx) {
    const val = state.drawerDials[idx];
    const pos = digitBgPos(val);
    if (wideDrawerEls[idx]) {
      wideDrawerEls[idx].style.backgroundPosition = pos;
      wideDrawerEls[idx].classList.toggle("hidden", state.drawerUnlocked);
    }
    if (activeZoom === "drawer" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.backgroundPosition = pos;
      zoomRefs.widgets[idx].classList.toggle("hidden", state.drawerUnlocked);
    }
    if (activeZoom === "drawer" && zoomRefs && zoomRefs.hits.dialPairs && zoomRefs.hits.dialPairs[idx]) {
      const pair = zoomRefs.hits.dialPairs[idx];
      pair.up.setAttribute("aria-label", `引き出し${idx + 1}桁目を増やす（現在 ${val}）`);
      pair.down.setAttribute("aria-label", `引き出し${idx + 1}桁目を減らす（現在 ${val}）`);
    }
  }

  function syncWardianDialInPlace(idx) {
    const val = state.wardianDials[idx];
    const pos = veinBgPos(val);
    const label = VEIN_LABELS[val] || "";
    if (wideWardianEls[idx]) {
      wideWardianEls[idx].style.backgroundPosition = pos;
    }
    if (activeZoom === "wardian" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.backgroundPosition = pos;
    }
    if (activeZoom === "wardian" && zoomRefs && zoomRefs.hits.dials && zoomRefs.hits.dials[idx]) {
      zoomRefs.hits.dials[idx].setAttribute("aria-label", `葉脈輪${idx + 1}を回す（現在 ${label}）`);
    }
  }

  function isLayerVisible(layerId) {
    switch (layerId) {
      case "layer-a-door-open":      return state.doorUnlocked;
      case "layer-a-pots-bloom":     return state.potsWatered;
      case "layer-b-drawer-open":    return state.drawerUnlocked;
      case "layer-b-slide-lit":      return state.slidePlaced;
      case "layer-c-tiles-lamp-1":   return state.tilesUnlocked || state.tilesPending || state.tileSeq.length >= 1;
      case "layer-c-tiles-lamp-2":   return state.tilesUnlocked || state.tilesPending || state.tileSeq.length >= 2;
      case "layer-c-tiles-lamp-3":   return state.tilesUnlocked || state.tilesPending || state.tileSeq.length >= 3;
      case "layer-c-tiles-lamp-4":   return state.tilesUnlocked || state.tilesPending || state.tileSeq.length >= 4;
      case "layer-c-tiles-open":     return state.tilesUnlocked;
      case "layer-c-wardian-handle": return state.handlePlaced;
      case "layer-c-wardian-open":   return state.wardianUnlocked;
      case "layer-c-can":            return !state.canTaken;
      case "layer-c-vinebox-open":   return state.vineCut;
      default: return false;
    }
  }

  function syncWideScenes() {
    Object.keys(wideLayers).forEach((lid) => {
      const el = wideLayers[lid];
      if (el) el.classList.toggle("hidden", !isLayerVisible(lid));
    });
    for (let i = 0; i < 4; i += 1) {
      syncDrawerDialInPlace(i);
      syncWardianDialInPlace(i);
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
    if (opts.style) btn.style.cssText = opts.style;
    if (opts.rect && opts.viewKey) placeInView(btn, opts.rect, opts.viewKey);
    btn.setAttribute("aria-label", opts.label);
    btn.dataset.action = opts.action;
    if (opts.idx !== undefined) btn.dataset.idx = String(opts.idx);
    if (opts.delta !== undefined) btn.dataset.delta = String(opts.delta);
    if (opts.tileId !== undefined) btn.dataset.tileId = opts.tileId;
    if (opts.devId) btn.dataset.devId = opts.devId;
    if (opts.devLabel) btn.dataset.devLabel = opts.devLabel;
    return btn;
  }

  function mountZoom(zoomId) {
    const cfg = ZOOM_CONFIGS[zoomId];
    if (!cfg) return;
    const cropKey = cfg.cropKey;
    const crop = CROPS[cropKey];
    warmImages(cfg.warm);

    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    baseImg.src = crop.file;
    baseImg.alt = "";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const layersMap = {};
    cfg.layers.forEach((lid) => {
      const def = LAYER_MANIFEST[lid];
      const im = document.createElement("img");
      im.className = "layer-img";
      im.src = def.file;
      placeInView(im, def, cropKey);
      im.alt = "";
      im.draggable = false;
      box.appendChild(im);
      layersMap[lid] = im;
    });

    const widgets = [];
    const hits = {};

    if (zoomId === "door") {
      const bDoor = createHitButton({
        action: "unlock-door",
        style: "left:16%; top:14%; width:68%; height:72%;",
        label: "正面ガラス扉の真鍮シリンダー錠",
        devId: "ZDOR1",
        devLabel: "正面扉・鍵穴"
      });
      box.appendChild(bDoor);
      hits.door = bDoor;
    } else if (zoomId === "pots") {
      const bPots = createHitButton({
        action: "water-pots",
        style: "left:4%; top:24%; width:92%; height:54%;",
        label: "乾燥花4鉢と素焼き受け皿",
        devId: "ZPOT1",
        devLabel: "乾燥花4鉢"
      });
      box.appendChild(bPots);
      hits.pots = bPots;
    } else if (zoomId === "butterflies") {
      // 観察専用（ネタバレ文・誤操作ヒットなし）
    } else if (zoomId === "drawer") {
      // 4桁真鍮ドラム錠（375×667・390×844 両方で >=48×48px・水平隙間 >=10.7px・垂直隙間 >=73px）
      hits.dials = [];
      hits.dialPairs = [];
      DRAWER_WINDOWS.forEach((winRect, i) => {
        const mapped = mapRectToView(winRect, cropKey);
        const cx = mapped.x + mapped.w / 2;

        const dEl = document.createElement("div");
        dEl.className = "widget-digit";
        placeInView(dEl, winRect, cropKey);
        dEl.style.backgroundPosition = digitBgPos(state.drawerDials[i]);
        dEl.setAttribute("aria-hidden", "true");
        box.appendChild(dEl);
        widgets.push(dEl);

        const btnW = 14.0;
        const leftPct = (cx - btnW / 2).toFixed(2);
        const bUp = createHitButton({
          action: "drawer-dial",
          idx: i,
          delta: 1,
          guided: true,
          style: `left:${leftPct}%; top:28.0%; width:${btnW}%; height:10.5%;`,
          label: `引き出し${i + 1}桁目を増やす（現在 ${state.drawerDials[i]}）`,
          devId: `ZDR${i + 1}U`,
          devLabel: `桁${i + 1}上`
        });
        const bDown = createHitButton({
          action: "drawer-dial",
          idx: i,
          delta: -1,
          guided: true,
          style: `left:${leftPct}%; top:58.2%; width:${btnW}%; height:10.5%;`,
          label: `引き出し${i + 1}桁目を減らす（現在 ${state.drawerDials[i]}）`,
          devId: `ZDR${i + 1}D`,
          devLabel: `桁${i + 1}下`
        });
        box.appendChild(bUp);
        box.appendChild(bDown);
        hits.dials.push(bUp, bDown);
        hits.dialPairs.push({ up: bUp, down: bDown });
      });

      const bClaim = createHitButton({
        action: "claim-drawer",
        guided: true,
        style: "left:16%; top:32%; width:68%; height:36%;",
        label: "解錠済みの標本引き出しを開ける",
        devId: "ZDR_CLAIM",
        devLabel: "引き出し回収"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "herbarium") {
      const bSlot = createHitButton({
        action: "place-slide",
        style: "left:50%; top:33%; width:35%; height:37%;",
        label: "葉脈標本ボードの空き枠Ⅳ",
        devId: "ZHB1",
        devLabel: "空き枠Ⅳ"
      });
      box.appendChild(bSlot);
      hits.slot = bSlot;
    } else if (zoomId === "tiles") {
      hits.tileButtons = [];
      const order = ["sun", "drop", "moon", "star", "wind", "sprout"];
      order.forEach((tid, idx) => {
        const rect = TILE_BUTTON_RECTS[tid];
        const b = createHitButton({
          action: "press-tile",
          tileId: tid,
          rect,
          viewKey: cropKey,
          label: rect.label,
          devId: `ZTL${idx + 1}`,
          devLabel: tid
        });
        box.appendChild(b);
        hits.tileButtons.push(b);
      });

      const bClaim = createHitButton({
        action: "claim-tiles",
        guided: true,
        rect: TILE_DOOR_RECT,
        viewKey: cropKey,
        label: "解錠済みの陶板パネル下部小扉を開ける",
        devId: "ZTL_CLAIM",
        devLabel: "小扉回収"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "wardian") {
      // 4連葉脈回転輪（各 48.9×58.8px 以上・水平隙間 12.4px・ハンドル穴との垂直隙間 17.4px）
      hits.dials = [];
      WARDIAN_WINDOWS.forEach((winRect, i) => {
        const mapped = mapRectToView(winRect, cropKey);
        const cx = mapped.x + mapped.w / 2;

        const vEl = document.createElement("div");
        vEl.className = "widget-vein";
        placeInView(vEl, winRect, cropKey);
        vEl.style.backgroundPosition = veinBgPos(state.wardianDials[i]);
        vEl.setAttribute("aria-hidden", "true");
        box.appendChild(vEl);
        widgets.push(vEl);

        const btnW = 14.2;
        const leftPct = (cx - btnW / 2).toFixed(2);
        const bDial = createHitButton({
          action: "wardian-dial",
          idx: i,
          guided: true,
          style: `left:${leftPct}%; top:59.8%; width:${btnW}%; height:12.8%;`,
          label: `葉脈輪${i + 1}を回す（現在 ${VEIN_LABELS[state.wardianDials[i]]}）`,
          devId: `ZWD${i + 1}`,
          devLabel: `葉脈輪${i + 1}`
        });
        box.appendChild(bDial);
        hits.dials.push(bDial);
      });

      const bSocket = createHitButton({
        action: "mount-handle",
        guided: true,
        style: "left:40.5%; top:76.4%; width:18.0%; height:11.8%;",
        label: "ワーディアンケースの六角ハンドル軸穴",
        devId: "ZWD_H",
        devLabel: "ハンドル軸穴"
      });
      box.appendChild(bSocket);
      hits.socket = bSocket;

      const bClaim = createHitButton({
        action: "claim-wardian",
        guided: true,
        style: "left:10%; top:4%; width:80%; height:44%;",
        label: "解錠済みのワーディアンケースを開ける",
        devId: "ZWD_CLAIM",
        devLabel: "ガラス屋根回収"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "sink") {
      const bFaucet = createHitButton({
        action: "use-faucet",
        rect: SINK_RECTS.faucet,
        viewKey: cropKey,
        label: "石造りシンクの真鍮蛇口",
        devId: "ZSK1",
        devLabel: "真鍮蛇口"
      });
      const bCan = createHitButton({
        action: "take-can",
        rect: SINK_RECTS.canSpot,
        viewKey: cropKey,
        label: "石台の上の真鍮ジョウロを取る",
        devId: "ZSK2",
        devLabel: "空ジョウロ"
      });
      box.appendChild(bFaucet);
      box.appendChild(bCan);
      hits.faucet = bFaucet;
      hits.can = bCan;
    } else if (zoomId === "vinebox") {
      const bVine = createHitButton({
        action: "cut-vine",
        rect: VINEBOX_CLOSED_RECT,
        viewKey: cropKey,
        label: "枯れ蔓が絡んだ木製標本小箱",
        devId: "ZVB1",
        devLabel: "枯れ蔓の木箱"
      });
      const bNote = createHitButton({
        action: "open-notebook",
        style: "left:10%; top:77.5%; width:78%; height:20.5%;",
        label: "作業台下段の標本観察手帖を見る",
        devId: "ZVB2",
        devLabel: "下段の観察手帖"
      });
      box.appendChild(bVine);
      box.appendChild(bNote);
      hits.vine = bVine;
      hits.note = bNote;
    } else if (zoomId === "notebook") {
      // 真上正対の観察手帖図解（閲覧専用）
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
    if (activeZoom === "door" && h.door) {
      h.door.classList.toggle("hidden", state.doorUnlocked);
    } else if (activeZoom === "pots" && h.pots) {
      h.pots.classList.toggle("hidden", state.potsWatered);
    } else if (activeZoom === "drawer") {
      const hideDials = state.drawerUnlocked || state.drawerPending;
      if (h.dials) h.dials.forEach((b) => b.classList.toggle("hidden", hideDials));
      if (h.claim) h.claim.classList.toggle("hidden", !(state.drawerPending && !state.drawerUnlocked));
      for (let i = 0; i < 4; i += 1) syncDrawerDialInPlace(i);
    } else if (activeZoom === "herbarium" && h.slot) {
      h.slot.classList.toggle("hidden", state.slidePlaced);
    } else if (activeZoom === "tiles") {
      const hideBtns = state.tilesUnlocked || state.tilesPending;
      if (h.tileButtons) h.tileButtons.forEach((b) => b.classList.toggle("hidden", hideBtns));
      if (h.claim) h.claim.classList.toggle("hidden", !(state.tilesPending && !state.tilesUnlocked));
    } else if (activeZoom === "wardian") {
      const hideDials = state.wardianUnlocked || state.wardianPending;
      if (h.dials) h.dials.forEach((b) => b.classList.toggle("hidden", hideDials));
      if (h.socket) h.socket.classList.toggle("hidden", state.handlePlaced || state.wardianUnlocked || state.wardianPending);
      if (h.claim) h.claim.classList.toggle("hidden", !(state.wardianPending && !state.wardianUnlocked));
      for (let i = 0; i < 4; i += 1) syncWardianDialInPlace(i);
    } else if (activeZoom === "sink") {
      if (h.can) h.can.classList.toggle("hidden", state.canTaken);
    } else if (activeZoom === "vinebox" && h.vine) {
      // 蔓切断後かつ回収済みなら非表示にして内蓋刻印（Ⅱ→Ⅳ→Ⅰ→Ⅲ）を快適に閲覧可能にする
      const showHit = !state.vineCut || state.vinePending;
      h.vine.classList.toggle("hidden", !showHit);
      h.vine.setAttribute(
        "aria-label",
        state.vinePending ? "開いた木箱から葉脈標本スライドを取る" : "枯れ蔓が絡んだ木製標本小箱"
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
    if (zoomId === "butterflies") {
      setMessage("6頭の黒い蝶が並んでいる。金の星と番号札が付いている。", false);
    } else if (zoomId === "notebook") {
      if (!state.notebookRead) {
        state.notebookRead = true;
        scheduleSave();
      }
      setMessage("古い標本観察手帖だ。『片翅の金星蝶』の見分け方が描かれている。", false);
    }
    notifyDev();
  }

  function closeZoom(withSound = false) {
    if (!activeZoom) return;
    if (tileResetTimer) {
      clearTimeout(tileResetTimer);
      tileResetTimer = null;
      if (tileChecking) {
        tileChecking = false;
        state.tileSeq = [];
        syncWideScenes();
      }
    }
    if (withSound) Sound.tap();
    activeZoom = null;
    zoomRefs = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    zoomTopToast.classList.add("hidden");
    stageNav.classList.remove("is-zoom");
    notifyDev();
  }

  // ========== ワーディアンケース合流解錠チェック（G5） ==========
  function tryUnlockWardian(preferredSlot = -1) {
    if (state.wardianUnlocked) return false;
    const dialsOk = state.wardianDials.every((v, i) => v === WARDIAN_SOLUTION[i]);
    if (!state.handlePlaced || !dialsOk) return false;

    if (!hasInventorySpace() && (preferredSlot < 0 || state.items[preferredSlot])) {
      state.wardianPending = true;
      syncWideScenes();
      syncZoomState();
      triggerErrorFeedback("これ以上は持てない");
      scheduleSave();
      return true;
    }

    state.wardianPending = false;
    state.wardianUnlocked = true;
    addItem("conservatory-key", preferredSlot);
    Sound.unlock();
    setTimeout(() => Sound.boxOpen(), 130);
    syncWideScenes();
    syncZoomState();
    showToast("温室屋根が開き『温室正面扉の真鍮本鍵』を手に入れた！", "success", 2200);
    scheduleSave();
    return true;
  }

  // ========== ギミック操作ハンドラ（すべてインプレース更新） ==========
  function handleZoomAction(btn) {
    const action = btn.dataset.action;
    const sel = getSelectedItem();

    switch (action) {
      // --- 場面A：正面扉 ---
      case "unlock-door": {
        if (state.doorUnlocked) return;
        if (sel !== "conservatory-key") {
          Sound.doorLocked();
          showToast("鍵がかかっている。", "error");
          return;
        }
        consumeSelected();
        state.doorUnlocked = true;
        Sound.unlock();
        doorSoundTimer = setTimeout(() => {
          doorSoundTimer = null;
          Sound.doorOpen();
        }, 130);
        syncWideScenes();
        syncZoomState();
        showToast("鍵が開き、朝の庭園へと扉が開いた！", "success", 1200);
        flushSave();
        clearTimer = setTimeout(() => {
          clearTimer = null;
          triggerClear();
        }, 650);
        return;
      }

      // --- 場面A：乾燥花4鉢 ---
      case "water-pots": {
        if (state.potsWatered) return;
        if (sel === "can-water") {
          consumeSelected();
          state.potsWatered = true;
          Sound.pour();
          setTimeout(() => Sound.splash(), 180);
          syncWideScenes();
          syncZoomState();
          showToast("花が咲き、受け皿に模様が浮かんだ！", "success", 2200);
          scheduleSave();
          return;
        }
        if (sel === "can-empty") {
          Sound.tap();
          showToast("ジョウロは空だ。水が要りそうだ。", "info");
          return;
        }
        Sound.tap();
        showToast("カラカラに乾いている。水が要りそうだ。", "info");
        return;
      }

      // --- 場面B：標本引き出し（G1） ---
      case "drawer-dial": {
        if (state.drawerUnlocked || state.drawerPending) return;
        const idx = Number(btn.dataset.idx);
        const delta = Number(btn.dataset.delta);
        const nextVal = (state.drawerDials[idx] + delta + 10) % 10;
        state.drawerDials[idx] = nextVal;
        syncDrawerDialInPlace(idx);

        const matched = state.drawerDials.every((v, i) => v === DRAWER_SOLUTION[i]);
        if (matched) {
          if (!hasInventorySpace()) {
            state.drawerPending = true;
            syncZoomState();
            triggerErrorFeedback("これ以上は持てない");
            scheduleSave();
            return;
          }
          state.drawerUnlocked = true;
          state.drawerPending = false;
          addItem("shears");
          Sound.unlock();
          setTimeout(() => Sound.drawerOpen(), 120);
          setTimeout(() => Sound.pickup(), 240);
          syncWideScenes();
          syncZoomState();
          showToast("真鍮の剪定バサミを手に入れた！", "success", 2200);
          scheduleSave();
          return;
        }

        Sound.dial();
        scheduleSave();
        return;
      }

      case "claim-drawer": {
        if (!state.drawerPending || state.drawerUnlocked) return;
        if (!hasInventorySpace()) {
          triggerErrorFeedback("これ以上は持てない");
          return;
        }
        state.drawerUnlocked = true;
        state.drawerPending = false;
        addItem("shears");
        Sound.unlock();
        setTimeout(() => Sound.drawerOpen(), 120);
        setTimeout(() => Sound.pickup(), 240);
        syncWideScenes();
        syncZoomState();
        showToast("真鍮の剪定バサミを手に入れた！", "success", 2200);
        scheduleSave();
        return;
      }

      // --- 場面B：葉脈ガラス標本ボード（G2後半） ---
      case "place-slide": {
        if (state.slidePlaced) return;
        if (sel !== "leaf-slide") {
          Sound.tap();
          showToast("空の枠がある。陽光が差している。", "info");
          return;
        }
        consumeSelected();
        state.slidePlaced = true;
        Sound.slide();
        syncWideScenes();
        syncZoomState();
        showToast("朝の陽光で葉脈が透けて見えた！", "success", 2200);
        scheduleSave();
        return;
      }

      // --- 場面C：ボタニカル陶板パネル（G4・4押下目のみ判定） ---
      case "press-tile": {
        if (state.tilesUnlocked || state.tilesPending || tileChecking) return;
        const tileId = btn.dataset.tileId;
        if (!tileId) return;

        Sound.bonsaiPut();
        state.tileSeq.push(tileId);
        syncWideScenes();
        syncZoomState();

        // 1〜3押下目はランプ点灯のみ（総当たり耐性 6^4 = 1,296 厳守）
        if (state.tileSeq.length < 4) {
          scheduleSave();
          return;
        }

        const ok = state.tileSeq.every((id, i) => id === TILES_SOLUTION[i]);
        if (ok) {
          if (!hasInventorySpace()) {
            state.tilesPending = true;
            syncWideScenes();
            syncZoomState();
            triggerErrorFeedback("これ以上は持てない");
            scheduleSave();
            return;
          }
          state.tilesUnlocked = true;
          state.tilesPending = false;
          addItem("wardian-handle");
          Sound.unlock();
          setTimeout(() => Sound.boxOpen(), 130);
          syncWideScenes();
          syncZoomState();
          showToast("真鍮の温室ハンドルを手に入れた！", "success", 2200);
          scheduleSave();
          return;
        }

        // 不一致：4つ目ランプを240ms視認させてからリセット
        tileChecking = true;
        triggerErrorFeedback("順番が違うようだ。");
        tileResetTimer = setTimeout(() => {
          tileResetTimer = null;
          tileChecking = false;
          state.tileSeq = [];
          syncWideScenes();
          syncZoomState();
          scheduleSave();
        }, 240);
        return;
      }

      case "claim-tiles": {
        if (!state.tilesPending || state.tilesUnlocked) return;
        if (!hasInventorySpace()) {
          triggerErrorFeedback("これ以上は持てない");
          return;
        }
        state.tilesUnlocked = true;
        state.tilesPending = false;
        addItem("wardian-handle");
        Sound.unlock();
        setTimeout(() => Sound.boxOpen(), 130);
        syncWideScenes();
        syncZoomState();
        showToast("真鍮の温室ハンドルを手に入れた！", "success", 2200);
        scheduleSave();
        return;
      }

      // --- 場面C：ワーディアンケース（G5・2ルート合流） ---
      case "wardian-dial": {
        if (state.wardianUnlocked || state.wardianPending) return;
        const idx = Number(btn.dataset.idx);
        const len = VEIN_LABELS.length;
        state.wardianDials[idx] = (state.wardianDials[idx] + 1) % len;
        syncWardianDialInPlace(idx);

        if (tryUnlockWardian(-1)) return;
        Sound.dial();
        scheduleSave();
        return;
      }

      case "mount-handle": {
        if (state.handlePlaced || state.wardianUnlocked) return;
        if (sel !== "wardian-handle") {
          Sound.tap();
          showToast("六角の軸穴がある。", "info");
          return;
        }
        const freed = consumeSelected();
        state.handlePlaced = true;
        Sound.metalClink();
        syncWideScenes();
        syncZoomState();
        if (tryUnlockWardian(freed)) return;
        showToast("真鍮の温室ハンドルを取り付けた。", "success");
        scheduleSave();
        return;
      }

      case "claim-wardian": {
        if (!state.wardianPending || state.wardianUnlocked) return;
        tryUnlockWardian(-1);
        return;
      }

      // --- 場面C：石造りガーデンシンク（G3前半） ---
      case "take-can": {
        if (state.canTaken) return;
        if (!addItem("can-empty")) return;
        state.canTaken = true;
        Sound.pickup();
        syncWideScenes();
        syncZoomState();
        showToast("『真鍮の細口ジョウロ（空）』を手に入れた。", "success");
        scheduleSave();
        return;
      }

      case "use-faucet": {
        if (sel === "can-empty") {
          replaceItem("can-empty", "can-water");
          Sound.pour();
          setTimeout(() => Sound.splash(), 160);
          showToast("ジョウロに水を汲んだ。", "success");
          scheduleSave();
          return;
        }
        if (sel === "can-water") {
          Sound.tap();
          showToast("ジョウロにはもう水が入っている。", "info");
          return;
        }
        Sound.tap();
        showToast("冷たい水が出る蛇口だ。", "info");
        return;
      }

      // --- 場面C：枯れ蔓の木箱（G2前半） ---
      case "cut-vine": {
        if (state.vineCut && state.vinePending) {
          if (!hasInventorySpace()) {
            triggerErrorFeedback("これ以上は持てない");
            return;
          }
          state.vinePending = false;
          addItem("leaf-slide");
          Sound.pickup();
          syncWideScenes();
          syncZoomState();
          showToast("『葉脈標本スライド』を手に入れた！", "success", 2200);
          scheduleSave();
          return;
        }
        if (state.vineCut) return;
        if (sel !== "shears") {
          Sound.woodCrack();
          showToast("太い枯れ蔓が固く絡んでいる。", "error");
          return;
        }
        const freed = consumeSelected();
        state.vineCut = true;
        Sound.nutCrack();
        setTimeout(() => Sound.boxOpen(), 150);
        if (addItem("leaf-slide", freed)) {
          state.vinePending = false;
          showToast("蔓を切り『葉脈標本スライド』を手に入れた！", "success", 2200);
        } else {
          state.vinePending = true;
        }
        syncWideScenes();
        syncZoomState();
        scheduleSave();
        return;
      }

      case "open-notebook": {
        Sound.tap();
        openZoom("notebook");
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
    window.__escapeHintCount = state.hintsUsed;
    shareFeedback.textContent = "";
    syncPostXLink();
    flushSave();
    Sound.updateEnvironment({ scene: state.scene, cleared: true });
    showScreen("clear");
  }

  // ========== 優しい3段階ヒント（ネタバレ抑制・現在進行に応じた誘導） ==========
  function getHintStages() {
    if (state.doorUnlocked) {
      return ["正面のガラス扉は開いています。朝の庭園へ踏み出しましょう。"];
    }
    if (state.items.includes("conservatory-key")) {
      return [
        "手に入れた真鍮の本鍵で、正面のガラス扉を開けられそうです。",
        "場面01『正面扉・花台』の左にある白鉄アーチの扉を拡大し、本鍵を選んで鍵穴をタップしましょう。"
      ];
    }
    const routeAHint = () => {
      if (!state.drawerUnlocked) {
        if (state.drawerPending) {
          return ["標本引き出しのダイヤルは揃っています。持ち物に空きができたら引き出しをタップして受け取りましょう。"];
        }
        if (!state.notebookRead) {
          return [
            "場面02の蝶の標本箱と引き出し（★〜★★★★）だけでは、両翅と片翅のどちらを選ぶか判断できません。他の場面を探してみましょう。",
            "場面03『シンク・標本作業壁』の右下、木製作業台の下段棚に開かれた『標本観察手帖』があります。",
            "観察手帖には『両翅（通常種）＝✕』『片翅のみ（稀少種）＝◎』と描かれています。片翅だけに金星がある4頭を ★1→★2→★3→★4 の順に読みましょう（7・3・9・4）。"
          ];
        }
        return [
          "場面03の観察手帖に描かれていた『片翅のみ（稀少種）＝◎』と、場面02の蝶6頭を見比べてみましょう。",
          "左右両方の翅に星がある No.2 と No.5 は通常種（✕）なので除外し、片翅だけに星がある4頭を ★→★★→★★★→★★★★ の順に拾います。",
          "★1個＝7、★★2個＝3、★★★3個＝9、★★★★4個＝4 です。標本引き出しを『7・3・9・4』に合わせましょう。"
        ];
      }
      if (!state.vineCut) {
        return [
          "手に入れた『真鍮の剪定バサミ』で切れそうな場所が、場面03にあります。",
          "場面03の右下にある枯れ蔓が絡んだ木製標本小箱を拡大し、剪定バサミで蔓を切りましょう。"
        ];
      }
      if (state.vinePending) {
        return ["開いた木箱の中に葉脈標本スライドが入っています。持ち物に空きができたら木箱をタップして取りましょう。"];
      }
      if (!state.slidePlaced) {
        return [
          "手に入れた『葉脈標本スライド』は暗くて葉脈が見えません。強い朝の光が差すボードに嵌められそうです。",
          "場面02の右側にある葉脈ガラス標本ボードを拡大し、空いている『Ⅳ』の枠にスライドを嵌めてみましょう。"
        ];
      }
      return null;
    };

    // 場面02（ボタニカル標本壁）を見ている間はルートAのヒントを優先案内
    if (state.scene === "B") {
      const aFirst = routeAHint();
      if (aFirst) return aFirst;
    }

    // ルートB 未完了系（ジョウロ〜水やり〜陶板パネル）
    if (!state.canTaken) {
      return [
        "まずは温室の中を一通り見回してみましょう。場面03『シンク・標本作業壁』に道具や観察手帖が置かれています。",
        "左下の石造りガーデンシンクを拡大すると、右の石台に『真鍮の細口ジョウロ（空）』が置いてあります。",
        "ジョウロを取ったら、すぐ左の蛇口に選んでタップして水を汲みましょう。"
      ];
    }
    if (state.items.includes("can-empty")) {
      return [
        "空のジョウロに水を汲める場所が近くにあります。",
        "場面03の石造りシンクを拡大し、空のジョウロを選んだ状態で左の真鍮蛇口をタップしましょう。"
      ];
    }
    if (!state.potsWatered) {
      return [
        "水を汲んだジョウロを使えそうな乾いた鉢花が、場面01にあります。",
        "場面01『正面扉・花台』の右にある乾燥花4鉢を拡大し、水入りジョウロで水をあげてみましょう。"
      ];
    }
    if (!state.tilesUnlocked) {
      if (state.tilesPending) {
        return ["陶板パネルの条件は満たしています。持ち物に空きができたら下部の小扉をタップしてハンドルを受け取りましょう。"];
      }
      return [
        "水やりで咲いた4鉢の『花びらの枚数』と、濡れた受け皿に浮かんだ『記号』をよく見比べてみましょう。",
        "場面03の左上にあるボタニカル陶板パネルの銘板『花弁の少なき順に四つ押せ』に注目します。左からの並び順ではなく、花びらの少ない順（3弁→4弁→5弁→6弁）です。",
        "3弁（太陽）→ 4弁（雫）→ 5弁（三日月）→ 6弁（星）の順に、4つの陶板ボタンを続けて押しましょう。"
      ];
    }
    // ルートA 未完了系
    const aRem = routeAHint();
    if (aRem) return aRem;
    // 合流 G5：ワーディアンケース
    if (!state.handlePlaced) {
      return [
        "場面03の右上にある小型ガラス温室『ワーディアンケース』の下部中央に、六角の軸穴があります。",
        "『真鍮の温室ハンドル』を選んだ状態で、ワーディアンケース下部の六角軸穴に取り付けましょう。"
      ];
    }
    if (state.wardianPending) {
      return ["ワーディアンケースの解錠条件は揃っています。持ち物に空きができたらガラス屋根をタップして鍵を受け取りましょう。"];
    }
    return [
      "開いた木箱の内蓋に刻まれた順番『Ⅱ → Ⅳ → Ⅰ → Ⅲ』と、場面02の葉脈ガラス標本ボードの枠番号を見比べてみましょう。",
      "ボードの各枠の葉脈は、Ⅱ＝掌状脈（カエデ型）、Ⅳ＝平行脈（縦弧線）、Ⅰ＝扇脈（イチョウ型）、Ⅲ＝羽状脈（魚の骨状）です。",
      "ワーディアンケースの4つの葉脈輪を左から『掌状脈・平行脈・扇脈・羽状脈』に揃えましょう。"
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
    window.__escapeHintCount = state.hintsUsed;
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
    btnReset.style.cssText = "width:100%; color:#ffd4ce; border-color:rgba(217,107,94,0.55);";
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
    if (tileResetTimer) { clearTimeout(tileResetTimer); tileResetTimer = null; }
    tileChecking = false;
  }

  function refreshContinueButton() {
    const saved = loadSave();
    btnContinue.classList.toggle("hidden", !saved || saved.cleared);
  }

  function startGame(fromSave) {
    cancelPendingTimers();
    const saved = fromSave ? loadSave() : null;
    state = saved && !saved.cleared ? saved : defaultState();
    window.__escapeHintCount = state.hintsUsed;
    if (!fromSave) clearSave();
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
      setMessage("午前9時10分。開園前のグラスハウス。正面のガラス扉は閉ざされている。", false);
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

  // 左右の視点切替ボタン（A ⇄ B ⇄ C）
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

  // 拡大復帰：[↩ 戻る] ボタン ＋ 下部バー左右余白 ＋ ステージ外側余白タップ
  stageZoomCloseBar.addEventListener("click", () => closeZoom(true));
  zoomBackWrap.addEventListener("click", (ev) => {
    if (ev.target === zoomBackWrap) closeZoom(true);
  });
  stageWrapper.addEventListener("click", (ev) => {
    if (ev.target === stageWrapper && activeZoom) closeZoom(true);
  });

  // 引き図ホットスポット → 拡大ビュー
  document.querySelectorAll(".hotspot[data-open]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.open;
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

  // キーボード操作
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

  // クリア画面：Xポスト・結果コピー・リプレイ
  function buildShareText() {
    return `『AM 9:10 の植物園グラスハウス』を脱出した！（TIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}）\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
    if (clearScreen && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => {
        if (clearScreen.classList.contains("active")) setTimeout(syncPostXLink, 20);
      }).observe(clearScreen, { attributes: true, attributeFilter: ["class"] });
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
      if (shareFeedback) shareFeedback.textContent = "結果をクリップボードにコピーしました";
    } catch (_) {
      if (shareFeedback) shareFeedback.textContent = PUBLIC_URL;
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.tap();
    startGame(false);
  });

  // ========== 開発モード連携 API（devmode.js・localhost + ?dev=1 のみ） ==========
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
      { label: "初期リセット", run() { startGame(false); } },
      { label: "場面A", run() { closeZoom(false); setScene("A", false); } },
      { label: "場面B", run() { closeZoom(false); setScene("B", false); } },
      { label: "場面C", run() { closeZoom(false); setScene("C", false); } },
      { label: "寄:扉", run() { setScene("A", false); openZoom("door"); } },
      { label: "寄:4鉢", run() { setScene("A", false); openZoom("pots"); } },
      { label: "寄:蝶", run() { setScene("B", false); openZoom("butterflies"); } },
      { label: "寄:引出", run() { setScene("B", false); openZoom("drawer"); } },
      { label: "寄:葉脈", run() { setScene("B", false); openZoom("herbarium"); } },
      { label: "寄:陶板", run() { setScene("C", false); openZoom("tiles"); } },
      { label: "寄:温室箱", run() { setScene("C", false); openZoom("wardian"); } },
      { label: "寄:シンク", run() { setScene("C", false); openZoom("sink"); } },
      { label: "寄:蔓箱", run() { setScene("C", false); openZoom("vinebox"); } },
      { label: "寄:手帖", run() { setScene("C", false); openZoom("notebook"); } },
      {
        label: "G1引出済",
        run() {
          state.drawerDials = DRAWER_SOLUTION.slice();
          state.drawerUnlocked = true;
          state.drawerPending = false;
          if (!state.items.includes("shears") && !state.vineCut) addItem("shears");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G2蔓+葉脈済",
        run() {
          state.vineCut = true;
          state.vinePending = false;
          state.slidePlaced = true;
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G3水やり済",
        run() {
          state.canTaken = true;
          state.potsWatered = true;
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G4陶板済",
        run() {
          state.tileSeq = TILES_SOLUTION.slice();
          state.tilesUnlocked = true;
          state.tilesPending = false;
          if (!state.items.includes("wardian-handle") && !state.handlePlaced) addItem("wardian-handle");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "G5本鍵済",
        run() {
          state.handlePlaced = true;
          state.wardianDials = WARDIAN_SOLUTION.slice();
          state.wardianUnlocked = true;
          state.wardianPending = false;
          if (!state.items.includes("conservatory-key") && !state.doorUnlocked) addItem("conservatory-key");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "4枠満杯テスト",
        run() {
          state.items = ["can-empty", "shears", "leaf-slide", "wardian-handle"];
          state.selectedSlot = 0;
          renderInventory();
        }
      },
      {
        label: "クリア画面",
        run() {
          state.potsWatered = true;
          state.doorUnlocked = true;
          syncWideScenes();
          triggerClear();
        }
      }
    ],
    onContextChange: null
  };

  // 初期化
  initStaticPlacements();
  syncMuteUI();
  refreshContinueButton();
  syncWideScenes();
  renderInventory();
  preloadTier1();
})();
