/* 다람컷 핵심 로직 — 화면과 무관한 순수 함수 모음 (Node 시험 가능) */
(function (G) {
'use strict';
const DC = G.DC = G.DC || {};
let seq = 0;
DC.uid = (p) => (p || 'c') + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);
const clamp = DC.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = DC.lerp = (a, b, t) => a + (b - a) * t;
DC.clone = (o) => JSON.parse(JSON.stringify(o));
DC.EPS = 1e-4;
DC.en = G.DC_LANG === 'en'; // 영어판인지. 두 말 표는 배포 파일을 만들 때 들어감(tools/i18n.mjs)

/* ── 화면 비율 ── */
DC.RATIOS = [
  { id: '16:9', w: 1920, h: 1080, name: '가로 (유튜브·TV)' },
  { id: '9:16', w: 1080, h: 1920, name: '세로 (쇼츠·릴스)' },
  { id: '1:1', w: 1080, h: 1080, name: '정사각형' },
  { id: '4:5', w: 1080, h: 1350, name: '세로 (인스타)' },
  { id: '4:3', w: 1440, h: 1080, name: '전자칠판·옛 TV' },
  { id: '3:4', w: 1080, h: 1440, name: '세로 사진' },
  { id: '21:9', w: 2520, h: 1080, name: '영화' },
];

/* ── 색 보정 항목 ── */
DC.ADJ = [
  ['exposure', '노출'], ['bright', '밝기'], ['contrast', '대비'], ['sat', '채도'], ['temp', '색온도'], ['tint', '색조'],
  ['hi', '밝은 부분'], ['sh', '어두운 부분'], ['fade', '바랜 느낌'], ['hue', '색상 회전'], ['sharp', '선명하게'], ['vig', '가장자리 어둡게'], ['grain', '필름 입자'],
];

/* ── 새 프로젝트·클립 ── */
DC.newProject = (o = {}) => {
  const r = DC.RATIOS.find((x) => x.id === (o.ratio || '16:9')) || DC.RATIOS[0];
  return { v: 1, id: DC.uid('p'), name: o.name || '새 영상', created: Date.now(), updated: Date.now(), ratio: r.id, ratioAuto: !o.ratio, w: r.w, h: r.h, fps: o.fps || 30,
    bg: '#000000', magnet: true, link: true, markers: [], master: 1, tracks: [{ id: DC.uid('t'), kind: 'main', clips: [] }] };
};
DC.VISUAL = { video: 1, image: 1, text: 1, sticker: 1, fx: 1 };
DC.newClip = (type, o = {}) => {
  const c = { id: DC.uid('c'), type, start: 0, dur: 3 };
  if (type === 'video' || type === 'audio') Object.assign(c, { in: 0, speed: 1, keepPitch: true, vol: 1, fadeIn: 0, fadeOut: 0, mute: false, voice: 'none', denoise: 0 });
  if (type !== 'audio') Object.assign(c, { x: 0, y: 0, scale: 1, rot: 0, op: 1 });
  if (type === 'video' || type === 'image' || type === 'sticker' || type === 'text') Object.assign(c, { flipX: false, flipY: false, blend: 'normal', anim: {} });
  if (type === 'fx') Object.assign(c, { rw: .3, rh: .3 });
  return Object.assign(c, DC.clone(o));
};

/* ── 찾기 ── */
const end = DC.end = (c) => c.start + c.dur;
DC.main = (P) => P.tracks.find((t) => t.kind === 'main');
DC.find = (P, id) => { for (const track of P.tracks) { const i = track.clips.findIndex((c) => c.id === id); if (i >= 0) return { clip: track.clips[i], track, i }; } return null; };
DC.clip = (P, id) => { const f = DC.find(P, id); return f && f.clip; };
DC.all = (P) => P.tracks.flatMap((t) => t.clips);
DC.total = (P) => { let m = 0; for (const t of P.tracks) for (const c of t.clips) m = Math.max(m, end(c)); return m; };
DC.q = (P, t) => Math.max(0, Math.round(t * P.fps) / P.fps);
DC.srcTime = (c, t) => (c.in || 0) + (t - c.start) * (c.speed || 1);
const sortT = DC.sortTrack = (t) => { t.clips.sort((a, b) => a.start - b.start); return t; };
DC.hasLength = (c) => (c.type === 'video' || c.type === 'audio') && !c.loop; // 원본 길이 제한이 있는 클립

/* ── 자리 찾기 ── */
DC.free = (track, start, dur, ignore) => !track.clips.some((c) => !(ignore && ignore.has(c.id)) && c.start < start + dur - DC.EPS && end(c) > start + DC.EPS);
DC.kindOf = (type) => type === 'audio' ? 'audio' : 'visual';
const group = (c) => c.cap ? 'cap' : c.type === 'video' || c.type === 'image' ? 'pic' : c.type;
DC.addTrack = (P, kind, at) => { const t = { id: DC.uid('t'), kind, clips: [] }; if (at == null) P.tracks.push(t); else P.tracks.splice(at, 0, t); return t; };
/* 겹치지 않는 트랙에 놓기. 선호 트랙 → 같은 종류가 있는 트랙 → 새 트랙 */
DC.place = (P, clip, trackId) => {
  const kind = DC.kindOf(clip.type), pref = trackId && P.tracks.find((t) => t.id === trackId && t.kind === kind && !t.lock);
  if (pref && DC.free(pref, clip.start, clip.dur)) { pref.clips.push(clip); sortT(pref); return pref; }
  const same = P.tracks.filter((t) => t.kind === kind && !t.lock && t.clips.length && t.clips.every((c) => group(c) === group(clip)) && DC.free(t, clip.start, clip.dur));
  let t = same.length ? same[same.length - 1] : null;
  if (!t) { // 그림 겹침 순서: 화면 < 효과 < 스티커·글자 순으로 끼워 넣음
    let at = P.tracks.length;
    if (kind === 'visual' && (group(clip) === 'pic' || clip.type === 'fx')) {
      const idx = P.tracks.findIndex((x) => x.kind === 'visual' && x.clips.some((c) => c.type === 'text' || c.type === 'sticker'));
      if (idx > 0) at = idx;
    }
    t = DC.addTrack(P, kind, at);
  }
  t.clips.push(clip); sortT(t); return t;
};
DC.cleanTracks = (P) => { for (const t of P.tracks) { sortT(t); let e = 0; for (const c of t.clips) { if (c.start < e - 1e-4) c.start = e; e = end(c); } } P.tracks = P.tracks.filter((t) => t.kind === 'main' || t.clips.length); };

/* ── 메인 트랙 자석 ── */
DC.packMain = (P) => { if (!P.magnet) return; let t = 0; for (const c of DC.main(P).clips) { c.start = t; t = Math.round((t + c.dur) * 1e6) / 1e6; } };
/* 메인 클립이 움직이면 그 위에 얹힌 글자·소리도 같이 움직임 */
DC.edit = (P, fn) => {
  const att = [];
  if (P.link && P.magnet) {
    const m = DC.main(P).clips.map((c) => ({ id: c.id, s: c.start, e: end(c), in: c.in || 0, sp: c.speed || 1 }));
    for (const t of P.tracks) if (t.kind !== 'main') for (const c of t.clips) { const h = m.find((x) => c.start >= x.s - DC.EPS && c.start < x.e - DC.EPS); if (h) att.push({ id: c.id, h, s: c.start, long: c.type === 'audio' && c.loop }); }
  }
  const r = fn(P);
  DC.packMain(P);
  if (att.length) {
    const moved = [];
    for (const a of att) {
      if (a.long) continue; // 배경음악은 고정
      const f = DC.find(P, a.id), h = DC.clip(P, a.h.id);
      if (!f || !h || f.track.lock || Math.abs(f.clip.start - a.s) > DC.EPS) continue;
      const cut = h.type === 'video' && (h.speed || 1) === a.h.sp ? ((h.in || 0) - a.h.in) / a.h.sp : 0; // 앞부분을 자른 만큼 당김
      const ns = Math.max(h.start, h.start + (a.s - a.h.s) - cut);
      if (Math.abs(ns - f.clip.start) > DC.EPS) { f.clip.start = DC.q(P, ns); moved.push(f); }
    }
    for (const f of moved) { sortT(f.track); }
    for (const f of moved) {
      const t = P.tracks.find((x) => x.clips.includes(f.clip)); if (!t) continue;
      if (!DC.free(t, f.clip.start, f.clip.dur, new Set([f.clip.id]))) { t.clips.splice(t.clips.indexOf(f.clip), 1); DC.place(P, f.clip); }
    }
  }
  DC.cleanTracks(P);
  return r;
};
DC.insertIndex = (P, time) => { const cs = DC.main(P).clips; let i = 0; while (i < cs.length && time > cs[i].start + cs[i].dur / 2) i++; return i; };
DC.insertMain = (P, clip, time) => DC.edit(P, () => {
  const m = DC.main(P);
  if (P.magnet) m.clips.splice(DC.insertIndex(P, time), 0, clip);
  else { clip.start = DC.q(P, time); if (!DC.free(m, clip.start, clip.dur)) clip.start = m.clips.reduce((a, c) => Math.max(a, end(c)), 0); m.clips.push(clip); sortT(m); }
  return clip;
});

/* ── 키프레임 ── */
const EASE = DC.EASE = {
  linear: (t) => t, smooth: (t) => t * t * (3 - 2 * t), in: (t) => t * t * t, out: (t) => 1 - Math.pow(1 - t, 3), hold: () => 0,
  back: (t) => { const s = 1.70158, u = t - 1; return u * u * ((s + 1) * u + s) + 1; },
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; },
  elastic: (t) => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1,
};
DC.val = (c, prop, lt) => {
  const k = c.kf && c.kf[prop], base = c[prop];
  if (!k || !k.length) return base == null ? (prop === 'op' || prop === 'scale' || prop === 'vol' ? 1 : 0) : base;
  if (lt <= k[0].t) return k[0].v;
  for (let i = 1; i < k.length; i++) if (lt < k[i].t) { const a = k[i - 1], b = k[i]; return lerp(a.v, b.v, (EASE[a.e] || EASE.smooth)((lt - a.t) / (b.t - a.t))); }
  return k[k.length - 1].v;
};
const KT = .02;
DC.kfAt = (c, prop, lt) => (c.kf && c.kf[prop] || []).find((k) => Math.abs(k.t - lt) < KT);
DC.setKf = (c, prop, lt, v, e) => {
  c.kf = c.kf || {}; const a = c.kf[prop] = c.kf[prop] || [], h = a.find((k) => Math.abs(k.t - lt) < KT);
  if (h) { h.v = v; if (e) h.e = e; } else { a.push({ t: lt, v, e: e || 'smooth' }); a.sort((x, y) => x.t - y.t); }
};
DC.delKf = (c, prop, lt) => { const a = c.kf && c.kf[prop]; if (!a) return; const i = a.findIndex((k) => Math.abs(k.t - lt) < KT); if (i >= 0) { const v = a[i].v; a.splice(i, 1); if (!a.length) { delete c.kf[prop]; c[prop] = v; } } if (c.kf && !Object.keys(c.kf).length) delete c.kf; };
/* 값 바꾸기: 키프레임이 있으면 그 시각에 키프레임으로, 없으면 기본값으로 */
DC.setVal = (c, prop, lt, v) => { if (c.kf && c.kf[prop] && c.kf[prop].length) DC.setKf(c, prop, lt, v); else c[prop] = v; };
DC.kfTimes = (c) => { const s = new Set(); for (const p in c.kf || {}) for (const k of c.kf[p]) s.add(Math.round(k.t * 1000) / 1000); return [...s].sort((a, b) => a - b); };
const cutKf = (c, a, b) => { // a~b 구간만 남기고 시작을 0으로
  if (!c.kf) return;
  for (const p in c.kf) {
    const v0 = DC.val(c, p, a), v1 = DC.val(c, p, b), src = c.kf[p], list = src.filter((k) => k.t > a + KT && k.t < b - KT).map((k) => ({ ...k, t: k.t - a }));
    const prev = src.filter((k) => k.t <= a + KT).pop();
    const need0 = src.length > 1 || src[0].t <= a + KT;
    if (need0) list.unshift({ t: 0, v: v0, e: prev ? prev.e : 'linear' });
    if (src.some((k) => k.t >= b - KT)) list.push({ t: b - a, v: v1, e: 'linear' });
    c.kf[p] = list.length ? list : [{ t: 0, v: v0, e: 'linear' }];
  }
};

