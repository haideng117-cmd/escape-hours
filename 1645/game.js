(() => {
  const STORAGE_KEY = "weekly_1645_science_save_v2";
  const DEV_MODE_AVAILABLE =
    location.hostname === "localhost" || location.hostname === "127.0.0.1";

  // 質量 66g (50+10+5+1) ÷ 体積 22cm³ (72-50) = 密度 3.0 g/cm³ → 黒板の試料番号「38」 + 顕微鏡目盛「48」 = 3848
  const TARGET_MASS = 66;
  const SAFE_CODE = "3848";
  const MICRO_FOCUS_TARGET = 72;
  const MICRO_FOCUS_TOLERANCE = 6;
  const WEIGHT_VALUES = [50, 20, 10, 5, 2, 1];

  const ROOM_NAMES = ["実験台・天秤", "標本棚・顕微鏡", "西日の窓・扉"];
  const SCENE_IDS = ["scene-bench", "scene-cabinet", "scene-window"];

  const ZOOM_LABELS = {
    lamp: "アルコールランプ",
    balance: "上皿天秤",
    cylinder: "メスシリンダー",
    meniscus: "メスシリンダー（水平目盛）",
    drawer: "実験台の引き出し",
    shelf: "標本棚",
    microscope: "光学顕微鏡",
    eyepiece: "顕微鏡の視野",
    safe: "鍵保管庫",
    blackboard: "黒板",
    trash: "ゴミ箱"
  };

  const ITEM_DEFS = {
    matchbox: {
      id: "matchbox",
      name: "マッチ箱",
      inspectable: true,
      desc: "理科実験用の赤頭マッチ。アルコールランプの点火に使えそうだ。",
      img: "assets/item-matchbox.webp"
    },
    paperBlank: {
      id: "paperBlank",
      name: "白紙の実験紙",
      inspectable: true,
      desc: "一見なにも書かれていないクリーム色の実験用紙。わずかに酸っぱい柑橘の匂いがする。",
      img: "assets/item-paper-blank.webp"
    },
    paperRevealed: {
      id: "paperRevealed",
      name: "炙り出したメモ",
      inspectable: true,
      openOnFirstClick: true,
      inspectDocImg: "assets/memo-revealed.webp?v=2",
      desc: "アルコールランプの熱で焦げ茶色の図と文字が浮かび上がった。",
      img: "assets/item-paper-revealed.webp"
    },
    metalBlock: {
      id: "metalBlock",
      name: "金属片",
      inspectable: true,
      desc: "密度測定実験に使うずっしりした銀色の円柱金属片。沈めやすいよう細い糸が結んである。",
      img: "assets/item-metal-block.webp"
    },
    slide: {
      id: "slide",
      name: "プレパラート",
      inspectable: true,
      desc: "カバーガラスの下に極小の暗色結晶繊維が封入された標本プレパラート。肉眼では小さすぎて測れない。",
      img: "assets/item-slide.webp"
    },
    doorKey: {
      id: "doorKey",
      name: "廊下側の鍵",
      inspectable: true,
      desc: "鍵保管庫から取り出した古びた真鍮の合鍵。廊下側の木製引き戸に合いそうだ。",
      img: "assets/item-door-key.webp"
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
    "assets/scene-bench-dim.webp",
    "assets/scene-cabinet-dim.webp",
    "assets/scene-window-closed.webp"
  ];

  const TIER2_IMAGES = [
    "assets/scene-bench-sun.webp",
    "assets/scene-cabinet-sun.webp",
    "assets/scene-window-open.webp",
    "assets/zoom-drawer-open.webp",
    "assets/zoom-drawer-empty.webp",
    "assets/zoom-shelf-111.webp",
    "assets/zoom-shelf-000.webp",
    "assets/zoom-lamp-capped.webp",
    "assets/zoom-lamp-uncapped.webp",
    "assets/zoom-lamp-lit.webp",
    "assets/zoom-lamp-reveal.webp",
    "assets/zoom-balance-empty.webp",
    "assets/zoom-balance-left.webp",
    "assets/zoom-balance-level.webp",
    "assets/zoom-balance-right.webp",
    "assets/zoom-cylinder-empty.webp",
    "assets/zoom-cylinder-50.webp",
    "assets/zoom-cylinder-71.webp?v=2",
    "assets/zoom-meniscus-50.webp",
    "assets/zoom-meniscus-72.webp",
    "assets/zoom-microscope-empty.webp",
    "assets/zoom-microscope-slide.webp",
    "assets/eyepiece-micrometer.webp",
    "assets/memo-revealed.webp?v=2",
    "assets/zoom-safe-keypad.webp",
    "assets/zoom-safe-open.webp",
    "assets/zoom-safe-empty.webp",
    "assets/zoom-blackboard.webp?v=2",
    "assets/zoom-trash.webp",
    "assets/item-matchbox.webp",
    "assets/item-paper-blank.webp",
    "assets/item-paper-revealed.webp",
    "assets/item-metal-block.webp",
    "assets/item-slide.webp",
    "assets/item-door-key.webp"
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
      curtainOpen: false,
      matchTaken: false,
      metalTaken: false,
      paperTaken: false,
      slideTaken: false,
      // アルコールランプ: "capped" | "uncapped" | "lit"
      lampState: "capped",
      paperRevealed: false,
      // 上皿天秤
      balanceHasMetal: false,
      balanceWeights: [], // e.g. [50, 10, 2, 1]
      massMeasured: false,
      // メスシリンダー: "empty" | "50" | "71"
      cylinderState: "empty",
      // 顕微鏡
      slideMounted: false,
      microFocus: 20, // 0..100 (target 72)
      // 鍵保管庫
      safeInput: "",
      safeUnlocked: false,
      keyTaken: false,
      // メタ
      elapsedSec: 0,
      hintsUsed: 0,
      cleared: false
    };
  }

  let state = createInitialState();
  let timerInterval = null;
  let activeZoom = null;
  let revealTimer = null;
  let safeErrorTimer = null;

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
  const imgSceneBench = document.getElementById("img-scene-bench");
  const imgSceneCabinet = document.getElementById("img-scene-cabinet");
  const imgSceneWindow = document.getElementById("img-scene-window");

  function currentWeightsSum() {
    return state.balanceWeights.reduce((acc, v) => acc + v, 0);
  }

  function isMicroFocusSharp() {
    return Math.abs(state.microFocus - MICRO_FOCUS_TARGET) <= MICRO_FOCUS_TOLERANCE;
  }

  let saveTimer = null;
  function saveStateNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function saveState() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveStateNow, 220);
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return { ...createInitialState(), ...JSON.parse(raw) };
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
      if (state.cleared) return;
      state.elapsedSec += 1;
      timerEl.textContent = formatTime(state.elapsedSec);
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

  function syncWideScenes() {
    const bSrc = state.curtainOpen ? "assets/scene-bench-sun.webp" : "assets/scene-bench-dim.webp";
    const cSrc = state.curtainOpen ? "assets/scene-cabinet-sun.webp" : "assets/scene-cabinet-dim.webp";
    const wSrc = state.curtainOpen ? "assets/scene-window-open.webp" : "assets/scene-window-closed.webp";
    if (!imgSceneBench.src.endsWith(bSrc)) imgSceneBench.src = bSrc;
    if (!imgSceneCabinet.src.endsWith(cSrc)) imgSceneCabinet.src = cSrc;
    if (!imgSceneWindow.src.endsWith(wSrc)) imgSceneWindow.src = wSrc;
  }

  function updateRoomView() {
    SCENE_IDS.forEach((id, idx) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("active", idx === state.room);
    });
    roomDots.querySelectorAll(".dot").forEach((d, idx) => {
      d.classList.toggle("active", idx === state.room);
    });
    roomLabelEl.textContent = activeZoom ? (ZOOM_LABELS[activeZoom] || ROOM_NAMES[state.room]) : ROOM_NAMES[state.room];
    navLeft.classList.toggle("hidden", Boolean(activeZoom));
    navRight.classList.toggle("hidden", Boolean(activeZoom));
    roomDots.classList.toggle("hidden", Boolean(activeZoom));
    syncWideScenes();
    Sound.updateEnvironment({ room: state.room, curtainOpen: state.curtainOpen, cleared: state.cleared });
    notifyDevContext();
  }

  // インベントリ操作（変化系は同スロット置換）
  function addItem(id) {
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

  function replaceItem(oldId, newId) {
    const idx = state.inventory.indexOf(oldId);
    if (idx !== -1) {
      state.inventory[idx] = newId;
    } else if (!state.inventory.includes(newId)) {
      state.inventory.push(newId);
    }
    state.selectedItem = newId;
    renderInventory();
    saveState();
  }

  function renderInventory() {
    invSlotsEl.innerHTML = "";
    const count = Math.max(5, state.inventory.length);
    for (let i = 0; i < count; i += 1) {
      const itemId = state.inventory[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-slot" + (itemId ? "" : " empty") + (itemId && state.selectedItem === itemId ? " selected" : "");
      if (itemId && ITEM_DEFS[itemId]) {
        const def = ITEM_DEFS[itemId];
        btn.title = def.name;
        btn.setAttribute("aria-label", def.name);
        btn.innerHTML = `<img src="${def.img}" alt="${def.name}" /><span class="inv-slot-label">${def.name}</span>`;
        btn.addEventListener("click", () => {
          Sound.tap();
          if (def.openOnFirstClick) {
            state.selectedItem = itemId;
            renderInventory();
            openItemInspectModal(def);
            return;
          }
          if (state.selectedItem === itemId) {
            if (def.inspectable) {
              openItemInspectModal(def);
            } else {
              state.selectedItem = null;
              renderInventory();
            }
          } else {
            state.selectedItem = itemId;
            renderInventory();
            setMessage(`「${def.name}」を選択した。もう一度押すと詳しく見られる。`);
          }
        });
      }
      invSlotsEl.appendChild(btn);
    }
  }

  function openItemInspectModal(def) {
    const imgHtml = def.inspectDocImg
      ? `<img class="item-inspect-doc" src="${def.inspectDocImg}" alt="${def.name}" />`
      : `<img class="item-inspect-img" src="${def.img}" alt="${def.name}" />`;
    openModal(def.name, `${imgHtml}<p style="margin:0;">${def.desc}</p>`);
  }

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.remove("hidden");
    notifyDevContext();
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
    modalBody.innerHTML = "";
    notifyDevContext();
  }

  function openZoom(key, html) {
    if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
    activeZoom = key;
    stageZoomContent.innerHTML = html;
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    updateRoomView();
  }

  function closeZoom() {
    if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
    if (safeErrorTimer) { clearTimeout(safeErrorTimer); safeErrorTimer = null; }
    if (typeof detachSafeKeydown === "function") detachSafeKeydown();
    if (!activeZoom) return;
    activeZoom = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    stageZoomContent.innerHTML = "";
    updateRoomView();
  }

  // =========================================================================
  // 各ズーム（100% 実差分＆インプレースDOM更新）
  // =========================================================================

  // 1. 実験台の引き出し（マッチ箱）
  function drawerImgSrc() {
    return state.matchTaken ? "assets/zoom-drawer-empty.webp" : "assets/zoom-drawer-open.webp";
  }

  function openDrawerZoom() {
    warmImages(["assets/zoom-drawer-open.webp", "assets/zoom-drawer-empty.webp"]);
    Sound.drawer();
    openZoom("drawer", `
      <div class="zoom-photo-box">
        <img id="img-zoom-drawer" class="zoom-photo-img" src="${drawerImgSrc()}" alt="引き出し" draggable="false" />
        <button id="drawer-hit" class="zoom-hit" type="button" data-dev-label="マッチ箱"
          style="left:42%; top:35%; width:26%; height:34%;" aria-label="マッチ箱を取る"></button>
      </div>
    `);
    document.getElementById("drawer-hit").addEventListener("click", () => {
      if (!state.matchTaken) {
        Sound.pickup();
        state.matchTaken = true;
        addItem("matchbox");
        const img = document.getElementById("img-zoom-drawer");
        if (img) img.src = drawerImgSrc();
        setMessage("引き出しの中から「マッチ箱」を手に入れた。");
        saveState();
      } else {
        Sound.tap();
        setMessage("引き出しの中はもう空だ。");
      }
    });
    setMessage(state.matchTaken ? "引き出しの中は空だ。" : "引き出しの奥に古いマッチ箱がひとつ入っている。");
  }

  // 2. 標本棚（金属片・白紙の実験紙・プレパラートの全8通り実差分）
  function shelfImgSrc() {
    const b0 = state.metalTaken ? 0 : 1;
    const b1 = state.paperTaken ? 0 : 1;
    const b2 = state.slideTaken ? 0 : 1;
    return `assets/zoom-shelf-${b0}${b1}${b2}.webp`;
  }

  function syncShelfUi() {
    const img = document.getElementById("img-zoom-shelf");
    if (img) img.src = shelfImgSrc();
  }

  function openShelfZoom() {
    warmImages([
      "assets/zoom-shelf-111.webp", "assets/zoom-shelf-011.webp",
      "assets/zoom-shelf-101.webp", "assets/zoom-shelf-110.webp",
      "assets/zoom-shelf-001.webp", "assets/zoom-shelf-010.webp",
      "assets/zoom-shelf-100.webp", "assets/zoom-shelf-000.webp"
    ]);
    openZoom("shelf", `
      <div class="zoom-photo-box">
        <img id="img-zoom-shelf" class="zoom-photo-img" src="${shelfImgSrc()}" alt="標本棚" draggable="false" />
        <button id="shelf-metal" class="zoom-hit" type="button" data-dev-label="金属片"
          style="left:16%; top:36%; width:19%; height:36%;" aria-label="金属片を取る"></button>
        <button id="shelf-paper" class="zoom-hit" type="button" data-dev-label="白紙の実験紙"
          style="left:35%; top:52%; width:30%; height:22%;" aria-label="白紙の実験紙を取る"></button>
        <button id="shelf-slide" class="zoom-hit" type="button" data-dev-label="プレパラート"
          style="left:65%; top:50%; width:23%; height:24%;" aria-label="プレパラートを取る"></button>
      </div>
    `);

    document.getElementById("shelf-metal").addEventListener("click", () => {
      if (!state.metalTaken) {
        Sound.pickup();
        state.metalTaken = true;
        addItem("metalBlock");
        syncShelfUi();
        setMessage("ずっしりした円柱状の「金属片」を手に入れた。");
        saveState();
      } else {
        Sound.tap();
        setMessage("ここにはもう何もない。");
      }
    });

    document.getElementById("shelf-paper").addEventListener("click", () => {
      if (!state.paperTaken) {
        Sound.paper();
        state.paperTaken = true;
        addItem("paperBlank");
        syncShelfUi();
        setMessage("「白紙の実験紙」を手に入れた。ほのかに柑橘の匂いがする。");
        saveState();
      } else {
        Sound.tap();
        setMessage("ここにはもう何もない。");
      }
    });

    document.getElementById("shelf-slide").addEventListener("click", () => {
      if (!state.slideTaken) {
        Sound.pickup();
        state.slideTaken = true;
        addItem("slide");
        syncShelfUi();
        setMessage("木箱の上から「プレパラート」を手に入れた。");
        saveState();
      } else {
        Sound.tap();
        setMessage("木箱の上は空になっている。");
      }
    });

    setMessage("標本棚の中段に5限の実験準備品が並んでいる。");
  }

  // 3. アルコールランプ（キャップ外し→マッチ点火→炙り出し）
  function lampImgSrc() {
    if (state.lampState === "lit") return "assets/zoom-lamp-lit.webp";
    if (state.lampState === "uncapped") return "assets/zoom-lamp-uncapped.webp";
    return "assets/zoom-lamp-capped.webp";
  }

  function openLampZoom() {
    warmImages([
      "assets/zoom-lamp-capped.webp",
      "assets/zoom-lamp-uncapped.webp",
      "assets/zoom-lamp-lit.webp",
      "assets/zoom-lamp-reveal.webp"
    ]);
    openZoom("lamp", `
      <div class="zoom-photo-box">
        <img id="img-zoom-lamp" class="zoom-photo-img" src="${lampImgSrc()}" alt="アルコールランプ" draggable="false" />
        <button id="lamp-hit" class="zoom-hit" type="button" data-dev-label="アルコールランプ本体"
          style="left:28%; top:14%; width:44%; height:76%;" aria-label="アルコールランプを操作"></button>
        <button id="lamp-cap-hit" class="zoom-hit" type="button" data-dev-label="ガラス蓋"
          style="left:68%; top:46%; width:22%; height:40%;" aria-label="ガラス蓋"></button>
      </div>
    `);

    const syncLamp = (overrideSrc = null) => {
      const img = document.getElementById("img-zoom-lamp");
      if (img) img.src = overrideSrc || lampImgSrc();
    };

    document.getElementById("lamp-hit").addEventListener("click", () => {
      if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
      if (state.lampState === "capped") {
        Sound.tap();
        state.lampState = "uncapped";
        syncLamp();
        setMessage("アルコールランプのガラス蓋を外した。白い芯が現れた。");
      } else if (state.lampState === "uncapped") {
        if (state.selectedItem === "matchbox") {
          Sound.match();
          state.lampState = "lit";
          syncLamp();
          setMessage("マッチを擦ってアルコールランプに点火した。静かな青い炎が揺れている。");
        } else {
          Sound.tap();
          setMessage("蓋は外れている。火を点けるものがあれば点火できそうだ。");
        }
      } else if (state.lampState === "lit") {
        if (state.selectedItem === "paperBlank") {
          Sound.paper();
          syncLamp("assets/zoom-lamp-reveal.webp");
          state.paperRevealed = true;
          replaceItem("paperBlank", "paperRevealed");
          setMessage("白紙の実験紙を炎の上にかざすと、焦げ茶色の図と文字が浮かび上がった！");
          revealTimer = setTimeout(() => {
            revealTimer = null;
            if (activeZoom === "lamp") syncLamp();
          }, 950);
        } else {
          Sound.tap();
          setMessage("アルコールランプの炎が静かに揺れている。");
        }
      }
      saveState();
    });

    document.getElementById("lamp-cap-hit").addEventListener("click", () => {
      if (state.lampState !== "capped") {
        Sound.tap();
        state.lampState = "capped";
        syncLamp();
        setMessage("ガラス蓋をかぶせてアルコールランプを消した。");
        saveState();
      }
    });

    if (state.lampState === "lit") {
      setMessage("アルコールランプに炎が灯っている。");
    } else if (state.lampState === "uncapped") {
      setMessage("ガラス蓋が外れたアルコールランプ。");
    } else {
      setMessage("実験用のガラス製アルコールランプ。ガラス蓋が被せてある。");
    }
  }

  // 4. 上皿天秤（実物分銅計測ミニゲーム：63g = 50+10+2+1、インプレースDOM更新）
  function balanceImgSrc() {
    if (!state.balanceHasMetal) return "assets/zoom-balance-empty.webp";
    const total = currentWeightsSum();
    if (total === TARGET_MASS) return "assets/zoom-balance-level.webp";
    if (total < TARGET_MASS) return "assets/zoom-balance-left.webp";
    return "assets/zoom-balance-right.webp";
  }

  function syncBalanceUi() {
    const img = document.getElementById("img-zoom-balance");
    const statusEl = document.getElementById("balance-status");
    const total = currentWeightsSum();
    if (img) img.src = balanceImgSrc();
    if (statusEl) {
      if (!state.balanceHasMetal) statusEl.textContent = "左皿：空";
      else if (total === TARGET_MASS) statusEl.textContent = "針：中央（釣り合い）";
      else if (total < TARGET_MASS) statusEl.textContent = "針：左に傾いている";
      else statusEl.textContent = "針：右に傾いている";
    }
    stageZoomContent.querySelectorAll(".weight-btn").forEach((btn) => {
      const val = Number(btn.dataset.w);
      btn.classList.toggle("active", state.balanceWeights.includes(val));
    });
  }

  function openBalanceZoom() {
    warmImages([
      "assets/zoom-balance-empty.webp",
      "assets/zoom-balance-left.webp",
      "assets/zoom-balance-level.webp",
      "assets/zoom-balance-right.webp"
    ]);

    const weightsHtml = WEIGHT_VALUES.map((w) =>
      `<button class="weight-btn${state.balanceWeights.includes(w) ? " active" : ""}" type="button" data-w="${w}">${w}g</button>`
    ).join("");

    openZoom("balance", `
      <div class="zoom-photo-box">
        <img id="img-zoom-balance" class="zoom-photo-img" src="${balanceImgSrc()}" alt="上皿天秤" draggable="false" />
        <button id="balance-left-pan" class="zoom-hit" type="button" data-dev-label="天秤の左皿"
          style="left:8%; top:24%; width:35%; height:30%;" aria-label="上皿天秤の左皿"></button>
        <div class="weights-bar" data-dev-label="分銅セット">
          <div class="weights-head">
            <span id="balance-status"></span>
            <span>右皿に載せる分銅</span>
          </div>
          <div class="weights-grid">${weightsHtml}</div>
        </div>
      </div>
    `);

    document.getElementById("balance-left-pan").addEventListener("click", () => {
      if (!state.balanceHasMetal) {
        if (state.selectedItem === "metalBlock") {
          Sound.weight();
          removeItem("metalBlock");
          state.balanceHasMetal = true;
          syncBalanceUi();
          setMessage("左皿に「金属片」を載せた。右皿に分銅を載せてみよう。");
        } else {
          Sound.tap();
          setMessage("上皿天秤の左皿は空だ。");
        }
      } else {
        Sound.pickup();
        state.balanceHasMetal = false;
        addItem("metalBlock");
        syncBalanceUi();
        setMessage("左皿から「金属片」を回収した。");
      }
      saveState();
    });

    stageZoomContent.querySelectorAll(".weight-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const w = Number(btn.dataset.w);
        Sound.weight();
        if (state.balanceWeights.includes(w)) {
          state.balanceWeights = state.balanceWeights.filter((x) => x !== w);
        } else {
          state.balanceWeights.push(w);
        }
        const total = currentWeightsSum();
        syncBalanceUi();
        if (!state.balanceHasMetal) {
          setMessage("右皿の分銅を入れ替えた。左皿にはまだ何も載っていない。");
        } else if (total === TARGET_MASS) {
          state.massMeasured = true;
          setMessage("針がぴったり中央で釣り合った！ 右皿に載せた分銅の合計を確かめよう。（左皿をクリックで回収）");
        } else if (total < TARGET_MASS) {
          setMessage("まだ左の金属片の方が重いようだ。");
        } else {
          setMessage("右の分銅の方が重すぎるようだ。");
        }
        saveState();
      });
    });

    syncBalanceUi();
    setMessage(state.balanceHasMetal
      ? "左皿に金属片が載っている。右皿の分銅を組み合わせて釣り合わせよう。"
      : "真鍮製の上皿天秤。左皿に物を載せ、下の分銅セットで質量を測れる。");
  }

  // 5. 流し・100mLメスシリンダー（排水法：50mL → 72mL = Δ22cm³、水平マクロ読取対応）
  function cylinderImgSrc() {
    if (state.cylinderState === "71" || state.cylinderState === "72") return "assets/zoom-cylinder-71.webp?v=2";
    if (state.cylinderState === "50") return "assets/zoom-cylinder-50.webp";
    return "assets/zoom-cylinder-empty.webp";
  }

  function syncCylinderUi() {
    const img = document.getElementById("img-zoom-cylinder");
    if (img) img.src = cylinderImgSrc();
  }

  function openMeniscusZoom() {
    const isSubmerged = state.cylinderState === "71" || state.cylinderState === "72";
    const src = isSubmerged ? "assets/zoom-meniscus-72.webp" : "assets/zoom-meniscus-50.webp";
    warmImages(["assets/zoom-meniscus-50.webp", "assets/zoom-meniscus-72.webp"]);
    openZoom("meniscus", `
      <div class="zoom-photo-box">
        <img class="zoom-photo-img" src="${src}" alt="メスシリンダー水平目盛" draggable="false" />
      </div>
    `);
    setMessage(isSubmerged
      ? "目の高さまでしゃがみ込み、液面の底の目盛りを水平に覗き込んだ。"
      : "目の高さまでしゃがみ込み、注いだ水の液面の底を水平に覗き込んだ。");
  }

  function openCylinderZoom() {
    warmImages([
      "assets/zoom-cylinder-empty.webp",
      "assets/zoom-cylinder-50.webp",
      "assets/zoom-cylinder-71.webp?v=2",
      "assets/zoom-meniscus-50.webp",
      "assets/zoom-meniscus-72.webp"
    ]);
    openZoom("cylinder", `
      <div class="zoom-photo-box">
        <img id="img-zoom-cylinder" class="zoom-photo-img" src="${cylinderImgSrc()}" alt="メスシリンダー" draggable="false" />
        <button id="cyl-faucet" class="zoom-hit" type="button" data-dev-label="蛇口"
          style="left:68%; top:16%; width:30%; height:52%;" aria-label="蛇口から水を注ぐ"></button>
        <button id="cyl-scale" class="zoom-hit" type="button" data-dev-label="メスシリンダー目盛"
          style="left:38%; top:10%; width:24%; height:56%;" aria-label="メスシリンダーの目盛りを近づいて見る"></button>
        <button id="cyl-bottom" class="zoom-hit" type="button" data-dev-label="メスシリンダー下部"
          style="left:38%; top:66%; width:24%; height:28%;" aria-label="メスシリンダーの下部"></button>
      </div>
    `);

    const fillWater = () => {
      if (state.cylinderState === "empty") {
        Sound.pour();
        state.cylinderState = "50";
        syncCylinderUi();
        setMessage("メスシリンダーに蛇口から水を注いだ。目盛りをクリックすると真横から近づいて読める。");
        saveState();
      } else {
        Sound.tap();
        setMessage("メスシリンダーにはすでに水が入っている。");
      }
    };

    const handleLowerOrInspect = (preferPull) => {
      if (state.cylinderState === "empty") {
        fillWater();
        return;
      }
      if (state.cylinderState === "50") {
        if (state.selectedItem === "metalBlock") {
          Sound.splash();
          removeItem("metalBlock");
          state.cylinderState = "72";
          syncCylinderUi();
          setMessage("糸を持って金属片を静かに沈めると、水面が上がった。目盛りをクリックして真横から読んでみよう。");
          saveState();
        } else {
          Sound.tap();
          openMeniscusZoom();
        }
        return;
      }
      if (state.cylinderState === "71" || state.cylinderState === "72") {
        if (preferPull) {
          Sound.pickup();
          state.cylinderState = "50";
          addItem("metalBlock");
          syncCylinderUi();
          setMessage("糸を引いて「金属片」を取り出した。水面は元の高さに戻った。");
          saveState();
        } else {
          Sound.tap();
          openMeniscusZoom();
        }
      }
    };

    document.getElementById("cyl-faucet").addEventListener("click", fillWater);
    document.getElementById("cyl-scale").addEventListener("click", () => handleLowerOrInspect(false));
    document.getElementById("cyl-bottom").addEventListener("click", () => handleLowerOrInspect(true));

    if (state.cylinderState === "71" || state.cylinderState === "72") {
      setMessage("金属片が底に沈んでいる。目盛りをクリックすると真横から拡大して読める。（下の金属片をクリックで引き上げる）");
    } else if (state.cylinderState === "50") {
      setMessage("メスシリンダーに水が入っている。目盛りをクリックすると真横から拡大して読める。");
    } else {
      setMessage("空の100mLメスシリンダーと実験流しの蛇口。");
    }
  }

  // 6. 光学顕微鏡 & 接眼レンズ（西日の暗幕開閉＋連続ピント調整ミニゲーム）
  function microscopeImgSrc() {
    return state.slideMounted ? "assets/zoom-microscope-slide.webp" : "assets/zoom-microscope-empty.webp";
  }

  function openMicroscopeZoom() {
    warmImages([
      "assets/zoom-microscope-empty.webp",
      "assets/zoom-microscope-slide.webp",
      "assets/eyepiece-micrometer.webp"
    ]);
    openZoom("microscope", `
      <div class="zoom-photo-box">
        <img id="img-zoom-micro" class="zoom-photo-img" src="${microscopeImgSrc()}" alt="光学顕微鏡" draggable="false" />
        <button id="micro-eyepiece-hit" class="zoom-hit" type="button" data-dev-label="接眼レンズを覗く"
          style="left:36%; top:4%; width:32%; height:34%;" aria-label="接眼レンズを覗く"></button>
        <button id="micro-stage-hit" class="zoom-hit" type="button" data-dev-label="ステージ（プレパラート）"
          style="left:28%; top:42%; width:48%; height:32%;" aria-label="顕微鏡ステージ"></button>
      </div>
    `);

    document.getElementById("micro-stage-hit").addEventListener("click", () => {
      if (!state.slideMounted) {
        if (state.selectedItem === "slide") {
          Sound.tap();
          removeItem("slide");
          state.slideMounted = true;
          const img = document.getElementById("img-zoom-micro");
          if (img) img.src = microscopeImgSrc();
          setMessage("ステージのクリップに「プレパラート」を固定した。上の接眼レンズを覗いてみよう。");
          saveState();
        } else {
          Sound.tap();
          setMessage("顕微鏡のステージは空だ。観察したいプレパラートを載せよう。");
        }
      } else {
        Sound.tap();
        openEyepieceZoom();
      }
    });

    document.getElementById("micro-eyepiece-hit").addEventListener("click", () => {
      Sound.tap();
      openEyepieceZoom();
    });

    setMessage(state.slideMounted
      ? "プレパラートがセットされている。接眼レンズをクリックすると覗き込める。"
      : "反射鏡式の光学顕微鏡。ステージにプレパラートを載せて観察できる。");
  }

  function syncEyepieceUi() {
    const img = document.getElementById("img-eyepiece");
    const slider = document.getElementById("micro-focus-slider");
    if (img) {
      const dist = Math.abs(state.microFocus - MICRO_FOCUS_TARGET);
      const blur = dist <= MICRO_FOCUS_TOLERANCE ? 0 : Math.min(11, (dist - MICRO_FOCUS_TOLERANCE) * 0.24);
      img.style.setProperty("--micro-blur", `${blur.toFixed(2)}px`);
    }
    if (slider && Number(slider.value) !== state.microFocus) slider.value = String(state.microFocus);
  }

  function openEyepieceZoom() {
    if (!state.curtainOpen) {
      openZoom("eyepiece", `
        <div class="zoom-photo-box">
          <div class="eyepiece-dark"></div>
        </div>
      `);
      setMessage("反射鏡に光が届いておらず、視野が真っ暗だ。");
      return;
    }
    if (!state.slideMounted) {
      openZoom("eyepiece", `
        <div class="zoom-photo-box">
          <div class="eyepiece-dark" style="background:radial-gradient(circle at 50% 50%, #e7cf95 0%, #c8aa68 42%, #050506 54%);"></div>
        </div>
      `);
      setMessage("西日が反射して明るく見えるが、ステージにプレパラートが載っていない。");
      return;
    }

    openZoom("eyepiece", `
      <div class="zoom-photo-box">
        <img id="img-eyepiece" class="eyepiece-img" src="assets/eyepiece-micrometer.webp" alt="顕微鏡の視野" draggable="false" />
        <div class="micro-controls" data-dev-label="ピントねじ">
          <span class="micro-label">FOCUS</span>
          <button id="micro-dec" class="micro-step-btn" type="button" aria-label="ピントを下げる">−</button>
          <input id="micro-focus-slider" class="micro-slider" type="range" min="0" max="100" value="${state.microFocus}" aria-label="顕微鏡ピント調整" />
          <button id="micro-inc" class="micro-step-btn" type="button" aria-label="ピントを上げる">+</button>
        </div>
      </div>
    `);

    const setFocus = (v) => {
      state.microFocus = Math.max(0, Math.min(100, v));
      syncEyepieceUi();
      saveState();
    };

    const feedback = () => {
      if (isMicroFocusSharp()) {
        setMessage("ピントが鮮明に合った！ 接眼ミクロメーターの目盛りと標本がはっきり見える。");
      } else {
        setMessage("西日で視野は明るいが、ピントがぼやけて目盛りが読めない。");
      }
    };

    document.getElementById("micro-focus-slider").addEventListener("input", (e) => setFocus(Number(e.target.value)));
    document.getElementById("micro-focus-slider").addEventListener("change", () => { Sound.dial(); feedback(); });
    document.getElementById("micro-dec").addEventListener("click", () => { Sound.dial(); setFocus(state.microFocus - 6); feedback(); });
    document.getElementById("micro-inc").addEventListener("click", () => { Sound.dial(); setFocus(state.microFocus + 6); feedback(); });

    syncEyepieceUi();
    feedback();
  }

  // 7. 鍵保管庫（全画面マクロキーパッド → 解錠で扉オープン → 物理「廊下側の鍵」取得）
  function safeImgSrc() {
    if (!state.safeUnlocked) return "assets/zoom-safe-keypad.webp";
    if (!state.keyTaken) return "assets/zoom-safe-open.webp";
    return "assets/zoom-safe-empty.webp";
  }

  function syncSafeLcd(isErr = false) {
    const lcd = document.getElementById("safe-lcd");
    if (!lcd) return;
    lcd.classList.toggle("is-error", isErr);
    lcd.textContent = isErr ? "ERROR" : state.safeInput.padEnd(4, "·");
  }

  let safeKeydownHandler = null;
  function detachSafeKeydown() {
    if (safeKeydownHandler) {
      window.removeEventListener("keydown", safeKeydownHandler);
      safeKeydownHandler = null;
    }
  }

  function openSafeZoom() {
    detachSafeKeydown();
    warmImages([
      "assets/zoom-safe-keypad.webp",
      "assets/zoom-safe-open.webp",
      "assets/zoom-safe-empty.webp"
    ]);

    if (state.safeUnlocked) {
      openZoom("safe", `
        <div class="zoom-photo-box">
          <img id="img-zoom-safe" class="zoom-photo-img" src="${safeImgSrc()}" alt="鍵保管庫" draggable="false" />
          <button id="safe-key-hit" class="zoom-hit" type="button" data-dev-label="廊下側の鍵"
            style="left:55%; top:26%; width:18%; height:34%;" aria-label="廊下側の鍵を取る"></button>
        </div>
      `);
      document.getElementById("safe-key-hit").addEventListener("click", () => {
        if (!state.keyTaken) {
          Sound.pickup();
          state.keyTaken = true;
          addItem("doorKey");
          const img = document.getElementById("img-zoom-safe");
          if (img) img.src = safeImgSrc();
          setMessage("保管庫の中から「廊下側の鍵」を手に入れた！");
          saveState();
        } else {
          Sound.tap();
          setMessage("鍵保管庫の中は空だ。");
        }
      });
      setMessage(state.keyTaken ? "鍵保管庫の中はもう空だ。" : "保管庫の奥のフックに真鍮の鍵が掛かっている。");
      return;
    }

    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "OK"];
    const btnsHtml = keys.map((k) =>
      `<button class="safe-key-btn" type="button" data-key="${k}" aria-label="金庫キー ${k}"></button>`
    ).join("");

    openZoom("safe", `
      <div class="zoom-photo-box">
        <img id="img-zoom-safe" class="zoom-photo-img" src="assets/zoom-safe-keypad.webp" alt="鍵保管庫キーパッド" draggable="false" />
        <div id="safe-lcd" class="safe-lcd">${state.safeInput.padEnd(4, "·")}</div>
        <div class="safe-key-grid">${btnsHtml}</div>
        <button id="safe-handle-hit" class="zoom-hit" type="button" data-dev-label="金庫ハンドル"
          style="left:70%; top:30%; width:27%; height:68%;" aria-label="ハンドルを回して解錠"></button>
      </div>
    `);

    const clearSafeErr = () => {
      if (safeErrorTimer) { clearTimeout(safeErrorTimer); safeErrorTimer = null; }
    };

    const submitSafe = () => {
      clearSafeErr();
      if (state.safeInput === SAFE_CODE) {
        detachSafeKeydown();
        Sound.unlock();
        state.safeUnlocked = true;
        saveState();
        openSafeZoom();
      } else {
        Sound.error();
        state.safeInput = "";
        syncSafeLcd(true);
        setMessage("電子音が鳴り、ハンドルが動かない。4桁の番号が違うようだ。");
        safeErrorTimer = setTimeout(() => {
          safeErrorTimer = null;
          syncSafeLcd(false);
        }, 700);
        saveState();
      }
    };

    const clearSafe = () => {
      clearSafeErr();
      Sound.keypadBeep();
      state.safeInput = "";
      syncSafeLcd(false);
      saveState();
    };

    const pushDigit = (d) => {
      clearSafeErr();
      if (state.safeInput.length < 4) {
        Sound.keypadBeep();
        state.safeInput += d;
        syncSafeLcd(false);
        saveState();
      }
    };

    stageZoomContent.querySelectorAll(".safe-key-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.key;
        if (k === "CLR") { clearSafe(); return; }
        if (k === "OK") { submitSafe(); return; }
        pushDigit(k);
      });
    });

    document.getElementById("safe-handle-hit").addEventListener("click", submitSafe);

    safeKeydownHandler = (ev) => {
      if (activeZoom !== "safe" || state.safeUnlocked || !modalBackdrop.classList.contains("hidden")) return;
      if (ev.key >= "0" && ev.key <= "9") {
        pushDigit(ev.key);
      } else if (ev.key === "Backspace") {
        if (state.safeInput.length) {
          Sound.keypadBeep();
          state.safeInput = state.safeInput.slice(0, -1);
          syncSafeLcd(false);
          saveState();
        }
      } else if (ev.key === "Escape" || ev.key === "c" || ev.key === "C") {
        clearSafe();
      } else if (ev.key === "Enter" || ev.key === "#") {
        submitSafe();
      }
    };
    window.addEventListener("keydown", safeKeydownHandler);

    setMessage("鍵保管庫のキーパッド。4桁を入力して「#」または右のハンドルを押そう。");
  }

  // 8. 黒板（密度表）・ダミー拡大（ゴミ箱）
  function openBlackboardZoom() {
    openZoom("blackboard", `
      <div class="zoom-photo-box">
        <img class="zoom-photo-img" src="assets/zoom-blackboard.webp?v=2" alt="黒板" draggable="false" />
      </div>
    `);
    setMessage("チョークで「物質の密度」の公式と、試料番号ごとの密度表が書かれている。");
  }

  function openTrashZoom() {
    openZoom("trash", `
      <div class="zoom-photo-box">
        <img class="zoom-photo-img" src="assets/zoom-trash.webp" alt="ゴミ箱" draggable="false" />
      </div>
    `);
    setMessage("丸めたろ紙とちり紙が数枚入っているだけだ。手がかりになりそうなものはない。");
  }

  // クリア処理
  function triggerClear() {
    state.cleared = true;
    stopTimer();
    saveStateNow();
    closeZoom();
    Sound.updateEnvironment({ room: state.room, curtainOpen: state.curtainOpen, cleared: true });
    setTimeout(() => Sound.clear(), 200);
    document.getElementById("clear-time").textContent = formatTime(state.elapsedSec);
    document.getElementById("clear-hints").textContent = String(state.hintsUsed);
    showScreen(clearScreen);
  }

  // 段階ヒント
  function getContextualHint() {
    if (!state.paperRevealed) {
      if (!state.matchTaken) return "実験台の下にある引き出しを調べてみよう。";
      if (!state.paperTaken) return "標本棚の中段に並んだ実験準備品を調べてみよう。";
      return "実験台のアルコールランプのガラス蓋を外し、マッチで点火して「白紙の実験紙」を炎にかざしてみよう。";
    }
    if (!state.massMeasured) {
      return "標本棚の「金属片」を上皿天秤の左皿に載せ、右皿の分銅を組み合わせて釣り合う質量（g）を測ろう。";
    }
    if (state.cylinderState !== "71" && state.cylinderState !== "72" && !state.safeUnlocked) {
      return "金属片を回収して流しのメスシリンダーへ。水を注いで目盛りを近づいて確認してから金属片を沈め、増えた水量（体積）を確かめよう。";
    }
    if (!state.curtainOpen) {
      return "顕微鏡の反射鏡に光を取り込むため、窓の「暗幕」をクリックして開けてみよう。";
    }
    if (!state.slideMounted) {
      return "標本棚の「プレパラート」を顕微鏡のステージにセットして接眼レンズを覗いてみよう。";
    }
    if (!isMicroFocusSharp() && !state.safeUnlocked) {
      return "顕微鏡の接眼レンズを覗き、下のピントねじを動かして目盛り上の標本の長さを読み取ろう。";
    }
    if (!state.safeUnlocked) {
      return "質量÷体積で求めた密度を黒板の表で「試料番号（2桁）」に直し、顕微鏡の目盛（2桁）と繋いだ4桁を鍵保管庫へ入力しよう。";
    }
    if (!state.keyTaken) {
      return "開いた鍵保管庫の中から「廊下側の鍵」を取り出そう。";
    }
    return "「廊下側の鍵」を選択した状態で、窓の横にある廊下側の木製引き戸をクリックしよう。";
  }

  // ホットスポット処理
  function handleAction(action) {
    switch (action) {
      case "lamp":       Sound.tap(); openLampZoom(); break;
      case "balance":    Sound.tap(); openBalanceZoom(); break;
      case "cylinder":   Sound.tap(); openCylinderZoom(); break;
      case "drawer":     openDrawerZoom(); break;
      case "shelf":      Sound.tap(); openShelfZoom(); break;
      case "microscope": Sound.tap(); openMicroscopeZoom(); break;
      case "safe":       Sound.tap(); openSafeZoom(); break;
      case "blackboard": Sound.tap(); openBlackboardZoom(); break;
      case "trash":      Sound.tap(); openTrashZoom(); break;
      case "curtain":
        Sound.curtain();
        state.curtainOpen = !state.curtainOpen;
        updateRoomView();
        setMessage(state.curtainOpen
          ? "暗幕を大きく引き開けた！ 午後4時45分の黄金色の西日が準備室いっぱいに差し込んだ。"
          : "暗幕を閉めた。室内が再び薄暗くなった。");
        saveState();
        break;
      case "door":
        if (state.selectedItem === "doorKey") {
          Sound.unlock();
          removeItem("doorKey");
          triggerClear();
        } else {
          Sound.doorLocked();
          setMessage("廊下側の引き戸には鍵が掛かっていて動かない。どこかに合鍵があるはずだ。");
        }
        break;
      default: break;
    }
  }

  document.querySelectorAll(".hotspot").forEach((el) => {
    el.addEventListener("click", () => handleAction(el.dataset.action));
  });

  navLeft.addEventListener("click", () => {
    Sound.move();
    state.room = (state.room + ROOM_NAMES.length - 1) % ROOM_NAMES.length;
    updateRoomView();
    saveState();
  });

  navRight.addEventListener("click", () => {
    Sound.move();
    state.room = (state.room + 1) % ROOM_NAMES.length;
    updateRoomView();
    saveState();
  });

  stageZoomBack.addEventListener("click", () => {
    Sound.tap();
    if (activeZoom === "lamp" && state.lampState === "lit") {
      setMessage("火を点けたまま離れるのは危ない。右のガラス蓋を被せて消しておこう。");
      return;
    }
    if (activeZoom === "eyepiece") {
      openMicroscopeZoom();
    } else if (activeZoom === "meniscus") {
      openCylinderZoom();
    } else {
      closeZoom();
    }
  });

  btnMute.addEventListener("click", () => {
    const m = Sound.toggleMute();
    btnMute.textContent = m ? "🔇" : "🔊";
  });

  btnHint.addEventListener("click", () => {
    Sound.tap();
    state.hintsUsed += 1;
    saveState();
    openModal("ヒント", `<p style="margin:0;">${getContextualHint()}</p>`);
  });

  btnMenu.addEventListener("click", () => {
    Sound.tap();
    openModal("メニュー", `
      <p style="margin:0 0 12px;">PM 4:45 の理科準備室（オートセーブ対応）</p>
      <div class="modal-actions">
        <button id="menu-title" class="minimal-btn" type="button">タイトルへ戻る</button>
        <button id="menu-reset" class="minimal-btn danger" type="button">最初からやり直す</button>
      </div>
    `);
    document.getElementById("menu-title").addEventListener("click", () => {
      closeModal();
      closeZoom();
      stopTimer();
      saveStateNow();
      refreshContinueBtn();
      showScreen(titleScreen);
    });
    document.getElementById("menu-reset").addEventListener("click", () => {
      closeModal();
      closeZoom();
      state = createInitialState();
      saveStateNow();
      renderInventory();
      timerEl.textContent = "00:00";
      setMessage("夕暮れの理科準備室。廊下側の扉は鍵が掛かっているようだ。");
      updateRoomView();
    });
  });

  modalClose.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeModal(); });

  btnStart.addEventListener("click", () => {
    state = createInitialState();
    saveStateNow();
    Sound.startExperience();
    startTier2Preload();
    renderInventory();
    timerEl.textContent = "00:00";
    setMessage("夕暮れの理科準備室。廊下側の扉は鍵が掛かっているようだ。");
    showScreen(gameScreen);
    updateRoomView();
    startTimer();
  });

  btnContinue.addEventListener("click", () => {
    const saved = loadSavedState();
    if (saved) state = saved;
    Sound.startExperience();
    startTier2Preload();
    renderInventory();
    timerEl.textContent = formatTime(state.elapsedSec);
    showScreen(state.cleared ? clearScreen : gameScreen);
    updateRoomView();
    startTimer();
  });

  btnReplay.addEventListener("click", () => {
    state = createInitialState();
    saveStateNow();
    Sound.startExperience();
    renderInventory();
    timerEl.textContent = "00:00";
    setMessage("夕暮れの理科準備室。廊下側の扉は鍵が掛かっているようだ。");
    showScreen(gameScreen);
    updateRoomView();
    startTimer();
  });

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `「PM 4:45 の理科準備室」を脱出しました！\nTIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}\nhttps://escape-hours.ellan-hub.workers.dev/1645/\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/1645/";
    }
  });

  const devApi = {
    available: DEV_MODE_AVAILABLE && new URLSearchParams(location.search).get("dev") === "1",
    getRoomInfo() {
      return {
        index: state.room,
        name: activeZoom ? `拡大:${ZOOM_LABELS[activeZoom] || activeZoom}` : ROOM_NAMES[state.room],
        sceneId: activeZoom ? "stage-zoom" : SCENE_IDS[state.room]
      };
    },
    buildQuickActions(container) {
      if (!container) return;
      const items = [
        ["暗幕を開ける", () => { state.curtainOpen = true; updateRoomView(); }],
        ["全アイテム付与", () => {
          state.balanceHasMetal = false;
          if (state.cylinderState === "71" || state.cylinderState === "72") state.cylinderState = "50";
          ["matchbox", "paperRevealed", "metalBlock", "slide"].forEach((id) => addItem(id));
          state.matchTaken = state.metalTaken = state.paperTaken = state.slideTaken = state.paperRevealed = true;
        }],
        ["鍵を直接入手", () => { state.safeUnlocked = true; state.keyTaken = true; addItem("doorKey"); }],
        ["クリア画面", () => triggerClear()]
      ];
      items.forEach(([label, fn]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = label;
        b.addEventListener("click", fn);
        container.appendChild(b);
      });
    },
    onContextChange: null
  };
  window.__GAME_DEV__ = devApi;

  function notifyDevContext() {
    if (devApi.onContextChange) devApi.onContextChange();
  }

  const saved = loadSavedState();
  if (saved && !saved.cleared && (saved.elapsedSec > 0 || saved.inventory.length > 0)) {
    btnContinue.classList.remove("hidden");
  }
  warmImages(TIER1_IMAGES);
  renderInventory();
})();
