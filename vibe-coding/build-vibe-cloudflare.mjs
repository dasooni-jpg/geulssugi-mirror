/*
 * 바이브코딩 놀이터 — Cloudflare 업로드용 압축 파일 만들기 (Node, 윈도우/맥/리눅스 공통)
 *
 *   index.html + lexicon.js + parser.js + engine.js + app.js + mascot.png
 *     → 파일 하나짜리 index.html (그림·스크립트를 모두 안에 넣음)
 *     → vibe-worker.js (워커에 붙여넣는 파일)
 *     → vibe-coding-cloudflare.zip (선생님께 드리는 압축 파일)
 *
 * 실행:  node build-vibe-cloudflare.mjs   (vibe-coding 폴더 안에서)
 * 외부 패키지 없이 Node 기본 기능만 씀.
 */
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");

// 1) 파일 하나짜리 화면 만들기
let html = read("index.html");
for (const f of ["lexicon.js", "parser.js", "engine.js", "app.js"]) {
  const tag = `<script src="${f}"></script>`;
  if (!html.includes(tag)) throw new Error(`index.html 에 ${tag} 가 없습니다.`);
  const js = read(f).replace(/<\/script/gi, "<\\/script");
  html = html.replace(tag, () => `<script>\n/* ── ${f} ── */\n${js}\n</script>`);
}
const png = readFileSync(join(root, "mascot.png")).toString("base64");
html = html.replace('src="mascot.png"', `src="data:image/png;base64,${png}"`);
if (/src="[^"d][^"]*\.(js|png)"/.test(html)) throw new Error("아직 바깥 파일을 부르는 곳이 남아 있습니다.");

// 2) 워커 파일
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
let worker = read("vibe-worker.template.js");
if (!worker.includes("__APP_HTML__")) throw new Error("템플릿에 __APP_HTML__ 자리가 없습니다.");
worker = worker.replace("__APP_HTML__", () => "`" + esc(html) + "`");
writeFileSync(join(root, "vibe-worker.js"), worker, "utf8");

// 3) 압축 파일 (한글 파일 이름이 깨지지 않도록 UTF-8 표시를 켬)
const TOP = "바이브코딩-클라우드플레어에-올리기/";
const files = [
  [TOP + "1-읽어보세요.txt", Buffer.from(read("cloudflare-guide.txt").replace(/\n/g, "\r\n"), "utf8")],
  [TOP + "방법A-페이지스에-올리기/index.html", Buffer.from(html, "utf8")],
  [TOP + "방법B-워커에-붙여넣기/vibe-worker.js", Buffer.from(worker, "utf8")],
];
const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const now = new Date();
const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
const locals = [], centrals = [];
let offset = 0;
for (const [name, data] of files) {
  const nameBuf = Buffer.from(name, "utf8");
  const comp = deflateRawSync(data, { level: 9 });
  const crc = crc32(data);
  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
  lh.writeUInt16LE(dosTime, 10); lh.writeUInt16LE(dosDate, 12); lh.writeUInt32LE(crc, 14);
  lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
  locals.push(lh, nameBuf, comp);
  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10);
  ch.writeUInt16LE(dosTime, 12); ch.writeUInt16LE(dosDate, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20);
  ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
  centrals.push(ch, nameBuf);
  offset += 30 + nameBuf.length + comp.length;
}
const cdSize = centrals.reduce((a, b) => a + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(cdSize, 12); end.writeUInt32LE(offset, 16);
const zipPath = join(root, "vibe-coding-cloudflare.zip");
writeFileSync(zipPath, Buffer.concat([...locals, ...centrals, end]));

console.log(`OK: vibe-worker.js (${Math.round(statSync(join(root, "vibe-worker.js")).size / 1024)} KB)`);
console.log(`OK: vibe-coding-cloudflare.zip (${Math.round(statSync(zipPath).size / 1024)} KB)`);