/* ── 자르기·지우기 ── */
DC.split = (P, ids, t) => {
  const made = []; t = DC.q(P, t);
  for (const id of ids) {
    const f = DC.find(P, id); if (!f || f.track.lock) continue;
    const c = f.clip, off = t - c.start; if (off < 1 / P.fps - DC.EPS || off > c.dur - 1 / P.fps + DC.EPS) continue;
    const r = DC.clone(c); r.id = DC.uid('c'); r.start = t; r.dur = c.dur - off;
    if (c.in != null) r.in = c.in + off * (c.speed || 1);
    cutKf(r, off, c.dur); cutKf(c, 0, off);
    if (c.words) { r.words = c.words.filter((w) => w.t >= off - DC.EPS).map((w) => ({ ...w, t: w.t - off })); c.words = c.words.filter((w) => w.t < off - DC.EPS); }
    c.dur = off; if (c.anim) { delete c.anim.out; delete r.anim.in; } if (c.fadeOut != null) { c.fadeOut = 0; r.fadeIn = 0; } delete c.trans;
    f.track.clips.splice(f.i + 1, 0, r); made.push(r);
  }
  return made;
};
DC.remove = (P, ids) => DC.edit(P, () => { const s = new Set(ids); for (const t of P.tracks) if (!t.lock) { t.clips.forEach((c, i) => { if (s.has(c.id) && i > 0) delete t.clips[i - 1].trans; }); t.clips = t.clips.filter((c) => !s.has(c.id)); } });
/* 시간 구간을 통째로 잘라내고 뒤를 당김 (무음 자르기) — 메인 클립 기준 */
DC.cutRanges = (P, clipId, ranges) => DC.edit(P, () => {
  const f = DC.find(P, clipId); if (!f) return 0; const c = f.clip, keep = []; let p = c.start;
  for (const [a, b] of ranges) { const x = clamp(DC.q(P, a), c.start, end(c)), y = clamp(DC.q(P, b), c.start, end(c)); if (y - x < 2 / P.fps) continue; if (x - p > 1 / P.fps) keep.push([p, x]); p = y; }
  if (end(c) - p > 1 / P.fps) keep.push([p, end(c)]);
  if (!keep.length) return 0;
  const parts = keep.map(([a, b], i) => { const n = DC.clone(c); if (i) n.id = DC.uid('c'); n.start = a; n.dur = b - a; n.in = c.in + (a - c.start) * (c.speed || 1); cutKf(n, a - c.start, b - c.start); if (i < keep.length - 1) delete n.trans; if (n.anim) { if (i) delete n.anim.in; if (i < keep.length - 1) delete n.anim.out; } if (i) n.fadeIn = 0; if (i < keep.length - 1) n.fadeOut = 0; return n; });
  // 얹힌 클립을 새 조각에 맞춰 당김
  if (P.link && P.magnet && f.track.kind === 'main') {
    for (const t of P.tracks) if (t.kind !== 'main' && !t.lock) for (const o of t.clips) if (!o.loop && o.start >= c.start && o.start < end(c)) {
      let gone = 0; for (const [a, b] of ranges) { if (b <= o.start) gone += b - a; else if (a < o.start) gone += o.start - a; }
      o._s = o.start - gone;
    }
    for (const t of P.tracks) for (const o of t.clips) if (o._s != null) { o.start = DC.q(P, o._s); delete o._s; }
  }
  f.track.clips.splice(f.i, 1, ...parts); return parts.length;
});

