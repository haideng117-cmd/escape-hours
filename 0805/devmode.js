// 再利用可能な開発モード — AM 8:05 の放送室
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

  function renderOverlay() {
    if (!enabled) {
      stageOverlay.classList.add("hidden");
      cardOverlay.classList.add("hidden");
      panel.classList.remove("floating");
      return;
    }
    const ctx = getActiveContext();
    stageOverlay.innerHTML = "";
    cardOverlay.innerHTML = "";

    if (ctx.mode === "stage" && ctx.element) {
      stageOverlay.classList.remove("hidden");
      cardOverlay.classList.add("hidden");
      panel.classList.remove("floating");
      const rect = ctx.element.getBoundingClientRect();
      ctx.element.querySelectorAll("[data-dev-id]").forEach((node) => {
        const r = node.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const box = document.createElement("div");
        box.className = "dev-box";
        box.style.left = `${((r.left - rect.left) / rect.width) * 100}%`;
        box.style.top = `${((r.top - rect.top) / rect.height) * 100}%`;
        box.style.width = `${(r.width / rect.width) * 100}%`;
        box.style.height = `${(r.height / rect.height) * 100}%`;
        const lbl = document.createElement("span");
        lbl.className = "dev-box-label";
        lbl.textContent = `[${node.dataset.devId}] ${node.dataset.devLabel || ""}`;
        box.appendChild(lbl);
        stageOverlay.appendChild(box);
      });
      pins.filter((p) => p.contextKey === ctx.contextKey).forEach((p) => {
        const el = document.createElement("div");
        el.className = "dev-pin";
        el.style.left = `${p.pctX}%`;
        el.style.top = `${p.pctY}%`;
        el.textContent = String(p.num);
        stageOverlay.appendChild(el);
      });
    } else if (ctx.element) {
      stageOverlay.classList.add("hidden");
      cardOverlay.classList.remove("hidden");
      panel.classList.add("floating");
      const rect = ctx.element.getBoundingClientRect();
      cardOverlay.style.left = `${rect.left}px`;
      cardOverlay.style.top = `${rect.top}px`;
      cardOverlay.style.width = `${rect.width}px`;
      cardOverlay.style.height = `${rect.height}px`;
      pins.filter((p) => p.contextKey === ctx.contextKey).forEach((p) => {
        const el = document.createElement("div");
        el.className = "dev-pin";
        el.style.left = `${p.pctX}%`;
        el.style.top = `${p.pctY}%`;
        el.textContent = String(p.num);
        cardOverlay.appendChild(el);
      });
    }
  }

  function renderPinList() {
    pinListEl.innerHTML = "";
    if (!pins.length) {
      pinListEl.innerHTML = '<p class="dev-empty">画面の気になる場所をクリックしてコメントを残せます。</p>';
      return;
    }
    pins.forEach((p) => {
      const row = document.createElement("div");
      row.className = "dev-pin-row";
      row.innerHTML = `<span>#${p.num} [${p.contextLabel}] (${p.pctX}%, ${p.pctY}%)</span>`;
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = "修正内容...";
      input.value = p.note;
      input.addEventListener("input", () => { p.note = input.value; });
      const del = document.createElement("button");
      del.className = "dev-mini-btn";
      del.type = "button";
      del.textContent = "×";
      del.addEventListener("click", () => {
        pins = pins.filter((x) => x.num !== p.num);
        renderOverlay();
        renderPinList();
      });
      row.appendChild(input);
      row.appendChild(del);
      pinListEl.appendChild(row);
    });
  }

  function addPin(ev, overlayEl) {
    const ctx = getActiveContext();
    const rect = overlayEl.getBoundingClientRect();
    const pctX = Math.round(((ev.clientX - rect.left) / rect.width) * 100);
    const pctY = Math.round(((ev.clientY - rect.top) / rect.height) * 100);
    pins.push({ num: nextPinSeq++, contextKey: ctx.contextKey, contextLabel: ctx.contextLabel, pctX, pctY, note: "" });
    renderOverlay();
    renderPinList();
  }

  stageOverlay.addEventListener("click", (e) => addPin(e, stageOverlay));
  cardOverlay.addEventListener("click", (e) => addPin(e, cardOverlay));

  function toggle() {
    enabled = !enabled;
    floatBtn.classList.toggle("active", enabled);
    if (btnDevHeader) btnDevHeader.classList.toggle("active", enabled);
    panel.classList.toggle("hidden", !enabled);
    renderOverlay();
  }

  floatBtn.addEventListener("click", toggle);
  if (btnDevHeader) btnDevHeader.addEventListener("click", toggle);
  btnClearPins.addEventListener("click", () => { pins = []; nextPinSeq = 1; renderOverlay(); renderPinList(); });
  btnCopyNotes.addEventListener("click", () => {
    const lines = ["【修正指示：AM 8:05 の放送室】"];
    pins.forEach((p, i) => lines.push(`${i + 1}. [${p.contextLabel}] (${p.pctX}%, ${p.pctY}%) → ${p.note || "（コメント未入力）"}`));
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      feedbackEl.textContent = "修正指示をコピーしました";
      setTimeout(() => { feedbackEl.textContent = ""; }, 2000);
    }).catch(() => {});
  });

  if (api.buildQuickActions) api.buildQuickActions(document.getElementById("dev-quick-actions"));
  if (api.buildSoundTests) api.buildSoundTests(document.getElementById("dev-sound-tests"));
  api.onContextChange = () => { if (enabled) renderOverlay(); };
})();
