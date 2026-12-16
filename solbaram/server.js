/*
 * 다람의 나라 — 화면 + 함께하기 서버 (Cloudflare Worker + Durable Object)
 * ─────────────────────────────────────────────────────────────
 * 이 파일은 틀임. build-cloudflare.mjs 가 아래 APP_HTML 자리에 게임 화면을 넣어
 * cloudflare/solbaram-cloudflare.zip 안의 solbaram-worker.js 를 만듦.
 *
 *  - 주소 /           : 게임 화면
 *  - 주소 /ws?room=코드 : 함께하기 방 (방 코드 하나 = Durable Object 하나)
 *  - 주소 /chs?room=코드 : 채널(1~9)별 인원과 별명 (채널 옮기기·친구 찾기용)
 *  - 채널(코드_2 … 코드_9)은 선생님 설정을 본 방(1채널)에서 받아 씀. 설정은 본 방에만 저장함.
 *
 * 저장하는 것: 방 설정(채팅 방식, 선생님 비밀번호, 내보낸 별명)뿐임.
 * 학생 기록(레벨·장비·퀴즈)은 서버에 저장하지 않고 각 기기 브라우저에만 남음.
 * 비용: 쉬는 동안 잠드는(하이버네이션) 방식이라 유료 플랜 기본 포함량 안에서 동작하도록 설계함.
 */
const APP_HTML = /*__APP_HTML__*/'';

const MAPS = new Set(['town', 'field', 'forest', 'valley', 'beach', 'cave', 'market', 'shrine', 'dgn']);
const CLS = new Set(['sword', 'bow', 'shaman']);
const MODES = new Set(['quick', 'free', 'off']);
const MAXP = 60;        // 방 하나 최대 인원
const MAXPARTY = 4;     // 파티 최대 인원
const INVITE_MS = 30000; // 파티 초대 유효 시간
const MAXLEN = 600;     // 메시지 한 개 최대 글자
const QN = 8, EN = 6;   // 빠른 말 개수, 감정 표현 개수 (화면 쪽 QUICK, EMO 와 같아야 함)
const TICK = 100;       // 이동 정보를 모아 보내는 간격(ms). 50명이 한 지역에 있어도 보내는 횟수가 크게 줄어듦
// 반 보스 설정: 제한 시간(초), 참가자 한 명당 체력(레벨에 비례), 난이도 배율, 한 번에 받는 최대 피해
const RAID = { secs: 600, hpBase: 10, hpPerLv: 3, hpMul: 400, level: { easy: 0.6, normal: 1, hard: 1.6 }, maxHit: 5000 };
const CHMAX = 9;          // 방 하나의 채널 수
const CFG_TTL = 60000;   // 채널이 본 방 설정을 다시 확인하는 간격(ms). 선생님이 바꾸면 바로 알려 주므로 보통은 쓰이지 않음
// 밤 시간 채팅 제한 기본값 (꺼짐). 선생님이 설정 화면에서 켜고 시간을 고름. 시각은 한국 시간 기준
const NIGHT_DEF = { on: 0, from: 21, to: 8, mode: 'quick' };
const RANK = { free: 0, quick: 1, off: 2 };
const QMAX = 10000;      // 방 하나에 남기는 퀴즈 기록 최대 개수 (넘으면 오래된 것부터 지움)

// 거친 말 (띄어쓰기·숫자·기호를 지운 뒤 포함 여부로 검사). 완전하지 않으므로 기본값은 '빠른 말만'.
const BAD = ['시발', '씨발', '씨바', '시바', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '븅신', '빙신', '개새', '새끼', '쌔끼', '존나', '졸라', 'ㅈㄴ',
  '미친', '미쳤', '닥쳐', '꺼져', '지랄', 'ㅈㄹ', '엿먹', '느금', '니애미', '느그', '애미', '애비', '좆', '섹스', '찐따', '병맛', '패드립',
  'fuck', 'shit', 'bitch', 'sex'];
