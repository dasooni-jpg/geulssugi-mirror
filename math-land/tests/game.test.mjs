// 게임 규칙 검사 — 설계서 4절과 7절을 한 항목씩 확인함
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, cleanName } from '../src/game.js';
import { LAYOUT, RULES, around, dist, W, H } from '../src/rules.js';

const wrongOf = q => (q.input.type === 'frac' ? { n: 9999, d: 1 } : q.input.type === 'num' ? { v: 987654321 } : q.input.type === 'choice' ? { i: (q.answer.i + 1) % 4 } : { line: q.answer.line, reason: (q.answer.reason + 1) % 3 });
const rightOf = q => q.answer;
function room(sizes, cfg = {}) {
  const g = Game.create({ topics: ['c1u1', 'c4u1', 'd2u4'], teams: Math.max(2, sizes.length), ...cfg }), P = [];
  sizes.forEach((n, t) => { P[t] = []; for (let i = 0; i < n; i++) { const r = g.join(`${t}-${i}`, t, 0); assert.ok(!r.error, r.error); g.connect(r.pid, true, 0); P[t].push(r.pid); } });
  g.start(0); return { g, P };
}
const cur = (g, pid) => { const p = g.byPid(pid); return p.held[p.aim.kind]; };
const ok = r => { assert.equal(r.error, undefined, r.error); return r; };
const solve = (g, pid, cell, now) => { ok(g.target(pid, cell, now)); return ok(g.answer(pid, rightOf(cur(g, pid)), now)); };
const free = (g, t) => g.open(t, null, 0).filter(c => g.owner[c] === -1 && !g.isStar(c));