/* ── 길이 다듬기 (edge: 'l' | 'r', t: 새 경계 시각) ── */
DC.trim = (P, id, edge, t, mediaDur) => {
  const f = DC.find(P, id); if (!f || f.track.lock) return; const c = f.clip, sp = c.speed || 1, min = 1 / P.fps, i = f.i, cs = f.track.clips, mainMag = f.track.kind === 'main' && P.magnet; t = DC.q(P, t);
  if (edge === 'l') {
    let lo = mainMag ? -1e9 : i > 0 ? end(cs[i - 1]) : 0;
    if (DC.hasLength(c)) lo = Math.max(lo, c.start - c.in / sp);
    t = clamp(t, lo, end(c) - min); const d = t - c.start;
    if (c.in != null) c.in = Math.max(0, c.in + d * sp);
    if (c.kf) for (const p in c.kf) c.kf[p].forEach((k) => { k.t -= d; });
    if (c.words) c.words.forEach((w) => { w.t -= d; });
    c.start = t; c.dur -= d;
  } else {
    let hi = mainMag ? 1e9 : i < cs.length - 1 ? cs[i + 1].start : 1e9;
    if (DC.hasLength(c) && mediaDur) hi = Math.min(hi, c.start + (mediaDur - c.in) / sp);
    t = clamp(t, c.start + min, hi); c.dur = t - c.start;
  }
};
DC.setSpeed = (c, sp) => { sp = clamp(sp, .1, 16); const r = (c.speed || 1) / sp; c.dur *= r; if (c.kf) for (const p in c.kf) c.kf[p].forEach((k) => { k.t *= r; }); if (c.words) c.words.forEach((w) => { w.t *= r; }); c.speed = sp; };

