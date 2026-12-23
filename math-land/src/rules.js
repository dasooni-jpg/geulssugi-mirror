// 게임 규칙 숫자 — 바꾸고 싶은 값은 모두 여기에 있음 (시간 단위: 초)
export const RULES = {
  minutes: 15, minuteChoices: [5, 10, 15, 20],   // 한 판 시간(분)
  teams: 6, teamMin: 2, teamMax: 6,              // 모둠 수
  maxPlayers: 40,                                // 방 인원
  extendMinutes: 3,                              // '3분 더하기'
  protectSec: 20,                                // 새로 차지한 칸을 지켜 주는 시간
  restSec: 10,                                   // 틀린 뒤 쉬는 시간
  starValue: 3,                                  // ⭐ 칸 하나를 몇 칸으로 셀지
  awaySec: 15,                                   // 연결이 끊긴 학생의 자리를 비워 주기까지
  nameMax: 8,                                    // 별명 글자 수
  restMinutes: 30,                               // 이 시간 동안 아무도 조작하지 않으면 모든 화면의 연결을 끊음 (켜 둔 탭 때문에 요금이 쌓이지 않게)
  roomIdleHours: 2,                              // 마지막 활동 뒤 방을 지우기까지
  comebackSec: 180,                              // '역전 시간'을 켰을 때, 끝나기 전 이만큼 동안 칸이 가장 적은 모둠은 정답마다 1칸 더
  botSec: [16, 30], botRight: .75,               // 연습 로봇이 한 문제를 푸는 시간과 맞힐 확률
  reviewTopics: 3,                               // 끝나고 다시 볼 주제 수
};
export const W = 12, H = 9;                       // 지도 크기

/* 모둠 수별 본부와 ⭐ 자리 (칸 번호 = 줄 × 12 + 칸).
   실력이 같은 가상 모둠끼리 수백 판을 돌려, 자리 때문에 유리하거나 불리하지 않게 정함 */
export const LAYOUT = {
  2: { base: [31, 76], star: [8, 14, 41, 44, 63, 66, 93, 99] },
  3: { base: [21, 42, 90], star: [1, 6, 26, 29, 35, 51, 103, 107] },
  4: { base: [26, 33, 74, 81], star: [19, 29, 37, 44, 63, 70, 78, 88] },
  5: { base: [15, 19, 49, 82, 90], star: [1, 8, 17, 41, 63, 68, 99, 101] },
  6: { base: [21, 28, 37, 70, 79, 86], star: [5, 42, 44, 46, 61, 63, 65, 102] },
};
export const around = c => {
  const x = c % W, y = Math.floor(c / W), r = [];
  if (y > 0) r.push(c - W);
  if (x > 0) r.push(c - 1);
  if (x < W - 1) r.push(c + 1);
  if (y < H - 1) r.push(c + W);
  return r;
};
export const dist = (a, b) => Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W));