test('배치: 108칸, 본부와 ⭐ 8개가 겹치지 않고 본부 둘레가 비어 있음', () => {
  assert.equal(W * H, 108);
  for (const [n, L] of Object.entries(LAYOUT)) {
    assert.equal(L.base.length, +n); assert.equal(L.star.length, 8); assert.equal(new Set([...L.base, ...L.star]).size, +n + 8);
    for (const b of L.base) { assert.equal(around(b).length, 4); for (const s of L.star) assert.ok(dist(b, s) >= 2); }
  }
});
test('방 설정이 잘못되면 열지 않음', () => {
  for (const c of [{}, { topics: ['없음'] }, { topics: ['c1u1'], teams: 7 }, { topics: ['c1u1'], teams: 1 }, { topics: ['c1u1'], minutes: 7 }]) assert.ok(Game.create(c).error);
});
test('규칙 1: 본부는 빼앗기지 않음', () => {
  const { g, P } = room([1, 1]); const b = LAYOUT[2].base[1], n = around(b)[0];
  g.owner[n] = 0; assert.match(g.target(P[0][0], b, 1).error, /본부/);
});
test('규칙 2: 맞닿은 칸만, 같은 모둠은 한 칸에 한 명만', () => {
  const { g, P } = room([2, 1]);
  const far = g.owner.findIndex((o, c) => o === -1 && !g.touches(c, 0)); assert.match(g.target(P[0][0], far, 1).error, /맞닿은/);
  const c = free(g, 0)[0]; ok(g.target(P[0][0], c, 1)); assert.match(g.target(P[0][1], c, 1).error, /친구/);
  assert.match(g.target(P[0][0], free(g, 0)[1], 1).error, /부터/);
  for (const bad of [-1, 108, 1.5, '3', undefined, {}]) assert.ok(g.target(P[0][1], bad, 1).error);
});
test('규칙 3: 빈 칸은 기본, 상대 칸은 도전, ⭐ 는 수상한 풀이', () => {
  const { g, P } = room([1, 1]); const c = free(g, 0)[0];
  ok(g.target(P[0][0], c, 1)); assert.equal(cur(g, P[0][0]).kind, 'basic'); g.cancel(P[0][0], 1);
  g.owner[c] = 1; ok(g.target(P[0][0], c, 1)); assert.equal(cur(g, P[0][0]).kind, 'hard');
  const r = ok(g.answer(P[0][0], rightOf(cur(g, P[0][0])), 1)); assert.equal(r.result, 'right'); assert.equal(g.owner[c], 0);
});
test('규칙 4: 새 칸은 20초 동안 보호', () => {
  const { g, P } = room([1, 1]); const c = free(g, 0)[0];
  solve(g, P[0][0], c, 1000); const n = around(c).find(k => g.owner[k] === -1); g.owner[n] = 1;
  assert.match(g.target(P[1][0], c, 20999).error, /보호/); ok(g.target(P[1][0], c, 21000));
});
test('규칙 5: 푸는 사이 주인이 바뀌면 빈 칸을 대신 얻음', () => {
  const { g, P } = room([1, 1]); const c = free(g, 0)[0];
  ok(g.target(P[0][0], c, 1)); g.owner[c] = 1; const n = g.score(0);
  const r = ok(g.answer(P[0][0], rightOf(cur(g, P[0][0])), 2)); assert.ok(r.got.swap && r.got.now); assert.notEqual(r.got.cell, c); assert.equal(g.owner[c], 1); assert.equal(g.score(0), n + 1);
});
test('규칙 5: 빈 칸이 없으면 노리던 칸을, 보호 중이면 보호가 끝날 때 차지함', () => {
  const { g, P } = room([1, 1]); const b = LAYOUT[2].base[0], c = around(b)[0];
  ok(g.target(P[0][0], c, 0)); for (const k of around(b)) g.owner[k] = 1; g.safe[c] = 9000;
  const r = ok(g.answer(P[0][0], rightOf(cur(g, P[0][0])), 1000)); assert.deepEqual([r.got.cell, r.got.now], [c, false]); assert.equal(g.owner[c], 1);
  assert.equal(g.nextWake(1000), 8000);
  g.tick(8999); assert.equal(g.owner[c], 1); g.tick(9000); assert.equal(g.owner[c], 0); assert.equal(g.safe[c], 29000);
});
test('규칙 6: 틀리면 풀이를 보여 주고 10초 쉬며, 같은 주제의 새 문제가 나옴', () => {
  const { g, P } = room([1, 1]); const c = free(g, 0)[0], me = P[0][0]; ok(g.target(me, c, 0));
  const q = cur(g, me), r = ok(g.answer(me, wrongOf(q), 1000)); assert.equal(r.result, 'wrong'); assert.ok(r.solution.length); assert.equal(r.restMs, 10000); assert.equal(g.score(0), 1);
  assert.match(g.target(me, c, 10999).error, /쉬었다/); ok(g.target(me, c, 11000)); assert.equal(cur(g, me).topic, q.topic); assert.notStrictEqual(cur(g, me), q);
});
test('규칙 7: 접속 중인 모둠원이 모두 맞히면 덤, 매번 다시 셈', () => {
  const { g, P } = room([3, 1]); g.connect(P[0][2], false, 0);
  assert.equal(solve(g, P[0][0], free(g, 0)[0], 1).bonus, undefined); assert.equal(solve(g, P[0][0], free(g, 0)[0], 2).bonus, undefined); assert.equal(g.score(0), 3);
  const r = solve(g, P[0][1], free(g, 0)[0], 3); assert.equal(typeof r.bonus, 'number'); assert.equal(g.score(0), 5);
  assert.equal(solve(g, P[0][1], free(g, 0)[0], 4).bonus, undefined);
  assert.equal(solve(g, P[1][0], free(g, 1)[0], 5).bonus, undefined); // 혼자인 모둠은 덤 없음
});
test('규칙 8: ⭐ 는 다른 모둠원이 설명을 들어야 3칸이 되고, 빼앗기지 않음', () => {
  const { g, P } = room([2, 1]); const s = LAYOUT[2].star[0]; for (const k of around(s)) g.owner[k] = 0; const before = g.score(0);
  const r = solve(g, P[0][0], s, 1); assert.ok(r.wait); assert.equal(g.owner[s], -1);
  assert.match(g.heard(P[0][0], s, 2).error, /다른 모둠원/); assert.ok(g.heard(P[1][0], s, 2).error); assert.match(g.target(P[0][1], s, 2).error, /친구/);
  ok(g.target(P[0][0], free(g, 0)[0], 2)); // 설명을 기다리는 동안에도 다른 칸을 풀 수 있음
  ok(g.heard(P[0][1], s, 3)); assert.equal(g.owner[s], 0); assert.equal(g.score(0), before + 3);
  const n = around(s)[0]; g.owner[n] = 1; assert.match(g.target(P[1][0], s, 99999).error, /⭐/);
});
test('규칙 8: 접속한 모둠원이 혼자면 바로 차지함', () => {
  const { g, P } = room([1, 2]); const s = LAYOUT[2].star[0]; for (const k of around(s)) g.owner[k] = 0;
  assert.ok(solve(g, P[0][0], s, 1).got.now); assert.equal(g.owner[s], 0);
  const s2 = LAYOUT[2].star[7]; for (const k of around(s2)) g.owner[k] = 1;
  assert.ok(solve(g, P[1][0], s2, 1).wait); g.connect(P[1][1], false, 2); ok(g.heard(P[1][0], s2, 3)); assert.equal(g.owner[s2], 1);
});
test('⭐ 를 두 모둠이 함께 풀면 늦은 모둠도 땅을 하나 얻음', () => {
  const { g, P } = room([2, 2]); const s = LAYOUT[2].star[0], [a, b] = around(s); g.owner[a] = 0; g.owner[b] = 1;
  solve(g, P[0][0], s, 1); solve(g, P[1][0], s, 1); const n = g.score(1); ok(g.heard(P[0][1], s, 2)); assert.equal(g.owner[s], 0); assert.equal(g.score(1), n + 1); assert.equal(g.waits.length, 0);
});
test('규칙 9: 시간이 끝나면 순위를 매기고 같으면 공동 순위', () => {
  const { g, P } = room([1, 1, 1], { minutes: 5 }); solve(g, P[2][0], free(g, 2)[0], 1);
  assert.equal(g.nextWake(0), 300000); g.tick(299999); assert.equal(g.phase, 'play'); g.tick(300000); assert.equal(g.phase, 'end');
  assert.deepEqual(g.ranks().map(r => [r.team, r.rank]), [[2, 1], [0, 2], [1, 2]]); assert.match(g.target(P[0][0], 1, 300001).error, /끝났/);
});
test('노릴 칸이 없을 때만 힘 모으기 문제를 풀고, 맞히면 땅을 얻음', () => {
  const { g, P } = room([6, 1]); assert.match(g.target(P[0][5], null, 1).error, /칸을 골라/);
  for (let i = 0; i < 4; i++) ok(g.target(P[0][i], g.open(0, null, 1)[0], 1));
  ok(g.target(P[0][4], null, 1)); const n = g.score(0); const r = ok(g.answer(P[0][4], rightOf(cur(g, P[0][4])), 2)); assert.ok(r.got.now); assert.equal(g.score(0), n + 1);
  // 노리던 칸이 이미 우리 땅이 된 친구도 정답이 헛되지 않음
  const mate = P[0].find(p => g.byPid(p).aim?.cell === r.got.cell), m = g.score(0); const q = ok(g.answer(mate, rightOf(cur(g, mate)), 3)); assert.ok(q.got.now); assert.ok(g.score(0) > m);
});
test('빈칸·글자·분모 0은 틀린 것으로 세지 않고 다시 적게 함', () => {
  const { g, P } = room([1, 1], { topics: ['c1u2'] }); const me = P[0][0]; ok(g.target(me, free(g, 0)[0], 1));
  for (const r of [null, {}, { n: '', d: '' }, { n: '1', d: '0' }, { n: '가', d: '2' }]) assert.ok(g.answer(me, r, 2).error);
  assert.equal(g.byPid(me).wrong, 0); assert.ok(g.byPid(me).aim);
});
test('취소하고 다시 골라도 같은 문제가 나옴', () => {
  const { g, P } = room([1, 1]); const me = P[0][0], [a, b] = free(g, 0); ok(g.target(me, a, 1)); const t = cur(g, me).text;
  for (let i = 0; i < 20; i++) { ok(g.cancel(me, 1)); ok(g.target(me, i % 2 ? a : b, 1)); assert.equal(cur(g, me).text, t); }
});
test('새로고침해도 같은 칸·같은 문제이고, 저장했다 꺼내도 그대로임. 오래 끊기면 칸을 비움', () => {
  let { g, P } = room([2, 1]); const me = P[0][0], c = free(g, 0)[0]; ok(g.target(me, c, 1000)); const t = g.studentView(me, 1000).me.problem.text;
  g.connect(me, false, 2000); g = Game.from(JSON.stringify(g)); g.connect(me, true, 9000); const v = g.studentView(me, 9000); assert.equal(v.me.problem.text, t); assert.equal(v.me.aim.cell, c);
  g.connect(me, false, 10000); assert.equal(g.nextWake(10000), 15000); g.tick(24999); assert.ok(g.byPid(me).aim); g.tick(25000); assert.equal(g.byPid(me).aim, null); ok(g.target(P[0][1], c, 25001));
});
test('잠깐 멈춘 동안 남은 시간·보호·쉬는 시간이 흐르지 않음', () => {
  const { g, P } = room([1, 1]); const me = P[0][0], [c, d] = free(g, 0); solve(g, me, c, 1000); ok(g.target(me, d, 1000)); ok(g.answer(me, wrongOf(cur(g, me)), 1000));
  ok(g.pause(3000)); const a = g.studentView(me, 3000), b = g.studentView(me, 9e6); assert.equal(a.msLeft, b.msLeft); assert.equal(a.safe[c], 18000); assert.equal(b.safe[c], 18000); assert.equal(b.me.restMs, 8000);
  assert.match(g.target(me, d, 9e6).error, /멈췄/); assert.equal(g.nextWake(9e6), null); ok(g.resume(9e6)); assert.equal(g.studentView(me, 9e6 + 8000).me.restMs, 0); ok(g.target(me, d, 9e6 + 8000));
  const left = g.publicView(9e6 + 8000).msLeft; ok(g.extend(9e6 + 8000)); assert.equal(g.publicView(9e6 + 8000).msLeft, left + 180000);
});
test('입장: 별명 다듬기, 같은 별명, 정원, 늦은 입장, 자동 배정', () => {
  assert.equal(cleanName('  <b>다람쥐다람쥐다람쥐 '), 'b다람쥐다람쥐다'); assert.equal(cleanName('😀😀😀😀😀😀😀😀😀'), '😀'.repeat(8)); assert.equal(cleanName(null), '');
  const g = Game.create({ topics: ['c1u1'], teams: 2 }); assert.ok(g.join('  ', 0, 0).error); assert.ok(g.join('a', null, 0).error); assert.ok(g.join('a', 5, 0).error);
  assert.deepEqual(['토끼', '토끼', '토끼'].map(n => g.join(n, 0, 0).name), ['토끼', '토끼2', '토끼3']); g.start(0); assert.equal(g.join('늦음', 0, 1).team, 1);
  const a = Game.create({ topics: ['c1u1'], teams: 6, assign: 'auto' }); for (let i = 0; i < 40; i++) ok(a.join(`${i}`, 0, 0)); assert.match(a.join('41', 0, 0).error, /40명/); const n = Array.from({ length: 6 }, (_, t) => a.size(t)); assert.ok(Math.max(...n) - Math.min(...n) <= 1);
});
test('교사: 별명 바꾸기·모둠 옮기기·내보내기', () => {
  const { g, P } = room([2, 1]); const me = P[0][0]; ok(g.target(me, free(g, 0)[0], 1)); ok(g.rename(me, '새별명')); assert.equal(g.byPid(me).name, '새별명'); assert.ok(g.rename(me, ' ').error);
  ok(g.move(me, 1)); assert.equal(g.byPid(me).team, 1); assert.equal(g.byPid(me).aim, null); assert.ok(g.move(me, 9).error); ok(g.kick(me)); assert.equal(g.studentView(me, 2), null); assert.ok(g.target(me, 1, 2).error);
});
test('정답은 채점 전에 나가지 않고, 칠판에는 별명·개인 기록이 없음', () => {
  const { g, P } = room([2, 1], { topics: ['c1u1'] }); const s = LAYOUT[2].star[0]; for (const k of around(s)) g.owner[k] = 0; ok(g.target(P[0][0], s, 1));
  assert.doesNotMatch(JSON.stringify(g.studentView(P[0][0], 1)), /"answer"|"solution"|"token"/);
  ok(g.answer(P[0][0], rightOf(cur(g, P[0][0])), 1)); assert.doesNotMatch(JSON.stringify(g.studentView(P[0][1], 1)), /"solution"|"answer"|"token"/); assert.ok(g.studentView(P[0][0], 1).explain[0].solution);
  assert.doesNotMatch(JSON.stringify(g.boardView(1)), /0-0|0-1|1-0|"right"|"pid"|"token"/); assert.doesNotMatch(JSON.stringify(g.teacherView(1)), /"token"|"answer"/);
});
test('많이 틀린 주제를 3개까지 풀이와 함께 보여 줌', () => {
  const { g, P } = room([1, 1], { topics: ['c1u1', 'c1u2', 'c2u1', 'c2u2'] }); let now = 0; const me = P[0][0];
  const miss = { c1u1: 3, c1u2: 1, c2u1: 2, c2u2: 1 };
  for (const [t, n] of Object.entries(miss)) for (let i = 0; i < n; i++) { now += 10001; g.byPid(me).held.basic = g.fresh(t, 'basic'); ok(g.target(me, free(g, 0)[0], now)); ok(g.answer(me, wrongOf(cur(g, me)), now)); }
  g.end(now); const r = g.boardView(now).review; assert.equal(r.length, 3); assert.deepEqual(r.map(x => x.wrong), [3, 2, 1]); assert.ok(r[0].solution.length && r[0].problem.text && r[0].answer);
});
test('푸는 사이 주인이 바뀌었다가 돌아와도 보호 중인 칸은 빼앗지 않음', () => {
  const { g, P } = room([1, 1]); const c = free(g, 0)[0]; g.owner[c] = 1; ok(g.target(P[0][0], c, 0)); g.safe[c] = 15000;
  const r = ok(g.answer(P[0][0], rightOf(cur(g, P[0][0])), 1000)); assert.equal(g.owner[c], 1); assert.ok(r.got.now && r.got.cell !== c);
});
test('맞닿은 상대 칸을 친구들이 모두 노리는 중이어도 힘 모으기 정답이 헛되지 않음', () => {
  const { g, P } = room([5, 1]); for (const k of around(LAYOUT[2].base[0])) g.owner[k] = 1;
  for (let i = 0; i < 4; i++) ok(g.target(P[0][i], g.open(0, null, 1)[0], 1));
  ok(g.target(P[0][4], null, 1)); assert.equal(g.byPid(P[0][4]).aim.kind, 'hard'); assert.ok(ok(g.answer(P[0][4], rightOf(cur(g, P[0][4])), 2)).got.now); assert.equal(g.score(0), 2);
});

