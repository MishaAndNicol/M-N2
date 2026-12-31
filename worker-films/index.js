// Protected Watch films gateway.
//
// Why signed URLs: a native <video src> cannot send an Authorization
// header, so the site first POSTs /sign with its Firebase ID token
// (verified against Google JWKS, uid allowlist of two). The Worker
// returns a short-lived HMAC-signed URL bound to one object key + uid
// + expiry. The video element then streams that URL with Range
// requests for seeking. Subtitles are small: the site fetches the .vtt
// directly with the Bearer header and plays it from a blob URL, so no
// signed subtitle link ever exists.

const JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

let jwksCache = { keys: null, expiresAt: 0 };

function b64urlToBytes(s) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const b64 = (s + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function b64urlToJson(s) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
}

async function getJwks() {
  const now = Date.now();
  if (jwksCache.keys && now < jwksCache.expiresAt) return jwksCache.keys;
  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new Error("jwks fetch failed");
  const data = await res.json();
  // Respect Cache-Control max-age when present; default 1 hour.
  const cc = res.headers.get("cache-control") || "";
  const m = cc.match(/max-age=(\d+)/);
  const ttlMs = (m ? Number(m[1]) : 3600) * 1000;
  jwksCache = { keys: data.keys || [], expiresAt: now + ttlMs };
  return jwksCache.keys;
}

async function verifyFirebaseIdToken(token, env) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = b64urlToJson(parts[0]);
    payload = b64urlToJson(parts[1]);
  } catch {
    return null;
  }
  if (header.alg !== "RS256" || !header.kid) return null;

  const projectId = env.FIREBASE_PROJECT_ID;
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (payload.aud !== projectId) return null;
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) return null;
  if (typeof payload.auth_time === "number" && payload.auth_time > nowSec + 300) return null;
  const uid = payload.sub || payload.user_id;
  if (!uid || typeof uid !== "string") return null;

  const allowed = String(env.ALLOWED_UIDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!allowed.includes(uid)) return null;

  const keys = await getJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64urlToBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );
  return ok ? uid : null;
}

function corsHeaders(env, request) {
  const allowedOrigins = String(env.ALLOWED_ORIGINS || "https://mishaandnicol.github.io")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = request.headers.get("origin") || "";
  const headers = {
    "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Range",
    "Access-Control-Expose-Headers": "Content-Range, Accept-Ranges, Content-Length, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin, Authorization",
  };
  if (allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function deny(env, request, status = 403) {
  return new Response("Forbidden", {
    status,
    headers: { ...corsHeaders(env, request), "Cache-Control": "no-store" },
  });
}

// ---- key policy -------------------------------------------------------
// Films live in the private bucket under their original keys (folder
// names from the public bucket are preserved during copy, so Firestore
// playlist entries keep working). Never serve the prefixes that stay
// public elsewhere or belong to other features.
const DENIED_PREFIXES = ["home/", "watch/", "login/", "photos/"];
const ALLOWED_EXT = [".mp4", ".webm", ".m4v", ".mov", ".vtt", ".srt"];

function cleanKey(raw) {
  let key;
  try {
    key = decodeURIComponent(String(raw || "").replace(/^\/+/, ""));
  } catch {
    return null;
  }
  if (
    !key ||
    key.endsWith("/") ||
    key.includes("..") ||
    key.includes("\\") ||
    key.includes("\0") ||
    key.includes("//")
  )
    return null;
  if (DENIED_PREFIXES.some((p) => key.startsWith(p))) return null;
  const lower = key.toLowerCase();
  if (!ALLOWED_EXT.some((e) => lower.endsWith(e))) return null;
  return key;
}

// ---- HMAC signed URLs -------------------------------------------------
const TTL_SECONDS = 4 * 60 * 60; // longer than any film; refreshed by site

function bytesToB64url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(env, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.SIGNING_SECRET || ""),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return bytesToB64url(new Uint8Array(sig));
}

async function signKey(env, key, uid) {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const sig = await hmac(env, `${key}|${exp}|${uid}`);
  return { exp, token: `${exp}.${uid}.${sig}` };
}

async function verifySigned(env, key, token) {
  if (!env.SIGNING_SECRET || !token) return false;
  const [expStr, uid, sig] = token.split(".");
  const exp = Number(expStr);
  if (!exp || exp <= Math.floor(Date.now() / 1000) || !uid || !sig) return false;
  const allowed = String(env.ALLOWED_UIDS || "").split(",").map((s) => s.trim());
  if (!allowed.includes(uid)) return false;
  const expected = await hmac(env, `${key}|${exp}|${uid}`);
  // constant-time-ish compare
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

async function bearerUid(request, env) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  try {
    return await verifyFirebaseIdToken(token, env);
  } catch {
    return null;
  }
}

// ---- Range ------------------------------------------------------------
// Returns {offset, length} | "suffix handled" | null (no/invalid range).
function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return null;
  if (m[1] === "" && m[2] === "") return null;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (!suffix) return null;
    const offset = Math.max(0, size - suffix);
    return { offset, length: size - offset };
  }
  const offset = Number(m[1]);
  if (offset >= size) return "unsatisfiable";
  const end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (end < offset) return null;
  return { offset, length: end - offset + 1 };
}

