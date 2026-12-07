/*
 * 다람쌤 앱 허브 — 명령어 한 줄 배포 (윈도우/맥 공통)
 * ──────────────────────────────────────────────────────────
 *   node deploy-hub.mjs          ← 실제 배포
 *   node deploy-hub.mjs --check  ← 올리지 않고 점검만 (빌드 + 설정 검사)
 *
 * 하는 일 (순서대로)
 *   1) 화면·글꼴을 합쳐 hub-worker.js 빌드
 *   2) Cloudflare 로그인 확인 (안 되어 있으면 브라우저가 열림)
 *   3) KV 저장소 'daram-hub' 찾기 → 없으면 새로 만듦
 *      (대시보드에서 이미 만든 저장소가 있으면 그것을 그대로 씀 → 앱 목록 유지)
 *   4) Worker 'hub' 배포
 *   5) 교사 비밀번호(TEACHER_CODE)가 없으면 입력받아 저장
 *
 * 필요한 것: Node.js 18 이상 (wrangler 는 자동으로 내려받음)
 */
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const WORKER_NAME = "hub";          // 주소: https://hub.<계정>.workers.dev/
const KV_TITLE = "daram-hub";       // KV 저장소 이름
const CONFIG = join(root, ".wrangler-hub.toml");
const CHECK_ONLY = process.argv.includes("--check");

const say = (m) => console.log("\n▶ " + m);
const fail = (m) => { console.error("\n✖ " + m); process.exit(1); };

// wrangler 실행. capture=true 면 출력을 받아 오고, 아니면 화면에 그대로 보여 줌(로그인·비밀번호 입력용)
function wrangler(args, capture = false) {
  const r = spawnSync("npx", ["--yes", "wrangler@4", ...args], {
    cwd: root, shell: true, encoding: "utf8",
    stdio: capture ? ["inherit", "pipe", "pipe"] : "inherit",
  });
  return { ok: r.status === 0, out: (r.stdout || "") + (r.stderr || ""), stdout: r.stdout || "" };
}
// 출력 안에서 JSON 배열만 골라 읽기 (경고 문구가 섞여 나와도 되게)
function parseJsonArray(text) {
  const a = text.indexOf("["), b = text.lastIndexOf("]");
  if (a < 0 || b < a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
}
function writeConfig(kvId) {
  writeFileSync(CONFIG, [
    "# deploy-hub.mjs 가 자동으로 만드는 파일 (직접 고치지 않아도 됨)",
    `name = "${WORKER_NAME}"`,
    'main = "hub-worker.js"',
    'compatibility_date = "2026-07-21"',
    "workers_dev = true",
    "",
    "[[kv_namespaces]]",
    'binding = "HUB"',
    `id = "${kvId}"`,
    "",
  ].join("\n"), "utf8");
}

// 1) 빌드
say("화면과 글꼴을 합쳐 hub-worker.js 를 만드는 중…");
const b = spawnSync(process.execPath, [join(root, "build-hub-worker.mjs")], { stdio: "inherit" });
if (b.status !== 0) fail("빌드에 실패했어요.");

if (CHECK_ONLY) {
  say("점검 모드: Cloudflare 에 올리지 않고 설정만 검사해요.");
  writeConfig("00000000000000000000000000000000");
  const r = wrangler(["deploy", "-c", CONFIG, "--dry-run", "--outdir", join(root, ".wrangler-check")]);
  if (!r.ok) fail("점검에서 문제가 나왔어요. 위 메시지를 확인해 주세요.");
  say("점검 통과 ✓  실제로 올리려면: node deploy-hub.mjs");
  process.exit(0);
}

// 2) 로그인
say("Cloudflare 로그인 확인 중…");
if (/not authenticated|You are not logged in/i.test(wrangler(["whoami"], true).out)) {
  say("로그인이 필요해요. 브라우저가 열리면 [Allow] 를 눌러 주세요.");
  if (!wrangler(["login"]).ok) fail("로그인하지 못했어요.");
}

// 3) KV 저장소 찾기 / 만들기
say(`KV 저장소 '${KV_TITLE}' 찾는 중…`);
const findKv = () => {
  const list = parseJsonArray(wrangler(["kv", "namespace", "list"], true).stdout) || [];
  return list.find((n) => n.title === KV_TITLE) || list.find((n) => String(n.title).endsWith("-" + KV_TITLE));
};
let kv = findKv();
if (!kv) {
  say(`없어서 새로 만들어요: ${KV_TITLE}`);
  const c = wrangler(["kv", "namespace", "create", KV_TITLE], true);
  if (!c.ok) fail("KV 저장소를 만들지 못했어요.\n" + c.out);
  kv = findKv();
  if (!kv) fail("KV 저장소를 만들었지만 다시 찾지 못했어요. 대시보드에서 확인해 주세요.");
} else {
  console.log(`  이미 있는 저장소를 씀 (id: ${kv.id})`);
}
writeConfig(kv.id);

// 4) 배포
say(`Worker '${WORKER_NAME}' 올리는 중…`);
if (!wrangler(["deploy", "-c", CONFIG]).ok) fail("배포에 실패했어요. 위 메시지를 확인해 주세요.");

// 5) 교사 비밀번호
const secrets = parseJsonArray(wrangler(["secret", "list", "-c", CONFIG], true).stdout) || [];
if (!secrets.some((s) => s.name === "TEACHER_CODE")) {
  say("교사 비밀번호(TEACHER_CODE)를 정해 주세요. 입력한 글자는 화면에 보이지 않아요.");
  if (!wrangler(["secret", "put", "TEACHER_CODE", "-c", CONFIG]).ok) fail("비밀번호를 저장하지 못했어요.");
} else {
  console.log("  교사 비밀번호는 이미 정해져 있어요 (바꾸려면 대시보드 → Settings → Variables and Secrets).");
}

say("완료 ✓  위에 나온 https://hub.(계정).workers.dev 주소로 들어가 보세요.");
