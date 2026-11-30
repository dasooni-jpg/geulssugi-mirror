/*
 * 다람쌤 앱 허브 — Cloudflare Worker
 * ──────────────────────────────────────────────────────────
 * 이 파일은 원본(템플릿)임. 화면(app.html)을 고친 뒤
 *   node build-hub-worker.mjs
 * 를 실행하면 hub-worker.js 가 새로 만들어짐.
 * Cloudflare 에는 hub-worker.js 를 올림.
 *
 * 필요한 설정 (Cloudflare 대시보드 → 이 Worker → Settings)
 *   1) Bindings → KV namespace → 변수 이름: HUB   (앱 목록 저장소)
 *   2) Variables and Secrets → Secret → 이름: TEACHER_CODE  (교사 모드 비밀번호)
 *
 * 저장하는 것: 앱 이름·아이콘·설명·주소 목록뿐. 학생 개인정보는 받지도 저장하지도 않음.
 */

const APP_HTML = __APP_HTML__;

// 배민 주아체 조각들 (SIL OFL 1.1) — 파일 이름 → base64
const FONTS = __FONTS__;

const KV_KEY = "apps.v1";
const KV_SETTINGS = "settings.v1";   // 화면 색(hue) 등
const DEFAULT_HUE = 205;
const MAX_APPS = 100;
const CATS = ["learn", "class", "manage", "play", "etc"];

