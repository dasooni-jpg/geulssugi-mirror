// 문제 은행 입구 — 단원 목록과 문제 만들기
import { GRADE3, FACTS3 } from './grade3.js';
import { GRADE4, FACTS4 } from './grade4.js';
import { GRADE5 } from './grade5.js';
import { TERM1 } from './term1.js';
import { TERM2, FACTS } from './term2.js';
import { MORE3 } from './more3.js';
import { MORE4 } from './more4.js';
import { MORE5 } from './more5.js';
import { MORE6 } from './more6.js';
export { grade, setRng, parseNum, fr, mx } from './util.js';

const ALL = [...GRADE3, ...GRADE4, ...GRADE5, ...TERM1, ...TERM2];
/* '○○에 대한 설명' 고르기에 쓰는 문장 모음 (검사에서 씀) */
export const ALL_FACTS = [...Object.values(FACTS), ...Object.values(FACTS3), ...Object.values(FACTS4)];
export const UNITS = ALL.map(u => ({ id: u.id, grade: u.grade || 6, term: u.term, no: u.no, name: u.name, topics: u.topics.map(t => ({ id: t.id, name: t.name })) }));
const GEN = new Map(ALL.flatMap(u => u.topics.map(t => [t.id, t])));
export const KINDS = ['basic', 'hard', 'bug'];
export const topicName = id => GEN.get(id)?.name || '';
export const isTopic = id => GEN.has(id);

/* 추가 유형. 유형 번호 0 은 처음부터 있던 것, 1부터가 more*.js 의 것 */
export const MORE = { ...MORE3, ...MORE4, ...MORE5, ...MORE6 };
const extra = (id, kind) => (MORE[id] ? { basic: [MORE[id][0]], hard: [MORE[id][1]] }[kind] || [] : []);
export const typeCount = (id, kind) => 1 + extra(id, kind).length;

export function makeProblem(topicId, kind, type = 0) {
  const t = GEN.get(topicId);
  if (!t || !KINDS.includes(kind)) throw new Error('없는 주제예요');
  return { topic: topicId, kind, type, ...(type ? extra(topicId, kind)[type - 1] : t[kind])() };
}
/* 학생에게 보내도 되는 것만 골라 담음 (정답·풀이 제외) */
export const publicProblem = p => ({ topic: p.topic, topicName: topicName(p.topic), kind: p.kind, text: p.text, input: p.input });
