/**
 * ESCAPE HOURS — Write-Only Play Telemetry & Feedback Worker
 *
 * Static game files continue to be served directly from the edge via Workers Static Assets.
 * Only `/api/*` routes enter this Worker (`run_worker_first: ["/api/*"]`).
 * By design, no public read endpoints exist: aggregated stats & comments are read
 * exclusively from the local Studio Dashboard via authenticated Wrangler D1 access.
 */

const MAX_BODY_BYTES = 4096;
const MAX_COMMENT_CHARS = 200;
const OUTLIER_MIN_SEC = 8;
const OUTLIER_MAX_SEC = 3600;
const GAME_ID_RE = /^\d{4}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const arr = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, "0");
  }
  return hex;
}

async function readBoundedJson(request) {
  const contentLen = Number(request.headers.get("content-length") || "0");
  if (contentLen > MAX_BODY_BYTES) {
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
    if (total > MAX_BODY_BYTES) {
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
  const clientRun = Number.isInteger(Number(payload.runNumber)) && Number(payload.runNumber) >= 1
    ? Math.min(999, Math.round(Number(payload.runNumber)))
    : 1;

  const rawUid = typeof payload.playerUid === "string" && payload.playerUid.length >= 8 && payload.playerUid.length <= 80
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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
