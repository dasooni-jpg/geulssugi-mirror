/*
 * 다람노트 (daramnote.com) — 앱 홈 화면 Cloudflare Worker
 * ──────────────────────────────────────────────────────────
 * 이 파일은 원본(템플릿)임. 화면(app.html)이나 이 파일을 고친 뒤
 *   python3 build.py
 * 를 실행하면 daramnote-worker.js 가 새로 만들어짐. Cloudflare 에는 그 파일을 올림.
 *
 * 필요한 설정 (Cloudflare 대시보드 → Workers → daramnote → Settings)
 *   1) Bindings → KV namespace → 변수 이름: NOTE   (홈 화면 배치 저장소)
 *   2) Variables and Secrets → Secret → ADMIN_CODE     (처음 관리자 비밀번호)
 *   3) Variables and Secrets → Secret → SESSION_SECRET (로그인 유지용 임의 문자열)
 *
 * 저장하는 것: 앱 이름·아이콘·주소·배치, 배경 그림뿐. 학생 개인정보는 받지도 저장하지도 않음.
 */

const APP_HTML = __APP_HTML__;
const SEED = __SEED__;
// 파비콘·홈 화면 아이콘: { 경로: [종류, base64] }
const FILES = __FILES__;
// 실제 앱 화면 둘러보기(소개) 페이지: { 이름: html }  →  /try/<이름>
const TRY = __TRY__;
// 앱별 캐릭터 아이콘 (icons/*.webp → base64). /icon/<이름>.webp 로 내보냄
const ICONS = __ICONS__;

const DATA_KEY = "data.v1";
const AUTH_KEY = "auth.v1";
const WALL_KEY = "wall.v1";
const BACKUP_MAX = 10;
const MAX_DATA = 8 * 1024 * 1024;   // 앱 아이콘 그림까지 포함해 8MB 까지
const MAX_WALL = 4 * 1024 * 1024;
const TOKEN_DAYS = 60;

const enc = new TextEncoder();

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}

function b64url(buf) {
  let s = "";
  const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sha256hex(text) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}

function safeEqual(a, b) {
  a = String(a); b = String(b);
  let r = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}

async function getAuth(env) {
  return (await env.NOTE.get(AUTH_KEY, "json")) || { ver: 1 };
}

function sessionSecret(env) {
  return env.SESSION_SECRET || ("daramnote:" + (env.ADMIN_CODE || ""));
}

async function makeToken(env, ver) {
  const payload = b64url(enc.encode(JSON.stringify({ exp: Date.now() + TOKEN_DAYS * 864e5, ver })));
  return payload + "." + (await hmac(sessionSecret(env), payload));
}

async function isAdmin(req, env) {
  const h = req.headers.get("authorization") || "";
  const tok = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [payload, sig] = tok.split(".");
  if (!payload || !sig) return false;
  if (!safeEqual(sig, await hmac(sessionSecret(env), payload))) return false;
  try {
    const p = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    const auth = await getAuth(env);
    return p.exp > Date.now() && p.ver === auth.ver;
  } catch { return false; }
}

async function checkCode(env, code) {
  const auth = await getAuth(env);
  if (auth.hash) return safeEqual(await sha256hex(auth.salt + ":" + code), auth.hash);
  return !!env.ADMIN_CODE && safeEqual(code, env.ADMIN_CODE);
}

/* ── 구글 로그인 (Google Identity Services ID 토큰 검증) ──
   설정: GOOGLE_CLIENT_ID (OAuth 클라이언트 ID), ADMIN_EMAILS (허용할 구글 메일, 쉼표로 여러 개) — 둘 다 Cloudflare 비밀값 */
const GOOGLE_CERTS = "https://www.googleapis.com/oauth2/v3/certs";
let GKEYS = null, GKEYS_AT = 0;

