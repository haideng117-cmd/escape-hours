// PM 7:40 の寝台個室 — STELLA EXPRESS
// 開発モード（localhost / 127.0.0.1 かつ ?dev=1 のときのみ有効・本番URLでは完全非表示）
(() => {
  "use strict";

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
    if (panel) panel.classList.add("hidden");
    return;
  }

  if (btnDevHeader) btnDevHeader.classList.remove("hidden");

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
      contextKey: info.contextKey,
      contextLabel: info.name,
      element: info.element
    };
  }

  function renderOverlay() {
    if (!enabled) {
      stageOverlay.classList.add("hidden");
      cardOverlay.classList.add("hidden");
      return;
    }
    const ctx = getActiveContext();
    stageOverlay.innerHTML = "";
    cardOverlay.innerHTML = "";

    if (ctx.mode === "stage" && ctx.element) {
      stageOverlay.classList.remove("hidden");
      cardOverlay.classList.add("hidden");
      const rect = ctx.element.getBoundingClientRect();
      if (rect.width && rect.height) {
        ctx.element.querySelectorAll("[data-dev-id]").forEach((node) => {
          if (node.classList.contains("hidden")) return;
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
      }
      pins
        .filter((p) => p.contextKey === ctx.contextKey)
        .forEach((p) => {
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
      const rect = ctx.element.getBoundingClientRect();
      cardOverlay.style.left = `${rect.left}px`;
      cardOverlay.style.top = `${rect.top}px`;
      cardOverlay.style.width = `${rect.width}px`;
      cardOverlay.style.height = `${rect.height}px`;
      pins
        .filter((p) => p.contextKey === ctx.contextKey)
        .forEach((p) => {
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
      const empty = document.createElement("p");
      empty.className = "dev-empty";
      empty.textContent = "気になる箇所をタップすると座標付きコメントを記録できます。";
      pinListEl.appendChild(empty);
      return;
    }
    pins.forEach((p) => {
      const row = document.createElement("div");
      row.className = "dev-pin-row";

      const head = document.createElement("span");
      head.className = "dev-pin-meta";
      head.textContent = `#${p.num} [${p.contextLabel}] (${p.pctX}%, ${p.pctY}%)`;

      const input = document.createElement("input");
      input.type = "text";
      input.className = "dev-pin-input";
      input.placeholder = "修正内容を入力";
      input.value = p.note;
      input.addEventListener("input", () => {
        p.note = input.value;
      });

      const del = document.createElement("button");
      del.type = "button";
      del.className = "dev-mini-btn";
      del.setAttribute("aria-label", `ピン${p.num}を削除`);
      del.textContent = "✕";
      del.addEventListener("click", () => {
        pins = pins.filter((x) => x.num !== p.num);
        renderOverlay();
        renderPinList();
      });

      row.appendChild(head);
      row.appendChild(input);
      row.appendChild(del);
      pinListEl.appendChild(row);
    });
  }

  function addPinFromEvent(ev, targetEl) {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ctx = getActiveContext();
    const pctX = Math.round(((ev.clientX - rect.left) / rect.width) * 1000) / 10;
    const pctY = Math.round(((ev.clientY - rect.top) / rect.height) * 1000) / 10;
    pins.push({
      num: nextPinSeq++,
      contextKey: ctx.contextKey,
      contextLabel: ctx.contextLabel,
      pctX,
      pctY,
      note: ""
    });
    renderOverlay();
    renderPinList();
  }

  stageOverlay.addEventListener("click", (ev) => {
    const ctx = getActiveContext();
    addPinFromEvent(ev, ctx.element);
  });

  cardOverlay.addEventListener("click", (ev) => {
    const ctx = getActiveContext();
    addPinFromEvent(ev, ctx.element);
  });

  function toggleDev() {
    enabled = !enabled;
    panel.classList.toggle("hidden", !enabled);
    if (btnDevHeader) btnDevHeader.classList.toggle("active", enabled);
    renderOverlay();
    renderPinList();
  }

  if (btnDevHeader) btnDevHeader.addEventListener("click", toggleDev);

  btnClearPins.addEventListener("click", () => {
    pins = [];
    nextPinSeq = 1;
    renderOverlay();
    renderPinList();
  });

  btnCopyNotes.addEventListener("click", async () => {
    const lines = pins.map(
      (p) => `#${p.num} [${p.contextLabel}] (${p.pctX}%, ${p.pctY}%): ${p.note || "(コメントなし)"}`
    );
    const text = lines.join("\n") || "(ピンなし)";
    try {
      await navigator.clipboard.writeText(text);
      feedbackEl.textContent = "クリップボードにコピーしました";
      setTimeout(() => {
        feedbackEl.textContent = "";
      }, 2000);
    } catch (_) {
      feedbackEl.textContent = text;
    }
  });

  const quickWrap = document.getElementById("dev-quick-actions");
  if (quickWrap && Array.isArray(api.quickActions)) {
    api.quickActions.forEach((act) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dev-mini-btn";
      b.textContent = act.label;
      b.addEventListener("click", () => {
        act.run();
        renderOverlay();
      });
      quickWrap.appendChild(b);
    });
  }

  const seWrap = document.getElementById("dev-se-actions");
  if (seWrap && typeof Sound !== "undefined") {
    if (typeof Sound.previewBgm === "function") {
      const bgmBtn = document.createElement("button");
      bgmBtn.type = "button";
      bgmBtn.className = "dev-mini-btn";
      bgmBtn.textContent = "♪BGM+環境音";
      bgmBtn.addEventListener("click", () => Sound.previewBgm());
      seWrap.appendChild(bgmBtn);
    }
    if (typeof Sound.listSeKeys === "function") {
      Sound.listSeKeys().forEach((k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-mini-btn";
        b.textContent = `♪${k}`;
        b.addEventListener("click", () => Sound.playByKey(k));
        seWrap.appendChild(b);
      });
    }
  }

  window.addEventListener("resize", renderOverlay);
  api.onContextChange = renderOverlay;
})();
