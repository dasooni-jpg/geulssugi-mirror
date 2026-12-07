/*
 * daram-squad-worker.js 빌드 스크립트 (Node, 윈도우/맥/리눅스 공통)
 *   index.html + teacher.html + mascot.png + daram-squad-worker.template.js → daram-squad-worker.js
 *   기본 문제(QUIZ_DEFAULT)는 index.html 에서 그대로 옮겨 옴 → 기본 문제를 고칠 곳은 index.html 한 곳뿐임.
 *
 * 실행:  node build-daram-squad-worker.mjs   (daram-squad 폴더 안에서)
 */
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");

// 템플릿 리터럴(백틱 문자열) 안에 안전하게 넣기 위한 이스케이프
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

const app = read("index.html");
const m = app.match(/const QUIZ_DEFAULT = (\{[\s\S]*?\n\});/);
if (!m) throw new Error("index.html 에서 QUIZ_DEFAULT 를 찾지 못했습니다.");
const defaultQuiz = JSON.stringify(Function('"use strict"; return (' + m[1] + ");")(), null, 1);

let out = read("daram-squad-worker.template.js");
for (const token of ["__APP_HTML__", "__TEACHER_HTML__", "__MASCOT_B64__", "__DEFAULT_QUIZ__"]) {
  if (!out.includes(token)) throw new Error(`템플릿에 ${token} 자리가 없습니다.`);
}
// 치환할 내용 안의 `$` 가 특수 문자로 해석되지 않도록 함수 꼴로 넣음. 화면 HTML 은 맨 마지막에 넣음
out = out.replace("__MASCOT_B64__", () => readFileSync(join(root, "mascot.png")).toString("base64"));
out = out.replace("__DEFAULT_QUIZ__", () => defaultQuiz);
out = out.replace("__TEACHER_HTML__", () => "`" + esc(read("teacher.html")) + "`");
out = out.replace("__APP_HTML__", () => "`" + esc(app) + "`");

const dest = join(root, "daram-squad-worker.js");
writeFileSync(dest, out, "utf8");
console.log(`OK: ${dest} (${Math.round(statSync(dest).size / 1024)} KB)`);
