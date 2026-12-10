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


/* ── 활용 가이드 · 소개 · 개인정보처리방침 · 문의하기 · SEO (SSR · 다람노트 OS 크림·브라운 + 다크모드) ── */
const SITE_URL = "https://daramnote.com";
const DOC_UPDATED = "2026-12-10";
const ROBOTS_TXT = "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: https://daramnote.com/sitemap.xml\n";
const DOC_GUIDES = [
  {
    slug: "daramnote-getting-started", cat: "시작 · 세팅", icon: "🌿", read: "4분",
    short: "다람노트 시작 가이드",
    title: "다람노트 100% 활용 가이드: 초등 교실 디지털 앱 허브 시작하기",
    summary: "학습·학급·게임 3대 영역 구성부터 빠른 검색, 즐겨찾기, 홈 화면 추가까지 다람노트를 교실 첫 화면으로 쓰는 방법을 정리했습니다.",
    apps: [["글쓰기 거울","/icon/geulssugi.webp","https://geul.daramnote.com"],["도구상자","/icon/tool.webp","https://tool.daramnote.com"],["교실ON","/icon/classon.webp","https://classon.daramnote.com"],["다람연산 둘러보기","/icon/daram.webp","/try/math"]],
    body: `<p>교실에서 디지털 기기를 꺼낼 때마다 매번 긴 주소를 칠판에 적거나 QR코드를 새로 띄우는 일은 생각보다 많은 수업 시간을 빼앗습니다. <strong>다람노트(daramnote.com)</strong>는 초등 교실에서 자주 쓰는 학습 도구, 학급 운영 웹앱, 교육용 미니게임을 한곳에 모아 학생과 선생님 모두 <strong>주소 하나만 외우면 바로 수업에 들어갈 수 있도록</strong> 만든 교실 전용 앱 허브입니다.</p>
<h2>1. 다람노트 3대 카테고리 구성 한눈에 보기</h2>
<p>다람노트 홈 화면은 수업 목적에 따라 크게 세 가지 영역과 세부 기능으로 나뉘어 있습니다. 왼쪽 접이식 카테고리 바를 통해 필요한 영역만 빠르게 골라 볼 수 있습니다.</p>
<table><thead><tr><th>카테고리</th><th>세부 기능 그룹</th><th>주요 활용 시간</th></tr></thead><tbody>
<tr><td><strong>📚 학습</strong></td><td>국어·문해력, 영어·외국어, 코딩·디지털, 기록·습관</td><td>아침활동, 교과 수업, 자기주도 복습</td></tr>
<tr><td><strong>🏫 학급</strong></td><td>학급 운영·소통, 수업 활동·참여, 제작·문서 도구, 교과·탐구</td><td>조회·종례, 토의·발표, 과제 제출</td></tr>
<tr><td><strong>🎮 게임</strong></td><td>보드·두뇌·퍼즐, 액션·아케이드, 전략·방어·모험, 경영·키우기</td><td>쉬는시간, 창체 활동, 학급 보상</td></tr>
</tbody></table>
<h2>2. 학생과 선생님이 꼭 알아두면 좋은 기본 기능 4가지</h2>
<h3>① 상단 빠른 검색(/)으로 2초 만에 앱 찾기</h3>
<p>앱이 50여 개가 넘다 보니 처음 들어온 학생은 원하는 아이콘을 한참 찾기도 합니다. 상단 검색창이나 단축키 <code>/</code>를 눌러 <code>한자</code>, <code>타자</code>, <code>체스</code>처럼 두 글자만 입력하면 즉시 결과가 걸러집니다.</p>
<h3>② 즐겨찾기(☆)와 대표 앱 모음 활용</h3>
<p>매일 반복해서 여는 핵심 도구인 <strong>도구상자</strong>, <strong>탐수학</strong>, 그리고 실제 수업 화면을 미리 살펴볼 수 있는 <strong>다람연산·학급은행 둘러보기</strong>는 상단 대표 앱 모음에 배치되어 있습니다. 자주 쓰는 앱은 별표(☆)를 눌러 즐겨찾기 탭에 따로 모아 둘 수도 있습니다.</p>
<h3>③ 왼쪽 카테고리 바 접고 펼치기 &amp; 다크 모드</h3>
<p>수업 중 전자칠판이나 태블릿 화면을 넓게 쓰고 싶을 때는 왼쪽 카테고리 바 상단의 <strong>닫기(✕)</strong> 버튼이나 상단 <strong>☰</strong> 버튼으로 깔끔하게 접고 펼 수 있으며, 눈이 피곤한 환경에서는 다크 모드로 전환해 사용할 수 있습니다.</p>
<h3>④ 태블릿·크롬북 홈 화면에 앱처럼 추가하기</h3>
<p>다람노트는 웹 앱 매니페스트(PWA)를 지원합니다. 크롬이나 사파리 브라우저에서 <strong>‘홈 화면에 추가’</strong>를 한 번만 해두면 다음부터는 주소 입력 없이 아이콘을 눌러 바로 열 수 있습니다.</p>
<h2>3. 학기 초 첫 주 교실 도입 추천 루틴</h2>
<ul><li><strong>1일 차 (접속 익히기):</strong> 크롬북·태블릿 브라우저 시작 페이지나 북마크 바 맨 앞에 <code>daramnote.com</code>을 고정합니다.</li><li><strong>2~3일 차 (아침활동 연결):</strong> <em>오늘의 한자</em>, <em>매일 어휘</em>, <em>하루 한 장</em> 중 우리 반에 맞는 1~2개 앱을 골라 10분 루틴을 시작합니다.</li><li><strong>4~5일 차 (학급 운영 정착):</strong> <em>다했숲</em>으로 과제 완료 현황을 확인하고, <em>마이크</em>·<em>라운드 좋아요</em> 같은 참여 도구를 수업 중간에 섞어 봅니다.</li></ul>
<div class="callout"><strong>운영 팁:</strong> 모든 앱은 새 탭으로 열리므로 활동을 마친 뒤 탭만 닫으면 다시 다람노트 홈 화면으로 돌아옵니다.</div>`
  },
  {
    slug: "korean-literacy-apps", cat: "교과 학습", icon: "🪞", read: "8분",
    short: "국어·문해력 앱 활용법",
    title: "초등 국어·문해력 앱 4종 비교 및 아침활동 활용법",
    summary: "매일 어휘, 오늘의 한자, 글쓰기 거울, 수담의 실제 기능을 비교하고, 아침 10분 문해력 루틴과 6학년 주장하는 글 2차시 적용 예시, 자주 묻는 질문을 정리했습니다.",
    apps: [["글쓰기 거울","/icon/geulssugi.webp","https://geul.daramnote.com"],["오늘의 한자","/icon/hanja.webp","https://hanja.daramnote.com"],["매일 어휘","/icon/vocab40.webp","https://word.daramnote.com"],["수담","/icon/sudam.webp","https://sudam.daramnote.com"]],
    body: `<p>초등 시기의 문해력은 국어 과목만의 일이 아닙니다. 수학 문장제를 읽는 힘, 사회·과학의 개념어를 이해하는 힘이 모두 낱말과 문장을 다루는 능력에서 나옵니다. 그런데 매일 긴 독해 문제집을 풀게 하면 아이들은 금세 지칩니다. 다람노트의 문해력 앱 4종은 <strong>하루 5~15분</strong>처럼 짧은 시간을 꾸준히 쌓도록 만든 도구입니다. 이 글에서는 앱별 실제 기능을 비교하고, 아침활동 루틴과 6학년 글쓰기 단원 적용 예시를 정리합니다.</p>
<h2>1. 문해력 앱 4종 한눈에 비교하기</h2>
<table><thead><tr><th>앱 이름</th><th>기르는 힘</th><th>권장 시간</th><th>핵심 기능</th></tr></thead><tbody>
<tr><td><strong>📖 매일 어휘</strong></td><td>기초 어휘 · 문맥 활용</td><td>5~10분</td><td>학년별 단계, 뜻 고르기·빈칸 채우기·비슷한 말 문제, 오답 노트</td></tr>
<tr><td><strong>漢 오늘의 한자</strong></td><td>한자어 · 개념어 이해</td><td>5분</td><td>뜻과 음, 글자 모양의 유래, 예시 낱말, 오늘·내일·모레 복습</td></tr>
<tr><td><strong>🪞 글쓰기 거울</strong></td><td>계획 · 초고 · 고쳐 쓰기</td><td>20~40분</td><td>9가지 글 갈래, 갈래별 계획 질문과 점검표, 갈래 도장판</td></tr>
<tr><td><strong>💬 수담</strong></td><td>근거를 들어 말하기</td><td>10~15분</td><td>수학 토의방, 주장과 근거 쓰기, 교사의 반례 카드</td></tr>
</tbody></table>
<p>네 앱 모두 회원가입이 없고 학생 실명을 받지 않습니다. 이름이 필요한 곳에는 별명이나 번호를 씁니다.</p>
<h2>2. 앱별로 알아 두면 좋은 점</h2>
<h3>매일 어휘 — 반 전체가 같은 낱말을 공부함</h3>
<p>학생은 처음에 자기 단계(초등 1~6학년, 중·고등)를 고르고, 하루에 몇 개를 할지 정합니다. 같은 단계의 학생은 그날 같은 낱말을 받습니다. 그래서 아침활동 뒤 "오늘 나온 낱말 중 하나로 문장 만들기"처럼 학급 전체 활동으로 이어 가기 좋습니다. 틀린 낱말은 오답 노트에 모였다가 다음 확인 문제에 다시 나옵니다. 다른 기기에서 이어 할 때는 6자리 코드를 씁니다.</p>
<h3>오늘의 한자 — 개념어의 뜻을 짐작하는 힘</h3>
<p>교과서 개념어의 상당수는 한자어입니다. 사회·과학 단원을 시작하기 전에 관련 한자를 먼저 짚어 주면 낯선 낱말의 뜻을 스스로 짐작하는 힘이 생깁니다. 예를 들어 '생산·소비', '기온·습도', '민주·자치' 같은 낱말입니다. 앱이 오늘·내일·모레 복습할 글자를 알려 주므로, 교사는 칠판 한쪽에 '오늘의 한자어 1개'만 적어 두면 됩니다.</p>
<h3>글쓰기 거울 — 쓰고 끝내지 않게 하는 장치</h3>
<p>주장하는 글, 설명하는 글, 체험 감상 글, 매체로 표현하는 글, 이야기 쓰기, 시 쓰기, 독서 감상문, 요약하는 글, 기사문 쓰기의 9가지 갈래를 다룹니다. 갈래를 고르면 계획 질문과 점검표가 그 갈래에 맞게 바뀝니다. 계획하기 → 초고 쓰기 → 거울 피드백 → 돌아보기의 4단계를 차례로 거치기 때문에, 한 번 쓰고 바로 내는 습관을 자연스럽게 바꿀 수 있습니다. 거울 피드백은 잘한 점, 다시 볼 곳, 생각해 볼 질문을 색깔 카드로 나눠 보여 줍니다.</p>
<h3>수담 — 국어 밖에서 기르는 '근거 쓰기'</h3>
<p>수담은 수학 수업용 토의 도구입니다. 학생은 방 번호로 들어와 주장과 그 까닭을 함께 씁니다. 교사가 반례 카드를 내밀면 학생은 자기 근거를 다시 살펴야 합니다. 국어에서 배운 '주장과 근거' 쓰기를 수학 시간에 한 번 더 연습하는 셈입니다.</p>
<h2>3. 아침 10분 문해력 주간 루틴 예시</h2>
<ul><li><strong>월·수요일 — 매일 어휘 + 오늘의 한자:</strong> 5분 동안 오늘의 낱말 문제를 풀고, 헷갈린 낱말 1개를 공책에 적어 짧은 문장을 만듭니다.</li><li><strong>화·목요일 — 한 문단 생각 쓰기:</strong> 아침 주제(예: '우리 반에 꼭 필요한 약속')에 대해 주장 1문장과 근거 2문장을 씁니다.</li><li><strong>금요일 — 글쓰기 거울로 고쳐 쓰기:</strong> 한 주 동안 쓴 글 하나를 골라 점검표로 비춰 보고 두 곳 이상 고칩니다.</li></ul>
<h2>4. 6학년 '주장하는 글' 단원 적용 예시 (2차시)</h2>
<p>아래는 글쓰기 거울을 단원 마무리 활동에 넣는 흐름의 예시입니다. 학급 사정에 맞게 시간을 조절하면 됩니다.</p>
<ol><li><strong>1차시 앞 10분 — 함께 계획하기:</strong> 칠판에 주제를 하나 정하고, 글쓰기 거울의 계획 질문(읽는 사람, 쓰는 까닭, 주장, 근거)을 화면에 띄워 학급 전체가 함께 답해 봅니다.</li><li><strong>1차시 나머지 — 혼자 초고 쓰기:</strong> 학생마다 자기 주제를 골라 계획 질문에 답한 뒤 초고를 씁니다. "처음부터 완벽하게"보다 "끝까지 쓰기"를 목표로 안내합니다.</li><li><strong>2차시 앞 15분 — 거울 점검:</strong> 갈래별 점검표로 자기 글을 비춰 보고 최소 두 곳을 고칩니다. 짝과 화면을 바꿔 서로의 점검표를 확인하는 방법도 좋습니다.</li><li><strong>2차시 나머지 — 발표와 돌아보기:</strong> 고친 글을 발표하고, 무엇을 왜 고쳤는지 한 문장으로 적습니다. 완성한 학생은 갈래 도장을 받습니다.</li></ol>
<p>학생이 <strong>"선생님께 보여주기"</strong>를 누르면 글이 전체 화면으로 크게 뜹니다. 교사는 순회하며 바로 확인할 수 있고, 글을 모아야 할 때는 "파일로 내보내기"로 받으면 됩니다.</p>
<h2>5. 자주 묻는 질문</h2>
<h3>태블릿이나 크롬북에서도 되나요?</h3>
<p>네. 네 앱 모두 설치 없이 웹 브라우저에서 열립니다. 짧은 주소(예: geul.daramnote.com, word.daramnote.com)를 칠판에 적어 두면 학생이 바로 들어옵니다.</p>
<h3>학생 기록은 어디에 남나요?</h3>
<p>글쓰기 거울의 글은 그 기기의 브라우저에 저장됩니다. 다만 거울 피드백을 받을 때는 글 내용이 다람노트의 AI 서버로 보내져 피드백을 만들고, 서버에 연결되지 않으면 기기 안의 규칙으로 피드백합니다. 오늘의 한자 진도도 기기에 저장되며, 선생님이 만든 학급 계정에 연결하면 다른 기기에서 이어 할 수 있습니다. 매일 어휘는 학습 기록을 서버에 두되, 실명 대신 별명과 기기 코드로 학생을 구분합니다. 글에 실명이나 연락처를 쓰지 않도록 미리 안내하고, 공용 기기라면 같은 학생이 같은 기기를 쓰도록 자리를 정해 두는 편이 좋습니다.</p>
<h3>문해력이 낮은 학생도 따라올 수 있나요?</h3>
<p>매일 어휘는 학생이 자기 단계와 하루 양을 직접 고르므로 수준 차이가 큰 학급에서도 쓸 수 있습니다. 글쓰기 거울은 계획 질문에 답하는 것만으로 글의 뼈대가 생기므로, 무엇을 써야 할지 막막한 학생에게 특히 도움이 됩니다.</p>`
  },
  {
    slug: "english-speaking-routine", cat: "교과 학습", icon: "🗣️", read: "4분",
    short: "영어·외국어 연습 루틴",
    title: "매일 10분 초등 영어·외국어 말하기·단어 연습 루틴",
    summary: "매일 영단어, 말하는 영어, 말하는 중국어 앱을 활용해 눈으로만 보는 암기에서 벗어나 직접 소리 내어 익히는 교실·가정 루틴을 소개합니다.",
    apps: [["매일 영단어","/icon/engvoca.webp","https://voca.daramnote.com"],["말하는 영어","/icon/opic.webp","https://opic.daramnote.com"],["말하는 중국어","/icon/chin.webp","https://chinese.daramnote.com"]],
    body: `<p>초등 영어 수업에서 가장 아쉬운 점은 20~30명이 함께 있는 교실에서 학생 한 명이 실제로 소리 내어 영어 문장을 말해 볼 기회가 매우 적다는 것입니다. 다람노트의 <strong>영어·외국어 영역</strong>에 포함된 <em>매일 영단어</em>, <em>말하는 영어</em>, <em>말하는 중국어</em>는 학생 각자가 자기 기기 앞에서 부담 없이 듣고 따라 말하며 어휘와 발화량을 늘릴 수 있도록 구성되어 있습니다.</p>
<h2>1. 외국어 앱 3종의 역할과 차이</h2>
<table><thead><tr><th>앱 이름</th><th>주요 훈련</th><th>추천 활용 상황</th></tr></thead><tbody>
<tr><td><strong>🔤 매일 영단어</strong></td><td>핵심 영단어 뜻·철자 반복</td><td>아침 5분 단어 퀴즈, 단원 도입 전 예습</td></tr>
<tr><td><strong>🗣️ 말하는 영어</strong></td><td>질문 듣고 영어로 대답하기</td><td>영어 전담 수업 보조, 방과 후 말하기 숙제</td></tr>
<tr><td><strong>🀄 말하는 중국어</strong></td><td>기초 중국어 표현·성조 따라 말하기</td><td>다문화·제2외국어 체험, 방과 후 흥미 활동</td></tr>
</tbody></table>
<h2>2. 교실·가정에서 바로 쓰는 10분 3단계 루틴</h2>
<ol><li><strong>1단계 — 3분 단어 워밍업 (매일 영단어):</strong> 오늘 익힐 단어 5~10개를 확인하고 뜻을 맞혀 봅니다. 틀린 단어는 소리 내어 두 번 읽어 봅니다.</li><li><strong>2단계 — 5분 소리 내어 말하기 (말하는 영어):</strong> 짧은 질문이나 상황 표현을 듣고 멈추지 않고 한 문장 이상 입 밖으로 말해 봅니다. 완벽한 문법보다 <em>핵심 단어를 넣어 끝까지 말하는 습관</em>이 먼저입니다.</li><li><strong>3단계 — 2분 짝 활동 또는 정리:</strong> 옆 친구와 오늘 연습한 표현 중 가장 기억에 남는 한 문장만 주고받으며 마무리합니다.</li></ol>
<h2>3. 교실에서 말하기 앱을 쓸 때 꼭 점검할 체크리스트</h2>
<ul><li><strong>이어폰·헤드셋 준비:</strong> 교실 전체가 동시에 말하기 연습을 하면 소리가 겹쳐 음성 인식이 흔들릴 수 있으므로 개인 이어폰 사용을 권장합니다.</li><li><strong>브라우저 마이크 권한 허용:</strong> 처음 실행할 때 주소창 왼쪽에 뜨는 <em>마이크 사용 허용</em> 팝업을 허용해야 하며, 차단했다면 주소창 자물쇠 아이콘에서 권한을 ‘허용’으로 바꾼 뒤 새로고침합니다.</li><li><strong>조용한 학생을 위한 배려:</strong> 처음에는 작은 목소리로 또박또박 읽어도 충분하다고 안내해 주면 심리적 장벽이 크게 낮아집니다.</li></ul>
<div class="callout"><strong>가정 연계 팁:</strong> 짧은 주소(<code>voca.daramnote.com</code>, <code>opic.daramnote.com</code>)를 알림장에 적어 보내면 별도 설치나 회원가입 없이 집에서도 5분 만에 복습할 수 있습니다.</div>`
  },
  {
    slug: "coding-typing-class", cat: "교과 학습", icon: "🧩", read: "5분",
    short: "타자·코딩 수업 가이드",
    title: "초등 타자·블록코딩·바이브코딩 단계별 수업 운영 가이드",
    summary: "타닥타닥 타자, 다람코딩, 다람바이브 3개 앱을 학년과 수준에 맞게 연결해 40분 디지털 기초 수업을 구성하는 방법을 정리했습니다.",
    apps: [["타닥타닥 타자","/icon/typing.webp","https://typing.daramnote.com"],["다람코딩","/icon/coding.webp","https://coding.daramnote.com"],["다람바이브","/icon/vibe.webp","https://vibe.daramnote.com"]],
    body: `<p>실과 소프트웨어 교육이나 창의적 체험활동에서 디지털 수업을 진행하다 보면 학생 간 기기 숙련도 차이가 커서 수업을 맞추기가 쉽지 않습니다. 다람노트의 <strong>코딩·디지털 영역</strong>은 <em>타닥타닥 타자 → 다람코딩 → 다람바이브</em>의 3단계 사다리로 수준별 수업을 자연스럽게 이어 줍니다.</p>
<h2>1. 3단계 디지털 기초 역량 로드맵</h2>
<table><thead><tr><th>단계</th><th>앱 이름</th><th>핵심 목표</th><th>추천 학년·수준</th></tr></thead><tbody>
<tr><td><strong>1단계 · 입력 기초</strong></td><td>⌨️ 타닥타닥 타자</td><td>한글·영문 자판 익히기, 정확도 중심 타자 습관</td><td>3~6학년 디지털 입문</td></tr>
<tr><td><strong>2단계 · 논리 사고</strong></td><td>🧩 다람코딩</td><td>순차·반복·조건 개념을 블록·미션으로 체험</td><td>4~6학년 SW 기초</td></tr>
<tr><td><strong>3단계 · AI 창작</strong></td><td>✨ 다람바이브</td><td>자연어로 아이디어를 설명하며 결과물 만들어 보기</td><td>5~6학년 프로젝트·심화</td></tr>
</tbody></table>
<h2>2. 40분 수업 차시 구성 예시</h2>
<ul><li><strong>도입 (5분) — 타닥타닥 타자 워밍업:</strong> 속도 경쟁보다 <em>오타 줄이기(정확도 90% 이상)</em>를 목표로 두면 바른 타자 습관이 잡힙니다.</li><li><strong>전개 (25분) — 수준별 코딩 활동:</strong> 기본 과제인 <em>다람코딩</em> 미션을 해결하면서 알고리즘 흐름을 익히고, 심화 학생은 <em>다람바이브</em>로 이동해 스스로 기획한 아이디어를 문장으로 구체화해 봅니다.</li><li><strong>정리 (10분) — 시행착오 나누기:</strong> 잘 된 결과물뿐 아니라 “어디서 막혔고 어떻게 고쳤는지(디버깅 경험)”를 한 가지씩 발표하면 문제 해결력이 깊어집니다.</li></ul>
<h2>3. 바이브코딩(AI 활용 제작) 수업에서 강조할 3가지 원칙</h2>
<h3>① 원하는 것을 구체적으로 말로 정리하기</h3>
<p>“재미있는 게임 만들어 줘” 대신 “30초 안에 떨어지는 사과를 바구니로 받는 게임, 점수가 10점 오를 때마다 속도가 빨라지게”처럼 조건을 쪼개어 설명하는 연습이 핵심입니다.</p>
<h3>② 한 번에 완성하려 하지 않고 조금씩 고치기</h3>
<p>처음 나온 결과물을 실행해 보며 불편한 점 1가지를 찾아 수정 요청을 해 보는 반복 과정이 사고력을 키웁니다.</p>
<h3>③ 개인정보 입력 금지 안내</h3>
<p>어떤 디지털 창작 활동에서도 학생 실명, 전화번호, 학교·학급의 민감한 개인정보는 입력하지 않고 별명이나 예시 데이터를 사용하도록 약속합니다.</p>`
  },
  {
    slug: "classroom-management-tools", cat: "학급 운영", icon: "🏫", read: "5분",
    short: "학급경영 도구 조합",
    title: "학급경영 디지털 도구 조합: 교실ON·다했숲·다람가든·시간표 활용법",
    summary: "아침 등교부터 수업 중 과제 체크, 긍정적 학급 보상, 시간표 확인까지 하루 일과에 맞춰 다람노트 학급 앱을 연결하는 실전 루틴입니다.",
    apps: [["교실ON","/icon/classon.webp","https://classon.daramnote.com"],["다했숲","/icon/daheat.webp","https://daheat.daramnote.com"],["다람가든","/icon/garden.webp","https://garden.daramnote.com"],["교실 꾸미기","/icon/classdeco.webp","https://deco.daramnote.com"]],
    body: `<p>학급을 운영하다 보면 “선생님, 오늘 준비물이 뭐예요?”, “누가 과제 안 냈어요?”, “지금 몇 교시예요?” 같은 반복 질문에 하루 에너지의 상당 부분을 쓰게 됩니다. 교실 앞 화면(전자칠판·TV)에 필요한 정보를 시각적으로 정리해 두면 학생이 스스로 확인하고 움직이는 자치 습관이 생깁니다.</p>
<h2>1. 하루 학급 일과별 도구 매칭표</h2>
<table><thead><tr><th>시간대</th><th>추천 도구</th><th>교실 활용 장면</th></tr></thead><tbody>
<tr><td><strong>등교 · 아침조회</strong></td><td>📡 교실ON · 🗓️ 시간표</td><td>오늘 일정, 전담 시간표, 아침 안내사항을 큰 화면에 상시 게시</td></tr>
<tr><td><strong>수업 · 과제 제출</strong></td><td>🌳 다했숲</td><td>학습지·태블릿 과제를 마친 학생이 스스로 체크해 진행률 시각화</td></tr>
<tr><td><strong>칭찬 · 공동 목표</strong></td><td>🌷 다람가든 · 🏫 교실 꾸미기</td><td>학급 약속을 지킬 때마다 꽃을 피우고 공간을 함께 가꾸는 긍정 보상</td></tr>
<tr><td><strong>하교 · 하루 정리</strong></td><td>📔 하루 한 장 · ⏳ 타임머신 하루</td><td>오늘 잘한 점과 내일 준비물을 짧게 회고하며 차분하게 마무리</td></tr>
</tbody></table>
<h2>2. ‘다했숲’으로 과제 확인 스트레스 줄이기</h2>
<p>모둠 활동이나 개별 학습지를 진행할 때 선생님이 일일이 돌아다니며 완료 여부를 묻지 않아도 됩니다. <em>다했숲</em>을 화면에 띄워 두고 끝난 학생이 자기 번호를 누르게 하면, 선생님은 아직 진행 중인 학생에게 더 집중해서 개별 지도를 할 수 있습니다. 숲이 채워지는 시각적 피드백 덕분에 학생들도 마무리 속도가 빨라집니다.</p>
<h2>3. 개인 경쟁보다 ‘우리 반 함께 키우기’ (다람가든 · 교실 꾸미기)</h2>
<p><em>다람가든</em>과 <em>교실 꾸미기</em>처럼 <strong>반 전체가 공동의 목표를 향해 정원과 교실을 가꾸는 구조</strong>를 활용하면 “서로 챙겨서 다 같이 해내자”는 협력 분위기가 자연스럽게 만들어집니다.</p>
<h2>4. 실제 수업용 확장 앱 미리 둘러보기</h2>
<ul><li><a href="/try/bank"><strong>학급은행 실제 화면 둘러보기</strong></a> — 출근·직업·주급·세금·저축·주식까지 교실 경제 활동 전체 흐름 확인</li><li><a href="/try/math"><strong>다람연산 실제 화면 둘러보기</strong></a> — 단원별 연산, 오답 원인 자동 분석, 교사용 진도·학습 분석 화면 확인</li><li><a href="/try/idea"><strong>아이디어 보드 실제 화면 둘러보기</strong></a> — 실시간 글·그림·파일 공유와 공지·잠금 관리 기능 확인</li></ul>`
  },
  {
    slug: "interactive-class-activities", cat: "학급 운영", icon: "💡", read: "5분",
    short: "토의·발표 참여 도구",
    title: "학생 모두가 참여하는 토의·발표 수업 도구 5종 활용 지침",
    summary: "아이디어 보드, 마인드맵, 사실 확인 노트, 라운드 좋아요, 마이크를 연결해 소극적인 학생도 목소리를 내는 참여형 수업 흐름을 설계합니다.",
    apps: [["아이디어 보드 둘러보기","/icon/idea.webp","/try/idea"],["마인드맵","/icon/mindmap.webp","https://mindmap.daramnote.com"],["사실 확인 노트","/icon/factcheck.webp","https://fact.daramnote.com"],["라운드 좋아요","/icon/vote.webp","https://vote.daramnote.com"],["마이크","/icon/mic.webp","https://mic.daramnote.com"]],
    body: `<p>발표 시간에 손을 드는 학생은 늘 정해져 있기 마련입니다. 말로 바로 발표하기를 부담스러워하는 학생도 먼저 글이나 그림으로 생각을 정리할 시간을 주면 훨씬 풍성한 의견을 냅니다. 다람노트의 <strong>수업 활동·참여 영역</strong> 도구들을 순서대로 엮으면 한 차시 토의·탐구 수업이 매끄럽게 흘러갑니다.</p>
<h2>1. 참여형 수업 4단계 워크플로우</h2>
<ol><li><strong>1단계 · 생각 펼치기 (마인드맵 / 아이디어 보드):</strong> 주제를 던진 뒤 5분간 떠오르는 키워드를 <em>마인드맵</em>으로 가지치기하거나 <em>아이디어 보드</em>에 글·그림 카드로 올립니다.</li><li><strong>2단계 · 근거 검증하기 (사실 확인 노트):</strong> 사회·과학 탐구나 미디어 리터러시 수업에서는 기사나 주장이 ‘사실’인지 ‘의견’인지, 출처가 믿을 만한지 <em>사실 확인 노트</em>에 정리해 봅니다.</li><li><strong>3단계 · 의견 모으기 (라운드 좋아요):</strong> 여러 모둠의 제안이나 학급 안건에 대해 <em>라운드 좋아요</em>로 공감을 표시하며 자연스럽게 우선순위를 좁혀 갑니다.</li><li><strong>4단계 · 발표 및 정리 (마이크):</strong> 최종 정리된 내용을 대표 학생이 발표할 때 <em>마이크</em> 도구를 보조로 활용해 집중도를 높이고 핵심 결론을 공유합니다.</li></ol>
<h2>2. 미디어 리터러시 수업에서 ‘사실 확인 노트’ 활용하기</h2>
<ul><li><strong>누가 말했는가?</strong> — 공공기관·전문가·언론사인지, 출처가 불분명한 익명 글인지 구분하기</li><li><strong>근거가 있는가?</strong> — 날짜, 통계, 실제 자료가 함께 제시되어 있는지 확인하기</li><li><strong>다른 곳에서도 같은 내용인가?</strong> — 최소 두 곳 이상의 신뢰할 수 있는 자료와 교차 확인하기</li></ul>
<h2>3. 디지털 토의 시 지켜야 할 학급 약속 3가지</h2>
<div class="callout">1) 친구의 생각 카드에 장난 댓글이나 비방 표현을 쓰지 않습니다.<br>2) 좋아요·투표는 친한 친구 기준이 아니라 ‘근거가 탄탄한 생각’ 기준으로 누릅니다.<br>3) 다른 사람의 글이나 자료를 인용할 때는 꼭 출처를 밝힙니다.</div>`
  },
  {
    slug: "teacher-document-tools", cat: "학급 운영", icon: "📄", read: "4분",
    short: "문서·사진·e북 제작 팁",
    title: "설치 없이 브라우저에서 바로 쓰는 교실 문서·사진·e북 제작 도구 가이드",
    summary: "PDF 편집기, 사진 편집실, e북 공방, 안전교육 문구 도구를 활용해 학교 PC 보안 환경에서도 설치 없이 수업 자료와 학급 결과물을 만드는 방법입니다.",
    apps: [["PDF 편집기","/icon/pdf.webp","https://pdf.daramnote.com"],["사진 편집실","/icon/photo.webp","https://photo.daramnote.com"],["e북 공방","/icon/ebook.webp","https://ebook.daramnote.com"],["안전교육 문구","/icon/safety.webp","https://safety.daramnote.com"]],
    body: `<p>학교 교실 PC나 학생용 크롬북은 보안 정책상 새 프로그램을 마음대로 설치하기 어려운 경우가 많습니다. 이럴 때 웹 브라우저에서 바로 열리는 무설치 제작 도구를 알아두면 수업 자료 준비와 학생 작품 정리 시간을 크게 아낄 수 있습니다.</p>
<h2>1. 제작·문서 도구 4종 핵심 활용처</h2>
<table><thead><tr><th>앱 이름</th><th>이런 작업에 딱 맞아요</th><th>실무 팁</th></tr></thead><tbody>
<tr><td><strong>📄 PDF 편집기</strong></td><td>학습지 여러 장 합치기, 필요한 쪽만 추출, 순서 바꾸기</td><td>수업 전 인쇄할 쪽만 골라 새 PDF로 저장하면 종이 낭비를 줄일 수 있음</td></tr>
<tr><td><strong>📷 사진 편집실</strong></td><td>학급 활동 사진 자르기, 크기 줄이기, 민감 부분 가리기</td><td>알림장·학급 게시판 업로드 전 얼굴 모자이크·개인정보 확인 필수</td></tr>
<tr><td><strong>📚 e북 공방</strong></td><td>학생 글·그림을 모아 디지털 책(학급 문집)으로 엮기</td><td>학기 말 프로젝트 산출물이나 독서 감상문 모음집 제작에 유용</td></tr>
<tr><td><strong>🦺 안전교육 문구</strong></td><td>매일 5분 안전교육·계기교육 안내 문구 빠르게 복사</td><td>교통·미세먼지·계절별 안전 수칙을 조회·종례 안내에 바로 반영</td></tr>
</tbody></table>
<h2>2. 학생 작품 ‘학급 e북’ 만들기 3단계</h2>
<ol><li><strong>작품 모으기:</strong> 학생들이 <em>글쓰기 거울</em>로 퇴고한 글이나 직접 그린 그림을 사진으로 찍어 모아 둡니다.</li><li><strong>사진 정리하기:</strong> <em>사진 편집실</em>에서 기울어진 그림을 깔끔하게 자르고, 작품 귀퉁이의 실명이나 불필요한 배경이 노출되지 않도록 다듬습니다.</li><li><strong>책으로 엮기:</strong> <em>e북 공방</em>에 표지와 학생별 페이지를 차례대로 배치해 한 권의 디지털 문집으로 완성합니다.</li></ol>
<h2>3. 교실 사진·문서 다룰 때 꼭 지킬 개인정보·저작권 주의사항</h2>
<ul><li><strong>초상권 및 이름표 가리기:</strong> 학급 행사 사진을 외부에 공유해야 할 때는 학생 얼굴·명찰·칠판 속 학급 코드가 노출되지 않도록 사전에 가려 주세요.</li><li><strong>공공·무료 글꼴과 이미지 사용:</strong> 수업 자료에 넣는 그림이나 폰트는 교육 목적 사용이 허용된 라이선스인지 확인하는 습관이 중요합니다.</li></ul>`
  },
  {
    slug: "educational-games-guide", cat: "교과 학습", icon: "♟️", read: "5분",
    short: "교육용 게임 운영 지침",
    title: "쉬는시간·창체 시간 교육용 보드게임·미니게임 운영 지침",
    summary: "체스·장기·오목·루미큐브 같은 두뇌 보드게임부터 친환경 농업·자원 에너지 탐구 게임까지, 학급에서 건전하게 활용하는 규칙과 추천 목록을 정리했습니다.",
    apps: [["어린이 체스","/icon/sq-chess.webp","https://chess.daramnote.com"],["오목 대회","/icon/sq-omok.webp","https://omok.daramnote.com"],["친환경 농업","/icon/eco.webp","https://eco.daramnote.com"],["자원·에너지","/icon/energy.webp","https://energy.daramnote.com"],["무역왕 항해기","/icon/trade.webp","https://trade.daramnote.com"]],
    body: `<p>다람노트의 <strong>게임 카테고리</strong>는 단순히 시간을 때우는 자극적인 오락 사이트가 아니라, 초등 교실의 쉬는시간·비 오는 날 실내 놀이·창의적 체험활동·교과 탐구 보상으로 안심하고 열 수 있는 건전한 웹게임들로 구성되어 있습니다. 외부 유해 링크 없이 브라우저에서 바로 실행되는 것이 가장 큰 장점입니다.</p>
<h2>1. 목적별 추천 게임 분류</h2>
<table><thead><tr><th>목적</th><th>추천 앱</th><th>기대 교육 효과</th></tr></thead><tbody>
<tr><td><strong>사고력 · 수리 · 전략</strong></td><td>어린이 체스, 장기 한판, 오목 대회, 루미큐브, 벨 커브</td><td>수 읽기, 규칙 이해, 확률·패턴 감각 기르기</td></tr>
<tr><td><strong>사회 · 과학 · 교과 연계</strong></td><td>친환경 농업, 자원·에너지, 무역왕 항해기, 시간도둑 박물관</td><td>환경·에너지 순환, 교역·경제 원리, 역사·시간 개념 체험</td></tr>
<tr><td><strong>협동 · 창의 · 표현</strong></td><td>픽셀 아트, 컬러 캐러밴, 급식왕 타이쿤, 머지 카페</td><td>색채 감각, 자원 배분, 간단한 경영·계획 세우기</td></tr>
<tr><td><strong>짧은 휴식 · 순발력</strong></td><td>카트 그랑프리, 뱀 대격돌, 학교 대시, 고양이 게임</td><td>쉬는시간 5분 스트레스 해소, 학급 소규모 친선전</td></tr>
</tbody></table>
<h2>2. 학급에서 디지털 게임을 건강하게 운영하는 5가지 약속</h2>
<ol><li><strong>정해진 시간에만 열기:</strong> “과제를 다 마친 뒤 5분” 또는 “비 오는 날 점심시간 15분”처럼 사용 시간을 명확히 정해 둡니다.</li><li><strong>소리 끄기(음소거) 기본:</strong> 교실에서는 기기 볼륨을 끄거나 이어폰을 사용해 다른 친구를 배려합니다.</li><li><strong>승패보다 과정 존중하기:</strong> 체스·오목·카트 같은 대전 게임을 할 때 이겼을 때 놀리지 않기, 졌을 때 기기를 거칠게 다루지 않기를 약속합니다.</li><li><strong>눈 휴식 챙기기:</strong> 15분 이상 화면을 본 뒤에는 창밖 먼 곳을 20초 이상 바라보며 눈을 쉬게 합니다.</li><li><strong>교과 활동과 연결하기:</strong> 5~6학년 사회·과학 단원에서는 <em>친환경 농업</em>, <em>자원·에너지</em>, <em>무역왕 항해기</em>를 먼저 10분 체험한 뒤 교과서 개념을 정리하면 몰입도가 높아집니다.</li></ol>
<div class="callout"><strong>선생님 팁:</strong> 점심시간에 <em>오목 대회</em>나 <em>어린이 체스</em>로 미니 토너먼트를 열어 보면 평소 발표가 적던 학생들도 전략을 보여 주며 자신감을 얻는 경우가 많습니다.</div>`
  },
  {
    slug: "short-url-and-device-tips", cat: "시작 · 세팅", icon: "🔗", read: "4분",
    short: "짧은 주소·기기 세팅법",
    title: "짧은 주소(*.daramnote.com)와 태블릿·크롬북 3초 접속 세팅법",
    summary: "수업 중 칠판에 짧게 적어 바로 들어가게 하는 짧은 주소 목록과 iPad·안드로이드·크롬북 홈 화면 추가, 접속 오류 해결 체크리스트를 안내합니다.",
    apps: [["도구상자","/icon/tool.webp","https://tool.daramnote.com"],["글쓰기 거울","/icon/geulssugi.webp","https://geul.daramnote.com"],["타닥타닥 타자","/icon/typing.webp","https://typing.daramnote.com"],["탐수학","/icon/tamsu.webp","https://tamsu.daramnote.com"]],
    body: `<p>수업 중 특정 앱 하나만 학생 25명이 동시에 열어야 할 때, 긴 도메인 주소를 불러 주면 오타 때문에 절반 이상이 엉뚱한 검색 결과로 빠지곤 합니다. 다람노트는 모든 주요 앱에 <strong><code>짧은이름.daramnote.com</code></strong> 형태의 짧은 주소를 연결해 두어 칠판에 한 줄만 적으면 바로 이동할 수 있습니다.</p>
<h2>1. 교실에서 가장 많이 쓰는 짧은 주소 모음</h2>
<table><thead><tr><th>짧은 주소</th><th>연결되는 앱</th><th>짧은 주소</th><th>연결되는 앱</th></tr></thead><tbody>
<tr><td><code>geul.daramnote.com</code></td><td>글쓰기 거울</td><td><code>classon.daramnote.com</code></td><td>교실ON</td></tr>
<tr><td><code>hanja.daramnote.com</code></td><td>오늘의 한자</td><td><code>daheat.daramnote.com</code></td><td>다했숲</td></tr>
<tr><td><code>word.daramnote.com</code></td><td>매일 어휘</td><td><code>tool.daramnote.com</code></td><td>도구상자</td></tr>
<tr><td><code>voca.daramnote.com</code></td><td>매일 영단어</td><td><code>pdf.daramnote.com</code></td><td>PDF 편집기</td></tr>
<tr><td><code>typing.daramnote.com</code></td><td>타닥타닥 타자</td><td><code>chess.daramnote.com</code></td><td>어린이 체스</td></tr>
<tr><td><code>coding.daramnote.com</code></td><td>다람코딩</td><td><code>tamsu.daramnote.com</code></td><td>탐수학</td></tr>
</tbody></table>
<h2>2. 기기별 ‘홈 화면 추가’ 1분 세팅법</h2>
<h3>iPad / iPhone (Safari)</h3>
<p>Safari로 <code>https://daramnote.com</code> 접속 → <strong>공유 버튼(□↑)</strong> 터치 → <strong>‘홈 화면에 추가’</strong> 선택.</p>
<h3>안드로이드 태블릿 (Chrome)</h3>
<p>Chrome으로 <code>https://daramnote.com</code> 접속 → 오른쪽 위 <strong>점 세 개(⋮)</strong> → <strong>‘홈 화면에 추가’</strong> 또는 <strong>‘앱 설치’</strong> 선택.</p>
<h3>크롬북 / Windows PC (Chrome · Edge)</h3>
<p>주소창 별표(☆)로 북마크 바에 고정하거나, 브라우저 설정의 <strong>시작 시 열 페이지</strong>에 <code>https://daramnote.com</code>을 등록해 두면 전원을 켜자마자 다람노트가 열립니다.</p>
<h2>3. 학교에서 접속이 안 되거나 화면이 이상할 때 체크리스트</h2>
<ul><li><strong>오타 확인:</strong> <code>daramnote.com</code> 철자가 맞는지, 주소창에 정확히 입력했는지 확인합니다.</li><li><strong>팝업 차단 해제:</strong> 앱 아이콘을 누르면 새 탭으로 열리므로 브라우저 팝업 차단 설정에서 <code>daramnote.com</code>을 허용해 주세요.</li><li><strong>캐시 새로고침:</strong> 앱 배치가 바뀌었는데 옛날 화면이 보이면 <code>Ctrl + Shift + R</code>(모바일은 아래로 당겨 새로고침)을 실행합니다.</li><li><strong>학교 방화벽 확인:</strong> 교육청·학교 보안 필터가 신규 서브도메인을 임시 차단하는 경우 <a href="/contact">문의 페이지</a>로 알려 주세요.</li></ul>`
  },
  {
    slug: "student-privacy-and-safe-web", cat: "안전 · 정책", icon: "🛡️", read: "4분",
    short: "개인정보·안전 이용 수칙",
    title: "학생 개인정보 없이 안전하게 교실 웹앱을 운영하는 기준과 보안 수칙",
    summary: "다람노트가 학생의 실명·이메일·IP를 수집하지 않는 설계 원칙과 공용 태블릿 사용 후 정리 습관, 학부모 안내 시 참고할 핵심 내용을 정리했습니다.",
    apps: [["안전교육 문구","/icon/safety.webp","https://safety.daramnote.com"],["사실 확인 노트","/icon/factcheck.webp","https://fact.daramnote.com"],["개인정보처리방침 보기","/apple-touch-icon.png","/privacy"]],
    body: `<p>초등학교 교실에서 웹서비스를 선택할 때 선생님이 가장 먼저 고민하는 기준은 ‘재미있고 유용한가’보다 <strong>‘학생 개인정보가 안전한가’</strong>입니다. 만 14세 미만 아동이 사용하는 서비스는 회원가입 절차 자체가 부담이 되고, 불필요한 개인정보가 외부 서버에 남으면 학부모와 학교 모두 걱정할 수밖에 없습니다.</p>
<h2>1. 다람노트의 개인정보 최소 수집 3원칙</h2>
<ul><li><strong>학생 회원가입·로그인 없음:</strong> 다람노트 홈 화면과 가이드, 둘러보기 페이지는 별도의 계정을 만들거나 이름·학번·이메일·전화번호를 입력받지 않습니다.</li><li><strong>실명 없는 방문 통계:</strong> 서비스 개선을 위해 일일 방문 기기 수만 집계하며, IP 주소나 개인 식별 정보 대신 브라우저에 생성된 임의의 난수 문자열(<code>dn_vid</code>)만 사용합니다.</li><li><strong>학급 전용 앱의 별명 + PIN 방식:</strong> 다람연산·학급은행·아이디어 보드처럼 학급 활동 기록이 필요한 별도 연동 앱에서도 실명이나 이메일 대신 선생님이 부여한 <em>번호·별명과 짧은 PIN</em>만으로 운영하도록 설계되어 있습니다.</li></ul>
<h2>2. 공용 태블릿·크롬북 사용 시 교실 보안 수칙</h2>
<h3>① 활동 종료 후 열린 탭 닫기</h3>
<p>여러 반이 함께 쓰는 공용 기기라면 수업을 마치기 1분 전에 브라우저 탭을 모두 닫는 습관을 들입니다.</p>
<h3>② 별명 규칙 정하기</h3>
<p>작품이나 보드에 작성자를 적어야 할 때는 실명 전체 대신 <em>번호</em>나 <em>학급 내 별명</em>을 쓰면 화면을 전자칠판에 공유할 때도 개인정보 노출 위험이 크게 줄어듭니다.</p>
<h3>③ 사진·파일 업로드 전 3초 확인</h3>
<p>학습 결과물을 사진으로 찍어 올릴 때 책상 위 이름표, 가정통신문, 친구 얼굴이 함께 찍히지 않았는지 한 번만 확인하도록 안내해 주세요.</p>
<h2>3. 학부모 안내 시 참고 문구</h2>
<div class="callout">“우리 반에서는 수업 및 아침활동 도구로 다람노트(daramnote.com)를 활용합니다. 다람노트 홈 화면은 별도 회원가입이나 학생 개인정보 입력 없이 브라우저에서 바로 이용할 수 있는 교육용 웹앱 모음이며, 가정에서도 학습 복습에 자유롭게 접속하실 수 있습니다.”</div>
<p>더 자세한 개인정보 처리 기준과 쿠키·광고 정책은 <a href="/privacy">개인정보처리방침</a> 페이지에서 언제든 확인하실 수 있습니다.</p>`
  }
];