test('다시 들어오기: 끊긴 학생만 같은 별명으로 하던 자리를 이어받음', () => {
  const g = Game.create({ topics: ['c1u1'], teams: 2 }), a = ok(g.join('토끼', 0, 0)); g.connect(a.pid, true, 0); g.start(0);
  assert.equal(g.join('토끼', 0, 1).name, '토끼2', '접속 중이면 새 학생'); g.connect(a.pid, false, 2);
  const b = ok(g.join('토끼', 1, 3)); assert.equal(b.pid, a.pid); assert.equal(b.team, 0); assert.equal(b.back, true); assert.equal(g.players.length, 2);
});
test('연습 로봇: 시간이 지나면 땅을 얻고, 모둠 덤과 별 설명에서는 사람으로 세지 않음', () => {
  const { g, P } = room([1, 1]); for (let i = 0; i < 4; i++) ok(g.addBot(0)); assert.equal(g.humans(0), 1); const me = P[0][0];
  const r = solve(g, me, free(g, 0)[0], 1); assert.equal(r.bonus, undefined);
  for (let t = 1000; t < 300000; t += Math.max(1, g.nextWake(t))) g.tick(t);
  assert.ok(g.score(0) + g.score(1) > 12); assert.equal(Object.values(g.stats).reduce((s, v) => s + v.right + v.wrong, 0), 1);
  const w = g.teacherView(300000); assert.equal(w.players.filter(p => p.bot).length, 4);
});
test('역전 시간: 처음엔 꺼져 있고, 켜면 마지막 3분에 칸이 가장 적은 모둠만 1칸 더', () => {
  const late = RULES.minutes * 60000 - RULES.comebackSec * 1000 + 1000;
  const run = (cfg, now, team) => { const { g, P } = room([1, 1], cfg); g.owner[LAYOUT[2].star[0]] = 1; const n = g.score(team); solve(g, P[team][0], free(g, team)[0], now); return g.score(team) - n; };
  assert.equal(run({}, late, 0), 1); assert.equal(run({ comeback: true }, 1000, 0), 1); assert.equal(run({ comeback: true }, late, 0), 2); assert.equal(run({ comeback: true }, late, 1), 1);
});
test('배·구름: 처음엔 켜져 있고, 교사가 끄고 켤 수 있음', () => {
  const g = Game.create({ topics: ['c1u1'] }); assert.equal(g.publicView(0).scenery, true); ok(g.decorate(false)); assert.equal(g.publicView(0).scenery, false); assert.ok(g.decorate('아무 말').error); assert.equal(g.scenery, false); ok(g.decorate(true)); assert.equal(g.publicView(0).scenery, true);
  assert.equal(Game.create({ topics: ['c1u1'], scenery: false }).publicView(0).scenery, false); assert.equal(Game.from(JSON.stringify({ ...g, scenery: undefined })).publicView(0).scenery, true, '고치기 전에 열린 방은 켜진 채로 이어짐');
});
test('특별상: 기록이 있는 상만, 학생이 있는 모둠에게', () => {
  const { g, P } = room([2, 1]); solve(g, P[0][0], free(g, 0)[0], 1); g.tally[0].explain = 2; ok(g.end(5));
  const a = g.boardView(5).awards; assert.deepEqual(a.map(x => x.name), ['꼼꼼상', '설명 나눔상']); assert.deepEqual(a[0].teams, [0]);
  const old = Game.from(JSON.stringify({ ...g, tally: undefined })); assert.equal(old.tally.length, 2, '고치기 전에 열린 방도 이어짐');
});
