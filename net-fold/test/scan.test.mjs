/*
 * 사진 인식 시험: 교과서처럼 그린 가짜 사진(기울기·원근·그림자·흐림·글자 포함)을 만들어 읽혀 봄
 *   node net-fold/test/scan.test.mjs [개수] [그림 저장 폴더] [hard: 진짜 문제집에 가까운 어려운 사진]
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire('/opt/'), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return require('playwright'); } })();
const here = dirname(fileURLToPath(import.meta.url)), N = +(process.argv[2] || 8), out = /^(hard|only=|from=)/.test(process.argv[3] || '') ? null : process.argv[3];
const src = ['core', 'solid', 'scan-horn', 'scan'].map((f) => readFileSync(join(here, '../js', f + '.js'), 'utf8'));
const page0 = readFileSync(join(here, 'photo-maker.js'), 'utf8');
const b = await chromium.launch(), hard = process.argv.includes('hard'), only = (process.argv.find((a) => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean), from = +((process.argv.find((a) => a.startsWith('from=')) || '').slice(5) || 1), styles = only.length ? only : hard ? ['page', 'close', 'tabs', 'dims', 'dark', 'note'] : ['solid', 'dashed', 'grid', 'fill', 'pencil'];
const rows = await Promise.all(styles.map(async (style) => {
  const p = await b.newPage(); for (const s of [...src, page0]) await p.addScriptTag({ content: s });
  const r = await p.evaluate(({ style, N, from }) => {
    const res = { style, single: 0, area: 0, wrongOk: 0, n: N, ms: 0, bad: [] };
    for (let i = from - 1; i < from - 1 + N; i++) {
      const s = (KINDS.includes(style) ? makeReal : makePhoto)(style, i + 1), t = performance.now(), P = NetScan.prepare(s.img), all = NetScan.findAll(P); res.sum = (res.sum || 0) + performance.now() - t; res.ms = Math.max(res.ms, performance.now() - t);
      const hit = s.nets.map((q) => { const f = all.find((a) => Math.hypot(a.box.x + a.box.w / 2 - q.cx, a.box.y + a.box.h / 2 - q.cy) < 95); return !!f && sameNet(NetScan.refine(P, f).faces, q.faces); });
      res.nets = (res.nets || 0) + hit.length; res.got = (res.got || 0) + hit.filter(Boolean).length; res.extra = (res.extra || 0) + Math.max(0, all.length - hit.length); if (hit.every(Boolean) && all.length === s.nets.length) res.single++; else res.bad.push(i + 1);
      const A = s.nets.map((q) => NetScan.readArea(P, q.area)); const ga = s.nets.filter((q, k) => A[k] && sameNet(A[k].faces, q.faces)).length; res.agot = (res.agot || 0) + ga; for (const r of A) if (r && r.solid) (res.other = res.other || []).push(`${i + 1}:${r.solid.kind} ${r.score.toFixed(2)}`); if (ga === s.nets.length) res.area++; else (res.abad = res.abad || []).push(i + 1);
      if (s.nets.every((q, k) => A[k] && (A[k].solid ? NetSolid.check(A[k].solid) : NetCore.check(A[k].faces)).ok === NetCore.check(q.faces).ok)) res.wrongOk++;
    }
    return res;
  }, { style, N, from });
  if (out) for (const seed of [1, ...r.bad.slice(0, 2)]) out && writeFileSync(join(out, `${style}-${seed}.png`), Buffer.from((await p.evaluate(({ style, seed }) => drawResult(style, seed), { style, seed })).split(',')[1], 'base64'));
  return r;
}));
for (const r of rows) console.log(`${r.style.padEnd(7)} 저절로 찾기 ${r.single}/${r.n}  손으로 감싸기 ${r.area}/${r.n}  판정 일치 ${r.wrongOk}/${r.n}  평균 ${Math.round(r.sum / r.n)}ms, 최대 ${Math.round(r.ms)}ms  전개도마다: 저절로 ${r.got}/${r.nets}, 감싸기 ${r.agot}/${r.nets}, 헛것 ${r.extra}  실패 ${r.bad.join(',')} / 감싸기 실패 ${(r.abad || []).join(',')}${r.other ? ' 다른 입체로 읽음 ' + r.other.join(' ') : ''}`);
await b.close();
