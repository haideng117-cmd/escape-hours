(() => {
  const V = "?v=7";
  const STORAGE_KEY = "eh_1520_save_v2";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/1520/";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  const ROOM_NAMES = ["ドーム中央・赤道儀", "観測机・保管ラック", "主扉・観測記録"];
  const SCENE_IDS = ["scene-dome", "scene-desk", "scene-door"];

  // 赤道儀 1,440通り（RA 24h × 3m = 72, DEC 20段階）
  const RA_HOURS = Array.from({ length: 24 }, (_, h) => `${h}h`);
  const RA_MINS = ["00m", "20m", "40m"];
  const DEC_VALUES = Array.from({ length: 20 }, (_, i) => {
    const v = -20 + i * 5;
    return v === 0 ? "0°" : (v > 0 ? `+${v}°` : `${v}°`);
  });

  // 正解座標（10/22 = 秋分+1ヶ月(+2h), 時計15:20 = 正午+3h20m -> LST = 17h 20m, 北緯φ = +35°）
  const TARGET_RA_H = 17;     // 17h
  const TARGET_RA_M_IDX = 1;  // 20m
  const TARGET_DEC_IDX = 11;  // +35°

  // ウォルフ黒点相対数（3群: A=6, B=5, C=3 計14個 -> R = 10*3 + 14 = 044）
  const TARGET_RACK = [0, 4, 4];

  // ウェイト軸スロット座標（新 3:4 zoom-weight-shaft.webp 実測値と厳密一致）
  const WEIGHT_SLOT_XS = [null, 32.0, 39.8, 47.6, 57.0, 66.8, 78.0];
  const WEIGHT_SLOT_Y = 52.8;
  const WEIGHT_SLOT_HIT_WS = [null, 7.6, 7.8, 8.0, 9.6, 9.8, 13.0];

  const ZOOM_LABELS = {
    eyepiece: "望遠鏡の接眼部",
    weights: "バランスウェイト軸",
    equatorial: "赤道儀・目盛環",
    glass: "ガラス天板・運用規定",
    rack: "ウェイト保管ラック",
    sunspotBoard: "太陽黒点スケッチ",
    lever: "スリット開閉レバー盤"
  };

  const ITEM_DEFS = {
    polarizer: {
      id: "polarizer",
      name: "偏光フィルター",
      inspectable: true,
      desc: "円形の光学偏光（CPL）フィルター。ガラス天板にかざして 90° まで回すと、視界の反射グレアを完全に消せる。",
      img: `assets/item-polarizer.webp${V}`
    },
    eyepiece: {
      id: "eyepiece",
      name: "観測アイピース",
      inspectable: true,
      desc: "重量 1.0kg の太陽観測用アイピース。内部に第2の偏光素子が組み込まれている。外すと鏡筒側が軽くなる。",
      img: `assets/item-eyepiece.webp${V}`
    },
    weight_1kg: {
      id: "weight_1kg",
      name: "補助ウェイト",
      inspectable: true,
      desc: "鋳鉄製の 1.0kg バランスウェイト。赤道儀のウェイト軸（溝6の細軸にも対応）へ装着できる。",
      img: `assets/item-weight-1kg.webp${V}`
    },
    safety_pin: {
      id: "safety_pin",
      name: "安全ピン",
      inspectable: true,
      desc: "天頂パーク完了時に赤道儀から排出された赤いT字インターロックピン。スリットレバー盤の穴に差し込める。",
      img: `assets/item-safety-pin.webp${V}`
    }
  };

  // 段階プリロード（URL を HTML と完全統一して二重取得 0）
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
    `assets/scene-dome-parked-open.webp${V}`,
    `assets/scene-dome-closed.webp${V}`,
    `assets/scene-desk-dark.webp${V}`,
    `assets/scene-door-unlocked.webp${V}`,
    `assets/parts/part-door-lamp-bal-green.webp${V}`,
    `assets/parts/part-door-lamp-park-green.webp${V}`,
    `assets/zoom-glass-glare.webp${V}`,
    `assets/zoom-glass-pol-0.webp${V}`,
    `assets/zoom-glass-pol-45.webp${V}`,
    `assets/zoom-glass-pol-90.webp${V}`,
    `assets/zoom-glass-cross.webp${V}`,
    `assets/zoom-sunspot-board.webp${V}`,
    `assets/zoom-rack-locked.webp${V}`,
    `assets/zoom-rack-empty.webp${V}`,
    `assets/layers/layer-rack-weight1kg.webp${V}`,
    `assets/zoom-eyepiece-off.webp${V}`,
    `assets/layers/layer-eyepiece-tube.webp${V}`,
    `assets/zoom-weight-shaft.webp${V}`,
    `assets/parts/part-weight-lamp-ok.webp${V}`,
    `assets/parts/part-weight-2kg.webp${V}`,
    `assets/parts/part-weight-1kg.webp${V}`,
    `assets/zoom-equatorial-base.webp${V}`,
    `assets/zoom-equatorial-parked.webp${V}`,
    `assets/layers/layer-eq-safety-pin.webp${V}`,
    `assets/parts/part-dial-ra-h.webp${V}`,
    `assets/parts/part-dial-ra-m.webp${V}`,
    `assets/parts/part-dial-dec.webp${V}`,
    `assets/zoom-lever-locked.webp${V}`,
    `assets/zoom-lever-pinned-open.webp${V}`,
    `assets/zoom-lever-closed.webp${V}`,
    `assets/item-polarizer.webp${V}`,
    `assets/item-eyepiece.webp${V}`,
    `assets/item-weight-1kg.webp${V}`,
    `assets/item-safety-pin.webp${V}`,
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
        if (left <= 0 && queue.length) setTimeout(pump, 60);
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
      polarizerTaken: false,
      polarizerPlaced: false,
      polarizerAngle: 0, // 0 | 45 | 90
      crossNicolUnlocked: false,
      crossNicolViewing: false,
      rackDigits: [0, 0, 0],
      rackUnlocked: false,
      weight1Taken: false,
      eyepieceRemoved: false,
      w2Slot: 2,
      w1Slot: 0,
      selectedWeight: 2,
      balanceOk: false,
      raHIndex: 0,
      raMIndex: 0,
      decIndex: 0,
      raHTurnSteps: 0,
      raMTurnSteps: 0,
      decTurnSteps: 0,
      parked: false,
      pinTaken: false,
      pinInserted: false,
      slitClosed: false,
      elapsedSec: 0,
      hintsUsed: 0,
      unlockedHints: [],
      cleared: false
    };
  }

  let state = createInitialState();
  let timerInterval = null;
  let activeZoom = null;
  let autoReturnTimer = null;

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
  const imgSceneDome = document.getElementById("img-scene-dome");
  const imgSceneDesk = document.getElementById("img-scene-desk");
  const imgSceneDoor = document.getElementById("img-scene-door");
  const layerDomePolarizer = document.getElementById("layer-dome-polarizer");
  const doorLampBal = document.getElementById("door-lamp-bal");
  const doorLampPark = document.getElementById("door-lamp-park");
  const doorLampFlash = document.getElementById("door-lamp-flash");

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
    if (!Array.isArray(m.rackDigits) || m.rackDigits.length !== 3) m.rackDigits = [0, 0, 0];
    m.rackDigits = m.rackDigits.map((d) => ((Number(d) || 0) % 10 + 10) % 10);
    if (!Array.isArray(m.unlockedHints)) m.unlockedHints = [];
    m.room = Math.max(0, Math.min(ROOM_NAMES.length - 1, Number(m.room) || 0));
    m.raHIndex = ((Number(m.raHIndex) || 0) % 24 + 24) % 24;
    m.raMIndex = ((Number(m.raMIndex) || 0) % 3 + 3) % 3;
    m.decIndex = ((Number(m.decIndex) || 0) % 20 + 20) % 20;
    if (![1, 2, 3].includes(Number(m.w2Slot))) m.w2Slot = 2;
    if (![0, 1, 2, 3, 6].includes(Number(m.w1Slot))) m.w1Slot = 0;
    if (m.w1Slot === m.w2Slot) m.w1Slot = 0;
    m.balanceOk = Boolean(m.eyepieceRemoved && m.w2Slot === 3 && m.w1Slot === 6);
    if (m.parked && !m.balanceOk) { m.balanceOk = true; m.eyepieceRemoved = true; m.w2Slot = 3; m.w1Slot = 6; }
    if (m.polarizerTaken && !m.polarizerPlaced && !m.inventory.includes("polarizer")) {
      m.inventory.push("polarizer");
    }
    if (m.eyepieceRemoved && !m.inventory.includes("eyepiece")) {
      m.inventory.push("eyepiece");
    }
    if (m.weight1Taken && m.w1Slot === 0 && !m.inventory.includes("weight_1kg")) {
      m.inventory.push("weight_1kg");
    }
    if (m.pinTaken && !m.pinInserted && !m.inventory.includes("safety_pin")) {
      m.inventory.push("safety_pin");
    }
    return m;
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return sanitizeState(JSON.parse(raw));
    } catch (_) {
      return null;
    }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function setMessage(text) {
    messageEl.textContent = text;
  }

  function triggerShake(el) {
    if (!el) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth;
    el.classList.add("is-shaking");
  }

  function triggerLampFlash(el) {
    if (!el) return;
    el.classList.remove("hidden", "flashing");
    void el.offsetWidth;
    el.classList.add("flashing");
    setTimeout(() => {
      el.classList.remove("flashing");
      el.classList.add("hidden");
    }, 780);
  }

  function showScreen(target) {
    [titleScreen, gameScreen, clearScreen].forEach((el) => el.classList.remove("active"));
    target.classList.add("active");
    notifyDevContext();
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (state.cleared || document.hidden) return;
      state.elapsedSec += 1;
      timerEl.textContent = formatTime(state.elapsedSec);
      if (state.elapsedSec % 10 === 0) saveState();
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function refreshContinueBtn() {
    const saved = loadSavedState();
    const show = Boolean(saved && !saved.cleared && (saved.elapsedSec > 0 || saved.polarizerTaken || saved.eyepieceRemoved || saved.rackUnlocked || saved.parked));
    btnContinue.classList.toggle("hidden", !show);
  }

  function setImgSrc(el, src) {
    if (!el) return;
    if (el.getAttribute("src") !== src) el.setAttribute("src", src);
  }

  function syncWideScenes() {
    const domeSrc = state.slitClosed
      ? `assets/scene-dome-closed.webp${V}`
      : state.parked
      ? `assets/scene-dome-parked-open.webp${V}`
      : `assets/scene-dome-open.webp${V}`;
    setImgSrc(imgSceneDome, domeSrc);
    if (layerDomePolarizer) {
      layerDomePolarizer.classList.toggle("hidden", state.polarizerTaken || state.parked || state.slitClosed);
    }

    const deskSrc = state.slitClosed ? `assets/scene-desk-dark.webp${V}` : `assets/scene-desk.webp${V}`;
    setImgSrc(imgSceneDesk, deskSrc);

    const doorSrc = state.slitClosed ? `assets/scene-door-unlocked.webp${V}` : `assets/scene-door.webp${V}`;
    setImgSrc(imgSceneDoor, doorSrc);
    if (doorLampBal) doorLampBal.classList.toggle("hidden", !state.balanceOk || state.slitClosed);
    if (doorLampPark) doorLampPark.classList.toggle("hidden", !state.parked || state.slitClosed);
  }

  function updateRoomView() {
    SCENE_IDS.forEach((id, idx) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("active", idx === state.room);
    });
    roomDots.querySelectorAll(".dot").forEach((d, idx) => {
      d.classList.toggle("active", idx === state.room);
    });
    if (roomIndexEl) roomIndexEl.textContent = `0${state.room + 1}`;
    roomLabelEl.textContent = activeZoom
      ? (ZOOM_LABELS[activeZoom] || ROOM_NAMES[state.room])
      : ROOM_NAMES[state.room];
    stageNav.classList.toggle("is-zoomed", Boolean(activeZoom));
    syncWideScenes();
    Sound.updateEnvironment({ room: state.room, slitClosed: state.slitClosed, cleared: state.cleared });
    notifyDevContext();
  }

  // インベントリ操作
  function addItem(id) {
    if (!ITEM_DEFS[id]) return;
    if (!state.inventory.includes(id)) state.inventory.push(id);
    state.selectedItem = id;
    renderInventory();
    saveState();
  }

  function removeItem(id) {
    state.inventory = state.inventory.filter((x) => x !== id);
    if (state.selectedItem === id) state.selectedItem = null;
    renderInventory();
    saveState();
  }

  function renderInventory() {
    invSlotsEl.innerHTML = "";
    const count = Math.max(5, state.inventory.length);
    for (let i = 0; i < count; i += 1) {
      const itemId = state.inventory[i];
      const def = itemId && ITEM_DEFS[itemId];
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "inv-slot" + (def ? "" : " empty") + (def && state.selectedItem === itemId ? " selected" : "");
      if (def) {
        slot.innerHTML = `<img src="${def.img}" alt="${def.name}" draggable="false" /><span class="inv-slot-label">${def.name}</span>`;
        slot.addEventListener("click", () => {
          Sound.tap();
          if (state.selectedItem === itemId) {
            if (def.inspectable) inspectItem(itemId);
          } else {
            state.selectedItem = itemId;
            renderInventory();
            setMessage(`「${def.name}」を選択中。もう一度タップすると詳しく見られる。`);
          }
        });
      } else {
        slot.disabled = true;
      }
      invSlotsEl.appendChild(slot);
    }
  }

  function inspectItem(itemId) {
    const def = ITEM_DEFS[itemId];
    if (!def) return;
    openModal(
      def.name,
      `<div class="inspect-art"><img src="${def.img}" alt="${def.name}" /></div><p style="margin:0;">${def.desc}</p>`
    );
  }

  // モーダル
  function openModal(title, htmlContent) {
    clearAutoReturn();
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modalBackdrop.classList.remove("hidden");
    notifyDevContext();
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
    notifyDevContext();
  }

  modalClose.addEventListener("click", () => { Sound.tap(); closeModal(); });
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) { Sound.tap(); closeModal(); }
  });

  // ========== ステージ内拡大ビュー ==========
  function clearAutoReturn() {
    if (autoReturnTimer) {
      clearTimeout(autoReturnTimer);
      autoReturnTimer = null;
    }
  }

  function forceCloseZoom() {
    clearAutoReturn();
    activeZoom = null;
    stageZoom.classList.add("hidden");
    stageZoomContent.innerHTML = "";
    updateRoomView();
  }

  function openZoom(zoomId) {
    clearAutoReturn();
    activeZoom = zoomId;
    stageZoom.classList.remove("hidden");
    renderZoom(zoomId);
    updateRoomView();
  }

  stageZoomCloseBar.addEventListener("click", () => { Sound.tap(); forceCloseZoom(); });
  stageZoom.addEventListener("click", (e) => {
    if (e.target === stageZoom) { Sound.tap(); forceCloseZoom(); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!modalBackdrop.classList.contains("hidden")) { Sound.tap(); closeModal(); return; }
    if (activeZoom) { Sound.tap(); forceCloseZoom(); }
  });

  function getGlassZoomSrc() {
    if (!state.polarizerPlaced) return `assets/zoom-glass-glare.webp${V}`;
    if (state.crossNicolUnlocked && state.crossNicolViewing) return `assets/zoom-glass-cross.webp${V}`;
    if (state.polarizerAngle >= 90) return `assets/zoom-glass-pol-90.webp${V}`;
    if (state.polarizerAngle >= 45) return `assets/zoom-glass-pol-45.webp${V}`;
    return `assets/zoom-glass-pol-0.webp${V}`;
  }

  function computeTorqueText() {
    const scopeW = state.eyepieceRemoved ? 6 : 7;
    const scopeT = scopeW * 2;
    const w2T = 2 * state.w2Slot;
    const w1T = state.w1Slot > 0 ? 1 * state.w1Slot : 0;
    const curT = w2T + w1T;
    return `鏡筒側 ${scopeW}.0kg×2 = ${scopeT} ／ ウェイト側 ${curT}${state.balanceOk ? "（平衡OK！）" : ""}`;
  }

  function checkAndApplyBalance(lampImgEl) {
    const ok = Boolean(state.eyepieceRemoved && state.w2Slot === 3 && state.w1Slot === 6);
    if (ok && !state.balanceOk) {
      state.balanceOk = true;
      if (lampImgEl) lampImgEl.classList.remove("hidden");
      syncWideScenes();
      Sound.unlock();
      saveState();
      setMessage("左右モーメントが 12 = 12 で完全平衡！BALANCE 灯が緑に転じ、赤道儀のクランプが解除された。");
      return true;
    }
    state.balanceOk = ok;
    if (lampImgEl) lampImgEl.classList.toggle("hidden", !ok);
    syncWideScenes();
    return ok;
  }

  function renderZoom(zoomId) {
    stageZoomContent.innerHTML = "";

    // 1) ガラス天板・運用規定 & 直交偏光（クロスニコル）
    if (zoomId === "glass") {
      warmImages([
        `assets/zoom-glass-glare.webp${V}`,
        `assets/zoom-glass-pol-0.webp${V}`,
        `assets/zoom-glass-pol-45.webp${V}`,
        `assets/zoom-glass-pol-90.webp${V}`,
        `assets/zoom-glass-cross.webp${V}`
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `
        <img id="img-zoom-glass" class="zoom-photo-img" src="${getGlassZoomSrc()}" alt="ガラス天板の下の運用規定" draggable="false" />
        <button class="zoom-hit" data-part="glass" style="left:8%; top:6%; width:84%; height:88%;" aria-label="ガラス天板を調べる"></button>
      `;
      const imgEl = box.querySelector("#img-zoom-glass");

      box.querySelector('[data-part="glass"]').addEventListener("click", () => {
        if (!state.polarizerPlaced) {
          if (state.selectedItem === "polarizer") {
            Sound.metalClink();
            state.polarizerPlaced = true;
            state.polarizerAngle = 0;
            removeItem("polarizer");
            imgEl.src = getGlassZoomSrc();
            setMessage("偏光フィルターをガラス天板にかざした。タップして回そう（0°）。");
          } else if (state.inventory.includes("polarizer")) {
            Sound.tap();
            setMessage("持ち物の「偏光フィルター」を選択してからガラス天板をタップしよう。");
          } else {
            Sound.tap();
            setMessage("午後の強い反射光でガラス下の規定が白飛びして読めない。");
          }
          return;
        }
        if (state.polarizerAngle === 0) {
          Sound.dial();
          state.polarizerAngle = 45;
          imgEl.src = getGlassZoomSrc();
          saveState();
          setMessage("45° に回した。反射が弱まり、規定と透明アクリル板が見えてきた。");
          return;
        }
        if (state.polarizerAngle === 45) {
          Sound.dial();
          setTimeout(() => Sound.unlock(), 90);
          state.polarizerAngle = 90;
          imgEl.src = getGlassZoomSrc();
          saveState();
          setMessage("90° で反射消光！レンズ越しに R = 10g + f や LST 換算則が読める。下のアクリル板は無地だが、偏光入りの機材を重ねて覗けば…？");
          return;
        }
        if (!state.crossNicolUnlocked) {
          if (state.selectedItem === "eyepiece") {
            Sound.metalClink();
            setTimeout(() => Sound.unlock(), 110);
            state.crossNicolUnlocked = true;
            state.crossNicolViewing = true;
            imgEl.src = getGlassZoomSrc();
            saveState();
            setMessage("直交偏光（クロスニコル）発生！アクリル板に虹色の応力縞が浮かび上がり、当台の北緯「+35°」が読めた！（タップで規定表示と切替）");
          } else if (state.inventory.includes("eyepiece")) {
            Sound.tap();
            setMessage("持ち物の「観測アイピース」を選択してからガラス天板をタップしよう。");
          } else {
            Sound.tap();
            setMessage("偏光フィルター 90° 固定。下の透明アクリル板を見るには、もう1枚の偏光素子が必要そうだ。");
          }
          return;
        }
        Sound.tap();
        state.crossNicolViewing = !state.crossNicolViewing;
        imgEl.src = getGlassZoomSrc();
        saveState();
        setMessage(
          state.crossNicolViewing
            ? "直交偏光ビュー：虹色の光弾性縞に北緯「+35°」が浮かび上がっている。"
            : "偏光 90° ビュー：R = 10g + f、秋分(9/22) 12:00 = LST 12h00m（+1時間ごとに+1h、+1ヶ月ごとに+2h）。"
        );
      });

      stageZoomContent.appendChild(box);
      return;
    }

    // 2) 黒点スケッチボード（観測記録）
    if (zoomId === "sunspotBoard") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `<img class="zoom-photo-img" src="assets/zoom-sunspot-board.webp${V}" alt="太陽黒点スケッチ" draggable="false" />`;
      stageZoomContent.appendChild(box);
      return;
    }

    // 3) ウェイト保管ラック（3桁ダイヤル錠 -> 044 -> weight_1kg 透過レイヤー制御）
    if (zoomId === "rack") {
      warmImages([
        `assets/zoom-rack-locked.webp${V}`,
        `assets/zoom-rack-empty.webp${V}`,
        `assets/layers/layer-rack-weight1kg.webp${V}`,
        ...Array.from({ length: 10 }, (_, d) => `assets/parts/part-digit-${d}.webp${V}`)
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";

      if (state.rackUnlocked) {
        box.innerHTML = `
          <img class="zoom-photo-img" src="assets/zoom-rack-empty.webp${V}" alt="ウェイト保管ラック内部" draggable="false" />
          <img id="layer-rack-weight1kg" class="layer-img ${state.weight1Taken ? "hidden" : ""}" src="assets/layers/layer-rack-weight1kg.webp${V}" alt=""
            style="left:30.14%; top:23.33%; width:40.42%; height:20.62%;" draggable="false" aria-hidden="true" />
          <button class="zoom-hit" data-part="weight" style="left:26%; top:22%; width:48%; height:22%;" aria-label="補助ウェイトを調べる"></button>
        `;
        const layerEl = box.querySelector("#layer-rack-weight1kg");
        box.querySelector('[data-part="weight"]').addEventListener("click", () => {
          if (state.weight1Taken) {
            Sound.tap();
            setMessage("空になったフェルト棚。1.0kg 補助ウェイトの丸い跡が残っている。");
            return;
          }
          Sound.pickup();
          state.weight1Taken = true;
          addItem("weight_1kg");
          layerEl.classList.add("hidden");
          setMessage("「補助ウェイト（1.0kg）」を手に入れた！ドームのウェイト軸へ装着できる。");
        });
        stageZoomContent.appendChild(box);
        return;
      }

      const xs = [47.4, 57.5, 67.3];
      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-rack-locked.webp${V}" alt="3桁ダイヤル錠の保管ラック" draggable="false" />
        ${xs.map((x, idx) => `
          <div class="rack-dial-mount" style="left:${x}%; top:52.2%; width:5.6%;">
            <div class="rack-dial-clip">
              <img id="rack-digit-img-${idx}" class="rack-dial-img" src="assets/parts/part-digit-${state.rackDigits[idx]}.webp${V}" alt="ダイヤル${idx + 1}" draggable="false" />
            </div>
            <button class="rack-digit-btn up" type="button" data-idx="${idx}" data-dir="1" aria-label="桁${idx + 1}を増やす"></button>
            <button class="rack-digit-btn down" type="button" data-idx="${idx}" data-dir="-1" aria-label="桁${idx + 1}を減らす"></button>
          </div>
        `).join("")}
      `;
      box.querySelectorAll(".rack-digit-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (state.rackUnlocked) return;
          const idx = Number(btn.dataset.idx);
          const dir = Number(btn.dataset.dir);
          Sound.dial();
          state.rackDigits[idx] = (state.rackDigits[idx] + dir + 10) % 10;
          box.querySelector(`#rack-digit-img-${idx}`).src = `assets/parts/part-digit-${state.rackDigits[idx]}.webp${V}`;

          if (state.rackDigits.every((v, i) => v === TARGET_RACK[i])) {
            state.rackUnlocked = true;
            saveState();
            setTimeout(() => {
              Sound.unlock();
              if (activeZoom === "rack") renderZoom("rack");
              setMessage("カチリと錠が外れ、保管ラックが開いた！中に 1.0kg の補助ウェイトがある。");
            }, 180);
          } else {
            saveState();
            setMessage(`ダイヤル：[ ${state.rackDigits.join(" ")} ]（上半分で＋、下半分で−）`);
          }
        });
      });

      stageZoomContent.appendChild(box);
      return;
    }

    // 4) 望遠鏡の接眼部（Nano Banana 3 透過レイヤー単一フラグ制御）
    if (zoomId === "eyepiece") {
      warmImages([`assets/zoom-eyepiece-off.webp${V}`, `assets/layers/layer-eyepiece-tube.webp${V}`]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-eyepiece-off.webp${V}" alt="望遠鏡の接眼部" draggable="false" />
        <img id="layer-eyepiece-tube" class="layer-img ${state.eyepieceRemoved ? "hidden" : ""}" src="assets/layers/layer-eyepiece-tube.webp${V}" alt=""
          style="left:28.61%; top:49.90%; width:27.50%; height:18.96%;" draggable="false" aria-hidden="true" />
        <button class="zoom-hit" data-part="eye" style="left:24%; top:44%; width:36%; height:28%;" aria-label="接眼部アイピース"></button>
      `;
      const layerEl = box.querySelector("#layer-eyepiece-tube");
      box.querySelector('[data-part="eye"]').addEventListener("click", () => {
        if (state.parked) {
          Sound.tap();
          setMessage("鏡筒は天頂パーク完了済み。接眼部は外されたままだ。");
          return;
        }
        if (!state.eyepieceRemoved) {
          Sound.boxOpen();
          setTimeout(() => Sound.pickup(), 90);
          state.eyepieceRemoved = true;
          addItem("eyepiece");
          layerEl.classList.add("hidden");
          checkAndApplyBalance(null);
          saveState();
          setMessage("「観測アイピース（1.0kg・偏光内蔵）」を外した！鏡筒側が 7.0kg → 6.0kg に軽くなった。");
        } else {
          Sound.tap();
          setMessage("アイピースを抜いた空の接眼スリーブ。パーク格納規定どおりだ。");
        }
      });
      stageZoomContent.appendChild(box);
      return;
    }

    // 5) バランスウェイト軸（トルク平衡計算・実写緑灯パッチ＋実写鋳鉄ウェイト透過PNG）
    if (zoomId === "weights") {
      warmImages([
        `assets/zoom-weight-shaft.webp${V}`,
        `assets/parts/part-weight-lamp-ok.webp${V}`,
        `assets/parts/part-weight-2kg.webp${V}`,
        `assets/parts/part-weight-1kg.webp${V}`
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-weight-shaft.webp${V}" alt="バランスウェイト軸" draggable="false" />
        <img id="weight-lamp-ok" class="layer-img ${state.balanceOk ? "" : "hidden"}" src="assets/parts/part-weight-lamp-ok.webp${V}" alt=""
          style="left:57.50%; top:6.67%; width:7.78%; height:5.83%;" draggable="false" aria-hidden="true" />
        ${[1, 2, 3, 4, 5, 6].map((slot) => `
          <button class="weight-slot-hit" type="button" data-slot="${slot}"
            style="left:${WEIGHT_SLOT_XS[slot]}%; top:${WEIGHT_SLOT_Y}%; width:${WEIGHT_SLOT_HIT_WS[slot]}%;" aria-label="溝${slot}"></button>
        `).join("")}
        <button id="token-w2" class="weight-token-btn ${state.selectedWeight === 2 ? "selected" : ""}" type="button"
          style="left:${WEIGHT_SLOT_XS[state.w2Slot]}%; top:${WEIGHT_SLOT_Y}%; width:12.0%; aspect-ratio:240/246;" aria-label="2.0kg ウェイト">
          <img src="assets/parts/part-weight-2kg.webp${V}" alt="2.0kg" draggable="false" />
        </button>
        <button id="token-w1" class="weight-token-btn ${state.w1Slot === 0 ? "hidden" : ""} ${state.selectedWeight === 1 ? "selected" : ""}" type="button"
          style="left:${WEIGHT_SLOT_XS[state.w1Slot || 1]}%; top:${WEIGHT_SLOT_Y}%; width:8.6%; aspect-ratio:149/195;" aria-label="1.0kg ウェイト">
          <img src="assets/parts/part-weight-1kg.webp${V}" alt="1.0kg" draggable="false" />
        </button>
      `;

      const lampImgEl = box.querySelector("#weight-lamp-ok");
      const tokenW2 = box.querySelector("#token-w2");
      const tokenW1 = box.querySelector("#token-w1");

      const refreshTokens = () => {
        tokenW2.style.left = `${WEIGHT_SLOT_XS[state.w2Slot]}%`;
        tokenW2.classList.toggle("selected", state.selectedWeight === 2);
        if (state.w1Slot > 0) {
          tokenW1.classList.remove("hidden");
          tokenW1.style.left = `${WEIGHT_SLOT_XS[state.w1Slot]}%`;
          tokenW1.classList.toggle("selected", state.selectedWeight === 1);
        } else {
          tokenW1.classList.add("hidden");
        }
      };

      tokenW2.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.parked) { Sound.tap(); setMessage("パーク完了後はウェイトが固定されている。"); return; }
        Sound.tap();
        state.selectedWeight = 2;
        refreshTokens();
        setMessage("2.0kg ウェイトを選択中。溝 1〜3 をタップして移動できる（溝6は細軸のため不可）。");
      });

      tokenW1.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.parked) { Sound.tap(); setMessage("パーク完了後はウェイトが固定されている。"); return; }
        Sound.tap();
        state.selectedWeight = 1;
        refreshTokens();
        setMessage("1.0kg 補助ウェイトを選択中。溝 1〜3 または細軸の溝 6 をタップして移動できる。");
      });

      box.querySelectorAll(".weight-slot-hit").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (state.parked) { Sound.tap(); setMessage("パーク完了後はウェイトが固定されている。"); return; }
          const slot = Number(btn.dataset.slot);

          if (slot === 4 || slot === 5) {
            Sound.error();
            triggerShake(box);
            setMessage(`溝 ${slot} は固定ストッパーで塞がれており使用できない。`);
            return;
          }

          if (state.w1Slot === 0 && state.inventory.includes("weight_1kg")) {
            if (state.selectedItem !== "weight_1kg") {
              if (slot === 6) {
                Sound.tap();
                setMessage("持ち物の「補助ウェイト」を選択してから溝をタップしよう。");
                return;
              }
            } else {
              if (slot === state.w2Slot) {
                Sound.error();
                setMessage("同じ溝に2個のウェイトは重ねられない。");
                return;
              }
              Sound.metalClink();
              removeItem("weight_1kg");
              state.w1Slot = slot;
              state.selectedWeight = 1;
              refreshTokens();
              if (!checkAndApplyBalance(lampImgEl)) {
                saveState();
                setMessage(`1.0kg を溝 ${slot} に装着した。${computeTorqueText()}`);
              }
              return;
            }
          }

          if (state.selectedWeight === 1 && state.w1Slot > 0) {
            if (slot === state.w2Slot) {
              Sound.error();
              setMessage("同じ溝に2個のウェイトは重ねられない。");
              return;
            }
            Sound.metalClink();
            state.w1Slot = slot;
            refreshTokens();
            if (!checkAndApplyBalance(lampImgEl)) {
              saveState();
              setMessage(`1.0kg を溝 ${slot} へ移動。${computeTorqueText()}`);
            }
            return;
          }

          if (slot === 6) {
            Sound.error();
            triggerShake(box);
            setMessage("溝 6 は細軸（MAX 1.0kg 専用）のため、2.0kg ウェイトは入らない。");
            return;
          }
          if (slot === state.w1Slot) {
            Sound.error();
            setMessage("同じ溝に2個のウェイトは重ねられない。");
            return;
          }
          Sound.metalClink();
          state.w2Slot = slot;
          refreshTokens();
          if (!checkAndApplyBalance(lampImgEl)) {
            saveState();
            setMessage(`2.0kg を溝 ${slot} へ移動。${computeTorqueText()}`);
          }
        });
      });

      stageZoomContent.appendChild(box);
      return;
    }

    // 6) 赤道儀・目盛環（1,440通り + 安全ピン排出 透過レイヤー制御）
    if (zoomId === "equatorial") {
      warmImages([
        `assets/zoom-equatorial-base.webp${V}`,
        `assets/zoom-equatorial-parked.webp${V}`,
        `assets/layers/layer-eq-safety-pin.webp${V}`,
        `assets/parts/part-dial-ra-h.webp${V}`,
        `assets/parts/part-dial-ra-m.webp${V}`,
        `assets/parts/part-dial-dec.webp${V}`
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const bgSrc = state.parked
        ? `assets/zoom-equatorial-parked.webp${V}`
        : `assets/zoom-equatorial-base.webp${V}`;

      box.innerHTML = `
        <img id="img-zoom-eq" class="zoom-photo-img" src="${bgSrc}" alt="赤道儀の目盛環パネル" draggable="false" />
        <img id="layer-eq-safety-pin" class="layer-img ${state.parked && !state.pinTaken ? "" : "hidden"}" src="assets/layers/layer-eq-safety-pin.webp${V}" alt=""
          style="left:64.03%; top:19.06%; width:25.00%; height:19.69%;" draggable="false" aria-hidden="true" />
        <div id="eq-dial-ra-h" class="eq-dial-mount" style="left:29.8%; top:50.0%; width:30.4%;">
          <img id="img-dial-ra-h" class="eq-dial-img" src="assets/parts/part-dial-ra-h.webp${V}" alt="赤経 RA 時目盛環" draggable="false" />
          <button class="eq-dial-half ccw" type="button" data-dial="raH" data-dir="-1" aria-label="赤経の時目盛を左に回す"></button>
          <button class="eq-dial-half cw"  type="button" data-dial="raH" data-dir="1"  aria-label="赤経の時目盛を右に回す"></button>
        </div>
        <div id="eq-dial-dec" class="eq-dial-mount" style="left:70.1%; top:50.0%; width:30.4%;">
          <img id="img-dial-dec" class="eq-dial-img" src="assets/parts/part-dial-dec.webp${V}" alt="赤緯 DEC 目盛環" draggable="false" />
          <button class="eq-dial-half ccw" type="button" data-dial="dec" data-dir="-1" aria-label="赤緯目盛を左に回す"></button>
          <button class="eq-dial-half cw"  type="button" data-dial="dec" data-dir="1"  aria-label="赤緯目盛を右に回す"></button>
        </div>
        <div id="eq-dial-ra-m" class="eq-dial-mount" style="left:49.9%; top:76.2%; width:21.0%;">
          <img id="img-dial-ra-m" class="eq-dial-img" src="assets/parts/part-dial-ra-m.webp${V}" alt="赤経 RA 分ノブ" draggable="false" />
          <button class="eq-dial-single" type="button" data-dial="raM" data-dir="1" aria-label="赤経の分ノブを切り替える"></button>
        </div>
        <button id="eq-pin-hit" class="zoom-hit ${state.parked && !state.pinTaken ? "" : "hidden"}"
          style="left:57%; top:11%; width:28%; height:22%;" aria-label="排出された赤い安全ピンを取る"></button>
      `;

      const imgBg = box.querySelector("#img-zoom-eq");
      const pinLayer = box.querySelector("#layer-eq-safety-pin");
      const imgRaH = box.querySelector("#img-dial-ra-h");
      const imgRaM = box.querySelector("#img-dial-ra-m");
      const imgDec = box.querySelector("#img-dial-dec");
      const pinHit = box.querySelector("#eq-pin-hit");

      const applyDialRotation = () => {
        imgRaH.style.transform = `rotate(${-state.raHTurnSteps * 15}deg)`;
        imgRaM.style.transform = `rotate(${-state.raMTurnSteps * 120}deg)`;
        imgDec.style.transform = `rotate(${-state.decTurnSteps * 18}deg)`;
      };
      applyDialRotation();

      pinHit.addEventListener("click", () => {
        if (!state.parked || state.pinTaken) return;
        Sound.pickup();
        state.pinTaken = true;
        addItem("safety_pin");
        pinHit.classList.add("hidden");
        pinLayer.classList.add("hidden");
        saveState();
        setMessage("「安全ピン（赤いT字ピン）」を抜き取った！主扉脇のスリットレバー盤に差し込もう。");
      });

      box.querySelectorAll(".eq-dial-half, .eq-dial-single").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (state.parked) {
            Sound.tap();
            setMessage(
              state.pinTaken
                ? "鏡筒はパーク位置（17h 20m / +35°）で固定されている。スリット操作盤へ向かおう。"
                : "右上から飛び出た赤いT字の「安全ピン」をタップして抜き取ろう！"
            );
            return;
          }
          if (!state.balanceOk) {
            Sound.doorLocked();
            triggerShake(box);
            setMessage("バランス不均衡のためクランプが電磁ロックされている。先に接眼部を外し、ウェイト軸のモーメントを釣合わせよう。");
            return;
          }

          const dial = btn.dataset.dial;
          const dir = Number(btn.dataset.dir);
          Sound.dial();

          if (dial === "raH") {
            state.raHTurnSteps += dir;
            state.raHIndex = (state.raHIndex + dir + 24) % 24;
          } else if (dial === "raM") {
            state.raMTurnSteps += dir;
            state.raMIndex = (state.raMIndex + dir + 3) % 3;
          } else {
            state.decTurnSteps += dir;
            state.decIndex = (state.decIndex + dir + 20) % 20;
          }
          applyDialRotation();

          if (state.raHIndex === TARGET_RA_H && state.raMIndex === TARGET_RA_M_IDX && state.decIndex === TARGET_DEC_IDX) {
            state.parked = true;
            imgBg.src = `assets/zoom-equatorial-parked.webp${V}`;
            pinLayer.classList.remove("hidden");
            pinHit.classList.remove("hidden");
            syncWideScenes();
            saveState();
            setTimeout(() => Sound.unlock(), 90);
            setMessage("天頂パーク完了！緑ランプが点灯し、右上から赤いT字の「安全ピン」が排出された。タップして抜こう！");
          } else {
            saveState();
            setMessage(`現在座標：RA ${RA_HOURS[state.raHIndex]} ${RA_MINS[state.raMIndex]} / DEC ${DEC_VALUES[state.decIndex]}`);
          }
        });
      });

      stageZoomContent.appendChild(box);
      return;
    }

    // 7) スリット開閉レバー盤（安全ピン挿入 → CLOSE）
    if (zoomId === "lever") {
      warmImages([
        `assets/zoom-lever-locked.webp${V}`,
        `assets/zoom-lever-pinned-open.webp${V}`,
        `assets/zoom-lever-closed.webp${V}`
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const src = state.slitClosed
        ? `assets/zoom-lever-closed.webp${V}`
        : state.pinInserted
        ? `assets/zoom-lever-pinned-open.webp${V}`
        : `assets/zoom-lever-locked.webp${V}`;
      box.innerHTML = `
        <img id="img-zoom-lever" class="zoom-photo-img" src="${src}" alt="スリット開閉レバー盤" draggable="false" />
        <button class="zoom-hit" data-part="socket" style="left:19%; top:41%; width:20%; height:16%;" aria-label="安全ピン挿入穴"></button>
        <button class="zoom-hit" data-part="lever" style="left:38%; top:8%; width:20%; height:56%;" aria-label="スリット開閉レバー"></button>
        <span id="lever-lamp-flash" class="lamp-flash hidden" style="left:63.4%; top:48.2%;" aria-hidden="true"></span>
      `;
      const imgEl = box.querySelector("#img-zoom-lever");
      const flashEl = box.querySelector("#lever-lamp-flash");

      const tryInsertPin = () => {
        if (state.pinInserted) return true;
        if (state.selectedItem === "safety_pin") {
          Sound.metalClink();
          state.pinInserted = true;
          removeItem("safety_pin");
          imgEl.src = `assets/zoom-lever-pinned-open.webp${V}`;
          saveState();
          setMessage("赤い安全ピンを左のロック穴に差し込んだ！これでレバーを CLOSE へ倒せる。");
          return true;
        }
        return false;
      };

      box.querySelector('[data-part="socket"]').addEventListener("click", () => {
        if (state.slitClosed) { Sound.tap(); return; }
        if (state.pinInserted) {
          Sound.tap();
          setMessage("安全ピンは挿入済み。中央のレバーを倒してスリットを閉じよう。");
          return;
        }
        if (!tryInsertPin()) {
          if (state.inventory.includes("safety_pin")) {
            Sound.tap();
            setMessage("持ち物の「安全ピン」を選択してからロック穴をタップしよう。");
          } else {
            Sound.doorLocked();
            triggerShake(box);
            setMessage("誤操作防止のピン穴が空いている。赤道儀パーク時に抜ける「安全ピン」が必要だ。");
          }
        }
      });

      box.querySelector('[data-part="lever"]').addEventListener("click", () => {
        if (state.slitClosed) {
          Sound.tap();
          setMessage("スリットは完全に閉鎖されている。主扉の安全ロックも解除されているはずだ。");
          return;
        }
        if (!state.pinInserted) {
          if (tryInsertPin()) return;
          Sound.doorLocked();
          triggerShake(box);
          triggerLampFlash(flashEl);
          setMessage("ロックピンが抜けていてレバーが動かない。赤道儀を天頂パークして安全ピンを入手しよう。");
          return;
        }
        Sound.switchClick();
        setTimeout(() => Sound.slide(), 80);
        setTimeout(() => Sound.unlock(), 280);
        state.slitClosed = true;
        imgEl.src = `assets/zoom-lever-closed.webp${V}`;
        syncWideScenes();
        saveState();
        Sound.updateEnvironment({ room: state.room, slitClosed: true, cleared: false });
        setMessage("スリットを閉じた！ドームの光条が消え、鉄の主扉のランプが緑に点灯した。");

        clearAutoReturn();
        autoReturnTimer = setTimeout(() => {
          if (activeZoom === "lever" && modalBackdrop.classList.contains("hidden")) {
            forceCloseZoom();
          }
        }, 720);
      });

      stageZoomContent.appendChild(box);
    }
  }

  // ========== 引き図ホットスポット処理 ==========
  function handleHotspot(action) {
    if (state.cleared) return;

    if (action === "clock") {
      Sound.tap();
      setMessage("ドーム壁の標準時（東経135°・JST）アナログ時計。時刻はちょうど 15:20（午後3時20分）を指している。");
      return;
    }
    if (action === "slit") {
      Sound.tap();
      setMessage(
        state.slitClosed
          ? "ドームスリットは閉じている。午後の日差しはもう入っていない。"
          : "スリットが開いており、午後の強い光条が床の子午線マーカーへ落ちている。"
      );
      return;
    }
    if (action === "eyepiece") {
      Sound.move();
      openZoom("eyepiece");
      setMessage(
        state.eyepieceRemoved
          ? "接眼部は外された状態。鏡筒の重さが 1.0kg 軽くなっている。"
          : "太陽観測用の偏光アイピース（1.0kg）が装着されている。タップして外せる。"
      );
      return;
    }
    if (action === "weights") {
      Sound.move();
      openZoom("weights");
      setMessage(
        state.balanceOk
          ? "BALANCE 緑点灯！左右モーメントが 12 = 12 で釣合っている。"
          : `バランスウェイト軸。${computeTorqueText()}（ウェイトを選んで溝をタップ）`
      );
      return;
    }
    if (action === "equatorial") {
      Sound.move();
      openZoom("equatorial");
      if (state.parked) {
        setMessage(
          state.pinTaken
            ? "赤道儀は天頂パーク位置（17h 20m / +35°）で固定されている。"
            : "パーク完了！右上の赤いT字「安全ピン」をタップして抜き取ろう。"
        );
      } else if (!state.balanceOk) {
        setMessage("バランス不均衡でクランプがロック中。接眼部を外し、ウェイト軸を平衡させよう。");
      } else {
        setMessage(`現在座標：RA ${RA_HOURS[state.raHIndex]} ${RA_MINS[state.raMIndex]} / DEC ${DEC_VALUES[state.decIndex]}（左右タップで正逆回転）`);
      }
      return;
    }
    if (action === "starchart") {
      Sound.tap();
      setMessage("古い全天星図。赤経（RA）と赤緯（DEC）の座標線が描かれている。");
      return;
    }
    if (action === "filterCase") {
      if (!state.polarizerTaken) {
        Sound.boxOpen();
        setTimeout(() => Sound.pickup(), 110);
        state.polarizerTaken = true;
        if (layerDomePolarizer) layerDomePolarizer.classList.add("hidden");
        addItem("polarizer");
        setMessage("丸椅子のケースから「偏光フィルター」を手に入れた。強い反射光を抑えるのに使えそうだ。");
      } else {
        Sound.tap();
        setMessage("空になった偏光フィルターのケースだ。");
      }
      return;
    }
    if (action === "glass") {
      Sound.move();
      openZoom("glass");
      if (state.slitClosed) {
        setMessage("スリットが閉まり、ドーム内は作業灯の薄暗がりになっている。ガラス下の規定や北緯「+35°」はすでに確認済みだ。");
      } else if (state.crossNicolUnlocked) {
        setMessage(
          state.crossNicolViewing
            ? "直交偏光ビュー：アクリル板に北緯「+35°」が浮かび上がっている（タップで規定表示と切替）。"
            : "偏光 90° ビュー：R = 10g + f、LST換算則（タップでクロスニコル表示へ切替）。"
        );
      } else if (state.polarizerAngle >= 90) {
        setMessage("偏光フィルター 90° 固定。下のアクリル板は無地だが、もう1枚の偏光素子を重ねてみると…？");
      } else if (state.polarizerPlaced) {
        setMessage(`偏光フィルターセット済み（${state.polarizerAngle}°）。タップして回そう。`);
      } else if (state.inventory.includes("polarizer")) {
        setMessage("ガラス天板が白飛びしている。持ち物の「偏光フィルター」を選択して当てよう。");
      } else {
        setMessage("午後の強い日差しがガラスに反射し、下の規定が白飛びして読めない。");
      }
      return;
    }
    if (action === "rack") {
      Sound.move();
      openZoom("rack");
      if (state.rackUnlocked) {
        setMessage(state.weight1Taken ? "空になったウェイト保管ラック。" : "中に 1.0kg の補助ウェイトがある！タップして取得しよう。");
      } else {
        setMessage("3桁ダイヤル錠の保管ラック。銘板に「WOLF NO. : R (3 DIGITS)」と刻まれている。");
      }
      return;
    }
    if (action === "sunspotBoard") {
      Sound.move();
      openZoom("sunspotBoard");
      setMessage("本日の太陽黒点スケッチ。日付スタンプは「OCT 22」、破線で囲まれた黒点群が 3つ（A・B・C）ある。");
      return;
    }
    if (action === "lever") {
      Sound.move();
      openZoom("lever");
      if (state.slitClosed) {
        setMessage("スリットは閉鎖済み。レバーは下（CLOSE）の位置にある。");
      } else if (state.pinInserted) {
        setMessage("安全ピンは挿入済み。レバーをタップして CLOSE へ倒そう。");
      } else if (state.inventory.includes("safety_pin")) {
        setMessage("左のピン穴をタップして「安全ピン」を差し込もう。");
      } else {
        setMessage("スリット開閉レバー盤。左のロック穴に安全ピンが刺さっておらず動かない。");
      }
      return;
    }
    if (action === "door") {
      if (!state.slitClosed) {
        Sound.doorLocked();
        triggerShake(document.getElementById("scene-door"));
        triggerLampFlash(doorLampFlash);
        setMessage("重い鉄の主扉は安全ロックが掛かっている。上のランプが赤のままだ。");
        return;
      }
      Sound.clear();
      state.cleared = true;
      stopTimer();
      saveStateNow();
      Sound.updateEnvironment({ room: state.room, slitClosed: true, cleared: true });
      document.getElementById("clear-time").textContent = formatTime(state.elapsedSec);
      document.getElementById("clear-hints").textContent = String(state.hintsUsed);
      showScreen(clearScreen);
    }
  }

  document.querySelectorAll(".hotspot").forEach((btn) => {
    btn.addEventListener("click", () => handleHotspot(btn.dataset.action));
  });

  // 視点移動
  function moveRoom(delta) {
    if (activeZoom) forceCloseZoom();
    Sound.move();
    state.room = (state.room + delta + ROOM_NAMES.length) % ROOM_NAMES.length;
    saveState();
    updateRoomView();
  }
  navLeft.addEventListener("click", () => moveRoom(-1));
  navRight.addEventListener("click", () => moveRoom(1));

  // ヒント（5段階）
  const HINTS = [
    {
      title: "1. ガラス天板の白飛び",
      text: "正面（ドーム中央）の望遠鏡下の丸椅子にあるケースから「偏光フィルター」を取り、右の視点（観測机）のガラス天板にかざして 90° まで回すと運用規定が読めます。"
    },
    {
      title: "2. 保管ラックの3桁ダイヤル",
      text: "左の視点（観測記録）の黒点スケッチは 3群（A=6, B=5, C=3 → 計14個）。規定の式 R = 10g + f に当てはめると「044」になります。"
    },
    {
      title: "3. ウェイト軸のトルク平衡",
      text: "正面の望遠鏡から「観測アイピース（1.0kg）」を外すと鏡筒側は 6.0kg×2 = 12。補助ウェイトも装着し、2.0kg を溝3（2×3=6）、1.0kg を細軸の溝6（1×6=6）に置くと平衡します。"
    },
    {
      title: "4. 直交偏光で北緯を読む",
      text: "ガラス天板の偏光フィルター（90°）の上から、外した「観測アイピース」を重ねて覗くと、透明アクリル板に光弾性縞と北緯「+35°」が浮かびます。"
    },
    {
      title: "5. 地方恒星時と赤道儀パーク",
      text: "秋分(9/22)正午=12h00m。日付「10/22」で+2h、壁時計「15:20」で+3h20m → RA 17h 20m / DEC +35°。排出された赤い安全ピンを主扉脇のレバー盤に挿して CLOSE へ倒せば脱出できます。"
    }
  ];

  function renderHintModal() {
    const itemsHtml = state.unlockedHints
      .map((i) => `<p style="margin:0 0 10px;"><strong>${HINTS[i].title}</strong><br />${HINTS[i].text}</p>`)
      .join("");
    const hasMore = state.unlockedHints.length < HINTS.length;
    const moreBtn = hasMore
      ? `<div class="modal-actions"><button id="hint-more" class="minimal-btn primary" type="button">次のヒントを見る</button></div>`
      : "";
    openModal("ヒント", itemsHtml + moreBtn);
    const btnMore = document.getElementById("hint-more");
    if (btnMore) {
      btnMore.addEventListener("click", () => {
        Sound.tap();
        const idx = state.unlockedHints.length;
        if (idx < HINTS.length) {
          state.unlockedHints.push(idx);
          state.hintsUsed = state.unlockedHints.length;
          saveState();
          renderHintModal();
        }
      });
    }
  }

  btnHint.addEventListener("click", () => {
    Sound.tap();
    if (!state.unlockedHints.length) {
      state.unlockedHints.push(0);
      state.hintsUsed = state.unlockedHints.length;
      saveState();
    }
    renderHintModal();
  });

  // 音声ミュート
  function syncMuteUI() {
    const label = Sound.isMuted() ? "音 OFF" : "音 ON";
    if (btnMute) btnMute.textContent = label;
    if (btnTitleMute) btnTitleMute.textContent = label;
  }
  syncMuteUI();

  function handleMuteToggle() {
    Sound.toggleMute();
    syncMuteUI();
  }
  btnMute.addEventListener("click", handleMuteToggle);
  if (btnTitleMute) btnTitleMute.addEventListener("click", handleMuteToggle);

  // メニュー
  btnMenu.addEventListener("click", () => {
    Sound.tap();
    openModal(
      "メニュー",
      `<p style="margin:0 0 12px; color:var(--text-muted);">進行状況は自動保存されます。</p>
       <div class="modal-actions">
         <button id="menu-title" class="minimal-btn" type="button">タイトルへ戻る</button>
         <button id="menu-reset" class="minimal-btn danger" type="button">最初からやり直す</button>
       </div>`
    );
    document.getElementById("menu-title").addEventListener("click", () => {
      Sound.tap();
      closeModal();
      forceCloseZoom();
      stopTimer();
      saveStateNow();
      refreshContinueBtn();
      showScreen(titleScreen);
    });
    document.getElementById("menu-reset").addEventListener("click", () => {
      Sound.tap();
      closeModal();
      startNewGame();
    });
  });

  // スタート / つづきから / リプレイ
  function startNewGame() {
    state = createInitialState();
    saveStateNow();
    forceCloseZoom();
    renderInventory();
    timerEl.textContent = formatTime(0);
    setMessage("午後3時20分の天文台ドーム。スリットが開いたまま、主扉の安全ロックが掛かっている。");
    updateRoomView();
    showScreen(gameScreen);
    startTimer();
    Sound.startExperience();
    startTier2Preload();
  }

  function continueGame() {
    const saved = loadSavedState();
    if (!saved) { startNewGame(); return; }
    state = saved;
    forceCloseZoom();
    renderInventory();
    timerEl.textContent = formatTime(state.elapsedSec);
    setMessage("つづきから再開しました。");
    updateRoomView();
    showScreen(gameScreen);
    startTimer();
    Sound.startExperience();
    startTier2Preload();
  }

  btnStart.addEventListener("click", () => { startNewGame(); });
  btnContinue.addEventListener("click", () => { continueGame(); });
  btnReplay.addEventListener("click", () => { Sound.tap(); startNewGame(); });

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `【PM 3:20 の天文台ドーム】脱出成功！\nTIME: ${formatTime(state.elapsedSec)} / HINT: ${state.hintsUsed}\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/1520/";
    }
  });

  refreshContinueBtn();

  // 開発モード連携
  function notifyDevContext() {
    if (window.__GAME_DEV__ && window.__GAME_DEV__.onContextChange) {
      window.__GAME_DEV__.onContextChange();
    }
  }

  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    getRoomInfo() {
      return {
        index: state.room,
        name: ROOM_NAMES[state.room],
        sceneId: SCENE_IDS[state.room]
      };
    },
    buildQuickActions(container) {
      if (!container) return;
      const acts = [
        { label: "偏光90°", run: () => { state.polarizerTaken = true; state.polarizerPlaced = true; state.polarizerAngle = 90; removeItem("polarizer"); state.room = 1; openZoom("glass"); } },
        { label: "クロスニコル", run: () => { state.polarizerTaken = true; state.polarizerPlaced = true; state.polarizerAngle = 90; state.eyepieceRemoved = true; addItem("eyepiece"); state.crossNicolUnlocked = true; state.crossNicolViewing = true; state.room = 1; openZoom("glass"); } },
        { label: "ラック解錠", run: () => { state.rackDigits = [0, 4, 4]; state.rackUnlocked = true; state.room = 1; openZoom("rack"); } },
        { label: "黒点ボード", run: () => { state.room = 2; openZoom("sunspotBoard"); } },
        { label: "平衡OK", run: () => { state.eyepieceRemoved = true; state.weight1Taken = true; state.w2Slot = 3; state.w1Slot = 6; state.balanceOk = true; removeItem("weight_1kg"); state.room = 0; openZoom("weights"); } },
        { label: "パーク&ピン", run: () => { state.eyepieceRemoved = true; state.w2Slot = 3; state.w1Slot = 6; state.balanceOk = true; state.raHIndex = TARGET_RA_H; state.raMIndex = TARGET_RA_M_IDX; state.decIndex = TARGET_DEC_IDX; state.raHTurnSteps = TARGET_RA_H; state.raMTurnSteps = TARGET_RA_M_IDX; state.decTurnSteps = TARGET_DEC_IDX; state.parked = true; syncWideScenes(); state.room = 0; openZoom("equatorial"); } },
        { label: "スリット閉", run: () => { state.parked = true; state.pinTaken = true; state.pinInserted = true; state.slitClosed = true; syncWideScenes(); state.room = 2; forceCloseZoom(); } },
        { label: "クリア画面", run: () => { state.parked = true; state.slitClosed = true; state.room = 2; handleHotspot("door"); } }
      ];
      acts.forEach((a) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = a.label;
        b.addEventListener("click", a.run);
        container.appendChild(b);
      });
    },
    onContextChange: null
  };
})();
