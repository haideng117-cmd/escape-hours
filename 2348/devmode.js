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
      return {
        mode: "card",
        contextKey: "clear",
        contextLabel: "クリア画面",
        element: clearScreen.querySelector(".cover-frame")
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
      return {
        mode: "card",
        contextKey: "title",
        contextLabel: "タイトル画面",
        element: titleScreen.querySelector(".cover-frame")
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

  function getStagePartBoxes(container) {
    if (!container) return [];
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return [];
    const nodes = container.querySelectorAll("[data-dev-id]");
    const boxes = [];
    nodes.forEach((node) => {
      const r = node.getBoundingClientRect();
      if (!r.width || !r.height) return;
      boxes.push({
        id: node.dataset.devId,
        label: node.dataset.devLabel || node.dataset.devId,
        leftPct: ((r.left - rect.left) / rect.width) * 100,
        topPct: ((r.top - rect.top) / rect.height) * 100,
        widthPct: (r.width / rect.width) * 100,
        heightPct: (r.height / rect.height) * 100
      });
    });
    return boxes;
  }

  function detectCardTarget(element, clientX, clientY) {
    if (!element) return "画面内";
    const prev = cardOverlay.style.pointerEvents;
    cardOverlay.style.pointerEvents = "none";
    const hit = document.elementFromPoint(clientX, clientY);
    cardOverlay.style.pointerEvents = prev;
    if (!hit || !element.contains(hit)) return "画面内";
    const labeled = hit.closest("[data-dev-label], button, h1, h2, p, img, svg");
    if (!labeled || !element.contains(labeled)) return "画面内";
    if (labeled.dataset && labeled.dataset.devLabel) return labeled.dataset.devLabel;
    const txt = (labeled.textContent || "").replace(/\s+/g, " ").trim();
    if (labeled.tagName === "BUTTON") return txt ? `ボタン「${txt.slice(0, 14)}」` : "ボタン";
    if (labeled.tagName === "IMG") return labeled.alt || "画像";
    if (labeled.tagName === "SVG") return "SVG";
    if (txt) return `「${txt.slice(0, 14)}」付近`;
    return "画面内";
  }

  function renderOverlay() {
    if (!enabled) {
      stageOverlay.classList.add("hidden");
      cardOverlay.classList.add("hidden");
      panel.classList.remove("floating");
      return;
    }

    const ctx = getActiveContext();
    if (ctx.mode === "stage") {
      cardOverlay.classList.add("hidden");
      panel.classList.remove("floating");
      stageOverlay.classList.remove("hidden");
      stageOverlay.innerHTML = "";

      const boxes = getStagePartBoxes(ctx.element);
      boxes.forEach((b) => {
        const boxEl = document.createElement("div");
        boxEl.className = "dev-part-box";
        boxEl.style.left = `${b.leftPct}%`;
        boxEl.style.top = `${b.topPct}%`;
        boxEl.style.width = `${b.widthPct}%`;
        boxEl.style.height = `${b.heightPct}%`;
        boxEl.innerHTML = `<span class="dev-part-tag">[${b.id}] ${b.label}</span>`;
        stageOverlay.appendChild(boxEl);
      });

      pins
        .filter((p) => p.contextKey === ctx.contextKey)
        .forEach((p) => {
          const pinEl = document.createElement("div");
          pinEl.className = "dev-pin";
          pinEl.style.left = `${p.xPct}%`;
          pinEl.style.top = `${p.yPct}%`;
          pinEl.textContent = String(p.id);
          stageOverlay.appendChild(pinEl);
        });
    } else {
      stageOverlay.classList.add("hidden");
      panel.classList.add("floating");

      if (!ctx.element) {
        cardOverlay.classList.add("hidden");
        return;
      }
      const rect = ctx.element.getBoundingClientRect();
      cardOverlay.classList.remove("hidden");
      cardOverlay.style.left = `${rect.left}px`;
      cardOverlay.style.top = `${rect.top}px`;
      cardOverlay.style.width = `${rect.width}px`;
      cardOverlay.style.height = `${rect.height}px`;
      cardOverlay.innerHTML = `<div class="dev-card-banner">DEV PIN: ${ctx.contextLabel}（クリックでピン設置）</div>`;

      pins
        .filter((p) => p.contextKey === ctx.contextKey)
        .forEach((p) => {
          const pinEl = document.createElement("div");
          pinEl.className = "dev-pin";
          pinEl.style.left = `${p.xPct}%`;
          pinEl.style.top = `${p.yPct}%`;
          pinEl.textContent = String(p.id);
          cardOverlay.appendChild(pinEl);
        });
    }
  }

  function renderPinList() {
    if (pins.length === 0) {
      pinListEl.innerHTML =
        '<p class="dev-empty-hint">画面の気になる場所をクリックすると番号ピンと座標が記録されます。</p>';
      return;
    }

    pinListEl.innerHTML = pins
      .map(
        (p) => `
      <div class="dev-pin-row" data-pin-id="${p.id}">
        <span class="dev-pin-num">${p.id}</span>
        <div class="dev-pin-meta">
          <div class="dev-pin-where">[${p.contextLabel}] ${p.partText} (${p.coordText})</div>
          <input class="dev-pin-input" type="text" placeholder="ここをどう直したいか入力…" value="${p.note.replace(/"/g, "&quot;")}" data-pin-input="${p.id}" />
        </div>
        <button class="dev-pin-del" type="button" title="削除" data-pin-del="${p.id}">✕</button>
      </div>
    `
      )
      .join("");

    pinListEl.querySelectorAll("[data-pin-input]").forEach((input) => {
      input.addEventListener("input", () => {
        const id = Number(input.dataset.pinInput);
        const found = pins.find((p) => p.id === id);
        if (found) found.note = input.value;
      });
    });

    pinListEl.querySelectorAll("[data-pin-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.pinDel);
        pins = pins.filter((p) => p.id !== id);
        renderOverlay();
        renderPinList();
      });
    });
  }

  function addPinAndFocus(pinData) {
    pins.push(pinData);
    renderOverlay();
    renderPinList();
    const input = pinListEl.querySelector(`[data-pin-input="${pinData.id}"]`);
    if (input) input.focus();
  }

  stageOverlay.addEventListener("click", (e) => {
    if (!enabled) return;
    const rect = stageOverlay.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const ctx = getActiveContext();
    const boxes = getStagePartBoxes(ctx.element);
    const hit = boxes.find(
      (b) => xPct >= b.leftPct && xPct <= b.leftPct + b.widthPct && yPct >= b.topPct && yPct <= b.topPct + b.heightPct
    );
    addPinAndFocus({
      id: nextPinSeq++,
      contextKey: ctx.contextKey,
      contextLabel: ctx.contextLabel,
      xPct,
      yPct,
      coordText: `${Math.round(xPct)}%, ${Math.round(yPct)}%`,
      partText: hit ? `[${hit.id}]${hit.label}` : "背景",
      note: ""
    });
  });

  cardOverlay.addEventListener("click", (e) => {
    if (!enabled) return;
    const rect = cardOverlay.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const ctx = getActiveContext();
    const partText = detectCardTarget(ctx.element, e.clientX, e.clientY);
    addPinAndFocus({
      id: nextPinSeq++,
      contextKey: ctx.contextKey,
      contextLabel: ctx.contextLabel,
      xPct,
      yPct,
      coordText: `${Math.round(xPct)}%, ${Math.round(yPct)}%`,
      partText,
      note: ""
    });
  });

  function setEnabled(next) {
    enabled = next;
    if (btnDevHeader) btnDevHeader.classList.toggle("active", enabled);
    floatBtn.classList.toggle("active", enabled);
    floatBtn.textContent = enabled ? "DEV ON" : "DEV";
    panel.classList.toggle("hidden", !enabled);
    feedbackEl.textContent = "";
    renderOverlay();
  }

  if (btnDevHeader) btnDevHeader.addEventListener("click", () => setEnabled(!enabled));
  floatBtn.addEventListener("click", () => setEnabled(!enabled));

  btnClearPins.addEventListener("click", () => {
    pins = [];
    nextPinSeq = 1;
    feedbackEl.textContent = "";
    renderOverlay();
    renderPinList();
  });

  btnCopyNotes.addEventListener("click", async () => {
    if (pins.length === 0) {
      feedbackEl.textContent = "先に画面をクリックしてピンを1つ以上置いてください。";
      return;
    }
    const lines = [`【修正指示：${api.gameTitle}】`];
    pins.forEach((p, idx) => {
      const note = p.note.trim() || "（内容未入力）";
      lines.push(`${idx + 1}. [${p.contextLabel}] ${p.partText} (${p.coordText}) → ${note}`);
    });
    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      feedbackEl.textContent = "修正指示プロンプトをコピーしました！そのままチャットに貼れます。";
    } catch (_) {
      feedbackEl.textContent = text;
    }
  });

  // クイックテストボタン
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

  const scheduleSync = () => {
    if (enabled) requestAnimationFrame(renderOverlay);
  };
  const mo = new MutationObserver(scheduleSync);
  [titleScreen, clearScreen, modalBackdrop, document.getElementById("stage-frame")].forEach((el) => {
    if (el) mo.observe(el, { attributes: true, subtree: true, attributeFilter: ["class", "style"] });
  });
  window.addEventListener("resize", scheduleSync);
  window.addEventListener("scroll", scheduleSync, true);
  window.addEventListener("keydown", (e) => {
    if (e.key === "d" && (e.ctrlKey || e.metaKey) && e.shiftKey) {
      e.preventDefault();
      setEnabled(!enabled);
    }
  });
})();