/* ── 전환 ── */
DC.transOf = (P, track, i) => { // i번째 클립과 다음 클립 사이
  const a = track.clips[i], b = track.clips[i + 1]; if (!a || !b || !a.trans || Math.abs(end(a) - b.start) > .5 / P.fps) return null;
  return { a, b, id: a.trans.id, cut: b.start, dur: Math.min(a.trans.dur, a.dur * 1.8, b.dur * 1.8) };
};
/* 시각 T 에 그릴 것들을 아래→위 순서로 모음 */
DC.collect = (P, T) => {
  const ops = [];
  const order = [...P.tracks.filter((t) => t.kind === 'main'), ...P.tracks.filter((t) => t.kind === 'visual')];
  for (const tr of order) {
    if (tr.hide) continue; let done = false;
    for (let i = 0; i < tr.clips.length && !done; i++) {
      const x = tr.clips[i].trans && DC.transOf(P, tr, i); if (!x) continue;
      if (T >= x.cut - x.dur / 2 && T < x.cut + x.dur / 2) { ops.push({ k: 'trans', a: x.a, b: x.b, id: x.id, p: (T - x.cut + x.dur / 2) / x.dur, lta: T - x.a.start, ltb: T - x.b.start, track: tr }); done = true; }
    }
    if (done) continue;
    for (const c of tr.clips) if (T >= c.start - DC.EPS && T < end(c) - DC.EPS) ops.push({ k: c.type === 'fx' ? 'fx' : 'clip', c, lt: T - c.start, track: tr });
  }
  return ops;
};