const DOC_CSS = `
:root {
  --dn-bg: #FFFFFF; --dn-rail: #FAF6F0; --dn-card: #FFFFFF; --dn-card-alt: #FCF9F5;
  --dn-subtle: #F4EEE6; --dn-hover: #EFE7DC; --dn-border: #EAE2D7; --dn-border-strong: #DACDC0;
  --dn-ink: #221A14; --dn-ink-soft: #5C5046; --dn-ink-muted: #8C7F74;
  --dn-dark-btn: #2B211A; --dn-dark-btn-fg: #FFFFFF;
  --dn-accent: #9A6B42; --dn-accent-deep: #6E4726; --dn-accent-soft: #F5ECE3; --dn-accent-border: #E3D2BF;
  --dn-shadow-xs: 0 1px 2px rgba(43, 33, 26, 0.04); --dn-shadow-sm: 0 4px 14px rgba(43, 33, 26, 0.05); --dn-shadow-lg: 0 24px 60px rgba(43, 33, 26, 0.16);
}
html.dn-dark {
  --dn-bg: #151210; --dn-rail: #1B1714; --dn-card: #221D19; --dn-card-alt: #1E1A16;
  --dn-subtle: #2A241F; --dn-hover: #332B25; --dn-border: #332C26; --dn-border-strong: #4A3F36;
  --dn-ink: #F7F2EC; --dn-ink-soft: #C6BAB0; --dn-ink-muted: #93867B;
  --dn-dark-btn: #F7F2EC; --dn-dark-btn-fg: #151210;
  --dn-accent: #C69568; --dn-accent-deep: #E5B98E; --dn-accent-soft: rgba(154,107,66,.22); --dn-accent-border: rgba(198,149,104,.35);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body {
  min-height: 100vh; background: var(--dn-bg); color: var(--dn-ink);
  font-family: "Pretendard Variable","Pretendard",-apple-system,BlinkMacSystemFont,system-ui,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;
}
a { color: inherit; }
button { font: inherit; cursor: pointer; color: inherit; background: none; border: 0; }
.shell { display: flex; min-height: 100vh; }
.rail {
  width: 244px; flex-shrink: 0; background: var(--dn-rail); border-right: 1px solid var(--dn-border);
  position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; justify-content: space-between;
  padding: 16px 12px 14px; overflow-y: auto; transition: width .2s ease, padding .2s ease, opacity .18s ease;
}
.rail-backdrop { display: none; position: fixed; inset: 0; z-index: 55; background: rgba(21,18,16,.42); backdrop-filter: blur(3px); }
@media (min-width: 961px) {
  body.rail-collapsed .rail { width: 0; padding-left: 0; padding-right: 0; border-right: 0; overflow: hidden; opacity: 0; pointer-events: none; }
}
@media (max-width: 960px) {
  .rail { display: none; }
  body.rail-open .rail { display: flex; position: fixed; top: 0; left: 0; bottom: 0; z-index: 60; width: 260px; max-width: 84vw; box-shadow: var(--dn-shadow-lg); }
  body.rail-open .rail-backdrop { display: block; }
}
.brand-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px 14px; }
.brand-btn { display: flex; align-items: center; gap: 9px; text-decoration: none; min-width: 0; }
.brand-mark { width: 30px; height: 30px; border-radius: 9px; background: var(--dn-accent); overflow: hidden; flex-shrink: 0; }
.brand-mark img { width: 100%; height: 100%; object-fit: cover; display: block; }
.brand-title { font-size: 17px; font-weight: 850; letter-spacing: -0.035em; color: var(--dn-ink); }
.brand-title span.dot { color: var(--dn-accent); }
.brand-right { display: flex; align-items: center; gap: 6px; }
.os-badge { font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: var(--dn-card); border: 1px solid var(--dn-border); color: var(--dn-ink-soft); }
.rail-close-btn { width: 26px; height: 26px; border-radius: 7px; border: 1px solid var(--dn-border); background: var(--dn-card); color: var(--dn-ink-soft); font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
.rail-close-btn:hover { background: var(--dn-hover); color: var(--dn-ink); }
.nav-group { display: flex; flex-direction: column; gap: 2px; }
.nav-divider { height: 1px; background: var(--dn-border); margin: 11px 6px; }
.rail-label { font-size: 11px; font-weight: 700; color: var(--dn-ink-muted); padding: 0 10px 6px; }
.nav-item {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;
  padding: 8px 10px; border-radius: 10px; font-size: 13.4px; font-weight: 550;
  color: var(--dn-ink-soft); text-decoration: none; transition: all .14s;
}
.nav-item:hover { background: var(--dn-hover); color: var(--dn-ink); }
.nav-item.active { background: var(--dn-dark-btn); color: var(--dn-dark-btn-fg); font-weight: 700; box-shadow: var(--dn-shadow-xs); }
.nav-left { display: flex; align-items: center; gap: 9px; min-width: 0; }
.nav-ico { width: 17px; text-align: center; font-size: 14px; flex-shrink: 0; }
.nav-tx { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rail-util { display: flex; gap: 6px; padding-top: 12px; }
.rail-util button {
  flex: 1; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--dn-border);
  background: var(--dn-card); color: var(--dn-ink-soft); font-size: 12.5px; font-weight: 650;
}
.rail-util button:hover { background: var(--dn-hover); color: var(--dn-ink); }

.workspace { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.topbar {
  position: sticky; top: 0; z-index: 20; height: 56px; padding: 0 20px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  background: color-mix(in srgb, var(--dn-bg) 90%, transparent); backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--dn-border);
}
.top-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.rail-toggle-btn {
  width: 34px; height: 34px; border-radius: 9px; border: 1px solid var(--dn-border);
  background: var(--dn-card); color: var(--dn-ink); font-size: 16px; font-weight: 700;
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.rail-toggle-btn:hover { background: var(--dn-hover); }
.top-home { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; font-size: 15.5px; font-weight: 850; color: var(--dn-ink); }
.top-home img { width: 26px; height: 26px; border-radius: 8px; }
.top-nav { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.top-nav a { text-decoration: none; font-size: 13.2px; font-weight: 650; color: var(--dn-ink-soft); padding: 6px 11px; border-radius: 999px; transition: all .14s; }
.top-nav a:hover, .top-nav a.on { background: var(--dn-accent-soft); color: var(--dn-accent-deep); }

main.doc-main { width: 100%; max-width: 900px; margin: 0 auto; padding: 24px 20px 52px; flex: 1 1 auto; }
.crumb { font-size: 12.8px; color: var(--dn-ink-muted); margin-bottom: 14px; display: flex; gap: 6px; flex-wrap: wrap; }
.crumb a { text-decoration: none; color: var(--dn-accent-deep); font-weight: 650; }
.crumb a:hover { text-decoration: underline; }
.hero-card {
  background: var(--dn-card-alt); border: 1px solid var(--dn-accent-border); border-radius: 22px;
  padding: 24px; margin-bottom: 18px; box-shadow: var(--dn-shadow-xs);
}
.pill-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.pill { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 750; padding: 4px 11px; border-radius: 999px; background: var(--dn-accent-soft); color: var(--dn-accent-deep); }
.pill.muted { background: var(--dn-subtle); color: var(--dn-ink-soft); font-weight: 650; }
.hero-card h1 { font-size: clamp(22px, 3vw, 29px); font-weight: 850; line-height: 1.32; letter-spacing: -0.03em; color: var(--dn-ink); word-break: keep-all; }
.hero-card .lead { margin-top: 10px; font-size: 15px; line-height: 1.72; color: var(--dn-ink-soft); word-break: keep-all; }

.article-card {
  background: var(--dn-card); border: 1px solid var(--dn-border); border-radius: 20px;
  padding: 26px clamp(18px, 3.4vw, 32px); box-shadow: var(--dn-shadow-xs);
}
.article-card h2 { margin: 28px 0 12px; font-size: 19.5px; font-weight: 800; color: var(--dn-ink); letter-spacing: -0.025em; padding-bottom: 8px; border-bottom: 1px solid var(--dn-border); word-break: keep-all; }
.article-card h2:first-child { margin-top: 0; }
.article-card h3 { margin: 18px 0 8px; font-size: 16px; font-weight: 750; color: var(--dn-ink); word-break: keep-all; }
.article-card p { margin: 0 0 14px; font-size: 15.2px; line-height: 1.82; color: var(--dn-ink-soft); word-break: keep-all; }
.article-card strong { color: var(--dn-ink); }
.article-card ul, .article-card ol { margin: 0 0 16px; padding-left: 22px; }
.article-card li { margin-bottom: 8px; font-size: 15px; line-height: 1.76; color: var(--dn-ink-soft); word-break: keep-all; }
.article-card a { color: var(--dn-accent-deep); font-weight: 700; text-underline-offset: 3px; }
.article-card code { background: var(--dn-subtle); color: var(--dn-accent-deep); padding: 2px 7px; border-radius: 6px; font-size: 13.2px; font-family: ui-monospace,SFMono-Regular,Consolas,monospace; }
.article-card table { width: 100%; border-collapse: collapse; margin: 14px 0 20px; font-size: 14px; border: 1px solid var(--dn-border); border-radius: 12px; overflow: hidden; }
.article-card th, .article-card td { padding: 11px 12px; border-bottom: 1px solid var(--dn-border); text-align: left; vertical-align: top; line-height: 1.55; word-break: keep-all; color: var(--dn-ink-soft); }
.article-card th { background: var(--dn-subtle); color: var(--dn-ink); font-weight: 800; font-size: 13.3px; }
.article-card tr:last-child td { border-bottom: 0; }
.callout { margin: 18px 0 8px; padding: 15px 18px; border-radius: 14px; background: var(--dn-card-alt); border: 1px solid var(--dn-accent-border); border-left: 4px solid var(--dn-accent); font-size: 14.5px; line-height: 1.72; color: var(--dn-ink); word-break: keep-all; }

.rel-box { margin-top: 18px; background: var(--dn-card); border: 1px solid var(--dn-border); border-radius: 18px; padding: 18px 20px; }
.rel-box h2 { font-size: 16px; font-weight: 800; color: var(--dn-ink); margin-bottom: 12px; }
.app-chips { display: flex; flex-wrap: wrap; gap: 10px; }
.app-chip { display: inline-flex; align-items: center; gap: 9px; padding: 8px 14px 8px 9px; border-radius: 14px; border: 1px solid var(--dn-border); background: var(--dn-card-alt); text-decoration: none; font-size: 13.8px; font-weight: 700; color: var(--dn-ink); transition: all .14s; }
.app-chip:hover { border-color: var(--dn-accent); background: var(--dn-accent-soft); color: var(--dn-accent-deep); transform: translateY(-1px); }
.app-chip img { width: 28px; height: 28px; border-radius: 8px; object-fit: cover; }

.pager { display: grid; grid-template-columns: 1fr; gap: 12px; margin-top: 18px; }
@media (min-width: 640px) { .pager { grid-template-columns: 1fr 1fr; } }
.pager a { display: block; text-decoration: none; background: var(--dn-card); border: 1px solid var(--dn-border); border-radius: 16px; padding: 14px 16px; transition: all .14s; }
.pager a:hover { border-color: var(--dn-accent); transform: translateY(-1px); }
.pager small { display: block; font-size: 12px; font-weight: 700; color: var(--dn-ink-muted); margin-bottom: 4px; }
.pager b { display: block; font-size: 14.2px; color: var(--dn-ink); line-height: 1.45; word-break: keep-all; }

.cat-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.cat-tabs button { border: 1px solid var(--dn-border); background: var(--dn-card); color: var(--dn-ink-soft); border-radius: 999px; padding: 7px 14px; font-size: 13.5px; font-weight: 700; transition: all .14s; }
.cat-tabs button:hover { border-color: var(--dn-accent); color: var(--dn-ink); }
.cat-tabs button.on { background: var(--dn-dark-btn); border-color: var(--dn-dark-btn); color: var(--dn-dark-btn-fg); }
.g-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
@media (min-width: 680px) { .g-grid { grid-template-columns: 1fr 1fr; } }
.g-card { display: flex; flex-direction: column; gap: 8px; text-decoration: none; background: var(--dn-card); border: 1px solid var(--dn-border); border-radius: 18px; padding: 18px 19px; box-shadow: var(--dn-shadow-xs); transition: all .15s; }
.g-card:hover { border-color: var(--dn-accent); transform: translateY(-2px); box-shadow: var(--dn-shadow-sm); }
.g-card .meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.g-card h3 { font-size: 16.5px; font-weight: 800; line-height: 1.4; color: var(--dn-ink); word-break: keep-all; }
.g-card p { font-size: 13.8px; line-height: 1.65; color: var(--dn-ink-soft); word-break: keep-all; flex: 1 1 auto; }
.g-card .more { font-size: 12.8px; font-weight: 800; color: var(--dn-accent); }

.ask-box { margin: 18px 0; background: var(--dn-accent-soft); border: 1px solid var(--dn-accent-border); border-radius: 18px; padding: 20px; text-align: center; }
.ask-box p { margin: 0 0 12px; font-size: 15px; color: var(--dn-ink); }
.dm-btn { display: inline-block; font-weight: 800; text-decoration: none; color: #fff !important; border-radius: 12px; padding: 11px 20px; background: linear-gradient(45deg,#f09433,#dc2743 50%,#bc1888); }
.dm-btn[hidden] { display: none; }

footer.site-ft { border-top: 1px solid var(--dn-border); background: var(--dn-rail); padding: 18px 20px 26px; margin-top: auto; }
.ft-in { max-width: 900px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; font-size: 12.8px; color: var(--dn-ink-muted); }
.ft-links { display: flex; flex-wrap: wrap; gap: 14px; }
.ft-links a { text-decoration: none; font-weight: 700; color: var(--dn-ink-soft); }
.ft-links a:hover { color: var(--dn-accent); text-decoration: underline; }
@media (max-width: 640px) { .topbar { padding: 0 14px; } .top-nav a { padding: 5px 8px; font-size: 12.5px; } .article-card table { display: block; overflow-x: auto; } }
.top-home { white-space: nowrap; flex: none; }
@media (max-width: 640px) { .top-nav a[href="/"], .top-nav a[href="/about"], .top-nav a[href="/privacy"], .top-nav a[href="/contact"] { display: none; } }
`;

