/*
 * 별빛 함대 개척전 — 서버 파일 만들기 (Node 18+, 추가 설치 없음)
 * ─────────────────────────────────────────────────────────
 *   node space-fleet-server/build.mjs
 *
 * 만드는 것
 *   space-fleet-server/space-fleet-worker.js        ← 규칙(game.js) + 화면(index.html) + 서버를 한 파일로
 *   cloudflare/space-fleet-server-deploy.zip        ← 두 번 눌러 올리는 배포 꾸러미
 *
 * 규칙은 space-fleet/game.js, 화면은 space-fleet/index.html,
 * 서버 뼈대는 space-fleet-server/worker.template.js 를 고친 뒤 다시 실행할 것.
 */
import { readFileSync, writeFileSync, mkdirSync, statSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const game = readFileSync(join(root, 'space-fleet', 'game.js'), 'utf8');
let html = readFileSync(join(root, 'space-fleet', 'index.html'), 'utf8');
html = html.replace('<script src="game.js"></script>', () => `<script>\n${game.replace(/<\/script/gi, '<\\/script')}\n</script>`);
if (html.includes('src="game.js"')) throw new Error('game.js 를 화면에 넣지 못함');
// Canva 그림(art/)을 화면 안에 넣음 → window.FLEET_ART['art/파일'] 로 읽음
const artDir = join(root, 'space-fleet', 'art'), MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const artMap = {};
if (existsSync(artDir)) for (const n of readdirSync(artDir)) {
  const ext = n.slice(n.lastIndexOf('.')).toLowerCase();
  if (MIME[ext]) artMap['art/' + n] = `data:${MIME[ext]};base64,${readFileSync(join(artDir, n)).toString('base64')}`;
}
html = html.replace('<script>', () => `<script>window.FLEET_ART = ${JSON.stringify(artMap)};</script>\n<script>`);

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
const tpl = readFileSync(join(here, 'worker.template.js'), 'utf8');
const worker = tpl
  .replace('/*__GAME_JS__*/', () => game)
  .replace('/*__APP_HTML__*/', () => esc(html));
writeFileSync(join(here, 'space-fleet-worker.js'), worker);

// ── 아주 작은 ZIP 작성기 (한글 파일 이름 UTF-8, 맥용 .command 는 실행 권한 포함) ──
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = CRC[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(entries) {
  const parts = [], central = []; let offset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const { name, data, exec } of entries) {
    const nameBuf = Buffer.from(name, 'utf8'), raw = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const comp = deflateRawSync(raw, { level: 9 }), crc = crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(nameBuf.length, 26);
    parts.push(local, nameBuf, comp);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE((3 << 8) | 20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(8, 10);
    cen.writeUInt16LE(dosTime, 12); cen.writeUInt16LE(dosDate, 14); cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20); cen.writeUInt32LE(raw.length, 24); cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(((exec ? 0o100755 : 0o100644) << 16) >>> 0, 38); cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += 30 + nameBuf.length + comp.length;
  }
  const cenBuf = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cenBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cenBuf, end]);
}

const folder = '별빛함대-서버-올리기';
const file = (n) => readFileSync(join(here, n));
const out = join(root, 'cloudflare', 'space-fleet-server-deploy.zip');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, zip([
  { name: `${folder}/1-읽어보세요.txt`, data: file('1-읽어보세요.txt') },
  { name: `${folder}/2-윈도우-배포하기.bat`, data: file('2-윈도우-배포하기.bat') },
  { name: `${folder}/2-맥-배포하기.command`, data: file('2-맥-배포하기.command'), exec: true },
  { name: `${folder}/space-fleet-worker.js`, data: worker },
  { name: `${folder}/wrangler.toml`, data: file('wrangler.toml') },
]));
console.log(`OK  space-fleet-worker.js (${Math.round(Buffer.byteLength(worker) / 1024)} KB)`);
console.log(`OK  cloudflare/space-fleet-server-deploy.zip (${Math.round(statSync(out).size / 1024)} KB)`);
