/* 견본 작품 「포도주스 맛의 비밀」: scenes.js 의 그림을 실제 편집 프로젝트로 짬. 장면은 배경음악 박자(0.6초)에 맞춤 */
(function (G) {
'use strict';
const DC = G.DC, INK = '#120a12', hard = (x = 8, y = 10) => ({ on: true, color: INK, op: 1, x, y, blur: 0 }), line = (w) => ({ on: true, color: INK, w });
DC.SAMPLE = { name: '포도주스 맛의 비밀', len: 34.8 };
const z = (k, e) => DC.en ? e : k; // 글자 크기: 영어는 글이 길어 조금 작게
/* 글자 모양 */
const Y = {
  big: (color, size) => ({ font: 'Bagel Fat One', size, color, stroke: line(26), shadow: hard(10, 14), ls: 2 }),
  tag: (color = '#ffffff', bg = INK) => ({ font: 'Jua', size: z(66, 56), color, box: { on: true, color: bg, op: 1, pad: 24, r: 18 } }),
  note: { font: 'Jua', size: z(76, 58), color: INK },
  cap: { font: 'Jua', size: 60, color: '#ffffff', stroke: line(12) },
};
DC.sample = async (A, home, b, im) => {
  const stop = () => { if (b.signal.aborted) throw new DOMException('', 'AbortError'); }, snd = {}, play = Promise.all([['bgm', 'walk'], ...['pop', 'whoosh', 'boing', 'drop', 'slide', 'roll', 'thud', 'correct', 'tada'].map((x) => ['sfx', x])].map(async ([k, id]) => { snd[id] = 0; snd[id] = [await DC.makeSound(k, id), k]; }));
  play.catch(() => {}); // 소리는 그림과 동시에 만듦
  const F = await DC.sampleFiles(im, (p, t) => b.set(p * .92, t), stop); b.set(.94, '배경음악 연주하는 중'); await play; stop();
  b.close(); home.create({ ratio: '16:9', name: DC.SAMPLE.name }); const P = A.P, M = {};
  for (const k in F) { M[k] = await DC.Media.add(F[k]); A.saveMedia(M[k]); } for (const id in snd) { const [f, k] = snd[id]; M[id] = await DC.Media.add(f, { extra: { kind: k, snd: k + ':' + id } }); A.saveMedia(M[id]); } if (A.P !== P) return;
  /* 화면 좌표는 1920×1080 점으로 적음 */
  const at = (x, y) => ({ x: x / 1920 - .5, y: y / 1080 - .5 }), an = (i, o, l) => ({ ...(i ? { in: { id: i[0], dur: i[1] } } : {}), ...(o ? { out: { id: o[0], dur: o[1] } } : {}), ...(l ? { loop: { id: l[0], sp: l[1] || 1 } } : {}) }), kf = (p, ...v) => ({ [p]: v.map(([t, n, e]) => ({ t, v: n, e: e || 'smooth' })) });
  const on = (tr, c) => { tr.clips.push(c); return c; }, V = () => DC.addTrack(P, 'visual');
  const pic = (tr, k, s, e, x, y, high, o = {}) => { const m = M[k], q = Math.min(1920 / m.w, 1080 / m.h); return on(tr, A.clipOf(m, { start: s, dur: e - s, ...at(x, y), scale: high / (m.h * q), ...o })); };
  const say = (tr, s, a, e, x, y, t, o = {}) => on(tr, DC.newClip('text', { start: a, dur: e - a, ...at(x, y), ...o, text: { bold: false, align: 'center', ls: 0, lh: 1.2, ...DC.clone(t), s } }));
  const stk = (tr, id, a, e, x, y, scale, o = {}, c) => { const S = DC.ST[id]; return on(tr, DC.newClip('sticker', { start: a, dur: e - a, ...at(x, y), scale, sticker: { id, c: c || S.c.slice() }, ...o })); };

  /* 바탕: 여섯 장면 */
  const main = DC.main(P).clips, S = [['b1', 0, 4.8, 'circle', .6], ['b2', 4.8, 12, 'whip', .4], ['b3', 12, 15.6, 'zoomin', .5], ['lab', 15.6, 22.8, 'cover', .5], ['b5', 22.8, 30, 'pushu', .5], ['b6', 30, 34.8]]; for (const [k, s, e, id, d] of S) main.push(A.clipOf(M[k], { start: s, dur: e - s, ...(id ? { trans: { id, dur: d } } : {}) }));
  const obj = V(), obj2 = V(), me = V(), t1 = V(), t2 = V(), t3 = V(), top = V(), ans = V(), cap = V();

  /* 1. 제목 */
  pic(me, 'me', .3, 4.5, 1510, 600, 870, { kf: kf('y', [0, 1.15, 'back'], [.75, 600 / 1080 - .5]), rot: 3, anim: an(null, ['down', .3]) });
  pic(obj, 'grape', 1.2, 4.5, 215, 850, 390, { rot: -14, anim: an(['pop', .45], ['zoomout', .25], ['sway', .5]) });
  say(t1, '포도주스', .6, 4.5, 620, 320, Y.big('#dda6ff', z(280, 192)), { rot: -4, anim: an(['t-drop', .9], ['up', .3]) });
  say(t2, '맛의 비밀', 1.2, 4.5, 632, 590, Y.big('#ffffff', z(215, 240)), { rot: -4, anim: an(['t-pop', .7], ['up', .3]) });
  say(t3, '6학년 수학 · 비와 비율', 2.4, 4.5, 700, 835, { ...Y.tag(INK, '#ffd84a'), size: 72 }, { rot: -4, anim: an(['wipe', .35], ['fade', .25]) });

  /* 2. 두 주스 비교 */
  pic(obj, 'ga', 5.4, 11.8, 420, 752, 348, { anim: an(['drop', .6], ['left', .25]) }); pic(obj2, 'na', 7.2, 11.8, 1330, 680, 510, { anim: an(['drop', .6], ['right', .25]) });
  say(t1, '가  원액 1컵, 물 2컵', 5.7, 11.8, 420, 490, Y.tag(), { anim: an(['pop', .35], ['fade', .2]) }); say(t2, '나  원액 2컵, 물 8컵', 7.5, 11.8, 1330, 340, Y.tag(), { anim: an(['pop', .35], ['fade', .2]) });
  say(t3, '주스 두 가지', 5.1, 9.3, 960, 160, Y.big('#ffffff', 140), { rot: -2, anim: an(['t-pop', .6], ['up', .2]) }); say(t3, '어느 쪽이 더 진할까?', 9.6, 11.8, 960, 160, Y.big('#ffd84a', 150), { rot: -2, anim: an(['stamp', .4], ['up', .2]) });

  /* 3. 생각할 시간 */
  pic(me, 'me', 12.3, 15.35, 960, 690, 540, { anim: an(['up', .4], ['zoomout', .2], ['beat', 1.05]) });
  say(t1, '가', 12.6, 15.35, 330, 540, Y.big('#dda6ff', 400), { rot: -8, anim: an(['left', .4], ['zoomout', .2], ['sway', .8]) }); say(t2, '나', 12.6, 15.35, 1590, 540, Y.big('#9adcf7', 400), { rot: 8, anim: an(['right', .4], ['zoomout', .2], ['sway', .8]) });
  say(t3, '3', 12.6, 15.6, 960, 225, { ...Y.big('#ffffff', 310), dyn: 'down' }, { anim: an(['pop', .3]) });

  /* 4. 섞기 실험(영상) */
  say(t1, '가', 15.95, 22.5, 500, 975, { ...Y.tag(), size: 84 }, { anim: an(['pop', .3], ['fade', .2]) }); say(t2, '나', 15.95, 22.5, 1310, 975, { ...Y.tag(), size: 84 }, { anim: an(['pop', .3], ['fade', .2]) });
  say(t3, '진하다!', 20.4, 22.5, 500, 430, Y.big('#ffd84a', 140), { rot: -6, anim: an(['stamp', .35], ['fade', .2], ['beat', 1.05]) }); say(top, '연하다', 21, 22.5, 1300, 590, Y.big('#ffffff', 140), { rot: 5, anim: an(['stamp', .35], ['fade', .2]) });

  /* 5. 비율로 확인 */
  say(t3, '비율 = 비교하는 양 ÷ 기준량', 23.4, 29.7, 760, 130, { ...Y.note, size: 88, box: { on: true, color: '#ffe95c', op: 1, pad: 18, r: 6 } }, { anim: an(['wipe', .6], ['fade', .2]) });
  pic(obj, 'half', 24.6, 29.7, 450, 525, 560, { rot: -2, anim: an(['up', .4], ['down', .25]) }); pic(obj2, 'quarter', 25.8, 29.7, 1080, 525, 560, { rot: 2, anim: an(['up', .4], ['down', .25]) });
  say(t1, '가  원액 1 ÷ 물 2', 24.9, 29.7, 450, 868, Y.note, { anim: an(['t-type', .5], ['fade', .2]) }); say(t2, '나  원액 2 ÷ 물 8', 26.1, 29.7, 1080, 868, Y.note, { anim: an(['t-type', .5], ['fade', .2]) });
  say(top, '>', 27.6, 29.7, 765, 520, { font: 'Jua', size: 300, color: '#ff5a4a', stroke: line(16) }, { anim: an(['stamp', .4], ['fade', .2], ['beat', 1.05]) });
  pic(me, 'me', 23.7, 29.7, 1632, 700, 570, { anim: an(['right', .5], ['right', .3]) }); stk(ans, 'ans', 28.2, 29.7, 235, 300, .52, { rot: -10, anim: an(['stamp', .35], ['fade', .2]) }, ['#ff5a4a', '#ffffff']);

  /* 6. 정리 */
  pic(me, 'me', 30.3, 34.8, 1465, 640, 800, { anim: an(['up', .5], null, ['jump', 1.3]) });
  say(t3, '오늘의 정리', 30.6, 34.8, 620, 235, { ...Y.tag(INK, '#ffd84a'), size: 76 }, { rot: -3, anim: an(['pop', .35]) });
  say(t1, '양이 달라도', 31.2, 34.8, 620, 450, Y.big('#ffffff', z(170, 112)), { rot: -3, anim: an(['t-pop', .6]) }); say(t2, '비율로 비교!', 31.8, 34.8, 630, 680, Y.big('#ffd84a', z(195, 138)), { rot: -3, anim: an(['t-pop', .6]) });
  on(top, DC.newClip('fx', { fx: { id: 'confetti' }, start: 31.8, dur: 3, rw: .5, rh: .5 }));

  /* 자막 */
  for (const [s, e, x] of [[5.1, 7.1, '포도 원액에 물을 섞어 주스를 만들었어요'], [7.3, 9.4, '나 주스는 양이 훨씬 많네요'], [9.6, 11.8, '진한 맛은 어느 쪽일까요?'], [12.5, 15.3, '마음속으로 하나를 골라 보세요'], [16, 17, '원액을 먼저 넣고'], [17.1, 19.6, '물을 부어 섞으면?'], [20.4, 22.5, '색이 다르네요!'], [23.4, 25.5, '물의 양을 기준으로 비율을 구해요'], [25.8, 27.5, '2 ÷ 8은 4분의 1과 같아요'], [27.6, 29.7, '2분의 1이 더 크니까 가 주스가 더 진해요'], [31.5, 34.5, '다음 시간에는 백분율을 알아봐요']]) on(cap, DC.newClip('text', { cap: true, start: s, dur: e - s, ...at(960, 1002), text: { align: 'center', ls: 0, lh: 1.25, maxW: .86, bold: false, ...DC.clone(Y.cap), s: x } }));

  /* 소리 */
  DC.place(P, A.clipOf(M.walk, { start: 0, dur: DC.SAMPLE.len, loop: true, vol: .7, fadeIn: .2, fadeOut: 2 }));
  for (const [id, s, v] of [['boing', .3, .5], ['pop', 1.2, .7], ['pop', 2.4, .7], ['whoosh', 4.6, .6], ['thud', 5.65, .6], ['thud', 7.45, .6], ['pop', 9.6, .8], ['whoosh', 11.8, .6], ['pop', 12.6, .8], ['pop', 13.6, .8], ['pop', 14.6, .8], ['roll', 13.48, .45], ['drop', 16, .9], ['slide', 17.3, .35], ['drop', 17.7, .7], ['drop', 18.5, .7], ['drop', 19.2, .6], ['thud', 20.55, .6], ['thud', 21.15, .5], ['whoosh', 22.6, .6], ['pop', 24.6, .7], ['pop', 25.8, .7], ['correct', 27.6, .6], ['whoosh', 29.8, .6], ['tada', 31.8, .5]]) DC.place(P, A.clipOf(M[id], { start: s, vol: v }));
  DC.cleanTracks(P); P.markers = S.slice(1).map((x) => x[1]);
};
})(globalThis);
