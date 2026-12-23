// 방 서버 — 방 하나를 Durable Object 하나가 맡음. 게임 규칙은 game.js 에 있고, 여기서는 통신과 저장만 함
import { DurableObject } from 'cloudflare:workers';
import { Game, cleanName } from './game.js';
import { RULES } from './rules.js';
import { UNITS } from './bank/index.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const roomOf = v => (/^\d{6}$/.test(String(v ?? '')) ? String(v) : null);
const NO_ROOM = { error: '방을 찾을 수 없어요. 번호를 다시 확인해 주세요' };
const readBody = async req => { const t = await req.text(); if (t.length > 4096) return null; try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; } };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), at = url.pathname, stub = r => env.MATH_ROOM.get(env.MATH_ROOM.idFromName(r));
    try {
      if (at === '/api/units') return json({ units: UNITS, rules: { minutes: RULES.minutes, minuteChoices: RULES.minuteChoices, teams: RULES.teams, teamMin: RULES.teamMin, teamMax: RULES.teamMax, comebackSec: RULES.comebackSec } });
      if (at === '/api/rooms' && req.method === 'POST') {
        const cfg = await readBody(req); if (!cfg) return json({ error: '요청을 읽지 못했어요' }, 400);
        const bad = Game.create(cfg); if (bad.error) return json(bad, 400);
        for (let i = 0; i < 8; i++) {
          const room = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
          const r = await stub(room).open(cfg); if (r) return json({ room, key: r.key });
        }
        return json({ error: '잠시 뒤 다시 눌러 주세요' }, 503);
      }
      if (at === '/api/room') { const r = roomOf(url.searchParams.get('room')); const v = r && await stub(r).info(); return v ? json(v) : json(NO_ROOM, 404); }
      if (at === '/api/join' && req.method === 'POST') {
        const b = await readBody(req), r = b && roomOf(b.room), v = r && await stub(r).join(b.name, b.team);
        return v ? json(v, v.error ? 400 : 200) : json(NO_ROOM, 404);
      }
      if (at === '/api/ws') {
        const r = roomOf(url.searchParams.get('room'));
        if (req.headers.get('Upgrade') !== 'websocket') return json({ error: '연결 방법이 달라요' }, 426);
        const origin = req.headers.get('Origin'); if (origin && new URL(origin).host !== url.host) return json({ error: '다른 사이트에서는 쓸 수 없어요' }, 403);
        return r ? stub(r).fetch(req) : json(NO_ROOM, 404);
      }
      if (at === '/api/open' && req.method === 'POST') { // 다람노트 열람 집계로 넘김 (무작위 기기 번호·주소만). 실패해도 게임과 상관없음
        const b = await readBody(req); if (b) ctx.waitUntil(fetch('https://daramnote.com/api/hit', { method: 'POST', headers: { 'content-type': 'text/plain', 'user-agent': req.headers.get('user-agent') || '' }, body: JSON.stringify({ v: String(b.v).slice(0, 40), k: 'open', u: url.origin + (String(b.u).endsWith('/teacher') ? '/teacher' : String(b.u).endsWith('/board') ? '/board' : '/'), r: b.r === 'dn' ? 'dn' : 'direct' }) }).catch(() => {}));
        return new Response(null, { status: 204 });
      }
      return json({ error: '없는 주소예요' }, 404);
    } catch (e) { console.error(e); return json({ error: '서버에 문제가 생겼어요. 잠시 뒤 다시 해 주세요' }, 500); }
  },
};

