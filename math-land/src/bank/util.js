// 문제 만들기 도구 — 난수, 표기, 답 꾸러미, 채점
let rng = Math.random;
export const setRng = fn => { rng = fn || Math.random; };
export const rand = () => rng();
export const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
export const pick = arr => arr[Math.floor(rng() * arr.length)];
export const shuffle = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
/* 조건에 맞는 값이 나올 때까지 다시 뽑음 */
export const until = (make, ok) => { for (;;) { const v = make(); if (ok(v)) return v; } };

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
export const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };
/* 약분이 끝난 진분수 */
export const pf = maxD => { let d, n; do { d = ri(2, maxD); n = ri(1, d - 1); } while (gcd(n, d) !== 1); return [n, d]; };
export const r6 = v => Math.round(v * 1e6) / 1e6;
export const won = v => r6(v).toLocaleString('en-US', { maximumFractionDigits: 6 });
/* n/d 를 소수 p 자리까지 반올림 — 자연수 계산이라 0.05 같은 값에서 어긋나지 않음 */
export const roundDiv = (n, d, p) => { const k = 10 ** p; return Math.floor((2 * n * k + d) / (2 * d)) / k; };

export const fr = (n, d) => `<span class="fr"><span class="n">${n}</span><span class="d">${d}</span></span>`;
export const mx = (w, n, d) => `<span class="mx">${w}${fr(n, d)}</span>`;
export const val = (n, d) => { const [a, b] = red(n, d); return b === 1 ? String(a) : fr(a, b); };
export const bl = '<span class="blank">?</span>';
export const PI = '<span class="hint">(원주율 3.14)</span>';
export const KN = { 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔', 9: '구', 10: '십' };

/* 숫자 뒤 조사 (한자음으로 읽은 끝소리에 받침이 있는지로 고름) */
const jong = n => { const s = String(n).replace(/[^0-9]/g, ''); return '013678'.includes(s[s.length - 1]); };
export const eul = n => `${n}${jong(n) ? '을' : '를'}`;
export const iga = n => `${n}${jong(n) ? '이' : '가'}`;
export const gwa = n => `${n}${jong(n) ? '과' : '와'}`;
export const eun = n => `${n}${jong(n) ? '은' : '는'}`;
export const euro = n => { const c = String(n).replace(/[^0-9]/g, '').slice(-1); return `${n}${'036'.includes(c) ? '으로' : '로'}`; };

/* ── 문제 꾸러미 ── */
export const num = (text, v, ...solution) => ({ text, input: { type: 'num' }, answer: { v: r6(v) }, solution });
/* 분수 답. 약분해서 자연수가 되면 숫자 칸 하나로 받음 */
export const frac = (text, n, d, ...solution) => {
  const [a, b] = red(n, d);
  return b === 1 ? num(text, a, ...solution)
    : { text, input: { type: 'frac' }, answer: { n: a, d: b }, solution };
};
/* 고르기. 첫 보기가 정답이고 화면에는 섞어서 냄 */
export const choice = (text, options, ...solution) => {
  const mixed = shuffle(options.map((t, i) => ({ t, i })));
  return { text, input: { type: 'choice', options: mixed.map(o => o.t) }, answer: { i: mixed.findIndex(o => o.i === 0) }, solution };
};
/* 수상한 풀이. truth 와 wrong 은 줄 수가 같고, 처음 달라지는 줄이 정답임 */
export const bug = (text, truth, wrong, reasons, final) => {
  const line = truth.findIndex((t, i) => t !== wrong[i]);
  const mixed = shuffle(reasons.map((t, i) => ({ t, i })));
  return {
    text, input: { type: 'bug', lines: wrong, reasons: mixed.map(o => o.t) },
    answer: { line, reason: mixed.findIndex(o => o.i === 0) },
    solution: [`${line + 1}번째 줄이 틀렸어요. ${reasons[0]}`, ...truth.map((t, i) => `${i + 1}. ${t}`)],
    truth, final,
  };
};

/* ── 채점 ── */
/* 전각 숫자, 쉼표, 빈칸을 정리해 수로 바꿈. 수가 아니면 null */
export function parseNum(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string' || raw.length > 20) return null;
  const s = raw.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/．/g, '.').replace(/[,，\s]/g, '');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
const near = (a, b) => Math.abs(a - b) < 1e-6;
export function grade(p, resp) {
  const r = resp || {}, a = p.answer, isIdx = v => Number.isInteger(v) && v >= 0;
  if (p.input.type === 'num') { const v = parseNum(r.v); return v === null ? 'invalid' : near(v, a.v) ? 'right' : 'wrong'; }
  if (p.input.type === 'frac') {
    const n = parseNum(r.n), d = parseNum(r.d);
    if (n === null || !d) return 'invalid';
    return near(n * a.d, a.n * d) ? 'right' : 'wrong';
  }
  if (p.input.type === 'choice') return !isIdx(r.i) ? 'invalid' : r.i === a.i ? 'right' : 'wrong';
  if (!isIdx(r.line) || !isIdx(r.reason)) return 'invalid';
  return r.line === a.line && r.reason === a.reason ? 'right' : 'wrong';
}
