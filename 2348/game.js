(() => {
  const V = "v=3";
  const a = (p) => `${p}?${V}`;

  const STORAGE_KEY = "2348_darkroom_save_v2";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  const FILMBOX_CODE = [4, 8, 3]; // ゴミ箱の廃棄メモ（赤塗りつぶし）を赤色安全灯で見ると 483 が現れる
  const TIMER_OPTIONS = [2, 4, 8, 16];
  const CORRECT_EXPOSE_SEC = 8;
  const FOCUS_TARGET = 68;
  const FOCUS_TOLERANCE = 7;
  // 裏焼き（左右反転）写真上の3×3経路 1→4→5→9→6→3 を左右反転 → 実キーパッド 365741
  const ANSWER_CODE = "365741";
  const NAIVE_UNMIRRORED_CODE = "145963";

  const ROOM_NAMES = ["現像シンク", "引き伸ばし機", "遮光扉・スイッチ"];
  const SCENE_IDS = ["scene-sink", "scene-enlarger", "scene-door"];

  const ZOOM_LABELS = {
    trays: "現像トレイ",
    bottles: "薬品棚",
    drying: "乾燥ライン",
    drain: "排水口・バケツ",
    enlarger: "引き伸ばし機",
    timer: "露光タイマー",
    focus: "ピント調整（イーゼル）",
    paperbox: "印画紙の遮光箱",
    filmbox: "フィルム保管箱",
    padlock: "3桁ダイヤル錠",
    stool: "スツール・ゴミ箱",
    memo: "ゴミ箱の廃棄メモ",
    switches: "照明スイッチ盤",
    keypad: "キーパッド",
    rack: "備品ラック"
  };

  const ASSETS = {
    sceneSink: a("assets/scene-sink.webp"),
    sceneSinkSafe: a("assets/scene-sink-safe.webp"),
    sceneSinkOff: a("assets/scene-sink-off.webp"),
    layerSinkFixer: a("assets/layers/layer-sink-fixer.webp"),
    patchSinkFixerSafe: a("assets/parts/scene-sink-fixer-safe.webp"),
    patchSinkFixerOff: a("assets/parts/scene-sink-fixer-off.webp"),
    patchSinkTray3Filled: a("assets/parts/scene-sink-tray3-filled.webp"),
    patchSinkTray3Safe: a("assets/parts/scene-sink-tray3-filled-safe.webp"),
    patchSinkTray3Off: a("assets/parts/scene-sink-tray3-filled-off.webp"),

    sceneEnlarger: a("assets/scene-enlarger.webp"),
    sceneEnlargerSafe: a("assets/scene-enlarger-safe.webp"),
    sceneEnlargerOff: a("assets/scene-enlarger-off.webp"),
    patchEnlargerOpen: a("assets/parts/scene-enlarger-filmbox-open.webp"),
    patchEnlargerOpenSafe: a("assets/parts/scene-enlarger-filmbox-open-safe.webp"),
    patchEnlargerOpenOff: a("assets/parts/scene-enlarger-filmbox-open-off.webp"),

    sceneDoor: a("assets/scene-door.webp"),
    sceneDoorSafe: a("assets/scene-door-safe.webp"),
    sceneDoorOff: a("assets/scene-door-off.webp"),
    patchDoorBeaker: a("assets/parts/scene-door-beaker.webp"),
    patchDoorBeakerSafe: a("assets/parts/scene-door-beaker-safe.webp"),
    patchDoorBeakerOff: a("assets/parts/scene-door-beaker-off.webp"),

    zoomBottles: a("assets/zoom-bottles.webp"),
    layerBottleFixer: a("assets/layers/layer-bottle-fixer.webp"),
    zoomDrying: a("assets/zoom-drying.webp"),
    zoomDrain: a("assets/zoom-drain.webp"),

    zoomTrays: a("assets/zoom-trays.webp"),
    trayFaucet: a("assets/parts/tray-faucet-water.webp"),
    tray3Half: a("assets/parts/tray3-half.webp"),
    tray3Full: a("assets/parts/tray3-full.webp"),
    tray1Dev: a("assets/parts/tray1-dev.webp"),
    tray1DevWhite: a("assets/parts/tray1-dev-white.webp"),
    tray1DevBlack: a("assets/parts/tray1-dev-black.webp"),
    tray2Stop: a("assets/parts/tray2-stop.webp"),
    tray3Fix: a("assets/parts/tray3-fix.webp"),

    zoomEnlarger: a("assets/zoom-enlarger.webp"),
    zoomEnlargerNeg: a("assets/zoom-enlarger-neg.webp"),
    zoomEnlargerReady: a("assets/zoom-enlarger-ready.webp"),
    zoomEnlargerExpSharp: a("assets/zoom-enlarger-exposing-sharp.webp"),
    zoomEnlargerExpBlur: a("assets/zoom-enlarger-exposing-blur.webp"),

    zoomTimer: a("assets/zoom-timer.webp"),
    timerDial2: a("assets/parts/timer-dial-2s.webp"),
    timerDial4: a("assets/parts/timer-dial-4s.webp"),
    timerDial8: a("assets/parts/timer-dial-8s.webp"),
    timerDial16: a("assets/parts/timer-dial-16s.webp"),

    zoomEaselFocus: a("assets/zoom-easel-focus.webp"),
    focusNegProj: a("assets/focus-negative-proj.webp"),
    focusWheel: a("assets/parts/focus-wheel.webp"),

    zoomPaperbox: a("assets/zoom-paperbox.webp"),
    zoomPaperboxOpen: a("assets/zoom-paperbox-open.webp"),

    zoomFilmboxClosed: a("assets/zoom-filmbox-closed.webp"),
    zoomFilmboxOpen: a("assets/zoom-filmbox-open.webp"),
    layerFilmboxNeg: a("assets/layers/layer-filmbox-negative.webp"),

    zoomPadlock: a("assets/zoom-padlock.webp"),

    zoomStool: a("assets/zoom-stool.webp"),
    zoomMemoWhite: a("assets/zoom-memo-white.webp"),
    zoomMemoSafe: a("assets/zoom-memo-safe.webp"),

    zoomSwitches: a("assets/zoom-switches.webp"),
    swWhiteOff: a("assets/parts/sw-white-off.webp"),
    swSafeOn: a("assets/parts/sw-safe-on.webp"),

    zoomKeypad: a("assets/zoom-keypad.webp"),

    zoomRack: a("assets/zoom-rack.webp"),
    layerRackBeaker: a("assets/layers/layer-rack-beaker.webp"),

    photoSharp: a("assets/developed-photo-sharp.webp"),
    photoBlur: a("assets/developed-photo-blur.webp")
  };

  // trim_layers.py / parts manifest 実測配置座標（720x960基準・ズレ0px）
  const LAYER_STYLE = {
    bottleFixer: "left:54.58%; top:36.67%; width:20.83%; height:26.15%;",
    rackBeaker: "left:35.00%; top:33.85%; width:20.56%; height:16.56%;",
    filmboxNeg: "left:22.78%; top:35.62%; width:51.81%; height:13.02%;",
    swWhiteOff: "left:35.14%; top:50.21%; width:8.06%; height:10.00%;",
    swSafeOn: "left:57.22%; top:50.21%; width:7.64%; height:10.00%;",
    trayFaucet: "left:0.00%; top:25.52%; width:58.47%; height:25.94%;",
    tray1: "left:0.00%; top:44.79%; width:36.81%; height:20.42%;",
    tray2: "left:33.06%; top:44.79%; width:32.92%; height:20.42%;",
    tray3: "left:63.06%; top:44.79%; width:35.97%; height:20.42%;",
    timerDial: "left:39.86%; top:48.75%; width:20.00%; height:15.00%;"
  };

  const KP_DIGITS = {};
  "0123456789".split("").forEach((ch) => { KP_DIGITS[ch] = a(`assets/digits/kp-${ch}.webp`); });
  KP_DIGITS["-"] = a("assets/digits/kp-dash.webp");

  const LED_DIGITS = {};
  "0123456789s".split("").forEach((ch) => { LED_DIGITS[ch] = a(`assets/digits/led-${ch}.webp`); });

  const DIAL_TILES = Array.from({ length: 10 }, (_, i) => a(`assets/parts/dial-${i}.webp`));
  const TIMER_DIALS = {
    2: ASSETS.timerDial2,
    4: ASSETS.timerDial4,
    8: ASSETS.timerDial8,
    16: ASSETS.timerDial16
  };

  const ITEM_DEFS = {
    fixer: {
      id: "fixer",
      name: "定着原液(1:1)",
      inspectable: true,
      desc: "茶色い遮光瓶に入った定着液の濃縮原液。ラベルに「1:1」とある。同量の水で薄めて使う必要がある。",
      img: a("assets/item-fixer.webp")
    },
    beakerEmpty: {
      id: "beakerEmpty",
      name: "計量カップ",
      inspectable: false,
      desc: "備品ラックから取った暗室用の計量カップ。蛇口から水を汲めそうだ。",
      img: a("assets/item-beaker-empty.webp")
    },
    beakerWater: {
      id: "beakerWater",
      name: "水入りカップ",
      inspectable: false,
      desc: "シンクの蛇口で水を汲んだ計量カップ。定着原液を1:1に薄めるのに使える。",
      img: a("assets/item-beaker-water.webp")
    },
    negative: {
      id: "negative",
      name: "ネガフィルム",
      inspectable: true,
      desc: "キャリアに収まった35mmネガフィルム。肉眼では小さすぎて内容が読み取れない。",
      img: a("assets/item-negative.webp")
    },
    paperRaw: {
      id: "paperRaw",
      name: "未露光の印画紙",
      inspectable: false,
      desc: "遮光箱から取り出した未使用の印画紙。白灯を点けると感光してしまう。",
      img: a("assets/item-paper.webp")
    },
    paperExposed: {
      id: "paperExposed",
      name: "露光済み印画紙",
      inspectable: false,
      desc: "引き伸ばし機で露光した印画紙。白灯を点ける前に現像シンクへ通そう。",
      img: a("assets/item-paper.webp")
    },
    paperDeveloping: {
      id: "paperDeveloping",
      name: "現像中の印画紙",
      inspectable: false,
      desc: "現像液に通した印画紙。像が浮かび上がっている。進行を止める必要がある。",
      img: a("assets/item-paper.webp")
    },
    paperStopped: {
      id: "paperStopped",
      name: "停止済みの印画紙",
      inspectable: false,
      desc: "停止液に通した印画紙。最後に定着液へ浸せば白灯の下でも見られる。",
      img: a("assets/item-paper.webp")
    },
    photoBlur: {
      id: "photoBlur",
      name: "ピンボケの写真",
      inspectable: true,
      openOnFirstClick: true,
      desc: "現像はできたが、引き伸ばし機のピントが合っておらず全体がぼやけて判読できない。",
      img: a("assets/item-photo.webp")
    },
    photo: {
      id: "photo",
      name: "現像済みの写真",
      inspectable: true,
      openOnFirstClick: true,
      desc: "ピントも露出も鮮明に焼き付いたモノクロ写真。壁のキーパッドと管理シールが写っている。",
      img: a("assets/item-photo.webp")
    }
  };

  // 段階的プリロード（起動時はTier 1のみ先行）
  const IMAGE_CACHE = new Map();
  function warmImages(urls) {
    urls.forEach((src) => {
      if (!src || IMAGE_CACHE.has(src)) return;
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      IMAGE_CACHE.set(src, img);
    });
  }

  const TIER1_IMAGES = [
    ASSETS.sceneSink, ASSETS.layerSinkFixer,
    ASSETS.sceneEnlarger,
    ASSETS.sceneDoor, ASSETS.patchDoorBeaker
  ];

  const TIER2_IMAGES = [
    ASSETS.sceneSinkSafe, ASSETS.sceneSinkOff,
    ASSETS.patchSinkFixerSafe, ASSETS.patchSinkFixerOff,
    ASSETS.patchSinkTray3Filled, ASSETS.patchSinkTray3Safe, ASSETS.patchSinkTray3Off,
    ASSETS.sceneEnlargerSafe, ASSETS.sceneEnlargerOff,
    ASSETS.patchEnlargerOpen, ASSETS.patchEnlargerOpenSafe, ASSETS.patchEnlargerOpenOff,
    ASSETS.sceneDoorSafe, ASSETS.sceneDoorOff,
    ASSETS.patchDoorBeakerSafe, ASSETS.patchDoorBeakerOff,
    ASSETS.zoomSwitches, ASSETS.swWhiteOff, ASSETS.swSafeOn,
    ASSETS.zoomBottles, ASSETS.layerBottleFixer, ASSETS.zoomDrying, ASSETS.zoomDrain,
    ASSETS.zoomTrays, ASSETS.trayFaucet, ASSETS.tray3Half, ASSETS.tray3Full,
    ASSETS.tray1Dev, ASSETS.tray1DevWhite, ASSETS.tray1DevBlack, ASSETS.tray2Stop, ASSETS.tray3Fix,
    ASSETS.zoomStool, ASSETS.zoomMemoWhite, ASSETS.zoomMemoSafe,
    ASSETS.zoomFilmboxClosed, ASSETS.zoomFilmboxOpen, ASSETS.layerFilmboxNeg,
    ASSETS.zoomPadlock, ...DIAL_TILES,
    ASSETS.zoomRack, ASSETS.layerRackBeaker,
    ASSETS.zoomPaperbox, ASSETS.zoomPaperboxOpen,
    ASSETS.zoomEnlarger, ASSETS.zoomEnlargerNeg, ASSETS.zoomEnlargerReady,
    ASSETS.zoomEnlargerExpSharp, ASSETS.zoomEnlargerExpBlur,
    ASSETS.zoomTimer, ...Object.values(TIMER_DIALS), ...Object.values(LED_DIGITS),
    ASSETS.zoomEaselFocus, ASSETS.focusNegProj, ASSETS.focusWheel,
    ASSETS.zoomKeypad, ...Object.values(KP_DIGITS),
    ASSETS.photoSharp, ASSETS.photoBlur,
    ITEM_DEFS.fixer.img, ITEM_DEFS.beakerEmpty.img, ITEM_DEFS.beakerWater.img,
    ITEM_DEFS.negative.img, ITEM_DEFS.paperRaw.img, ITEM_DEFS.photo.img
  ];

  let bgPreloadStarted = false;
  function startPolitePreload() {
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    let idx = 0;
    function nextBatch() {
      if (idx >= TIER2_IMAGES.length) return;
      warmImages(TIER2_IMAGES.slice(idx, idx + 3));
      idx += 3;
      setTimeout(nextBatch, 90);
    }
    setTimeout(nextBatch, 180);
  }

  function createInitialState() {
    return {
      room: 0,
      inventory: [],
      selectedItem: null,
      whiteLight: true,
      safeLight: false,
      gotFixer: false,
      gotBeaker: false,
      tray3FixerPoured: false,
      tray3WaterPoured: false,
      filmboxUnlocked: false,
      filmboxDial: [0, 0, 0],
      gotNegative: false,
      paperboxOpen: false,
      negativeLoaded: false,
      focusVal: 18,
      easelPaper: null, // null | "raw" | "exposed"
      timerSec: 2,
      exposedSec: null,
      exposedFocused: false,
      photoDeveloped: false,
      hintsUsed: 0,
      startedAt: Date.now(),
      cleared: false
    };
  }

  let state = createInitialState();
  let activeZoom = null;
  let enlargerAnimMode = null; // null | "exposing-blur" | "exposing-sharp"
  let enlargerAnimTimer = null;
  let trayFlashKind = null; // null | "faucet" | "dev" | "dev-white" | "dev-black" | "stop" | "fix"
  let trayFlashTimer = null;
  let keypadBuffer = "";
  let keypadErrTimer = null;
  let soundTestOpen = false;
  let saveTimer = null;

  // DOM
  const titleScreen = document.getElementById("title-screen");
  const clearScreen = document.getElementById("clear-screen");
  const stageFrame = document.getElementById("stage-frame");
  const sceneSinkImg = document.getElementById("scene-sink-img");
  const sceneSinkFixerLayer = document.getElementById("scene-sink-fixer-layer");
  const sceneSinkTray3Patch = document.getElementById("scene-sink-tray3-patch");
  const sceneEnlargerImg = document.getElementById("scene-enlarger-img");
  const sceneEnlargerOpenPatch = document.getElementById("scene-enlarger-open-patch");
  const sceneDoorImg = document.getElementById("scene-door-img");
  const sceneDoorBeakerPatch = document.getElementById("scene-door-beaker-patch");

  const roomIndexEl = document.getElementById("room-index");
  const roomNameEl = document.getElementById("room-name");
  const lightBadgeEl = document.getElementById("light-badge");
  const messageTextEl = document.getElementById("message-text");
  const inventorySlotsEl = document.getElementById("inventory-slots");
  const stageZoomEl = document.getElementById("stage-zoom");
  const stageZoomContentEl = document.getElementById("stage-zoom-content");
  const navRoomsEl = document.getElementById("nav-rooms");
  const btnZoomBack = document.getElementById("btn-zoom-back");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");
  const btnStart = document.getElementById("btn-start");
  const btnContinue = document.getElementById("btn-continue");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnHint = document.getElementById("btn-hint");
  const btnSound = document.getElementById("btn-sound");
  const btnMenu = document.getElementById("btn-menu");
  const btnShare = document.getElementById("btn-share");
  const btnReplay = document.getElementById("btn-replay");
  const statTimeEl = document.getElementById("stat-time");
  const statHintsEl = document.getElementById("stat-hints");
  const shareFeedbackEl = document.getElementById("share-feedback");

  // ========== 状態ヘルパー ==========
  function isSafelightOnly() { return !state.whiteLight && state.safeLight; }
  function isBlackout() { return !state.whiteLight && !state.safeLight; }
  function isFixerReady() { return state.tray3FixerPoured && state.tray3WaterPoured; }
  function isInFocus() { return Math.abs(state.focusVal - FOCUS_TARGET) <= FOCUS_TOLERANCE; }

  function getZoomTintClass() {
    if (isBlackout()) return "dark-tint";
    if (isSafelightOnly()) return "safe-tint";
    return "";
  }

  function setSrcIfChanged(imgEl, src) {
    if (imgEl && imgEl.getAttribute("src") !== src) {
      imgEl.setAttribute("src", src);
    }
  }

  // ========== セーブ＆ロード（220msデバウンス） ==========
  function saveStateNow() {
    if (state.cleared) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function saveState() {
    if (state.cleared) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveTimer = null; saveStateNow(); }, 220);
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.room !== "number" || parsed.cleared) return null;
      return { ...createInitialState(), ...parsed };
    } catch (_) {
      return null;
    }
  }

  function clearSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  }

  // ========== メッセージ＆インベントリ（安定スロット replaceItem） ==========
  function setMessage(text) { messageTextEl.textContent = text; }
  function hasItem(id) { return state.inventory.includes(id); }
  function addItem(id) { if (!state.inventory.includes(id)) state.inventory.push(id); }
  function removeItem(id) {
    state.inventory = state.inventory.filter((x) => x !== id);
    if (state.selectedItem === id) state.selectedItem = null;
  }
  function replaceItem(oldId, newId) {
    const idx = state.inventory.indexOf(oldId);
    if (idx >= 0) {
      if (state.inventory.includes(newId)) state.inventory.splice(idx, 1);
      else state.inventory[idx] = newId;
    } else {
      addItem(newId);
    }
    if (state.selectedItem === oldId) state.selectedItem = newId;
  }

  function hasUnfixedPaperInInventory() {
    return ["paperRaw", "paperExposed", "paperDeveloping", "paperStopped"].some(hasItem);
  }

  function checkPaperFogging() {
    let fogged = false;
    ["paperRaw", "paperExposed", "paperDeveloping", "paperStopped"].forEach((id) => {
      if (hasItem(id)) { removeItem(id); fogged = true; }
    });
    if (state.easelPaper !== null) { state.easelPaper = null; fogged = true; }
    if (fogged) { state.exposedSec = null; state.exposedFocused = false; }
    if (state.paperboxOpen) state.paperboxOpen = false;
    return fogged;
  }

  // ========== メイン描画 ==========
  function render() {
    SCENE_IDS.forEach((id, idx) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("active", state.room === idx);
    });
    document.querySelectorAll(".room-dots .dot").forEach((dot) => {
      dot.classList.toggle("active", Number(dot.dataset.room) === state.room);
    });

    roomIndexEl.textContent = String(state.room + 1).padStart(2, "0");
    roomNameEl.textContent = ROOM_NAMES[state.room];

    const safeOnly = isSafelightOnly();
    const dark = isBlackout();

    // 実写照明差分＆同照明ネイティブパッチへ直接切替（CSSフィルタによるピンク矩形浮きゼロ）
    setSrcIfChanged(sceneSinkImg, dark ? ASSETS.sceneSinkOff : (safeOnly ? ASSETS.sceneSinkSafe : ASSETS.sceneSink));
    setSrcIfChanged(sceneSinkFixerLayer, dark ? ASSETS.patchSinkFixerOff : (safeOnly ? ASSETS.patchSinkFixerSafe : ASSETS.layerSinkFixer));
    sceneSinkFixerLayer.style.cssText = (dark || safeOnly)
      ? "left:78.06%; top:34.79%; width:8.75%; height:10.00%;"
      : "left:78.19%; top:35.00%; width:8.61%; height:9.79%;";
    sceneSinkFixerLayer.classList.toggle("hidden", state.gotFixer);
    setSrcIfChanged(sceneSinkTray3Patch, dark ? ASSETS.patchSinkTray3Off : (safeOnly ? ASSETS.patchSinkTray3Safe : ASSETS.patchSinkTray3Filled));
    sceneSinkTray3Patch.classList.toggle("hidden", !isFixerReady());

    setSrcIfChanged(sceneEnlargerImg, dark ? ASSETS.sceneEnlargerOff : (safeOnly ? ASSETS.sceneEnlargerSafe : ASSETS.sceneEnlarger));
    setSrcIfChanged(sceneEnlargerOpenPatch, dark ? ASSETS.patchEnlargerOpenOff : (safeOnly ? ASSETS.patchEnlargerOpenSafe : ASSETS.patchEnlargerOpen));
    sceneEnlargerOpenPatch.classList.toggle("hidden", !state.filmboxUnlocked);

    setSrcIfChanged(sceneDoorImg, dark ? ASSETS.sceneDoorOff : (safeOnly ? ASSETS.sceneDoorSafe : ASSETS.sceneDoor));
    setSrcIfChanged(sceneDoorBeakerPatch, dark ? ASSETS.patchDoorBeakerOff : (safeOnly ? ASSETS.patchDoorBeakerSafe : ASSETS.patchDoorBeaker));
    sceneDoorBeakerPatch.classList.toggle("hidden", state.gotBeaker);

    stageFrame.classList.toggle("safelight-mode", safeOnly);
    stageFrame.classList.toggle("blackout-mode", dark);

    if (safeOnly) {
      lightBadgeEl.textContent = "安全灯";
      lightBadgeEl.className = "status-tag safe-pill";
    } else if (dark) {
      lightBadgeEl.textContent = "消灯";
      lightBadgeEl.className = "status-tag dark-pill";
    } else {
      lightBadgeEl.className = "status-tag hidden";
    }

    const isZoomed = Boolean(activeZoom);
    stageZoomEl.classList.toggle("hidden", !isZoomed);
    navRoomsEl.classList.toggle("hidden", isZoomed);
    btnZoomBack.classList.toggle("hidden", !isZoomed);

    renderInventory();

    Sound.updateEnvironment({
      room: state.room,
      whiteLight: state.whiteLight,
      safeLight: state.safeLight,
      cleared: state.cleared
    });

    saveState();
    window.dispatchEvent(new CustomEvent("game:rendered"));
  }

  function renderInventory() {
    inventorySlotsEl.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const id = state.inventory[i];
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "item-slot";
      if (!id || !ITEM_DEFS[id]) {
        slot.classList.add("empty");
        slot.disabled = true;
      } else {
        const def = ITEM_DEFS[id];
        if (state.selectedItem === id) slot.classList.add("selected");
        if (def.inspectable) {
          const dot = document.createElement("span");
          dot.className = "item-inspect-dot";
          dot.title = "詳しく調べる";
          slot.appendChild(dot);
        }
        const img = document.createElement("img");
        img.src = def.img;
        img.alt = def.name;
        img.className = "item-thumb";
        img.draggable = false;
        const nameEl = document.createElement("span");
        nameEl.className = "item-slot-name";
        nameEl.textContent = def.name;
        slot.append(img, nameEl);
        slot.addEventListener("click", () => {
          Sound.tap();
          if (def.openOnFirstClick) { openItemModal(id); return; }
          if (state.selectedItem === id) {
            if (def.inspectable) { openItemModal(id); }
            else {
              state.selectedItem = null;
              setMessage(`「${def.name}」の選択を解除した。`);
              renderInventory();
            }
          } else {
            state.selectedItem = id;
            setMessage(
              def.inspectable
                ? `「${def.name}」を選択中。（もう一度タップで詳しく見る）`
                : `「${def.name}」を選択中。`
            );
            renderInventory();
          }
        });
      }
      inventorySlotsEl.appendChild(slot);
    }
  }

  // ========== モーダル＆拡大ビュー制御 ==========
  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.remove("hidden");
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
    modalBody.innerHTML = "";
    if (soundTestOpen) {
      soundTestOpen = false;
      Sound.setSoloAmbient(null);
      if (!titleScreen.classList.contains("active")) Sound.startExperience();
    }
  }

  modalClose.addEventListener("click", () => { Sound.tap(); closeModal(); });
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) { Sound.tap(); closeModal(); }
  });

  function clearTrayFlash() {
    if (trayFlashTimer) { clearTimeout(trayFlashTimer); trayFlashTimer = null; }
    trayFlashKind = null;
  }

  function openZoom(id, html) {
    activeZoom = id;
    stageZoomContentEl.innerHTML = html;
    render();
  }

  function closeZoom() {
    if (enlargerAnimMode) return;
    if (keypadErrTimer) { clearTimeout(keypadErrTimer); keypadErrTimer = null; }
    clearTrayFlash();
    if (activeZoom === "timer" || activeZoom === "focus") { openEnlargerZoom(); return; }
    if (activeZoom === "padlock") { openFilmboxZoom(); return; }
    if (activeZoom === "memo") { openStoolZoom(); return; }
    activeZoom = null;
    stageZoomContentEl.innerHTML = "";
    render();
  }

  function forceCloseAllZoom() {
    if (enlargerAnimTimer) { clearTimeout(enlargerAnimTimer); enlargerAnimTimer = null; }
    if (keypadErrTimer) { clearTimeout(keypadErrTimer); keypadErrTimer = null; }
    clearTrayFlash();
    activeZoom = null;
    enlargerAnimMode = null;
    stageZoomContentEl.innerHTML = "";
    render();
  }

  btnZoomBack.addEventListener("click", () => { Sound.tap(); closeZoom(); });

  function refreshActiveZoom() {
    if (!activeZoom) return;
    const map = {
      trays: openTraysZoom,
      bottles: openBottlesZoom,
      drying: () => openSimpleZoom("drying", ASSETS.zoomDrying, "乾燥中のテストストリップとモノクロ写真"),
      drain: () => openSimpleZoom("drain", ASSETS.zoomDrain, "排水口とバケツ"),
      enlarger: openEnlargerZoom,
      timer: openTimerZoom,
      focus: openFocusZoom,
      paperbox: openPaperboxZoom,
      filmbox: openFilmboxZoom,
      padlock: openPadlockZoom,
      stool: openStoolZoom,
      memo: openMemoZoom,
      switches: openSwitchesZoom,
      keypad: openKeypadZoom,
      rack: openRackZoom
    };
    if (map[activeZoom]) map[activeZoom]();
  }

  function openSimpleZoom(id, imgSrc, altText) {
    openZoom(
      id,
      `<div class="zoom-canvas ${getZoomTintClass()}"><div class="zoom-art"><img src="${imgSrc}" alt="${altText}" class="zoom-bg-img" draggable="false" /></div></div>`
    );
  }

  function openItemModal(id) {
    const def = ITEM_DEFS[id];
    if (!def) return;
    if (id === "photo" || id === "photoBlur") {
      openModal(
        def.name,
        `
        <div class="developed-print-frame">
          <div class="developed-print-canvas">
            <img src="${id === "photo" ? ASSETS.photoSharp : ASSETS.photoBlur}" alt="${def.name}" class="developed-print-img" draggable="false" />
          </div>
        </div>
        <p class="item-inspect-desc">${def.desc}</p>
        `
      );
      return;
    }
    openModal(
      def.name,
      `
      <div class="inspect-box">
        <div class="inspect-art"><img src="${def.img}" alt="${def.name}" draggable="false" /></div>
        <p class="item-inspect-desc" style="text-align:center;">${def.desc}</p>
      </div>
      `
    );
  }

  // ========== 拡大1：現像トレイ＆蛇口（透過パッチ合成・非ブロッキング） ==========
  function syncTraysPatches() {
    const faucetEl = document.getElementById("tray-faucet-layer");
    const t1El = document.getElementById("tray1-layer");
    const t2El = document.getElementById("tray2-layer");
    const t3El = document.getElementById("tray3-layer");
    if (!t3El) return;

    faucetEl.classList.toggle("hidden", trayFlashKind !== "faucet");

    if (trayFlashKind === "dev") { setSrcIfChanged(t1El, ASSETS.tray1Dev); t1El.classList.remove("hidden"); }
    else if (trayFlashKind === "dev-white") { setSrcIfChanged(t1El, ASSETS.tray1DevWhite); t1El.classList.remove("hidden"); }
    else if (trayFlashKind === "dev-black") { setSrcIfChanged(t1El, ASSETS.tray1DevBlack); t1El.classList.remove("hidden"); }
    else { t1El.classList.add("hidden"); }

    t2El.classList.toggle("hidden", trayFlashKind !== "stop");

    if (trayFlashKind === "fix") { setSrcIfChanged(t3El, ASSETS.tray3Fix); t3El.classList.remove("hidden"); }
    else if (isFixerReady()) { setSrcIfChanged(t3El, ASSETS.tray3Full); t3El.classList.remove("hidden"); }
    else if (state.tray3FixerPoured || state.tray3WaterPoured) { setSrcIfChanged(t3El, ASSETS.tray3Half); t3El.classList.remove("hidden"); }
    else { t3El.classList.add("hidden"); }
  }

  function flashTray(kind, durationMs) {
    clearTrayFlash();
    trayFlashKind = kind;
    syncTraysPatches();
    trayFlashTimer = setTimeout(() => {
      trayFlashTimer = null;
      trayFlashKind = null;
      if (activeZoom === "trays") syncTraysPatches();
    }, durationMs);
  }

  function openTraysZoom() {
    warmImages([ASSETS.trayFaucet, ASSETS.tray3Half, ASSETS.tray3Full, ASSETS.tray1Dev, ASSETS.tray1DevWhite, ASSETS.tray1DevBlack, ASSETS.tray2Stop, ASSETS.tray3Fix]);
    openZoom(
      "trays",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomTrays}" alt="3連現像トレイと蛇口" class="zoom-bg-img" draggable="false" />
          <img id="tray-faucet-layer" src="${ASSETS.trayFaucet}" alt="" class="layer-img hidden" style="${LAYER_STYLE.trayFaucet}" draggable="false" />
          <img id="tray1-layer" src="${ASSETS.tray1Dev}" alt="" class="layer-img hidden" style="${LAYER_STYLE.tray1}" draggable="false" />
          <img id="tray2-layer" src="${ASSETS.tray2Stop}" alt="" class="layer-img hidden" style="${LAYER_STYLE.tray2}" draggable="false" />
          <img id="tray3-layer" src="${ASSETS.tray3Half}" alt="" class="layer-img hidden" style="${LAYER_STYLE.tray3}" draggable="false" />
        </div>

        <button id="hit-faucet" class="zoom-hit guide-corner" type="button" data-dev-id="Z-F0" data-dev-label="蛇口" style="left:36%; top:17%; width:24%; height:22%;" aria-label="シンクの蛇口"></button>
        <button id="hit-tray-1" class="zoom-hit guide-corner" type="button" data-dev-id="Z-T1" data-dev-label="現像バット" style="left:2.5%; top:46%; width:30.5%; height:18%;" aria-label="現像液バット"></button>
        <button id="hit-tray-2" class="zoom-hit guide-corner" type="button" data-dev-id="Z-T2" data-dev-label="停止バット" style="left:35.5%; top:46%; width:28%; height:18%;" aria-label="停止液バット"></button>
        <button id="hit-tray-3" class="zoom-hit guide-corner" type="button" data-dev-id="Z-T3" data-dev-label="定着バット" style="left:66%; top:46%; width:30.5%; height:18%;" aria-label="定着液バット"></button>
      </div>
      `
    );

    document.getElementById("hit-faucet").addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて蛇口がよく見えない。"); return; }
      if (state.selectedItem === "beakerEmpty") {
        Sound.pour();
        replaceItem("beakerEmpty", "beakerWater");
        state.selectedItem = "beakerWater";
        setMessage("蛇口をひねり、計量カップに水を汲んだ。");
        render();
        flashTray("faucet", 850);
      } else if (state.selectedItem === "beakerWater") {
        Sound.tap(); setMessage("計量カップにはもう水が入っている。");
      } else {
        Sound.tap(); setMessage("暗室シンクの水道蛇口だ。ひねれば水が出る。");
      }
    });

    document.getElementById("hit-tray-1").addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くてバットの中がよく見えない。"); return; }
      if (state.selectedItem === "paperExposed") {
        Sound.splash();
        const sec = state.exposedSec;
        if (sec < CORRECT_EXPOSE_SEC) {
          removeItem("paperExposed");
          state.exposedSec = null; state.exposedFocused = false;
          setMessage(`現像液に浸したが、露光時間（${sec}秒）が短すぎて真っ白なままだ。別の印画紙でやり直そう。`);
          render(); flashTray("dev-white", 950);
        } else if (sec > CORRECT_EXPOSE_SEC) {
          removeItem("paperExposed");
          state.exposedSec = null; state.exposedFocused = false;
          setMessage(`現像液に浸したが、露光時間（${sec}秒）が長すぎて真っ黒に潰れてしまった。別の印画紙でやり直そう。`);
          render(); flashTray("dev-black", 950);
        } else {
          replaceItem("paperExposed", "paperDeveloping");
          state.selectedItem = "paperDeveloping";
          setMessage("現像液に浸した。液面の下でモノクロの像がゆっくり浮かび上がってきた。");
          render(); flashTray("dev", 850);
        }
      } else if (state.selectedItem === "paperRaw") {
        Sound.tap(); setMessage("まだ露光していない印画紙だ。引き伸ばし機で焼き付けてから現像しよう。");
      } else if (state.selectedItem === "paperDeveloping") {
        Sound.tap(); setMessage("すでに像は十分に浮かんでいる。次は中央の停止液へ通そう。");
      } else {
        Sound.tap(); setMessage("左のバットには現像液が張られている。");
      }
    });

    document.getElementById("hit-tray-2").addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くてバットの中がよく見えない。"); return; }
      if (state.selectedItem === "paperDeveloping") {
        Sound.splash();
        replaceItem("paperDeveloping", "paperStopped");
        state.selectedItem = "paperStopped";
        setMessage("停止液に浸し、現像の進行を止めた。");
        render(); flashTray("stop", 800);
      } else if (state.selectedItem === "paperExposed") {
        Sound.tap(); setMessage("先に左のバット（現像液）へ浸さないと像が浮かばない。");
      } else if (state.selectedItem === "paperStopped") {
        Sound.tap(); setMessage("停止処理は済んでいる。最後に右のバット（定着液）へ通そう。");
      } else {
        Sound.tap(); setMessage("中央のバットには停止液が張られている。");
      }
    });

    document.getElementById("hit-tray-3").addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くてバットの中がよく見えない。"); return; }
      if (!isFixerReady()) {
        if (state.selectedItem === "fixer" && !state.tray3FixerPoured) {
          Sound.pour(); clearTrayFlash(); removeItem("fixer");
          state.tray3FixerPoured = true;
          setMessage(state.tray3WaterPoured ? "定着原液を加え、1:1の定着液が完成した。" : "定着原液を注いだ。濃縮液のため、同量の水で1:1に薄める必要がある。");
          render(); syncTraysPatches(); return;
        }
        if (state.selectedItem === "beakerWater" && !state.tray3WaterPoured) {
          Sound.pour(); clearTrayFlash(); removeItem("beakerWater");
          state.tray3WaterPoured = true;
          setMessage(state.tray3FixerPoured ? "水を加えて、1:1の定着液が完成した。" : "右のバットに水を注いだ。あとは同量の定着原液を加えよう。");
          render(); syncTraysPatches(); return;
        }
        Sound.tap();
        if (state.tray3FixerPoured && !state.tray3WaterPoured) setMessage("定着原液だけが入っていて水位が半分だ。水で1:1に薄める必要がある。");
        else if (!state.tray3FixerPoured && state.tray3WaterPoured) setMessage("水だけが入っていて水位が半分だ。定着原液を加える必要がある。");
        else setMessage("右のバット（定着液）は空っぽだ。");
        return;
      }
      if (state.selectedItem === "paperStopped") {
        Sound.splash();
        const wasFocused = state.exposedFocused;
        state.exposedSec = null; state.exposedFocused = false;
        if (wasFocused) {
          removeItem("photoBlur");
          replaceItem("paperStopped", "photo");
          state.photoDeveloped = true; state.selectedItem = null;
          setMessage("定着液に浸した。「現像済みの写真」が完成した。アイテム欄をタップして確認できる。");
        } else {
          replaceItem("paperStopped", "photoBlur");
          state.selectedItem = null;
          setMessage("定着液に浸したが、ピントが合っていなかったようだ。「ピンボケの写真」ができた。");
        }
        render();
        setTimeout(() => Sound.pickup(), 180);
        flashTray("fix", 900);
      } else if (state.selectedItem === "paperDeveloping") {
        Sound.tap(); setMessage("定着の前に、中央のバット（停止液）へ通したほうがいい。");
      } else if (state.selectedItem === "paperExposed") {
        Sound.tap(); setMessage("先に左のバット（現像液）から順番に浸そう。");
      } else {
        Sound.tap(); setMessage("右のバットには1:1で調合した定着液が満たされている。");
      }
    });

    syncTraysPatches();
  }

  // ========== 拡大2：薬品棚（Nano Banana 3 レイヤー分解・単一フラグ） ==========
  function openBottlesZoom() {
    openZoom(
      "bottles",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomBottles}" alt="薬品棚の遮光瓶" class="zoom-bg-img" draggable="false" />
          <img id="bottle-fixer-layer" src="${ASSETS.layerBottleFixer}" alt="" class="layer-img ${state.gotFixer ? "hidden" : ""}" style="${LAYER_STYLE.bottleFixer}" draggable="false" />
        </div>
        <button id="hit-bottle-dev" class="zoom-hit guide-corner" type="button" data-dev-id="Z-B1" data-dev-label="現像液" style="left:16%; top:37%; width:18%; height:26%;" aria-label="現像液の瓶"></button>
        <button id="hit-bottle-stop" class="zoom-hit guide-corner" type="button" data-dev-id="Z-B2" data-dev-label="停止液" style="left:36%; top:37%; width:18%; height:26%;" aria-label="停止液の瓶"></button>
        <button id="hit-bottle-fixer" class="zoom-hit guide-corner ${state.gotFixer ? "hidden" : ""}" type="button" data-dev-id="Z-B3" data-dev-label="定着原液ボトル" style="left:56%; top:37%; width:18%; height:26%;" aria-label="定着原液の瓶を取る"></button>
      </div>
      `
    );
    document.getElementById("hit-bottle-dev").addEventListener("click", () => {
      Sound.tap(); setMessage("現像液の瓶。底にわずかに残っているだけだ。");
    });
    document.getElementById("hit-bottle-stop").addEventListener("click", () => {
      Sound.tap(); setMessage("停止液の瓶。バットにはもう十分入っている。");
    });
    const fixerBtn = document.getElementById("hit-bottle-fixer");
    fixerBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くてラベルがよく見えない。"); return; }
      Sound.pickup();
      state.gotFixer = true;
      addItem("fixer");
      state.selectedItem = "fixer";
      setMessage("「定着原液（1:1）」の瓶を取った。水で1:1に薄めて使うタイプだ。");
      document.getElementById("bottle-fixer-layer").classList.add("hidden");
      fixerBtn.classList.add("hidden");
      render();
    });
  }

  // ========== 拡大3：引き伸ばし機 ==========
  function getEnlargerImg() {
    if (enlargerAnimMode === "exposing-sharp") return ASSETS.zoomEnlargerExpSharp;
    if (enlargerAnimMode === "exposing-blur") return ASSETS.zoomEnlargerExpBlur;
    if (state.negativeLoaded && state.easelPaper) return ASSETS.zoomEnlargerReady;
    if (state.negativeLoaded) return ASSETS.zoomEnlargerNeg;
    return ASSETS.zoomEnlarger;
  }

  function syncEnlargerUi() {
    const box = document.getElementById("zoom-enlarger-canvas");
    const img = document.getElementById("zoom-enlarger-img");
    if (box) box.className = `zoom-canvas ${enlargerAnimMode ? "" : getZoomTintClass()}`;
    if (img) setSrcIfChanged(img, getEnlargerImg());
  }

  function openEnlargerZoom() {
    warmImages([ASSETS.zoomEnlargerNeg, ASSETS.zoomEnlargerReady, ASSETS.zoomEnlargerExpSharp, ASSETS.zoomEnlargerExpBlur, ASSETS.zoomEaselFocus, ASSETS.focusNegProj, ASSETS.zoomTimer]);
    openZoom(
      "enlarger",
      `
      <div id="zoom-enlarger-canvas" class="zoom-canvas ${enlargerAnimMode ? "" : getZoomTintClass()}">
        <div class="zoom-art">
          <img id="zoom-enlarger-img" src="${getEnlargerImg()}" alt="引き伸ばし機と露光タイマー" class="zoom-bg-img" draggable="false" />
        </div>
        <button id="hit-neg-slot" class="zoom-hit guide-corner" type="button" data-dev-id="Z-E1" data-dev-label="ネガ挿入口" style="left:25%; top:38%; width:23%; height:7.5%;" aria-label="ネガキャリア挿入口"></button>
        <button id="hit-focus-knob" class="zoom-hit guide-corner" type="button" data-dev-id="Z-E4" data-dev-label="フォーカスノブ" style="left:41%; top:48%; width:10%; height:10%;" aria-label="フォーカスノブでピントを合わせる"></button>
        <button id="hit-easel" class="zoom-hit guide-corner" type="button" data-dev-id="Z-E2" data-dev-label="イーゼル" style="left:13%; top:71%; width:42%; height:12.5%;" aria-label="イーゼル"></button>
        <button id="hit-timer-box" class="zoom-hit guide-corner" type="button" data-dev-id="Z-E3" data-dev-label="露光タイマー" style="left:64%; top:65%; width:24%; height:16%;" aria-label="露光タイマーを拡大する"></button>
      </div>
      `
    );

    document.getElementById("hit-neg-slot").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くて手元が見えない。"); return; }
      if (state.negativeLoaded) { Sound.tap(); setMessage("ネガキャリアがセットされている。"); }
      else if (state.selectedItem === "negative") {
        Sound.switchFlip(); removeItem("negative");
        state.negativeLoaded = true;
        setMessage("引き伸ばし機にネガフィルムをセットした。");
        syncEnlargerUi(); render();
      } else { Sound.tap(); setMessage("ネガキャリアの挿入口が空いている。"); }
    });

    document.getElementById("hit-focus-knob").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてノブが見えない。"); return; }
      if (!state.negativeLoaded) { Sound.tap(); setMessage("ネガフィルムが入っていないため、投影像が見えない。"); return; }
      if (state.whiteLight) { Sound.tap(); setMessage("白灯が点いていると投影像がよく見えない。安全灯だけに切り替えよう。"); return; }
      Sound.tap();
      setMessage("右の金属ホイールを上下に動かして、イーゼル上の投影像にピントを合わせよう。");
      openFocusZoom();
    });

    document.getElementById("hit-easel").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてイーゼルが見えない。"); return; }
      if (state.easelPaper === null) {
        if (state.selectedItem === "paperRaw") {
          if (state.whiteLight) {
            Sound.error(); checkPaperFogging();
            setMessage("白灯の下で出してしまった。印画紙が感光してしまった。");
            syncEnlargerUi(); render(); return;
          }
          Sound.paper(); removeItem("paperRaw");
          state.easelPaper = "raw";
          setMessage("イーゼルに未露光の印画紙をセットした。");
          syncEnlargerUi(); render();
        } else { Sound.tap(); setMessage("イーゼルの上には何も置かれていない。"); }
      } else if (state.easelPaper === "raw") {
        Sound.tap(); setMessage("未露光の印画紙がセットされている。右の露光タイマーで焼き付けよう。");
      } else if (state.easelPaper === "exposed") {
        Sound.paper(); state.easelPaper = null;
        addItem("paperExposed"); state.selectedItem = "paperExposed";
        setMessage("露光済みの印画紙を取った。白灯を点ける前に現像シンクへ運ぼう。");
        syncEnlargerUi(); render();
      }
    });

    document.getElementById("hit-timer-box").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてタイマーが見えない。"); return; }
      Sound.tap();
      setMessage(`露光タイマー（現在 ${state.timerSec} 秒）。ダイヤルを合わせて下の赤いボタンで露光する。`);
      openTimerZoom();
    });
  }

  // ========== 拡大3-A：露光タイマー（実写赤色7セグLED＋回転つまみPNG） ==========
  function renderTimerLedHtml(sec) {
    const padded = String(sec).padStart(2, "0") + "s";
    return padded.split("").map((ch, i) => `<img id="tled-${i}" class="timer-led-char" src="${LED_DIGITS[ch]}" alt="" draggable="false" />`).join("");
  }

  function openTimerZoom() {
    warmImages([...Object.values(TIMER_DIALS), ...Object.values(LED_DIGITS)]);
    openZoom(
      "timer",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomTimer}" alt="露光タイマー" class="zoom-bg-img" draggable="false" />
          <img id="timer-dial-layer" src="${TIMER_DIALS[state.timerSec]}" alt="" class="layer-img" style="${LAYER_STYLE.timerDial}" draggable="false" />
        </div>
        <div class="timer-led-slots" aria-label="設定秒数">${renderTimerLedHtml(state.timerSec)}</div>

        <button class="zoom-hit" type="button" data-set-sec="2" style="left:33%; top:58%; width:13%; height:9%;" aria-label="2秒"></button>
        <button class="zoom-hit" type="button" data-set-sec="4" style="left:33%; top:43%; width:13%; height:9%;" aria-label="4秒"></button>
        <button class="zoom-hit" type="button" data-set-sec="8" style="left:54%; top:43%; width:13%; height:9%;" aria-label="8秒"></button>
        <button class="zoom-hit" type="button" data-set-sec="16" style="left:54%; top:58%; width:13%; height:9%;" aria-label="16秒"></button>
        <button id="hit-timer-knob" class="zoom-hit timer-dial-hit" type="button" data-dev-id="Z-TM2" data-dev-label="時間ダイヤル" style="left:41%; top:49.5%; width:18%; height:13.5%;" aria-label="時間ダイヤルを回す"></button>
        <button id="hit-timer-red-btn" class="zoom-hit" type="button" data-dev-id="Z-TM1" data-dev-label="赤い露光ボタン" style="left:43%; top:72%; width:14%; height:11%;" aria-label="露光スタートボタン"></button>
      </div>
      `
    );

    const dialImg = document.getElementById("timer-dial-layer");
    function setTimerSec(sec) {
      if (state.timerSec === sec) return;
      Sound.dial();
      state.timerSec = sec;
      setSrcIfChanged(dialImg, TIMER_DIALS[sec]);
      const padded = String(sec).padStart(2, "0") + "s";
      for (let i = 0; i < 3; i++) {
        setSrcIfChanged(document.getElementById(`tled-${i}`), LED_DIGITS[padded[i]]);
      }
      setMessage(`露光タイマーを ${state.timerSec} 秒に合わせた。`);
      saveState();
    }

    stageZoomContentEl.querySelectorAll("[data-set-sec]").forEach((btn) => {
      btn.addEventListener("click", () => setTimerSec(Number(btn.dataset.setSec)));
    });
    document.getElementById("hit-timer-knob").addEventListener("click", () => {
      const idx = TIMER_OPTIONS.indexOf(state.timerSec);
      setTimerSec(TIMER_OPTIONS[(idx + 1) % TIMER_OPTIONS.length]);
    });
    document.getElementById("hit-timer-red-btn").addEventListener("click", () => {
      if (state.whiteLight) { Sound.error(); setMessage("白灯が点いている。安全灯だけの状態でないと正しく露光できない。"); return; }
      if (!state.negativeLoaded) { Sound.error(); setMessage("引き伸ばし機にネガフィルムが入っていない。"); return; }
      if (state.easelPaper === "exposed") { Sound.tap(); setMessage("すでに露光済みだ。イーゼルから印画紙を取ろう。"); return; }
      if (state.easelPaper !== "raw") { Sound.error(); setMessage("イーゼルに未露光の印画紙が置かれていない。"); return; }

      const sharp = isInFocus();
      enlargerAnimMode = sharp ? "exposing-sharp" : "exposing-blur";
      Sound.shutter(); Sound.timerTick();
      setMessage(`露光中（${state.timerSec}秒）…`);
      openEnlargerZoom();
      enlargerAnimTimer = setTimeout(() => {
        enlargerAnimTimer = null;
        Sound.shutter();
        enlargerAnimMode = null;
        state.easelPaper = "exposed";
        state.exposedSec = state.timerSec;
        state.exposedFocused = sharp;
        setMessage(`${state.timerSec}秒の露光が終わった。イーゼルから印画紙を取ろう。`);
        if (activeZoom === "enlarger") syncEnlargerUi();
        render();
      }, 950);
    });
  }

  // ========== 拡大3-B：ピント調整（実写ローレットホイール直操作） ==========
  function openFocusZoom() {
    const blurPx = (Math.abs(state.focusVal - FOCUS_TARGET) * 0.28).toFixed(2);
    openZoom(
      "focus",
      `
      <div class="zoom-canvas">
        <img src="${ASSETS.zoomEaselFocus}" alt="イーゼル真上（ピント調整）" class="zoom-bg-img" draggable="false" />
        <div class="focus-proj-window" aria-label="イーゼル上の投影像">
          <img id="focus-proj-img" src="${ASSETS.focusNegProj}" alt="" class="focus-proj-img" style="--focus-blur:${blurPx}px;" draggable="false" />
        </div>
        <div id="focus-wheel-zone" class="focus-wheel-zone" data-dev-id="Z-FC1" data-dev-label="フォーカスホイール" role="slider" aria-label="フォーカスホイール" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${state.focusVal}">
          <div id="focus-wheel-strip" class="focus-wheel-strip" style="--knurl-shift:${state.focusVal * 2.4}px;"></div>
        </div>
      </div>
      `
    );

    const projImg = document.getElementById("focus-proj-img");
    const strip = document.getElementById("focus-wheel-strip");
    const zone = document.getElementById("focus-wheel-zone");
    let lastTickVal = state.focusVal;

    function updateFocusValue(nextVal, playTick = true) {
      const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));
      state.focusVal = clamped;
      projImg.style.setProperty("--focus-blur", `${(Math.abs(clamped - FOCUS_TARGET) * 0.28).toFixed(2)}px`);
      strip.style.setProperty("--knurl-shift", `${(clamped * 2.4).toFixed(1)}px`);
      zone.setAttribute("aria-valuenow", String(clamped));
      if (playTick && Math.abs(clamped - lastTickVal) >= 6) {
        Sound.dial();
        lastTickVal = clamped;
      }
      saveState();
    }

    let dragging = false;
    let moved = false;
    let startY = 0;
    let startVal = state.focusVal;

    zone.addEventListener("pointerdown", (e) => {
      dragging = true; moved = false;
      startY = e.clientY; startVal = state.focusVal;
      zone.setPointerCapture(e.pointerId);
    });
    zone.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 4) moved = true;
      const rect = zone.getBoundingClientRect();
      if (!rect.height) return;
      updateFocusValue(startVal - (dy / rect.height) * 115);
    });
    zone.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      if (!moved) {
        const rect = zone.getBoundingClientRect();
        const topHalf = (e.clientY - rect.top) < rect.height / 2;
        Sound.dial();
        updateFocusValue(state.focusVal + (topHalf ? 6 : -6), false);
      }
    });
    zone.addEventListener("pointercancel", () => { dragging = false; });
    zone.addEventListener("wheel", (e) => {
      e.preventDefault();
      updateFocusValue(state.focusVal + (e.deltaY < 0 ? 5 : -5));
    }, { passive: false });
  }

  // ========== 拡大4：印画紙の遮光箱 ==========
  function openPaperboxZoom() {
    warmImages([ASSETS.zoomPaperboxOpen]);
    openZoom(
      "paperbox",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img id="zoom-paperbox-img" src="${state.paperboxOpen ? ASSETS.zoomPaperboxOpen : ASSETS.zoomPaperbox}" alt="印画紙の遮光箱" class="zoom-bg-img" draggable="false" />
        </div>
        <button id="hit-paperbox-lid" class="zoom-hit ${state.paperboxOpen ? "hidden" : ""}" type="button" data-dev-id="Z-P1" data-dev-label="遮光箱のフタ" style="left:10%; top:38%; width:80%; height:44%;" aria-label="印画紙の遮光箱を開ける"></button>
        <button id="hit-paperbox-stack" class="zoom-hit ${state.paperboxOpen ? "" : "hidden"}" type="button" data-dev-id="Z-P2" data-dev-label="印画紙の束" style="left:16%; top:49%; width:68%; height:28%;" aria-label="印画紙を1枚取る"></button>
      </div>
      `
    );

    const pbImg = document.getElementById("zoom-paperbox-img");
    const lidBtn = document.getElementById("hit-paperbox-lid");
    const stackBtn = document.getElementById("hit-paperbox-stack");
    function syncPaperbox() {
      setSrcIfChanged(pbImg, state.paperboxOpen ? ASSETS.zoomPaperboxOpen : ASSETS.zoomPaperbox);
      lidBtn.classList.toggle("hidden", state.paperboxOpen);
      stackBtn.classList.toggle("hidden", !state.paperboxOpen);
    }
    lidBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて箱がよく見えない。"); return; }
      if (state.whiteLight) { Sound.error(); setMessage("白灯が点いている。今フタを開けると中の印画紙がすべて感光してしまう。"); return; }
      Sound.boxOpen(); state.paperboxOpen = true;
      setMessage("安全灯の下で遮光箱のフタを開けた。未使用の印画紙が入っている。");
      syncPaperbox(); render();
    });
    stackBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて手元が見えない。"); return; }
      if (state.whiteLight) {
        Sound.error(); state.paperboxOpen = false;
        setMessage("白灯が点いている。慌ててフタを閉めた。");
        syncPaperbox(); render(); return;
      }
      if (state.photoDeveloped) { Sound.tap(); setMessage("もう鮮明な写真は現像できた。"); return; }
      if (hasUnfixedPaperInInventory() || state.easelPaper !== null) {
        Sound.tap(); setMessage("すでに印画紙を1枚出している。"); return;
      }
      Sound.paper(); addItem("paperRaw"); state.selectedItem = "paperRaw";
      setMessage("「未露光の印画紙」を1枚取り出した。");
      render();
    });
  }

  // ========== 拡大5：フィルム保管箱（レイヤー分解）＋ 専用3桁ダイヤル錠マクロ ==========
  function openFilmboxZoom() {
    warmImages([ASSETS.zoomFilmboxOpen, ASSETS.layerFilmboxNeg, ASSETS.zoomPadlock, ...DIAL_TILES]);
    const isClosed = !state.filmboxUnlocked;
    openZoom(
      "filmbox",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${isClosed ? ASSETS.zoomFilmboxClosed : ASSETS.zoomFilmboxOpen}" alt="フィルム保管箱" class="zoom-bg-img" draggable="false" />
          <img id="filmbox-neg-layer" src="${ASSETS.layerFilmboxNeg}" alt="" class="layer-img ${(isClosed || state.gotNegative) ? "hidden" : ""}" style="${LAYER_STYLE.filmboxNeg}" draggable="false" />
        </div>
        <button id="hit-padlock" class="zoom-hit ${isClosed ? "" : "hidden"}" type="button" data-dev-id="Z-F1" data-dev-label="3桁南京錠" style="left:41%; top:50%; width:18%; height:18%;" aria-label="3桁ダイヤル錠を見る"></button>
        <button id="hit-filmbox-neg" class="zoom-hit ${(isClosed || state.gotNegative) ? "hidden" : ""}" type="button" data-dev-id="Z-F3" data-dev-label="ネガフィルム" style="left:22%; top:34%; width:54%; height:16%;" aria-label="ネガフィルムを取る"></button>
      </div>
      `
    );

    document.getElementById("hit-padlock").addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くてダイヤルが見えない。"); return; }
      Sound.tap();
      setMessage("3桁のダイヤル錠。数字の上側／下側タップで回し、上の金具タップで開錠を試す。");
      openPadlockZoom();
    });

    const negBtn = document.getElementById("hit-filmbox-neg");
    negBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて中がよく見えない。"); return; }
      Sound.pickup();
      state.gotNegative = true;
      addItem("negative"); state.selectedItem = "negative";
      setMessage("箱の中からキャリア入りの「ネガフィルム」を取り出した。");
      document.getElementById("filmbox-neg-layer").classList.add("hidden");
      negBtn.classList.add("hidden");
      render();
    });
  }

  function openPadlockZoom() {
    warmImages(DIAL_TILES);
    const wheelLefts = [39.8, 47.4, 55.0];
    const slotImgs = wheelLefts.map((l, i) =>
      `<img id="dial-tile-${i}" class="dial-slot" src="${DIAL_TILES[state.filmboxDial[i]]}" alt="" style="left:${l}%; top:62.5%; width:5.4%; height:9.3%;" draggable="false" />`
    ).join("");
    const wheelHits = wheelLefts.map((l, i) => `
      <button class="zoom-hit" type="button" data-dial-idx="${i}" data-delta="1" style="left:${l - 0.8}%; top:58.5%; width:7.0%; height:8.5%;" aria-label="${i + 1}桁目を上げる"></button>
      <button class="zoom-hit" type="button" data-dial-idx="${i}" data-delta="-1" style="left:${l - 0.8}%; top:67.0%; width:7.0%; height:8.5%;" aria-label="${i + 1}桁目を下げる"></button>
    `).join("");

    openZoom(
      "padlock",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomPadlock}" alt="3桁ダイヤル南京錠" class="zoom-bg-img" draggable="false" />
          ${slotImgs}
        </div>
        <button id="hit-shackle" class="zoom-hit guide-corner" type="button" data-dev-id="Z-PL-OK" data-dev-label="シャックル（開錠）" style="left:35%; top:31%; width:30%; height:22%;" aria-label="シャックルを引いて開錠を試す"></button>
        ${wheelHits}
      </div>
      `
    );

    stageZoomContentEl.querySelectorAll("[data-dial-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isBlackout()) { Sound.tap(); setMessage("暗くて数字が見えない。"); return; }
        Sound.dial();
        const idx = Number(btn.dataset.dialIdx);
        const delta = Number(btn.dataset.delta);
        state.filmboxDial[idx] = (state.filmboxDial[idx] + delta + 10) % 10;
        setSrcIfChanged(document.getElementById(`dial-tile-${idx}`), DIAL_TILES[state.filmboxDial[idx]]);
        setMessage(`ダイヤルを合わせた（${state.filmboxDial.join(" - ")}）。上の金具タップで開錠。`);
        saveState();
      });
    });

    document.getElementById("hit-shackle").addEventListener("click", () => {
      const matched = FILMBOX_CODE.every((n, i) => state.filmboxDial[i] === n);
      if (matched) {
        Sound.unlock();
        state.filmboxUnlocked = true;
        setMessage("カチャッ。ダイヤル錠が外れ、フィルム保管箱のフタが開いた。");
        openFilmboxZoom();
      } else {
        Sound.error();
        setMessage("番号が違うようだ。金具はびくともしない。");
      }
    });
  }

  // ========== 拡大6：スツール・ゴミ箱 → 廃棄メモ（光学赤透過） ==========
  function openStoolZoom() {
    warmImages([ASSETS.zoomMemoWhite, ASSETS.zoomMemoSafe]);
    openZoom(
      "stool",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomStool}" alt="スツールとゴミ箱" class="zoom-bg-img" draggable="false" />
        </div>
        <button id="hit-trash-memo" class="zoom-hit" type="button" data-dev-id="Z-TR1" data-dev-label="ゴミ箱のメモ" style="left:50%; top:46%; width:40%; height:36%;" aria-label="ゴミ箱の中を覗く"></button>
      </div>
      `
    );
    document.getElementById("hit-trash-memo").addEventListener("click", () => {
      Sound.tap();
      if (isBlackout()) { setMessage("暗くてゴミ箱の中が見えない。"); return; }
      setMessage(
        isSafelightOnly()
          ? "ゴミ箱の底に捨てられたメモ。安全灯の光で赤マジックの塗りつぶしが透けて消え、「483」と読める。"
          : "ゴミ箱の底に「保管箱」と書かれたメモが捨てられている。下の数字は赤いマジックで塗りつぶされて読めない。"
      );
      openMemoZoom();
    });
  }

  function openMemoZoom() {
    // 赤安全灯単独時は光学変換済み画像そのまま（二重フィルタ禁止！）
    const safeOnly = isSafelightOnly();
    const imgSrc = safeOnly ? ASSETS.zoomMemoSafe : ASSETS.zoomMemoWhite;
    const tint = safeOnly ? "" : getZoomTintClass();
    openZoom(
      "memo",
      `<div class="zoom-canvas ${tint}"><div class="zoom-art"><img src="${imgSrc}" alt="ゴミ箱に捨てられた保管箱のメモ" class="zoom-bg-img" draggable="false" /></div></div>`
    );
  }

  // ========== 拡大7：壁面照明スイッチ盤（2枚のトグルPNGパッチで4状態ゼロ遅延） ==========
  function openSwitchesZoom() {
    warmImages([ASSETS.zoomSwitches, ASSETS.swWhiteOff, ASSETS.swSafeOn]);
    openZoom(
      "switches",
      `
      <div id="zoom-switches-canvas" class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomSwitches}" alt="暗室照明スイッチ盤" class="zoom-bg-img" draggable="false" />
          <img id="sw-white-patch" src="${ASSETS.swWhiteOff}" alt="" class="layer-img ${state.whiteLight ? "hidden" : ""}" style="${LAYER_STYLE.swWhiteOff}" draggable="false" />
          <img id="sw-safe-patch" src="${ASSETS.swSafeOn}" alt="" class="layer-img ${state.safeLight ? "" : "hidden"}" style="${LAYER_STYLE.swSafeOn}" draggable="false" />
        </div>
        <button id="sw-white" class="zoom-hit" type="button" data-dev-id="Z-S1" data-dev-label="白灯スイッチ" style="left:31%; top:46%; width:17%; height:20%;" aria-label="白灯スイッチ"></button>
        <button id="sw-safe" class="zoom-hit" type="button" data-dev-id="Z-S2" data-dev-label="安全灯スイッチ" style="left:52%; top:46%; width:17%; height:20%;" aria-label="安全灯スイッチ"></button>
      </div>
      `
    );

    const swCanvas = document.getElementById("zoom-switches-canvas");
    const wPatch = document.getElementById("sw-white-patch");
    const sPatch = document.getElementById("sw-safe-patch");
    function syncSwitchesUi() {
      swCanvas.className = `zoom-canvas ${getZoomTintClass()}`;
      wPatch.classList.toggle("hidden", state.whiteLight);
      sPatch.classList.toggle("hidden", !state.safeLight);
    }

    document.getElementById("sw-white").addEventListener("click", () => {
      Sound.switchFlip();
      const turningOn = !state.whiteLight;
      state.whiteLight = turningOn;
      if (turningOn) {
        setMessage(checkPaperFogging() ? "パチッ。白灯が点いた瞬間、定着前の印画紙が感光して真っ黒になった。" : "パチッ。白灯を点けた。");
      } else if (state.safeLight) {
        setMessage("パチッ。白灯を消した。室内が赤色安全灯だけに包まれる。");
      } else {
        setMessage("パチッ。白灯を消した。室内が真っ暗になった。");
      }
      syncSwitchesUi(); render();
    });

    document.getElementById("sw-safe").addEventListener("click", () => {
      Sound.switchFlip();
      state.safeLight = !state.safeLight;
      if (state.safeLight && !state.whiteLight) setMessage("パチッ。赤色安全灯が灯った。");
      else if (state.safeLight && state.whiteLight) setMessage("パチッ。赤色安全灯を入れた。白灯が点いたままだと赤い光は目立たない。");
      else if (!state.whiteLight) setMessage("パチッ。安全灯を消した。室内が真っ暗になった。");
      else setMessage("パチッ。安全灯を消した。");
      syncSwitchesUi(); render();
    });
  }

  // ========== 拡大8：備品ラック（Nano Banana 3 レイヤー分解） ==========
  function openRackZoom() {
    openZoom(
      "rack",
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomRack}" alt="備品ラック" class="zoom-bg-img" draggable="false" />
          <img id="rack-beaker-layer" src="${ASSETS.layerRackBeaker}" alt="" class="layer-img ${state.gotBeaker ? "hidden" : ""}" style="${LAYER_STYLE.rackBeaker}" draggable="false" />
        </div>
        <button id="hit-rack-beaker" class="zoom-hit ${state.gotBeaker ? "hidden" : ""}" type="button" data-dev-id="Z-R1" data-dev-label="計量カップ" style="left:33%; top:33%; width:23%; height:19%;" aria-label="計量カップを取る"></button>
      </div>
      `
    );
    const beakerBtn = document.getElementById("hit-rack-beaker");
    beakerBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて棚がよく見えない。"); return; }
      Sound.pickup();
      state.gotBeaker = true;
      addItem("beakerEmpty"); state.selectedItem = "beakerEmpty";
      setMessage("ラックの中段から「計量カップ」を取った。");
      document.getElementById("rack-beaker-layer").classList.add("hidden");
      beakerBtn.classList.add("hidden");
      render();
    });
  }

  // ========== 拡大9：6桁解除キーパッド（実写7セグ透過PNG＋完全透明キー） ==========
  function openKeypadZoom() {
    keypadBuffer = "";
    warmImages([ASSETS.zoomKeypad, ...Object.values(KP_DIGITS)]);

    const keyCoords = [
      ["1", 34.8, 50.0], ["2", 45.8, 50.0], ["3", 56.5, 50.0],
      ["4", 34.8, 55.6], ["5", 45.8, 55.6], ["6", 56.5, 55.6],
      ["7", 34.8, 61.3], ["8", 45.8, 61.3], ["9", 56.5, 61.3],
      ["C", 34.8, 67.0], ["0", 45.8, 67.0], ["OK", 56.5, 67.0]
    ];
    const slotImgs = Array.from({ length: 6 }, (_, i) =>
      `<img id="kp-slot-${i}" class="kp-lcd-char" src="${KP_DIGITS["-"]}" alt="" style="opacity:0.42;" draggable="false" />`
    ).join("");
    const keyButtons = keyCoords.map(([k, l, t]) =>
      `<button class="zoom-hit kp-key-hit" type="button" data-key="${k}" aria-label="${k === "C" ? "クリア" : (k === "OK" ? "決定" : k)}" style="left:${l}%; top:${t}%; width:8.8%; height:3.9%;"></button>`
    ).join("");

    openZoom(
      "keypad",
      `
      <div id="keypad-zoom-canvas" class="zoom-canvas ${getZoomTintClass()}">
        <div class="zoom-art">
          <img src="${ASSETS.zoomKeypad}" alt="解除キーパッド" class="zoom-bg-img" draggable="false" />
          <div id="kp-lcd-slots" class="kp-lcd-slots" aria-label="キーパッド液晶">${slotImgs}</div>
        </div>
        ${keyButtons}
      </div>
      `
    );

    const lcdEl = document.getElementById("kp-lcd-slots");
    function updateDisplay() {
      for (let i = 0; i < 6; i++) {
        const el = document.getElementById(`kp-slot-${i}`);
        if (!el) continue;
        const ch = i < keypadBuffer.length ? keypadBuffer[i] : "-";
        setSrcIfChanged(el, KP_DIGITS[ch]);
        el.style.opacity = i < keypadBuffer.length ? "1" : "0.42";
      }
    }

    stageZoomContentEl.querySelectorAll(".kp-key-hit").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.key;
        if (keypadErrTimer) { clearTimeout(keypadErrTimer); keypadErrTimer = null; lcdEl.classList.remove("error"); }
        if (key === "C") { Sound.keypadBeep(); keypadBuffer = ""; updateDisplay(); return; }
        if (key === "OK") {
          if (keypadBuffer === ANSWER_CODE) {
            Sound.clear();
            forceCloseAllZoom();
            triggerClear();
          } else {
            Sound.error();
            lcdEl.classList.add("error");
            setMessage(
              keypadBuffer === NAIVE_UNMIRRORED_CODE
                ? "エラー音。番号が違うようだ。写真の扉や文字の向きをよく見直してみよう。"
                : "エラー音。解除コードが違うようだ。"
            );
            keypadBuffer = "";
            keypadErrTimer = setTimeout(() => {
              keypadErrTimer = null;
              lcdEl.classList.remove("error");
              updateDisplay();
            }, 420);
          }
          return;
        }
        if (keypadBuffer.length < 6) {
          Sound.keypadBeep();
          keypadBuffer += key;
          updateDisplay();
        }
      });
    });
  }

  // ========== 動的ヒント ==========
  function getCurrentHint() {
    if (!state.filmboxUnlocked) {
      if (!isSafelightOnly()) {
        return {
          soft: "デスク下のゴミ箱に、赤マジックで塗りつぶされたメモが捨てられている。暗室の照明を変えて見てみたらどうだろう？",
          detail: "「03 遮光扉・スイッチ」の照明スイッチ盤で「白灯」OFF・「安全灯」ONにしてからゴミ箱のメモを見ると、赤マジックが消えて下の数字が読めます。"
        };
      }
      return {
        soft: "安全灯だけの状態で、スツール横のゴミ箱に捨てられたメモを覗いてみよう。",
        detail: "赤マジックの下から保管箱の番号「483」が浮かび上がります。フィルム保管箱の3桁ダイヤル錠を 4-8-3 に合わせて上の金具をタップしましょう。"
      };
    }
    if (!state.gotNegative) {
      return { soft: "開いたフィルム保管箱の中を調べてみよう。", detail: "フィルム保管箱の拡大画面から「ネガフィルム」を取り出せます。" };
    }
    if (!isFixerReady()) {
      if (!state.gotFixer && !state.tray3FixerPoured) {
        return { soft: "現像シンクの右バット（定着液）が空になっている。薬品棚を確認しよう。", detail: "薬品棚の右端にある「定着原液（1:1）」を取り、右バットへ注ぎましょう。" };
      }
      if (!state.gotBeaker && !state.tray3WaterPoured) {
        return { soft: "定着原液は「1:1」の濃縮タイプ。同量の水を汲む道具が部屋のどこかにあるはず。", detail: "「03 遮光扉・スイッチ」右下の備品ラックから「計量カップ」を取り、シンクの蛇口で水を汲んで右バットへ注ぎましょう。" };
      }
      return { soft: "計量カップでシンクの蛇口から水を汲み、右バットを1:1に調合しよう。", detail: "現像トレイの拡大画面で計量カップを選択して上の蛇口をタップし、水入りカップを右バットへ注ぎましょう。" };
    }
    if (!state.photoDeveloped) {
      if (!state.negativeLoaded) {
        return { soft: "手に入れた「ネガフィルム」を引き伸ばし機にセットしよう。", detail: "「02 引き伸ばし機」を拡大し、ネガフィルムを選択して上部の挿入口をタップしましょう。" };
      }
      if (!isInFocus()) {
        return { soft: "引き伸ばし機のピントが合っていないようだ。蛇腹の横についている丸いノブを調べてみよう。", detail: "安全灯だけの状態で、引き伸ばし機のフォーカスノブをタップし、右の金属ホイールを上下に動かしてイーゼル上の投影像が一番くっきり見える位置で止めましょう。" };
      }
      if (state.easelPaper !== "exposed" && !hasItem("paperExposed") && !hasItem("paperDeveloping") && !hasItem("paperStopped")) {
        if (state.whiteLight) {
          return { soft: "印画紙を扱うときは、感光しない照明に切り替える必要がある。", detail: "照明スイッチ盤で「白灯」OFF・「安全灯」ONにしてから、左の黒い遮光箱を開けて印画紙を取り出しましょう。" };
        }
        return { soft: "印画紙をイーゼルに置き、右の露光タイマーを拡大して適正時間で焼き付けよう。", detail: "乾燥ラインのテストストリップを見ると「8s」が最も鮮明です。露光タイマーのダイヤルを「8s」に合わせて赤いボタンで露光しましょう。" };
      }
      return { soft: "露光した印画紙を、現像シンクの3つのバットへ左から順番に通そう。", detail: "安全灯だけの状態のまま、露光済み印画紙を「左（現像）→ 中央（停止）→ 右（定着）」の順に浸すと「現像済みの写真」が完成します。" };
    }
    return {
      soft: "完成した写真に写る「扉の位置」と「文字の向き」をよく見比べてみよう。実際の部屋と逆になっていないだろうか？",
      detail: "ネガが裏焼き（左右反転）になっています。写真の3×3経路（左上◎→中左→中央→右下→中右→右上■）を左右反転して実キーパッドへ当てはめると「365741」になります。"
    };
  }

  function openHintModal() {
    state.hintsUsed += 1;
    saveState();
    const hint = getCurrentHint();
    openModal(
      "ヒント",
      `
      <div class="hint-card">${hint.soft}</div>
      <div id="detail-hint-area">
        <button id="btn-more-hint" class="minimal-btn" style="width:100%;" type="button">もう少し詳しく見る</button>
      </div>
      `
    );
    document.getElementById("btn-more-hint").addEventListener("click", () => {
      Sound.tap();
      document.getElementById("detail-hint-area").innerHTML = `<div class="hint-card" style="border-left-color:#cbd5e1; margin-bottom:0;">${hint.detail}</div>`;
    });
  }

  // ========== インタラクション ==========
  function handleAction(action) {
    switch (action) {
      case "trays":
        Sound.tap();
        setMessage(
          isBlackout() ? "暗くてよく見えない。"
            : isFixerReady() ? "3つのバットすべてに液が満たされている。"
            : (state.tray3FixerPoured || state.tray3WaterPoured) ? "右の定着バットは水位が半分だ。1:1になるようもう片方を加える必要がある。"
            : "左から現像・停止のバットには液が入っているが、右の定着バットだけ空だ。"
        );
        openTraysZoom();
        break;
      case "bottles":
        Sound.tap();
        setMessage(isBlackout() ? "暗くて瓶のラベルが読めない。" : state.gotFixer ? "現像液と停止液の瓶が残っている。" : "遮光瓶が3本並んでいる。右端の瓶だけ満タンだ。");
        openBottlesZoom();
        break;
      case "drying":
        Sound.tap();
        setMessage(isBlackout() ? "暗くて写真が見えない。" : "テストストリップと完成したモノクロ写真が干されている。");
        openSimpleZoom("drying", ASSETS.zoomDrying, "乾燥中のテストストリップとモノクロ写真");
        break;
      case "drain":
        Sound.tap();
        setMessage("排水口と空のバケツだけだ。何もない。");
        openSimpleZoom("drain", ASSETS.zoomDrain, "排水口とバケツ");
        break;
      case "enlarger":
        Sound.tap();
        setMessage(isBlackout() ? "暗くて引き伸ばし機が見えない。" : state.negativeLoaded ? "ネガフィルムがセットされた引き伸ばし機だ。" : "アナログの引き伸ばし機と露光タイマーだ。");
        openEnlargerZoom();
        break;
      case "paperbox":
        Sound.tap();
        setMessage(isBlackout() ? "暗くて手元が見えない。" : state.whiteLight ? "印画紙の遮光箱だ。白灯の下では開けないほうがいい。" : state.paperboxOpen ? "開いた遮光箱の中に未使用の印画紙が入っている。" : "印画紙の遮光箱だ。安全灯だけなら開けられる。");
        openPaperboxZoom();
        break;
      case "filmbox":
        Sound.tap();
        setMessage(isBlackout() ? "暗くてよく見えない。" : !state.filmboxUnlocked ? "3桁のダイヤル錠がかかったフィルム保管箱だ。" : !state.gotNegative ? "開いた箱の中に35mmネガフィルムが収まっている。" : "空になったフィルム保管箱だ。");
        openFilmboxZoom();
        break;
      case "stool":
        Sound.tap();
        setMessage(isBlackout() ? "暗くて足元がよく見えない。" : "スツールの横のゴミ箱に、丸めた紙切れが捨てられている。");
        openStoolZoom();
        break;
      case "door":
        Sound.doorLocked();
        setMessage("重い遮光扉は閉館ロックされている。ハンドルを回しても開かない。");
        break;
      case "keypad":
        Sound.tap();
        setMessage("遮光扉の解除キーパッドだ。下のタイルにシールを剥がした跡がある。");
        openKeypadZoom();
        break;
      case "switches":
        Sound.tap();
        setMessage("暗室の照明スイッチ盤だ。白灯と安全灯の2系統がある。");
        openSwitchesZoom();
        break;
      case "rack":
        Sound.tap();
        setMessage(state.gotBeaker ? "漏斗や予備のバットが並んでいる。" : "漏斗や計量カップ、予備のバットが並んでいる。");
        openRackZoom();
        break;
    }
  }

  document.querySelectorAll(".hotspot").forEach((el) => {
    el.addEventListener("click", () => handleAction(el.dataset.action));
  });

  // ========== 視点移動 ==========
  function moveRoom(delta) {
    Sound.move();
    state.room = (state.room + delta + 3) % 3;
    render();
  }
  btnPrev.addEventListener("click", () => moveRoom(-1));
  btnNext.addEventListener("click", () => moveRoom(1));

  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (!titleScreen.classList.contains("active") && !clearScreen.classList.contains("active")) {
      if (!modalBackdrop.classList.contains("hidden")) { if (e.key === "Escape") closeModal(); return; }
      if (activeZoom) { if (e.key === "Escape") closeZoom(); return; }
      if (e.key === "ArrowLeft") moveRoom(-1);
      if (e.key === "ArrowRight") moveRoom(1);
    }
  });

  // ========== クリア＆シェア ==========
  function formatTime(ms) {
    const totalSec = Math.max(1, Math.floor(ms / 1000));
    return `${String(Math.floor(totalSec / 60)).padStart(2, "0")}:${String(totalSec % 60).padStart(2, "0")}`;
  }

  function triggerClear() {
    state.cleared = true;
    statTimeEl.textContent = formatTime(Date.now() - state.startedAt);
    statHintsEl.textContent = String(state.hintsUsed);
    shareFeedbackEl.textContent = "";
    clearSave();
    Sound.updateEnvironment({ room: state.room, whiteLight: true, safeLight: false, cleared: true });
    clearScreen.classList.add("active");
  }

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `『PM 11:48 の暗室』脱出成功\nTIME ${statTimeEl.textContent} / HINT ${statHintsEl.textContent}\nhttps://escape-hours.ellan-hub.workers.dev/2348/\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/2348/";
    }
  });

  // ========== メニュー・音・スタート ==========
  btnHint.addEventListener("click", () => { Sound.tap(); openHintModal(); });
  btnSound.addEventListener("click", () => {
    const isMuted = Sound.toggleMute();
    btnSound.textContent = isMuted ? "音 OFF" : "音 ON";
    if (!isMuted) Sound.tap();
  });

  function openSoundTestModal() {
    soundTestOpen = true;
    Sound.pauseGameBgm();
    Sound.setSoloAmbient("none");
    let currentAmb = "none";
    const seList = [
      ["switchFlip", "壁スイッチ"], ["dial", "ダイヤル"], ["unlock", "南京錠開錠"],
      ["boxOpen", "遮光箱"], ["paper", "印画紙"], ["pour", "注水・調合"],
      ["splash", "バットに浸す"], ["shutter", "露光シャッター"], ["timerTick", "露光タイマー"],
      ["keypadBeep", "テンキー"], ["doorLocked", "施錠扉"], ["clear", "遮光扉開放"]
    ];
    const ambList = [["none", "環境音OFF"], ["drip", "シンクの水滴"]];
    openModal(
      "サウンド試聴",
      `
      <div class="sound-test-section">
        <p class="sound-test-label">BGM — Lyria 4 (assets/bgm.mp3)</p>
        <audio id="st-bgm-player" class="sound-test-audio" controls preload="auto" src="assets/bgm.mp3"></audio>
      </div>
      <div class="sound-test-section">
        <p class="sound-test-label">AMBIENT — 生録音 環境音</p>
        <div class="sound-test-grid" style="grid-template-columns: repeat(2, 1fr);">
          ${ambList.map(([id, label]) => `<button class="sound-chip-btn ${id === "none" ? "active" : ""}" data-amb="${id}" type="button">${label}</button>`).join("")}
        </div>
      </div>
      <div class="sound-test-section">
        <p class="sound-test-label">SE — 生録音 効果音</p>
        <div class="sound-test-grid">
          ${seList.map(([fn, label]) => `<button class="sound-chip-btn" data-se="${fn}" type="button">${label}</button>`).join("")}
        </div>
        <p id="st-status" class="sound-status-note">※ 閉じると通常のゲーム音に戻ります。</p>
      </div>
      `
    );
    const statusEl = document.getElementById("st-status");
    const ambButtons = modalBody.querySelectorAll("[data-amb]");
    ambButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (Sound.isMuted()) { Sound.toggleMute(); btnSound.textContent = "音 ON"; }
        currentAmb = btn.dataset.amb;
        Sound.setSoloAmbient(currentAmb);
        ambButtons.forEach((b) => b.classList.toggle("active", b.dataset.amb === currentAmb));
        statusEl.textContent = `再生中: ${btn.textContent}`;
      });
    });
    modalBody.querySelectorAll("[data-se]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (Sound.isMuted()) { Sound.toggleMute(); btnSound.textContent = "音 ON"; }
        const fn = btn.dataset.se;
        if (typeof Sound[fn] === "function") Sound[fn]();
        statusEl.textContent = `SE再生: ${btn.textContent}`;
      });
    });
  }

  btnMenu.addEventListener("click", () => {
    Sound.tap();
    openModal(
      "メニュー",
      `
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${DEV_MODE_AVAILABLE ? '<button id="menu-sound-test" class="minimal-btn" style="width:100%;" type="button">サウンド試聴（個別確認）</button>' : ""}
        <button id="menu-title" class="minimal-btn" style="width:100%;" type="button">タイトルへ戻る</button>
        <button id="menu-reset" class="minimal-btn danger" style="width:100%;" type="button">最初からやり直す</button>
      </div>
      `
    );
    const soundTestBtn = document.getElementById("menu-sound-test");
    if (soundTestBtn) soundTestBtn.addEventListener("click", () => openSoundTestModal());
    document.getElementById("menu-title").addEventListener("click", () => {
      Sound.tap(); closeModal(); saveStateNow(); checkContinueButton(); titleScreen.classList.add("active");
    });
    document.getElementById("menu-reset").addEventListener("click", () => {
      Sound.tap(); closeModal(); startNewGame();
    });
  });

  function startNewGame() {
    state = createInitialState();
    forceCloseAllZoom();
    clearSave();
    setMessage("午後11時48分。遮光扉が閉館ロックされている。");
    titleScreen.classList.remove("active");
    clearScreen.classList.remove("active");
    startPolitePreload();
    render();
  }

  function checkContinueButton() {
    btnContinue.classList.toggle("hidden", !loadSavedState());
  }

  btnStart.addEventListener("click", () => { Sound.startExperience(); Sound.tap(); startNewGame(); });
  btnContinue.addEventListener("click", () => {
    Sound.startExperience(); Sound.tap();
    const saved = loadSavedState();
    if (saved) {
      state = saved;
      titleScreen.classList.remove("active");
      setMessage("つづきから再開した。");
      startPolitePreload();
      render();
    }
  });
  btnReplay.addEventListener("click", () => { Sound.startExperience(); Sound.tap(); startNewGame(); });

  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    gameTitle: "PM 11:48 の暗室",
    getRoomInfo() {
      if (activeZoom) {
        return { index: `zoom:${activeZoom}`, name: ZOOM_LABELS[activeZoom] || `拡大:${activeZoom}`, sceneId: "stage-zoom" };
      }
      return { index: state.room, name: ROOM_NAMES[state.room], sceneId: SCENE_IDS[state.room] };
    },
    toggleSafelight() {
      if (!isSafelightOnly()) {
        state.whiteLight = false; state.safeLight = true;
        setMessage("[DEV] 赤色安全灯を単独点灯。");
      } else {
        state.whiteLight = true; state.safeLight = false;
        setMessage("[DEV] 白灯へ復帰。");
      }
      render();
      if (activeZoom) refreshActiveZoom();
    },
    grantMaterials() {
      state.whiteLight = false; state.safeLight = true;
      state.gotFixer = true; state.gotBeaker = true;
      state.filmboxUnlocked = true; state.gotNegative = true;
      state.inventory = ["fixer", "beakerEmpty", "negative", "paperRaw"];
      state.selectedItem = "negative";
      setMessage("[DEV] 定着原液・計量カップ・ネガ・印画紙を付与（安全灯ON）。");
      render();
      if (activeZoom) refreshActiveZoom();
    },
    grantDevelopedPhoto() {
      state.photoDeveloped = true;
      addItem("photo");
      setMessage("[DEV] 現像済みの写真（裏焼き）を付与。");
      render();
    },
    openSoundTest() { openSoundTestModal(); },
    showClearScreen() { forceCloseAllZoom(); triggerClear(); }
  };

  warmImages(TIER1_IMAGES);
  checkContinueButton();
  render();
})();
