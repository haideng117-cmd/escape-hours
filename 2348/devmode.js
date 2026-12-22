// 再利用可能な開発モード（通常画面・拡大画面・モーダル・タイトル・クリア全画面対応）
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

  const floatBtn = document.createElement("button");
  floatBtn.id = "btn-dev-float";
  floatBtn.type = "button";
  floatBtn.className = "dev-float-btn";
  floatBtn.textContent = "DEV";
  floatBtn.title = "開発モードON/OFF（モーダルやタイトル画面上でも使えます）";
  document.body.appendChild(floatBtn);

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
  let pins = [];
  let nextPinSeq = 1;

  function getActiveContext() {
    if (clearScreen && clearScreen.classList.contains("active")) {
      return { mode: "card", contextKey: "clear", contextLabel: "クリア画面", element: clearScreen.querySelector(".cover-frame") };
    }
    if (modalBackdrop && !modalBackdrop.classList.contains("hidden")) {
      const title = (modalTitle && modalTitle.textContent.trim()) || "モーダル";
      return { mode: "card", contextKey: `modal:${title}`, contextLabel: `モーダル:${title}`, element: modalBody };
    }
    if (titleScreen && titleScreen.classList.contains("active")) {
      return { mode: "card", contextKey: "title", contextLabel: "タイトル画面", element: titleScreen.querySelector(".cover-frame") };
    }
    const info = api.getRoomInfo();
    return { mode: "stage", contextKey: `room:${info.index}`, contextLabel: info.name, element: document.getElementById(info.sceneId) };
  }

  function getStagePartBoxes(root) {
    if (!root) return [];
    const frameRect = stageOverlay.getBoundingClientRect();
    if (!frameRect.width || !frameRect.height) return [];
    const boxes = [];
    root.querySelectorAll("[data-dev-id]").forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const left = ((rect.left - frameRect.left) / frameRect.width) * 100;
      const top = ((rect.top - frameRect.top) / frameRect.height) * 100;
      const width = (rect.width / frameRect.width) * 100;
      const height = (rect.height / frameRect.height) * 100;
      boxes.push({ id: node.dataset.devId, label: node.dataset.devLabel || node.dataset.devId, left, top, width, height, area: width * height });
    });
    return boxes;
  }

  function detectCardTargetLabel(clientX, clientY, rootEl) {
    cardOverlay.style.pointerEvents = "none";
    const under = document.elementFromPoint(clientX, clientY);
    cardOverlay.style.pointerEvents = "auto";
    if (!under || (rootEl && !rootEl.contains(under))) return "画面内";
    const labeled = under.closest("[data-dev-label], [aria-label], button, img");
    if (labeled) {
      if (labeled.dataset && labeled.dataset.devLabel) return labeled.dataset.devLabel;
      if (labeled.getAttribute("aria-label")) return labeled.getAttribute("aria-label");
      if (labeled.tagName === "BUTTON") {
        const txt = labeled.textContent.replace(/\s+/g, " ").trim().slice(0, 14);
        if (txt) return `ボタン「${txt}」`;
      }
      if (labeled.tagName === "IMG") return labeled.alt || "画像";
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
    panel.classList.toggle("floating-dock", ctx.mode === "card");
    if (ctx.mode === "stage") {
      cardOverlay.classList.add("hidden");
      stageOverlay.classList.remove("hidden");
      stageOverlay.innerHTML = "";
      getStagePartBoxes(ctx.element).forEach((box) => {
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
      if (!ctx.element) { cardOverlay.classList.add("hidden"); return; }
      const rect = ctx.element.getBoundingClientRect();
      if (!rect.width || !rect.height) { cardOverlay.classList.add("hidden"); return; }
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
      const input = document.createElement("input");
      input.type = "text";
      input.className = "dev-pin-input";
      input.placeholder = "どう変えたいかメモ";
      input.value = pin.note;
      input.addEventListener("input", (e) => { pin.note = e.target.value; });
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "dev-pin-del";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => {
        pins = pins.filter((p) => p.id !== pin.id);
        renderOverlays();
        renderPinList();
      });
      row.append(badge, meta, input, delBtn);
      pinListEl.appendChild(row);
    });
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
      requestAnimationFrame(() => { renderOverlays(); renderPinList(); });
    } else {
      panel.classList.remove("floating-dock");
      stageOverlay.classList.add("hidden");
      cardOverlay.classList.add("hidden");
    }
  }

  stageOverlay.addEventListener("click", (e) => {
    if (!enabled) return;
    const ctx = getActiveContext();
    if (ctx.mode !== "stage") return;
    const rect = stageOverlay.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    const hits = getStagePartBoxes(ctx.element)
      .filter((b) => xPct >= b.left && xPct <= b.left + b.width && yPct >= b.top && yPct <= b.top + b.height)
      .sort((a, b) => a.area - b.area);
    pins.push({
      id: nextPinSeq++, contextKey: ctx.contextKey, contextLabel: ctx.contextLabel,
      xPct, yPct, coordText: `${Math.round(xPct)}%, ${Math.round(yPct)}%`,
      partText: hits.length > 0 ? `[${hits[0].id}]${hits[0].label}` : "背景", note: ""
    });
    feedbackEl.textContent = "";
    renderOverlays();
    renderPinList();
  });

  cardOverlay.addEventListener("click", (e) => {
    if (!enabled) return;
    const ctx = getActiveContext();
    if (ctx.mode !== "card") return;
    const rect = cardOverlay.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    pins.push({
      id: nextPinSeq++, contextKey: ctx.contextKey, contextLabel: ctx.contextLabel,
      xPct, yPct, coordText: `${Math.round(xPct)}%, ${Math.round(yPct)}%`,
      partText: detectCardTargetLabel(e.clientX, e.clientY, ctx.element), note: ""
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
    const ctx = getActiveContext();
    const lines = pins.length
      ? [`【修正指示：${api.gameTitle}】`, ...pins.map((p, i) => `${i + 1}. [${p.contextLabel}] ${p.partText} (${p.coordText}) → ${p.note.trim() || "（内容未入力）"}`)]
      : [`【修正指示：${api.gameTitle} / ${ctx.contextLabel}】`];
    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      feedbackEl.textContent = "修正指示プロンプトをコピーしました。";
    } catch (_) {
      feedbackEl.textContent = text;
    }
  });

  const qSafe = document.getElementById("dev-q-safelight");
  const qItems = document.getElementById("dev-q-items");
  const qPhoto = document.getElementById("dev-q-photo");
  const qSound = document.getElementById("dev-q-sound");
  const qClear = document.getElementById("dev-q-clear");
  if (qSafe) qSafe.addEventListener("click", () => api.toggleSafelight());
  if (qItems) qItems.addEventListener("click", () => api.grantMaterials());
  if (qPhoto) qPhoto.addEventListener("click", () => api.grantDevelopedPhoto());
  if (qSound) qSound.addEventListener("click", () => api.openSoundTest());
  if (qClear) qClear.addEventListener("click", () => api.showClearScreen());

  const syncSoon = () => {
    if (!enabled) return;
    requestAnimationFrame(() => { renderOverlays(); if (pins.length === 0) renderPinList(); });
  };
  const mo = new MutationObserver(syncSoon);
  [titleScreen, clearScreen, modalBackdrop, modalBody].forEach((el) => {
    if (el) mo.observe(el, { attributes: true, attributeFilter: ["class"], childList: true });
  });
  window.addEventListener("game:rendered", syncSoon);
  window.addEventListener("resize", syncSoon);
  window.addEventListener("scroll", syncSoon, true);

  if (new URLSearchParams(window.location.search).get("dev") === "1") {
    toggleDevMode(true);
  }
})();
