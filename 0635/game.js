(() => {
  const V = "?v=2";
  const STORAGE_KEY = "eh_0635_save_v1";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/0635/";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  const ROOM_NAMES = [
    "床の間・からくり桟戸",
    "水屋・農具壁・銅火鉢",
    "雪見障子の濡れ縁"
  ];
  const SCENE_IDS = ["scene-tokonoma", "scene-mizuya", "scene-engawa"];
  // 並び順の体感：左(1:水屋) ← 正面(0:床の間) → 右(2:濡れ縁)
  const ROOM_RING = [1, 0, 2];

  const TARGET_CODE = [7, 2, 9];
  const BONSAI_SOLVED = ["ume", "take", "matsu"];
  const BONSAI_LABELS = {
    matsu: "松の盆栽",
    ume:   "梅の盆栽",
    take:  "竹の盆栽"
  };
  const BONSAI_PERMS = [
    "matsu-ume-take",
    "ume-take-matsu",
    "matsu-take-ume",
    "ume-matsu-take",
    "take-matsu-ume",
    "take-ume-matsu"
  ];

  // からくり桟戸 3桁木製ドラム座標（720×960 実測値・『一 二 三』刻印の直下）
  const DIAL_CENTERS = [41.04, 52.08, 63.12];
  const DIAL_ZONES = [
    { left: 34.0, width: 12.0 },
    { left: 46.2, width: 11.8 },
    { left: 58.2, width: 12.0 }
  ];

  const ITEM_DEFS = {
    tanto_1: {
      id: "tanto_1",
      name: "黒漆の短刀",
      inspectable: true,
      desc: "床の間の武具台座に置かれていた黒漆鞘の短刀。水屋の刀狩り奉納籠に納められそうだ。",
      img: `assets/item-tanto-1.webp${V}`
    },
    tanto_2: {
      id: "tanto_2",
      name: "白木の短刀",
      inspectable: true,
      desc: "竹熊手の柄に仕込まれていた白木鞘の短刀。柄元に白竹の目釘が打たれている。",
      img: `assets/item-tanto-2.webp${V}`
    },
    tanto_3: {
      id: "tanto_3",
      name: "錦袋の短刀",
      inspectable: true,
      desc: "盆栽棚の引き出しに収められていた短刀。藍と金の錦袋で丁寧に包まれている。",
      img: `assets/item-tanto-3.webp${V}`
    },
    hammer: {
      id: "hammer",
      name: "鉄槌",
      inspectable: true,
      desc: "刀狩り奉納籠の引き出しから現れたずっしりと重い鍛鉄の槌。固い素焼きも砕けそうだ。",
      img: `assets/item-hammer.webp${V}`
    },
    flint: {
      id: "flint",
      name: "火打石",
      inspectable: true,
      desc: "素焼きのホトトギス陶像の中から現れた火打石と火打金の組み。火鉢の炭に着火できる。",
      img: `assets/item-flint.webp${V}`
    },
    kettle_empty: {
      id: "kettle_empty",
      name: "鳥笛やかん",
      inspectable: true,
      desc: "注ぎ口に真鍮の鳥笛が付いた古い茶釜やかん。今は空だ。冷たい水を汲める。",
      img: `assets/item-kettle-empty.webp${V}`
    },
    kettle_water: {
      id: "kettle_water",
      name: "水入りやかん",
      inspectable: true,
      desc: "手水鉢の冷たい清水が満ちた鳥笛やかん。火鉢にかければ沸かせるだろう。",
      img: `assets/item-kettle-water.webp${V}`
    },
    kettle_hot: {
      id: "kettle_hot",
      name: "熱湯やかん",
      inspectable: true,
      desc: "鳥笛を鳴らして沸騰させた熱湯入りのやかん。薄氷を溶かせそうだ。",
      img: `assets/item-kettle-hot.webp${V}`
    }
  };

  // 画像段階プリロード（URL を HTML と完全統一して二重取得 0）
  const IMAGE_CACHE = new Map();
  function warmImages(urls) {
    urls.forEach((src) => {
      if (IMAGE_CACHE.has(src)) return;
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      IMAGE_CACHE.set(src, img);
    });
  }

  const TIER2_IMAGES = [
    `assets/scene-mizuya.webp${V}`,
    `assets/scene-mizuya-lit.webp${V}`,
    `assets/scene-mizuya-out.webp${V}`,
    `assets/layers/layer-mizuya-kettle.webp${V}`,
    `assets/scene-engawa.webp${V}`,
    `assets/layers/layer-toko-tanto1.webp${V}`,
    `assets/layers/layer-toko-hammer.webp${V}`,
    `assets/layers/layer-toko-statue-broken.webp${V}`,
    `assets/layers/layer-toko-door-open.webp${V}`,
    `assets/zoom-pedestal-empty.webp${V}`,
    `assets/zoom-pedestal-sealed.webp${V}`,
    `assets/layers/layer-ped-tanto1.webp${V}`,
    `assets/zoom-statue-intact.webp${V}`,
    `assets/zoom-statue-broken-empty.webp${V}`,
    `assets/layers/layer-statue-flint.webp${V}`,
    `assets/zoom-door-locked.webp${V}`,
    `assets/zoom-door-left-only.webp${V}`,
    `assets/zoom-door-right-only.webp${V}`,
    `assets/zoom-door-open.webp${V}`,
    `assets/zoom-tools-full.webp${V}`,
    `assets/zoom-tools-drawn.webp${V}`,
    `assets/zoom-offering-empty.webp${V}`,
    `assets/zoom-offering-drawer-open.webp${V}`,
    `assets/zoom-offering-drawer-empty.webp${V}`,
    `assets/layers/layer-off-tanto1.webp${V}`,
    `assets/layers/layer-off-tanto2.webp${V}`,
    `assets/layers/layer-off-tanto3.webp${V}`,
    `assets/zoom-hibachi-unlit-kettle.webp${V}`,
    `assets/zoom-hibachi-unlit-empty.webp${V}`,
    `assets/zoom-hibachi-lit-empty.webp${V}`,
    `assets/zoom-hibachi-lit-boiling.webp${V}`,
    `assets/zoom-hibachi-extinguished.webp${V}`,
    `assets/zoom-scroll.webp${V}`,
    ...BONSAI_PERMS.map((p) => `assets/zoom-bonsai-${p}.webp${V}`),
    `assets/zoom-bonsai-drawer-open.webp${V}`,
    `assets/zoom-bonsai-drawer-empty.webp${V}`,
    `assets/zoom-tsukubai.webp${V}`,
    `assets/zoom-shishi-frozen.webp${V}`,
    `assets/zoom-shishi-fill-1.webp${V}`,
    `assets/zoom-shishi-fill-2.webp${V}`,
    `assets/zoom-shishi-fill-3.webp${V}`,
    `assets/zoom-shishi-struck.webp${V}`,
    `assets/zoom-box-open.webp${V}`,
    `assets/item-tanto-1.webp${V}`,
    `assets/item-tanto-2.webp${V}`,
    `assets/item-tanto-3.webp${V}`,
    `assets/item-hammer.webp${V}`,
    `assets/item-flint.webp${V}`,
    `assets/item-kettle-empty.webp${V}`,
    `assets/item-kettle-water.webp${V}`,
    `assets/item-kettle-hot.webp${V}`,
    ...Array.from({ length: 10 }, (_, d) => `assets/parts/part-digit-${d}.webp${V}`)
  ];

  let tier2Started = false;
  function startTier2Preload() {
    if (tier2Started) return;
    tier2Started = true;
    const queue = TIER2_IMAGES.slice();
    const pump = () => {
      if (!queue.length) return;
      const batch = queue.splice(0, 3);
      let left = batch.length;
      const doneOne = () => {
        left -= 1;
        if (left <= 0 && queue.length) setTimeout(pump, 55);
      };
      batch.forEach((src) => {
        if (IMAGE_CACHE.has(src)) { doneOne(); return; }
        const img = new Image();
        img.decoding = "async";
        img.onload = doneOne;
        img.onerror = doneOne;
        img.src = src;
        IMAGE_CACHE.set(src, img);
      });
    };
    setTimeout(pump, 160);
  }

  function createInitialState() {
    return {
      room: 0,
      inventory: [],
      selectedItem: null,
      // 盤面A（信長）
      tanto1Taken: false,
      statueBroken: false,
      flintTaken: false,
      pedestalSealed: false, // 鉄槌封印 → 左鉄桟解除＆【七 7】露出
      dialDigits: [0, 0, 0],
      // 盤面B（秀吉）
      tanto2Taken: false,
      offering: { tanto_1: false, tanto_2: false, tanto_3: false },
      offeringDrawerOpen: false,
      hammerTaken: false,
      kettleTaken: false,       // 一度でも火鉢から回収したか
      kettleOnHibachi: "empty", // "none" | "empty" | "water" | "hot"
      hibachiLit: false,
      hibachiExtinguished: false, // 鎮火 → 右鉄桟解除＆【二 2】露出
      // 盤面C（家康）
      bonsaiOrder: ["matsu", "ume", "take"], // 初期: 松・梅・竹 → 正解: 梅・竹・松
      bonsaiDrawerOpen: false,
      tanto3Taken: false,
      shishiState: "frozen", // "frozen" | "waiting" | "struck"
      boxOpened: false,      // 『刃を収め、火を鎮めよ』＋【九 9】
      // メタ
      elapsedSec: 0,
      hintsUsed: 0,
      unlockedHints: [],
      cleared: false
    };
  }

  let state = createInitialState();
  let timerInterval = null;
  let activeZoom = null;
  let pickedBonsaiSlot = null;

  // ししおどし無操作5秒待機タイマー（非永続・リロードやタップで0秒リセット）
  let shishiTimers = [];
  let shishiPhase = 0; // 0: frozen/idle, 1: 0-1.25s, 2: 1.25-2.5s, 3: 2.5-3.75s, 4: 3.75-5.0s
  let shishiLastGuardMsgAt = 0;
  let shishiStartedAt = 0;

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
  const roomIndexEl = document.getElementById("room-index");
  const roomLabelEl = document.getElementById("room-label");
  const timerEl = document.getElementById("timer-display");
  const messageEl = document.getElementById("message-text");
  const invSlotsEl = document.getElementById("inventory-slots");
  const stageNav = document.getElementById("stage-nav");
  const stageFrame = document.getElementById("stage-frame");
  const navLeft = document.getElementById("nav-left");
  const navRight = document.getElementById("nav-right");
  const roomDots = document.getElementById("room-dots");
  const stageZoom = document.getElementById("stage-zoom");
  const stageZoomContent = document.getElementById("stage-zoom-content");
  const stageZoomCloseBar = document.getElementById("stage-zoom-close-bar");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");

  const layerTokoTanto1 = document.getElementById("layer-toko-tanto1");
  const layerTokoHammer = document.getElementById("layer-toko-hammer");
  const layerTokoStatueBroken = document.getElementById("layer-toko-statue-broken");
  const layerTokoDoorOpen = document.getElementById("layer-toko-door-open");
  const imgSceneMizuya = document.getElementById("img-scene-mizuya");
  const layerMizuyaKettle = document.getElementById("layer-mizuya-kettle");

  let saveTimer = null;
  function saveStateNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function saveState() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveStateNow, 220);
  }

  window.addEventListener("pagehide", saveStateNow);

  function sanitizeState(raw) {
    const m = { ...createInitialState(), ...(raw && typeof raw === "object" ? raw : {}) };
    if (!Array.isArray(m.inventory)) m.inventory = [];
    m.inventory = m.inventory.filter((id) => Boolean(ITEM_DEFS[id]));
    if (m.selectedItem && !m.inventory.includes(m.selectedItem)) m.selectedItem = null;
    if (!Array.isArray(m.dialDigits) || m.dialDigits.length !== 3) m.dialDigits = [0, 0, 0];
    m.dialDigits = m.dialDigits.map((d) => ((Number(d) || 0) % 10 + 10) % 10);
    if (!Array.isArray(m.bonsaiOrder) || m.bonsaiOrder.length !== 3 || !m.bonsaiOrder.every((k) => BONSAI_LABELS[k])) {
      m.bonsaiOrder = ["matsu", "ume", "take"];
    }
    if (!m.offering || typeof m.offering !== "object") {
      m.offering = { tanto_1: false, tanto_2: false, tanto_3: false };
    }
    if (!Array.isArray(m.unlockedHints)) m.unlockedHints = [];
    m.room = [0, 1, 2].includes(Number(m.room)) ? Number(m.room) : 0;
    if (m.shishiState !== "frozen" && m.shishiState !== "waiting" && m.shishiState !== "struck") {
      m.shishiState = "frozen";
    }
    if (m.boxOpened) m.shishiState = "struck";
    return m;
  }

  function loadSavedState() {
    try {
      const txt = localStorage.getItem(STORAGE_KEY);
      if (!txt) return null;
      return sanitizeState(JSON.parse(txt));
    } catch (_) {
      return null;
    }
  }

  function setMessage(text) {
    messageEl.textContent = text;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function syncMuteButtons() {
    const isM = Sound.isMuted();
    const label = isM ? "音 OFF" : "音 ON";
    [btnTitleMute, btnMute].forEach((b) => {
      b.textContent = label;
      b.classList.toggle("is-muted", isM);
      b.setAttribute("aria-pressed", String(isM));
    });
  }

  function syncAmbient() {
    Sound.updateEnvironment({
      room: state.room,
      hibachiLit: state.hibachiLit && !state.hibachiExtinguished,
      shishiWaiting: state.shishiState === "waiting" && state.room === 2,
      cleared: state.cleared
    });
  }

  // インベントリ操作（状態変化は同一スロット維持）
  function addItem(id) {
    if (!ITEM_DEFS[id] || state.inventory.includes(id)) return;
    state.inventory.push(id);
    renderInventory();
    saveState();
  }

  function removeItem(id) {
    state.inventory = state.inventory.filter((x) => x !== id);
    if (state.selectedItem === id) state.selectedItem = null;
    renderInventory();
    saveState();
  }

  function replaceItem(oldId, newId) {
    const idx = state.inventory.indexOf(oldId);
    if (idx === -1) {
      addItem(newId);
    } else {
      state.inventory[idx] = newId;
    }
    if (state.selectedItem === oldId) state.selectedItem = newId;
    renderInventory();
    saveState();
  }

  function hasAnyKettle() {
    return state.inventory.find((id) => id.startsWith("kettle_")) || null;
  }

  function isBothSealsReleased() {
    return Boolean(state.pedestalSealed && state.hibachiExtinguished);
  }

  function isOfferingComplete() {
    return Boolean(state.offering.tanto_1 && state.offering.tanto_2 && state.offering.tanto_3);
  }

  function isBonsaiSolved() {
    return state.bonsaiOrder.every((k, i) => k === BONSAI_SOLVED[i]);
  }

  // ========== ししおどし無操作5秒リアルタイム制御 ==========
  function clearShishiTimers() {
    shishiTimers.forEach((id) => clearTimeout(id));
    shishiTimers = [];
  }

  function updateShishiZoomVisual() {
    if (activeZoom !== "shishi") return;
    const img = stageZoomContent.querySelector("#img-shishi-main");
    if (!img) return;
    let src = `assets/zoom-shishi-frozen.webp${V}`;
    if (state.shishiState === "struck") {
      src = `assets/zoom-shishi-struck.webp${V}`;
    } else if (state.shishiState === "waiting") {
      if (shishiPhase <= 1) src = `assets/zoom-shishi-fill-1.webp${V}`;
      else if (shishiPhase === 2) src = `assets/zoom-shishi-fill-2.webp${V}`;
      else src = `assets/zoom-shishi-fill-3.webp${V}`;
    }
    if (img.getAttribute("src") !== src) img.src = src;

    const boxBtn = stageZoomContent.querySelector("#btn-shishi-box");
    if (boxBtn) {
      boxBtn.setAttribute("aria-label", state.boxOpened ? "開いた寄木からくり箱の中を見る" : "閉じた寄木からくり箱");
    }
  }

  function startShishiWaitCycle() {
    clearShishiTimers();
    if (state.shishiState !== "waiting") return;
    shishiPhase = 1;
    shishiStartedAt = Date.now();
    syncAmbient();
    updateShishiZoomVisual();

    shishiTimers.push(setTimeout(() => {
      if (state.shishiState !== "waiting") return;
      shishiPhase = 2;
      updateShishiZoomVisual();
    }, 1500));

    shishiTimers.push(setTimeout(() => {
      if (state.shishiState !== "waiting") return;
      shishiPhase = 3;
      updateShishiZoomVisual();
    }, 3100));

    shishiTimers.push(setTimeout(() => {
      if (state.shishiState !== "waiting") return;
      clearShishiTimers();
      state.shishiState = "struck";
      state.boxOpened = true;
      shishiPhase = 4;
      Sound.shishiClack();
      setTimeout(() => {
        Sound.boxOpen();
        setTimeout(() => Sound.cuckoo(), 260);
      }, 360);
      syncAmbient();
      updateShishiZoomVisual();
      setMessage("カコーン！竹筒が石を打ち、連動した寄木からくり箱が開いた！");
      saveState();
      if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
        window.__GAME_DEV__.onContextChange();
      }
    }, 5000));
  }

  function interruptShishiWait(reason) {
    if (state.shishiState !== "waiting") return;
    const now = Date.now();
    // 熱湯を注いだ直後のクリック伝播だけ保護（250ms）
    if (now - shishiStartedAt < 250) return;
    clearShishiTimers();
    Sound.splash();
    shishiPhase = 1;
    if (now - shishiLastGuardMsgAt > 350) {
      shishiLastGuardMsgAt = now;
      setMessage("振動で竹筒の水がこぼれてしまった。動かず静かに待とう。");
    }
    if (reason === "room") {
      // 別盤面へ移ったら0秒へ戻して待機停止（濡れ縁へ戻ったときに静かに再開）
      shishiStartedAt = 0;
      return;
    }
    startShishiWaitCycle();
  }

  // ========== 引き図・HUD 更新 ==========
  function renderScenes() {
    SCENE_IDS.forEach((id, idx) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("active", idx === state.room);
    });

    const ringIdx = ROOM_RING.indexOf(state.room);
    roomIndexEl.textContent = `0${ringIdx + 1}`;
    roomLabelEl.textContent = ROOM_NAMES[state.room];

    roomDots.querySelectorAll(".dot").forEach((dot) => {
      dot.classList.toggle("active", Number(dot.dataset.room) === state.room);
    });

    // 盤面A レイヤー単一フラグ制御
    layerTokoTanto1.classList.toggle("hidden", state.tanto1Taken || state.pedestalSealed);
    layerTokoHammer.classList.toggle("hidden", !state.pedestalSealed);
    layerTokoStatueBroken.classList.toggle("hidden", !state.statueBroken);
    layerTokoDoorOpen.classList.toggle("hidden", !isBothSealsReleased());

    // 盤面B 照明差分＋やかん着脱レイヤー単一フラグ制御
    let mizuyaSrc = `assets/scene-mizuya.webp${V}`;
    if (state.hibachiExtinguished) {
      mizuyaSrc = `assets/scene-mizuya-out.webp${V}`;
    } else if (state.hibachiLit) {
      mizuyaSrc = `assets/scene-mizuya-lit.webp${V}`;
    }
    if (imgSceneMizuya.getAttribute("src") !== mizuyaSrc) {
      imgSceneMizuya.src = mizuyaSrc;
    }
    layerMizuyaKettle.classList.toggle("hidden", state.hibachiExtinguished || state.kettleOnHibachi === "none");

    syncAmbient();
    if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
      window.__GAME_DEV__.onContextChange();
    }
  }

  function renderInventory() {
    invSlotsEl.innerHTML = "";
    const slotCount = 5;
    for (let i = 0; i < slotCount; i += 1) {
      const itemId = state.inventory[i];
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "inv-slot";
      if (!itemId) {
        slot.classList.add("empty");
        slot.disabled = true;
        slot.setAttribute("aria-label", "空きスロット");
      } else {
        const def = ITEM_DEFS[itemId];
        if (state.selectedItem === itemId) slot.classList.add("selected");
        const img = document.createElement("img");
        img.src = def.img;
        img.alt = def.name;
        img.draggable = false;
        const lbl = document.createElement("span");
        lbl.className = "inv-slot-label";
        lbl.textContent = def.name;
        slot.appendChild(img);
        slot.appendChild(lbl);
        slot.setAttribute("aria-label", def.name);

        slot.addEventListener("click", (e) => {
          e.stopPropagation();
          if (state.shishiState === "waiting") {
            interruptShishiWait("ui");
          }
          if (state.selectedItem === itemId) {
            Sound.tap();
            openInspectModal(itemId);
          } else {
            Sound.tap();
            state.selectedItem = itemId;
            setMessage(`${def.name} を選択中。もう一度タップすると詳細を確認できます。`);
            renderInventory();
            saveState();
          }
        });
      }
      invSlotsEl.appendChild(slot);
    }
  }

  // ========== ズーム開閉 ==========
  function closeZoom(opts = {}) {
    if (!activeZoom) return;
    if (!opts.silent && state.shishiState === "waiting" && activeZoom === "shishi") {
      interruptShishiWait("zoom-close");
    }
    if (!opts.silent) Sound.tap();
    activeZoom = null;
    pickedBonsaiSlot = null;
    stageZoom.classList.add("hidden");
    stageZoomContent.innerHTML = "";
    stageNav.classList.remove("is-zoom");
    renderScenes();
    if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
      window.__GAME_DEV__.onContextChange();
    }
  }

  function openZoom(kind) {
    if (state.cleared) return;
    if (state.shishiState === "waiting" && kind !== "shishi") {
      interruptShishiWait("zoom-switch");
    }
    activeZoom = kind;
    pickedBonsaiSlot = null;
    stageZoom.classList.remove("hidden");
    stageNav.classList.add("is-zoom");
    renderZoom(kind);
    if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
      window.__GAME_DEV__.onContextChange();
    }
  }

  // ========== 各拡大ビュー描画（インプレース更新対応） ==========
  function renderZoom(kind) {
    stageZoomContent.innerHTML = "";

    // --- A1: 武具台座 ---
    if (kind === "pedestal") {
      warmImages([`assets/zoom-pedestal-empty.webp${V}`, `assets/zoom-pedestal-sealed.webp${V}`, `assets/layers/layer-ped-tanto1.webp${V}`]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.id = "img-pedestal-bg";
      bg.src = state.pedestalSealed ? `assets/zoom-pedestal-sealed.webp${V}` : `assets/zoom-pedestal-empty.webp${V}`;
      bg.alt = "武具台座";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const tantoLayer = document.createElement("img");
      tantoLayer.className = "layer-img";
      tantoLayer.id = "layer-ped-tanto1";
      tantoLayer.src = `assets/layers/layer-ped-tanto1.webp${V}`;
      tantoLayer.style.cssText = "left:4.72%; top:38.96%; width:94.17%; height:12.50%;";
      tantoLayer.alt = "";
      tantoLayer.draggable = false;
      tantoLayer.classList.toggle("hidden", state.tanto1Taken || state.pedestalSealed);
      stageZoomContent.appendChild(tantoLayer);

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:8%; top:30%; width:84%; height:44%;";
      hit.setAttribute("aria-label", "武具台座");
      hit.dataset.devId = "ZP1";
      hit.dataset.devLabel = "武具台座";
      hit.addEventListener("click", () => {
        if (!state.tanto1Taken) {
          state.tanto1Taken = true;
          Sound.pickup();
          addItem("tanto_1");
          tantoLayer.classList.add("hidden");
          renderScenes();
          setMessage("黒漆鞘の短刀を手に入れた。");
          return;
        }
        if (state.pedestalSealed) {
          Sound.tap();
          setMessage("鉄槌が台座に納まり、木札に【砕けた鳥の印：七（7）】が現れている。");
          return;
        }
        if (state.selectedItem === "hammer") {
          if (!state.statueBroken) {
            Sound.error();
            setMessage("まだこの鉄槌でやるべきことがある。");
            return;
          }
          if (!state.boxOpened) {
            Sound.error();
            setMessage("今はまだここに納める時ではない。先に濡れ縁の仕掛けを確かめよう。");
            return;
          }
          // 封印完了！
          removeItem("hammer");
          state.pedestalSealed = true;
          Sound.sealClack();
          setTimeout(() => Sound.unlock(), 240);
          bg.src = `assets/zoom-pedestal-sealed.webp${V}`;
          renderScenes();
          saveState();
          setMessage("『武具を収めよ』に従い鉄槌を武具台座へ納めた！木札が反転して【砕けた鳥：七（7）】が現れ、鉄桟が一本外れた！");
          return;
        }
        if (state.selectedItem && state.selectedItem.startsWith("tanto_")) {
          Sound.error();
          setMessage("ここへ刀を戻す必要はなさそうだ。");
          return;
        }
        Sound.tap();
        setMessage(state.boxOpened
          ? "空になった武具台座。前板に反転しそうな木札が仕込まれている。"
          : "空の武具台座。正面の下板に反転しそうな木札がある。");
      });
      stageZoomContent.appendChild(hit);
      return;
    }

    // --- A2: ホトトギス陶像 ---
    if (kind === "statue") {
      warmImages([`assets/zoom-statue-intact.webp${V}`, `assets/zoom-statue-broken-empty.webp${V}`, `assets/layers/layer-statue-flint.webp${V}`]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.id = "img-statue-bg";
      bg.src = state.statueBroken ? `assets/zoom-statue-broken-empty.webp${V}` : `assets/zoom-statue-intact.webp${V}`;
      bg.alt = "ホトトギスの陶像";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const flintLayer = document.createElement("img");
      flintLayer.className = "layer-img";
      flintLayer.id = "layer-statue-flint";
      flintLayer.src = `assets/layers/layer-statue-flint.webp${V}`;
      flintLayer.style.cssText = "left:35.97%; top:64.90%; width:31.67%; height:12.40%;";
      flintLayer.alt = "";
      flintLayer.draggable = false;
      flintLayer.classList.toggle("hidden", !state.statueBroken || state.flintTaken);
      stageZoomContent.appendChild(flintLayer);

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:12%; top:34%; width:76%; height:48%;";
      hit.setAttribute("aria-label", "ホトトギス陶像");
      hit.dataset.devId = "ZS1";
      hit.dataset.devLabel = "ホトトギス陶像";
      hit.addEventListener("click", () => {
        if (!state.statueBroken) {
          if (state.selectedItem === "hammer") {
            state.statueBroken = true;
            Sound.ceramicBreak();
            bg.src = `assets/zoom-statue-broken-empty.webp${V}`;
            flintLayer.classList.remove("hidden");
            renderScenes();
            saveState();
            setMessage("素焼きのホトトギス像が小気味よく砕け、中から火打石が現れた！");
            return;
          }
          if (state.selectedItem && state.selectedItem.startsWith("tanto_")) {
            Sound.error();
            setMessage("短刀では割れない。もっと重く硬いものが要りそうだ。");
            return;
          }
          Sound.tap();
          setMessage("鳴かぬ素焼きのホトトギス像。中は空洞のようだ。");
          return;
        }
        if (!state.flintTaken) {
          state.flintTaken = true;
          Sound.pickup();
          addItem("flint");
          flintLayer.classList.add("hidden");
          setMessage("火打石と火打金の組みを手に入れた。");
          return;
        }
        Sound.tap();
        setMessage("砕け散ったホトトギス像の破片だけが残っている。");
      });
      stageZoomContent.appendChild(hit);
      return;
    }

    // --- A3: からくり桟戸（銘板・二重鉄桟・3桁木製ドラム） ---
    if (kind === "door") {
      warmImages([
        `assets/zoom-door-locked.webp${V}`,
        `assets/zoom-door-left-only.webp${V}`,
        `assets/zoom-door-right-only.webp${V}`,
        `assets/zoom-door-open.webp${V}`,
        ...Array.from({ length: 10 }, (_, d) => `assets/parts/part-digit-${d}.webp${V}`)
      ]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.id = "img-door-bg";
      const updateDoorBg = () => {
        if (isBothSealsReleased()) bg.src = `assets/zoom-door-open.webp${V}`;
        else if (state.pedestalSealed && !state.hibachiExtinguished) bg.src = `assets/zoom-door-left-only.webp${V}`;
        else if (!state.pedestalSealed && state.hibachiExtinguished) bg.src = `assets/zoom-door-right-only.webp${V}`;
        else bg.src = `assets/zoom-door-locked.webp${V}`;
      };
      updateDoorBg();
      bg.alt = "からくり桟戸";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      // 銘板（タップで静かに確認）
      const plaqueBtn = document.createElement("button");
      plaqueBtn.type = "button";
      plaqueBtn.className = "zoom-hit";
      plaqueBtn.style.cssText = "left:34%; top:27%; width:36%; height:13%;";
      plaqueBtn.setAttribute("aria-label", "扉の木札");
      plaqueBtn.addEventListener("click", () => {
        Sound.tap();
        setMessage("木札：『一、餅をつく者 ／ 二、こねし者 ／ 三、座して食う者』（左から 一・二・三）");
      });
      stageZoomContent.appendChild(plaqueBtn);

      if (!isBothSealsReleased()) {
        const lockBtn = document.createElement("button");
        lockBtn.type = "button";
        lockBtn.className = "zoom-hit";
        lockBtn.style.cssText = "left:20%; top:42%; width:64%; height:29%;";
        lockBtn.setAttribute("aria-label", "鉄桟で塞がれた錠前");
        lockBtn.addEventListener("click", () => {
          Sound.doorLocked();
          const left = !state.pedestalSealed ? "台座側の鉄桟" : "";
          const right = !state.hibachiExtinguished ? "火鉢側の鉄桟" : "";
          const rem = [left, right].filter(Boolean).join("と");
          setMessage(`まだ ${rem} が降りており、木製歯車に触れられない。`);
        });
        stageZoomContent.appendChild(lockBtn);
        return;
      }

      // 両鉄桟解除済み：3桁木製歯車ドラム（インプレース更新）
      const digitImgs = [];
      for (let col = 0; col < 3; col += 1) {
        const dImg = document.createElement("img");
        dImg.className = "digit-drum-img";
        dImg.src = `assets/parts/part-digit-${state.dialDigits[col]}.webp${V}`;
        dImg.style.left = `${(DIAL_CENTERS[col] - 3.61).toFixed(2)}%`;
        dImg.style.top = "50.31%";
        dImg.style.width = "7.22%";
        dImg.style.height = "13.02%";
        dImg.alt = String(state.dialDigits[col]);
        dImg.draggable = false;
        stageZoomContent.appendChild(dImg);
        digitImgs.push(dImg);

        const z = DIAL_ZONES[col];
        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "dial-zone-btn guide-corner";
        upBtn.style.cssText = `left:${z.left}%; top:45%; width:${z.width}%; height:11.5%;`;
        upBtn.setAttribute("aria-label", `${col + 1}桁目を増やす`);
        upBtn.dataset.devId = `DU${col}`;
        upBtn.dataset.devLabel = `${col + 1}桁+`;
        upBtn.addEventListener("click", () => turnDial(col, 1, digitImgs));
        stageZoomContent.appendChild(upBtn);

        const dnBtn = document.createElement("button");
        dnBtn.type = "button";
        dnBtn.className = "dial-zone-btn guide-corner";
        dnBtn.style.cssText = `left:${z.left}%; top:57%; width:${z.width}%; height:11.5%;`;
        dnBtn.setAttribute("aria-label", `${col + 1}桁目を減らす`);
        dnBtn.dataset.devId = `DD${col}`;
        dnBtn.dataset.devLabel = `${col + 1}桁-`;
        dnBtn.addEventListener("click", () => turnDial(col, -1, digitImgs));
        stageZoomContent.appendChild(dnBtn);
      }
      return;
    }

    // --- B1: 古農具掛け ---
    if (kind === "tools") {
      warmImages([`assets/zoom-tools-full.webp${V}`, `assets/zoom-tools-drawn.webp${V}`]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.src = state.tanto2Taken ? `assets/zoom-tools-drawn.webp${V}` : `assets/zoom-tools-full.webp${V}`;
      bg.alt = "古農具掛け";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const tools = [
        { id: "hoe",    label: "小鍬",   style: "left:13%; top:22%; width:23%; height:44%;" },
        { id: "sickle", label: "草刈鎌", style: "left:39%; top:22%; width:14%; height:40%;" },
        { id: "rake",   label: "竹熊手", style: "left:54%; top:18%; width:33%; height:67%;" }
      ];
      tools.forEach((t, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "zoom-hit guide-corner";
        b.style.cssText = t.style;
        b.setAttribute("aria-label", t.label);
        b.dataset.devId = `ZT${idx + 1}`;
        b.dataset.devLabel = t.label;
        b.addEventListener("click", () => {
          if (t.id !== "rake") {
            Sound.tap();
            setMessage(`${t.label}。柄元までしっかり鉄鋲で固定された本物の農具だ。`);
            return;
          }
          if (state.tanto2Taken) {
            Sound.tap();
            setMessage("仕込み短刀を引き抜いたあとの空洞の竹熊手だ。");
            return;
          }
          state.tanto2Taken = true;
          Sound.slide();
          setTimeout(() => Sound.pickup(), 180);
          addItem("tanto_2");
          bg.src = `assets/zoom-tools-drawn.webp${V}`;
          setMessage("柄元の白竹目釘を外すと、竹熊手の中から白木の仕込み短刀が現れた！");
        });
        stageZoomContent.appendChild(b);
      });
      return;
    }

    // --- B2: 刀狩り奉納籠・検分札・下部隠し引き出し ---
    if (kind === "offering") {
      warmImages([
        `assets/zoom-offering-empty.webp${V}`,
        `assets/zoom-offering-drawer-open.webp${V}`,
        `assets/zoom-offering-drawer-empty.webp${V}`,
        `assets/layers/layer-off-tanto1.webp${V}`,
        `assets/layers/layer-off-tanto2.webp${V}`,
        `assets/layers/layer-off-tanto3.webp${V}`
      ]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.id = "img-offering-bg";
      const updateOffBg = () => {
        if (!state.offeringDrawerOpen) bg.src = `assets/zoom-offering-empty.webp${V}`;
        else if (!state.hammerTaken) bg.src = `assets/zoom-offering-drawer-open.webp${V}`;
        else bg.src = `assets/zoom-offering-drawer-empty.webp${V}`;
      };
      updateOffBg();
      bg.alt = "刀狩り奉納籠";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const tLayers = {
        tanto_1: { src: `assets/layers/layer-off-tanto1.webp${V}`, style: "left:18.89%; top:32.19%; width:63.89%; height:10.94%;" },
        tanto_2: { src: `assets/layers/layer-off-tanto2.webp${V}`, style: "left:25.42%; top:42.29%; width:53.19%; height:6.88%;" },
        tanto_3: { src: `assets/layers/layer-off-tanto3.webp${V}`, style: "left:25.42%; top:48.96%; width:54.58%; height:11.15%;" }
      };
      const layerEls = {};
      Object.entries(tLayers).forEach(([id, info]) => {
        const im = document.createElement("img");
        im.className = "layer-img";
        im.src = info.src;
        im.style.cssText = info.style;
        im.alt = "";
        im.draggable = false;
        im.classList.toggle("hidden", !state.offering[id]);
        stageZoomContent.appendChild(im);
        layerEls[id] = im;
      });

      const handleOffer = () => {
        if (state.selectedItem && state.selectedItem.startsWith("tanto_")) {
          const tid = state.selectedItem;
          if (state.offering[tid]) {
            Sound.tap();
            return;
          }
          state.offering[tid] = true;
          removeItem(tid);
          layerEls[tid].classList.remove("hidden");
          Sound.sealClack();
          const count = Object.values(state.offering).filter(Boolean).length;
          if (count >= 3 && !state.offeringDrawerOpen) {
            state.offeringDrawerOpen = true;
            setTimeout(() => Sound.drawerOpen(), 220);
            updateOffBg();
            saveState();
            setMessage("三振りの短刀がすべて収まり、下部の隠し引き出しが静かに開いた！");
          } else {
            saveState();
            setMessage(`${ITEM_DEFS[tid].name} を奉納籠に納めた（${count}/3）。`);
          }
          return;
        }
        Sound.tap();
        const count = Object.values(state.offering).filter(Boolean).length;
        setMessage(count < 3
          ? `刀狩り奉納籠。短刀をあと ${3 - count} 本納められる。`
          : "三振りの短刀が整然と納められている。");
      };

      const standBtn = document.createElement("button");
      standBtn.type = "button";
      standBtn.className = "zoom-hit guide-corner";
      standBtn.style.cssText = "left:25%; top:31%; width:56%; height:29%;";
      standBtn.setAttribute("aria-label", "三連刀架");
      standBtn.dataset.devId = "ZO1";
      standBtn.dataset.devLabel = "三連刀架";
      standBtn.addEventListener("click", handleOffer);
      stageZoomContent.appendChild(standBtn);

      const tagBtn = document.createElement("button");
      tagBtn.type = "button";
      tagBtn.className = "zoom-hit guide-corner";
      tagBtn.style.cssText = "left:15%; top:42%; width:10%; height:19%;";
      tagBtn.setAttribute("aria-label", "検分札");
      tagBtn.dataset.devId = "ZO2";
      tagBtn.dataset.devLabel = "検分札";
      tagBtn.addEventListener("click", () => {
        Sound.tap();
        setMessage("検分札：『偽装刀剣は柄元の白竹目釘を見よ』");
      });
      stageZoomContent.appendChild(tagBtn);

      const drawerBtn = document.createElement("button");
      drawerBtn.type = "button";
      drawerBtn.className = "zoom-hit guide-corner";
      drawerBtn.style.cssText = "left:26%; top:68%; width:54%; height:16%;";
      drawerBtn.setAttribute("aria-label", "隠し引き出し");
      drawerBtn.dataset.devId = "ZO3";
      drawerBtn.dataset.devLabel = "引き出し";
      drawerBtn.addEventListener("click", () => {
        if (!state.offeringDrawerOpen) {
          if (isOfferingComplete()) {
            state.offeringDrawerOpen = true;
            Sound.drawerOpen();
            updateOffBg();
            saveState();
            return;
          }
          Sound.doorLocked();
          setMessage("鍵が掛かっている。三つの刀受けすべてに短刀を納める必要がありそうだ。");
          return;
        }
        if (!state.hammerTaken) {
          state.hammerTaken = true;
          Sound.pickup();
          addItem("hammer");
          updateOffBg();
          setMessage("引き出しの中から重い鍛鉄の鉄槌を手に入れた！");
          return;
        }
        Sound.tap();
        setMessage("引き出しは空だ。");
      });
      stageZoomContent.appendChild(drawerBtn);
      return;
    }

    // --- B3: 銅火鉢と鳥笛やかん ---
    if (kind === "hibachi") {
      warmImages([
        `assets/zoom-hibachi-unlit-kettle.webp${V}`,
        `assets/zoom-hibachi-unlit-empty.webp${V}`,
        `assets/zoom-hibachi-lit-empty.webp${V}`,
        `assets/zoom-hibachi-lit-boiling.webp${V}`,
        `assets/zoom-hibachi-extinguished.webp${V}`
      ]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      const updateHibachiBg = () => {
        if (state.hibachiExtinguished) bg.src = `assets/zoom-hibachi-extinguished.webp${V}`;
        else if (state.hibachiLit && state.kettleOnHibachi === "hot") bg.src = `assets/zoom-hibachi-lit-boiling.webp${V}`;
        else if (state.hibachiLit) bg.src = `assets/zoom-hibachi-lit-empty.webp${V}`;
        else if (state.kettleOnHibachi !== "none") bg.src = `assets/zoom-hibachi-unlit-kettle.webp${V}`;
        else bg.src = `assets/zoom-hibachi-unlit-empty.webp${V}`;
      };
      updateHibachiBg();
      bg.alt = "銅火鉢と鳥笛やかん";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:12%; top:18%; width:76%; height:62%;";
      hit.setAttribute("aria-label", "銅火鉢と鳥笛やかん");
      hit.dataset.devId = "ZH1";
      hit.dataset.devLabel = "銅火鉢";
      hit.addEventListener("click", () => {
        // 鎮火後：プレート確認
        if (state.hibachiExtinguished) {
          Sound.tap();
          setMessage("湿った灰の底から、真鍮プレート【笛を吹く鳥の印：二（2）】が覗いている。");
          return;
        }
        // 初期状態：空やかんが五徳に載っている → タップで回収
        if (!state.hibachiLit && state.kettleOnHibachi === "empty") {
          state.kettleTaken = true;
          state.kettleOnHibachi = "none";
          Sound.metalClink();
          addItem("kettle_empty");
          updateHibachiBg();
          setMessage("注ぎ口に鳥笛の付いた真鍮やかんを手に入れた。");
          return;
        }
        // 沸騰したやかんを回収
        if (state.hibachiLit && state.kettleOnHibachi === "hot") {
          state.kettleOnHibachi = "none";
          Sound.metalClink();
          addItem("kettle_hot");
          updateHibachiBg();
          setMessage("熱湯入りの鳥笛やかんを手に入れた！炭火はまだ赤々と熾きている。");
          return;
        }
        // 未着火に載せた水入りやかんを回収（火打石なし時のロック防止）
        if (!state.hibachiLit && state.kettleOnHibachi === "water" && state.selectedItem !== "flint") {
          state.kettleOnHibachi = "none";
          Sound.metalClink();
          addItem("kettle_water");
          updateHibachiBg();
          renderScenes();
          saveState();
          setMessage("水入りやかんを五徳から下ろした。先に炭火へ火打石で火を点けよう。");
          return;
        }
        // 未着火で火打石を使用
        if (!state.hibachiLit && state.selectedItem === "flint") {
          state.hibachiLit = true;
          Sound.flintIgnite();
          if (state.kettleOnHibachi === "water") {
            state.kettleOnHibachi = "hot";
            setTimeout(() => Sound.birdWhistle(), 280);
            updateHibachiBg();
            renderScenes();
            saveState();
            setMessage("熾火が点り、鳥笛やかんが「ピィーッ！」と沸騰した！タップして熱湯やかんを取ろう。");
          } else {
            updateHibachiBg();
            renderScenes();
            saveState();
            setMessage("火打石で炭に火が点った！赤い熾火が静かに熱を帯びている。");
          }
          return;
        }
        // 未着火に水入りやかんを置く
        if (!state.hibachiLit && state.selectedItem === "kettle_water") {
          removeItem("kettle_water");
          state.kettleOnHibachi = "water";
          Sound.metalClink();
          updateHibachiBg();
          saveState();
          setMessage("水入りやかんを五徳に載せた。あとは炭に火を点けよう。");
          return;
        }
        // 着火済みの火鉢に水入りやかんを使う
        if (state.hibachiLit && state.selectedItem === "kettle_water") {
          if (state.boxOpened) {
            // 『火を鎮めよ』→ 鎮火完了！
            state.hibachiExtinguished = true;
            state.hibachiLit = false;
            replaceItem("kettle_water", "kettle_empty");
            Sound.fireSizzle();
            setTimeout(() => Sound.unlock(), 420);
            updateHibachiBg();
            renderScenes();
            saveState();
            setMessage("ジュワッ！炭火を鎮めると灰底に【笛を吹く鳥：二（2）】が現れ、鉄桟が一本外れた！");
            return;
          }
          if (state.shishiState === "waiting") {
            Sound.error();
            setMessage("今は火を消す時ではない。先に凍りついた仕掛けを動かそう。");
            return;
          }
          // ししおどし解凍前（まだ熱湯が必要）→ 湯沸かし！
          removeItem("kettle_water");
          state.kettleOnHibachi = "hot";
          Sound.metalClink();
          setTimeout(() => Sound.birdWhistle(), 260);
          updateHibachiBg();
          saveState();
          setMessage("湯気が立ち上り、鳥笛が「ピィーッ！」と鳴り響いた！タップして熱湯やかんを取ろう。");
          return;
        }
        // 未着火の火鉢に空やかん
        if (state.selectedItem === "kettle_empty") {
          Sound.error();
          setMessage("やかんは空だ。先に手水鉢で水を汲もう。");
          return;
        }
        // 着火後に火打石
        if (state.hibachiLit && state.selectedItem === "flint") {
          Sound.tap();
          setMessage("炭火はすでに赤く燃えている。");
          return;
        }
        Sound.tap();
        setMessage(state.hibachiLit
          ? "赤々と熾きた炭火。水入りのやかんを載せれば沸かせそうだ。"
          : "冷えた灰と未着火の炭。火打石があれば火を起こせそうだ。");
      });
      stageZoomContent.appendChild(hit);
      return;
    }

    // --- C1: 早朝の掛軸 ---
    if (kind === "scroll") {
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.src = `assets/zoom-scroll.webp${V}`;
      bg.alt = "早朝の掛軸";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);
      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:15%; top:12%; width:70%; height:76%;";
      hit.setAttribute("aria-label", "掛軸の句");
      hit.addEventListener("click", () => {
        Sound.tap();
        setMessage("掛軸：『朝日に近き方より 香り、節、常盤と並べよ』");
      });
      stageZoomContent.appendChild(hit);
      return;
    }

    // --- C2: 豆盆栽3鉢＋引き出し（全6順列の実写差分切替で切り抜き合成感ゼロ） ---
    if (kind === "bonsai") {
      warmImages([
        ...BONSAI_PERMS.map((p) => `assets/zoom-bonsai-${p}.webp${V}`),
        `assets/zoom-bonsai-drawer-open.webp${V}`,
        `assets/zoom-bonsai-drawer-empty.webp${V}`
      ]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.id = "img-bonsai-bg";
      const updateBonsaiBg = () => {
        if (!state.bonsaiDrawerOpen) {
          const permKey = state.bonsaiOrder.join("-");
          const safeKey = BONSAI_PERMS.includes(permKey) ? permKey : "matsu-ume-take";
          bg.src = `assets/zoom-bonsai-${safeKey}.webp${V}`;
        } else if (!state.tanto3Taken) {
          bg.src = `assets/zoom-bonsai-drawer-open.webp${V}`;
        } else {
          bg.src = `assets/zoom-bonsai-drawer-empty.webp${V}`;
        }
      };
      updateBonsaiBg();
      bg.alt = "豆盆栽の飾り棚";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const slotBtns = [];
      for (let i = 0; i < 3; i += 1) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "bonsai-slot-btn guide-corner";
        b.style.cssText = `left:${8 + i * 28}%; top:30%; width:28%; height:41%;`;
        b.setAttribute("aria-label", `盆栽スロット${i + 1}`);
        b.dataset.devId = `ZB${i + 1}`;
        b.dataset.devLabel = `盆栽${i + 1}`;
        b.addEventListener("click", () => {
          if (state.bonsaiDrawerOpen) {
            Sound.tap();
            setMessage("東窓側から『梅（香り）・竹（節）・松（常盤）』の順に美しく並んでいる。");
            return;
          }
          if (pickedBonsaiSlot === null) {
            pickedBonsaiSlot = i;
            Sound.tap();
            b.classList.add("selected-pot");
            setMessage(`${BONSAI_LABELS[state.bonsaiOrder[i]]} を選んだ。入れ替える鉢をタップしよう。`);
          } else if (pickedBonsaiSlot === i) {
            pickedBonsaiSlot = null;
            Sound.tap();
            slotBtns.forEach((sb) => sb.classList.remove("selected-pot"));
          } else {
            const a = pickedBonsaiSlot;
            const tmp = state.bonsaiOrder[a];
            state.bonsaiOrder[a] = state.bonsaiOrder[i];
            state.bonsaiOrder[i] = tmp;
            pickedBonsaiSlot = null;
            slotBtns.forEach((sb) => sb.classList.remove("selected-pot"));
            Sound.bonsaiPut();
            updateBonsaiBg();
            saveState();
            if (isBonsaiSolved()) {
              setMessage("カチリ、と下の引き出しの奥で小さな掛金が外れた気がした。つまみを引いてみよう。");
            } else {
              setMessage("盆栽を入れ替えた。左の東窓から朝日が差している。");
            }
          }
        });
        stageZoomContent.appendChild(b);
        slotBtns.push(b);
      }

      const drawerBtn = document.createElement("button");
      drawerBtn.type = "button";
      drawerBtn.className = "zoom-hit guide-corner";
      drawerBtn.style.cssText = "left:52%; top:75%; width:40%; height:18%;";
      drawerBtn.setAttribute("aria-label", "棚下の引き出し");
      drawerBtn.dataset.devId = "ZBD";
      drawerBtn.dataset.devLabel = "盆栽引き出し";
      drawerBtn.addEventListener("click", () => {
        if (!state.bonsaiDrawerOpen) {
          if (!isBonsaiSolved()) {
            Sound.doorLocked();
            setMessage("つまみが動かない。朝日に近い左端から『香り・節・常盤』の順に並べよう。");
            return;
          }
          state.bonsaiDrawerOpen = true;
          Sound.drawerOpen();
          updateBonsaiBg();
          saveState();
          setMessage("引き出しが開き、錦袋に包まれた短刀が現れた！");
          return;
        }
        if (!state.tanto3Taken) {
          state.tanto3Taken = true;
          Sound.pickup();
          addItem("tanto_3");
          updateBonsaiBg();
          setMessage("藍と金の錦袋に包まれた短刀を手に入れた。");
          return;
        }
        Sound.tap();
        setMessage("引き出しは空だ。");
      });
      stageZoomContent.appendChild(drawerBtn);
      return;
    }

    // --- C3: 手水鉢（無限水源） ---
    if (kind === "tsukubai") {
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.src = `assets/zoom-tsukubai.webp${V}`;
      bg.alt = "石の手水鉢";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:10%; top:24%; width:64%; height:38%;";
      hit.setAttribute("aria-label", "手水鉢の水面");
      hit.addEventListener("click", () => {
        if (state.selectedItem === "kettle_empty") {
          replaceItem("kettle_empty", "kettle_water");
          Sound.pour();
          setMessage("手水鉢の冷たい清水を鳥笛やかんに汲んだ。");
          return;
        }
        if (state.selectedItem === "kettle_water" || state.selectedItem === "kettle_hot") {
          Sound.tap();
          setMessage("やかんにはもうお水（お湯）が入っている。");
          return;
        }
        Sound.tap();
        setMessage("凍りつくほど澄んだ清水が手水鉢に満ちている。");
      });
      stageZoomContent.appendChild(hit);
      return;
    }

    // --- C4: 竹ししおどし ＋ 寄木からくり箱 ---
    if (kind === "shishi") {
      warmImages([
        `assets/zoom-shishi-frozen.webp${V}`,
        `assets/zoom-shishi-fill-1.webp${V}`,
        `assets/zoom-shishi-fill-2.webp${V}`,
        `assets/zoom-shishi-fill-3.webp${V}`,
        `assets/zoom-shishi-struck.webp${V}`,
        `assets/zoom-box-open.webp${V}`
      ]);
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.id = "img-shishi-main";
      bg.alt = "竹のししおどしと寄木からくり箱";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      // 背景タップ（5秒待機中は振動リセット！）
      const shishiBtn = document.createElement("button");
      shishiBtn.type = "button";
      shishiBtn.className = "zoom-hit";
      shishiBtn.style.cssText = "left:4%; top:12%; width:88%; height:48%;";
      shishiBtn.setAttribute("aria-label", "竹のししおどし");
      shishiBtn.dataset.devId = "ZSH";
      shishiBtn.dataset.devLabel = "ししおどし";
      shishiBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.shishiState === "waiting") {
          interruptShishiWait("tap");
          return;
        }
        if (state.shishiState === "struck") {
          Sound.tap();
          setMessage("竹筒が打石を打ち、連動した寄木からくり箱の蓋が開いている。");
          return;
        }
        // frozen
        if (state.selectedItem === "flint") {
          Sound.error();
          setMessage("直火を近づけると青竹まで焦げてしまう。湯で溶かそう。");
          return;
        }
        if (state.selectedItem === "kettle_water") {
          Sound.error();
          setMessage("冷たい水では氷は溶かせない。火鉢で沸かした熱湯を掛けよう。");
          return;
        }
        if (state.selectedItem === "kettle_hot") {
          replaceItem("kettle_hot", "kettle_empty");
          state.shishiState = "waiting";
          Sound.pour();
          startShishiWaitCycle();
          saveState();
          setMessage("熱湯で氷が溶け、筧から竹筒へ水が注がれ始めた……動かず静かに待とう。");
          return;
        }
        Sound.tap();
        setMessage("放射冷却の薄氷で筧と支点が凍りついている。");
      });
      stageZoomContent.appendChild(shishiBtn);

      const boxBtn = document.createElement("button");
      boxBtn.type = "button";
      boxBtn.id = "btn-shishi-box";
      boxBtn.className = "zoom-hit";
      boxBtn.style.cssText = "left:42%; top:60%; width:46%; height:32%;";
      boxBtn.setAttribute("aria-label", state.boxOpened ? "開いた寄木からくり箱の中を見る" : "閉じた寄木からくり箱");
      boxBtn.dataset.devId = "ZBX";
      boxBtn.dataset.devLabel = "からくり箱";
      boxBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.shishiState === "waiting") {
          interruptShishiWait("tap");
          return;
        }
        if (state.boxOpened) {
          Sound.tap();
          openZoom("boxOpen");
          return;
        }
        Sound.doorLocked();
        setMessage("鍵穴も取っ手もない寄木からくり箱。紐がししおどしの後ろ端につながっている。");
      });
      stageZoomContent.appendChild(boxBtn);

      updateShishiZoomVisual();
      // 別室から戻った直後など未実行のwaitingなら再開
      if (state.shishiState === "waiting" && shishiTimers.length === 0) {
        startShishiWaitCycle();
      }
      return;
    }

    // --- C5: 寄木からくり箱 開放マクロ ---
    if (kind === "boxOpen") {
      const bg = document.createElement("img");
      bg.className = "zoom-photo-img";
      bg.src = `assets/zoom-box-open.webp${V}`;
      bg.alt = "開いた寄木からくり箱";
      bg.draggable = false;
      stageZoomContent.appendChild(bg);

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:15%; top:24%; width:70%; height:62%;";
      hit.setAttribute("aria-label", "教え札と鳥の印");
      hit.addEventListener("click", () => {
        Sound.tap();
        setMessage("『武具を収め、火を鎮めよ』— そして【枝で憩う鳥の印：九（9）】");
      });
      stageZoomContent.appendChild(hit);
    }
  }

  function turnDial(col, delta, digitImgs) {
    state.dialDigits[col] = (state.dialDigits[col] + delta + 10) % 10;
    const d = state.dialDigits[col];
    const img = digitImgs[col];
    img.src = `assets/parts/part-digit-${d}.webp${V}`;
    img.alt = String(d);
    Sound.dial();
    saveState();

    if (
      state.dialDigits[0] === TARGET_CODE[0] &&
      state.dialDigits[1] === TARGET_CODE[1] &&
      state.dialDigits[2] === TARGET_CODE[2]
    ) {
      setTimeout(triggerClear, 280);
    }
  }

  // ========== 部屋移動 ==========
  function moveRoom(dir) {
    if (activeZoom) {
      closeZoom({ silent: true });
    }
    if (state.shishiState === "waiting") {
      interruptShishiWait("room");
    }
    const curRing = ROOM_RING.indexOf(state.room);
    const nextRing = (curRing + dir + ROOM_RING.length) % ROOM_RING.length;
    state.room = ROOM_RING[nextRing];
    Sound.move();
    renderScenes();
    if (state.room === 2 && state.shishiState === "waiting") {
      startShishiWaitCycle();
      setMessage("濡れ縁の竹ししおどしが動き始めた……触れず静かに待とう。");
    }
    saveState();
  }

  // ステージ上の余白タップでも無操作5秒待機をリセット
  stageFrame.addEventListener("click", (e) => {
    if (state.shishiState !== "waiting") return;
    if (e.target.closest("#btn-dev") || e.target.closest(".dev-panel")) return;
    if (activeZoom === "shishi" || state.room === 2) {
      interruptShishiWait("tap");
    }
  });

  // ========== モーダル（詳細 / ヒント / メニュー） ==========
  function openModal(title, bodyEl) {
    modalTitle.textContent = title;
    modalBody.innerHTML = "";
    modalBody.appendChild(bodyEl);
    modalBackdrop.classList.remove("hidden");
    if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
      window.__GAME_DEV__.onContextChange();
    }
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
    modalBody.innerHTML = "";
    if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
      window.__GAME_DEV__.onContextChange();
    }
  }

  function openInspectModal(itemId) {
    const def = ITEM_DEFS[itemId];
    if (!def) return;
    const wrap = document.createElement("div");
    const art = document.createElement("div");
    art.className = "inspect-art";
    const img = document.createElement("img");
    img.src = def.img;
    img.alt = def.name;
    art.appendChild(img);
    wrap.appendChild(art);

    const p = document.createElement("p");
    p.textContent = def.desc;
    wrap.appendChild(p);
    openModal(def.name, wrap);
  }

  function getHints() {
    return [
      {
        title: "1. 三振りの短刀を集める",
        body: "床の間の台座（1本目）、水屋の古農具掛けの竹熊手（検分札『白竹目釘』が目印／2本目）、濡れ縁の豆盆栽棚（左の朝日に近い方から『香り＝梅 → 節＝竹 → 常盤＝松』／3本目）を探そう。"
      },
      {
        title: "2. 鉄槌・火打石・鳥笛やかん",
        body: "短刀3本を奉納籠へ納めると鉄槌が手に入る。床の間の素焼きホトトギス像を砕いて火打石を取り、水屋の銅火鉢に着火＋手水鉢で汲んだ水入りやかんを載せて沸騰させよう。"
      },
      {
        title: "3. 凍った竹ししおどし",
        body: "直火は青竹を焦がすのでNG。熱湯入りやかんを掛けて解凍したら、画面をタップせず盤面も移らずに5秒間じっと待とう。満水になって鳴ると寄木からくり箱が開き【九】と教えが現れる。"
      },
      {
        title: "4. 二重鉄桟と最後の3桁",
        body: "教え『武具を収め、火を鎮めよ』に従い、鉄槌を空の武具台座へ戻し（【七】・左鉄桟解除）、再び汲んだ水入りやかんを燃えている火鉢へ掛けて鎮火する（【二】・右鉄桟解除）。扉銘板の餅つき順（一＝信長＝砕けた鳥7 → 二＝秀吉＝笛吹く鳥2 → 三＝家康＝憩う鳥9）で左から『729』を合わせる。"
      }
    ];
  }

  function openHintModal() {
    const hints = getHints();
    const wrap = document.createElement("div");
    wrap.className = "hint-list";
    if (!state.unlockedHints.length) {
      state.unlockedHints.push(0);
      state.hintsUsed += 1;
      saveState();
    }
    hints.forEach((h, i) => {
      if (state.unlockedHints.includes(i)) {
        const card = document.createElement("div");
        card.className = "hint-item";
        const st = document.createElement("strong");
        st.textContent = h.title;
        const txt = document.createElement("span");
        txt.textContent = h.body;
        card.appendChild(st);
        card.appendChild(txt);
        wrap.appendChild(card);
      }
    });
    if (state.unlockedHints.length < hints.length) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "minimal-btn primary";
      btn.textContent = `次のヒントを見る（${state.unlockedHints.length}/${hints.length}）`;
      btn.addEventListener("click", () => {
        Sound.tap();
        const nextIdx = state.unlockedHints.length;
        state.unlockedHints.push(nextIdx);
        state.hintsUsed += 1;
        saveState();
        openHintModal();
      });
      wrap.appendChild(btn);
    }
    openModal("ヒント", wrap);
  }

  function openMenuModal() {
    const wrap = document.createElement("div");
    const p = document.createElement("p");
    p.textContent = "プレイ状況は自動で保存されます。最初からやり直す場合は下のボタンを押してください。";
    wrap.appendChild(p);
    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const toTitle = document.createElement("button");
    toTitle.type = "button";
    toTitle.className = "minimal-btn";
    toTitle.textContent = "タイトルへ戻る";
    toTitle.addEventListener("click", () => {
      Sound.tap();
      closeModal();
      closeZoom({ silent: true });
      stopTimer();
      saveStateNow();
      btnContinue.classList.remove("hidden");
      titleScreen.classList.add("active");
    });

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "minimal-btn danger";
    resetBtn.textContent = "最初からやり直す";
    resetBtn.addEventListener("click", () => {
      Sound.tap();
      closeModal();
      resetGame();
    });

    actions.appendChild(toTitle);
    actions.appendChild(resetBtn);
    wrap.appendChild(actions);
    openModal("メニュー", wrap);
  }

  // ========== タイマー・クリア・リセット ==========
  function startTimer() {
    stopTimer();
    timerEl.textContent = formatTime(state.elapsedSec);
    timerInterval = setInterval(() => {
      if (state.cleared) return;
      state.elapsedSec += 1;
      timerEl.textContent = formatTime(state.elapsedSec);
      if (state.elapsedSec % 10 === 0) saveState();
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function triggerClear() {
    if (state.cleared) return;
    clearShishiTimers();
    state.cleared = true;
    stopTimer();
    saveStateNow();
    Sound.unlock();
    setTimeout(() => Sound.clear(), 280);
    syncAmbient();

    document.getElementById("clear-time").textContent = formatTime(state.elapsedSec);
    document.getElementById("clear-hints").textContent = String(state.hintsUsed);
    clearScreen.classList.add("active");
    if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
      window.__GAME_DEV__.onContextChange();
    }
  }

  function resetGame() {
    clearShishiTimers();
    state = createInitialState();
    activeZoom = null;
    pickedBonsaiSlot = null;
    shishiPhase = 0;
    stageZoom.classList.add("hidden");
    stageZoomContent.innerHTML = "";
    stageNav.classList.remove("is-zoom");
    clearScreen.classList.remove("active");
    titleScreen.classList.remove("active");
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    renderScenes();
    renderInventory();
    setMessage("午前6時35分のからくり茶室。二重の鉄桟がからくり桟戸を塞いでいる。");
    startTimer();
  }

  // ========== イベント配線 ==========
  document.querySelectorAll(".hotspot").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const action = btn.dataset.action;
      if (state.shishiState === "waiting" && action !== "shishi") {
        interruptShishiWait("tap");
        return;
      }
      Sound.tap();
      openZoom(action);
    });
  });

  navLeft.addEventListener("click", () => moveRoom(-1));
  navRight.addEventListener("click", () => moveRoom(1));
  stageZoomCloseBar.addEventListener("click", () => closeZoom());
  modalClose.addEventListener("click", () => { Sound.tap(); closeModal(); });
  modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) { Sound.tap(); closeModal(); } });

  btnHint.addEventListener("click", () => {
    if (state.shishiState === "waiting") interruptShishiWait("ui");
    Sound.tap();
    openHintModal();
  });
  btnMenu.addEventListener("click", () => {
    if (state.shishiState === "waiting") interruptShishiWait("ui");
    Sound.tap();
    openMenuModal();
  });

  const onMuteToggle = () => {
    Sound.toggleMute();
    syncMuteButtons();
  };
  btnTitleMute.addEventListener("click", onMuteToggle);
  btnMute.addEventListener("click", onMuteToggle);

  btnStart.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    resetGame();
    startTier2Preload();
  });

  btnContinue.addEventListener("click", () => {
    const saved = loadSavedState();
    Sound.startExperience();
    Sound.tap();
    if (saved && !saved.cleared) {
      state = saved;
    } else {
      state = createInitialState();
    }
    titleScreen.classList.remove("active");
    clearScreen.classList.remove("active");
    closeZoom({ silent: true });
    renderScenes();
    renderInventory();
    if (state.shishiState === "waiting") {
      if (state.room === 2) startShishiWaitCycle();
      setMessage("濡れ縁の竹ししおどしが動いている。触れず静かに待とう。");
    } else {
      setMessage("つづきから再開しました。");
    }
    startTimer();
    startTier2Preload();
  });

  btnReplay.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    resetGame();
    startTier2Preload();
  });

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `AM 6:35 のからくり茶室 を脱出しました！\nTIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/0635/";
    }
  });

  // ========== 開発モード連携 ==========
  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    getRoomInfo() {
      return {
        index: state.room,
        name: activeZoom ? `${ROOM_NAMES[state.room]} / ${activeZoom}` : ROOM_NAMES[state.room],
        sceneId: SCENE_IDS[state.room]
      };
    },
    buildQuickActions(container) {
      if (!container) return;
      const add = (label, fn) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = label;
        b.addEventListener("click", fn);
        container.appendChild(b);
      };
      add("全アイテム", () => {
        ["tanto_1", "tanto_2", "tanto_3", "hammer", "flint", "kettle_hot"].forEach(addItem);
      });
      add("二重封印解除", () => {
        state.tanto1Taken = true;
        state.statueBroken = true;
        state.flintTaken = true;
        state.pedestalSealed = true;
        state.boxOpened = true;
        state.shishiState = "struck";
        state.hibachiExtinguished = true;
        state.hibachiLit = false;
        renderScenes();
        saveState();
        if (activeZoom) renderZoom(activeZoom);
      });
      add("クリア画面", triggerClear);
      add("リセット", resetGame);
    },
    onContextChange: null
  };

  // ========== 初期化 ==========
  syncMuteButtons();
  const savedOnLoad = loadSavedState();
  if (savedOnLoad && !savedOnLoad.cleared) {
    btnContinue.classList.remove("hidden");
  }
  renderScenes();
  renderInventory();
  // Tier1 起動直後の先行ウォーム
  warmImages([
    `assets/scene-mizuya.webp${V}`,
    `assets/scene-engawa.webp${V}`
  ]);
})();
