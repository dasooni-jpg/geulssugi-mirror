/* 단원 차례와 이름표 */
export const ORDER = ['k0','k1','k2','k3','km','k4','k5','k6','m1','m2','m3','m4','m5','m6','s1','s2','s3','s4','o1','o2','o3'];
export const label = u => typeof u.no === 'number' ? `${u.subj} ${u.no}단원` : `${u.subj} ${u.no} 단원`;
