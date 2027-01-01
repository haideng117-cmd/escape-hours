// PM 6:02 の駅員室・信号扱所 — 1802 スマホ縦 3:4 ＆ レイヤー分解版 (v5)
(() => {
  "use strict";

  const SAVE_KEY = "eh_1802_save_v3";
  const PUBLIC_URL = "https://escape-hours.ellan-hub.workers.dev/1802/";
  const V = "?v=5";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  // 正解定義（現行 M1 確定仕様 — アイテム4・ギミック5・推理5段・独立1,240通り）
  // Step 1: 壁時計 18:02 − 点検札進み誤差 +2分 → 実時刻 18:00 直前通過（17:58 上り・14時発 第3便）→ 645
  const DRAWER_ANSWER = [6, 4, 5];
  // Step 3: 改札鋏（凸型）で 3番線 確定 ＋ 真鍮通票□穴（角数4） → 3 + 4 = 7
  const TABLET_DIAL_ANSWER = 7;
  // Step 4: 保安原則3行 × 構内配線図（青▲→黄◆→赤●→白■） → 青(1) → 赤(0) → 黄(2) → 白(3)
  const CORRECT_ORDER = [1, 0, 2, 3];

  const LEVER_DEFS = [
    { index: 0, color: "赤", role: "出発", left: 4,  width: 16 },
    { index: 1, color: "青", role: "場内", left: 22, width: 16 },
    { index: 2, color: "黄", role: "転轍", left: 39, width: 16 },
    { index: 3, color: "白", role: "閉塞", left: 55, width: 16 }
  ];

  // 実測スロット座標（720×960 基準・assets/parts/d0..d9.webp）
  const DRAWER_DRUM_LEFT_PCT = [23.61, 44.86, 66.11];
  const DRAWER_HIT_BOXES = [
    { left: 19, width: 19 },
    { left: 40, width: 19 },
    { left: 61, width: 19 }
  ];

  // Nano Banana 3 レイヤー分解・自動トリム座標（manifest.json 完全一致）
  const LAYERS = {
    drawerTablet: { src: `assets/layers/layer-drawer-tablet.webp${V}`, style: "left:14.58%; top:39.06%; width:31.81%; height:25.42%;" },
    drawerMirror: { src: `assets/layers/layer-drawer-mirror.webp${V}`, style: "left:58.06%; top:21.35%; width:31.94%; height:62.29%;" },
    toolboxPunch: { src: `assets/layers/layer-toolbox-punch.webp${V}`, style: "left:29.03%; top:62.71%; width:42.50%; height:13.65%;" },
    keyboxKey:    { src: `assets/layers/layer-keybox-key.webp${V}`,    style: "left:47.64%; top:51.46%; width:8.47%; height:17.50%;" },
    tabletInSlot: { src: `assets/layers/layer-tablet-in-slot.webp${V}`,style: "left:46.53%; top:21.67%; width:6.94%; height:28.23%;" },
    panelTablet:  { src: `assets/layers/layer-panel-tablet-inserted.webp${V}`, style: "left:73.89%; top:38.75%; width:6.39%; height:7.50%;" },
    gaugePlate:   { src: `assets/layers/layer-gauge-plate.webp${V}`,   left: "24.72%", width: "49.31%", height: "23.12%", topIdle: "15.83%", topMatched: "28.54%" }
  };

  const ROOMS = [
    { index: 0, code: "01", sceneId: "scene-desk",  name: "駅務机・時計・鍵箱" },
    { index: 1, code: "02", sceneId: "scene-panel", name: "窓・信号連動盤" },
    { index: 2, code: "03", sceneId: "scene-door",  name: "ホーム扉・保守具" }
  ];

  const ITEMS = {
    inspection_mirror: {
      id: "inspection_mirror",
      name: "保守用点検鏡",
      img: `assets/item-inspection-mirror.webp${V}`,
      desc: "角度の付いた丸い点検鏡。柄尻が四角凸（忍び錠キー）の形をしている。"
    },
    brass_tablet: {
      id: "brass_tablet",
      name: "真鍮通票（□）",
      img: `assets/item-brass-tablet.webp${V}`,
      desc: "第3閉塞区間用の真鍮通票。中央に大きな正方形（□）の穴が空いている。"
    },
    ticket_punch: {
      id: "ticket_punch",
      name: "駅務用改札鋏",
      img: `assets/item-ticket-punch.webp${V}`,
      desc: "駅長決裁で使う金属製の改札鋏。刃先が「凸型（山型）」になっている。"
    },
    platform_key: {
      id: "platform_key",
      name: "ホーム本鍵",
      img: `assets/item-platform-key.webp${V}`,
      desc: "ホーム扉の解錠に使う真鍮製の本鍵。赤いベークライトの札が付いている。"
    }
  };

  const DEFAULT_STATE = () => ({
    room: 1,
    elapsedSec: 0,
    hintsUsed: 0,
    cleared: false,
    sawClock: false,
    sawDocs: false,
    sawWiring: false,
    sawMirrorPlate: false,
    sawRulePlate: false,
    drawerDigits: [0, 0, 0],
    drawerUnlocked: false,
    mirrorTaken: false,
    tabletTaken: false,
    toolboxUnlocked: false,
    punchTaken: false,
    plateUnbolted: false,
    gaugeMatched: false,
    tabletInserted: false,
    tabletDial: 0,
    leverStep: 0,
    panelLocked: false,
    hasKey: false,
    inventory: [],
    selectedItem: null
  });

  let state = DEFAULT_STATE();
  let activeZoom = null; // "clock" | "docs" | "gauge" | "drawer" | "wiring" | "panel" | "tablet" | "mirror" | "toolbox" | "keybox"
  let parentZoom = null; // "panel" when entering "tablet" or "mirror" from panel zoom
  let timerHandle = null;
  let saveTimer = null;
  let toastTimer = null;
  let flashTimer = null;
  let shakeTimer = null;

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

  const imgSceneDesk = document.getElementById("img-scene-desk");
  const imgScenePanel = document.getElementById("img-scene-panel");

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
      if (warmed.has(src)) return;
      warmed.add(src);
      const im = new Image();
      im.decoding = "async";
      im.src = src;
    });
  }

  function preloadBackground() {
    const queue = [
      `assets/scene-desk.webp${V}`,
      `assets/scene-door.webp${V}`,
      `assets/scene-desk-unlocked.webp${V}`,
      `assets/scene-panel-locked.webp${V}`,
      `assets/zoom-clock-memo.webp${V}`,
      `assets/zoom-desk-docs.webp${V}`,
      `assets/zoom-ticket-gauge-bg.webp${V}`,
      LAYERS.gaugePlate.src,
      `assets/zoom-drawer-lock.webp${V}`,
      `assets/zoom-drawer-open-bg.webp${V}`,
      LAYERS.drawerTablet.src,
      LAYERS.drawerMirror.src,
      `assets/zoom-wiring.webp${V}`,
      `assets/zoom-panel-0.webp${V}`,
      `assets/zoom-panel-1.webp${V}`,
      `assets/zoom-panel-2.webp${V}`,
      `assets/zoom-panel-3.webp${V}`,
      `assets/zoom-panel-4.webp${V}`,
      LAYERS.panelTablet.src,
      `assets/zoom-tablet-lock-bg.webp${V}`,
      LAYERS.tabletInSlot.src,
      `assets/parts/tablet-dial-ring.webp${V}`,
      `assets/zoom-panel-mirror.webp${V}`,
      `assets/zoom-toolbox-closed.webp${V}`,
      `assets/zoom-toolbox-open-bg.webp${V}`,
      `assets/zoom-toolbox-plate.webp${V}`,
      LAYERS.toolboxPunch.src,
      `assets/zoom-keybox-locked.webp${V}`,
      `assets/zoom-keybox-open-bg.webp${V}`,
      LAYERS.keyboxKey.src,
      ...Array.from({ length: 10 }, (_, i) => `assets/parts/d${i}.webp${V}`),
      `assets/item-inspection-mirror.webp${V}`,
      `assets/item-brass-tablet.webp${V}`,
      `assets/item-ticket-punch.webp${V}`,
      `assets/item-platform-key.webp${V}`
    ];
    let idx = 0;
    const pump = () => {
      const batch = queue.slice(idx, idx + 3);
      if (!batch.length) return;
      warmImages(batch);
      idx += 3;
      setTimeout(pump, 240);
    };
    pump();
  }

  // ========== セーブ / ロード（デバウンス＋サニタイズ＋自己修復） ==========
  function clampDigit(v) {
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 9 ? n : 0;
  }

  function sanitizeState(raw) {
    const base = DEFAULT_STATE();
    if (!raw || typeof raw !== "object") return base;
    const roomNum = Number(raw.room);
    base.room = Number.isInteger(roomNum) && roomNum >= 0 && roomNum < ROOMS.length ? roomNum : 1;
    base.elapsedSec = Number.isFinite(Number(raw.elapsedSec)) && Number(raw.elapsedSec) >= 0 ? Math.floor(Number(raw.elapsedSec)) : 0;
    base.hintsUsed = Number.isInteger(Number(raw.hintsUsed)) && Number(raw.hintsUsed) >= 0 ? Number(raw.hintsUsed) : 0;
    base.cleared = Boolean(raw.cleared);
    base.sawClock = Boolean(raw.sawClock);
    base.sawDocs = Boolean(raw.sawDocs);
    base.sawWiring = Boolean(raw.sawWiring);
    base.sawMirrorPlate = Boolean(raw.sawMirrorPlate);
    base.sawRulePlate = Boolean(raw.sawRulePlate);
    base.drawerDigits = Array.isArray(raw.drawerDigits) && raw.drawerDigits.length === 3
      ? raw.drawerDigits.map(clampDigit)
      : [0, 0, 0];
    base.drawerUnlocked = Boolean(raw.drawerUnlocked);
    base.mirrorTaken = Boolean(raw.mirrorTaken || raw.drawerTaken);
    base.tabletTaken = Boolean(raw.tabletTaken || raw.drawerTaken);
    base.toolboxUnlocked = Boolean(raw.toolboxUnlocked);
    base.punchTaken = Boolean(raw.punchTaken);
    base.plateUnbolted = Boolean(raw.plateUnbolted);
    base.gaugeMatched = Boolean(raw.gaugeMatched);
    base.tabletInserted = Boolean(raw.tabletInserted);
    base.tabletDial = clampDigit(raw.tabletDial);
    base.panelLocked = Boolean(raw.panelLocked);
    const stepNum = Number(raw.leverStep);
    base.leverStep = base.panelLocked
      ? 4
      : (Number.isInteger(stepNum) && stepNum >= 0 && stepNum < CORRECT_ORDER.length ? stepNum : 0);
    base.hasKey = Boolean(raw.hasKey);
    base.inventory = Array.isArray(raw.inventory)
      ? raw.inventory.filter((id) => typeof id === "string" && Boolean(ITEMS[id]))
      : [];
    // 自己修復（詰み防止）
    if (base.mirrorTaken && !base.inventory.includes("inspection_mirror")) base.inventory.push("inspection_mirror");
    if (base.tabletTaken && !base.tabletInserted && !base.inventory.includes("brass_tablet")) base.inventory.push("brass_tablet");
    if (base.punchTaken && !base.inventory.includes("ticket_punch")) base.inventory.push("ticket_punch");
    if (base.hasKey && !base.inventory.includes("platform_key")) base.inventory.push("platform_key");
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

  function showZoomToast(text, kind = "", durationMs = 2300) {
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

  function addItem(id) {
    if (!ITEMS[id]) return;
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
    imgScenePanel.src = state.panelLocked
      ? `assets/scene-panel-locked.webp${V}`
      : `assets/scene-panel.webp${V}`;
    imgSceneDesk.src = state.panelLocked
      ? `assets/scene-desk-unlocked.webp${V}`
      : `assets/scene-desk.webp${V}`;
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
    Sound.updateEnvironment({ room: wrapped, cleared: state.cleared });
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
    `;
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  // ========== ズーム管理（階層戻り対応：tablet / mirror → panel） ==========
  function closeZoom() {
    if (!activeZoom) return;
    hideZoomToast();
    if (parentZoom && (activeZoom === "tablet" || activeZoom === "mirror")) {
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

  function openZoom(type, fromParent = null) {
    if (fromParent) parentZoom = fromParent;
    else if (type !== "tablet" && type !== "mirror") parentZoom = null;

    activeZoom = type;
    hideZoomToast();
    stageZoomContent.innerHTML = "";
    showZoomShell();

    if (type === "clock") {
      state.sawClock = true;
      renderSimpleZoom(`assets/zoom-clock-memo.webp${V}`, "壁時計と点検札");
      setMessage("時計は 18:02。点検札に「進み誤差 +2分」——実時刻は 18:00 だ。", true);
      Sound.paper();
    } else if (type === "docs") {
      state.sawDocs = true;
      renderSimpleZoom(`assets/zoom-desk-docs.webp${V}`, "運行図表と付番規則");
      setMessage("運行図表と付番規則。実時刻 18:00 の直前通過便を割り出せそうだ。", true);
      Sound.paper();
    } else if (type === "gauge") {
      renderGaugeZoom();
      Sound.paper();
    } else if (type === "drawer") {
      renderDrawerZoom();
    } else if (type === "wiring") {
      state.sawWiring = true;
      renderSimpleZoom(`assets/zoom-wiring.webp${V}`, "構内配線図");
      setMessage("構内配線図（青▲=場内 / 黄◆=転轍 / 赤●=出発 / 白■=閉塞）。", true);
    } else if (type === "panel") {
      warmImages([
        `assets/zoom-panel-1.webp${V}`,
        `assets/zoom-panel-2.webp${V}`,
        `assets/zoom-panel-3.webp${V}`,
        `assets/zoom-panel-4.webp${V}`,
        LAYERS.panelTablet.src,
        `assets/zoom-tablet-lock-bg.webp${V}`,
        LAYERS.tabletInSlot.src,
        `assets/parts/tablet-dial-ring.webp${V}`,
        `assets/zoom-panel-mirror.webp${V}`
      ]);
      renderPanelZoom();
    } else if (type === "tablet") {
      renderTabletZoom();
    } else if (type === "mirror") {
      state.sawMirrorPlate = true;
      renderSimpleZoom(`assets/zoom-panel-mirror.webp${V}`, "点検鏡に映った下部銘板");
      setMessage("銘板が映った。『通票ノッチ設定値 ＝ 対象番線 ＋ 通票の角数（引込線：□穴）』", true);
      Sound.metalClink();
    } else if (type === "toolbox") {
      renderToolboxZoom();
    } else if (type === "keybox") {
      renderKeyboxZoom();
    }
    scheduleSave();
  }

  function makeImg(src, alt, className = "zoom-photo-img", cssText = "") {
    const img = document.createElement("img");
    img.className = className;
    img.src = src;
    img.alt = alt;
    img.draggable = false;
    if (cssText) img.style.cssText = cssText;
    return img;
  }

  function renderSimpleZoom(src, alt) {
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    box.appendChild(makeImg(src, alt));
    stageZoomContent.appendChild(box);
  }

  // --- 臨時運転通告券＆入鋏確認ゲージ（透過レイヤー平行スライド・拡大縮小0%） ---
  function renderGaugeZoom() {
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    box.appendChild(makeImg(`assets/zoom-ticket-gauge-bg.webp${V}`, "臨時運転通告券と入鋏確認ゲージ"));

    const plate = makeImg(
      LAYERS.gaugePlate.src,
      "真鍮の入鋏確認ゲージ",
      "layer-img layer-gauge-plate",
      `left:${LAYERS.gaugePlate.left}; width:${LAYERS.gaugePlate.width}; height:${LAYERS.gaugePlate.height}; top:${state.gaugeMatched ? LAYERS.gaugePlate.topMatched : LAYERS.gaugePlate.topIdle};`
    );
    box.appendChild(plate);

    const hit = document.createElement("button");
    hit.type = "button";
    hit.className = "zoom-hit";
    hit.style.cssText = "left:10%; top:14%; width:80%; height:72%;";
    hit.setAttribute("aria-label", "通告券を改札鋏で照合する");
    hit.addEventListener("click", () => {
      if (state.gaugeMatched) {
        setMessage("凸型の鋏痕が一致。有効な通告は『17:58 臨時回送 → 3番線（引込線）』だ。");
        return;
      }
      if (state.selectedItem === "ticket_punch") {
        state.gaugeMatched = true;
        plate.style.top = LAYERS.gaugePlate.topMatched;
        Sound.unlock();
        showZoomToast("鋏痕（凸型）一致：3番線 確定", "success");
        setMessage("凸型の改札鋏と噛み合った。本日有効は『3番線（引込線）』だ！", true);
        scheduleSave();
      } else {
        Sound.error();
        triggerErrorFeedback();
        showZoomToast("どの鋏痕が正規か確認する道具が必要だ", "error");
        setMessage("通告券の端に切り欠き（◇・凸・▽）がある。正規の改札鋏があれば照合できそうだ。");
      }
    });
    box.appendChild(hit);
    stageZoomContent.appendChild(box);
    setMessage(state.gaugeMatched
      ? "凸型の鋏痕が一致。『17:58 臨時回送 → 3番線』が未鎖錠の対象だ。"
      : "臨時運転通告券と入鋏ゲージ。正規の改札鋏で照合しよう。");
  }

  // --- 卓上引き出し（3桁実写ドラムダイヤル 645 → レイヤー個別取得） ---
  function renderDrawerZoom() {
    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    if (!state.drawerUnlocked) {
      warmImages(Array.from({ length: 10 }, (_, i) => `assets/parts/d${i}.webp${V}`));
      warmImages([`assets/zoom-drawer-open-bg.webp${V}`, LAYERS.drawerTablet.src, LAYERS.drawerMirror.src]);
      box.appendChild(makeImg(`assets/zoom-drawer-lock.webp${V}`, "卓上引き出しのダイヤル錠"));

      const drumImgs = [];
      for (let i = 0; i < 3; i++) {
        const dImg = makeImg(
          `assets/parts/d${state.drawerDigits[i]}.webp${V}`,
          String(state.drawerDigits[i]),
          "drawer-drum-img",
          `left:${DRAWER_DRUM_LEFT_PCT[i]}%;`
        );
        drumImgs.push(dImg);
        box.appendChild(dImg);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "drawer-dial-btn guide-corner";
        btn.style.cssText = `left:${DRAWER_HIT_BOXES[i].left}%; top:34%; width:${DRAWER_HIT_BOXES[i].width}%; height:33%;`;
        btn.setAttribute("aria-label", `ダイヤル ${i + 1} 桁目（現在 ${state.drawerDigits[i]}）`);
        btn.addEventListener("click", () => {
          state.drawerDigits[i] = (state.drawerDigits[i] + 1) % 10;
          const v = state.drawerDigits[i];
          dImg.src = `assets/parts/d${v}.webp${V}`;
          dImg.alt = String(v);
          btn.setAttribute("aria-label", `ダイヤル ${i + 1} 桁目（現在 ${v}）`);
          Sound.tap();
          if (state.drawerDigits.every((d, idx) => d === DRAWER_ANSWER[idx])) {
            state.drawerUnlocked = true;
            Sound.boxOpen();
            showZoomToast("645 — 引き出しの錠が外れた！", "success");
            setMessage("645——カチリと錠が外れ、引き出しが開いた。", true);
            renderDrawerZoom();
          }
          scheduleSave();
        });
        box.appendChild(btn);
      }
      stageZoomContent.appendChild(box);
      setMessage("3桁の真鍮ダイヤル錠。時計と運行図表の付番規則から列車番号を求めよう。");
      return;
    }

    // 開放後：Layer 1（空引き出し）＋ 個別取得可能な透過レイヤー2枚
    box.appendChild(makeImg(`assets/zoom-drawer-open-bg.webp${V}`, "開いた卓上引き出し"));

    const tabletImg = makeImg(LAYERS.drawerTablet.src, "真鍮通票（□）", "layer-img", LAYERS.drawerTablet.style);
    if (state.tabletTaken) tabletImg.classList.add("hidden");
    box.appendChild(tabletImg);

    const mirrorImg = makeImg(LAYERS.drawerMirror.src, "保守用点検鏡", "layer-img", LAYERS.drawerMirror.style);
    if (state.mirrorTaken) mirrorImg.classList.add("hidden");
    box.appendChild(mirrorImg);

    if (!state.tabletTaken) {
      const tHit = document.createElement("button");
      tHit.type = "button";
      tHit.className = "zoom-hit";
      tHit.style.cssText = "left:11%; top:35%; width:38%; height:34%;";
      tHit.setAttribute("aria-label", "真鍮通票（□）を取る");
      tHit.addEventListener("click", () => {
        state.tabletTaken = true;
        tabletImg.classList.add("hidden");
        tHit.remove();
        addItem("brass_tablet");
        Sound.pickup();
        showZoomToast("真鍮通票（□）を入手", "success");
        setMessage(state.mirrorTaken
          ? "真鍮通票（□）を手に入れた。引き出しの中は空だ。"
          : "真鍮通票（□）を手に入れた。右の点検鏡も取っておこう。", true);
        scheduleSave();
      });
      box.appendChild(tHit);
    }

    if (!state.mirrorTaken) {
      const mHit = document.createElement("button");
      mHit.type = "button";
      mHit.className = "zoom-hit";
      mHit.style.cssText = "left:54%; top:18%; width:38%; height:68%;";
      mHit.setAttribute("aria-label", "保守用点検鏡を取る");
      mHit.addEventListener("click", () => {
        state.mirrorTaken = true;
        mirrorImg.classList.add("hidden");
        mHit.remove();
        addItem("inspection_mirror");
        Sound.pickup();
        showZoomToast("保守用点検鏡を入手", "success");
        setMessage(state.tabletTaken
          ? "保守用点検鏡を手に入れた。引き出しの中は空だ。"
          : "保守用点検鏡を手に入れた。左の真鍮通票（□）も取っておこう。", true);
        scheduleSave();
      });
      box.appendChild(mHit);
    }

    stageZoomContent.appendChild(box);
    if (!state.tabletTaken && !state.mirrorTaken) {
      setMessage("中に「真鍮通票（□）」と「保守用点検鏡」が入っている。タップして取ろう。");
    } else if (!state.tabletTaken || !state.mirrorTaken) {
      setMessage("もう一つの道具もタップして取り出そう。");
    } else {
      setMessage("引き出しの中は空だ。");
    }
  }

  // --- 保守具ボックス（右蝶番・左四角穴忍び錠 ＋ 独立透過改札鋏 ＋ 四角ボルト） ---
  function renderToolboxZoom() {
    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    if (!state.toolboxUnlocked) {
      warmImages([`assets/zoom-toolbox-open-bg.webp${V}`, `assets/zoom-toolbox-plate.webp${V}`, LAYERS.toolboxPunch.src]);
      box.appendChild(makeImg(`assets/zoom-toolbox-closed.webp${V}`, "保守具ボックス"));

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:18%; top:20%; width:64%; height:56%;";
      hit.setAttribute("aria-label", "四角穴ラッチを調べる");
      hit.addEventListener("click", () => {
        if (state.selectedItem === "inspection_mirror") {
          state.toolboxUnlocked = true;
          Sound.unlock();
          showZoomToast("忍び錠が外れ、扉が開いた", "success");
          setMessage("点検鏡の柄尻（四角キー）を差し込んで回すと、保守具ボックスが開いた。", true);
          renderToolboxZoom();
          scheduleSave();
        } else {
          Sound.doorLocked();
          triggerErrorFeedback();
          showZoomToast("四角い穴の忍び錠だ", "error");
          setMessage("四角穴の忍び錠で閉まっている。同じ形の四角凸の道具はないだろうか。");
        }
      });
      box.appendChild(hit);
      stageZoomContent.appendChild(box);
      setMessage("保守具ボックスの扉。四角穴の忍び錠が掛かっている。");
      return;
    }

    // 開放後：改札鋏レイヤーは plateUnbolted 前後どちらでも独立切替可能（矛盾ゼロ！）
    const bgSrc = state.plateUnbolted ? `assets/zoom-toolbox-plate.webp${V}` : `assets/zoom-toolbox-open-bg.webp${V}`;
    const bgImg = makeImg(bgSrc, state.plateUnbolted ? "連動保安原則プレート" : "開いた保守具ボックス");
    box.appendChild(bgImg);
    if (state.plateUnbolted) state.sawRulePlate = true;

    const punchImg = makeImg(LAYERS.toolboxPunch.src, "駅務用改札鋏", "layer-img", LAYERS.toolboxPunch.style);
    if (state.punchTaken) punchImg.classList.add("hidden");
    box.appendChild(punchImg);

    if (!state.punchTaken) {
      const punchHit = document.createElement("button");
      punchHit.type = "button";
      punchHit.className = "zoom-hit";
      punchHit.style.cssText = "left:25%; top:61%; width:48%; height:17%;";
      punchHit.setAttribute("aria-label", "駅務用改札鋏を取る");
      punchHit.addEventListener("click", () => {
        state.punchTaken = true;
        punchImg.classList.add("hidden");
        punchHit.remove();
        addItem("ticket_punch");
        Sound.pickup();
        showZoomToast("駅務用改札鋏（凸型）を入手", "success");
        setMessage(state.plateUnbolted
          ? "駅務用改札鋏（凸型の刃）を手に入れた。"
          : "駅務用改札鋏を手に入れた。奥のプレートは四角ボルトで留められている。", true);
        scheduleSave();
      });
      box.appendChild(punchHit);
    }

    if (!state.plateUnbolted) {
      const boltHit = document.createElement("button");
      boltHit.type = "button";
      boltHit.className = "zoom-hit";
      boltHit.style.cssText = "left:27%; top:32%; width:42%; height:26%;";
      boltHit.setAttribute("aria-label", "真鍮プレートの四角ボルト");
      boltHit.addEventListener("click", () => {
        if (state.selectedItem === "brass_tablet") {
          state.plateUnbolted = true;
          state.sawRulePlate = true;
          bgImg.src = `assets/zoom-toolbox-plate.webp${V}`;
          bgImg.alt = "連動保安原則プレート";
          boltHit.remove();
          Sound.metalClink();
          showZoomToast("□穴でボルトを回し、原則プレートを起こした", "success");
          setMessage("連動保安原則プレート：①閉塞を解く前に信号止めよ ②転轍前に場内・出発を鎖錠 ③入口から先に止めよ。", true);
          scheduleSave();
        } else {
          Sound.error();
          triggerErrorFeedback();
          showZoomToast("四角頭のボルトが固着している", "error");
          setMessage("真鍮プレートが四角頭のボルトで留められている。□穴の道具なら噛み合いそうだ。");
        }
      });
      box.appendChild(boltHit);
    }

    stageZoomContent.appendChild(box);
    if (state.plateUnbolted) {
      setMessage("連動保安原則プレート：①閉塞を解く前に信号止めよ ②転轍前に場内・出発を鎖錠 ③入口から先に止めよ。");
    } else if (state.punchTaken) {
      setMessage("奥のプレートが四角頭のボルトで固く留められている。");
    } else {
      setMessage("中に駅務用改札鋏と、四角ボルトで留められた真鍮プレートがある。");
    }
  }

  // --- 通票鎖錠スロット＆ノッチダイヤル（透過レイヤー＋数学的36°リング） ---
  function renderTabletZoom() {
    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-photo-box";
    box.appendChild(makeImg(`assets/zoom-tablet-lock-bg.webp${V}`, "通票鎖錠器"));

    const insertedImg = makeImg(LAYERS.tabletInSlot.src, "装填中の真鍮通票", "layer-img", LAYERS.tabletInSlot.style);
    if (!state.tabletInserted) insertedImg.classList.add("hidden");
    box.appendChild(insertedImg);

    const ring = makeImg(`assets/parts/tablet-dial-ring.webp${V}`, "ノッチダイヤル", "tablet-dial-ring");
    ring.style.transform = `rotate(${-state.tabletDial * 36}deg)`;
    box.appendChild(ring);

    const slotHit = document.createElement("button");
    slotHit.type = "button";
    slotHit.className = "tablet-slot-hit";
    slotHit.style.cssText = "left:28%; top:18%; width:44%; height:34%;";
    slotHit.setAttribute("aria-label", "通票スロット");
    slotHit.addEventListener("click", () => {
      if (state.panelLocked) {
        setMessage("鎖錠完了しているため通票は固定されている。");
        return;
      }
      if (state.tabletInserted) {
        state.tabletInserted = false;
        insertedImg.classList.add("hidden");
        addItem("brass_tablet");
        Sound.metalClink();
        showZoomToast("真鍮通票を抜き取った");
        setMessage("通票をスロットから抜いた。");
        scheduleSave();
        return;
      }
      if (state.selectedItem === "brass_tablet") {
        state.tabletInserted = true;
        insertedImg.classList.remove("hidden");
        removeItem("brass_tablet");
        Sound.unlock();
        showZoomToast("真鍮通票（□）を装填した", "success");
        setMessage("真鍮通票がスロットに収まった。ノッチダイヤルを合わせてテコを倒そう。", true);
        scheduleSave();
      } else {
        Sound.error();
        triggerErrorFeedback();
        showZoomToast("真鍮通票を選択して差し込もう", "error");
        setMessage("通票鎖錠スロットは空だ。真鍮通票（□穴）を挿し込む必要がある。");
      }
    });
    box.appendChild(slotHit);

    const dialHit = document.createElement("button");
    dialHit.type = "button";
    dialHit.className = "tablet-dial-hit";
    dialHit.style.cssText = "left:24%; top:55%; width:52%; height:38%;";
    dialHit.setAttribute("aria-label", "ノッチダイヤルを回す");
    dialHit.addEventListener("click", () => {
      if (state.panelLocked) {
        setMessage("鎖錠完了しているためダイヤルは動かない。");
        return;
      }
      state.tabletDial = (state.tabletDial + 1) % 10;
      ring.style.transform = `rotate(${-state.tabletDial * 36}deg)`;
      Sound.tap();
      setMessage(`ノッチダイヤル：${state.tabletDial}（赤三角の位置）`);
      scheduleSave();
    });
    box.appendChild(dialHit);

    stageZoomContent.appendChild(box);
    setMessage(state.tabletInserted
      ? `通票装填済・ノッチダイヤル「${state.tabletDial}」。戻るボタンでテコ盤へ戻ろう。`
      : "通票鎖錠器。真鍮通票（□）を装填し、ノッチダイヤルを合わせよう。");
  }

  // --- 手動信号連動盤（フロートUIボタン完全ゼロ・盤上直接タップ・6対象ガイド） ---
  function renderPanelZoom() {
    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    const img = makeImg(`assets/zoom-panel-${state.leverStep}.webp${V}`, "手動信号連動盤");
    box.appendChild(img);

    const slotPatch = makeImg(LAYERS.panelTablet.src, "", "layer-img", LAYERS.panelTablet.style);
    slotPatch.classList.toggle("hidden", !(state.tabletInserted && state.leverStep < 4));
    box.appendChild(slotPatch);

    // 盤右上：通票鎖錠器（直接タップで拡大）
    const tabletHit = document.createElement("button");
    tabletHit.type = "button";
    tabletHit.className = "zoom-hit guide-corner";
    tabletHit.style.cssText = "left:70%; top:36%; width:25%; height:18%;";
    tabletHit.setAttribute("aria-label", "通票鎖錠器を拡大する");
    tabletHit.addEventListener("click", () => {
      Sound.tap();
      openZoom("tablet", "panel");
    });
    box.appendChild(tabletHit);

    // 盤下部右側の暗い隙間（点検鏡で下部銘板を覗く）
    const mirrorHit = document.createElement("button");
    mirrorHit.type = "button";
    mirrorHit.className = "zoom-hit guide-corner";
    mirrorHit.style.cssText = "left:73%; top:56%; width:21%; height:14%;";
    mirrorHit.setAttribute("aria-label", "連動盤下部の暗い隙間を調べる");
    mirrorHit.addEventListener("click", () => {
      if (state.selectedItem === "inspection_mirror") {
        openZoom("mirror", "panel");
      } else {
        Sound.tap();
        showZoomToast("盤の裏側が暗くて銘板が見えない", "error");
        setMessage("連動盤の下の隙間に銘板があるようだ。角度の付いた鏡があれば映して読めそうだ。", true);
      }
    });
    box.appendChild(mirrorHit);

    // 4本テコ（インプレース DOM 更新）
    LEVER_DEFS.forEach((lv) => {
      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "lever-hit guide-corner";
      hit.style.cssText = `left:${lv.left}%; top:46%; width:${lv.width}%; height:47%;`;
      hit.setAttribute("aria-label", `${lv.color}（${lv.role}）テコ`);
      hit.addEventListener("click", () => {
        if (state.panelLocked) {
          showZoomToast("全信号は鎖錠済みだ", "success");
          return;
        }
        if (!state.tabletInserted) {
          Sound.doorLocked();
          triggerErrorFeedback();
          showZoomToast("通票鎖錠器が未装填だ", "error");
          setMessage("テコが機械的にロックされている。右上の通票鎖錠器に真鍮通票を装填しよう。");
          return;
        }
        const alreadyDown = CORRECT_ORDER.slice(0, state.leverStep).includes(lv.index);
        if (alreadyDown) {
          setMessage(`${lv.color}（${lv.role}）はすでに鎖錠位置だ。`);
          return;
        }
        const expected = CORRECT_ORDER[state.leverStep];
        if (lv.index === expected) {
          state.leverStep += 1;
          img.src = `assets/zoom-panel-${state.leverStep}.webp${V}`;
          slotPatch.classList.toggle("hidden", !(state.tabletInserted && state.leverStep < 4));
          if (state.leverStep === CORRECT_ORDER.length) {
            if (state.tabletDial === TABLET_DIAL_ANSWER) {
              state.panelLocked = true;
              syncSceneImages();
              Sound.unlock();
              showZoomToast("全鎖錠完了！鍵箱のロックが外れた", "success", 3200);
              setMessage("4本すべて停止・鎖錠！駅務机の鍵受渡箱の電気鎖錠が外れた。", true);
            } else {
              state.leverStep = 0;
              img.src = `assets/zoom-panel-0.webp${V}`;
              slotPatch.classList.toggle("hidden", !state.tabletInserted);
              Sound.trip();
              triggerErrorFeedback();
              showZoomToast("通票ノッチ不一致 — 全テコが復帰した", "error", 2800);
              setMessage("最後のテコで鎖錠が拒絶された。通票ダイヤルの番号が違うようだ。", true);
            }
          } else {
            Sound.breaker();
            showZoomToast(`${lv.color}（${lv.role}）を鎖錠`, "success", 1200);
          }
        } else {
          state.leverStep = 0;
          img.src = `assets/zoom-panel-0.webp${V}`;
          slotPatch.classList.toggle("hidden", !state.tabletInserted);
          Sound.trip();
          triggerErrorFeedback();
          showZoomToast("順序が違う — 全テコが初期位置に戻った", "error", 2600);
          setMessage("ガチャン！連動規則に合わず、テコがすべて初期位置へ跳ね戻った。", true);
        }
        scheduleSave();
      });
      box.appendChild(hit);
    });

    stageZoomContent.appendChild(box);
    setMessage(state.panelLocked
      ? "全信号停止・鎖錠完了。駅務机の鍵受渡箱からホーム本鍵を取ろう。"
      : (state.tabletInserted
        ? `通票装填済・ノッチ[${state.tabletDial}]。4本を正しい順に鎖錠位置へ倒そう。`
        : "手動信号連動盤。右上の通票鎖錠器や下の暗い隙間も調べられる。"));
  }

  // --- 鍵受渡箱（未解錠＝赤消灯閉 / 解錠＝緑点灯開＋独立透過ホーム本鍵） ---
  function renderKeyboxZoom() {
    stageZoomContent.innerHTML = "";
    const box = document.createElement("div");
    box.className = "zoom-photo-box";

    if (!state.panelLocked) {
      box.appendChild(makeImg(`assets/zoom-keybox-locked.webp${V}`, "鍵受渡箱（電気鎖錠中）"));
      stageZoomContent.appendChild(box);
      setMessage("ガラス小窓越しにホーム本鍵が見える。連動盤の全鎖錠完了まで電気鎖錠されている。");
      return;
    }

    box.appendChild(makeImg(`assets/zoom-keybox-open-bg.webp${V}`, "開いた鍵受渡箱"));
    const keyImg = makeImg(LAYERS.keyboxKey.src, "ホーム本鍵", "layer-img", LAYERS.keyboxKey.style);
    if (state.hasKey) keyImg.classList.add("hidden");
    box.appendChild(keyImg);

    if (!state.hasKey) {
      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "zoom-hit";
      hit.style.cssText = "left:35%; top:46%; width:30%; height:30%;";
      hit.setAttribute("aria-label", "ホーム本鍵を取り出す");
      hit.addEventListener("click", () => {
        state.hasKey = true;
        keyImg.classList.add("hidden");
        hit.remove();
        addItem("platform_key");
        state.selectedItem = "platform_key";
        renderInventory();
        Sound.pickup();
        showZoomToast("ホーム本鍵を手に入れた", "success");
        setMessage("ホーム本鍵を手に入れた。ホーム扉へ行って巡回に出よう。", true);
        scheduleSave();
      });
      box.appendChild(hit);
      setMessage("鍵受渡箱の電気鎖錠が外れている。タップしてホーム本鍵を取ろう。");
    } else {
      setMessage("鍵受渡箱は空だ。");
    }
    stageZoomContent.appendChild(box);
  }

  // ========== ホットスポット処理 ==========
  function handleAction(action) {
    if (action === "clock") openZoom("clock");
    else if (action === "docs") openZoom("docs");
    else if (action === "gauge") openZoom("gauge");
    else if (action === "drawer") openZoom("drawer");
    else if (action === "wiring") openZoom("wiring");
    else if (action === "panel") openZoom("panel");
    else if (action === "toolbox") openZoom("toolbox");
    else if (action === "keybox") openZoom("keybox");
    else if (action === "door") {
      if (state.panelLocked && state.hasKey && state.selectedItem === "platform_key") {
        triggerClear();
      } else if (state.panelLocked && state.hasKey) {
        Sound.doorLocked();
        setMessage("ホーム本鍵を選択してから扉をタップしよう。", true);
      } else {
        Sound.doorLocked();
        setMessage("信号鎖錠とホーム本鍵の携行を完了してから巡回に出よう。", true);
      }
    }
  }

  function triggerClear() {
    if (state.cleared) return;
    state.cleared = true;
    clearSave();
    stopTimer();
    gameScreen.classList.add("is-exiting");
    Sound.clear();
    setTimeout(() => {
      clearTimeEl.textContent = formatTime(state.elapsedSec);
      clearHintsEl.textContent = String(state.hintsUsed);
      showScreen("clear");
      Sound.updateEnvironment({ room: state.room, cleared: true });
    }, 620);
  }

  // ========== タイマー・ヒント・メニュー ==========
  function startTimer() {
    stopTimer();
    timerDisplay.textContent = formatTime(state.elapsedSec);
    timerHandle = setInterval(() => {
      state.elapsedSec += 1;
      timerDisplay.textContent = formatTime(state.elapsedSec);
    }, 1000);
  }

  function stopTimer() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  }

  const HINTS = [
    "壁掛け時計は18:02だが、下の点検札に「進み誤差 +2分」とある。実時刻 18:00 の直前に通過した便（17:58 上り・14時発 第3便）を付番規則で計算し、机の引き出し（3桁）を開けよう。",
    "引き出しの点検鏡（柄尻が四角凸）でホーム扉脇の保守具ボックスを開けよう。中の四角ボルトには真鍮通票の□穴が噛み合う。",
    "保守具ボックスで得た「駅務用改札鋏（凸型）」を机の入鋏確認ゲージに当てると、有効な通告券（3番線）が確定する。",
    "点検鏡を連動盤下部の暗い隙間にかざすと『設定値 ＝ 対象番線 ＋ 通票の角数』が映る。3番線 ＋ □穴(4角) ＝「7」を通票鎖錠器のノッチダイヤルに合わせよう。",
    "保守具ボックスの保安原則3行と構内配線図を照合すると、テコの鎖錠順は『青 → 赤 → 黄 → 白』だ。"
  ];

  function currentHintIndex() {
    if (!state.drawerUnlocked) return 0;
    if (!state.toolboxUnlocked || !state.plateUnbolted) return 1;
    if (!state.gaugeMatched) return 2;
    if (!state.tabletInserted || state.tabletDial !== TABLET_DIAL_ANSWER) return 3;
    return 4;
  }

  function renderHintModal() {
    const idx = currentHintIndex();
    modalTitle.textContent = `ヒント (${idx + 1}/${HINTS.length})`;
    modalBody.innerHTML = `<p style="margin:0;">${HINTS[idx]}</p>`;
    if (idx < HINTS.length - 1) {
      const actions = document.createElement("div");
      actions.className = "modal-actions";
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "minimal-btn primary";
      nextBtn.textContent = "次の手順のヒントを見る";
      nextBtn.addEventListener("click", () => {
        state.hintsUsed += 1;
        Sound.tap();
        const nextIdx = Math.min(idx + 1, HINTS.length - 1);
        modalTitle.textContent = `ヒント (${nextIdx + 1}/${HINTS.length})`;
        modalBody.innerHTML = `<p style="margin:0;">${HINTS[nextIdx]}</p>`;
        scheduleSave();
      });
      actions.appendChild(nextBtn);
      modalBody.appendChild(actions);
    }
    modalBackdrop.classList.remove("hidden");
    notifyDev();
  }

  function openMenuModal() {
    modalTitle.textContent = "メニュー";
    modalBody.innerHTML = `<div class="modal-actions" style="margin-top:0; flex-direction:column;">
      <button id="menu-title" class="minimal-btn" type="button">タイトルへ戻る</button>
      <button id="menu-reset" class="minimal-btn" type="button">最初からやり直す</button>
    </div>`;
    modalBackdrop.classList.remove("hidden");
    document.getElementById("menu-title").addEventListener("click", () => {
      modalBackdrop.classList.add("hidden");
      forceCloseAllZoom();
      stopTimer();
      flushSave();
      btnContinue.classList.remove("hidden");
      showScreen("title");
    });
    document.getElementById("menu-reset").addEventListener("click", () => {
      modalBackdrop.classList.add("hidden");
      clearSave();
      state = DEFAULT_STATE();
      gameScreen.classList.remove("is-exiting");
      forceCloseAllZoom();
      syncSceneImages();
      renderInventory();
      setRoom(1, false);
      startTimer();
      setMessage("午後6時02分。窓の外は夕暮れのホーム。まずは左右を見渡してみよう。");
    });
    notifyDev();
  }

  // ========== イベント結線 ==========
  btnStart.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    clearSave();
    state = DEFAULT_STATE();
    gameScreen.classList.remove("is-exiting");
    forceCloseAllZoom();
    syncSceneImages();
    renderInventory();
    setRoom(1, false);
    showScreen("game");
    startTimer();
    preloadBackground();
    setMessage("午後6時02分。窓の外は夕暮れのホーム。まずは左右を見渡してみよう。");
  });

  btnContinue.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    const saved = loadSave();
    state = saved || DEFAULT_STATE();
    gameScreen.classList.remove("is-exiting");
    forceCloseAllZoom();
    syncSceneImages();
    renderInventory();
    setRoom(state.room, false);
    showScreen("game");
    startTimer();
    preloadBackground();
  });

  function handleToggleMute() {
    Sound.toggleMute();
    syncMuteUI();
  }
  btnMute.addEventListener("click", handleToggleMute);
  btnTitleMute.addEventListener("click", handleToggleMute);

  btnHint.addEventListener("click", () => {
    Sound.tap();
    renderHintModal();
  });

  btnMenu.addEventListener("click", () => {
    Sound.tap();
    openMenuModal();
  });

  modalClose.addEventListener("click", () => { modalBackdrop.classList.add("hidden"); notifyDev(); });
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) { modalBackdrop.classList.add("hidden"); notifyDev(); }
  });

  navLeft.addEventListener("click", () => setRoom(state.room - 1, true));
  navRight.addEventListener("click", () => setRoom(state.room + 1, true));
  stageZoomCloseBar.addEventListener("click", () => { Sound.tap(); closeZoom(); });

  document.querySelectorAll(".scene-layer .hotspot").forEach((btn) => {
    btn.addEventListener("click", () => handleAction(btn.dataset.action));
  });

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `PM 6:02 の駅員室 — ESCAPED!\nTIME: ${formatTime(state.elapsedSec)} / HINT: ${state.hintsUsed}\n${PUBLIC_URL}\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/1802/";
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    clearSave();
    state = DEFAULT_STATE();
    gameScreen.classList.remove("is-exiting");
    forceCloseAllZoom();
    syncSceneImages();
    renderInventory();
    setRoom(1, false);
    showScreen("game");
    startTimer();
    setMessage("午後6時02分。窓の外は夕暮れのホーム。まずは左右を見渡してみよう。");
  });

  // ========== DEV連携API（devmode.js 互換・localhost+?dev=1のみ有効） ==========
  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    getRoomInfo: () => ({
      index: activeZoom ? `zoom:${activeZoom}` : ROOMS[state.room].index,
      name: activeZoom ? `拡大:${activeZoom}` : ROOMS[state.room].name,
      sceneId: activeZoom ? "stage-zoom" : ROOMS[state.room].sceneId
    }),
    buildQuickActions: (container) => {
      if (!container) return;
      container.innerHTML = "";
      const actions = [
        { label: "引き出し645", run: () => { state.drawerDigits = [...DRAWER_ANSWER]; state.drawerUnlocked = true; setRoom(0, false); openZoom("drawer"); } },
        { label: "全道具(鍵除)", run: () => { state.drawerUnlocked = true; state.mirrorTaken = true; state.tabletTaken = true; state.toolboxUnlocked = true; state.punchTaken = true; ["inspection_mirror", "brass_tablet", "ticket_punch"].forEach(addItem); } },
        { label: "3番線特定", run: () => { state.gaugeMatched = true; state.plateUnbolted = true; state.sawRulePlate = true; state.sawMirrorPlate = true; setRoom(0, false); openZoom("gauge"); } },
        { label: "連動完了", run: () => { state.tabletInserted = true; state.tabletDial = 7; state.leverStep = 4; state.panelLocked = true; removeItem("brass_tablet"); syncSceneImages(); setRoom(0, false); openZoom("keybox"); } },
        { label: "クリア", run: () => triggerClear() },
        { label: "SE:breaker", run: () => Sound.breaker() },
        { label: "SE:trip", run: () => Sound.trip() },
        { label: "SE:unlock", run: () => Sound.unlock() },
        { label: "SE:clear", run: () => Sound.clear() }
      ];
      actions.forEach((a) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = a.label;
        b.addEventListener("click", () => { Sound.startExperience(); a.run(); });
        container.appendChild(b);
      });
    },
    onContextChange: null
  };

  // 初期表示
  const existingSave = loadSave();
  if (existingSave && !existingSave.cleared) {
    btnContinue.classList.remove("hidden");
  }
  syncMuteUI();
  showScreen("title");
})();
