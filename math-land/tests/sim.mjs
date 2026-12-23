// 가상 학생으로 여러 판을 돌려 규칙 위반과 자리별 유불리를 확인함.  사용: node tests/sim.mjs [모둠수] [인원] [판수]
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { LAYOUT, around } from '../src/rules.js';
const [teams, people, games] = [6, 24, 30].map((d, i) => Number(process.argv[2 + i] || d));
const wins = Array(teams).fill(0), avg = Array(teams).fill(0); let solved = 0, checks = 0, idle = 0, turns = 0, filled = 0, lead = 0;
const wrong = q => (q.input.type === 'frac' ? { n: 9999, d: 1 } : q.input.type === 'num' ? { v: 987654321 } : q.input.type === 'choice' ? { i: (q.answer.i + 1) % 4 } : { line: q.answer.line, reason: (q.answer.reason + 1) % 3 });
const topics = ['c1u1', 'c2u3', 'c4u1', 'c5u1', 'd2u4', 'd4u4', 'd5u3', 'd6u2'];
for (let n = 0; n < games; n++) {
  let g = Game.create({ topics, teams, minutes: 15, comeback: process.argv.includes('역전') });
  const L = LAYOUT[teams], S = Array.from({ length: people }, (_, i) => ({ pid: g.join(`${i + 1}`, i % teams, 0).pid, acc: .5 + .1 * (Math.floor(i / teams) % 5), next: 2000 + Math.random() * 6000 }));
  S.forEach(s => g.connect(s.pid, true, 0)); g.start(0);
  const base = [...L.base]; let prev = g.owner.slice(), safe = {};
  const check = now => { // 규칙을 게임 코드와 따로 확인함
    checks++; const at = g.clock(now);
    base.forEach((c, t) => assert.equal(g.owner[c], t, '본부가 바뀜'));
    g.owner.forEach((o, c) => { if (o === prev[c]) return;
      assert.notEqual(o, -1, '땅이 사라짐'); assert.ok(!(L.star.includes(c) && prev[c] !== -1), '⭐ 를 빼앗김');
      assert.ok(!(safe[c] > at), `보호 중인 칸을 빼앗김 ${c}`); safe[c] = L.star.includes(c) ? 0 : at + 20000 - 1500; }); // 1.5초 안에 처리된 것까지 봐줌
    const seen = new Set(); for (const p of g.players) if (p.aim && p.aim.cell !== null) { const k = `${p.team}:${p.aim.cell}`; assert.ok(!seen.has(k), '같은 모둠이 한 칸을 함께 노림'); seen.add(k); }
    prev = g.owner.slice();
  };
  for (let now = 0; g.phase === 'play'; now += 1000) {
    if (now % 60000 === 0) g = Game.from(JSON.stringify(g)); // 저장했다 꺼내기
    g.tick(now); check(now); if (g.phase !== 'play') break;
    if (Math.random() < .002) { const s = S[Math.floor(Math.random() * people)]; g.connect(s.pid, false, now); s.next = now + 20000; }
    for (const w of [...g.waits]) if (g.waits.includes(w) && Math.random() < .1) { const h = g.players.find(p => p.team === w.team && p.on && p.pid !== w.pid); if (h) assert.equal(g.heard(h.pid, w.cell, now).error, undefined); }
    for (const s of S) {
      if (s.next > now) continue;
      const p = g.byPid(s.pid); if (!p.on) g.connect(s.pid, true, now);
      if (!p.aim) {
        turns++; const o = g.open(p.team, p, g.clock(now)), star = o.filter(c => g.isStar(c)), c = star.length && Math.random() < .5 ? star[0] : o[Math.floor(Math.random() * o.length)];
        if (c !== undefined) { assert.ok(around(c).some(k => g.owner[k] === p.team)); assert.notEqual(g.owner[c], p.team); }
        const r = g.target(s.pid, c === undefined ? null : c, now);
        if (r.error) { assert.match(r.error, /쉬었다/); s.next = now + 2000; continue; }
        if (c === undefined) idle++;
        s.next = now + 8000 + Math.random() * 25000 * (p.aim.kind === 'basic' ? 1 : 1.5);
      } else {
        const q = p.held[p.aim.kind], good = Math.random() < s.acc, was = g.owner.filter(x => x === p.team).length, r = g.answer(s.pid, good ? q.answer : wrong(q), now);
        assert.equal(r.error, undefined); assert.equal(r.result, good ? 'right' : 'wrong');
        const is = g.owner.filter(x => x === p.team).length;
        if (good) { solved++; assert.ok(r.wait || r.got || !g.owner.some((o, c) => o !== p.team && !g.fixed(c) && g.touches(c, p.team)), '정답이 헛됨'); assert.equal(is - was, (r.got?.now ? 1 : 0) + (r.bonus !== undefined ? 1 : 0) + (r.comeback?.now ? 1 : 0)); } else assert.equal(is, was);
        check(now); s.next = now + (good ? 2000 : 11000) + Math.random() * 3000;
      }
    }
  }
  assert.equal(g.clock(1e9), 900000); const R = g.ranks(), top = R.filter(r => r.rank === 1); top.forEach(r => { wins[r.team] += 1 / top.length; }); R.forEach(r => { avg[r.team] += r.score / games; });
  filled += g.owner.filter(o => o !== -1).length / games; lead += (R[0].score - R.at(-1).score) / games;
}
console.log(`${teams}모둠 ${people}명 ${games}판 · 규칙 확인 ${checks}번, 위반 0건 · 판마다 1인당 정답 ${(solved / games / people).toFixed(1)}개 · 힘 모으기 ${(idle / turns * 100).toFixed(1)}% · 끝날 때 채워진 칸 ${filled.toFixed(0)} · 1등-꼴찌 ${lead.toFixed(0)}칸`);
console.log(`  이긴 비율(%) ${wins.map(w => (w / games * 100).toFixed(0)).join(' ')} · 평균 칸 ${avg.map(a => a.toFixed(1)).join(' ')}`);
