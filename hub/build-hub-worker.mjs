/*
 * hub-worker.js 빌드 스크립트 (윈도우/맥/리눅스 공통)
 *   app.html + fonts/(프리텐다드 400·600·700) + hub-worker.template.js → hub-worker.js
 * 실행:  node build-hub-worker.mjs
 */
import { readFileSync, writeFileSync, statSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
const read = (p) => readFileSync(join(root, p), "utf8");

// 1) 화면 + 글꼴 선언
let html = read("app.html");
if (!html.includes("/*__FONT_FACES__*/")) throw new Error("app.html 에 /*__FONT_FACES__*/ 자리가 없습니다.");
html = html.replace("/*__FONT_FACES__*/", read("fonts/fonts.css"));

// 2) 글꼴 조각 (base64)
const fonts = {};
for (const f of readdirSync(join(root, "fonts")).filter((f) => f.endsWith(".woff2")).sort()) {
  fonts[f] = readFileSync(join(root, "fonts", f)).toString("base64");
}

// 3) 합치기
let out = read("hub-worker.template.js");
for (const t of ["__APP_HTML__", "__FONTS__"]) if (!out.includes(t)) throw new Error(`템플릿에 ${t} 자리가 없습니다.`);
out = out.replace("__APP_HTML__", () => "`" + esc(html) + "`");
out = out.replace("__FONTS__", () => JSON.stringify(fonts));

const dest = join(root, "hub-worker.js");
writeFileSync(dest, out, "utf8");
console.log(`OK: ${dest} (${Math.round(statSync(dest).size / 1024)} KB, 글꼴 파일 ${Object.keys(fonts).length}개)`);
