// 再利用可能な開発モード（通常画面・モーダル・タイトル・クリア全画面対応）
(() => {
  const api = window.__GAME_DEV__;
  const btnDevHeader = document.getElementById("btn-dev");
  const stageOverlay = document.getElementById("dev-overlay");
  const panel = document.getElementById("dev-panel");
  const pinListEl = document.getElementById("dev-pin-list");
  const btnClearPins = document.getElementById("dev-clear-pins");
  const btnCopyNotes = document.getElementById("dev-copy-notes");
  const feedbackEl = document.getElementById("dev-copy-feedback");

  if (!api || !api.available) {
    if (btnDevHeader) btnDevHeader.classList.add("hidden");
    return;
  }
  if (btnDevHeader) btnDevHeader.classList.remove("hidden");

  // オーバーレイ／モーダル上でも常に押せる最前面フローティングボタン
  const floatBtn = document.createElement("button");
  floatBtn.id = "btn-dev-float";
  floatBtn.type = "button";
  floatBtn.className = "dev-float-btn";
  floatBtn.textContent = "DEV";
  floatBtn.title = "開発モードON/OFF（モーダルやタイトル画面上でも使えます）";
  document.body.appendChild(floatBtn);

  // モーダル／タイトル／クリア画面に重ねる専用オーバーレイ
  const cardOverlay = document.createElement("div");
  cardOverlay.id = "dev-card-overlay";
  cardOverlay.className = "dev-card-overlay hidden";
  document.body.appendChild(cardOverlay);

  const titleScreen = document.getElementById("title-screen");
  const clearScreen = document.getElementById("clear-screen");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");

  let enabled = false;
  let pins = []; // { id, contextKey, contextLabel, xPct, yPct, coordText, partText, note }
  let nextPinSeq = 1;

  // 現在ユーザーが見ている最前面コンテキストを判定
  function getActiveContext() {
    if (clearScreen && clearScreen.classList.contains("active")) {
      const card = clearScreen.querySelector(".cover-frame");
      return {
        mode: "card",
        contextKey: "clear",
        contextLabel: "クリア画面",
        element: card
      };
    }
    if (modalBackdrop && !modalBackdrop.classList.contains("hidden")) {
      const title = (modalTitle && modalTitle.textContent.trim()) || "モーダル";
      return {
        mode: "card",
        contextKey: `modal:${title}`,
        contextLabel: `モーダル:${title}`,
        element: modalBody
      };
    }
    if (titleScreen && titleScreen.classList.contains("active")) {
      const card = titleScreen.querySelector(".cover-frame");
      return {
        mode: "card",
        contextKey: "title",
        contextLabel: "タイトル画面",
        element: card
      };
    }
    const info = api.getRoomInfo();
    return {
      mode: "stage",
      contextKey: `room:${info.index}`,
      contextLabel: info.name,
      element: document.getElementById(info.sceneId)
    };
  }

  function getStagePartBoxes(svg) {
    if (!svg) return [];
    const frameRect = stageOverlay.getBoundingClientRect();
    if (frameRect.width === 0 || frameRect.height === 0) return [];

    const boxes = [];
    svg.querySelectorAll("[data-dev-id]").forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const left = ((rect.left - frameRect.left) / frameRect.width) * 100;
      const top = ((rect.top - frameRect.top) / frameRect.height) * 100;
      const width = (rect.width / frameRect.width) * 100;
      const height = (rect.height / frameRect.height) * 100;
      boxes.push({
        id: node.dataset.devId,
        label: node.dataset.devLabel || node.dataset.devId,
        left,
        top,
        width,
        height,
        area: width * height
      });
    });
    return boxes;
  }

  // カード／モーダル上でクリックした直下の要素名を自動推定
  function detectCardTargetLabel(clientX, clientY, rootEl) {
    cardOverlay.style.pointerEvents = "none";
    const under = document.elementFromPoint(clientX, clientY);
    cardOverlay.style.pointerEvents = "auto";
    if (!under || (rootEl && !rootEl.contains(under))) return "画面内";

    // data-dev-label / aria-label / id / テキストから分かりやすい名前を抽出
    const labeled = under.closest("[data-dev-label], [aria-label], button, .breaker-unit, .keypad-display, svg");
    if (labeled) {
      if (labeled.dataset && labeled.dataset.devLabel) return labeled.dataset.devLabel;
      if (labeled.getAttribute("aria-label")) return labeled.getAttribute("aria-label");
      if (labeled.classList && labeled.classList.contains("breaker-unit")) {
        const nameEl = labeled.querySelector(".breaker-name, .breaker-amp");
        if (nameEl) return `ブレーカー(${nameEl.textContent.trim()})`;
      }
      if (labeled.tagName === "BUTTON") {
        const txt = labeled.textContent.replace(/\s+/g, " ").trim().slice(0, 14);
        if (txt) return `ボタン「${txt}」`;
      }
      if (labeled.tagName && labeled.tagName.toLowerCase() === "svg") {
        return "SVGイラスト";
      }
      if (labeled.classList && labeled.classList.contains("keypad-display")) {
        return "液晶表示";
      }
    }
    const text = (under.textContent || "").replace(/\s+/g, " ").trim().slice(0, 14);
    return text ? `「${text}」付近` : "画面内";
  }

  function renderPinsInto(containerEl, contextKey) {
    pins.forEach((pin, idx) => {
      if (pin.contextKey !== contextKey) return;
      const pinEl = document.createElement("div");
      pinEl.className = "dev-pin";
      pinEl.style.left = `${pin.xPct}%`;
      pinEl.style.top = `${pin.yPct}%`;
      pinEl.textContent = String(idx + 1);
      containerEl.appendChild(pinEl);
    });
  }

  function renderOverlays() {
    if (!enabled) {
      stageOverlay.classList.add("hidden");
      cardOverlay.classList.add("hidden");
      return;
    }

    const ctx = getActiveContext();
    const isFloatingMode = ctx.mode === "card";
    panel.classList.toggle("floating-dock", isFloatingMode);

    if (ctx.mode === "stage") {
      cardOverlay.classList.add("hidden");
      stageOverlay.classList.remove("hidden");
      stageOverlay.innerHTML = "";

      const boxes = getStagePartBoxes(ctx.element);
      boxes.forEach((box) => {
        const el = document.createElement("div");
        el.className = "dev-box";
        el.style.left = `${box.left}%`;
        el.style.top = `${box.top}%`;
        el.style.width = `${box.width}%`;
        el.style.height = `${box.height}%`;

        const tag = document.createElement("span");
        tag.className = "dev-box-tag";
        tag.textContent = `[${box.id}] ${box.label}`;
        el.appendChild(tag);
        stageOverlay.appendChild(el);
      });

      renderPinsInto(stageOverlay, ctx.contextKey);
    } else {
      stageOverlay.classList.add("hidden");
      if (!ctx.element) {
        cardOverlay.classList.add("hidden");
        return;
      }
      const rect = ctx.element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        cardOverlay.classList.add("hidden");
        return;
      }
      cardOverlay.classList.remove("hidden");
      cardOverlay.style.left = `${rect.left}px`;
      cardOverlay.style.top = `${rect.top}px`;
      cardOverlay.style.width = `${rect.width}px`;
      cardOverlay.style.height = `${rect.height}px`;
      cardOverlay.innerHTML = "";

      renderPinsInto(cardOverlay, ctx.contextKey);
    }
  }

  function renderPinList() {
    if (pins.length === 0) {
      const ctx = getActiveContext();
      pinListEl.innerHTML = `<p class="dev-empty-hint">現在【${ctx.contextLabel}】を編集中。気になる場所をクリックすると番号ピンが立ちます。</p>`;
      return;
    }

    pinListEl.innerHTML = "";
    pins.forEach((pin, idx) => {
      const row = document.createElement("div");
      row.className = "dev-pin-row";

      const badge = document.createElement("span");
      badge.className = "dev-pin-badge";
      badge.textContent = String(idx + 1);

      const meta = document.createElement("span");
      meta.className = "dev-pin-meta";
      meta.textContent = `${pin.partText} (${pin.coordText})`;
      meta.title = `${pin.contextLabel} / ${pin.partText} (${pin.coordText})`;

      const input = document.createElement("input");
      input.type = "text";
      input.className = "dev-pin-input";
      input.placeholder = "どう変えたいかメモ（空欄でもOK）";
      input.value = pin.note;
      input.addEventListener("input", (e) => {
        pin.note = e.target.value;
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "dev-pin-del";
      delBtn.textContent = "✕";
      delBtn.title = "このピンを削除";
      delBtn.addEventListener("click", () => {
        pins = pins.filter((p) => p.id !== pin.id);
        renderOverlays();
        renderPinList();
      });

      row.appendChild(badge);
      row.appendChild(meta);
      row.appendChild(input);
      row.appendChild(delBtn);
      pinListEl.appendChild(row);
    });
  }

  function buildPromptText() {
    const ctx = getActiveContext();
    if (pins.length === 0) {
      return `【修正指示：${api.gameTitle} / ${ctx.contextLabel}】\n`;
    }
    const lines = [`【修正指示：${api.gameTitle}】`];
    pins.forEach((pin, idx) => {
      const num = idx + 1;
      const memo = pin.note.trim() || "（ここに要望を書く）";
      lines.push(`${num}. [${pin.contextLabel}] ${pin.partText} (${pin.coordText}) → ${memo}`);
    });
    return lines.join("\n");
  }

  function toggleDevMode(forceState) {
    enabled = typeof forceState === "boolean" ? forceState : !enabled;
    document.body.classList.toggle("dev-mode-on", enabled);
    if (btnDevHeader) btnDevHeader.classList.toggle("active", enabled);
    floatBtn.classList.toggle("active", enabled);
    floatBtn.textContent = enabled ? "DEV ON" : "DEV";
    panel.classList.toggle("hidden", !enabled);
    feedbackEl.textContent = "";
    if (enabled) {
      requestAnimationFrame(() => {
        renderOverlays();
        renderPinList();
      });
    } else {
      panel.classList.remove("floating-dock");
      stageOverlay.classList.add("hidden");
      cardOverlay.classList.add("hidden");
    }
  }

  // 通常ステージ上のピン設置
  stageOverlay.addEventListener("click", (e) => {
    if (!enabled) return;
    const ctx = getActiveContext();
    if (ctx.mode !== "stage") return;

    const rect = stageOverlay.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

    const boxes = getStagePartBoxes(ctx.element);
    const hits = boxes
      .filter((b) => xPct >= b.left && xPct <= b.left + b.width && yPct >= b.top && yPct <= b.top + b.height)
      .sort((a, b) => a.area - b.area);

    const partText = hits.length > 0 ? `[${hits[0].id}]${hits[0].label}` : "背景/空きスペース";

    pins.push({
      id: nextPinSeq++,
      contextKey: ctx.contextKey,
      contextLabel: ctx.contextLabel,
      xPct,
      yPct,
      coordText: `${Math.round(xPct)}%, ${Math.round(yPct)}%`,
      partText,
      note: ""
    });

    feedbackEl.textContent = "";
    renderOverlays();
    renderPinList();
  });

  // モーダル／タイトル／クリア画面上のピン設置
  cardOverlay.addEventListener("click", (e) => {
    if (!enabled) return;
    const ctx = getActiveContext();
    if (ctx.mode !== "card") return;

    const rect = cardOverlay.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    const partText = detectCardTargetLabel(e.clientX, e.clientY, ctx.element);

    pins.push({
      id: nextPinSeq++,
      contextKey: ctx.contextKey,
      contextLabel: ctx.contextLabel,
      xPct,
      yPct,
      coordText: `${Math.round(xPct)}%, ${Math.round(yPct)}%`,
      partText,
      note: ""
    });

    feedbackEl.textContent = "";
    renderOverlays();
    renderPinList();
  });

  if (btnDevHeader) btnDevHeader.addEventListener("click", () => toggleDevMode());
  floatBtn.addEventListener("click", () => toggleDevMode());

  btnClearPins.addEventListener("click", () => {
    pins = [];
    feedbackEl.textContent = "ピンをすべて消去しました。";
    renderOverlays();
    renderPinList();
  });

  btnCopyNotes.addEventListener("click", async () => {
    const text = buildPromptText();
    try {
      await navigator.clipboard.writeText(text);
      feedbackEl.textContent = "コピーしました！そのままチャットに Ctrl+V で貼り付けられます。";
    } catch (_) {
      feedbackEl.textContent = text;
    }
  });

  // テスト用クイック操作
  document.getElementById("dev-q-light").addEventListener("click", () => api.toggleLight());
  document.getElementById("dev-q-w2").addEventListener("click", () => api.toggleWasher2());
  document.getElementById("dev-q-items").addEventListener("click", () => api.grantItemsToKey());
  const btnSoundQ = document.getElementById("dev-q-sound");
  if (btnSoundQ && api.openSoundTest) btnSoundQ.addEventListener("click", () => api.openSoundTest());
  document.getElementById("dev-q-clear").addEventListener("click", () => api.showClearScreen());

  // 画面・モーダル変化を自動監視してオーバーレイを追従
  const syncSoon = () => {
    if (!enabled) return;
    requestAnimationFrame(() => {
      renderOverlays();
      if (pins.length === 0) renderPinList();
    });
  };

  const observer = new MutationObserver(syncSoon);
  [titleScreen, clearScreen, modalBackdrop, modalBody].forEach((el) => {
    if (el) observer.observe(el, { attributes: true, attributeFilter: ["class"], childList: true });
  });

  window.addEventListener("game:rendered", syncSoon);
  window.addEventListener("resize", syncSoon);
  window.addEventListener("scroll", syncSoon, true);

  if (new URLSearchParams(window.location.search).get("dev") === "1") {
    toggleDevMode(true);
  }
})();
