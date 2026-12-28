/* 문제집형 추가 유형 검사: node tests/plus.cjs   (N=뽑는 횟수, 처음 값 30)
   풀이에 적힌 식을 모두 다시 계산하고, 정답·보기·틀린 줄이 앞뒤가 맞는지, 글이 겹치던 자리가 없어졌는지 봄 */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), N = Number(process.env.N) || 30, url = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const run = async g => {
    const p = await b.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.goto(url);
    const r = await p.evaluate(([g, N]) => {
      const bad = {}, add = (k, id, t) => { const s = bad[k] = bad[k] || new Map(); if (!s.has(id)) s.set(id, String(t).slice(0, 220)); };
      const strip = h => String(h).replace(/<svg[\s\S]*?<\/svg>/g, '▣').replace(/<span class="mx">(\d+)<span class="fr"><span class="n">(\d+)<\/span><span class="d">(\d+)<\/span><\/span><\/span>/g, '($1+$2/$3)').replace(/<span class="fr"><span class="n">([^<]*)<\/span><span class="d">([^<]*)<\/span><\/span>/g, '($1/$2)').replace(/<br>/g, ' / ').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
      const ev = s => { s = s.replace(/,(?=\d{3})/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'); if (!/^[\d.()+\-*/ ]+$/.test(s) || !/\d/.test(s)) return null; try { return Function('return ' + s)(); } catch { return null; } };
      let eqs = 0;
      const wrong = line => {
        if (/ : /.test(line) || /^['㉠-㉤]/.test(line) || /◎/.test(line)) return false; // 비례식, 틀린 말 인용, 약속한 기호
        const part = line.replace(/\([^()\d]*\)/g, '').split('=');
        for (let i = 0; i + 1 < part.length; i++) {
          let l = (part[i].match(/[\d.,()+\-−×÷/ ]+$/) || [''])[0].trim(); const r = (part[i + 1].match(/^[\d.,()+\-−×÷/ ]+/) || [''])[0].trim().replace(/[ (,.]+$/, '');
          if (/…/.test(part[i + 1])) continue; while ((l.match(/\)/g) || []).length > (l.match(/\(/g) || []).length) l = l.replace(/^[^)]*\)/, '').trim(); if (/^[+\-−×÷]/.test(l)) continue;
          const x = ev(l.replace(/^[)., ]+/, '')), y = ev(r); if (x != null && y != null) { eqs++; if (Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(x))) return true; }
        } return false;
      };
      const out = { types: 0, problems: 0, slots: 0, kinds: {}, dup: [] }, norm = m => strip(m.text + (m.input.type === 'bug' ? m.input.lines.join(' ') : '')).replace(/▣/g, '').replace(/\d+([.,]\d+)*/g, '#').replace(/(지우|민서|하은|서준|도윤|예린|수아|현우|유나|태호|다온|시우|채원|준호|소미|건우|민수|지혜|수빈|민준|서연|유진)/g, '@').replace(/\s+/g, '');
      for (const u of BANK.UNITS.filter(u => u.grade === g)) for (const t of u.topics) for (const k of ['basic', 'hard', 'top', 'bug']) {
        const own = new Map(), n = BANK.typeCount(t.id, k); out.slots += n; out.kinds[k] = (out.kinds[k] || 0) + n;
        for (let y = 0; y < n; y++) {
          const plus = BANK.isPlusType(t.id, k, y), id = [t.id, k, y].join(' '); if (plus) out.types++;
          for (let r = 0; r < (plus ? N : 6); r++) {
            let m; try { m = BANK.makeProblem(t.id, k, y); } catch (e) { add('만들지 못함', id, e.message); break; }
            const key = norm(m); if (own.has(key) && own.get(key) !== y) { if (!out.dup.some(d => d[0] === id)) out.dup.push([id, own.get(key), key.slice(0, 80)]); } else own.set(key, y);
            if (![m.text, ...m.solution, ...(m.input.options || []), ...(m.input.lines || []), ...(m.input.reasons || [])].every(x => typeof x === 'string')) add('글자가 아님(학습지가 만들어지지 않음)', id, JSON.stringify(m.input).slice(0, 80));
            if (/NaN|undefined/.test(m.text + m.solution)) add('그림에 이상한 수', id, strip(m.text));
            if (!plus) continue; out.problems++;
            const q = m.input, a = m.answer, sol = m.solution.map(strip), text = strip(m.text), all = [text, ...sol, ...(q.options || []).map(strip), ...(q.lines || []).map(strip), ...(q.reasons || []).map(strip)].join(' | ');
            if (/NaN|undefined|Infinity|null|\[object|\d\.\d{5,}(?![\d…])|− ?−|= ?−\d/.test(all)) add('이상한 수', id, all.match(/.{0,60}(NaN|undefined|Infinity|null|\[object|\d\.\d{5,}(?![\d…])|− ?−|= ?−\d).{0,60}/)[0]);
            if (/니다\.?입니다|  /.test(all)) add('어색한 말', id, all);
            for (const l of sol) if (wrong(l)) add('식이 틀림', id, l);
            if (q.type === 'num' || q.type === 'frac') {
              const v = q.type === 'num' ? a.v : a.n / a.d; if (!(v > 0) && !(v === 0 && t.id === 'g526c')) add('정답 값', id, v + ' ' + text);
              if (q.type === 'frac' && (a.n % 1 || a.d % 1 || a.d < 2)) add('분수 정답', id, JSON.stringify(a));
              const nums = (sol.join(' ').replace(/,(?=\d{3})/g, '').match(/\d+(\.\d+)?/g) || []).map(Number), w = Math.floor(a.n / a.d), g2 = (x, y) => y ? g2(y, x % y) : x, gg = q.type === 'frac' ? g2(a.n, a.d) : 1;
              if (q.type === 'num' ? !nums.some(x => Math.abs(x - v) < 1e-6) : !(sol.join(' ').includes(`(${a.n}/${a.d})`) || sol.join(' ').includes(`(${w}+${a.n % a.d}/${a.d})`) || sol.join(' ').includes(`(${a.n / gg}/${a.d / gg})`))) add('풀이에 정답이 없음', id, JSON.stringify(a) + sol.at(-1));
            } else if (q.type === 'choice') {
              if (q.options.length < 3 || new Set(q.options.map(strip)).size !== q.options.length || !q.options[a.i]) add('보기', id, q.options.map(strip).join(' / '));
            } else {
              const L = q.lines.map(strip), R = q.reasons.map(strip); if (R.length !== 4 || new Set(R).size !== 4 || !R[a.reason]) add('까닭 보기', id, R.join(' / '));
              if (!L[a.line] || !sol[0].includes(R[a.reason])) add('틀린 줄', id, L.join(' / '));
              const right = sol.slice(1); if (right.length) { if (right[a.line] === L[a.line]) add('틀린 줄이 바른 줄과 같음', id, L[a.line]); for (let i = 0; i < a.line; i++) if (right[i] !== L[i]) add('앞줄이 다름', id, L[i]); if (right.at(-1) === L.at(-1)) add('끝이 바른 답과 같음', id, L.at(-1)); }
            }
          }
        }
      }
      out.eqs = eqs; out.bad = Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [...v]])); return out;
    }, [g, N]);
    r.err = err; return r;
  };
  const res = await Promise.all([3, 4, 5, 6].map(run)); await b.close(); const sum = k => res.reduce((s, r) => s + r[k], 0); let fail = 0;
  for (const r of res) { for (const e of r.err) { fail++; console.log('오류', e); } for (const k in r.bad) { fail += r.bad[k].length; console.log(`## ${k} ${r.bad[k].length}`); r.bad[k].slice(0, 15).forEach(x => console.log('  ' + x.join(' | '))); } fail += r.dup.length; if (r.dup.length) { console.log(`## 글이 겹치는 유형 ${r.dup.length}`); r.dup.slice(0, 15).forEach(x => console.log('  ' + x.join(' | '))); } }
  console.log(`새 유형 ${sum('types')}개, 뽑은 문제 ${sum('problems')}개, 다시 계산한 식 ${sum('eqs')}개, 전체 유형 ${sum('slots')}개, 어긋남 ${fail}`);
  res.forEach((r, i) => console.log(`${i + 3}학년`, JSON.stringify(r.kinds))); process.exit(fail ? 1 : 0);
})();
