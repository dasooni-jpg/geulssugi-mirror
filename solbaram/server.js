/*
 * 솔바람 이야기 — 화면 + 함께하기 서버 (Cloudflare Worker + Durable Object)
 * ─────────────────────────────────────────────────────────────
 * 이 파일은 틀임. build-cloudflare.mjs 가 아래 APP_HTML 자리에 게임 화면을 넣어
 * cloudflare/solbaram-cloudflare.zip 안의 solbaram-worker.js 를 만듦.
 *
 *  - 주소 /           : 게임 화면
 *  - 주소 /ws?room=코드 : 함께하기 방 (방 코드 하나 = Durable Object 하나)
 *
 * 저장하는 것: 방 설정(채팅 방식, 선생님 비밀번호, 내보낸 별명)뿐임.
 * 학생 기록(레벨·장비·퀴즈)은 서버에 저장하지 않고 각 기기 브라우저에만 남음.
 * 비용: 쉬는 동안 잠드는(하이버네이션) 방식이라 유료 플랜 기본 포함량 안에서 동작하도록 설계함.
 */
const APP_HTML = /*__APP_HTML__*/'';

const MAPS = new Set(['town', 'field', 'forest', 'valley', 'beach', 'cave', 'market', 'shrine']);
const CLS = new Set(['sword', 'bow', 'shaman']);
const MODES = new Set(['quick', 'free', 'off']);
const MAXP = 60;        // 방 하나 최대 인원
const MAXPARTY = 4;     // 무리 최대 인원
const MAXLEN = 600;     // 메시지 한 개 최대 글자
const QN = 8, EN = 6;   // 빠른 말 개수, 감정 표현 개수 (화면 쪽 QUICK, EMO 와 같아야 함)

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
const cleanHp = (v) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, Math.round(v * 20) / 20)) : 1);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      const room = (url.searchParams.get('room') || '').trim().toLowerCase();
      if (!/^[0-9a-z가-힣_-]{1,12}$/.test(room)) return new Response('bad room', { status: 400 });
      return env.ROOM.get(env.ROOM.idFromName(room)).fetch(request);
    }
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
    return new Response(APP_HTML, {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
    });
  },
};

