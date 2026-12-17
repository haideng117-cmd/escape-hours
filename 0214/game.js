(() => {
  const STORAGE_KEY = "week01_laundromat_save_v6";
  const DEV_MODE_AVAILABLE =
    (location.hostname === "localhost" || location.hostname === "127.0.0.1") &&
    new URLSearchParams(location.search).get("dev") === "1";
  const KEYPAD_TEMPLATE = "HSMMSH";
  const ANSWER_CODE = "014289"; // UV時計 09:42:18 -> HSMMSH -> 014289
  const MAIN_CAPACITY = 30;
  const CIRCUIT_AMPS = { light: 15, washers: 15, uv: 20 };

  const ROOM_NAMES = ["洗濯機", "自販機・ベンチ", "出入口・配電盤"];
  const SCENE_IDS = ["scene-front", "scene-right", "scene-left"];

  const CLOCK_UV_NUMS = [
    "31", // 12時
    "04", // 1時
    "09", // 2時 (短針 / HH)
    "42", // 3時 (長針 / MM)
    "56", // 4時
    "23", // 5時
    "11", // 6時
    "18", // 7時 (秒針 / SS)
    "47", // 8時
    "03", // 9時
    "29", // 10時
    "51"  // 11時
  ];

  const ITEM_DEFS = {
    minuteHand: {
      id: "minuteHand",
      name: "時計の長針",
      inspectable: false,
      desc: "壁掛け時計から外れた細長い金属の長針。狭い隙間の奥にあるものをかき出せそうだ。",
      img: "assets/item-hand.jpg"
    },
    testCoin: {
      id: "testCoin",
      name: "テストコイン",
      inspectable: false,
      desc: "100円玉とまったく同じサイズの真鍮コイン。「TEST」と刻印されている。",
      img: "assets/item-coin.jpg"
    },
    dummyBox: {
      id: "dummyBox",
      name: "点検用ダミー箱",
      inspectable: true,
      desc: "自販機の点検モードで出てきた管理用の箱。振ると中で金属がカチャッと鳴る。",
      img: "assets/item-box.jpg"
    },
    key: {
      id: "key",
      name: "小さな鍵",
      inspectable: false,
      desc: "点検用ダミー箱の中に入っていた小さな鍵。",
      img: "assets/item-key.jpg"
    }
  };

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
    "assets/scene-front.jpg",
    "assets/scene-right.jpg",
    "assets/scene-left.jpg"
  ];

  const PRELOAD_IMAGES = [
    "assets/scene-right-nocoin.jpg",
    "assets/clock-face.jpg",
    "assets/panel-closed.jpg",
    "assets/panel-bg.jpg",
    "assets/zoom-vending.jpg",
    "assets/zoom-vending-nocoin.jpg",
    "assets/zoom-vending-box.jpg",
    "assets/zoom-keypad.jpg",
    "assets/zoom-trash.jpg",
    "assets/zoom-bench.jpg",
    "assets/item-hand.jpg",
    "assets/item-coin.jpg",
    "assets/item-box.jpg",
    "assets/item-key.jpg"
  ];

  let bgPreloadStarted = false;
  function preloadAssets() {
    warmImages(TIER1_IMAGES);
    if (bgPreloadStarted) return;
    bgPreloadStarted = true;
    let idx = 0;
    function nextBatch() {
      if (idx >= PRELOAD_IMAGES.length) return;
      warmImages(PRELOAD_IMAGES.slice(idx, idx + 3));
      idx += 3;
      setTimeout(nextBatch, 110);
    }
    setTimeout(nextBatch, 250);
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
  let activeZoom = null; // null | "vending" | "clock" | "panel" | "keypad" | "trash" | "bench"

  const ZOOM_LABELS = {
    vending: "拡大:洗剤自販機",
    clock: "拡大:壁掛け時計",
    panel: "拡大:分電盤",
    keypad: "拡大:KEYPAD",
    trash: "拡大:ゴミ箱",
    bench: "拡大:ベンチ"
  };

  const titleScreen = document.getElementById("title-screen");
  const clearScreen = document.getElementById("clear-screen");
  const btnStart = document.getElementById("btn-start");
  const btnContinue = document.getElementById("btn-continue");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnHint = document.getElementById("btn-hint");
  const btnSound = document.getElementById("btn-sound");
  const btnMenu = document.getElementById("btn-menu");
  const btnShare = document.getElementById("btn-share");
  const btnReplay = document.getElementById("btn-replay");
  const roomIndexEl = document.getElementById("room-index");
  const roomNameEl = document.getElementById("room-name");
  const lightBadgeEl = document.getElementById("light-badge");
  const stageFrame = document.getElementById("stage-frame");
  const stageZoomEl = document.getElementById("stage-zoom");
  const stageZoomContentEl = document.getElementById("stage-zoom-content");
  const btnZoomBack = document.getElementById("btn-zoom-back");
  const roomDotsEl = document.querySelector(".room-dots");
  const messageEl = document.getElementById("message-text");
  const inventoryEl = document.getElementById("inventory-slots");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.getElementById("modal-close");
  const statTimeEl = document.getElementById("stat-time");
  const statHintsEl = document.getElementById("stat-hints");
  const shareFeedbackEl = document.getElementById("share-feedback");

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

  // ========== セーブ＆ロード ==========
  function saveState() {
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
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  }

  // ========== 描画更新 ==========
  function setMessage(text) {
    messageEl.textContent = text;
  }

  function renderWasher(prefix, isPowered, isOpen) {
    document.getElementById(`${prefix}-led-dot`).classList.toggle("stopped", !isPowered);
    document.getElementById(`${prefix}-drum`).classList.toggle("stopped", !isPowered);
    document.getElementById(`${prefix}-open-layer`).classList.toggle("hidden", isPowered || !isOpen);
  }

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

    stageFrame.classList.toggle("uv-mode", !lightOn && uvOn);
    stageFrame.classList.toggle("blackout-mode", !lightOn && !uvOn);

    lightBadgeEl.classList.remove("hidden", "uv-pill", "trip-pill");
    if (!lightOn && uvOn) {
      lightBadgeEl.textContent = "UV";
      lightBadgeEl.classList.add("uv-pill");
    } else if (state.mainTripped) {
      lightBadgeEl.textContent = "TRIP";
      lightBadgeEl.classList.add("trip-pill");
    } else if (!lightOn && !uvOn) {
      lightBadgeEl.textContent = "OFF";
    } else {
      lightBadgeEl.classList.add("hidden");
    }

    if (washersOn) {
      state.washer1Open = false;
      state.washer2Open = false;
      state.washer3Open = false;
    }
    renderWasher("w1", washersOn, state.washer1Open);
    renderWasher("w2", washersOn, state.washer2Open);
    renderWasher("w3", washersOn, state.washer3Open);

    // 自販機の下のコイン（差分画像へ自然切替・丸パッチなし）
    const rightImg = document.getElementById("scene-right-img");
    const targetRightSrc = state.gotCoin ? "assets/scene-right-nocoin.jpg" : "assets/scene-right.jpg";
    if (rightImg && rightImg.getAttribute("src") !== targetRightSrc) {
      rightImg.setAttribute("src", targetRightSrc);
    }
    document.getElementById("vending-coin-glint").classList.toggle("hidden", state.gotCoin);
    document.getElementById("vending-mode-lamp").classList.toggle("hidden", !(state.vendingDispensed || state.boughtDummy));

    // 拡大ビュー表示中は左右移動とドットを隠す
    const isZoomed = Boolean(activeZoom);
    stageZoomEl.classList.toggle("hidden", !isZoomed);
    btnPrev.classList.toggle("hidden", isZoomed);
    btnNext.classList.toggle("hidden", isZoomed);
    if (roomDotsEl) roomDotsEl.classList.toggle("hidden", isZoomed);

    // シーン上のミニ時計の長針
    document.getElementById("scene-clock-minute-hand").classList.toggle("hidden", state.minuteHandDetached);

    // アイテム欄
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
        if (state.selectedItem === itemId) {
          slot.classList.add("selected");
        }
        slot.innerHTML = `
          ${def.inspectable ? '<span class="item-inspect-dot" title="詳しく調べられる"></span>' : ""}
          <img src="${def.img}" alt="${def.name}" class="item-thumb" draggable="false" />
          <span class="item-slot-name">${def.name}</span>
        `;
        slot.addEventListener("click", () => onInventoryClick(itemId));
      }
      inventoryEl.appendChild(slot);
    }

    // 状態連動の環境音（雨音・洗濯機回転音・UVハミング・BGMバランス）を同期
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

  // ========== アイテム操作 ==========
  function addItem(itemId) {
    if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
  }

  function removeItem(itemId) {
    state.inventory = state.inventory.filter((id) => id !== itemId);
    if (state.selectedItem === itemId) state.selectedItem = null;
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
    if (activeZoom) refreshActiveZoom();
  }

  // ========== ステージ内シームレス拡大ビュー制御 ==========
  function openZoom(type, htmlContent) {
    activeZoom = type;
    stageZoomContentEl.innerHTML = htmlContent;
    render();
  }

  function closeZoom() {
    if (!activeZoom) return;
    activeZoom = null;
    stageZoomContentEl.innerHTML = "";
    render();
  }

  function refreshActiveZoom() {
    if (!activeZoom) return;
    if (activeZoom === "vending") openVendingModal();
    else if (activeZoom === "clock") openClockModal();
    else if (activeZoom === "panel") openPowerPanelModal();
    else if (activeZoom === "keypad") openKeypadModal();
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

  modalClose.addEventListener("click", () => {
    Sound.tap();
    closeModal();
  });

  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) {
      Sound.tap();
      closeModal();
    }
  });

  function openItemInspectModal(itemId) {
    const def = ITEM_DEFS[itemId];
    if (itemId === "dummyBox" && !state.openedDummy) {
      openModal(
        def.name,
        `
        <div class="inspect-box">
          <div id="btn-open-dummy-art" class="inspect-art clickable" title="開ける">
            <img src="${def.img}" alt="${def.name}" />
          </div>
          <p style="margin:0; font-size:0.84rem; line-height:1.65; color:#cbd5e1;">${def.desc}</p>
          <button id="btn-open-dummy" class="minimal-btn primary" style="width:100%;" type="button">箱を開ける</button>
        </div>
        `
      );
      const handleOpen = () => {
        Sound.pickup();
        state.openedDummy = true;
        removeItem("dummyBox");
        addItem("key");
        state.selectedItem = "key";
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
          <img src="${def.img}" alt="${def.name}" />
        </div>
        <p style="margin:0; font-size:0.84rem; line-height:1.65; color:#cbd5e1;">${def.desc}</p>
      </div>
      `
    );
  }

  // ========== 壁掛け時計の拡大モーダル（生成文字盤＋精密針＋UV蛍光12数字） ==========
  function openClockModal() {
    const lightOn = isLightPowered();
    const uvOn = isUvPowered();
    const isUvOnly = !lightOn && uvOn;
    const isDark = !lightOn && !uvOn;

    const shortColor = isUvOnly ? "#f43f5e" : (isDark ? "#475569" : "#181c22");
    const longColor = isUvOnly ? "#38bdf8" : (isDark ? "#475569" : "#252b34");
    const secColor = isUvOnly ? "#facc15" : (isDark ? "#334155" : "#991b1b");

    const uvNumbersSvg = isUvOnly
      ? CLOCK_UV_NUMS.map((uvNum, idx) => {
          const deg = idx * 30 - 90;
          const rad = (deg * Math.PI) / 180;
          const r = 74;
          const x = (120 + r * Math.cos(rad)).toFixed(1);
          const y = (120 + r * Math.sin(rad) + 4.5).toFixed(1);
          return `<text x="${x}" y="${y}" text-anchor="middle" fill="#c4b5fd" font-size="13.5" font-weight="bold" font-family="monospace">${uvNum}</text>`;
        }).join("")
      : "";

    const canReattachHere = state.minuteHandDetached && state.selectedItem === "minuteHand";

    openZoom(
      "clock",
      `
      <div class="clock-zoom-stage">
        <svg id="clock-zoom-svg" viewBox="0 0 240 240" style="width:100%; height:100%; border-radius:8px; ${canReattachHere ? "cursor:pointer;" : ""}">
          <defs>
            <clipPath id="zoomClockInner"><circle cx="120" cy="120" r="95" /></clipPath>
          </defs>
          <image href="assets/clock-face.jpg" x="-16" y="-16" width="272" height="272" />
          ${isDark ? '<circle cx="120" cy="120" r="96" fill="rgba(7, 9, 14, 0.82)" />' : ""}
          ${isUvOnly ? '<circle cx="120" cy="120" r="95" fill="rgba(11, 7, 34, 0.88)" clip-path="url(#zoomClockInner)" />' : ""}
          ${uvNumbersSvg}
          <!-- 短針（2時方向 = 60° -> 09） -->
          <line x1="120" y1="120" x2="162" y2="95.5" stroke="${shortColor}" stroke-width="6" stroke-linecap="round" />
          <!-- 秒針（7時方向 = 210° -> 18） -->
          <line x1="120" y1="120" x2="88" y2="175" stroke="${secColor}" stroke-width="2" stroke-linecap="round" />
          <!-- 長針（3時寄り = 88° -> 42。クリックで外せる） -->
          ${!state.minuteHandDetached ? `
          <g id="clock-minute-hand-btn" style="cursor:pointer;">
            <line x1="120" y1="120" x2="188" y2="117.5" stroke="transparent" stroke-width="28" stroke-linecap="round" />
            <line x1="120" y1="120" x2="188" y2="117.5" stroke="${longColor}" stroke-width="4" stroke-linecap="round" />
          </g>
          ` : ""}
          <circle cx="120" cy="120" r="6" fill="${isUvOnly ? "#e9d5ff" : "#27272a"}" stroke="${isUvOnly ? "#6d28d9" : "#94a3b8"}" stroke-width="1.5" />
        </svg>
      </div>
      `
    );

    const handBtn = document.getElementById("clock-minute-hand-btn");
    if (handBtn) {
      handBtn.addEventListener("click", () => {
        Sound.pickup();
        state.minuteHandDetached = true;
        state.everTookMinuteHand = true;
        addItem("minuteHand");
        state.selectedItem = "minuteHand";
        setMessage("ポロッと外れた。「時計の長針」を手に入れた。");
        render();
        openClockModal();
      });
    }

    if (canReattachHere) {
      document.getElementById("clock-zoom-svg").addEventListener("click", () => {
        reattachMinuteHand();
        openClockModal();
      });
    }
  }

  function reattachMinuteHand() {
    Sound.switchClick();
    state.minuteHandDetached = false;
    removeItem("minuteHand");
    setMessage("カチッ。外していた長針を元の位置にはめ直した。");
    render();
  }

  // ========== リアル分電盤専用UI（生成アート＋インタラクティブブレーカー） ==========
  function getZoomTintClass() {
    const lightOn = isLightPowered();
    const uvOn = isUvPowered();
    if (!lightOn && uvOn) return "uv-tint";
    if (!lightOn && !uvOn) return "dark-tint";
    return "";
  }

  function openSimpleZoomModal(zoomType, title, imgSrc) {
    const tint = getZoomTintClass();
    openZoom(
      zoomType,
      `
      <div class="zoom-scene-box ${tint}">
        <img src="${imgSrc}" alt="${title}" class="zoom-scene-img" draggable="false" />
      </div>
      `
    );
  }

  function openVendingModal() {
    const tint = getZoomTintClass();
    const isTestMode = state.vendingDispensed || state.boughtDummy;
    const hasBoxInChute = state.vendingDispensed && !state.boughtDummy;

    let vendingImgSrc = "assets/zoom-vending.jpg";
    if (hasBoxInChute) {
      vendingImgSrc = "assets/zoom-vending-box.jpg";
    } else if (state.gotCoin) {
      vendingImgSrc = "assets/zoom-vending-nocoin.jpg";
    }

    openZoom(
      "vending",
      `
      <div class="zoom-scene-box portrait ${tint}">
        <img src="${vendingImgSrc}" alt="洗剤自販機" class="zoom-scene-img" draggable="false" />
        ${!hasBoxInChute && isTestMode ? '<div class="vending-zoom-lcd">TEST</div>' : ""}
        <button id="vending-zoom-slot" class="vending-zoom-slot" type="button" aria-label="コイン投入口"></button>
        <button id="vending-zoom-chute" class="vending-zoom-chute" type="button" aria-label="取り出し口"></button>
        <button id="vending-zoom-under" class="vending-zoom-under" type="button" aria-label="自販機の下の隙間"></button>
      </div>
      `
    );

    document.getElementById("vending-zoom-slot").addEventListener("click", () => {
      if (isTestMode) {
        Sound.tap();
        setMessage("すでに点検モードになっている。");
      } else if (state.selectedItem === "testCoin") {
        Sound.coinInsert();
        state.vendingDispensed = true;
        removeItem("testCoin");
        setMessage("ピピッ。点検モードになり、取り出し口に何かが落ちた。");
        render();
        openVendingModal();
      } else {
        Sound.tap();
        setMessage("100円硬貨の投入口だ。");
      }
    });

    document.getElementById("vending-zoom-chute").addEventListener("click", () => {
      if (hasBoxInChute) {
        Sound.pickup();
        state.boughtDummy = true;
        addItem("dummyBox");
        setMessage("取り出し口から「点検用ダミー箱」を手に入れた。");
        render();
        openVendingModal();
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
        openVendingModal();
      } else {
        Sound.tap();
        setMessage("自販機の下の狭い隙間にコインが落ちている。指も腕も入らない。");
      }
    });
  }

  function openPowerPanelModal() {
    const tint = getZoomTintClass();

    // 未解錠の場合は閉じた分電盤の拡大画像を表示（鍵選択＋鍵穴クリックでシームレスに開く）
    if (!state.panelUnlocked) {
      openZoom(
        "panel",
        `
        <div class="panel-art-wrap ${tint}">
          <img src="assets/panel-closed.jpg" alt="閉じた分電盤" class="panel-art-img" draggable="false" />
          <button id="panel-door-hit" class="panel-door-hit" type="button" aria-label="分電盤の扉"></button>
          <button id="panel-keyhole-btn" class="panel-keyhole-btn" type="button" aria-label="分電盤の鍵穴"></button>
        </div>
        `
      );

      const tryUnlock = () => {
        if (state.selectedItem === "key") {
          Sound.unlock();
          state.panelUnlocked = true;
          removeItem("key");
          setMessage("ガチャッ。小さな鍵で分電盤が開いた。");
          render();
          openPowerPanelModal();
        } else {
          Sound.doorLocked();
          setMessage("鍵がかかっている。左側に小さな鍵穴がある。");
        }
      };

      document.getElementById("panel-keyhole-btn").addEventListener("click", tryUnlock);
      document.getElementById("panel-door-hit").addEventListener("click", tryUnlock);
      return;
    }

    const mainClass = state.mainTripped ? "is-tripped" : (state.mainBreakerOn ? "is-on" : "is-off");

    openZoom(
      "panel",
      `
      <div class="panel-art-wrap ${tint}">
        <img src="assets/panel-bg.jpg" alt="分電盤（内蓋）" class="panel-art-img" draggable="false" />

        <!-- 左開口部：主幹漏電遮断器 (ELB 30A) -->
        <div class="elb-cavity">
          <div class="elb-head">
            <span class="elb-type">ELB</span>
            <span class="elb-rating">${MAIN_CAPACITY}A</span>
          </div>
          <button id="br-main" class="mccb-switch ${mainClass}" type="button" aria-label="主幹ブレーカー 30A">
            <span class="mccb-ind-top">切</span>
            <span class="mccb-handle"></span>
            <span class="mccb-ind-bottom">入</span>
          </button>
          <div class="elb-footer">
            <button id="br-test" class="elb-test-btn" type="button" title="漏電テストボタン">テスト</button>
            <span class="elb-trip-flag ${state.mainTripped ? "tripped" : ""}" title="トリップ表示"></span>
          </div>
        </div>

        <!-- 右開口部：分岐安全ブレーカー 3回路＋予備ブランク -->
        <div class="branch-cavity">
          <div class="mini-breaker">
            <span class="mini-amp">15A</span>
            <button id="br-light" class="mini-switch ${state.brLight ? "is-on" : "is-off"}" type="button" aria-label="店内照明ブレーカー 15A">
              <span class="mccb-ind-top">切</span>
              <span class="mccb-handle"></span>
              <span class="mccb-ind-bottom">入</span>
            </button>
          </div>
          <div class="mini-breaker">
            <span class="mini-amp">15A</span>
            <button id="br-washers" class="mini-switch ${state.brWashers ? "is-on" : "is-off"}" type="button" aria-label="洗濯機ブレーカー 15A">
              <span class="mccb-ind-top">切</span>
              <span class="mccb-handle"></span>
              <span class="mccb-ind-bottom">入</span>
            </button>
          </div>
          <div class="mini-breaker">
            <span class="mini-amp">20A</span>
            <button id="br-uv" class="mini-switch ${state.brUv ? "is-on" : "is-off"}" type="button" aria-label="殺菌UV灯ブレーカー 20A">
              <span class="mccb-ind-top">切</span>
              <span class="mccb-handle"></span>
              <span class="mccb-ind-bottom">入</span>
            </button>
          </div>
          <div class="mini-breaker blank-cover" aria-hidden="true">
            <span class="blank-slit"></span>
          </div>
        </div>

        <!-- 内蓋のテプラ風 回路名ラベル -->
        <div class="tepra-main">
          <span class="tepra-label" style="width:100%;">主幹 ELB 30A</span>
        </div>
        <div class="tepra-branches">
          <span class="tepra-label vertical">店内照明</span>
          <span class="tepra-label vertical">洗濯機</span>
          <span class="tepra-label vertical">殺菌<span class="tcy">UV</span>灯</span>
          <span class="tepra-label vertical spare">予備</span>
        </div>
      </div>
      `
    );

    function syncPowerPanelUi() {
      const wrap = stageZoomContentEl.querySelector(".panel-art-wrap");
      if (wrap) wrap.className = `panel-art-wrap ${getZoomTintClass()}`;
      const mainBtn = document.getElementById("br-main");
      if (mainBtn) {
        const mc = state.mainTripped ? "is-trip" : (state.mainBreakerOn ? "is-on" : "is-off");
        mainBtn.className = `mccb-switch ${mc}`;
      }
      const tripFlag = stageZoomContentEl.querySelector(".elb-trip-flag");
      if (tripFlag) tripFlag.classList.toggle("tripped", state.mainTripped);
      const bLight = document.getElementById("br-light");
      if (bLight) bLight.className = `mini-switch ${state.brLight ? "is-on" : "is-off"}`;
      const bWash = document.getElementById("br-washers");
      if (bWash) bWash.className = `mini-switch ${state.brWashers ? "is-on" : "is-off"}`;
      const bUv = document.getElementById("br-uv");
      if (bUv) bUv.className = `mini-switch ${state.brUv ? "is-on" : "is-off"}`;
    }

    document.getElementById("br-test").addEventListener("click", () => {
      if (!state.mainBreakerOn) {
        Sound.tap();
        return;
      }
      state.mainBreakerOn = false;
      state.mainTripped = true;
      Sound.breakerTrip();
      setMessage("バチンッ。テストボタンで主幹ELBが遮断した。");
      syncPowerPanelUi();
      render();
    });

    document.getElementById("br-main").addEventListener("click", () => {
      if (state.mainTripped) {
        state.mainBreakerOn = true;
        const tripped = evaluateBreakers();
        if (!tripped) {
          Sound.breakerFlip();
          if (isUvPowered() && !isLightPowered()) {
            Sound.uvHum();
            setMessage("ブゥン…殺菌UV灯が点灯した。");
          } else {
            setMessage("ガチャン。主幹ブレーカーを復旧した。");
          }
        }
      } else if (!state.mainBreakerOn) {
        state.mainBreakerOn = true;
        const tripped = evaluateBreakers();
        if (!tripped) {
          Sound.breakerFlip();
          if (isUvPowered() && !isLightPowered()) {
            Sound.uvHum();
            setMessage("ブゥン…殺菌UV灯が点灯した。");
          } else {
            setMessage("ガチャン。主幹ブレーカーを入れた。");
          }
        }
      } else {
        Sound.breakerFlip();
        state.mainBreakerOn = false;
        state.mainTripped = false;
        setMessage("ガチャン。主幹ブレーカーを切った。");
      }
      syncPowerPanelUi();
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
      syncPowerPanelUi();
      render();
    }

    document.getElementById("br-light").addEventListener("click", () => toggleBranch("brLight", "店内照明"));
    document.getElementById("br-washers").addEventListener("click", () => toggleBranch("brWashers", "洗濯機"));
    document.getElementById("br-uv").addEventListener("click", () => toggleBranch("brUv", "殺菌UV灯"));
  }

  // ========== 6桁暗号キーパッド（HSMMSH） ==========
  function renderKeypadDisplayHtml(buf) {
    const chars = [];
    for (let i = 0; i < 6; i++) {
      if (i < buf.length) {
        chars.push(`<span>${buf[i]}</span>`);
      } else {
        chars.push(`<span class="kp-placeholder">${KEYPAD_TEMPLATE[i]}</span>`);
      }
    }
    return chars.join("");
  }

  function openKeypadModal() {
    keypadBuffer = "";
    const tint = getZoomTintClass();
    openZoom(
      "keypad",
      `
      <div class="keypad-art-wrap zoom-scene-box ${tint}">
        <img src="assets/zoom-keypad.jpg" alt="キーパッド" class="zoom-scene-img" draggable="false" />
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
            closeZoom();
            triggerClear();
          } else {
            Sound.error();
            display.classList.add("error");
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
    if (!state.everTookMinuteHand) {
      return {
        soft: "出入口エリアにある「壁掛け時計」を拡大して調べてみよう。",
        detail: "壁掛け時計（2:14:35）を拡大し、グラついている長針をクリックすると外せます。"
      };
    }
    if (!state.gotCoin) {
      return {
        soft: "手に入れた細長い「時計の長針」で、狭い隙間の奥にあるものを取れそうだ。",
        detail: "自販機の下の隙間にコインが光っています。「時計の長針」を選択してタップしよう。"
      };
    }
    if (!state.vendingDispensed) {
      return {
        soft: "拾った「テストコイン」は100円玉と同じサイズ。自販機を拡大して入れてみよう。",
        detail: "洗剤自販機をクリックして拡大し、下のアイテム欄で「テストコイン」を選択した状態でコイン投入口をクリックしよう。"
      };
    }
    if (!state.boughtDummy) {
      return {
        soft: "自販機の取り出し口に何か落ちているよ。",
        detail: "自販機の拡大画面で下の取り出し口をクリックして「点検用ダミー箱」を受け取ろう。"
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
        detail: "アイテム欄で「時計の長針」を選択した状態で壁掛け時計をクリックすると、元の位置にはめ直せます。"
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
    } else if (!state[stateKey]) {
      Sound.switchClick();
      state[stateKey] = true;
      setMessage(`止まった${num}号機の扉を開けた。濡れた洗濯物が入っているだけだ。`);
      render();
    } else {
      Sound.tap();
      setMessage(`${num}号機の中には濡れた洗濯物が入っている。`);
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
        openSimpleZoomModal("bench", "ベンチ", "assets/zoom-bench.jpg");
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
        openVendingModal();
        break;
      case "trash":
        Sound.tap();
        setMessage("空のペットボトルと洗剤の空き箱だけだ。");
        openSimpleZoomModal("trash", "ゴミ箱", "assets/zoom-trash.jpg");
        break;
      case "door":
        Sound.doorLocked();
        setMessage("自動ドアはロックされている。外では静かに雨が降っている。");
        break;
      case "keypad":
        Sound.tap();
        setMessage("自動ドアの解除キーパッドだ。");
        openKeypadModal();
        break;
      case "clock":
        if (state.minuteHandDetached && state.selectedItem === "minuteHand") {
          reattachMinuteHand();
          openClockModal();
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
            setMessage("「2:14:35」で止まっている。カバーが外れていて、長針がグラついている。");
          } else {
            setMessage("長針を外した壁掛け時計だ。短針と秒針は止まったまま。");
          }
          openClockModal();
        }
        break;
      case "panel":
        Sound.tap();
        if (!state.panelUnlocked) {
          setMessage("分電盤の扉には小さな鍵穴がある。");
        }
        openPowerPanelModal();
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

  btnShare.addEventListener("click", async () => {
    Sound.tap();
    const pageUrl = location.protocol.startsWith("http") ? `\n${location.origin}${location.pathname}` : "";
    const text = `『AM 2:14 のコインランドリー』脱出成功\nTIME ${statTimeEl.textContent} / HINT ${statHintsEl.textContent}${pageUrl}\n#ミニ脱出ゲーム`;
    try {
      await navigator.clipboard.writeText(text);
      shareFeedbackEl.textContent = "クリップボードにコピーしました。";
    } catch (_) {
      shareFeedbackEl.textContent = text;
    }
  });

  // ========== メニュー・音・スタート ==========
  btnHint.addEventListener("click", () => {
    Sound.tap();
    openHintModal();
  });

  btnSound.addEventListener("click", () => {
    const isMuted = Sound.toggleMute();
    btnSound.textContent = isMuted ? "音 OFF" : "音 ON";
    if (!isMuted) Sound.tap();
  });

  function openSoundTestModal() {
    // 試聴中はゲーム本編BGMと環境音を一時停止して各音をクリアに聞けるようにする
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
      soundTestBtn.addEventListener("click", () => {
        openSoundTestModal();
      });
    }
    document.getElementById("menu-title").addEventListener("click", () => {
      Sound.tap();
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
    setMessage("深夜2時14分。自動ドアが開かない。");
    titleScreen.classList.remove("active");
    clearScreen.classList.remove("active");
    render();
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
    }
  });

  btnReplay.addEventListener("click", () => {
    Sound.startExperience();
    Sound.tap();
    startNewGame();
  });

  window.__GAME_DEV__ = {
    available: DEV_MODE_AVAILABLE,
    gameTitle: "AM 2:14 のコインランドリー",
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
      if (activeZoom) refreshActiveZoom();
    },
    toggleWasher2() {
      state.panelUnlocked = true;
      render();
      openPowerPanelModal();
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
    openSoundTest() {
      openSoundTestModal();
    },
    showClearScreen() {
      closeZoom();
      triggerClear();
    }
  };

  preloadAssets();
  checkContinueButton();
  render();
})();