const norm = (s) => s.toLowerCase().replace(/[\s.,!?~^_\-*'"`·…ㆍ0-9()[\]{}<>/\\|+=:;]/g, '');
function badText(s) {
  if (BAD.some((w) => norm(s).includes(w))) return '고운 말을 써 주세요.';
  if (/\d[\d\s-]{6,}\d/.test(s)) return '전화번호 같은 긴 숫자는 보낼 수 없어요.';
  if (/https?:|www\.|\.com|\.net|\.kr|@/i.test(s)) return '주소나 이메일은 보낼 수 없어요.';
  return '';
}
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const cleanNick = (s) => String(s || '').replace(/[^\p{L}\p{N} _]/gu, '').trim().slice(0, 8) || '나그네';
const cleanLook = (l) => ({ s: int(l?.s, 0, 3) ? l.s : 0, c: int(l?.c, 0, 7) ? l.c : 0, h: int(l?.h, 0, 3) ? l.h : 0 });
const cleanTxt = (s, n) => String(s ?? '').replace(/[^\p{L}\p{N} _\-/]/gu, '').slice(0, n);
const baseOf = (room) => room.replace(/_[2-9]$/, '');
const kstHour = (now) => (new Date(now).getUTCHours() + 9) % 24;
function nightNow(cfg, now) {
  const n = cfg.night; if (!n || !n.on || n.from === n.to) return false;
  const h = kstHour(now);
  return n.from < n.to ? h >= n.from && h < n.to : h >= n.from || h < n.to;
}
// 실제로 적용되는 채팅 방식: 밤 시간이면 선생님 설정과 밤 설정 중 더 엄격한 쪽
const effMode = (cfg, now) => (nightNow(cfg, now) && RANK[cfg.night.mode] > RANK[cfg.mode] ? cfg.night.mode : cfg.mode);
const newCfg = () => ({ mode: 'quick', pin: '', ban: [], night: { ...NIGHT_DEF } });
const cleanHp = (v) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, Math.round(v * 20) / 20)) : 1);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      // 방 코드 뒤 _2, _3 … 은 같은 방의 채널 (한 채널이 가득 차면 화면이 다음 채널로 들어감)
      const room = (url.searchParams.get('room') || '').trim().toLowerCase();
      if (!/^[0-9a-z가-힣_-]{1,12}(_[2-9])?$/.test(room)) return new Response('bad room', { status: 400 });
      return env.ROOM.get(env.ROOM.idFromName(room)).fetch(request);
    }
    if (url.pathname === '/chs') {
      const base = (url.searchParams.get('room') || '').trim().toLowerCase();
      const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
      if (!/^[0-9a-z가-힣_-]{1,12}$/.test(base) || baseOf(base) !== base) return new Response('bad room', { status: 400, headers: cors });
      const chs = await Promise.all(Array.from({ length: CHMAX }, (_, i) => {
        const r = i ? `${base}_${i + 1}` : base;
        return env.ROOM.get(env.ROOM.idFromName(r)).fetch(`https://room/count?room=${encodeURIComponent(r)}`)
          .then((x) => x.json()).catch(() => ({ n: 0, nicks: [] }));
      }));
      return Response.json({ chs }, { headers: cors });
    }
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
    return new Response(APP_HTML, {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
    });
  },
};

