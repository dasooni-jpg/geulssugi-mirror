/*
 * 다람 원정대 — 온라인 주소로 열기 (Cloudflare Worker)
 * ──────────────────────────────────────────────────────────
 *   - 학생 화면:   https://<워커주소>/
 *   - 선생님 화면: https://<워커주소>/teacher   (문제 넣기 · 문제 낼 때 정하기)
 *
 * 서버가 하는 일
 *   1) 게임 화면(index.html)·선생님 화면(teacher.html)·마스코트 그림을 내려 줌
 *   2) 선생님이 넣은 문제와 설정을 KV 에 저장하고 학생 화면에 내려 줌
 *   학생 정보(이름·답·점수)는 서버로 오지 않음. 저장하는 것은 문제와 설정뿐임.
 *
 * ※ 이 파일은 build-daram-squad-worker.mjs 가 만든 자동 생성본임.
 *    화면(index.html · teacher.html)을 고친 뒤에는 빌드 스크립트를 다시 실행할 것.
 *
 * 올리는 법 (Cloudflare 대시보드에서 한 번만):
 *  1. Workers & Pages → Create → Worker 만들기 (이름 예: daram-team)
 *  2. 이 파일 내용을 그대로 붙여넣고 Deploy  → 여기까지면 게임은 기본 문제로 작동함
 *  3. 선생님 문제 기능을 쓰려면 (워커 → Settings → Bindings / Variables and Secrets)
 *       · KV 네임스페이스 바인딩:  이름 SQUAD_KV   (새 KV 를 만들어 연결)
 *       · 비밀(Secret) 변수:       이름 TEACHER_CODE  값 = 선생님만 아는 코드(8자 이상 권장)
 *     교사 코드는 이 파일에 적지 않음 — 이 파일은 공개 저장소에 올라가기 때문임.
 */

const APP_HTML = __APP_HTML__;
const TEACHER_HTML = __TEACHER_HTML__;
const MASCOT_B64 = "__MASCOT_B64__";
/* 아직 저장한 문제가 없을 때 쓰는 기본 문제 — 게임 화면의 QUIZ_DEFAULT 를 빌드 때 그대로 옮겨 옴 */
const DEFAULT_QUIZ = __DEFAULT_QUIZ__;

const KV_KEY = "quiz:v1";
const LIMIT = { questions: 300, text: 300, answer: 60, why: 200, title: 40, wrong: 5, alt: 6, body: 400000 };

function b64ToBytes(b64) {
  const bin = atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const json = (obj, status) => new Response(JSON.stringify(obj), {
  status: status || 200,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});
const page = (html) => new Response(html, {
  headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
});

/** 받은 문제 묶음을 안전한 꼴로 다듬음(길이·개수 제한, 빠진 칸 제거) */
function cleanQuiz(raw) {
  const o = raw && typeof raw === "object" ? raw : {};
  const m = o.moments || {}, r = o.reward || {};
  const str = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
  const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d; };
  const qs = (Array.isArray(o.questions) ? o.questions : []).slice(0, LIMIT.questions).map((q) => {
    q = q && typeof q === "object" ? q : {};
    return {
      type: q.type === "short" ? "short" : "choice",
      q: str(q.q, LIMIT.text), a: str(q.a, LIMIT.answer), why: str(q.why, LIMIT.why),
      wrong: (Array.isArray(q.wrong) ? q.wrong : []).map((x) => str(x, LIMIT.answer)).filter(Boolean).slice(0, LIMIT.wrong),
      alt: (Array.isArray(q.alt) ? q.alt : []).map((x) => str(x, LIMIT.answer)).filter(Boolean).slice(0, LIMIT.alt),
    };
  }).filter((q) => q.q && q.a && (q.type === "short" || q.wrong.length > 0));
  return {
    title: str(o.title, LIMIT.title),
    on: o.on !== false,
    moments: { nest: m.nest == null ? true : !!m.nest, chest: m.chest == null ? true : !!m.chest,
               revive: m.revive == null ? true : !!m.revive, start: !!m.start, every: num(m.every, 0, 30, 0) },
    reward: { nest: num(r.nest, 0, 200, 15), chest: num(r.chest, 0, 200, 10), start: num(r.start, 0, 200, 10), every: num(r.every, 0, 200, 10) },
    questions: qs,
  };
}

/** 교사 코드 확인. 설정이 빠졌으면 무엇을 해야 하는지 알려 줌 */
function teacherGate(env, code) {
  if (!env.SQUAD_KV) return { status: 503, error: "워커에 KV 바인딩(SQUAD_KV)이 아직 없음. Settings → Bindings 에서 KV 를 연결해 주세요." };
  const want = typeof env.TEACHER_CODE === "string" ? env.TEACHER_CODE.trim() : "";
  if (!want) return { status: 503, error: "워커에 비밀 변수 TEACHER_CODE 가 아직 없음. Settings → Variables and Secrets 에서 넣어 주세요." };
  const got = String(code || "").trim();
  // 길이와 상관없이 끝까지 견줌(한 글자씩 맞춰 보는 시도를 어렵게)
  let diff = got.length ^ want.length;
  for (let i = 0; i < Math.max(got.length, want.length); i++) diff |= (got.charCodeAt(i) || 0) ^ (want.charCodeAt(i) || 0);
  if (diff !== 0) return { status: 403, error: "교사 코드가 맞지 않음." };
  return null;
}
async function readBody(request) {
  const text = await request.text();
  if (text.length > LIMIT.body) return null;
  try { return JSON.parse(text); } catch (e) { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;

    /* ── 문제 API ── */
    if (path === "/api/quiz" && (method === "GET" || method === "HEAD")) {
      let saved = null;
      if (env.SQUAD_KV) { try { saved = await env.SQUAD_KV.get(KV_KEY, "json"); } catch (e) { saved = null; } }
      return json({ ok: true, saved: !!saved, quiz: saved || DEFAULT_QUIZ, defaultQuiz: DEFAULT_QUIZ });
    }
    if (path === "/api/teacher/check" && method === "POST") {
      const body = await readBody(request);
      const bad = teacherGate(env, body && body.code);
      return bad ? json({ ok: false, error: bad.error }, bad.status) : json({ ok: true });
    }
    if (path === "/api/quiz" && method === "PUT") {
      const body = await readBody(request);
      if (!body) return json({ ok: false, error: "보낸 내용이 너무 크거나 형식이 맞지 않음." }, 400);
      const bad = teacherGate(env, body.code);
      if (bad) return json({ ok: false, error: bad.error }, bad.status);
      const quiz = cleanQuiz(body.quiz);
      if (quiz.on && !quiz.questions.length) return json({ ok: false, error: "퀴즈를 켰는데 문제가 없음." }, 400);
      quiz.savedAt = Date.now();
      await env.SQUAD_KV.put(KV_KEY, JSON.stringify(quiz));
      return json({ ok: true, quiz });
    }
    if (path.startsWith("/api/")) return json({ ok: false, error: "없는 주소임." }, 404);

    /* ── 화면 ── */
    if (method !== "GET" && method !== "HEAD") return new Response("Method Not Allowed", { status: 405 });
    if (path === "/favicon.ico") return new Response(null, { status: 204 });
    if (path === "/mascot.png") {
      return new Response(b64ToBytes(MASCOT_B64), {
        headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
      });
    }
    if (path === "/teacher" || path === "/teacher.html") return page(TEACHER_HTML);
    return page(APP_HTML);
  },
};
