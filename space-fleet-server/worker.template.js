/*
 * 별빛 함대 개척전 — 방 서버 + 게임 화면 (Cloudflare Worker + Durable Object)
 * ─────────────────────────────────────────────────────────────────────────
 * ★ 이 파일은 build.mjs 가 자동으로 만든 완성본임. 직접 고치지 말 것. ★
 *   규칙은 space-fleet/game.js, 화면은 space-fleet/index.html,
 *   서버 뼈대는 space-fleet-server/worker.template.js 를 고친 뒤
 *   "node space-fleet-server/build.mjs" 로 다시 만듦.
 *
 * 하는 일
 *   - 주소 첫 화면(/) 에 게임 화면을 보여 줌 → 이 주소 하나로 교사·학생 모두 접속
 *   - 방 번호 6자리마다 Durable Object 하나가 두 반의 대결을 실시간으로 진행
 *
 * 배포: 같은 폴더의 wrangler.toml 과 함께  npx wrangler deploy
 *       (자세한 순서는 1-읽어보세요.txt)
 * 확인: https://<주소>/api/health 에서 {"ok":true,...} 가 보이면 성공
 *
 * 개인정보: 반 이름, 모둠 번호, 우주선 이름(별명)만 주고받음.
 *           실명·사진·연락처는 받지도 저장하지도 않음. 방은 6시간 쓰지 않으면 지워짐.
 */

/*__GAME_JS__*/

const APP_HTML = `/*__APP_HTML__*/`;
const ROOM_TTL = 6 * 60 * 60 * 1000;   // 마지막 사용 뒤 6시간이 지나면 방을 지움
const MAX_MSG = 300 * 1024;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS },
});

/* ══════════════════════════════════════════════════════════════
   방 하나 = Durable Object 하나
   ══════════════════════════════════════════════════════════════ */
export class FleetRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.game = null;
    this.sockets = new Map();   // cid → WebSocket
    this.seq = 0;
    state.blockConcurrencyWhile(async () => {
      const saved = await state.storage.get('game');
      if (saved) this.game = new SpaceFleet.FleetGame(saved);
    });
  }

  async save() {
    if (!this.game) return;
    await this.state.storage.put('game', this.game.toJSON());
    const wake = this.game.nextWake();
    const t = wake > 0 ? wake : Date.now() + ROOM_TTL;
    await this.state.storage.setAlarm(t);
  }

  /* 학생 40명이 동시에 누르면 메시지가 몰리므로, 0.12초 안의 변화는 한 번에 모아 보냄.
     화면마다 바뀐 내용이 없으면 보내지 않음. */
  broadcast() {
    if (this.bTimer) return;
    this.bTimer = setTimeout(() => { this.bTimer = null; this.flush(); }, 120);
  }
  flush() {
    if (!this.game) return;
    const now = Date.now();
    this.lastSent = this.lastSent || new Map();
    for (const [cid, ws] of this.sockets) {
      const v = this.game.view(cid, now);
      if (!v) continue;
      const body = JSON.stringify({ ...v, now: 0 });
      if (this.lastSent.get(cid) === body) continue;
      this.lastSent.set(cid, body);
      v.now = now;
      try { ws.send(JSON.stringify(v)); } catch (e) { /* 끊긴 연결은 close 에서 정리 */ }
    }
  }
  /* 저장도 1초에 한 번으로 모음 */
  saveSoon() {
    if (this.sTimer) return;
    this.sTimer = setTimeout(async () => { this.sTimer = null; try { await this.save(); } catch (e) {} }, 1000);
  }

  async alarm() {
    if (!this.game) return;
    const now = Date.now();
    if (this.sockets.size === 0 && now - this.game.lastActive > ROOM_TTL) {
      this.game = null;
      await this.state.storage.deleteAll();
      return;
    }
    this.game.tick(now);
    this.broadcast();
    await this.save();
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/probe') return json({ used: !!this.game });

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('웹소켓 연결이 필요합니다.', { status: 426, headers: CORS });
    }
    const pair = new WebSocketPair();
    const client = pair[0], ws = pair[1];
    ws.accept();

    const now = Date.now();
    const room = String(url.searchParams.get('room') || '');
    const token = String(url.searchParams.get('token') || '').slice(0, 40);
    if (!this.game) {
      if (url.searchParams.get('create') !== '1') {
        ws.send(JSON.stringify({ t: 'error', reason: 'no_room', text: '그런 방이 없어요. 방 번호를 다시 확인해 주세요.' }));
        try { ws.close(1000, 'no_room'); } catch (e) {}
        return new Response(null, { status: 101, webSocket: client });
      }
      this.game = new SpaceFleet.FleetGame();
      this.game.setup({ code: room, hostToken: token, now });
    }
    if (this.sockets.size >= 100) {
      ws.send(JSON.stringify({ t: 'error', reason: 'full', text: '방에 사람이 너무 많아요.' }));
      try { ws.close(1000, 'full'); } catch (e) {}
      return new Response(null, { status: 101, webSocket: client });
    }

    const cid = 'c' + (++this.seq);
    this.sockets.set(cid, ws);
    this.game.connect(cid, token, now);
    this.game.tick(now);
    this.broadcast();
    await this.save();

    ws.addEventListener('message', async (ev) => {
      if (!this.game) return;
      if (typeof ev.data !== 'string' || ev.data.length > MAX_MSG) return;
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      if (m.t === 'ping') { try { ws.send('{"t":"pong"}'); } catch (e) {} return; }
      const t = Date.now();
      const note = this.game.message(cid, m, t);
      this.game.tick(t);
      if (note) { try { ws.send(JSON.stringify({ t: 'note', text: note })); } catch (e) {} }
      this.broadcast();
      this.saveSoon();
    });
    const bye = async () => {
      if (!this.sockets.has(cid)) return;
      this.sockets.delete(cid);
      if (this.lastSent) this.lastSent.delete(cid);
      if (this.game) { this.game.disconnect(cid); this.broadcast(); this.saveSoon(); }
    };
    ws.addEventListener('close', bye);
    ws.addEventListener('error', bye);

    return new Response(null, { status: 101, webSocket: client });
  }
}

/* ══════════════════════════════════════════════════════════════
   입구 — 게임 화면 · 방 만들기 · 방 접속 · 상태 확인
   ══════════════════════════════════════════════════════════════ */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(APP_HTML, {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
      });
    }
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (url.pathname === '/api/health') return json({ ok: true, name: '별빛 함대 개척전 방 서버' });
    if (!env.FLEET_ROOM) {
      return json({ ok: false, reason: 'durable_object_not_bound', hint: 'wrangler.toml 과 함께 npx wrangler deploy 로 올려 주세요.' }, 500);
    }

    if (url.pathname === '/api/new') {
      for (let i = 0; i < 10; i++) {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const stub = env.FLEET_ROOM.get(env.FLEET_ROOM.idFromName(code));
        const r = await stub.fetch('https://room/probe');
        const j = await r.json().catch(() => ({ used: true }));
        if (!j.used) return json({ room: code });
      }
      return json({ ok: false, reason: '방 번호를 만들지 못했어요. 잠시 뒤 다시 해 주세요.' }, 503);
    }

    if (url.pathname === '/api/ws') {
      const room = String(url.searchParams.get('room') || '');
      if (!/^\d{6}$/.test(room)) return json({ ok: false, reason: '방 번호는 숫자 6자리예요.' }, 400);
      const stub = env.FLEET_ROOM.get(env.FLEET_ROOM.idFromName(room));
      return stub.fetch(request);
    }
    return json({ ok: false, reason: 'unknown_route' }, 404);
  },
};
