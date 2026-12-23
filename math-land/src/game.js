// 게임 규칙 — 통신과 저장을 모르는 순수한 규칙임. 시각(now)은 밖에서 넣어 줌
import { RULES, LAYOUT, W, H, around, dist } from './rules.js';
import { makeProblem, publicProblem, grade, isTopic, topicName } from './bank/index.js';
import { shuffle, pick } from './bank/util.js';

const S = 1000, FREE = -1;
const err = error => ({ error });
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
export const cleanName = raw => Array.from(String(raw ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').trim()).slice(0, RULES.nameMax).join('').trim();

const tallyOf = n => Array.from({ length: n }, () => ({ right: 0, wrong: 0, explain: 0, steal: 0 })); // 모둠별 특별상 기록

export class Game {
  static create(cfg = {}) {
    const topics = [...new Set(Array.isArray(cfg.topics) ? cfg.topics : [])].filter(isTopic);
    if (!topics.length) return err('복습할 주제를 하나 이상 골라 주세요');
    const teams = Number(cfg.teams ?? RULES.teams), minutes = Number(cfg.minutes ?? RULES.minutes);
    if (!LAYOUT[teams]) return err('모둠 수를 다시 골라 주세요');
    if (!RULES.minuteChoices.includes(minutes)) return err('시간을 다시 골라 주세요');
    const g = new Game();
    const L = LAYOUT[teams];
    Object.assign(g, {
      topics, teams, assign: cfg.assign === 'auto' ? 'auto' : 'pick',
      phase: 'lobby', limit: minutes * 60 * S, played: 0, since: 0,
      comeback: cfg.comeback === true, scenery: cfg.scenery !== false, tally: tallyOf(teams),
      owner: Array(W * H).fill(FREE), safe: {}, // safe[칸] = 보호가 끝나는 게임 시각
      players: [], late: [], waits: [], stats: {}, log: [], seq: 0,
    });
    L.base.forEach((c, t) => { g.owner[c] = t; });
    return g;
  }
  static from(json) { const g = Object.assign(new Game(), typeof json === 'string' ? JSON.parse(json) : json); g.tally ||= tallyOf(g.teams); return g; }
  toJSON() { return { ...this }; }

  /* ── 시계: 멈춘 동안에는 흐르지 않음 ── */
  clock(now) { return Math.min(this.limit, this.played + (this.phase === 'play' ? Math.max(0, now - this.since) : 0)); }
  start(now) {
    if (this.phase !== 'lobby') return err('이미 시작했어요');
    if (!this.players.length) return err('학생이 한 명도 없어요');
    this.phase = 'play'; this.since = now; return {};
  }
  pause(now) { this.tick(now); if (this.phase !== 'play') return err('지금은 멈출 수 없어요'); this.played = this.clock(now); this.phase = 'pause'; return {}; }
  resume(now) { if (this.phase !== 'pause') return err('멈춘 상태가 아니에요'); this.phase = 'play'; this.since = now; return {}; }
  extend(now) { this.tick(now); if (!['play', 'pause'].includes(this.phase)) return err('게임 중에만 늘릴 수 있어요'); this.limit += RULES.extendMinutes * 60 * S; return {}; }
  end(now) {
    this.tick(now);
    if (!['play', 'pause'].includes(this.phase)) return err('진행 중인 게임이 없어요');
    this.finish(this.clock(now)); return {};
  }
  finish(at) {
    this.played = at; this.phase = 'end'; this.late = []; this.waits = [];
    for (const p of this.players) { p.aim = null; p.held = {}; p.rest = 0; }
  }
  /* 시간이 지나서 저절로 일어나는 일들. 여러 번 불러도 됨 */
  tick(now) {
    if (this.phase !== 'play') return;
    const c = this.clock(now);
    for (;;) {
      // 보호가 끝나 차지할 차례가 된 칸을 순서대로 처리
      const i = this.late.reduce((m, l, k) => (this.lateAt(l) <= c && l.at <= this.limit && (m < 0 || this.lateAt(l) < this.lateAt(this.late[m])) ? k : m), -1);
      if (i < 0) break;
      const [l] = this.late.splice(i, 1), at = Math.max(l.at, this.lateAt(l));
      if (at >= this.limit) continue;
      if (this.owner[l.cell] === l.team) this.award(l.team, l.cell, at, 'late'); // 이미 우리 땅이면 다른 칸으로
      else this.take(l.cell, l.team, at, 'late');
    }
    if (c < this.limit) for (const p of this.players) if (p.bot) this.playBot(p, c);
    for (const p of this.players) if (!p.on && p.aim && c - p.offAt >= RULES.awaySec * S) p.aim = null;
    if (c >= this.limit) this.finish(this.limit);
  }
  /* 연습 로봇: 정한 시간마다 한 문제를 푼 셈 치고 땅만 얻음 (주제별 정답 기록에는 넣지 않음) */
  playBot(p, c) {
    const [a, b] = RULES.botSec, next = () => c + (a + Math.random() * (b - a)) * S;
    if (p.nextAt === undefined) { p.nextAt = next(); return; }
    if (p.nextAt > c) return;
    p.nextAt = next();
    const list = this.open(p.team, null, c).filter(k => !this.isStar(k));
    if (list.length && Math.random() < RULES.botRight) this.take(pick(list), p.team, c, 'take');
  }
  addBot(now) {
    this.tick(now);
    if (this.phase === 'end') return err('이미 끝난 게임이에요');
    if (this.players.length >= RULES.maxPlayers) return err(`이 방은 ${RULES.maxPlayers}명까지 들어올 수 있어요`);
    this.players.push({ pid: uid().slice(0, 8), token: uid(), name: this.uniqueName('로봇'), team: this.smallest(), bot: true, on: true, offAt: 0, aim: null, held: {}, bag: [], rest: 0, right: 0, wrong: 0, did: false });
    return {};
  }
  lateAt(l) { return Math.max(l.at, this.safe[l.cell] || 0); }
  /* 다음에 tick 을 불러야 하는 때까지 남은 밀리초 */
  nextWake(now) {
    if (this.phase !== 'play') return null;
    const c = this.clock(now);
    const t = [this.limit, ...this.late.map(l => this.lateAt(l)), ...this.players.filter(p => p.bot && p.nextAt !== undefined).map(p => p.nextAt), ...this.players.filter(p => !p.on && p.aim).map(p => p.offAt + RULES.awaySec * S)];
    return Math.max(0, Math.min(...t) - c);
  }

  /* ── 학생 ── */
  size(team, onlyOn) { return this.players.filter(p => p.team === team && (!onlyOn || p.on)).length; }
  humans(team) { return this.players.filter(p => p.team === team && p.on && !p.bot).length; }
  smallest() {
    const n = Array.from({ length: this.teams }, (_, t) => this.size(t)), m = Math.min(...n);
    return pick(n.flatMap((v, t) => (v === m ? [t] : [])));
  }
  uniqueName(name, me) {
    const used = new Set(this.players.filter(p => p !== me).map(p => p.name));
    if (!used.has(name)) return name;
    for (let i = 2; ; i++) if (!used.has(name + i)) return name + i;
  }
  join(rawName, team, now) {
    this.tick(now);
    const name = cleanName(rawName);
    if (!name) return err('별명이나 번호를 적어 주세요');
    if (this.phase === 'end') return err('이미 끝난 게임이에요');
    // 기기가 꺼진 학생이 다른 기기에서 같은 별명으로 들어오면 하던 자리로 돌려보냄 (접속 중인 별명은 이어받지 못함)
    const old = this.players.find(p => p.name === name && p.seen && !p.on && !p.bot);
    if (old && (this.phase !== 'lobby' || this.assign === 'auto' || old.team === team)) return { pid: old.pid, token: old.token, name, team: old.team, back: true };
    if (this.players.length >= RULES.maxPlayers) return err(`이 방은 ${RULES.maxPlayers}명까지 들어올 수 있어요`);
    const cap = Math.ceil(RULES.maxPlayers / this.teams);
    if (this.assign === 'pick' && this.phase === 'lobby') {
      if (!Number.isInteger(team) || team < 0 || team >= this.teams) return err('모둠을 골라 주세요');
      if (this.size(team) >= cap) return err('그 모둠은 자리가 없어요. 다른 모둠을 골라 주세요');
    } else team = this.smallest();
    const p = { pid: uid().slice(0, 8), token: uid(), name: this.uniqueName(name), team, on: false, offAt: this.clock(now), aim: null, held: {}, bag: [], rest: 0, right: 0, wrong: 0, did: false };
    this.players.push(p);
    return { pid: p.pid, token: p.token, name: p.name, team };
  }
  byToken(token) { return this.players.find(p => p.token === token); }
  byPid(pid) { return this.players.find(p => p.pid === pid); }
  connect(pid, on, now) {
    this.tick(now);
    const p = this.byPid(pid); if (!p || p.on === on) return;
    p.on = on; if (on) p.seen = true; if (!on) p.offAt = this.clock(now);
  }

  /* ── 땅 ── */
  isBase(c) { return LAYOUT[this.teams].base.includes(c); }
  isStar(c) { return LAYOUT[this.teams].star.includes(c); }
  fixed(c) { return this.isBase(c) || (this.isStar(c) && this.owner[c] !== FREE); } // 빼앗을 수 없는 칸
  touches(c, team) { return around(c).some(n => this.owner[n] === team); }
  mateOn(c, team, me) {
    return this.players.some(p => p !== me && p.team === team && p.aim?.cell === c) || this.waits.some(w => w.team === team && w.cell === c) || this.late.some(l => l.team === team && l.cell === c);
  }
  /* 이 모둠이 지금 노릴 수 있는 칸 (보호 중인 칸도 넣고, 보호는 화면에서 따로 보여 줌) */
  options(team, me) {
    const r = [];
    for (let c = 0; c < W * H; c++) if (this.owner[c] !== team && !this.fixed(c) && this.touches(c, team) && !this.mateOn(c, team, me)) r.push(c);
    return r;
  }
  open(team, me, at) { return this.options(team, me).filter(c => (this.safe[c] || 0) <= at); }
  score(t) { let n = 0; this.owner.forEach((o, c) => { if (o === t) n += this.isStar(c) ? RULES.starValue : 1; }); return n; }

  note(kind, team, cell, from) { this.log.push({ id: ++this.seq, kind, team, cell, from }); if (this.log.length > 8) this.log.shift(); }
  take(cell, team, at, kind) {
    const from = this.owner[cell];
    this.owner[cell] = team; if (from !== FREE && from !== team) this.tally[team].steal++;
    if (this.isStar(cell)) delete this.safe[cell]; else this.safe[cell] = at + RULES.protectSec * S;
    this.note(this.isStar(cell) ? 'star' : kind, team, cell, from);
    if (this.isStar(cell)) { // 같은 ⭐ 를 기다리던 다른 모둠의 정답도 헛되지 않게 함
      const lost = this.waits.filter(w => w.cell === cell);
      this.waits = this.waits.filter(w => w.cell !== cell);
      for (const w of lost) if (w.team !== team) this.award(w.team, cell, at, 'swap');
    }
    return { cell, now: true };
  }
  freeNear(team, near) { // 맞닿은 빈 칸 하나 (모둠원이 노리는 칸은 되도록 피함)
    const free = this.owner.flatMap((o, c) => (o === FREE && !this.isStar(c) && this.touches(c, team) ? [c] : []));
    const calm = free.filter(c => !this.mateOn(c, team)), list = calm.length ? calm : free;
    if (!list.length) return null;
    if (near == null) return pick(list);
    const m = Math.min(...list.map(c => dist(c, near)));
    return pick(list.filter(c => dist(c, near) === m));
  }
  /* 정답이 헛되지 않게 땅을 줌: 맞닿은 빈 칸 → 노리던 칸 → 맞닿은 상대 칸. 보호 중이면 끝날 때 차지함 */
  award(team, want, at, kind) {
    const free = this.freeNear(team, want);
    if (free !== null) return this.take(free, team, at, kind);
    let c = want;
    if (c == null || this.owner[c] === team || this.fixed(c) || this.isStar(c)) {
      const all = this.owner.flatMap((o, k) => (o !== team && o !== FREE && !this.fixed(k) && this.touches(k, team) ? [k] : []));
      const calm = all.filter(k => !this.mateOn(k, team)), foe = calm.length ? calm : all;
      if (!foe.length) return null; // 상대 본부와 ⭐ 만 남아 더 얻을 땅이 없음
      const m = Math.min(...foe.map(k => Math.max(at, this.safe[k] || 0)));
      c = pick(foe.filter(k => Math.max(at, this.safe[k] || 0) === m));
    }
    if ((this.safe[c] || 0) <= at) return this.take(c, team, at, kind);
    this.late.push({ team, cell: c, at });
    return { cell: c, now: false };
  }

  /* ── 문제 ── */
  problem(p, kind) { // 같은 종류의 문제는 풀 때까지 그대로임 (취소해도 안 바뀜)
    if (!p.held[kind]) {
      if (!p.bag.length) p.bag = shuffle(this.topics);
      p.held[kind] = this.fresh(p.bag.pop(), kind);
    }
    return p.held[kind];
  }
  fresh(topic, kind) { const { truth, final, ...q } = makeProblem(topic, kind); return q; }
  kindOf(cell) { return this.isStar(cell) ? 'bug' : this.owner[cell] === FREE ? 'basic' : 'hard'; }
  ready(pid, now) {
    this.tick(now);
    const p = this.byPid(pid);
    if (!p) return { e: err('다시 들어와 주세요') };
    if (this.phase === 'pause') return { e: err('잠깐 멈췄어요') };
    if (this.phase !== 'play') return { e: err(this.phase === 'end' ? '게임이 끝났어요' : '아직 시작하지 않았어요') };
    return { p, at: this.clock(now) };
  }
  /* cell 이 null 이면 '힘 모으기': 노릴 칸이 하나도 없을 때만 됨 */
  target(pid, cell, now) {
    const { p, at, e } = this.ready(pid, now); if (e) return e;
    if (p.rest > at) return err('조금 쉬었다가 다시 골라요');
    if (p.aim) return err('지금 고른 칸부터 풀어요');
    if (cell === null) {
      if (this.open(p.team, p, at).length) return err('노릴 수 있는 칸이 있어요. 칸을 골라 주세요');
      const kind = this.freeNear(p.team) !== null ? 'basic' : 'hard';
      p.aim = { cell: null, kind, from: null };
    } else {
      if (!Number.isInteger(cell) || cell < 0 || cell >= W * H) return err('없는 칸이에요');
      if (this.owner[cell] === p.team) return err('이미 우리 땅이에요');
      if (this.isBase(cell)) return err('본부는 빼앗을 수 없어요');
      if (this.fixed(cell)) return err('주인이 정해진 ⭐ 칸이에요');
      if (!this.touches(cell, p.team)) return err('우리 땅과 맞닿은 칸만 노릴 수 있어요');
      if (this.mateOn(cell, p.team, p)) return err('모둠 친구가 노리는 칸이에요');
      if ((this.safe[cell] || 0) > at) return err('아직 보호 중인 칸이에요');
      p.aim = { cell, kind: this.kindOf(cell), from: this.owner[cell] };
    }
    this.problem(p, p.aim.kind);
    return {};
  }
  cancel(pid, now) { const { p, e } = this.ready(pid, now); if (e) return e; p.aim = null; return {}; }
  answer(pid, resp, now) {
    const { p, at, e } = this.ready(pid, now); if (e) return e;
    if (!p.aim) return err('먼저 칸을 골라 주세요');
    const { cell, kind, from } = p.aim, q = this.problem(p, kind), r = grade(q, resp);
    if (r === 'invalid') return err({ num: '답을 숫자로 적어 주세요', frac: '분자와 분모를 숫자로 적어 주세요', choice: '보기를 하나 골라 주세요', bug: '틀린 줄과 까닭을 모두 골라 주세요' }[q.input.type]);
    const st = this.stats[q.topic] ||= { right: 0, wrong: 0, sample: null };
    const out = { result: r, answer: q.answer, solution: q.solution, problem: publicProblem(q) };
    p.aim = null;
    if (r === 'wrong') {
      st.wrong++; p.wrong++; this.tally[p.team].wrong++; st.sample = q;
      p.rest = at + RULES.restSec * S;
      p.held[kind] = this.fresh(q.topic, kind); // 같은 주제, 다른 숫자
      return { ...out, restMs: RULES.restSec * S };
    }
    const last = this.isLast(p.team, at);
    st.right++; p.right++; this.tally[p.team].right++; p.did = true; delete p.held[kind];
    if (cell === null) out.got = this.award(p.team, null, at, 'charge');
    else if (this.owner[cell] !== from || (this.safe[cell] || 0) > at) out.got = { ...this.award(p.team, cell, at, 'swap'), swap: true };
    else if (kind === 'bug' && this.humans(p.team) > 1) {
      this.waits.push({ team: p.team, cell, pid, name: p.name, problem: publicProblem(q), solution: q.solution });
      this.note('explain', p.team, cell, FREE);
      out.wait = true;
    } else out.got = this.take(cell, p.team, at, 'take');
    this.bonus(p.team, at, out);
    const more = last && this.award(p.team, null, at, 'comeback'); if (more) out.comeback = more;
    return out;
  }
  /* 역전 시간에 칸이 가장 적은 모둠인지 (모두 같으면 아님) */
  isLast(team, at) {
    if (!this.comeback || this.limit - at > RULES.comebackSec * S) return false;
    const n = Array.from({ length: this.teams }, (_, t) => t).filter(t => this.size(t)).map(t => this.score(t));
    return this.score(team) === Math.min(...n) && Math.min(...n) < Math.max(...n);
  }
  /* 접속 중인 모둠원이 모두 1문제씩 맞히면 덤. 혼자인 모둠은 정답마다 두 칸이 되므로 빼놓음 */
  bonus(team, at, out) {
    const on = this.players.filter(p => p.team === team && p.on && !p.bot);
    if (on.length < 2 || !on.every(p => p.did)) return;
    for (const p of this.players) if (p.team === team) p.did = false;
    const free = this.freeNear(team);
    if (free !== null) { this.take(free, team, at, 'bonus'); out.bonus = free; }
  }
  /* "설명 들었어요". 푼 학생 말고 다른 모둠원이 눌러야 함. 접속한 모둠원이 혼자면 스스로 누를 수 있음 */
  heard(pid, cell, now) {
    const { p, at, e } = this.ready(pid, now); if (e) return e;
    const w = this.waits.find(v => v.team === p.team && v.cell === cell);
    if (!w) return err('이미 끝난 설명이에요');
    if (w.pid === pid && this.humans(p.team) > 1) return err('다른 모둠원이 눌러야 해요');
    this.waits = this.waits.filter(v => v !== w); if (w.pid !== pid) this.tally[p.team].explain++;
    this.take(cell, p.team, at, 'take');
    return {};
  }

  /* ── 교사 ── */
  rename(pid, raw) {
    const p = this.byPid(pid), name = cleanName(raw);
    if (!p) return err('없는 학생이에요');
    if (!name) return err('별명을 적어 주세요');
    p.name = this.uniqueName(name, p);
    for (const w of this.waits) if (w.pid === pid) w.name = p.name;
    return {};
  }
  move(pid, team) {
    const p = this.byPid(pid);
    if (!p || !Number.isInteger(team) || team < 0 || team >= this.teams) return err('옮길 수 없어요');
    if (p.team !== team) { p.team = team; p.aim = null; p.did = false; }
    return {};
  }
  kick(pid) { if (!this.byPid(pid)) return err('없는 학생이에요'); this.players = this.players.filter(p => p.pid !== pid); return {}; }

  decorate(on) { if (typeof on !== 'boolean') return err('켜기와 끄기 중에 골라 주세요'); this.scenery = on; return {}; } // 배·구름 꾸밈

  /* ── 화면에 보낼 것 ── */
  publicView(now) {
    this.tick(now);
    const at = this.clock(now), safe = {};
    for (const [c, t] of Object.entries(this.safe)) if (t > at) safe[c] = t - at;
    const L = LAYOUT[this.teams], stars = Array(this.teams).fill(0);
    L.star.forEach(c => { if (this.owner[c] !== FREE) stars[this.owner[c]]++; });
    return {
      phase: this.phase, msLeft: this.limit - at, limit: this.limit, comebackMs: this.comeback ? RULES.comebackSec * S : 0, W, H, starValue: RULES.starValue, assign: this.assign, scenery: this.scenery !== false, // 고치기 전에 열린 방은 켜진 것으로 봄
      base: L.base, star: L.star, owner: this.owner, safe,
      aims: this.players.filter(p => p.aim && p.aim.cell !== null).map(p => [p.team, p.aim.cell]),
      waits: this.waits.map(w => [w.team, w.cell]), late: this.late.map(l => [l.team, l.cell]),
      teams: Array.from({ length: this.teams }, (_, t) => ({ score: this.score(t), stars: stars[t], size: this.size(t), on: this.size(t, true) })),
      log: this.log,
      ...(this.phase === 'end' ? { ranks: this.ranks(), awards: this.awards() } : {}),
    };
  }
  studentView(pid, now) {
    const pub = this.publicView(now), p = this.byPid(pid); if (!p) return null;
    const at = this.clock(now), playing = this.phase === 'play' || this.phase === 'pause';
    const mates = this.players.filter(q => q.team === p.team && !q.bot);
    return {
      ...pub, me: {
        pid, name: p.name, team: p.team, right: p.right, wrong: p.wrong, restMs: Math.max(0, p.rest - at),
        aim: p.aim && { cell: p.aim.cell, kind: p.aim.kind }, problem: p.aim ? publicProblem(this.problem(p, p.aim.kind)) : null,
        can: playing && !p.aim ? this.options(p.team, p) : [],
      },
      mates: mates.map(q => ({ name: q.name, on: q.on, did: q.did, me: q === p })),
      explain: this.waits.filter(w => w.team === p.team).map(w => ({ cell: w.cell, name: w.name, mine: w.pid === pid, alone: this.humans(p.team) < 2, problem: w.problem, ...(w.pid === pid ? { solution: w.solution } : {}) })),
    };
  }
  boardView(now) { const v = this.publicView(now); return this.phase === 'end' ? { ...v, review: this.review() } : v; }
  teacherView(now) {
    return {
      ...this.boardView(now), topics: this.topics.map(id => ({ id, name: topicName(id), right: this.stats[id]?.right || 0, wrong: this.stats[id]?.wrong || 0 })),
      players: this.players.map(p => ({ pid: p.pid, name: p.name, team: p.team, on: p.on, bot: !!p.bot, right: p.right, wrong: p.wrong })),
    };
  }
  /* 순위. 같은 칸 수는 공동 순위이고, 학생이 없던 모둠은 뺌 */
  ranks() {
    const list = Array.from({ length: this.teams }, (_, t) => ({ team: t, score: this.score(t) })).filter(r => this.size(r.team) > 0);
    return list.map(r => ({ ...r, rank: 1 + list.filter(o => o.score > r.score).length })).sort((a, b) => a.rank - b.rank || a.team - b.team);
  }
  /* 특별상 3종. 값이 같으면 함께 받고, 해당하는 모둠이 없으면 그 상은 뺌 */
  awards() {
    const best = (name, why, f) => {
      const v = this.tally.map((t, i) => (this.players.some(p => p.team === i && !p.bot) ? f(t) : 0)), m = Math.max(...v);
      return m > 0 ? [{ name, why, teams: v.flatMap((x, i) => (x === m ? [i] : [])) }] : [];
    };
    return [
      ...best('꼼꼼상', '정답률이 가장 높은 모둠', t => (t.right ? t.right / (t.right + t.wrong) : 0)),
      ...best('설명 나눔상', '친구에게 풀이를 가장 많이 설명한 모둠', t => t.explain),
      ...best('도전상', '상대 땅을 가장 많이 얻은 모둠', t => t.steal),
    ];
  }
  /* 많이 틀린 주제. 틀린 횟수가 같으면 틀린 비율이 높은 쪽이 먼저임 */
  review() {
    return Object.entries(this.stats).filter(([, s]) => s.wrong > 0)
      .sort(([, a], [, b]) => b.wrong - a.wrong || b.wrong / (b.wrong + b.right) - a.wrong / (a.wrong + a.right))
      .slice(0, RULES.reviewTopics)
      .map(([id, s]) => ({ topic: topicName(id), right: s.right, wrong: s.wrong, problem: publicProblem(s.sample), answer: s.sample.answer, solution: s.sample.solution }));
  }
}
