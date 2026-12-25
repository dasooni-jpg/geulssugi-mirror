/* 각기둥·원기둥 사진 인식 시험: node net-fold/test/scan-solid.test.mjs [종류마다 몇 장] [from=번호] [only=종류,종류] [shape=horn] [out=그림 폴더] · shape=horn 이면 각뿔·원뿔 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return createRequire('/opt/')('playwright'); } })();
const here = dirname(fileURLToPath(import.meta.url)), arg = (k) => (process.argv.find((a) => a.startsWith(k + '=')) || '').slice(k.length + 1), N = +(process.argv[2] || 6), from = +(arg('from') || 1), out = arg('out'), kinds = (arg('only') || 'solid,dashed,fill,pencil,page,close,dims,dark,note').split(',');
const src = ['js/core.js', 'js/solid.js', 'js/scan-horn.js', 'js/scan.js', 'test/photo-maker.js'].map((f) => readFileSync(join(here, '..', f), 'utf8')), b = await chromium.launch(), shape = arg('shape') || true; let i = 0; const rows = [];
await Promise.all([0, 1, 2].slice(0, +(arg('jobs') || 3)).map(async () => { const p = await b.newPage(); for (const s of src) await p.addScriptTag({ content: s }); for (let k; (k = kinds[i++]);) {
  const r = await p.evaluate(({ k, N, from, shape }) => { const o = { k, nets: 0, auto: 0, area: 0, wrong: 0, extra: 0, ms: 0, bad: [] };
    for (let s = from; s < from + N; s++) { const q = (KINDS.includes(k) ? makeReal : makePhoto)(k, s, shape), t = performance.now(), P = NetScan.prepare(q.img), all = NetScan.findAll(P); o.ms = Math.max(o.ms, performance.now() - t); o.extra += Math.max(0, all.length - q.nets.length);
      for (const n of q.nets) { o.nets++; const f = all.find((a) => Math.hypot(a.box.x + a.box.w / 2 - n.cx, a.box.y + a.box.h / 2 - n.cy) < 95), a = f && NetScan.refine(P, f), c = NetScan.readArea(P, n.area), w = (r) => (r ? (r.solid ? r.solid.kind + (r.solid.why ? ':' + r.solid.why[0].type : '') : '네모' + r.n) : '없음'); if (a && sameSolid(a.solid, n.solid)) o.auto++; else o.bad.push(`${s}[${w(n)}→${w(a)}]`); if (c && sameSolid(c.solid, n.solid)) o.area++; for (const r of [a, c]) if (r && r.solid && !r.solid.why !== !n.solid.why) o.wrong++; } } return o; }, { k, N, from, shape });
  rows.push(r); if (out) for (const s of [from, ...r.bad.slice(0, 3).map((x) => parseInt(x))]) writeFileSync(join(out, `s-${k}-${s}.png`), Buffer.from((await p.evaluate(({ k, s, shape }) => { const q = (KINDS.includes(k) ? makeReal : makePhoto)(k, s, shape); return q.canvas.toDataURL('image/jpeg', 0.8); }, { k, s, shape })).split(',')[1], 'base64')); } }));
for (const r of rows) console.log(`${r.k.padEnd(7)} 저절로 ${r.auto}/${r.nets}, 감싸기 ${r.area}/${r.nets}, 된다·안 된다를 거꾸로 말함 ${r.wrong}, 헛것 ${r.extra}, 최대 ${Math.round(r.ms)}ms  ${r.bad.join(' ')}`);
const t = (k) => rows.reduce((a, r) => a + r[k], 0); console.log(`모두: 저절로 ${t('auto')}/${t('nets')}, 감싸기 ${t('area')}/${t('nets')}, 거꾸로 ${t('wrong')}, 헛것 ${t('extra')}`); await b.close();