function escHtml(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// 검색엔진 소유권 확인 파일 이름 (코드에 고정). 새 파일은 KV "verify.v1" 로도 추가 가능.
const VERIFY_FILES = ["google7b0b1a4e5c323d51.html", "google0184f006570f882a.html"];

// RSS: 활용 가이드 글 목록 (네이버 서치어드바이저 등 RSS 제출용)
function buildRssXml() {
  const x = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const date = new Date(DOC_UPDATED + "T09:00:00+09:00").toUTCString();
  const items = DOC_GUIDES.map((g) => "  <item>\n    <title>" + x(g.title) + "</title>\n    <link>" + SITE_URL + "/guides/" + g.slug + "</link>\n    <guid isPermaLink=\"true\">" + SITE_URL + "/guides/" + g.slug + "</guid>\n    <description>" + x(g.summary) + "</description>\n    <category>" + x(g.cat) + "</category>\n    <pubDate>" + date + "</pubDate>\n  </item>").join("\n");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n  <title>다람노트 활용 가이드</title>\n  <link>' + SITE_URL + '/guides</link>\n  <description>초등 교실 웹앱 허브 다람노트의 수업 활용 가이드와 지침</description>\n  <language>ko</language>\n  <lastBuildDate>' + date + "</lastBuildDate>\n" + items + "\n</channel>\n</rss>\n";
}

function buildSitemapXml(extra = []) {
  const paths = ["/", "/guides", "/about", "/privacy", "/contact", "/try/math", "/try/bank", "/try/idea", ...DOC_GUIDES.map(g => "/guides/" + g.slug), ...extra];
  const nodes = paths.map(p => {
    const pri = p === "/" ? "1.0" : (p === "/guides" || p === "/apps" || p === "/en" ? "0.9" : (p.startsWith("/guides/") || p.startsWith("/apps/") ? "0.8" : (p.startsWith("/en/apps/") ? "0.7" : "0.6")));
    return "  <url><loc>" + SITE_URL + p + "</loc><lastmod>" + DOC_UPDATED + "</lastmod><priority>" + pri + "</priority></url>";
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + nodes.join("\n") + "\n</urlset>\n";
}

function renderDocShell({ path, title, desc, contentHtml, extraScript = "", jsonLd = null, altEn = null }) {
  const canonical = SITE_URL + path;
  const ld = jsonLd ? '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>" : "";
  const sbItem = (href, ico, tx) => '<a class="nav-item' + (path === href ? " active" : "") + '" href="' + href + '"><span class="nav-left"><span class="nav-ico">' + ico + '</span><span class="nav-tx">' + escHtml(tx) + "</span></span></a>";
  const navCls = (prefix) => (path === prefix || ((prefix === "/guides" || prefix === "/apps") && path.startsWith(prefix + "/"))) ? ' class="on"' : "";
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escHtml(title)} · 다람노트</title>
<meta name="description" content="${escHtml(desc)}">
<link rel="canonical" href="${canonical}">
${(altEn || path === "/about" || path === "/privacy") ? '<link rel="alternate" hreflang="ko" href="' + canonical + '">\n<link rel="alternate" hreflang="en" href="' + SITE_URL + (altEn || '/en' + path) + '">\n<link rel="alternate" hreflang="x-default" href="' + canonical + '">\n' : ""}<meta property="og:type" content="article">
<link rel="alternate" type="application/rss+xml" title="다람노트 활용 가이드" href="${SITE_URL}/rss.xml">
<meta property="og:site_name" content="다람노트">
<meta property="og:title" content="${escHtml(title)} · 다람노트">
<meta property="og:description" content="${escHtml(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE_URL}/icon-512.png">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" as="style" crossorigin href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6673872791902228" crossorigin="anonymous"></script>
<script>try{if(localStorage.getItem("dn_dark")==="1")document.documentElement.classList.add("dn-dark")}catch(e){}</script>
${ld}
<style>${DOC_CSS}</style>
</head>
<body>
<div class="shell">
  <aside class="rail" aria-label="다람노트 내비게이션">
    <div>
      <div class="brand-row">
        <a class="brand-btn" href="/">
          <div class="brand-mark"><img src="/apple-touch-icon.png" alt="다람노트"></div>
          <div class="brand-title">다람노트<span class="dot">.</span></div>
        </a>
        <div class="brand-right"><span class="os-badge">OS</span><button id="btnRailClose" class="rail-close-btn" type="button" aria-label="카테고리 바 닫기" title="닫기">✕</button></div>
      </div>
      <div class="rail-label">앱 분류</div>
      <nav class="nav-group" aria-label="앱 분류">
        ${sbItem("/", "⊞", "전체 앱 홈")}
        ${sbItem("/apps", "🗂️", "앱 소개 전체보기")}
        ${sbItem("/?cat=0", "📚", "학습 앱")}
        ${sbItem("/?cat=1", "🏫", "학급 앱")}
        ${sbItem("/?cat=2", "🎮", "교육용 게임")}
        ${sbItem("/?cat=3", "🧩", "기타 앱")}
      </nav>
      <div class="nav-divider"></div>
      <div class="rail-label">활용 가이드 · 지침</div>
      <nav class="nav-group" aria-label="활용 가이드 및 수업 지침">
        ${sbItem("/guides", "📖", "활용 가이드 전체보기")}
        ${DOC_GUIDES.map(g => sbItem("/guides/" + g.slug, g.icon, g.short)).join("")}
      </nav>
      <div class="nav-divider"></div>
      <div class="rail-label">실제 화면 둘러보기</div>
      <nav class="nav-group" aria-label="실제 화면 둘러보기">
        ${sbItem("/try/math", "🐿️", "다람연산 둘러보기")}
        ${sbItem("/try/bank", "🏦", "학급은행 둘러보기")}
        ${sbItem("/try/idea", "💡", "아이디어 보드 둘러보기")}
      </nav>
      <div class="nav-divider"></div>
      <div class="rail-label">다람노트 안내</div>
      <nav class="nav-group" aria-label="다람노트 안내">
        ${sbItem("/about", "ℹ️", "다람노트 소개")}
        ${sbItem("/privacy", "🔒", "개인정보처리방침")}
        ${sbItem("/contact", "📩", "문의하기")}
      </nav>
    </div>
    <div class="rail-util">
      <button id="btnDocDark" type="button">🌙 테마 전환</button>
    </div>
  </aside>
  <div id="railBackdrop" class="rail-backdrop"></div>
  <div class="workspace">
    <header class="topbar">
      <div class="top-left">
        <button id="btnRailToggle" class="rail-toggle-btn" type="button" aria-label="카테고리 바 열기·닫기">☰</button>
        <a class="top-home" href="/"><img src="/apple-touch-icon.png" alt=""><span>다람노트<span style="color:var(--dn-accent);">.</span></span></a>
      </div>
      <nav class="top-nav" aria-label="주요 메뉴">
        <a href="/">앱 홈</a>
        <a href="/apps"${navCls("/apps")}>앱 소개</a>
        <a href="/guides"${navCls("/guides")}>가이드</a>
        <a href="/about"${navCls("/about")}>소개</a>
        <a href="/privacy"${navCls("/privacy")}>개인정보</a>
        <a href="/contact"${navCls("/contact")}>문의</a>
        <a href="/en" hreflang="en" lang="en">English</a>
      </nav>
    </header>
    <main class="doc-main">${contentHtml}</main>
    <footer class="site-ft">
      <div class="ft-in">
        <span>🐿️ 다람노트 (daramnote.com) · 학생 개인정보 없이 안전하게 쓰는 초등 교실 웹앱 허브</span>
        <nav class="ft-links" aria-label="하단 안내">
          <a href="/">앱 홈</a>
          <a href="/apps">앱 소개</a>
          <a href="/guides">활용 가이드</a>
          <a href="/about">소개</a>
          <a href="/privacy">개인정보처리방침</a>
          <a href="/contact">문의하기</a>
          <a href="/en" hreflang="en" lang="en">English</a>
        </nav>
      </div>
    </footer>
  </div>
</div>
<script>
(function(){
  const mq = window.matchMedia("(min-width:961px)");
  const sync = () => {
    if (mq.matches) { document.body.classList.remove("rail-open"); document.body.classList.toggle("rail-collapsed", localStorage.getItem("dn_rail") === "closed"); }
    else { document.body.classList.remove("rail-collapsed"); }
  };
  const toggle = () => {
    if (mq.matches) { const n = !document.body.classList.contains("rail-collapsed"); document.body.classList.toggle("rail-collapsed", n); localStorage.setItem("dn_rail", n ? "closed" : "open"); }
    else { document.body.classList.toggle("rail-open"); }
  };
  const close = () => {
    if (mq.matches) { document.body.classList.add("rail-collapsed"); localStorage.setItem("dn_rail", "closed"); }
    else { document.body.classList.remove("rail-open"); }
  };
  const t = document.getElementById("btnRailToggle"), c = document.getElementById("btnRailClose"), b = document.getElementById("railBackdrop");
  if (t) t.addEventListener("click", toggle);
  if (c) c.addEventListener("click", close);
  if (b) b.addEventListener("click", close);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("rail-open")) close(); });
  if (mq.addEventListener) mq.addEventListener("change", sync);
  sync();
  const dk = document.getElementById("btnDocDark");
  if (dk) dk.addEventListener("click", () => {
    const on = document.documentElement.classList.toggle("dn-dark");
    localStorage.setItem("dn_dark", on ? "1" : "0");
  });
})();
</script>
${extraScript}
</body>
</html>`;
}

function renderDocPage(normP, contactCfg) {
  if (normP === "/guides") {
    const cats = ["전체", "시작 · 세팅", "교과 학습", "학급 운영", "안전 · 정책"];
    const tabs = cats.map((c, i) => '<button type="button" class="' + (i === 0 ? "on" : "") + '" data-cat="' + escHtml(c) + '">' + escHtml(c) + "</button>").join("");
    const cards = DOC_GUIDES.map(g => '<a class="g-card" href="/guides/' + g.slug + '" data-cat="' + escHtml(g.cat) + '"><div class="meta"><span class="pill">' + g.icon + " " + escHtml(g.cat) + '</span><span class="pill muted">읽기 ' + g.read + "</span></div><h3>" + escHtml(g.title) + "</h3><p>" + escHtml(g.summary) + '</p><span class="more">자세히 읽기 →</span></a>').join("");
    const contentHtml = `<nav class="crumb"><a href="/">다람노트 홈</a><span>›</span><span>활용 가이드 · 지침</span></nav>
