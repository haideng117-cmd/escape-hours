(() => {
  const V = "v=10";
  const a = (p) => `${p}?${V}`;

  const STORAGE_KEY = "0215_laundromat_save_v10";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";

  const KEYPAD_TEMPLATE = "HSMMSH";
  const ANSWER_CODE = "014289"; // UV時計 09:42:18 -> HSMMSH -> 014289
  const MAIN_CAPACITY = 30;
  const CIRCUIT_AMPS = { light: 15, washers: 15, uv: 20 };

  const ROOM_NAMES = ["洗濯機", "自販機・ベンチ", "出入口・配電盤"];
  const SCENE_IDS = ["scene-front", "scene-right", "scene-left"];

  const ASSETS = {
    sceneFront: a("assets/scene-front.webp"),
    sceneFrontUv: a("assets/scene-front-uv.webp"),
    sceneFrontOff: a("assets/scene-front-off.webp"),
    sceneRight: a("assets/scene-right.webp"),
    sceneRightUv: a("assets/scene-right-uv.webp"),
    sceneRightOff: a("assets/scene-right-off.webp"),
    sceneLeft: a("assets/scene-left.webp"),
    sceneLeftUv: a("assets/scene-left-uv.webp"),
    sceneLeftOff: a("assets/scene-left-off.webp"),
    sceneClockNoHandNormal: a("assets/parts/scene-clock-nohand-normal.webp"),
    sceneClockNoHandUv: a("assets/parts/scene-clock-nohand-uv.webp"),
    sceneClockWithHandUv: a("assets/parts/scene-clock-withhand-uv.webp"),

    clockBase: a("assets/zoom-clock-base.webp"),
    clockUvBase: a("assets/zoom-clock-uv-base.webp"),
    clockHandNormal: a("assets/layers/layer-clock-hand-normal.webp"),
    clockHandUv: a("assets/layers/layer-clock-hand-uv.webp"),
    clockPinNormal: a("assets/parts/clock-pin-normal.webp"),
    clockPinUv: a("assets/parts/clock-pin-uv.webp"),

    vendingBg: a("assets/zoom-vending-bg.webp"),
    vendingCoin: a("assets/layers/layer-vending-coin.webp"),
    vendingTestLcd: a("assets/parts/vending-test-lcd.webp"),
    vendingDummyBox: a("assets/parts/vending-dummy-box.webp"),

    panelClosed: a("assets/zoom-panel-closed.webp"),
    panelOpen: a("assets/zoom-panel-open.webp"),
    brMainOff: a("assets/parts/br-main-off.webp"),
    brMainTrip: a("assets/parts/br-main-trip.webp"),
    brMainTripFlag: a("assets/parts/br-main-trip-flag.webp"),
    brLightOff: a("assets/parts/br-light-off.webp"),
    brWashersOff: a("assets/parts/br-washers-off.webp"),
    brUvOn: a("assets/parts/br-uv-on.webp"),

    keypadBg: a("assets/zoom-keypad.webp"),
    zoomBench: a("assets/zoom-bench.webp"),
    zoomTrash: a("assets/zoom-trash.webp"),
    zoomWasherOpen: a("assets/zoom-washer-open.webp")
  };

  const DIGIT_SRCS = {};
  "0123456789hsm".split("").forEach((ch) => {
    DIGIT_SRCS[ch] = a(`assets/digits/${ch}.webp`);
  });

  // Nano Banana 3 trim_layers.py 出力座標（%表記・ズレ 0px）
  const LAYER_STYLE = {
    clockHandNormal: "left:42.22%; top:48.33%; width:29.72%; height:4.27%;",
    clockHandUv: "left:42.22%; top:48.54%; width:29.72%; height:2.92%;",
    clockPin: "left:46.67%; top:47.29%; width:6.67%; height:5.21%;",
    vendingCoin: "left:60.00%; top:95.21%; width:6.25%; height:2.40%;",
    vendingTestLcd: "left:63.75%; top:12.71%; width:10.83%; height:4.48%;",
    vendingDummyBox: "left:32.50%; top:70.94%; width:30.69%; height:10.62%;",
    brMain: "left:46.67%; top:32.40%; width:6.53%; height:9.79%;",
    brMainTripFlag: "left:55.00%; top:37.08%; width:3.47%; height:2.50%;",
    brLight: "left:34.17%; top:60.94%; width:6.25%; height:7.40%;",
    brWashers: "left:42.64%; top:60.94%; width:6.25%; height:7.40%;",
    brUv: "left:51.25%; top:60.94%; width:6.11%; height:7.40%;"
  };

  const ITEM_DEFS = {
    minuteHand: {
      id: "minuteHand",
      name: "時計の長針",
      inspectable: false,
      desc: "壁掛け時計から外れた細長い金属の長針。狭い隙間の奥にあるものをかき出せそうだ。",
      img: a("assets/item-hand.webp")
    },
    testCoin: {
      id: "testCoin",
      name: "テストコイン",
      inspectable: false,
      desc: "100円玉とまったく同じサイズの真鍮コイン。「TEST」と刻印されている。",
      img: a("assets/item-coin.webp")
    },
    dummyBox: {
      id: "dummyBox",
      name: "点検用ダミー箱",
      inspectable: true,
      desc: "自販機の点検モードで出てきた管理用の箱。振ると中で金属がカチャッと鳴る。",
      img: a("assets/item-box.webp")
    },
    key: {
      id: "key",
      name: "小さな鍵",
      inspectable: false,
      desc: "点検用ダミー箱の中に入っていた小さな鍵。",
      img: a("assets/item-key.webp")
    }
  };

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

  // Tier 1: 初期部屋＋隣接基本シーンのみ先行
  const TIER1_IMAGES = [
    ASSETS.sceneFront,
    ASSETS.sceneRight,
    ASSETS.sceneLeft
  ];

  // Tier 2: はじめる後に裏で 3 枚ずつプリロード
  const PRELOAD_IMAGES = [
    ASSETS.sceneFrontUv, ASSETS.sceneRightUv, ASSETS.sceneLeftUv,
    ASSETS.sceneFrontOff, ASSETS.sceneRightOff, ASSETS.sceneLeftOff,
    ASSETS.clockBase, ASSETS.clockHandNormal, ASSETS.clockPinNormal,
    ASSETS.clockUvBase, ASSETS.clockHandUv, ASSETS.clockPinUv,
    ASSETS.vendingBg, ASSETS.vendingCoin, ASSETS.vendingTestLcd, ASSETS.vendingDummyBox,
    ASSETS.panelClosed, ASSETS.panelOpen, ASSETS.brMainOff, ASSETS.brMainTrip, ASSETS.brMainTripFlag,
    ASSETS.brLightOff, ASSETS.brWashersOff, ASSETS.brUvOn,
    ASSETS.keypadBg, ASSETS.zoomBench, ASSETS.zoomTrash, ASSETS.zoomWasherOpen,
    ASSETS.sceneClockNoHandNormal, ASSETS.sceneClockNoHandUv, ASSETS.sceneClockWithHandUv,
    ITEM_DEFS.minuteHand.img, ITEM_DEFS.testCoin.img, ITEM_DEFS.dummyBox.img, ITEM_DEFS.key.img,
    ...Object.values(DIGIT_SRCS)
  ];

  let bgPreloadStarted = false;
  function startBgPreload() {
    warmImages(TIER1_IMAGES);
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    let idx = 0;
    function nextBatch() {
      if (idx >= PRELOAD_IMAGES.length) return;
      warmImages(PRELOAD_IMAGES.slice(idx, idx + 3));
      idx += 3;
      setTimeout(nextBatch, 90);
    }
    setTimeout(nextBatch, 220);
  }

  function createInitialState() {
    return {
      room: 0,
      inventory: [],
      selectedItem: null,
      minuteHandDetached: false,
      everTookMinuteHand: false,
      gotCoin: false,
      vendingDispensed: false,
      boughtDummy: false,
      openedDummy: false,
      panelUnlocked: false,
      mainBreakerOn: true,
      mainTripped: false,
      brLight: true,
      brWashers: true,
      brUv: false,
      washer1Open: false,
      washer2Open: false,
      washer3Open: false,
      cleared: false,
      hintsUsed: 0,
      startedAt: Date.now()
    };
  }

  let state = createInitialState();
  let keypadBuffer = "";
  let keypadErrTimer = null;
  let activeZoom = null; // null | "vending" | "clock" | "panel" | "keypad" | "trash" | "bench" | "washer"
  let activeWasherNum = 1;

  const ZOOM_LABELS = {
    vending: "拡大:洗剤自販機",
    clock: "拡大:壁掛け時計",
    panel: "拡大:分電盤",
    keypad: "拡大:KEYPAD",
    trash: "拡大:ゴミ箱",
    bench: "拡大:ベンチ",
    washer: "拡大:洗濯機"
  };

  const titleScreen = document.getElementById("title-screen");
  const clearScreen = document.getElementById("clear-screen");
  const btnStart = document.getElementById("btn-start");
  const btnContinue = document.getElementById("btn-continue");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const navRoomsEl = document.getElementById("nav-rooms");
  const btnZoomBack = document.getElementById("btn-zoom-back");
  const btnHint = document.getElementById("btn-hint");
  const btnSound = document.getElementById("btn-sound");
  const btnMenu = document.getElementById("btn-menu");
  const btnShare = document.getElementById("btn-share");
  const btnReplay = document.getElementById("btn-replay");
  const roomIndexEl = document.getElementById("room-index");
  const roomNameEl = document.getElementById("room-name");
  const lightBadgeEl = document.getElementById("light-badge");
  const stageZoomEl = document.getElementById("stage-zoom");
  const stageZoomContentEl = document.getElementById("stage-zoom-content");
  const messageEl = document.getElementById("message-text");
  const inventoryEl = document.getElementById("inventory-slots");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");
  const statTimeEl = document.getElementById("stat-time");
  const statHintsEl = document.getElementById("stat-hints");
  const shareFeedbackEl = document.getElementById("share-feedback");

  const sceneFrontImg = document.getElementById("scene-front-img");
  const sceneRightImg = document.getElementById("scene-right-img");
  const sceneLeftImg = document.getElementById("scene-left-img");
  const sceneLeftClockPatch = document.getElementById("scene-left-clock-patch");

  // ========== 電気計算 ==========
  function calcBranchLoad() {
    return (
      (state.brLight ? CIRCUIT_AMPS.light : 0) +
      (state.brWashers ? CIRCUIT_AMPS.washers : 0) +
      (state.brUv ? CIRCUIT_AMPS.uv : 0)
    );
  }

  function isLightPowered() { return state.mainBreakerOn && state.brLight; }
  function isWashersPowered() { return state.mainBreakerOn && state.brWashers; }
  function isUvPowered() { return state.mainBreakerOn && state.brUv; }

  function evaluateBreakers() {
    if (!state.mainBreakerOn) return false;
    if (calcBranchLoad() > MAIN_CAPACITY) {
      state.mainBreakerOn = false;
      state.mainTripped = true;
      Sound.breakerTrip();
      setMessage("バチンッ！主幹ブレーカーが落ちた。");
      return true;
    }
    state.mainTripped = false;
    return false;
  }

  // ========== セーブ＆ロード（220ms デバウンス） ==========
  let saveTimer = null;
  function saveState() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    }, 220);
  }

  function flushSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.room === "number" && !parsed.cleared) {
        return { ...createInitialState(), ...parsed };
      }
    } catch (_) {}
    return null;
  }

  function clearSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  }

  // ========== 共通ユーティリティ ==========
  function setSrcIfChanged(imgEl, src) {
    if (imgEl && imgEl.getAttribute("src") !== src) {
      imgEl.setAttribute("src", src);
    }
  }

  function setMessage(text) {
    messageEl.textContent = text;
  }

  function getZoomTintClass() {
    const lightOn = isLightPowered();
    const uvOn = isUvPowered();
    if (!lightOn && uvOn) return "uv-tint";
    if (!lightOn && !uvOn) return "dark-tint";
    return "";
  }

  // ========== 描画更新 ==========
  function render() {
    SCENE_IDS.forEach((id, idx) => {
      document.getElementById(id).classList.toggle("active", idx === state.room);
    });
    document.querySelectorAll(".room-dots .dot").forEach((dot, idx) => {
      dot.classList.toggle("active", idx === state.room);
    });
    roomIndexEl.textContent = `0${state.room + 1}`;
    roomNameEl.textContent = ROOM_NAMES[state.room];

    const lightOn = isLightPowered();
    const uvOn = isUvPowered();
    const washersOn = isWashersPowered();
    const isUvOnly = !lightOn && uvOn;
    const isBlackout = !lightOn && !uvOn;

    // 実写照明差分にそのまま切替（CSS hue-rotate / 偽蛍光灯オーバーレイゼロ）
    setSrcIfChanged(
      sceneFrontImg,
      isUvOnly ? ASSETS.sceneFrontUv : (isBlackout ? ASSETS.sceneFrontOff : ASSETS.sceneFront)
    );
    setSrcIfChanged(
      sceneRightImg,
      isUvOnly ? ASSETS.sceneRightUv : (isBlackout ? ASSETS.sceneRightOff : ASSETS.sceneRight)
    );
    setSrcIfChanged(
      sceneLeftImg,
      isUvOnly ? ASSETS.sceneLeftUv : (isBlackout ? ASSETS.sceneLeftOff : ASSETS.sceneLeft)
    );

    // 引き図の壁掛け時計（長針着脱＆UV表示を実写パッチで同期）
    if (isUvOnly) {
      setSrcIfChanged(
        sceneLeftClockPatch,
        state.minuteHandDetached ? ASSETS.sceneClockNoHandUv : ASSETS.sceneClockWithHandUv
      );
      sceneLeftClockPatch.classList.remove("hidden");
    } else if (!isBlackout && state.minuteHandDetached) {
      setSrcIfChanged(sceneLeftClockPatch, ASSETS.sceneClockNoHandNormal);
      sceneLeftClockPatch.classList.remove("hidden");
    } else {
      sceneLeftClockPatch.classList.add("hidden");
    }

    // 照明ステータスバッジ
    lightBadgeEl.classList.remove("hidden", "uv-pill", "trip-pill");
    if (isUvOnly) {
      lightBadgeEl.textContent = "UV";
      lightBadgeEl.classList.add("uv-pill");
    } else if (state.mainTripped) {
      lightBadgeEl.textContent = "TRIP";
      lightBadgeEl.classList.add("trip-pill");
    } else if (isBlackout) {
      lightBadgeEl.textContent = "OFF";
    } else {
      lightBadgeEl.classList.add("hidden");
    }

    if (washersOn) {
      state.washer1Open = false;
      state.washer2Open = false;
      state.washer3Open = false;
    }

    // 拡大表示中はナビバーを「‹ 戻る」へ切替
    const isZoomed = Boolean(activeZoom);
    stageZoomEl.classList.toggle("hidden", !isZoomed);
    navRoomsEl.classList.toggle("hidden", isZoomed);
    btnZoomBack.classList.toggle("hidden", !isZoomed);

    // インベントリ描画
    renderInventory();

    // 状態連動サウンド同期
    Sound.updateEnvironment({
      room: state.room,
      washersOn,
      uvOn,
      lightOn,
      cleared: state.cleared
    });

    saveState();
    window.dispatchEvent(new CustomEvent("game:rendered"));
  }

  function renderInventory() {
    inventoryEl.innerHTML = "";
    for (let i = 0; i < 4; i++) {
      const itemId = state.inventory[i];
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "item-slot";
      if (!itemId) {
        slot.classList.add("empty");
        slot.disabled = true;
      } else {
        const def = ITEM_DEFS[itemId];
        if (state.selectedItem === itemId) slot.classList.add("selected");
        if (def.inspectable) {
          const dot = document.createElement("span");
          dot.className = "item-inspect-dot";
          dot.title = "詳しく調べられる";
          slot.appendChild(dot);
        }
        const img = document.createElement("img");
        img.src = def.img;
        img.alt = def.name;
        img.className = "item-thumb";
        img.draggable = false;
        const label = document.createElement("span");
        label.className = "item-slot-name";
        label.textContent = def.name;
        slot.appendChild(img);
        slot.appendChild(label);
        slot.addEventListener("click", () => onInventoryClick(itemId));
      }
      inventoryEl.appendChild(slot);
    }
  }

  // ========== アイテム操作（安定スロット replaceItem 対応） ==========
  function addItem(itemId) {
    if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
  }

  function removeItem(itemId) {
    state.inventory = state.inventory.filter((id) => id !== itemId);
    if (state.selectedItem === itemId) state.selectedItem = null;
  }

  function replaceItem(oldId, newId) {
    const idx = state.inventory.indexOf(oldId);
    if (idx !== -1) state.inventory[idx] = newId;
    else if (!state.inventory.includes(newId)) state.inventory.push(newId);
    if (state.selectedItem === oldId) state.selectedItem = newId;
  }

  function onInventoryClick(itemId) {
    const def = ITEM_DEFS[itemId];
    Sound.tap();
    if (state.selectedItem === itemId) {
      openItemInspectModal(itemId);
      return;
    }
    state.selectedItem = itemId;
    setMessage(
      def.inspectable
        ? `「${def.name}」を選択中。（もう一度タップで詳しく調べる）`
        : `「${def.name}」を選択中。`
    );
    render();
    if (activeZoom) syncActiveZoom();
  }

  // ========== 拡大ビュー制御（インプレース同期対応） ==========
  function openZoom(type, htmlContent) {
    activeZoom = type;
    stageZoomContentEl.innerHTML = htmlContent;
    render();
  }

  function closeZoom() {
    if (!activeZoom) return;
    if (keypadErrTimer) {
      clearTimeout(keypadErrTimer);
      keypadErrTimer = null;
    }
    activeZoom = null;
    stageZoomContentEl.innerHTML = "";
    render();
  }

  function syncActiveZoom() {
    if (!activeZoom) return;
    if (activeZoom === "clock") syncClockZoom();
    else if (activeZoom === "vending") syncVendingZoom();
    else if (activeZoom === "panel") syncPanelZoom();
    else if (activeZoom === "keypad") syncKeypadZoom();
  }

  btnZoomBack.addEventListener("click", () => {
    Sound.tap();
    closeZoom();
  });

  // ========== モーダル制御 ==========
  function openModal(title, htmlContent) {
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modalBackdrop.classList.remove("hidden");
  }

  let soundTestOpen = false;
  function closeModal() {
    const resumeGameAudio = soundTestOpen;
    soundTestOpen = false;
    Sound.setSoloAmbient(null);
    modalBackdrop.classList.add("hidden");
    modalBody.innerHTML = "";
    if (resumeGameAudio && !titleScreen.classList.contains("active")) {
      Sound.startExperience();
    }
  }

  modalClose.addEventListener("click", () => { Sound.tap(); closeModal(); });
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) { Sound.tap(); closeModal(); }
  });

  function openItemInspectModal(itemId) {
    const def = ITEM_DEFS[itemId];
    if (itemId === "dummyBox" && !state.openedDummy) {
      openModal(
        def.name,
        `
        <div class="inspect-box">
          <div id="btn-open-dummy-art" class="inspect-art clickable" title="開ける">
            <img src="${def.img}" alt="${def.name}" draggable="false" />
          </div>
          <p style="margin:0; font-size:0.84rem; line-height:1.65; color:#cbd5e1;">${def.desc}</p>
          <button id="btn-open-dummy" class="minimal-btn primary" style="width:100%;" type="button">箱を開ける</button>
        </div>
        `
      );
      const handleOpen = () => {
        Sound.pickup();
        state.openedDummy = true;
        replaceItem("dummyBox", "key");
        closeModal();
        setMessage("点検用ダミー箱の中から「小さな鍵」が出てきた。");
        render();
      };
      document.getElementById("btn-open-dummy").addEventListener("click", handleOpen);
      document.getElementById("btn-open-dummy-art").addEventListener("click", handleOpen);
      return;
    }

    openModal(
      def.name,
      `
      <div class="inspect-box">
        <div class="inspect-art">
          <img src="${def.img}" alt="${def.name}" draggable="false" />
        </div>
        <p style="margin:0; font-size:0.84rem; line-height:1.65; color:#cbd5e1;">${def.desc}</p>
      </div>
      `
    );
  }

  // ========== 壁掛け時計拡大（Nano Banana 3 レイヤー分解・SVGゼロ） ==========
  function openClockZoom() {
    warmImages([ASSETS.clockBase, ASSETS.clockUvBase, ASSETS.clockHandNormal, ASSETS.clockHandUv, ASSETS.clockPinNormal, ASSETS.clockPinUv]);
    openZoom(
      "clock",
      `
      <div id="clock-zoom-canvas" class="zoom-canvas">
        <img id="clock-zoom-bg" src="${ASSETS.clockBase}" alt="壁掛け時計" class="zoom-bg-img" draggable="false" />
        <img id="clock-zoom-hand" src="${ASSETS.clockHandNormal}" alt="" class="layer-img clock-hand-layer" style="${LAYER_STYLE.clockHandNormal}" draggable="false" />
        <img id="clock-zoom-pin" src="${ASSETS.clockPinNormal}" alt="" class="layer-img clock-pin-layer" style="${LAYER_STYLE.clockPin}" draggable="false" />
        <button id="clock-detach-btn" class="zoom-hit" type="button" aria-label="時計の長針" style="left:46%; top:45%; width:32%; height:10%;"></button>
        <button id="clock-reattach-btn" class="zoom-hit hidden" type="button" aria-label="時計の中心に長針をはめ直す" style="left:30%; top:33%; width:54%; height:30%;"></button>
      </div>
      `
    );

    document.getElementById("clock-detach-btn").addEventListener("click", () => {
      if (state.minuteHandDetached) return;
      Sound.pickup();
      state.minuteHandDetached = true;
      state.everTookMinuteHand = true;
      addItem("minuteHand");
      state.selectedItem = "minuteHand";
      setMessage("ポロッと外れた。「時計の長針」を手に入れた。");
      render();
      syncClockZoom();
    });

    document.getElementById("clock-reattach-btn").addEventListener("click", () => {
      if (!(state.minuteHandDetached && state.selectedItem === "minuteHand")) return;
      reattachMinuteHand();
      syncClockZoom();
    });

    syncClockZoom();
  }

  function syncClockZoom() {
    const canvas = document.getElementById("clock-zoom-canvas");
    if (!canvas) return;
    const isUvOnly = !isLightPowered() && isUvPowered();
    const isDark = !isLightPowered() && !isUvPowered();
    canvas.className = `zoom-canvas ${isDark ? "dark-tint" : ""}`;

    const bg = document.getElementById("clock-zoom-bg");
    const hand = document.getElementById("clock-zoom-hand");
    const pin = document.getElementById("clock-zoom-pin");
    const detachBtn = document.getElementById("clock-detach-btn");
    const reattachBtn = document.getElementById("clock-reattach-btn");

    setSrcIfChanged(bg, isUvOnly ? ASSETS.clockUvBase : ASSETS.clockBase);
    setSrcIfChanged(hand, isUvOnly ? ASSETS.clockHandUv : ASSETS.clockHandNormal);
    hand.style.cssText = isUvOnly ? LAYER_STYLE.clockHandUv : LAYER_STYLE.clockHandNormal;
    setSrcIfChanged(pin, isUvOnly ? ASSETS.clockPinUv : ASSETS.clockPinNormal);

    hand.classList.toggle("hidden", state.minuteHandDetached);
    detachBtn.classList.toggle("hidden", state.minuteHandDetached);
    reattachBtn.classList.toggle("hidden", !(state.minuteHandDetached && state.selectedItem === "minuteHand"));
  }

  function reattachMinuteHand() {
    Sound.switchClick();
    state.minuteHandDetached = false;
    removeItem("minuteHand");
    setMessage("カチッ。外していた長針を元の位置にはめ直した。");
    render();
  }

  // ========== 洗剤自販機拡大（レイヤー分解・単一フラグ制御・CSS TEST禁止） ==========
  function openVendingZoom() {
    warmImages([ASSETS.vendingBg, ASSETS.vendingCoin, ASSETS.vendingTestLcd, ASSETS.vendingDummyBox]);
    openZoom(
      "vending",
      `
      <div id="vending-zoom-canvas" class="zoom-canvas">
        <img src="${ASSETS.vendingBg}" alt="洗剤自販機" class="zoom-bg-img" draggable="false" />
        <img id="vending-coin-layer" src="${ASSETS.vendingCoin}" alt="" class="layer-img" style="${LAYER_STYLE.vendingCoin}" draggable="false" />
        <img id="vending-lcd-layer" src="${ASSETS.vendingTestLcd}" alt="" class="layer-img hidden" style="${LAYER_STYLE.vendingTestLcd}" draggable="false" />
        <img id="vending-box-layer" src="${ASSETS.vendingDummyBox}" alt="" class="layer-img hidden" style="${LAYER_STYLE.vendingDummyBox}" draggable="false" />
        <button id="vending-zoom-slot" class="zoom-hit guide-corner" type="button" aria-label="コイン投入口" style="left:61.5%; top:11.0%; width:15.5%; height:22.0%;"></button>
        <button id="vending-zoom-chute" class="zoom-hit guide-corner" type="button" aria-label="取り出し口" style="left:32.0%; top:70.0%; width:32.0%; height:12.5%;"></button>
        <button id="vending-zoom-under" class="zoom-hit guide-corner guide-corner-sm" type="button" aria-label="自販機の下の隙間" style="left:16.0%; top:91.8%; width:66.0%; height:7.2%;"></button>
      </div>
      `
    );

    document.getElementById("vending-zoom-slot").addEventListener("click", () => {
      const isTestMode = state.vendingDispensed || state.boughtDummy;
      if (isTestMode) {
        Sound.tap();
        setMessage("すでに点検モードになっている。");
      } else if (state.selectedItem === "testCoin") {
        Sound.coinInsert();
        state.vendingDispensed = true;
        removeItem("testCoin");
        setMessage("ピピッ。点検モードになり、取り出し口に何かが落ちた。");
        render();
        syncVendingZoom();
      } else {
        Sound.tap();
        setMessage("100円硬貨の投入口だ。");
      }
    });

    document.getElementById("vending-zoom-chute").addEventListener("click", () => {
      const hasBoxInChute = state.vendingDispensed && !state.boughtDummy;
      if (hasBoxInChute) {
        Sound.pickup();
        state.boughtDummy = true;
        addItem("dummyBox");
        setMessage("取り出し口から「点検用ダミー箱」を手に入れた。");
        render();
        syncVendingZoom();
      } else {
        Sound.tap();
        setMessage("取り出し口の中には何もない。");
      }
    });

    document.getElementById("vending-zoom-under").addEventListener("click", () => {
      if (state.gotCoin) {
        Sound.tap();
        setMessage("自販機の下にはもう何もない。");
      } else if (state.selectedItem === "minuteHand") {
        Sound.coin();
        state.gotCoin = true;
        addItem("testCoin");
        state.selectedItem = "testCoin";
        setMessage("時計の長針でかき出した。100円と同サイズの「テストコイン」を手に入れた。");
        render();
        syncVendingZoom();
      } else {
        Sound.tap();
        setMessage("自販機の下の狭い隙間にコインが落ちている。指も腕も入らない。");
      }
    });

    syncVendingZoom();
  }

  function syncVendingZoom() {
    const canvas = document.getElementById("vending-zoom-canvas");
    if (!canvas) return;
    canvas.className = `zoom-canvas ${getZoomTintClass()}`;
    const isTestMode = state.vendingDispensed || state.boughtDummy;
    const hasBoxInChute = state.vendingDispensed && !state.boughtDummy;
    document.getElementById("vending-coin-layer").classList.toggle("hidden", state.gotCoin);
    document.getElementById("vending-lcd-layer").classList.toggle("hidden", !isTestMode);
    document.getElementById("vending-box-layer").classList.toggle("hidden", !hasBoxInChute);
  }

  // ========== 分電盤拡大（実写マスク透過パーツ・インプレース更新・CSS疑似スイッチゼロ） ==========
  function openPanelZoom() {
    warmImages([
      ASSETS.panelClosed, ASSETS.panelOpen,
      ASSETS.brMainOff, ASSETS.brMainTrip, ASSETS.brMainTripFlag,
      ASSETS.brLightOff, ASSETS.brWashersOff, ASSETS.brUvOn
    ]);

    if (!state.panelUnlocked) {
      openZoom(
        "panel",
        `
        <div id="panel-closed-canvas" class="zoom-canvas ${getZoomTintClass()}">
          <img src="${ASSETS.panelClosed}" alt="閉じた分電盤" class="zoom-bg-img" draggable="false" />
          <button id="panel-door-hit" class="zoom-hit" type="button" aria-label="分電盤の扉と鍵穴" style="left:16%; top:14%; width:65%; height:73%;"></button>
        </div>
        `
      );
      document.getElementById("panel-door-hit").addEventListener("click", () => {
        if (state.selectedItem === "key") {
          Sound.unlock();
          state.panelUnlocked = true;
          removeItem("key");
          setMessage("ガチャッ。小さな鍵で分電盤が開いた。");
          render();
          openPanelZoom();
        } else {
          Sound.doorLocked();
          setMessage("鍵がかかっている。左側に小さな鍵穴がある。");
        }
      });
      return;
    }

    openZoom(
      "panel",
      `
      <div id="panel-open-canvas" class="zoom-canvas">
        <img src="${ASSETS.panelOpen}" alt="分電盤（内蓋）" class="zoom-bg-img" draggable="false" />
        <img id="br-main-patch" src="${ASSETS.brMainOff}" alt="" class="layer-img hidden" style="${LAYER_STYLE.brMain}" draggable="false" />
        <img id="br-trip-flag" src="${ASSETS.brMainTripFlag}" alt="" class="layer-img hidden" style="${LAYER_STYLE.brMainTripFlag}" draggable="false" />
        <img id="br-light-patch" src="${ASSETS.brLightOff}" alt="" class="layer-img hidden" style="${LAYER_STYLE.brLight}" draggable="false" />
        <img id="br-washers-patch" src="${ASSETS.brWashersOff}" alt="" class="layer-img hidden" style="${LAYER_STYLE.brWashers}" draggable="false" />
        <img id="br-uv-patch" src="${ASSETS.brUvOn}" alt="" class="layer-img hidden" style="${LAYER_STYLE.brUv}" draggable="false" />

        <button id="br-main" class="zoom-hit guide-corner" type="button" aria-label="主幹ブレーカー 30A" style="left:45.0%; top:31.0%; width:10.0%; height:12.6%;"></button>
        <button id="br-test" class="zoom-hit guide-corner guide-corner-sm" type="button" aria-label="漏電テストボタン" style="left:54.0%; top:32.0%; width:6.5%; height:5.0%;"></button>
        <button id="br-light" class="zoom-hit guide-corner" type="button" aria-label="店内照明ブレーカー 15A" style="left:33.3%; top:58.5%; width:8.0%; height:12.5%;"></button>
        <button id="br-washers" class="zoom-hit guide-corner" type="button" aria-label="洗濯機ブレーカー 15A" style="left:41.8%; top:58.5%; width:8.0%; height:12.5%;"></button>
        <button id="br-uv" class="zoom-hit guide-corner" type="button" aria-label="殺菌UV灯ブレーカー 20A" style="left:50.4%; top:58.5%; width:8.0%; height:12.5%;"></button>
      </div>
      `
    );

    document.getElementById("br-test").addEventListener("click", () => {
      if (!state.mainBreakerOn) {
        Sound.tap();
        return;
      }
      state.mainBreakerOn = false;
      state.mainTripped = true;
      Sound.breakerTrip();
      setMessage("バチンッ。テストボタンで主幹ELBが遮断した。");
      syncPanelZoom();
      render();
    });

    document.getElementById("br-main").addEventListener("click", () => {
      if (state.mainTripped || !state.mainBreakerOn) {
        const wasTripped = state.mainTripped;
        state.mainBreakerOn = true;
        const tripped = evaluateBreakers();
        if (!tripped) {
          Sound.breakerFlip();
          if (isUvPowered() && !isLightPowered()) {
            Sound.uvHum();
            setMessage("ブゥン…殺菌UV灯が点灯した。");
          } else {
            setMessage(wasTripped ? "ガチャン。主幹ブレーカーを復旧した。" : "ガチャン。主幹ブレーカーを入れた。");
          }
        }
      } else {
        Sound.breakerFlip();
        state.mainBreakerOn = false;
        state.mainTripped = false;
        setMessage("ガチャン。主幹ブレーカーを切った。");
      }
      syncPanelZoom();
      render();
    });

    function toggleBranch(key, label) {
      state[key] = !state[key];
      const tripped = evaluateBreakers();
      if (!tripped) {
        Sound.breakerFlip();
        if (key === "brUv" && isUvPowered() && !isLightPowered()) {
          Sound.uvHum();
          setMessage("ブゥン…殺菌UV灯が点灯した。");
        } else {
          setMessage(`ガチャン。「${label}」を${state[key] ? "入" : "切"}にした。`);
        }
      }
      syncPanelZoom();
      render();
    }

    document.getElementById("br-light").addEventListener("click", () => toggleBranch("brLight", "店内照明"));
    document.getElementById("br-washers").addEventListener("click", () => toggleBranch("brWashers", "洗濯機"));
    document.getElementById("br-uv").addEventListener("click", () => toggleBranch("brUv", "殺菌UV灯"));

    syncPanelZoom();
  }

  function syncPanelZoom() {
    const closedCanvas = document.getElementById("panel-closed-canvas");
    if (closedCanvas) {
      closedCanvas.className = `zoom-canvas ${getZoomTintClass()}`;
      return;
    }
    const canvas = document.getElementById("panel-open-canvas");
    if (!canvas) return;
    canvas.className = `zoom-canvas ${getZoomTintClass()}`;

    const mainPatch = document.getElementById("br-main-patch");
    const tripFlag = document.getElementById("br-trip-flag");
    if (state.mainTripped) {
      setSrcIfChanged(mainPatch, ASSETS.brMainTrip);
      mainPatch.classList.remove("hidden");
      tripFlag.classList.remove("hidden");
    } else if (!state.mainBreakerOn) {
      setSrcIfChanged(mainPatch, ASSETS.brMainOff);
      mainPatch.classList.remove("hidden");
      tripFlag.classList.add("hidden");
    } else {
      mainPatch.classList.add("hidden");
      tripFlag.classList.add("hidden");
    }

    document.getElementById("br-light-patch").classList.toggle("hidden", state.brLight);
    document.getElementById("br-washers-patch").classList.toggle("hidden", state.brWashers);
    document.getElementById("br-uv-patch").classList.toggle("hidden", !state.brUv);
  }

  // ========== 6桁キーパッド拡大（実写LCD透過スプライト＋透明物理ボタン） ==========
  function openKeypadZoom() {
    keypadBuffer = "";
    warmImages([ASSETS.keypadBg, ...Object.values(DIGIT_SRCS)]);

    const keyCoords = [
      ["1", 38.6, 47.1], ["2", 46.5, 47.1], ["3", 54.4, 47.1],
      ["4", 38.6, 53.2], ["5", 46.5, 53.2], ["6", 54.4, 53.2],
      ["7", 38.6, 59.2], ["8", 46.5, 59.2], ["9", 54.4, 59.2],
      ["C", 38.6, 65.0], ["0", 46.5, 65.0], ["OK", 54.4, 65.0]
    ];

    const slotImgs = Array.from({ length: 6 }, (_, i) => {
      const ch = KEYPAD_TEMPLATE[i].toLowerCase();
      return `<img id="kp-slot-${i}" class="kp-lcd-char" src="${DIGIT_SRCS[ch]}" alt="" draggable="false" />`;
    }).join("");

    const keyButtons = keyCoords.map(([k, l, t]) =>
      `<button class="zoom-hit kp-key-hit" type="button" data-key="${k}" aria-label="${k === "C" ? "クリア" : (k === "OK" ? "決定" : k)}" style="left:${l}%; top:${t}%; width:7.4%; height:5.3%;"></button>`
    ).join("");

    openZoom(
      "keypad",
      `
      <div id="keypad-zoom-canvas" class="zoom-canvas ${getZoomTintClass()}">
        <img src="${ASSETS.keypadBg}" alt="キーパッド" class="zoom-bg-img" draggable="false" />
        <div id="kp-lcd-slots" class="kp-lcd-slots" aria-label="キーパッド液晶">${slotImgs}</div>
        ${keyButtons}
      </div>
      `
    );

    stageZoomContentEl.querySelectorAll(".kp-key-hit").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.key;
        const lcdEl = document.getElementById("kp-lcd-slots");
        if (keypadErrTimer) {
          clearTimeout(keypadErrTimer);
          keypadErrTimer = null;
          if (lcdEl) lcdEl.classList.remove("error");
        }
        if (key === "C") {
          Sound.keypadBeep();
          keypadBuffer = "";
          updateKeypadDigits();
          return;
        }
        if (key === "OK") {
          if (keypadBuffer === ANSWER_CODE) {
            Sound.clear();
            closeZoom();
            triggerClear();
          } else {
            Sound.error();
            if (lcdEl) lcdEl.classList.add("error");
            keypadBuffer = "";
            keypadErrTimer = setTimeout(() => {
              keypadErrTimer = null;
              if (lcdEl) lcdEl.classList.remove("error");
              updateKeypadDigits();
            }, 380);
          }
          return;
        }
        if (keypadBuffer.length < 6) {
          Sound.keypadBeep();
          keypadBuffer += key;
          updateKeypadDigits();
        }
      });
    });

    syncKeypadZoom();
  }

  function updateKeypadDigits() {
    for (let i = 0; i < 6; i++) {
      const el = document.getElementById(`kp-slot-${i}`);
      if (!el) continue;
      const ch = i < keypadBuffer.length ? keypadBuffer[i] : KEYPAD_TEMPLATE[i].toLowerCase();
      setSrcIfChanged(el, DIGIT_SRCS[ch]);
      el.style.opacity = i < keypadBuffer.length ? "1" : "0.62";
    }
  }

  function syncKeypadZoom() {
    const canvas = document.getElementById("keypad-zoom-canvas");
    if (!canvas) return;
    canvas.className = `zoom-canvas ${getZoomTintClass()}`;
    updateKeypadDigits();
  }

  // ========== 単純拡大ビュー（ベンチ・ゴミ箱・停止中の洗濯機） ==========
  function openSimpleZoom(zoomType, title, imgSrc) {
    openZoom(
      zoomType,
      `
      <div class="zoom-canvas ${getZoomTintClass()}">
        <img src="${imgSrc}" alt="${title}" class="zoom-bg-img" draggable="false" />
      </div>
      `
    );
  }

  // ========== 動的ヒント ==========
  function getCurrentHint() {
    if (!state.everTookMinuteHand) {
      return {
        soft: "出入口エリアにある「壁掛け時計」を拡大して調べてみよう。",
        detail: "壁掛け時計（2:15:35）を拡大し、グラついている長針をタップすると外せます。"
      };
    }
    if (!state.gotCoin) {
      return {
        soft: "手に入れた細長い「時計の長針」で、狭い隙間の奥にあるものを取れそうだ。",
        detail: "自販機の下の隙間にコインが落ちています。「時計の長針」を選択してタップしよう。"
      };
    }
    if (!state.vendingDispensed) {
      return {
        soft: "拾った「テストコイン」は100円玉と同じサイズ。自販機を拡大して入れてみよう。",
        detail: "洗剤自販機を拡大し、「テストコイン」を選択した状態で右上のコイン投入口をタップしよう。"
      };
    }
    if (!state.boughtDummy) {
      return {
        soft: "自販機の取り出し口に何か落ちている。",
        detail: "自販機の拡大画面で下の取り出し口をタップして「点検用ダミー箱」を受け取ろう。"
      };
    }
    if (!state.openedDummy) {
      return {
        soft: "出てきた「点検用ダミー箱」の中を調べてみよう。",
        detail: "アイテム欄で「点検用ダミー箱」を2回タップして拡大し、箱を開けると小さな鍵が出ます。"
      };
    }
    if (!state.panelUnlocked) {
      return {
        soft: "小さな鍵で開けられる場所があるはず。",
        detail: "出入口エリアの「配電盤」を、小さな鍵を選択してタップしよう。"
      };
    }
    if (!isUvPowered() || isLightPowered()) {
      return {
        soft: "主幹ブレーカーの定格は30A。殺菌UV灯（20A）を点けるにはどうすればいいだろう？",
        detail: "「店内照明（15A）」と「洗濯機（15A）」を両方OFFにし、主幹が落ちていればONに戻してから「殺菌UV灯（20A）」を単独でONにしよう。"
      };
    }
    if (state.minuteHandDetached) {
      return {
        soft: "UV光の下で壁掛け時計を見てみよう。針が1本足りない。",
        detail: "アイテム欄で「時計の長針」を選択した状態で壁掛け時計をタップすると、元の位置にはめ直せます。"
      };
    }
    return {
      soft: "キーパッドの液晶をよく見て。『HHMMSS』ではなく『HSMMSH』の並びになっている。",
      detail: "時計は HH=09, MM=42, SS=18。これを HSMMSH の順に並べ替えると「014289」になります。"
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
  function handleWasherClick(num, stateKey) {
    if (isWashersPowered()) {
      Sound.tap();
      setMessage(`${num}号機が回っている。運転中は扉が開かない。`);
    } else {
      Sound.switchClick();
      state[stateKey] = true;
      activeWasherNum = num;
      setMessage(`止まった${num}号機の扉を開けた。濡れた洗濯物が入っているだけだ。`);
      openSimpleZoom("washer", `${num}号機`, ASSETS.zoomWasherOpen);
    }
  }

  function handleAction(action) {
    switch (action) {
      case "washer1": handleWasherClick(1, "washer1Open"); break;
      case "washer2": handleWasherClick(2, "washer2Open"); break;
      case "washer3": handleWasherClick(3, "washer3Open"); break;
      case "bench":
        Sound.tap();
        setMessage("ベンチの上にも下にも、何もない。");
        openSimpleZoom("bench", "ベンチ", ASSETS.zoomBench);
        break;
      case "trash":
        Sound.tap();
        setMessage("空のペットボトルと洗剤の空き箱だけだ。");
        openSimpleZoom("trash", "ゴミ箱", ASSETS.zoomTrash);
        break;
      case "under-vending":
        if (state.gotCoin) {
          Sound.tap();
          setMessage("自販機の下にはもう何もない。");
        } else if (state.selectedItem === "minuteHand") {
          Sound.coin();
          state.gotCoin = true;
          addItem("testCoin");
          state.selectedItem = "testCoin";
          setMessage("時計の長針でかき出した。100円と同サイズの「テストコイン」を手に入れた。");
          render();
        } else {
          Sound.tap();
          setMessage("自販機の下の狭い隙間にコインが落ちている。指も腕も入らない。");
          openVendingZoom();
        }
        break;
      case "vending":
        Sound.tap();
        if (state.vendingDispensed && !state.boughtDummy) {
          setMessage("取り出し口に何か落ちている。");
        } else if (state.boughtDummy) {
          setMessage("洗剤自販機は点検モードになっている。");
        } else {
          setMessage("洗剤のミニ自販機だ。100円硬貨を入れる仕組みらしい。");
        }
        openVendingZoom();
        break;
      case "door":
        Sound.doorLocked();
        setMessage("自動ドアはロックされている。外では静かに雨が降っている。");
        break;
      case "keypad":
        Sound.tap();
        setMessage("自動ドアの解除キーパッドだ。");
        openKeypadZoom();
        break;
      case "clock":
        if (state.minuteHandDetached && state.selectedItem === "minuteHand") {
          reattachMinuteHand();
          openClockZoom();
        } else {
          Sound.tap();
          const lightOn = isLightPowered();
          const uvOn = isUvPowered();
          if (!lightOn && uvOn) {
            setMessage(
              state.minuteHandDetached
                ? "UV光に照らされた文字盤に数字が浮かんでいる。長針が抜けている。"
                : "UV光で文字盤に数字が浮かび上がっている。"
            );
          } else if (!lightOn && !uvOn) {
            setMessage("暗くて文字盤がよく見えない。");
          } else if (!state.minuteHandDetached) {
            setMessage("「2:15:35」で止まっている。カバーが外れていて、長針がグラついている。");
          } else {
            setMessage("長針を外した壁掛け時計だ。短針と秒針は止まったまま。");
          }
          openClockZoom();
        }
        break;
      case "panel":
        Sound.tap();
        if (!state.panelUnlocked) {
          setMessage("分電盤の扉には小さな鍵穴がある。");
        }
        openPanelZoom();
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
      washersOn: false,
      uvOn: false,
      lightOn: true,
      cleared: true
    });
    clearScreen.classList.add("active");
  }

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `『AM 2:15 のコインランドリー』脱出成功\nTIME ${statTimeEl.textContent} / HINT ${statHintsEl.textContent}\nhttps://escape-hours.ellan-hub.workers.dev/0215/\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/0215/";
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
      ["coin", "硬貨を拾う"],
      ["coinInsert", "コイン投入"],
      ["unlock", "鍵を開ける"],
      ["breakerFlip", "ブレーカー"],
      ["breakerTrip", "過負荷トリップ"],
      ["switchClick", "洗濯機の扉"],
      ["doorLocked", "施錠ドア"],
      ["keypadBeep", "テンキー"],
      ["error", "エラー"],
      ["pickup", "アイテム取得"],
      ["tap", "クリック"],
      ["clear", "自動ドア開放"]
    ];
    const ambList = [
      ["none", "環境音OFF"],
      ["rain", "街の小雨"],
      ["washer", "洗濯機動作音"]
    ];

    openModal(
      "サウンド試聴",
      `
      <div class="sound-test-section">
        <p class="sound-test-label">BGM — Lyria 4 (assets/bgm.mp3)</p>
        <audio id="st-bgm-player" class="sound-test-audio" controls preload="auto" src="assets/bgm.mp3"></audio>
      </div>
      <div class="sound-test-section">
        <p class="sound-test-label">AMBIENT — 生録音 環境音（単体テスト）</p>
        <div class="sound-test-grid" style="grid-template-columns: repeat(3, 1fr);">
          ${ambList.map(([id, label]) => `<button class="sound-chip-btn ${id === "none" ? "active" : ""}" data-amb="${id}" type="button">${label}</button>`).join("")}
        </div>
      </div>
      <div class="sound-test-section">
        <p class="sound-test-label">SE — 生録音 効果音（1クリック試聴）</p>
        <div class="sound-test-grid">
          ${seList.map(([fn, label]) => `<button class="sound-chip-btn" data-se="${fn}" type="button">${label}</button>`).join("")}
        </div>
        <p id="st-status" class="sound-status-note">※ 各ボタンで単体再生できます。閉じると通常のゲーム音に戻ります。</p>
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
      flushSave();
      closeModal();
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
    activeZoom = null;
    stageZoomContentEl.innerHTML = "";
    clearSave();
    setMessage("深夜2時15分。自動ドアが開かない。");
    titleScreen.classList.remove("active");
    clearScreen.classList.remove("active");
    startBgPreload();
    render();
  }

  function checkContinueButton() {
    btnContinue.classList.toggle("hidden", !loadSavedState());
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
      startBgPreload();
      render();
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    startNewGame();
  });

  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    gameTitle: "AM 2:15 のコインランドリー",
    getRoomInfo() {
      if (activeZoom) {
        return {
          index: `zoom:${activeZoom}`,
          name: activeZoom === "washer" ? `拡大:${activeWasherNum}号機` : (ZOOM_LABELS[activeZoom] || `拡大:${activeZoom}`),
          sceneId: "stage-zoom"
        };
      }
      return {
        index: state.room,
        name: ROOM_NAMES[state.room],
        sceneId: SCENE_IDS[state.room]
      };
    },
    toggleLight() {
      if (!isUvPowered()) {
        state.mainBreakerOn = true;
        state.mainTripped = false;
        state.brLight = false;
        state.brWashers = false;
        state.brUv = true;
        setMessage("[DEV] 殺菌UV灯を単独点灯。");
      } else {
        state.mainBreakerOn = true;
        state.mainTripped = false;
        state.brLight = true;
        state.brWashers = true;
        state.brUv = false;
        setMessage("[DEV] 通常点灯へ復帰。");
      }
      render();
      if (activeZoom) syncActiveZoom();
    },
    toggleWasher2() {
      state.panelUnlocked = true;
      render();
      openPanelZoom();
    },
    grantItemsToKey() {
      state.minuteHandDetached = true;
      state.everTookMinuteHand = true;
      state.gotCoin = true;
      state.vendingDispensed = true;
      state.boughtDummy = true;
      state.openedDummy = true;
      state.inventory = ["minuteHand", "key"];
      state.selectedItem = "key";
      setMessage("[DEV] 長針・鍵を付与。");
      render();
    },
    openSoundTest() { openSoundTestModal(); },
    showClearScreen() { closeZoom(); triggerClear(); }
  };

  warmImages(TIER1_IMAGES);
  checkContinueButton();
  render();
})();