const CONTENT_TYPES = {
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".vtt": "text/vtt; charset=utf-8",
  ".srt": "text/plain; charset=utf-8",
};

async function serveObject(request, env, key) {
  const head = await env.FILMS.head(key);
  if (!head) return deny(env, request, 404);
  const size = head.size;
  const range = parseRange(request.headers.get("range"), size);
  if (range === "unsatisfiable") {
    return new Response("Range Not Satisfiable", {
      status: 416,
      headers: {
        ...corsHeaders(env, request),
        "Content-Range": `bytes */${size}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store",
      },
    });
  }
  const object =
    request.method === "HEAD"
      ? null
      : await env.FILMS.get(key, range ? { range: { offset: range.offset, length: range.length } } : undefined);
  if (request.method !== "HEAD" && !object) return deny(env, request, 404);

  const headers = new Headers(corsHeaders(env, request));
  (object || head).writeHttpMetadata(headers);
  const ext = key.slice(key.lastIndexOf(".")).toLowerCase();
  if (CONTENT_TYPES[ext]) headers.set("content-type", CONTENT_TYPES[ext]);
  headers.set("etag", head.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "private, no-store");
  if (range) {
    headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${size}`);
    headers.set("Content-Length", String(range.length));
    return new Response(request.method === "HEAD" ? null : object.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(size));
  return new Response(request.method === "HEAD" ? null : object.body, { status: 200, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    }

    // POST /sign {key} with Firebase Bearer -> {url, exp}
    if (url.pathname === "/sign") {
      if (request.method !== "POST") return deny(env, request, 405);
      const uid = await bearerUid(request, env);
      if (!uid) return deny(env, request, 401);
      let body;
      try {
        body = await request.json();
      } catch {
        return deny(env, request, 400);
      }
      const key = cleanKey(body && body.key);
      if (!key) return deny(env, request, 403);
      const { exp, token } = await signKey(env, key, uid);
      const signed = `${url.origin}/${key.split("/").map(encodeURIComponent).join("/")}?t=${token}`;
      return new Response(JSON.stringify({ url: signed, exp }), {
        headers: { ...corsHeaders(env, request), "content-type": "application/json", "Cache-Control": "no-store" },
      });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return deny(env, request, 405);
    }
    const key = cleanKey(url.pathname);
    if (!key) return deny(env, request, 403);

    // Either a valid signed URL (video element) or a Bearer header
    // (subtitle fetch, tests). Fail closed otherwise.
    const signedOk = await verifySigned(env, key, url.searchParams.get("t") || "");
    if (!signedOk && !(await bearerUid(request, env))) return deny(env, request, 401);
    return serveObject(request, env, key);
  },
};

// Exported for local smoke tests only.
export const _test = { cleanKey, parseRange, signKey, verifySigned };
