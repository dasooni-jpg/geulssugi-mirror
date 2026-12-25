/*
 * 선생님 PC에서 쓰는 도구: 다람노트 저장소를 실서버와 맞추고, 개념북 소개 문구를 1·2학기 글로 바꿈.
 *   node daramnote-sync.mjs check   비교만 함. 아무것도 바꾸지 않음
 *   node daramnote-sync.mjs repo    저장소 main 을 실서버 코드와 맞춤. 사이트는 그대로
 *   node daramnote-sync.mjs deploy  실서버와 다시 비교한 뒤 문구를 올리고, 확인되면 저장소에도 올림
 *   node daramnote-sync.mjs undo    deploy 전의 실서버 코드로 되돌림
 * 올리는 코드는 언제나 "지금 실서버 코드 + 문구"임. 저장소의 옛 파일을 올리지 않음.
 * daramnote-apps 를 받은 폴더(DN_REPO, 없으면 지금 폴더) 안에서 실행함. 로그인 값은 화면에 찍지 않음.
 */
import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';

const API = process.env.DN_API || 'https://api.cloudflare.com/client/v4', SITE = process.env.DN_SITE || 'https://daramnote.com';
const NAME = 'daramnote', REPO = resolve(process.env.DN_REPO || '.'), DIR = 'apps/daram-hub/daramnote-live';
const WORKER = `${DIR}/daramnote-worker.js`, PAGES = `${DIR}/en-pages.js`, WORK = join(REPO, '.git', 'dn-sync');
// 2026-12-25 에 실서버와 견주어 본 저장소 파일(main 2782fc1). 이 파일이 아니면 새로 비교해야 함.
const SEEN = '54bdf4ab3d7e5efa';
const START = '/* ==== EN-PAGES START ==== */\n', END = '\n/* ==== EN-PAGES END ==== */';
const MSG = '[daram-hub] 움직이는 수학 개념북 소개를 1·2학기로 바꿈';

