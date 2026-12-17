(() => {
  const STORAGE_KEY = "week02_darkroom_save_v3";
  const DEV_MODE_AVAILABLE =
    location.hostname === "localhost" || location.hostname === "127.0.0.1";

  const FILMBOX_CODE = [4, 8, 3]; // ゴミ箱の廃棄メモ（赤塗りつぶし）を安全灯で見ると 483 が現れる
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
    stool: "スツール・ゴミ箱",
    memo: "ゴミ箱の廃棄メモ",
    switches: "照明スイッチ盤",
    keypad: "キーパッド",
    rack: "備品ラック"
  };

  const ITEM_DEFS = {
    fixer: {
      id: "fixer",
      name: "定着原液(1:1)",
      inspectable: true,
      desc: "茶色い遮光瓶に入った定着液の濃縮原液。ラベルに「1:1」とある。同量の水で薄めて使う必要がある。",
      img: "assets/item-fixer.jpg"
    },
    beakerEmpty: {
      id: "beakerEmpty",
      name: "計量カップ",
      inspectable: false,
      desc: "備品ラックから取った暗室用の計量カップ。蛇口から水を汲めそうだ。",
      img: "assets/item-beaker-empty.jpg"
    },
    beakerWater: {
      id: "beakerWater",
      name: "水入りカップ",
      inspectable: false,
      desc: "シンクの蛇口で水を汲んだ計量カップ。定着原液を1:1に薄めるのに使える。",
      img: "assets/item-beaker-water.jpg"
    },
    negative: {
      id: "negative",
      name: "ネガフィルム",
      inspectable: true,
      desc: "キャリアに収まった35mmネガフィルム。肉眼では小さすぎて内容が読み取れない。",
      img: "assets/item-negative.jpg"
    },
    paperRaw: {
      id: "paperRaw",
      name: "未露光の印画紙",
      inspectable: false,
      desc: "遮光箱から取り出した未使用の印画紙。白灯を点けると感光してしまう。",
      img: "assets/item-paper.jpg"
    },
    paperExposed: {
      id: "paperExposed",
      name: "露光済み印画紙",
      inspectable: false,
      desc: "引き伸ばし機で露光した印画紙。白灯を点ける前に現像シンクへ通そう。",
      img: "assets/item-paper.jpg"
    },
    paperDeveloping: {
      id: "paperDeveloping",
      name: "現像中の印画紙",
      inspectable: false,
      desc: "現像液に通した印画紙。像が浮かび上がっている。進行を止める必要がある。",
      img: "assets/item-paper.jpg"
    },
    paperStopped: {
      id: "paperStopped",
      name: "停止済みの印画紙",
      inspectable: false,
      desc: "停止液に通した印画紙。最後に定着液へ浸せば白灯の下でも見られる。",
      img: "assets/item-paper.jpg"
    },
    photoBlur: {
      id: "photoBlur",
      name: "ピンボケの写真",
      inspectable: true,
      openOnFirstClick: true,
      desc: "現像はできたが、引き伸ばし機のピントが合っておらず全体がぼやけて判読できない。",
      img: "assets/item-photo.jpg"
    },
    photo: {
      id: "photo",
      name: "現像済みの写真",
      inspectable: true,
      openOnFirstClick: true,
      desc: "ピントも露出も鮮明に焼き付いたモノクロ写真。壁のキーパッドと管理シールが写っている。",
      img: "assets/item-photo.jpg"
    }
  };

  // 段階的プリロード（起動時の回線飽和を防ぎつつ、ズーム直前の兄弟差分は即デコードして0ms切替）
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
    "assets/scene-sink.jpg?v=5",
    "assets/scene-enlarger.jpg?v=5",
    "assets/scene-door.jpg"
  ];

  const TIER2_IMAGES = [
    "assets/zoom-switches-10.jpg?v=4",
    "assets/zoom-switches-01.jpg?v=4",
    "assets/zoom-switches-00.jpg?v=4",
    "assets/zoom-switches-11.jpg?v=4",
    "assets/zoom-bottles.jpg?v=5",
    "assets/zoom-bottles-taken.jpg?v=5",
    "assets/zoom-drying.jpg?v=5",
    "assets/zoom-trays.jpg",
    "assets/zoom-trays-half.jpg",
    "assets/zoom-trays-faucet.jpg",
    "assets/zoom-trays-full.jpg",
    "assets/zoom-stool.jpg?v=5",
    "assets/zoom-memo-white.jpg",
    "assets/zoom-memo-safe.jpg",
    "assets/zoom-filmbox-closed.jpg?v=5",
    "assets/zoom-filmbox-open.jpg?v=5",
    "assets/zoom-filmbox-empty.jpg?v=5",
    "assets/zoom-rack.jpg",
    "assets/zoom-rack-taken.jpg",
    "assets/zoom-paperbox.jpg",
    "assets/zoom-paperbox-open.jpg",
    "assets/zoom-enlarger.jpg",
    "assets/zoom-enlarger-neg.jpg",
    "assets/zoom-enlarger-ready.jpg",
    "assets/zoom-enlarger-exposing-sharp.jpg",
    "assets/zoom-enlarger-exposing-blur.jpg",
    "assets/zoom-easel-focus.jpg",
    "assets/focus-negative-proj.jpg",
    "assets/zoom-timer-2s.jpg",
    "assets/zoom-timer-4s.jpg",
    "assets/zoom-timer-8s.jpg",
    "assets/zoom-timer-16s.jpg",
    "assets/zoom-trays-dev.jpg",
    "assets/zoom-trays-dev-white.jpg",
    "assets/zoom-trays-dev-black.jpg",
    "assets/zoom-trays-stop.jpg",
    "assets/zoom-trays-fix.jpg",
    "assets/zoom-keypad.jpg",
    "assets/zoom-drain.jpg",
    "assets/scene-sink-nobottle.jpg?v=5",
    "assets/scene-sink-filled.jpg?v=5",
    "assets/scene-enlarger-open.jpg?v=5",
    "assets/scene-door-nobeaker.jpg",
    "assets/developed-photo-sharp.jpg",
    "assets/developed-photo-blur.jpg",
    "assets/item-fixer.jpg",
    "assets/item-beaker-empty.jpg",
    "assets/item-beaker-water.jpg",
    "assets/item-negative.jpg",
    "assets/item-paper.jpg",
    "assets/item-photo.jpg"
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
      setTimeout(nextBatch, 110);
    }
    setTimeout(nextBatch, 120);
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
  let dialPanelOpen = false;
  let enlargerAnimMode = null; // null | "exposing-blur" | "exposing-sharp"
  let enlargerAnimTimer = null;
  let trayAnimImg = null;
  let trayAnimTimer = null;
  let trayAnimBlocking = false; // faucet注水のみ一瞬ロック、現像プレビューは即次クリック可能
  let keypadBuffer = "";
  let soundTestOpen = false;
  let saveTimer = null;

  // DOM
  const titleScreen = document.getElementById("title-screen");
  const clearScreen = document.getElementById("clear-screen");
  const stageFrame = document.getElementById("stage-frame");
  const sceneSinkImg = document.getElementById("scene-sink-img");
  const sceneEnlargerImg = document.getElementById("scene-enlarger-img");
  const sceneDoorImg = document.getElementById("scene-door-img");
  const roomIndexEl = document.getElementById("room-index");
  const roomNameEl = document.getElementById("room-name");
  const lightBadgeEl = document.getElementById("light-badge");
  const messageTextEl = document.getElementById("message-text");
  const inventorySlotsEl = document.getElementById("inventory-slots");
  const stageZoomEl = document.getElementById("stage-zoom");
  const stageZoomContentEl = document.getElementById("stage-zoom-content");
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
    if (isBlackout()) return "zoom-blackout";
    if (isSafelightOnly()) return "zoom-safelight";
    return "";
  }

  // ========== セーブ＆ロード（デバウンスで連打・ドラッグ時のI/O遅延ゼロ） ==========
  function saveStateNow() {
    if (state.cleared) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function saveState() {
    if (state.cleared) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      saveStateNow();
    }, 220);
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.room !== "number") return null;
      return { ...createInitialState(), ...parsed };
    } catch (_) {
      return null;
    }
  }

  function clearSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  // ========== メッセージ＆アイテム（スロット位置維持 replaceItem） ==========
  function setMessage(text) {
    messageTextEl.textContent = text;
  }

  function hasItem(id) {
    return state.inventory.includes(id);
  }

  function addItem(id) {
    if (!state.inventory.includes(id)) {
      state.inventory.push(id);
    }
  }

  function removeItem(id) {
    state.inventory = state.inventory.filter((x) => x !== id);
    if (state.selectedItem === id) state.selectedItem = null;
  }

  function replaceItem(oldId, newId) {
    const idx = state.inventory.indexOf(oldId);
    if (idx >= 0) {
      if (state.inventory.includes(newId)) {
        state.inventory.splice(idx, 1);
      } else {
        state.inventory[idx] = newId;
      }
    } else {
      addItem(newId);
    }
    if (state.selectedItem === oldId) {
      state.selectedItem = newId;
    }
  }

  function hasUnfixedPaperInInventory() {
    return ["paperRaw", "paperExposed", "paperDeveloping", "paperStopped"].some(hasItem);
  }

  function checkPaperFogging() {
    let fogged = false;
    ["paperRaw", "paperExposed", "paperDeveloping", "paperStopped"].forEach((id) => {
      if (hasItem(id)) {
        removeItem(id);
        fogged = true;
      }
    });
    if (state.easelPaper !== null) {
      state.easelPaper = null;
      fogged = true;
    }
    if (fogged) {
      state.exposedSec = null;
      state.exposedFocused = false;
    }
    if (state.paperboxOpen) {
      state.paperboxOpen = false;
    }
    return fogged;
  }

  // ========== レンダリング ==========
  function swapImgIfNeeded(imgEl, relPath) {
    if (imgEl && !imgEl.src.endsWith(relPath)) {
      imgEl.src = relPath;
    }
  }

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

    if (isFixerReady()) {
      swapImgIfNeeded(sceneSinkImg, "assets/scene-sink-filled.jpg?v=5");
    } else if (state.gotFixer) {
      swapImgIfNeeded(sceneSinkImg, "assets/scene-sink-nobottle.jpg?v=5");
    } else {
      swapImgIfNeeded(sceneSinkImg, "assets/scene-sink.jpg?v=5");
    }

    swapImgIfNeeded(
      sceneEnlargerImg,
      state.filmboxUnlocked ? "assets/scene-enlarger-open.jpg?v=5" : "assets/scene-enlarger.jpg?v=5"
    );

    swapImgIfNeeded(
      sceneDoorImg,
      state.gotBeaker ? "assets/scene-door-nobeaker.jpg" : "assets/scene-door.jpg"
    );

    const safeOnly = isSafelightOnly();
    const dark = isBlackout();
    const bothOn = state.whiteLight && state.safeLight;

    stageFrame.classList.toggle("safelight-mode", safeOnly);
    stageFrame.classList.toggle("blackout-mode", dark);
    stageFrame.classList.toggle("both-light-mode", bothOn);

    if (safeOnly) {
      lightBadgeEl.textContent = "安全灯";
      lightBadgeEl.className = "status-tag safe-pill";
    } else if (dark) {
      lightBadgeEl.textContent = "消灯";
      lightBadgeEl.className = "status-tag dark-pill";
    } else {
      lightBadgeEl.className = "status-tag hidden";
    }

    btnPrev.classList.toggle("hidden", Boolean(activeZoom));
    btnNext.classList.toggle("hidden", Boolean(activeZoom));

    renderInventory();

    Sound.updateEnvironment({
      room: state.room,
      whiteLight: state.whiteLight,
      safeLight: state.safeLight,
      cleared: state.cleared
    });

    saveState();
  }

  function renderInventory() {
    inventorySlotsEl.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const id = state.inventory[i];
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "inv-slot";

      if (id && ITEM_DEFS[id]) {
        const def = ITEM_DEFS[id];
        slot.classList.add("has-item");
        if (state.selectedItem === id) slot.classList.add("selected");
        slot.innerHTML = `
          <img class="inv-icon-img" src="${def.img}" alt="${def.name}" draggable="false" />
          <span class="inv-name">${def.name}</span>
        `;
        slot.addEventListener("click", () => {
          Sound.tap();
          if (def.openOnFirstClick) {
            openItemModal(id);
            return;
          }
          if (state.selectedItem === id) {
            if (def.inspectable) {
              openItemModal(id);
            } else {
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
      } else {
        slot.disabled = true;
        slot.innerHTML = `<span class="inv-name">—</span>`;
      }

      inventorySlotsEl.appendChild(slot);
    }
  }

  // ========== モーダル＆ステージ内シームレス拡大 ==========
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
    }
  }

  modalClose.addEventListener("click", () => { Sound.tap(); closeModal(); });
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) { Sound.tap(); closeModal(); }
  });

  function clearTrayPreview() {
    if (trayAnimTimer) {
      clearTimeout(trayAnimTimer);
      trayAnimTimer = null;
    }
    trayAnimImg = null;
    trayAnimBlocking = false;
  }

  function openZoom(id, html) {
    activeZoom = id;
    stageZoomContentEl.innerHTML = html;
    stageZoomEl.classList.remove("hidden");
    btnPrev.classList.add("hidden");
    btnNext.classList.add("hidden");
  }

  function closeZoom() {
    if (enlargerAnimMode || trayAnimBlocking) return;
    clearTrayPreview();
    if (activeZoom === "timer" || activeZoom === "focus") {
      openEnlargerZoom();
      return;
    }
    if (activeZoom === "memo") {
      openStoolZoom();
      return;
    }
    activeZoom = null;
    dialPanelOpen = false;
    stageZoomEl.classList.add("hidden");
    stageZoomContentEl.innerHTML = "";
    btnPrev.classList.remove("hidden");
    btnNext.classList.remove("hidden");
  }

  function forceCloseAllZoom() {
    if (enlargerAnimTimer) { clearTimeout(enlargerAnimTimer); enlargerAnimTimer = null; }
    clearTrayPreview();
    activeZoom = null;
    dialPanelOpen = false;
    enlargerAnimMode = null;
    stageZoomEl.classList.add("hidden");
    stageZoomContentEl.innerHTML = "";
    btnPrev.classList.remove("hidden");
    btnNext.classList.remove("hidden");
  }

  btnZoomBack.addEventListener("click", () => { Sound.tap(); closeZoom(); });

  function refreshActiveZoom() {
    if (!activeZoom) return;
    const map = {
      trays: openTraysZoom,
      bottles: openBottlesZoom,
      drying: openDryingZoom,
      drain: () => openSimpleZoom("drain", "assets/zoom-drain.jpg", "排水口とバケツ"),
      enlarger: openEnlargerZoom,
      timer: openTimerZoom,
      focus: openFocusZoom,
      paperbox: openPaperboxZoom,
      filmbox: openFilmboxZoom,
      stool: openStoolZoom,
      memo: openMemoZoom,
      switches: openSwitchesZoom,
      keypad: openKeypadZoom,
      rack: openRackZoom
    };
    if (map[activeZoom]) map[activeZoom]();
  }

  function openSimpleZoom(id, imgSrc, altText) {
    const tint = getZoomTintClass();
    openZoom(
      id,
      `
      <div class="zoom-scene-box ${tint}">
        <img src="${imgSrc}" alt="${altText}" class="zoom-scene-img" draggable="false" />
      </div>
      `
    );
  }

  // ========== アイテム拡大モーダル ==========
  function openItemModal(id) {
    const def = ITEM_DEFS[id];
    if (!def) return;

    if (id === "photo" || id === "photoBlur") {
      const photoSrc = id === "photo"
        ? "assets/developed-photo-sharp.jpg"
        : "assets/developed-photo-blur.jpg";
      openModal(
        def.name,
        `
        <div class="developed-print-frame">
          <div class="developed-print-canvas">
            <img src="${photoSrc}" alt="${def.name}" class="developed-print-img" draggable="false" />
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
      <img src="${def.img}" alt="${def.name}" class="item-inspect-img" draggable="false" />
      <p class="item-inspect-desc">${def.desc}</p>
      `
    );
  }

  // ========== 拡大1：現像トレイ＆蛇口（インプレース画像切替＆非ブロッキング） ==========
  function getTraysBaseImg() {
    if (trayAnimImg) return trayAnimImg;
    if (isFixerReady()) return "assets/zoom-trays-full.jpg";
    if (state.tray3FixerPoured || state.tray3WaterPoured) return "assets/zoom-trays-half.jpg";
    return "assets/zoom-trays.jpg";
  }

  function syncTraysImg() {
    const img = document.getElementById("zoom-trays-img");
    if (img) swapImgIfNeeded(img, getTraysBaseImg());
  }

  function flashTrayDiff(imgPath, durationMs, blocking, onDone) {
    clearTrayPreview();
    trayAnimImg = imgPath;
    trayAnimBlocking = blocking;
    syncTraysImg();
    trayAnimTimer = setTimeout(() => {
      trayAnimTimer = null;
      trayAnimImg = null;
      trayAnimBlocking = false;
      if (onDone) onDone();
      if (activeZoom === "trays") syncTraysImg();
    }, durationMs);
  }

  function openTraysZoom() {
    warmImages([
      "assets/zoom-trays-half.jpg",
      "assets/zoom-trays-faucet.jpg",
      "assets/zoom-trays-full.jpg",
      "assets/zoom-trays-dev.jpg",
      "assets/zoom-trays-dev-white.jpg",
      "assets/zoom-trays-dev-black.jpg",
      "assets/zoom-trays-stop.jpg",
      "assets/zoom-trays-fix.jpg"
    ]);
    const tint = getZoomTintClass();
    openZoom(
      "trays",
      `
      <div class="zoom-scene-box ${tint}">
        <img id="zoom-trays-img" src="${getTraysBaseImg()}" alt="3連現像トレイと蛇口" class="zoom-scene-img" draggable="false" />
        <button id="hit-faucet" class="zoom-hit" type="button" data-dev-id="Z-F0" data-dev-label="蛇口" style="left:39%; top:0%; width:22%; height:26%;" aria-label="シンクの蛇口"></button>
        <button id="hit-tray-1" class="zoom-hit" type="button" data-dev-id="Z-T1" data-dev-label="現像バット" style="left:2.5%; top:32%; width:32.5%; height:38.5%;" aria-label="現像液バット"></button>
        <button id="hit-tray-2" class="zoom-hit" type="button" data-dev-id="Z-T2" data-dev-label="停止バット" style="left:35.5%; top:32%; width:29%; height:38.5%;" aria-label="停止液バット"></button>
        <button id="hit-tray-3" class="zoom-hit" type="button" data-dev-id="Z-T3" data-dev-label="定着バット" style="left:65%; top:32%; width:32.5%; height:38.5%;" aria-label="定着液バット"></button>
      </div>
      `
    );

    // 蛇口（計量カップに水を汲む：750ms注水演出、スロット位置維持で水入りカップへ）
    document.getElementById("hit-faucet").addEventListener("click", () => {
      if (trayAnimBlocking) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くて蛇口がよく見えない。"); return; }
      if (state.selectedItem === "beakerEmpty") {
        Sound.pour();
        replaceItem("beakerEmpty", "beakerWater");
        state.selectedItem = "beakerWater";
        setMessage("蛇口をひねり、計量カップに水を汲んだ。");
        render();
        flashTrayDiff("assets/zoom-trays-faucet.jpg", 750, false);
      } else if (state.selectedItem === "beakerWater") {
        Sound.tap();
        setMessage("計量カップにはもう水が入っている。");
      } else {
        Sound.tap();
        setMessage("暗室シンクの水道蛇口だ。ひねれば水が出る。");
      }
    });

    // Tray 1: 現像（非ブロッキング：すぐ次バットへ進める！）
    document.getElementById("hit-tray-1").addEventListener("click", () => {
      if (trayAnimBlocking) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてバットの中がよく見えない。"); return; }
      if (state.selectedItem === "paperExposed") {
        Sound.splash();
        const sec = state.exposedSec;
        if (sec < CORRECT_EXPOSE_SEC) {
          removeItem("paperExposed");
          state.exposedSec = null;
          state.exposedFocused = false;
          setMessage(`現像液に浸したが、露光時間（${sec}秒）が短すぎて真っ白なままだ。別の印画紙でやり直そう。`);
          render();
          flashTrayDiff("assets/zoom-trays-dev-white.jpg", 950, false);
        } else if (sec > CORRECT_EXPOSE_SEC) {
          removeItem("paperExposed");
          state.exposedSec = null;
          state.exposedFocused = false;
          setMessage(`現像液に浸したが、露光時間（${sec}秒）が長すぎて真っ黒に潰れてしまった。別の印画紙でやり直そう。`);
          render();
          flashTrayDiff("assets/zoom-trays-dev-black.jpg", 950, false);
        } else {
          replaceItem("paperExposed", "paperDeveloping");
          state.selectedItem = "paperDeveloping";
          setMessage("現像液に浸した。液面の下でモノクロの像がゆっくり浮かび上がってきた。");
          render();
          flashTrayDiff("assets/zoom-trays-dev.jpg", 850, false);
        }
      } else if (state.selectedItem === "paperRaw") {
        Sound.tap();
        setMessage("まだ露光していない印画紙だ。引き伸ばし機で焼き付けてから現像しよう。");
      } else if (state.selectedItem === "paperDeveloping") {
        Sound.tap();
        setMessage("すでに像は十分に浮かんでいる。次は中央の停止液へ通そう。");
      } else {
        Sound.tap();
        setMessage("左のバットには現像液が張られている。");
      }
    });

    // Tray 2: 停止
    document.getElementById("hit-tray-2").addEventListener("click", () => {
      if (trayAnimBlocking) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてバットの中がよく見えない。"); return; }
      if (state.selectedItem === "paperDeveloping") {
        Sound.splash();
        replaceItem("paperDeveloping", "paperStopped");
        state.selectedItem = "paperStopped";
        setMessage("停止液に浸し、現像の進行を止めた。");
        render();
        flashTrayDiff("assets/zoom-trays-stop.jpg", 800, false);
      } else if (state.selectedItem === "paperExposed") {
        Sound.tap();
        setMessage("先に左のバット（現像液）へ浸さないと像が浮かばない。");
      } else if (state.selectedItem === "paperStopped") {
        Sound.tap();
        setMessage("停止処理は済んでいる。最後に右のバット（定着液）へ通そう。");
      } else {
        Sound.tap();
        setMessage("中央のバットには停止液が張られている。");
      }
    });

    // Tray 3: 定着
    document.getElementById("hit-tray-3").addEventListener("click", () => {
      if (trayAnimBlocking) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてバットの中がよく見えない。"); return; }

      if (!isFixerReady()) {
        if (state.selectedItem === "fixer" && !state.tray3FixerPoured) {
          Sound.pour();
          clearTrayPreview();
          removeItem("fixer");
          state.tray3FixerPoured = true;
          setMessage(
            state.tray3WaterPoured
              ? "定着原液を加え、1:1の定着液が完成した。"
              : "定着原液を注いだ。濃縮液のため、同量の水で1:1に薄める必要がある。"
          );
          render();
          syncTraysImg();
          return;
        }
        if (state.selectedItem === "beakerWater" && !state.tray3WaterPoured) {
          Sound.pour();
          clearTrayPreview();
          removeItem("beakerWater");
          state.tray3WaterPoured = true;
          setMessage(
            state.tray3FixerPoured
              ? "水を加えて、1:1の定着液が完成した。"
              : "右のバットに水を注いだ。あとは同量の定着原液を加えよう。"
          );
          render();
          syncTraysImg();
          return;
        }
        Sound.tap();
        if (state.tray3FixerPoured && !state.tray3WaterPoured) {
          setMessage("定着原液だけが入っていて水位が半分だ。水で1:1に薄める必要がある。");
        } else if (!state.tray3FixerPoured && state.tray3WaterPoured) {
          setMessage("水だけが入っていて水位が半分だ。定着原液を加える必要がある。");
        } else {
          setMessage("右のバット（定着液）は空っぽだ。");
        }
        return;
      }

      if (state.selectedItem === "paperStopped") {
        Sound.splash();
        const wasFocused = state.exposedFocused;
        state.exposedSec = null;
        state.exposedFocused = false;

        if (wasFocused) {
          removeItem("photoBlur");
          replaceItem("paperStopped", "photo");
          state.photoDeveloped = true;
          state.selectedItem = null;
          setMessage("定着液に浸した。「現像済みの写真」が完成した。アイテム欄をタップして確認できる。");
        } else {
          replaceItem("paperStopped", "photoBlur");
          state.selectedItem = null;
          setMessage("定着液に浸したが、ピントが合っていなかったようだ。「ピンボケの写真」ができた。");
        }
        render();
        setTimeout(() => Sound.pickup(), 180);
        flashTrayDiff("assets/zoom-trays-fix.jpg", 850, false);
      } else if (state.selectedItem === "paperDeveloping") {
        Sound.tap();
        setMessage("定着の前に、中央のバット（停止液）へ通したほうがいい。");
      } else if (state.selectedItem === "paperExposed") {
        Sound.tap();
        setMessage("先に左のバット（現像液）から順番に浸そう。");
      } else {
        Sound.tap();
        setMessage("右のバットには1:1で調合した定着液が満たされている。");
      }
    });
  }

  // ========== 拡大2：薬品棚（インプレース更新） ==========
  function openBottlesZoom() {
    warmImages(["assets/zoom-bottles-taken.jpg?v=5"]);
    const tint = getZoomTintClass();
    const imgSrc = state.gotFixer ? "assets/zoom-bottles-taken.jpg?v=5" : "assets/zoom-bottles.jpg?v=5";
    openZoom(
      "bottles",
      `
      <div class="zoom-scene-box ${tint}">
        <img id="zoom-bottles-img" src="${imgSrc}" alt="薬品棚の遮光瓶" class="zoom-scene-img" draggable="false" />
        <button id="hit-bottle-fixer" class="zoom-hit ${state.gotFixer ? "hidden" : ""}" type="button" data-dev-id="Z-B3" data-dev-label="定着原液ボトル" style="left:62%; top:21%; width:20%; height:50%;" aria-label="定着原液の瓶を取る"></button>
        <button id="hit-bottle-dev" class="zoom-hit" type="button" style="left:18%; top:21%; width:19%; height:50%;" aria-label="現像液の瓶"></button>
        <button id="hit-bottle-stop" class="zoom-hit" type="button" style="left:41%; top:21%; width:19%; height:50%;" aria-label="停止液の瓶"></button>
      </div>
      `
    );

    document.getElementById("hit-bottle-dev").addEventListener("click", () => {
      Sound.tap();
      setMessage("現像液の瓶。底にわずかに残っているだけだ。");
    });
    document.getElementById("hit-bottle-stop").addEventListener("click", () => {
      Sound.tap();
      setMessage("停止液の瓶。バットにはもう十分入っている。");
    });
    const fixerBtn = document.getElementById("hit-bottle-fixer");
    fixerBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くてラベルがよく見えない。"); return; }
      Sound.pickup();
      state.gotFixer = true;
      addItem("fixer");
      state.selectedItem = "fixer";
      setMessage("「定着原液（1:1）」の瓶を取った。水で1:1に薄めて使うタイプだ。");
      swapImgIfNeeded(document.getElementById("zoom-bottles-img"), "assets/zoom-bottles-taken.jpg?v=5");
      fixerBtn.classList.add("hidden");
      render();
    });
  }

  // ========== 拡大3：乾燥ライン ==========
  function openDryingZoom() {
    openSimpleZoom("drying", "assets/zoom-drying.jpg?v=5", "乾燥中のテストストリップとモノクロ写真");
  }

  // ========== 拡大4：引き伸ばし機（インプレース画像切替） ==========
  function getEnlargerImg() {
    if (enlargerAnimMode === "exposing-sharp") return "assets/zoom-enlarger-exposing-sharp.jpg";
    if (enlargerAnimMode === "exposing-blur") return "assets/zoom-enlarger-exposing-blur.jpg";
    if (state.negativeLoaded && state.easelPaper) return "assets/zoom-enlarger-ready.jpg";
    if (state.negativeLoaded) return "assets/zoom-enlarger-neg.jpg";
    return "assets/zoom-enlarger.jpg";
  }

  function syncEnlargerUi() {
    const box = document.getElementById("zoom-enlarger-box");
    const img = document.getElementById("zoom-enlarger-img");
    if (box) box.className = `zoom-scene-box ${enlargerAnimMode ? "" : getZoomTintClass()}`;
    if (img) swapImgIfNeeded(img, getEnlargerImg());
  }

  function openEnlargerZoom() {
    warmImages([
      "assets/zoom-enlarger-neg.jpg",
      "assets/zoom-enlarger-ready.jpg",
      "assets/zoom-enlarger-exposing-sharp.jpg",
      "assets/zoom-enlarger-exposing-blur.jpg",
      "assets/zoom-easel-focus.jpg",
      "assets/focus-negative-proj.jpg",
      "assets/zoom-timer-2s.jpg",
      "assets/zoom-timer-4s.jpg",
      "assets/zoom-timer-8s.jpg",
      "assets/zoom-timer-16s.jpg"
    ]);
    const boxTint = enlargerAnimMode ? "" : getZoomTintClass();

    openZoom(
      "enlarger",
      `
      <div id="zoom-enlarger-box" class="zoom-scene-box ${boxTint}">
        <img id="zoom-enlarger-img" src="${getEnlargerImg()}" alt="引き伸ばし機と露光タイマー" class="zoom-scene-img" draggable="false" />
        <button id="hit-neg-slot" class="zoom-hit" type="button" data-dev-id="Z-E1" data-dev-label="ネガ挿入口" style="left:40%; top:29%; width:17%; height:7.5%;" aria-label="ネガキャリア挿入口"></button>
        <button id="hit-focus-knob" class="zoom-hit" type="button" data-dev-id="Z-E4" data-dev-label="フォーカスノブ" style="left:50.5%; top:38.5%; width:8%; height:10%;" aria-label="フォーカスノブでピントを合わせる"></button>
        <button id="hit-easel" class="zoom-hit" type="button" data-dev-id="Z-E2" data-dev-label="イーゼル" style="left:31%; top:73%; width:32.5%; height:13%;" aria-label="イーゼル"></button>
        <button id="hit-timer-box" class="zoom-hit" type="button" data-dev-id="Z-E3" data-dev-label="露光タイマー" style="left:65%; top:65.5%; width:17.5%; height:19.5%;" aria-label="露光タイマーを拡大する"></button>
      </div>
      `
    );

    document.getElementById("hit-neg-slot").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くて手元が見えない。"); return; }
      if (state.negativeLoaded) {
        Sound.tap();
        setMessage("ネガキャリアがセットされている。");
      } else if (state.selectedItem === "negative") {
        Sound.switchFlip();
        removeItem("negative");
        state.negativeLoaded = true;
        setMessage("引き伸ばし機にネガフィルムをセットした。");
        syncEnlargerUi();
        render();
      } else {
        Sound.tap();
        setMessage("ネガキャリアの挿入口が空いている。");
      }
    });

    document.getElementById("hit-focus-knob").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてノブが見えない。"); return; }
      if (!state.negativeLoaded) {
        Sound.tap();
        setMessage("ネガフィルムが入っていないため、投影像が見えない。");
        return;
      }
      if (state.whiteLight) {
        Sound.tap();
        setMessage("白灯が点いていると投影像がよく見えない。安全灯だけに切り替えよう。");
        return;
      }
      Sound.tap();
      setMessage("右のフォーカスホイールを上下に動かして、イーゼル上の投影像にピントを合わせよう。");
      openFocusZoom();
    });

    document.getElementById("hit-easel").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてイーゼルが見えない。"); return; }
      if (state.easelPaper === null) {
        if (state.selectedItem === "paperRaw") {
          if (state.whiteLight) {
            Sound.error();
            checkPaperFogging();
            setMessage("白灯の下で出してしまった。印画紙が感光してしまった。");
            syncEnlargerUi();
            render();
            return;
          }
          Sound.paper();
          removeItem("paperRaw");
          state.easelPaper = "raw";
          setMessage("イーゼルに未露光の印画紙をセットした。");
          syncEnlargerUi();
          render();
        } else {
          Sound.tap();
          setMessage("イーゼルの上には何も置かれていない。");
        }
      } else if (state.easelPaper === "raw") {
        Sound.tap();
        setMessage("未露光の印画紙がセットされている。右の露光タイマーで焼き付けよう。");
      } else if (state.easelPaper === "exposed") {
        Sound.paper();
        state.easelPaper = null;
        addItem("paperExposed");
        state.selectedItem = "paperExposed";
        setMessage("露光済みの印画紙を取った。白灯を点ける前に現像シンクへ運ぼう。");
        syncEnlargerUi();
        render();
      }
    });

    document.getElementById("hit-timer-box").addEventListener("click", () => {
      if (enlargerAnimMode) return;
      if (isBlackout()) { Sound.tap(); setMessage("暗くてタイマーが見えない。"); return; }
      Sound.tap();
      setMessage(`露光タイマーだ（現在 ${state.timerSec} 秒）。ダイヤルで時間を合わせ、赤いボタンで露光する。`);
      openTimerZoom();
    });
  }

  // ========== 拡大4-A：露光タイマー専用アップ（インプレース画像切替：0msダイヤル） ==========
  function openTimerZoom() {
    warmImages([
      "assets/zoom-timer-2s.jpg",
      "assets/zoom-timer-4s.jpg",
      "assets/zoom-timer-8s.jpg",
      "assets/zoom-timer-16s.jpg"
    ]);
    const tint = getZoomTintClass();

    openZoom(
      "timer",
      `
      <div class="zoom-scene-box ${tint}">
        <img id="zoom-timer-img" src="assets/zoom-timer-${state.timerSec}s.jpg" alt="露光タイマー" class="zoom-scene-img" draggable="false" />
        <button id="hit-timer-red-btn" class="zoom-hit" type="button" data-dev-id="Z-TM1" data-dev-label="赤い露光ボタン" style="left:26%; top:60%; width:12%; height:16%;" aria-label="露光スタートボタン"></button>
        <button class="zoom-hit" type="button" data-set-sec="2" style="left:48%; top:52%; width:9%; height:9%;" aria-label="2秒に合わせる"></button>
        <button class="zoom-hit" type="button" data-set-sec="4" style="left:50%; top:37%; width:9%; height:9%;" aria-label="4秒に合わせる"></button>
        <button class="zoom-hit" type="button" data-set-sec="8" style="left:69%; top:37%; width:9%; height:9%;" aria-label="8秒に合わせる"></button>
        <button class="zoom-hit" type="button" data-set-sec="16" style="left:71%; top:52%; width:10%; height:9%;" aria-label="16秒に合わせる"></button>
        <button id="hit-timer-knob" class="zoom-hit" type="button" data-dev-id="Z-TM2" data-dev-label="時間ダイヤル" style="left:57%; top:43%; width:13%; height:18%;" aria-label="時間ダイヤルを回す"></button>
      </div>
      `
    );

    const timerImg = document.getElementById("zoom-timer-img");
    function setTimerSec(sec) {
      if (state.timerSec === sec) return;
      Sound.dial();
      state.timerSec = sec;
      swapImgIfNeeded(timerImg, `assets/zoom-timer-${state.timerSec}s.jpg`);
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
      if (state.whiteLight) {
        Sound.error();
        setMessage("白灯が点いている。安全灯だけの状態でないと正しく露光できない。");
        return;
      }
      if (!state.negativeLoaded) {
        Sound.error();
        setMessage("引き伸ばし機にネガフィルムが入っていない。");
        return;
      }
      if (state.easelPaper === "exposed") {
        Sound.tap();
        setMessage("すでに露光済みだ。イーゼルから印画紙を取ろう。");
        return;
      }
      if (state.easelPaper !== "raw") {
        Sound.error();
        setMessage("イーゼルに未露光の印画紙が置かれていない。");
        return;
      }

      const sharp = isInFocus();
      enlargerAnimMode = sharp ? "exposing-sharp" : "exposing-blur";
      Sound.shutter();
      Sound.timerTick();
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

  // ========== 拡大4-B：ピント調整ミニゲーム ==========
  function openFocusZoom() {
    const tint = getZoomTintClass();
    const blurPx = (Math.abs(state.focusVal - FOCUS_TARGET) * 0.28).toFixed(2);
    const thumbPct = (100 - state.focusVal).toFixed(1);

    openZoom(
      "focus",
      `
      <div class="zoom-scene-box ${tint}">
        <img src="assets/zoom-easel-focus.jpg" alt="イーゼル真上（ピント調整）" class="zoom-scene-img" draggable="false" />
        <div class="focus-proj-window" aria-label="イーゼル上の投影像">
          <img id="focus-proj-img" src="assets/focus-negative-proj.jpg" alt="" class="focus-proj-img" style="--focus-blur:${blurPx}px;" draggable="false" />
        </div>
        <div class="focus-wheel-dock" id="focus-wheel-dock" data-dev-id="Z-FC1" data-dev-label="フォーカスホイール">
          <button id="btn-focus-up" class="focus-nudge-btn" type="button" aria-label="フォーカスを上げる">▲</button>
          <div id="focus-knurl-track" class="focus-knurl-track" style="--knurl-shift:${state.focusVal * 2}px;">
            <div id="focus-knurl-thumb" class="focus-knurl-thumb" style="--thumb-pct:${thumbPct}%;"></div>
          </div>
          <button id="btn-focus-down" class="focus-nudge-btn" type="button" aria-label="フォーカスを下げる">▼</button>
        </div>
      </div>
      `
    );

    const projImg = document.getElementById("focus-proj-img");
    const track = document.getElementById("focus-knurl-track");
    const thumb = document.getElementById("focus-knurl-thumb");
    let lastTickVal = state.focusVal;

    function updateFocusValue(nextVal, playTick = true) {
      const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));
      state.focusVal = clamped;
      const b = (Math.abs(clamped - FOCUS_TARGET) * 0.28).toFixed(2);
      projImg.style.setProperty("--focus-blur", `${b}px`);
      track.style.setProperty("--knurl-shift", `${clamped * 2}px`);
      thumb.style.setProperty("--thumb-pct", `${(100 - clamped).toFixed(1)}%`);
      if (playTick && Math.abs(clamped - lastTickVal) >= 6) {
        Sound.dial();
        lastTickVal = clamped;
      }
      saveState();
    }

    let dragging = false;
    function setFromPointer(clientY) {
      const rect = track.getBoundingClientRect();
      if (!rect.height) return;
      const ratio = 1 - (clientY - rect.top) / rect.height;
      updateFocusValue(ratio * 100);
    }

    track.addEventListener("pointerdown", (e) => {
      dragging = true;
      track.setPointerCapture(e.pointerId);
      setFromPointer(e.clientY);
    });
    track.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      setFromPointer(e.clientY);
    });
    track.addEventListener("pointerup", () => { dragging = false; });
    track.addEventListener("pointercancel", () => { dragging = false; });

    document.getElementById("focus-wheel-dock").addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        updateFocusValue(state.focusVal + (e.deltaY < 0 ? 5 : -5));
      },
      { passive: false }
    );

    document.getElementById("btn-focus-up").addEventListener("click", () => {
      Sound.dial();
      updateFocusValue(state.focusVal + 5, false);
    });
    document.getElementById("btn-focus-down").addEventListener("click", () => {
      Sound.dial();
      updateFocusValue(state.focusVal - 5, false);
    });
  }

  // ========== 拡大5：印画紙の遮光箱（インプレース更新） ==========
  function openPaperboxZoom() {
    warmImages(["assets/zoom-paperbox-open.jpg"]);
    const tint = getZoomTintClass();
    const imgSrc = state.paperboxOpen ? "assets/zoom-paperbox-open.jpg" : "assets/zoom-paperbox.jpg";

    openZoom(
      "paperbox",
      `
      <div class="zoom-scene-box ${tint}">
        <img id="zoom-paperbox-img" src="${imgSrc}" alt="印画紙の遮光箱" class="zoom-scene-img" draggable="false" />
        <button id="hit-paperbox-lid" class="zoom-hit ${state.paperboxOpen ? "hidden" : ""}" type="button" data-dev-id="Z-P1" data-dev-label="遮光箱のフタ" style="left:13%; top:34%; width:74%; height:48%;" aria-label="印画紙の遮光箱を開ける"></button>
        <button id="hit-paperbox-stack" class="zoom-hit ${state.paperboxOpen ? "" : "hidden"}" type="button" data-dev-id="Z-P2" data-dev-label="印画紙の束" style="left:20%; top:47%; width:60%; height:26%;" aria-label="印画紙を1枚取る"></button>
      </div>
      `
    );

    const pbImg = document.getElementById("zoom-paperbox-img");
    const lidBtn = document.getElementById("hit-paperbox-lid");
    const stackBtn = document.getElementById("hit-paperbox-stack");

    function syncPaperbox() {
      swapImgIfNeeded(pbImg, state.paperboxOpen ? "assets/zoom-paperbox-open.jpg" : "assets/zoom-paperbox.jpg");
      lidBtn.classList.toggle("hidden", state.paperboxOpen);
      stackBtn.classList.toggle("hidden", !state.paperboxOpen);
    }

    lidBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて箱がよく見えない。"); return; }
      if (state.whiteLight) {
        Sound.error();
        setMessage("白灯が点いている。今フタを開けると中の印画紙がすべて感光してしまう。");
        return;
      }
      Sound.boxOpen();
      state.paperboxOpen = true;
      setMessage("安全灯の下で遮光箱のフタを開けた。未使用の印画紙が入っている。");
      syncPaperbox();
      render();
    });

    stackBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて手元が見えない。"); return; }
      if (state.whiteLight) {
        Sound.error();
        state.paperboxOpen = false;
        setMessage("白灯が点いている。慌ててフタを閉めた。");
        syncPaperbox();
        render();
        return;
      }
      if (state.photoDeveloped) { Sound.tap(); setMessage("もう鮮明な写真は現像できた。"); return; }
      if (hasUnfixedPaperInInventory() || state.easelPaper !== null) {
        Sound.tap();
        setMessage("すでに印画紙を1枚出している。");
        return;
      }
      Sound.paper();
      addItem("paperRaw");
      state.selectedItem = "paperRaw";
      setMessage("「未露光の印画紙」を1枚取り出した。");
      render();
    });
  }

  // ========== 拡大6：フィルム保管箱（インプレースダイヤル更新：連打0ms！） ==========
  function getFilmboxImg() {
    if (!state.filmboxUnlocked) return "assets/zoom-filmbox-closed.jpg?v=5";
    if (!state.gotNegative) return "assets/zoom-filmbox-open.jpg?v=5";
    return "assets/zoom-filmbox-empty.jpg?v=5";
  }

  function openFilmboxZoom() {
    warmImages([
      "assets/zoom-filmbox-open.jpg?v=5",
      "assets/zoom-filmbox-empty.jpg?v=5"
    ]);
    const tint = getZoomTintClass();

    openZoom(
      "filmbox",
      `
      <div class="zoom-scene-box ${tint}">
        <img id="zoom-filmbox-img" src="${getFilmboxImg()}" alt="フィルム保管箱" class="zoom-scene-img" draggable="false" />
        <button id="hit-padlock" class="zoom-hit ${state.filmboxUnlocked ? "hidden" : ""}" type="button" data-dev-id="Z-F1" data-dev-label="3桁南京錠" style="left:44%; top:41%; width:12%; height:21%;" aria-label="3桁ダイヤル錠を操作する"></button>
        <button id="hit-filmbox-neg" class="zoom-hit ${(!state.filmboxUnlocked || state.gotNegative) ? "hidden" : ""}" type="button" data-dev-id="Z-F3" data-dev-label="ネガフィルム" style="left:28%; top:38%; width:44%; height:10%;" aria-label="ネガフィルムを取る"></button>

        <div class="dial-lock-panel ${(dialPanelOpen && !state.filmboxUnlocked) ? "" : "hidden"}" id="dial-lock-panel">
          <div class="dial-lock-row">
            ${[0, 1, 2]
              .map(
                (idx) => `
              <div class="dial-col">
                <button class="dial-step-btn" type="button" data-dial-idx="${idx}" data-delta="1">▲</button>
                <div class="dial-wheel" id="dial-wheel-${idx}">${state.filmboxDial[idx]}</div>
                <button class="dial-step-btn" type="button" data-dial-idx="${idx}" data-delta="-1">▼</button>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="dial-lock-actions">
            <button id="btn-dial-close" class="minimal-btn" type="button">閉じる</button>
            <button id="btn-dial-try" class="minimal-btn primary" type="button">開錠</button>
          </div>
        </div>
      </div>
      `
    );

    const fbImg = document.getElementById("zoom-filmbox-img");
    const padlockBtn = document.getElementById("hit-padlock");
    const negBtn = document.getElementById("hit-filmbox-neg");
    const dialPanel = document.getElementById("dial-lock-panel");

    function syncFilmboxUi() {
      swapImgIfNeeded(fbImg, getFilmboxImg());
      padlockBtn.classList.toggle("hidden", state.filmboxUnlocked);
      negBtn.classList.toggle("hidden", !state.filmboxUnlocked || state.gotNegative);
      dialPanel.classList.toggle("hidden", !dialPanelOpen || state.filmboxUnlocked);
    }

    padlockBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くてダイヤルが見えない。"); return; }
      Sound.tap();
      dialPanelOpen = true;
      syncFilmboxUi();
    });

    negBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて中がよく見えない。"); return; }
      Sound.pickup();
      state.gotNegative = true;
      addItem("negative");
      state.selectedItem = "negative";
      setMessage("箱の中からキャリア入りの「ネガフィルム」を取り出した。");
      syncFilmboxUi();
      render();
    });

    stageZoomContentEl.querySelectorAll("[data-dial-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Sound.dial();
        const idx = Number(btn.dataset.dialIdx);
        const delta = Number(btn.dataset.delta);
        state.filmboxDial[idx] = (state.filmboxDial[idx] + delta + 10) % 10;
        const wheelEl = document.getElementById(`dial-wheel-${idx}`);
        if (wheelEl) wheelEl.textContent = String(state.filmboxDial[idx]);
        saveState();
      });
    });

    document.getElementById("btn-dial-close").addEventListener("click", () => {
      Sound.tap();
      dialPanelOpen = false;
      syncFilmboxUi();
    });

    document.getElementById("btn-dial-try").addEventListener("click", () => {
      const matched = FILMBOX_CODE.every((n, i) => state.filmboxDial[i] === n);
      if (matched) {
        Sound.unlock();
        state.filmboxUnlocked = true;
        dialPanelOpen = false;
        setMessage("カチャッ。ダイヤル錠が外れ、フィルム保管箱のフタが開いた。");
        syncFilmboxUi();
        render();
      } else {
        Sound.error();
        setMessage("番号が違うようだ。びくともしない。");
      }
    });
  }

  // ========== 拡大6-B：スツール・ゴミ箱 → 廃棄された赤塗りつぶしメモ ==========
  function openStoolZoom() {
    warmImages(["assets/zoom-memo-white.jpg", "assets/zoom-memo-safe.jpg"]);
    const tint = getZoomTintClass();
    openZoom(
      "stool",
      `
      <div class="zoom-scene-box ${tint}">
        <img src="assets/zoom-stool.jpg?v=5" alt="スツールとゴミ箱" class="zoom-scene-img" draggable="false" />
        <button id="hit-trash-memo" class="zoom-hit" type="button" data-dev-id="Z-TR1" data-dev-label="ゴミ箱のメモ" style="left:55%; top:45%; width:24%; height:36%;" aria-label="ゴミ箱の中を覗く"></button>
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
    const tint = getZoomTintClass();
    const imgSrc = isSafelightOnly() ? "assets/zoom-memo-safe.jpg" : "assets/zoom-memo-white.jpg";
    openZoom(
      "memo",
      `
      <div class="zoom-scene-box ${tint}">
        <img src="${imgSrc}" alt="ゴミ箱に捨てられた保管箱のメモ" class="zoom-scene-img" draggable="false" />
      </div>
      `
    );
  }

  // ========== 拡大7：壁面照明スイッチ盤（インプレース画像＆色調切替：0ms！） ==========
  function getSwitchesImg() {
    const w = state.whiteLight ? "1" : "0";
    const s = state.safeLight ? "1" : "0";
    return `assets/zoom-switches-${w}${s}.jpg?v=4`;
  }

  function openSwitchesZoom() {
    warmImages([
      "assets/zoom-switches-10.jpg?v=4",
      "assets/zoom-switches-01.jpg?v=4",
      "assets/zoom-switches-11.jpg?v=4",
      "assets/zoom-switches-00.jpg?v=4"
    ]);
    openZoom(
      "switches",
      `
      <div id="zoom-switches-box" class="zoom-scene-box ${getZoomTintClass()}">
        <img id="zoom-switches-img" src="${getSwitchesImg()}" alt="暗室照明スイッチ盤" class="zoom-scene-img" draggable="false" />
        <button id="sw-white" class="zoom-hit" type="button" data-dev-id="Z-S1" data-dev-label="白灯スイッチ" style="left:36%; top:43%; width:12%; height:22%;" aria-label="白灯スイッチ"></button>
        <button id="sw-safe" class="zoom-hit" type="button" data-dev-id="Z-S2" data-dev-label="安全灯スイッチ" style="left:51.5%; top:43%; width:12%; height:22%;" aria-label="安全灯スイッチ"></button>
      </div>
      `
    );

    const swBox = document.getElementById("zoom-switches-box");
    const swImg = document.getElementById("zoom-switches-img");
    function syncSwitchesUi() {
      swBox.className = `zoom-scene-box ${getZoomTintClass()}`;
      swapImgIfNeeded(swImg, getSwitchesImg());
    }

    document.getElementById("sw-white").addEventListener("click", () => {
      Sound.switchFlip();
      const turningOn = !state.whiteLight;
      state.whiteLight = turningOn;
      if (turningOn) {
        const fogged = checkPaperFogging();
        if (fogged) {
          setMessage("パチッ。白灯が点いた瞬間、定着前の印画紙が感光して真っ黒になった。");
        } else {
          setMessage("パチッ。白灯を点けた。");
        }
      } else if (state.safeLight) {
        setMessage("パチッ。白灯を消した。室内が赤色安全灯だけに包まれる。");
      } else {
        setMessage("パチッ。白灯を消した。室内が真っ暗になった。");
      }
      syncSwitchesUi();
      render();
    });

    document.getElementById("sw-safe").addEventListener("click", () => {
      Sound.switchFlip();
      state.safeLight = !state.safeLight;
      if (state.safeLight && !state.whiteLight) {
        setMessage("パチッ。赤色安全灯が灯った。");
      } else if (state.safeLight && state.whiteLight) {
        setMessage("パチッ。赤色安全灯を入れた。白灯が点いたままだと赤い光は目立たない。");
      } else if (!state.whiteLight) {
        setMessage("パチッ。安全灯を消した。室内が真っ暗になった。");
      } else {
        setMessage("パチッ。安全灯を消した。");
      }
      syncSwitchesUi();
      render();
    });
  }

  // ========== 拡大8：備品ラック（インプレース更新） ==========
  function openRackZoom() {
    warmImages(["assets/zoom-rack-taken.jpg", "assets/scene-door-nobeaker.jpg"]);
    const tint = getZoomTintClass();
    const imgSrc = state.gotBeaker ? "assets/zoom-rack-taken.jpg" : "assets/zoom-rack.jpg";
    openZoom(
      "rack",
      `
      <div class="zoom-scene-box ${tint}">
        <img id="zoom-rack-img" src="${imgSrc}" alt="備品ラック" class="zoom-scene-img" draggable="false" />
        <button id="hit-rack-beaker" class="zoom-hit ${state.gotBeaker ? "hidden" : ""}" type="button" data-dev-id="Z-R1" data-dev-label="計量カップ" style="left:39%; top:50%; width:10%; height:14%;" aria-label="計量カップを取る"></button>
      </div>
      `
    );

    const beakerBtn = document.getElementById("hit-rack-beaker");
    beakerBtn.addEventListener("click", () => {
      if (isBlackout()) { Sound.tap(); setMessage("暗くて棚がよく見えない。"); return; }
      Sound.pickup();
      state.gotBeaker = true;
      addItem("beakerEmpty");
      state.selectedItem = "beakerEmpty";
      setMessage("ラックの中段から「計量カップ」を取った。");
      swapImgIfNeeded(document.getElementById("zoom-rack-img"), "assets/zoom-rack-taken.jpg");
      beakerBtn.classList.add("hidden");
      render();
    });
  }

  // ========== 拡大9：6桁解除キーパッド ==========
  function renderKeypadDisplayHtml(buf) {
    const chars = [];
    for (let i = 0; i < 6; i++) {
      if (i < buf.length) {
        chars.push(`<span>${buf[i]}</span>`);
      } else {
        chars.push(`<span class="kp-placeholder">-</span>`);
      }
    }
    return chars.join("");
  }

  function openKeypadZoom() {
    keypadBuffer = "";
    const tint = getZoomTintClass();
    openZoom(
      "keypad",
      `
      <div class="zoom-scene-box ${tint}">
        <img src="assets/zoom-keypad.jpg" alt="解除キーパッド" class="zoom-scene-img" draggable="false" />
        <div id="kp-display" class="keypad-art-lcd">${renderKeypadDisplayHtml("")}</div>
        <div class="keypad-art-grid">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="kp-art-btn" data-key="${n}" type="button">${n}</button>`).join("")}
          <button class="kp-art-btn kp-art-clear" data-key="C" type="button">C</button>
          <button class="kp-art-btn" data-key="0" type="button">0</button>
          <button class="kp-art-btn kp-art-enter" data-key="OK" type="button">OK</button>
        </div>
      </div>
      `
    );

    const display = document.getElementById("kp-display");
    const updateDisplay = () => {
      display.classList.remove("error");
      display.innerHTML = renderKeypadDisplayHtml(keypadBuffer);
    };

    stageZoomContentEl.querySelectorAll(".kp-art-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.key;
        if (key === "C") {
          Sound.keypadBeep();
          keypadBuffer = "";
          updateDisplay();
          return;
        }
        if (key === "OK") {
          if (keypadBuffer === ANSWER_CODE) {
            Sound.clear();
            forceCloseAllZoom();
            triggerClear();
          } else {
            Sound.error();
            display.classList.add("error");
            if (keypadBuffer === NAIVE_UNMIRRORED_CODE) {
              setMessage("エラー音。番号が違うようだ。写真の扉や文字の向きをよく見直してみよう。");
            } else {
              setMessage("エラー音。解除コードが違うようだ。");
            }
            keypadBuffer = "";
            setTimeout(updateDisplay, 420);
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
        detail: "赤マジックの下から保管箱の番号「483」が浮かび上がります。フィルム保管箱の3桁ダイヤル錠を 4-8-3 に合わせて開錠しましょう。"
      };
    }
    if (!state.gotNegative) {
      return {
        soft: "開いたフィルム保管箱の中を調べてみよう。",
        detail: "フィルム保管箱の拡大画面から「ネガフィルム」を取り出せます。"
      };
    }
    if (!isFixerReady()) {
      if (!state.gotFixer && !state.tray3FixerPoured) {
        return {
          soft: "現像シンクの右バット（定着液）が空になっている。薬品棚を確認しよう。",
          detail: "薬品棚の右端にある「定着原液（1:1）」を取り、右バットへ注ぎましょう。"
        };
      }
      if (!state.gotBeaker && !state.tray3WaterPoured) {
        return {
          soft: "定着原液は「1:1」の濃縮タイプ。同量の水を汲む道具が部屋のどこかにあるはず。",
          detail: "「03 遮光扉・スイッチ」右下の備品ラックから「計量カップ」を取り、シンクの蛇口で水を汲んで右バットへ注ぎましょう。"
        };
      }
      return {
        soft: "計量カップでシンクの蛇口から水を汲み、右バットを1:1に調合しよう。",
        detail: "現像トレイの拡大画面で計量カップを選択して上の蛇口をクリックし、水入りカップを右バットへ注ぎましょう。"
      };
    }
    if (!state.photoDeveloped) {
      if (!state.negativeLoaded) {
        return {
          soft: "手に入れた「ネガフィルム」を引き伸ばし機にセットしよう。",
          detail: "「02 引き伸ばし機」を拡大し、ネガフィルムを選択して上部の挿入口をクリックしましょう。"
        };
      }
      if (!isInFocus()) {
        return {
          soft: "引き伸ばし機のピントが合っていないようだ。蛇腹の横についている丸いノブを調べてみよう。",
          detail: "安全灯だけの状態で、引き伸ばし機・蛇腹右側のフォーカスノブをクリックし、右のホイールを上下に動かしてイーゼル上の投影像が一番くっきり見える位置で止めましょう。"
        };
      }
      if (state.easelPaper !== "exposed" && !hasItem("paperExposed") && !hasItem("paperDeveloping") && !hasItem("paperStopped")) {
        if (state.whiteLight) {
          return {
            soft: "印画紙を扱うときは、感光しない照明に切り替える必要がある。",
            detail: "照明スイッチ盤で「白灯」OFF・「安全灯」ONにしてから、左の黒い遮光箱を開けて印画紙を取り出しましょう。"
          };
        }
        return {
          soft: "印画紙をイーゼルに置き、右の露光タイマーを拡大して適正時間で焼き付けよう。",
          detail: "乾燥ラインのテストストリップを見ると「8s」が最も鮮明です。露光タイマーをクリックして拡大し、ダイヤルを「8s」に合わせて赤いボタンで露光しましょう。"
        };
      }
      return {
        soft: "露光した印画紙を、現像シンクの3つのバットへ左から順番に通そう。",
        detail: "安全灯だけの状態のまま、露光済み印画紙を「左（現像）→ 中央（停止）→ 右（定着）」の順に浸すと「現像済みの写真」が完成します。"
      };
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
      document.getElementById("detail-hint-area").innerHTML = `
        <div class="hint-card" style="border-left-color:#cbd5e1; margin-bottom:0;">${hint.detail}</div>
      `;
    });
  }

  // ========== インタラクション ==========
  function handleAction(action) {
    switch (action) {
      case "trays":
        Sound.tap();
        setMessage(
          isBlackout()
            ? "暗くてよく見えない。"
            : isFixerReady()
              ? "3つのバットすべてに液が満たされている。"
              : (state.tray3FixerPoured || state.tray3WaterPoured)
                ? "右の定着バットは水位が半分だ。1:1になるようもう片方を加える必要がある。"
                : "左から現像・停止のバットには液が入っているが、右の定着バットだけ空だ。"
        );
        openTraysZoom();
        break;
      case "bottles":
        Sound.tap();
        setMessage(
          isBlackout()
            ? "暗くて瓶のラベルが読めない。"
            : state.gotFixer
              ? "現像液と停止液の瓶が残っている。"
              : "遮光瓶が3本並んでいる。右端の瓶だけ満タンだ。"
        );
        openBottlesZoom();
        break;
      case "drying":
        Sound.tap();
        setMessage(
          isBlackout()
            ? "暗くて写真が見えない。"
            : "テストストリップと完成したモノクロ写真が干されている。"
        );
        openDryingZoom();
        break;
      case "drain":
        Sound.tap();
        setMessage("排水口と空のバケツだけだ。何もない。");
        openSimpleZoom("drain", "assets/zoom-drain.jpg", "排水口とバケツ");
        break;
      case "enlarger":
        Sound.tap();
        setMessage(
          isBlackout()
            ? "暗くて引き伸ばし機が見えない。"
            : state.negativeLoaded
              ? "ネガフィルムがセットされた引き伸ばし機だ。"
              : "アナログの引き伸ばし機と露光タイマーだ。"
        );
        openEnlargerZoom();
        break;
      case "paperbox":
        Sound.tap();
        setMessage(
          isBlackout()
            ? "暗くて手元が見えない。"
            : state.whiteLight
              ? "印画紙の遮光箱だ。白灯の下では開けないほうがいい。"
              : state.paperboxOpen
                ? "開いた遮光箱の中に未使用の印画紙が入っている。"
                : "印画紙の遮光箱だ。安全灯だけなら開けられる。"
        );
        openPaperboxZoom();
        break;
      case "filmbox":
        Sound.tap();
        if (isBlackout()) {
          setMessage("暗くてよく見えない。");
        } else if (!state.filmboxUnlocked) {
          setMessage("3桁のダイヤル錠がかかったフィルム保管箱だ。");
        } else if (!state.gotNegative) {
          setMessage("開いた箱の中に35mmネガフィルムが収まっている。");
        } else {
          setMessage("空になったフィルム保管箱だ。");
        }
        openFilmboxZoom();
        break;
      case "stool":
        Sound.tap();
        setMessage(
          isBlackout()
            ? "暗くて足元がよく見えない。"
            : "スツールの横のゴミ箱に、丸めた紙切れが捨てられている。"
        );
        openStoolZoom();
        break;
      case "door":
        Sound.doorLocked();
        setMessage("重い遮光扉は閉館ロックされている。ハンドルを回しても開かない。");
        break;
      case "keypad":
        Sound.tap();
        setMessage("遮光扉の解除キーパッドだ。右下のタイルに何かシールを剥がした跡がある。");
        openKeypadZoom();
        break;
      case "switches":
        Sound.tap();
        setMessage("暗室の照明スイッチ盤だ。白灯と安全灯の2系統がある。");
        openSwitchesZoom();
        break;
      case "rack":
        Sound.tap();
        setMessage(
          state.gotBeaker
            ? "漏斗や予備のバットが並んでいる。"
            : "漏斗や計量カップ、予備のバットが並んでいる。"
        );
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
    }
  });

  // ========== クリア＆シェア ==========
  function formatTime(ms) {
    const totalSec = Math.max(1, Math.floor(ms / 1000));
    const min = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const sec = String(totalSec % 60).padStart(2, "0");
    return `${min}:${sec}`;
  }

  function triggerClear() {
    state.cleared = true;
    statTimeEl.textContent = formatTime(Date.now() - state.startedAt);
    statHintsEl.textContent = String(state.hintsUsed);
    shareFeedbackEl.textContent = "";
    clearSave();
    Sound.updateEnvironment({
      room: state.room,
      whiteLight: true,
      safeLight: false,
      cleared: true
    });
    clearScreen.classList.add("active");
  }

  btnShare.addEventListener("click", async () => {
    Sound.tap();
    const pageUrl = location.protocol.startsWith("http")
      ? `\n${location.origin}${location.pathname}`
      : "";
    const text = `『PM 11:48 の暗室』脱出成功\nTIME ${statTimeEl.textContent} / HINT ${statHintsEl.textContent}${pageUrl}\n#ミニ脱出ゲーム`;
    try {
      await navigator.clipboard.writeText(text);
      shareFeedbackEl.textContent = "クリップボードにコピーしました。";
    } catch (_) {
      shareFeedbackEl.textContent = text;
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
      ["switchFlip", "壁スイッチ"],
      ["dial", "ダイヤル"],
      ["unlock", "南京錠開錠"],
      ["boxOpen", "遮光箱"],
      ["paper", "印画紙"],
      ["pour", "注水・調合"],
      ["splash", "バットに浸す"],
      ["shutter", "露光シャッター"],
      ["timerTick", "露光タイマー"],
      ["keypadBeep", "テンキー"],
      ["doorLocked", "施錠扉"],
      ["clear", "遮光扉開放"]
    ];

    const ambList = [
      ["none", "環境音OFF"],
      ["drip", "シンクの水滴"]
    ];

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
        if (Sound.isMuted()) {
          Sound.toggleMute();
          btnSound.textContent = "音 ON";
        }
        currentAmb = btn.dataset.amb;
        Sound.setSoloAmbient(currentAmb);
        ambButtons.forEach((b) => b.classList.toggle("active", b.dataset.amb === currentAmb));
        statusEl.textContent = `再生中: ${btn.textContent}`;
      });
    });

    modalBody.querySelectorAll("[data-se]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (Sound.isMuted()) {
          Sound.toggleMute();
          btnSound.textContent = "音 ON";
        }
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
    if (soundTestBtn) {
      soundTestBtn.addEventListener("click", () => openSoundTestModal());
    }
    document.getElementById("menu-title").addEventListener("click", () => {
      Sound.tap();
      closeModal();
      saveStateNow();
      checkContinueButton();
      titleScreen.classList.add("active");
    });
    document.getElementById("menu-reset").addEventListener("click", () => {
      Sound.tap();
      closeModal();
      startNewGame();
    });
  });

  function startNewGame() {
    state = createInitialState();
    forceCloseAllZoom();
    clearSave();
    setMessage("午後11時48分。遮光扉が閉館ロックされている。");
    titleScreen.classList.remove("active");
    clearScreen.classList.remove("active");
    render();
    startPolitePreload();
  }

  function checkContinueButton() {
    const saved = loadSavedState();
    btnContinue.classList.toggle("hidden", !saved);
  }

  btnStart.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    startNewGame();
  });

  btnContinue.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    const saved = loadSavedState();
    if (saved) {
      state = saved;
      titleScreen.classList.remove("active");
      setMessage("つづきから再開した。");
      render();
      startPolitePreload();
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    startNewGame();
  });

  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    gameTitle: "PM 11:48 の暗室",
    getRoomInfo() {
      if (activeZoom) {
        return {
          index: `zoom:${activeZoom}`,
          name: ZOOM_LABELS[activeZoom] || `拡大:${activeZoom}`,
          sceneId: "stage-zoom"
        };
      }
      return {
        index: state.room,
        name: ROOM_NAMES[state.room],
        sceneId: SCENE_IDS[state.room]
      };
    },
    toggleSafelight() {
      if (!isSafelightOnly()) {
        state.whiteLight = false;
        state.safeLight = true;
        setMessage("[DEV] 赤色安全灯を単独点灯。");
      } else {
        state.whiteLight = true;
        state.safeLight = false;
        setMessage("[DEV] 白灯へ復帰。");
      }
      render();
      if (activeZoom) refreshActiveZoom();
    },
    grantMaterials() {
      state.whiteLight = false;
      state.safeLight = true;
      state.gotFixer = true;
      state.gotBeaker = true;
      state.filmboxUnlocked = true;
      state.gotNegative = true;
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
    showClearScreen() {
      forceCloseAllZoom();
      triggerClear();
    }
  };

  warmImages(TIER1_IMAGES);
  checkContinueButton();
  render();
})();