const QUIET = 20_000; // 같은 별명이 다시 들어올 때, 이만큼 조용한 기기는 꺼진 것으로 봄 (기기는 8초마다 신호를 보냄)
const REST = RULES.restMinutes * 60_000; // 조작이 없을 때 화면을 내보내기까지. 접속 확인 신호와 저절로 다시 이은 것은 조작이 아님
const STALE = 70_000; // 이 시간 동안 신호가 없으면 끊긴 기기로 봄
export class MathRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      const s = await ctx.storage.get('room'); if (s) { this.game = Game.from(s.game); this.key = s.key; this.active = s.active; }
    });
  }
  async open(cfg) {
    if (this.game) return null; // 이미 쓰는 번호
    this.game = Game.create(cfg); this.active = Date.now();
    this.key = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    await this.save(); return { key: this.key };
  }
  info() {
    if (!this.game) return null;
    const v = this.game.publicView(Date.now());
    return { phase: v.phase, assign: v.assign, sizes: v.teams.map(t => t.size), cap: Math.ceil(RULES.maxPlayers / v.teams.length) };
  }
  async join(name, team) {
    if (!this.game) return null;
    // 꺼진 기기의 연결이 아직 남아 있으면 먼저 정리해서, 같은 별명으로 바로 이어 할 수 있게 함
    for (const s of this.sockets()) {
      const who = s.deserializeAttachment(); if (who?.role !== 'student' || this.game.byPid(who.pid)?.name !== cleanName(name)) continue;
      if (Date.now() - this.seen(s, who) > QUIET) { s.close(4000, 'stale'); await this.left(s); if (!this.game) return null; }
    }
    const r = this.game.join(name, team, Date.now());
    if (!r.error) await this.done();
    return r;
  }
  async fetch() {
    if (!this.game) return json(NO_ROOM, 404);
    if (this.ctx.getWebSockets().length > RULES.maxPlayers * 2 + 20) return json({ error: '접속한 기기가 너무 많아요' }, 503);
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ at: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2048) return;
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (!this.game) { this.send(ws, { t: 'closed' }); return; }
    const who = ws.deserializeAttachment() || {}, now = Date.now(), g = this.game;
    if (m.t === 'hello') return this.hello(ws, who, m, now);
    let r = { error: '할 수 없는 일이에요' };
    if (who.role === 'student') {
      const p = who.pid;
      if (m.t === 'target') r = g.target(p, m.cell, now);
      else if (m.t === 'cancel') r = g.cancel(p, now);
      else if (m.t === 'answer') r = g.answer(p, m.answer, now);
      else if (m.t === 'heard') r = g.heard(p, m.cell, now);
    } else if (who.role === 'teacher') {
      if (['start', 'pause', 'resume', 'extend', 'end'].includes(m.t)) r = g[m.t](now);
      else if (m.t === 'bot') r = g.addBot(now);
      else if (m.t === 'scenery') r = g.decorate(m.on);
      else if (m.t === 'rename') r = g.rename(m.pid, m.name);
      else if (m.t === 'move') r = g.move(m.pid, m.team);
      else if (m.t === 'kick') { r = g.kick(m.pid); if (!r.error) for (const s of this.sockets()) if (s.deserializeAttachment()?.pid === m.pid) { this.send(s, { t: 'gone' }); s.close(4001, 'gone'); } }
      else if (m.t === 'close') return this.shut();
    }
    this.send(ws, { t: 'reply', id: m.id, re: m.t, ...r });
    if (!r.error) await this.done(); else if (this.phase !== g.phase) await this.done(false);
  }
  async hello(ws, who, m, now) {
    // m.act: 사람이 화면을 열었거나 [돌아가기]를 누름. 저절로 다시 이은 연결에는 없음
    if (!m.act && now - this.active >= REST) return this.bye(ws, m.rest);
    who = { ...who, rest: !!m.rest };
    if (m.role === 'teacher') { if (m.key !== this.key) { this.send(ws, { t: 'gone' }); return; } ws.serializeAttachment({ ...who, role: 'teacher' }); }
    else if (m.role === 'student') {
      const p = typeof m.token === 'string' && this.game.byToken(m.token); if (!p) { this.send(ws, { t: 'gone' }); return; }
      ws.serializeAttachment({ ...who, role: 'student', pid: p.pid }); this.game.connect(p.pid, true, now); return this.done(!!m.act);
    } else ws.serializeAttachment({ ...who, role: 'board' });
    if (m.act) this.active = now;
    this.push(ws, now); await this.save();
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* 이미 닫힘 */ } await this.left(ws); }
  async webSocketError(ws) { await this.left(ws); }
  async left(ws) {
    const who = ws.deserializeAttachment(); if (!this.game || who?.role !== 'student') return;
    if (this.sockets().some(s => s !== ws && s.deserializeAttachment()?.pid === who.pid)) return; // 같은 학생의 다른 창이 남아 있음
    this.game.connect(who.pid, false, Date.now()); await this.done(false);
  }
  seen(s, who) { return Math.max(who?.at || 0, this.ctx.getWebSocketAutoResponseTimestamp(s)?.getTime() || 0); }
  sockets() { return this.ctx.getWebSockets().filter(s => s.readyState === WebSocket.OPEN); }
  send(ws, data) { try { ws.send(JSON.stringify(data)); } catch { /* 끊긴 기기 */ } }
  push(ws, now) {
    const who = ws.deserializeAttachment(), g = this.game; if (!who?.role) return;
    const v = who.role === 'teacher' ? g.teacherView(now) : who.role === 'student' ? g.studentView(who.pid, now) : g.boardView(now);
    this.send(ws, v ? { t: 'state', ...v } : { t: 'gone' });
  }
  /* 바뀐 내용을 저장하고 모두에게 알림 */
  async done(active = true) {
    const now = Date.now(); this.game.tick(now); if (active) this.active = now;
    for (const s of this.sockets()) {
      const who = s.deserializeAttachment(), seen = this.seen(s, who);
      if (who?.role === 'student' && now - seen > STALE) { s.close(4000, 'stale'); await this.left(s); if (!this.game) return; } else this.push(s, now);
    }
    this.phase = this.game.phase; await this.save();
  }
  async save() {
    await this.ctx.storage.put('room', { game: this.game.toJSON(), key: this.key, active: this.active });
    const now = Date.now(), wake = this.game.nextWake(now), at = Math.min(this.active + (this.sockets().length ? REST : RULES.roomIdleHours * 3600_000), wake === null ? Infinity : now + wake + 20);
    const cur = await this.ctx.storage.getAlarm(); if (cur === null || at < cur) await this.ctx.storage.setAlarm(at); // 먼저 울릴 알람이 있으면 그때 다시 잡음
  }
  async alarm() {
    if (!this.game) return;
    if (Date.now() - this.active >= RULES.roomIdleHours * 3600_000 - 1000) return this.shut();
    if (Date.now() - this.active >= REST - 1000) for (const s of this.sockets()) this.bye(s, s.deserializeAttachment()?.rest);
    await this.done(false);
  }
  /* 화면만 내보냄. 방 기록은 roomIdleHours 까지 남아 [돌아가기]로 이어 할 수 있음. 새로 고치지 않은 옛 화면(rest 를 모름)은 다시 붙지 않게 방 닫힘으로 알림 */
  bye(ws, knows) { this.send(ws, { t: knows ? 'rest' : 'closed' }); try { ws.close(4003, 'rest'); } catch { /* 이미 닫힘 */ } }
  /* 방 기록을 모두 지움 */
  async shut() {
    for (const s of this.ctx.getWebSockets()) { this.send(s, { t: 'closed' }); try { s.close(4002, 'closed'); } catch { /* 이미 닫힘 */ } }
    this.game = null; this.key = null;
    await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
  }
}