<section class="hero-card"><div class="pill-row"><span class="pill">📖 교실 활용 가이드 ${DOC_GUIDES.length}편</span><span class="pill muted">업데이트 ${DOC_UPDATED}</span></div><h1>다람노트 활용 가이드 · 수업 지침</h1><p class="lead">다람노트에 모여 있는 50여 개의 학습·학급·교육용 게임 웹앱을 교실과 가정에서 알차게 활용하는 방법, 아침활동 루틴, 기기 세팅, 학생 개인정보 안전 수칙까지 주제별로 정리했습니다.</p></section>
<div class="cat-tabs" id="catTabs" role="tablist">${tabs}</div>
<section class="g-grid" id="guideGrid">${cards}</section>
<section class="rel-box"><h2>✨ 실제 수업 앱 화면 둘러보기</h2><div class="app-chips"><a class="app-chip" href="/try/math"><img src="/icon/daram.webp" alt=""><span>다람연산 실제 화면 보기</span></a><a class="app-chip" href="/try/bank"><img src="/icon/bank.webp" alt=""><span>학급은행 실제 화면 보기</span></a><a class="app-chip" href="/try/idea"><img src="/icon/idea.webp" alt=""><span>아이디어 보드 실제 화면 보기</span></a></div></section>`;
    const extraScript = `<script>(function(){const ts=document.querySelectorAll("#catTabs button"),cs=document.querySelectorAll("#guideGrid .g-card");ts.forEach(b=>b.addEventListener("click",()=>{const c=b.dataset.cat;ts.forEach(x=>x.classList.toggle("on",x===b));cs.forEach(k=>{k.style.display=(c==="전체"||k.dataset.cat===c)?"":"none"});}));})();</script>`;
    return renderDocShell({ path: "/guides", title: "활용 가이드 · 수업 지침", desc: "다람노트의 초등 학습·학급운영·교육용 게임 웹앱 50여 종을 교실과 가정에서 효과적으로 활용하는 10편의 실전 가이드와 운영 지침 모음입니다.", contentHtml, extraScript, jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", name: "다람노트 활용 가이드 · 수업 지침", url: SITE_URL + "/guides", inLanguage: "ko-KR" } });
  }
  if (normP.startsWith("/guides/")) {
    const slug = normP.slice(8);
    const idx = DOC_GUIDES.findIndex(g => g.slug === slug);
    if (idx < 0) return null;
    const g = DOC_GUIDES[idx];
    const prev = idx > 0 ? DOC_GUIDES[idx - 1] : null;
    const next = idx + 1 < DOC_GUIDES.length ? DOC_GUIDES[idx + 1] : null;
    const chips = g.apps.map(([nm, ic, href]) => '<a class="app-chip" href="' + href + '"' + (href.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : "") + '><img src="' + ic + '" alt=""><span>' + escHtml(nm) + "</span></a>").join("");
    const pager = (prev ? '<a href="/guides/' + prev.slug + '"><small>← 이전 가이드</small><b>' + escHtml(prev.title) + "</b></a>" : '<a href="/guides"><small>← 목록으로</small><b>전체 활용 가이드 보기</b></a>') +
                  (next ? '<a href="/guides/' + next.slug + '"><small>다음 가이드 →</small><b>' + escHtml(next.title) + "</b></a>" : '<a href="/"><small>앱 실행하기 →</small><b>다람노트 전체 앱 홈으로 이동</b></a>');
    const contentHtml = `<nav class="crumb"><a href="/">다람노트 홈</a><span>›</span><a href="/guides">활용 가이드</a><span>›</span><span>${escHtml(g.short)}</span></nav>
<article><header class="hero-card"><div class="pill-row"><span class="pill">${g.icon} ${escHtml(g.cat)}</span><span class="pill muted">읽는 시간 약 ${g.read}</span><span class="pill muted">업데이트 ${DOC_UPDATED}</span></div><h1>${escHtml(g.title)}</h1><p class="lead">${escHtml(g.summary)}</p></header>
<div class="article-card">${g.body}</div>
<section class="rel-box"><h2>🚀 이 가이드에서 다룬 앱 바로 열기</h2><div class="app-chips">${chips}</div></section>
<nav class="pager">${pager}</nav></article>`;
    return renderDocShell({ path: normP, title: g.title, desc: g.summary, contentHtml, jsonLd: { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.summary, dateModified: DOC_UPDATED, datePublished: DOC_UPDATED, inLanguage: "ko-KR", author: { "@type": "Organization", name: "다람노트 (다람쌤)" }, publisher: { "@type": "Organization", name: "다람노트", url: SITE_URL }, mainEntityOfPage: SITE_URL + normP } });
  }
  if (normP === "/about") {
    const contentHtml = `<nav class="crumb"><a href="/">다람노트 홈</a><span>›</span><span>다람노트 소개</span></nav>
<section class="hero-card"><div class="pill-row"><span class="pill">🐿️ 다람노트 소개</span><span class="pill muted">daramnote.com</span></div><h1>교실에서 바로 꺼내 쓰는 초등 디지털 앱 허브, 다람노트</h1><p class="lead">다람노트는 현직 초등 교사(다람쌤)가 실제 수업과 학급경영 현장에서 필요해 직접 만들고 가꾼 웹앱들을 학생·교사 누구나 간편하게 열 수 있도록 정리한 교육 도구 포털입니다.</p></section>
<div class="article-card">
<h2>1. 다람노트를 만든 이유</h2><p>교실에서 디지털 학습 도구를 쓰다 보면 로그인 절차가 복잡하거나 학생 개인정보를 요구해 수업에 바로 쓰기 어려운 경우가 많습니다. 다람노트는 <strong>‘설치 없이, 회원가입 부담 없이, 브라우저에서 3초 만에 시작하는 교실 도구’</strong>를 목표로 만들어졌습니다.</p>
<h2>2. 주요 제공 영역</h2><ul><li><strong>📚 학습 앱:</strong> 글쓰기 거울, 오늘의 한자, 매일 어휘, 수담, 매일 영단어, 말하는 영어·중국어, 타닥타닥 타자, 다람코딩, 다람바이브, 하루 한 장 등 교과 기초와 자기주도 습관 도구</li><li><strong>🏫 학급 앱:</strong> 교실ON, 다했숲, 다람가든, 교실 꾸미기, 시간표, 마이크, 라운드 좋아요, 마인드맵, 사실 확인 노트, PDF 편집기, 사진 편집실, e북 공방 등 학급 운영·수업 참여 도구</li><li><strong>🎮 교육용 게임:</strong> 어린이 체스, 장기 한판, 오목 대회, 루미큐브, 친환경 농업, 자원·에너지, 무역왕 항해기 등 사고력과 교과 탐구를 돕는 건전한 웹게임</li><li><strong>📖 활용 가이드 · 실제 화면 둘러보기:</strong> <a href="/guides">교실 활용 가이드 10편</a>과 <a href="/try/math">다람연산</a>·<a href="/try/bank">학급은행</a>·<a href="/try/idea">아이디어 보드</a> 실제 화면 안내</li></ul>
<h2>3. 다람노트의 3가지 운영 원칙</h2><ol><li><strong>학생 개인정보 비수집:</strong> 학생의 실명, 이메일, 전화번호, IP 등 개인 식별 정보를 저장하지 않습니다.</li><li><strong>수업 집중 우선 디자인:</strong> 눈이 편안한 라이트·다크 테마와 직관적인 카테고리 구조를 유지하며 태블릿·크롬북·PC에서 고르게 동작하도록 관리합니다.</li><li><strong>현장 피드백 기반 개선:</strong> 실제 교실에서 쓰면서 발견된 불편이나 선생님·학생의 제안을 반영해 기능과 가이드를 꾸준히 보완합니다.</li></ol>
<div class="callout">다람노트 사용 중 궁금한 점이나 오류 제보, 새로운 교실 앱 아이디어가 있다면 <a href="/contact">문의하기 페이지</a>로 편하게 연락해 주세요.</div></div>`;
    return renderDocShell({ path: "/about", title: "다람노트 소개", desc: "다람노트(daramnote.com)의 제작 취지, 학습·학급·교육용 게임 앱 구성, 학생 개인정보 비수집 운영 원칙을 소개합니다.", contentHtml });
  }
  if (normP === "/privacy") {
    const contentHtml = `<nav class="crumb"><a href="/">다람노트 홈</a><span>›</span><span>개인정보처리방침</span></nav>
