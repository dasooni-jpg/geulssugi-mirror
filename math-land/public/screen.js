// 전체 화면과 가로 화면
import { el, tr, button, store } from './common.js';
const doc = document, root = doc.documentElement, now = () => doc.fullscreenElement || doc.webkitFullscreenElement;
export const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
export async function goFull() { // 전체 화면이 되면 가로로 고정함 (되는 기기만)
  try { if (!now()) await (root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen()); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { /* 막힌 기기에서는 그대로 씀 */ }
}
export function fullButton(b) {
  if (!canFull) { b.hidden = true; return; } // 아이폰처럼 전체 화면이 없는 기기
  const mark = function () { b.textContent = tr(now() ? '전체 화면 끄기' : '전체 화면'); };
  b.onclick = function () { if (now()) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); else goFull(); };
  doc.addEventListener('fullscreenchange', mark); doc.addEventListener('webkitfullscreenchange', mark); mark();
}
export const touch = () => window.matchMedia('(pointer: coarse)').matches;
/* 태블릿을 세로로 들면 돌려 달라고 알림. 돌릴 수 없는 기기는 세로로도 할 수 있음 */
export function askLandscape() {
  if (doc.getElementById('rotate') || store.get('sessionStorage', 'mathland-tall')) return;
  const box = el('div', 'rotate'), card = el('div', 'card stack'); box.id = 'rotate';
  card.appendChild(el('div', 'pad-icon')); card.appendChild(el('h2', '', '기기를 가로로 돌려 주세요')); card.appendChild(el('p', '', '지도와 문제를 나란히 볼 수 있어요.'));
  card.appendChild(button('세로로 그냥 하기', 'btn wide', function () { store.set('sessionStorage', 'mathland-tall', 1); box.remove(); })); box.appendChild(card); doc.body.appendChild(box);
}
