// 문제 은행 입구 — 단원 목록과 문제 만들기
import { TERM1 } from './term1.js';
import { TERM2 } from './term2.js';
export { grade, setRng, parseNum } from './util.js';

const ALL = [...TERM1, ...TERM2];
export const UNITS = ALL.map(u => ({ id: u.id, term: u.term, no: u.no, name: u.name, topics: u.topics.map(t => ({ id: t.id, name: t.name })) }));
const GEN = new Map(ALL.flatMap(u => u.topics.map(t => [t.id, t])));
export const KINDS = ['basic', 'hard', 'bug'];
export const topicName = id => GEN.get(id)?.name || '';
export const isTopic = id => GEN.has(id);

export function makeProblem(topicId, kind) {
  const t = GEN.get(topicId);
  if (!t || !KINDS.includes(kind)) throw new Error('없는 주제예요');
  return { topic: topicId, kind, ...t[kind]() };
}
/* 학생에게 보내도 되는 것만 골라 담음 (정답·풀이 제외) */
export const publicProblem = p => ({ topic: p.topic, topicName: topicName(p.topic), kind: p.kind, text: p.text, input: p.input });
