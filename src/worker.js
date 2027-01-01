/**
 * ESCAPE HOURS — Play Telemetry & Private Studio Dashboard Worker
 *
 * 1. Public Write-Only Game Telemetry:
 *    - `POST /api/plays`
 *    - `POST /api/plays/feedback`
 *    (Zero public read endpoints; player UI never sees aggregates or comments.)
 *
 * 2. Private Owner-Only Studio Dashboard (`/dashboard*` & `/api/studio/*`):
 *    - Protected behind `run_worker_first` + `STUDIO_PASSCODE` Worker secret.
 *    - Constant-time passcode check (`SHA-256` + `crypto.subtle.timingSafeEqual`).
 *    - HMAC-SHA256 signed `HttpOnly` session cookie (90-day persistence for iPhone/iPad PWA).
 *    - Live Cloudflare D1 telemetry aggregation (`GET /api/studio/telemetry`) & test cleanup.
 */

const MAX_BODY_BYTES = 4096;
const MAX_STUDIO_BODY_BYTES = 131072;
const MAX_COMMENT_CHARS = 200;
const OUTLIER_MIN_SEC = 8;
const OUTLIER_MAX_SEC = 3600;
const GAME_ID_RE = /^\d{4}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STUDIO_COOKIE_NAME = "eh_studio_session";
const STUDIO_SESSION_TTL_SEC = 90 * 86400; // 90 days

const TIME_BUCKETS = [
  ["lt3", "3分未満", 0, 180],
  ["m3_5", "3〜5分 (目標)", 180, 300],
  ["m5_8", "5〜8分", 300, 480],
  ["m8_15", "8〜15分", 480, 900],
  ["gt15", "15分以上", 900, 1e9],
];

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      ...extraHeaders,
    },
  });
}

function bytesToHex(arr) {
  let hex = "";
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, "0");
  }
  return hex;
}

