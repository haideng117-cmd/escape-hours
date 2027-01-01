// ESCAPE HOURS — Shared Clear Telemetry & Post-Game Rating Widget
// Automatically records clear time, hint count, and first-vs-repeat clear to /api/plays,
// and injects an editorial 5-star + optional short comment box into #clear-screen.
// Aggregated numbers are never displayed to players (viewed only in Studio Dashboard).
(() => {
  "use strict";

  const UID_KEY = "eh_player_uid_v1";
  const CLEAR_CNT_PREFIX = "eh_clear_cnt_";

  function detectGameId() {
    const m = location.pathname.match(/\/(\d{4})(?:\/|$)/);
    return m ? m[1] : null;
  }

  const GAME_ID = detectGameId();
  if (!GAME_ID) return;

  function isSkippedDevSession() {
    const params = new URLSearchParams(location.search);
    if (params.get("telemetry_test") === "1") return false;
    if (params.get("dev") === "1") return true;
    const h = location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "::1";
  }

  function getOrCreatePlayerUid() {
    try {
      let uid = localStorage.getItem(UID_KEY);
      if (!uid || uid.length < 12) {
        uid = typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : "eh-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
        localStorage.setItem(UID_KEY, uid);
      }
      return uid;
    } catch {
      return "";
    }
  }

  function nextRunInfo(gameId) {
    const key = CLEAR_CNT_PREFIX + gameId;
    try {
      const prev = parseInt(localStorage.getItem(key) || "0", 10);
      const safePrev = Number.isFinite(prev) && prev >= 0 ? prev : 0;
      const runNumber = safePrev + 1;
      localStorage.setItem(key, String(runNumber));
      return { runNumber, isFirstClear: runNumber === 1 };
    } catch {
      return { runNumber: 1, isFirstClear: true };
    }
  }

  function parseTimeTextToSec(txt) {
    const clean = String(txt || "").trim();
    const parts = clean.split(":").map((p) => parseInt(p, 10));
    if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  function readClearStats(clearScreen) {
    const timeEl =
      clearScreen.querySelector("#clear-time") ||
      clearScreen.querySelector("#stat-time");
    const hintsEl =
      clearScreen.querySelector("#clear-hints") ||
      clearScreen.querySelector("#stat-hints");
    const elapsedSec = timeEl ? parseTimeTextToSec(timeEl.textContent) : 0;
    const hintsRaw = hintsEl ? parseInt(String(hintsEl.textContent || "0").trim(), 10) : 0;
    const hintsUsed = Number.isFinite(hintsRaw) && hintsRaw >= 0 ? hintsRaw : 0;
    return { elapsedSec, hintsUsed };
  }

  function detectClientDevice() {
    const w = window.innerWidth || 0;
    const ua = (navigator.userAgent || "").toLowerCase();
    if (/ipad|tablet/.test(ua) || (w >= 600 && w <= 1024 && "ontouchstart" in window)) {
      return "tablet";
    }
    if (/mobi|iphone|android/.test(ua) || w < 600) {
      return "mobile";
    }
    return "desktop";
  }

  function injectStyles() {
    if (document.getElementById("eh-telemetry-style")) return;
    const st = document.createElement("style");
    st.id = "eh-telemetry-style";
    st.textContent = `
      #clear-screen .clear-content {
        max-height: 100%;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      .eh-rate-box {
        width: 100%;
        max-width: 320px;
        margin: 8px auto 11px;
        padding: 8px 12px;
        background: rgba(12, 15, 20, 0.62);
        border: 1px solid rgba(255, 255, 255, 0.13);
        border-radius: 6px;
        text-align: center;
        box-sizing: border-box;
      }
      .eh-rate-top {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
      }
      .eh-rate-label {
        font-size: 11px;
        letter-spacing: 0.1em;
        color: rgba(230, 232, 236, 0.74);
      }
      .eh-rate-stars {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .eh-star-btn {
        appearance: none;
        -webkit-appearance: none;
        background: transparent;
        border: 0;
        padding: 2px 5px;
        margin: 0;
        font-size: 21px;
        line-height: 1;
        color: rgba(255, 255, 255, 0.22);
        cursor: pointer;
        touch-action: manipulation;
        transition: color 0.14s ease, transform 0.12s ease;
      }
      .eh-star-btn:hover,
      .eh-star-btn:focus-visible {
        transform: scale(1.1);
        outline: none;
      }
      .eh-star-btn.is-lit {
        color: #e4ba6e;
        text-shadow: 0 0 10px rgba(228, 186, 110, 0.32);
      }
      .eh-rate-form {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
      }
      .eh-rate-form.is-hidden,
      .eh-rate-thanks.is-hidden,
      .eh-rate-top.is-hidden {
        display: none;
      }
      .eh-rate-input {
        flex: 1 1 auto;
        min-width: 0;
        height: 34px;
        padding: 0 9px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(255, 255, 255, 0.07);
        color: #eef0f4;
        font-size: 16px;
        font-family: inherit;
        outline: none;
        box-sizing: border-box;
      }
      .eh-rate-input::placeholder {
        color: rgba(230, 232, 236, 0.44);
        font-size: 12px;
      }
      .eh-rate-input:focus {
        border-color: rgba(228, 186, 110, 0.65);
        background: rgba(255, 255, 255, 0.11);
      }
      .eh-rate-submit {
        flex: 0 0 auto;
        height: 34px;
        padding: 0 12px;
        border-radius: 4px;
        border: 1px solid rgba(228, 186, 110, 0.48);
        background: rgba(228, 186, 110, 0.18);
        color: #f3dfb8;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.06em;
        cursor: pointer;
        touch-action: manipulation;
        white-space: nowrap;
      }
      .eh-rate-submit:hover {
        background: rgba(228, 186, 110, 0.28);
      }
      .eh-rate-submit:disabled {
        opacity: 0.5;
        cursor: default;
      }
      .eh-rate-thanks {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 6px 8px;
        font-size: 12px;
        color: rgba(236, 238, 242, 0.86);
        padding: 2px 0;
      }
      .eh-rate-thanks-stars {
        color: #e4ba6e;
        letter-spacing: 0.05em;
        white-space: nowrap;
      }
      .eh-rate-edit {
        appearance: none;
        background: transparent;
        border: 0;
        padding: 2px 4px;
        color: rgba(230, 232, 236, 0.56);
        font-size: 11px;
        text-decoration: underline;
        cursor: pointer;
        touch-action: manipulation;
        white-space: nowrap;
        flex-shrink: 0;
      }
    `;
    document.head.appendChild(st);
  }

  // Per-clear session state
  let startRecordedForRun = false;
  let currentSession = {
    recordedForActive: false,
    playId: null,
    writeToken: null,
    inFlightPromise: null,
    pendingFeedback: null,
    rating: 0,
    comment: "",
    isSkippedDev: false,
  };

  async function sendStartRecord() {
    if (isSkippedDevSession()) return;
    const playerUid = getOrCreatePlayerUid();
    if (!playerUid) return;
    try {
      await fetch("/api/plays/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: GAME_ID,
          playerUid,
          deviceType: detectClientDevice(),
        }),
        keepalive: true,
      });
    } catch {
      // Fail silently
    }
  }

  async function sendPlayRecord(stats) {
    if (currentSession.isSkippedDev) return;
    const { runNumber, isFirstClear } = nextRunInfo(GAME_ID);
    const body = {
      gameId: GAME_ID,
      elapsedSec: stats.elapsedSec,
      hintsUsed: stats.hintsUsed,
      runNumber,
      isFirstClear,
      playerUid: getOrCreatePlayerUid(),
      deviceType: detectClientDevice(),
    };
    try {
      const resp = await fetch("/api/plays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true,
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data && data.ok && data.playId && data.writeToken) {
        currentSession.playId = data.playId;
        currentSession.writeToken = data.writeToken;
      }
    } catch {
      // Fail silently so offline/network hiccups never disrupt the clear screen
    }
  }

  async function flushFeedback(payload) {
    if (currentSession.isSkippedDev) return true;
    currentSession.pendingFeedback = payload;
    if (currentSession.inFlightPromise) {
      await currentSession.inFlightPromise;
    }
    const next = currentSession.pendingFeedback;
    if (!next || !currentSession.playId || !currentSession.writeToken) {
      return false;
    }
    currentSession.pendingFeedback = null;
    try {
      const resp = await fetch("/api/plays/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playId: currentSession.playId,
          writeToken: currentSession.writeToken,
          ...next,
        }),
        keepalive: true,
      });
      return resp.ok;
    } catch {
      return false;
    }
  }

  function tr(ja, en) {
    if (window.EH_I18N && typeof window.EH_I18N.t === "function") {
      return window.EH_I18N.t(ja, en);
    }
    return document.documentElement.lang === "en" ? en : ja;
  }

  function applyWidgetLanguage(box) {
    if (!box) return;
    const labelEl = box.querySelector(".eh-rate-label");
    if (labelEl) labelEl.textContent = tr("今回の謎はいかがでしたか？", "How did you enjoy this escape?");
    const groupEl = box.querySelector(".eh-rate-stars");
    if (groupEl) groupEl.setAttribute("aria-label", tr("5段階評価", "5-star rating"));
    box.querySelectorAll(".eh-star-btn").forEach((b) => {
      const n = b.dataset.star;
      b.setAttribute("aria-label", tr(`星${n}`, `${n} star${n === "1" ? "" : "s"}`));
    });
    const inputEl = box.querySelector("#eh-rate-input");
    if (inputEl) {
      const ph = tr("ひとこと感想（任意）", "Short comment (optional)");
      inputEl.setAttribute("placeholder", ph);
      inputEl.setAttribute("aria-label", ph);
    }
    const submitBtn = box.querySelector("#eh-rate-submit");
    if (submitBtn) submitBtn.textContent = tr("送信", "Send");
    const thanksMsgEl = box.querySelector("#eh-rate-thanks-msg");
    if (thanksMsgEl) {
      thanksMsgEl.textContent = currentSession.isSkippedDev
        ? tr("送信確認OK（DEV集計除外）", "Preview sent (excluded in DEV)")
        : tr("ご感想ありがとうございました", "Thank you for your feedback!");
    }
    const editBtn = box.querySelector("#eh-rate-edit");
    if (editBtn) editBtn.textContent = tr("変更", "Edit");
  }

  function buildWidget(clearScreen) {
    let box = clearScreen.querySelector("#eh-rate-box");
    if (box) return box;

    injectStyles();
    box = document.createElement("div");
    box.id = "eh-rate-box";
    box.className = "eh-rate-box";
    box.innerHTML = `
      <div class="eh-rate-top" id="eh-rate-top">
        <span class="eh-rate-label"></span>
        <div class="eh-rate-stars" role="radiogroup">
          <button type="button" class="eh-star-btn" data-star="1">★</button>
          <button type="button" class="eh-star-btn" data-star="2">★</button>
          <button type="button" class="eh-star-btn" data-star="3">★</button>
          <button type="button" class="eh-star-btn" data-star="4">★</button>
          <button type="button" class="eh-star-btn" data-star="5">★</button>
        </div>
      </div>
      <form class="eh-rate-form is-hidden" id="eh-rate-form">
        <input
          type="text"
          id="eh-rate-input"
          class="eh-rate-input"
          maxlength="160"
          enterkeyhint="send"
          autocomplete="off"
        />
        <button type="submit" id="eh-rate-submit" class="eh-rate-submit"></button>
      </form>
      <div class="eh-rate-thanks is-hidden" id="eh-rate-thanks" role="status" aria-live="polite">
        <span class="eh-rate-thanks-stars" id="eh-rate-thanks-stars"></span>
        <span id="eh-rate-thanks-msg"></span>
        <button type="button" class="eh-rate-edit" id="eh-rate-edit"></button>
      </div>
    `;
    applyWidgetLanguage(box);
    if (window.EH_I18N && typeof window.EH_I18N.onChange === "function") {
      window.EH_I18N.onChange(() => applyWidgetLanguage(box));
    }

    const actions = clearScreen.querySelector(".cover-actions");
    const content = clearScreen.querySelector(".clear-content") || clearScreen;
    if (actions && actions.parentNode) {
      actions.parentNode.insertBefore(box, actions);
    } else {
      content.appendChild(box);
    }

    const topEl = box.querySelector("#eh-rate-top");
    const formEl = box.querySelector("#eh-rate-form");
    const inputEl = box.querySelector("#eh-rate-input");
    const submitBtn = box.querySelector("#eh-rate-submit");
    const thanksEl = box.querySelector("#eh-rate-thanks");
    const thanksStarsEl = box.querySelector("#eh-rate-thanks-stars");
    const thanksMsgEl = box.querySelector("#eh-rate-thanks-msg");
    const editBtn = box.querySelector("#eh-rate-edit");
    const starBtns = Array.from(box.querySelectorAll(".eh-star-btn"));

    function paintStars(n) {
      starBtns.forEach((btn) => {
        const val = Number(btn.dataset.star);
        btn.classList.toggle("is-lit", val <= n);
        btn.setAttribute("aria-checked", String(val === n));
      });
    }

    starBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.star);
        currentSession.rating = val;
        paintStars(val);
        formEl.classList.remove("is-hidden");
        thanksEl.classList.add("is-hidden");
        // Save star rating immediately so it is captured even if comment is skipped
        flushFeedback({ rating: val });
      });
    });

    formEl.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (!currentSession.rating) return;
      const comment = inputEl.value.trim();
      currentSession.comment = comment;
      submitBtn.disabled = true;
      await flushFeedback({ rating: currentSession.rating, comment });
      submitBtn.disabled = false;

      const filled = "★".repeat(currentSession.rating) + "☆".repeat(5 - currentSession.rating);
      thanksStarsEl.textContent = filled;
      thanksMsgEl.textContent = currentSession.isSkippedDev
        ? tr("送信確認OK（DEV集計除外）", "Preview sent (excluded in DEV)")
        : tr("ご感想ありがとうございました", "Thank you for your feedback!");
      topEl.classList.add("is-hidden");
      formEl.classList.add("is-hidden");
      thanksEl.classList.remove("is-hidden");
    });

    editBtn.addEventListener("click", () => {
      thanksEl.classList.add("is-hidden");
      topEl.classList.remove("is-hidden");
      formEl.classList.remove("is-hidden");
      paintStars(currentSession.rating);
      inputEl.value = currentSession.comment || "";
      inputEl.focus();
    });

    box._resetUI = () => {
      paintStars(0);
      inputEl.value = "";
      submitBtn.disabled = false;
      topEl.classList.remove("is-hidden");
      formEl.classList.add("is-hidden");
      thanksEl.classList.add("is-hidden");
    };

    return box;
  }

  function onClearScreenActivated(clearScreen) {
    if (currentSession.recordedForActive) return;
    const box = buildWidget(clearScreen);
    currentSession = {
      recordedForActive: true,
      playId: null,
      writeToken: null,
      inFlightPromise: null,
      pendingFeedback: null,
      rating: 0,
      comment: "",
      isSkippedDev: isSkippedDevSession(),
    };
    if (box && typeof box._resetUI === "function") {
      box._resetUI();
    }
    // Defer 1 microtask/frame so textContent updates on #clear-time/#clear-hints are settled
    setTimeout(() => {
      const stats = readClearStats(clearScreen);
      currentSession.inFlightPromise = sendPlayRecord(stats);
    }, 30);
  }

  function init() {
    const clearScreen = document.getElementById("clear-screen");
    const titleScreen = document.getElementById("title-screen");
    if (!clearScreen) return;
    buildWidget(clearScreen);

    const check = () => {
      const isClearActive = clearScreen.classList.contains("active");
      const isTitleActive = titleScreen ? titleScreen.classList.contains("active") : false;

      if (!isTitleActive && !isClearActive) {
        if (!startRecordedForRun) {
          startRecordedForRun = true;
          sendStartRecord();
        }
      } else if (isTitleActive) {
        startRecordedForRun = false;
      }

      if (isClearActive && !currentSession.recordedForActive) {
        onClearScreenActivated(clearScreen);
      } else if (!isClearActive && currentSession.recordedForActive) {
        currentSession.recordedForActive = false;
      }
    };

    const obs = new MutationObserver(check);
    obs.observe(clearScreen, { attributes: true, attributeFilter: ["class"] });
    if (titleScreen) {
      obs.observe(titleScreen, { attributes: true, attributeFilter: ["class"] });
    }
    check();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
