(() => {
  const STORAGE_KEY = "weekly_0532_booth_save_v1";
  const DEV_MODE_AVAILABLE =
    location.hostname === "localhost" || location.hostname === "127.0.0.1";

  const ANSWER_CODE = "372849";
  const FOCUS_TARGET = 64;
  const FOCUS_TOLERANCE = 6;
  const FRAMING_TARGET = 0;
  const FRAMING_TOLERANCE = 5;

  const ROOM_NAMES = ["映写機・覗き窓", "巻戻し台・フィルム棚", "鉄扉・操作盤"];
  const SCENE_IDS = ["scene-projector", "scene-bench", "scene-door"];

  const ZOOM_LABELS = {
    projector: "35mm映写機",
    port: "覗き窓",
    cans: "フィルム缶棚",
    rewinder: "フィルム巻戻し機",
    trash: "ゴミ箱",
    switches: "スイッチ盤",
    fusebox: "ヒューズ盤",
    keypad: "キーパッド"
  };

  const ITEM_DEFS = {
    fuse15a: {
      id: "fuse15a",
      name: "15Aヒューズ",
      inspectable: true,
      desc: "ガラス管に入った15A定格の正常なヒューズ。内部の金属線がしっかり繋がっている。",
      img: "assets/item-fuse-15a.webp"
    },
    fuse5a: {
      id: "fuse5a",
      name: "5Aヒューズ",
      inspectable: true,
      desc: "作業灯の回路に入っていた5A定格の細いガラス管ヒューズ。",
      img: "assets/item-fuse-5a.webp"
    },
    fuseBlown: {
      id: "fuseBlown",
      name: "切れた15Aヒューズ",
      inspectable: true,
      desc: "内部が黒く焦げて断線した15Aガラス管ヒューズ。もう通電しない。",
      img: "assets/item-fuse-blown.webp"
    },
    reelTail: {
      id: "reelTail",
      name: "テストフィルム",
      inspectable: true,
      desc: "「TEST」とテープが貼られた35mmフィルムリール。外側の先端が少し緩んで飛び出している。",
      img: "assets/item-reel-tail.webp"
    },
    reelRewound: {
      id: "reelRewound",
      name: "テストフィルム（頭出し済）",
      inspectable: true,
      desc: "巻戻し機で頭出しまで綺麗に巻き直した35mmテストリール。",
      img: "assets/item-reel-rewound.webp"
    }
  };

  // 段階プリロード（起動時の回線飽和を防ぎつつズーム兄弟差分を即ウォーム）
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
    "assets/scene-projector.webp",
    "assets/scene-bench.webp",
    "assets/scene-door.webp"
  ];

  const TIER2_IMAGES = [
    "assets/scene-projector-loaded.webp",
    "assets/zoom-projector-empty.webp",
    "assets/zoom-projector-loaded.webp",
    "assets/zoom-projector-lit.webp",
    "assets/zoom-port-bright.webp",
    "assets/zoom-port-dark.webp",
    "assets/proj-screen-chart.webp?v=2",
    "assets/proj-screen-end.webp",
    "assets/zoom-cans.webp",
    "assets/zoom-cans-open.webp",
    "assets/zoom-cans-empty.webp",
    "assets/zoom-rewinder-empty.webp",
    "assets/zoom-rewinder-tail.webp",
    "assets/zoom-rewinder-done.webp",
    "assets/zoom-trash.webp",
    "assets/zoom-switches-110.webp",
    "assets/zoom-switches-010.webp",
    "assets/zoom-switches-000.webp",
    "assets/zoom-switches-001.webp",
    "assets/zoom-fusebox-ibi.webp",
    "assets/zoom-fusebox-iei.webp",
    "assets/zoom-fusebox-iee.webp",
    "assets/zoom-fusebox-iie.webp",
    "assets/zoom-keypad.webp",
    "assets/item-fuse-15a.webp",
    "assets/item-fuse-5a.webp",
    "assets/item-fuse-blown.webp",
    "assets/item-reel-tail.webp",
    "assets/item-reel-rewound.webp"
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
      // スイッチ盤（左:空調, 中:客席照明, 右:映写電源）
      swHvac: true,
      swHouse: true,
      swProj: false,
      // ヒューズ盤 3スロット: "5a" | "15a" | "blown" | null
      fuseLight: "5a",
      fuseProj: "blown",
      fuseHvac: "15a",
      // フィルム缶 & 巻戻し機 & 映写機
      testCanOpen: false,
      testReelTaken: false,
      rewinderState: "empty", // "empty" | "tail" | "half" | "done"
      projectorReel: null,    // null | "tail" | "rewound"
      // 覗き窓 光学調整
      lensMode: "flat",       // "flat" (1.85) | "scope" (2.39)
      focusVal: 18,           // 0..100 (target 64)
      framingVal: 38,         // -50..50 (target 0)
      keypadInput: "",
      // メタ
      elapsedSec: 0,
      hintsUsed: 0,
      cleared: false
    };
  }

  let state = createInitialState();
  let timerInterval = null;
  let activeZoom = null;
  let keypadErrorTimer = null;
  let keypadKeydownHandler = null;

  // DOM 参照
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
  const imgSceneProjector = document.getElementById("img-scene-projector");

  // 状態判定ヘルパ
  function isHvacRunning() {
    return state.swHvac && state.fuseHvac === "15a";
  }

  function isProjectorPowered() {
    return state.swProj && state.fuseProj === "15a";
  }

  function isFocusSharp() {
    return Math.abs(state.focusVal - FOCUS_TARGET) <= FOCUS_TOLERANCE;
  }

  function isFramingAligned() {
    return Math.abs(state.framingVal - FRAMING_TARGET) <= FRAMING_TOLERANCE;
  }

  // デバウンス付きセーブ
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
      const parsed = JSON.parse(raw);
      return { ...createInitialState(), ...parsed };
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

  function syncAudioEnv() {
    Sound.updateEnvironment({
      room: state.room,
      hvacRunning: isHvacRunning(),
      projectorRunning: isProjectorPowered(),
      cleared: state.cleared
    });
  }

  function syncWideScenes() {
    const projSrc = state.projectorReel ? "assets/scene-projector-loaded.webp" : "assets/scene-projector.webp";
    if (!imgSceneProjector.src.endsWith(projSrc)) {
      imgSceneProjector.src = projSrc;
    }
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
    syncAudioEnv();
    notifyDevContext();
  }

  // インベントリ操作（変化系アイテムは同スロット置換）
  function addItem(id) {
    if (!state.inventory.includes(id)) {
      state.inventory.push(id);
    }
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
    openModal(def.name, `
      <img class="item-inspect-img" src="${def.img}" alt="${def.name}" />
      <p style="margin:0;">${def.desc}</p>
    `);
  }

  // モーダル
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

  // ステージ内ズーム開閉
  function openZoom(key, html) {
    activeZoom = key;
    stageZoomContent.innerHTML = html;
    stageZoom.classList.remove("hidden");
    stageZoom.setAttribute("aria-hidden", "false");
    updateRoomView();
  }

  function detachKeypadKeydown() {
    if (keypadKeydownHandler) {
      window.removeEventListener("keydown", keypadKeydownHandler);
      keypadKeydownHandler = null;
    }
  }

  function closeZoom() {
    if (keypadErrorTimer) { clearTimeout(keypadErrorTimer); keypadErrorTimer = null; }
    detachKeypadKeydown();
    if (!activeZoom) return;
    activeZoom = null;
    stageZoom.classList.add("hidden");
    stageZoom.setAttribute("aria-hidden", "true");
    stageZoomContent.innerHTML = "";
    updateRoomView();
  }

  // =========================================================================
  // 各ズーム（すべてインプレースDOM更新・innerHTML再構築なし）
  // =========================================================================

  // 1. 照明・電源スイッチ盤（全8通り実差分）
  function switchesImgSrc() {
    const b0 = state.swHvac ? 1 : 0;
    const b1 = state.swHouse ? 1 : 0;
    const b2 = state.swProj ? 1 : 0;
    return `assets/zoom-switches-${b0}${b1}${b2}.webp`;
  }

  function syncSwitchesUi() {
    const img = document.getElementById("img-zoom-switches");
    if (img) img.src = switchesImgSrc();
    syncAudioEnv();
  }

  function openSwitchesZoom() {
    warmImages([
      "assets/zoom-switches-000.webp", "assets/zoom-switches-001.webp",
      "assets/zoom-switches-010.webp", "assets/zoom-switches-011.webp",
      "assets/zoom-switches-100.webp", "assets/zoom-switches-101.webp",
      "assets/zoom-switches-110.webp", "assets/zoom-switches-111.webp"
    ]);
    openZoom("switches", `
      <div class="zoom-photo-box">
        <img id="img-zoom-switches" class="zoom-photo-img" src="${switchesImgSrc()}" alt="スイッチ盤" draggable="false" />
        <button id="sw-hvac" class="zoom-hit" type="button" data-dev-label="空調スイッチ"
          style="left:14%; top:24%; width:23%; height:52%;" aria-label="空調スイッチ"></button>
        <button id="sw-house" class="zoom-hit" type="button" data-dev-label="客席照明スイッチ"
          style="left:38%; top:24%; width:24%; height:52%;" aria-label="客席照明スイッチ"></button>
        <button id="sw-proj" class="zoom-hit" type="button" data-dev-label="映写電源スイッチ"
          style="left:63%; top:24%; width:23%; height:52%;" aria-label="映写電源スイッチ"></button>
      </div>
    `);

    document.getElementById("sw-hvac").addEventListener("click", () => {
      state.swHvac = !state.swHvac;
      Sound.switchFlip();
      syncSwitchesUi();
      if (!state.swHvac) {
        setMessage("「空調」を切った。室内の低い換気ファン音が止み、静まり返った。");
      } else if (state.fuseHvac === "15a") {
        setMessage("「空調」を入れた。天井の排気ファンが再び回り始めた。");
      } else {
        setMessage("「空調」のスイッチを上げたが、ヒューズが入っておらず動かない。");
      }
      saveState();
    });

    document.getElementById("sw-house").addEventListener("click", () => {
      state.swHouse = !state.swHouse;
      Sound.switchFlip();
      syncSwitchesUi();
      setMessage(state.swHouse
        ? "「客席照明」を点けた。覗き窓の向こうの劇場が明るくなった。"
        : "「客席照明」を落とした。客席とスクリーン周辺が真っ暗になった。");
      saveState();
    });

    document.getElementById("sw-proj").addEventListener("click", () => {
      state.swProj = !state.swProj;
      if (state.swProj) {
        if (state.fuseProj === "15a") {
          Sound.breaker();
          setMessage("「映写電源」が入った！ 映写機のキセノン灯が低い唸りを上げて点灯した。");
        } else if (state.fuseProj === "blown") {
          Sound.switchFlip();
          setMessage("「映写電源」を上げたが反応がない。下のヒューズ盤を確認した方がよさそうだ。");
        } else {
          Sound.switchFlip();
          setMessage("「映写電源」を上げたが、映写機回路にヒューズが入っていない。");
        }
      } else {
        Sound.switchFlip();
        setMessage("「映写電源」を切った。");
      }
      syncSwitchesUi();
      saveState();
    });

    setMessage("3つの金属トグルスイッチ。上がON、下がOFFだ。");
  }

  // 2. ヒューズ盤（実物3スロット・定格整合＆活線保護）
  function fuseChar(val) {
    if (!val) return "e";
    if (val === "blown") return "b";
    return "i";
  }

  function fuseboxImgSrc() {
    return `assets/zoom-fusebox-${fuseChar(state.fuseLight)}${fuseChar(state.fuseProj)}${fuseChar(state.fuseHvac)}.webp`;
  }

  function syncFuseboxUi() {
    const img = document.getElementById("img-zoom-fusebox");
    if (img) img.src = fuseboxImgSrc();
    syncAudioEnv();
  }

  function openFuseboxZoom() {
    warmImages([
      "assets/zoom-fusebox-ibi.webp", "assets/zoom-fusebox-iei.webp",
      "assets/zoom-fusebox-ibe.webp", "assets/zoom-fusebox-iee.webp",
      "assets/zoom-fusebox-iie.webp"
    ]);
    openZoom("fusebox", `
      <div class="zoom-photo-box">
        <img id="img-zoom-fusebox" class="zoom-photo-img" src="${fuseboxImgSrc()}" alt="ヒューズ盤" draggable="false" />
        <button id="fb-slot-light" class="zoom-hit" type="button" data-dev-label="作業灯5Aヒューズ"
          style="left:33%; top:23%; width:39%; height:16%;" aria-label="作業灯 5A スロット"></button>
        <button id="fb-slot-proj" class="zoom-hit" type="button" data-dev-label="映写機15Aヒューズ"
          style="left:33%; top:42%; width:39%; height:16%;" aria-label="映写機 15A スロット"></button>
        <button id="fb-slot-hvac" class="zoom-hit" type="button" data-dev-label="空調15Aヒューズ"
          style="left:33%; top:61%; width:39%; height:16%;" aria-label="空調 15A スロット"></button>
      </div>
    `);

    // 作業灯 5A スロット（抜去不可：定格も異なり手元が暗くなる）
    document.getElementById("fb-slot-light").addEventListener("click", () => {
      Sound.tap();
      setMessage("「作業灯 5A」のヒューズは正常に点いている。抜くと手元が見えなくなるし、定格も5Aだ。");
    });

    // 映写機 15A スロット
    document.getElementById("fb-slot-proj").addEventListener("click", () => {
      if (state.fuseProj === "blown") {
        if (state.swProj) {
          Sound.error();
          setMessage("映写電源が入ったままでは危ない。");
          return;
        }
        Sound.pickup();
        state.fuseProj = null;
        addItem("fuseBlown");
        syncFuseboxUi();
        setMessage("黒く焦げて切れた15Aヒューズを外した。");
      } else if (state.fuseProj === "15a") {
        if (state.swProj) {
          Sound.error();
          setMessage("通電中のヒューズには触れない。");
          return;
        }
        Sound.pickup();
        state.fuseProj = null;
        addItem("fuse15a");
        syncFuseboxUi();
        setMessage("「映写機 15A」から15Aヒューズを抜いた。");
      } else {
        if (state.swProj) {
          Sound.error();
          setMessage("通電中のホルダーには差し込めない。");
          return;
        }
        if (state.selectedItem === "fuse15a") {
          Sound.breaker();
          removeItem("fuse15a");
          state.fuseProj = "15a";
          syncFuseboxUi();
          setMessage("「15Aヒューズ」を「映写機 15A」のホルダーへ差し込んだ。");
        } else if (state.selectedItem === "fuseBlown") {
          Sound.error();
          setMessage("切れたヒューズを戻しても通電しない。");
        } else {
          Sound.tap();
          setMessage("「映写機 15A」のホルダーが空になっている。");
        }
      }
      saveState();
    });

    // 空調 15A スロット
    document.getElementById("fb-slot-hvac").addEventListener("click", () => {
      if (state.fuseHvac === "15a") {
        if (state.swHvac) {
          Sound.error();
          setMessage("空調が通電中で危なく、そのままでは抜けない。");
          return;
        }
        Sound.pickup();
        state.fuseHvac = null;
        addItem("fuse15a");
        syncFuseboxUi();
        setMessage("「空調 15A」から正常な「15Aヒューズ」を抜き取った。");
      } else {
        if (state.selectedItem === "fuse15a") {
          if (state.swHvac) {
            Sound.error();
            setMessage("通電中のホルダーには差し込めない。");
            return;
          }
          Sound.breaker();
          removeItem("fuse15a");
          state.fuseHvac = "15a";
          syncFuseboxUi();
          setMessage("「15Aヒューズ」を空調スロットへ戻した。");
        } else {
          Sound.tap();
          setMessage("「空調 15A」のホルダーは空だ。");
        }
      }
      saveState();
    });

    if (state.fuseProj === "blown") {
      setMessage("中央の「映写機 15A」のガラス管ヒューズが黒く焦げて切れている。");
    } else if (state.fuseProj === "15a") {
      setMessage("「映写機 15A」に正常なヒューズが入っている。");
    } else {
      setMessage("「映写機 15A」のホルダーが空になっている。");
    }
  }

  // 3. フィルム缶棚
  function cansImgSrc() {
    if (!state.testCanOpen) return "assets/zoom-cans.webp";
    if (!state.testReelTaken) return "assets/zoom-cans-open.webp";
    return "assets/zoom-cans-empty.webp";
  }

  function syncCansUi() {
    const img = document.getElementById("img-zoom-cans");
    if (img) img.src = cansImgSrc();
  }

  function openCansZoom() {
    warmImages(["assets/zoom-cans.webp", "assets/zoom-cans-open.webp", "assets/zoom-cans-empty.webp"]);
    openZoom("cans", `
      <div class="zoom-photo-box">
        <img id="img-zoom-cans" class="zoom-photo-img" src="${cansImgSrc()}" alt="フィルム缶棚" draggable="false" />
        <button id="can-1" class="zoom-hit" type="button" data-dev-label="REEL 1缶"
          style="left:3%; top:38%; width:31%; height:40%;" aria-label="REEL 1 フィルム缶"></button>
        <button id="can-2" class="zoom-hit" type="button" data-dev-label="REEL 2缶"
          style="left:34%; top:38%; width:31%; height:40%;" aria-label="REEL 2 フィルム缶"></button>
        <button id="can-test" class="zoom-hit" type="button" data-dev-label="TEST缶"
          style="left:65%; top:38%; width:32%; height:40%;" aria-label="TEST フィルム缶"></button>
      </div>
    `);

    document.getElementById("can-1").addEventListener("click", () => {
      Sound.tap();
      setMessage("「REEL 1」の缶。本編の1巻が入っているだけで、特におかしなところはない。");
    });
    document.getElementById("can-2").addEventListener("click", () => {
      Sound.tap();
      setMessage("「REEL 2」の缶。上映用の本編リールだ。");
    });
    document.getElementById("can-test").addEventListener("click", () => {
      if (!state.testCanOpen) {
        Sound.boxOpen();
        state.testCanOpen = true;
        syncCansUi();
        setMessage("「TEST」缶の蓋を開けた。中に35mmのテストフィルムリールが入っている。");
      } else if (!state.testReelTaken) {
        Sound.pickup();
        state.testReelTaken = true;
        addItem("reelTail");
        syncCansUi();
        setMessage("アルミ缶の中から「テストフィルム」を手に入れた。");
      } else {
        Sound.tap();
        setMessage("「TEST」のアルミ缶は空だ。");
      }
      saveState();
    });

    setMessage("棚の上に3つのアルミ製35mmフィルム缶が並んでいる。");
  }

  // 4. 手回しフィルム巻戻し機
  function rewinderImgSrc() {
    if (state.rewinderState === "empty") return "assets/zoom-rewinder-empty.webp";
    if (state.rewinderState === "done") return "assets/zoom-rewinder-done.webp";
    return "assets/zoom-rewinder-tail.webp";
  }

  function syncRewinderUi() {
    const img = document.getElementById("img-zoom-rewinder");
    if (img) img.src = rewinderImgSrc();
  }

  function openRewinderZoom() {
    warmImages(["assets/zoom-rewinder-empty.webp", "assets/zoom-rewinder-tail.webp", "assets/zoom-rewinder-done.webp"]);
    openZoom("rewinder", `
      <div class="zoom-photo-box">
        <img id="img-zoom-rewinder" class="zoom-photo-img" src="${rewinderImgSrc()}" alt="フィルム巻戻し機" draggable="false" />
        <button id="rewinder-hit" class="zoom-hit" type="button" data-dev-label="巻戻し機"
          style="left:5%; top:15%; width:90%; height:72%;" aria-label="フィルム巻戻し機を操作"></button>
      </div>
    `);

    document.getElementById("rewinder-hit").addEventListener("click", () => {
      if (state.rewinderState === "empty") {
        if (state.selectedItem === "reelTail") {
          Sound.boxOpen();
          removeItem("reelTail");
          state.rewinderState = "tail";
          syncRewinderUi();
          setMessage("テストフィルムを右軸にセットし、先端を左の空リールへ通した。");
        } else if (state.selectedItem === "reelRewound") {
          Sound.tap();
          setMessage("このフィルムはすでに頭出しまで綺麗に巻き直してある。");
        } else {
          Sound.tap();
          setMessage("作業台に固定された手回し式の35mmフィルム巻戻し機だ。");
        }
      } else if (state.rewinderState === "tail") {
        Sound.ratchet();
        state.rewinderState = "half";
        setMessage("クランクを回した——フィルムが勢いよく左リールへ巻き取られていく。もう少しだ。");
      } else if (state.rewinderState === "half") {
        Sound.ratchet();
        state.rewinderState = "done";
        syncRewinderUi();
        setMessage("最後まで巻き戻しが終わった。左リールに綺麗に収まっている。");
      } else if (state.rewinderState === "done") {
        Sound.pickup();
        state.rewinderState = "empty";
        addItem("reelRewound");
        syncRewinderUi();
        setMessage("「テストフィルム（頭出し済）」を回収した。");
      }
      saveState();
    });

    if (state.rewinderState === "tail" || state.rewinderState === "half") {
      setMessage("フィルムが張られている。クリックして手回しクランクで巻き戻そう。");
    } else if (state.rewinderState === "done") {
      setMessage("巻き戻しが終わっている。左リールを外して回収しよう。");
    } else {
      setMessage("作業台に固定された手回し式の35mmフィルム巻戻し機。");
    }
  }

  // 5. 35mm 映写機
  function projectorZoomImgSrc() {
    if (!state.projectorReel) return "assets/zoom-projector-empty.webp";
    return isProjectorPowered() ? "assets/zoom-projector-lit.webp" : "assets/zoom-projector-loaded.webp";
  }

  function syncProjectorUi() {
    const img = document.getElementById("img-zoom-projector");
    if (img) img.src = projectorZoomImgSrc();
    syncWideScenes();
    syncAudioEnv();
  }

  function openProjectorZoom() {
    warmImages([
      "assets/zoom-projector-empty.webp",
      "assets/zoom-projector-loaded.webp",
      "assets/zoom-projector-lit.webp"
    ]);
    openZoom("projector", `
      <div class="zoom-photo-box">
        <img id="img-zoom-projector" class="zoom-photo-img" src="${projectorZoomImgSrc()}" alt="35mm映写機" draggable="false" />
        <button id="proj-hit" class="zoom-hit" type="button" data-dev-label="映写機リール部"
          style="left:32%; top:6%; width:64%; height:88%;" aria-label="35mm映写機"></button>
      </div>
    `);

    document.getElementById("proj-hit").addEventListener("click", () => {
      if (!state.projectorReel) {
        if (state.selectedItem === "reelRewound") {
          Sound.boxOpen();
          removeItem("reelRewound");
          state.projectorReel = "rewound";
          syncProjectorUi();
          setMessage(isProjectorPowered()
            ? "頭出し済みのテストフィルムを装填した。キセノン光が映写窓へ伸びている。"
            : "頭出し済みのテストフィルムを上下のリール軸へ装填した。");
        } else if (state.selectedItem === "reelTail") {
          Sound.boxOpen();
          removeItem("reelTail");
          state.projectorReel = "tail";
          syncProjectorUi();
          setMessage(isProjectorPowered()
            ? "テストフィルムを装填した。キセノン光が映写窓へ伸びている。"
            : "テストフィルムを上下のリール軸へ装填した。");
        } else {
          Sound.tap();
          setMessage(isProjectorPowered()
            ? "キセノン灯は点灯しているが、リール軸にフィルムが装填されていない。"
            : "35mm映写機。上下のリール軸が空で、ランプも消えている。");
        }
      } else {
        if (state.projectorReel === "tail") {
          Sound.pickup();
          state.projectorReel = null;
          addItem("reelTail");
          syncProjectorUi();
          setMessage("テストフィルムを映写機から外した。");
        } else if (!isProjectorPowered()) {
          Sound.pickup();
          state.projectorReel = null;
          addItem("reelRewound");
          syncProjectorUi();
          setMessage("テストフィルム（頭出し済）を映写機から外した。");
        } else {
          Sound.tap();
          setMessage("映写機が稼働中だ。右の覗き窓からスクリーンが見える。");
        }
      }
      saveState();
    });

    if (state.projectorReel && isProjectorPowered()) {
      setMessage("キセノン光がフィルムを通して映写窓へ抜けていく。覗き窓からスクリーンを確認できる。");
    } else if (state.projectorReel) {
      setMessage("テストフィルムが装填されている。ランプはまだ消えている。");
    } else {
      setMessage("重厚な35mm映写機。上下のリール軸は空だ。");
    }
  }

  // 6. 覗き窓（光学スクリーン投影＋実機レンズ切替・ピント・コマ位置調整）
  function syncPortProjection() {
    const bgImg = document.getElementById("img-zoom-port");
    const clip = document.getElementById("port-screen-clip");
    const aperture = document.getElementById("port-screen-aperture");
    const blankBeam = document.getElementById("port-screen-blank");
    const stack = document.getElementById("port-proj-stack");
    const lensBtn = document.getElementById("port-lens-btn");
    const focusSlider = document.getElementById("port-focus-slider");
    const frameSlider = document.getElementById("port-frame-slider");

    if (bgImg) {
      bgImg.src = state.swHouse ? "assets/zoom-port-bright.webp" : "assets/zoom-port-dark.webp";
    }
    const powered = isProjectorPowered();
    const hasFilm = Boolean(state.projectorReel);
    if (clip) {
      clip.classList.toggle("hidden", !powered);
      clip.style.opacity = state.swHouse ? "0.14" : "0.96";
    }
    if (aperture) {
      aperture.classList.toggle("mode-flat", state.lensMode === "flat");
      aperture.classList.toggle("mode-scope", state.lensMode === "scope");
    }
    if (blankBeam) {
      blankBeam.classList.toggle("hidden", hasFilm);
    }
    if (stack) {
      stack.classList.toggle("hidden", !hasFilm);
      stack.classList.toggle("is-tail", state.projectorReel === "tail");
      const focusDist = Math.abs(state.focusVal - FOCUS_TARGET);
      const blurPx = focusDist <= FOCUS_TOLERANCE ? 0 : Math.min(8.5, (focusDist - FOCUS_TOLERANCE) * 0.2);
      stack.style.setProperty("--proj-blur", `${blurPx.toFixed(2)}px`);

      // 3フレーム構成（中央フレームが -110%）なので framingVal が負値でも上側に黒空白が出ない
      const offsetPct = state.framingVal * 1.1;
      const scaleX = state.lensMode === "flat" ? 0.68 : 1.0;
      stack.style.transform = `translateY(${(-110 - offsetPct).toFixed(1)}%) scaleX(${scaleX})`;
    }
    if (lensBtn) {
      lensBtn.textContent = state.lensMode === "scope" ? "LENS: SCOPE 2.39" : "LENS: FLAT 1.85";
      lensBtn.classList.toggle("is-scope", state.lensMode === "scope");
    }
    if (focusSlider && Number(focusSlider.value) !== state.focusVal) focusSlider.value = String(state.focusVal);
    if (frameSlider && Number(frameSlider.value) !== state.framingVal) frameSlider.value = String(state.framingVal);
  }

  function portFeedbackMessage() {
    if (!isProjectorPowered()) {
      return state.swHouse
        ? "客席照明が点いた無人の劇場が見える。映写機はまだ点いていない。"
        : "真っ暗な客席と、無地のスクリーンが静かに広がっている。";
    }
    if (!state.projectorReel) {
      return "映写機の白い光だけがスクリーンに四角く当たっている。フィルムは入っていない。";
    }
    if (state.swHouse) {
      return "客席照明が点いているせいで、スクリーンの映像が白飛びしてほとんど見えない。";
    }
    if (state.projectorReel === "tail") {
      return "スクリーンに「END」の文字だけが映っている。フィルムは巻き終わりの状態だったようだ。";
    }
    const sharp = isFocusSharp();
    const framed = isFramingAligned();
    const wide = state.lensMode === "scope";
    if (sharp && framed && wide) {
      return "ピント・コマ位置・ワイド画角すべてが鮮明に合っている。";
    }
    if (!wide) {
      return "映像が縦に詰まり、左右の端も枠外に切れている。";
    }
    if (!framed && !sharp) {
      return "映像がぼやけており、黒いコマ線も画面の中央を横切っている。";
    }
    if (!sharp) {
      return "ピントが合っておらず、映像がぼやけている。";
    }
    return "黒いコマ線が画面の中央を横切って上下に分断されている。";
  }

  function openPortZoom() {
    warmImages(["assets/zoom-port-bright.webp", "assets/zoom-port-dark.webp", "assets/proj-screen-chart.webp?v=2", "assets/proj-screen-end.webp"]);
    openZoom("port", `
      <div class="zoom-photo-box">
        <img id="img-zoom-port" class="zoom-photo-img" src="${state.swHouse ? "assets/zoom-port-bright.webp" : "assets/zoom-port-dark.webp"}" alt="覗き窓" draggable="false" />
        <div id="port-screen-clip" class="port-screen-clip hidden">
          <div id="port-screen-aperture" class="port-screen-aperture">
            <div id="port-screen-blank" class="port-screen-blank hidden"></div>
            <div id="port-proj-stack" class="port-proj-stack">
              <div class="port-proj-frame"></div>
              <div class="port-proj-frameline"></div>
              <div class="port-proj-frame"></div>
              <div class="port-proj-frameline"></div>
              <div class="port-proj-frame"></div>
            </div>
          </div>
        </div>
        <div class="port-controls" data-dev-label="映写調整ノブ">
          <div class="port-controls-top">
            <button id="port-lens-btn" class="port-lens-btn" type="button">LENS: FLAT 1.85</button>
          </div>
          <div class="port-controls-knobs">
            <div class="port-knob-group">
              <div class="port-knob-head"><span>FOCUS</span></div>
              <div class="port-knob-row">
                <button id="focus-dec" class="port-step-btn" type="button" aria-label="ピントを下げる">−</button>
                <input id="port-focus-slider" class="port-slider" type="range" min="0" max="100" value="${state.focusVal}" aria-label="ピント調整" />
                <button id="focus-inc" class="port-step-btn" type="button" aria-label="ピントを上げる">+</button>
              </div>
            </div>
            <div class="port-knob-group">
              <div class="port-knob-head"><span>FRAMING</span></div>
              <div class="port-knob-row">
                <button id="frame-dec" class="port-step-btn" type="button" aria-label="コマ位置を下げる">−</button>
                <input id="port-frame-slider" class="port-slider" type="range" min="-50" max="50" value="${state.framingVal}" aria-label="コマ位置調整" />
                <button id="frame-inc" class="port-step-btn" type="button" aria-label="コマ位置を上げる">+</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `);

    document.getElementById("port-lens-btn").addEventListener("click", () => {
      state.lensMode = state.lensMode === "flat" ? "scope" : "flat";
      Sound.lensShift();
      syncPortProjection();
      setMessage(portFeedbackMessage());
      saveState();
    });

    const setFocus = (v) => {
      state.focusVal = Math.max(0, Math.min(100, v));
      syncPortProjection();
      saveState();
    };
    const setFrame = (v) => {
      state.framingVal = Math.max(-50, Math.min(50, v));
      syncPortProjection();
      saveState();
    };

    document.getElementById("port-focus-slider").addEventListener("input", (e) => {
      setFocus(Number(e.target.value));
    });
    document.getElementById("port-focus-slider").addEventListener("change", () => {
      Sound.dial();
      setMessage(portFeedbackMessage());
    });
    document.getElementById("focus-dec").addEventListener("click", () => {
      Sound.dial(); setFocus(state.focusVal - 5); setMessage(portFeedbackMessage());
    });
    document.getElementById("focus-inc").addEventListener("click", () => {
      Sound.dial(); setFocus(state.focusVal + 5); setMessage(portFeedbackMessage());
    });

    document.getElementById("port-frame-slider").addEventListener("input", (e) => {
      setFrame(Number(e.target.value));
    });
    document.getElementById("port-frame-slider").addEventListener("change", () => {
      Sound.dial();
      setMessage(portFeedbackMessage());
    });
    document.getElementById("frame-dec").addEventListener("click", () => {
      Sound.dial(); setFrame(state.framingVal - 5); setMessage(portFeedbackMessage());
    });
    document.getElementById("frame-inc").addEventListener("click", () => {
      Sound.dial(); setFrame(state.framingVal + 5); setMessage(portFeedbackMessage());
    });

    syncPortProjection();
    setMessage(portFeedbackMessage());
  }

  // 7. ダミー：ゴミ箱
  function openTrashZoom() {
    openZoom("trash", `
      <div class="zoom-photo-box">
        <img class="zoom-photo-img" src="assets/zoom-trash.webp" alt="ゴミ箱" draggable="false" />
      </div>
    `);
    setMessage("黒いフィルムリーダーの切れ端と埃が入っているだけだ。使えそうなものは何もない。");
  }

  // 8. 鉄扉キーパッド（インプレース更新）
  function syncKeypadLcd(isErr = false) {
    const lcd = document.getElementById("keypad-lcd");
    if (!lcd) return;
    lcd.classList.toggle("is-error", isErr);
    if (isErr) {
      lcd.textContent = "ERROR";
    } else {
      lcd.textContent = state.keypadInput.padEnd(6, "·");
    }
  }

  function openKeypadZoom() {
    detachKeypadKeydown();
    warmImages(["assets/zoom-keypad.webp"]);
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "OK"];
    const btnsHtml = keys.map((k) =>
      `<button class="keypad-hit-btn" type="button" data-key="${k}" aria-label="キー ${k}"></button>`
    ).join("");

    openZoom("keypad", `
      <div class="zoom-photo-box">
        <img class="zoom-photo-img" src="assets/zoom-keypad.webp" alt="キーパッド" draggable="false" />
        <div id="keypad-lcd" class="keypad-overlay-lcd">${state.keypadInput.padEnd(6, "·")}</div>
        <div class="keypad-hit-grid">${btnsHtml}</div>
      </div>
    `);

    const clearErr = () => {
      if (keypadErrorTimer) { clearTimeout(keypadErrorTimer); keypadErrorTimer = null; }
    };
    const clearInput = () => {
      clearErr();
      Sound.keypadBeep();
      state.keypadInput = "";
      syncKeypadLcd(false);
      saveState();
    };
    const pushDigit = (d) => {
      clearErr();
      if (state.keypadInput.length < 6) {
        Sound.keypadBeep();
        state.keypadInput += d;
        syncKeypadLcd(false);
        saveState();
      }
    };
    const submitInput = () => {
      clearErr();
      if (state.keypadInput === ANSWER_CODE) {
        Sound.unlock();
        triggerClear();
      } else {
        Sound.error();
        state.keypadInput = "";
        syncKeypadLcd(true);
        setMessage("赤いランプが点滅した。暗証番号が違うようだ。");
        keypadErrorTimer = setTimeout(() => {
          keypadErrorTimer = null;
          syncKeypadLcd(false);
        }, 700);
      }
      saveState();
    };

    stageZoomContent.querySelectorAll(".keypad-hit-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.key;
        if (k === "CLR") { clearInput(); return; }
        if (k === "OK") { submitInput(); return; }
        pushDigit(k);
      });
    });

    keypadKeydownHandler = (ev) => {
      if (activeZoom !== "keypad" || !modalBackdrop.classList.contains("hidden")) return;
      if (ev.key >= "0" && ev.key <= "9") pushDigit(ev.key);
      else if (ev.key === "Backspace" && state.keypadInput.length) {
        clearErr(); Sound.keypadBeep(); state.keypadInput = state.keypadInput.slice(0, -1); syncKeypadLcd(false); saveState();
      } else if (ev.key === "Escape" || ev.key === "c" || ev.key === "C") clearInput();
      else if (ev.key === "Enter" || ev.key === "#") submitInput();
    };
    window.addEventListener("keydown", keypadKeydownHandler);

    setMessage("電磁ロックのキーパッド。6桁の番号を入力して右下の「#」で確定するようだ。");
  }

  // クリア処理
  function triggerClear() {
    state.cleared = true;
    stopTimer();
    saveStateNow();
    closeZoom();
    syncAudioEnv();
    setTimeout(() => Sound.clear(), 220);
    document.getElementById("clear-time").textContent = formatTime(state.elapsedSec);
    document.getElementById("clear-hints").textContent = String(state.hintsUsed);
    showScreen(clearScreen);
  }

  // 段階ヒント（過剰誘導せず現在状況に合わせた最小ヒント）
  function getContextualHint() {
    if (state.fuseProj !== "15a") {
      if (state.swHvac) {
        return "映写機の15Aヒューズが切れている。同じ15A定格のヒューズが別の回路に入っていないか、まず安全に電源を切ってから確かめてみよう。";
      }
      return "空調の電源が切れている今なら、空調回路の正常な15Aヒューズを抜き取って映写機側へ載せ替えられそうだ。";
    }
    if (!state.testReelTaken && !state.projectorReel && state.rewinderState === "empty") {
      return "巻戻し台の上の棚に並んだ3つのフィルム缶を調べてみよう。";
    }
    if (state.inventory.includes("reelTail") || state.projectorReel === "tail" || state.rewinderState === "tail" || state.rewinderState === "half") {
      return "テストフィルムは巻き終わり状態（テールアウト）だ。作業台の手回し巻戻し機で最後まで巻き戻してから映写機に装填しよう。";
    }
    if (!state.projectorReel) {
      return "巻き戻したテストフィルムを35mm映写機へ装填し、スイッチ盤で映写電源を入れよう。";
    }
    if (!isProjectorPowered()) {
      return "スイッチ盤で「映写電源」を上げれば映写機のキセノン灯が点く。";
    }
    if (state.swHouse) {
      return "客席照明が点いたままだとスクリーンが白飛びする。スイッチ盤で「客席照明」を落としてから覗き窓を見てみよう。";
    }
    if (state.lensMode !== "scope" || !isFocusSharp() || !isFramingAligned()) {
      return "覗き窓の下の操作部で、レンズを「SCOPE 2.39」に切り替え、FOCUS（ピント）とFRAMING（黒いコマ線の位置）を合わせよう。";
    }
    return "スクリーンに鮮明に映った6桁の番号を、鉄扉横のキーパッドへ入力して右下の「#」を押そう。";
  }

  // ホットスポット処理
  function handleAction(action) {
    Sound.tap();
    switch (action) {
      case "projector": openProjectorZoom(); break;
      case "port":      openPortZoom(); break;
      case "cans":      openCansZoom(); break;
      case "rewinder":  openRewinderZoom(); break;
      case "trash":     openTrashZoom(); break;
      case "switches":  openSwitchesZoom(); break;
      case "fusebox":   openFuseboxZoom(); break;
      case "keypad":    openKeypadZoom(); break;
      case "door":
        Sound.doorLocked();
        setMessage("重い鉄扉は電磁ロックで閉ざされている。すぐ横のキーパッドで解除する仕組みだ。");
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
    closeZoom();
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
      <p style="margin:0 0 12px;">AM 5:32 の映写室（オートセーブ対応）</p>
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
      setMessage("夜明け前の映写室。まずは周囲を調べてみよう。");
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
    setMessage("夜明け前の映写室。まずは周囲を調べてみよう。");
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
    setMessage("夜明け前の映写室。まずは周囲を調べてみよう。");
    showScreen(gameScreen);
    updateRoomView();
    startTimer();
  });

  const btnPostX = document.getElementById("btn-post-x");
  function buildShareText() {
    return `「AM 5:32 の映写室」を脱出しました！\nTIME ${formatTime(state.elapsedSec)} / HINT ${state.hintsUsed}\nhttps://escape-hours.ellan-hub.workers.dev/0532/\n#5分脱出 #5minescape #5md #ESCAPE_HOURS`;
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
      if (fb) fb.textContent = "https://escape-hours.ellan-hub.workers.dev/0532/";
    }
  });

  // 開発モードAPI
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
        ["電源復旧", () => { state.swHvac = false; state.fuseHvac = null; state.fuseProj = "15a"; state.swProj = true; state.swHouse = false; updateRoomView(); }],
        ["フィルム装填済", () => { state.testCanOpen = true; state.testReelTaken = true; state.projectorReel = "rewound"; updateRoomView(); }],
        ["映写最適化", () => { state.lensMode = "scope"; state.focusVal = FOCUS_TARGET; state.framingVal = FRAMING_TARGET; if (activeZoom === "port") syncPortProjection(); }],
        ["クリア画面", () => triggerClear()],
        ["SE試聴", () => { Sound.switchFlip(); setTimeout(() => Sound.ratchet(), 240); setTimeout(() => Sound.unlock(), 520); }]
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

  // 初期化
  const saved = loadSavedState();
  if (saved && !saved.cleared && (saved.elapsedSec > 0 || saved.inventory.length > 0)) {
    btnContinue.classList.remove("hidden");
  }
  warmImages(TIER1_IMAGES);
  renderInventory();
})();
