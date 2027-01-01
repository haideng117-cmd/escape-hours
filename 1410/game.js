(() => {
  const STORAGE_KEY = "weekly_1410_archive_save_v2";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  // 特別点検対象書『日本建築構造図譜』（524 / タ / 2）
  // 登録番号 No. 04-83（下2桁: 83） + 最終点検日 10/14(火) 14:00 の湿度（56%） = 8356
  const KEYBOX_CODE = "8356";

  const ROOM_NAMES = ["カード目録・作業台", "移動書架", "防火扉・閲覧机"];
  const SCENE_IDS = ["scene-catalog", "scene-stacks", "scene-door"];

  const DRUM_DAYS = [
    { date: "10/13", jp: "月曜日", en: "MON", img: "assets/zoom-hygro-drum-0.webp?v=2" },
    { date: "10/14", jp: "火曜日", en: "TUE", img: "assets/zoom-hygro-drum-1.webp?v=2" },
    { date: "10/15", jp: "水曜日", en: "WED", img: "assets/zoom-hygro-drum-2.webp?v=2" },
    { date: "10/16", jp: "木曜日", en: "THU", img: "assets/zoom-hygro-drum-3.webp?v=2" }
  ];

  const ZOOM_LABELS = {
    catalog: "木製カード目録",
    catalogBook: "目録カード（タ – ハ）",
    catalogAdmin: "目録カード（書庫管理）",
    ndc: "NDC分類一覧表",
    trash: "ゴミ箱",
    aisle1: "通路1（0–2類）",
    handle1: "第1移動書架ハンドル",
    rail: "第2移動書架 床レール",
    aisle2: "通路2（5類書棚）",
    aisle2Top: "5類 最上段",
    hygro: "自記温湿度計",
    hygroDrum: "記録ドラム",
    desk: "閲覧机（特別点検票）",
    keybox: "非常鍵保管ボックス"
  };

  const ITEM_DEFS = {
    brassRod: {
      id: "brassRod",
      name: "真鍮の押さえ棒",
      inspectable: true,
      desc: "木製カード目録の引き出しから抜き取った細長い真鍮棒。狭い隙間にも差し込めそうだ。",
      img: "assets/item-brass-rod.webp"
    },
    kickstool: {
      id: "kickstool",
      name: "キックスツール",
      inspectable: true,
      desc: "書庫備え付けの丸型踏み台。体重を掛けると固定され、高い段の本にも手が届く。",
      img: "assets/item-kickstool.webp"
    },
    book524: {
      id: "book524",
      name: "日本建築構造図譜",
      inspectable: true,
      openOnFirstClick: true,
      inspectDocImg: "assets/doc-book-endpaper.webp?v=2",
      desc: "請求記号 524 / タ / 2 の蔵書。見返しに返却・点検記録票（最終点検 10.14(火) 14:00）と図書カード（登録番号 No. 04-83）が収められている。",
      img: "assets/item-book524.webp"
    },
    emergencyKey: {
      id: "emergencyKey",
      name: "書庫非常鍵",
      inspectable: true,
      desc: "非常鍵保管ボックスから取り出した真鍮のマスターキー。防火扉の鍵穴に合いそうだ。",
      img: "assets/item-emergency-key.webp"
    }
  };

  // 段階プリロード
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

  const TIER1_IMAGES = [
    "assets/scene-catalog-stool.webp",
    "assets/scene-stacks-pos1.webp?v=2",
    "assets/scene-door.webp"
  ];

  const TIER2_IMAGES = [
    "assets/scene-catalog-nostool.webp",
    "assets/scene-stacks-pos2.webp?v=2",
    "assets/scene-stacks-pos2-clear.webp?v=2",
    "assets/scene-stacks-pos2-stool.webp?v=2",
    "assets/scene-stacks-pos2-clear-stool.webp?v=2",
    "assets/scene-stacks-pos3.webp?v=2",
    "assets/zoom-catalog-closed.webp",
    "assets/zoom-catalog-book.webp",
    "assets/zoom-catalog-admin-locked.webp",
    "assets/zoom-catalog-admin-pulled.webp",
    "assets/zoom-ndc.webp",
    "assets/zoom-trash.webp",
    "assets/zoom-aisle1.webp",
    "assets/zoom-handle1-locked.webp",
    "assets/zoom-handle1-unlocked.webp",
    "assets/zoom-rail-jammed.webp",
    "assets/zoom-rail-clear.webp",
    "assets/zoom-aisle2-low.webp",
    "assets/zoom-aisle2-stool.webp",
    "assets/zoom-aisle2-top.webp",
    "assets/zoom-aisle2-top-taken.webp",
    "assets/zoom-hygro-closed.webp",
    "assets/zoom-hygro-open.webp",
    "assets/zoom-hygro-drum-0.webp?v=2",
    "assets/zoom-hygro-drum-1.webp?v=2",
    "assets/zoom-hygro-drum-2.webp?v=2",
    "assets/zoom-hygro-drum-3.webp?v=2",
    "assets/zoom-desk.webp",
    "assets/doc-book-endpaper.webp?v=2",
    "assets/zoom-keybox-closed.webp",
    "assets/zoom-keybox-open.webp",
    "assets/zoom-keybox-empty.webp",
    "assets/dial-strip.webp",
    "assets/item-brass-rod.webp",
    "assets/item-kickstool.webp",
    "assets/item-book524.webp",
    "assets/item-emergency-key.webp"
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
    setTimeout(pump, 180);
  }

  function createInitialState() {
    return {
      room: 0,
      inventory: [],
      selectedItem: null,
      deskRead: false,
      catalogBookRead: false,
      brassRodTaken: false,
      kickstoolTaken: false,
      // 移動書架: aislePos = 1 (初期) | 2 (5類) | 3 (最奥壁面)
      aislePos: 1,
      handle1Unlocked: false,
      railCleared: false,
      stoolPlaced: false,
      book524Taken: false,
      book524Inspected: false,
      hygroOpen: false,
      hygroDayIndex: 3, // 初期は 10/16 木曜日 (THU 14:10)
      dialDigits: [0, 0, 0, 0],
      keyboxUnlocked: false,
      keyTaken: false,
      elapsedSec: 0,
      hintsUsed: 0,
      unlockedHints: [],
      cleared: false
    };
  }

  let state = createInitialState();
  let timerInterval = null;
  let activeZoom = null;
  let dialErrorTimer = null;
  let dialUnlockTimer = null;

  const titleScreen = document.getElementById("title-screen");
  const gameScreen = document.getElementById("game-screen");
  const clearScreen = document.getElementById("clear-screen");
  const btnStart = document.getElementById("btn-start");
  const btnContinue = document.getElementById("btn-continue");
  const btnMute = document.getElementById("btn-mute");
  const btnHint = document.getElementById("btn-hint");
  const btnMenu = document.getElementById("btn-menu");
  const btnShare = document.getElementById("btn-share");
  const btnReplay = document.getElementById("btn-replay");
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
  const stageZoomBack = document.getElementById("stage-zoom-back");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");
  const imgSceneCatalog = document.getElementById("img-scene-catalog");
  const imgSceneStacks = document.getElementById("img-scene-stacks");
  const hsKickstool = document.getElementById("hs-kickstool");
  const stacksHotspotsEl = document.getElementById("stacks-hotspots");

  let saveTimer = null;
  function saveStateNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function saveState() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveStateNow, 220);
  }

  // P2-17: リロード／離脱直前の未保存データを確実に書き出す
  window.addEventListener("pagehide", saveStateNow);

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const merged = { ...createInitialState(), ...parsed };
      if (!Array.isArray(merged.inventory)) merged.inventory = [];
      merged.inventory = merged.inventory.filter((id) => Boolean(ITEM_DEFS[id]));
      if (merged.selectedItem && !ITEM_DEFS[merged.selectedItem]) merged.selectedItem = null;
      if (!Array.isArray(merged.unlockedHints)) merged.unlockedHints = [];
      if (!Array.isArray(merged.dialDigits) || merged.dialDigits.length !== 4) merged.dialDigits = [0, 0, 0, 0];
      return merged;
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

  function showScreen(target) {
    [titleScreen, gameScreen, clearScreen].forEach((el) => el.classList.remove("active"));
    target.classList.add("active");
    notifyDevContext();
  }

  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      // P0-6 & P2-17: タブ非表示中は計測を止め、10秒ごとに自動保存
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
    const show = Boolean(saved && !saved.cleared && (saved.elapsedSec > 0 || saved.inventory.length > 0));
    btnContinue.classList.toggle("hidden", !show);
  }

  let renderedAislePos = null;
  function renderStacksHotspots() {
    if (renderedAislePos === state.aislePos) return;
    renderedAislePos = state.aislePos;
    stacksHotspotsEl.innerHTML = "";

    // P0-1: 通路2の露出レール全体〜第2書架左下車輪を確実にカバーし、aisle2と干渉しないよう分離
    const defs =
      state.aislePos === 1
        ? [
            { action: "aisle1", devId: "S1", label: "通路1（0–2類）", style: "left:16%; top:14%; width:32%; height:72%;" },
            { action: "handle1", devId: "S2", label: "第1移動書架ハンドル", style: "left:51%; top:30%; width:20%; height:44%;" },
            { action: "handle2", devId: "S3", label: "第2移動書架ハンドル", style: "left:74%; top:30%; width:20%; height:44%;" }
          ]
        : state.aislePos === 2
        ? [
            { action: "handle1", devId: "S2", label: "第1移動書架ハンドル", style: "left:19%; top:30%; width:20%; height:44%;" },
            { action: "aisle2", devId: "S4", label: "通路2（5類書棚）", style: "left:41%; top:14%; width:30%; height:68%;" },
            { action: "handle2", devId: "S3", label: "第2移動書架ハンドル", style: "left:74%; top:30%; width:20%; height:44%;" },
            { action: "rail", devId: "S5", label: "床レール（第2移動書架）", style: "left:40%; top:83%; width:46%; height:15%;" }
          ]
        : [
            { action: "handle1", devId: "S2", label: "第1移動書架ハンドル", style: "left:19%; top:30%; width:20%; height:44%;" },
            { action: "handle2", devId: "S3", label: "第2移動書架ハンドル", style: "left:42%; top:30%; width:20%; height:44%;" },
            { action: "rail", devId: "S5", label: "床レール", style: "left:41%; top:83%; width:46%; height:15%;" },
            { action: "hygro", devId: "S6", label: "自記温湿度計", style: "left:76%; top:34%; width:21%; height:28%;" }
          ];

    defs.forEach((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotspot";
      btn.dataset.action = d.action;
      btn.dataset.devId = d.devId;
      btn.dataset.devLabel = d.label;
      btn.setAttribute("aria-label", d.label);
      btn.style.cssText = d.style;
      btn.addEventListener("click", () => handleHotspot(d.action));
      stacksHotspotsEl.appendChild(btn);
    });
  }

  function getPos2SceneSrc() {
    if (state.railCleared && state.stoolPlaced) return "assets/scene-stacks-pos2-clear-stool.webp?v=2";
    if (state.railCleared) return "assets/scene-stacks-pos2-clear.webp?v=2";
    if (state.stoolPlaced) return "assets/scene-stacks-pos2-stool.webp?v=2";
    return "assets/scene-stacks-pos2.webp?v=2";
  }

  function syncWideScenes() {
    const catSrc = state.kickstoolTaken
      ? "assets/scene-catalog-nostool.webp"
      : "assets/scene-catalog-stool.webp";
    if (!imgSceneCatalog.src.endsWith(catSrc)) imgSceneCatalog.src = catSrc;
    hsKickstool.classList.toggle("hidden", state.kickstoolTaken);

    const stackSrc =
      state.aislePos === 1
        ? "assets/scene-stacks-pos1.webp?v=2"
        : state.aislePos === 2
        ? getPos2SceneSrc()
        : "assets/scene-stacks-pos3.webp?v=2";
    if (!imgSceneStacks.src.endsWith(stackSrc)) imgSceneStacks.src = stackSrc;
    renderStacksHotspots();
  }

  function updateRoomView() {
    SCENE_IDS.forEach((id, idx) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("active", idx === state.room);
    });
    roomDots.querySelectorAll(".dot").forEach((d, idx) => {
      d.classList.toggle("active", idx === state.room);
    });
    roomLabelEl.textContent = activeZoom
      ? (ZOOM_LABELS[activeZoom] || ROOM_NAMES[state.room])
      : ROOM_NAMES[state.room];
    stageNav.classList.toggle("is-zoomed", Boolean(activeZoom));
    syncWideScenes();
    Sound.updateEnvironment({ room: state.room, aislePos: state.aislePos, cleared: state.cleared });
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
            if (def.openOnFirstClick) {
              inspectItem(itemId);
            } else {
              setMessage(`「${def.name}」を選択中。もう一度タップすると詳しく見られる。`);
            }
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
    if (itemId === "book524") {
      state.book524Inspected = true;
      saveState();
      Sound.paper();
    }
    const imgHtml = def.inspectDocImg
      ? `<img class="item-inspect-doc" src="${def.inspectDocImg}" alt="${def.name}" />`
      : `<img class="item-inspect-img" src="${def.img}" alt="${def.name}" />`;
    openModal(def.name, `${imgHtml}<p style="margin:0;">${def.desc}</p>`);
  }

  // モーダル
  function openModal(title, htmlContent) {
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

  // ========== ステージ内シームレス拡大ビュー ==========
  function clearDialTimers() {
    if (dialErrorTimer) { clearTimeout(dialErrorTimer); dialErrorTimer = null; }
    if (dialUnlockTimer) { clearTimeout(dialUnlockTimer); dialUnlockTimer = null; }
  }

  function forceCloseZoom() {
    clearDialTimers();
    activeZoom = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    stageZoomContent.innerHTML = "";
    updateRoomView();
  }

  function openZoom(zoomId) {
    clearDialTimers();
    activeZoom = zoomId;
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    renderZoom(zoomId);
    updateRoomView();
  }

  function closeZoom() {
    if (!activeZoom) return;
    clearDialTimers();
    if (activeZoom === "catalogBook" || activeZoom === "catalogAdmin") {
      Sound.drawer();
      openZoom("catalog");
      return;
    }
    if (activeZoom === "aisle2Top") {
      Sound.move();
      openZoom("aisle2");
      return;
    }
    if (activeZoom === "hygroDrum") {
      Sound.move();
      openZoom("hygro");
      return;
    }
    forceCloseZoom();
  }

  stageZoomBack.addEventListener("click", () => {
    Sound.tap();
    closeZoom();
  });

  function renderZoom(zoomId) {
    stageZoomContent.innerHTML = "";

    if (zoomId === "catalog") {
      warmImages([
        "assets/zoom-catalog-book.webp",
        "assets/zoom-catalog-admin-locked.webp",
        "assets/zoom-catalog-admin-pulled.webp"
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-catalog-closed.webp" alt="木製カード目録" draggable="false" />
        <button class="zoom-hit" data-drawer="asa" style="left:4%; top:5%; width:44%; height:43%;" aria-label="ア–サの引き出し"></button>
        <button class="zoom-hit" data-drawer="taha" style="left:52%; top:5%; width:44%; height:43%;" aria-label="タ–ハの引き出し"></button>
        <button class="zoom-hit" data-drawer="mawa" style="left:4%; top:53%; width:44%; height:43%;" aria-label="マ–ワの引き出し"></button>
        <button class="zoom-hit" data-drawer="admin" style="left:52%; top:53%; width:44%; height:43%;" aria-label="書庫管理の引き出し"></button>
      `;
      box.querySelector('[data-drawer="asa"]').addEventListener("click", () => {
        Sound.drawer();
        setMessage("ア行〜サ行の図書目録だ。探している本は別の行にありそうだ。");
      });
      box.querySelector('[data-drawer="taha"]').addEventListener("click", () => {
        Sound.drawer();
        state.catalogBookRead = true;
        saveState();
        openZoom("catalogBook");
        setMessage("「タ–ハ」の目録を引いた。『日本建築構造図譜』（524 / タ / 2・5類最上段）のカードが見つかった。");
      });
      box.querySelector('[data-drawer="mawa"]').addEventListener("click", () => {
        Sound.drawer();
        setMessage("マ行〜ワ行の図書目録だ。対象の本はここには入っていない。");
      });
      box.querySelector('[data-drawer="admin"]').addEventListener("click", () => {
        Sound.drawer();
        openZoom("catalogAdmin");
        if (state.brassRodTaken) {
          setMessage("非常鍵4桁：前半2桁＝特別点検書の登録番号下2桁、後半2桁＝最終点検日14:00の書庫湿度（%）。");
        } else {
          setMessage("「書庫管理」の引き出しだ。正面のカードに「裏面参照（押さえ棒固定）」と記されている。");
        }
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "catalogBook") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-catalog-book.webp" alt="図書目録カード（タ–ハ）" draggable="false" />
        <button class="zoom-hit" data-part="card" style="left:16%; top:20%; width:68%; height:55%;" aria-label="図書目録カード"></button>
      `;
      box.querySelector('[data-part="card"]').addEventListener("click", () => {
        Sound.paper();
        setMessage("『日本建築構造図譜』／高橋 誠一。請求記号「524 / タ / 2」（地下閉架書庫 5類・最上段）。");
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "catalogAdmin") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const imgSrc = state.brassRodTaken
        ? "assets/zoom-catalog-admin-pulled.webp"
        : "assets/zoom-catalog-admin-locked.webp";
      box.innerHTML = `
        <img id="img-zoom-admin" class="zoom-photo-img" src="${imgSrc}" alt="書庫管理カード" draggable="false" />
        <button class="zoom-hit" data-part="card" style="left:18%; top:12%; width:64%; height:48%;" aria-label="管理カード"></button>
        <button class="zoom-hit" data-part="rod" style="left:38%; top:60%; width:24%; height:36%;" aria-label="真鍮の押さえ棒"></button>
      `;
      const imgEl = box.querySelector("#img-zoom-admin");
      box.querySelector('[data-part="card"]').addEventListener("click", () => {
        Sound.paper();
        if (!state.brassRodTaken) {
          setMessage("「裏面参照」とあるが、真鍮の押さえ棒がカードの下穴を貫通していて引き抜けない。");
        } else {
          setMessage("非常鍵4桁：前半2桁＝特別点検書の登録番号下2桁、後半2桁＝最終点検日14:00の書庫湿度（%）。");
        }
      });
      box.querySelector('[data-part="rod"]').addEventListener("click", () => {
        if (!state.brassRodTaken) {
          Sound.dial();
          setTimeout(() => Sound.pickup(), 120);
          state.brassRodTaken = true;
          addItem("brassRod");
          imgEl.src = "assets/zoom-catalog-admin-pulled.webp";
          // P1-13: 抜いた直後に4桁規定もすぐ読めるメッセージにする
          setMessage("「真鍮の押さえ棒」を引き抜いた。裏面には『前半2桁：点検書の登録番号下2桁／後半2桁：最終点検日14:00の書庫湿度(%)』とある。");
        } else {
          Sound.tap();
          setMessage("押さえ棒を抜いた跡の丸穴が空いている。");
        }
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "ndc") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      // P1-13: タップで文字要約を再確認可能に
      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-ndc.webp" alt="NDC分類一覧表" draggable="false" />
        <button class="zoom-hit" data-part="board" style="left:10%; top:10%; width:80%; height:80%;" aria-label="NDC分類一覧表を読む"></button>
      `;
      box.querySelector('[data-part="board"]').addEventListener("click", () => {
        Sound.tap();
        setMessage("NDC分類：0–2類（固定書架）、3–5類（第1移動書架／5＝技術・工学・建築）、6–9類（第2移動書架）。");
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "trash") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `<img class="zoom-photo-img" src="assets/zoom-trash.webp" alt="ゴミ箱" draggable="false" />`;
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "aisle1") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      box.innerHTML = `<img class="zoom-photo-img" src="assets/zoom-aisle1.webp" alt="通路1（0–2類）" draggable="false" />`;
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "handle1") {
      warmImages(["assets/zoom-handle1-locked.webp", "assets/zoom-handle1-unlocked.webp"]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const src = state.handle1Unlocked
        ? "assets/zoom-handle1-unlocked.webp"
        : "assets/zoom-handle1-locked.webp";
      box.innerHTML = `
        <img id="img-zoom-handle1" class="zoom-photo-img" src="${src}" alt="第1移動書架ハンドル" draggable="false" />
        <button class="zoom-hit" data-part="wheel" style="left:20%; top:20%; width:60%; height:74%;" aria-label="回転ハンドルを回す"></button>
        <button class="zoom-hit" data-part="lock" style="left:41%; top:46%; width:18%; height:22%; z-index:11;" aria-label="安全ロック解除"></button>
      `;
      const imgEl = box.querySelector("#img-zoom-handle1");

      const turnWheel = () => {
        if (!state.handle1Unlocked) {
          Sound.doorLocked();
          setMessage("ハンドル中央の赤い安全ロックが掛かっていて回らない。");
          return;
        }
        if (state.aislePos === 3) {
          Sound.doorLocked();
          setMessage("第2移動書架が右を塞いでいる。先に第2移動書架を右へ戻そう。");
          return;
        }
        // P1-8: 通路2にキックスツールを置いたままでは移動させない
        if (state.aislePos === 2 && state.stoolPlaced) {
          Sound.doorLocked();
          setMessage("通路2にキックスツールが置かれたままだ。ぶつからないよう先に片付けよう。");
          return;
        }
        Sound.stackRoll();
        state.aislePos = state.aislePos === 1 ? 2 : 1;
        saveState();
        const msg =
          state.aislePos === 2
            ? "第1移動書架を左へ寄せた。中央に「5類」の通路2が開いた。"
            : "第1移動書架を右へ戻し、通路1を開いた。";
        forceCloseZoom();
        setMessage(msg);
      };

      // P1-10: 一度解除（緑）したら中央再タップで再施錠せず、そのままハンドル回転へ繋げる
      box.querySelector('[data-part="lock"]').addEventListener("click", (e) => {
        e.stopPropagation();
        if (!state.handle1Unlocked) {
          Sound.lockToggle();
          state.handle1Unlocked = true;
          imgEl.src = "assets/zoom-handle1-unlocked.webp";
          saveState();
          setMessage("安全ロックを解除した（緑）。ハンドルをタップすると書架を動かせる。");
        } else {
          turnWheel();
        }
      });
      box.querySelector('[data-part="wheel"]').addEventListener("click", turnWheel);
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "rail") {
      warmImages(["assets/zoom-rail-jammed.webp", "assets/zoom-rail-clear.webp"]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const src = state.railCleared ? "assets/zoom-rail-clear.webp" : "assets/zoom-rail-jammed.webp";
      // P1-13: 判定を広く確保（15%..85%, 18%..82%）
      box.innerHTML = `
        <img id="img-zoom-rail" class="zoom-photo-img" src="${src}" alt="床レール" draggable="false" />
        <button class="zoom-hit" data-part="jam" style="left:15%; top:18%; width:70%; height:64%;" aria-label="レール溝の詰まり"></button>
      `;
      const imgEl = box.querySelector("#img-zoom-rail");
      box.querySelector('[data-part="jam"]').addEventListener("click", () => {
        if (state.railCleared) {
          Sound.tap();
          setMessage("レール溝の異物は取り除かれている。第2移動書架のハンドルを回せば左へ動くはずだ。");
          return;
        }
        if (state.selectedItem === "brassRod") {
          Sound.metalClink();
          setTimeout(() => Sound.slide(), 140);
          state.railCleared = true;
          state.selectedItem = null;
          renderInventory();
          saveState();
          imgEl.src = "assets/zoom-rail-clear.webp";
          setMessage("真鍮の押さえ棒を差し込み、レール溝に噛んでいた曲がったブックエンドを押し出した。");
        } else {
          Sound.metalClink();
          setMessage("曲がった金属製ブックエンドが狭いレール溝に深く噛み込んでいる。細長い金属棒があれば押し出せそうだ。");
        }
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "aisle2") {
      warmImages([
        "assets/zoom-aisle2-low.webp",
        "assets/zoom-aisle2-stool.webp",
        "assets/zoom-aisle2-top.webp",
        "assets/zoom-aisle2-top-taken.webp"
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const src = state.stoolPlaced ? "assets/zoom-aisle2-stool.webp" : "assets/zoom-aisle2-low.webp";
      box.innerHTML = `
        <img id="img-zoom-aisle2" class="zoom-photo-img" src="${src}" alt="通路2（5類書棚）" draggable="false" />
        <button class="zoom-hit" data-part="top" style="left:5%; top:12%; width:90%; height:24%;" aria-label="5類 最上段"></button>
        <button class="zoom-hit" data-part="floor" style="left:26%; top:68%; width:48%; height:30%;" aria-label="書棚前の床・キックスツール"></button>
      `;
      const imgEl = box.querySelector("#img-zoom-aisle2");

      const placeStool = () => {
        Sound.slide();
        state.stoolPlaced = true;
        removeItem("kickstool");
        imgEl.src = "assets/zoom-aisle2-stool.webp";
        setMessage("キックスツールを5類書棚の前に置いた。最上段をタップすると乗って調べられる（床のスツールをタップすると片付けられる）。");
      };

      // P0-4: キックスツール選択中に最上段をタップしてもそのまま設置できるようにする
      box.querySelector('[data-part="top"]').addEventListener("click", () => {
        if (!state.stoolPlaced) {
          if (state.selectedItem === "kickstool") {
            placeStool();
            return;
          }
          Sound.tap();
          setMessage("5類の最上段だ。高すぎて床からでは手が届かない。");
          return;
        }
        Sound.move();
        openZoom("aisle2Top");
        setMessage(
          state.book524Taken
            ? "キックスツールに乗って最上段を見ている。524の棚は空いている。"
            : "キックスツールに乗って最上段に手が届いた。521〜526の建築資料が並んでいる。"
        );
      });

      // P1-8: スツール設置後は床のスツールをタップして回収（片付け）可能にする
      box.querySelector('[data-part="floor"]').addEventListener("click", () => {
        if (!state.stoolPlaced) {
          if (state.selectedItem === "kickstool") {
            placeStool();
          } else {
            Sound.tap();
            setMessage("書棚の前の床だ。高い段に届く踏み台があればここに置けそうだ。");
          }
        } else {
          Sound.pickup();
          state.stoolPlaced = false;
          addItem("kickstool");
          state.selectedItem = null;
          renderInventory();
          saveState();
          imgEl.src = "assets/zoom-aisle2-low.webp";
          setMessage("キックスツールを片付けて手元に戻した。これで移動書架を動かせる。");
        }
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "aisle2Top") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const src = state.book524Taken
        ? "assets/zoom-aisle2-top-taken.webp"
        : "assets/zoom-aisle2-top.webp";
      box.innerHTML = `
        <img id="img-zoom-top" class="zoom-photo-img" src="${src}" alt="5類 最上段" draggable="false" />
        <button class="zoom-hit" data-book="other" style="left:10%; top:22%; width:38%; height:66%;" aria-label="521–523の蔵書"></button>
        <button class="zoom-hit" data-book="524" style="left:49%; top:21%; width:15%; height:67%;" aria-label="524 / タ / 2 日本建築構造図譜"></button>
        <button class="zoom-hit" data-book="other2" style="left:64%; top:22%; width:25%; height:66%;" aria-label="525–526の蔵書"></button>
      `;
      const imgEl = box.querySelector("#img-zoom-top");
      box.querySelector('[data-book="524"]').addEventListener("click", () => {
        if (state.book524Taken) {
          Sound.tap();
          setMessage("『日本建築構造図譜』を抜き取った空きスペースだ。");
          return;
        }
        Sound.pickup();
        setTimeout(() => Sound.paper(), 150);
        state.book524Taken = true;
        addItem("book524");
        imgEl.src = "assets/zoom-aisle2-top-taken.webp";
        setMessage("『日本建築構造図譜』（524 / タ / 2）を抜き取った。アイテム欄から開いて見返しを調べられる。");
      });
      const onOther = () => {
        Sound.paper();
        setMessage("別の建築資料だ。特別点検の対象書ではない。");
      };
      box.querySelector('[data-book="other"]').addEventListener("click", onOther);
      box.querySelector('[data-book="other2"]').addEventListener("click", onOther);
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "hygro") {
      warmImages([
        "assets/zoom-hygro-closed.webp",
        "assets/zoom-hygro-open.webp",
        "assets/zoom-hygro-drum-0.webp?v=2",
        "assets/zoom-hygro-drum-1.webp?v=2",
        "assets/zoom-hygro-drum-2.webp?v=2",
        "assets/zoom-hygro-drum-3.webp?v=2"
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const src = state.hygroOpen ? "assets/zoom-hygro-open.webp" : "assets/zoom-hygro-closed.webp";
      // P2-15: clasp 判定をスマホ44px以上に拡大
      box.innerHTML = `
        <img id="img-zoom-hygro" class="zoom-photo-img" src="${src}" alt="自記温湿度計" draggable="false" />
        <button class="zoom-hit" data-part="drum" style="left:25%; top:20%; width:33%; height:46%;" aria-label="記録ドラム"></button>
        <button class="zoom-hit" data-part="clasp" style="left:57%; top:58%; width:19%; height:20%;" aria-label="アクリルカバー留め金"></button>
      `;
      const imgEl = box.querySelector("#img-zoom-hygro");
      const openCover = () => {
        Sound.lockToggle();
        setTimeout(() => Sound.drawer(), 120);
        state.hygroOpen = true;
        saveState();
        imgEl.src = "assets/zoom-hygro-open.webp";
        setMessage("真鍮の留め金を外してアクリルカバーを開けた。記録ドラムをタップすると拡大して回せる。");
      };
      box.querySelector('[data-part="clasp"]').addEventListener("click", () => {
        if (!state.hygroOpen) {
          openCover();
        } else {
          Sound.tap();
          setMessage("アクリルカバーはすでに外してある。");
        }
      });
      box.querySelector('[data-part="drum"]').addEventListener("click", () => {
        if (!state.hygroOpen) {
          openCover();
          return;
        }
        Sound.move();
        openZoom("hygroDrum");
        const cur = DRUM_DAYS[state.hygroDayIndex];
        setMessage(`自記温湿度計の記録ドラム（${cur.date} ${cur.jp}）。ドラムの左右をタップして過去日の記録へ回せる。`);
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "hygroDrum") {
      // P1-9: 非ダイジェティックな下部HTMLバーを廃止し、ドラム直接タップ＋控えめな左右矢印のみに整理
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      const cur = DRUM_DAYS[state.hygroDayIndex];
      box.innerHTML = `
        <img id="img-hygro-drum" class="zoom-photo-img" src="${cur.img}" alt="自記温湿度計 記録ドラム" draggable="false" />
        <button class="zoom-hit" data-dir="-1" style="left:16%; top:18%; width:26%; height:62%;" aria-label="前日側へ回す"></button>
        <button class="zoom-hit" data-dir="1" style="left:43%; top:18%; width:26%; height:62%;" aria-label="翌日側へ回す"></button>
        <button id="btn-drum-prev" class="drum-arrow prev" type="button" aria-label="前日側へ回す">‹</button>
        <button id="btn-drum-next" class="drum-arrow next" type="button" aria-label="翌日側へ回す">›</button>
      `;
      const imgEl = box.querySelector("#img-hygro-drum");
      const btnPrev = box.querySelector("#btn-drum-prev");
      const btnNext = box.querySelector("#btn-drum-next");

      const syncDrum = () => {
        const d = DRUM_DAYS[state.hygroDayIndex];
        imgEl.src = d.img;
        btnPrev.disabled = state.hygroDayIndex <= 0;
        btnNext.disabled = state.hygroDayIndex >= DRUM_DAYS.length - 1;
      };
      syncDrum();

      const rotateDrum = (delta) => {
        const next = state.hygroDayIndex + delta;
        if (next < 0 || next >= DRUM_DAYS.length) {
          Sound.tap();
          return;
        }
        Sound.dial();
        state.hygroDayIndex = next;
        saveState();
        syncDrum();
        const d = DRUM_DAYS[state.hygroDayIndex];
        setMessage(`記録ドラムを回して「${d.date} ${d.jp}（${d.en}）」の記録面を正面に合わせた。`);
      };

      btnPrev.addEventListener("click", () => rotateDrum(-1));
      btnNext.addEventListener("click", () => rotateDrum(1));
      box.querySelector('[data-dir="-1"]').addEventListener("click", () => rotateDrum(-1));
      box.querySelector('[data-dir="1"]').addEventListener("click", () => rotateDrum(1));
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "desk") {
      const box = document.createElement("div");
      box.className = "zoom-photo-box";
      // P1-13: タップで点検票テキストを再表示可能に
      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-desk.webp" alt="閲覧机の特別点検票" draggable="false" />
        <button class="zoom-hit" data-part="slip" style="left:16%; top:10%; width:54%; height:80%;" aria-label="特別点検票を読む"></button>
      `;
      box.querySelector('[data-part="slip"]').addEventListener("click", () => {
        Sound.paper();
        setMessage("特別点検票：対象書名『日本建築構造図譜』／著者 高橋 誠一。請求記号はカード目録より照合。");
      });
      stageZoomContent.appendChild(box);
      return;
    }

    if (zoomId === "keybox") {
      warmImages([
        "assets/zoom-keybox-closed.webp",
        "assets/zoom-keybox-open.webp",
        "assets/zoom-keybox-empty.webp",
        "assets/dial-strip.webp"
      ]);
      const box = document.createElement("div");
      box.className = "zoom-photo-box";

      if (state.keyboxUnlocked) {
        const src = state.keyTaken ? "assets/zoom-keybox-empty.webp" : "assets/zoom-keybox-open.webp";
        box.innerHTML = `
          <img id="img-zoom-keybox" class="zoom-photo-img" src="${src}" alt="非常鍵保管ボックス（開）" draggable="false" />
          <button class="zoom-hit" data-part="key" style="left:38%; top:26%; width:24%; height:44%;" aria-label="書庫非常鍵"></button>
        `;
        const imgEl = box.querySelector("#img-zoom-keybox");
        box.querySelector('[data-part="key"]').addEventListener("click", () => {
          if (state.keyTaken) {
            Sound.tap();
            setMessage("ボックスの中は空だ。");
            return;
          }
          Sound.pickup();
          state.keyTaken = true;
          addItem("emergencyKey");
          imgEl.src = "assets/zoom-keybox-empty.webp";
          setMessage("「書庫非常鍵」を手に入れた。これで防火扉を開けられる。");
        });
        stageZoomContent.appendChild(box);
        return;
      }

      // P0-5: 写真質感スプライト＋4等分密着タッチ＋上半分(-1)/下半分(+1)回転＋広幅ラッチ
      const slotsHtml = [0, 1, 2, 3].map((i) => {
        const d = state.dialDigits[i];
        const posPct = (d / 9) * 100;
        return `
          <div class="dial-slot" data-idx="${i}">
            <div class="dial-drum-sprite" style="background-position: 0% ${posPct.toFixed(4)}%;"></div>
            <button class="dial-half up" type="button" data-idx="${i}" data-delta="-1" aria-label="${i + 1}桁目を戻す"></button>
            <button class="dial-half down" type="button" data-idx="${i}" data-delta="1" aria-label="${i + 1}桁目を進める"></button>
          </div>
        `;
      }).join("");

      box.innerHTML = `
        <img class="zoom-photo-img" src="assets/zoom-keybox-closed.webp" alt="非常鍵保管ボックス" draggable="false" />
        <div class="dial-row" id="keybox-dials">${slotsHtml}</div>
        <button class="zoom-hit" data-part="latch" style="left:71%; top:35%; width:14%; height:33%;" aria-label="解錠ラッチ"></button>
      `;

      const slotEls = Array.from(box.querySelectorAll(".dial-slot"));
      const tryUnlock = (fromLatch) => {
        const code = state.dialDigits.join("");
        if (code === KEYBOX_CODE) {
          clearDialTimers();
          Sound.unlock();
          state.keyboxUnlocked = true;
          saveState();
          renderZoom("keybox");
          setMessage("カチリと音がして非常鍵保管ボックスの扉が開いた。中に真鍮の非常鍵が掛かっている。");
          return true;
        }
        if (fromLatch) {
          Sound.error();
          slotEls.forEach((s) => s.classList.add("is-error"));
          clearDialTimers();
          dialErrorTimer = setTimeout(() => {
            slotEls.forEach((s) => s.classList.remove("is-error"));
          }, 420);
          setMessage("番号が合っていないようだ。ラッチが動かない。");
        }
        return false;
      };

      box.querySelectorAll(".dial-half").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.idx);
          const delta = Number(btn.dataset.delta);
          state.dialDigits[idx] = (state.dialDigits[idx] + delta + 10) % 10;
          const slot = slotEls[idx];
          const sprite = slot.querySelector(".dial-drum-sprite");
          const posPct = (state.dialDigits[idx] / 9) * 100;
          sprite.style.backgroundPosition = `0% ${posPct.toFixed(4)}%`;
          slot.classList.remove("is-error");
          Sound.dial();
          saveState();
          if (state.dialDigits.join("") === KEYBOX_CODE) {
            clearDialTimers();
            dialUnlockTimer = setTimeout(() => {
              if (activeZoom === "keybox" && !state.keyboxUnlocked) tryUnlock(false);
            }, 260);
          }
        });
      });

      box.querySelector('[data-part="latch"]').addEventListener("click", () => {
        tryUnlock(true);
      });

      stageZoomContent.appendChild(box);
    }
  }

  // ========== 部屋ホットスポット処理 ==========
  function handleHotspot(action) {
    if (action === "catalog") {
      Sound.tap();
      openZoom("catalog");
      setMessage("古い木製のカード目録キャビネットだ。五十音順と「書庫管理」の引き出しがある。");
      return;
    }

    if (action === "ndc") {
      Sound.tap();
      openZoom("ndc");
      setMessage("壁に掛かった日本十進分類法（NDC）の一覧表だ。タップすると区分を確認できる。");
      return;
    }

    if (action === "trash") {
      Sound.tap();
      openZoom("trash");
      setMessage("作業台の下のスチール製ゴミ箱。丸めた紙片と切れた輪ゴムしか入っていない。");
      return;
    }

    if (action === "kickstool") {
      if (state.kickstoolTaken) return;
      Sound.pickup();
      state.kickstoolTaken = true;
      addItem("kickstool");
      syncWideScenes();
      setMessage("「キックスツール」を運べるようにした。高い棚の前に置けば乗れそうだ。");
      return;
    }

    if (action === "aisle1") {
      Sound.move();
      openZoom("aisle1");
      setMessage("固定書架（0–2類）の通路だ。百科事典や歴史書が整然と並んでいる。");
      return;
    }

    if (action === "handle1") {
      Sound.tap();
      openZoom("handle1");
      setMessage(
        state.handle1Unlocked
          ? "第1移動書架（3–5類）のハンドル。安全ロックは解除されている。"
          : "第1移動書架（3–5類）のハンドル。中央に赤い安全ロックが掛かっている。"
      );
      return;
    }

    if (action === "handle2") {
      if (state.aislePos === 1) {
        Sound.doorLocked();
        setMessage("第2移動書架（6–9類）のハンドルだ。左に第1移動書架が詰まっていて、まだ動かせない。");
        return;
      }
      if (state.aislePos === 2) {
        // P1-8: スツールが通路2に置かれたままでは移動不可
        if (state.stoolPlaced) {
          Sound.doorLocked();
          setMessage("通路2にキックスツールが置かれたままだ。ぶつからないよう先に通路2から片付けよう。");
          return;
        }
        if (!state.railCleared) {
          Sound.metalClink();
          setMessage("第2移動書架のハンドルを回したが、途中でガツンと止まった。足元の床レールに何か噛んでいるようだ。");
          return;
        }
        Sound.stackRoll();
        state.aislePos = 3;
        saveState();
        updateRoomView();
        setMessage("第2移動書架を左へ寄せ切った。最奥の壁面に自記温湿度計が現れた。");
        return;
      }
      if (state.aislePos === 3) {
        Sound.stackRoll();
        state.aislePos = 2;
        saveState();
        updateRoomView();
        setMessage("第2移動書架を右へ戻し、5類の通路2を開いた。");
      }
      return;
    }

    if (action === "rail") {
      Sound.tap();
      openZoom("rail");
      setMessage(
        state.railCleared
          ? "第2移動書架の床レール。異物は取り除かれ、滑らかに動きそうだ。"
          : "第2移動書架の足元の床レール。曲がった金属製ブックエンドが狭い溝に深く噛み込んでいる。"
      );
      return;
    }

    if (action === "aisle2") {
      Sound.move();
      openZoom("aisle2");
      setMessage(
        state.stoolPlaced
          ? "5類（技術・工学）の書棚。キックスツールが置かれている（最上段で登る／床のスツールで片付ける）。"
          : "5類（技術・工学）の書棚。最上段まではかなり高さがある。"
      );
      return;
    }

    if (action === "hygro") {
      Sound.tap();
      openZoom("hygro");
      setMessage(
        state.hygroOpen
          ? "最奥壁面の自記温湿度計。記録ドラムをタップすると拡大して回せる。"
          : "最奥壁面の自記温湿度計。透明なアクリルカバーが真鍮の留め金で閉じている。"
      );
      return;
    }

    if (action === "clock") {
      Sound.tap();
      setMessage("壁掛け時計は午後2時10分を指している。14:00の閉架時刻を過ぎて自動施錠が下りたようだ。");
      return;
    }

    if (action === "desk") {
      Sound.paper();
      state.deskRead = true;
      saveState();
      openZoom("desk");
      setMessage("閲覧机に「特別点検票」が置かれている。対象書は『日本建築構造図譜』（高橋 誠一）とある。");
      return;
    }

    if (action === "keybox") {
      Sound.tap();
      openZoom("keybox");
      if (state.keyboxUnlocked) {
        setMessage(state.keyTaken ? "非常鍵保管ボックスは空だ。" : "開いたボックスの中に真鍮の非常鍵が掛かっている。");
      } else {
        setMessage("防火扉脇の4桁ダイヤル式「非常鍵保管ボックス」。各ダイヤルの上下で数字を回せる。");
      }
      return;
    }

    if (action === "door") {
      if (state.selectedItem === "emergencyKey") {
        Sound.clear();
        state.cleared = true;
        stopTimer();
        saveStateNow();
        document.getElementById("clear-time").textContent = formatTime(state.elapsedSec);
        document.getElementById("clear-hints").textContent = String(state.hintsUsed);
        Sound.updateEnvironment({ room: state.room, aislePos: state.aislePos, cleared: true });
        showScreen(clearScreen);
        return;
      }
      Sound.doorLocked();
      setMessage("14:00の閉架自動施錠が下りていて開かない。非常解錠用の鍵が必要だ。");
    }
  }

  document.querySelectorAll("#scene-catalog .hotspot, #scene-door .hotspot").forEach((el) => {
    el.addEventListener("click", () => handleHotspot(el.dataset.action));
  });

  // ========== 部屋移動 ==========
  function moveRoom(delta) {
    if (activeZoom) return;
    Sound.move();
    state.room = (state.room + delta + ROOM_NAMES.length) % ROOM_NAMES.length;
    updateRoomView();
    saveState();
  }

  navLeft.addEventListener("click", () => moveRoom(-1));
  navRight.addEventListener("click", () => moveRoom(1));

  document.addEventListener("keydown", (e) => {
    if (!gameScreen.classList.contains("active")) return;
    if (!modalBackdrop.classList.contains("hidden")) {
      if (e.key === "Escape") closeModal();
      return;
    }
    if (activeZoom) {
      if (e.key === "Escape") closeZoom();
      return;
    }
    if (e.key === "ArrowLeft") moveRoom(-1);
    if (e.key === "ArrowRight") moveRoom(1);
  });

  // ========== ヒント（P1-11: ステップID管理＋誤爆防止の確認ステップ＋既読再閲覧は加算なし） ==========
  function getCurrentHintStep() {
    if (!state.deskRead) {
      return { id: "desk", text: "まずは右の「防火扉・閲覧机」で、机の上に置かれた特別点検票を確認してみましょう。" };
    }
    if (!state.catalogBookRead || !state.brassRodTaken) {
      return { id: "catalog", text: "左の木製カード目録を開けてみましょう。「タ–ハ」から対象書の請求記号が分かり、「書庫管理」の引き出しでは正面の真鍮ツマミを回して押さえ棒を引き抜くと、カードの裏面が読めるようになります。" };
    }
    if (!state.handle1Unlocked || (state.aislePos === 1 && !state.book524Taken)) {
      return { id: "handle1", text: "請求記号の頭文字「5」はNDC分類表で「技術・工学（3–5類）」です。中央の第1移動書架ハンドルを拡大し、中央の赤い安全ロックを解除してから回すと5類の通路が開きます。" };
    }
    if (!state.book524Taken) {
      return { id: "stool", text: "5類の最上段は床からでは届きません。左の作業台脇にある丸い「キックスツール」を取り、5類書棚へ置いて最上段を調べてみましょう。" };
    }
    if (!state.book524Inspected) {
      return { id: "inspect", text: "手に入れた『日本建築構造図譜』をアイテム欄からタップして開き、見返しの登録番号（下2桁）と最終点検印の日付（曜日・時刻）を確認しましょう。" };
    }
    if (state.stoolPlaced) {
      return { id: "pickup_stool", text: "第2移動書架を動かす前に、通路2の床に置いたキックスツールをタップして片付けましょう。" };
    }
    if (!state.railCleared) {
      return { id: "rail", text: "第2移動書架を左へ寄せるには、足元の床レール溝に噛んだブックエンドを取り除く必要があります。カード目録から抜いた「真鍮の押さえ棒」を使ってみましょう。" };
    }
    if (state.aislePos !== 3 && !state.keyboxUnlocked) {
      return { id: "aisle3", text: "レールの詰まりが取れたら、第2移動書架のハンドルを回して最奥の壁面（自記温湿度計）を開きましょう。" };
    }
    if (!state.keyboxUnlocked) {
      return { id: "hygro", text: "自記温湿度計のカバーを外し、記録ドラムを回して「10/14 火曜日」の 14:00 の湿度（%）を読み取ります（1目盛＝2%）。登録番号の下2桁と組み合わせた4桁を、扉脇の非常鍵ボックスに合わせてください。" };
    }
    if (!state.keyTaken) {
      return { id: "key", text: "開いた非常鍵ボックスの中から「書庫非常鍵」を取り出しましょう。" };
    }
    return { id: "door", text: "「書庫非常鍵」を選択した状態で、右の部屋の防火扉をクリックすれば脱出できます。" };
  }

  btnHint.addEventListener("click", () => {
    Sound.tap();
    const step = getCurrentHintStep();
    if (state.unlockedHints.includes(step.id)) {
      openModal("ヒント（確認済み）", `<p style="margin:0;">${step.text}</p>`);
      return;
    }
    openModal(
      "ヒントの確認",
      `
        <p style="margin:0 0 12px; color: var(--text-secondary);">現在の状況に合ったヒントを表示しますか？（HINT カウントが +1 されます）</p>
        <div class="modal-actions">
          <button id="hint-confirm" class="minimal-btn primary" type="button">ヒントを見る</button>
          <button id="hint-cancel" class="minimal-btn" type="button">やめる</button>
        </div>
      `
    );
    document.getElementById("hint-confirm").addEventListener("click", () => {
      Sound.tap();
      if (!state.unlockedHints.includes(step.id)) {
        state.unlockedHints.push(step.id);
        state.hintsUsed += 1;
        saveState();
      }
      openModal("ヒント", `<p style="margin:0;">${step.text}</p>`);
    });
    document.getElementById("hint-cancel").addEventListener("click", () => {
      Sound.tap();
      closeModal();
    });
  });

  // ========== 音声・メニュー・開始・シェア ==========
  function syncMuteIcon() {
    btnMute.textContent = Sound.isMuted() ? "🔇" : "🔊";
  }

  btnMute.addEventListener("click", () => {
    Sound.toggleMute();
    syncMuteIcon();
  });

  btnMenu.addEventListener("click", () => {
    Sound.tap();
    openModal(
      "メニュー",
      `
        <p style="margin:0 0 12px; color: var(--text-secondary);">進行状況は自動で保存されています。</p>
        <div class="modal-actions">
          <button id="menu-title" class="minimal-btn" type="button">タイトルへ戻る</button>
          <button id="menu-reset" class="minimal-btn danger" type="button">最初からやり直す</button>
        </div>
      `
    );
    document.getElementById("menu-title").addEventListener("click", () => {
      Sound.tap();
      closeModal();
      stopTimer();
      saveStateNow();
      refreshContinueBtn();
      showScreen(titleScreen);
    });
    document.getElementById("menu-reset").addEventListener("click", () => {
      Sound.tap();
      closeModal();
      startGame(false);
    });
  });

  function startGame(fromSave) {
    Sound.startExperience();
    syncMuteIcon();
    startTier2Preload();
    renderedAislePos = null;
    if (fromSave) {
      const saved = loadSavedState();
      state = saved || createInitialState();
    } else {
      state = createInitialState();
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    }
    forceCloseZoom();
    timerEl.textContent = formatTime(state.elapsedSec);
    renderInventory();
    updateRoomView();
    setMessage("午後2時10分の地下閉架書庫。防火扉の自動施錠が下りている。");
    showScreen(gameScreen);
    startTimer();
  }

  btnStart.addEventListener("click", () => startGame(false));
  btnContinue.addEventListener("click", () => startGame(true));
  btnReplay.addEventListener("click", () => startGame(false));

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `『PM 2:10 の地下閉架書庫』を脱出しました！\nTIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}\nhttps://escape-hours.ellan-hub.workers.dev/1410/\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/1410/";
    }
  });

  // ========== 開発モード連携 ==========
  let devOnContextChange = null;
  function notifyDevContext() {
    if (typeof devOnContextChange === "function") devOnContextChange();
  }

  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    getRoomInfo() {
      return {
        index: activeZoom ? `zoom:${activeZoom}` : state.room,
        name: activeZoom ? (ZOOM_LABELS[activeZoom] || activeZoom) : ROOM_NAMES[state.room],
        sceneId: activeZoom ? "stage-zoom" : SCENE_IDS[state.room]
      };
    },
    set onContextChange(fn) { devOnContextChange = fn; },
    buildQuickActions(container) {
      if (!container) return;
      const actions = [
        ["全アイテム付与", () => {
          ["brassRod", "kickstool", "book524", "emergencyKey"].forEach(addItem);
          state.brassRodTaken = true;
          state.kickstoolTaken = true;
          state.book524Taken = true;
          state.keyTaken = true;
          updateRoomView();
        }],
        ["通路2開放", () => {
          state.handle1Unlocked = true;
          state.aislePos = 2;
          state.room = 1;
          forceCloseZoom();
        }],
        ["通路3開放", () => {
          state.handle1Unlocked = true;
          state.railCleared = true;
          state.stoolPlaced = false;
          state.aislePos = 3;
          state.room = 1;
          forceCloseZoom();
        }],
        ["温湿度計(火)", () => {
          state.hygroOpen = true;
          state.hygroDayIndex = 1;
          openZoom("hygroDrum");
        }],
        ["鍵BOX(8356)", () => {
          state.dialDigits = [8, 3, 5, 6];
          openZoom("keybox");
        }],
        ["クリア画面", () => {
          state.cleared = true;
          stopTimer();
          document.getElementById("clear-time").textContent = formatTime(state.elapsedSec);
          document.getElementById("clear-hints").textContent = String(state.hintsUsed);
          showScreen(clearScreen);
        }]
      ];
      actions.forEach(([label, fn]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = label;
        b.addEventListener("click", fn);
        container.appendChild(b);
      });
    }
  };

  warmImages(TIER1_IMAGES);
  refreshContinueBtn();
})();