// 처음 설치했을 때(저장된 목록이 없을 때) 보여 줄 목록
const DEFAULT_APPS = [
  { id: "daram", icon: "🐿️", name: "다람연산", cat: "learn", desc: "레벨·코인으로 키우는 연산 연습",
    url: "https://darammath2.dasooni.workers.dev/", turl: "https://darammath2.dasooni.workers.dev/teacher.html", teacherOnly: false },
  { id: "idea", icon: "💡", name: "우리 반 아이디어 보드", cat: "class", desc: "글·그림·파일을 함께 올리는 게시판",
    url: "", turl: "", teacherOnly: false },
  { id: "bank", icon: "🏦", name: "학급은행", cat: "manage", desc: "우리 반 화폐·통장 관리",
    url: "", turl: "", teacherOnly: false },
];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// 길이가 같을 때 끝까지 비교하는 문자열 비교 (비밀번호 비교용)
function sameText(a, b) {
  a = String(a || ""); b = String(b || "");
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
function isTeacher(request, env) {
  if (!env.TEACHER_CODE) return false;
  return sameText(request.headers.get("x-teacher-code"), env.TEACHER_CODE);
}

const cut = (s, n) => String(s == null ? "" : s).trim().slice(0, n);
const httpsOnly = (u) => { u = cut(u, 500); return /^https?:\/\/[^\s]+$/i.test(u) ? u : ""; };

// 받은 목록을 검사해서 안전한 모양으로만 저장
function cleanApps(list) {
  if (!Array.isArray(list)) return null;
  const seen = new Set();
  const out = [];
  for (const a of list.slice(0, MAX_APPS)) {
    if (!a || typeof a !== "object") continue;
    const name = cut(a.name, 30);
    if (!name) continue;
    let id = cut(a.id, 40).replace(/[^a-zA-Z0-9_-]/g, "");
    if (!id || seen.has(id)) id = "app" + Date.now().toString(36) + out.length;
    seen.add(id);
    out.push({
      id, name,
      icon: cut(a.icon, 8) || "📦",
      desc: cut(a.desc, 60),
      url: httpsOnly(a.url),
      turl: httpsOnly(a.turl),
      cat: CATS.includes(a.cat) ? a.cat : "etc",
      teacherOnly: !!a.teacherOnly,
    });
  }
  return out;
}

async function readApps(env) {
  if (!env.HUB) return DEFAULT_APPS;
  const raw = await env.HUB.get(KV_KEY);
  if (!raw) return DEFAULT_APPS;
  try { return cleanApps(JSON.parse(raw)) || DEFAULT_APPS; } catch (e) { return DEFAULT_APPS; }
}

async function readHue(env) {
  if (!env.HUB) return DEFAULT_HUE;
  try {
    const st = JSON.parse((await env.HUB.get(KV_SETTINGS)) || "{}");
    const h = Number(st.hue);
    return Number.isInteger(h) && h >= 0 && h < 360 ? h : DEFAULT_HUE;
  } catch (e) { return DEFAULT_HUE; }
}

// 학생에게는 선생님 전용 앱·선생님 주소·주소 없는 카드를 보내지 않음
function forStudents(apps) {
  return apps
    .filter((a) => !a.teacherOnly && a.url)
    .map(({ turl, teacherOnly, ...rest }) => rest);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/apps" && request.method === "GET") {
      const [apps, hue] = await Promise.all([readApps(env), readHue(env)]);
      const teacher = isTeacher(request, env);
      return json({ ok: true, teacher, storage: !!env.HUB, hue, apps: teacher ? apps : forStudents(apps) });
    }

    if (path === "/api/settings" && request.method === "PUT") {
      if (!isTeacher(request, env)) return json({ ok: false, error: "선생님 모드에서만 바꿀 수 있어요." }, 401);
      if (!env.HUB) return json({ ok: false, error: "저장소(KV 바인딩 HUB)가 연결되지 않았어요." }, 503);
      let body = {};
      try { body = await request.json(); } catch (e) {}
      const hue = Number(body.hue);
      if (!Number.isInteger(hue) || hue < 0 || hue >= 360) return json({ ok: false, error: "색 값이 올바르지 않아요." }, 400);
      await env.HUB.put(KV_SETTINGS, JSON.stringify({ hue }));
      return json({ ok: true, hue });
    }

    if (path === "/api/login" && request.method === "POST") {
      if (!env.TEACHER_CODE) return json({ ok: false, error: "교사 비밀번호(TEACHER_CODE)가 아직 설정되지 않았어요." }, 503);
      let body = {};
      try { body = await request.json(); } catch (e) {}
      if (!sameText(body.code, env.TEACHER_CODE)) {
        await new Promise((r) => setTimeout(r, 800));   // 마구 넣어 보기 늦추기
        return json({ ok: false, error: "비밀번호가 맞지 않아요." }, 401);
      }
      return json({ ok: true });
    }

    if (path === "/api/apps" && request.method === "PUT") {
      if (!isTeacher(request, env)) return json({ ok: false, error: "선생님 모드에서만 바꿀 수 있어요." }, 401);
      if (!env.HUB) return json({ ok: false, error: "저장소(KV 바인딩 HUB)가 연결되지 않았어요." }, 503);
      let body = {};
      try { body = await request.json(); } catch (e) {}
      const apps = cleanApps(body.apps);
      if (!apps) return json({ ok: false, error: "목록 형식이 올바르지 않아요." }, 400);
      await env.HUB.put(KV_KEY, JSON.stringify(apps));
      return json({ ok: true, apps });
    }

    if (path === "/api/apps/reset" && request.method === "POST") {
      if (!isTeacher(request, env)) return json({ ok: false, error: "선생님 모드에서만 바꿀 수 있어요." }, 401);
      if (!env.HUB) return json({ ok: false, error: "저장소(KV 바인딩 HUB)가 연결되지 않았어요." }, 503);
      await env.HUB.delete(KV_KEY);
      return json({ ok: true, apps: DEFAULT_APPS });
    }

    if (path.startsWith("/fonts/") && request.method === "GET") {
      const b64 = FONTS[path.slice(7)];
      if (!b64) return new Response("not found", { status: 404 });
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      return new Response(bin, {
        headers: { "content-type": "font/woff2", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" },
      });
    }

    if (path.startsWith("/api/")) return json({ ok: false, error: "없는 주소예요." }, 404);

    if (request.method === "GET" && (path === "/" || path === "/index.html")) {
      // 저장된 색을 처음부터 넣어 보내 깜빡임 없이 그 색으로 뜨게 함
      const hue = await readHue(env);
      return new Response(APP_HTML.replace("--h:205;", "--h:" + hue + ";"), {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
      });
    }
    return Response.redirect(url.origin + "/", 302);
  },
};