<section class="hero-card"><div class="pill-row"><span class="pill">🔒 개인정보처리방침</span><span class="pill muted">시행일 ${DOC_UPDATED}</span></div><h1>다람노트 개인정보처리방침</h1><p class="lead">다람노트(daramnote.com)는 초등 학생과 교사가 안심하고 이용할 수 있도록 개인정보 최소 수집 원칙을 준수합니다.</p></section>
<div class="article-card">
<h2>1. 수집하지 않는 정보</h2><p>다람노트는 일반 방문자(학생·교사·학부모)를 대상으로 회원가입을 운영하지 않으며, <strong>성명, 생년월일, 학번, 이메일 주소, 전화번호, 위치 정보 등 개인을 식별할 수 있는 정보를 수집·저장하지 않습니다.</strong></p>
<h2>2. 서비스 운영을 위해 처리하는 최소 기술 정보</h2><ul><li><strong>브라우저 로컬 저장소(localStorage):</strong> 다크 모드(<code>dn_dark</code>), 언어 설정(<code>dn_lang</code>), 즐겨찾기, 왼쪽 카테고리 바 접힘 설정(<code>dn_rail</code>) 등 화면 편의 설정을 기기 내부에만 저장합니다.</li><li><strong>비식별 방문 통계(dn_vid):</strong> 하루 방문 기기 수와 인기 앱 열람 통계를 확인하기 위해 브라우저에 생성된 임의의 난수 문자열(<code>dn_vid</code>)만 사용합니다. IP 주소·이름·계정 정보와 결합하지 않습니다.</li><li><strong>관리자 인증 정보:</strong> 운영자 전용 관리 모드에 한해 보안 토큰을 사용하며 일반 방문자에게는 적용되지 않습니다.</li></ul>
<h2>3. 쿠키 및 제3자 광고(Google 애드센스) 안내</h2><p>다람노트는 서비스 운영 및 콘텐츠 유지·개선을 위해 Google 애드센스(Google AdSense) 광고를 게재할 수 있습니다.</p><ul><li>Google을 포함한 제3자 공급업체는 쿠키를 사용하여 사용자의 이전 방문 기록을 바탕으로 광고를 게재할 수 있습니다.</li><li>사용자는 <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google 광고 설정</a>에서 맞춤 광고 사용을 중지하거나 브라우저 설정에서 쿠키 저장을 거부할 수 있습니다.</li><li>광고 정책 및 교육 환경 보호 기준을 준수하여 학습에 지장을 주는 유해 광고가 노출되지 않도록 관리합니다.</li></ul>
<h2>4. 외부 연결 사이트(연동 웹앱)에 관한 안내</h2><p>다람노트 홈 화면의 앱 아이콘을 누르면 각 학습·학급·게임 웹앱의 개별 주소로 이동합니다. 외부 도메인으로 연결된 서비스의 데이터 처리는 해당 서비스의 운영 정책을 따릅니다.</p>
<h2>5. 개인정보 보호 문의</h2><p>개인정보 처리와 관련한 문의나 정책 개선 의견은 <a href="/contact">문의하기 페이지</a>를 통해 접수해 주시면 신속히 확인하고 답변드리겠습니다.</p></div>`;
    return renderDocShell({ path: "/privacy", title: "개인정보처리방침", desc: "다람노트(daramnote.com)의 학생 개인정보 비수집 원칙, 비식별 방문 통계, 브라우저 로컬 저장소 및 Google 애드센스 쿠키 관련 개인정보처리방침입니다.", contentHtml });
  }
  if (normP === "/contact") {
    const c = contactCfg || { contact: "인스타그램 DM", contactUrl: "" };
    const dmBtn = /^https:\/\/[^\s"'<>]+$/.test(c.contactUrl || "") ? '<a class="dm-btn" href="' + escHtml(c.contactUrl) + '" target="_blank" rel="noopener noreferrer">📩 인스타그램 DM 보내기</a>' : "";
    const contentHtml = `<nav class="crumb"><a href="/">다람노트 홈</a><span>›</span><span>문의하기</span></nav>
