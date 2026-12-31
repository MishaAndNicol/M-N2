// Protected photos gateway: R2 photos/* only, Firebase ID token required.
// Token is sent in the Authorization header (never in the URL), verified
// against Google's public JWKS for Firebase Auth, and the uid must be one
// of the two allowlisted accounts. Everything else is 403.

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
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization",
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return deny(env, request, 405);
    }

    // Only photos/* is served. Decode once, reject traversal / tricks.
    let key;
    try {
      key = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    } catch {
      return deny(env, request);
    }
    if (
      !key.startsWith("photos/") ||
      key === "photos/" ||
      key.includes("..") ||
      key.includes("\\") ||
      key.includes("\0") ||
      key.includes("//")
    ) {
      return deny(env, request);
    }

    const auth = request.headers.get("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!token) return deny(env, request, 401);

    let uid = null;
    try {
      uid = await verifyFirebaseIdToken(token, env);
    } catch {
      uid = null;
    }
    if (!uid) return deny(env, request, 401);

    const object =
      request.method === "HEAD"
        ? await env.PHOTOS.head(key)
        : await env.PHOTOS.get(key);
    if (!object) {
      return new Response("Not found", {
        status: 404,
        headers: { ...corsHeaders(env, request), "Cache-Control": "no-store" },
      });
    }

    const headers = new Headers(corsHeaders(env, request));
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    // Private: browser may cache for this user, shared caches must not.
    headers.set("Cache-Control", "private, max-age=3600");
    if (!headers.has("content-type")) headers.set("content-type", "image/jpeg");

    return new Response(request.method === "HEAD" ? null : object.body, { headers });
  },
};