/* ── 자막 ── */
const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, '0');
DC.tc = (t, fps) => { t = Math.max(0, t); const f = Math.round(t * fps), s = Math.floor(f / fps), h = Math.floor(s / 3600); return (h ? h + ':' : '') + pad(s / 60 % 60) + ':' + pad(s % 60) + ':' + pad(f % fps); };
DC.clock = (t) => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600); return (h ? h + ':' + pad(t / 60 % 60) : Math.floor(t / 60)) + ':' + pad(t % 60); };
const srtT = (t, sep) => { const ms = Math.round(t * 1000); return pad(ms / 3600000) + ':' + pad(ms / 60000 % 60) + ':' + pad(ms / 1000 % 60) + sep + pad(ms % 1000, 3); };
DC.toSRT = (list) => list.map((c, i) => `${i + 1}\r\n${srtT(c.start, ',')} --> ${srtT(c.start + c.dur, ',')}\r\n${c.text}\r\n`).join('\r\n');
DC.toVTT = (list) => 'WEBVTT\n\n' + list.map((c) => `${srtT(c.start, '.')} --> ${srtT(c.start + c.dur, '.')}\n${c.text}\n`).join('\n');
DC.parseSRT = (s) => {
  const out = [], T = (x) => { const m = x.trim().replace(',', '.').split(':').map(Number); return m.reduce((a, b) => a * 60 + b, 0); };
  for (const blk of s.replace(/\r/g, '').replace(/^\uFEFF/, '').split(/\n\s*\n/)) {
    const L = blk.split('\n'), i = L.findIndex((l) => l.includes('-->')); if (i < 0) continue;
    const [a, b] = L[i].split('-->'), st = T(a), en = T(b.trim().split(/\s+/)[0]), text = L.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').trim();
    if (text && en > st && isFinite(st)) out.push({ start: st, dur: en - st, text });
  }
  return out;
};
/* 대본을 자막 길이로 나누기 */
DC.splitScript = (s, max = 22) => {
  const out = [];
  for (const line of s.replace(/\r/g, '').split('\n').map((x) => x.trim()).filter(Boolean)) {
    for (const sen of line.match(/[^.!?。…]+[.!?。…]*["'”’)]*|[.!?。…]+/g) || [line]) {
      let cur = '';
      for (const w of sen.trim().split(/\s+/)) { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
      if (cur) out.push(cur);
    }
  }
  return out;
};
/* 말하는 구간(또는 전체 길이)에 글자 수 비율로 나눠 배치 */
DC.layoutScript = (lines, spans, fps = 30) => {
  const total = spans.reduce((a, s) => a + s[1] - s[0], 0), chars = lines.map((l) => Math.max(3, l.replace(/\s/g, '').length)), sum = chars.reduce((a, b) => a + b, 0);
  const at = (x) => { for (const [a, b] of spans) { if (x <= b - a + 1e-9) return a + x; x -= b - a; } return spans[spans.length - 1][1]; };
  let p = 0; return lines.map((text, i) => { const d = total * chars[i] / sum, a = at(p + 1e-6), b = at(p + d); p += d; const s = Math.round(a * fps) / fps, e = Math.max(s + .3, Math.round(b * fps) / fps); return { text, start: s, dur: e - s }; })
    .map((c, i, L) => { const n = L[i + 1]; if (n && c.start + c.dur > n.start) c.dur = Math.max(1 / fps, n.start - c.start); return c; });
};

/* ── 소리 분석 (peaks: 초당 100개, 0~255) ── */
DC.PPS = 100;
DC.silence = (peaks, a, b, o = {}) => { // 원본 a~b초에서 조용한 구간 [시작,끝]
  const { thr = 12, min = .6, keep = .15 } = o, i0 = Math.max(0, Math.floor(a * DC.PPS)), i1 = Math.min(peaks.length, Math.ceil(b * DC.PPS)), out = []; let s = -1;
  const close = (e) => { if (s >= 0 && (e - s) / DC.PPS >= min) { const x = s === i0 ? a : s / DC.PPS + keep, y = e === i1 ? b : e / DC.PPS - keep; if (y - x > .1) out.push([x, y]); } s = -1; };
  let loud = 0;
  for (let i = i0; i < i1; i++) { if (peaks[i] <= thr) { if (s < 0) s = i; loud = 0; } else if (++loud >= 3) { if (s >= 0) close(i - 2); } }
  close(i1); return out;
};
DC.speech = (peaks, a, b, o) => { const sil = DC.silence(peaks, a, b, { min: .45, keep: .08, ...o }), out = []; let p = a; for (const [x, y] of sil) { if (x - p > .15) out.push([p, x]); p = y; } if (b - p > .15) out.push([p, b]); return out.length ? out : [[a, b]]; };
DC.autoThr = (peaks) => { if (!peaks.length) return 10; const s = Uint8Array.from(peaks).sort(), lo = s[Math.floor(s.length * .15)], hi = s[Math.floor(s.length * .95)]; return Math.round(clamp(lo + (hi - lo) * .16, 4, 60)); };

/* ── 실행 취소 ── */
DC.History = class {
  constructor(get, set, max = 150) { this.get = get; this.set = set; this.max = max; this.a = []; this.i = -1; }
  reset() { this.a = [JSON.stringify(this.get())]; this.i = 0; }
  push() { const s = JSON.stringify(this.get()); if (s === this.a[this.i]) return false; this.a.length = this.i + 1; this.a.push(s); if (this.a.length > this.max) this.a.shift(); this.i = this.a.length - 1; return true; }
  undo() { if (this.i <= 0) return false; this.set(JSON.parse(this.a[--this.i])); return true; }
  redo() { if (this.i >= this.a.length - 1) return false; this.set(JSON.parse(this.a[++this.i])); return true; }
  get canUndo() { return this.i > 0; } get canRedo() { return this.i < this.a.length - 1; }
};
if (typeof module !== 'undefined') module.exports = DC;
/* ── 자동 자막: 말소리 구간 나누기 (a: 16kHz 소리) → [[시작, 끝] 표본 번호] ── */
DC.capCuts = (a, SR = 16000) => {
  const F = Math.round(SR * .03), n = Math.floor(a.length / F), r = new Float32Array(n); if (!n) return [];
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i * F, e = j + F; j < e; j += 2) s += a[j] * a[j]; r[i] = Math.sqrt(s / (F / 2)); }
  const o = Float32Array.from(r).sort(), noise = o[Math.floor(n * .1)], peak = o[Math.min(n - 1, Math.floor(n * .95))]; if (peak < .003) return [];
  const th = Math.max(.002, noise + (peak - noise) * .1), fr = (s) => Math.round(s / .03); let seg = [];
  for (let i = 0; i < n; i++) if (r[i] > th) { const l = seg[seg.length - 1]; if (l && i - l[1] < fr(.3)) l[1] = i + 1; else seg.push([i, i + 1]); }
  seg = seg.filter(([x, y]) => y - x >= fr(.12)); const out = [];
  for (const [x, y] of seg) { const l = out[out.length - 1]; if (l && x - l[1] < fr(1.2) && y - l[0] <= fr(14)) l[1] = y; else out.push([x, y]); }
  const fin = []; for (let [x, y] of out) { while (y - x > fr(26)) { let b = x + fr(26), m = 1e9; for (let i = x + fr(15); i < x + fr(26); i++) { let s = 0; for (let k = -3; k <= 3; k++) s += r[i + k] || 0; if (s < m) { m = s; b = i; } } fin.push([x, b]); x = b; } fin.push([x, y]); }
  const pad = fr(.2); return fin.map(([x, y], i) => [Math.max(i ? fin[i - 1][1] : 0, x - pad) * F, Math.min(i < fin.length - 1 ? fin[i + 1][0] : n, y + pad) * F]);
};
/* 받아쓴 낱말 다듬기: 깨진 글자·되풀이 헛글자를 빼고 시간을 차례대로 맞춤 (ws: [[글, 시작, 끝]]) */
DC.capClean = (ws) => {
  let w = ws.map(([t, a, b]) => [t.replace(/\uFFFD/g, ''), a, b]).filter((x) => x[0].trim()); const key = (x) => x[0].replace(/[\s.,!?~]/g, '').toLowerCase();
  for (let n = 1; n <= 6; n++) for (let i = 0; i + n * 2 <= w.length; i++) { let k = 1; while (i + (k + 1) * n <= w.length && w.slice(i, i + n).every((x, j) => key(x) === key(w[i + k * n + j]))) k++; if (k >= (n === 1 ? 4 : 3)) w.splice(i + (k > 4 ? 0 : n), n * (k > 4 ? k : k - 1)); }
  let p = 0; return w.map(([t, a, b]) => { a = Math.max(a, p); b = Math.max(b, a + .05); p = b; return [t, a, b]; });
};
})(globalThis);
