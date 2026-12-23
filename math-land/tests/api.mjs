// 방 서버 검사 — wrangler dev 를 켠 뒤 실행.  사용: node tests/api.mjs http://127.0.0.1:8799
import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://127.0.0.1:8799', wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (p, b) => { const r = await fetch(base + p, { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }); return { status: r.status, ...(await r.json()) }; };
const all = [];
async function connect(room, hello) {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/api/ws?room=${room}`), c = { ws, msgs: [], n: 0, hello };
  ws.onmessage = e => { if (e.data === 'pong') { c.pong = true; return; } const m = JSON.parse(e.data); c.msgs.push(m); all.push([hello.role, m]); if (m.t === 'state') c.state = m; };
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }); ws.send(JSON.stringify({ t: 'hello', ...hello }));
  c.do = async m => { const id = ++c.n; ws.send(JSON.stringify({ ...m, id })); for (let i = 0; i < 200; i++) { const r = c.msgs.find(x => x.t === 'reply' && x.id === id); if (r) return r; await wait(10); } throw new Error('답이 없음 ' + JSON.stringify(m)); };
  c.until = async (f, what) => { for (let i = 0; i < 300; i++) { if (f(c)) return; await wait(10); } throw new Error('기다리던 일이 없음: ' + what); };
  return c;
}
const u = await (await fetch(base + '/api/units')).json(); assert.equal(u.units.flatMap(x => x.topics).length, 158);
assert.equal((await post('/api/rooms', {})).status, 400); assert.equal((await post('/api/rooms', '{{')).status, 400); assert.equal((await post('/api/join', { room: '000000', name: 'a' })).status, 404); assert.equal((await post('/api/join', { room: '../x', name: 'a' })).status, 404); assert.equal((await fetch(base + '/api/none')).status, 404);
const { room, key } = await post('/api/rooms', { topics: ['c1u1'], teams: 2, minutes: 5 }); assert.match(room, /^\d{6}$/);
assert.match((await post('/api/join', { room, name: '', team: 0 })).error, /별명/);
const J = []; for (const [n, t] of [['토끼', 0], ['토끼', 0], ['곰', 1]]) J.push(await post('/api/join', { room, name: n, team: t })); assert.deepEqual(J.map(j => j.name), ['토끼', '토끼2', '곰']);
assert.deepEqual((await (await fetch(`${base}/api/room?room=${room}`)).json()).sizes, [2, 1]);
const T = await connect(room, { role: 'teacher', key }), B = await connect(room, { role: 'board' }); const S = []; for (const j of J) S.push(await connect(room, { role: 'student', token: j.token }));
await T.until(c => c.state?.players.filter(p => p.on).length === 3, '3명 접속');
// 권한 없는 조작
const bad = await connect(room, { role: 'teacher', key: 'x' }); await bad.until(c => c.msgs.some(m => m.t === 'gone'), '틀린 열쇠 거절'); assert.ok((await bad.do({ t: 'start' })).error);
for (const t of ['start', 'end', 'kick', 'rename', 'move', 'close', 'scenery']) assert.ok((await S[0].do({ t, pid: J[2].pid })).error); assert.ok((await B.do({ t: 'start' })).error); assert.equal(T.state.phase, 'lobby');
assert.ok((await S[0].do({ t: 'target', cell: 1 })).error);
B.ws.send('엉뚱한 글'); B.ws.send('null'); B.ws.send('ping'); await B.until(c => c.pong, 'pong');
assert.equal((await T.do({ t: 'scenery', on: false })).error, undefined); await S[0].until(c => c.state.scenery === false, '배·구름 끄기'); await T.do({ t: 'scenery', on: true });
assert.equal((await T.do({ t: 'start' })).error, undefined); await S[0].until(c => c.state?.phase === 'play', '시작');
// 풀기: 보이는 글만으로 답을 구함 (a ÷ b)
const solve = p => { const m = p.text.match(/^(\d+) ÷ (\d+)/); return { n: m[1], d: m[2] }; };
const cell = S[0].state.me.can[0]; assert.equal((await S[0].do({ t: 'target', cell })).error, undefined); await S[0].until(c => c.state.me.problem, '문제'); await B.until(c => c.state.aims.length === 1, '칠판에 노리는 칸');
const text = S[0].state.me.problem.text; assert.ok((await S[0].do({ t: 'answer', answer: { n: '', d: '' } })).error);
// 새로고침
S[0].ws.close(); await T.until(c => c.state.players[0].on === false, '끊김 표시'); S[0] = await connect(room, { role: 'student', token: J[0].token }); await S[0].until(c => c.state, '다시 접속'); assert.equal(S[0].state.me.problem.text, text); assert.equal(S[0].state.me.aim.cell, cell);
const before = all.length; const r = await S[0].do({ t: 'answer', answer: solve(S[0].state.me.problem) }); assert.equal(r.result, 'right'); await B.until(c => c.state.owner[cell] === 0, '땅 차지');
await S[2].do({ t: 'target', cell: S[2].state.me.can[0] }); await S[2].until(c => c.state.me.problem, '문제'); const w = await S[2].do({ t: 'answer', answer: { n: 999, d: 1 } }); assert.equal(w.result, 'wrong'); assert.ok(w.solution.length);
assert.equal((await T.do({ t: 'pause' })).error, undefined); await S[1].until(c => c.state.phase === 'pause', '멈춤'); assert.ok((await S[1].do({ t: 'target', cell: S[1].state.me.can[0] })).error); await T.do({ t: 'resume' }); await T.do({ t: 'extend' }); await T.until(c => c.state.msLeft > 420000, '3분 더하기');
await T.do({ t: 'rename', pid: J[2].pid, name: '큰곰' }); await S[2].until(c => c.state.me.name === '큰곰', '별명 바꾸기'); await T.do({ t: 'move', pid: J[2].pid, team: 0 }); await S[2].until(c => c.state.me.team === 0, '모둠 옮기기');
await T.do({ t: 'kick', pid: J[2].pid }); await S[2].until(c => c.msgs.some(m => m.t === 'gone'), '내보내기');
// 한꺼번에 40명
const late = await Promise.all(Array.from({ length: 38 }, (_, i) => post('/api/join', { room, name: `${i + 1}` }))); assert.ok(late.every(x => !x.error)); assert.match((await post('/api/join', { room, name: '41' })).error, /40명/); const L = await Promise.all(late.map(j => connect(room, { role: 'student', token: j.token }))); await T.until(c => c.state.players.filter(p => p.on).length === 40, '40명 접속');
const t0 = Date.now(); await Promise.all(L.map(async c => { await c.until(x => x.state, '상태'); const o = c.state.me.can; return c.do({ t: 'target', cell: o.length ? o[Math.floor(Math.random() * o.length)] : null }); })); console.log(`40명이 동시에 누름: ${Date.now() - t0}ms`);
// 끝내기와 지우기
await T.do({ t: 'end' }); await B.until(c => c.state.phase === 'end', '끝'); assert.equal(B.state.review.length, 1); assert.ok(B.state.ranks.length === 2);
// 채점 전에 정답이 나간 적이 없는지 모든 통신을 훑음
for (const [role, m] of all) { const s = JSON.stringify(m); assert.doesNotMatch(s, /"token"|"held"|"truth"/); if (role === 'student' && m.t === 'state') assert.doesNotMatch(s, /"answer":|"solution":/); if (role === 'board') assert.doesNotMatch(s, /토끼|큰곰|"pid"/); if (m.t === 'state' && m.phase !== 'end') assert.doesNotMatch(s, /"answer":|"review"/); if (m.t === 'reply' && m.answer) assert.ok(m.result); }
T.ws.send(JSON.stringify({ t: 'close' })); await S[0].until(c => c.msgs.some(m => m.t === 'closed'), '방 닫기'); await wait(100); assert.equal((await fetch(`${base}/api/room?room=${room}`)).status, 404); assert.equal((await post('/api/join', { room, name: 'a', team: 0 })).status, 404);
console.log(`통과 · 주고받은 메시지 ${all.length}개 확인`); process.exit(0);
