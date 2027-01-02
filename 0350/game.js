// AM 3:50 の石窯パン工房 — 本番実装（スマホ縦 3:4・manifest.json 厳密座標・インプレース DOM 更新）
(() => {
  "use strict";

  const SAVE_KEY = "eh_0350_state_v1";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/0350/";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  // 正解定数（総当たり耐性 10^3 + 4^5 = 2,024 通り ＋ 800/500/300 油分け思考パズル）
  // パントリー3桁錠：穴0個(🥐3+🍞2)=5 / 穴1個(🥯)=4 / 穴3個(🥨)=2 ＝ [5, 4, 2]
  const PANTRY_SOLUTION = [5, 4, 2];
  // 保冷ミルク庫4色5連（5回目のみ判定）：2段(緑■) → 4段(紅●) → 1段(蒼◆) → 3段(黄▲) → 2段(緑■)
  const COOLER_SOLUTION = ["green", "red", "blue", "yellow", "green"];
  // 二連バランス計量台：容器容量 [800, 500, 300] → 目標 [400, 400, 0]
  const VESSEL_CAPS = [800, 500, 300];

  const I18N = window.EH_I18N;
  const tr = (ja, en) => (I18N ? I18N.t(ja, en) : ja);
  const PAGE_META = {
    title: ["AM 3:50 の石窯パン工房 | ESCAPE HOURS", "AM 3:50 Brick Oven Bakery | ESCAPE HOURS"],
    desc: [
      "午前3時50分、夜明け前の仕込み時間。赤煉瓦の石窯が暖かく照らすパン工房で、飾りパン塔と漏斗の工夫、ミルク二等分計量の手がかりを解き、石畳の通りへ脱出する短編ブラウザ脱出ゲーム（4〜5分）。",
      "3:50 AM inside a quiet brick-oven bakery before dawn. Observe the bread tower, repurpose a brass funnel, and divide fresh milk evenly to escape onto the cobblestone street (4–5 min)."
    ],
    imageAlt: ["AM 3:50 の石窯パン工房 — 短編脱出ゲーム", "AM 3:50 Brick Oven Bakery — Short Escape Game"]
  };

  // assets/layers/manifest.json の厳密定義（全座標の単一ソース・PNG staging → M5b で WebP 自動置換）
  const CROPS = {
    "zoom-door":         { scene: "scene-a", x: 0.0,     y: 16.9949, w: 50.0,    h: 50.0,    file: "assets/zoom-door.webp" },
    "zoom-tower":        { scene: "scene-a", x: 17.0091, y: 22.0034, w: 65.9817, h: 65.9889, file: "assets/zoom-tower.webp" },
    "zoom-pantry":       { scene: "scene-a", x: 68.4932, y: 25.0,    w: 30.9932, h: 30.9932, file: "assets/zoom-pantry.webp" },
    "zoom-bottle":       { scene: "scene-b", x: 9.9886,  y: 13.9983, w: 34.0183, h: 34.0111, file: "assets/zoom-bottle.webp" },
    "zoom-cooler":       { scene: "scene-b", x: 54.0,    y: 11.0,    w: 42.0,    h: 42.0,    file: "assets/zoom-cooler.webp" },
    "zoom-scale":        { scene: "zoom-scale", x: 0.0,  y: 0.0,     w: 100.0,   h: 100.0,   file: "assets/zoom-scale.webp" },
    "zoom-pipe":         { scene: "scene-c", x: 47.9737, y: 37.9923, w: 51.9977, h: 51.9906, file: "assets/zoom-pipe.webp" },
    "zoom-steam-window": { scene: "scene-c", x: 7.0776,  y: 0.0,     w: 87.3288, h: 87.3288, file: "assets/zoom-steam-window.webp" }
  };

  const LAYER_MANIFEST = {
    "layer-a-door-open":      { file: "assets/layers/layer-a-door-open.webp",      scene: "scene-a",    x: 0.0,     y: 13.2705, w: 27.3402, h: 76.4769 },
    "layer-a-pantry-open":    { file: "assets/layers/layer-a-pantry-open.webp",    scene: "scene-a",    x: 65.04,   y: 23.9726, w: 33.3619, h: 32.0848 },
    "layer-b-bottle-gone":    { file: "assets/layers/layer-b-bottle-gone.webp",    scene: "scene-b",    x: 11.5011, y: 18.0009, w: 23.516,  h: 24.5291 },
    "layer-b-cooler-open":    { file: "assets/layers/layer-b-cooler-open.webp",    scene: "scene-b",    x: 39.6404, y: 23.5873, w: 52.968,  h: 29.6661 },
    "layer-b-lamp-1":         { file: "assets/layers/layer-b-lamp-1.webp",         scene: "scene-b",    x: 60.6164, y: 14.5976, w: 6.8779,  h: 5.1156  },
    "layer-b-lamp-2":         { file: "assets/layers/layer-b-lamp-2.webp",         scene: "scene-b",    x: 66.0674, y: 14.5976, w: 6.8779,  h: 5.1156  },
    "layer-b-lamp-3":         { file: "assets/layers/layer-b-lamp-3.webp",         scene: "scene-b",    x: 71.5183, y: 14.5976, w: 6.8779,  h: 5.1156  },
    "layer-b-lamp-4":         { file: "assets/layers/layer-b-lamp-4.webp",         scene: "scene-b",    x: 76.9121, y: 14.5976, w: 6.8779,  h: 5.1156  },
    "layer-b-lamp-5":         { file: "assets/layers/layer-b-lamp-5.webp",         scene: "scene-b",    x: 82.3345, y: 14.5976, w: 6.8779,  h: 5.1156  },
    "layer-b-scale-bottle":   { file: "assets/layers/layer-b-scale-bottle.webp",   scene: "scene-b",    x: 18.4932, y: 48.5017, w: 19.5491, h: 24.0154 },
    "layer-b-scale-funnel":   { file: "assets/layers/layer-b-scale-funnel.webp",   scene: "scene-b",    x: 65.4966, y: 55.5009, w: 17.0377, h: 20.0128 },
    "layer-b-scale-unlocked": { file: "assets/layers/layer-b-scale-unlocked.webp", scene: "scene-b",    x: 35.2169, y: 80.6721, w: 30.5936, h: 8.9683  },
    "layer-c-steam-bars":     { file: "assets/layers/layer-c-steam-bars.webp",     scene: "scene-c",    x: 16.5525, y: 18.5788, w: 68.4932, h: 24.3579 },
    "layer-pipe-funnel":      { file: "assets/layers/layer-pipe-funnel.webp",      scene: "scene-c",    x: 76.0188, y: 44.1301, w: 9.5088,  h: 10.9216 },
    "layer-scale-bottle-800": { file: "assets/layers/layer-scale-bottle-800.webp", scene: "zoom-scale", x: 12.5,    y: 30.4167, w: 19.1667, h: 29.6875 },
    "layer-scale-funnel-300": { file: "assets/layers/layer-scale-funnel-300.webp", scene: "zoom-scale", x: 70.5556, y: 39.7917, w: 18.0556, h: 25.4167 },
    "layer-scale-unlocked":   { file: "assets/layers/layer-scale-unlocked.webp",   scene: "zoom-scale", x: 32.9167, y: 75.0,    w: 34.3056, h: 15.4167 },
    "layer-milk-800":         { file: "assets/layers/layer-milk-800.webp",         scene: "zoom-scale", x: 13.0556, y: 39.5833, w: 16.6667, h: 20.0    },
    "layer-milk-500":         { file: "assets/layers/layer-milk-500.webp",         scene: "zoom-scale", x: 39.7222, y: 48.125,  w: 20.4167, h: 16.875  },
    "layer-milk-300":         { file: "assets/layers/layer-milk-300.webp",         scene: "zoom-scale", x: 71.6667, y: 44.6875, w: 15.8333, h: 11.875  }
  };

  const PANTRY_WINDOWS = [
    { scene: "scene-a", x: 78.3, y: 39.45, w: 2.95, h: 2.85 },
    { scene: "scene-a", x: 83.1, y: 39.45, w: 2.95, h: 2.85 },
    { scene: "scene-a", x: 87.9, y: 39.45, w: 2.95, h: 2.85 }
  ];

  const COOLER_BUTTONS = [
    { color: "red",    scene: "scene-b", x: 61.6, y: 19.7, w: 4.9, h: 3.8, pitch: 0.94, label: "赤い丸の陶製ボタン", enLabel: "Red circle ceramic button" },
    { color: "yellow", scene: "scene-b", x: 68.7, y: 19.7, w: 4.9, h: 3.8, pitch: 1.02, label: "黄色い三角の陶製ボタン", enLabel: "Yellow triangle ceramic button" },
    { color: "green",  scene: "scene-b", x: 76.0, y: 19.7, w: 4.7, h: 3.8, pitch: 1.10, label: "緑の四角の陶製ボタン", enLabel: "Green square ceramic button" },
    { color: "blue",   scene: "scene-b", x: 83.1, y: 19.7, w: 4.9, h: 3.8, pitch: 1.18, label: "青いひし形の陶製ボタン", enLabel: "Blue diamond ceramic button" }
  ];

  const SCALE_VESSELS = [
    { idx: 0, cap: 800, rect: { x: 8.5,  y: 30.5, w: 26.0, h: 34.0 }, devId: "ZSC8", devLabel: "800ml瓶" },
    { idx: 1, cap: 500, rect: { x: 37.5, y: 41.0, w: 29.5, h: 24.5 }, devId: "ZSC5", devLabel: "500mlポット" },
    { idx: 2, cap: 300, rect: { x: 70.0, y: 40.0, w: 20.5, h: 25.5 }, devId: "ZSC3", devLabel: "300ml漏斗" }
  ];

  const SCALE_RESET_RECT = { x: 76.5, y: 72.5, w: 14.5, h: 11.0 };

  const MILK_TICKS = {
    800: [100.0, 88.98, 77.69, 66.84, 55.99, 44.7, 33.42, 22.14, 0.0],
    500: [100.0, 78.5, 61.01, 43.0, 25.51, 0.0],
    300: [100.0, 65.2, 38.16, 0.0]
  };

  // optimize_assets.py 自動置換・プルーニング防止のため全配信アセット40種を明示列挙
  const ASSET_LIST = [
    "assets/title-bg.webp",
    "assets/scene-a.webp",
    "assets/scene-b.webp",
    "assets/scene-c.webp",
    "assets/zoom-door.webp",
    "assets/zoom-tower.webp",
    "assets/zoom-pantry.webp",
    "assets/zoom-bottle.webp",
    "assets/zoom-cooler.webp",
    "assets/zoom-scale.webp",
    "assets/zoom-pipe.webp",
    "assets/zoom-steam-window.webp",
    "assets/layers/dial-digits.webp",
    "assets/layers/layer-a-door-open.webp",
    "assets/layers/layer-a-pantry-open.webp",
    "assets/layers/layer-b-bottle-gone.webp",
    "assets/layers/layer-b-cooler-open.webp",
    "assets/layers/layer-b-lamp-1.webp",
    "assets/layers/layer-b-lamp-2.webp",
    "assets/layers/layer-b-lamp-3.webp",
    "assets/layers/layer-b-lamp-4.webp",
    "assets/layers/layer-b-lamp-5.webp",
    "assets/layers/layer-b-scale-bottle.webp",
    "assets/layers/layer-b-scale-funnel.webp",
    "assets/layers/layer-b-scale-unlocked.webp",
    "assets/layers/layer-c-steam-bars.webp",
    "assets/layers/layer-pipe-funnel.webp",
    "assets/layers/layer-scale-bottle-800.webp",
    "assets/layers/layer-scale-funnel-300.webp",
    "assets/layers/layer-scale-unlocked.webp",
    "assets/layers/layer-milk-800.webp",
    "assets/layers/layer-milk-500.webp",
    "assets/layers/layer-milk-300.webp",
    "assets/item-corkscrew.webp",
    "assets/item-funnel.webp",
    "assets/item-cork.webp",
    "assets/item-water-bottle.webp",
    "assets/item-funnel-plugged.webp",
    "assets/item-milk-bottle.webp",
    "assets/item-bakery-key.webp"
  ];

  const SCENES = {
    A: { id: "scene-a", code: "01", name: "扉・パン塔", enName: "Door & Tower" },
    B: { id: "scene-b", code: "02", name: "作業台", enName: "Workbench" },
    C: { id: "scene-c", code: "03", name: "石窯", enName: "Brick Oven" }
  };
  const SCENE_ORDER = ["A", "B", "C"];

  const ITEM_META = {
    corkscrew: {
      name: "コルクスクリュー",
      enName: "Corkscrew",
      fullName: "木柄のコルクスクリュー",
      enFullName: "Wooden Corkscrew",
      img: "assets/item-corkscrew.webp",
      desc: "使い込まれた木柄のコルクスクリュー。固く詰まったコルク栓を引き抜けそうだ。",
      enDesc: "A worn wooden corkscrew. Sturdy enough to pull a tight cork stopper."
    },
    funnel: {
      name: "真鍮の漏斗",
      enName: "Brass Funnel",
      fullName: "真鍮の漏斗（300ml刻印）",
      enFullName: "Brass Funnel (300ml)",
      img: "assets/item-funnel.webp",
      desc: "ガラス胴体に『300ml』の目盛りが刻まれた真鍮の漏斗。下穴は細い筒抜けになっている。",
      enDesc: "A brass-rimmed glass funnel marked up to 300ml. Its narrow bottom spout is open."
    },
    cork: {
      name: "コルク栓",
      enName: "Cork",
      fullName: "抜いたコルク栓",
      enFullName: "Pulled Cork Stopper",
      img: "assets/item-cork.webp",
      desc: "仕込み水ボトルから引き抜いた先細りのコルク栓。細い穴をぴたりと塞げそうだ。",
      enDesc: "A tapered cork pulled from the water bottle. Just the right size to plug a narrow spout."
    },
    "water-bottle": {
      name: "仕込み水ボトル",
      enName: "Water Bottle",
      fullName: "開栓した仕込み水ボトル",
      enFullName: "Opened Water Bottle",
      img: "assets/item-water-bottle.webp",
      desc: "澄んだ仕込み水が入ったガラスボトル。口が広めなので細い管へそのまま注ぐとこぼれそうだ。",
      enDesc: "A glass bottle filled with clear baking water. Its wide mouth would spill on a narrow pipe."
    },
    "funnel-plugged": {
      name: "300ml漏斗カップ",
      enName: "300ml Cup",
      fullName: "栓付き300ml漏斗カップ",
      enFullName: "Plugged 300ml Funnel Cup",
      img: "assets/item-funnel-plugged.webp",
      desc: "真鍮の漏斗の下穴にコルク栓をきっちり詰めた自作カップ。300mlまで液体を量って溜められる。",
      enDesc: "The brass funnel with its bottom spout plugged tight by the cork. Holds and measures up to 300ml."
    },
    "milk-bottle": {
      name: "800mlミルク瓶",
      enName: "800ml Milk",
      fullName: "800ml の新鮮ミルク瓶",
      enFullName: "800ml Fresh Milk Bottle",
      img: "assets/item-milk-bottle.webp",
      desc: "保冷庫でよく冷やされた800ml満杯のガラスミルク瓶。100ml刻みの白い目盛りが付いている。",
      enDesc: "A chilled glass bottle full of 800ml fresh milk, marked in 100ml increments."
    },
    "bakery-key": {
      name: "店頭扉の本鍵",
      enName: "Door Key",
      fullName: "店頭扉の真鍮本鍵",
      enFullName: "Bakery Brass Door Key",
      img: "assets/item-bakery-key.webp",
      desc: "麦の穂が刻まれた温かみのある真鍮の本鍵。木枠の店頭ガラス扉を開けられそうだ。",
      enDesc: "A warm brass master key engraved with wheat ears. Fits the storefront glass door."
    }
  };

  const itemText = (id) => {
    const m = ITEM_META[id];
    if (!m) return { name: "", fullName: "", desc: "", img: "" };
    return {
      name: tr(m.name, m.enName),
      fullName: tr(m.fullName, m.enFullName),
      desc: tr(m.desc, m.enDesc),
      img: m.img
    };
  };

  const ZOOM_CONFIGS = {
    door: {
      cropKey: "zoom-door",
      layers: ["layer-a-door-open"],
      warm: ["assets/zoom-door.webp", "assets/layers/layer-a-door-open.webp"]
    },
    tower: {
      cropKey: "zoom-tower",
      layers: [],
      warm: ["assets/zoom-tower.webp"]
    },
    pantry: {
      cropKey: "zoom-pantry",
      layers: ["layer-a-pantry-open"],
      warm: ["assets/zoom-pantry.webp", "assets/layers/layer-a-pantry-open.webp", "assets/layers/dial-digits.webp"]
    },
    bottle: {
      cropKey: "zoom-bottle",
      layers: ["layer-b-bottle-gone"],
      warm: ["assets/zoom-bottle.webp", "assets/layers/layer-b-bottle-gone.webp"]
    },
    cooler: {
      cropKey: "zoom-cooler",
      layers: [
        "layer-b-lamp-1",
        "layer-b-lamp-2",
        "layer-b-lamp-3",
        "layer-b-lamp-4",
        "layer-b-lamp-5",
        "layer-b-cooler-open"
      ],
      warm: [
        "assets/zoom-cooler.webp",
        "assets/layers/layer-b-lamp-1.webp",
        "assets/layers/layer-b-lamp-2.webp",
        "assets/layers/layer-b-lamp-3.webp",
        "assets/layers/layer-b-lamp-4.webp",
        "assets/layers/layer-b-lamp-5.webp",
        "assets/layers/layer-b-cooler-open.webp"
      ]
    },
    scale: {
      cropKey: "zoom-scale",
      layers: [
        "layer-scale-bottle-800",
        "layer-scale-funnel-300",
        "layer-milk-800",
        "layer-milk-500",
        "layer-milk-300",
        "layer-scale-unlocked"
      ],
      warm: [
        "assets/zoom-scale.webp",
        "assets/layers/layer-scale-bottle-800.webp",
        "assets/layers/layer-scale-funnel-300.webp",
        "assets/layers/layer-milk-800.webp",
        "assets/layers/layer-milk-500.webp",
        "assets/layers/layer-milk-300.webp",
        "assets/layers/layer-scale-unlocked.webp"
      ]
    },
    pipe: {
      cropKey: "zoom-pipe",
      layers: ["layer-pipe-funnel"],
      warm: ["assets/zoom-pipe.webp", "assets/layers/layer-pipe-funnel.webp"]
    },
    "steam-window": {
      cropKey: "zoom-steam-window",
      layers: ["layer-c-steam-bars"],
      warm: ["assets/zoom-steam-window.webp", "assets/layers/layer-c-steam-bars.webp"]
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
      // 場面A：パントリー3桁錠（542）
      pantryDials: [0, 0, 0],
      pantryUnlocked: false,
      pantryItemsLeft: [],
      // 場面B：仕込み水ボトル開栓
      bottleOpened: false,
      bottleItemsLeft: [],
      // 場面C：細口蒸気注水管 ＆ 蒸気点検窓
      funnelMountedOnPipe: false,
      ovenSteamed: false,
      // 場面B：保冷ミルク庫（緑→紅→蒼→黄→緑）
      coolerSeq: [],
      coolerUnlocked: false,
      coolerPending: false,
      // 場面B：二連バランス計量台（800 / 500 / 300 → 400 : 400）
      bottle800Placed: false,
      funnel300Placed: false,
      milk: [0, 0, 0],
      scaleSolved: false,
      scalePending: false,
      // 場面A：店頭ガラス扉
      doorUnlocked: false
    };
  }

  let state = defaultState();
  let activeZoom = null;
  let zoomRefs = null;
  let selectedVessel = null;
  let coolerChecking = false;

  let timerHandle = null;
  let saveTimer = null;
  let toastTimer = null;
  let flashTimer = null;
  let shakeTimer = null;
  let coolerResetTimer = null;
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
  const btnTitleLang = $("btn-title-lang");
  const btnTitleMute = $("btn-title-mute");
  const btnClearLang = $("btn-clear-lang");
  const btnLang = $("btn-lang");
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
  const zoomLangNote = $("zoom-lang-note");
  const zoomFlash = $("zoom-flash");

  let lastMessagePair = [
    "午前3時50分。未明の石窯パン工房。店頭のガラス扉は閉ざされている。",
    "3:50 AM. The pre-dawn brick oven bakery. The storefront glass door is locked."
  ];
  let lastToastPair = null;
  let lastShareState = null;
  let activeModalState = null;
  let currentHintStages = null;
  let currentHintShown = 0;

  const modalBackdrop = $("modal-backdrop");
  const modalTitle = $("modal-title");
  const modalBody = $("modal-body");
  const modalClose = $("modal-close");

  const clearTimeEl = $("clear-time");
  const clearHintsEl = $("clear-hints");

  // 引き図常駐レイヤー＆ウィジェット参照
  const wideLayers = {
    "layer-a-door-open":      $("wide-layer-a-door-open"),
    "layer-a-pantry-open":    $("wide-layer-a-pantry-open"),
    "layer-b-bottle-gone":    $("wide-layer-b-bottle-gone"),
    "layer-b-lamp-1":         $("wide-layer-b-lamp-1"),
    "layer-b-lamp-2":         $("wide-layer-b-lamp-2"),
    "layer-b-lamp-3":         $("wide-layer-b-lamp-3"),
    "layer-b-lamp-4":         $("wide-layer-b-lamp-4"),
    "layer-b-lamp-5":         $("wide-layer-b-lamp-5"),
    "layer-b-cooler-open":    $("wide-layer-b-cooler-open"),
    "layer-b-scale-bottle":   $("wide-layer-b-scale-bottle"),
    "layer-b-scale-funnel":   $("wide-layer-b-scale-funnel"),
    "layer-b-scale-unlocked": $("wide-layer-b-scale-unlocked"),
    "layer-c-steam-bars":     $("wide-layer-c-steam-bars"),
    "layer-pipe-funnel":      $("wide-layer-pipe-funnel")
  };

  const widePantryEls = [0, 1, 2].map((i) => $(`wide-pantry-${i}`));

  // ========== 単一ソース座標変換ヘルパ（0px 一致保証） ==========
  function projectRect(layerMeta, cropMeta) {
    if (!cropMeta || layerMeta.scene === "zoom-scale") {
      return { x: layerMeta.x, y: layerMeta.y, w: layerMeta.w, h: layerMeta.h };
    }
    return {
      x: ((layerMeta.x - cropMeta.x) / cropMeta.w) * 100,
      y: ((layerMeta.y - cropMeta.y) / cropMeta.h) * 100,
      w: (layerMeta.w / cropMeta.w) * 100,
      h: (layerMeta.h / cropMeta.h) * 100
    };
  }

  function mapRectToView(rect, viewKey) {
    if (!viewKey || viewKey === rect.scene) {
      return { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    }
    const crop = CROPS[viewKey];
    if (!crop || crop.scene !== rect.scene) {
      return { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
    }
    return projectRect(rect, crop);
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
    widePantryEls.forEach((el, i) => placeInView(el, PANTRY_WINDOWS[i], "scene-a"));

    const clearDoorEl = $("clear-door-overlay");
    const clearPantryEl = $("clear-pantry-overlay");
    if (clearDoorEl) placeInView(clearDoorEl, LAYER_MANIFEST["layer-a-door-open"], "scene-a");
    if (clearPantryEl) placeInView(clearPantryEl, LAYER_MANIFEST["layer-a-pantry-open"], "scene-a");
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
      "assets/layers/dial-digits.webp"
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
      if (!Array.isArray(merged.pantryDials) || merged.pantryDials.length !== 3) merged.pantryDials = [0, 0, 0];
      if (!Array.isArray(merged.pantryItemsLeft)) merged.pantryItemsLeft = [];
      if (!Array.isArray(merged.bottleItemsLeft)) merged.bottleItemsLeft = [];
      if (!Array.isArray(merged.coolerSeq)) merged.coolerSeq = [];
      if (merged.coolerSeq.length >= 5 && !merged.coolerUnlocked && !merged.coolerPending) merged.coolerSeq = [];
      if (!Array.isArray(merged.milk) || merged.milk.length !== 3) merged.milk = [merged.bottle800Placed ? 800 : 0, 0, 0];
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

  function setMessagePair(ja, en, pulse = true) {
    lastMessagePair = [ja, en];
    messageText.textContent = tr(ja, en);
    if (pulse && messageBox) {
      messageBox.classList.remove("is-pulse");
      void messageBox.offsetWidth;
      messageBox.classList.add("is-pulse");
    }
  }

  function showToastPair(ja, en, tone = "info", ms = 1900) {
    setMessagePair(ja, en, true);
    if (!activeZoom) return;
    lastToastPair = [ja, en];
    zoomTopToast.textContent = tr(ja, en);
    zoomTopToast.classList.remove("hidden", "is-error", "is-success");
    if (tone === "error") zoomTopToast.classList.add("is-error");
    if (tone === "success") zoomTopToast.classList.add("is-success");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      zoomTopToast.classList.add("hidden");
      lastToastPair = null;
      toastTimer = null;
    }, ms);
  }

  function triggerErrorFeedback(ja, en = ja) {
    Sound.error();
    showToastPair(ja, en, "error", 1900);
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

  function syncZoomLangNote() {
    if (!zoomLangNote) return;
    if (!I18N || !I18N.isEn() || activeZoom !== "scale") {
      zoomLangNote.classList.add("hidden");
      zoomLangNote.textContent = "";
      return;
    }
    zoomLangNote.textContent = "Divide 800ml of milk equally (400 : 400)";
    zoomLangNote.classList.remove("hidden");
  }

  function notifyDev() {
    if (window.__GAME_DEV__ && typeof window.__GAME_DEV__.onContextChange === "function") {
      requestAnimationFrame(() => window.__GAME_DEV__.onContextChange());
    }
  }

  // ========== インベントリ（4枠・同一スロット置換・満杯保護・デュアル合成） ==========
  function getSelectedItem() {
    if (state.selectedSlot < 0 || state.selectedSlot > 3) return null;
    return state.items[state.selectedSlot] || null;
  }

  function hasInventorySpace() {
    return state.items.indexOf(null) !== -1;
  }

  function freeSlotCount() {
    return state.items.filter((x) => x === null).length;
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
      triggerErrorFeedback("持ち物がいっぱいだ。", "Inventory is full.");
      return false;
    }
    state.items[idx] = itemId;
    state.selectedSlot = idx;
    renderInventory();
    return true;
  }

  function removeItem(itemId) {
    const idx = state.items.indexOf(itemId);
    if (idx === -1) return -1;
    state.items[idx] = null;
    if (state.selectedSlot === idx) state.selectedSlot = -1;
    renderInventory();
    return idx;
  }

  function replaceItem(oldId, newId) {
    const idx = state.items.indexOf(oldId);
    if (idx === -1) return addItem(newId);
    state.items[idx] = newId;
    state.selectedSlot = idx;
    renderInventory();
    return true;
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
        btn.setAttribute("aria-label", tr(`空き枠${i + 1}`, `Empty slot ${i + 1}`));
      } else {
        const meta = itemText(id);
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

  // 漏斗 × コルク栓 合成（導線①バー直接タップ / 導線②詳細モーダル内ボタン）
  function tryCombineFunnelAndCork(keepSlotIdx) {
    const fIdx = state.items.indexOf("funnel");
    const cIdx = state.items.indexOf("cork");
    if (fIdx === -1 || cIdx === -1) return false;

    if (!state.ovenSteamed) {
      Sound.woodCrack(0.96);
      showToastPair(
        "今栓をすると水を流し込めなくなる。先に細口の注水に使おう。",
        "Plugging it now would block water flow. Use it on the narrow spout first.",
        "info",
        2300
      );
      return false;
    }

    const targetIdx = (keepSlotIdx === fIdx || keepSlotIdx === cIdx) ? keepSlotIdx : fIdx;
    const otherIdx = targetIdx === fIdx ? cIdx : fIdx;
    const targetId = state.items[targetIdx];
    const otherId = state.items[otherIdx];

    removeItem(otherId);
    replaceItem(targetId, "funnel-plugged");
    Sound.bonsaiPut();
    setTimeout(() => Sound.metalClink(1.06), 110);
    showToastPair(
      "真鍮の漏斗の下穴にコルク栓を詰めた！「栓付き300ml漏斗カップ」ができた。",
      "Plugged the brass funnel with the cork! Crafted a Plugged 300ml Funnel Cup.",
      "success",
      2400
    );
    scheduleSave();
    return true;
  }

  // ========== スプライト背景位置（2×5 数字） ==========
  function digitBgPos(val) {
    const v = ((val % 10) + 10) % 10;
    const col = v % 2;
    const row = Math.floor(v / 2);
    return `${col * 100}% ${row * 25}%`;
  }

  // ========== インプレース更新（引き図＆拡大図同期） ==========
  function syncPantryDialInPlace(idx) {
    const val = state.pantryDials[idx];
    const pos = digitBgPos(val);
    if (widePantryEls[idx]) {
      widePantryEls[idx].style.backgroundPosition = pos;
      widePantryEls[idx].classList.toggle("hidden", state.pantryUnlocked);
    }
    if (activeZoom === "pantry" && zoomRefs && zoomRefs.widgets[idx]) {
      zoomRefs.widgets[idx].style.backgroundPosition = pos;
      zoomRefs.widgets[idx].classList.toggle("hidden", state.pantryUnlocked);
    }
    if (activeZoom === "pantry" && zoomRefs && zoomRefs.hits.dials && zoomRefs.hits.dials[idx]) {
      zoomRefs.hits.dials[idx].setAttribute(
        "aria-label",
        tr(`パントリー${idx + 1}桁目を回す（現在 ${val}）`, `Turn pantry dial ${idx + 1} (now ${val})`)
      );
    }
  }

  function syncScaleMilkInPlace() {
    if (activeZoom !== "scale" || !zoomRefs) return;
    const milkMap = [
      { id: "layer-milk-800", cap: 800, placed: state.bottle800Placed, ml: state.milk[0] },
      { id: "layer-milk-500", cap: 500, placed: true,                  ml: state.milk[1] },
      { id: "layer-milk-300", cap: 300, placed: state.funnel300Placed, ml: state.milk[2] }
    ];
    milkMap.forEach((entry) => {
      const el = zoomRefs.layers[entry.id];
      if (!el) return;
      if (!entry.placed) {
        el.classList.add("hidden");
        el.classList.add("is-empty");
        el.style.clipPath = "inset(100% 0 0 0)";
        return;
      }
      el.classList.remove("hidden");
      const step = Math.max(0, Math.min(entry.cap / 100, Math.round(entry.ml / 100)));
      if (step <= 0) {
        el.classList.add("is-empty");
        el.style.clipPath = "inset(100% 0 0 0)";
      } else {
        const tickPct = MILK_TICKS[entry.cap][step];
        el.classList.remove("is-empty");
        el.style.clipPath = `inset(${tickPct}% 0 0 0)`;
      }
    });

    const h = zoomRefs.hits;
    if (h.vessels) {
      const ready = state.bottle800Placed && state.funnel300Placed && !state.scaleSolved;
      const labels = [
        () => state.bottle800Placed
          ? tr(`左の800mlミルク瓶（現在 ${state.milk[0]}ml）`, `Left 800ml milk bottle (now ${state.milk[0]}ml)`)
          : tr("左の空の受け皿（800ml用）", "Empty left pan (800ml)"),
        () => tr(`中央の500ml銅ポット（現在 ${state.milk[1]}ml）`, `Center 500ml copper pot (now ${state.milk[1]}ml)`),
        () => state.funnel300Placed
          ? tr(`右の300ml栓付き漏斗（現在 ${state.milk[2]}ml）`, `Right 300ml plugged funnel (now ${state.milk[2]}ml)`)
          : tr("右の300ml補助リング枠", "Empty right 300ml ring holder")
      ];
      h.vessels.forEach((btn, i) => {
        btn.setAttribute("aria-label", labels[i]());
        btn.classList.toggle("is-selected", ready && selectedVessel === i);
        btn.classList.toggle("hidden", state.scaleSolved);
      });
    }
    if (h.reset) {
      const canReset = state.bottle800Placed && state.funnel300Placed && !state.scaleSolved;
      h.reset.disabled = !canReset;
      h.reset.classList.toggle("is-inert", !canReset);
      h.reset.classList.toggle("hidden", state.scaleSolved);
    }
    if (h.claim) {
      h.claim.classList.toggle("hidden", !(state.scalePending && state.scaleSolved));
    }
  }

  function isLayerVisible(layerId) {
    switch (layerId) {
      case "layer-a-door-open":      return state.doorUnlocked;
      case "layer-a-pantry-open":    return state.pantryUnlocked;
      case "layer-b-bottle-gone":    return state.bottleOpened;
      case "layer-b-cooler-open":    return state.coolerUnlocked;
      case "layer-b-lamp-1":         return state.coolerUnlocked || state.coolerPending || state.coolerSeq.length >= 1;
      case "layer-b-lamp-2":         return state.coolerUnlocked || state.coolerPending || state.coolerSeq.length >= 2;
      case "layer-b-lamp-3":         return state.coolerUnlocked || state.coolerPending || state.coolerSeq.length >= 3;
      case "layer-b-lamp-4":         return state.coolerUnlocked || state.coolerPending || state.coolerSeq.length >= 4;
      case "layer-b-lamp-5":         return state.coolerUnlocked || state.coolerPending || state.coolerSeq.length >= 5;
      case "layer-b-scale-bottle":   return state.bottle800Placed;
      case "layer-b-scale-funnel":   return state.funnel300Placed;
      case "layer-b-scale-unlocked": return state.scaleSolved;
      case "layer-c-steam-bars":     return state.ovenSteamed;
      case "layer-pipe-funnel":      return state.funnelMountedOnPipe;
      case "layer-scale-bottle-800": return state.bottle800Placed;
      case "layer-scale-funnel-300": return state.funnel300Placed;
      case "layer-scale-unlocked":   return state.scaleSolved;
      default: return false;
    }
  }

  function syncWideScenes() {
    Object.keys(wideLayers).forEach((lid) => {
      const el = wideLayers[lid];
      if (el) el.classList.toggle("hidden", !isLayerVisible(lid));
    });
    for (let i = 0; i < 3; i += 1) {
      syncPantryDialInPlace(i);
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
    roomLabel.textContent = tr(SCENES[sceneKey].name, SCENES[sceneKey].enName);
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
    const classes = ["zoom-hit"];
    if (opts.guided) classes.push("guided");
    if (opts.extraClass) classes.push(opts.extraClass);
    btn.className = classes.join(" ");
    if (opts.style) btn.style.cssText = opts.style;
    if (opts.rect && opts.viewKey) placeInView(btn, opts.rect, opts.viewKey);
    btn.setAttribute("aria-label", opts.label);
    btn.dataset.action = opts.action;
    if (opts.idx !== undefined) btn.dataset.idx = String(opts.idx);
    if (opts.color !== undefined) btn.dataset.color = opts.color;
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
      const isMilk = lid.startsWith("layer-milk-");
      im.className = isMilk ? "layer-img milk-layer" : "layer-img";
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
        style: "left:14%; top:14%; width:72%; height:72%;",
        label: tr("店頭ガラス扉の真鍮シリンダー錠", "Brass cylinder lock on the storefront glass door"),
        devId: "ZDOR1",
        devLabel: "店頭扉・鍵穴"
      });
      box.appendChild(bDoor);
      hits.door = bDoor;
    } else if (zoomId === "tower") {
      // 観察専用（ネタバレ文・誤操作ヒットなし）
    } else if (zoomId === "pantry") {
      // 3桁真鍮ダイヤル（幅 12.8% / 高さ 14.0%：375×667・390×844 ともに >=44×64px、隙間 >=9.2px / >=10.4px）
      hits.dials = [];
      PANTRY_WINDOWS.forEach((winRect, i) => {
        const mapped = mapRectToView(winRect, cropKey);
        const cx = mapped.x + mapped.w / 2;
        const cy = mapped.y + mapped.h / 2;

        const dEl = document.createElement("div");
        dEl.className = "widget-digit";
        placeInView(dEl, winRect, cropKey);
        dEl.style.backgroundPosition = digitBgPos(state.pantryDials[i]);
        dEl.setAttribute("aria-hidden", "true");
        box.appendChild(dEl);
        widgets.push(dEl);

        const btnW = 12.8;
        const btnH = 14.0;
        const bDial = createHitButton({
          action: "pantry-dial",
          idx: i,
          guided: true,
          style: `left:${(cx - btnW / 2).toFixed(2)}%; top:${(cy - btnH / 2).toFixed(2)}%; width:${btnW}%; height:${btnH}%;`,
          label: tr(`パントリー${i + 1}桁目を回す（現在 ${state.pantryDials[i]}）`, `Turn pantry dial ${i + 1} (now ${state.pantryDials[i]})`),
          devId: `ZPN${i + 1}`,
          devLabel: `桁${i + 1}`
        });
        box.appendChild(bDial);
        hits.dials.push(bDial);
      });

      const bClaim = createHitButton({
        action: "claim-pantry",
        guided: true,
        style: "left:14%; top:18%; width:72%; height:64%;",
        label: tr("開いたパントリーの中の道具を取る", "Take items from the open pantry"),
        devId: "ZPN_CLAIM",
        devLabel: "パントリー回収"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "bottle") {
      const bBottle = createHitButton({
        action: "open-bottle",
        style: "left:20%; top:14%; width:60%; height:72%;",
        label: tr("コルク栓付きの仕込み水ボトル", "Corked baking water bottle"),
        devId: "ZBT1",
        devLabel: "仕込み水ボトル"
      });
      box.appendChild(bBottle);
      hits.bottle = bBottle;
    } else if (zoomId === "cooler") {
      // 4色形陶製ボタン（幅 13.6% / 高さ 10.6%：375×667・390×844 ともに >=46×48px、隙間 >=11.3px / >=12.8px）
      hits.colorBtns = [];
      COOLER_BUTTONS.forEach((def, idx) => {
        const mapped = mapRectToView(def, cropKey);
        const cx = mapped.x + mapped.w / 2;
        const cy = mapped.y + mapped.h / 2;
        const btnW = 13.6;
        const btnH = 10.6;
        const b = createHitButton({
          action: "cooler-btn",
          color: def.color,
          style: `left:${(cx - btnW / 2).toFixed(2)}%; top:${(cy - btnH / 2).toFixed(2)}%; width:${btnW}%; height:${btnH}%;`,
          label: tr(def.label, def.enLabel),
          devId: `ZCL${idx + 1}`,
          devLabel: def.color
        });
        box.appendChild(b);
        hits.colorBtns.push(b);
      });

      const bClaim = createHitButton({
        action: "claim-cooler",
        guided: true,
        style: "left:14%; top:38%; width:72%; height:52%;",
        label: tr("解錠済みの保冷ミルク庫からミルク瓶を取る", "Take the milk bottle from the open cooler"),
        devId: "ZCL_CLAIM",
        devLabel: "保冷庫回収"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "scale") {
      hits.vessels = [];
      SCALE_VESSELS.forEach((v) => {
        const b = createHitButton({
          action: "scale-vessel",
          idx: v.idx,
          extraClass: "scale-vessel-btn",
          style: `left:${v.rect.x}%; top:${v.rect.y}%; width:${v.rect.w}%; height:${v.rect.h}%;`,
          label: tr(`${v.cap}ml容器`, `${v.cap}ml vessel`),
          devId: v.devId,
          devLabel: v.devLabel
        });
        box.appendChild(b);
        hits.vessels.push(b);
      });

      const bReset = createHitButton({
        action: "scale-reset",
        style: `left:${SCALE_RESET_RECT.x}%; top:${SCALE_RESET_RECT.y}%; width:${SCALE_RESET_RECT.w}%; height:${SCALE_RESET_RECT.h}%;`,
        label: tr("初期状態（800・0・0）に戻す", "Reset milk to initial state (800 / 0 / 0)"),
        devId: "ZSC_RST",
        devLabel: "↺リセット"
      });
      box.appendChild(bReset);
      hits.reset = bReset;

      const bClaim = createHitButton({
        action: "claim-scale",
        guided: true,
        style: "left:30%; top:73%; width:40%; height:19%;",
        label: tr("開いた引き出しから店頭扉の真鍮本鍵を取る", "Take the brass door key from the open drawer"),
        devId: "ZSC_CLAIM",
        devLabel: "本鍵回収"
      });
      box.appendChild(bClaim);
      hits.claim = bClaim;
    } else if (zoomId === "pipe") {
      const bPipe = createHitButton({
        action: "use-pipe",
        style: "left:44%; top:10%; width:38%; height:80%;",
        label: tr("石窯の細口蒸気注水管", "Narrow brass steam water pipe"),
        devId: "ZPP1",
        devLabel: "細口蒸気注水管"
      });
      box.appendChild(bPipe);
      hits.pipe = bPipe;
    } else if (zoomId === "steam-window") {
      // 観察専用（蒸気前は暗いガラス、蒸気後は5本の段位バーを閲覧）
    }

    stageZoomContent.appendChild(box);
    zoomRefs = { zoomId, layers: layersMap, widgets, hits };
    syncZoomState();
  }

  function syncZoomState() {
    if (!activeZoom || !zoomRefs) return;
    Object.keys(zoomRefs.layers).forEach((lid) => {
      if (lid.startsWith("layer-milk-")) return;
      zoomRefs.layers[lid].classList.toggle("hidden", !isLayerVisible(lid));
    });

    const h = zoomRefs.hits;
    if (activeZoom === "door" && h.door) {
      h.door.classList.toggle("hidden", state.doorUnlocked);
    } else if (activeZoom === "pantry") {
      if (h.dials) h.dials.forEach((b) => b.classList.toggle("hidden", state.pantryUnlocked));
      if (h.claim) h.claim.classList.toggle("hidden", !(state.pantryUnlocked && state.pantryItemsLeft.length > 0));
      for (let i = 0; i < 3; i += 1) syncPantryDialInPlace(i);
    } else if (activeZoom === "bottle" && h.bottle) {
      const showHit = !state.bottleOpened || state.bottleItemsLeft.length > 0;
      h.bottle.classList.toggle("hidden", !showHit);
      h.bottle.setAttribute(
        "aria-label",
        state.bottleOpened
          ? tr("残ったアイテムを取る", "Pick up the remaining item")
          : tr("コルク栓付きの仕込み水ボトル", "Corked baking water bottle")
      );
    } else if (activeZoom === "cooler") {
      const hideBtns = state.coolerUnlocked || state.coolerPending;
      if (h.colorBtns) h.colorBtns.forEach((b) => b.classList.toggle("hidden", hideBtns));
      if (h.claim) h.claim.classList.toggle("hidden", !(state.coolerPending && !state.coolerUnlocked));
    } else if (activeZoom === "scale") {
      syncScaleMilkInPlace();
    } else if (activeZoom === "pipe" && h.pipe) {
      h.pipe.setAttribute(
        "aria-label",
        state.funnelMountedOnPipe
          ? tr("真鍮の漏斗が挿さった細口蒸気注水管", "Narrow steam pipe with brass funnel mounted")
          : tr("石窯の細口蒸気注水管", "Narrow brass steam water pipe")
      );
    }
  }

  function openZoom(zoomId) {
    if (!ZOOM_CONFIGS[zoomId]) return;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    lastToastPair = null;
    selectedVessel = null;
    zoomTopToast.classList.add("hidden");
    activeZoom = zoomId;
    mountZoom(zoomId);
    syncZoomLangNote();
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    stageNav.classList.add("is-zoom");

    if (zoomId === "tower") {
      setMessagePair(
        "4段の飾りパン塔。各段の棚縁に色と形の異なるリボンが結ばれている。",
        "A four-tier bread display tower. Each shelf carries a distinct colored ribbon and charm.",
        false
      );
    } else if (zoomId === "steam-window") {
      if (state.ovenSteamed) {
        setMessagePair(
          "白い蒸気に曇ったガラスに、5本の段位バーがくっきり浮かび上がっている。",
          "Five height bars glow clearly across the steam-fogged oven glass.",
          false
        );
      } else {
        setMessagePair(
          "石窯上部のガラス点検窓。今は澄んで暗く、奥の煉瓦壁しか見えない。",
          "The upper oven inspection glass is dark and clear—only the brick interior is visible.",
          false
        );
      }
    } else if (zoomId === "scale") {
      if (state.scaleSolved) {
        setMessagePair(
          "左右の天秤が水平に釣り合い、中央の引き出しが開いている。",
          "The scale balances evenly, and the center key drawer stands open.",
          false
        );
      } else if (state.bottle800Placed && state.funnel300Placed) {
        setMessagePair(
          `銘板『800の乳を等分せよ（400 : 400）』。現在 ${state.milk[0]} / ${state.milk[1]} / ${state.milk[2]}ml。`,
          `Plaque: "Divide 800ml equally (400 : 400)". Now ${state.milk[0]} / ${state.milk[1]} / ${state.milk[2]}ml.`,
          false
        );
      } else {
        setMessagePair(
          "二連バランス計量台。銘板に『800の乳を等分せよ（400 : 400）』と刻まれている。",
          "A dual balance scale. Plaque reads: \"Divide 800ml of milk equally (400 : 400)\".",
          false
        );
      }
    }
    notifyDev();
  }

  function closeZoom(withSound = false) {
    if (!activeZoom) return;
    if (coolerResetTimer) {
      clearTimeout(coolerResetTimer);
      coolerResetTimer = null;
      if (coolerChecking) {
        coolerChecking = false;
        state.coolerSeq = [];
        syncWideScenes();
      }
    }
    if (withSound) Sound.tap();
    activeZoom = null;
    zoomRefs = null;
    selectedVessel = null;
    lastToastPair = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    zoomTopToast.classList.add("hidden");
    syncZoomLangNote();
    stageNav.classList.remove("is-zoom");
    notifyDev();
  }

  // ========== ギミック操作ハンドラ（すべてインプレース更新） ==========
  function claimPendingList(list, onEachMsgJa, onEachMsgEn) {
    if (!list.length) return false;
    if (!hasInventorySpace()) {
      triggerErrorFeedback("持ち物がいっぱいだ。", "Inventory is full.");
      return false;
    }
    const taken = [];
    while (list.length > 0 && hasInventorySpace()) {
      const id = list.shift();
      addItem(id);
      taken.push(id);
    }
    if (taken.length > 0) {
      Sound.pickup();
      const namesJa = taken.map((id) => `『${ITEM_META[id].fullName}』`).join("と");
      const namesEn = taken.map((id) => ITEM_META[id].enFullName).join(" & ");
      showToastPair(
        onEachMsgJa ? onEachMsgJa(namesJa, list.length) : `${namesJa}を手に入れた！`,
        onEachMsgEn ? onEachMsgEn(namesEn, list.length) : `Obtained ${namesEn}!`,
        "success",
        2200
      );
      syncWideScenes();
      syncZoomState();
      scheduleSave();
      return true;
    }
    return false;
  }

  function handleScalePourTap(idx) {
    // すでに選択中 → 同じ容器なら解除 / 別の容器なら注ぎ移し
    if (selectedVessel === null) {
      if (state.milk[idx] <= 0) {
        Sound.tap();
        showToastPair(
          "この容器は空だ。ミルクの入った容器を先に選ぼう。",
          "This vessel is empty. Select a vessel with milk first.",
          "info",
          1600
        );
        return;
      }
      selectedVessel = idx;
      Sound.tap();
      syncScaleMilkInPlace();
      setMessagePair(
        `${VESSEL_CAPS[idx]}ml容器（${state.milk[idx]}ml）を選択中。注ぎ先の容器をタップ。`,
        `Selected ${VESSEL_CAPS[idx]}ml vessel (${state.milk[idx]}ml). Tap a target vessel to pour.`,
        false
      );
      return;
    }

    if (selectedVessel === idx) {
      selectedVessel = null;
      Sound.tap();
      syncScaleMilkInPlace();
      setMessagePair(
        `選択解除。（現在: ${state.milk[0]} / ${state.milk[1]} / ${state.milk[2]}ml）`,
        `Deselected. (Now: ${state.milk[0]} / ${state.milk[1]} / ${state.milk[2]}ml)`,
        false
      );
      return;
    }

    const src = selectedVessel;
    const dst = idx;
    const space = VESSEL_CAPS[dst] - state.milk[dst];
    const amt = Math.min(state.milk[src], space);

    if (amt <= 0) {
      selectedVessel = null;
      Sound.woodCrack(0.92);
      syncScaleMilkInPlace();
      showToastPair(
        `${VESSEL_CAPS[dst]}ml容器はすでに満杯だ。`,
        `The ${VESSEL_CAPS[dst]}ml vessel is already full.`,
        "info",
        1600
      );
      return;
    }

    state.milk[src] -= amt;
    state.milk[dst] += amt;
    selectedVessel = null;
    Sound.pour(0.96 + (amt / 800) * 0.14);
    syncScaleMilkInPlace();

    if (state.milk[0] === 400 && state.milk[1] === 400 && state.milk[2] === 0) {
      state.scaleSolved = true;
      Sound.unlock();
      setTimeout(() => Sound.drawerOpen(), 150);
      if (hasInventorySpace()) {
        state.scalePending = false;
        addItem("bakery-key");
        showToastPair(
          "400 : 400 で釣り合った！中央引き出しから『店頭扉の真鍮本鍵』を手に入れた！",
          "Balanced at 400 : 400! Obtained the Bakery Brass Door Key from the drawer!",
          "success",
          2600
        );
      } else {
        state.scalePending = true;
        showToastPair(
          "400 : 400 で引き出しが開いた！空き枠を作って鍵を取ろう。",
          "Balanced at 400 : 400! Make room in your inventory to take the key.",
          "success",
          2400
        );
      }
      syncWideScenes();
      syncZoomState();
      scheduleSave();
      return;
    }

    setMessagePair(
      `${VESSEL_CAPS[src]}ml → ${VESSEL_CAPS[dst]}ml（現在: ${state.milk[0]} / ${state.milk[1]} / ${state.milk[2]}ml）`,
      `${VESSEL_CAPS[src]}ml → ${VESSEL_CAPS[dst]}ml (Now: ${state.milk[0]} / ${state.milk[1]} / ${state.milk[2]}ml)`,
      true
    );
    scheduleSave();
  }

  function handleZoomAction(btn) {
    const action = btn.dataset.action;
    const sel = getSelectedItem();

    switch (action) {
      // --- 場面A：木枠の店頭ガラス扉 ---
      case "unlock-door": {
        if (state.doorUnlocked) return;
        if (sel !== "bakery-key") {
          Sound.doorLocked();
          showToastPair(
            "真鍮のシリンダー錠が掛かっている。",
            "A brass cylinder lock holds the storefront door shut.",
            "error"
          );
          return;
        }
        removeItem("bakery-key");
        state.doorUnlocked = true;
        Sound.unlock();
        doorSoundTimer = setTimeout(() => {
          doorSoundTimer = null;
          Sound.doorOpen();
        }, 120);
        syncWideScenes();
        syncZoomState();
        showToastPair(
          "真鍮の本鍵で店頭扉を開けた！",
          "Unlocked the storefront door with the brass key!",
          "success",
          1600
        );
        scheduleSave();
        clearTimer = setTimeout(() => {
          clearTimer = null;
          triggerClear();
        }, 650);
        return;
      }

      // --- 場面A：パントリー3桁真鍮ダイヤル錠（542） ---
      case "pantry-dial": {
        if (state.pantryUnlocked) return;
        const idx = Number(btn.dataset.idx);
        state.pantryDials[idx] = (state.pantryDials[idx] + 1) % 10;
        syncPantryDialInPlace(idx);

        const match = state.pantryDials.every((v, i) => v === PANTRY_SOLUTION[i]);
        if (match) {
          state.pantryUnlocked = true;
          state.pantryItemsLeft = ["corkscrew", "funnel"];
          Sound.unlock();
          setTimeout(() => Sound.boxOpen(), 130);
          if (freeSlotCount() >= 2) {
            state.pantryItemsLeft = [];
            addItem("corkscrew");
            addItem("funnel");
            showToastPair(
              "パントリーが開いた！『コルクスクリュー』と『真鍮の漏斗（300ml）』を手に入れた。",
              "Pantry unlocked! Obtained the Wooden Corkscrew & Brass Funnel (300ml).",
              "success",
              2400
            );
          } else {
            claimPendingList(
              state.pantryItemsLeft,
              (names, rem) => rem > 0
                ? `${names}を取った。残りの道具は空き枠を作って取り出そう。`
                : `${names}を手に入れた！`,
              (names, rem) => rem > 0
                ? `Took ${names}. Free up a slot to take the remaining item.`
                : `Obtained ${names}!`
            );
          }
          syncWideScenes();
          syncZoomState();
          scheduleSave();
          return;
        }
        Sound.dial();
        scheduleSave();
        return;
      }

      case "claim-pantry": {
        if (!state.pantryUnlocked || state.pantryItemsLeft.length === 0) return;
        claimPendingList(state.pantryItemsLeft);
        return;
      }

      // --- 場面B：仕込み水ボトル ---
      case "open-bottle": {
        if (state.bottleOpened) {
          if (state.bottleItemsLeft.length > 0) {
            claimPendingList(state.bottleItemsLeft);
          }
          return;
        }
        if (sel !== "corkscrew") {
          Sound.woodCrack(0.92);
          showToastPair(
            "コルク栓が固く詰まっていて素手では抜けない。",
            "The cork stopper is wedged in too tightly to pull by hand.",
            "error"
          );
          return;
        }
        // 必ず先にコルクスクリューを消費（3 - 1 + 2 = 4 <= 4 保証）
        const freed = removeItem("corkscrew");
        state.bottleOpened = true;
        Sound.nutCrack();
        setTimeout(() => Sound.woodCrack(1.08), 110);

        if (freeSlotCount() >= 2) {
          state.bottleItemsLeft = [];
          addItem("cork", freed);
          addItem("water-bottle");
          showToastPair(
            "コルク栓を抜いた！『抜いたコルク栓』と『仕込み水ボトル』を手に入れた。",
            "Popped the cork! Obtained the Pulled Cork Stopper & Opened Water Bottle.",
            "success",
            2400
          );
        } else {
          state.bottleItemsLeft = ["water-bottle", "cork"];
          claimPendingList(state.bottleItemsLeft);
        }
        syncWideScenes();
        syncZoomState();
        scheduleSave();
        return;
      }

      // --- 場面B：保冷ミルク庫（4色形陶製ボタン・5回目のみ判定） ---
      case "cooler-btn": {
        if (state.coolerUnlocked || state.coolerPending || coolerChecking) return;
        const color = btn.dataset.color;
        const def = COOLER_BUTTONS.find((c) => c.color === color);
        Sound.woodCrack(def ? def.pitch : 1.0);
        state.coolerSeq.push(color);
        syncWideScenes();
        syncZoomState();

        if (state.coolerSeq.length < 5) {
          scheduleSave();
          return;
        }

        const ok = state.coolerSeq.every((c, i) => c === COOLER_SOLUTION[i]);
        if (ok) {
          if (!hasInventorySpace()) {
            state.coolerPending = true;
            syncWideScenes();
            syncZoomState();
            triggerErrorFeedback(
              "解錠されたが持ち物がいっぱいだ。空き枠を作って扉を開けよう。",
              "Unlocked, but inventory is full. Free a slot and tap the cooler door."
            );
            scheduleSave();
            return;
          }
          state.coolerUnlocked = true;
          state.coolerPending = false;
          addItem("milk-bottle");
          Sound.unlock();
          setTimeout(() => Sound.boxOpen(), 130);
          syncWideScenes();
          syncZoomState();
          showToastPair(
            "保冷ミルク庫が開いた！『800ml の新鮮ミルク瓶』を手に入れた。",
            "Milk cooler unlocked! Obtained the 800ml Fresh Milk Bottle.",
            "success",
            2400
          );
          scheduleSave();
          return;
        }

        coolerChecking = true;
        coolerResetTimer = setTimeout(() => {
          coolerResetTimer = null;
          coolerChecking = false;
          state.coolerSeq = [];
          syncWideScenes();
          syncZoomState();
          triggerErrorFeedback(
            "順番が違うようだ。ランプが消えた。",
            "That sequence wasn't right. The lamps reset."
          );
          scheduleSave();
        }, 280);
        return;
      }

      case "claim-cooler": {
        if (!state.coolerPending || state.coolerUnlocked) return;
        if (!hasInventorySpace()) {
          triggerErrorFeedback("持ち物がいっぱいだ。", "Inventory is full.");
          return;
        }
        state.coolerPending = false;
        state.coolerUnlocked = true;
        addItem("milk-bottle");
        Sound.unlock();
        setTimeout(() => Sound.boxOpen(), 130);
        syncWideScenes();
        syncZoomState();
        showToastPair(
          "『800ml の新鮮ミルク瓶』を手に入れた！",
          "Obtained the 800ml Fresh Milk Bottle!",
          "success",
          2200
        );
        scheduleSave();
        return;
      }

      // --- 場面C：赤煉瓦の石窯・細口蒸気注水管 ---
      case "use-pipe": {
        if (state.ovenSteamed) {
          Sound.tap();
          showToastPair(
            "蒸気は十分に送り込んだ。上のガラス点検窓を見てみよう。",
            "Steam already filled the oven. Check the glass window above.",
            "info"
          );
          return;
        }

        if (!state.funnelMountedOnPipe) {
          if (sel === "funnel") {
            removeItem("funnel");
            state.funnelMountedOnPipe = true;
            Sound.metalClink(1.0);
            syncWideScenes();
            syncZoomState();
            showToastPair(
              "真鍮の漏斗を細口注水管に差し込んだ。",
              "Mounted the brass funnel onto the narrow steam pipe.",
              "success"
            );
            scheduleSave();
            return;
          }
          if (sel === "water-bottle") {
            Sound.woodCrack(0.92);
            showToastPair(
              "口が細すぎてこぼれてしまう。",
              "The pipe is too narrow—the water would spill.",
              "error"
            );
            return;
          }
          Sound.tap();
          showToastPair(
            "石窯へ続く細い真鍮の注水管だ。口がとても狭い。",
            "A narrow brass water pipe leading into the hot brick oven.",
            "info"
          );
          return;
        }

        // 漏斗が装着されている状態
        if (sel === "water-bottle") {
          const freed = removeItem("water-bottle");
          state.ovenSteamed = true;
          state.funnelMountedOnPipe = false;
          addItem("funnel", freed);
          Sound.pour(1.02);
          setTimeout(() => Sound.fireSizzle(), 180);
          syncWideScenes();
          syncZoomState();
          showToastPair(
            "蒸気窓に何か浮かんだ。漏斗も手元に戻した。",
            "Something appeared on the steam window! Retrieved the brass funnel.",
            "success",
            2500
          );
          scheduleSave();
          return;
        }

        if (!sel) {
          if (!hasInventorySpace()) {
            triggerErrorFeedback("持ち物がいっぱいだ。", "Inventory is full.");
            return;
          }
          state.funnelMountedOnPipe = false;
          addItem("funnel");
          Sound.metalClink(0.94);
          syncWideScenes();
          syncZoomState();
          showToastPair(
            "真鍮の漏斗を取り外して手元に戻した。",
            "Detached the brass funnel and returned it to inventory.",
            "info"
          );
          scheduleSave();
          return;
        }

        Sound.tap();
        showToastPair(
          "漏斗が差し込まれている。水を注げば石窯に送れそうだ。",
          "The funnel is mounted. Pour water in to send steam into the oven.",
          "info"
        );
        return;
      }

      // --- 場面B：二連バランス計量台（山場：800/500/300 → 400:400） ---
      case "scale-vessel": {
        if (state.scaleSolved) return;
        const idx = Number(btn.dataset.idx);

        // 左皿（800ml）未設置
        if (idx === 0 && !state.bottle800Placed) {
          if (sel === "milk-bottle") {
            removeItem("milk-bottle");
            state.bottle800Placed = true;
            state.milk[0] = 800;
            Sound.bonsaiPut();
            setTimeout(() => Sound.metalClink(0.96), 100);
            syncWideScenes();
            syncZoomState();
            if (state.funnel300Placed) {
              showToastPair(
                "800mlミルク瓶を左皿に置いた！器をタップして400 : 400に分けよう。",
                "Placed the 800ml milk bottle! Tap vessels to pour and reach 400 : 400.",
                "success",
                2400
              );
            } else {
              showToastPair(
                "800mlミルク瓶を左皿に置いた。右の補助枠に300mlの器が欲しい。",
                "Placed the 800ml milk bottle. Now you need a 300ml vessel for the right ring.",
                "success",
                2200
              );
            }
            scheduleSave();
            return;
          }
          if (sel === "funnel") {
            Sound.woodCrack(0.94);
            showToastPair(
              "底が抜けていて液体が溜まらない。何かで塞げないだろうか。",
              "The bottom spout is open—liquid would drain out. Can you plug it?",
              "error"
            );
            return;
          }
          if (sel === "funnel-plugged") {
            Sound.tap();
            showToastPair(
              "それは右の300ml補助枠にぴったり合いそうだ。",
              "That fits the 300ml ring holder on the right.",
              "info"
            );
            return;
          }
          Sound.tap();
          showToastPair(
            "左の受け皿は空だ。800mlのミルク瓶を置けそうだ。",
            "The left scale pan is empty—sized for an 800ml milk bottle.",
            "info"
          );
          return;
        }

        // 右補助枠（300ml）未設置
        if (idx === 2 && !state.funnel300Placed) {
          if (sel === "funnel") {
            Sound.woodCrack(0.92);
            showToastPair(
              "底が抜けていて液体が溜まらない。何かで塞げないだろうか。",
              "The bottom spout is open—liquid would drain out. Can you plug it?",
              "error",
              2200
            );
            return;
          }
          if (sel === "funnel-plugged") {
            removeItem("funnel-plugged");
            state.funnel300Placed = true;
            state.milk[2] = 0;
            Sound.bonsaiPut();
            setTimeout(() => Sound.metalClink(1.04), 100);
            syncWideScenes();
            syncZoomState();
            if (state.bottle800Placed) {
              showToastPair(
                "栓付き300ml漏斗をセットした！器をタップして400 : 400に分けよう。",
                "Mounted the plugged 300ml funnel! Tap vessels to pour and reach 400 : 400.",
                "success",
                2400
              );
            } else {
              showToastPair(
                "栓付き300ml漏斗を右枠にセットした。あとは左皿に800mlのミルク瓶だ。",
                "Mounted the plugged 300ml funnel. Now place an 800ml milk bottle on the left pan.",
                "success",
                2200
              );
            }
            scheduleSave();
            return;
          }
          if (sel === "milk-bottle") {
            Sound.tap();
            showToastPair(
              "800mlのミルク瓶は左の受け皿に置こう。",
              "Place the 800ml milk bottle on the left pan.",
              "info"
            );
            return;
          }
          Sound.tap();
          showToastPair(
            "300ml用の補助リング枠だ。300mlを量れる器をセットできそうだ。",
            "A 300ml ring holder—needs a vessel that can hold 300ml.",
            "info"
          );
          return;
        }

        // 中央ポット（500ml）または設置済み容器を、もう片方が未設置の状態でタップ
        if (!state.bottle800Placed || !state.funnel300Placed) {
          if (sel === "funnel") {
            Sound.woodCrack(0.92);
            showToastPair(
              "底が抜けていて液体が溜まらない。何かで塞げないだろうか。",
              "The bottom spout is open—liquid would drain out. Can you plug it?",
              "error"
            );
            return;
          }
          if (sel === "milk-bottle" && !state.bottle800Placed) {
            Sound.tap();
            showToastPair(
              "800mlのミルク瓶は左の受け皿に置こう。",
              "Place the 800ml milk bottle on the left pan.",
              "info"
            );
            return;
          }
          if (sel === "funnel-plugged" && !state.funnel300Placed) {
            Sound.tap();
            showToastPair(
              "栓付き300ml漏斗は右の補助枠にセットしよう。",
              "Set the plugged 300ml funnel in the right ring holder.",
              "info"
            );
            return;
          }
          Sound.tap();
          if (state.bottle800Placed && !state.funnel300Placed) {
            showToastPair(
              "800mlのミルクが入っている。右の補助枠に300mlの器が欲しい。",
              "800ml of milk is ready. You still need a 300ml vessel for the right ring.",
              "info"
            );
          } else if (!state.bottle800Placed && state.funnel300Placed) {
            showToastPair(
              "栓付き300ml漏斗はセット済み。左皿に800mlのミルク瓶を置こう。",
              "The 300ml funnel is ready. Place the 800ml milk bottle on the left pan.",
              "info"
            );
          } else {
            showToastPair(
              "中央の500ml計量ポットだ。左右の器を揃えてから量り分けよう。",
              "A fixed 500ml measuring pot. Set the left and right vessels first.",
              "info"
            );
          }
          return;
        }

        // 3容器すべて準備完了 → ミルク注ぎ移しパズル実行
        handleScalePourTap(idx);
        return;
      }

      case "scale-reset": {
        if (!state.bottle800Placed || !state.funnel300Placed || state.scaleSolved) return;
        state.milk = [800, 0, 0];
        selectedVessel = null;
        Sound.dial();
        setTimeout(() => Sound.metalClink(0.95), 90);
        syncScaleMilkInPlace();
        showToastPair(
          "初期状態（800・0・0）に戻した。",
          "Reset milk levels to 800 / 0 / 0.",
          "info",
          1600
        );
        scheduleSave();
        return;
      }

      case "claim-scale": {
        if (!state.scaleSolved || !state.scalePending) return;
        if (!hasInventorySpace()) {
          triggerErrorFeedback("持ち物がいっぱいだ。", "Inventory is full.");
          return;
        }
        state.scalePending = false;
        addItem("bakery-key");
        Sound.pickup();
        syncWideScenes();
        syncZoomState();
        showToastPair(
          "『店頭扉の真鍮本鍵』を手に入れた！",
          "Obtained the Bakery Brass Door Key!",
          "success",
          2200
        );
        scheduleSave();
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
    closeModal();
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

  // ========== 段階ヒント（現在未解決のマイルストーンに応じた3段階＋解答） ==========
  function getHintStages() {
    if (state.doorUnlocked) {
      return [[
        "店頭のガラス扉は開いています。夜明け前の石畳通りへ踏み出しましょう。",
        "The storefront glass door is open. Step out onto the pre-dawn cobblestone street!"
      ]];
    }
    if (state.items.includes("bakery-key")) {
      return [
        [
          "手に入れた『店頭扉の真鍮本鍵』で、正面のガラス扉を開けられそうです。",
          "The brass door key you obtained fits the storefront glass door."
        ],
        [
          "場面01『扉・パン塔』の左にある木枠のガラス扉を拡大し、本鍵を選んでタップしましょう。",
          "Zoom into the wooden storefront glass door on the left of Scene 01, select the key, and tap the lock."
        ]
      ];
    }

    // 1. パントリー3桁錠（542）
    if (!state.pantryUnlocked) {
      return [
        [
          "場面01の右にあるパントリー小扉の3桁ダイヤル錠と、中央の4段飾りパン塔を見比べてみましょう。",
          "Compare the 3-digit pantry lock on the right of Scene 01 with the 4-tier bread tower in the center."
        ],
        [
          "ダイヤルの上のメダルは、左から『穴が0個のパン』『穴が1個のパン』『穴が3個のパン』を表しています。棚の段ではなく、パンの穴の数ごとに合計を数えましょう。",
          "The medallions above the dials show 0 holes, 1 hole, and 3 holes. Count the total breads with each hole count across all tiers."
        ],
        [
          "穴0個＝クロワッサン3＋丸ブール2＝5、穴1個＝ベーグル4、穴3個＝プレッツェル2です。",
          "0 holes = 3 croissants + 2 boules = 5; 1 hole = 4 bagels; 3 holes = 2 pretzels."
        ],
        [
          "パントリー3桁錠を左から『5・4・2』に合わせましょう。",
          "Set the pantry dials from left to right to 5-4-2."
        ]
      ];
    }
    if (state.pantryItemsLeft.length > 0) {
      return [[
        "開いたパントリーの中にまだ道具が残っています。持ち物に空きを作って取り出しましょう。",
        "There is still an item inside the open pantry. Free a slot and tap the pantry to take it."
      ]];
    }

    // 2. 仕込み水ボトル開栓
    if (!state.bottleOpened) {
      return [
        [
          "パントリーから手に入れた『コルクスクリュー』が使えそうな場所が、場面02『作業台』にあります。",
          "Look in Scene 02 (Workbench) for something you can open with the Wooden Corkscrew."
        ],
        [
          "作業台の左上にあるコルク栓付きの仕込み水ボトルを拡大しましょう。",
          "Zoom into the corked water bottle on the upper-left shelf of Scene 02."
        ],
        [
          "『コルクスクリュー』を選んだ状態でボトルをタップすると開栓でき、コルク栓と仕込み水ボトルの両方を手に入れられます。",
          "Select the Wooden Corkscrew and tap the bottle to pull the cork and collect both the cork and water bottle."
        ]
      ];
    }

    // 3. 石窯・細口蒸気注水管
    if (!state.ovenSteamed) {
      return [
        [
          "場面03『石窯』の右下にある細い注水管に水を送ると、上のガラス点検窓に変化が起きそうです。",
          "Pouring water into the narrow pipe on the lower-right of Scene 03 (Brick Oven) should reveal something in the glass window above."
        ],
        [
          "そのままでは口が細すぎて水がこぼれてしまいます。液体を通す道具を先に差し込んでみましょう。",
          "The pipe opening is too narrow for the bottle alone. Mount a tool that channels liquid first."
        ],
        [
          "細口蒸気注水管を拡大し、まず『真鍮の漏斗』を差し込み、続いて『仕込み水ボトル』を選んで水を注ぎましょう。",
          "Zoom into the narrow steam pipe, insert the Brass Funnel first, then select the Water Bottle to pour water."
        ]
      ];
    }

    // 4. 保冷ミルク庫（緑→紅→蒼→黄→緑）
    if (!state.coolerUnlocked) {
      if (state.coolerPending) {
        return [[
          "保冷ミルク庫のロックは解除されています。空き枠を作って扉をタップし、ミルク瓶を取り出しましょう。",
          "The milk cooler is unlocked! Free an inventory slot and tap the door to take the milk bottle."
        ]];
      }
      return [
        [
          "場面03の石窯上部ガラス窓に浮かんだ『5本の段位バー』と、場面01の『4段飾りパン塔』を見比べてみましょう。",
          "Compare the 5 height bars on the steamed oven window (Scene 03) with the 4-tier bread tower (Scene 01)."
        ],
        [
          "5本のバーの高さは、パン塔の下からの段数（1段〜4段）に対応しています。各段に結ばれたリボンの色と形を確認しましょう。",
          "Each bar height corresponds to a tier of the bread tower from bottom (1) to top (4). Check the ribbon color & shape on each tier."
        ],
        [
          "下から 1段＝蒼◆、2段＝緑■、3段＝黄▲、4段＝紅●。バーの高さは左から『2 → 4 → 1 → 3 → 2』です。",
          "From bottom up: 1 = Blue ◆, 2 = Green ■, 3 = Yellow ▲, 4 = Red ●. The 5 bars read 2 → 4 → 1 → 3 → 2."
        ],
        [
          "場面02『作業台』右上の保冷ミルク庫で、ボタンを『緑■ → 紅● → 蒼◆ → 黄▲ → 緑■』の順に押しましょう。",
          "On the milk cooler (top-right of Scene 02), press: Green ■ → Red ● → Blue ◆ → Yellow ▲ → Green ■."
        ]
      ];
    }

    // 5. 漏斗 × コルク栓 合成
    if (!state.funnel300Placed && !state.items.includes("funnel-plugged")) {
      return [
        [
          "場面02の二連バランス計量台には、右側に『300ml』の器を置く補助枠があります。手元の道具をよく見てみましょう。",
          "The right ring on the balance scale (Scene 02) needs a 300ml vessel. Inspect the tools in your inventory closely."
        ],
        [
          "『真鍮の漏斗』のガラス胴体には『300ml』の目盛りが刻まれていますが、底に穴が空いたままでは液体が溜まりません。",
          "The Brass Funnel has 300ml graduations on its glass body, but its bottom spout is open."
        ],
        [
          "持ち物の中で『真鍮の漏斗』と『抜いたコルク栓』を組み合わせてみましょう（片方を選んで他方をタップ、または詳細画面のボタンから合体できます）。",
          "Combine the Brass Funnel and the Pulled Cork Stopper in your inventory (select one and tap the other, or use the combine button in item details)."
        ]
      ];
    }

    // 6. 二連バランス計量台セット＆油分けパズル
    if (!state.bottle800Placed || !state.funnel300Placed) {
      return [
        [
          "場面02の下中央にある『二連バランス計量台』を拡大し、揃った2つの器をセットしましょう。",
          "Zoom into the Dual Balance Scale in Scene 02 and place both vessels."
        ],
        [
          "左の受け皿に『800ml の新鮮ミルク瓶』、右の補助枠に『栓付き300ml漏斗カップ』をそれぞれ選んでタップします。",
          "Select the 800ml Fresh Milk Bottle for the left pan, and the Plugged 300ml Funnel Cup for the right ring."
        ]
      ];
    }

    if (state.scalePending) {
      return [[
        "計量台の中央引き出しが開いています。持ち物に空きを作って引き出しをタップし、本鍵を取り出しましょう。",
        "The center drawer is open! Free an inventory slot and tap the drawer to take the brass key."
      ]];
    }

    return [
      [
        "800ml・500ml・300mlの3容器をタップで注ぎ移し、左と中央を『400ml : 400ml』に揃えましょう（右下の ↺ でいつでも戻せます）。",
        "Pour milk between the 800ml, 500ml, and 300ml vessels to split it into 400ml : 400ml (use the lower-right ↺ lever anytime to reset)."
      ],
      [
        "まずは 800→500、続いて 500→300 と注ぐと『300 / 200 / 300』になります。そこから 300ml の漏斗を空にして 200ml を右へ移すのがカギです。",
        "Start with 800→500, then 500→300 to get (300 / 200 / 300). Empty the 300ml funnel back to 800, then move 200ml into the 300ml funnel."
      ],
      [
        "『600 / 0 / 200』まで作れたら、800→500 で『100 / 500 / 200』とし、500→300 でちょうど 100ml だけ溢れさせずに抜くと 400ml が残ります！",
        "Once at (600 / 0 / 200), pour 800→500 to get (100 / 500 / 200), then top up 500→300 (takes 100ml) to leave 400ml in the center!"
      ],
      [
        "最短7手（初期 800/0/0 から）：①800→500 ②500→300 ③300→800 ④500→300 ⑤800→500 ⑥500→300 ⑦300→800 で『400 / 400 / 0』達成です。",
        "7-step solution (from 800/0/0): 1) 800→500, 2) 500→300, 3) 300→800, 4) 500→300, 5) 800→500, 6) 500→300, 7) 300→800 → (400 / 400 / 0)."
      ]
    ];
  }

  function closeModal() {
    activeModalState = null;
    currentHintStages = null;
    modalBackdrop.classList.add("hidden");
    notifyDev();
  }

  function inspectItem(itemId) {
    const meta = itemText(itemId);
    if (!meta.img) return;
    activeModalState = { type: "inspect", itemId };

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

    // 導線②：詳細モーダル内のインベントリ合成ボタン（漏斗 ⇔ コルク栓）
    const canOfferCombine =
      (itemId === "funnel" && state.items.includes("cork")) ||
      (itemId === "cork" && state.items.includes("funnel"));

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    if (canOfferCombine) {
      const combineBtn = document.createElement("button");
      combineBtn.type = "button";
      combineBtn.className = "minimal-btn combine-btn";
      combineBtn.style.flex = "1 1 100%";
      combineBtn.textContent = itemId === "funnel"
        ? tr("コルク栓を下穴に詰める", "Plug bottom spout with cork")
        : tr("真鍮の漏斗に詰める", "Plug into the brass funnel");
      combineBtn.addEventListener("click", () => {
        const keepIdx = state.items.indexOf(itemId);
        closeModal();
        tryCombineFunnelAndCork(keepIdx);
      });
      actions.appendChild(combineBtn);
    }

    const keepBtn = document.createElement("button");
    keepBtn.type = "button";
    keepBtn.className = "minimal-btn primary";
    keepBtn.textContent = tr("選択したまま閉じる", "Keep Selected");
    keepBtn.addEventListener("click", () => {
      Sound.tap();
      closeModal();
    });

    const deselBtn = document.createElement("button");
    deselBtn.type = "button";
    deselBtn.className = "minimal-btn";
    deselBtn.textContent = tr("選択解除", "Deselect");
    deselBtn.addEventListener("click", () => {
      Sound.tap();
      state.selectedSlot = -1;
      renderInventory();
      setMessagePair("選択を解除した。", "Item deselected.", false);
      scheduleSave();
      closeModal();
    });

    actions.appendChild(keepBtn);
    actions.appendChild(deselBtn);
    modalBody.appendChild(actions);

    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function renderHintStep() {
    if (!currentHintStages) return;
    const canMore = currentHintShown < currentHintStages.length - 1;
    modalTitle.textContent = tr("ヒント", "Hint");
    modalBody.innerHTML = "";
    const tag = document.createElement("p");
    tag.className = "hint-step-tag";
    tag.textContent = `HINT ${currentHintShown + 1} / ${currentHintStages.length}`;
    const body = document.createElement("p");
    body.style.margin = "0";
    body.textContent = tr(currentHintStages[currentHintShown][0], currentHintStages[currentHintShown][1]);
    const actions = document.createElement("div");
    actions.className = "modal-actions";

    if (canMore) {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "minimal-btn";
      nextBtn.style.flex = "1";
      nextBtn.textContent = tr("さらに詳しく見る", "More Detail");
      nextBtn.addEventListener("click", () => {
        Sound.tap();
        currentHintShown += 1;
        renderHintStep();
      });
      actions.appendChild(nextBtn);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "minimal-btn primary";
    closeBtn.textContent = tr("閉じる", "Close");
    closeBtn.addEventListener("click", () => {
      Sound.tap();
      closeModal();
    });
    actions.appendChild(closeBtn);

    modalBody.appendChild(tag);
    modalBody.appendChild(body);
    modalBody.appendChild(actions);
  }

  function openHintModal() {
    currentHintStages = getHintStages();
    currentHintShown = 0;
    activeModalState = { type: "hint" };
    state.hintsUsed += 1;
    window.__escapeHintCount = state.hintsUsed;
    scheduleSave();

    renderHintStep();
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function openMenuModal() {
    activeModalState = { type: "menu" };
    modalTitle.textContent = tr("メニュー", "Menu");
    modalBody.innerHTML = "";

    const info = document.createElement("p");
    info.style.cssText = "margin:0 0 12px; color:var(--text-muted); font-size:0.8rem;";
    info.textContent = tr("進行状況は自動でセーブされています。", "Your progress is saved automatically.");

    const actions = document.createElement("div");
    actions.className = "modal-actions";
    actions.style.flexDirection = "column";

    const btnLangMenu = document.createElement("button");
    btnLangMenu.type = "button";
    btnLangMenu.className = "minimal-btn";
    btnLangMenu.style.width = "100%";
    btnLangMenu.textContent = tr("Language: English (EN)", "言語切替：日本語 (JP)");
    btnLangMenu.addEventListener("click", () => {
      Sound.tap();
      if (I18N) I18N.toggleLang();
    });

    const btnTitle = document.createElement("button");
    btnTitle.type = "button";
    btnTitle.className = "minimal-btn";
    btnTitle.style.width = "100%";
    btnTitle.textContent = tr("タイトルへ戻る", "Back to Title");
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
    btnReset.textContent = tr("最初からやり直す", "Restart Game");
    btnReset.addEventListener("click", () => {
      Sound.tap();
      clearSave();
      closeModal();
      startGame(false);
    });

    actions.appendChild(btnLangMenu);
    actions.appendChild(btnTitle);
    actions.appendChild(btnReset);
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
    if (coolerResetTimer) { clearTimeout(coolerResetTimer); coolerResetTimer = null; }
    coolerChecking = false;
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
      setMessagePair(
        "午前3時50分。未明の石窯パン工房。店頭のガラス扉は閉ざされている。",
        "3:50 AM. The pre-dawn brick oven bakery. The storefront glass door is locked.",
        false
      );
    } else {
      setMessagePair("探索を再開した。", "Resumed your exploration.", false);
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
    if (clearTimer !== null || state.doorUnlocked || state.cleared) return;
    Sound.tap();
    openHintModal();
  });

  btnMenu.addEventListener("click", () => {
    if (clearTimer !== null || state.doorUnlocked || state.cleared) return;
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
    if (!btn || btn.disabled || btn.classList.contains("hidden")) return;
    handleZoomAction(btn);
  });

  // インベントリ選択・導線①直接タップ合成（漏斗 ⇔ コルク栓）・再タップで詳細確認モーダル
  invSlotsEl.addEventListener("click", (ev) => {
    if (clearTimer !== null || state.doorUnlocked || state.cleared) return;
    const btn = ev.target.closest(".inv-slot");
    if (!btn || btn.disabled) return;
    const idx = Number(btn.dataset.slot);
    const itemId = state.items[idx];
    if (!itemId || !ITEM_META[itemId]) return;

    // すでに選択中スロットを再タップ → 詳細確認モーダル
    if (state.selectedSlot === idx) {
      Sound.tap();
      inspectItem(itemId);
      return;
    }

    // 導線①：漏斗 ⇔ コルク栓 直接合成チェック
    const selId = getSelectedItem();
    if (
      (selId === "funnel" && itemId === "cork") ||
      (selId === "cork" && itemId === "funnel")
    ) {
      tryCombineFunnelAndCork(idx);
      return;
    }

    Sound.tap();
    state.selectedSlot = idx;
    renderInventory();
    setMessagePair(
      `『${ITEM_META[itemId].fullName}』を選択中。もう一度タップで詳細確認。`,
      `Selected "${ITEM_META[itemId].enFullName}". Tap again to inspect.`,
      false
    );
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
    if (I18N && I18N.isEn()) {
      return `Escaped "AM 3:50 Brick Oven Bakery"! (TIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed})\n${PUBLIC_URL}\n#5minescape #ESCAPE_HOURS`;
    }
    return `『AM 3:50 の石窯パン工房』を脱出した！（TIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}）\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      lastShareState = "copied";
      if (shareFeedback) shareFeedback.textContent = tr("結果をクリップボードにコピーしました", "Copied result to clipboard.");
    } catch (_) {
      lastShareState = "url";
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
      { label: "resetGame", run() { startGame(false); } },
      { label: "場面A", run() { closeZoom(false); setScene("A", false); } },
      { label: "場面B", run() { closeZoom(false); setScene("B", false); } },
      { label: "場面C", run() { closeZoom(false); setScene("C", false); } },
      { label: "寄:扉", run() { setScene("A", false); openZoom("door"); } },
      { label: "寄:パン塔", run() { setScene("A", false); openZoom("tower"); } },
      { label: "寄:パントリー", run() { setScene("A", false); openZoom("pantry"); } },
      { label: "寄:水ボトル", run() { setScene("B", false); openZoom("bottle"); } },
      { label: "寄:保冷庫", run() { setScene("B", false); openZoom("cooler"); } },
      { label: "寄:計量台", run() { setScene("B", false); openZoom("scale"); } },
      { label: "寄:蒸気窓", run() { setScene("C", false); openZoom("steam-window"); } },
      { label: "寄:注水管", run() { setScene("C", false); openZoom("pipe"); } },
      {
        label: "unlockPantry",
        run() {
          state.pantryDials = PANTRY_SOLUTION.slice();
          state.pantryUnlocked = true;
          state.pantryItemsLeft = [];
          if (!state.items.includes("corkscrew") && !state.bottleOpened) addItem("corkscrew");
          if (!state.items.includes("funnel") && !state.items.includes("funnel-plugged") && !state.funnelMountedOnPipe && !state.funnel300Placed) addItem("funnel");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "openBottle",
        run() {
          removeItem("corkscrew");
          state.bottleOpened = true;
          state.bottleItemsLeft = [];
          if (!state.items.includes("cork") && !state.items.includes("funnel-plugged") && !state.funnel300Placed) addItem("cork");
          if (!state.items.includes("water-bottle") && !state.ovenSteamed) addItem("water-bottle");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "steamOven",
        run() {
          removeItem("water-bottle");
          state.ovenSteamed = true;
          state.funnelMountedOnPipe = false;
          if (!state.items.includes("funnel") && !state.items.includes("funnel-plugged") && !state.funnel300Placed) addItem("funnel");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "unlockCooler",
        run() {
          state.coolerSeq = COOLER_SOLUTION.slice();
          state.coolerUnlocked = true;
          state.coolerPending = false;
          if (!state.items.includes("milk-bottle") && !state.bottle800Placed) addItem("milk-bottle");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "givePlugged",
        run() {
          state.ovenSteamed = true;
          removeItem("funnel");
          removeItem("cork");
          if (!state.items.includes("funnel-plugged") && !state.funnel300Placed) addItem("funnel-plugged");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "readyScale",
        run() {
          state.ovenSteamed = true;
          state.coolerUnlocked = true;
          state.bottle800Placed = true;
          state.funnel300Placed = true;
          state.milk = [800, 0, 0];
          state.scaleSolved = false;
          state.scalePending = false;
          removeItem("milk-bottle");
          removeItem("funnel-plugged");
          selectedVessel = null;
          setScene("B", false);
          openZoom("scale");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "solveScale",
        run() {
          state.bottle800Placed = true;
          state.funnel300Placed = true;
          state.milk = [400, 400, 0];
          state.scaleSolved = true;
          state.scalePending = false;
          selectedVessel = null;
          if (!state.items.includes("bakery-key") && !state.doorUnlocked) addItem("bakery-key");
          syncWideScenes();
          syncZoomState();
        }
      },
      {
        label: "openClear",
        run() {
          state.pantryUnlocked = true;
          state.doorUnlocked = true;
          syncWideScenes();
          triggerClear();
        }
      }
    ],
    onContextChange: null
  };

  function applyLanguage() {
    if (I18N) I18N.applyMeta(PAGE_META);
    const titleHeading = $("title-heading");
    const titleLead = $("title-lead");
    const clearHeading = $("clear-heading");
    const clearStoryText = $("clear-story-text");
    const guardText = $("landscape-guard-text");

    if (titleHeading) {
      titleHeading.innerHTML = tr(
        "AM 3:50 の<br />石窯パン工房",
        "AM 3:50<br />Brick Oven Bakery"
      );
    }
    if (titleLead) {
      titleLead.innerHTML = tr(
        "夜明け前の紺色が窓の外に広がる、静かな仕込み時間。<br />赤煉瓦の石窯が灯る工房の扉は、真鍮錠で閉ざされている。<br />道具を工夫し、工房の仕掛けを解いて通りへ出よう。",
        "Deep pre-dawn blue waits beyond the storefront glass.<br />A brass lock seals the warm brick-oven bakery.<br />Repurpose tools and measure milk evenly to escape."
      );
    }
    if (clearHeading) clearHeading.textContent = tr("夜明け前の通りへ脱出！", "Escaped Before Dawn!");
    if (clearStoryText) {
      clearStoryText.innerHTML = tr(
        "真鍮の本鍵を回すと、木枠の扉が軽やかに開いた。<br />石窯の熾火と香ばしい麦の香りを背に、<br />まだ静かな未明の石畳通りへ踏み出した——。",
        "You turn the brass key and the wooden glass door swings open.<br />With glowing embers and warm bread behind you,<br />you step onto the quiet pre-dawn cobblestone street."
      );
    }
    if (guardText) guardText.textContent = tr("縦画面でプレイしてください", "Please rotate to portrait mode");

    btnStart.textContent = tr("はじめる", "Start");
    btnContinue.textContent = tr("つづきから", "Continue");
    btnMenu.textContent = tr("メニュー", "Menu");
    btnMenu.setAttribute("aria-label", tr("メニューを開く", "Open menu"));
    btnHint.setAttribute("aria-label", tr("ヒントを見る", "Show hint"));
    btnMute.setAttribute("aria-label", tr("音声切替", "Toggle sound"));
    btnTitleMute.setAttribute("aria-label", tr("音声切替", "Toggle sound"));
    stageZoomCloseBar.textContent = tr("↩ 戻る", "↩ Back");
    stageZoomCloseBar.setAttribute("aria-label", tr("引きの視点に戻る", "Return to room view"));
    navLeft.setAttribute("aria-label", tr("左の場面を見る", "Previous wall"));
    navRight.setAttribute("aria-label", tr("右の場面を見る", "Next wall"));
    modalClose.setAttribute("aria-label", tr("閉じる", "Close"));
    btnPostX.textContent = tr("Xでポスト", "Post on X");
    btnShare.textContent = tr("結果をコピー", "Copy Result");
    btnReplay.textContent = tr("もう一度遊ぶ", "Play Again");

    [btnLang, btnTitleLang, btnClearLang].forEach((b) => {
      if (!b || !I18N) return;
      b.textContent = I18N.formatToggleLabel();
      b.setAttribute("aria-label", I18N.formatToggleAria());
    });

    if (roomLabel && SCENES[state.scene]) {
      roomLabel.textContent = tr(SCENES[state.scene].name, SCENES[state.scene].enName);
    }
    if (messageText && lastMessagePair) {
      messageText.textContent = tr(lastMessagePair[0], lastMessagePair[1]);
    }
    if (zoomTopToast && lastToastPair && !zoomTopToast.classList.contains("hidden")) {
      zoomTopToast.textContent = tr(lastToastPair[0], lastToastPair[1]);
    }
    if (shareFeedback && lastShareState === "copied") {
      shareFeedback.textContent = tr("結果をクリップボードにコピーしました", "Copied result to clipboard.");
    }

    const hsLabels = {
      door: ["木枠の店頭ガラス扉を見る", "Inspect the storefront glass door"],
      tower: ["4段アイアン飾りパン塔を見る", "Inspect the 4-tier bread tower"],
      pantry: ["パントリー木製小扉を見る", "Inspect the pantry wooden door"],
      bottle: ["コルク栓付きの仕込み水ボトルを見る", "Inspect the corked water bottle"],
      cooler: ["保冷ミルク庫を見る", "Inspect the cold milk cooler"],
      scale: ["二連バランス計量台を見る", "Inspect the dual balance scale"],
      "steam-window": ["石窯上部のガラス点検窓を見る", "Inspect the oven steam glass window"],
      pipe: ["石窯の細口蒸気注水管を見る", "Inspect the narrow steam water pipe"]
    };
    document.querySelectorAll(".hotspot[data-open]").forEach((btn) => {
      const pair = hsLabels[btn.dataset.open];
      if (pair) btn.setAttribute("aria-label", tr(pair[0], pair[1]));
    });

    renderInventory();
    syncWideScenes();
    syncZoomState();
    syncZoomLangNote();
    syncPostXLink();

    if (activeModalState && !modalBackdrop.classList.contains("hidden")) {
      if (activeModalState.type === "inspect") inspectItem(activeModalState.itemId);
      else if (activeModalState.type === "hint") renderHintStep();
      else if (activeModalState.type === "menu") openMenuModal();
    }
  }

  [btnLang, btnTitleLang, btnClearLang].forEach((b) => {
    if (!b) return;
    b.addEventListener("click", () => {
      Sound.tap();
      if (I18N) I18N.toggleLang();
    });
  });
  if (I18N) I18N.onChange(applyLanguage);

  // 初期化
  initStaticPlacements();
  syncMuteUI();
  refreshContinueButton();
  applyLanguage();
  preloadTier1();
})();
