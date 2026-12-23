// 화면 안내 — 실제 화면 위에 밝은 테두리로 네 곳을 차례로 알려 줌
import { $, el, tr, button } from './common.js';
const STEPS = [
  ['.cell.home.mybase', '여기가 우리 본부예요', '우리 땅과 맞닿은 칸이 빛나요. 빛나는 칸을 눌러 노려요.'],
  ['#panel', '여기에 문제가 나와요', '맞히면 그 칸이 우리 땅이 돼요. 틀려도 땅은 줄지 않아요.'],
  ['.cell.star', '별 칸은 3칸이에요', '틀린 풀이를 찾고, 모둠 친구에게 설명하면 차지해요.'],
  ['#top', '점수와 남은 시간이에요', '모둠원이 모두 1문제씩 맞히면 덤으로 1칸을 더 얻어요.'],
];
let box = null, at = 0;
export const guiding = () => !!box;
export function closeGuide() { if (box) { box.remove(); box = null; } }
export function openGuide() {
  closeGuide(); at = 0; box = el('div', 'guide'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', tr('화면 안내')); document.body.appendChild(box); draw();
}
function draw() {
  if (!box) return; const s = STEPS[at], t = $(s[0]); box.textContent = ''; if (!t) { closeGuide(); return; }
  const r = t.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, p = 6, ring = el('div', 'ring');
  ring.style.cssText = 'left:' + (r.left - p) + 'px;top:' + (r.top - p) + 'px;width:' + (r.width + p * 2) + 'px;height:' + (r.height + p * 2) + 'px'; box.appendChild(ring);
  const c = el('div', 'card stack tip'); c.appendChild(el('b', 'small muted num', (at + 1) + ' / ' + STEPS.length)); c.appendChild(el('h2', '', s[1])); c.appendChild(el('p', '', s[2]));
  const a = el('div', 'tipActs'); a.appendChild(button('건너뛰기', 'btn', closeGuide)); const n = button(at === STEPS.length - 1 ? '알겠어요' : '다음', 'btn go', function () { at++; if (at === STEPS.length) closeGuide(); else draw(); }); a.appendChild(n); c.appendChild(a); box.appendChild(c);
  // 설명 상자는 밝은 곳을 가리지 않는 쪽에 놓음
  const w = c.offsetWidth, h = c.offsetHeight, g = 16, big = r.width > W * .3 && r.height > H * .4;
  let x = Math.min(Math.max(r.left + r.width / 2 - w / 2, g), W - w - g), y = r.bottom + g;
  if (big && r.left > w + g) { x = r.left - w - g; y = r.top + r.height / 2 - h / 2; } else if (y + h > H - g) { if (r.top - h - g >= g) y = r.top - h - g; else { x = r.left > W - r.right ? r.left - w - g : r.right + g; y = r.top + r.height / 2 - h / 2; } } // 위아래가 좁으면 옆에 놓음
  c.style.left = Math.max(g, Math.min(x, W - w - g)) + 'px'; c.style.top = Math.max(g, Math.min(y, H - h - g)) + 'px'; n.focus();
}
window.addEventListener('resize', function () { setTimeout(draw, 60); }); // 지도가 새 크기로 바뀐 뒤에 자리를 다시 잡음
document.addEventListener('keydown', function (e) { if (box && e.key === 'Escape') closeGuide(); });
