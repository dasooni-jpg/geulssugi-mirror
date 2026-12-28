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
import { TOP3 } from './top3.js';
import { TOP4 } from './top4.js';
import { TOP5 } from './top5.js';
import { TOP6 } from './top6.js';
import { R3A } from './r3a.js';
import { R3B } from './r3b.js';
import { R3C } from './r3c.js';
import { R3D } from './r3d.js';
import { R4A } from './r4a.js';
import { R4B } from './r4b.js';
import { R4C } from './r4c.js';
import { R4D } from './r4d.js';
import { R5A } from './r5a.js';
import { R5B } from './r5b.js';
import { R5C } from './r5c.js';
import { R5D } from './r5d.js';
import { R6A } from './r6a.js';
import { R6B } from './r6b.js';
import { R6C } from './r6c.js';
import { R6D } from './r6d.js';
import { R7A } from './r7a.js';
import { R7B } from './r7b.js';
import { R7C } from './r7c.js';
import { R7D } from './r7d.js';
import { R8A } from './r8a.js';
import { R8B } from './r8b.js';
import { R8C } from './r8c.js';
import { R8D } from './r8d.js';
import { R9A } from './r9a.js';
import { R9B } from './r9b.js';
import { R9C } from './r9c.js';
import { R9D } from './r9d.js';
export { grade, setRng, parseNum, fr, mx } from './util.js';

const ALL = [...GRADE3, ...GRADE4, ...GRADE5, ...TERM1, ...TERM2];
/* '○○에 대한 설명' 고르기에 쓰는 문장 모음 (검사에서 씀) */
export const ALL_FACTS = [...Object.values(FACTS), ...Object.values(FACTS3), ...Object.values(FACTS4)];
export const UNITS = ALL.map(u => ({ id: u.id, grade: u.grade || 6, term: u.term, no: u.no, name: u.name, topics: u.topics.map(t => ({ id: t.id, name: t.name })) }));
const GEN = new Map(ALL.flatMap(u => u.topics.map(t => [t.id, t])));
export const KINDS = ['basic', 'hard', 'bug'];
export const topicName = id => GEN.get(id)?.name || '';
export const isTopic = id => GEN.has(id);

/* 추가 유형. 유형 번호 0 은 처음부터 있던 것, 1부터가 more*.js 의 것. 최고 난도(top)는 top*.js 의 것이 0번 */
export const MORE = { ...MORE3, ...MORE4, ...MORE5, ...MORE6 };
export const TOP = { ...TOP3, ...TOP4, ...TOP5, ...TOP6 };
export const ALL_KINDS = ['basic', 'hard', 'top', 'bug'];
/* 추가 회차. 회차마다 주제별 [기본, 심화, 최고 난도] 한 벌. 새 회차는 이 배열 끝에 붙임 (앞 번호가 바뀌면 저장해 둔 학습지의 유형 번호가 어긋남) */
export const ADD = [{ ...R3A, ...R3B, ...R3C, ...R3D }, { ...R4A, ...R4B, ...R4C, ...R4D }, { ...R5A, ...R5B, ...R5C, ...R5D }, { ...R6A, ...R6B, ...R6C, ...R6D }, { ...R7A, ...R7B, ...R7C, ...R7D }, { ...R8A, ...R8B, ...R8C, ...R8D }, { ...R9A, ...R9B, ...R9C, ...R9D }];
const more = (id, k) => ADD.map(r => r[id][k]);
const LIST = new Map([...GEN].map(([id, t]) => [id, { basic: [t.basic, MORE[id][0], ...more(id, 0)], hard: [t.hard, MORE[id][1], ...more(id, 1)], top: [TOP[id], ...more(id, 2)], bug: [t.bug] }]));
export const typeCount = (id, kind) => LIST.get(id)[kind].length;

export function makeProblem(topicId, kind, type = 0) {
  const make = LIST.get(topicId)?.[kind]?.[type];
  if (!make) throw new Error('없는 주제예요');
  return { topic: topicId, kind, type, ...make() };
}
/* 학생에게 보내도 되는 것만 골라 담음 (정답·풀이 제외) */
export const publicProblem = p => ({ topic: p.topic, topicName: topicName(p.topic), kind: p.kind, text: p.text, input: p.input });