<section class="hero-card"><div class="pill-row"><span class="pill">📩 문의하기</span><span class="pill muted">오류 제보 · 학급 도입 · 제안</span></div><h1>다람노트 문의 및 자주 묻는 질문</h1><p class="lead">웹앱 접속 오류 제보, 새로운 수업 도구 제안, 우리 반 전용 앱(다람연산·학급은행·아이디어 보드) 도입 문의는 아래 채널로 편하게 연락해 주세요.</p></section>
<div class="article-card">
<h2>1. 운영자 연락처</h2>
<div class="ask-box"><p>🐿️ 다람노트 운영자(다람쌤)에게 바로 연락하기<br><strong>${escHtml(c.contact || "인스타그램 DM")}</strong></p>${dmBtn}</div>
<p>문의하실 때 <strong>사용 중인 기기(PC·크롬북·아이패드 등)</strong>와 <strong>앱 이름·발생한 상황</strong>을 함께 적어 주시면 훨씬 빠르게 확인하고 안내해 드릴 수 있습니다.</p>
<h2>2. 자주 묻는 질문 (FAQ)</h2>
<h3>Q1. 다람노트 앱들은 무료로 사용할 수 있나요?</h3><p>다람노트 홈 화면에 공개된 학습·학급·교육용 게임 웹앱과 모든 활용 가이드는 별도 회원가입 없이 무료로 자유롭게 이용하실 수 있습니다. 학급별 서버 설정이 필요한 전용 버전(다람연산·학급은행·아이디어 보드)은 <a href="/try/math">실제 화면 둘러보기</a>를 보신 뒤 문의해 주세요.</p>
<h3>Q2. 학교 태블릿에서 특정 앱이 열리지 않아요.</h3><p>학교 보안 필터나 브라우저 팝업 차단 때문인 경우가 많습니다. 먼저 <a href="/guides/short-url-and-device-tips">짧은 주소 및 기기 세팅 가이드</a>의 체크리스트를 확인해 보시고, 계속 접속이 안 된다면 학교망 환경과 오류 화면 내용을 알려 주세요.</p>
<h3>Q3. 학생 이름이나 개인정보가 저장되나요?</h3><p>다람노트 홈 화면과 가이드 페이지는 학생의 이름, 이메일, 전화번호, IP 등 개인정보를 수집하지 않습니다. 자세한 내용은 <a href="/privacy">개인정보처리방침</a>에서 확인하실 수 있습니다.</p>
<h3>Q4. 원하는 기능이나 새로운 교실 앱을 제안할 수 있나요?</h3><p>물론입니다. 초등 교실에서 반복적으로 불편했던 작업이나 학생들과 해 보고 싶은 활동 아이디어를 보내 주시면 검토 후 업데이트에 적극 반영하고 있습니다.</p></div>`;
    return renderDocShell({ path: "/contact", title: "문의하기", desc: "다람노트(daramnote.com) 운영자 연락처, 오류 제보, 학급 전용 앱 도입 문의 및 자주 묻는 질문(FAQ) 안내 페이지입니다.", contentHtml });
  }
  return null;
}

/* ==== EN-PAGES START ==== */
/* ── 영어 페이지 (/en, /en/apps/*, /en/about, /en/privacy) ─────────────────
   build-en.mjs 가 이 파일을 daramnote-worker.js 의 "EN-PAGES" 표시 사이에 끼워 넣음.
   앱 소개 글은 앱 id 로 찾고, 실제 주소·아이콘·공개 여부는 KV 의 실서버 데이터(publicView)를 따름.
   → 관리자 화면에서 숨기거나 보관함으로 옮긴 앱은 영어 페이지·사이트맵에서도 저절로 빠짐. */
const EN_UPDATED = "2026-12-09";
const EN_CATS = {
  study: { label: "Study Apps", icon: "📚", blurb: "Literacy, English and other languages, coding, typing and daily-habit tools for elementary students." },
  class: { label: "Classroom Apps", icon: "🏫", blurb: "Tools for running the classroom: boards, timers, random pickers, voting, PDF and photo editing, publishing." },
  game: { label: "Educational Games", icon: "🎮", blurb: "Board games, puzzles and strategy games used for break time, class rewards and subject-linked play." },
  teacher: { label: "Teacher Tools & Class Systems", icon: "🧰", blurb: "Teacher-side tools and full class systems (math practice, class economy, idea board) with screenshot tours." },
};
const EN_APPS = {
  /* ── Study ── */
  coding: { path: "daram-coding", cat: "study", grades: "Grades 3–6", tag: "Block coding with 35 algorithm missions and free projects",
    intro: "Daram Coding is a block-based coding classroom in the style of Scratch and Entry. Students snap blocks together to move characters, repeat actions, branch on conditions and build small games and animations — no account or installation needed, and work is saved automatically.",
    features: ["Learn mode with 35 step-by-step algorithm missions (sequence, loops, conditions, variables)", "Make mode for free projects with multiple scenes, sprites and backgrounds", "My Projects shelf and a class gallery to show finished work", "Large touch targets that work on tablets and interactive whiteboards"],
    classroom: "Start the class on a shared mission, then let fast finishers move to Make mode. Because nothing needs a login, it fits short coding blocks in practical-arts or creative-activity time." },
  engvoca: { path: "daily-english-vocab", cat: "study", grades: "Grades 1–6", tag: "Daily English words by grade, with listening",
    intro: "Daily English Vocab is a daily English word routine. Each student picks their level (from 1st to 6th grade), chooses how many words to learn per day and enters a nickname. The app then serves today's words in small sets with pronunciation, followed by a mini check quiz.",
    features: ["Levels split by grade and an adjustable daily goal", "Pronunciation audio and a hands-free auto-advance mode", "Mini check quiz and a wrong-answer notebook for review", "Study streaks, word games, a sticker book and cheering for friends", "A personal code to continue on another device, which parents can also use to see progress"],
    classroom: "Use it as a 5–10 minute morning routine or an English-class warm-up. Students who finish early can review earlier sets." },
  hanja: { path: "daily-hanja", cat: "study", grades: "Grades 3–6", tag: "Learn one Chinese character (Hanja) a day",
    intro: "Daily Hanja introduces Chinese characters (Hanja) a little at a time. Each character comes with its meaning and reading, a child-friendly story of how its shape came about, and everyday Korean words that use it. Because so much Korean vocabulary comes from Hanja, this helps students understand the words in their textbooks.",
    features: ["Meaning, reading and the origin of each character's shape", "Example words with simple Korean definitions", "Similar-looking characters and opposites to avoid confusion", "Spaced review that shows which characters are due today, tomorrow and the day after"],
    classroom: "Show the day's character on the board during morning activities and ask students to find words that contain it in their reading." },
  haru: { path: "one-page-a-day-journal", cat: "study", grades: "Grades 1–6", tag: "Handwritten digital diary with smart handwriting smoothing",
    intro: "One Page a Day is a digital diary that keeps the feel of handwriting. Students write with a pen or finger on lined paper, add stickers, photos and text, and an optional smoothing feature straightens shaky lines and tidies handwriting without erasing what they wrote.",
    features: ["Pen, pencil, highlighter, eraser, text and photo tools", "Handwriting smoothing: steadier strokes, lines aligned to the ruling, neat shapes", "Mood and weather stamps plus random writing prompts", "Entries stay on the device — nothing is uploaded"],
    classroom: "Good for daily journaling, reflection after field trips or reading logs on tablets. Writing prompts help students who do not know what to write." },
  paper: { path: "kids-daily-class-newspaper", cat: "study", grades: "Grades 3–6", tag: "Read the class newspaper online every day",
    intro: "Kids Daily News is a reader for a class newspaper. The teacher uploads each issue as a PDF, and students read it on screen page by page or as one long scroll, react with a like, and save or print it.",
    features: ["Page-by-page or continuous reading with zoom", "Archive of past issues by date", "Like button, link copy, print and PDF download", "Teacher management screen for uploading issues"],
    classroom: "Publish a short class or school newspaper and use it for morning reading, news discussions or Korean-class reading comprehension." },
  typing: { path: "typing-rain", cat: "study", grades: "Grades 2–6", tag: "Typing game: falling-word rain and sentence typing",
    intro: "Typing Rain is a keyboard practice game. In Word Rain, words fall from the sky and students type them before they reach the ground; in Sentence mode, students type whole sentences for speed and accuracy.",
    features: ["Two modes: Word Rain and Sentence Typing", "Five difficulty levels from very easy to very hard", "Score, combo, typing speed (CPM) and accuracy results", "Class leaderboard using nicknames only"],
    classroom: "Use it at the start of computer lessons or as a reward activity. The leaderboard motivates steady practice without collecting real names." },
  vibe: { path: "vibe-coding-lab", cat: "study", grades: "Grades 5–6", tag: "Describe a game in words and AI builds it",
    intro: "Vibe Coding Lab lets students experience 'vibe coding': they describe a game in plain words and an AI assistant writes the code and shows the playable result. The key lesson is that clear, detailed instructions produce results closer to what you imagined.",
    features: ["Make mode: write a prompt, get a playable game, then ask for fixes", "Challenge missions and a side-by-side comparison lab for vague vs. detailed prompts", "A prompt-writing tips page and a shelf of saved creations", "Shows what the AI understood and the generated code"],
    classroom: "Use it in AI or digital-literacy lessons to teach how to give precise instructions and to discuss what AI can and cannot guess." },
  chin: { path: "speaking-chinese", cat: "study", grades: "Upper elementary and up", tag: "Chinese speaking practice with pronunciation scoring",
    intro: "Speaking Chinese is a speaking trainer modeled on the TSC (Test of Spoken Chinese) format. Learners hear a question, answer out loud, and the browser's speech recognition checks their pronunciation.",
    features: ["Question audio played with the device's Chinese voice", "Speech recognition scoring (works best in Chrome or Edge)", "Practice settings for different question types"],
    classroom: "Suitable for after-school language clubs or self-study. A device with a Chinese (Simplified) voice installed is needed for audio." },
  opic: { path: "speaking-english", cat: "study", grades: "Upper elementary and up", tag: "English speaking practice in the OPIc style",
    intro: "Speaking English is a conversation trainer modeled on the OPIc test style. Learners listen to everyday-situation questions, answer aloud, and get feedback from the browser's speech recognition.",
    features: ["Situational questions about daily life, school and hobbies", "Spoken answers checked with speech recognition (Chrome or Edge)", "Adjustable settings for practice"],
    classroom: "Use it for short speaking drills or as homework for students who want more speaking practice." },
  geulssugi: { path: "writing-mirror", cat: "study", grades: "Grade 6 (also grades 4–5)", tag: "Writing coach that guides planning, drafting and self-review",
    intro: "Writing Mirror is a writing helper for 6th-grade Korean class that covers every genre in the curriculum. It walks students through four stages — plan, draft, 'mirror' feedback and reflection — with planning questions and checklists that change for each genre.",
    features: ["Nine writing genres, each with its own planning questions and checklist", "Mirror feedback with color cards: strengths, places to look again and questions to think about", "Genre stamp board and badges for finished pieces", "Personal writing shelf and export of all writing to a file", "Full-screen \"show the teacher\" view"],
    classroom: "Use it across a writing unit: plan together, draft individually, then use the mirror checklist for peer or self-review before publishing." },
  sudam: { path: "math-talk-discussion", cat: "study", grades: "Grades 5–6", tag: "Real-time math discussion software for the whole class",
    intro: "Math Talk (Sudam) is a discussion tool for math lessons. The teacher opens a discussion room with a question, students join with a room number and write their claim and reasoning, and the teacher sees responses live and can introduce counterexample cards to push the discussion further.",
    features: ["Teacher and student roles with a shared room number", "Students post a claim plus the reason behind it", "Live view of all responses for the teacher", "Counterexample cards to challenge thinking", "Demo mode that works without a server for previewing"],
    classroom: "Use it for 'Is this always true?' style tasks where students must justify their answers and respond to counterexamples." },
  timemachine: { path: "time-machine-day", cat: "study", grades: "Grade 6 (moral education)", tag: "Draw a day in a unified Korea and turn it into an animated GIF",
    intro: "Time Machine Day is an activity sheet app for the 6th-grade moral education unit on the path to a unified Korean Peninsula. Students choose a future self, pick a place to arrive, draw what they do in the morning, afternoon and evening, write one line for each, and export the three drawings as an animated GIF.",
    features: ["Guided four-step activity with a friendly guide character", "Drawing canvas for morning, afternoon and evening scenes", "One-line writing for each scene", "Built-in GIF maker — no extra software needed"],
    classroom: "Use it as the main activity of the unification lesson and share the GIFs in a class gallery or presentation." },
  eco: { path: "eco-farming-memory-game", cat: "study", grades: "Grade 6 (practical arts)", tag: "Memory card game about sustainable, eco-friendly farming",
    intro: "Eco Farming is a card-matching memory game for the 6th-grade practical arts unit on sustainable agriculture. Students flip cards to find matching pairs of eco-friendly farming pictures and learn the terms through a card encyclopedia.",
    features: ["12, 18 or 24 cards (the 24-card set matches the printed worksheet)", "Solo, two-player or four-player group modes", "Timer and flip count", "Card encyclopedia that explains each farming method"],
    classroom: "Play in pairs or groups after introducing eco-friendly farming, then review the card encyclopedia together." },
  energy: { path: "resources-and-energy-explorer", cat: "study", grades: "Grades 5–6 (science)", tag: "Interactive science book on resources and energy",
    intro: "Resources & Energy Explorer is an interactive book for the elementary science unit on resources and energy. Each chapter follows the same learning cycle: predict, run a virtual experiment, open the explanation flap, and take a challenge question.",
    features: ["Predict → experiment → reveal → challenge in every chapter", "Animated virtual experiments", "Keyboard arrow navigation and a motion-pause button", "Progress stays in the browser on the device"],
    classroom: "Use it to introduce or review the unit, or as a station activity where students work through chapters at their own pace." },

  /* ── Classroom ── */
  classon: { path: "class-on-classroom-start-screen", cat: "class", grades: "All grades (teacher)", tag: "Start screen for the classroom interactive whiteboard",
    intro: "Class ON is a start screen for classroom interactive whiteboards. It brings together a board for writing, class tools, materials and favorite apps so the teacher can open the day from one place.",
    features: ["Whole-board writing space", "Focus screen ('eyes on the teacher') and class time reminders", "Classroom decoration and saved layouts on the device", "Phone QR camera to put photos from a phone onto the board", "Landscape and zoom options for large displays"],
    classroom: "Set it as the browser home page on the classroom display and use it to start lessons, show timers and gather attention." },
  daheat: { path: "task-forest-done-board", cat: "class", grades: "All grades", tag: "Visual 'I'm done!' board where finished students grow the class forest",
    intro: "Task Forest is a visual completion board. When students finish a task, they tap their character and move it up into the forest, so the whole class can see progress at a glance and celebrate when everyone is done.",
    features: ["Each student picks a character", "Tap or long-press to mark a task complete", "Live count of how many students have finished", "Teacher room to set up the class and the activity shown on the board", "Saved automatically in the browser"],
    classroom: "Display it on the board during independent work so students can check in without interrupting, and you can see who still needs help." },
  garden: { path: "marble-garden-random-picker", cat: "class", grades: "All grades", tag: "Random picker where marbles race to the finish",
    intro: "Marble Garden is a free random picker. Enter names, and hand-drawn fruit marbles race down a track; the order they finish decides who goes first. It turns picking presenters or groups into a fun moment.",
    features: ["Enter names separated by commas or line breaks; 'Name*3' gives three marbles", "Several tracks such as jungle, volcano, glacier, desert and space", "Speed control, full screen and music", "Comeback devices keep races exciting until the end"],
    classroom: "Use it to choose presentation order, quiz turns or group leaders in a way that feels fair to students." },
  mic: { path: "class-mic-studio", cat: "class", grades: "All grades (teacher)", tag: "Turn a device into a classroom microphone with a Bluetooth speaker",
    intro: "Class Mic (BT MIC Studio) turns a phone or tablet into a microphone that plays through a connected Bluetooth speaker. It has modes for announcements, karaoke and outdoor amplification, with volume boost and echo control.",
    features: ["Mute, sound test and live input level meter", "Announcement, karaoke and outdoor modes", "Volume boost and echo (reverb) slider", "iPhone direct-output mode for Safari"],
    classroom: "Use it for presentations, school events, PE outdoors or any time a teacher or student needs to be heard in a large space." },
  photo: { path: "class-photo-studio", cat: "class", grades: "Teachers", tag: "Photo editor that blurs faces and makes collages on the device",
    intro: "Class Photo Studio is a photo editor for teachers who share class photos. It can automatically find and cover faces, remove backgrounds, adjust and crop photos, and build collages — all processed on the device without uploading photos to a server.",
    features: ["Automatic face detection with blur, mosaic or sticker covers", "Background removal and partial masking", "Color correction, cropping to standard sizes and collages", "Batch processing for many photos at once"],
    classroom: "Use it before posting photos to class notices or newsletters to protect students' privacy." },
  vote: { path: "round-like-vote", cat: "class", grades: "All grades", tag: "One like per round — a live voting tool for presentations",
    intro: "Round Like is a simple live voting tool. The teacher starts a session with a number of rounds, students join with a four-digit code or QR code, and in each round every student can give one like. The teacher reveals the result for each round.",
    features: ["1 to 20 rounds per session", "Students join with a 4-digit code or QR code", "Live count of connected devices", "Round-by-round results on the teacher screen"],
    classroom: "Use it for presentation feedback, choosing the best idea among groups, or quick opinion checks." },
  pdf: { path: "pdf-editor", cat: "class", grades: "Teachers", tag: "Merge, split, add names and edit PDFs in the browser",
    intro: "PDF Editor is a browser-based PDF tool for teachers. It merges and splits files, adds pages and photos, puts names or stamps on pages, draws and highlights, numbers pages, compresses file size and even edits existing text.",
    features: ["Merge, split, reorder and delete pages", "Add text, name labels, stamps, signatures, highlighter, boxes and pen drawings", "Edit existing text on the page", "Page numbers in one step and file-size compression", "Files are processed in the browser"],
    classroom: "Useful for preparing worksheets with student names, combining forms and shrinking files before uploading." },
  factcheck: { path: "fact-check-note", cat: "class", grades: "Teachers", tag: "Compare two accounts and get neutral follow-up questions",
    intro: "Fact-Check Note is a reference tool for teachers handling student conflicts. Enter two accounts of an event, and it highlights where the details differ — time, place, people, quantities and negative expressions — and suggests neutral questions to ask. It does not detect lies or make judgments.",
    features: ["Side-by-side input for a first and a later account", "Differences grouped by time, place, people and quantities", "Neutral rephrased questions for calm conversations", "Input stays on the device and is not sent to a server"],
    classroom: "Use it to prepare for a fair conversation, not to judge or punish students; it is a support tool only." },
  ebook: { path: "ebook-workshop", cat: "class", grades: "Grades 3–6", tag: "Write, design and publish eBooks as EPUB, PDF or web books",
    intro: "eBook Workshop is a free eBook maker. Students write chapters, design a cover, choose a text style and export their book as EPUB, PDF or a web book. Teachers can also combine student work into a class anthology.",
    features: ["Book info, cover design and body style settings", "Parts and chapters for longer works", "Export to EPUB, PDF and web book", "Class anthology builder", "Books are stored only in the browser; back up with a book file"],
    classroom: "Use it for class anthologies, picture books, report books or end-of-year writing collections." },
  appmxcmar8db6c: { path: "class-radio-anonymous-stories", cat: "class", grades: "Grades 4–6", tag: "Anonymous story box styled as a class radio station",
    intro: "Class Radio is an anonymous story box designed like a late-night radio show. Students first think about who they want to send a message to and why, then write a story on an anonymous postcard that only the 'DJ' teacher can read. Gentle background music sets the mood.",
    features: ["Guided steps for planning what to say and to whom", "Anonymous postcards visible only to the teacher", "Background music options", "Linked to the Korean-class goal of organizing and expressing what you want to say"],
    classroom: "Read selected stories aloud as a class 'radio show' to build empathy and a warm class climate." },
  appmxco0lj86a9: { path: "pe-whistle", cat: "class", grades: "All grades (teacher)", tag: "Loud digital whistle and game timer for PE",
    intro: "PE Whistle is a digital whistle for PE in the gym or on the playground. It plays standard signal patterns with one tap — one blast to start, two to stop, three to gather, a long blast to end — and includes a game timer that blows the final whistle automatically.",
    features: ["Several whistle sounds plus a buzzer", "Press-and-hold whistle and one-touch signal patterns", "Volume boost, pitch control and vibration", "Game timer with automatic final whistle", "High-contrast screen for outdoor use"],
    classroom: "Connect a speaker and use it to manage PE games, relay races and outdoor events." },
  kidspaint: { path: "kids-paint-studio", cat: "class", grades: "All grades", tag: "Drawing studio with brushes, symmetry, layers and coloring pages",
    intro: "Kids Paint Studio is a full drawing app for children. It offers many brushes, a fill tool, shapes, stickers and text, along with symmetry and kaleidoscope drawing, rulers, a grid, stroke stabilization, layers, coloring pages and photo filters.",
    features: ["Brushes, eraser, smudge, fill, shapes, stickers and text", "Mirror and kaleidoscope (mandala) symmetry", "Rulers, grid and stroke stabilization", "Layers, selection and transform tools", "Coloring pages, photo filters, timelapse and gallery"],
    classroom: "Use it for art lessons, illustrations for writing projects or creative free time on tablets." },
  memo: { path: "teacher-sticky-memo-board", cat: "class", grades: "Teachers", tag: "Sticky notes, checklists and kanban for busy teachers",
    intro: "Sticky Memo Board is a quick note board for teachers. Jot down tasks, supplies and calls as sticky notes, turn them into checklists, sort them by category and view them as cards, a kanban board or a free layout.",
    features: ["Categories such as urgent, lessons, students, admin, parents and meetings", "Smart views: today, due soon, pinned and checklists", "Ready-made templates for supplies, parent calls and counseling notes", "Card, kanban and free layouts with several themes", "Auto-save, trash and backup"],
    classroom: "Keep it open on the teacher's computer to manage daily to-dos and deadlines." },

  /* ── Games ── */
  chess: { path: "kids-chess", cat: "game", grades: "All grades", tag: "Learn chess with friends, against AI and through puzzles",
    intro: "Kids Chess (Magic Chess Kingdom) is a chess game for children with the full rules — castling, en passant, pawn promotion and checkmate. Play with a friend on one screen, challenge a computer opponent at four levels or solve chess puzzles.",
    features: ["Two-player mode on one device", "Computer opponent with four difficulty levels", "Chess puzzles from real positions", "Nickname rankings and 15 achievement badges"],
    classroom: "Use it in a board-game club or as a rainy-day activity that builds planning and concentration." },
  janggi: { path: "korean-chess-janggi", cat: "game", grades: "All grades", tag: "Korean chess with official rules, AI and checkmate puzzles",
    intro: "Janggi is Korean chess. This app follows the official rules — piece setup choices, scoring, bikjang and notation — and lets players face the computer at four levels, play two-player on one screen or solve checkmate puzzles verified by the engine.",
    features: ["Computer opponent from easy to very hard", "Two-player mode on one screen", "Checkmate puzzles checked by the engine", "Rules guide for every piece, scoring and notation", "Personal win/draw/loss record by level"],
    classroom: "A good way to introduce a traditional Korean game in social studies or creative-activity time." },
  omok: { path: "omok-gomoku", cat: "game", grades: "All grades", tag: "Five-in-a-row against the computer or a friend, with class tournaments and leagues",
    intro: "Omok Playground is the classic five-in-a-row game (Gomoku). Place stones on the intersections and be the first to connect five horizontally, vertically or diagonally. Play the computer at three levels, take turns with a friend on the same device, or run a class tournament or league. All records stay in the browser on that device.",
    features: ["Computer opponent at easy, normal and hard levels, with points by level", "One-on-one play with a friend on the same device", "Tournaments with automatic brackets", "Round-robin leagues ranked by points", "Overall rankings and match history with date filters", "Resign and draw options"],
    classroom: "Use computer games for practice at break time, and tournaments or leagues for class events. Passing one device around keeps brackets and rankings in one place." },
  rumicube: { path: "rummikub-companion", cat: "game", grades: "Grades 3–6", tag: "Number-tile game with an AI opponent and smart hints",
    intro: "Rummikub Companion is a number-tile game in the Rummikub style. Play solo against an AI opponent and use the AI hand advisor, which searches for the best combinations you can play from your tiles.",
    features: ["Solo play against an AI player", "AI hand advisor for the best possible play", "Sort tiles by color or number", "Builds number sense and pattern recognition"],
    classroom: "Use it as a math-flavored game for practicing runs, groups and planning ahead." },
  kart: { path: "kart-grand-prix", cat: "game", grades: "All grades", tag: "3D kart racing for the class using nicknames only",
    intro: "Kart Grand Prix is a 3D kart racing game made for a class. Students choose a nickname and kart color and race three laps against seven computer karts, or share a room number and race classmates online. No names, photos or contact details are collected.",
    features: ["Solo race against seven computer karts (works offline)", "Online races with friends using a room number", "Several tracks and seven items", "Two-player keyboard controls on one computer"],
    classroom: "A popular class reward or end-of-term event activity." },
  snake: { path: "snake-clash", cat: "game", grades: "All grades", tag: "Arcade snake battle with boss stages and an English-word mode",
    intro: "Snake Clash is an arcade snake battle. Guide your snake, grow by eating, defeat rivals and face a boss in every stage. An English-word mode links the game to vocabulary practice, and an online mode lets classmates play in the same room.",
    features: ["Normal, English-word and online battle modes", "Load a word list from Daily English Vocab or paste your own", "Customize color, pattern, eyes and decorations", "Bot difficulty and number of rivals settings"],
    classroom: "Use the English-word mode as a reward after vocabulary practice." },
  ocean: { path: "wild-ocean-raft-survival", cat: "game", grades: "Grades 3–6", tag: "Build and grow a raft community on the open sea",
    intro: "Wild Ocean is a raft survival and building game. Expand your raft, welcome residents, research new technology, send out expeditions and trade with others, while production continues even when the screen is resting.",
    features: ["Build, residents, research, expedition and trade menus", "Records and achievements", "Idle production calculated when you return"],
    classroom: "Use it as free-time play that practices planning and resource management." },
  schooldash: { path: "school-guardians-tower-defense", cat: "game", grades: "All grades", tag: "School-themed tower defense with club guardians",
    intro: "School Guardians is a stage-based tower defense game set in a school. Place club 'guardians' on empty spots to protect the school gate, upgrade them up to level 6, unlock special abilities and call support such as the school nurse.",
    features: ["Five chapters with boss stages", "Club guardians with upgrades and special skills", "Support actions using pencil currency", "Best-record tracking"],
    classroom: "Good as a reward game that encourages strategy and planning." },
  caravan: { path: "color-caravan-puzzle", cat: "game", grades: "All grades", tag: "Color puzzle: clear same-colored pixel blocks with ink spirits",
    intro: "Color Caravan is a color puzzle game. Choose ink from the queue and send it along a rail of light to clear the outer blocks of the same color until a pixel picture is complete.",
    features: ["120 stages across themed areas", "Rail slots that require planning ahead", "Undo, color hint and shuffle helpers"],
    classroom: "A calm puzzle for break time that builds attention and planning." },
  pill: { path: "pill-defense", cat: "game", grades: "All grades", tag: "Vertical shooter: break falling block towers with pills",
    intro: "Pill Defense is a vertical shoot-and-defend game. Move a cell left and right to fire pills at descending blocks, collect allies and choose upgrades to grow stronger before the blocks cross the defense line.",
    features: ["Drag, mouse or arrow-key control with auto-fire", "Wave and level progression", "Upgrade choices after leveling up", "Breakable boxes with rewards"],
    classroom: "A short arcade game suitable as a quick reward." },
  pixel: { path: "pixel-flow-puzzle", cat: "game", grades: "All grades", tag: "Clear pixel art with colored bags in 100 levels",
    intro: "Pixel Flow is a puzzle board where you empty a dot picture with colored bags. Pick bags from four stacks, send them onto a track and each bag removes as many pixels of its color as its number. Clear the whole picture within the bag limit to win.",
    features: ["30×33 board with 31 designs and 100 levels", "Perfect combos for using a bag exactly", "Undo (three per board) and hint", "Encourages counting and planning"],
    classroom: "A thinking puzzle that quietly practices estimation and number sense." },
  pet: { path: "pet-survival-merge-defense", cat: "game", grades: "All grades", tag: "Merge cute pets to defend Daram-ssam",
    intro: "Pet Survival is a merge defense game. Summon six kinds of pets onto the grid, merge two of the same pet and level to make a stronger one, and let them automatically attack enemies on the path before they reach the base.",
    features: ["Summon, merge and upgrade with coins", "Waves of enemies with increasing difficulty", "Speed control and pause"],
    classroom: "A short strategy game for break time or class rewards." },
  skysquad: { path: "sky-squad-coop-shooter", cat: "game", grades: "All grades", tag: "Co-op flight shooter for up to six players, 1,200 stages",
    intro: "Sky Squad is a cooperative flight shooter. Up to six friends fly together to clear 1,200 stages split into twelve themed expeditions, from storm and dimension-rift worlds to space and a journey inside the human body.",
    features: ["Up to six players in one room", "1,200 stages across twelve parts", "Different planes with their own abilities", "Landscape play on tablets and phones"],
    classroom: "A teamwork game for class events where students must cooperate to progress." },
  bloodmoon: { path: "blood-moon-sanctuary", cat: "game", grades: "Grades 5–6", tag: "Idle survival game with handcrafted dungeons and a math trial",
    intro: "Blood Moon Sanctuary is an idle survival game. Your sanctuary hunts on its own while you upgrade equipment, collect relics and fight pattern-based bosses across 16 handcrafted dungeons, with manual controls available too. A math trial mode adds practice problems.",
    features: ["16 dungeons with treasure and secret chests", "Bosses with attack patterns", "Relics, alchemy and stat upgrades", "Math trial challenges", "Manual control with keyboard or joystick"],
    classroom: "Suitable for older students as a free-time game; the math trial adds a learning element." },
  foodtycoon: { path: "cafeteria-tycoon", cat: "game", grades: "All grades", tag: "Grow your school cafeteria in an isometric tycoon game",
    intro: "Cafeteria Tycoon is an isometric management game about running a school cafeteria. Serve students, hire staff, upgrade facilities, complete daily events and goals, and raise your school's popularity and rank.",
    features: ["Hire up to five staff per job", "Daily events, goals and school ranks", "Permanent upgrades bought with medals", "Hall of fame for past schools"],
    classroom: "A management game that introduces income, costs and investment in a fun way." },
  explore: { path: "daram-explorers", cat: "game", grades: "All grades", tag: "Spend energy to uncover land hidden under the clouds",
    intro: "Daram Explorers is an exploration game. Use energy to clear the clouds covering the map, gather resources, fill orders, decorate and grow your land.",
    features: ["Cloud-covered map to uncover", "Storage, orders, market and tasks", "Collection book, shop, gifts and festivals"],
    classroom: "A relaxing game for free time." },
  eggstar: { path: "egg-to-star-pixel-pet", cat: "game", grades: "All grades", tag: "Hatch, feed and raise a pixel pet that evolves",
    intro: "Egg to Star is a pixel pet game in the classic virtual-pet style. Hatch an egg, then feed, play with, clean and study with your pet. How you care for it decides which of eight adult forms it grows into.",
    features: ["Daily missions that reward coins and care points", "Shop and dress-up items", "Care diary and a collection book", "Rare evolutions, including one unlocked by answering 50 study questions"],
    classroom: "Teaches responsibility and routine; the study-linked evolution encourages practice." },
  archers: { path: "castle-wall-archers", cat: "game", grades: "All grades", tag: "3D runner: shoot rune stones to grow your archer army",
    intro: "Castle Wall Archers is a 3D runner. Drag to move while arrows fire automatically; shoot blue rune stones to recruit more archers, break watchtowers for golden runes, avoid traps and defeat a boss at the end of each stage.",
    features: ["Power-up pillars for fire arrows and golem allies", "Traps such as saw blades and spike floors", "Five rotating bosses", "Upgrade shop with gold"],
    classroom: "A quick action game for rewards and break time." },
  herb: { path: "forest-herb-clinic", cat: "game", grades: "All grades", tag: "3D management game: gather herbs, brew potions, heal patients",
    intro: "Forest Herb Clinic is a 3D management game. Gather herbs, brew potions on the workbench, treat patients and grow a small village pharmacy into a bigger clinic. Diagnosis questions add a learning element.",
    features: ["Daily cycle with end-of-day results", "Upgrades, decoration, collection book and achievements", "Diagnosis questions and a study record saved only on the device", "Difficulty, sound theme and graphics settings"],
    classroom: "A calm management game where students plan their day and resources." },
  daramteam: { path: "daram-squad", cat: "game", grades: "All grades", tag: "3D expedition: gather friends and win back the acorn forest",
    intro: "Daram Squad is a 3D expedition game. Lead Captain Daram, collect acorns, recruit squirrel friends to grow your squad and destroy every slime nest to win back the acorn forest. No personal information is asked for or stored.",
    features: ["Drag to move the captain", "Recruit friends to grow the squad", "Several paths with best-time records"],
    classroom: "A short, friendly game for rewards and free time." },
  castlewar: { path: "blue-castle-war", cat: "game", grades: "All grades", tag: "Draw lines to send soldiers and capture castles",
    intro: "Blue Castle War is a strategy game. Draw a line from your blue castle to another castle and half of your soldiers march along it; if you send more soldiers than the castle has, it becomes yours. Capture every castle to clear the stage.",
    features: ["Simple line-drawing controls", "Stage-by-stage difficulty", "Practices comparing quantities and timing"],
    classroom: "Good for quick strategy play that also uses number comparison." },
  trade: { path: "trade-voyage", cat: "game", grades: "Grade 6 (social studies)", tag: "Trading voyage game for the 'trade in the world' unit",
    intro: "Trade Voyage is a trading game for the 6th-grade social studies unit on world trade. In Chapter 1, students sail from Byeokrando, Goryeo's great port, carrying ginseng and paper to Song China. In Chapter 2, they leave Busan and trade semiconductors, cars, crude oil and iron ore across 13 world ports while news events such as tariffs and canal accidents change prices.",
    features: ["Two chapters: historical Goryeo trade and modern world trade", "Short, normal and long play lengths", "Requests, treasures and achievements", "Clear learning goals: imports, exports and why countries trade"],
    classroom: "Use it as the hands-on activity of the trade unit, then discuss why prices changed during the voyage." },

  /* ── Teacher tools & class systems ── */
  "try-math": { path: "daram-math", cat: "teacher", grades: "Grade 6", tag: "Arithmetic practice that grows with a character — screenshot tour",
    intro: "Daram Math is a 6th-grade arithmetic app that feels like a game. Students practice every computation unit of both semesters, see a concept card before each sub-unit, and earn rewards to raise a squirrel character, explore and battle. Teachers get learning analytics with automatic error-cause analysis, progress and assignments on one screen.",
    features: ["All arithmetic units for both semesters with concept cards", "Automatic analysis of why answers were wrong", "Character growth, exploration and battle rewards", "Teacher analytics, progress tracking and assignments"],
    classroom: "This class system runs on a separate server for each class. The preview page shows real screenshots taken with test students only.",
    openLabel: "See the screenshot tour (Korean)" },
  "try-bank": { path: "class-bank-economy", cat: "teacher", grades: "Grades 4–6", tag: "Class economy system: jobs, salary, taxes, savings and stocks — screenshot tour",
    intro: "Class Bank is a classroom economy system. Students clock in, work class jobs and part-time jobs, earn a salary, pay taxes and decide how to save, invest and spend. Teachers set pay, taxes, bank and shop rules to fit their class and switch more than 60 features on or off.",
    features: ["Clock-in, jobs, part-time work and weekly pay", "Savings accounts, loans and a class stock market", "Class shop, village and class feed", "More than 60 features that the teacher can turn on or off"],
    classroom: "This class system runs on a separate server for each class. The preview page shows real screenshots taken with test students only.",
    openLabel: "See the screenshot tour (Korean)" },
  "try-idea": { path: "idea-board", cat: "teacher", grades: "Grades 3–6", tag: "Real-time idea board for the whole class — screenshot tour",
    intro: "Idea Board is a real-time board where the whole class shares ideas. Students post text, photos, drawings and files to topic boards and continue the conversation with likes and comments. Teachers manage boards, student accounts, pinned notices and locks, and can save boards as PDF.",
    features: ["Real-time topic boards with cards", "Drawing, photos and file attachments", "Likes, comments and messages", "Pinned notices, locking and PDF export for teachers"],
    classroom: "This class system runs on a separate server for each class. The preview page shows real screenshots taken with test students only.",
    openLabel: "See the screenshot tour (Korean)" },
  tool: { path: "teacher-toolbox", cat: "teacher", grades: "Teachers", tag: "AI drafting tools plus seat charts, short links and HWP compression",
    intro: "Teacher Toolbox gathers tools for elementary school teachers' daily work. Pick a tool, fill in a few fields and AI drafts the result — for example school-record comments and lesson materials — ready to copy. It also includes non-AI tools that work instantly.",
    features: ["16 AI drafting tools for common teacher paperwork", "Seat-change tool with dramatic one-by-one reveal and optional fixed seats", "Link shortener and HWP/HWPX file-size reducer (processed on your computer)", "Shortcuts to PDF Editor and Fact-Check Note"],
    classroom: "Use it to cut down repetitive writing tasks; always review AI drafts before using them." },
};

const EN_NAMES = {
  coding: "Daram Coding", engvoca: "Daily English Vocab", hanja: "Daily Hanja", haru: "One Page a Day", paper: "Kids Daily News",
  typing: "Typing Rain", vibe: "Vibe Coding Lab", chin: "Speaking Chinese", opic: "Speaking English", geulssugi: "Writing Mirror",
  sudam: "Math Talk (Sudam)", timemachine: "Time Machine Day", eco: "Eco Farming Memory Game", energy: "Resources & Energy Explorer",
  classon: "Class ON", daheat: "Task Forest", garden: "Marble Garden Random Picker", mic: "Class Mic", photo: "Class Photo Studio",
  vote: "Round Like", pdf: "PDF Editor", factcheck: "Fact-Check Note", ebook: "eBook Workshop", appmxcmar8db6c: "Class Radio",
  appmxco0lj86a9: "PE Whistle", kidspaint: "Kids Paint Studio", memo: "Sticky Memo Board", chess: "Kids Chess", janggi: "Janggi (Korean Chess)",
  omok: "Omok Playground", rumicube: "Rummikub Companion", kart: "Kart Grand Prix", snake: "Snake Clash", ocean: "Wild Ocean Raft",
  schooldash: "School Guardians", caravan: "Color Caravan", pill: "Pill Defense", pixel: "Pixel Flow", pet: "Pet Survival",
  skysquad: "Sky Squad 1200", bloodmoon: "Blood Moon Sanctuary", foodtycoon: "Cafeteria Tycoon", explore: "Daram Explorers",
  eggstar: "Egg to Star", archers: "Castle Wall Archers", herb: "Forest Herb Clinic", daramteam: "Daram Squad", castlewar: "Blue Castle War",
  trade: "Trade Voyage", "try-math": "Daram Math", "try-bank": "Class Bank", "try-idea": "Idea Board", tool: "Teacher Toolbox",
};

function enAppList(pub) {
  const apps = (pub && pub.apps) || {};
  return Object.keys(EN_APPS).filter((id) => apps[id] && apps[id].url).map((id) => {
    const a = apps[id], e = EN_APPS[id];
    return { id, e, a, name: EN_NAMES[id] || a.name };
  });
}

function enShell({ path, title, desc, contentHtml, jsonLd = null, altKo = null }) {
  const canonical = SITE_URL + path;
  const ld = jsonLd ? '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>" : "";
  const alt = altKo ? '<link rel="alternate" hreflang="ko" href="' + SITE_URL + altKo + '">\n<link rel="alternate" hreflang="en" href="' + canonical + '">\n<link rel="alternate" hreflang="x-default" href="' + SITE_URL + altKo + '">\n' : "";
  const sb = (href, ico, tx) => '<a class="nav-item' + (path === href ? " active" : "") + '" href="' + href + '"><span class="nav-left"><span class="nav-ico">' + ico + '</span><span class="nav-tx">' + escHtml(tx) + "</span></span></a>";
  const on = (pre) => (path === pre || (pre === "/en/apps" && path.startsWith("/en/apps/"))) ? ' class="on"' : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escHtml(title)} · DaramNote</title>
<meta name="description" content="${escHtml(desc)}">
<link rel="canonical" href="${canonical}">
${alt}<meta property="og:type" content="website">
<meta property="og:site_name" content="DaramNote">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${escHtml(title)} · DaramNote">
<meta property="og:description" content="${escHtml(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE_URL}/icon-512.png">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" as="style" crossorigin href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6673872791902228" crossorigin="anonymous"></script>
<script>try{if(localStorage.getItem("dn_dark")==="1")document.documentElement.classList.add("dn-dark")}catch(e){}</script>
${ld}
<style>${DOC_CSS}${EN_CSS}</style>
</head>
<body>
<div class="shell">
  <aside class="rail" aria-label="DaramNote navigation">
    <div>
      <div class="brand-row">
        <a class="brand-btn" href="/en">
          <div class="brand-mark"><img src="/apple-touch-icon.png" alt="DaramNote"></div>
          <div class="brand-title">DaramNote<span class="dot">.</span></div>
        </a>
        <div class="brand-right"><button id="btnRailClose" class="rail-close-btn" type="button" aria-label="Close menu" title="Close">✕</button></div>
      </div>
      <div class="rail-label">Apps</div>
      <nav class="nav-group" aria-label="App categories">
        ${sb("/en", "⊞", "All apps (English)")}
        ${sb("/en#study", "📚", "Study apps")}
        ${sb("/en#class", "🏫", "Classroom apps")}
        ${sb("/en#game", "🎮", "Educational games")}
        ${sb("/en#teacher", "🧰", "Teacher tools")}
      </nav>
      <div class="nav-divider"></div>
      <div class="rail-label">About</div>
      <nav class="nav-group" aria-label="About DaramNote">
        ${sb("/en/about", "ℹ️", "About DaramNote")}
        ${sb("/en/privacy", "🔒", "Privacy policy")}
        ${sb("/", "🇰🇷", "한국어 홈 (Korean)")}
        ${sb("/guides", "📖", "Classroom guides (Korean)")}
      </nav>
    </div>
    <div class="rail-util"><button id="btnDocDark" type="button">🌙 Theme</button></div>
  </aside>
  <div id="railBackdrop" class="rail-backdrop"></div>
  <div class="workspace">
    <header class="topbar">
      <div class="top-left">
        <button id="btnRailToggle" class="rail-toggle-btn" type="button" aria-label="Open or close menu">☰</button>
        <a class="top-home" href="/en"><img src="/apple-touch-icon.png" alt=""><span>DaramNote<span style="color:var(--dn-accent);">.</span></span></a>
      </div>
      <nav class="top-nav" aria-label="Main menu">
        <a href="/en"${path === "/en" ? ' class="on"' : ""}>Apps</a>
        <a href="/en/about"${on("/en/about")}>About</a>
        <a href="/en/privacy"${on("/en/privacy")}>Privacy</a>
        <a href="${altKo || "/"}" hreflang="ko" lang="ko">한국어</a>
      </nav>
    </header>
    <main class="doc-main">${contentHtml}</main>
    <footer class="site-ft">
      <div class="ft-in">
        <span>🐿️ DaramNote (daramnote.com) · Free web apps for elementary classrooms, no student accounts required</span>
        <nav class="ft-links" aria-label="Footer">
          <a href="/en">Apps</a>
          <a href="/en/about">About</a>
          <a href="/en/privacy">Privacy policy</a>
          <a href="${altKo || "/"}" hreflang="ko" lang="ko">한국어</a>
        </nav>
      </div>
    </footer>
  </div>
</div>
<script>
(function(){
  const mq = window.matchMedia("(min-width:961px)");
  const sync = () => { if (mq.matches) { document.body.classList.remove("rail-open"); document.body.classList.toggle("rail-collapsed", localStorage.getItem("dn_rail") === "closed"); } else { document.body.classList.remove("rail-collapsed"); } };
  const toggle = () => { if (mq.matches) { const n = !document.body.classList.contains("rail-collapsed"); document.body.classList.toggle("rail-collapsed", n); localStorage.setItem("dn_rail", n ? "closed" : "open"); } else { document.body.classList.toggle("rail-open"); } };
  const close = () => { if (mq.matches) { document.body.classList.add("rail-collapsed"); localStorage.setItem("dn_rail", "closed"); } else { document.body.classList.remove("rail-open"); } };
  const t = document.getElementById("btnRailToggle"), c = document.getElementById("btnRailClose"), b = document.getElementById("railBackdrop");
  if (t) t.addEventListener("click", toggle); if (c) c.addEventListener("click", close); if (b) b.addEventListener("click", close);
  document.querySelectorAll('.rail a[href^="/en#"]').forEach(a => a.addEventListener("click", () => document.body.classList.remove("rail-open")));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("rail-open")) close(); });
  if (mq.addEventListener) mq.addEventListener("change", sync); sync();
  const dk = document.getElementById("btnDocDark");
  if (dk) dk.addEventListener("click", () => { const on = document.documentElement.classList.toggle("dn-dark"); localStorage.setItem("dn_dark", on ? "1" : "0"); });
})();
</script>
</body>
</html>`;
}

