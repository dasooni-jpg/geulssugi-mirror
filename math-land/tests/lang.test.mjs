// 영어 화면 검사 — 문제 135종과 화면·서버 글이 하나도 빠짐없이 영어로 바뀌는지 봄
import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync } from 'node:fs';
import { makeProblem, UNITS, KINDS } from '../src/bank/index.js'; import { FACTS } from '../src/bank/term2.js'; import { Game } from '../src/game.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), w = {}, box = vm.createContext({ window: w, document: { documentElement: { classList: { add() {} } } } });
for (const f of ['en-words.js', 'en.js']) vm.runInContext(read('public/' + f), box);
const tr = w.mathTr, HAN = /[가-힣]/, ok = (s, at) => { const e = tr(s); assert.ok(!HAN.test(e) && !/undefined|\$\d|#|~/.test(e.replace(/<[^>]*>/g, '')), `${at}: ${s} → ${e}`); return e; };
const PIECES = ["명","친구가 수상한 풀이를 찾았어요. 설명을 듣고 눌러 주세요.","여우예요","펭귄이에요","개구리예요","병아리예요","토끼예요","곰이에요","나는","문제를 풀어","문제를 맞혔어요.","우리 모둠 친구는","칸","초 뒤에 다시 고를 수 있어요","하던 게임 이어서 하기 (방","주제","개","· 역전 시간: 마지막","분, 칸이 가장 적은 모둠은 정답마다 1칸 더","를 골랐어요","6학년","학기","분",", 로봇","(접속","명)","이 별 칸을 차지했어요 (+3칸)","이 별 칸 풀이를 설명하고 있어요","이 역전 시간에 1칸을 더 얻었어요","모두 정답! 1칸을 더 얻었어요","이","땅을 빼앗았어요","틀린 답","번 / 푼 답","번","음악","효과음","위","모둠","째 줄","번 칸,","별 칸,","본부,","땅",", 노릴 수 있음","번째 줄","한국어"]; // 숫자·이름과 이어 붙이는 조각
const nums = s => (s.replace(/<[^>]*>/g, ' ').match(/\d[\d.,]*\d|\d/g) || []).sort().join(' '), tags = s => (s.match(/<[a-z]+/g) || []).sort().join('');
test('문제 135종이 모두 영어로 바뀌고 숫자·그림이 그대로 남음', () => {
  for (const u of UNITS) { ok(u.name, '단원'); for (const t of u.topics) { ok(t.name, '주제'); for (const k of KINDS) for (let i = 0; i < 60; i++) {
    const p = makeProblem(t.id, k), all = [p.text, ...p.solution, ...(p.input.options || []), ...(p.input.lines || []), ...(p.input.reasons || [])];
    for (const s of all) { const e = ok(s, t.id + k); if (HAN.test(s)) { assert.equal(tags(e), tags(s), s); if (s === p.text) assert.equal(nums(e.replace('use 3.14 for π', '3.14')), nums(s.replace(/정?[삼사오육칠팔구십]각형/g, '')), `${s} → ${e}`); } }
    if (p.input.options) assert.equal(new Set(p.input.options.map(tr)).size, new Set(p.input.options).size); if (p.input.reasons) assert.equal(new Set(p.input.reasons.map(tr)).size, p.input.reasons.length);
  } } }
  for (const f of Object.values(FACTS)) for (const s of [f.name, ...f.yes, ...f.no]) ok(s, '설명');
});
test('html 과 서버 오류 글이 모두 사전에 있음', () => {
  for (const f of ['index', 'teacher', 'board']) for (const m of read(`public/${f}.html`).matchAll(/>([^<>]*[가-힣][^<>]*)<|(?:placeholder|aria-label|alt|content)="([^"]*[가-힣][^"]*)"/g)) ok((m[1] || m[2]).trim(), f);
  const src = read('src/game.js') + read('src/worker.js').replace(/\/\/.*$/gm, ''); let n = 0;
  for (const m of src.matchAll(/(?:err\(|error: |best\(|, )['`]([^'`\n]*[가-힣][^'`\n]*)['`]/g)) { ok(m[1].replace(/\$\{[^}]*\}/g, '40'), '서버'); n++; } assert.ok(n > 45, '찾은 글 ' + n);
});
test('화면 스크립트의 한국어 글이 모두 사전에 있음', () => {
  const missing = []; // 숫자와 이어 붙이는 조각은 tests/en.mjs 가 실제 화면에서 봄
  for (const f of ['student', 'teacher', 'board', 'award', 'common', 'guide', 'screen']) for (const m of read(`public/${f}.js`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[ ;{}])\/\/ .*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*[가-힣](?:[^'\\\n]|\\.)*)'/g)) if (HAN.test(tr(m[1].trim()))) missing.push(m[1]);
  assert.deepEqual(missing.filter(s => !PIECES.includes(s.trim())), []);
});
test('별명과 모르는 글은 그대로 둠, 게임 규칙은 언어와 상관없음', () => {
  assert.equal(tr('반짝이 토끼'), '반짝이 토끼'); assert.equal(tr('3모둠'), 'Team 3'); assert.equal(tr('바다$1 친구가 수상한 풀이를 찾았어요. 설명을 듣고 눌러 주세요.'), '바다$1 found the mistake. Listen to the explanation, then tap.');
  assert.ok(Game.create({ topics: [], teams: 6, minutes: 15 }).error); assert.equal(tr('1칸'), '1 tile'); assert.equal(tr('12칸'), '12 tiles');
});