export class World {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.cfg = null;
    this.dead = new Set();
    this.fails = [];
    this.dirty = new Map();   // 이동한 사람: id → [id,x,y,d,map]
    this.tickT = null;
    this.raid = undefined;    // 반 보스 상태 (저장소에서 한 번 읽음)
    this.raidDirty = false;
    this.raidSaved = 0;
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS qres(t INTEGER, nick TEXT, topic TEXT, lv INTEGER, c INTEGER, n INTEGER, r INTEGER, practice INTEGER, code TEXT)`);
    // 연결 유지용 ping 은 방을 깨우지 않고 바로 답함 (비용 절약)
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}')); } catch (e) {}
  }
  // ── 채널 ──
  isCh() { return !!this.room && baseOf(this.room) !== this.room; }
  stub(room) { return this.env.ROOM.get(this.env.ROOM.idFromName(room)); }
  async callBase(path, body) {
    const base = baseOf(this.room);
    const r = await this.stub(base).fetch(`https://room${path}?room=${encodeURIComponent(base)}`, body ? { method: 'POST', body: JSON.stringify(body) } : undefined);
    return r.json();
  }
  // 본 방이 설정을 바꾸면 2~9채널에 바로 알림
  async pushAll(path, body) {
    if (!this.room || this.isCh()) return;
    await Promise.all(Array.from({ length: CHMAX - 1 }, (_, i) => {
      const r = `${this.room}_${i + 2}`;
      return this.stub(r).fetch(`https://room${path}?room=${encodeURIComponent(r)}`, { method: 'POST', body: JSON.stringify(body) }).catch(() => {});
    }));
  }
  async conf() {
    if (this.isCh()) {
      if (!this.cfg || Date.now() - this.cfgT > CFG_TTL) {
        try { this.cfg = await this.callBase('/cfg'); this.cfgT = Date.now(); } catch (e) { if (!this.cfg) this.cfg = newCfg(); }
      }
    } else if (!this.cfg) this.cfg = (await this.ctx.storage.get('cfg')) || newCfg();
    if (!this.cfg.night) this.cfg.night = { ...NIGHT_DEF };
    return this.cfg;
  }
  // 적용 중인 채팅 방식이 바뀌었으면(밤 시간 시작·끝, 선생님 변경) 모두에게 알림
  checkMode() {
    if (!this.cfg) return;
    const now = Date.now(), e = effMode(this.cfg, now), n = nightNow(this.cfg, now);
    if (e !== this.lastEff || n !== this.lastNight) { this.lastEff = e; this.lastNight = n; this.bc({ t: 'mode', mode: e, night: n ? 1 : 0 }, () => true); }
  }
  // 내보낸 별명이 이 채널에 있으면 내보냄
  kickBanned() {
    for (const x of this.all()) if (this.cfg.ban.includes(x.a.base)) { this.gone(x.w); try { x.w.close(4001, 'kicked'); } catch (e) {} }
  }
  applyCfg(cfg) { this.cfg = cfg; this.cfgT = Date.now(); this.checkMode(); this.kickBanned(); }
  async loadRaid() {
    if (this.raid === undefined) this.raid = (await this.ctx.storage.get('raid')) || null;
    return this.raid;
  }
  raidPub() {
    const r = this.raid; if (!r) return null;
    return { hp: r.hp, max: r.max, end: r.end, lvl: r.lvl };
  }
  // 이동·보스 체력을 TICK 마다 한꺼번에 보냄
  schedule() { if (!this.tickT) this.tickT = setTimeout(() => this.flush(), TICK); }
  flush() {
    this.tickT = null;
    const byMap = new Map();
    for (const v of this.dirty.values()) { const l = byMap.get(v[4]) || []; l.push(v.slice(0, 4)); byMap.set(v[4], l); }
    this.dirty.clear();
    const msgs = new Map([...byMap].map(([k, l]) => [k, JSON.stringify({ t: 'mvs', l })]));
    const rmsg = this.raidDirty && this.raid ? JSON.stringify({ t: 'raid', hp: this.raid.hp, max: this.raid.max }) : null;
    this.raidDirty = false;
    for (const x of this.all()) {
      const m = msgs.get(x.a.map); if (m) this.tx(x.w, m);
      if (rmsg) this.tx(x.w, rmsg);
    }
    if (rmsg && Date.now() - this.raidSaved > 3000) { this.raidSaved = Date.now(); this.ctx.storage.put('raid', this.raid); }
  }
  async endRaid(win) {
    const r = this.raid; if (!r) return;
    this.raid = null; this.raidDirty = false;
    await this.ctx.storage.delete('raid');
    try { await this.ctx.storage.deleteAlarm(); } catch (e) {}
    const list = Object.entries(r.dmg).sort((a, b) => b[1] - a[1]);
    const top = list.slice(0, 10);
    for (const x of this.all()) {
      const my = r.dmg[x.a.nick] || 0;
      const rank = my ? list.findIndex((e) => e[0] === x.a.nick) + 1 : 0;
      this.tx(x.w, { t: 'raidend', win, top, n: list.length, my, rank });
    }
  }
  async alarm() {
    await this.loadRaid();
    if (this.raid && Date.now() >= this.raid.end - 500) await this.endRaid(false);
  }
  // 채널의 퀴즈 기록은 본 방(채널 번호를 뗀 방)으로 모음
  saveQ(row) {
    const sql = this.ctx.storage.sql;
    sql.exec('INSERT INTO qres VALUES (?,?,?,?,?,?,?,?,?)', ...row);
    const cnt = sql.exec('SELECT COUNT(*) AS k FROM qres').one().k;
    if (cnt > QMAX) sql.exec('DELETE FROM qres WHERE rowid IN (SELECT rowid FROM qres ORDER BY t LIMIT ?)', cnt - QMAX);
  }
  async fetch(request) {
    const url = new URL(request.url);
    const rn = (url.searchParams.get('room') || '').trim().toLowerCase(); if (rn) this.room = rn;
    // 아래 주소들은 Worker 안에서만 부름 (밖에서 오는 요청은 /ws 만 이 방으로 넘어옴)
    if (url.pathname === '/count') { const l = this.all(); return Response.json({ n: l.length, nicks: l.map((x) => x.a.nick) }); }
    if (url.pathname === '/cfg') {
      if (request.method === 'POST') { try { this.applyCfg(await request.json()); } catch (e) {} return new Response('ok'); }
      return Response.json(await this.conf());
    }
    if (url.pathname === '/teach' && request.method === 'POST') {
      try { const b = await request.json(); return Response.json(await this.applyTeach(b.m || {}, Date.now(), b.banNick)); } catch (e) { return Response.json({ err: '설정을 처리하지 못했어요.' }); }
    }
    if (url.pathname === '/raid' && request.method === 'POST') {
      try { const b = await request.json(); if (b.stop) { await this.loadRaid(); if (this.raid) await this.endRaid(false); } else await this.startRaid(b.lvl, Date.now()); } catch (e) {}
      return new Response('ok');
    }
    if (url.pathname === '/qres' && request.method === 'POST') {
      try { const row = await request.json(); if (Array.isArray(row) && row.length === 9) this.saveQ(row); } catch (e) {}
      return new Response('ok');
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ room: (url.searchParams.get('room') || '').trim().toLowerCase() });
    if (this.all(server).length >= MAXP) server.close(4002, 'room full');
    return new Response(null, { status: 101, webSocket: client });
  }

  // ── 도우미 ──
  all(ex) {
    const out = [];
    for (const w of this.ctx.getWebSockets()) {
      if (w === ex) continue;
      let a; try { a = w.deserializeAttachment() || {}; } catch (e) { continue; }
      if (a.id && !this.dead.has(a.id)) out.push({ w, a });
    }
    return out;
  }
  find(id) { return this.all().find((x) => x.a.id === id); }
  tx(w, o) { try { w.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  bc(o, pred) { const s = JSON.stringify(o); for (const x of this.all()) if (pred(x.a)) this.tx(x.w, s); }
  pub(a) { return { id: a.id, nick: a.nick, cls: a.cls, look: a.look, lv: a.lv, map: a.map, x: a.x, y: a.y, d: a.d, hp: a.hp, pr: a.pr, lf: a.lf }; }
  put(w, a) { try { w.serializeAttachment(a); } catch (e) {} }
  members(pid) { return pid ? this.all().filter((x) => x.a.p === pid) : []; }
  sendParty(pid) {
    const ms = this.members(pid);
    if (ms.length < 2) { for (const x of ms) { x.a.p = null; x.a.pl = 0; this.put(x.w, x.a); this.tx(x.w, { t: 'party', ids: [] }); } return; }
    let lead = ms.find((x) => x.a.pl);
    if (!lead) { lead = ms.find((x) => x.a.id === pid) || ms[0]; lead.a.pl = 1; this.put(lead.w, lead.a); }
    for (const x of ms) if (x !== lead && x.a.pl) { x.a.pl = 0; this.put(x.w, x.a); }
    const ids = ms.map((x) => x.a.id);
    for (const x of ms) this.tx(x.w, { t: 'party', ids, lead: lead.a.id });
  }
  leaveParty(w, a) {
    const pid = a.p; if (!pid) return;
    a.p = null; a.pl = 0; this.put(w, a); this.tx(w, { t: 'party', ids: [] }); this.sendParty(pid);
  }
  gone(w) {
    let a; try { a = w.deserializeAttachment() || {}; } catch (e) { return; }
    if (!a.id || this.dead.has(a.id)) return;
    this.dead.add(a.id);
    this.bc({ t: 'leave', id: a.id }, () => true);
    if (a.p) this.sendParty(a.p);
  }
  err(w, m) { this.tx(w, { t: 'err', m }); }

  // ── 메시지 ──
  async webSocketMessage(w, raw) {
    if (typeof raw !== 'string' || raw.length > MAXLEN) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    const a = w.deserializeAttachment() || {};
    const now = Date.now();
    if (!this.room && a.room) this.room = a.room;
    if (!a.rw || now - a.rw >= 1000) { a.rw = now; a.rc = 0; }
    if (++a.rc > 30) { this.put(w, a); return; }   // 1초에 30개 넘으면 무시

    if (m.t === 'hello') {
      if (a.id) return;
      const cfg = await this.conf();
      this.checkMode();
      let base = cleanNick(m.nick); if (badText(base)) base = '나그네';
      if (cfg.ban.includes(base)) { w.close(4001, 'kicked'); return; }
      const taken = new Set(this.all(w).map((x) => x.a.nick));
      let nick = base, i = 2; while (taken.has(nick)) nick = base.slice(0, 6) + i++;
      Object.assign(a, {
        id: crypto.randomUUID().slice(0, 8), nick, base,
        cls: CLS.has(m.cls) ? m.cls : 'sword', look: cleanLook(m.look), lv: int(m.lv, 1, 999) ? m.lv : 1,
        map: MAPS.has(m.map) ? m.map : 'town', x: int(m.x, 0, 99) ? m.x : 15, y: int(m.y, 0, 99) ? m.y : 12,
        d: int(m.d, 0, 3) ? m.d : 0, hp: cleanHp(m.hp), pr: m.pr ? 1 : 0, lf: m.lf ? 1 : 0, p: null, pl: 0, inv: null, ct: 0, et: 0,
      });
      this.put(w, a);
      await this.loadRaid();
      this.tx(w, { t: 'welcome', id: a.id, nick, mode: effMode(cfg, now), night: nightNow(cfg, now) ? 1 : 0, raid: this.raidPub(), list: this.all(w).map((x) => this.pub(x.a)) });
      this.bc({ t: 'join', p: this.pub(a) }, (o) => o.id !== a.id);
      return;
    }
    if (!a.id) return;
    if (m.t !== 'mv') { await this.conf(); this.checkMode(); }

    switch (m.t) {
      case 'mv':
        if (!int(m.x, 0, 99) || !int(m.y, 0, 99) || !int(m.d, 0, 3)) break;
        a.x = m.x; a.y = m.y; a.d = m.d; this.put(w, a);
        this.dirty.set(a.id, [a.id, a.x, a.y, a.d, a.map]); this.schedule();
        return;
      case 'map':
        if (!MAPS.has(m.map) || !int(m.x, 0, 99) || !int(m.y, 0, 99)) break;
        a.map = m.map; a.x = m.x; a.y = m.y; this.put(w, a); this.dirty.delete(a.id);
        this.bc({ t: 'map', id: a.id, map: a.map, x: a.x, y: a.y }, (o) => o.id !== a.id);
        return;
      case 'st':
        if (int(m.lv, 1, 999)) a.lv = m.lv;
        if (m.hp != null) a.hp = cleanHp(m.hp);
        if (m.look) a.look = cleanLook(m.look);
        if (m.pr != null) a.pr = m.pr ? 1 : 0;
        if (m.lf != null) a.lf = m.lf && !a.p ? 1 : 0;
        this.put(w, a);
        this.bc({ t: 'st', id: a.id, lv: a.lv, hp: a.hp, look: a.look, pr: a.pr, lf: a.lf }, (o) => o.id !== a.id);
        return;
      case 'chat': {
        const cfg = await this.conf(), mode = effMode(cfg, now);
        if (mode === 'off') { this.err(w, nightNow(cfg, now) ? '밤 시간이라 채팅이 꺼져 있어요.' : '선생님이 채팅을 꺼 두었어요.'); break; }
        if (now - a.ct < 1500) { this.err(w, '조금 천천히 말해 주세요.'); break; }
        let out;
        if (m.q != null) { if (!int(m.q, 0, QN - 1)) break; out = { t: 'chat', id: a.id, q: m.q }; }
        else {
          if (mode !== 'free') { this.err(w, nightNow(cfg, now) ? '밤 시간에는 빠른 말만 쓸 수 있어요.' : '지금은 빠른 말만 쓸 수 있어요.'); break; }
          const txt = String(m.txt || '').replace(/\s+/g, ' ').trim().slice(0, 40);
          if (!txt) break;
          const bad = badText(txt); if (bad) { this.err(w, bad); break; }
          out = { t: 'chat', id: a.id, txt };
        }
        a.ct = now; this.put(w, a);
        if (m.pt) { if (!a.p) { this.err(w, '파티가 없어요.'); break; } out.pt = 1; this.bc(out, (o) => o.p === a.p); return; }
        this.bc(out, (o) => o.map === a.map || (a.p && o.p === a.p));
        return;
      }
      case 'emo':
        if (!int(m.i, 0, EN - 1) || now - a.et < 800) break;
        a.et = now; this.put(w, a);
        this.bc({ t: 'emo', id: a.id, i: m.i }, (o) => o.map === a.map);
        return;
      case 'pinv': {
        const b = this.find(m.to); if (!b || b.a.id === a.id) break;
        if (a.p && b.a.p === a.p) break;
        if (a.p && !a.pl) { this.err(w, '파티장만 초대할 수 있어요.'); break; }
        if (b.a.p) { this.err(w, `${b.a.nick}님은 이미 다른 파티에 있어요.`); break; }
        if (this.members(a.p).length >= MAXPARTY) { this.err(w, `파티는 ${MAXPARTY}명까지예요.`); break; }
        if (a.inv === b.a.id && now - (a.invT || 0) < 5000) { this.err(w, '방금 초대했어요. 잠시 기다려 주세요.'); break; }
        a.inv = b.a.id; a.invT = now; this.put(w, a);
        this.tx(b.w, { t: 'pinv', from: a.id, nick: a.nick, lv: a.lv, cls: a.cls, pr: a.pr, n: Math.max(1, this.members(a.p).length) });
        return;
      }
      case 'pacc': {
        const x = this.find(m.from);
        if (!x || x.a.inv !== a.id || now - (x.a.invT || 0) > INVITE_MS) { this.err(w, '초대 시간이 지났어요. 다시 초대해 달라고 해 주세요.'); break; }
        if (a.p) this.leaveParty(w, a);
        const pid = x.a.p || x.a.id;
        if (this.members(pid).length >= MAXPARTY) { this.err(w, '파티가 가득 찼어요.'); break; }
        if (!x.a.p) x.a.pl = 1;
        x.a.p = pid; x.a.inv = null; x.a.lf = 0; this.put(x.w, x.a);
        a.p = pid; a.pl = 0; a.lf = 0; this.put(w, a);
        this.bc({ t: 'st', id: a.id, lv: a.lv, hp: a.hp, look: a.look, pr: a.pr, lf: 0 }, (o) => o.id !== a.id);
        this.bc({ t: 'st', id: x.a.id, lv: x.a.lv, hp: x.a.hp, look: x.a.look, pr: x.a.pr, lf: 0 }, (o) => o.id !== x.a.id);
        this.sendParty(pid);
        return;
      }
      case 'pleave': this.leaveParty(w, a); return;
      case 'pdecl': { const x = this.find(m.from); if (x && x.a.inv === a.id) { x.a.inv = null; this.put(x.w, x.a); this.tx(x.w, { t: 'err', m: `${a.nick}님이 파티 초대를 거절했어요.` }); } return; }
      case 'pkick': {
        if (!a.p || !a.pl) { this.err(w, '파티장만 내보낼 수 있어요.'); break; }
        const b = this.find(m.id); if (!b || b.a.p !== a.p || b.a.id === a.id) break;
        this.tx(b.w, { t: 'err', m: '파티장이 파티에서 내보냈어요.' });
        this.leaveParty(b.w, b.a);
        return;
      }
      case 'plead': {
        if (!a.p || !a.pl) break;
        const b = this.find(m.id); if (!b || b.a.p !== a.p) break;
        a.pl = 0; this.put(w, a); b.a.pl = 1; this.put(b.w, b.a);
        this.sendParty(a.p);
        return;
      }
      case 'pnote':                                   // 파티 알림 (0: 파티 던전 왕을 물리침)
        if (!a.p || !int(m.k, 0, 3) || now - (a.nt || 0) < 3000) break;
        a.nt = now;
        this.bc({ t: 'pnote', id: a.id, k: m.k, map: a.map }, (o) => o.p === a.p && o.id !== a.id);
        break;
      case 'pexp':
        if (!a.p || !int(m.e, 1, 100000)) break;
        this.bc({ t: 'pexp', e: m.e, from: a.id }, (o) => o.id !== a.id && o.p === a.p && o.map === a.map);
        break;
      case 'heal': {
        if (!a.p || !int(m.a, 1, 5000)) break;
        const b = this.find(m.to);
        if (b && b.a.p === a.p && b.a.map === a.map) this.tx(b.w, { t: 'healed', a: m.a, from: a.id, g: m.g ? 1 : 0 });
        break;
      }
      case 'rhit': {
        await this.loadRaid();
        const r = this.raid; if (!r || !int(m.a, 1, RAID.maxHit)) break;
        if (!a.hw || now - a.hw >= 1000) { a.hw = now; a.hc = 0; }
        if (++a.hc > 10) break;                       // 1초에 10번 넘게 때리면 무시
        if (now > r.end) { await this.endRaid(false); break; }
        const hitA = Math.min(m.a, r.hp);
        r.hp -= hitA;
        r.dmg[a.nick] = (r.dmg[a.nick] || 0) + hitA;
        if (r.hp <= 0) { this.put(w, a); await this.endRaid(true); return; }
        this.raidDirty = true; this.schedule();
        break;
      }
      case 'qres': {
        if (!int(m.c, 0, 50) || !int(m.n, 1, 50) || !int(m.r, 0, 50) || !int(m.lv, 1, 3)) break;
        if (now - (a.qt || 0) < 5000) break;          // 5초에 한 번까지
        a.qt = now;
        const row = [now, a.nick, cleanTxt(m.topic, 12), m.lv, m.c, m.n, m.r, m.p ? 1 : 0, cleanTxt(m.code, 80)];
        const base = (a.room || '').replace(/_[2-9]$/, '');
        if (base && base !== a.room && this.env?.ROOM) {
          const stub = this.env.ROOM.get(this.env.ROOM.idFromName(base));
          try { await stub.fetch('https://room/qres', { method: 'POST', body: JSON.stringify(row) }); } catch (e) {}
        } else this.saveQ(row);
        break;
      }
      case 'teach': await this.teach(w, a, m, now); break;
    }
    this.put(w, a);
  }

  // 선생님 설정: 어느 채널에서 하든 본 방(1채널)이 처리하고 모든 채널에 알림
  async teach(w, a, m, now) {
    const b = m.kick ? this.find(m.kick) : null;
    const req = { ...m }; delete req.kick; delete req.t;
    const banNick = b ? b.a.base : null;
    let r;
    if (this.isCh()) {
      try { r = await this.callBase('/teach', { m: req, banNick }); } catch (e) { this.err(w, '1채널과 연결하지 못했어요. 잠시 뒤 다시 해 주세요.'); return; }
      if (r.cfg) this.applyCfg(r.cfg);
    } else r = await this.applyTeach(req, now, banNick);
    if (r.err) { this.err(w, r.err); return; }
    if (b) { this.gone(b.w); try { b.w.close(4001, 'kicked'); } catch (e) {} }
    if (r.rows) { this.tx(w, { t: 'qlist', rows: r.rows }); if (r.quiet) return; }
    this.tx(w, { t: 'tok', m: (r.msg || '비밀번호 확인됨.') + (b ? ` ${b.a.nick}님을 내보냄.` : ''), mode: r.cfg.mode, night: r.cfg.night, ban: r.cfg.ban.length });
  }
  async startRaid(lvl, now) {
    if (!RAID.level[lvl]) return '';
    await this.loadRaid();
    if (this.raid) return '이미 반 보스가 나와 있음.';
    const ps = this.all();
    if (!ps.length) return '';
    const max = Math.round(ps.reduce((s, x) => s + (RAID.hpBase + RAID.hpPerLv * x.a.lv) * RAID.hpMul, 0) * RAID.level[lvl]) || 1000;
    this.raid = { hp: max, max, end: now + RAID.secs * 1000, lvl, dmg: {} };
    await this.ctx.storage.put('raid', this.raid);
    await this.ctx.storage.setAlarm(this.raid.end);
    this.bc({ t: 'raidstart', raid: this.raidPub() }, () => true);
    return `반 보스를 불러냄 (체력 ${max.toLocaleString()}, 10분).`;
  }
  // 본 방에서만 실행됨. 돌려주는 값: { err } 또는 { msg, cfg, rows, quiet }
  async applyTeach(m, now, banNick) {
    const cfg = await this.conf();
    this.fails = this.fails.filter((t) => now - t < 600000);
    if (this.fails.length >= 10) return { err: '비밀번호를 여러 번 틀려서 10분 동안 잠겼어요.' };
    const pin = String(m.pin || '');
    if (!/^\d{4,8}$/.test(pin)) return { err: '선생님 비밀번호는 숫자 4~8자리예요.' };
    let msg = '', changed = false;
    if (!cfg.pin) { cfg.pin = pin; msg = '이 숫자를 이 방의 선생님 비밀번호로 정함. '; changed = true; }
    else if (cfg.pin !== pin) { this.fails.push(now); return { err: '선생님 비밀번호가 맞지 않아요.' }; }
    if (MODES.has(m.mode)) { cfg.mode = m.mode; changed = true; msg += '채팅 방식을 바꿈 (모든 채널).'; }
    const n = m.night;
    if (n && typeof n === 'object') {
      if (!n.on) { cfg.night = { ...cfg.night, on: 0 }; msg += '밤 시간 채팅 제한을 끔.'; changed = true; }
      else if (int(n.from, 0, 23) && int(n.to, 0, 23) && n.from !== n.to && MODES.has(n.mode) && n.mode !== 'free') {
        cfg.night = { on: 1, from: n.from, to: n.to, mode: n.mode }; changed = true;
        msg += `밤 ${n.from}시~${n.to}시(한국 시간)에는 '${n.mode === 'off' ? '채팅 끔' : '빠른 말만'}'으로 바뀜.`;
      } else return { err: '밤 시간 설정이 올바르지 않아요.' };
    }
    if (banNick) { if (!cfg.ban.includes(banNick)) cfg.ban = cfg.ban.concat(banNick).slice(-100); changed = true; }
    if (m.unban) { cfg.ban = []; changed = true; msg += '내보낸 학생이 다시 들어올 수 있음.'; }
    if (changed) {
      await this.ctx.storage.put('cfg', cfg);
      this.checkMode(); this.kickBanned();
      await this.pushAll('/cfg', cfg);
    }
    if (m.raid && RAID.level[m.raid]) {
      const r1 = await this.startRaid(m.raid, now);
      await this.pushAll('/raid', { lvl: m.raid });
      msg += r1 === '이미 반 보스가 나와 있음.' ? r1 : '모든 채널에 반 보스를 불러냄 (10분).';
    }
    if (m.raidStop) {
      await this.loadRaid(); if (this.raid) await this.endRaid(false);
      await this.pushAll('/raid', { stop: 1 });
      msg += '모든 채널의 반 보스를 거둬들임.';
    }
    if (m.qclear) { this.ctx.storage.sql.exec('DELETE FROM qres'); msg += '퀴즈 기록을 모두 지움.'; }
    let rows = null;
    if (m.qlist) {
      rows = this.ctx.storage.sql.exec('SELECT t,nick,topic,lv,c,n,r,practice,code FROM qres ORDER BY t DESC LIMIT 1000').toArray()
        .map((o) => [o.t, o.nick, o.topic, o.lv, o.c, o.n, o.r, o.practice, o.code]);
    }
    return { msg, cfg, rows, quiet: !!rows && !msg && !banNick };
  }

  async webSocketClose(w) { this.gone(w); try { w.close(1000, 'bye'); } catch (e) {} }
  async webSocketError(w) { this.gone(w); }
}