const EN_CSS = `
.en-sec { margin-top: 28px; scroll-margin-top: 80px; }
.en-sec > h2 { font-size: 20px; margin: 0 0 4px; }
.en-sec > p.sub { color: var(--dn-ink-soft); margin: 0 0 14px; font-size: 14px; }
.en-card { display: flex; gap: 12px; align-items: flex-start; }
.en-card img { width: 48px; height: 48px; border-radius: 12px; flex: none; object-fit: cover; background: var(--dn-subtle); }
.en-card h3 { margin: 0 0 4px; }
.en-card .ko { font-size: 12px; color: var(--dn-ink-muted); font-weight: 600; }
.en-app-head { display: flex; gap: 16px; align-items: center; margin-bottom: 8px; }
.en-app-head img { width: 72px; height: 72px; border-radius: 18px; flex: none; object-fit: cover; background: var(--dn-subtle); }
.en-open { display: inline-flex; align-items: center; gap: 6px; margin-top: 16px; padding: 12px 20px; border-radius: 12px; background: var(--dn-accent); color: var(--dn-accent-fg) !important; font-weight: 800; text-decoration: none !important; }
.en-open:hover { background: var(--dn-accent-deep); }
.en-short { margin-top: 10px; font-size: 13px; color: var(--dn-ink-muted); }
.en-facts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; margin: 0; }
.en-facts dt { font-weight: 700; color: var(--dn-ink-soft); }
.en-facts dd { margin: 0; }
@media (max-width: 640px) { .top-nav a[href="/en/privacy"] { display: none; } .en-app-head img { width: 56px; height: 56px; } }
`;

function enHome(pub) {
  const list = enAppList(pub);
  const card = (x) => '<a class="g-card" href="/en/apps/' + x.e.path + '"><div class="en-card"><img src="' + escHtml(x.a.img || "/apple-touch-icon.png") + '" alt="" loading="lazy" width="48" height="48"><div><h3>' + escHtml(x.name) + '</h3><div class="ko" lang="ko">' + escHtml(x.a.name) + '</div></div></div><p>' + escHtml(x.e.tag) + '</p><span class="more">Learn more →</span></a>';
  const secs = Object.entries(EN_CATS).map(([k, c]) => {
    const items = list.filter((x) => x.e.cat === k);
    if (!items.length) return "";
    return '<section class="en-sec" id="' + k + '"><h2>' + c.icon + " " + escHtml(c.label) + ' <span class="pill muted">' + items.length + '</span></h2><p class="sub">' + escHtml(c.blurb) + '</p><div class="g-grid">' + items.map(card).join("") + "</div></section>";
  }).join("");
  const contentHtml = `<section class="hero-card"><div class="pill-row"><span class="pill">🐿️ DaramNote in English</span><span class="pill muted">${list.length} apps</span><span class="pill muted">Updated ${EN_UPDATED}</span></div><h1>DaramNote: free web apps for elementary classrooms</h1><p class="lead">DaramNote (daramnote.com) is a hub of classroom web apps made by a Korean elementary school teacher, “Daram-ssam”. It gathers study tools, classroom-management apps and educational games in one place, so students and teachers can open them in a browser without installing anything or creating student accounts.</p></section>
<div class="article-card"><h2>How to use this page</h2><p>Each app below has its own English page explaining what it does, its main features and how to use it in class. Most app screens are in <strong>Korean</strong>, because they were built for Korean classrooms, but many of them — games, drawing and photo tools, timers and pickers — are easy to use without reading Korean. Every page has a button to open the app and a short address such as <code>chess.daramnote.com</code> that is easy to write on the board.</p></div>
${secs}`;
  return enShell({ path: "/en", altKo: "/", title: "Free classroom web apps for elementary schools", desc: "DaramNote is a free hub of " + list.length + " elementary classroom web apps by a Korean teacher: study tools, classroom management apps and educational games. No installation and no student accounts.", contentHtml,
    jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", name: "DaramNote — classroom web apps (English)", url: SITE_URL + "/en", inLanguage: "en",
      mainEntity: { "@type": "ItemList", itemListElement: list.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: SITE_URL + "/en/apps/" + x.e.path, name: x.name })) } } });
}

function enAppPage(pub, appPath) {
  const list = enAppList(pub);
  const x = list.find((y) => y.e.path === appPath);
  if (!x) return null;
  const { e, a } = x;
  const cat = EN_CATS[e.cat];
  const href = a.url;
  const ext = !a.url.startsWith("/");
  const short = a.slug && !a.url.startsWith("/") ? '<p class="en-short">Short address: <code>' + escHtml(a.slug) + '.daramnote.com</code></p>' : "";
  const same = list.filter((y) => y.e.cat === e.cat && y.id !== x.id).slice(0, 8);
  const chips = same.map((y) => '<a class="app-chip" href="/en/apps/' + y.e.path + '"><img src="' + escHtml(y.a.img || "/apple-touch-icon.png") + '" alt=""><span>' + escHtml(y.name) + "</span></a>").join("");
  const idx = list.indexOf(x), prev = list[idx - 1], next = list[idx + 1];
  const pager = (prev ? '<a href="/en/apps/' + prev.e.path + '"><small>← Previous app</small><b>' + escHtml(prev.name) + "</b></a>" : '<a href="/en"><small>← Back</small><b>All apps</b></a>') +
    (next ? '<a href="/en/apps/' + next.e.path + '"><small>Next app →</small><b>' + escHtml(next.name) + "</b></a>" : '<a href="/en"><small>Back to list →</small><b>All apps</b></a>');
  const contentHtml = `<nav class="crumb"><a href="/en">DaramNote</a><span>›</span><a href="/en#${e.cat}">${escHtml(cat.label)}</a><span>›</span><span>${escHtml(x.name)}</span></nav>
<article><header class="hero-card"><div class="en-app-head"><img src="${escHtml(a.img || "/apple-touch-icon.png")}" alt="${escHtml(x.name)} icon" width="72" height="72"><div><div class="pill-row"><span class="pill">${cat.icon} ${escHtml(cat.label)}</span><span class="pill muted">${escHtml(e.grades)}</span><span class="pill muted">Free</span></div><h1>${escHtml(x.name)}</h1></div></div><p class="lead">${escHtml(e.tag)}.</p>
<a class="en-open" href="${escHtml(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${escHtml(e.openLabel || "Open " + x.name)} ↗</a>${short}</header>
<div class="article-card">
<h2>What is ${escHtml(x.name)}?</h2><p>${escHtml(e.intro)}</p>
<h2>Main features</h2><ul>${e.features.map((f) => "<li>" + escHtml(f) + "</li>").join("")}</ul>
<h2>Using it in class</h2><p>${escHtml(e.classroom)}</p>
<h2>At a glance</h2><dl class="en-facts"><dt>Korean name</dt><dd lang="ko">${escHtml(a.name)}</dd><dt>Best for</dt><dd>${escHtml(e.grades)}</dd><dt>Category</dt><dd>${escHtml(cat.label)}</dd><dt>Price</dt><dd>Free</dd><dt>Runs on</dt><dd>Any modern web browser (PC, Chromebook, tablet, interactive whiteboard)</dd><dt>Language</dt><dd>Korean interface</dd><dt>Sign-up</dt><dd>No student account needed</dd></dl>
<div class="callout">DaramNote does not ask students for real names, email addresses or phone numbers. Where an app needs a name, use a nickname or class number. See the <a href="/en/privacy">privacy policy</a>.</div>
</div>
${chips ? '<section class="rel-box"><h2>More ' + escHtml(cat.label.toLowerCase()) + '</h2><div class="app-chips">' + chips + "</div></section>" : ""}
<nav class="pager">${pager}</nav></article>`;
  return enShell({ path: "/en/apps/" + e.path, altKo: KO_APPS[x.id] ? "/apps/" + e.path : null, title: x.name + " — " + e.tag, desc: e.intro.length > 155 ? e.intro.slice(0, e.intro.lastIndexOf(" ", 152)) + "…" : e.intro, contentHtml,
    jsonLd: { "@context": "https://schema.org", "@type": "SoftwareApplication", name: x.name, alternateName: a.name, applicationCategory: e.cat === "game" ? "GameApplication" : "EducationalApplication",
      operatingSystem: "Web browser", url: SITE_URL + "/en/apps/" + e.path, description: e.intro, inLanguage: "ko", isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, audience: { "@type": "EducationalAudience", educationalRole: "student" },
      publisher: { "@type": "Organization", name: "DaramNote", url: SITE_URL } } });
}