export class World {
  constructor(ctx) {
    this.ctx = ctx;
    this.cfg = null;
    this.dead = new Set();
    this.fails = [];
    // 연결 유지용 ping 은 방을 깨우지 않고 바로 답함 (비용 절약)
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}')); } catch (e) {}
  }
  async conf() {
    if (!this.cfg) this.cfg = (await this.ctx.storage.get('cfg')) || { mode: 'quick', pin: '', ban: [] };
    return this.cfg;
  }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({});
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
  pub(a) { return { id: a.id, nick: a.nick, cls: a.cls, look: a.look, lv: a.lv, map: a.map, x: a.x, y: a.y, d: a.d, hp: a.hp }; }
  put(w, a) { try { w.serializeAttachment(a); } catch (e) {} }
  members(pid) { return pid ? this.all().filter((x) => x.a.p === pid) : []; }
  sendParty(pid) {
    const ms = this.members(pid);
    if (ms.length < 2) { for (const x of ms) { x.a.p = null; this.put(x.w, x.a); this.tx(x.w, { t: 'party', ids: [] }); } return; }
    const ids = ms.map((x) => x.a.id);
    for (const x of ms) this.tx(x.w, { t: 'party', ids });
  }
  leaveParty(w, a) {
    const pid = a.p; if (!pid) return;
    a.p = null; this.put(w, a); this.tx(w, { t: 'party', ids: [] }); this.sendParty(pid);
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
    if (!a.rw || now - a.rw >= 1000) { a.rw = now; a.rc = 0; }
    if (++a.rc > 30) { this.put(w, a); return; }   // 1초에 30개 넘으면 무시

    if (m.t === 'hello') {
      if (a.id) return;
      const cfg = await this.conf();
      let base = cleanNick(m.nick); if (badText(base)) base = '나그네';
      if (cfg.ban.includes(base)) { w.close(4001, 'kicked'); return; }
      const taken = new Set(this.all(w).map((x) => x.a.nick));
      let nick = base, i = 2; while (taken.has(nick)) nick = base.slice(0, 6) + i++;
      Object.assign(a, {
        id: crypto.randomUUID().slice(0, 8), nick, base,
        cls: CLS.has(m.cls) ? m.cls : 'sword', look: cleanLook(m.look), lv: int(m.lv, 1, 999) ? m.lv : 1,
        map: MAPS.has(m.map) ? m.map : 'town', x: int(m.x, 0, 99) ? m.x : 15, y: int(m.y, 0, 99) ? m.y : 12,
        d: int(m.d, 0, 3) ? m.d : 0, hp: cleanHp(m.hp), p: null, inv: null, ct: 0, et: 0,
      });
      this.put(w, a);
      this.tx(w, { t: 'welcome', id: a.id, nick, mode: cfg.mode, list: this.all(w).map((x) => this.pub(x.a)) });
      this.bc({ t: 'join', p: this.pub(a) }, (o) => o.id !== a.id);
      return;
    }
    if (!a.id) return;

    switch (m.t) {
      case 'mv':
        if (!int(m.x, 0, 99) || !int(m.y, 0, 99) || !int(m.d, 0, 3)) break;
        a.x = m.x; a.y = m.y; a.d = m.d; this.put(w, a);
        this.bc({ t: 'mv', id: a.id, x: a.x, y: a.y, d: a.d }, (o) => o.id !== a.id && o.map === a.map);
        return;
      case 'map':
        if (!MAPS.has(m.map) || !int(m.x, 0, 99) || !int(m.y, 0, 99)) break;
        a.map = m.map; a.x = m.x; a.y = m.y; this.put(w, a);
        this.bc({ t: 'map', id: a.id, map: a.map, x: a.x, y: a.y }, (o) => o.id !== a.id);
        return;
      case 'st':
        if (int(m.lv, 1, 999)) a.lv = m.lv;
        if (m.hp != null) a.hp = cleanHp(m.hp);
        if (m.look) a.look = cleanLook(m.look);
        this.put(w, a);
        this.bc({ t: 'st', id: a.id, lv: a.lv, hp: a.hp, look: a.look }, (o) => o.id !== a.id);
        return;
      case 'chat': {
        const cfg = await this.conf();
        if (cfg.mode === 'off') { this.err(w, '선생님이 채팅을 꺼 두었어요.'); break; }
        if (now - a.ct < 1500) { this.err(w, '조금 천천히 말해 주세요.'); break; }
        let out;
        if (m.q != null) { if (!int(m.q, 0, QN - 1)) break; out = { t: 'chat', id: a.id, q: m.q }; }
        else {
          if (cfg.mode !== 'free') { this.err(w, '지금은 빠른 말만 쓸 수 있어요.'); break; }
          const txt = String(m.txt || '').replace(/\s+/g, ' ').trim().slice(0, 40);
          if (!txt) break;
          const bad = badText(txt); if (bad) { this.err(w, bad); break; }
          out = { t: 'chat', id: a.id, txt };
        }
        a.ct = now; this.put(w, a);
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
        if (b.a.p) { this.err(w, `${b.a.nick}님은 이미 다른 무리에 있어요.`); break; }
        if (this.members(a.p).length >= MAXPARTY) { this.err(w, `무리는 ${MAXPARTY}명까지예요.`); break; }
        a.inv = b.a.id; this.put(w, a);
        this.tx(b.w, { t: 'pinv', from: a.id, nick: a.nick });
        return;
      }
      case 'pacc': {
        const x = this.find(m.from);
        if (!x || x.a.inv !== a.id) { this.err(w, '초대가 사라졌어요.'); break; }
        if (a.p) this.leaveParty(w, a);
        const pid = x.a.p || x.a.id;
        if (this.members(pid).length >= MAXPARTY) { this.err(w, '무리가 가득 찼어요.'); break; }
        x.a.p = pid; x.a.inv = null; this.put(x.w, x.a);
        a.p = pid; this.put(w, a);
        this.sendParty(pid);
        return;
      }
      case 'pleave': this.leaveParty(w, a); return;
      case 'pexp':
        if (!a.p || !int(m.e, 1, 100000)) break;
        this.bc({ t: 'pexp', e: m.e, from: a.id }, (o) => o.id !== a.id && o.p === a.p && o.map === a.map);
        break;
      case 'heal': {
        if (!a.p || !int(m.a, 1, 5000)) break;
        const b = this.find(m.to);
        if (b && b.a.p === a.p && b.a.map === a.map) this.tx(b.w, { t: 'healed', a: m.a, from: a.id });
        break;
      }
      case 'teach': await this.teach(w, a, m, now); break;
    }
    this.put(w, a);
  }

  async teach(w, a, m, now) {
    const cfg = await this.conf();
    this.fails = this.fails.filter((t) => now - t < 600000);
    if (this.fails.length >= 10) { this.err(w, '비밀번호를 여러 번 틀려서 10분 동안 잠겼어요.'); return; }
    const pin = String(m.pin || '');
    if (!/^\d{4,8}$/.test(pin)) { this.err(w, '선생님 비밀번호는 숫자 4~8자리예요.'); return; }
    let msg = '';
    if (!cfg.pin) { cfg.pin = pin; msg = '이 숫자를 이 방의 선생님 비밀번호로 정함. '; }
    else if (cfg.pin !== pin) { this.fails.push(now); this.err(w, '선생님 비밀번호가 맞지 않아요.'); return; }
    if (MODES.has(m.mode)) {
      cfg.mode = m.mode;
      this.bc({ t: 'mode', mode: cfg.mode }, () => true);
      msg += '채팅 방식을 바꿈.';
    }
    if (m.kick) {
      const b = this.find(m.kick);
      if (b) {
        if (!cfg.ban.includes(b.a.base)) cfg.ban = cfg.ban.concat(b.a.base).slice(-100);
        this.gone(b.w);
        try { b.w.close(4001, 'kicked'); } catch (e) {}
        msg += `${b.a.nick}님을 내보냄.`;
      }
    }
    if (m.unban) { cfg.ban = []; msg += '내보낸 학생이 다시 들어올 수 있음.'; }
    await this.ctx.storage.put('cfg', cfg);
    this.tx(w, { t: 'tok', m: msg || '비밀번호 확인됨.', mode: cfg.mode, ban: cfg.ban.length });
  }

  async webSocketClose(w) { this.gone(w); try { w.close(1000, 'bye'); } catch (e) {} }
  async webSocketError(w) { this.gone(w); }
}