function googleCid(env) {
  const v = String(env.GOOGLE_CLIENT_ID || "").trim();
  return /^[\w.-]{3,200}\.apps\.googleusercontent\.com$/.test(v) ? v : "";
}
function adminEmails(env) {
  return String(env.ADMIN_EMAILS || "").split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
}
function googleReady(env) { return !!googleCid(env) && adminEmails(env).length > 0; }

function unb64url(s) {
  const b = atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}
async function googleKeys(force) {
  if (!force && GKEYS && Date.now() - GKEYS_AT < 3600e3) return GKEYS;
  const r = await fetch(GOOGLE_CERTS);
  if (!r.ok) throw new Error("certs");
  GKEYS = ((await r.json()).keys || []); GKEYS_AT = Date.now();
  return GKEYS;
}
// 통과하면 메일 주소, 아니면 빈 문자열
async function verifyGoogle(env, cred) {
  const parts = String(cred || "").split(".");
  if (parts.length !== 3) return "";
  let head, pay;
  try {
    head = JSON.parse(new TextDecoder().decode(unb64url(parts[0])));
    pay = JSON.parse(new TextDecoder().decode(unb64url(parts[1])));
  } catch { return ""; }
  if (head.alg !== "RS256" || !head.kid) return "";
  let jwk = (await googleKeys(false)).find((k) => k.kid === head.kid);
  if (!jwk) jwk = (await googleKeys(true)).find((k) => k.kid === head.kid);
  if (!jwk) return "";
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64url(parts[2]), enc.encode(parts[0] + "." + parts[1]));
  if (!ok) return "";
  const now = Date.now() / 1000;
  if (pay.aud !== googleCid(env)) return "";
  if (pay.iss !== "accounts.google.com" && pay.iss !== "https://accounts.google.com") return "";
  if (!(pay.exp > now) || (pay.iat && pay.iat > now + 300)) return "";
  if (pay.email_verified !== true && pay.email_verified !== "true") return "";
  const email = String(pay.email || "").toLowerCase();
  return adminEmails(env).includes(email) ? email : "";
}

async function loadData(env) {
  const d = await env.NOTE.get(DATA_KEY, "json");
  return d || SEED;
}

/* 관리자만 보기로 표시한 앱·폴더는 로그인하지 않은 사람에게 내려보내지 않음 */
function publicView(d) {
  const out = JSON.parse(JSON.stringify(d));
  // 관리자 전용 탭: 탭과 그 안의 앱·폴더(폴더 속 앱 포함)를 모두 숨김
  const pa = Array.isArray(out.pageAdmin) ? out.pageAdmin : [];
  if (pa.some(Boolean)) {
    const drop = new Set();
    (out.pages || []).forEach((ids, i) => { if (pa[i]) for (const id of ids) {
      drop.add(id);
      const f = (out.folders || {})[id]; if (f) for (const c of f.items) drop.add(c);
    } });
    const keepIdx = (out.pages || []).map((_, i) => !pa[i]);
    out.pages = out.pages.filter((_, i) => keepIdx[i]);
    out.pageNames = (out.pageNames || []).filter((_, i) => keepIdx[i]);
    out.pageAdmin = out.pages.map(() => false);
    out.dock = (out.dock || []).filter((id) => !drop.has(id));
    for (const f of Object.values(out.folders || {})) f.items = f.items.filter((id) => !drop.has(id));
    for (const id of drop) { delete out.apps[id]; delete out.folders[id]; }
    if (!out.pages.length) { out.pages = [[]]; out.pageNames = ["홈"]; out.pageAdmin = [false]; }
  }
  const hiddenApps = new Set(Object.values(out.apps || {}).filter((a) => a.adminOnly).map((a) => a.id));
  const hiddenFolders = new Set(Object.values(out.folders || {}).filter((f) => f.adminOnly).map((f) => f.id));
  for (const f of Object.values(out.folders || {})) for (const id of f.items) if (hiddenFolders.has(f.id)) hiddenApps.add(id);
  const keep = (id) => !hiddenApps.has(id) && !hiddenFolders.has(id);
  out.pages = (out.pages || []).map((p) => p.filter(keep));
  out.dock = (out.dock || []).filter(keep);
  for (const id of hiddenApps) delete out.apps[id];
  for (const id of hiddenFolders) delete out.folders[id];
  for (const f of Object.values(out.folders || {})) f.items = f.items.filter(keep);
  // 어디에도 놓이지 않은 앱(보관함)도 숨김
  const placed = new Set([...out.pages.flat(), ...out.dock, ...Object.values(out.folders).flatMap((f) => f.items)]);
  for (const id of Object.keys(out.apps)) if (!placed.has(id)) delete out.apps[id];
  return out;
}

