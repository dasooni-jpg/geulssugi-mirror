/*
 * 사진 인식 시험: 교과서처럼 그린 가짜 사진(기울기·원근·그림자·흐림·글자 포함)을 만들어 읽혀 봄
 *   node net-fold/test/scan.test.mjs [개수] [그림 저장 폴더]
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire('/opt/'), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return require('playwright'); } })();
const here = dirname(fileURLToPath(import.meta.url)), N = +(process.argv[2] || 8), out = process.argv[3];
const src = ['core', 'scan'].map((f) => readFileSync(join(here, '../js', f + '.js'), 'utf8'));
const page0 = readFileSync(join(here, 'photo-maker.js'), 'utf8');
const b = await chromium.launch(), styles = ['solid', 'dashed', 'grid', 'fill', 'pencil'];
const rows = await Promise.all(styles.map(async (style) => {
  const p = await b.newPage(); for (const s of [...src, page0]) await p.addScriptTag({ content: s });
  const r = await p.evaluate(({ style, N }) => {
    const res = { style, single: 0, area: 0, wrongOk: 0, n: N, ms: 0, bad: [] };
    for (let i = 0; i < N; i++) {
      const s = makePhoto(style, i + 1), t = performance.now(), P = NetScan.prepare(s.img), all = NetScan.findAll(P); res.sum = (res.sum || 0) + performance.now() - t; res.ms = Math.max(res.ms, performance.now() - t);
      const hit = s.nets.map((q) => { const f = all.find((a) => Math.hypot(a.box.x + a.box.w / 2 - q.cx, a.box.y + a.box.h / 2 - q.cy) < 95); return !!f && sameNet(NetScan.refine(P, f).faces, q.faces); });
      if (hit.every(Boolean) && all.length === s.nets.length) res.single++; else res.bad.push(i + 1);
      const A = s.nets.map((q) => NetScan.readArea(P, q.area)); if (s.nets.every((q, k) => A[k] && sameNet(A[k].faces, q.faces))) res.area++;
      if (s.nets.every((q, k) => A[k] && NetCore.check(A[k].faces).ok === NetCore.check(q.faces).ok)) res.wrongOk++;
    }
    return res;
  }, { style, N });
  if (out) for (const seed of [1, ...r.bad.slice(0, 2)]) writeFileSync(join(out, `${style}-${seed}.png`), Buffer.from((await p.evaluate(({ style, seed }) => drawResult(style, seed), { style, seed })).split(',')[1], 'base64'));
  return r;
}));
for (const r of rows) console.log(`${r.style.padEnd(7)} 저절로 찾기 ${r.single}/${r.n}  손으로 감싸기 ${r.area}/${r.n}  판정 일치 ${r.wrongOk}/${r.n}  평균 ${Math.round(r.sum / r.n)}ms, 최대 ${Math.round(r.ms)}ms  실패 ${r.bad.join(',')}`);
await b.close();
