// PM 7:40 の寝台個室 — STELLA EXPRESS
// 本番実装（スマホ縦 3:4・直交透過レイヤー・インプレース DOM 更新・DAY限定ビュー厳格ゲート）
(() => {
  "use strict";

  const V = "?v=2";
  const SAVE_KEY = "eh_1940_save_v1";
  const SHARE_URL = "https://escape-hours.ellan-hub.workers.dev/1940/";
  const DARK_BLOCK_MSG = "暗くて手元がよく見えない。壁のスイッチで室内灯を点けよう。";

  // 全 45 ステージング PNG アセット定義（optimize_assets.py 保護＆プリロード兼正本）
  const ASSETS = {
    titleBg:               `assets/title-bg.webp${V}`,
    sceneADay:             `assets/scene-a-day.webp${V}`,
    sceneANight:           `assets/scene-a-night.webp${V}`,
    sceneABedDay:          `assets/scene-a-bed-day.webp${V}`,
    sceneABedNight:        `assets/scene-a-bed-night.webp${V}`,
    sceneBDay:             `assets/scene-b-day.webp${V}`,
    sceneBNight:           `assets/scene-b-night.webp${V}`,
    sceneCDay:             `assets/scene-c-day.webp${V}`,
    sceneCNight:           `assets/scene-c-night.webp${V}`,
    zoomWindowDay:         `assets/zoom-window-day.webp${V}`,
    zoomWindowNight:       `assets/zoom-window-night.webp${V}`,
    zoomDrawerClosedDay:   `assets/zoom-drawer-closed-day.webp${V}`,
    zoomDrawerClosedNight: `assets/zoom-drawer-closed-night.webp${V}`,
    zoomDrawerEmptyDay:    `assets/zoom-drawer-empty-day.webp${V}`,
    zoomBoxClosedDay:      `assets/zoom-box-closed-day.webp${V}`,
    zoomBoxClosedNight:    `assets/zoom-box-closed-night.webp${V}`,
    zoomBoxEmptyDay:       `assets/zoom-box-empty-day.webp${V}`,
    zoomEnvelopeDay:       `assets/zoom-envelope-day.webp${V}`,
    zoomEnvelopeNight:     `assets/zoom-envelope-night.webp${V}`,
    zoomInvitationDay:     `assets/zoom-invitation-day.webp${V}`,
    zoomTeacupDay:         `assets/zoom-teacup-day.webp${V}`,
    zoomTeacupNight:       `assets/zoom-teacup-night.webp${V}`,
    zoomHooksEmptyDay:     `assets/zoom-hooks-empty-day.webp${V}`,
    zoomHooksEmptyNight:   `assets/zoom-hooks-empty-night.webp${V}`,
    zoomLuggageEmptyDay:   `assets/zoom-luggage-empty-day.webp${V}`,
    zoomLuggageEmptyNight: `assets/zoom-luggage-empty-night.webp${V}`,
    zoomSafeClosedDay:     `assets/zoom-safe-closed-day.webp${V}`,
    zoomSafeClosedNight:   `assets/zoom-safe-closed-night.webp${V}`,
    zoomCompassDay:        `assets/zoom-compass-day.webp${V}`,
    zoomBed7392Bg:         `assets/zoom-bed-7392-bg.webp${V}`,
    zoomDoorDay:           `assets/zoom-door-day.webp${V}`,
    zoomDoorNight:         `assets/zoom-door-night.webp${V}`,
    itemKnife:             `assets/item-knife.webp${V}`,
    itemCard:              `assets/item-card.webp${V}`,
    itemHat:               `assets/item-hat.webp${V}`,
    itemCrank:             `assets/item-crank.webp${V}`,
    itemTicket:            `assets/item-ticket.webp${V}`,
    layerFloorHat:         `assets/layers/layer-floor-hat.webp${V}`,
    layerKnife:            `assets/layers/layer-knife.webp${V}`,
    layerCrank:            `assets/layers/layer-crank.webp${V}`,
    layerBlindDay:         `assets/layers/layer-blind-day.webp${V}`,
    layerBlindNight:       `assets/layers/layer-blind-night.webp${V}`,
    layerPropsGrid:        `assets/layers/layer-props-grid.webp${V}`,
    cushionsSheet:         `assets/parts/cushions-sheet.webp${V}`,
    brassPartsAtlas:       `assets/parts/brass-parts-atlas.webp${V}`
  };

  const ROOMS = [
    { index: 0, code: "01", sceneId: "scene-a", nameSofa: "車窓と転換ソファ", nameBed: "車窓と寝台ベッド" },
    { index: 1, code: "02", sceneId: "scene-b", name: "サイドテーブルと飾り棚" },
    { index: 2, code: "03", sceneId: "scene-c", name: "個室ドアとコート掛け" }
  ];

  const ITEMS = {
    knife: {
      id: "knife",
      name: "ペーパーナイフ",
      fullName: "銀のペーパーナイフ",
      img: ASSETS.itemKnife,
      desc: "アールデコ調の彫りが入った銀のペーパーナイフ。封蝋を綺麗に割れそうだ。"
    },
    card: {
      id: "card",
      name: "招待カード",
      fullName: "ディナー招待カード",
      img: ASSETS.itemCard,
      desc: "『隠された《金のチケット》で食堂車へどうぞ』。下に4丸穴のブラインドと4つのクッションを対応させる金箔図解が描かれている。"
    },
    hat: {
      id: "hat",
      name: "キャスケット帽",
      fullName: "キャスケット帽",
      img: ASSETS.itemHat,
      desc: "ツイード生地のキャスケット帽。コート掛けに掛けておけそうだ。"
    },
    crank: {
      id: "crank",
      name: "クランクハンドル",
      fullName: "転換クランクハンドル",
      img: ASSETS.itemCrank,
      desc: "真鍮製の六角ソケット用クランクハンドル。ソファの肘掛け横の穴に合いそうだ。"
    },
    ticket: {
      id: "ticket",
      name: "金のチケット",
      fullName: "金の食堂車チケット",
      img: ASSETS.itemTicket,
      desc: "『GOLDEN TICKET / DINING CAR』と刻印された重厚な真鍮製の特別チケット。"
    }
  };

  // cushions-sheet.webp (4列: 0=青(7), 1=赤(3), 2=緑(9), 3=黄(2))
  const CUSHION_NAMES = ["青", "赤", "緑", "黄"];
  const CUSHION_COL_X = ["0%", "33.333%", "66.667%", "100%"];
  const CUSHION_ROW_Y = {
    sofaDay: "0%",
    sofaNight: "25%",
    bedWideDay: "50%",
    bedWideNight: "75%",
    bedMacro7392: "100%"
  };

  // brass-parts-atlas.webp 定義（manifest.json 完全準拠）
  const MEDALLION_NAMES = ["コート", "スカーフ", "キャスケット帽", "革鞄"];
  const MEDALLION_BG_X = ["0%", "28.571%", "57.143%", "85.714%"];
  const MEDALLION_SOLVED = [3, 1, 2, 0]; // [鞄, スカーフ, 帽子, コート]
  const MEDALLION_VISUAL_SLOTS = [
    "left:19.583%; top:48.750%; width:10.000%; height:7.500%;",
    "left:36.250%; top:48.750%; width:10.000%; height:7.500%;",
    "left:52.917%; top:48.750%; width:10.000%; height:7.500%;",
    "left:69.583%; top:48.750%; width:10.000%; height:7.500%;"
  ];
  const MEDALLION_TAP_SLOTS = [
    "left:17.778%; top:47.292%; width:13.472%; height:10.208%;",
    "left:34.444%; top:47.292%; width:13.472%; height:10.208%;",
    "left:51.111%; top:47.292%; width:13.472%; height:10.208%;",
    "left:67.778%; top:47.292%; width:13.472%; height:10.208%;"
  ];

  const SAFE_SOLVED = [7, 3, 9, 2];
  const DIGIT_BG_X = [
    "0.0%", "11.111%", "22.222%", "33.333%", "44.444%",
    "55.556%", "66.667%", "77.778%", "88.889%", "100.0%"
  ];
  const SAFE_VISUAL_SLOTS = [
    "left:25.833%; top:50.000%; width:7.222%; height:13.750%;",
    "left:39.306%; top:50.000%; width:7.222%; height:13.750%;",
    "left:52.778%; top:50.000%; width:7.222%; height:13.750%;",
    "left:66.250%; top:50.000%; width:7.222%; height:13.750%;"
  ];
  // 幅 11.60% (45.24px >= 44px), 隣接間隔 2.15% (8.39px >= 8px)
  const SAFE_TAP_SLOTS = [
    "left:23.644%; top:48.333%; width:11.600%; height:17.083%;",
    "left:37.394%; top:48.333%; width:11.600%; height:17.083%;",
    "left:51.144%; top:48.333%; width:11.600%; height:17.083%;",
    "left:64.894%; top:48.333%; width:11.600%; height:17.083%;"
  ];

  const COMPASS_KEYS = ["moon", "star", "lamp"];
  const COMPASS_LABELS = { moon: "三日月", star: "北極星", lamp: "灯台" };
  const COMPASS_HAND_BG_X = { moon: "0%", star: "36.364%", lamp: "72.727%" };
  const COMPASS_SOLVED = { moon: 315, star: 0, lamp: 135 };
  const COMPASS_BTN_STYLES = {
    moon: "left:26.944%; top:55.833%; width:13.611%; height:10.417%;",
    star: "left:43.194%; top:55.833%; width:13.611%; height:10.417%;",
    lamp: "left:59.444%; top:55.833%; width:13.611%; height:10.417%;"
  };
  const COMPASS_DIR_NAMES = {
    0: "N（真上）",
    45: "NE（右上）",
    90: "E（真右）",
    135: "SE（右下）",
    180: "S（真下）",
    225: "SW（左下）",
    270: "W（真左）",
    315: "NW（左上）"
  };

  const BLIND_HALF_TOP_PCT = -58.448;
  const BLIND_CLOSED_TOP_PCT = 0.0;

  const DEFAULT_STATE = () => ({
    room: 0,
    lightOn: true,
    blindPos: 0, // 0: 全開, 1: 半開(4丸穴マスク), 2: 全閉
    bedMode: false,
    drawerOpened: false,
    knifeTaken: false,
    envelopeOpened: false,
    hatTaken: false,
    hatHung: false,
    boxDials: [0, 0, 0, 0],
    boxUnlocked: false,
    crankTaken: false,
    crankEverUsed: false,
    crankSlotHint: -1,
    cushions: [1, 3, 0, 2], // 初期スクランブル: [赤, 黄, 青, 緑]
    safeDigits: [0, 0, 0, 0],
    safeUnlocked: false,
    compassAngles: { moon: 45, star: 180, lamp: 270 },
    compassUnlocked: false,
    ticketTaken: false,
    doorUnlocked: false,
    cleared: false,
    inventory: [],
    selectedItem: null,
    elapsedSec: 0,
    hintsUsed: 0,
    unlockedHints: []
  });

  let state = DEFAULT_STATE();
  let activeZoom = null;
  let selectedCushionIdx = null;
  let timerHandle = null;
  let saveTimer = null;
  let toastTimer = null;
  let clearDelayTimer = null;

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
  const roomLabelEl = document.getElementById("room-label");
  const timerDisplay = document.getElementById("timer-display");
  const messageBox = document.querySelector(".message-box");
  const messageText = document.getElementById("message-text");
  const invSlotsEl = document.getElementById("inventory-slots");
  const stageWrapper = document.getElementById("stage-wrapper");
  const stageFrame = document.getElementById("stage-frame");
  const stageNav = document.getElementById("stage-nav");
  const navLeft = document.getElementById("nav-left");
  const navRight = document.getElementById("nav-right");
  const stageZoomCloseBar = document.getElementById("stage-zoom-close-bar");
  const roomDots = Array.from(document.querySelectorAll("#room-dots .dot"));

  // 場面A DOM
  const imgSceneA = document.getElementById("img-scene-a");
  const wideWindowHatRefl = document.getElementById("wide-window-hat-refl");
  const wideBlindClip = document.getElementById("wide-blind-clip");
  const wideBlindImg = document.getElementById("wide-blind-img");
  const wideSofaCushions = document.getElementById("wide-sofa-cushions");
  const wideSofaCells = Array.from(wideSofaCushions.querySelectorAll(".cushion-cell"));
  const wideBedCushions = document.getElementById("wide-bed-cushions");
  const wideBedCells = Array.from(wideBedCushions.querySelectorAll(".cushion-cell"));
  const hsAWindow = document.getElementById("hs-a-window");
  const sofaOnlyHotspots = Array.from(document.querySelectorAll(".sofa-only-hs"));
  const bedOnlyHotspots = Array.from(document.querySelectorAll(".bed-only-hs"));

  // 場面B・C DOM
  const imgSceneB = document.getElementById("img-scene-b");
  const imgSceneC = document.getElementById("img-scene-c");
  const wideFloorHat = document.getElementById("wide-floor-hat");
  const wideHungHat = document.getElementById("wide-hung-hat");
  const wideDoorWelcome = document.getElementById("wide-door-welcome");

  // 拡大・モーダル・クリア DOM
  const stageZoom = document.getElementById("stage-zoom");
  const stageZoomContent = document.getElementById("stage-zoom-content");
  const zoomTopToast = document.getElementById("zoom-top-toast");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");
  const clearTimeEl = document.getElementById("clear-time");
  const clearHintsEl = document.getElementById("clear-hints");

  // ========== 段階プリロード ==========
  const warmed = new Set();
  let bgPreloadStarted = false;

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
      ASSETS.sceneADay,
      ASSETS.sceneBDay,
      ASSETS.sceneCDay,
      ASSETS.cushionsSheet,
      ASSETS.layerFloorHat
    ]);
  }

  function preloadBackgroundBatched() {
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    const allUrls = Object.values(ASSETS).filter((u) => !warmed.has(u));
    let idx = 0;
    function nextBatch() {
      if (idx >= allUrls.length) return;
      warmImages(allUrls.slice(idx, idx + 3));
      idx += 3;
      setTimeout(nextBatch, 130);
    }
    setTimeout(nextBatch, 160);
  }

  function warmRoomSiblings(roomIdx) {
    if (roomIdx === 0) {
      warmImages([
        ASSETS.zoomWindowDay,
        ASSETS.zoomWindowNight,
        ASSETS.layerBlindDay,
        ASSETS.layerBlindNight,
        ASSETS.layerPropsGrid,
        ASSETS.zoomDrawerClosedDay,
        ASSETS.zoomDrawerClosedNight,
        ASSETS.zoomDrawerEmptyDay,
        ASSETS.layerKnife,
        ASSETS.sceneABedDay,
        ASSETS.sceneABedNight
      ]);
      if (state.bedMode) {
        warmImages([
          ASSETS.zoomBed7392Bg,
          ASSETS.zoomSafeClosedDay,
          ASSETS.zoomSafeClosedNight,
          ASSETS.zoomCompassDay,
          ASSETS.brassPartsAtlas
        ]);
      }
    } else if (roomIdx === 1) {
      warmImages([
        ASSETS.zoomBoxClosedDay,
        ASSETS.zoomBoxClosedNight,
        ASSETS.zoomBoxEmptyDay,
        ASSETS.layerCrank,
        ASSETS.brassPartsAtlas,
        ASSETS.zoomEnvelopeDay,
        ASSETS.zoomEnvelopeNight,
        ASSETS.zoomInvitationDay,
        ASSETS.zoomTeacupDay,
        ASSETS.zoomTeacupNight,
        ASSETS.sceneANight,
        ASSETS.sceneBNight,
        ASSETS.sceneCNight
      ]);
    } else if (roomIdx === 2) {
      warmImages([
        ASSETS.zoomHooksEmptyDay,
        ASSETS.zoomHooksEmptyNight,
        ASSETS.zoomLuggageEmptyDay,
        ASSETS.zoomLuggageEmptyNight,
        ASSETS.zoomDoorDay,
        ASSETS.zoomDoorNight,
        ASSETS.layerPropsGrid
      ]);
    }
  }

  // ========== セーブ＆ステート衛生化（~220ms デバウンス） ==========
  function isValidPerm4(arr) {
    if (!Array.isArray(arr) || arr.length !== 4) return false;
    const s = new Set(arr);
    return s.size === 4 && [0, 1, 2, 3].every((n) => s.has(n));
  }

  function sanitizeState(raw) {
    const base = DEFAULT_STATE();
    if (!raw || typeof raw !== "object") return base;

    base.room = [0, 1, 2].includes(raw.room) ? raw.room : 0;
    base.lightOn = typeof raw.lightOn === "boolean" ? raw.lightOn : true;
    base.blindPos = [0, 1, 2].includes(raw.blindPos) ? raw.blindPos : 0;
    base.bedMode = Boolean(raw.bedMode);
    base.drawerOpened = Boolean(raw.drawerOpened);
    base.knifeTaken = Boolean(raw.knifeTaken);
    base.envelopeOpened = Boolean(raw.envelopeOpened);
    base.hatTaken = Boolean(raw.hatTaken);
    base.hatHung = Boolean(raw.hatHung);
    base.boxUnlocked = Boolean(raw.boxUnlocked);
    base.crankTaken = Boolean(raw.crankTaken);
    base.crankEverUsed = Boolean(raw.crankEverUsed);
    base.crankSlotHint = Number.isInteger(raw.crankSlotHint) ? raw.crankSlotHint : -1;
    base.safeUnlocked = Boolean(raw.safeUnlocked);
    base.compassUnlocked = Boolean(raw.compassUnlocked);
    base.ticketTaken = Boolean(raw.ticketTaken);
    base.doorUnlocked = Boolean(raw.doorUnlocked);
    base.cleared = Boolean(raw.cleared);

    if (Array.isArray(raw.boxDials) && raw.boxDials.length === 4 && raw.boxDials.every((n) => [0, 1, 2, 3].includes(n))) {
      base.boxDials = raw.boxDials.slice();
    }
    if (isValidPerm4(raw.cushions)) {
      base.cushions = raw.cushions.slice();
    }
    if (Array.isArray(raw.safeDigits) && raw.safeDigits.length === 4 && raw.safeDigits.every((n) => Number.isInteger(n) && n >= 0 && n <= 9)) {
      base.safeDigits = raw.safeDigits.slice();
    }
    if (raw.compassAngles && typeof raw.compassAngles === "object") {
      COMPASS_KEYS.forEach((k) => {
        const v = raw.compassAngles[k];
        if (Number.isInteger(v) && v >= 0 && v < 360 && v % 45 === 0) {
          base.compassAngles[k] = v;
        }
      });
    }

    base.elapsedSec = Number.isFinite(raw.elapsedSec) && raw.elapsedSec >= 0 ? Math.floor(raw.elapsedSec) : 0;
    base.hintsUsed = Number.isFinite(raw.hintsUsed) && raw.hintsUsed >= 0 ? Math.floor(raw.hintsUsed) : 0;
    base.unlockedHints = Array.isArray(raw.unlockedHints)
      ? raw.unlockedHints.filter((x) => typeof x === "string")
      : [];

    base.inventory = Array.isArray(raw.inventory)
      ? raw.inventory.filter((id) => typeof id === "string" && Boolean(ITEMS[id]))
      : [];

    // 詰み防止の自己修復
    if (base.knifeTaken && !base.envelopeOpened && !base.inventory.includes("knife")) {
      base.inventory.push("knife");
    }
    if (base.envelopeOpened && !base.inventory.includes("card")) {
      base.inventory.push("card");
    }
    if (base.hatTaken && !base.hatHung && !base.inventory.includes("hat")) {
      base.inventory.push("hat");
    }
    if (base.crankTaken && !base.bedMode && !base.inventory.includes("crank")) {
      base.inventory.push("crank");
    }
    if (base.crankTaken && base.bedMode) {
      base.inventory = base.inventory.filter((id) => id !== "crank");
    }
    if (base.ticketTaken && !base.doorUnlocked && !base.inventory.includes("ticket")) {
      base.inventory.push("ticket");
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
      if (!parsed || typeof parsed !== "object" || parsed.cleared) return null;
      return sanitizeState(parsed);
    } catch (_) {
      return null;
    }
  }

  function flushSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (state.cleared) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function scheduleSave() {
    if (state.cleared) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 220);
  }

  function clearSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (_) {}
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && saveTimer) flushSave();
  });
  window.addEventListener("pagehide", () => {
    if (saveTimer) flushSave();
  });

  // ========== 共通UIヘルパー ==========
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

  function showZoomToast(text, kind = "", durationMs = 2300) {
    if (!zoomTopToast) return;
    if (toastTimer) clearTimeout(toastTimer);
    zoomTopToast.textContent = text;
    zoomTopToast.classList.remove("hidden", "is-error", "is-success");
    if (kind === "error") zoomTopToast.classList.add("is-error");
    if (kind === "success") zoomTopToast.classList.add("is-success");
    toastTimer = setTimeout(() => {
      zoomTopToast.classList.add("hidden");
    }, durationMs);
  }

  function hideZoomToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (zoomTopToast) zoomTopToast.classList.add("hidden");
  }

  function notifyDev() {
    if (window.__GAME_DEV__ && typeof window.__GAME_DEV__.onContextChange === "function") {
      window.__GAME_DEV__.onContextChange();
    }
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

  function startTimer() {
    stopTimer();
    timerDisplay.textContent = formatTime(state.elapsedSec);
    timerHandle = setInterval(() => {
      if (state.cleared || document.hidden) return;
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

  // ========== インベントリ操作（4スロット・replaceItem 同一スロット維持） ==========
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
      state.inventory.push(newId);
    }
    renderInventory();
    scheduleSave();
  }

  function removeItem(id) {
    const idx = state.inventory.indexOf(id);
    if (idx >= 0 && id === "crank") {
      state.crankSlotHint = idx;
    }
    state.inventory = state.inventory.filter((x) => x !== id);
    if (state.selectedItem === id) state.selectedItem = null;
    renderInventory();
    scheduleSave();
  }

  function renderInventory() {
    invSlotsEl.innerHTML = "";
    const slotCount = 4;
    for (let i = 0; i < slotCount; i++) {
      const itemId = state.inventory[i] || null;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-slot" + (itemId ? "" : " empty");
      if (itemId) {
        const item = ITEMS[itemId];
        if (state.selectedItem === itemId) btn.classList.add("selected");
        btn.setAttribute("aria-label", `${item.fullName}（持ち物スロット${i + 1}）`);
        const im = document.createElement("img");
        im.src = item.img;
        im.alt = item.fullName;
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
            setMessage(`『${item.fullName}』を選択中。もう一度タップで詳細確認。`);
          }
          scheduleSave();
        });
      } else {
        btn.setAttribute("aria-label", `空の持ち物スロット${i + 1}`);
        btn.disabled = true;
      }
      invSlotsEl.appendChild(btn);
    }
  }

  // ========== 引き図（場面A・B・C）の直交レイヤー完全同期 ==========
  function syncBlindClipElement(clipEl, imgEl) {
    imgEl.src = state.lightOn ? ASSETS.layerBlindDay : ASSETS.layerBlindNight;
    if (state.blindPos === 0) {
      clipEl.classList.add("hidden");
    } else {
      clipEl.classList.remove("hidden");
      imgEl.style.top = state.blindPos === 1
        ? `${BLIND_HALF_TOP_PCT}%`
        : `${BLIND_CLOSED_TOP_PCT}%`;
    }
  }

  function paintCushionCells(cells, rowKey, highlightIdx = null) {
    const rowY = CUSHION_ROW_Y[rowKey];
    for (let i = 0; i < 4; i++) {
      const colorId = state.cushions[i];
      const cell = cells[i];
      if (!cell) continue;
      cell.style.backgroundPosition = `${CUSHION_COL_X[colorId]} ${rowY}`;
      cell.classList.toggle("is-selected", highlightIdx === i);
    }
  }

  function syncSceneA() {
    if (state.bedMode) {
      imgSceneA.src = state.lightOn ? ASSETS.sceneABedDay : ASSETS.sceneABedNight;
    } else {
      imgSceneA.src = state.lightOn ? ASSETS.sceneADay : ASSETS.sceneANight;
    }

    // 帽子鏡像反射（室内灯ONかつフック2番に帽子があるときのみ、ブラインドの奥に表示）
    wideWindowHatRefl.classList.toggle("hidden", !(state.lightOn && state.hatHung));

    // 車窓ロールブラインド（引き図と拡大図を完全同期）
    syncBlindClipElement(wideBlindClip, wideBlindImg);

    // 昼ソファ ⇔ 夜ベッドの表示＆ホットスポット切替
    wideSofaCushions.classList.toggle("hidden", state.bedMode);
    wideBedCushions.classList.toggle("hidden", !state.bedMode);
    sofaOnlyHotspots.forEach((b) => b.classList.toggle("hidden", state.bedMode));
    bedOnlyHotspots.forEach((b) => b.classList.toggle("hidden", !state.bedMode));

    // ベッド時は壁金庫との間隔 >=10.8px を確保するため窓ホットスポット高さを 36.50% に調整
    hsAWindow.style.height = state.bedMode ? "36.50%" : "38.00%";

    if (!state.bedMode) {
      paintCushionCells(
        wideSofaCells,
        state.lightOn ? "sofaDay" : "sofaNight",
        selectedCushionIdx
      );
      for (let i = 0; i < 4; i++) {
        const btn = document.getElementById(`hs-a-cush-${i}`);
        if (btn) {
          btn.setAttribute(
            "aria-label",
            `左から${i + 1}番目のクッション（${CUSHION_NAMES[state.cushions[i]]}）`
          );
        }
      }
    } else {
      paintCushionCells(
        wideBedCells,
        state.lightOn ? "bedWideDay" : "bedWideNight",
        null
      );
    }
  }

  function syncSceneB() {
    imgSceneB.src = state.lightOn ? ASSETS.sceneBDay : ASSETS.sceneBNight;
  }

  function syncSceneC() {
    imgSceneC.src = state.lightOn ? ASSETS.sceneCDay : ASSETS.sceneCNight;

    wideFloorHat.classList.toggle("hidden", state.hatTaken);
    wideFloorHat.classList.toggle("night-dim", !state.lightOn);

    wideHungHat.classList.toggle("hidden", !state.hatHung);
    wideHungHat.classList.toggle("night-dim", !state.lightOn);

    wideDoorWelcome.classList.toggle("hidden", !state.doorUnlocked);
  }

  function syncRoomHeader() {
    const r = ROOMS[state.room];
    roomIndexEl.textContent = r.code;
    roomLabelEl.textContent = r.index === 0
      ? (state.bedMode ? r.nameBed : r.nameSofa)
      : r.name;
    roomDots.forEach((d) => {
      d.classList.toggle("active", Number(d.dataset.room) === state.room);
    });
  }

  function syncAllScenes() {
    syncSceneA();
    syncSceneB();
    syncSceneC();
    syncRoomHeader();
  }

  function setRoom(idx, playMoveSe = false) {
    if (activeZoom) closeZoom(false);
    selectedCushionIdx = null;
    const wrapped = (idx + ROOMS.length) % ROOMS.length;
    state.room = wrapped;
    ROOMS.forEach((r) => {
      const el = document.getElementById(r.sceneId);
      if (el) el.classList.toggle("active", r.index === wrapped);
    });
    syncSceneA();
    syncRoomHeader();
    warmRoomSiblings(wrapped);
    if (playMoveSe) Sound.move();
    Sound.updateEnvironment({ room: wrapped, lightOn: state.lightOn, cleared: state.cleared });
    scheduleSave();
    notifyDev();
  }

  function showScreen(target) {
    titleScreen.classList.toggle("active", target === "title");
    clearScreen.classList.toggle("active", target === "clear");
    gameScreen.style.visibility = target === "game" ? "visible" : "hidden";
    notifyDev();
  }

  // ========== 拡大ビュー生成ヘルパー（ボタン内テキスト完全 0 件保証） ==========
  function makeStageButton(className, styleText, ariaLabel, devId, devLabel) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.style.cssText = styleText;
    b.setAttribute("aria-label", ariaLabel);
    if (devId) b.dataset.devId = devId;
    if (devLabel) b.dataset.devLabel = devLabel;
    return b;
  }

  function openZoomShell(zoomKey) {
    selectedCushionIdx = null;
    syncSceneA();
    activeZoom = zoomKey;
    hideZoomToast();
    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-scene-box";
    stageZoomContent.appendChild(box);
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    stageNav.classList.add("is-zoom");
    return box;
  }

  function closeZoom(playSe = true) {
    if (!activeZoom) return;
    activeZoom = null;
    hideZoomToast();
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    stageZoomContent.innerHTML = "";
    stageNav.classList.remove("is-zoom");
    if (playSe) Sound.tap();
    notifyDev();
  }

  function blockDarkAction() {
    Sound.tap();
    setMessage(DARK_BLOCK_MSG, true);
    if (activeZoom) showZoomToast(DARK_BLOCK_MSG);
  }

  // ========== 各拡大ビュー（すべてインプレース DOM 更新） ==========

  // 1) 大車窓＆遮光ロールブラインド（操作ボタン 2 個 → 完全透明）
  function describeWindowView() {
    if (state.blindPos === 2) {
      return "濃紺の遮光ロールブラインドが下りている。右のタッセル紐か裾のリングで開閉できる。";
    }
    if (!state.lightOn) {
      if (state.blindPos === 1) {
        return "室内灯が消えて外の夜空が見え始めた。ブラインドを全開にすれば夜空全体が見渡せそうだ。";
      }
      return "ガラスの室内反射が消え、外の夜空に方位リングと『三日月・北極星・岬の灯台』が浮かび上がっている！";
    }
    if (state.blindPos === 1) {
      return "半開にしたブラインドの4つの丸窓から、ステンドグラスの色が左から順に抜き出されている。";
    }
    if (state.hatHung) {
      return "外が暗いため明るい車窓ガラスが鏡になり、向かいの4連コート掛けが映り込んでいる。";
    }
    return "明るい車窓ガラスに向かいのコート掛けが鏡のように映っている。1箇所だけフックが空だ。";
  }

  function applyPullRingHotspotPos(btn) {
    btn.style.left = "43.89%";
    btn.style.width = "12.22%";
    if (state.blindPos === 0) {
      btn.style.top = "40.42%";
      btn.style.height = "9.00%";
      btn.setAttribute("aria-label", "ロールブラインドの裾リングを引いて半開にする");
    } else if (state.blindPos === 1) {
      btn.style.top = "52.00%";
      btn.style.height = "11.50%";
      btn.setAttribute("aria-label", "ロールブラインドの裾リングを引いて全閉にする");
    } else {
      btn.style.top = "88.50%";
      btn.style.height = "9.50%";
      btn.setAttribute("aria-label", "ロールブラインドの裾リングを上げて全開にする");
    }
  }

  function openZoomWindow() {
    const box = openZoomShell("window");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    baseImg.src = state.lightOn ? ASSETS.zoomWindowDay : ASSETS.zoomWindowNight;
    baseImg.alt = "大車窓とロールブラインド";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const reflHat = document.createElement("div");
    reflHat.className = "prop-grid-cell cell-win-hat" + (state.lightOn && state.hatHung ? "" : " hidden");
    reflHat.style.cssText = "left:42.917%; top:64.896%; width:15.417%; height:7.500%;";
    reflHat.setAttribute("aria-hidden", "true");
    box.appendChild(reflHat);

    const blindClip = document.createElement("div");
    blindClip.className = "blind-clip";
    blindClip.style.cssText = "left:1.389%; top:35.938%; width:96.389%; height:60.417%;";
    blindClip.setAttribute("aria-hidden", "true");
    const blindImg = document.createElement("img");
    blindImg.className = "blind-inner-img";
    blindImg.alt = "";
    blindImg.draggable = false;
    blindClip.appendChild(blindImg);
    box.appendChild(blindClip);
    syncBlindClipElement(blindClip, blindImg);

    const pullRingBtn = makeStageButton(
      "zoom-hit",
      "left:43.89%; top:40.42%; width:12.22%; height:9.00%;",
      "ロールブラインドの裾リング",
      "ZW1",
      "ブラインド裾リング"
    );
    applyPullRingHotspotPos(pullRingBtn);

    const tasselBtn = makeStageButton(
      "zoom-hit",
      "left:87.50%; top:35.42%; width:12.20%; height:47.92%;",
      "右端のタッセル紐を引いてロールブラインドを切り替える",
      "ZW2",
      "右端タッセル紐"
    );

    function cycleBlind() {
      state.blindPos = (state.blindPos + 1) % 3;
      Sound.switchClick();
      syncBlindClipElement(blindClip, blindImg);
      syncBlindClipElement(wideBlindClip, wideBlindImg);
      applyPullRingHotspotPos(pullRingBtn);
      setMessage(describeWindowView());
      scheduleSave();
      notifyDev();
    }

    pullRingBtn.addEventListener("click", cycleBlind);
    tasselBtn.addEventListener("click", cycleBlind);
    box.appendChild(pullRingBtn);
    box.appendChild(tasselBtn);

    setMessage(describeWindowView());
    notifyDev();
  }

  // 2) ソファ座面下の引き出し（DAY限定開扉・NIGHT時は開扉/内部覗き込み厳格ブロック）
  function openZoomDrawer() {
    if (!state.lightOn && state.drawerOpened) {
      blockDarkAction();
      return;
    }

    const box = openZoomShell("drawer");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    if (!state.lightOn) {
      baseImg.src = ASSETS.zoomDrawerClosedNight;
    } else if (state.drawerOpened) {
      baseImg.src = ASSETS.zoomDrawerEmptyDay;
    } else {
      baseImg.src = ASSETS.zoomDrawerClosedDay;
    }
    baseImg.alt = "ソファ座面下の引き出し";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const knifeLayer = document.createElement("img");
    knifeLayer.className = "layer-img" + (state.lightOn && state.drawerOpened && !state.knifeTaken ? "" : " hidden");
    knifeLayer.src = ASSETS.layerKnife;
    knifeLayer.style.cssText = "left:28.333%; top:47.708%; width:43.472%; height:18.021%;";
    knifeLayer.alt = "";
    knifeLayer.draggable = false;
    box.appendChild(knifeLayer);

    const handleBtn = makeStageButton(
      "zoom-hit" + (state.drawerOpened ? " hidden" : ""),
      "left:26.00%; top:36.00%; width:48.00%; height:28.00%;",
      "引き出しの真鍮ハンドルを引く",
      "ZD1",
      "引き出しハンドル"
    );

    const knifeBtn = makeStageButton(
      "zoom-hit" + (state.lightOn && state.drawerOpened && !state.knifeTaken ? "" : " hidden"),
      "left:26.00%; top:45.00%; width:48.00%; height:23.00%;",
      "銀のペーパーナイフを取る",
      "ZD2",
      "銀のペーパーナイフ"
    );

    handleBtn.addEventListener("click", () => {
      if (!state.lightOn) {
        blockDarkAction();
        return;
      }
      state.drawerOpened = true;
      Sound.boxOpen();
      baseImg.src = ASSETS.zoomDrawerEmptyDay;
      handleBtn.classList.add("hidden");
      if (!state.knifeTaken) {
        knifeLayer.classList.remove("hidden");
        knifeBtn.classList.remove("hidden");
        setMessage("引き出しを開けた。深紅のベルベットの上に『銀のペーパーナイフ』が収められている。");
      } else {
        setMessage("引き出しを開けた。中は空だ。");
      }
      scheduleSave();
      notifyDev();
    });

    knifeBtn.addEventListener("click", () => {
      if (state.knifeTaken) return;
      state.knifeTaken = true;
      Sound.pickup();
      knifeLayer.classList.add("hidden");
      knifeBtn.classList.add("hidden");
      addItem("knife");
      setMessage("『銀のペーパーナイフ』を手に入れた！", true);
      showZoomToast("銀のペーパーナイフを入手", "success");
      scheduleSave();
      notifyDev();
    });

    box.appendChild(handleBtn);
    box.appendChild(knifeBtn);

    if (!state.lightOn) {
      setMessage(DARK_BLOCK_MSG, true);
    } else if (!state.drawerOpened) {
      setMessage("ソファ座面の下に真鍮の取っ手が付いた引き出しがある。");
    } else if (!state.knifeTaken) {
      setMessage("深紅のベルベットの上に『銀のペーパーナイフ』が光っている。");
    } else {
      setMessage("深紅のベルベット張りの引き出しはもう空だ。");
    }
    notifyDev();
  }

  // 3) ベッド上の4連クッション厚み面マクロ（7392 絵合わせ・DAY限定）
  function isCushionsSolved() {
    return state.cushions.every((val, idx) => val === idx);
  }

  function openZoomBedCushions() {
    if (!state.lightOn) {
      blockDarkAction();
      return;
    }

    const box = openZoomShell("bed-cushions");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    baseImg.src = ASSETS.zoomBed7392Bg;
    baseImg.alt = "ベッドに並んだ4つのクッション厚み面";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const grid = document.createElement("div");
    grid.className = "cushion-row-grid";
    grid.style.cssText = "left:0.00%; top:22.396%; width:100.00%; height:55.625%;";
    grid.setAttribute("aria-hidden", "true");
    const cells = [];
    for (let i = 0; i < 4; i++) {
      const cell = document.createElement("div");
      cell.className = "cushion-cell";
      grid.appendChild(cell);
      cells.push(cell);
    }
    paintCushionCells(cells, "bedMacro7392", null);
    box.appendChild(grid);

    if (isCushionsSolved()) {
      setMessage("4色のクッションの金糸ラインがぴたりと一列に繋がり、4桁の数字が浮かび上がっている！", true);
    } else {
      setMessage("クッションの上面（厚み面）に金糸の飾り枠と数字が刺繍されているが、並び順がバラバラで線が途切れている。");
    }
    notifyDev();
  }

  // 4) 飾り棚の4連シルエット箱（DAY時4ダイヤル→極細ガイド・NIGHT時ブロック）
  function isBoxComboMatched() {
    return state.boxDials.every((v, i) => v === MEDALLION_SOLVED[i]);
  }

  function openZoomBox() {
    if (!state.lightOn && state.boxUnlocked) {
      blockDarkAction();
      return;
    }

    const box = openZoomShell("box");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    if (!state.lightOn) {
      baseImg.src = ASSETS.zoomBoxClosedNight;
    } else if (state.boxUnlocked) {
      baseImg.src = ASSETS.zoomBoxEmptyDay;
    } else {
      baseImg.src = ASSETS.zoomBoxClosedDay;
    }
    baseImg.alt = "飾り棚の4連シルエット木箱";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const medallionsWrap = document.createElement("div");
    if (state.boxUnlocked) medallionsWrap.classList.add("hidden");
    const medallionEls = [];
    for (let i = 0; i < 4; i++) {
      const m = document.createElement("div");
      m.className = "brass-medallion" + (!state.lightOn ? " night-dim" : "");
      m.style.cssText = MEDALLION_VISUAL_SLOTS[i];
      m.style.backgroundPosition = `${MEDALLION_BG_X[state.boxDials[i]]} 0%`;
      medallionsWrap.appendChild(m);
      medallionEls.push(m);
    }
    box.appendChild(medallionsWrap);

    const crankLayer = document.createElement("img");
    crankLayer.className = "layer-img" + (state.lightOn && state.boxUnlocked && !state.crankTaken ? "" : " hidden");
    crankLayer.src = ASSETS.layerCrank;
    crankLayer.style.cssText = "left:26.806%; top:43.958%; width:47.222%; height:10.417%;";
    crankLayer.alt = "";
    crankLayer.draggable = false;
    box.appendChild(crankLayer);

    const dialBtnsWrap = document.createElement("div");
    if (!state.lightOn || state.boxUnlocked) dialBtnsWrap.classList.add("hidden");

    const crankBtn = makeStageButton(
      "zoom-hit" + (state.lightOn && state.boxUnlocked && !state.crankTaken ? "" : " hidden"),
      "left:24.50%; top:41.00%; width:51.00%; height:16.00%;",
      "転換クランクハンドルを取る",
      "ZB-CRANK",
      "転換クランクハンドル"
    );

    for (let i = 0; i < 4; i++) {
      const btn = makeStageButton(
        "zoom-hit guide-corner",
        MEDALLION_TAP_SLOTS[i],
        `左から${i + 1}番目のシルエットパネル（現在：${MEDALLION_NAMES[state.boxDials[i]]}）`,
        `ZB${i + 1}`,
        `シルエット枠${i + 1}`
      );
      btn.addEventListener("click", () => {
        if (!state.lightOn || state.boxUnlocked) return;
        state.boxDials[i] = (state.boxDials[i] + 1) % 4;
        const val = state.boxDials[i];
        medallionEls[i].style.backgroundPosition = `${MEDALLION_BG_X[val]} 0%`;
        btn.setAttribute(
          "aria-label",
          `左から${i + 1}番目のシルエットパネル（現在：${MEDALLION_NAMES[val]}）`
        );

        if (isBoxComboMatched()) {
          state.boxUnlocked = true;
          Sound.unlock();
          setTimeout(() => Sound.boxOpen(), 170);
          baseImg.src = ASSETS.zoomBoxEmptyDay;
          medallionsWrap.classList.add("hidden");
          dialBtnsWrap.classList.add("hidden");
          if (!state.crankTaken) {
            crankLayer.classList.remove("hidden");
            crankBtn.classList.remove("hidden");
          }
          setMessage("カチリ！ 4つの絵柄が噛み合って木箱が開き、中から真鍮のクランクハンドルが現れた！", true);
          showZoomToast("飾り箱のロックが外れた！", "success");
        } else {
          Sound.dial();
        }
        scheduleSave();
        notifyDev();
      });
      dialBtnsWrap.appendChild(btn);
    }
    box.appendChild(dialBtnsWrap);

    if (!state.lightOn) {
      const darkCoverBtn = makeStageButton(
        "zoom-hit",
        "left:14.00%; top:32.00%; width:72.00%; height:36.00%;",
        "暗闇の中の木箱",
        "ZB-DARK",
        "木箱（暗所ブロック）"
      );
      darkCoverBtn.addEventListener("click", blockDarkAction);
      box.appendChild(darkCoverBtn);
    }

    crankBtn.addEventListener("click", () => {
      if (state.crankTaken) return;
      state.crankTaken = true;
      Sound.pickup();
      crankLayer.classList.add("hidden");
      crankBtn.classList.add("hidden");
      addItem("crank");
      setMessage("『転換クランクハンドル』を手に入れた！", true);
      showZoomToast("転換クランクハンドルを入手", "success");
      scheduleSave();
      notifyDev();
    });
    box.appendChild(crankBtn);

    if (!state.lightOn) {
      setMessage(DARK_BLOCK_MSG, true);
    } else if (!state.boxUnlocked) {
      setMessage("上蓋に楕円鏡の装飾が嵌め込まれた飾り箱だ。4つの枠には反転した向きの衣類が彫られている。");
    } else if (!state.crankTaken) {
      setMessage("深緑のベルベット張りの箱の中に『転換クランクハンドル』が収まっている。");
    } else {
      setMessage("開いた飾り箱の中はもう空だ。");
    }
    notifyDev();
  }

  // 5) ウェルカム封筒 ⇔ 開封招待カード（replaceItem('knife', 'card')・DAY限定開封/閲覧）
  function openZoomEnvelope() {
    if (!state.lightOn && state.envelopeOpened) {
      blockDarkAction();
      return;
    }

    const box = openZoomShell("envelope");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    if (!state.lightOn) {
      baseImg.src = ASSETS.zoomEnvelopeNight;
    } else if (state.envelopeOpened) {
      baseImg.src = ASSETS.zoomInvitationDay;
    } else {
      baseImg.src = ASSETS.zoomEnvelopeDay;
    }
    baseImg.alt = state.envelopeOpened ? "ディナー招待カード" : "封蝋されたウェルカム封筒";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    if (!state.envelopeOpened) {
      const sealBtn = makeStageButton(
        "zoom-hit",
        "left:14.00%; top:36.00%; width:72.00%; height:26.00%;",
        "封蝋されたウェルカム封筒を調べる",
        "ZE1",
        "ウェルカム封筒と赤い封蝋"
      );
      sealBtn.addEventListener("click", () => {
        if (!state.lightOn) {
          blockDarkAction();
          return;
        }
        if (state.selectedItem === "knife") {
          state.envelopeOpened = true;
          Sound.boxOpen();
          replaceItem("knife", "card");
          baseImg.src = ASSETS.zoomInvitationDay;
          baseImg.alt = "ディナー招待カード";
          sealBtn.classList.add("hidden");
          setMessage("ペーパーナイフで封蝋を割ると、『ディナー招待カード』が現れた！", true);
          showZoomToast("ディナー招待カードを入手", "success");
          scheduleSave();
          notifyDev();
        } else {
          Sound.tap();
          setMessage("真紅の封蝋で固く閉じられた封筒だ。封を切るためのナイフがあれば綺麗に開けられそうだ。");
        }
      });
      box.appendChild(sealBtn);
    }

    if (!state.lightOn) {
      setMessage(DARK_BLOCK_MSG, true);
    } else if (state.envelopeOpened) {
      setMessage("『隠された《金のチケット》で食堂車へどうぞ』。4丸穴のブラインドと4つのクッションを結ぶ金箔の図解が描かれている。");
    } else {
      setMessage("テーブルの上に真紅の封蝋で閉じられたウェルカム封筒が置かれている。");
    }
    notifyDev();
  }

  // 6) ダミー紅茶カップ
  function openZoomTeacup() {
    const box = openZoomShell("teacup");
    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    baseImg.src = state.lightOn ? ASSETS.zoomTeacupDay : ASSETS.zoomTeacupNight;
    baseImg.alt = "紅茶カップ";
    baseImg.draggable = false;
    box.appendChild(baseImg);
    setMessage("温かい紅茶が注がれたカップ＆ソーサーだ。特に仕掛けはない。");
    notifyDev();
  }

  // 7) 4連コートフック（フック2番へのキャスケット帽装着）
  function openZoomHooks() {
    const box = openZoomShell("hooks");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    baseImg.src = state.lightOn ? ASSETS.zoomHooksEmptyDay : ASSETS.zoomHooksEmptyNight;
    baseImg.alt = "4連コートフック";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const hungHatEl = document.createElement("div");
    hungHatEl.className = "prop-grid-cell cell-hung-hat"
      + (state.hatHung ? "" : " hidden")
      + (!state.lightOn ? " night-dim" : "");
    hungHatEl.style.cssText = "left:39.236%; top:45.920%; width:18.403%; height:17.361%;";
    hungHatEl.setAttribute("aria-hidden", "true");
    box.appendChild(hungHatEl);

    const hook2Btn = makeStageButton(
      "zoom-hit",
      "left:34.00%; top:32.00%; width:27.00%; height:34.00%;",
      "左から2番目のコートフック",
      "ZH1",
      "左から2番目のフック"
    );

    hook2Btn.addEventListener("click", () => {
      if (!state.hatHung) {
        if (state.selectedItem === "hat") {
          state.hatHung = true;
          Sound.pickup();
          removeItem("hat");
          hungHatEl.classList.remove("hidden");
          syncSceneC();
          syncSceneA();
          setMessage("空いていた左から2番目のフックに『キャスケット帽』を掛けた。4つのフックがすべて揃った！", true);
          showZoomToast("キャスケット帽をフックに掛けた", "success");
          scheduleSave();
          notifyDev();
        } else {
          Sound.tap();
          setMessage("4連コートフックには左から『コート・空き・スカーフ・革鞄』。左から2番目だけ空いている。");
        }
      } else {
        Sound.tap();
        setMessage("4連コートフックには左から『コート・帽子・スカーフ・革鞄』が掛かっている。");
      }
    });
    box.appendChild(hook2Btn);

    if (state.hatHung) {
      setMessage("4連コートフックには左から『コート・帽子・スカーフ・革鞄』が並んでいる。");
    } else {
      setMessage("壁の4連コートフックだ。左から2番目のフックだけ何も掛かっていない。");
    }
    notifyDev();
  }

  // 8) 旅行トランクと床のキャスケット帽（操作ボタン最大 2 個 → 完全透明）
  function openZoomLuggage() {
    const box = openZoomShell("luggage");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    baseImg.src = state.lightOn ? ASSETS.zoomLuggageEmptyDay : ASSETS.zoomLuggageEmptyNight;
    baseImg.alt = "旅行トランクと足元";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const floorHatLayer = document.createElement("img");
    floorHatLayer.className = "layer-img"
      + (state.hatTaken ? " hidden" : "")
      + (!state.lightOn ? " night-dim" : "");
    floorHatLayer.src = ASSETS.layerFloorHat;
    floorHatLayer.style.cssText = "left:49.545%; top:54.034%; width:42.803%; height:24.375%;";
    floorHatLayer.alt = "";
    floorHatLayer.draggable = false;
    box.appendChild(floorHatLayer);

    const trunkBtn = makeStageButton(
      "zoom-hit",
      "left:4.00%; top:30.00%; width:41.00%; height:62.00%;",
      "革張りの旅行トランクを調べる",
      "ZL1",
      "革製旅行トランク"
    );
    trunkBtn.addEventListener("click", () => {
      Sound.tap();
      setMessage("重厚な革張りの旅行トランクだ。ベルトでしっかり固定されており開ける必要はなさそうだ。");
    });
    box.appendChild(trunkBtn);

    const hatBtn = makeStageButton(
      "zoom-hit" + (state.hatTaken ? " hidden" : ""),
      "left:48.50%; top:53.00%; width:44.50%; height:26.00%;",
      "床に落ちているキャスケット帽を拾う",
      "ZL2",
      "床のキャスケット帽"
    );
    hatBtn.addEventListener("click", () => {
      if (state.hatTaken) return;
      state.hatTaken = true;
      Sound.pickup();
      floorHatLayer.classList.add("hidden");
      hatBtn.classList.add("hidden");
      syncSceneC();
      addItem("hat");
      setMessage("トランクの脇に落ちていた『キャスケット帽』を拾った！", true);
      showZoomToast("キャスケット帽を入手", "success");
      scheduleSave();
      notifyDev();
    });
    box.appendChild(hatBtn);

    if (!state.hatTaken) {
      setMessage("革の旅行トランクの脇に、ツイードの『キャスケット帽』が落ちている。");
    } else {
      setMessage("旅行トランクの脇にはもう何も落ちていない。");
    }
    notifyDev();
  }

  // 9) 壁の真鍮4桁金庫 ⇔ 3針夜空コンパス盤（単一シェル内インプレース解錠遷移・DAY限定）
  function isSafeCodeMatched() {
    return state.safeDigits.every((d, i) => d === SAFE_SOLVED[i]);
  }

  function isCompassMatched() {
    return COMPASS_KEYS.every((k) => state.compassAngles[k] === COMPASS_SOLVED[k]);
  }

  function openZoomSafeOrCompass() {
    if (!state.lightOn && state.safeUnlocked) {
      blockDarkAction();
      return;
    }

    const box = openZoomShell(state.safeUnlocked ? "compass" : "safe");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    if (!state.lightOn) {
      baseImg.src = ASSETS.zoomSafeClosedNight;
    } else if (state.safeUnlocked) {
      baseImg.src = ASSETS.zoomCompassDay;
    } else {
      baseImg.src = ASSETS.zoomSafeClosedDay;
    }
    baseImg.alt = state.safeUnlocked ? "3針方位コンパス盤" : "真鍮4桁ダイヤル壁金庫";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    // --- A: 4桁ダイヤル金庫グループ ---
    const safeGroup = document.createElement("div");
    if (state.safeUnlocked) safeGroup.classList.add("hidden");

    const drumEls = [];
    for (let i = 0; i < 4; i++) {
      const dEl = document.createElement("div");
      dEl.className = "brass-digit-drum" + (!state.lightOn ? " night-dim" : "");
      dEl.style.cssText = SAFE_VISUAL_SLOTS[i];
      dEl.style.backgroundPosition = `${DIGIT_BG_X[state.safeDigits[i]]} 100%`;
      safeGroup.appendChild(dEl);
      drumEls.push(dEl);
    }

    // --- B: 3針コンパス盤＆金のチケット受け皿グループ ---
    const compassGroup = document.createElement("div");
    if (!state.lightOn || !state.safeUnlocked) compassGroup.classList.add("hidden");

    const handEls = {};
    const visualAngles = {
      moon: state.compassAngles.moon,
      star: state.compassAngles.star,
      lamp: state.compassAngles.lamp
    };

    COMPASS_KEYS.forEach((key) => {
      const hEl = document.createElement("div");
      hEl.className = "brass-compass-hand";
      hEl.style.backgroundPosition = `${COMPASS_HAND_BG_X[key]} 55.556%`;
      hEl.style.transform = `rotate(${visualAngles[key]}deg)`;
      compassGroup.appendChild(hEl);
      handEls[key] = hEl;
    });

    const pushBtnsWrap = document.createElement("div");
    if (state.compassUnlocked) pushBtnsWrap.classList.add("hidden");

    const ticketLayer = document.createElement("div");
    ticketLayer.className = "prop-grid-cell cell-gold-ticket"
      + (state.compassUnlocked && !state.ticketTaken ? "" : " hidden");
    ticketLayer.style.cssText = "left:28.931%; top:67.917%; width:41.667%; height:6.510%;";
    ticketLayer.setAttribute("aria-hidden", "true");
    compassGroup.appendChild(ticketLayer);

    // 押し釦下端 66.25% に対し top:68.00% で垂直間隔 9.1px >= 8px 確保
    const ticketBtn = makeStageButton(
      "zoom-hit" + (state.compassUnlocked && !state.ticketTaken ? "" : " hidden"),
      "left:28.93%; top:68.00%; width:41.67%; height:9.00%;",
      "金の食堂車チケットを取る",
      "ZC-TICKET",
      "金の食堂車チケット"
    );
    ticketBtn.addEventListener("click", () => {
      if (state.ticketTaken) return;
      state.ticketTaken = true;
      Sound.pickup();
      ticketLayer.classList.add("hidden");
      ticketBtn.classList.add("hidden");
      addItem("ticket");
      setMessage("『金の食堂車チケット』を手に入れた！ 個室ドアのリーダーへ通そう！", true);
      showZoomToast("金の食堂車チケットを入手！", "success");
      scheduleSave();
      notifyDev();
    });

    COMPASS_KEYS.forEach((key, idx) => {
      const btn = makeStageButton(
        "zoom-hit guide-corner",
        COMPASS_BTN_STYLES[key],
        `${COMPASS_LABELS[key]}の針を45度回す（現在：${COMPASS_DIR_NAMES[state.compassAngles[key]]}）`,
        `ZC${idx + 1}`,
        `${COMPASS_LABELS[key]}押し釦`
      );
      btn.addEventListener("click", () => {
        if (!state.lightOn || state.compassUnlocked) return;
        visualAngles[key] += 45;
        state.compassAngles[key] = (state.compassAngles[key] + 45) % 360;
        handEls[key].style.transform = `rotate(${visualAngles[key]}deg)`;
        btn.setAttribute(
          "aria-label",
          `${COMPASS_LABELS[key]}の針を45度回す（現在：${COMPASS_DIR_NAMES[state.compassAngles[key]]}）`
        );

        if (isCompassMatched()) {
          state.compassUnlocked = true;
          Sound.unlock();
          pushBtnsWrap.classList.add("hidden");
          if (!state.ticketTaken) {
            ticketLayer.classList.remove("hidden");
            ticketBtn.classList.remove("hidden");
          }
          setMessage("カチリ！ 3本の針が夜空の方位に重なり、下の受け皿に《金の食堂車チケット》が現れた！", true);
          showZoomToast("コンパス錠が解けた！", "success");
        } else {
          Sound.dial();
        }
        scheduleSave();
        notifyDev();
      });
      pushBtnsWrap.appendChild(btn);
    });
    compassGroup.appendChild(pushBtnsWrap);
    compassGroup.appendChild(ticketBtn);

    if (state.lightOn) {
      for (let i = 0; i < 4; i++) {
        const dBtn = makeStageButton(
          "zoom-hit guide-corner",
          SAFE_TAP_SLOTS[i],
          `左から${i + 1}桁目の数字ドラム（現在：${state.safeDigits[i]}）`,
          `ZS${i + 1}`,
          `金庫ドラム${i + 1}`
        );
        dBtn.addEventListener("click", () => {
          if (!state.lightOn || state.safeUnlocked) return;
          state.safeDigits[i] = (state.safeDigits[i] + 1) % 10;
          const digit = state.safeDigits[i];
          drumEls[i].style.backgroundPosition = `${DIGIT_BG_X[digit]} 100%`;
          dBtn.setAttribute(
            "aria-label",
            `左から${i + 1}桁目の数字ドラム（現在：${digit}）`
          );

          if (isSafeCodeMatched()) {
            state.safeUnlocked = true;
            activeZoom = "compass";
            Sound.unlock();
            setTimeout(() => Sound.boxOpen(), 170);
            baseImg.src = ASSETS.zoomCompassDay;
            baseImg.alt = "3針方位コンパス盤";
            safeGroup.classList.add("hidden");
            compassGroup.classList.remove("hidden");
            setMessage("カチャリ！ 壁金庫が開き、奥から8方位と『三日月・北極星・灯台』の3針コンパス盤が現れた！", true);
            showZoomToast("壁金庫が開いた！", "success");
          } else {
            Sound.dial();
          }
          scheduleSave();
          notifyDev();
        });
        safeGroup.appendChild(dBtn);
      }
    } else {
      const darkSafeBtn = makeStageButton(
        "zoom-hit",
        "left:14.00%; top:28.00%; width:72.00%; height:50.00%;",
        "暗闇の中の壁金庫",
        "ZS-DARK",
        "壁金庫（暗所ブロック）"
      );
      darkSafeBtn.addEventListener("click", blockDarkAction);
      safeGroup.appendChild(darkSafeBtn);
    }

    box.appendChild(safeGroup);
    box.appendChild(compassGroup);

    if (!state.lightOn) {
      setMessage(DARK_BLOCK_MSG, true);
    } else if (!state.safeUnlocked) {
      setMessage("倒した背もたれの奥に、4桁の真鍮ダイヤル壁金庫が埋め込まれている。");
    } else if (!state.compassUnlocked) {
      setMessage("8方位のコンパス盤の下に『三日月・北極星・灯台』の3つの真鍮押し釦が並んでいる。");
    } else if (!state.ticketTaken) {
      setMessage("下のベルベット受け皿に『金の食堂車チケット』が現れている！");
    } else {
      setMessage("3本の針は夜空の方位を指し、チケットの受け皿は空になっている。");
    }
    notifyDev();
  }

  // 10) 個室ドアと真鍮チケットリーダー（操作ボタン 2 個 → 完全透明）
  function triggerClear() {
    if (state.cleared) return;
    if (clearDelayTimer) {
      clearTimeout(clearDelayTimer);
      clearDelayTimer = null;
    }
    state.cleared = true;
    stopTimer();
    clearSave();
    closeZoom(false);
    Sound.clear();
    Sound.updateEnvironment({ room: state.room, lightOn: state.lightOn, cleared: true });
    clearTimeEl.textContent = formatTime(state.elapsedSec);
    clearHintsEl.textContent = String(state.hintsUsed);
    if (shareFeedback) shareFeedback.textContent = "";
    showScreen("clear");
  }

  function openZoomDoor() {
    const box = openZoomShell("door");

    const baseImg = document.createElement("img");
    baseImg.className = "zoom-photo-img";
    baseImg.src = state.lightOn ? ASSETS.zoomDoorDay : ASSETS.zoomDoorNight;
    baseImg.alt = "個室ドアと真鍮チケットリーダー";
    baseImg.draggable = false;
    box.appendChild(baseImg);

    const welcomeEl = document.createElement("div");
    welcomeEl.className = "prop-grid-cell cell-door-welcome" + (state.doorUnlocked ? "" : " hidden");
    welcomeEl.style.cssText = "left:22.037%; top:29.583%; width:12.037%; height:5.556%;";
    welcomeEl.setAttribute("aria-hidden", "true");
    box.appendChild(welcomeEl);

    const slotBtn = makeStageButton(
      "zoom-hit",
      "left:20.278%; top:40.000%; width:15.000%; height:20.417%;",
      "真鍮チケットリーダーのスリット",
      "ZDR1",
      "チケットリーダースリット"
    );

    const knobBtn = makeStageButton(
      "zoom-hit",
      "left:21.111%; top:65.833%; width:13.611%; height:11.667%;",
      "個室ドアの真鍮ドアノブ",
      "ZDR2",
      "真鍮ドアノブ"
    );

    slotBtn.addEventListener("click", () => {
      if (state.doorUnlocked) {
        triggerClear();
        return;
      }
      if (state.selectedItem === "ticket") {
        state.doorUnlocked = true;
        removeItem("ticket");
        welcomeEl.classList.remove("hidden");
        syncSceneC();
        Sound.unlock();
        setMessage("《金のチケット》を通すと『WELCOME TO DINING CAR』が灯り、ドアのロックが外れた！", true);
        showZoomToast("WELCOME TO DINING CAR", "success");
        notifyDev();
        clearDelayTimer = setTimeout(() => {
          triggerClear();
        }, 680);
      } else {
        Sound.tap();
        setMessage("ドア横に真鍮のチケットリーダーがある。金属チケットを差し込む縦スリットが見える。");
      }
    });

    knobBtn.addEventListener("click", () => {
      if (state.doorUnlocked) {
        triggerClear();
      } else {
        Sound.metalClink();
        setMessage("ドアはロックされている。上の真鍮リーダーに《金のチケット》を通す仕組みのようだ。");
      }
    });

    box.appendChild(slotBtn);
    box.appendChild(knobBtn);

    if (state.doorUnlocked) {
      setMessage("『WELCOME TO DINING CAR』が緑色に点灯している。ドアを開けて食堂車へ向かおう！");
    } else {
      setMessage("重厚な木製の個室ドアだ。ノブの上に消灯した表示窓と真鍮のチケットリーダーがある。");
    }
    notifyDev();
  }

  // ========== 引き図ホットスポットのアクション振り分け ==========
  function handleSofaCushionTap(slotIdx) {
    if (state.bedMode) return;
    if (selectedCushionIdx === null) {
      selectedCushionIdx = slotIdx;
      Sound.tap();
      syncSceneA();
      setMessage(`${CUSHION_NAMES[state.cushions[slotIdx]]}のクッションを選んだ。入れ替えたい別のクッションをタップしよう。`);
    } else if (selectedCushionIdx === slotIdx) {
      selectedCushionIdx = null;
      Sound.tap();
      syncSceneA();
      setMessage("クッションの選択を解除した。");
    } else {
      const a = selectedCushionIdx;
      const b = slotIdx;
      const tmp = state.cushions[a];
      state.cushions[a] = state.cushions[b];
      state.cushions[b] = tmp;
      selectedCushionIdx = null;
      Sound.pickup();
      syncSceneA();
      setMessage("2つのクッションの位置を入れ替えた。");
      scheduleSave();
    }
  }

  function handleCrankSocketTap() {
    selectedCushionIdx = null;
    if (state.bedMode) {
      // 夜ベッド → 昼ソファへ戻し、クランクを手元に戻す
      state.bedMode = false;
      Sound.metalClink();
      setTimeout(() => Sound.woodCrack(), 110);
      addItem("crank", state.crankSlotHint);
      syncAllScenes();
      setMessage("クランクを回して寝台を畳み、昼用のソファに戻した。", true);
      scheduleSave();
      notifyDev();
      return;
    }

    // 昼ソファ → 夜ベッドへ転換（初回はクランク選択必須、2回目以降は所持していればワンタップでも連動）
    const canUseCrank = state.selectedItem === "crank"
      || (state.crankEverUsed && state.inventory.includes("crank"));
    if (canUseCrank) {
      state.crankEverUsed = true;
      state.bedMode = true;
      removeItem("crank");
      Sound.metalClink();
      setTimeout(() => Sound.woodCrack(), 110);
      warmRoomSiblings(0);
      syncAllScenes();
      setMessage("クランクを差し込んで回すと、背もたれが手前に倒れて夜用ベッドに変形し、奥の壁から真鍮金庫が現れた！", true);
      scheduleSave();
      notifyDev();
    } else {
      Sound.tap();
      setMessage("ソファの右肘掛け横に、六角形の真鍮ソケット穴がある。合うハンドルがあれば回せそうだ。");
    }
  }

  function handleLightSwitchTap() {
    state.lightOn = !state.lightOn;
    Sound.switchClick();
    syncAllScenes();
    Sound.updateEnvironment({ room: state.room, lightOn: state.lightOn, cleared: state.cleared });
    if (state.lightOn) {
      setMessage("カチリ。壁のブラケット照明を点け、個室の手元が明るくなった。", true);
    } else {
      setMessage("カチリ。個室の照明を消すと室内の反射が消え、車窓の向こうに夜の気配が浮かび上がった。", true);
    }
    scheduleSave();
    notifyDev();
  }

  function bindSceneHotspots() {
    stageFrame.querySelectorAll(".hotspot").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.action;
        switch (action) {
          case "window":
            Sound.tap();
            openZoomWindow();
            break;
          case "sofa-cushion":
            handleSofaCushionTap(Number(btn.dataset.cushionIdx));
            break;
          case "drawer":
            Sound.tap();
            openZoomDrawer();
            break;
          case "safe":
            Sound.tap();
            openZoomSafeOrCompass();
            break;
          case "bed-cushions":
            Sound.tap();
            openZoomBedCushions();
            break;
          case "crank-socket":
            handleCrankSocketTap();
            break;
          case "box":
            Sound.tap();
            openZoomBox();
            break;
          case "light-switch":
            handleLightSwitchTap();
            break;
          case "envelope":
            Sound.tap();
            openZoomEnvelope();
            break;
          case "teacup":
            Sound.tap();
            openZoomTeacup();
            break;
          case "hooks":
            Sound.tap();
            openZoomHooks();
            break;
          case "luggage":
            Sound.tap();
            openZoomLuggage();
            break;
          case "door":
            Sound.tap();
            openZoomDoor();
            break;
          default:
            break;
        }
      });
    });
  }

  // ========== モーダル（アイテム詳細・段階式ヒント・メニュー） ==========
  function openModal(title, renderFn) {
    modalTitle.textContent = title;
    modalBody.innerHTML = "";
    renderFn(modalBody);
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function closeModal() {
    if (modalBackdrop.classList.contains("hidden")) return;
    modalBackdrop.classList.add("hidden");
    modalBody.innerHTML = "";
    notifyDev();
  }

  function inspectItem(id) {
    const item = ITEMS[id];
    if (!item) return;
    if (id === "card" && !state.lightOn) {
      blockDarkAction();
      return;
    }

    openModal(item.fullName, (body) => {
      const art = document.createElement("div");
      art.className = "inspect-art";
      const im = document.createElement("img");
      im.src = item.img;
      im.alt = item.fullName;
      im.draggable = false;
      art.appendChild(im);
      body.appendChild(art);

      const p = document.createElement("p");
      p.style.margin = "0";
      p.textContent = item.desc;
      body.appendChild(p);

      const actions = document.createElement("div");
      actions.className = "modal-actions";

      if (id === "card" && state.lightOn) {
        const viewCardBtn = document.createElement("button");
        viewCardBtn.type = "button";
        viewCardBtn.className = "minimal-btn primary";
        viewCardBtn.textContent = "カード紙面を拡大";
        viewCardBtn.addEventListener("click", () => {
          Sound.tap();
          closeModal();
          openZoomEnvelope();
        });
        actions.appendChild(viewCardBtn);
      }

      const keepBtn = document.createElement("button");
      keepBtn.type = "button";
      keepBtn.className = id === "card" ? "minimal-btn" : "minimal-btn primary";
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
        state.selectedItem = null;
        renderInventory();
        scheduleSave();
        closeModal();
      });

      actions.appendChild(keepBtn);
      actions.appendChild(deselBtn);
      body.appendChild(actions);
    });
  }

  function getCurrentHintPack() {
    if (!state.knifeTaken) {
      return {
        key: "h1_knife",
        step1: "まずは最初の視点（車窓と転換ソファ）の足元を調べてみましょう。座面の下に引き出しがあります。",
        step2: "室内灯が点いた状態でソファ下の引き出しを開けると、『銀のペーパーナイフ』が手に入ります。"
      };
    }
    if (!state.envelopeOpened) {
      return {
        key: "h2_env",
        step1: "手に入れたペーパーナイフを使えるものが、隣の『サイドテーブルと飾り棚』に置かれています。",
        step2: "室内灯を点けた状態でテーブル上の赤い封蝋の封筒を拡大し、ペーパーナイフを選択してタップしましょう。"
      };
    }
    if (!state.boxUnlocked) {
      if (!state.hatHung) {
        return {
          key: "h3_hat",
          step1: "『個室ドアとコート掛け』の床と壁をよく見てみましょう。4連フックが1箇所だけ空いています。",
          step2: "旅行トランク脇の床にある『キャスケット帽』を拾い、空いている左から2番目のフックに掛けましょう。"
        };
      }
      return {
        key: "h4_mirror",
        step1: "4連フックがすべて埋まったら、反対側の壁にある『大車窓（室内灯ON・ブラインド開）』を覗いてみましょう。",
        step2: "明るい室内では車窓ガラスが鏡になり、4連フックが左右反転で映っています。車窓に映った左からの順（革鞄・スカーフ・帽子・コート）に飾り棚の木箱を合わせましょう。"
      };
    }
    if (!state.crankTaken) {
      return {
        key: "h5_crank",
        step1: "解錠した飾り棚の木箱の中から『転換クランクハンドル』を取り出しましょう。",
        step2: "室内灯が点いた状態で飾り棚の木箱を拡大し、中のクランクハンドルをタップして入手してください。"
      };
    }
    if (!state.safeUnlocked) {
      if (!isCushionsSolved()) {
        return {
          key: "h6_blind_cush",
          step1: "招待カードの図解に注目。大車窓のロールブラインドを『半開（1段階下ろす）』にすると、4つの丸穴から正しい色の並びが見えます。",
          step2: "丸穴の色順は左から『青・赤・緑・黄』です。昼のソファ状態でクッションを2つずつタップして『青・赤・緑・黄』に並べ替えてから、右肘掛けにクランクを使ってベッドへ倒しましょう。"
        };
      }
      return {
        key: "h7_7392",
        step1: "クッションが『青・赤・緑・黄』に揃いました！ 右肘掛けのクランク穴で夜用ベッドに倒し、クッションの厚み面を見てみましょう。",
        step2: "室内灯が点いた状態でベッドのクッションを調べると金糸が繋がり『7392』が現れます。背もたれ奥の真鍮壁金庫に『7392』を入力しましょう。"
      };
    }
    if (!state.compassUnlocked) {
      return {
        key: "h8_compass",
        step1: "壁金庫の中のコンパス盤には『三日月・北極星・灯台』の3つのボタンがあります。明るい室内では窓ガラスが反射して外が見えません。",
        step2: "サイドテーブル右上の壁スイッチで室内灯を消す（NIGHT）と、全開の車窓に夜空と方位リングが現れます。月＝NW（左上）、星＝N（真上）、灯台＝SE（右下）を確認し、室内灯を点けて3針を合わせましょう。"
      };
    }
    return {
      key: "h9_ticket",
      step1: "コンパス盤の下に現れた『金の食堂車チケット』を取り、個室ドアへ向かいましょう。",
      step2: "『金の食堂車チケット』を選択した状態で、個室ドア横の真鍮チケットリーダーの縦スリットをタップすれば脱出成功です！"
    };
  }

  function unlockHintKey(hKey) {
    if (!state.unlockedHints.includes(hKey)) {
      state.unlockedHints.push(hKey);
      state.hintsUsed += 1;
      scheduleSave();
    }
  }

  function openHintModal() {
    const pack = getCurrentHintPack();
    const k1 = `${pack.key}_1`;
    const k2 = `${pack.key}_2`;

    openModal("ヒント", (body) => {
      const s1Open = state.unlockedHints.includes(k1);
      const s2Open = state.unlockedHints.includes(k2);

      const intro = document.createElement("p");
      intro.style.margin = "0 0 12px";
      intro.style.color = "var(--text-muted)";
      intro.style.fontSize = "0.78rem";
      intro.textContent = "現在の進行状況に合わせた2段階のヒントを確認できます。";
      body.appendChild(intro);

      if (s1Open) {
        const b1 = document.createElement("div");
        b1.className = "hint-card-box";
        const tag1 = document.createElement("div");
        tag1.className = "hint-step-tag";
        tag1.textContent = "HINT 1";
        const txt1 = document.createElement("div");
        txt1.textContent = pack.step1;
        b1.appendChild(tag1);
        b1.appendChild(txt1);
        body.appendChild(b1);
      }

      if (s2Open) {
        const b2 = document.createElement("div");
        b2.className = "hint-card-box";
        const tag2 = document.createElement("div");
        tag2.className = "hint-step-tag";
        tag2.textContent = "HINT 2";
        const txt2 = document.createElement("div");
        txt2.textContent = pack.step2;
        b2.appendChild(tag2);
        b2.appendChild(txt2);
        body.appendChild(b2);
      }

      const actions = document.createElement("div");
      actions.className = "modal-actions";

      if (!s1Open) {
        const btn1 = document.createElement("button");
        btn1.type = "button";
        btn1.className = "minimal-btn primary";
        btn1.textContent = "ヒント1を見る";
        btn1.addEventListener("click", () => {
          Sound.tap();
          unlockHintKey(k1);
          openHintModal();
        });
        actions.appendChild(btn1);
      } else if (!s2Open) {
        const btn2 = document.createElement("button");
        btn2.type = "button";
        btn2.className = "minimal-btn primary";
        btn2.textContent = "さらに詳しいヒント2を見る";
        btn2.addEventListener("click", () => {
          Sound.tap();
          unlockHintKey(k2);
          openHintModal();
        });
        actions.appendChild(btn2);
      }

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "minimal-btn";
      closeBtn.textContent = "閉じる";
      closeBtn.addEventListener("click", () => {
        Sound.tap();
        closeModal();
      });
      actions.appendChild(closeBtn);
      body.appendChild(actions);
    });
  }

  function openMenuModal() {
    openModal("メニュー", (body) => {
      const p = document.createElement("p");
      p.style.margin = "0";
      p.textContent = "進行状況は自動保存されています。最初からやり直すか、タイトル画面へ戻ることができます。";
      body.appendChild(p);

      const actions = document.createElement("div");
      actions.className = "modal-actions";

      const restartBtn = document.createElement("button");
      restartBtn.type = "button";
      restartBtn.className = "minimal-btn";
      restartBtn.textContent = "最初からやり直す";
      restartBtn.addEventListener("click", () => {
        Sound.tap();
        closeModal();
        startNewGame();
      });

      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.className = "minimal-btn";
      titleBtn.textContent = "タイトルへ戻る";
      titleBtn.addEventListener("click", () => {
        Sound.tap();
        flushSave();
        stopTimer();
        closeModal();
        closeZoom(false);
        refreshContinueButton();
        showScreen("title");
      });

      const resumeBtn = document.createElement("button");
      resumeBtn.type = "button";
      resumeBtn.className = "minimal-btn primary";
      resumeBtn.textContent = "ゲームに戻る";
      resumeBtn.addEventListener("click", () => {
        Sound.tap();
        closeModal();
      });

      actions.appendChild(resumeBtn);
      actions.appendChild(restartBtn);
      actions.appendChild(titleBtn);
      body.appendChild(actions);
    });
  }

  // ========== ゲーム開始・再開・イベント結線 ==========
  function refreshContinueButton() {
    const saved = loadSave();
    btnContinue.classList.toggle("hidden", !saved);
  }

  function enterGameWithState(nextState, greeting) {
    if (clearDelayTimer) {
      clearTimeout(clearDelayTimer);
      clearDelayTimer = null;
    }
    state = nextState;
    selectedCushionIdx = null;
    closeZoom(false);
    closeModal();
    renderInventory();
    syncAllScenes();
    setRoom(state.room, false);
    setMessage(greeting);
    showScreen("game");
    Sound.start();
    Sound.updateEnvironment({ room: state.room, lightOn: state.lightOn, cleared: false });
    preloadBackgroundBatched();
    startTimer();
  }

  function startNewGame() {
    clearSave();
    enterGameWithState(
      DEFAULT_STATE(),
      "午後7時40分。豪華寝台列車『STELLA EXPRESS』の個室だ。まずは部屋を見渡してみよう。"
    );
  }

  function continueSavedGame() {
    const saved = loadSave();
    if (!saved) {
      startNewGame();
      return;
    }
    enterGameWithState(saved, "前回の続きから再開した。隠された《金のチケット》を探そう。");
  }

  btnStart.addEventListener("click", () => {
    Sound.tap();
    startNewGame();
  });

  btnContinue.addEventListener("click", () => {
    Sound.tap();
    continueSavedGame();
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
    if (ev.target === modalBackdrop) {
      Sound.tap();
      closeModal();
    }
  });

  navLeft.addEventListener("click", () => {
    setRoom(state.room - 1, true);
  });

  navRight.addEventListener("click", () => {
    setRoom(state.room + 1, true);
  });

  stageZoomCloseBar.addEventListener("click", () => {
    closeZoom(true);
  });

  // ステージ外余白（backdrop margin）タップでもズーム復帰対応
  stageWrapper.addEventListener("click", (ev) => {
    if (activeZoom && ev.target === stageWrapper) {
      closeZoom(true);
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (!modalBackdrop.classList.contains("hidden")) {
      if (ev.key === "Escape") closeModal();
      return;
    }
    if (titleScreen.classList.contains("active") || clearScreen.classList.contains("active")) {
      return;
    }
    if (activeZoom) {
      if (ev.key === "Escape") closeZoom(true);
      return;
    }
    if (ev.key === "ArrowLeft") setRoom(state.room - 1, true);
    if (ev.key === "ArrowRight") setRoom(state.room + 1, true);
  });

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `『PM 7:40 の寝台個室 — STELLA EXPRESS』を脱出して食堂車へ向かった！\nTIME: ${formatTime(state.elapsedSec)} / HINT: ${state.hintsUsed}\n${SHARE_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/1940/";
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.tap();
    startNewGame();
  });

  // ========== 開発モード（localhost / 127.0.0.1 かつ ?dev=1 のみ有効） ==========
  const isLocalHost =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.hostname === "::1";
  const isDevParam = new URLSearchParams(location.search).get("dev") === "1";

  window.__GAME_DEV__ = {
    available: Boolean(isLocalHost && isDevParam),
    onContextChange: null,
    getRoomInfo() {
      if (activeZoom) {
        return {
          contextKey: `zoom:${activeZoom}:${state.lightOn ? "day" : "night"}`,
          name: `拡大:${activeZoom}(${state.lightOn ? "DAY" : "NIGHT"})`,
          element: stageZoomContent
        };
      }
      const r = ROOMS[state.room];
      const rName = r.index === 0 ? (state.bedMode ? r.nameBed : r.nameSofa) : r.name;
      return {
        contextKey: `room:${r.index}:${state.bedMode ? "bed" : "sofa"}:${state.lightOn ? "day" : "night"}`,
        name: `${r.code} ${rName}(${state.lightOn ? "DAY" : "NIGHT"})`,
        element: document.getElementById(r.sceneId)
      };
    },
    quickActions: [
      {
        label: "初期化",
        run() {
          startNewGame();
        }
      },
      {
        label: "DAY/NIGHT切替",
        run() {
          closeZoom(false);
          handleLightSwitchTap();
        }
      },
      {
        label: "招待カード入手",
        run() {
          closeZoom(false);
          state.drawerOpened = true;
          state.knifeTaken = true;
          state.envelopeOpened = true;
          state.inventory = state.inventory.filter((x) => x !== "knife");
          if (!state.inventory.includes("card")) state.inventory.push("card");
          renderInventory();
          syncAllScenes();
          scheduleSave();
        }
      },
      {
        label: "帽子装着",
        run() {
          closeZoom(false);
          state.hatTaken = true;
          state.hatHung = true;
          state.inventory = state.inventory.filter((x) => x !== "hat");
          renderInventory();
          syncAllScenes();
          scheduleSave();
        }
      },
      {
        label: "クランク入手",
        run() {
          closeZoom(false);
          state.boxDials = MEDALLION_SOLVED.slice();
          state.boxUnlocked = true;
          state.crankTaken = true;
          if (!state.bedMode && !state.inventory.includes("crank")) {
            state.inventory.push("crank");
          }
          renderInventory();
          syncAllScenes();
          scheduleSave();
        }
      },
      {
        label: "クッション7392完成",
        run() {
          closeZoom(false);
          state.cushions = [0, 1, 2, 3];
          state.crankTaken = true;
          state.crankEverUsed = true;
          state.bedMode = true;
          state.lightOn = true;
          state.inventory = state.inventory.filter((x) => x !== "crank");
          setRoom(0, false);
          renderInventory();
          syncAllScenes();
          scheduleSave();
        }
      },
      {
        label: "コンパス盤開扉",
        run() {
          closeZoom(false);
          state.cushions = [0, 1, 2, 3];
          state.crankTaken = true;
          state.crankEverUsed = true;
          state.bedMode = true;
          state.lightOn = true;
          state.safeDigits = SAFE_SOLVED.slice();
          state.safeUnlocked = true;
          state.inventory = state.inventory.filter((x) => x !== "crank");
          setRoom(0, false);
          renderInventory();
          syncAllScenes();
          openZoomSafeOrCompass();
        }
      },
      {
        label: "金チケット入手",
        run() {
          closeZoom(false);
          state.safeUnlocked = true;
          state.compassAngles = { ...COMPASS_SOLVED };
          state.compassUnlocked = true;
          state.ticketTaken = true;
          if (!state.inventory.includes("ticket")) state.inventory.push("ticket");
          state.selectedItem = "ticket";
          setRoom(2, false);
          renderInventory();
          syncAllScenes();
          scheduleSave();
        }
      }
    ]
  };

  // ========== 初期起動 ==========
  bindSceneHotspots();
  syncMuteUI();
  renderInventory();
  syncAllScenes();
  refreshContinueButton();
  showScreen("title");
  preloadTier1();
})();