function enDocPage(p) {
  if (p === "/en/about") {
    const contentHtml = `<nav class="crumb"><a href="/en">DaramNote</a><span>›</span><span>About</span></nav>
<section class="hero-card"><div class="pill-row"><span class="pill">🐿️ About</span><span class="pill muted">daramnote.com</span></div><h1>About DaramNote</h1><p class="lead">DaramNote is a collection of web apps that a Korean elementary school teacher (“Daram-ssam”) built for real lessons and classroom management, organized so that any student or teacher can open them quickly.</p></section>
<div class="article-card">
<h2>Why DaramNote was made</h2><p>Many digital learning tools need complicated logins or ask for students' personal information, which makes them hard to use right away in class. DaramNote aims to provide classroom tools that start in a browser in a few seconds — no installation and no student sign-up.</p>
<h2>What you will find</h2><ul><li><strong>Study apps:</strong> writing coaching, Hanja, English vocabulary, speaking practice, typing, block coding, AI “vibe coding” and journaling.</li><li><strong>Classroom apps:</strong> a whiteboard start screen, completion board, random picker, microphone, whistle, voting, PDF and photo editing, eBook publishing and more.</li><li><strong>Educational games:</strong> chess, Korean chess (Janggi), omok, number tiles, puzzles, strategy and management games, and subject-linked games such as Trade Voyage.</li><li><strong>Teacher tools:</strong> an AI drafting toolbox and full class systems such as Daram Math, Class Bank and Idea Board.</li></ul>
<h2>Our principles</h2><ol><li><strong>No student personal data:</strong> we do not store students' real names, email addresses, phone numbers or IP addresses.</li><li><strong>Designed for focus:</strong> calm light and dark themes and a simple structure that works on tablets, Chromebooks, PCs and interactive whiteboards.</li><li><strong>Improved from real classrooms:</strong> features and guides are updated based on feedback from teachers and students.</li></ol>
<h2>Language</h2><p>The apps are built for Korean classrooms, so most screens are in Korean. These English pages describe every app so that teachers and families outside Korea can understand what each one does. The Korean home page also has an English switch for app names.</p>
<h2>Contact</h2><p>For questions, bug reports or ideas, please use the <a href="/contact" hreflang="ko">contact page</a> (Korean) — messages in English are welcome.</p></div>`;
    return enShell({ path: "/en/about", altKo: "/about", title: "About DaramNote", desc: "Why DaramNote was made, what apps it offers for elementary classrooms, and its principle of not collecting students' personal information.", contentHtml });
  }
  if (p === "/en/privacy") {
    const contentHtml = `<nav class="crumb"><a href="/en">DaramNote</a><span>›</span><span>Privacy policy</span></nav>
<section class="hero-card"><div class="pill-row"><span class="pill">🔒 Privacy policy</span><span class="pill muted">Effective ${DOC_UPDATED}</span></div><h1>DaramNote privacy policy</h1><p class="lead">DaramNote (daramnote.com) collects as little information as possible so that elementary students and teachers can use it safely. This is an English summary; the <a href="/privacy" hreflang="ko">Korean privacy policy</a> is the official version.</p></section>
<div class="article-card">
<h2>1. Information we do not collect</h2><p>DaramNote does not run sign-up for visitors (students, teachers or parents) and <strong>does not collect or store names, dates of birth, student numbers, email addresses, phone numbers or location data.</strong></p>
<h2>2. Minimal technical information</h2><ul><li><strong>Browser local storage:</strong> display preferences such as dark mode (<code>dn_dark</code>), language (<code>dn_lang</code>), favorites and the menu state (<code>dn_rail</code>) are stored only on your device.</li><li><strong>Anonymous visit statistics (<code>dn_vid</code>):</strong> a random string created in the browser is used to count daily visiting devices and popular apps. It is not combined with IP addresses, names or account information.</li><li><strong>Administrator sign-in:</strong> a security token is used only for the site operator's admin mode and never for ordinary visitors.</li></ul>
<h2>3. Cookies and third-party advertising (Google AdSense)</h2><p>Teacher-facing information pages on DaramNote may show Google AdSense ads to support operating costs. Student-facing apps do not include ad code.</p><ul><li>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this and other websites.</li><li>You can opt out of personalized advertising in <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> or block cookies in your browser settings.</li><li>We follow advertising policies to avoid ads that are inappropriate for an educational setting.</li></ul>
<h2>4. Linked apps</h2><p>Each app icon opens the app at its own address. Data handling in each app follows that app's own notice; DaramNote apps are designed not to require students' personal information.</p>
<h2>5. Contact</h2><p>For privacy questions, please use the <a href="/contact" hreflang="ko">contact page</a>.</p></div>`;
    return enShell({ path: "/en/privacy", altKo: "/privacy", title: "Privacy policy", desc: "DaramNote does not collect students' personal information. Learn about local storage, anonymous statistics and Google AdSense cookies.", contentHtml });
  }
  return null;
}

async function enSitemapPaths(env) {
  const pub = publicView(await loadData(env));
  return ["/en", "/en/about", "/en/privacy", ...enAppList(pub).map((x) => "/en/apps/" + x.e.path)];
}

/* ==== EN-PAGES END ==== */

/* ==== KO-APPS START ==== */
/* ── 한국어 앱 소개 (/apps, /apps/*) ─────────────────────────────────────
   소개 글은 ko-apps.json (build.py 가 KO_APPS 로 넣음). 주소 이름·분류는 EN_APPS 를 함께 씀.
   실제 주소·아이콘·공개 여부는 KV 의 실서버 데이터(publicView)를 따름.
   → 관리자 화면에서 숨긴 앱은 한국어 소개·사이트맵에서도 저절로 빠짐. */
const KO_APPS = __KO_APPS__;
const KO_UPDATED = "2026-12-10";
const KO_CATS = {
  study: { label: "학습 앱", icon: "📚", blurb: "문해력·글쓰기, 영어와 외국어, 코딩·타자, 매일 습관을 돕는 초등 학습 앱입니다." },
  class: { label: "학급 앱", icon: "🏫", blurb: "판서·완료판·랜덤뽑기·투표·PDF와 사진 편집·책 만들기 등 학급 운영과 수업 활동 도구입니다." },
  game: { label: "교육용 게임", icon: "🎮", blurb: "쉬는시간, 학급 보상, 교과 연계 놀이에 쓰는 보드게임·퍼즐·전략 게임입니다." },
  teacher: { label: "교사 도구 · 학급 시스템", icon: "🧰", blurb: "교사 업무 도구와 실제 화면으로 둘러보는 학급 시스템(연산·학급 경제·아이디어 보드)입니다." },
};
const KO_NAMES = { "try-math": "다람연산", "try-bank": "학급은행", "try-idea": "아이디어 보드" };

function koAppList(pub) {
  const apps = (pub && pub.apps) || {};
  return Object.keys(EN_APPS).filter((id) => KO_APPS[id] && apps[id] && apps[id].url).map((id) => {
    const a = apps[id];
    return { id, e: EN_APPS[id], k: KO_APPS[id], a, name: KO_NAMES[id] || a.name };
  });
}

// 검색 설명문 길이 맞추기: 문장 끝에서 자르고, 안 되면 낱말 끝에서 자름
function koCut(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n), dot = cut.lastIndexOf(". ");
  return dot > n * 0.5 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "…";
}

function koAppsHome(pub) {
  const list = koAppList(pub);
  const card = (x) => '<a class="g-card" href="/apps/' + x.e.path + '"><div class="en-card"><img src="' + escHtml(x.a.img || "/apple-touch-icon.png") + '" alt="" loading="lazy" width="48" height="48"><div><h3>' + escHtml(x.name) + '</h3><div class="ko">' + escHtml(x.k.grades) + '</div></div></div><p>' + escHtml(x.k.tag) + '</p><span class="more">자세히 보기 →</span></a>';
  const secs = Object.entries(KO_CATS).map(([c, cat]) => {
    const items = list.filter((x) => x.e.cat === c);
    if (!items.length) return "";
    return '<section class="en-sec" id="' + c + '"><h2>' + cat.icon + " " + escHtml(cat.label) + ' <span class="pill muted">' + items.length + '</span></h2><p class="sub">' + escHtml(cat.blurb) + '</p><div class="g-grid">' + items.map(card).join("") + "</div></section>";
  }).join("");
  const jump = Object.entries(KO_CATS).map(([c, cat]) => '<a class="pill" href="#' + c + '">' + cat.icon + " " + escHtml(cat.label) + "</a>").join("");
  const contentHtml = `<style>${EN_CSS}</style><section class="hero-card"><div class="pill-row"><span class="pill">🗂️ 앱 소개</span><span class="pill muted">${list.length}개 앱</span><span class="pill muted">${KO_UPDATED} 갱신</span></div><h1>다람노트 앱 소개 — 초등 교실 웹앱 ${list.length}개</h1><p class="lead">다람노트의 모든 앱을 한 쪽씩 소개합니다. 앱마다 무엇을 하는지, 주요 기능, 수업에서 쓰는 방법을 정리했습니다. 모든 앱은 무료이고, 설치 없이 웹 브라우저에서 바로 열리며, 학생 실명·연락처를 받지 않습니다.</p><div class="pill-row">${jump}</div></section>
${secs}
<div class="article-card"><h2>더 알아보기</h2><p>앱을 수업 흐름에 맞게 묶어 쓰는 방법은 <a href="/guides">활용 가이드</a>에 정리했습니다. 영어 소개는 <a href="/en" hreflang="en" lang="en">English</a> 페이지에서 볼 수 있습니다.</p></div>`;
  return renderDocShell({ path: "/apps", title: "앱 소개 — 초등 교실 학습·학급·게임 웹앱 " + list.length + "개",
    desc: "다람노트의 초등 교실 웹앱 " + list.length + "개를 한 쪽씩 소개합니다. 학습 앱, 학급 앱, 교육용 게임, 교사 도구의 기능과 수업 활용법을 정리했습니다. 모두 무료이며 설치 없이 브라우저에서 열립니다.",
    contentHtml,
    jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", name: "다람노트 앱 소개", url: SITE_URL + "/apps", inLanguage: "ko",
      mainEntity: { "@type": "ItemList", itemListElement: list.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: SITE_URL + "/apps/" + x.e.path, name: x.name })) } } });
}

function koAppPage(pub, appPath) {
  const list = koAppList(pub);
  const x = list.find((y) => y.e.path === appPath);
  if (!x) return null;
  const { e, k, a } = x;
  const cat = KO_CATS[e.cat];
  const ext = !a.url.startsWith("/");
  const short = a.slug && ext ? '<p class="en-short">짧은 주소: <code>' + escHtml(a.slug) + '.daramnote.com</code> — 칠판에 적어 두면 학생이 바로 들어옵니다.</p>' : "";
  const same = list.filter((y) => y.e.cat === e.cat && y.id !== x.id).slice(0, 8);
  const chips = same.map((y) => '<a class="app-chip" href="/apps/' + y.e.path + '"><img src="' + escHtml(y.a.img || "/apple-touch-icon.png") + '" alt=""><span>' + escHtml(y.name) + "</span></a>").join("");
  const idx = list.indexOf(x), prev = list[idx - 1], next = list[idx + 1];
  const pager = (prev ? '<a href="/apps/' + prev.e.path + '"><small>← 이전 앱</small><b>' + escHtml(prev.name) + "</b></a>" : '<a href="/apps"><small>← 돌아가기</small><b>앱 소개 전체</b></a>') +
    (next ? '<a href="/apps/' + next.e.path + '"><small>다음 앱 →</small><b>' + escHtml(next.name) + "</b></a>" : '<a href="/apps"><small>목록으로 →</small><b>앱 소개 전체</b></a>');
  const facts = [["대상", k.grades], ["분류", cat.label], ["가격", "무료"], ["실행 환경", "웹 브라우저 (설치 없음)"]];
  if (a.slug && ext) facts.push(["짧은 주소", a.slug + ".daramnote.com"]);
  const contentHtml = `<style>${EN_CSS}</style><nav class="crumb"><a href="/">다람노트</a><span>›</span><a href="/apps">앱 소개</a><span>›</span><a href="/apps#${e.cat}">${escHtml(cat.label)}</a><span>›</span><span>${escHtml(x.name)}</span></nav>
<article><header class="hero-card"><div class="en-app-head"><img src="${escHtml(a.img || "/apple-touch-icon.png")}" alt="${escHtml(x.name)} 아이콘" width="72" height="72"><div><div class="pill-row"><span class="pill">${cat.icon} ${escHtml(cat.label)}</span><span class="pill muted">${escHtml(k.grades)}</span><span class="pill muted">무료</span></div><h1>${escHtml(x.name)}</h1><p class="lead">${escHtml(k.tag)}</p></div></div>
<a class="en-open" href="${escHtml(a.url)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${escHtml(k.openLabel || x.name + " 열기")} ↗</a>${short}</header>
<div class="article-card">
<h2>${escHtml(x.name)} 소개</h2><p>${escHtml(k.intro)}</p>
<h2>주요 기능</h2><ul>${k.features.map((f) => "<li>" + escHtml(f) + "</li>").join("")}</ul>
<h2>수업에서 이렇게 씁니다</h2><p>${escHtml(k.classroom)}</p>
<h2>한눈에 보기</h2><dl class="en-facts">${facts.map(([t, d]) => "<dt>" + escHtml(t) + "</dt><dd>" + escHtml(d) + "</dd>").join("")}</dl>
<div class="callout">다람노트는 학생의 실명, 이메일, 전화번호를 받지 않습니다. 이름이 필요한 앱에서는 별명이나 번호를 씁니다. 자세한 내용은 <a href="/privacy">개인정보처리방침</a>을 참고하세요.</div>
<p>다른 앱과 함께 쓰는 방법은 <a href="/guides">활용 가이드</a>에 있습니다. · <a href="/en/apps/${e.path}" hreflang="en" lang="en">English</a></p>
</div>
${chips ? '<section class="rel-box"><h2>같은 분류의 다른 앱</h2><div class="app-chips">' + chips + "</div></section>" : ""}
<nav class="pager">${pager}</nav></article>`;
  return renderDocShell({ path: "/apps/" + e.path, altEn: "/en/apps/" + e.path, title: x.name + " — " + k.tag, desc: koCut(k.intro, 150), contentHtml,
    jsonLd: { "@context": "https://schema.org", "@type": "SoftwareApplication", name: x.name, applicationCategory: e.cat === "game" ? "GameApplication" : "EducationalApplication",
      operatingSystem: "Web browser", url: SITE_URL + "/apps/" + e.path, description: k.intro, inLanguage: "ko", isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" }, audience: { "@type": "EducationalAudience", educationalRole: e.cat === "teacher" ? "teacher" : "student" },
      publisher: { "@type": "Organization", name: "다람노트", url: SITE_URL } } });
}

async function koSitemapPaths(env) {
  const pub = publicView(await loadData(env));
  return ["/apps", ...koAppList(pub).map((x) => "/apps/" + x.e.path)];
}
/* ==== KO-APPS END ==== */

const MAIN = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
    const ip = req.headers.get("cf-connecting-ip") || "x";

    // www → 맨 주소로, http → https 로
    if (url.hostname.startsWith("www.") || (url.protocol === "http:" && url.hostname.endsWith("daramnote.com"))) {
      if (url.hostname.startsWith("www.")) url.hostname = url.hostname.slice(4);
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    // 짧은 주소:  math.daramnote.com → 그 앱 주소로 이동
    const labels = url.hostname.split(".");
    if (labels.length > 2 && !url.hostname.endsWith(".workers.dev") && !/^\d+(\.\d+){3}$/.test(url.hostname)) {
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

    // 검색엔진 소유권 확인 파일 (지우지 말 것)
    //  - 구글: 아래 VERIFY_FILES 에 적힌 파일
    //  - 네이버 등 새 파일: 코드 배포 없이 KV "verify.v1" 에 파일 이름 목록(JSON 배열)을 넣으면 바로 응답함
    const vm = /^\/((google[0-9a-f]{16})|(naver[0-9a-f]{16,40}))\.html$/.exec(p);
    if (vm) {
      const extra = (await env.NOTE.get("verify.v1", "json").catch(() => null)) || [];
      const name = vm[1] + ".html";
      if (VERIFY_FILES.includes(name) || (Array.isArray(extra) && extra.includes(name))) {
        const body = (vm[3] ? "naver-site-verification: " : "google-site-verification: ") + name;
        return new Response(body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600" } });
      }
      return new Response("페이지를 찾을 수 없음", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    if (p === "/robots.txt") {
      return new Response(ROBOTS_TXT, {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" },
      });
    }
    if (p === "/rss.xml") {
      return new Response(buildRssXml(), {
        headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    }
    if (p === "/sitemap.xml") {
      return new Response(buildSitemapXml([...(await koSitemapPaths(env)), ...(await enSitemapPaths(env))]), {
        headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    }

    if (p === "/" || p === "/index.html" || p === "/admin") {
      const data = publicView(await loadData(env));
      const headers = { "content-type": "text/html; charset=utf-8", "cache-control": p === "/admin" ? "no-store" : "no-cache" };
      if (p === "/admin") headers["x-robots-tag"] = "noindex, nofollow";
      return new Response(renderPage(data, env), { headers });
    }

    const normP = p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
    if (normP === "/en" || normP.startsWith("/en/")) {
      let html = null;
      if (normP === "/en") html = enHome(publicView(await loadData(env)));
      else if (normP.startsWith("/en/apps/")) html = enAppPage(publicView(await loadData(env)), normP.slice(9));
      else html = enDocPage(normP);
      if (html) return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
      return new Response("Page not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    if (normP === "/guides" || normP.startsWith("/guides/") || normP === "/about" || normP === "/privacy" || normP === "/contact") {
      let cfg = null;
      if (normP === "/contact") {
        const d = await loadData(env);
        const link = String(d.contactUrl || "");
        cfg = { contact: String(d.contact || DEFAULT_CONTACT).slice(0, 200), contactUrl: /^https:\/\/[^\s"'<>]{1,300}$/.test(link) ? link : "" };
      }
      const docHtml = renderDocPage(normP, cfg);
      if (docHtml) {
        return new Response(docHtml, {
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": normP === "/contact" ? "no-cache" : "public, max-age=3600" },
        });
      }
    }

    // 한국어 앱 소개: /apps (목록), /apps/<앱 주소 이름>
    if (normP === "/apps" || normP.startsWith("/apps/")) {
      const pub = publicView(await loadData(env));
      const html = normP === "/apps" ? koAppsHome(pub) : koAppPage(pub, normP.slice(6));
      if (html) return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
      return new Response("페이지를 찾을 수 없음", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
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
    // /try, /try/ (폴더 주소) → 홈으로 이동 (Search Console 404 정리)
    if (p === "/try" || p === "/try/") return Response.redirect(url.origin + "/", 301);
    // 실제 화면 둘러보기: 연락처 문구는 관리자 설정(data.contact)에서 넣음
    if (p.startsWith("/try/")) {
      const name = p.slice(5).replace(/\/$/, "");
      if (!Object.prototype.hasOwnProperty.call(TRY, name)) return new Response("없는 페이지", { status: 404 });
      const d = await loadData(env);
      const link = String(d.contactUrl || "");
      const cfg = { contact: String(d.contact || DEFAULT_CONTACT).slice(0, 200), home: "/",
        contactUrl: /^https:\/\/[^\s"'<>]{1,300}$/.test(link) ? link : "" };
      const safe = JSON.stringify(cfg).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16));
      // 둘러보기 화면(그림 위주)에는 광고를 싣지 않음 — 애드센스 정책
      const tryHtml = TRY[name].replace(/<script[^>]*adsbygoogle[^>]*>\s*<\/script>\s*/g, "");
      return new Response(tryHtml.replace("__TRY_CFG__", () => safe), {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
      });
    }
    if (p.startsWith("/icon/")) {
      const m = /^\/icon\/([a-z0-9-]+)\.webp$/.exec(p);
      const b = m && Object.prototype.hasOwnProperty.call(ICONS, m[1]) ? ICONS[m[1]] : null;
      if (!b) return new Response("없는 아이콘", { status: 404 });
      const bin = Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
      return new Response(bin, { headers: { "content-type": "image/webp", "cache-control": "public, max-age=604800" } });
    }
    if (p === "/ads.txt") {
      return new Response("google.com, pub-6673872791902228, DIRECT, f08c47fec0942fa0\n", { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } });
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

// 검색엔진 색인 제외: /api/ 응답과 4xx 응답에는 noindex 헤더를 붙임 (Search Console 401·404 보고 정리용)
export default {
  async fetch(req, env, ctx) {
    const res = await MAIN.fetch(req, env, ctx);
    const path = new URL(req.url).pathname;
    if (!path.startsWith("/api/") && !(res.status >= 400 && res.status < 500)) return res;
    const out = new Response(res.body, res);
    out.headers.set("x-robots-tag", "noindex, nofollow");
    return out;
  },
};