function validData(d) {
  return d && typeof d === "object" && d.apps && typeof d.apps === "object" &&
    Array.isArray(d.pages) && d.pages.length >= 1 && d.pages.every(Array.isArray) &&
    Array.isArray(d.dock) && d.folders && typeof d.folders === "object";
}

async function tooManyFails(env, ip) {
  const n = parseInt((await env.NOTE.get("fail:" + ip)) || "0", 10);
  return n >= 8;
}
async function addFail(env, ip) {
  const n = parseInt((await env.NOTE.get("fail:" + ip)) || "0", 10) + 1;
  await env.NOTE.put("fail:" + ip, String(n), { expirationTtl: 900 });
}

function renderPage(data, env) {
  const safe = JSON.stringify(data).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16));
  const cid = env && googleReady(env) ? googleCid(env) : "";
  return APP_HTML.replace("__INIT_DATA__", () => safe).replace("__GOOGLE_CID__", () => cid);
}

const DEFAULT_CONTACT = "인스타그램 DM";

const MANIFEST = {
  name: "다람노트",
  short_name: "다람노트",
  start_url: "/",
  display: "standalone",
  background_color: "#f2f6f2",
  theme_color: "#4f7758",
  icons: [
    { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  ],
};

/* ── 방문 집계 (Durable Object · SQLite) ──
   기기마다 무작위 번호(dn_vid)만 받음. IP·이름 등 개인정보는 저장하지 않음.
   관리자 로그인 기기와 검색 봇은 세지 않음. 날짜는 한국 시각 기준. */
const KST = 9 * 3600e3;
const dayOf = (t = Date.now()) => new Date(t + KST).toISOString().slice(0, 10);
const BOT_RE = /bot|crawl|spider|slurp|preview|scrap|facebookexternalhit|yeti|daum|headless|lighthouse|curl|wget|python|httpclient/i;

export class Stats {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS uniq(day TEXT NOT NULL, vid TEXT NOT NULL, PRIMARY KEY(day, vid));
      CREATE TABLE IF NOT EXISTS seen(vid TEXT PRIMARY KEY, first TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS cnt(day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day, k));`);
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === "/hit") {
      const { vid, k } = await req.json();
      const day = dayOf();
      if (vid) {
        this.sql.exec("INSERT OR IGNORE INTO uniq(day, vid) VALUES (?, ?)", day, vid);
        this.sql.exec("INSERT OR IGNORE INTO seen(vid, first) VALUES (?, ?)", vid, day);
      }
      this.sql.exec("INSERT INTO cnt(day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1", day, k);
      return new Response("ok");
    }
    if (u.pathname === "/stats") {
      const days = Math.min(400, Math.max(1, parseInt(u.searchParams.get("days") || "30", 10) || 30));
      const from = dayOf(Date.now() - (days - 1) * 864e5);
      this.sql.exec("DELETE FROM uniq WHERE day < ?", dayOf(Date.now() - 400 * 864e5));
      const all = (q, ...a) => [...this.sql.exec(q, ...a)];
      return Response.json({
        today: dayOf(), from,
        visitors: all("SELECT day, COUNT(*) AS n FROM uniq WHERE day >= ? GROUP BY day", from),
        fresh: all("SELECT first AS day, COUNT(*) AS n FROM seen WHERE first >= ? GROUP BY first", from),
        counts: all("SELECT day, k, n FROM cnt WHERE day >= ?", from),
        totalVisitors: all("SELECT COUNT(*) AS n FROM seen")[0].n,
        since: [all("SELECT MIN(first) AS d FROM seen")[0].d, all("SELECT MIN(day) AS d FROM uniq")[0].d].filter(Boolean).sort()[0] || null,
      });
    }
    return new Response("없음", { status: 404 });
  }
}
const statsStub = (env) => env.STATS.get(env.STATS.idFromName("main"));
async function addHit(env, vid, k) {
  if (!env.STATS) return;
  await statsStub(env).fetch("https://stats/hit", { method: "POST", body: JSON.stringify({ vid, k }) });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
    const ip = req.headers.get("cf-connecting-ip") || "x";

    // www → 맨 주소로
    if (url.hostname.startsWith("www.")) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }

    // 짧은 주소:  math.daramnote.com → 그 앱 주소로 이동
    const labels = url.hostname.split(".");
    if (labels.length > 2 && !url.hostname.endsWith(".workers.dev")) {
      const slug = labels[0].toLowerCase();
      const base = labels.slice(1).join(".");
      const d = await loadData(env);
      const app = Object.values(d.apps || {}).find((a) => a.slug === slug && a.url);
      // 다람노트 안의 주소(/try/... 등)는 본 도메인 기준으로 바꿈 (하위 도메인에서 다시 돌아오는 것 방지)
      const to = app ? (app.url.startsWith("/") ? "https://" + base + app.url : app.url)
        : "https://" + base + "/?missing=" + encodeURIComponent(slug);
      if (app && ctx && !BOT_RE.test(req.headers.get("user-agent") || "")) ctx.waitUntil(addHit(env, null, "short:" + slug).catch(() => {}));
      return new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });
    }

    if (p === "/" || p === "/index.html" || p === "/admin") {
      const data = publicView(await loadData(env));
      return new Response(renderPage(data, env), {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      });
    }

    if (Object.prototype.hasOwnProperty.call(FILES, p)) {
      const [type, b] = FILES[p];
      const bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
      return new Response(bin, { headers: { "content-type": type, "cache-control": "public, max-age=86400" } });
    }
    // 실제 앱 화면 캡처 (KV 의 shot:<앱>/<파일>, upload_shots.py 로 올림)
    if (p.startsWith("/shot/")) {
      const m = /^\/shot\/([a-z]+\/[0-9]{2}-[st]\.webp)$/.exec(p);
      const bin = m ? await env.NOTE.get("shot:" + m[1], "arrayBuffer") : null;
      if (!bin) return new Response("없는 화면", { status: 404 });
      return new Response(bin, { headers: { "content-type": "image/webp", "cache-control": "public, max-age=86400" } });
    }
    // 실제 화면 둘러보기: 연락처 문구는 관리자 설정(data.contact)에서 넣음
    if (p.startsWith("/try/")) {
      const name = p.slice(5).replace(/\/$/, "");
      if (!Object.prototype.hasOwnProperty.call(TRY, name)) return new Response("없는 페이지", { status: 404 });
      const d = await loadData(env);
      const link = String(d.contactUrl || "");
      const cfg = { contact: String(d.contact || DEFAULT_CONTACT).slice(0, 200), home: "/",
        contactUrl: /^https:\/\/[^\s"'<>]{1,300}$/.test(link) ? link : "" };
      const safe = JSON.stringify(cfg).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16));
      return new Response(TRY[name].replace("__TRY_CFG__", () => safe), {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      });
    }
    if (p.startsWith("/icon/")) {
      const m = /^\/icon\/([a-z0-9-]+)\.webp$/.exec(p);
      const b = m && Object.prototype.hasOwnProperty.call(ICONS, m[1]) ? ICONS[m[1]] : null;
      if (!b) return new Response("없는 아이콘", { status: 404 });
      const bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
      return new Response(bin, { headers: { "content-type": "image/webp", "cache-control": "public, max-age=604800" } });
    }
    if (p === "/manifest.webmanifest") {
      const d = await loadData(env);
      return json({ ...MANIFEST, name: d.title || MANIFEST.name, short_name: d.title || MANIFEST.short_name }, 200,
        { "content-type": "application/manifest+json" });
    }

    if (p === "/wall") {
      const { value, metadata } = await env.NOTE.getWithMetadata(WALL_KEY, "arrayBuffer");
      if (!value) return new Response("not found", { status: 404 });
      return new Response(value, {
        headers: { "content-type": (metadata && metadata.type) || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" },
      });
    }

    /* ── API ─────────────────────────────── */
    if (p === "/api/hit" && req.method === "POST") {
      const text = await req.text();
      if (text.length > 300 || BOT_RE.test(req.headers.get("user-agent") || "")) return new Response(null, { status: 204 });
      let b = {}; try { b = JSON.parse(text); } catch { return new Response(null, { status: 204 }); }
      const vid = String(b.v || ""), k = String(b.k || "");
      if (!/^[a-z0-9]{12,40}$/.test(vid)) return new Response(null, { status: 204 });
      let key = "";
      if (k === "home") key = "view:home";
      else if (/^try:[a-z]{1,20}$/.test(k) && Object.prototype.hasOwnProperty.call(TRY, k.slice(4))) key = "view:" + k;
      else if (/^app:[a-z0-9-]{1,40}$/.test(k)) { const d = await loadData(env); if (d.apps && d.apps[k.slice(4)]) key = k; }
      if (key) await addHit(env, vid, key).catch(() => {});
      return new Response(null, { status: 204 });
    }

    if (p === "/api/data" && req.method === "GET") {
      const d = await loadData(env);
      return json((await isAdmin(req, env)) ? d : publicView(d));
    }

    if (p === "/api/login/google" && req.method === "POST") {
      if (!googleReady(env)) return json({ error: "구글 로그인이 아직 설정되지 않음" }, 400);
      if (await tooManyFails(env, ip)) return json({ error: "로그인 실패가 많아 15분 동안 잠김" }, 429);
      const body = await req.json().catch(() => ({}));
      let email = "";
      try { email = await verifyGoogle(env, body.credential); } catch { return json({ error: "구글 확인 서버에 연결하지 못함 · 잠시 뒤 다시" }, 502); }
      if (!email) { await addFail(env, ip); return json({ error: "관리자로 등록된 구글 계정이 아님" }, 403); }
      const auth = await getAuth(env);
      return json({ token: await makeToken(env, auth.ver) });
    }

    if (p === "/api/login" && req.method === "POST") {
      if (await tooManyFails(env, ip)) return json({ error: "비밀번호를 여러 번 틀려 15분 동안 잠김" }, 429);
      if ((await getAuth(env)).pwOff && googleReady(env)) return json({ error: "비밀번호 로그인이 꺼져 있음 · 구글로 로그인" }, 403);
      const body = await req.json().catch(() => ({}));
      const code = String(body.code || "");
      if (!code || !(await checkCode(env, code))) {
        await addFail(env, ip);
        return json({ error: "비밀번호가 맞지 않음" }, 401);
      }
      const auth = await getAuth(env);
      return json({ token: await makeToken(env, auth.ver) });
    }

    // 여기부터는 관리자만
    if (p.startsWith("/api/")) {
      if (!(await isAdmin(req, env))) return json({ error: "관리자 로그인이 필요함" }, 401);

      if (p === "/api/data" && req.method === "PUT") {
        const text = await req.text();
        if (text.length > MAX_DATA) return json({ error: "저장할 내용이 너무 큼 (아이콘 그림 수를 줄여 주세요)" }, 413);
        let d;
        try { d = JSON.parse(text); } catch { return json({ error: "형식 오류" }, 400); }
        if (!validData(d)) return json({ error: "형식 오류" }, 400);
        d.savedAt = Date.now();
        // 이전 저장본을 백업으로 돌려 보관 (최근 10개)
        const prev = await env.NOTE.get(DATA_KEY);
        if (prev) {
          const list = (await env.NOTE.get("backups", "json")) || [];
          const key = "backup:" + Date.now();
          await env.NOTE.put(key, prev);
          list.unshift({ key, at: Date.now() });
          for (const old of list.splice(BACKUP_MAX)) await env.NOTE.delete(old.key);
          await env.NOTE.put("backups", JSON.stringify(list));
        }
        await env.NOTE.put(DATA_KEY, JSON.stringify(d));
        return json({ ok: true, savedAt: d.savedAt });
      }

      if (p === "/api/backups" && req.method === "GET") {
        return json((await env.NOTE.get("backups", "json")) || []);
      }
      if (p === "/api/backup" && req.method === "GET") {
        const key = url.searchParams.get("key") || "";
        if (!key.startsWith("backup:")) return json({ error: "없음" }, 404);
        const v = await env.NOTE.get(key);
        return v ? new Response(v, { headers: { "content-type": "application/json" } }) : json({ error: "없음" }, 404);
      }
      if (p === "/api/seed" && req.method === "GET") {
        return json(SEED);
      }

      if (p === "/api/stats" && req.method === "GET") {
        if (!env.STATS) return json({ enabled: false });
        const r = await statsStub(env).fetch("https://stats/stats?days=" + encodeURIComponent(url.searchParams.get("days") || "30"));
        const st = await r.json();
        const d = await loadData(env);
        const names = {};
        for (const a of Object.values(d.apps || {})) names[a.id] = a.name;
        return json({ enabled: true, ...st, names });
      }
      if (p === "/api/auth" && req.method === "GET") {
        const auth = await getAuth(env);
        return json({ google: googleReady(env), pwOff: !!auth.pwOff, emails: adminEmails(env).length });
      }
      if (p === "/api/auth" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const auth = await getAuth(env);
        const off = !!body.pwOff;
        if (off && !googleReady(env)) return json({ error: "구글 로그인 설정이 먼저 필요함" }, 400);
        await env.NOTE.put(AUTH_KEY, JSON.stringify({ ...auth, pwOff: off }));
        return json({ ok: true, pwOff: off });
      }
      if (p === "/api/logout-all" && req.method === "POST") {
        const auth = await getAuth(env);
        const next = { ...auth, ver: (auth.ver || 1) + 1 };
        await env.NOTE.put(AUTH_KEY, JSON.stringify(next));
        return json({ token: await makeToken(env, next.ver) });
      }

      if (p === "/api/password" && req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const code = String(body.code || "");
        if (code.length < 4) return json({ error: "비밀번호는 4자 이상" }, 400);
        const auth = await getAuth(env);
        const salt = b64url(crypto.getRandomValues(new Uint8Array(16)));
        const next = { ver: (auth.ver || 1) + 1, salt, hash: await sha256hex(salt + ":" + code), pwOff: !!auth.pwOff };
        await env.NOTE.put(AUTH_KEY, JSON.stringify(next));
        return json({ token: await makeToken(env, next.ver) });
      }

      if (p === "/api/wall" && req.method === "PUT") {
        const type = req.headers.get("content-type") || "image/jpeg";
        if (!/^image\/(jpeg|png|webp)$/.test(type)) return json({ error: "그림 파일만 가능" }, 400);
        const buf = await req.arrayBuffer();
        if (buf.byteLength > MAX_WALL) return json({ error: "그림이 너무 큼" }, 413);
        await env.NOTE.put(WALL_KEY, buf, { metadata: { type } });
        return json({ ok: true, v: Date.now() });
      }

      return json({ error: "없는 주소" }, 404);
    }

    return new Response("페이지를 찾을 수 없음", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};