class Stop extends Error {}
const stop = (m) => { throw new Stop(m); };
const git = (...a) => execFileSync('git', ['-c', 'core.autocrlf=false', ...a], { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const say = (...a) => console.log(...a), work = (f) => join(WORK, f);

// ── 클라우드플레어 ──
let auth = null, account = '';
function login() {
  const [a, b] = process.versions.node.split('.').map(Number);
  if (a < 20) stop(`Node.js 가 오래됨(${process.versions.node}). nodejs.org 에서 새로 설치해야 함.`);
  const v = a > 22 || (a === 22 && b >= 19) ? '4.177.0' : '4.60.0';
  let out = '';
  try { out = execSync(`npx --yes wrangler@${v} auth token --json`, { encoding: 'utf8', cwd: WORK, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { /* 아래에서 안내 */ }
  let t = null; try { t = JSON.parse(out.slice(out.indexOf('{'))); } catch { /* 아래에서 안내 */ }
  if (!t?.token) stop('클라우드플레어에 로그인되어 있지 않음. "npx.cmd wrangler login" 을 실행해 로그인한 뒤 다시 함.');
  auth = { authorization: `Bearer ${t.token}` };
}
const api = (p, o = {}) => fetch(API + p, { ...o, headers: { ...auth, ...o.headers }, signal: AbortSignal.timeout(90000) });
async function findAccount() {
  const r = await api('/accounts?per_page=50'); if (!r.ok) stop(`클라우드플레어 계정을 읽지 못함(${r.status}). 다시 로그인이 필요함.`);
  const hit = []; for (const a of (await r.json()).result) if ((await api(`/accounts/${a.id}/workers/scripts/${NAME}/deployments`)).ok) hit.push(a.id);
  if (hit.length !== 1) stop(`다람노트가 있는 계정을 찾지 못함(${hit.length}곳). 로그인한 계정을 확인해야 함.`);
  account = `/accounts/${hit[0]}/workers/scripts/${NAME}`;
}
const version = async () => (await (await api(`${account}/deployments`)).json()).result.deployments[0].versions[0].version_id;
async function live() {
  const r = await api(`${account}/content/v2`); if (!r.ok) stop(`실서버 코드를 받지 못함(${r.status}).`);
  const raw = Buffer.from(await r.arrayBuffer()), mark = raw.subarray(0, raw.indexOf('\r\n')), parts = raw.toString('latin1').split(mark.toString('latin1')).length - 2;
  if (parts !== 1) stop(`실서버 코드가 파일 ${parts}개로 나뉘어 있음. 이 도구로 다루지 못함.`);
  const head = raw.indexOf('\r\n\r\n'), main = /name="([^"]+)"/.exec(raw.subarray(0, head).toString())?.[1];
  const code = raw.subarray(head + 4, raw.lastIndexOf(Buffer.concat([Buffer.from('\r\n'), mark]))).toString('utf8');
  if (main !== 'daramnote-worker.js' || !code.includes(START) || !code.includes(END)) stop('실서버 코드가 알던 모양이 아님.');
  return code;
}
async function put(code) {
  const f = new FormData(); f.append('metadata', new Blob([JSON.stringify({ main_module: 'daramnote-worker.js' })], { type: 'application/json' }));
  f.append('daramnote-worker.js', new Blob([code], { type: 'application/javascript+module' }), 'daramnote-worker.js');
  const r = await api(`${account}/content`, { method: 'PUT', body: f }); if (!r.ok) stop(`올리지 못함(${r.status}). 사이트는 그대로임.`);
}

// ── 문구 ──
function block(s, from) { // from 뒤의 { … } 를 짝이 맞는 곳까지 잡음
  const a = s.indexOf('{', from); let d = 0, q = '';
  for (let i = a; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"') q = c; else if (c === '{') d++; else if (c === '}' && !--d) return [a, i + 1]; }
  return stop('문구 항목이 끝나는 자리를 찾지 못함.');
}
function swap(s, key, text) {
  const n = s.split(key).length - 1; if (n !== 1) stop(`문구를 넣을 자리가 ${n}곳임: ${key.trim()}`);
  const [a, b] = block(s, s.indexOf(key)); return s.slice(0, a) + text + s.slice(b);
}
function copy() {
  const md = readFileSync(new URL('../다람노트-소개문구.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const b = [...md.matchAll(/```js\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1].slice(...block(m[1], m[1].search(/[:=]/)))));
  if (b.length !== 3 || !b[0].tag || !b[1].why || !b[2].path) stop('소개문구 파일의 붙여넣기용 항목 3개를 읽지 못함.'); return b;
}
const english = (s, en) => swap(s, '\n  conceptbook: { path:', JSON.stringify(en).replace(/^\{"path":/, '{ path: '));
function withCopy(s) {
  const [ko, more, en] = copy();
  return english(swap(swap(s, '\nKO_APPS.conceptbook = ', JSON.stringify(ko)), '\n  "conceptbook": ', JSON.stringify(more, null, 2).replaceAll('\n', '\n  ')), en);
}
const pagesOf = (s) => s.slice(s.indexOf(START) + START.length, s.indexOf(END));
function grammar(code) { writeFileSync(work('next.mjs'), code); try { execFileSync(process.execPath, ['--check', work('next.mjs')], { stdio: 'ignore' }); } catch { stop('문법 검사에 걸림. 아무것도 올리지 않음.'); } }

// ── 비교 ──
function diff(a, b) { // 줄 수와 이름만 보여 줌(코드 내용은 찍지 않음)
  writeFileSync(work('a.txt'), a); writeFileSync(work('b.txt'), b); let out = '';
  try { git('diff', '--no-index', '-U0', '--no-color', '--no-ext-diff', work('a.txt'), work('b.txt')); } catch (e) { if (e.status !== 1) throw e; out = e.stdout; }
  const l = out.split('\n').filter((x) => /^[+-](?![+-]{2} )/.test(x));
  const names = [...new Set(l.flatMap((x) => [/^.(?:async )?function (\w+)/.exec(x)?.[1], /^.KO_APPS\.(\w+)/.exec(x)?.[1]]).filter(Boolean))];
  return { plus: l.filter((x) => x[0] === '+').length, minus: l.filter((x) => x[0] === '-').length, names };
}
const show = (t, d) => say(`${t}: ${d.plus || d.minus ? `새 줄 ${d.plus}, 없어지는 줄 ${d.minus}${d.names.length ? ` (${d.names.join(', ')})` : ''}` : '같음'}`);
function repoFiles() {
  if (!existsSync(join(REPO, WORKER))) stop('daramnote-apps 폴더가 아님. 준비 단계를 먼저 함.');
  if (git('status', '--porcelain')) stop('이 폴더에 저장하지 않은 변경이 있음. 준비 단계에서 새로 받은 폴더를 써야 함.');
  git('fetch', '-q', 'origin', 'main'); if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) stop('그 사이 저장소 main 이 바뀜. 준비 단계부터 다시 함.');
  return [WORKER, PAGES].map((f) => readFileSync(join(REPO, f), 'utf8'));
}
function guard(worker, pages, now) { // 저장소에만 있는 새 내용을 잃지 않게 막음
  if (worker !== now && sha(worker) !== SEEN) stop('저장소의 다람노트 코드가 12월 25일에 비교한 것과 다름. 저장소에만 있는 새 내용일 수 있어 멈춤. 이 글을 Claude 에게 보내 주기 바람.');
  if (pages !== pagesOf(now)) stop('저장소의 영어 소개 원본이 실서버와 다름. 이 글을 Claude 에게 보내 주기 바람.');
}
const online = async (p) => { const r = await fetch(`${SITE}${p}?v=${Date.now()}`, { signal: AbortSignal.timeout(20000) }); return [r.status, await r.text()]; };
const KEEP = ['/', '/en', '/guides', '/apps/net-fold', '/en/apps/net-fold'], NEW = [['/apps/concept-study', '2학기 여섯 단원'], ['/en/apps/concept-study', '56 moving pictures']];
async function pagesOk() {
  const bad = [];
  for (const p of KEEP) { const [s] = await online(p); if (s !== 200) bad.push(`${p} (${s})`); }
  for (const [p, w] of NEW) { const [s, t] = await online(p); if (s !== 200 || !t.includes(w)) bad.push(`${p} (새 문구가 안 보임)`); }
  return bad;
}
function commit(msg, w, p) {
  writeFileSync(join(REPO, WORKER), w); writeFileSync(join(REPO, PAGES), p); git('add', WORKER, PAGES);
  if (!git('diff', '--cached', '--name-only')) { say('저장소는 이미 같음. 올릴 것이 없음.'); return; }
  git('commit', '-q', '-m', msg); git('push', '-q', 'origin', 'HEAD:main'); say('저장소 main 에 올림:', git('log', '-1', '--format=%h %s'));
}
async function ask(q, word) { const r = createInterface({ input: process.stdin, output: process.stdout }), a = await r.question(q); r.close(); if (a.trim() !== word) stop('취소함. 바뀐 것 없음.'); }

const jobs = {
  async check() {
    const [w, p] = repoFiles(), v = await version(), now = await live(), next = withCopy(now); guard(w, p, now); grammar(next);
    say('실서버 판:', v.slice(0, 8)); show('① 저장소를 실서버와 맞추면', diff(w, now)); show('② 문구를 넣으면', diff(now, next));
    writeFileSync(work('seen.txt'), sha(now)); say('\n비교 끝. 바뀐 것 없음. 다음은 repo 단계임.');
  },
  async repo() {
    const [w, p] = repoFiles(), now = await live(); guard(w, p, now); grammar(now);
    commit('[daram-hub] 워커 파일을 실서버 판과 맞춤', now, pagesOf(now)); say('\n맞추기 끝. 사이트는 그대로임. 다음은 deploy 단계임.');
  },
  async deploy() {
    const [w] = repoFiles(), v = await version(), now = await live();
    if (w !== now) stop('저장소와 실서버가 다름. repo 단계를 먼저 하거나, 그 사이 실서버가 바뀌었으면 준비 단계부터 다시 함.');
    const next = withCopy(now); grammar(next); if (next === now) { say('실서버에 이미 새 문구가 들어 있음. 할 일이 없음.'); return; }
    say('저장소와 실서버가 같은 것을 확인함. 되돌릴 판:', v.slice(0, 8)); show('바뀌는 것', diff(now, next));
    await ask('\n다람노트에 올리려면 "올림" 이라고 쓰고 Enter: ', '올림');
    if (await live() !== now) stop('확인하는 사이 실서버가 바뀜. 올리지 않음. 준비 단계부터 다시 함.');
    writeFileSync(work('before.js'), now); writeFileSync(work('after.js'), next);
    await put(next); say('올림. 화면을 확인하는 중(1분까지 걸림)…');
    let bad = ['아직 확인 못 함']; for (let i = 0; i < 8 && bad.length; i++) { await new Promise((r) => setTimeout(r, i ? 6000 : 3000)); try { bad = await live() === next ? await pagesOk() : ['실서버 코드가 올린 것과 다름']; } catch { bad = ['화면을 열지 못함']; } }
    if (bad.length) stop(`올렸지만 확인에 걸림: ${bad.join(', ')}\n저장소에는 올리지 않음. 되돌리려면 undo 단계를 함.`);
    say('확인함: 소개 페이지 한국어·영어에 새 문구가 보이고, 다른 화면도 정상임.');
    commit(MSG, next, pagesOf(next)); say('\n모두 끝남.');
  },
  async undo() {
    if (!existsSync(work('before.js'))) stop('이 폴더에서 올린 기록이 없음.');
    const before = readFileSync(work('before.js'), 'utf8'), now = await live();
    if (now === before) stop('실서버는 이미 올리기 전 코드임.');
    if (now !== readFileSync(work('after.js'), 'utf8')) stop('그 뒤에 다른 판이 올라감. 되돌리면 그 내용이 지워지므로 멈춤.');
    await ask('올리기 전으로 되돌리려면 "되돌림" 이라고 쓰고 Enter: ', '되돌림'); await put(before);
    if (await live() !== before) stop('되돌린 코드가 실서버와 다름. 이 글을 Claude 에게 보내 주기 바람.'); say('실서버를 되돌림.');
    if (git('log', '-1', '--format=%s') === MSG) { repoFiles(); commit('[daram-hub] 개념북 소개 문구 되돌림', before, pagesOf(before)); }
  },
};
try {
  const job = jobs[process.argv[2]]; if (!job) stop('check, repo, deploy, undo 가운데 하나를 써야 함.');
  if (!existsSync(join(REPO, '.git'))) stop('daramnote-apps 폴더가 아님. 준비 단계를 먼저 함.');
  mkdirSync(WORK, { recursive: true }); login(); await findAccount(); await job();
} catch (e) {
  say('\n멈춤:', e instanceof Stop ? e.message : `예상하지 못한 문제(${String(e.stderr || e.message).split('\n')[0].slice(0, 200)})`); process.exitCode = 1;
}
