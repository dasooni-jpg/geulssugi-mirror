/*
 * hub-worker.js 빌드 스크립트 (윈도우/맥/리눅스 공통)
 *   app.html + hub-worker.template.js → hub-worker.js
 * 실행:  node build-hub-worker.mjs
 */
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
const read = (p) => readFileSync(join(root, p), "utf8");

let out = read("hub-worker.template.js");
if (!out.includes("__APP_HTML__")) throw new Error("템플릿에 __APP_HTML__ 자리가 없습니다.");
out = out.replace("__APP_HTML__", "`" + esc(read("app.html")) + "`");
const dest = join(root, "hub-worker.js");
writeFileSync(dest, out, "utf8");
console.log(`OK: ${dest} (${Math.round(statSync(dest).size / 1024)} KB)`);