async function sha256Bytes(input) {
  const bytes = new TextEncoder().encode(input);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

async function sha256Hex(input) {
  return bytesToHex(await sha256Bytes(input));
}

async function timingSafeStringEqual(provided, expected) {
  const [a, b] = await Promise.all([
    sha256Bytes(String(provided)),
    sha256Bytes(String(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

async function signStudioPayload(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(`eh-studio-hmac:v1:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return bytesToHex(new Uint8Array(sig));
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = v;
  }
  return out;
}

function getConfiguredPasscode(env) {
  const raw = typeof env.STUDIO_PASSCODE === "string" ? env.STUDIO_PASSCODE.trim() : "";
  return raw.length >= 6 ? raw : "";
}

async function isStudioAuthenticated(request, env) {
  const passcode = getConfiguredPasscode(env);
  if (!passcode) return false;

  const cookies = parseCookies(request.headers.get("cookie"));
  const rawToken = cookies[STUDIO_COOKIE_NAME] || "";
  const dotIdx = rawToken.indexOf(".");
  if (dotIdx <= 0) return false;

  const expStr = rawToken.slice(0, dotIdx);
  const sigHex = rawToken.slice(dotIdx + 1);
  if (!/^\d{10,12}$/.test(expStr) || !/^[0-9a-f]{64}$/.test(sigHex)) {
    return false;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = Number(expStr);
  if (!Number.isFinite(expSec) || expSec <= nowSec) {
    return false;
  }

  const expectedSig = await signStudioPayload(passcode, `sess:${expStr}`);
  return timingSafeStringEqual(sigHex, expectedSig);
}

function buildStudioCookie(token, maxAgeSec, isHttps) {
  const parts = [
    `${STUDIO_COOKIE_NAME}=${token}`,
    "Path=/",
    `Max-Age=${maxAgeSec}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

async function readBoundedJson(request, maxBytes = MAX_BODY_BYTES) {
  const contentLen = Number(request.headers.get("content-length") || "0");
  if (contentLen > maxBytes) {
    throw new Error("Payload too large");
  }
  if (!request.body) {
    return {};
  }
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("Payload too large");
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const ch of chunks) {
    merged.set(ch, offset);
    offset += ch.byteLength;
  }
  const text = new TextDecoder().decode(merged);
  return text ? JSON.parse(text) : {};
}

function sanitizeComment(raw) {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim()
    .slice(0, MAX_COMMENT_CHARS);
  return cleaned.length > 0 ? cleaned : null;
}

function detectDeviceType(request, clientHint) {
  if (clientHint === "mobile" || clientHint === "tablet" || clientHint === "desktop") {
    return clientHint;
  }
  const ua = (request.headers.get("user-agent") || "").toLowerCase();
  if (/ipad|tablet/.test(ua)) return "tablet";
  if (/mobi|iphone|android/.test(ua)) return "mobile";
  return ua ? "desktop" : "unknown";
}

function isSameSiteOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const reqUrl = new URL(request.url);
    const origUrl = new URL(origin);
    return origUrl.host === reqUrl.host;
  } catch {
    return false;
  }
}

// ============================================================================
// PUBLIC WRITE-ONLY PLAYER TELEMETRY
// ============================================================================
async function handleRecordPlay(request, env) {
  let payload;
  try {
    payload = await readBoundedJson(request);
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const gameId = typeof payload.gameId === "string" ? payload.gameId.trim() : "";
  if (!GAME_ID_RE.test(gameId)) {
    return jsonResponse({ ok: false, error: "Invalid gameId" }, 400);
  }

  const elapsedRaw = Number(payload.elapsedSec);
  const hintsRaw = Number(payload.hintsUsed);
  if (!Number.isFinite(elapsedRaw) || elapsedRaw < 0 || elapsedRaw > 86400) {
    return jsonResponse({ ok: false, error: "Invalid elapsedSec" }, 400);
  }
  if (!Number.isFinite(hintsRaw) || hintsRaw < 0 || hintsRaw > 999) {
    return jsonResponse({ ok: false, error: "Invalid hintsUsed" }, 400);
  }

  const elapsedSec = Math.round(elapsedRaw);
  const hintsUsed = Math.round(hintsRaw);
  const clientRun =
    Number.isInteger(Number(payload.runNumber)) && Number(payload.runNumber) >= 1
      ? Math.min(999, Math.round(Number(payload.runNumber)))
      : 1;

  const rawUid =
    typeof payload.playerUid === "string" &&
    payload.playerUid.length >= 8 &&
    payload.playerUid.length <= 80
      ? payload.playerUid.trim()
      : "";
  const playerHash = rawUid ? (await sha256Hex(`eh-player:v1:${rawUid}`)).slice(0, 32) : null;

  let isFirstClear = payload.isFirstClear === false || clientRun > 1 ? 0 : 1;
  let runNumber = clientRun;

  if (playerHash) {
    const prev = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM plays WHERE game_id = ?1 AND player_hash = ?2"
    )
      .bind(gameId, playerHash)
      .first();
    const prevCount = Number(prev?.cnt || 0);
    if (prevCount > 0) {
      isFirstClear = 0;
      runNumber = Math.max(runNumber, prevCount + 1);
    }
  }

  const isOutlier = elapsedSec < OUTLIER_MIN_SEC || elapsedSec > OUTLIER_MAX_SEC ? 1 : 0;
  const deviceType = detectDeviceType(request, payload.deviceType);

  const playId = crypto.randomUUID();
  const writeToken = crypto.randomUUID();
  const writeTokenHash = await sha256Hex(`eh-write:v1:${playId}:${writeToken}`);

  await env.DB.prepare(
    `INSERT INTO plays (
      id, write_token_hash, game_id, elapsed_sec, hints_used,
      run_number, is_first_clear, is_outlier, device_type, player_hash
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
  )
    .bind(
      playId,
      writeTokenHash,
      gameId,
      elapsedSec,
      hintsUsed,
      runNumber,
      isFirstClear,
      isOutlier,
      deviceType,
      playerHash
    )
    .run();

  console.log(
    JSON.stringify({
      event: "play_recorded",
      gameId,
      playId,
      elapsedSec,
      hintsUsed,
      isFirstClear: Boolean(isFirstClear),
      isOutlier: Boolean(isOutlier),
      deviceType,
    })
  );

  return jsonResponse({ ok: true, playId, writeToken }, 201);
}

async function handleRecordFeedback(request, env) {
  let payload;
  try {
    payload = await readBoundedJson(request);
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const playId = typeof payload.playId === "string" ? payload.playId.trim() : "";
  const writeToken = typeof payload.writeToken === "string" ? payload.writeToken.trim() : "";
  if (!UUID_RE.test(playId) || !UUID_RE.test(writeToken)) {
    return jsonResponse({ ok: false, error: "Invalid play credentials" }, 400);
  }

  let rating = null;
  if (payload.rating !== null && payload.rating !== undefined && payload.rating !== "") {
    const r = Number(payload.rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) {
      return jsonResponse({ ok: false, error: "Rating must be 1..5" }, 400);
    }
    rating = r;
  }

  const hasCommentField = Object.prototype.hasOwnProperty.call(payload, "comment");
  const comment = hasCommentField ? sanitizeComment(payload.comment) : undefined;

  if (rating === null && !comment) {
    return jsonResponse({ ok: false, error: "Rating or comment required" }, 400);
  }

  const writeTokenHash = await sha256Hex(`eh-write:v1:${playId}:${writeToken}`);

  let res;
  if (hasCommentField) {
    res = await env.DB.prepare(
      `UPDATE plays
       SET rating = COALESCE(?1, rating),
           comment = ?2,
           rated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
       WHERE id = ?3 AND write_token_hash = ?4`
    )
      .bind(rating, comment, playId, writeTokenHash)
      .run();
  } else {
    res = await env.DB.prepare(
      `UPDATE plays
       SET rating = ?1,
           rated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
       WHERE id = ?2 AND write_token_hash = ?3`
    )
      .bind(rating, playId, writeTokenHash)
      .run();
  }

  const changed = Number(res?.meta?.changes || 0);
  if (changed === 0) {
    return jsonResponse({ ok: false, error: "Play record not found" }, 404);
  }

  console.log(
    JSON.stringify({
      event: "feedback_recorded",
      playId,
      rating,
      hasComment: Boolean(comment),
    })
  );

  return jsonResponse({ ok: true });
}

async function handleRecordStart(request, env) {
  let payload;
  try {
    payload = await readBoundedJson(request);
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const gameId = typeof payload.gameId === "string" ? payload.gameId.trim() : "";
  if (!GAME_ID_RE.test(gameId)) {
    return jsonResponse({ ok: false, error: "Invalid gameId" }, 400);
  }

  const rawUid =
    typeof payload.playerUid === "string" &&
    payload.playerUid.length >= 8 &&
    payload.playerUid.length <= 80
      ? payload.playerUid.trim()
      : "";
  if (!rawUid) {
    return jsonResponse({ ok: true, skipped: true });
  }

  const playerHash = (await sha256Hex(`eh-player:v1:${rawUid}`)).slice(0, 32);
  const deviceType = detectDeviceType(request, payload.deviceType);

  await env.DB.prepare(
    `INSERT INTO play_starts (game_id, player_hash, start_count, device_type)
     VALUES (?1, ?2, 1, ?3)
     ON CONFLICT(game_id, player_hash) DO UPDATE SET
       start_count = play_starts.start_count + 1,
       device_type = excluded.device_type,
       last_started_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`
  )
    .bind(gameId, playerHash, deviceType)
    .run();

  return jsonResponse({ ok: true }, 201);
}

// ============================================================================
// STUDIO D1 LIVE AGGREGATION & OWNER AUTH
// ============================================================================
function computeMedian(sortedNums) {
  const n = sortedNums.length;
  if (n === 0) return null;
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) return sortedNums[mid];
  return Math.round((sortedNums[mid - 1] + sortedNums[mid]) / 2);
}

function summarizeTelemetryGroup(items, startItems = []) {
  const totalClears = items.length;
  const firstAll = [];
  const repeatAll = [];
  const validFirst = [];
  const validAll = [];
  const outliers = [];
  const clearKeys = new Set();

  for (const x of items) {
    const isOut = Number(x.is_outlier || 0) !== 0;
    if (!isOut) validAll.push(x);

    const ph = typeof x.player_hash === "string" && x.player_hash.trim() ? x.player_hash.trim() : "";
    if (ph) clearKeys.add(ph);
    else if (Number(x.is_first_clear || 0) === 1) clearKeys.add(`anon:${x.id}`);

    if (Number(x.is_first_clear || 0) === 1) {
      firstAll.push(x);
      if (!isOut) validFirst.push(x);
      else outliers.push(x);
    } else {
      repeatAll.push(x);
    }
  }

  const startKeys = new Set();
  let totalStarts = 0;
  for (const s of startItems) {
    const ph = typeof s.player_hash === "string" && s.player_hash.trim() ? s.player_hash.trim() : "";
    if (ph) startKeys.add(ph);
    totalStarts += Math.max(1, Number(s.start_count || 1));
  }
  const allPlayerKeys = new Set([...startKeys, ...clearKeys]);
  const clearPlayers = clearKeys.size;
  const startedPlayersRaw = startKeys.size;
  const uniquePlayers = allPlayerKeys.size;
  const clearRatePct = uniquePlayers > 0
    ? Math.round((clearPlayers / uniquePlayers) * 1000) / 10
    : null;

  const firstTimes = validFirst.map((x) => Number(x.elapsed_sec || 0)).sort((a, b) => a - b);
  const allTimes = validAll.map((x) => Number(x.elapsed_sec || 0));
  const firstHints = validFirst.map((x) => Number(x.hints_used || 0));

  const avgFirstTimeSec = firstTimes.length
    ? Math.round(firstTimes.reduce((s, v) => s + v, 0) / firstTimes.length)
    : null;
  const avgAllTimeSec = allTimes.length
    ? Math.round(allTimes.reduce((s, v) => s + v, 0) / allTimes.length)
    : null;
  const medianFirstTimeSec = computeMedian(firstTimes);
  const minFirstTimeSec = firstTimes.length ? firstTimes[0] : null;
  const maxFirstTimeSec = firstTimes.length ? firstTimes[firstTimes.length - 1] : null;

  const avgFirstHints = firstHints.length
    ? Math.round((firstHints.reduce((s, v) => s + v, 0) / firstHints.length) * 100) / 100
    : null;
  const zeroHintCnt = firstHints.filter((h) => h === 0).length;
  const zeroHintRatePct = firstHints.length
    ? Math.round((zeroHintCnt / firstHints.length) * 1000) / 10
    : null;

  const timeBuckets = TIME_BUCKETS.map(([key, label, lo, hi]) => ({
    key,
    label,
    count: firstTimes.filter((s) => s >= lo && s < hi).length,
  }));

  const ratings = items
    .map((x) => (x.rating !== null && x.rating !== undefined ? Number(x.rating) : NaN))
    .filter((r) => Number.isInteger(r) && r >= 1 && r <= 5);
  const avgRating = ratings.length
    ? Math.round((ratings.reduce((s, v) => s + v, 0) / ratings.length) * 100) / 100
    : null;
  const ratingDist = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  for (const r of ratings) ratingDist[String(r)] += 1;

  const commentCount = items.filter((x) => String(x.comment || "").trim().length > 0).length;
  const mobileCnt = items.filter(
    (x) => x.device_type === "mobile" || x.device_type === "tablet"
  ).length;
  const mobileSharePct = totalClears
    ? Math.round((mobileCnt / totalClears) * 1000) / 10
    : null;

  return {
    uniquePlayers,
    clearPlayers,
    startedPlayersRaw,
    totalStarts,
    clearRatePct,
    totalClears,
    firstClears: firstAll.length,
    validFirstClears: validFirst.length,
    outlierClears: outliers.length,
    repeatClears: repeatAll.length,
    avgFirstTimeSec,
    avgAllTimeSec,
    medianFirstTimeSec,
    minFirstTimeSec,
    maxFirstTimeSec,
    avgFirstHints,
    zeroHintRatePct,
    timeBuckets,
    ratingCount: ratings.length,
    avgRating,
    ratingDist,
    commentCount,
    mobileSharePct,
  };
}

async function queryLiveTelemetry(env) {
  const { results } = await env.DB.prepare(
    `SELECT id, game_id, elapsed_sec, hints_used, run_number,
            is_first_clear, is_outlier, rating, comment, device_type, player_hash, created_at, rated_at
     FROM plays
     ORDER BY created_at DESC
     LIMIT 5000`
  ).all();

  let startRows = [];
  try {
    const startRes = await env.DB.prepare(
      `SELECT game_id, player_hash, start_count, device_type
       FROM play_starts
       LIMIT 20000`
    ).all();
    if (Array.isArray(startRes?.results)) startRows = startRes.results;
  } catch {
    // Graceful fallback before migration 0003 is applied
    startRows = [];
  }

  const rows = Array.isArray(results) ? results : [];
  const byGameRows = new Map();
  for (const r of rows) {
    const gid = String(r.game_id || "").trim();
    if (!gid) continue;
    if (!byGameRows.has(gid)) byGameRows.set(gid, []);
    byGameRows.get(gid).push(r);
  }

  const byGameStarts = new Map();
  for (const s of startRows) {
    const gid = String(s.game_id || "").trim();
    if (!gid) continue;
    if (!byGameStarts.has(gid)) byGameStarts.set(gid, []);
    byGameStarts.get(gid).push(s);
  }

  const allGameIds = new Set([...byGameRows.keys(), ...byGameStarts.keys()]);
  const games = {};
  for (const gid of [...allGameIds].sort()) {
    games[gid] = summarizeTelemetryGroup(
      byGameRows.get(gid) || [],
      byGameStarts.get(gid) || []
    );
  }

  const feedback = [];
  const recentPlays = [];
  const perGamePlayCnt = new Map();
  for (const r of rows) {
    const gid = String(r.game_id || "").trim();
    const item = {
      id: String(r.id || ""),
      gameId: gid,
      elapsedSec: Number(r.elapsed_sec || 0),
      hintsUsed: Number(r.hints_used || 0),
      runNumber: Number(r.run_number || 1),
      isFirstClear: Boolean(Number(r.is_first_clear || 0)),
      isOutlier: Boolean(Number(r.is_outlier || 0)),
      rating: r.rating !== null && r.rating !== undefined ? Number(r.rating) : null,
      comment: String(r.comment || "").trim(),
      deviceType: String(r.device_type || "unknown"),
      createdAt: String(r.created_at || ""),
      ratedAt: String(r.rated_at || ""),
    };
    const gCnt = perGamePlayCnt.get(gid) || 0;
    if (gCnt < 150 && recentPlays.length < 2000) {
      recentPlays.push(item);
      perGamePlayCnt.set(gid, gCnt + 1);
    }
    if ((item.rating !== null || item.comment) && feedback.length < 200) {
      feedback.push(item);
    }
  }
  feedback.sort((a, b) =>
    String(b.ratedAt || b.createdAt).localeCompare(String(a.ratedAt || a.createdAt))
  );

  const iso = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
  return {
    syncedAt: iso,
    source: "cloudflare-d1-live",
    global: summarizeTelemetryGroup(rows, startRows),
    games,
    feedback,
    recentPlays,
  };
}

async function handleStudioLogin(request, env) {
  const configured = getConfiguredPasscode(env);
  if (!configured) {
    return jsonResponse(
      { ok: false, error: "STUDIO_PASSCODE が Worker シークレットに未設定です" },
      503
    );
  }

  let payload;
  try {
    payload = await readBoundedJson(request);
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON" }, 400);
  }

  const candidate = typeof payload.passcode === "string" ? payload.passcode.trim() : "";
  const matched = candidate.length > 0 && (await timingSafeStringEqual(candidate, configured));

  if (!matched) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    console.warn(JSON.stringify({ event: "studio_login_failed" }));
    return jsonResponse({ ok: false, error: "パスコードが正しくありません" }, 401);
  }

  const expSec = Math.floor(Date.now() / 1000) + STUDIO_SESSION_TTL_SEC;
  const sig = await signStudioPayload(configured, `sess:${expSec}`);
  const isHttps = new URL(request.url).protocol === "https:";
  const cookie = buildStudioCookie(`${expSec}.${sig}`, STUDIO_SESSION_TTL_SEC, isHttps);

  console.log(JSON.stringify({ event: "studio_login_ok" }));
  return jsonResponse({ ok: true }, 200, { "Set-Cookie": cookie });
}

function renderStudioLoginPage(configured) {
  const html = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="EH Studio" />
  <link rel="apple-touch-icon" href="/dashboard/apple-touch-icon.png?v=2" />
  <link rel="apple-touch-icon-precomposed" href="/dashboard/apple-touch-icon.png?v=2" />
  <link rel="icon" type="image/png" sizes="192x192" href="/dashboard/icon-192.png?v=2" />
  <link rel="manifest" href="/dashboard/manifest.webmanifest?v=2" />
  <title>ESCAPE HOURS — Studio Unlock</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --bg: #F4F1EA;
      --card: rgba(255, 255, 255, 0.86);
      --border: rgba(24, 24, 27, 0.12);
      --fg: #17181C;
      --muted: #62646C;
      --accent: #C84B28;
      --accent-fg: #FFFFFF;
      --inp-bg: rgba(24, 24, 27, 0.045);
      --orb-op: 0.22;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0E1220;
        --card: rgba(26, 32, 52, 0.64);
        --border: rgba(255, 255, 255, 0.14);
        --fg: #F8FAFC;
        --muted: #9BA8BE;
        --accent: #F59E0B;
        --accent-fg: #13110C;
        --inp-bg: rgba(255, 255, 255, 0.07);
        --orb-op: 0.9;
      }
    }
    html, body {
      margin: 0;
      min-height: 100dvh;
      background: var(--bg);
      color: var(--fg);
      font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif;
      display: grid;
      place-items: center;
      padding: 20px;
      position: relative;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .orb {
      position: fixed;
      border-radius: 50%;
      filter: blur(48px);
      pointer-events: none;
      opacity: var(--orb-op);
    }
    .orb-1 { top: -120px; right: -80px; width: 340px; height: 340px; background: radial-gradient(circle, rgba(245,158,11,0.38), transparent 70%); }
    .orb-2 { bottom: -120px; left: -90px; width: 360px; height: 360px; background: radial-gradient(circle, rgba(99,102,241,0.38), transparent 70%); }
    .card {
      position: relative;
      width: 100%;
      max-width: 380px;
      background: var(--card);
      backdrop-filter: blur(32px) saturate(150%);
      -webkit-backdrop-filter: blur(32px) saturate(150%);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 28px 24px 24px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.18);
    }
    .kicker {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: var(--accent);
    }
    h1 {
      margin: 6px 0 6px;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    p {
      margin: 0 0 20px;
      font-size: 13px;
      line-height: 1.6;
      color: var(--muted);
    }
    input {
      width: 100%;
      padding: 13px 14px;
      font-size: 16px;
      border-radius: 14px;
      border: 1px solid var(--border);
      background: var(--inp-bg);
      color: var(--fg);
      outline: none;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      margin-bottom: 12px;
    }
    input:focus {
      border-color: var(--accent);
    }
    button {
      width: 100%;
      padding: 13px 16px;
      border: none;
      border-radius: 14px;
      background: var(--accent);
      color: var(--accent-fg);
      font-size: 14px;
      font-weight: 800;
      cursor: pointer;
      transition: opacity 0.15s ease;
    }
    button:disabled { opacity: 0.55; cursor: default; }
    .err {
      margin-top: 12px;
      font-size: 12.5px;
      color: #ef4444;
      font-weight: 600;
      min-height: 18px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="orb orb-1"></div>
  <div class="orb orb-2"></div>
  <main class="card">
    <div class="kicker">PRIVATE STUDIO</div>
    <h1>ESCAPE HOURS</h1>
    <p>${
      configured
        ? "オーナー専用の作品管理・D1リアルタイム集計ダッシュボードです。一度ロック解除するとこの端末で90日間保持されます。"
        : "Worker シークレット STUDIO_PASSCODE が未設定のためロックされています。"
    }</p>
    ${
      configured
        ? `<form id="f">
      <input id="pw" type="password" name="password" autocomplete="current-password" placeholder="Studio Passcode" required autofocus />
      <button id="btn" type="submit">ロック解除して開く</button>
      <div id="err" class="err"></div>
    </form>`
        : ""
    }
  </main>
  <script>
    const f = document.getElementById("f");
    if (f) {
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btn");
        const err = document.getElementById("err");
        const passcode = document.getElementById("pw").value;
        btn.disabled = true;
        btn.textContent = "認証中…";
        err.textContent = "";
        try {
          const res = await fetch("/api/studio/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ passcode })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok) {
            err.textContent = data.error || "認証に失敗しました";
            btn.disabled = false;
            btn.textContent = "ロック解除して開く";
            return;
          }
          window.location.replace("/dashboard/");
        } catch {
          err.textContent = "通信エラーが発生しました";
          btn.disabled = false;
          btn.textContent = "ロック解除して開く";
        }
      });
    }
  </script>
</body>
</html>`;

  return new Response(html, {
    status: configured ? 200 : 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, must-revalidate",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "X-Frame-Options": "SAMEORIGIN",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function handleStudioApi(request, env, pathname) {
  if (pathname === "/api/studio/login") {
    if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
    if (!isSameSiteOrigin(request)) return jsonResponse({ ok: false, error: "Forbidden origin" }, 403);
    return handleStudioLogin(request, env);
  }

  if (pathname === "/api/studio/logout") {
    if (request.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
    if (!isSameSiteOrigin(request)) return jsonResponse({ ok: false, error: "Forbidden origin" }, 403);
    const isHttps = new URL(request.url).protocol === "https:";
    return jsonResponse({ ok: true }, 200, {
      "Set-Cookie": buildStudioCookie("", 0, isHttps),
    });
  }

  const authed = await isStudioAuthenticated(request, env);
  if (!authed) {
    return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
  }

  if (pathname === "/api/studio/status" && request.method === "GET") {
    return jsonResponse({
      ok: true,
      authenticated: true,
      cloudD1: true,
      writable: false,
      agentConnected: false,
    });
  }

  if (pathname === "/api/studio/telemetry" && request.method === "GET") {
    const telemetry = await queryLiveTelemetry(env);
    return jsonResponse({ ok: true, telemetry });
  }

  if (pathname === "/api/studio/telemetry/delete" && request.method === "POST") {
    if (!isSameSiteOrigin(request)) return jsonResponse({ ok: false, error: "Forbidden origin" }, 403);
    let payload;
    try {
      payload = await readBoundedJson(request);
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON" }, 400);
    }
    const playId = typeof payload.playId === "string" ? payload.playId.trim().toLowerCase() : "";
    if (!UUID_RE.test(playId)) {
      return jsonResponse({ ok: false, error: "Invalid playId" }, 400);
    }
    await env.DB.prepare("DELETE FROM plays WHERE id = ?1").bind(playId).run();
    console.log(JSON.stringify({ event: "studio_play_deleted", playId }));
    const telemetry = await queryLiveTelemetry(env);
    return jsonResponse({ ok: true, telemetry });
  }

  if (pathname === "/api/studio/ui-feedback" && request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT payload_json, updated_at FROM studio_ui_feedback WHERE id = 'active'"
    ).first();
    let pins = [];
    if (row && row.payload_json) {
      try {
        const parsed = JSON.parse(row.payload_json);
        if (Array.isArray(parsed)) pins = parsed;
      } catch {
        pins = [];
      }
    }
    return jsonResponse({
      ok: true,
      pins,
      updatedAt: (row && row.updated_at) || null,
    });
  }

  if (pathname === "/api/studio/ui-feedback" && request.method === "POST") {
    if (!isSameSiteOrigin(request)) return jsonResponse({ ok: false, error: "Forbidden origin" }, 403);
    let payload;
    try {
      payload = await readBoundedJson(request, MAX_STUDIO_BODY_BYTES);
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON" }, 400);
    }
    const pins = Array.isArray(payload.pins) ? payload.pins.slice(0, 200) : [];
    const serialized = JSON.stringify(pins);
    await env.DB.prepare(
      `INSERT INTO studio_ui_feedback (id, payload_json, updated_at)
       VALUES ('active', ?1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
       ON CONFLICT(id) DO UPDATE SET
         payload_json = excluded.payload_json,
         updated_at = excluded.updated_at`
    )
      .bind(serialized)
      .run();
    console.log(JSON.stringify({ event: "studio_ui_feedback_saved", count: pins.length }));
    return jsonResponse({ ok: true, pins });
  }

  return jsonResponse({ ok: false, error: "Not found" }, 404);
}

async function handleDashboardAsset(request, env, url) {
  if (url.pathname === "/dashboard") {
    return new Response(null, {
      status: 302,
      headers: {
        Location: `/dashboard/${url.search}`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const PUBLIC_PWA_META = new Set([
    "/dashboard/manifest.webmanifest",
    "/dashboard/apple-touch-icon.png",
    "/dashboard/icon-192.png",
    "/dashboard/icon-512.png",
  ]);
  if (request.method === "GET" && PUBLIC_PWA_META.has(url.pathname) && env.ASSETS) {
    const iconRes = await env.ASSETS.fetch(request);
    const headers = new Headers(iconRes.headers);
    headers.set("Cache-Control", "public, max-age=86400");
    return new Response(iconRes.body, {
      status: iconRes.status,
      statusText: iconRes.statusText,
      headers,
    });
  }

  const configured = Boolean(getConfiguredPasscode(env));
  const authed = configured && (await isStudioAuthenticated(request, env));

  if (!authed) {
    const isEntryHtml =
      request.method === "GET" &&
      (url.pathname === "/dashboard/" || url.pathname === "/dashboard/index.html");
    if (isEntryHtml) {
      return renderStudioLoginPage(configured);
    }
    return jsonResponse({ ok: false, error: "Unauthorized" }, configured ? 401 : 503);
  }

  if (!env.ASSETS) {
    return new Response("Assets unavailable", { status: 500 });
  }

  const assetRes = await env.ASSETS.fetch(request);
  const headers = new Headers(assetRes.headers);
  headers.set("Cache-Control", "private, no-store, must-revalidate");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  return new Response(assetRes.body, {
    status: assetRes.status,
    statusText: assetRes.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/dashboard" || url.pathname.startsWith("/dashboard/")) {
      try {
        return await handleDashboardAsset(request, env, url);
      } catch (err) {
        console.error(
          JSON.stringify({
            event: "studio_asset_error",
            path: url.pathname,
            message: err instanceof Error ? err.message : String(err),
          })
        );
        return new Response("Internal error", { status: 500 });
      }
    }

    if (url.pathname.startsWith("/api/studio/")) {
      try {
        return await handleStudioApi(request, env, url.pathname);
      } catch (err) {
        console.error(
          JSON.stringify({
            event: "studio_api_error",
            path: url.pathname,
            message: err instanceof Error ? err.message : String(err),
          })
        );
        return jsonResponse({ ok: false, error: "Internal error" }, 500);
      }
    }

    if (url.pathname.startsWith("/api/")) {
      if (request.method !== "POST") {
        return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
      }
      if (!isSameSiteOrigin(request)) {
        return jsonResponse({ ok: false, error: "Forbidden origin" }, 403);
      }
      try {
        if (url.pathname === "/api/plays") {
          return await handleRecordPlay(request, env);
        }
        if (url.pathname === "/api/plays/start") {
          return await handleRecordStart(request, env);
        }
        if (url.pathname === "/api/plays/feedback") {
          return await handleRecordFeedback(request, env);
        }
        return jsonResponse({ ok: false, error: "Not found" }, 404);
      } catch (err) {
        console.error(
          JSON.stringify({
            event: "telemetry_api_error",
            path: url.pathname,
            message: err instanceof Error ? err.message : String(err),
          })
        );
        return jsonResponse({ ok: false, error: "Internal error" }, 500);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  },
};
