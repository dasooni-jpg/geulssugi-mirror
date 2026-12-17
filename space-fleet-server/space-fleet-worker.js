/*
 * 별빛 함대 개척전 — 방 서버 + 게임 화면 (Cloudflare Worker + Durable Object)
 * ─────────────────────────────────────────────────────────────────────────
 * ★ 이 파일은 build.mjs 가 자동으로 만든 완성본임. 직접 고치지 말 것. ★
 *   규칙은 space-fleet/game.js, 화면은 space-fleet/index.html,
 *   서버 뼈대는 space-fleet-server/worker.template.js 를 고친 뒤
 *   "node space-fleet-server/build.mjs" 로 다시 만듦.
 *
 * 하는 일
 *   - 주소 첫 화면(/) 에 게임 화면을 보여 줌 → 이 주소 하나로 교사·학생 모두 접속
 *   - 방 번호 6자리마다 Durable Object 하나가 두 반의 대결을 실시간으로 진행
 *
 * 배포: 같은 폴더의 wrangler.toml 과 함께  npx wrangler deploy
 *       (자세한 순서는 1-읽어보세요.txt)
 * 확인: https://<주소>/api/health 에서 {"ok":true,...} 가 보이면 성공
 *
 * 개인정보: 반 이름, 모둠 번호, 우주선 이름(별명)만 주고받음.
 *           실명·사진·연락처는 받지도 저장하지도 않음. 방은 6시간 쓰지 않으면 지워짐.
 */

/*
 * 별빛 함대 개척전 — 게임 규칙 엔진
 * ─────────────────────────────────────────────
 * 이 파일 하나를 방 서버(Cloudflare Durable Object)와
 * 화면의 "혼자 체험" 모드가 함께 씀. 규칙을 고칠 때는 이 파일만 고침.
 *
 * 흐름: 대기실(lobby) → 준비(prep: 문제풀이·우주선 조립·기지 방어) → 전투(battle) → 결과(result)
 *
 * 개인정보: 반 이름·우주선 이름(별명)·모둠 번호만 다룸. 실명·사진·연락처는 받지 않음.
 */
(function (root) {
  'use strict';

  const RES = ['m', 'e', 'p', 'c'];
  const RES_NAME = { m: '금속', e: '에너지', p: '승무원', c: '크리스탈' };
  const RES_ICON = { m: '🔩', e: '⚡', p: '👩‍🚀', c: '💎' };
  const SUBJECT_RES = { 수학: 'm', 과학: 'e', 사회: 'p' };
  const SIDES = ['A', 'B'];
  const other = (s) => (s === 'A' ? 'B' : 'A');

  /* ── 우주선 부품표 (교사 설정의 '고급'에서 숫자를 바꿀 수 있음) ── */
  const DATA = {
    hulls: {
      scout:      { name: '정찰정', cost: { m: 2 },       slots: 2, hp: 20, spd: 3 },
      cruiser:    { name: '순양함', cost: { m: 4, p: 1 }, slots: 4, hp: 40, spd: 2 },
      battleship: { name: '전함',   cost: { m: 6, p: 2 }, slots: 6, hp: 70, spd: 1 },
    },
    parts: {
      laser:    { name: '레이저포',     group: '무기', cost: { m: 1, e: 2 },       atk: 8,  vs: { ship: 2 },              tip: '우주선에게 2배' },
      missile:  { name: '미사일',       group: '무기', cost: { m: 2, e: 1 },       atk: 10, vs: { turret: 2, dome: 0.5 }, tip: '포탑에게 2배, 실드 돔에는 절반' },
      ion:      { name: '이온포',       group: '무기', cost: { e: 3 },             atk: 6,  vs: { dome: 3 },              tip: '실드 돔에게 3배' },
      torpedo:  { name: '중력 어뢰',    group: '무기', cost: { m: 2, e: 2, c: 1 }, atk: 20, every: 2,                     tip: '2턴에 한 번 강하게 발사' },
      armor:    { name: '장갑판',       group: '방어', cost: { m: 2 },             hp: 20,                                tip: '내구도 +20' },
      shield:   { name: '개인 실드',    group: '방어', cost: { e: 2 },             guard: 5,                              tip: '받는 피해 매번 −5' },
      thruster: { name: '추진기',       group: '방어', cost: { e: 1 },             spd: 1,                                tip: '속도 +1 (먼저 행동)' },
      drone:    { name: '수리 드론',    group: '특수', cost: { e: 1, p: 1 },       heal: 8,                               tip: '매 턴 아군 1척 +8 수리' },
      radar:    { name: '탐지 레이더',  group: '특수', cost: { e: 1, p: 1 },       radar: true,                           tip: '기뢰를 피하고 스텔스를 찾아냄' },
      stealth:  { name: '스텔스 장치',  group: '특수', cost: { e: 2, c: 1 },       stealth: 2,                            tip: '첫 2턴 동안 공격받지 않음' },
      crew:     { name: '숙련 승무원실', group: '특수', cost: { p: 2 },            atkPct: 20,                            tip: '이 우주선 공격력 +20%' },
    },
    cards: {
      none:   { name: '작전 없음', tip: '기본 작전' },
      focus:  { name: '집중 포화', out: 1.25, in: 1.15, tip: '주는 피해 +25%, 받는 피해 +15%' },
      guard:  { name: '방어 진형', out: 0.7, in: 0.7,   tip: '주는 피해 −30%, 받는 피해 −30%' },
      flank:  { name: '기습 우회', tip: '속도 3 이상이면 2층(포탑·요격대)을 건너뜀. 대신 기뢰 피해 2배' },
      repair: { name: '후방 정비', regen: 6,            tip: '매 턴 스스로 내구도 +6' },
    },
  };

  /* ── 교사 설정 기본값 (모두 교사 화면에서 바꿀 수 있음) ── */
  const DEFAULT_CFG = {
    prepMinutes: 15,     // 준비 단계 시간(분)
    turns: 8,            // 전투 최대 턴 수
    coreHp: 150,         // 본부 코어 내구도
    wrongCooldown: 8,    // 오답 뒤 다시 풀기까지 기다리는 초
    emgSeconds: 20,      // 긴급 문제 제한 시간(초)
    classCap: 0,         // 반 전체 자원 획득 상한 (0 = 제한 없음)
    reward1: 1, reward2: 2, reward3: 2, crystal3: 1, // 기본·심화·도전 보상, 도전 문제 크리스탈
    startM: 0, startE: 0, startP: 0, startC: 0,      // 모둠 시작 자원
    mineCostM: 1, mineDmg: 12, mineMax: 5,
    turretCostM: 2, turretCostE: 1, turretHp: 30, turretAtk: 10, turretMax: 4,
    domeCostE: 3, domeAbsorb: 40, domeRegen: 10, domeMax: 2,
    coreUpCostM: 1, coreUpCostP: 1, coreUpHp: 15, coreUpMax: 4,
    scoutCostP: 2, scoutCostE: 1,
    emgFire: 15, emgRepair: 20,
    flankSpd: 3,
    exchangeRate: 2,     // 크리스탈 1개 → 원하는 기본 자원 몇 개
    maxGroups: 8,
  };
  const CFG_LIMIT = { prepMinutes: [1, 90], turns: [3, 15], coreHp: [50, 2000], wrongCooldown: [0, 60], emgSeconds: [8, 90], classCap: [0, 9999] };

  /* ── 예시 문제 은행 (6학년). [과목, 난이도(1 기본·2 심화·3 도전), 문제, 정답, 오답, 오답, 오답] ──
     수업 전에 교사가 내용을 확인하고, 교사 화면 '문제 은행'에서 바꿔 쓸 것. */
  const DEFAULT_BANK = [
    ['수학', 1, '비 3 : 5 에서 기준량은?', '5', '3', '8', '15'],
    ['수학', 1, '12에 대한 3의 비율을 분수로 나타내면?', '1/4', '4', '1/3', '2/3'],
    ['수학', 1, '0.35를 백분율로 나타내면?', '35%', '3.5%', '0.35%', '350%'],
    ['수학', 1, '비율 3/5를 소수로 나타내면?', '0.6', '0.35', '1.6', '0.53'],
    ['수학', 1, '25%를 기약분수로 나타내면?', '1/4', '1/25', '2/5', '5/2'],
    ['수학', 1, '비 5 : 2를 비율(분수)로 나타내면?', '5/2', '2/5', '7/2', '5/7'],
    ['수학', 1, '비교하는 양이 6, 기준량이 10일 때 비율은?', '0.6', '1.6', '6', '0.06'],
    ['수학', 1, '지름이 10cm인 원의 반지름은?', '5cm', '20cm', '10cm', '31.4cm'],
    ['수학', 2, '소금 20g이 녹아 있는 소금물 200g의 진하기는?', '10%', '20%', '5%', '11%'],
    ['수학', 2, '30000원짜리 운동화를 20% 할인하면 얼마인가요?', '24000원', '6000원', '28000원', '29800원'],
    ['수학', 2, '2시간에 120km를 가는 자동차는 1시간에 몇 km를 가나요?', '60km', '240km', '120km', '30km'],
    ['수학', 2, '넓이 50㎢인 마을에 400명이 살 때, 1㎢에 사는 사람 수는?', '8명', '4명', '20명', '80명'],
    ['수학', 2, '20타수 6안타인 타자의 타율은?', '0.3', '0.6', '0.2', '3.3'],
    ['수학', 2, '반지름이 5cm인 원의 원주는? (원주율 3.14)', '31.4cm', '15.7cm', '78.5cm', '314cm'],
    ['수학', 2, '1.2 ÷ 0.4 = ?', '3', '0.3', '30', '4.8'],
    ['수학', 3, '비례식 3 : 4 = □ : 20 에서 □는?', '15', '12', '16', '60'],
    ['수학', 3, '반지름이 4cm인 원의 넓이는? (원주율 3.14)', '50.24㎠', '25.12㎠', '12.56㎠', '100.48㎠'],
    ['수학', 3, '사탕 35개를 3 : 4로 나누면 적은 쪽은 몇 개?', '15개', '20개', '12개', '5개'],
    ['수학', 3, '어떤 수의 40%가 24일 때, 어떤 수는?', '60', '9.6', '64', '96'],
    ['수학', 3, '10000원짜리 물건값이 10% 오른 뒤, 다시 10% 내리면?', '9900원', '10000원', '10100원', '9000원'],
    ['수학', 3, '0.6 : 0.8을 가장 간단한 자연수의 비로 나타내면?', '3 : 4', '6 : 8', '4 : 3', '2 : 3'],
    ['수학', 3, '3/4 ÷ 3/8 = ?', '2', '9/32', '1/2', '3'],

    ['과학', 1, '지구가 하루에 한 바퀴씩 서쪽에서 동쪽으로 도는 것은?', '자전', '공전', '월식', '일식'],
    ['과학', 1, '달의 모양이 바뀌어 다시 같은 모양이 되기까지 걸리는 시간은?', '약 30일', '약 7일', '약 15일', '약 365일'],
    ['과학', 1, '식물이 빛을 이용해 스스로 양분을 만드는 작용은?', '광합성', '증산 작용', '소화', '호흡'],
    ['과학', 1, '산소의 성질로 옳은 것은?', '다른 물질이 타는 것을 돕는다', '석회수를 뿌옇게 만든다', '불을 끄는 데 쓰인다', '노란색을 띤다'],
    ['과학', 1, '석회수를 뿌옇게 흐리게 만드는 기체는?', '이산화 탄소', '산소', '질소', '수소'],
    ['과학', 1, '볼록 렌즈의 생김새로 옳은 것은?', '가운데가 가장자리보다 두껍다', '가운데가 가장자리보다 얇다', '빛을 모두 반사한다', '빛이 통과하지 못한다'],
    ['과학', 1, '전구 두 개를 한 줄로 이어 연결하는 방법은?', '직렬연결', '병렬연결', '교차연결', '단독연결'],
    ['과학', 1, '물질이 타는 데 필요한 조건이 아닌 것은?', '물', '탈 물질', '산소', '발화점 이상의 온도'],
    ['과학', 2, '우리나라에서 태양의 남중 고도가 가장 높은 계절은?', '여름', '겨울', '봄', '가을'],
    ['과학', 2, '혈액을 온몸으로 보내는 펌프 역할을 하는 기관은?', '심장', '폐', '위', '콩팥'],
    ['과학', 2, '혈액 속 노폐물을 걸러 오줌을 만드는 기관은?', '콩팥', '간', '작은창자', '기관'],
    ['과학', 2, '주사기에 공기를 넣고 피스톤을 누르면 공기의 부피는?', '작아진다', '커진다', '변하지 않는다', '없어진다'],
    ['과학', 2, '식물의 뿌리가 하는 일이 아닌 것은?', '빛으로 양분을 만든다', '물을 흡수한다', '식물을 지지한다', '양분을 저장하기도 한다'],
    ['과학', 2, '프리즘을 통과한 햇빛이 여러 색으로 나뉘는 것으로 알 수 있는 것은?', '햇빛은 여러 가지 색의 빛으로 되어 있다', '햇빛은 한 가지 색이다', '빛은 꺾이지 않는다', '프리즘이 색을 칠한다'],
    ['과학', 2, '묽은 과산화 수소수를 이산화 망가니즈에 떨어뜨리면 발생하는 기체는?', '산소', '이산화 탄소', '질소', '수증기'],
    ['과학', 3, '지구의 자전축이 기울어진 채 공전하기 때문에 생기는 현상은?', '계절의 변화', '낮과 밤', '달의 모양 변화', '밀물과 썰물'],
    ['과학', 3, '해가 진 직후 남쪽 하늘에 보이는, 오른쪽이 밝은 반달은?', '상현달', '하현달', '그믐달', '보름달'],
    ['과학', 3, '전자석의 세기를 더 세게 하는 방법은?', '전지를 직렬로 더 연결한다', '전지를 병렬로 더 연결한다', '코일을 감은 횟수를 줄인다', '철심을 뺀다'],
    ['과학', 3, '타는 촛불을 집기병으로 덮으면 불이 꺼지는 까닭은?', '산소가 부족해져서', '이산화 탄소가 없어져서', '온도가 너무 높아져서', '초가 다 녹아서'],
    ['과학', 3, '이산화 탄소를 만들 수 있는 물질의 짝은?', '진한 식초 + 탄산수소 나트륨', '묽은 과산화 수소수 + 이산화 망가니즈', '물 + 소금', '설탕 + 물'],

    ['사회', 1, '대한민국의 주권은 누구에게 있나요?', '국민', '대통령', '국회', '법원'],
    ['사회', 1, '법을 만드는 국가 기관은?', '국회', '정부', '법원', '헌법재판소'],
    ['사회', 1, '법에 따라 재판을 하는 국가 기관은?', '법원', '국회', '정부', '선거관리위원회'],
    ['사회', 1, '민주 선거의 4원칙이 아닌 것은?', '공개 선거', '보통 선거', '평등 선거', '직접 선거'],
    ['사회', 1, '세계에서 면적이 가장 넓은 나라는?', '러시아', '캐나다', '중국', '미국'],
    ['사회', 1, '적도를 기준으로 남북으로 얼마나 떨어졌는지 나타낸 것은?', '위도', '경도', '본초 자오선', '날짜 변경선'],
    ['사회', 1, '가계가 하는 일로 알맞은 것은?', '생산에 참여해 번 소득으로 소비한다', '물건을 만들어 팔아 이윤을 얻는다', '법을 만든다', '재판을 한다'],
    ['사회', 2, '국가 권력을 나누어 서로 견제하게 하는 원리는?', '삼권 분립', '다수결의 원칙', '지방 자치', '국민 투표'],
    ['사회', 2, '오세아니아 대륙에 있는 나라는?', '오스트레일리아', '브라질', '이집트', '캐나다'],
    ['사회', 2, '나라와 나라 사이에 물건과 서비스를 사고파는 것은?', '무역', '저축', '세금', '선거'],
    ['사회', 2, '다수결의 원칙을 쓸 때 주의할 점은?', '소수의 의견도 존중한다', '소수의 의견은 무시한다', '한 사람이 결정한다', '다수가 항상 옳다고 본다'],
    ['사회', 2, '적도 부근에서 주로 나타나는 기후는?', '열대 기후', '한대 기후', '온대 기후', '냉대 기후'],
    ['사회', 2, '기업이 하는 일로 알맞은 것은?', '물건을 생산해 팔고 이윤을 얻는다', '법을 만든다', '재판을 한다', '세금을 걷는다'],
    ['사회', 2, '남북한이 1991년에 함께 가입한 국제기구는?', '국제 연합(UN)', '유럽 연합(EU)', '세계 무역 기구(WTO)', '아세안(ASEAN)'],
    ['사회', 3, '1960년대 우리나라 경제 성장을 이끈 주요 산업은?', '섬유·신발 같은 경공업', '반도체 산업', '인공지능 산업', '우주 항공 산업'],
    ['사회', 3, '경도 0°인 본초 자오선이 지나는 도시는?', '런던', '파리', '서울', '뉴욕'],
    ['사회', 3, '어린이의 권리를 보호하고 돕는 국제기구는?', '유니세프', '세계 보건 기구', '국제 원자력 기구', '세계 무역 기구'],
    ['사회', 3, '국회가 하는 일이 아닌 것은?', '재판을 한다', '법을 만든다', '나라 살림(예산)을 심의한다', '국정 감사를 한다'],
    ['사회', 3, '주민이 지역의 일을 스스로 결정하고 처리하는 제도는?', '지방 자치 제도', '삼권 분립', '국민 투표', '헌법 재판'],
  ];

  const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const emptyRes = () => ({ m: 0, e: 0, p: 0, c: 0 });
  const canPay = (res, cost) => RES.every((k) => (res[k] || 0) >= (cost[k] || 0));
  const pay = (res, cost, sign = 1) => { for (const k of RES) res[k] = (res[k] || 0) - sign * (cost[k] || 0); };
  const addCost = (a, b) => { const r = { ...a }; for (const k of RES) if (b[k]) r[k] = (r[k] || 0) + b[k]; return r; };

  function parseBank(list) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (const r of list.slice(0, 600)) {
      if (!Array.isArray(r) || r.length < 5) continue;
      const s = clean(r[0], 4), d = Math.min(3, Math.max(1, parseInt(r[1], 10) || 1));
      if (!SUBJECT_RES[s]) continue;
      const q = clean(r[2], 160), a = clean(r[3], 60);
      const w = r.slice(4, 7).map((x) => clean(x, 60)).filter((x) => x && x !== a);
      if (!q || !a || !w.length) continue;
      out.push([s, d, q, a, ...w]);
    }
    return out;
  }

  /* 우주선 설계 → 능력치 (화면에서도 그대로 씀) */
  function shipStats(ship, data) {
    data = data || DATA;
    const h = ship && data.hulls[ship.hull];
    if (!h) return null;
    let hp = h.hp, spd = h.spd, guard = 0, heal = 0, radar = false, stealth = 0, atkPct = 0;
    const weapons = [];
    for (const k of ship.parts || []) {
      const p = k && data.parts[k];
      if (!p) continue;
      if (p.atk) weapons.push({ k, atk: p.atk, vs: p.vs || {}, every: p.every || 1 });
      hp += p.hp || 0; spd += p.spd || 0; guard += p.guard || 0; heal += p.heal || 0; atkPct += p.atkPct || 0;
      if (p.radar) radar = true;
      stealth = Math.max(stealth, p.stealth || 0);
    }
    guard = Math.min(guard, 10);
    const atk = Math.round(weapons.reduce((s, w) => s + w.atk / w.every, 0) * (1 + atkPct / 100));
    return { hp, spd, guard, heal, radar, stealth, atkPct, weapons, atk };
  }
  function shipCost(ship, data) {
    data = data || DATA;
    const h = ship && data.hulls[ship.hull];
    if (!h) return emptyRes();
    let c = addCost(emptyRes(), h.cost);
    for (const k of ship.parts || []) if (k && data.parts[k]) c = addCost(c, data.parts[k].cost);
    return c;
  }
  function defCost(cfg, kind) {
    if (kind === 'mine') return { m: cfg.mineCostM };
    if (kind === 'turret') return { m: cfg.turretCostM, e: cfg.turretCostE };
    if (kind === 'dome') return { e: cfg.domeCostE };
    if (kind === 'coreUp') return { m: cfg.coreUpCostM, p: cfg.coreUpCostP };
    return null;
  }
  function defMax(cfg, kind) {
    return { mine: cfg.mineMax, turret: cfg.turretMax, dome: cfg.domeMax, coreUp: cfg.coreUpMax }[kind] || 0;
  }

  /* ══════════════════════════════════════════════════════════
     방 하나의 게임 상태
     ══════════════════════════════════════════════════════════ */
  class FleetGame {
    constructor(saved) {
      this.clients = {};      // 접속 중인 화면 (저장하지 않음)
      if (saved) { Object.assign(this, saved); this.clients = {}; return; }
      this.code = '';
      this.created = 0;
      this.hostToken = '';
      this.phase = 'lobby';
      this.deadline = 0;
      this.seed = (Math.random() * 2 ** 31) | 0;
      this.cfg = { ...DEFAULT_CFG };
      this.data = JSON.parse(JSON.stringify(DATA));
      this.bank = DEFAULT_BANK.slice();
      this.sides = {};
      for (const s of SIDES) this.sides[s] = this._newSide(s);
      this.groups = {};
      this.battle = null;
      this.result = null;
      this.notice = '';
      this.lastActive = 0;
    }
    _newSide(s) {
      return { name: s === 'A' ? '1반' : '2반', vault: emptyRes(), def: { mine: 0, turret: 0, dome: 0, coreUp: 0 }, scouted: false, earned: 0, screens: [] };
    }
    toJSON() { const o = { ...this }; delete o.clients; return o; }

    _rand() { // 결정적 난수 (mulberry32)
      let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    _shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this._rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

    setup({ code, hostToken, cfg, bank, data, now }) {
      this.code = code; this.hostToken = hostToken; this.created = now; this.lastActive = now;
      if (cfg) this._applyCfg(cfg);
      if (data) this._applyData(data);
      const b = parseBank(bank);
      if (b.length >= 6) this.bank = b;
    }
    _applyCfg(cfg) {
      for (const k of Object.keys(DEFAULT_CFG)) {
        if (typeof cfg[k] !== 'number' || !isFinite(cfg[k])) continue;
        let v = cfg[k];
        const lim = CFG_LIMIT[k] || [0, 9999];
        v = Math.min(lim[1], Math.max(lim[0], v));
        this.cfg[k] = k === 'prepMinutes' ? Math.round(v * 2) / 2 : Math.round(v);
      }
    }
    _applyData(d) { // 부품 수치만 숫자로 덮어씀 (구조는 유지)
      for (const sec of ['hulls', 'parts']) {
        if (!d || !d[sec]) continue;
        for (const k of Object.keys(this.data[sec])) {
          const src = d[sec][k], dst = this.data[sec][k];
          if (!src || typeof src !== 'object') continue;
          for (const f of ['slots', 'hp', 'spd', 'atk', 'guard', 'heal', 'stealth', 'atkPct', 'every']) {
            if (typeof src[f] === 'number' && f in dst) dst[f] = Math.max(0, Math.min(999, Math.round(src[f])));
          }
          if (src.cost && typeof src.cost === 'object') {
            const c = {};
            for (const r of RES) if (typeof src.cost[r] === 'number' && src.cost[r] > 0) c[r] = Math.min(99, Math.round(src.cost[r]));
            dst.cost = c;
          }
          if (src.vs && typeof src.vs === 'object' && dst.vs) {
            for (const v of Object.keys(dst.vs)) if (typeof src.vs[v] === 'number') dst.vs[v] = Math.max(0, Math.min(10, src.vs[v]));
          }
        }
      }
      for (const h of Object.values(this.data.hulls)) h.slots = Math.min(8, Math.max(1, h.slots));
    }

    /* ── 접속 관리 ── */
    connect(cid, token, now) {
      token = clean(token, 40) || 'x' + cid;
      const c = { cid, token, role: 'none', side: null, key: null };
      this.clients[cid] = c;
      // 다시 들어온 기기는 하던 역할로 되돌림
      for (const g of Object.values(this.groups)) if (g.token === token) { c.role = 'group'; c.side = g.side; c.key = g.key; }
      if (c.role === 'none') for (const s of SIDES) if (this.sides[s].screens.includes(token)) { c.role = 'class'; c.side = s; }
      if (c.role === 'none' && token === this.hostToken) c.role = 'watch';
      this.lastActive = now;
    }
    disconnect(cid) { delete this.clients[cid]; }
    isHost(c) { return c && c.token === this.hostToken; }
    _online(key) { return Object.values(this.clients).some((c) => c.key === key); }

    _newGroup(side, no, token, now) {
      const key = side + no;
      const g = {
        key, side, no, token, name: no + '모둠', res: emptyRes(), solved: 0, wrong: 0,
        q: null, qAns: -1, used: [], cooldownUntil: 0, last: null,
        ship: { hull: null, parts: [], color: (no - 1) % 8, emblem: (no - 1) % 10, role: 'atk', card: 'none', name: '' },
        emgTried: -1,
      };
      if (this.phase === 'prep') this._giveStart(g);
      this.groups[key] = g;
      return g;
    }
    _giveStart(g) {
      const C = this.cfg;
      g.res = { m: C.startM, e: C.startE, p: C.startP, c: C.startC };
      g.ship = { ...g.ship, hull: null, parts: [] };
    }

    /* ── 메시지 처리. 반환값: 그 화면에만 보낼 짧은 알림(문자열) 또는 null ── */
    message(cid, m, now) {
      const c = this.clients[cid];
      if (!c || !m || typeof m.t !== 'string') return null;
      this.lastActive = now;
      const host = this.isHost(c);
      const C = this.cfg;
      const sideOf = (x) => (SIDES.includes(x) ? x : null);
      // 반 단위 조작 권한: 그 반 화면 또는 방장
      const canClass = (s) => s && ((c.role === 'class' && c.side === s) || host);

      switch (m.t) {
        case 'claim': {
          if (m.role === 'class') {
            const s = sideOf(m.side); if (!s) return '반을 골라 주세요.';
            for (const x of SIDES) this.sides[x].screens = this.sides[x].screens.filter((t) => t !== c.token);
            this.sides[s].screens = [...this.sides[s].screens, c.token].slice(-6);
            c.role = 'class'; c.side = s; c.key = null;
            if (m.name) this.sides[s].name = clean(m.name, 12) || this.sides[s].name;
            return null;
          }
          if (m.role === 'group') {
            const s = sideOf(m.side), no = parseInt(m.no, 10);
            if (!s || !(no >= 1 && no <= C.maxGroups)) return '반과 모둠 번호를 골라 주세요.';
            if (this.phase === 'battle' || this.phase === 'result') {
              if (!this.groups[s + no]) return '전투 중에는 새 모둠이 들어올 수 없어요.';
            }
            let g = this.groups[s + no];
            if (!g) g = this._newGroup(s, no, c.token, now);
            g.token = c.token; // 같은 번호로 다시 들어오면 그 기기로 넘겨 줌
            for (const x of Object.values(this.clients)) if (x !== c && x.key === g.key) { x.role = 'none'; x.key = null; x.side = null; }
            c.role = 'group'; c.side = s; c.key = g.key;
            return null;
          }
          if (m.role === 'watch') { c.role = 'watch'; c.side = null; c.key = null; return null; }
          return null;
        }
        case 'leave': { // 처음 화면으로
          if (c.role === 'class') this.sides[c.side].screens = this.sides[c.side].screens.filter((t) => t !== c.token);
          if (c.role === 'group' && this.groups[c.key]) this.groups[c.key].token = '';
          c.role = 'none'; c.side = null; c.key = null;
          return null;
        }

        /* ── 방장 ── */
        case 'cfg': {
          if (!host) return null;
          if (this.phase !== 'lobby') return '설정은 대기실에서만 바꿀 수 있어요.';
          if (m.cfg) this._applyCfg(m.cfg);
          if (m.data) this._applyData(m.data);
          if (m.bank) { const b = parseBank(m.bank); if (b.length >= 6) this.bank = b; else return '문제가 6개 이상 있어야 해요.'; }
          return '설정을 저장했어요.';
        }
        case 'start_prep': {
          if (!host || this.phase !== 'lobby') return null;
          this.phase = 'prep';
          this.deadline = now + C.prepMinutes * 60000;
          for (const g of Object.values(this.groups)) { this._giveStart(g); g.solved = 0; g.wrong = 0; g.q = null; g.last = null; g.cooldownUntil = 0; }
          for (const s of SIDES) { const S = this.sides[s]; S.vault = emptyRes(); S.def = { mine: 0, turret: 0, dome: 0, coreUp: 0 }; S.scouted = false; S.earned = 0; }
          this.notice = '준비 시작! 문제를 풀어 자원을 모으고 우주선을 만드세요.';
          return null;
        }
        case 'add_time': {
          if (!host || this.phase !== 'prep') return null;
          this.deadline = Math.max(this.deadline, now) + 60000;
          return null;
        }
        case 'start_battle': {
          if (!host || this.phase !== 'prep') return null;
          this._startBattle(now);
          return null;
        }
        case 'reset': { // 같은 모둠 그대로 새 판
          if (!host) return null;
          this.phase = 'lobby'; this.battle = null; this.result = null; this.deadline = 0;
          for (const g of Object.values(this.groups)) { g.res = emptyRes(); g.ship = { ...g.ship, hull: null, parts: [] }; g.q = null; g.last = null; g.solved = 0; g.wrong = 0; }
          for (const s of SIDES) { const S = this.sides[s]; S.vault = emptyRes(); S.def = { mine: 0, turret: 0, dome: 0, coreUp: 0 }; S.scouted = false; S.earned = 0; }
          this.notice = '';
          return null;
        }
        case 'remove_group': {
          const g = this.groups[m.key];
          if (!g || !canClass(g.side) || this.phase === 'battle') return null;
          for (const x of Object.values(this.clients)) if (x.key === g.key) { x.role = 'none'; x.key = null; x.side = null; }
          delete this.groups[g.key];
          return null;
        }

        /* ── 반 화면 ── */
        case 'class_name': {
          const s = sideOf(m.side); if (!canClass(s)) return null;
          this.sides[s].name = clean(m.name, 12) || this.sides[s].name;
          return null;
        }
        case 'def': {
          const s = sideOf(m.side); if (!canClass(s)) return null;
          if (this.phase !== 'prep') return '기지 방어는 준비 단계에서만 지을 수 있어요.';
          const S = this.sides[s], cost = defCost(C, m.kind); if (!cost) return null;
          if (m.dir > 0) {
            if (S.def[m.kind] >= defMax(C, m.kind)) return '더 지을 수 없어요 (최대 ' + defMax(C, m.kind) + '개).';
            if (!canPay(S.vault, cost)) return '기지 금고의 자원이 모자라요. 모둠에게 기부를 부탁하세요.';
            pay(S.vault, cost); S.def[m.kind]++;
          } else if (S.def[m.kind] > 0) { pay(S.vault, cost, -1); S.def[m.kind]--; }
          return null;
        }
        case 'scout': {
          const s = sideOf(m.side); if (!canClass(s)) return null;
          if (this.phase !== 'prep') return null;
          const S = this.sides[s];
          if (S.scouted) return '이미 정찰했어요.';
          const cost = { p: C.scoutCostP, e: C.scoutCostE };
          if (!canPay(S.vault, cost)) return '정찰에 필요한 자원이 모자라요.';
          pay(S.vault, cost); S.scouted = true;
          return '정찰 성공! 상대 기지 방어가 보여요.';
        }
        case 'bonus': { // 설명 보너스: 교사가 확인 후 크리스탈 지급
          const g = this.groups[m.key];
          if (!g || !canClass(g.side) || this.phase === 'battle' || this.phase === 'result') return null;
          g.res.c += 1;
          g.last = { ok: true, text: '설명 보너스! 💎 크리스탈 +1', at: now };
          return null;
        }

        /* ── 모둠 ── */
        case 'pick': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g) return null;
          if (this.phase !== 'prep') return '아직 준비 단계가 아니에요.';
          if (now < g.cooldownUntil) return null;
          if (!SUBJECT_RES[m.subj]) return null;
          const d = Math.min(3, Math.max(1, m.diff | 0));
          this._pickQuestion(g, m.subj, d);
          if (!g.q) return '이 과목에 문제가 없어요.';
          return null;
        }
        case 'answer': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g || !g.q) return null;
          if (this.phase !== 'prep') return null;
          const i = m.i | 0, q = g.q;
          if (i === g.qAns) {
            const r = SUBJECT_RES[q.subj];
            const gain = emptyRes();
            gain[r] = [0, C.reward1, C.reward2, C.reward3][q.diff];
            if (q.diff === 3) gain.c = C.crystal3;
            const S = this.sides[g.side];
            const total = gain.m + gain.e + gain.p + gain.c;
            if (C.classCap > 0 && S.earned + total > C.classCap) {
              g.last = { ok: true, text: '정답! 하지만 반 자원 상한(' + C.classCap + ')에 닿았어요.', at: now };
            } else {
              for (const k of RES) g.res[k] += gain[k];
              S.earned += total;
              g.last = { ok: true, gain, text: '정답!', at: now };
            }
            g.solved++;
          } else {
            g.wrong++;
            g.cooldownUntil = now + C.wrongCooldown * 1000;
            g.last = { ok: false, text: '아쉬워요. 정답은 「' + q.choices[g.qAns] + '」', at: now };
          }
          g.q = null; g.qAns = -1;
          return null;
        }
        case 'skip': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g || !g.q) return null;
          g.q = null; g.qAns = -1; g.cooldownUntil = now + Math.min(5, C.wrongCooldown) * 1000;
          return null;
        }
        case 'build': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g) return null;
          const cosmetic = m.op === 'look' || m.op === 'role' || m.op === 'card';
          if (this.phase !== 'prep' && !(this.phase === 'lobby' && cosmetic)) return '우주선은 준비 단계에서만 고칠 수 있어요.';
          return this._build(g, m);
        }
        case 'exchange': { // 크리스탈 1개 → 기본 자원 여러 개
          const to = ['m', 'e', 'p'].includes(m.to) ? m.to : null;
          if (!to || this.phase !== 'prep') return null;
          let pool = null;
          if (c.role === 'group' && this.groups[c.key]) pool = this.groups[c.key].res;
          else { const s = sideOf(m.side); if (canClass(s)) pool = this.sides[s].vault; }
          if (!pool) return null;
          if (pool.c < 1) return '💎 크리스탈이 없어요.';
          pool.c -= 1; pool[to] += C.exchangeRate;
          return '💎1 → ' + RES_ICON[to] + C.exchangeRate + ' 로 바꿨어요.';
        }
        case 'donate': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g) return null;
          if (this.phase !== 'prep') return null;
          const r = RES.includes(m.res) ? m.res : null, n = Math.max(1, Math.min(99, m.n | 0));
          if (!r || g.res[r] < n) return '자원이 모자라요.';
          g.res[r] -= n; this.sides[g.side].vault[r] += n;
          return RES_ICON[r] + ' ' + n + '개를 기지 금고에 기부했어요.';
        }

        /* ── 전투 중 긴급 문제 ── */
        case 'emg': {
          const g = c.role === 'group' && this.groups[c.key];
          const b = this.battle;
          if (!g || !b || b.sub !== 'emg' || !b.emg || b.emg.winner) return null;
          if (g.emgTried === b.emg.id) return null;
          g.emgTried = b.emg.id;
          if ((m.i | 0) === b.emg.ans) {
            b.emg.winner = g.side; b.emg.by = g.key; b.emg.byName = this._shipName(g);
            b.until = Math.min(b.until, now + 7000);
            return null;
          }
          return '아쉬워요! 다른 친구들을 응원해 주세요.';
        }
        case 'emg_choice': {
          const g = c.role === 'group' && this.groups[c.key];
          const b = this.battle;
          if (!g || !b || b.sub !== 'emg' || !b.emg || b.emg.by !== g.key || b.emg.choice) return null;
          this._applyEmg(m.choice === 'repair' ? 'repair' : 'fire', now);
          return null;
        }
      }
      return null;
    }

    _shipName(g) { return (g.ship.name || g.name || g.key); }

    _pickQuestion(g, subj, diff) {
      let pool = [];
      for (let i = 0; i < this.bank.length; i++) if (this.bank[i][0] === subj && this.bank[i][1] === diff) pool.push(i);
      if (!pool.length) for (let i = 0; i < this.bank.length; i++) if (this.bank[i][0] === subj) pool.push(i);
      if (!pool.length) { g.q = null; return; }
      let fresh = pool.filter((i) => !g.used.includes(i));
      if (!fresh.length) { g.used = g.used.filter((i) => !pool.includes(i)); fresh = pool; }
      const idx = fresh[Math.floor(this._rand() * fresh.length)];
      g.used.push(idx);
      if (g.used.length > 400) g.used = g.used.slice(-200);
      const row = this.bank[idx];
      const choices = this._shuffle(row.slice(3));
      g.q = { subj: row[0], diff: row[1], text: row[2], choices, id: idx };
      g.qAns = choices.indexOf(row[3]);
    }

    _build(g, m) {
      const D = this.data, sh = g.ship;
      const cost = shipCost(sh, D);
      if (m.op === 'hull') {
        const h = m.hull === null ? null : D.hulls[m.hull];
        if (m.hull !== null && !h) return null;
        if (sh.hull === m.hull) return null;
        // 이전 설계를 모두 돌려받고 새 선체를 삼
        const after = { ...g.res }; pay(after, cost, -1);
        if (h && !canPay(after, h.cost)) return '선체를 만들 자원이 모자라요.';
        g.res = after;
        sh.hull = m.hull; sh.parts = [];
        if (h) { pay(g.res, h.cost); sh.parts = new Array(h.slots).fill(null); }
        return null;
      }
      if (m.op === 'part') {
        const h = D.hulls[sh.hull]; if (!h) return '먼저 선체를 고르세요.';
        const i = m.slot | 0; if (i < 0 || i >= h.slots) return null;
        const old = sh.parts[i], np = m.part ? D.parts[m.part] : null;
        if (m.part && !np) return null;
        const after = { ...g.res };
        if (old && D.parts[old]) pay(after, D.parts[old].cost, -1);
        if (np && !canPay(after, np.cost)) return np.name + '에 필요한 자원이 모자라요.';
        if (np) pay(after, np.cost);
        g.res = after; sh.parts[i] = m.part || null;
        return null;
      }
      if (m.op === 'look') {
        if (typeof m.color === 'number') sh.color = Math.abs(m.color | 0) % 8;
        if (typeof m.emblem === 'number') sh.emblem = Math.abs(m.emblem | 0) % 10;
        if (typeof m.name === 'string') sh.name = clean(m.name, 10);
        return null;
      }
      if (m.op === 'role') { sh.role = m.role === 'def' ? 'def' : 'atk'; return null; }
      if (m.op === 'card') { sh.card = D.cards[m.card] ? m.card : 'none'; return null; }
      return null;
    }

    /* ── 전투 ── */
    _startBattle(now) {
      const C = this.cfg, D = this.data;
      const b = {
        id: (this.battleNo = (this.battleNo || 0) + 1), turn: 0, sub: 'intro', until: now + 6000, seq: 1, log: [], history: [],
        ships: {}, turrets: [], domes: [], core: {}, mines: {}, dmg: { A: 0, B: 0 }, stats: {}, emg: null, emgCount: 0,
      };
      for (const s of SIDES) {
        const S = this.sides[s];
        const coreMax = C.coreHp + S.def.coreUp * C.coreUpHp;
        b.core[s] = { id: s + '_core', kind: 'core', side: s, hp: coreMax, max: coreMax };
        b.mines[s] = S.def.mine;
        for (let i = 0; i < S.def.turret; i++) b.turrets.push({ id: s + '_t' + i, kind: 'turret', side: s, hp: C.turretHp, max: C.turretHp, atk: C.turretAtk, spd: 2 });
        for (let i = 0; i < S.def.dome; i++) b.domes.push({ id: s + '_d' + i, kind: 'dome', side: s, absorb: C.domeAbsorb, max: C.domeAbsorb });
      }
      for (const g of Object.values(this.groups)) {
        const st = shipStats(g.ship, D);
        if (!st) continue;
        b.ships[g.key] = {
          id: g.key, kind: 'ship', side: g.side, role: g.ship.role, card: g.ship.card,
          name: this._shipName(g), hp: st.hp, max: st.hp, spd: st.spd, guard: st.guard, heal: st.heal,
          radar: st.radar, stealth: st.stealth, atkPct: st.atkPct, weapons: st.weapons,
          design: { hull: g.ship.hull, parts: g.ship.parts.slice(), color: g.ship.color, emblem: g.ship.emblem },
        };
        b.stats[g.key] = { dmg: 0, kills: 0 };
      }
      for (const g of Object.values(this.groups)) { g.q = null; g.qAns = -1; }
      this.battle = b;
      this.phase = 'battle';
      this.deadline = 0;
      this.notice = '전투 시작!';
    }

    _alive(u) { return u.kind === 'dome' ? u.absorb > 0 : u.hp > 0; }
    _loc(u) { return u.kind === 'ship' && u.role === 'atk' ? other(u.side) : u.side; }
    _visible(u, viewer, T) {
      if (u.kind !== 'ship' || !(u.stealth >= T)) return true;
      const base = this._loc(u);
      return Object.values(this.battle.ships).some((s) => s.hp > 0 && s.side === viewer && this._loc(s) === base && s.radar);
    }
    _targets(u, T) {
      const b = this.battle, E = other(u.side);
      const ships = Object.values(b.ships);
      if (u.kind !== 'ship' || u.role === 'def') {
        return ships.filter((s) => s.hp > 0 && s.side === E && s.role === 'atk' && this._visible(s, u.side, T));
      }
      let layer2 = [...b.turrets.filter((t) => t.side === E && t.hp > 0), ...ships.filter((s) => s.side === E && s.role === 'def' && s.hp > 0 && this._visible(s, u.side, T))];
      if (u.card === 'flank' && u.spd >= this.cfg.flankSpd) layer2 = [];
      if (layer2.length) return layer2;
      const domes = b.domes.filter((d) => d.side === E && d.absorb > 0);
      if (domes.length) return domes;
      return b.core[E].hp > 0 ? [b.core[E]] : [];
    }
    _front(E) { // 긴급 포격이 맞는 곳: 상대 기지의 가장 바깥 층
      const b = this.battle;
      const l2 = [...b.turrets.filter((t) => t.side === E && t.hp > 0), ...Object.values(b.ships).filter((s) => s.side === E && s.role === 'def' && s.hp > 0)];
      if (l2.length) return l2.sort((x, y) => x.hp - y.hp)[0];
      const d = b.domes.filter((x) => x.side === E && x.absorb > 0);
      if (d.length) return d.sort((x, y) => x.absorb - y.absorb)[0];
      return b.core[E];
    }
    _damage(src, tgt, w, ev) {
      const b = this.battle, cards = this.data.cards;
      const mult = (w.vs && w.vs[tgt.kind]) || 1;
      let d = w.atk * mult * (1 + (src.atkPct || 0) / 100);
      if (src.kind === 'ship' && cards[src.card]) d *= cards[src.card].out || 1;
      if (tgt.kind === 'ship') { d *= (cards[tgt.card] && cards[tgt.card].in) || 1; d -= tgt.guard || 0; }
      d = Math.max(1, Math.round(d));
      let kill;
      if (tgt.kind === 'dome') { tgt.absorb = Math.max(0, tgt.absorb - d); kill = tgt.absorb === 0; }
      else { tgt.hp = Math.max(0, tgt.hp - d); kill = tgt.hp === 0; }
      if (b.stats[src.id]) { b.stats[src.id].dmg += d; if (kill) b.stats[src.id].kills++; }
      if (src.side) b.dmg[src.side] += d;
      ev.push({ a: src.id, t: tgt.id, k: w.k, d, x: mult > 1 ? mult : 0, kill });
    }

    _resolveTurn() {
      const b = this.battle, C = this.cfg, cards = this.data.cards;
      b.turn++;
      const T = b.turn, ev = [];
      const ships = Object.values(b.ships);
      // 1층: 기뢰 (첫 턴, 상대 기지에 들어오는 순간)
      if (T === 1) {
        for (const S of SIDES) {
          const atk = ships.filter((s) => s.side !== S && s.role === 'atk' && s.hp > 0).sort((x, y) => y.spd - x.spd);
          for (const s of atk) {
            if (b.mines[S] <= 0) break;
            if (s.radar) { ev.push({ a: S + '_mine', t: s.id, k: 'dodge', d: 0 }); continue; }
            const dmg = C.mineDmg * (s.card === 'flank' && s.spd >= C.flankSpd ? 2 : 1);
            b.mines[S]--;
            this._damage({ id: S + '_mine', side: S, kind: 'mine' }, s, { k: 'mine', atk: dmg + (s.guard || 0), vs: {} }, ev);
          }
        }
      }
      // 속도 순서로 행동
      const actors = [...ships.filter((s) => s.hp > 0), ...b.turrets.filter((t) => t.hp > 0)]
        .map((u) => ({ u, r: this._rand() }))
        .sort((x, y) => y.u.spd - x.u.spd || x.r - y.r)
        .map((x) => x.u);
      for (const u of actors) {
        if (u.hp <= 0) continue;
        if (u.kind === 'turret') {
          const tg = this._targets(u, T).sort((x, y) => x.hp - y.hp);
          if (tg.length) this._damage(u, tg[0], { k: 'turret', atk: u.atk, vs: {} }, ev);
          continue;
        }
        for (const w of u.weapons) {
          if (w.every > 1 && (T - 1) % w.every !== 0) continue;
          const cands = this._targets(u, T);
          if (!cands.length) break;
          let best = null, bm = -1, bh = 0;
          for (const t of cands) {
            const m = (w.vs && w.vs[t.kind]) || 1, h = t.kind === 'dome' ? t.absorb : t.hp;
            if (m > bm || (m === bm && h < bh)) { best = t; bm = m; bh = h; }
          }
          this._damage(u, best, w, ev);
        }
      }
      // 턴 끝: 수리, 실드 돔 재충전
      for (const s of ships) {
        if (s.hp <= 0) continue;
        if (s.heal > 0) {
          const allies = ships.filter((x) => x.hp > 0 && x.side === s.side && x.role === s.role && x.hp < x.max).sort((x, y) => (y.max - y.hp) - (x.max - x.hp));
          if (allies.length) { const t = allies[0], h = Math.min(s.heal, t.max - t.hp); t.hp += h; ev.push({ a: s.id, t: t.id, k: 'heal', d: h }); }
        }
        const rg = cards[s.card] && cards[s.card].regen;
        if (rg && s.hp < s.max) { const h = Math.min(rg, s.max - s.hp); s.hp += h; ev.push({ a: s.id, t: s.id, k: 'heal', d: h }); }
      }
      for (const d of b.domes) if (d.absorb > 0 && d.absorb < d.max) { const h = Math.min(C.domeRegen, d.max - d.absorb); d.absorb += h; ev.push({ a: d.id, t: d.id, k: 'regen', d: h }); }
      b.log = ev; b.seq++;
      const dA = ev.filter((e) => e.d && !['heal', 'regen', 'dodge'].includes(e.k) && e.a.startsWith('A')).reduce((s, e) => s + e.d, 0);
      const dB = ev.filter((e) => e.d && !['heal', 'regen', 'dodge'].includes(e.k) && e.a.startsWith('B')).reduce((s, e) => s + e.d, 0);
      b.history.push({ turn: T, A: dA, B: dB, kills: ev.filter((e) => e.kill).length });
      return ev.length;
    }

    _startEmg(now) {
      const b = this.battle, C = this.cfg;
      const pool = [];
      for (let i = 0; i < this.bank.length; i++) if (this.bank[i][1] <= 2) pool.push(i);
      if (!pool.length) for (let i = 0; i < this.bank.length; i++) pool.push(i);
      b.emgUsed = b.emgUsed || [];
      let fresh = pool.filter((i) => !b.emgUsed.includes(i));
      if (!fresh.length) fresh = pool;
      const idx = fresh[Math.floor(this._rand() * fresh.length)];
      b.emgUsed.push(idx);
      const row = this.bank[idx], choices = this._shuffle(row.slice(3));
      b.emgCount++;
      b.emg = { id: b.emgCount, subj: row[0], text: row[2], choices, ans: choices.indexOf(row[3]), winner: null, by: null, byName: '', choice: null, events: [] };
      b.sub = 'emg';
      b.until = now + C.emgSeconds * 1000;
    }
    _applyEmg(choice, now) {
      const b = this.battle, e = b.emg, C = this.cfg;
      if (!e || !e.winner || e.choice) return;
      e.choice = choice;
      const S = e.winner, ev = [];
      if (choice === 'fire') {
        this._damage({ id: S + '_emg', side: S, kind: 'emg' }, this._front(other(S)), { k: 'emg', atk: C.emgFire, vs: {} }, ev);
      } else {
        const mine = Object.values(b.ships).filter((s) => s.side === S && s.hp > 0 && s.hp < s.max).sort((x, y) => (y.max - y.hp) - (x.max - x.hp));
        const t = mine[0] || b.core[S];
        const h = Math.min(C.emgRepair, t.max - t.hp);
        t.hp += h;
        ev.push({ a: S + '_emg', t: t.id, k: 'heal', d: h });
      }
      e.events = ev; b.log = ev; b.seq++;
      e.answer = e.choices[e.ans];
      b.until = now + 2500;
    }
    _over() { const b = this.battle; return b.core.A.hp <= 0 || b.core.B.hp <= 0; }
    _finish(now) {
      const b = this.battle;
      const ratio = { A: b.core.A.hp / b.core.A.max, B: b.core.B.hp / b.core.B.max };
      let winner = null, reason = '';
      if (b.core.A.hp <= 0 && b.core.B.hp <= 0) { reason = 'both'; winner = b.dmg.A === b.dmg.B ? null : (b.dmg.A > b.dmg.B ? 'A' : 'B'); }
      else if (b.core.B.hp <= 0) { winner = 'A'; reason = 'core'; }
      else if (b.core.A.hp <= 0) { winner = 'B'; reason = 'core'; }
      else if (Math.abs(ratio.A - ratio.B) > 1e-9) { winner = ratio.A > ratio.B ? 'A' : 'B'; reason = 'ratio'; }
      else if (b.dmg.A !== b.dmg.B) { winner = b.dmg.A > b.dmg.B ? 'A' : 'B'; reason = 'damage'; }
      else reason = 'draw';
      const mvp = {};
      for (const s of SIDES) {
        let best = null;
        for (const sh of Object.values(b.ships)) if (sh.side === s && (!best || b.stats[sh.id].dmg > b.stats[best.id].dmg)) best = sh;
        mvp[s] = best ? { id: best.id, name: best.name, dmg: b.stats[best.id].dmg, kills: b.stats[best.id].kills } : null;
      }
      this.result = { winner, reason, ratio, core: { A: { hp: b.core.A.hp, max: b.core.A.max }, B: { hp: b.core.B.hp, max: b.core.B.max } }, dmg: { ...b.dmg }, mvp, turns: b.turn };
      b.sub = 'end';
      this.phase = 'result';
      this.notice = '';
    }

    /* 시간이 지나 저절로 일어나는 일 */
    tick(now) {
      let changed = false;
      for (let guard = 0; guard < 6; guard++) {
        if (this.phase === 'prep' && this.deadline && now >= this.deadline) { this._startBattle(now); changed = true; continue; }
        if (this.phase !== 'battle') break;
        const b = this.battle;
        if (now < b.until) break;
        changed = true;
        if (b.sub === 'intro' || b.sub === 'emg') {
          if (b.sub === 'emg' && b.emg && b.emg.winner && !b.emg.choice) { this._applyEmg('fire', now); if (this._over()) { b.sub = 'resolve'; b.until = now + 2500; } continue; }
          if (b.sub === 'emg' && b.emg) b.emg.answer = b.emg.choices[b.emg.ans];
          const n = this._resolveTurn();
          b.sub = 'resolve';
          b.until = now + Math.min(12000, 2200 + n * 260);
          continue;
        }
        if (b.sub === 'resolve') {
          if (this._over() || b.turn >= this.cfg.turns) { this._finish(now); continue; }
          this._startEmg(now);
          continue;
        }
        break;
      }
      return changed;
    }
    nextWake() {
      if (this.phase === 'prep' && this.deadline) return this.deadline;
      if (this.phase === 'battle' && this.battle) return this.battle.until;
      return 0;
    }

    /* ── 화면에 보낼 상태 (화면마다 보이는 것이 다름) ── */
    view(cid, now) {
      const c = this.clients[cid];
      if (!c) return null;
      const host = this.isHost(c);
      const reveal = this.phase === 'battle' || this.phase === 'result';
      const mySide = c.side;
      const sides = {};
      for (const s of SIDES) {
        const S = this.sides[s];
        const own = s === mySide || (c.role === 'watch' && host); // 진행만 하는 방장 화면은 두 반을 모두 봄
        const enemyScout = mySide && s !== mySide && this.sides[mySide].scouted;
        sides[s] = {
          name: S.name, scouted: S.scouted, screens: S.screens.length,
          vault: own ? S.vault : null,
          def: own || reveal || enemyScout ? S.def : null,
          groups: Object.values(this.groups).filter((g) => g.side === s).sort((x, y) => x.no - y.no).map((g) => ({
            key: g.key, no: g.no, name: this._shipName(g), online: this._online(g.key), solved: g.solved,
            hasShip: !!g.ship.hull,
            ship: own || reveal ? g.ship : null,
            res: own ? g.res : null,
          })),
        };
      }
      let group = null;
      if (c.role === 'group' && this.groups[c.key]) {
        const g = this.groups[c.key];
        group = { key: g.key, no: g.no, side: g.side, res: g.res, ship: g.ship, q: g.q, cooldownUntil: g.cooldownUntil, last: g.last, solved: g.solved, emgTried: g.emgTried };
      }
      let battle = null;
      if (this.battle) {
        const b = this.battle;
        battle = {
          id: b.id, turn: b.turn, sub: b.sub, until: b.until, seq: b.seq, log: b.log, history: b.history,
          ships: b.ships, turrets: b.turrets, domes: b.domes, core: b.core, mines: b.mines, dmg: b.dmg, stats: b.stats,
          emg: b.emg ? { id: b.emg.id, subj: b.emg.subj, text: b.emg.text, choices: b.emg.choices, winner: b.emg.winner, by: b.emg.by, byName: b.emg.byName, choice: b.emg.choice, answer: b.emg.answer || null } : null,
        };
      }
      return {
        t: 'state', now, code: this.code, phase: this.phase, deadline: this.deadline, notice: this.notice,
        me: { role: c.role, side: c.side, key: c.key, host },
        cfg: this.cfg, data: this.data, bankSize: this.bank.length,
        bankCount: SIDES.length && ['수학', '과학', '사회'].map((s) => this.bank.filter((r) => r[0] === s).length),
        sides, group, battle, result: this.result,
      };
    }
    bankText() { return this.bank.map((r) => r.join(' | ')).join('\n'); }
  }

  const api = { FleetGame, DATA, DEFAULT_CFG, DEFAULT_BANK, RES, RES_NAME, RES_ICON, SUBJECT_RES, shipStats, shipCost, defCost, defMax, parseBank, canPay };
  root.SpaceFleet = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);


const APP_HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>별빛 함대 개척전</title>
<style>
:root{
  --bg:#070b1d; --panel:#111a36; --panel2:#18234a; --line:#2a3a6e; --text:#e8eeff; --muted:#93a0c8;
  --A:#4f8cff; --B:#ff6b5d; --good:#3ddc97; --bad:#ff5d73; --gold:#ffc940;
  --m:#b8c4d8; --e:#ffd44f; --p:#7ee0ff; --c:#d58bff;
}
*{box-sizing:border-box}
html,body{margin:0;min-height:100%;background:var(--bg);color:var(--text);
  font-family:"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
body{background:radial-gradient(1200px 600px at 70% -10%,#1d2a66 0%,transparent 60%),radial-gradient(900px 500px at -10% 110%,#2a1450 0%,transparent 60%),var(--bg);background-attachment:fixed}
body::before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.55;
  background-image:radial-gradient(1px 1px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 120px 80px,#cfe,transparent),radial-gradient(1.5px 1.5px at 200px 150px,#fff,transparent),radial-gradient(1px 1px at 300px 40px,#fdf,transparent),radial-gradient(1px 1px at 380px 190px,#fff,transparent);
  background-size:420px 220px}
button{font:inherit;color:inherit;border:0;cursor:pointer}
.wrap{max-width:1280px;margin:0 auto;padding:14px}
.card{background:linear-gradient(180deg,var(--panel2),var(--panel));border:1px solid var(--line);border-radius:16px;padding:14px}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.col{display:flex;flex-direction:column;gap:10px}
.grow{flex:1}
.muted{color:var(--muted)}
.small{font-size:13px}
.big{font-size:22px;font-weight:800}
.huge{font-size:42px;font-weight:900;letter-spacing:2px}
h1,h2,h3{margin:0}
.btn{background:#24336b;border:1px solid #3a4f99;border-radius:12px;padding:10px 16px;font-weight:700;transition:transform .08s,filter .15s}
.btn:hover{filter:brightness(1.15)} .btn:active{transform:scale(.97)}
.btn.pri{background:linear-gradient(180deg,#5b8cff,#3d63e0);border-color:#7aa2ff}
.btn.gold{background:linear-gradient(180deg,#ffd45c,#f0a21a);border-color:#ffe08a;color:#2a1800}
.btn.red{background:linear-gradient(180deg,#ff7b6e,#e0483d);border-color:#ff9c92}
.btn.ghost{background:transparent;border-color:var(--line)}
.btn.sm{padding:6px 10px;font-size:13px;border-radius:9px}
button[disabled]{opacity:.38;cursor:not-allowed;filter:grayscale(.6)}
.chip{display:inline-flex;align-items:center;gap:4px;background:#0c1430;border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-weight:700;font-size:14px;white-space:nowrap}
.chip.A{border-color:var(--A);color:#cfe0ff} .chip.B{border-color:var(--B);color:#ffd7d2}
.res{display:inline-flex;gap:6px;flex-wrap:wrap}
.tag{font-size:12px;padding:2px 8px;border-radius:999px;background:#0c1430;border:1px solid var(--line)}
.dot{width:9px;height:9px;border-radius:50%;display:inline-block;background:#556}
.dot.on{background:var(--good);box-shadow:0 0 6px var(--good)}
.title{font-size:34px;font-weight:900;background:linear-gradient(90deg,#9fc1ff,#ffffff,#ffc6f0);-webkit-background-clip:text;background-clip:text;color:transparent}
.grid{display:grid;gap:12px}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0c1430ee;border:1px solid #4a63b8;border-radius:12px;padding:12px 18px;font-weight:700;z-index:50;max-width:92vw;opacity:0;transition:opacity .25s;pointer-events:none}
.toast.show{opacity:1}
.banner{background:#3a1420;border:1px solid #ff5d73;border-radius:10px;padding:8px 12px;font-weight:700}
input,select,textarea{font:inherit;color:var(--text);background:#0a1230;border:1px solid var(--line);border-radius:10px;padding:10px}
input.code{font-size:30px;letter-spacing:6px;text-align:center;width:220px;font-weight:900}
.tabs{display:flex;gap:6px}
.tab{flex:1;padding:12px;border-radius:12px;background:#121c40;border:1px solid var(--line);font-weight:800;font-size:16px}
.tab.on{background:linear-gradient(180deg,#3557c9,#253f99);border-color:#7aa2ff}
.subj{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.subjcard{border-radius:14px;padding:12px;border:1px solid var(--line);background:#0e1735}
.subjcard h3{font-size:19px;margin-bottom:8px}
.diff{display:flex;flex-direction:column;gap:6px}
.diff .btn{text-align:left;display:flex;justify-content:space-between}
.qbox{font-size:24px;font-weight:800;line-height:1.45;padding:18px;border-radius:14px;background:#0b1433;border:1px solid #3a4f99}
.choices{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.choice{font-size:20px;padding:18px 12px;border-radius:14px;background:#1a2758;border:2px solid #3a4f99;font-weight:800;text-align:center}
.choice:hover{border-color:#8fb0ff}
.fb{padding:12px;border-radius:12px;font-weight:800;font-size:18px}
.fb.ok{background:#0f3a2a;border:1px solid var(--good)} .fb.no{background:#3a1420;border:1px solid var(--bad)}
.slotbar{display:flex;gap:8px;flex-wrap:wrap}
.slot{min-width:92px;padding:8px;border-radius:12px;border:2px dashed #3a4f99;background:#0c1430;text-align:center;font-weight:700;font-size:13px}
.slot.sel{border-style:solid;border-color:var(--gold);box-shadow:0 0 10px #ffc94055}
.slot svg{width:44px;height:30px;display:block;margin:0 auto 2px}
.parts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.part{padding:8px;border-radius:12px;background:#121c40;border:1px solid var(--line);text-align:left}
.part svg{width:40px;height:28px;float:left;margin-right:6px}
.part b{display:block;font-size:14px}
.part .cost{font-size:12px;color:#cdd7ff}
.part .tip{clear:both;display:block;font-size:11.5px;color:var(--muted);margin-top:4px}
.hulls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.hull{padding:10px;border-radius:12px;background:#121c40;border:2px solid var(--line);text-align:center}
.hull.on{border-color:var(--gold)}
.hull svg{width:100%;height:56px}
.preview{background:radial-gradient(circle at 50% 50%,#1d2b66,#0b1230);border-radius:16px;border:1px solid var(--line);padding:6px}
.preview svg{width:100%;height:auto;display:block}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}
.stat{background:#0c1430;border-radius:10px;padding:6px;border:1px solid var(--line)}
.stat b{display:block;font-size:22px}
.swatch{width:30px;height:30px;border-radius:50%;border:3px solid transparent}
.swatch.on{border-color:#fff}
.emb{width:38px;height:38px;border-radius:10px;background:#121c40;border:2px solid var(--line);font-size:20px}
.emb.on{border-color:var(--gold)}
.seg{display:flex;border-radius:12px;overflow:hidden;border:1px solid var(--line)}
.seg button{flex:1;padding:10px;background:#121c40;font-weight:800}
.seg button.on{background:#3557c9}
.cards4{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.opcard{padding:10px;border-radius:12px;background:#121c40;border:2px solid var(--line);text-align:left}
.opcard.on{border-color:var(--gold)}
.opcard small{display:block;color:var(--muted);font-size:12px;margin-top:4px}
.groups{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.gcard{background:#0e1735;border:1px solid var(--line);border-radius:14px;padding:10px}
.gcard .shipbox{height:88px;background:#0a1230;border-radius:10px;margin:6px 0}
.gcard .shipbox svg{width:100%;height:100%}
.layer{display:flex;align-items:center;gap:8px;padding:8px;border-radius:12px;background:#0c1430;border:1px solid var(--line)}
.layer .n{font-size:22px;font-weight:900;min-width:34px;text-align:center}
.layer .lbl{flex:1}
.layer .lbl b{display:block}
.layer .lbl small{color:var(--muted)}
.timer{font-variant-numeric:tabular-nums;font-weight:900}
.phase{font-weight:800;padding:4px 12px;border-radius:999px;background:#2a1450;border:1px solid #7a4fd8}
.bv{width:100%;background:radial-gradient(ellipse at center,#121d4a 0%,#070b1d 75%);border-radius:16px;border:1px solid var(--line);overflow:hidden}
.bv svg{display:block;width:100%;height:auto;max-height:58vh}
.unit{transition:transform 2.2s cubic-bezier(.3,.7,.3,1)}
.unit.dead{opacity:.22;filter:grayscale(1)}
.hpbar{transition:width .6s}
.log{font-size:14px;max-height:260px;overflow:auto;line-height:1.6}
.log .A{color:#a9c6ff} .log .B{color:#ffb3aa}
.emgchoices{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.corebar{height:16px;border-radius:999px;background:#0a1230;border:1px solid var(--line);overflow:hidden}
.corebar i{display:block;height:100%;transition:width .6s}
.win{font-size:44px;font-weight:900;text-align:center;padding:10px;text-shadow:0 0 22px #ffc94099}
.practice{position:sticky;top:0;z-index:20;background:#2a1450f2;border-bottom:1px solid #7a4fd8;padding:8px 14px}
.modal{position:fixed;inset:0;background:#000b;z-index:40;display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:20px}
.modal.show{display:flex}
.modal .card{max-width:920px;width:100%}
.cfggrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.cfggrid label{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:13.5px;background:#0c1430;border:1px solid var(--line);border-radius:10px;padding:6px 8px}
.cfggrid input{width:72px;padding:6px}
textarea{width:100%;min-height:220px;font-size:13px;font-family:ui-monospace,Consolas,monospace}
@media (max-width:760px){.subj{grid-template-columns:1fr}.choices{grid-template-columns:1fr}.hulls{grid-template-columns:repeat(3,1fr)}.title{font-size:26px}.qbox{font-size:20px}}
</style>
</head>
<body>
<div id="pbar"></div>
<div id="app"></div>
<div id="toast" class="toast"></div>
<div id="modal" class="modal"></div>

<script>
/*
 * 별빛 함대 개척전 — 게임 규칙 엔진
 * ─────────────────────────────────────────────
 * 이 파일 하나를 방 서버(Cloudflare Durable Object)와
 * 화면의 "혼자 체험" 모드가 함께 씀. 규칙을 고칠 때는 이 파일만 고침.
 *
 * 흐름: 대기실(lobby) → 준비(prep: 문제풀이·우주선 조립·기지 방어) → 전투(battle) → 결과(result)
 *
 * 개인정보: 반 이름·우주선 이름(별명)·모둠 번호만 다룸. 실명·사진·연락처는 받지 않음.
 */
(function (root) {
  'use strict';

  const RES = ['m', 'e', 'p', 'c'];
  const RES_NAME = { m: '금속', e: '에너지', p: '승무원', c: '크리스탈' };
  const RES_ICON = { m: '🔩', e: '⚡', p: '👩‍🚀', c: '💎' };
  const SUBJECT_RES = { 수학: 'm', 과학: 'e', 사회: 'p' };
  const SIDES = ['A', 'B'];
  const other = (s) => (s === 'A' ? 'B' : 'A');

  /* ── 우주선 부품표 (교사 설정의 '고급'에서 숫자를 바꿀 수 있음) ── */
  const DATA = {
    hulls: {
      scout:      { name: '정찰정', cost: { m: 2 },       slots: 2, hp: 20, spd: 3 },
      cruiser:    { name: '순양함', cost: { m: 4, p: 1 }, slots: 4, hp: 40, spd: 2 },
      battleship: { name: '전함',   cost: { m: 6, p: 2 }, slots: 6, hp: 70, spd: 1 },
    },
    parts: {
      laser:    { name: '레이저포',     group: '무기', cost: { m: 1, e: 2 },       atk: 8,  vs: { ship: 2 },              tip: '우주선에게 2배' },
      missile:  { name: '미사일',       group: '무기', cost: { m: 2, e: 1 },       atk: 10, vs: { turret: 2, dome: 0.5 }, tip: '포탑에게 2배, 실드 돔에는 절반' },
      ion:      { name: '이온포',       group: '무기', cost: { e: 3 },             atk: 6,  vs: { dome: 3 },              tip: '실드 돔에게 3배' },
      torpedo:  { name: '중력 어뢰',    group: '무기', cost: { m: 2, e: 2, c: 1 }, atk: 20, every: 2,                     tip: '2턴에 한 번 강하게 발사' },
      armor:    { name: '장갑판',       group: '방어', cost: { m: 2 },             hp: 20,                                tip: '내구도 +20' },
      shield:   { name: '개인 실드',    group: '방어', cost: { e: 2 },             guard: 5,                              tip: '받는 피해 매번 −5' },
      thruster: { name: '추진기',       group: '방어', cost: { e: 1 },             spd: 1,                                tip: '속도 +1 (먼저 행동)' },
      drone:    { name: '수리 드론',    group: '특수', cost: { e: 1, p: 1 },       heal: 8,                               tip: '매 턴 아군 1척 +8 수리' },
      radar:    { name: '탐지 레이더',  group: '특수', cost: { e: 1, p: 1 },       radar: true,                           tip: '기뢰를 피하고 스텔스를 찾아냄' },
      stealth:  { name: '스텔스 장치',  group: '특수', cost: { e: 2, c: 1 },       stealth: 2,                            tip: '첫 2턴 동안 공격받지 않음' },
      crew:     { name: '숙련 승무원실', group: '특수', cost: { p: 2 },            atkPct: 20,                            tip: '이 우주선 공격력 +20%' },
    },
    cards: {
      none:   { name: '작전 없음', tip: '기본 작전' },
      focus:  { name: '집중 포화', out: 1.25, in: 1.15, tip: '주는 피해 +25%, 받는 피해 +15%' },
      guard:  { name: '방어 진형', out: 0.7, in: 0.7,   tip: '주는 피해 −30%, 받는 피해 −30%' },
      flank:  { name: '기습 우회', tip: '속도 3 이상이면 2층(포탑·요격대)을 건너뜀. 대신 기뢰 피해 2배' },
      repair: { name: '후방 정비', regen: 6,            tip: '매 턴 스스로 내구도 +6' },
    },
  };

  /* ── 교사 설정 기본값 (모두 교사 화면에서 바꿀 수 있음) ── */
  const DEFAULT_CFG = {
    prepMinutes: 15,     // 준비 단계 시간(분)
    turns: 8,            // 전투 최대 턴 수
    coreHp: 150,         // 본부 코어 내구도
    wrongCooldown: 8,    // 오답 뒤 다시 풀기까지 기다리는 초
    emgSeconds: 20,      // 긴급 문제 제한 시간(초)
    classCap: 0,         // 반 전체 자원 획득 상한 (0 = 제한 없음)
    reward1: 1, reward2: 2, reward3: 2, crystal3: 1, // 기본·심화·도전 보상, 도전 문제 크리스탈
    startM: 0, startE: 0, startP: 0, startC: 0,      // 모둠 시작 자원
    mineCostM: 1, mineDmg: 12, mineMax: 5,
    turretCostM: 2, turretCostE: 1, turretHp: 30, turretAtk: 10, turretMax: 4,
    domeCostE: 3, domeAbsorb: 40, domeRegen: 10, domeMax: 2,
    coreUpCostM: 1, coreUpCostP: 1, coreUpHp: 15, coreUpMax: 4,
    scoutCostP: 2, scoutCostE: 1,
    emgFire: 15, emgRepair: 20,
    flankSpd: 3,
    exchangeRate: 2,     // 크리스탈 1개 → 원하는 기본 자원 몇 개
    maxGroups: 8,
  };
  const CFG_LIMIT = { prepMinutes: [1, 90], turns: [3, 15], coreHp: [50, 2000], wrongCooldown: [0, 60], emgSeconds: [8, 90], classCap: [0, 9999] };

  /* ── 예시 문제 은행 (6학년). [과목, 난이도(1 기본·2 심화·3 도전), 문제, 정답, 오답, 오답, 오답] ──
     수업 전에 교사가 내용을 확인하고, 교사 화면 '문제 은행'에서 바꿔 쓸 것. */
  const DEFAULT_BANK = [
    ['수학', 1, '비 3 : 5 에서 기준량은?', '5', '3', '8', '15'],
    ['수학', 1, '12에 대한 3의 비율을 분수로 나타내면?', '1/4', '4', '1/3', '2/3'],
    ['수학', 1, '0.35를 백분율로 나타내면?', '35%', '3.5%', '0.35%', '350%'],
    ['수학', 1, '비율 3/5를 소수로 나타내면?', '0.6', '0.35', '1.6', '0.53'],
    ['수학', 1, '25%를 기약분수로 나타내면?', '1/4', '1/25', '2/5', '5/2'],
    ['수학', 1, '비 5 : 2를 비율(분수)로 나타내면?', '5/2', '2/5', '7/2', '5/7'],
    ['수학', 1, '비교하는 양이 6, 기준량이 10일 때 비율은?', '0.6', '1.6', '6', '0.06'],
    ['수학', 1, '지름이 10cm인 원의 반지름은?', '5cm', '20cm', '10cm', '31.4cm'],
    ['수학', 2, '소금 20g이 녹아 있는 소금물 200g의 진하기는?', '10%', '20%', '5%', '11%'],
    ['수학', 2, '30000원짜리 운동화를 20% 할인하면 얼마인가요?', '24000원', '6000원', '28000원', '29800원'],
    ['수학', 2, '2시간에 120km를 가는 자동차는 1시간에 몇 km를 가나요?', '60km', '240km', '120km', '30km'],
    ['수학', 2, '넓이 50㎢인 마을에 400명이 살 때, 1㎢에 사는 사람 수는?', '8명', '4명', '20명', '80명'],
    ['수학', 2, '20타수 6안타인 타자의 타율은?', '0.3', '0.6', '0.2', '3.3'],
    ['수학', 2, '반지름이 5cm인 원의 원주는? (원주율 3.14)', '31.4cm', '15.7cm', '78.5cm', '314cm'],
    ['수학', 2, '1.2 ÷ 0.4 = ?', '3', '0.3', '30', '4.8'],
    ['수학', 3, '비례식 3 : 4 = □ : 20 에서 □는?', '15', '12', '16', '60'],
    ['수학', 3, '반지름이 4cm인 원의 넓이는? (원주율 3.14)', '50.24㎠', '25.12㎠', '12.56㎠', '100.48㎠'],
    ['수학', 3, '사탕 35개를 3 : 4로 나누면 적은 쪽은 몇 개?', '15개', '20개', '12개', '5개'],
    ['수학', 3, '어떤 수의 40%가 24일 때, 어떤 수는?', '60', '9.6', '64', '96'],
    ['수학', 3, '10000원짜리 물건값이 10% 오른 뒤, 다시 10% 내리면?', '9900원', '10000원', '10100원', '9000원'],
    ['수학', 3, '0.6 : 0.8을 가장 간단한 자연수의 비로 나타내면?', '3 : 4', '6 : 8', '4 : 3', '2 : 3'],
    ['수학', 3, '3/4 ÷ 3/8 = ?', '2', '9/32', '1/2', '3'],

    ['과학', 1, '지구가 하루에 한 바퀴씩 서쪽에서 동쪽으로 도는 것은?', '자전', '공전', '월식', '일식'],
    ['과학', 1, '달의 모양이 바뀌어 다시 같은 모양이 되기까지 걸리는 시간은?', '약 30일', '약 7일', '약 15일', '약 365일'],
    ['과학', 1, '식물이 빛을 이용해 스스로 양분을 만드는 작용은?', '광합성', '증산 작용', '소화', '호흡'],
    ['과학', 1, '산소의 성질로 옳은 것은?', '다른 물질이 타는 것을 돕는다', '석회수를 뿌옇게 만든다', '불을 끄는 데 쓰인다', '노란색을 띤다'],
    ['과학', 1, '석회수를 뿌옇게 흐리게 만드는 기체는?', '이산화 탄소', '산소', '질소', '수소'],
    ['과학', 1, '볼록 렌즈의 생김새로 옳은 것은?', '가운데가 가장자리보다 두껍다', '가운데가 가장자리보다 얇다', '빛을 모두 반사한다', '빛이 통과하지 못한다'],
    ['과학', 1, '전구 두 개를 한 줄로 이어 연결하는 방법은?', '직렬연결', '병렬연결', '교차연결', '단독연결'],
    ['과학', 1, '물질이 타는 데 필요한 조건이 아닌 것은?', '물', '탈 물질', '산소', '발화점 이상의 온도'],
    ['과학', 2, '우리나라에서 태양의 남중 고도가 가장 높은 계절은?', '여름', '겨울', '봄', '가을'],
    ['과학', 2, '혈액을 온몸으로 보내는 펌프 역할을 하는 기관은?', '심장', '폐', '위', '콩팥'],
    ['과학', 2, '혈액 속 노폐물을 걸러 오줌을 만드는 기관은?', '콩팥', '간', '작은창자', '기관'],
    ['과학', 2, '주사기에 공기를 넣고 피스톤을 누르면 공기의 부피는?', '작아진다', '커진다', '변하지 않는다', '없어진다'],
    ['과학', 2, '식물의 뿌리가 하는 일이 아닌 것은?', '빛으로 양분을 만든다', '물을 흡수한다', '식물을 지지한다', '양분을 저장하기도 한다'],
    ['과학', 2, '프리즘을 통과한 햇빛이 여러 색으로 나뉘는 것으로 알 수 있는 것은?', '햇빛은 여러 가지 색의 빛으로 되어 있다', '햇빛은 한 가지 색이다', '빛은 꺾이지 않는다', '프리즘이 색을 칠한다'],
    ['과학', 2, '묽은 과산화 수소수를 이산화 망가니즈에 떨어뜨리면 발생하는 기체는?', '산소', '이산화 탄소', '질소', '수증기'],
    ['과학', 3, '지구의 자전축이 기울어진 채 공전하기 때문에 생기는 현상은?', '계절의 변화', '낮과 밤', '달의 모양 변화', '밀물과 썰물'],
    ['과학', 3, '해가 진 직후 남쪽 하늘에 보이는, 오른쪽이 밝은 반달은?', '상현달', '하현달', '그믐달', '보름달'],
    ['과학', 3, '전자석의 세기를 더 세게 하는 방법은?', '전지를 직렬로 더 연결한다', '전지를 병렬로 더 연결한다', '코일을 감은 횟수를 줄인다', '철심을 뺀다'],
    ['과학', 3, '타는 촛불을 집기병으로 덮으면 불이 꺼지는 까닭은?', '산소가 부족해져서', '이산화 탄소가 없어져서', '온도가 너무 높아져서', '초가 다 녹아서'],
    ['과학', 3, '이산화 탄소를 만들 수 있는 물질의 짝은?', '진한 식초 + 탄산수소 나트륨', '묽은 과산화 수소수 + 이산화 망가니즈', '물 + 소금', '설탕 + 물'],

    ['사회', 1, '대한민국의 주권은 누구에게 있나요?', '국민', '대통령', '국회', '법원'],
    ['사회', 1, '법을 만드는 국가 기관은?', '국회', '정부', '법원', '헌법재판소'],
    ['사회', 1, '법에 따라 재판을 하는 국가 기관은?', '법원', '국회', '정부', '선거관리위원회'],
    ['사회', 1, '민주 선거의 4원칙이 아닌 것은?', '공개 선거', '보통 선거', '평등 선거', '직접 선거'],
    ['사회', 1, '세계에서 면적이 가장 넓은 나라는?', '러시아', '캐나다', '중국', '미국'],
    ['사회', 1, '적도를 기준으로 남북으로 얼마나 떨어졌는지 나타낸 것은?', '위도', '경도', '본초 자오선', '날짜 변경선'],
    ['사회', 1, '가계가 하는 일로 알맞은 것은?', '생산에 참여해 번 소득으로 소비한다', '물건을 만들어 팔아 이윤을 얻는다', '법을 만든다', '재판을 한다'],
    ['사회', 2, '국가 권력을 나누어 서로 견제하게 하는 원리는?', '삼권 분립', '다수결의 원칙', '지방 자치', '국민 투표'],
    ['사회', 2, '오세아니아 대륙에 있는 나라는?', '오스트레일리아', '브라질', '이집트', '캐나다'],
    ['사회', 2, '나라와 나라 사이에 물건과 서비스를 사고파는 것은?', '무역', '저축', '세금', '선거'],
    ['사회', 2, '다수결의 원칙을 쓸 때 주의할 점은?', '소수의 의견도 존중한다', '소수의 의견은 무시한다', '한 사람이 결정한다', '다수가 항상 옳다고 본다'],
    ['사회', 2, '적도 부근에서 주로 나타나는 기후는?', '열대 기후', '한대 기후', '온대 기후', '냉대 기후'],
    ['사회', 2, '기업이 하는 일로 알맞은 것은?', '물건을 생산해 팔고 이윤을 얻는다', '법을 만든다', '재판을 한다', '세금을 걷는다'],
    ['사회', 2, '남북한이 1991년에 함께 가입한 국제기구는?', '국제 연합(UN)', '유럽 연합(EU)', '세계 무역 기구(WTO)', '아세안(ASEAN)'],
    ['사회', 3, '1960년대 우리나라 경제 성장을 이끈 주요 산업은?', '섬유·신발 같은 경공업', '반도체 산업', '인공지능 산업', '우주 항공 산업'],
    ['사회', 3, '경도 0°인 본초 자오선이 지나는 도시는?', '런던', '파리', '서울', '뉴욕'],
    ['사회', 3, '어린이의 권리를 보호하고 돕는 국제기구는?', '유니세프', '세계 보건 기구', '국제 원자력 기구', '세계 무역 기구'],
    ['사회', 3, '국회가 하는 일이 아닌 것은?', '재판을 한다', '법을 만든다', '나라 살림(예산)을 심의한다', '국정 감사를 한다'],
    ['사회', 3, '주민이 지역의 일을 스스로 결정하고 처리하는 제도는?', '지방 자치 제도', '삼권 분립', '국민 투표', '헌법 재판'],
  ];

  const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'\`\\\\]/g, '').replace(/\\s+/g, ' ').trim().slice(0, n);
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const emptyRes = () => ({ m: 0, e: 0, p: 0, c: 0 });
  const canPay = (res, cost) => RES.every((k) => (res[k] || 0) >= (cost[k] || 0));
  const pay = (res, cost, sign = 1) => { for (const k of RES) res[k] = (res[k] || 0) - sign * (cost[k] || 0); };
  const addCost = (a, b) => { const r = { ...a }; for (const k of RES) if (b[k]) r[k] = (r[k] || 0) + b[k]; return r; };

  function parseBank(list) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (const r of list.slice(0, 600)) {
      if (!Array.isArray(r) || r.length < 5) continue;
      const s = clean(r[0], 4), d = Math.min(3, Math.max(1, parseInt(r[1], 10) || 1));
      if (!SUBJECT_RES[s]) continue;
      const q = clean(r[2], 160), a = clean(r[3], 60);
      const w = r.slice(4, 7).map((x) => clean(x, 60)).filter((x) => x && x !== a);
      if (!q || !a || !w.length) continue;
      out.push([s, d, q, a, ...w]);
    }
    return out;
  }

  /* 우주선 설계 → 능력치 (화면에서도 그대로 씀) */
  function shipStats(ship, data) {
    data = data || DATA;
    const h = ship && data.hulls[ship.hull];
    if (!h) return null;
    let hp = h.hp, spd = h.spd, guard = 0, heal = 0, radar = false, stealth = 0, atkPct = 0;
    const weapons = [];
    for (const k of ship.parts || []) {
      const p = k && data.parts[k];
      if (!p) continue;
      if (p.atk) weapons.push({ k, atk: p.atk, vs: p.vs || {}, every: p.every || 1 });
      hp += p.hp || 0; spd += p.spd || 0; guard += p.guard || 0; heal += p.heal || 0; atkPct += p.atkPct || 0;
      if (p.radar) radar = true;
      stealth = Math.max(stealth, p.stealth || 0);
    }
    guard = Math.min(guard, 10);
    const atk = Math.round(weapons.reduce((s, w) => s + w.atk / w.every, 0) * (1 + atkPct / 100));
    return { hp, spd, guard, heal, radar, stealth, atkPct, weapons, atk };
  }
  function shipCost(ship, data) {
    data = data || DATA;
    const h = ship && data.hulls[ship.hull];
    if (!h) return emptyRes();
    let c = addCost(emptyRes(), h.cost);
    for (const k of ship.parts || []) if (k && data.parts[k]) c = addCost(c, data.parts[k].cost);
    return c;
  }
  function defCost(cfg, kind) {
    if (kind === 'mine') return { m: cfg.mineCostM };
    if (kind === 'turret') return { m: cfg.turretCostM, e: cfg.turretCostE };
    if (kind === 'dome') return { e: cfg.domeCostE };
    if (kind === 'coreUp') return { m: cfg.coreUpCostM, p: cfg.coreUpCostP };
    return null;
  }
  function defMax(cfg, kind) {
    return { mine: cfg.mineMax, turret: cfg.turretMax, dome: cfg.domeMax, coreUp: cfg.coreUpMax }[kind] || 0;
  }

  /* ══════════════════════════════════════════════════════════
     방 하나의 게임 상태
     ══════════════════════════════════════════════════════════ */
  class FleetGame {
    constructor(saved) {
      this.clients = {};      // 접속 중인 화면 (저장하지 않음)
      if (saved) { Object.assign(this, saved); this.clients = {}; return; }
      this.code = '';
      this.created = 0;
      this.hostToken = '';
      this.phase = 'lobby';
      this.deadline = 0;
      this.seed = (Math.random() * 2 ** 31) | 0;
      this.cfg = { ...DEFAULT_CFG };
      this.data = JSON.parse(JSON.stringify(DATA));
      this.bank = DEFAULT_BANK.slice();
      this.sides = {};
      for (const s of SIDES) this.sides[s] = this._newSide(s);
      this.groups = {};
      this.battle = null;
      this.result = null;
      this.notice = '';
      this.lastActive = 0;
    }
    _newSide(s) {
      return { name: s === 'A' ? '1반' : '2반', vault: emptyRes(), def: { mine: 0, turret: 0, dome: 0, coreUp: 0 }, scouted: false, earned: 0, screens: [] };
    }
    toJSON() { const o = { ...this }; delete o.clients; return o; }

    _rand() { // 결정적 난수 (mulberry32)
      let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    _shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this._rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

    setup({ code, hostToken, cfg, bank, data, now }) {
      this.code = code; this.hostToken = hostToken; this.created = now; this.lastActive = now;
      if (cfg) this._applyCfg(cfg);
      if (data) this._applyData(data);
      const b = parseBank(bank);
      if (b.length >= 6) this.bank = b;
    }
    _applyCfg(cfg) {
      for (const k of Object.keys(DEFAULT_CFG)) {
        if (typeof cfg[k] !== 'number' || !isFinite(cfg[k])) continue;
        let v = cfg[k];
        const lim = CFG_LIMIT[k] || [0, 9999];
        v = Math.min(lim[1], Math.max(lim[0], v));
        this.cfg[k] = k === 'prepMinutes' ? Math.round(v * 2) / 2 : Math.round(v);
      }
    }
    _applyData(d) { // 부품 수치만 숫자로 덮어씀 (구조는 유지)
      for (const sec of ['hulls', 'parts']) {
        if (!d || !d[sec]) continue;
        for (const k of Object.keys(this.data[sec])) {
          const src = d[sec][k], dst = this.data[sec][k];
          if (!src || typeof src !== 'object') continue;
          for (const f of ['slots', 'hp', 'spd', 'atk', 'guard', 'heal', 'stealth', 'atkPct', 'every']) {
            if (typeof src[f] === 'number' && f in dst) dst[f] = Math.max(0, Math.min(999, Math.round(src[f])));
          }
          if (src.cost && typeof src.cost === 'object') {
            const c = {};
            for (const r of RES) if (typeof src.cost[r] === 'number' && src.cost[r] > 0) c[r] = Math.min(99, Math.round(src.cost[r]));
            dst.cost = c;
          }
          if (src.vs && typeof src.vs === 'object' && dst.vs) {
            for (const v of Object.keys(dst.vs)) if (typeof src.vs[v] === 'number') dst.vs[v] = Math.max(0, Math.min(10, src.vs[v]));
          }
        }
      }
      for (const h of Object.values(this.data.hulls)) h.slots = Math.min(8, Math.max(1, h.slots));
    }

    /* ── 접속 관리 ── */
    connect(cid, token, now) {
      token = clean(token, 40) || 'x' + cid;
      const c = { cid, token, role: 'none', side: null, key: null };
      this.clients[cid] = c;
      // 다시 들어온 기기는 하던 역할로 되돌림
      for (const g of Object.values(this.groups)) if (g.token === token) { c.role = 'group'; c.side = g.side; c.key = g.key; }
      if (c.role === 'none') for (const s of SIDES) if (this.sides[s].screens.includes(token)) { c.role = 'class'; c.side = s; }
      if (c.role === 'none' && token === this.hostToken) c.role = 'watch';
      this.lastActive = now;
    }
    disconnect(cid) { delete this.clients[cid]; }
    isHost(c) { return c && c.token === this.hostToken; }
    _online(key) { return Object.values(this.clients).some((c) => c.key === key); }

    _newGroup(side, no, token, now) {
      const key = side + no;
      const g = {
        key, side, no, token, name: no + '모둠', res: emptyRes(), solved: 0, wrong: 0,
        q: null, qAns: -1, used: [], cooldownUntil: 0, last: null,
        ship: { hull: null, parts: [], color: (no - 1) % 8, emblem: (no - 1) % 10, role: 'atk', card: 'none', name: '' },
        emgTried: -1,
      };
      if (this.phase === 'prep') this._giveStart(g);
      this.groups[key] = g;
      return g;
    }
    _giveStart(g) {
      const C = this.cfg;
      g.res = { m: C.startM, e: C.startE, p: C.startP, c: C.startC };
      g.ship = { ...g.ship, hull: null, parts: [] };
    }

    /* ── 메시지 처리. 반환값: 그 화면에만 보낼 짧은 알림(문자열) 또는 null ── */
    message(cid, m, now) {
      const c = this.clients[cid];
      if (!c || !m || typeof m.t !== 'string') return null;
      this.lastActive = now;
      const host = this.isHost(c);
      const C = this.cfg;
      const sideOf = (x) => (SIDES.includes(x) ? x : null);
      // 반 단위 조작 권한: 그 반 화면 또는 방장
      const canClass = (s) => s && ((c.role === 'class' && c.side === s) || host);

      switch (m.t) {
        case 'claim': {
          if (m.role === 'class') {
            const s = sideOf(m.side); if (!s) return '반을 골라 주세요.';
            for (const x of SIDES) this.sides[x].screens = this.sides[x].screens.filter((t) => t !== c.token);
            this.sides[s].screens = [...this.sides[s].screens, c.token].slice(-6);
            c.role = 'class'; c.side = s; c.key = null;
            if (m.name) this.sides[s].name = clean(m.name, 12) || this.sides[s].name;
            return null;
          }
          if (m.role === 'group') {
            const s = sideOf(m.side), no = parseInt(m.no, 10);
            if (!s || !(no >= 1 && no <= C.maxGroups)) return '반과 모둠 번호를 골라 주세요.';
            if (this.phase === 'battle' || this.phase === 'result') {
              if (!this.groups[s + no]) return '전투 중에는 새 모둠이 들어올 수 없어요.';
            }
            let g = this.groups[s + no];
            if (!g) g = this._newGroup(s, no, c.token, now);
            g.token = c.token; // 같은 번호로 다시 들어오면 그 기기로 넘겨 줌
            for (const x of Object.values(this.clients)) if (x !== c && x.key === g.key) { x.role = 'none'; x.key = null; x.side = null; }
            c.role = 'group'; c.side = s; c.key = g.key;
            return null;
          }
          if (m.role === 'watch') { c.role = 'watch'; c.side = null; c.key = null; return null; }
          return null;
        }
        case 'leave': { // 처음 화면으로
          if (c.role === 'class') this.sides[c.side].screens = this.sides[c.side].screens.filter((t) => t !== c.token);
          if (c.role === 'group' && this.groups[c.key]) this.groups[c.key].token = '';
          c.role = 'none'; c.side = null; c.key = null;
          return null;
        }

        /* ── 방장 ── */
        case 'cfg': {
          if (!host) return null;
          if (this.phase !== 'lobby') return '설정은 대기실에서만 바꿀 수 있어요.';
          if (m.cfg) this._applyCfg(m.cfg);
          if (m.data) this._applyData(m.data);
          if (m.bank) { const b = parseBank(m.bank); if (b.length >= 6) this.bank = b; else return '문제가 6개 이상 있어야 해요.'; }
          return '설정을 저장했어요.';
        }
        case 'start_prep': {
          if (!host || this.phase !== 'lobby') return null;
          this.phase = 'prep';
          this.deadline = now + C.prepMinutes * 60000;
          for (const g of Object.values(this.groups)) { this._giveStart(g); g.solved = 0; g.wrong = 0; g.q = null; g.last = null; g.cooldownUntil = 0; }
          for (const s of SIDES) { const S = this.sides[s]; S.vault = emptyRes(); S.def = { mine: 0, turret: 0, dome: 0, coreUp: 0 }; S.scouted = false; S.earned = 0; }
          this.notice = '준비 시작! 문제를 풀어 자원을 모으고 우주선을 만드세요.';
          return null;
        }
        case 'add_time': {
          if (!host || this.phase !== 'prep') return null;
          this.deadline = Math.max(this.deadline, now) + 60000;
          return null;
        }
        case 'start_battle': {
          if (!host || this.phase !== 'prep') return null;
          this._startBattle(now);
          return null;
        }
        case 'reset': { // 같은 모둠 그대로 새 판
          if (!host) return null;
          this.phase = 'lobby'; this.battle = null; this.result = null; this.deadline = 0;
          for (const g of Object.values(this.groups)) { g.res = emptyRes(); g.ship = { ...g.ship, hull: null, parts: [] }; g.q = null; g.last = null; g.solved = 0; g.wrong = 0; }
          for (const s of SIDES) { const S = this.sides[s]; S.vault = emptyRes(); S.def = { mine: 0, turret: 0, dome: 0, coreUp: 0 }; S.scouted = false; S.earned = 0; }
          this.notice = '';
          return null;
        }
        case 'remove_group': {
          const g = this.groups[m.key];
          if (!g || !canClass(g.side) || this.phase === 'battle') return null;
          for (const x of Object.values(this.clients)) if (x.key === g.key) { x.role = 'none'; x.key = null; x.side = null; }
          delete this.groups[g.key];
          return null;
        }

        /* ── 반 화면 ── */
        case 'class_name': {
          const s = sideOf(m.side); if (!canClass(s)) return null;
          this.sides[s].name = clean(m.name, 12) || this.sides[s].name;
          return null;
        }
        case 'def': {
          const s = sideOf(m.side); if (!canClass(s)) return null;
          if (this.phase !== 'prep') return '기지 방어는 준비 단계에서만 지을 수 있어요.';
          const S = this.sides[s], cost = defCost(C, m.kind); if (!cost) return null;
          if (m.dir > 0) {
            if (S.def[m.kind] >= defMax(C, m.kind)) return '더 지을 수 없어요 (최대 ' + defMax(C, m.kind) + '개).';
            if (!canPay(S.vault, cost)) return '기지 금고의 자원이 모자라요. 모둠에게 기부를 부탁하세요.';
            pay(S.vault, cost); S.def[m.kind]++;
          } else if (S.def[m.kind] > 0) { pay(S.vault, cost, -1); S.def[m.kind]--; }
          return null;
        }
        case 'scout': {
          const s = sideOf(m.side); if (!canClass(s)) return null;
          if (this.phase !== 'prep') return null;
          const S = this.sides[s];
          if (S.scouted) return '이미 정찰했어요.';
          const cost = { p: C.scoutCostP, e: C.scoutCostE };
          if (!canPay(S.vault, cost)) return '정찰에 필요한 자원이 모자라요.';
          pay(S.vault, cost); S.scouted = true;
          return '정찰 성공! 상대 기지 방어가 보여요.';
        }
        case 'bonus': { // 설명 보너스: 교사가 확인 후 크리스탈 지급
          const g = this.groups[m.key];
          if (!g || !canClass(g.side) || this.phase === 'battle' || this.phase === 'result') return null;
          g.res.c += 1;
          g.last = { ok: true, text: '설명 보너스! 💎 크리스탈 +1', at: now };
          return null;
        }

        /* ── 모둠 ── */
        case 'pick': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g) return null;
          if (this.phase !== 'prep') return '아직 준비 단계가 아니에요.';
          if (now < g.cooldownUntil) return null;
          if (!SUBJECT_RES[m.subj]) return null;
          const d = Math.min(3, Math.max(1, m.diff | 0));
          this._pickQuestion(g, m.subj, d);
          if (!g.q) return '이 과목에 문제가 없어요.';
          return null;
        }
        case 'answer': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g || !g.q) return null;
          if (this.phase !== 'prep') return null;
          const i = m.i | 0, q = g.q;
          if (i === g.qAns) {
            const r = SUBJECT_RES[q.subj];
            const gain = emptyRes();
            gain[r] = [0, C.reward1, C.reward2, C.reward3][q.diff];
            if (q.diff === 3) gain.c = C.crystal3;
            const S = this.sides[g.side];
            const total = gain.m + gain.e + gain.p + gain.c;
            if (C.classCap > 0 && S.earned + total > C.classCap) {
              g.last = { ok: true, text: '정답! 하지만 반 자원 상한(' + C.classCap + ')에 닿았어요.', at: now };
            } else {
              for (const k of RES) g.res[k] += gain[k];
              S.earned += total;
              g.last = { ok: true, gain, text: '정답!', at: now };
            }
            g.solved++;
          } else {
            g.wrong++;
            g.cooldownUntil = now + C.wrongCooldown * 1000;
            g.last = { ok: false, text: '아쉬워요. 정답은 「' + q.choices[g.qAns] + '」', at: now };
          }
          g.q = null; g.qAns = -1;
          return null;
        }
        case 'skip': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g || !g.q) return null;
          g.q = null; g.qAns = -1; g.cooldownUntil = now + Math.min(5, C.wrongCooldown) * 1000;
          return null;
        }
        case 'build': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g) return null;
          const cosmetic = m.op === 'look' || m.op === 'role' || m.op === 'card';
          if (this.phase !== 'prep' && !(this.phase === 'lobby' && cosmetic)) return '우주선은 준비 단계에서만 고칠 수 있어요.';
          return this._build(g, m);
        }
        case 'exchange': { // 크리스탈 1개 → 기본 자원 여러 개
          const to = ['m', 'e', 'p'].includes(m.to) ? m.to : null;
          if (!to || this.phase !== 'prep') return null;
          let pool = null;
          if (c.role === 'group' && this.groups[c.key]) pool = this.groups[c.key].res;
          else { const s = sideOf(m.side); if (canClass(s)) pool = this.sides[s].vault; }
          if (!pool) return null;
          if (pool.c < 1) return '💎 크리스탈이 없어요.';
          pool.c -= 1; pool[to] += C.exchangeRate;
          return '💎1 → ' + RES_ICON[to] + C.exchangeRate + ' 로 바꿨어요.';
        }
        case 'donate': {
          const g = c.role === 'group' && this.groups[c.key]; if (!g) return null;
          if (this.phase !== 'prep') return null;
          const r = RES.includes(m.res) ? m.res : null, n = Math.max(1, Math.min(99, m.n | 0));
          if (!r || g.res[r] < n) return '자원이 모자라요.';
          g.res[r] -= n; this.sides[g.side].vault[r] += n;
          return RES_ICON[r] + ' ' + n + '개를 기지 금고에 기부했어요.';
        }

        /* ── 전투 중 긴급 문제 ── */
        case 'emg': {
          const g = c.role === 'group' && this.groups[c.key];
          const b = this.battle;
          if (!g || !b || b.sub !== 'emg' || !b.emg || b.emg.winner) return null;
          if (g.emgTried === b.emg.id) return null;
          g.emgTried = b.emg.id;
          if ((m.i | 0) === b.emg.ans) {
            b.emg.winner = g.side; b.emg.by = g.key; b.emg.byName = this._shipName(g);
            b.until = Math.min(b.until, now + 7000);
            return null;
          }
          return '아쉬워요! 다른 친구들을 응원해 주세요.';
        }
        case 'emg_choice': {
          const g = c.role === 'group' && this.groups[c.key];
          const b = this.battle;
          if (!g || !b || b.sub !== 'emg' || !b.emg || b.emg.by !== g.key || b.emg.choice) return null;
          this._applyEmg(m.choice === 'repair' ? 'repair' : 'fire', now);
          return null;
        }
      }
      return null;
    }

    _shipName(g) { return (g.ship.name || g.name || g.key); }

    _pickQuestion(g, subj, diff) {
      let pool = [];
      for (let i = 0; i < this.bank.length; i++) if (this.bank[i][0] === subj && this.bank[i][1] === diff) pool.push(i);
      if (!pool.length) for (let i = 0; i < this.bank.length; i++) if (this.bank[i][0] === subj) pool.push(i);
      if (!pool.length) { g.q = null; return; }
      let fresh = pool.filter((i) => !g.used.includes(i));
      if (!fresh.length) { g.used = g.used.filter((i) => !pool.includes(i)); fresh = pool; }
      const idx = fresh[Math.floor(this._rand() * fresh.length)];
      g.used.push(idx);
      if (g.used.length > 400) g.used = g.used.slice(-200);
      const row = this.bank[idx];
      const choices = this._shuffle(row.slice(3));
      g.q = { subj: row[0], diff: row[1], text: row[2], choices, id: idx };
      g.qAns = choices.indexOf(row[3]);
    }

    _build(g, m) {
      const D = this.data, sh = g.ship;
      const cost = shipCost(sh, D);
      if (m.op === 'hull') {
        const h = m.hull === null ? null : D.hulls[m.hull];
        if (m.hull !== null && !h) return null;
        if (sh.hull === m.hull) return null;
        // 이전 설계를 모두 돌려받고 새 선체를 삼
        const after = { ...g.res }; pay(after, cost, -1);
        if (h && !canPay(after, h.cost)) return '선체를 만들 자원이 모자라요.';
        g.res = after;
        sh.hull = m.hull; sh.parts = [];
        if (h) { pay(g.res, h.cost); sh.parts = new Array(h.slots).fill(null); }
        return null;
      }
      if (m.op === 'part') {
        const h = D.hulls[sh.hull]; if (!h) return '먼저 선체를 고르세요.';
        const i = m.slot | 0; if (i < 0 || i >= h.slots) return null;
        const old = sh.parts[i], np = m.part ? D.parts[m.part] : null;
        if (m.part && !np) return null;
        const after = { ...g.res };
        if (old && D.parts[old]) pay(after, D.parts[old].cost, -1);
        if (np && !canPay(after, np.cost)) return np.name + '에 필요한 자원이 모자라요.';
        if (np) pay(after, np.cost);
        g.res = after; sh.parts[i] = m.part || null;
        return null;
      }
      if (m.op === 'look') {
        if (typeof m.color === 'number') sh.color = Math.abs(m.color | 0) % 8;
        if (typeof m.emblem === 'number') sh.emblem = Math.abs(m.emblem | 0) % 10;
        if (typeof m.name === 'string') sh.name = clean(m.name, 10);
        return null;
      }
      if (m.op === 'role') { sh.role = m.role === 'def' ? 'def' : 'atk'; return null; }
      if (m.op === 'card') { sh.card = D.cards[m.card] ? m.card : 'none'; return null; }
      return null;
    }

    /* ── 전투 ── */
    _startBattle(now) {
      const C = this.cfg, D = this.data;
      const b = {
        id: (this.battleNo = (this.battleNo || 0) + 1), turn: 0, sub: 'intro', until: now + 6000, seq: 1, log: [], history: [],
        ships: {}, turrets: [], domes: [], core: {}, mines: {}, dmg: { A: 0, B: 0 }, stats: {}, emg: null, emgCount: 0,
      };
      for (const s of SIDES) {
        const S = this.sides[s];
        const coreMax = C.coreHp + S.def.coreUp * C.coreUpHp;
        b.core[s] = { id: s + '_core', kind: 'core', side: s, hp: coreMax, max: coreMax };
        b.mines[s] = S.def.mine;
        for (let i = 0; i < S.def.turret; i++) b.turrets.push({ id: s + '_t' + i, kind: 'turret', side: s, hp: C.turretHp, max: C.turretHp, atk: C.turretAtk, spd: 2 });
        for (let i = 0; i < S.def.dome; i++) b.domes.push({ id: s + '_d' + i, kind: 'dome', side: s, absorb: C.domeAbsorb, max: C.domeAbsorb });
      }
      for (const g of Object.values(this.groups)) {
        const st = shipStats(g.ship, D);
        if (!st) continue;
        b.ships[g.key] = {
          id: g.key, kind: 'ship', side: g.side, role: g.ship.role, card: g.ship.card,
          name: this._shipName(g), hp: st.hp, max: st.hp, spd: st.spd, guard: st.guard, heal: st.heal,
          radar: st.radar, stealth: st.stealth, atkPct: st.atkPct, weapons: st.weapons,
          design: { hull: g.ship.hull, parts: g.ship.parts.slice(), color: g.ship.color, emblem: g.ship.emblem },
        };
        b.stats[g.key] = { dmg: 0, kills: 0 };
      }
      for (const g of Object.values(this.groups)) { g.q = null; g.qAns = -1; }
      this.battle = b;
      this.phase = 'battle';
      this.deadline = 0;
      this.notice = '전투 시작!';
    }

    _alive(u) { return u.kind === 'dome' ? u.absorb > 0 : u.hp > 0; }
    _loc(u) { return u.kind === 'ship' && u.role === 'atk' ? other(u.side) : u.side; }
    _visible(u, viewer, T) {
      if (u.kind !== 'ship' || !(u.stealth >= T)) return true;
      const base = this._loc(u);
      return Object.values(this.battle.ships).some((s) => s.hp > 0 && s.side === viewer && this._loc(s) === base && s.radar);
    }
    _targets(u, T) {
      const b = this.battle, E = other(u.side);
      const ships = Object.values(b.ships);
      if (u.kind !== 'ship' || u.role === 'def') {
        return ships.filter((s) => s.hp > 0 && s.side === E && s.role === 'atk' && this._visible(s, u.side, T));
      }
      let layer2 = [...b.turrets.filter((t) => t.side === E && t.hp > 0), ...ships.filter((s) => s.side === E && s.role === 'def' && s.hp > 0 && this._visible(s, u.side, T))];
      if (u.card === 'flank' && u.spd >= this.cfg.flankSpd) layer2 = [];
      if (layer2.length) return layer2;
      const domes = b.domes.filter((d) => d.side === E && d.absorb > 0);
      if (domes.length) return domes;
      return b.core[E].hp > 0 ? [b.core[E]] : [];
    }
    _front(E) { // 긴급 포격이 맞는 곳: 상대 기지의 가장 바깥 층
      const b = this.battle;
      const l2 = [...b.turrets.filter((t) => t.side === E && t.hp > 0), ...Object.values(b.ships).filter((s) => s.side === E && s.role === 'def' && s.hp > 0)];
      if (l2.length) return l2.sort((x, y) => x.hp - y.hp)[0];
      const d = b.domes.filter((x) => x.side === E && x.absorb > 0);
      if (d.length) return d.sort((x, y) => x.absorb - y.absorb)[0];
      return b.core[E];
    }
    _damage(src, tgt, w, ev) {
      const b = this.battle, cards = this.data.cards;
      const mult = (w.vs && w.vs[tgt.kind]) || 1;
      let d = w.atk * mult * (1 + (src.atkPct || 0) / 100);
      if (src.kind === 'ship' && cards[src.card]) d *= cards[src.card].out || 1;
      if (tgt.kind === 'ship') { d *= (cards[tgt.card] && cards[tgt.card].in) || 1; d -= tgt.guard || 0; }
      d = Math.max(1, Math.round(d));
      let kill;
      if (tgt.kind === 'dome') { tgt.absorb = Math.max(0, tgt.absorb - d); kill = tgt.absorb === 0; }
      else { tgt.hp = Math.max(0, tgt.hp - d); kill = tgt.hp === 0; }
      if (b.stats[src.id]) { b.stats[src.id].dmg += d; if (kill) b.stats[src.id].kills++; }
      if (src.side) b.dmg[src.side] += d;
      ev.push({ a: src.id, t: tgt.id, k: w.k, d, x: mult > 1 ? mult : 0, kill });
    }

    _resolveTurn() {
      const b = this.battle, C = this.cfg, cards = this.data.cards;
      b.turn++;
      const T = b.turn, ev = [];
      const ships = Object.values(b.ships);
      // 1층: 기뢰 (첫 턴, 상대 기지에 들어오는 순간)
      if (T === 1) {
        for (const S of SIDES) {
          const atk = ships.filter((s) => s.side !== S && s.role === 'atk' && s.hp > 0).sort((x, y) => y.spd - x.spd);
          for (const s of atk) {
            if (b.mines[S] <= 0) break;
            if (s.radar) { ev.push({ a: S + '_mine', t: s.id, k: 'dodge', d: 0 }); continue; }
            const dmg = C.mineDmg * (s.card === 'flank' && s.spd >= C.flankSpd ? 2 : 1);
            b.mines[S]--;
            this._damage({ id: S + '_mine', side: S, kind: 'mine' }, s, { k: 'mine', atk: dmg + (s.guard || 0), vs: {} }, ev);
          }
        }
      }
      // 속도 순서로 행동
      const actors = [...ships.filter((s) => s.hp > 0), ...b.turrets.filter((t) => t.hp > 0)]
        .map((u) => ({ u, r: this._rand() }))
        .sort((x, y) => y.u.spd - x.u.spd || x.r - y.r)
        .map((x) => x.u);
      for (const u of actors) {
        if (u.hp <= 0) continue;
        if (u.kind === 'turret') {
          const tg = this._targets(u, T).sort((x, y) => x.hp - y.hp);
          if (tg.length) this._damage(u, tg[0], { k: 'turret', atk: u.atk, vs: {} }, ev);
          continue;
        }
        for (const w of u.weapons) {
          if (w.every > 1 && (T - 1) % w.every !== 0) continue;
          const cands = this._targets(u, T);
          if (!cands.length) break;
          let best = null, bm = -1, bh = 0;
          for (const t of cands) {
            const m = (w.vs && w.vs[t.kind]) || 1, h = t.kind === 'dome' ? t.absorb : t.hp;
            if (m > bm || (m === bm && h < bh)) { best = t; bm = m; bh = h; }
          }
          this._damage(u, best, w, ev);
        }
      }
      // 턴 끝: 수리, 실드 돔 재충전
      for (const s of ships) {
        if (s.hp <= 0) continue;
        if (s.heal > 0) {
          const allies = ships.filter((x) => x.hp > 0 && x.side === s.side && x.role === s.role && x.hp < x.max).sort((x, y) => (y.max - y.hp) - (x.max - x.hp));
          if (allies.length) { const t = allies[0], h = Math.min(s.heal, t.max - t.hp); t.hp += h; ev.push({ a: s.id, t: t.id, k: 'heal', d: h }); }
        }
        const rg = cards[s.card] && cards[s.card].regen;
        if (rg && s.hp < s.max) { const h = Math.min(rg, s.max - s.hp); s.hp += h; ev.push({ a: s.id, t: s.id, k: 'heal', d: h }); }
      }
      for (const d of b.domes) if (d.absorb > 0 && d.absorb < d.max) { const h = Math.min(C.domeRegen, d.max - d.absorb); d.absorb += h; ev.push({ a: d.id, t: d.id, k: 'regen', d: h }); }
      b.log = ev; b.seq++;
      const dA = ev.filter((e) => e.d && !['heal', 'regen', 'dodge'].includes(e.k) && e.a.startsWith('A')).reduce((s, e) => s + e.d, 0);
      const dB = ev.filter((e) => e.d && !['heal', 'regen', 'dodge'].includes(e.k) && e.a.startsWith('B')).reduce((s, e) => s + e.d, 0);
      b.history.push({ turn: T, A: dA, B: dB, kills: ev.filter((e) => e.kill).length });
      return ev.length;
    }

    _startEmg(now) {
      const b = this.battle, C = this.cfg;
      const pool = [];
      for (let i = 0; i < this.bank.length; i++) if (this.bank[i][1] <= 2) pool.push(i);
      if (!pool.length) for (let i = 0; i < this.bank.length; i++) pool.push(i);
      b.emgUsed = b.emgUsed || [];
      let fresh = pool.filter((i) => !b.emgUsed.includes(i));
      if (!fresh.length) fresh = pool;
      const idx = fresh[Math.floor(this._rand() * fresh.length)];
      b.emgUsed.push(idx);
      const row = this.bank[idx], choices = this._shuffle(row.slice(3));
      b.emgCount++;
      b.emg = { id: b.emgCount, subj: row[0], text: row[2], choices, ans: choices.indexOf(row[3]), winner: null, by: null, byName: '', choice: null, events: [] };
      b.sub = 'emg';
      b.until = now + C.emgSeconds * 1000;
    }
    _applyEmg(choice, now) {
      const b = this.battle, e = b.emg, C = this.cfg;
      if (!e || !e.winner || e.choice) return;
      e.choice = choice;
      const S = e.winner, ev = [];
      if (choice === 'fire') {
        this._damage({ id: S + '_emg', side: S, kind: 'emg' }, this._front(other(S)), { k: 'emg', atk: C.emgFire, vs: {} }, ev);
      } else {
        const mine = Object.values(b.ships).filter((s) => s.side === S && s.hp > 0 && s.hp < s.max).sort((x, y) => (y.max - y.hp) - (x.max - x.hp));
        const t = mine[0] || b.core[S];
        const h = Math.min(C.emgRepair, t.max - t.hp);
        t.hp += h;
        ev.push({ a: S + '_emg', t: t.id, k: 'heal', d: h });
      }
      e.events = ev; b.log = ev; b.seq++;
      e.answer = e.choices[e.ans];
      b.until = now + 2500;
    }
    _over() { const b = this.battle; return b.core.A.hp <= 0 || b.core.B.hp <= 0; }
    _finish(now) {
      const b = this.battle;
      const ratio = { A: b.core.A.hp / b.core.A.max, B: b.core.B.hp / b.core.B.max };
      let winner = null, reason = '';
      if (b.core.A.hp <= 0 && b.core.B.hp <= 0) { reason = 'both'; winner = b.dmg.A === b.dmg.B ? null : (b.dmg.A > b.dmg.B ? 'A' : 'B'); }
      else if (b.core.B.hp <= 0) { winner = 'A'; reason = 'core'; }
      else if (b.core.A.hp <= 0) { winner = 'B'; reason = 'core'; }
      else if (Math.abs(ratio.A - ratio.B) > 1e-9) { winner = ratio.A > ratio.B ? 'A' : 'B'; reason = 'ratio'; }
      else if (b.dmg.A !== b.dmg.B) { winner = b.dmg.A > b.dmg.B ? 'A' : 'B'; reason = 'damage'; }
      else reason = 'draw';
      const mvp = {};
      for (const s of SIDES) {
        let best = null;
        for (const sh of Object.values(b.ships)) if (sh.side === s && (!best || b.stats[sh.id].dmg > b.stats[best.id].dmg)) best = sh;
        mvp[s] = best ? { id: best.id, name: best.name, dmg: b.stats[best.id].dmg, kills: b.stats[best.id].kills } : null;
      }
      this.result = { winner, reason, ratio, core: { A: { hp: b.core.A.hp, max: b.core.A.max }, B: { hp: b.core.B.hp, max: b.core.B.max } }, dmg: { ...b.dmg }, mvp, turns: b.turn };
      b.sub = 'end';
      this.phase = 'result';
      this.notice = '';
    }

    /* 시간이 지나 저절로 일어나는 일 */
    tick(now) {
      let changed = false;
      for (let guard = 0; guard < 6; guard++) {
        if (this.phase === 'prep' && this.deadline && now >= this.deadline) { this._startBattle(now); changed = true; continue; }
        if (this.phase !== 'battle') break;
        const b = this.battle;
        if (now < b.until) break;
        changed = true;
        if (b.sub === 'intro' || b.sub === 'emg') {
          if (b.sub === 'emg' && b.emg && b.emg.winner && !b.emg.choice) { this._applyEmg('fire', now); if (this._over()) { b.sub = 'resolve'; b.until = now + 2500; } continue; }
          if (b.sub === 'emg' && b.emg) b.emg.answer = b.emg.choices[b.emg.ans];
          const n = this._resolveTurn();
          b.sub = 'resolve';
          b.until = now + Math.min(12000, 2200 + n * 260);
          continue;
        }
        if (b.sub === 'resolve') {
          if (this._over() || b.turn >= this.cfg.turns) { this._finish(now); continue; }
          this._startEmg(now);
          continue;
        }
        break;
      }
      return changed;
    }
    nextWake() {
      if (this.phase === 'prep' && this.deadline) return this.deadline;
      if (this.phase === 'battle' && this.battle) return this.battle.until;
      return 0;
    }

    /* ── 화면에 보낼 상태 (화면마다 보이는 것이 다름) ── */
    view(cid, now) {
      const c = this.clients[cid];
      if (!c) return null;
      const host = this.isHost(c);
      const reveal = this.phase === 'battle' || this.phase === 'result';
      const mySide = c.side;
      const sides = {};
      for (const s of SIDES) {
        const S = this.sides[s];
        const own = s === mySide || (c.role === 'watch' && host); // 진행만 하는 방장 화면은 두 반을 모두 봄
        const enemyScout = mySide && s !== mySide && this.sides[mySide].scouted;
        sides[s] = {
          name: S.name, scouted: S.scouted, screens: S.screens.length,
          vault: own ? S.vault : null,
          def: own || reveal || enemyScout ? S.def : null,
          groups: Object.values(this.groups).filter((g) => g.side === s).sort((x, y) => x.no - y.no).map((g) => ({
            key: g.key, no: g.no, name: this._shipName(g), online: this._online(g.key), solved: g.solved,
            hasShip: !!g.ship.hull,
            ship: own || reveal ? g.ship : null,
            res: own ? g.res : null,
          })),
        };
      }
      let group = null;
      if (c.role === 'group' && this.groups[c.key]) {
        const g = this.groups[c.key];
        group = { key: g.key, no: g.no, side: g.side, res: g.res, ship: g.ship, q: g.q, cooldownUntil: g.cooldownUntil, last: g.last, solved: g.solved, emgTried: g.emgTried };
      }
      let battle = null;
      if (this.battle) {
        const b = this.battle;
        battle = {
          id: b.id, turn: b.turn, sub: b.sub, until: b.until, seq: b.seq, log: b.log, history: b.history,
          ships: b.ships, turrets: b.turrets, domes: b.domes, core: b.core, mines: b.mines, dmg: b.dmg, stats: b.stats,
          emg: b.emg ? { id: b.emg.id, subj: b.emg.subj, text: b.emg.text, choices: b.emg.choices, winner: b.emg.winner, by: b.emg.by, byName: b.emg.byName, choice: b.emg.choice, answer: b.emg.answer || null } : null,
        };
      }
      return {
        t: 'state', now, code: this.code, phase: this.phase, deadline: this.deadline, notice: this.notice,
        me: { role: c.role, side: c.side, key: c.key, host },
        cfg: this.cfg, data: this.data, bankSize: this.bank.length,
        bankCount: SIDES.length && ['수학', '과학', '사회'].map((s) => this.bank.filter((r) => r[0] === s).length),
        sides, group, battle, result: this.result,
      };
    }
    bankText() { return this.bank.map((r) => r.join(' | ')).join('\\n'); }
  }

  const api = { FleetGame, DATA, DEFAULT_CFG, DEFAULT_BANK, RES, RES_NAME, RES_ICON, SUBJECT_RES, shipStats, shipCost, defCost, defMax, parseBank, canPay };
  root.SpaceFleet = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

</script>
<script>
'use strict';
/* ══════════════════════════════════════════════════════════════
   별빛 함대 개척전 — 화면
   규칙은 game.js 에 있음. 이 파일은 보여 주기와 버튼 처리만 함.
   ══════════════════════════════════════════════════════════════ */
const SF = window.SpaceFleet;
const DEFAULT_SERVER = 'https://space-fleet.dasooni.workers.dev';   // 다람쌤 교실 방 서버
const COLORS = ['#4f8cff', '#ff5d73', '#3ddc97', '#ffb020', '#b36bff', '#2fd3e0', '#ff7ac6', '#c9d1d9'];
const EMBLEMS = ['⭐', '🌙', '☄️', '🔥', '⚡', '🌊', '🍀', '🦅', '🐉', '🐿️'];
const RES = SF.RES, ICON = SF.RES_ICON, RNAME = SF.RES_NAME;
const SUBJ = [['수학', 'm', '#8fb0ff'], ['과학', 'e', '#ffd44f'], ['사회', 'p', '#7ee0ff']];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const costTxt = (c) => RES.filter((k) => c && c[k]).map((k) => ICON[k] + c[k]).join(' ') || '무료';
const resChips = (r) => \`<span class="res">\${RES.map((k) => \`<span class="chip" title="\${RNAME[k]}">\${ICON[k]} \${r ? r[k] : 0}</span>\`).join('')}</span>\`;

let S = null;            // 서버에서 받은 최신 상태
let conn = null;         // 연결 (서버 또는 혼자 체험)
let offset = 0;          // 서버 시계 - 내 시계
let practice = null;     // 혼자 체험 허브
const ui = { tab: 'mine', slot: 0, layout: '', homeMode: '' };
const srvNow = () => Date.now() + offset;

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('show'), 2600);
}
function token() {
  let t = sessionStorage.getItem('sf_token');
  if (!t) { t = 't' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); sessionStorage.setItem('sf_token', t); }
  return t;
}
function serverBase() {
  const saved = localStorage.getItem('sf_server');
  if (saved) return saved.replace(/\\/+$/, '');
  if (/^https?:$/.test(location.protocol) && /workers\\.dev$/.test(location.hostname)) return location.origin;
  return DEFAULT_SERVER;
}
function send(m) { if (conn) conn.send(m); }

/* ══════════════════════════════════════════════════════════════
   우주선 그림 (선체 + 부품 위치에 따라 생김새가 달라짐)
   ══════════════════════════════════════════════════════════════ */
const SLOTPOS = {
  scout: [[66, 24], [66, 56]],
  cruiser: [[56, 13], [56, 67], [97, 40], [33, 40]],
  battleship: [[40, 11], [40, 69], [72, 15], [72, 65], [104, 40], [22, 40]],
};
const SLOTNAME = {
  scout: ['위 날개', '아래 날개'],
  cruiser: ['위 날개', '아래 날개', '뱃머리', '꼬리'],
  battleship: ['위 앞날개', '아래 앞날개', '위 뒷날개', '아래 뒷날개', '뱃머리', '꼬리'],
};
function partGlyph(k) {
  switch (k) {
    case 'laser': return '<rect x="-3" y="-2.2" width="22" height="4.4" rx="1.5" fill="#d9e2f2"/><rect x="-5" y="-4" width="8" height="8" rx="2" fill="#7c8aa8"/><circle cx="20" cy="0" r="3.2" fill="#ff4d4d"/>';
    case 'missile': return '<rect x="-9" y="-7" width="18" height="14" rx="3" fill="#5a6584"/><path d="M-5 -4 l9 4 l-9 4z" fill="#ffb020"/><circle cx="7" cy="-3.5" r="1.6" fill="#ffb020"/><circle cx="7" cy="3.5" r="1.6" fill="#ffb020"/>';
    case 'ion': return '<circle r="9.5" fill="none" stroke="#2fd3e0" stroke-width="1.6" opacity=".6"/><circle r="6" fill="#2fd3e0"/><circle r="2.5" fill="#e8ffff"/>';
    case 'torpedo': return '<ellipse rx="12" ry="5.5" fill="#b36bff"/><path d="M-11 0 l-6 -6 v12z" fill="#7a3fd1"/><circle cx="7" cy="0" r="2" fill="#f3dcff"/>';
    case 'armor': return '<path d="M-9 -7 h18 l4 7 l-4 7 h-18 l-4 -7z" fill="#8b95a5" stroke="#4a5266" stroke-width="1.5"/><path d="M-4 -7 v14 M4 -7 v14" stroke="#4a5266" stroke-width="1.2"/>';
    case 'shield': return '<circle r="5" fill="#7fd8ff"/><circle r="8.5" fill="none" stroke="#7fd8ff" stroke-width="1.4" stroke-dasharray="3 2"/>';
    case 'thruster': return '<rect x="-4" y="-5" width="8" height="10" rx="2" fill="#6b7590"/><path d="M-4 -4.5 L-20 0 L-4 4.5z" fill="#ff9a3c"/><path d="M-4 -2.5 L-13 0 L-4 2.5z" fill="#ffe08a"/>';
    case 'drone': return '<line x1="0" y1="0" x2="0" y2="-8" stroke="#aab" stroke-width="1"/><g transform="translate(0,-11)"><rect x="-3.5" y="-3.5" width="7" height="7" rx="1.5" fill="#e6e9f2"/><rect x="-12" y="-2" width="7" height="4" fill="#3ddc97"/><rect x="5" y="-2" width="7" height="4" fill="#3ddc97"/></g>';
    case 'radar': return '<path d="M-8 -3 A8 8 0 0 0 8 -3" fill="#123" stroke="#9fe3a1" stroke-width="2.4"/><line x1="0" y1="-1" x2="0" y2="7" stroke="#9fe3a1" stroke-width="2.4"/><circle cx="0" cy="-8" r="1.8" fill="#9fe3a1"/>';
    case 'stealth': return '<path d="M0 -7 L7 0 L0 7 L-7 0z" fill="#6b4fd8" stroke="#b9a6ff" stroke-width="1.2"/>';
    case 'crew': return '<rect x="-10" y="-4.5" width="20" height="9" rx="4.5" fill="#2c3554"/><circle cx="-5" r="2" fill="#ffe066"/><circle r="2" fill="#ffe066"/><circle cx="5" r="2" fill="#ffe066"/>';
  }
  return '';
}
function hullPath(h) {
  if (h === 'scout') return { body: 'M110 40 L72 24 L40 20 L28 30 L34 40 L28 50 L40 60 L72 56 Z', wing: 'M70 26 L56 8 L46 9 L52 26Z M70 54 L56 72 L46 71 L52 54Z', cx: 64 };
  if (h === 'battleship') return { body: 'M115 40 L97 22 L52 13 L16 20 L7 40 L16 60 L52 67 L97 58 Z', wing: 'M60 16 L44 2 L28 3 L36 18Z M60 64 L44 78 L28 77 L36 62Z M86 20 L76 7 L66 8 L70 20Z M86 60 L76 73 L66 72 L70 60Z', cx: 62 };
  return { body: 'M113 40 L86 26 L48 19 L25 27 L18 40 L25 53 L48 61 L86 54 Z', wing: 'M62 22 L50 3 L38 5 L44 23Z M62 58 L50 77 L38 75 L44 57Z', cx: 64 };
}
/* d: {hull, parts, color, emblem}. o.flip: 왼쪽을 바라봄. o.slots: 조립 화면용 빈칸 표시 */
function shipInner(d, o = {}) {
  if (!d || !d.hull) {
    return \`<g opacity=".5"><path d="\${hullPath('cruiser').body}" fill="none" stroke="#7a8ac0" stroke-width="2" stroke-dasharray="5 4"/><text x="64" y="47" text-anchor="middle" font-size="20" fill="#9aa9d6">?</text></g>\`;
  }
  const col = COLORS[d.color || 0], hp = hullPath(d.hull), pos = SLOTPOS[d.hull] || [];
  const parts = d.parts || [];
  const has = (k) => parts.includes(k);
  let s = '';
  if (has('shield')) s += \`<ellipse cx="62" cy="40" rx="62" ry="40" fill="#7fd8ff14" stroke="#7fd8ff" stroke-width="1.5" stroke-dasharray="6 4" opacity=".8"/>\`;
  s += \`<path d="\${hp.wing}" fill="\${col}" opacity=".75" stroke="#0008" stroke-width="1.2"/>\`;
  s += \`<path d="\${hp.body}" fill="\${col}" stroke="#fff6" stroke-width="1.6"/>\`;
  s += \`<path d="\${hp.body}" fill="url(#shade)" opacity=".55"/>\`;
  s += \`<ellipse cx="\${hp.cx + 26}" cy="40" rx="11" ry="6" fill="#bfe8ff" opacity=".9"/>\`;
  pos.forEach((p, i) => {
    const k = parts[i];
    if (k) s += \`<g transform="translate(\${p[0]},\${p[1]})">\${partGlyph(k)}</g>\`;
    if (o.slots) {
      const sel = o.sel === i;
      s += \`<g data-act="slot" data-i="\${i}" style="cursor:pointer"><circle cx="\${p[0]}" cy="\${p[1]}" r="11" fill="\${k ? 'transparent' : '#0006'}" stroke="\${sel ? '#ffc940' : '#9fb4ff'}" stroke-width="\${sel ? 2.6 : 1.3}" stroke-dasharray="\${k ? '0' : '3 2'}"/>\${k ? '' : \`<text x="\${p[0]}" y="\${p[1] + 4}" text-anchor="middle" font-size="10" fill="#cfe">\${i + 1}</text>\`}</g>\`;
    }
  });
  const flipT = o.flip ? 'transform="translate(120,0) scale(-1,1)"' : '';
  let body = \`<g \${flipT} \${has('stealth') ? 'opacity=".72"' : ''}>\${s}</g>\`;
  const ex = o.flip ? 120 - hp.cx : hp.cx;
  body += \`<text x="\${ex}" y="46" text-anchor="middle" font-size="16">\${EMBLEMS[d.emblem || 0]}</text>\`;
  return body;
}
const SHADE = '<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>';
function shipSVG(d, o = {}) { return \`<svg viewBox="-6 -4 132 88" xmlns="http://www.w3.org/2000/svg">\${SHADE}\${shipInner(d, o)}</svg>\`; }
function glyphSVG(k) { return \`<svg viewBox="-22 -15 44 30">\${partGlyph(k)}</svg>\`; }

/* ══════════════════════════════════════════════════════════════
   연결 — 서버(WebSocket)
   ══════════════════════════════════════════════════════════════ */
class NetConn {
  constructor(room, create) {
    this.room = room; this.create = create; this.closed = false; this.tries = 0; this.queue = [];
    this.open();
    this.ping = setInterval(() => this.raw({ t: 'ping' }), 25000);
  }
  open() {
    const base = serverBase().replace(/^http/, 'ws');
    const url = \`\${base}/api/ws?room=\${this.room}&token=\${encodeURIComponent(token())}\${this.create ? '&create=1' : ''}\`;
    let ws;
    try { ws = new WebSocket(url); } catch (e) { this.fail('서버 주소가 올바르지 않아요.'); return; }
    this.ws = ws;
    ws.onopen = () => { this.tries = 0; setOffline(false); const q = this.queue; this.queue = []; q.forEach((m) => this.raw(m)); };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'state') { this.create = false; onState(m); }
      else if (m.t === 'note') toast(m.text);
      else if (m.t === 'error') { this.closed = true; this.fail(m.text || '연결할 수 없어요.'); }
    };
    ws.onclose = () => {
      if (this.closed) return;
      setOffline(true);
      this.tries++;
      if (this.tries > 40) { this.fail('서버에 다시 연결하지 못했어요.'); return; }
      setTimeout(() => !this.closed && this.open(), Math.min(8000, 600 * this.tries));
    };
  }
  raw(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); else if (m.t !== 'ping') this.queue.push(m); }
  send(m) { this.raw(m); }
  fail(text) { this.close(); S = null; conn = null; render(); toast(text); }
  close() { this.closed = true; clearInterval(this.ping); try { this.ws && this.ws.close(); } catch (e) {} }
}
function setOffline(off) {
  let el = $('#offline');
  if (off && !el) { el = document.createElement('div'); el.id = 'offline'; el.className = 'banner'; el.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:60'; el.textContent = '연결이 끊겼어요. 다시 연결하는 중…'; document.body.appendChild(el); }
  if (!off && el) el.remove();
}
/* 누르는 도중에 화면을 다시 그리면 클릭이 사라지므로, 손을 뗄 때까지 미룸 */
let pdown = false, pendingRender = false, lastSig = '';
document.addEventListener('pointerdown', () => { pdown = true; }, true);
const pup = () => { if (!pdown) return; pdown = false; if (pendingRender) { pendingRender = false; setTimeout(render, 80); } };
document.addEventListener('pointerup', pup, true);
document.addEventListener('pointercancel', pup, true);
function requestRender() { if (pdown) { pendingRender = true; return; } render(); }
function onState(v) {
  offset = v.now - Date.now();
  const prevPhase = S && S.phase;
  const sig = JSON.stringify({ ...v, now: 0 });
  if (sig === lastSig && S) return;   // 바뀐 것이 없으면 다시 그리지 않음
  lastSig = sig;
  S = v;
  if (S.me.role === 'group' && S.phase === 'prep' && prevPhase === 'lobby') ui.tab = 'mine';
  if (!practice) localStorage.setItem('sf_last', JSON.stringify({ room: v.code, token: token(), at: Date.now() }));
  requestRender();
}

/* ══════════════════════════════════════════════════════════════
   혼자 체험 — 서버 없이 이 브라우저 안에서 두 반 대결을 돌려 봄
   ══════════════════════════════════════════════════════════════ */
const BOT_PLANS = [
  ['cruiser', ['missile', 'missile', 'armor', 'thruster'], 'atk', 'focus', '번개 송곳'],
  ['cruiser', ['ion', 'ion', 'shield', 'drone'], 'atk', 'none', '푸른 방패'],
  ['cruiser', ['laser', 'laser', 'armor', 'shield'], 'def', 'guard', '은하 고래'],
  ['scout', ['ion', 'thruster'], 'atk', 'flank', '그림자 새'],
  ['battleship', ['missile', 'ion', 'laser', 'armor', 'crew', 'drone'], 'atk', 'none', '별똥 요새'],
  ['cruiser', ['missile', 'ion', 'armor', 'radar'], 'atk', 'repair', '달빛 탐험호'],
];
class Practice {
  constructor() {
    const now = Date.now();
    this.game = new SF.FleetGame();
    this.game.setup({ code: '체험', hostToken: 'TA', now, cfg: { prepMinutes: 4, emgSeconds: 12 } });
    this.views = [['tA', 'A반 화면 (선생님)'], ['gA1', 'A반 1모둠 (학생 기기)'], ['tB', 'B반 화면']];
    this.cur = 'tA';
    const g = this.game;
    g.connect('tA', 'TA', now); g.message('tA', { t: 'claim', role: 'class', side: 'A', name: '우리 반' }, now);
    g.connect('tB', 'TB', now); g.message('tB', { t: 'claim', role: 'class', side: 'B', name: '옆 반(컴퓨터)' }, now);
    g.connect('gA1', 'GA1', now); g.message('gA1', { t: 'claim', role: 'group', side: 'A', no: 1 }, now);
    this.bots = [];
    [['A', 2], ['A', 3], ['B', 1], ['B', 2], ['B', 3]].forEach(([s, n], i) => {
      const cid = 'bot' + s + n; g.connect(cid, 'BOT' + s + n, now); g.message(cid, { t: 'claim', role: 'group', side: s, no: n }, now);
      const plan = BOT_PLANS[(i * 2 + (s === 'B' ? 1 : 0)) % BOT_PLANS.length];
      g.message(cid, { t: 'build', op: 'look', name: plan[4] }, now);
      this.bots.push({ cid, key: s + n, plan, next: now + 1500 + Math.random() * 2000, acc: s === 'A' ? 0.7 : 0.66 });
    });
    this.timer = setInterval(() => this.step(), 250);
  }
  send(m) { const now = Date.now(); const note = this.game.message(this.cur, m, now); this.game.tick(now); if (note) toast(note); this.push(); }
  push() { onState(this.game.view(this.cur, Date.now())); }
  setView(cid) { this.cur = cid; ui.layout = ''; lastSig = ''; this.push(); renderPracticeBar(); }
  close() { clearInterval(this.timer); }
  step() {
    const g = this.game, now = Date.now();
    let changed = g.tick(now);
    for (const b of this.bots) { if (now >= b.next) { this.botAct(b, now); changed = true; } }
    if (g.phase === 'prep' && now % 3000 < 260) { this.botDefense('B', now); changed = true; }
    if (changed || g.phase === 'prep' || g.phase === 'battle') this.push();
  }
  botAct(b, now) {
    const g = this.game, G = g.groups[b.key]; if (!G) return;
    b.next = now + 1800 + Math.random() * 2600;
    if (g.phase === 'prep') {
      const left = g.deadline - now;
      if (G.q) { const ok = Math.random() < b.acc; g.message(b.cid, { t: 'answer', i: ok ? G.qAns : (G.qAns + 1) % G.q.choices.length }, now); return; }
      this.botBuild(b, G, now);
      if (left < 40000) { for (const r of ['m', 'e', 'p']) if (G.res[r] > 0) g.message(b.cid, { t: 'donate', res: r, n: G.res[r] }, now); }
      if (now < G.cooldownUntil) return;
      const need = this.botNeed(b, G);
      g.message(b.cid, { t: 'pick', subj: need, diff: 1 + Math.floor(Math.random() * 3) }, now);
    } else if (g.phase === 'battle' && g.battle.sub === 'emg' && g.battle.emg && !g.battle.emg.winner && G.emgTried !== g.battle.emg.id) {
      if (Math.random() < 0.35) { const ok = Math.random() < 0.6; g.message(b.cid, { t: 'emg', i: ok ? g.battle.emg.ans : (g.battle.emg.ans + 1) % g.battle.emg.choices.length }, now); }
      if (g.battle.emg.by === b.key && !g.battle.emg.choice) g.message(b.cid, { t: 'emg_choice', choice: Math.random() < 0.6 ? 'fire' : 'repair' }, now);
    }
  }
  botNeed(b, G) {
    const D = this.game.data, [hull, parts] = b.plan;
    let cost = { ...D.hulls[hull].cost };
    for (const p of parts) for (const k of RES) cost[k] = (cost[k] || 0) + (D.parts[p].cost[k] || 0);
    const have = { ...G.res }; const spent = SF.shipCost(G.ship, D);
    const lack = (k) => (cost[k] || 0) - (spent[k] || 0) - have[k];
    const order = [['수학', 'm'], ['과학', 'e'], ['사회', 'p']].sort((x, y) => lack(y[1]) - lack(x[1]));
    return lack(order[0][1]) > 0 ? order[0][0] : ['수학', '과학', '사회'][Math.floor(Math.random() * 3)];
  }
  botBuild(b, G, now) {
    const g = this.game, [hull, parts, role, card] = b.plan;
    if (G.ship.hull !== hull) { g.message(b.cid, { t: 'build', op: 'hull', hull }, now); }
    if (G.ship.hull === hull) {
      parts.forEach((p, i) => { if (G.ship.parts[i] !== p) g.message(b.cid, { t: 'build', op: 'part', slot: i, part: p }, now); });
      g.message(b.cid, { t: 'build', op: 'role', role }, now);
      g.message(b.cid, { t: 'build', op: 'card', card }, now);
    }
  }
  botDefense(side, now) {
    const g = this.game, cid = side === 'A' ? 'tA' : 'tB';
    for (const kind of ['dome', 'turret', 'mine', 'coreUp', 'turret', 'mine']) g.message(cid, { t: 'def', side, kind, dir: 1 }, now);
    if (!g.sides[side].scouted) g.message(cid, { t: 'scout', side }, now);
  }
}
function renderPracticeBar() {
  const el = $('#pbar');
  if (!practice) { el.innerHTML = ''; return; }
  el.innerHTML = \`<div class="practice row"><b>🧪 혼자 체험</b><span class="small muted">화면을 바꿔 가며 해 보세요 →</span>
    \${practice.views.map(([cid, name]) => \`<button class="btn sm \${practice.cur === cid ? 'pri' : ''}" data-act="pview" data-cid="\${cid}">\${name}</button>\`).join('')}
    <span class="grow"></span><button class="btn sm ghost" data-act="pfast">⏩ 준비 시간 10초로</button><button class="btn sm red" data-act="home">끝내기</button></div>\`;
}

/* ══════════════════════════════════════════════════════════════
   화면 그리기
   ══════════════════════════════════════════════════════════════ */
function render() {
  const app = $('#app');
  if (!S) { ui.layout = ''; app.innerHTML = homeHTML(); return; }
  const role = S.me.role;
  if (S.phase === 'battle' || S.phase === 'result') { renderBattle(app); return; }
  ui.layout = '';
  if (role === 'none') app.innerHTML = pickerHTML();
  else if (role === 'group') app.innerHTML = groupHTML();
  else if (role === 'class') app.innerHTML = classHTML();
  else app.innerHTML = watchHTML();
  tickTimers();
}

function fmt(ms) { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function tickTimers() {
  document.querySelectorAll('.js-timer').forEach((el) => { el.textContent = fmt(+el.dataset.until - srvNow()); });
  document.querySelectorAll('.js-cool').forEach((el) => {
    const left = +el.dataset.until - srvNow();
    if (left <= 0 && el.dataset.done !== '1') { el.dataset.done = '1'; render(); } else if (left > 0) el.textContent = Math.ceil(left / 1000) + '초';
  });
}
setInterval(tickTimers, 300);

/* ── 처음 화면 ── */
function homeHTML() {
  const last = JSON.parse(localStorage.getItem('sf_last') || 'null');
  const recent = last && Date.now() - last.at < 6 * 3600e3 && last.room !== '체험';
  const qs = new URLSearchParams(location.search);
  const preRoom = qs.get('room') || '';
  return \`<div class="wrap col" style="max-width:860px">
    <div class="card col" style="text-align:center;padding:26px">
      <div style="font-size:54px">🚀🪐🛰️</div>
      <div class="title">별빛 함대 개척전</div>
      <div class="muted">반 대항 문제풀이 우주 전략 게임 · 수학=🔩금속 · 과학=⚡에너지 · 사회=👩‍🚀승무원</div>
    </div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">
      <div class="card col">
        <h3>👩‍🏫 선생님: 방 만들기</h3>
        <div class="small muted">방을 만들면 6자리 번호가 나옴. 옆 반 선생님과 모둠 기기는 이 번호로 들어옴.</div>
        <input id="cname" placeholder="우리 반 이름 (예: 6학년 1반)" maxlength="12">
        <button class="btn pri" data-act="create" data-as="class">우리 반 화면으로 방 만들기</button>
        <button class="btn ghost sm" data-act="create" data-as="watch">진행만 하기 (두 반이 한 교실에 있을 때)</button>
      </div>
      <div class="card col">
        <h3>🔑 방 번호로 들어가기</h3>
        <div class="small muted">옆 반 선생님(반 화면) · 모둠 기기 모두 여기로 들어옴.</div>
        <input id="rcode" class="code" inputmode="numeric" maxlength="6" placeholder="000000" value="\${esc(preRoom)}">
        <button class="btn pri" data-act="join">들어가기</button>
        \${recent ? \`<button class="btn ghost sm" data-act="rejoin">↩ 방금 있던 방(\${esc(last.room)})으로 돌아가기</button>\` : ''}
      </div>
      <div class="card col">
        <h3>🧪 혼자 체험</h3>
        <div class="small muted">서버 없이 이 컴퓨터에서 컴퓨터 모둠들과 한 판을 미리 해 봄. 수업 전 연습용.</div>
        <button class="btn gold" data-act="practice">혼자 체험 시작</button>
      </div>
    </div>
    <div class="card small muted">
      <b>한 판 진행 순서</b> ① 두 반이 같은 시간에 방에 들어옴 → ② 준비(기본 15분): 모둠이 문제를 풀어 자원을 모으고 우주선을 조립, 반 화면에서 기지 방어를 지음 → ③ 전투: 자동으로 싸우고, 턴마다 긴급 문제를 먼저 맞힌 반이 추가 사격이나 수리를 함 → ④ 결과: 본부 코어를 먼저 부수거나, 남은 코어 비율이 높은 반이 이김.
      <div style="margin-top:8px">서버: <code>\${esc(serverBase())}</code> <button class="btn sm ghost" data-act="server">바꾸기</button></div>
      <div style="margin-top:4px">개인정보: 반 이름·모둠 번호·우주선 이름만 씀. 실명은 쓰지 마세요.</div>
    </div>
  </div>\`;
}

/* ── 방에 들어온 뒤 역할 고르기 ── */
function pickerHTML() {
  const A = S.sides.A, B = S.sides.B;
  const nos = (s) => {
    const taken = {}; S.sides[s].groups.forEach((g) => (taken[g.no] = g));
    let h = '';
    for (let n = 1; n <= S.cfg.maxGroups; n++) {
      const g = taken[n];
      h += \`<button class="btn \${g ? (g.online ? 'ghost' : '') : 'pri'}" style="min-width:74px" data-act="claimg" data-side="\${s}" data-no="\${n}">\${n}모둠\${g ? (g.online ? '<br><small>사용 중</small>' : '<br><small>다시 들어가기</small>') : ''}</button>\`;
    }
    return h;
  };
  return \`<div class="wrap col" style="max-width:900px">
    <div class="card row"><span class="big">방 번호 \${esc(S.code)}</span><span class="grow"></span><button class="btn sm ghost" data-act="home">나가기</button></div>
    \${['A', 'B'].map((s) => \`<div class="card col">
      <div class="row"><span class="chip \${s}">\${s === 'A' ? '🔵' : '🔴'} \${esc(S.sides[s].name)}</span><span class="muted small">반 화면 \${S.sides[s].screens}개 연결</span></div>
      <div class="small muted">모둠 기기라면 번호를 누르세요</div>
      <div class="row">\${nos(s)}</div>
      <div class="row"><button class="btn sm ghost" data-act="claimc" data-side="\${s}">👩‍🏫 이 반의 "반 화면"(TV)으로 들어가기</button></div>
    </div>\`).join('')}
    <div class="card row"><button class="btn sm ghost" data-act="claimw">📺 관전 화면(강당 화면)으로 보기</button></div>
  </div>\`;
}

/* ── 공통 머리글 ── */
function phaseName(p) { return { lobby: '대기실', prep: '준비 단계', battle: '전투', result: '결과' }[p] || p; }
function headHTML(extra = '') {
  const timer = S.phase === 'prep' ? \`<span class="chip">⏱ <span class="timer js-timer" data-until="\${S.deadline}"></span></span>\` : '';
  return \`<div class="card row">
    <span class="phase">\${phaseName(S.phase)}</span>\${timer}
    <span class="chip">방 번호 <b style="font-size:18px;letter-spacing:2px">\${esc(S.code)}</b></span>
    \${extra}<span class="grow"></span>
    \${practice ? '' : '<button class="btn sm ghost" data-act="home">나가기</button>'}
  </div>\`;
}
function hostBar() {
  if (!S.me.host) return '';
  const p = S.phase;
  return \`<div class="card row" style="border-color:#7a4fd8">
    <b>🎛 진행</b>
    \${p === 'lobby' ? \`<button class="btn" data-act="settings">⚙ 설정·문제 은행</button><button class="btn gold" data-act="start_prep">▶ 준비 시작 (\${S.cfg.prepMinutes}분)</button>\` : ''}
    \${p === 'prep' ? \`<button class="btn" data-act="add_time">+1분</button><button class="btn red" data-act="start_battle">⚔ 지금 전투 시작</button>\` : ''}
    <span class="small muted">문제 \${S.bankSize}개 (수학 \${S.bankCount[0]} · 과학 \${S.bankCount[1]} · 사회 \${S.bankCount[2]})</span>
    <span class="grow"></span><button class="btn sm ghost" data-act="reset">↺ 처음으로</button>
  </div>\`;
}
function joinInfo() {
  const addr = practice ? '(혼자 체험 중)' : serverBase().replace(/^https?:\\/\\//, '') + '/?room=' + S.code;
  return \`<div class="card col" style="border-color:#3ddc97">
    <div class="big">📱 모둠 기기 접속: <span style="color:#9ff">\${esc(addr)}</span></div>
    <div class="muted">주소로 들어가 → 방 번호 <b class="huge" style="font-size:30px">\${esc(S.code)}</b> → 반과 모둠 번호를 누름</div>
  </div>\`;
}

/* ── 기지 방어 (반 화면) ── */
const LAYERS = [
  ['mine', '1층 · 기뢰', '들어오는 우주선에 자동 피해', '💣'],
  ['turret', '2층 · 궤도 포탑', '매 턴 사격. 다 부숴야 안쪽 공격 가능', '🗼'],
  ['dome', '3층 · 실드 돔', '피해를 흡수하고 매 턴 재충전', '🫧'],
  ['coreUp', '4층 · 코어 보강', '본부 코어 내구도 증가', '🛡️'],
];
function baseHTML(side, editable) {
  const Sd = S.sides[side], C = S.cfg, def = Sd.def;
  if (!def) return \`<div class="muted small">상대 기지는 정찰해야 보여요.</div>\`;
  return LAYERS.map(([k, name, tip, ic]) => {
    const cost = SF.defCost(C, k), max = SF.defMax(C, k);
    return \`<div class="layer"><span style="font-size:24px">\${ic}</span><span class="n">\${def[k]}</span>
      <span class="lbl"><b>\${name}</b><small>\${tip} · \${costTxt(cost)} · 최대 \${max}</small></span>
      \${editable ? \`<button class="btn sm" data-act="def" data-side="\${side}" data-kind="\${k}" data-dir="-1">−</button><button class="btn sm pri" data-act="def" data-side="\${side}" data-kind="\${k}" data-dir="1" \${def[k] >= max || !SF.canPay(Sd.vault, cost) ? 'disabled' : ''}>＋</button>\` : ''}
    </div>\`;
  }).join('') + \`<div class="small muted">본부 코어: \${C.coreHp + def.coreUp * C.coreUpHp}</div>\`;
}
function groupCard(g, side, ctl) {
  const shipBox = g.ship ? shipSVG(g.ship) : \`<div class="muted small" style="display:flex;height:100%;align-items:center;justify-content:center">\${g.hasShip ? '🚀 우주선 있음 (비공개)' : '설계 중…'}</div>\`;
  const st = g.ship && SF.shipStats(g.ship, S.data);
  return \`<div class="gcard">
    <div class="row"><span class="dot \${g.online ? 'on' : ''}"></span><b>\${g.no}모둠</b><span class="grow small" style="text-align:right">\${esc(g.name)}</span></div>
    <div class="shipbox">\${shipBox}</div>
    \${st ? \`<div class="row small"><span class="tag">❤ \${st.hp}</span><span class="tag">⚔ \${st.atk}</span><span class="tag">💨 \${st.spd}</span><span class="tag">\${g.ship.role === 'def' ? '🛡 방위대' : '🚀 공격대'}</span></div>\` : ''}
    \${g.res ? \`<div style="margin-top:6px">\${resChips(g.res)}</div>\` : ''}
    <div class="row small" style="margin-top:6px"><span class="muted">맞힌 문제 \${g.solved}</span><span class="grow"></span>
      \${ctl ? \`<button class="btn sm gold" data-act="bonus" data-key="\${g.key}" title="풀이를 잘 설명하면 크리스탈 1개">💎 설명 보너스</button><button class="btn sm ghost" data-act="rmg" data-key="\${g.key}" title="모둠 빼기">✕</button>\` : ''}</div>
  </div>\`;
}

/* ── 반 화면 (TV) ── */
function classHTML() {
  const me = S.me.side, en = me === 'A' ? 'B' : 'A', Sd = S.sides[me], E = S.sides[en];
  const lobby = S.phase === 'lobby';
  return \`<div class="wrap col">
    \${headHTML(\`<span class="chip \${me}" style="font-size:18px">\${me === 'A' ? '🔵' : '🔴'} \${esc(Sd.name)} 반 화면</span><button class="btn sm ghost" data-act="rename">이름 바꾸기</button><span class="chip \${en}">상대: \${esc(E.name)} · 모둠 \${E.groups.length}</span>\`)}
    \${hostBar()}
    \${S.notice ? \`<div class="card big" style="text-align:center">\${esc(S.notice)}</div>\` : ''}
    \${lobby ? joinInfo() : ''}
    <div class="grid" style="grid-template-columns:minmax(300px,380px) 1fr;align-items:start">
      <div class="col">
        <div class="card col">
          <div class="row"><h3>🏠 우리 기지</h3><span class="grow"></span></div>
          <div><span class="small muted">기지 금고 (모둠이 기부한 자원)</span><br>\${resChips(Sd.vault)}</div>
          \${baseHTML(me, S.phase === 'prep')}
          \${S.phase === 'prep' ? exchangeHTML(Sd.vault.c, me) : ''}
          \${lobby ? '<div class="small muted">준비 단계가 되면 지을 수 있어요.</div>' : ''}
        </div>
        <div class="card col">
          <h3>🔭 상대 기지 정찰</h3>
          \${Sd.scouted ? baseHTML(en, false) : \`<div class="small muted">금고에서 \${costTxt({ p: S.cfg.scoutCostP, e: S.cfg.scoutCostE })}를 쓰면 상대 기지 방어가 공개됨. 우주선 설계에 참고!</div>
          <button class="btn" data-act="scout" data-side="\${me}" \${S.phase !== 'prep' ? 'disabled' : ''}>정찰선 보내기</button>\`}
        </div>
      </div>
      <div class="card col">
        <div class="row"><h3>👩‍🚀 우리 반 함대</h3><span class="muted small">모둠 \${Sd.groups.length}개</span></div>
        \${Sd.groups.length ? \`<div class="groups">\${Sd.groups.map((g) => groupCard(g, me, true)).join('')}</div>\` : '<div class="muted">아직 들어온 모둠이 없어요.</div>'}
      </div>
    </div>
  </div>\`;
}

/* ── 관전·진행 화면 ── */
function watchHTML() {
  return \`<div class="wrap col">
    \${headHTML('<span class="chip">📺 관전·진행 화면</span>')}
    \${hostBar()}
    \${S.notice ? \`<div class="card big" style="text-align:center">\${esc(S.notice)}</div>\` : ''}
    \${S.phase === 'lobby' ? joinInfo() : ''}
    <div class="grid" style="grid-template-columns:1fr 1fr">
      \${['A', 'B'].map((s) => \`<div class="card col"><div class="row"><span class="chip \${s}" style="font-size:18px">\${s === 'A' ? '🔵' : '🔴'} \${esc(S.sides[s].name)}</span>
        \${S.me.host ? \`<button class="btn sm ghost" data-act="rename" data-side="\${s}">이름</button>\` : ''}<span class="muted small">반 화면 \${S.sides[s].screens}개</span></div>
        <div class="groups">\${S.sides[s].groups.map((g) => groupCard(g, s, S.me.host)).join('') || '<span class="muted">모둠 없음</span>'}</div>
        \${S.sides[s].def ? \`<div class="card col"><b>🏠 기지</b><div class="small">금고 \${resChips(S.sides[s].vault)}</div>\${baseHTML(s, S.me.host && S.phase === 'prep')}
          \${S.me.host && S.phase === 'prep' && !S.sides[s].scouted ? \`<button class="btn sm" data-act="scout" data-side="\${s}">🔭 정찰 (\${costTxt({ p: S.cfg.scoutCostP, e: S.cfg.scoutCostE })})</button>\` : ''}</div>\` : ''}
      </div>\`).join('')}
    </div>
  </div>\`;
}

/* ── 모둠 기기 ── */
function groupHTML() {
  const G = S.group;
  if (!G) return '';
  const me = G.side, Sd = S.sides[me];
  const nm = (G.ship.name || G.no + '모둠');
  const tabs = [['mine', '⛏ 자원 캐기'], ['build', '🔧 우주선 조립'], ['base', '🏠 기지 지원']];
  let body = '';
  if (S.phase === 'lobby') body = \`<div class="card col" style="text-align:center;padding:30px"><div style="font-size:48px">🛰️</div><div class="big">곧 시작해요!</div><div class="muted">선생님이 준비를 시작하면 문제가 열려요. 그동안 우주선 이름과 모양을 정해 보세요.</div>
      <div class="row" style="justify-content:center"><button class="btn pri" data-act="shipname">✏ 우주선 이름 정하기</button></div>\${lookHTML(G)}</div>\`;
  else if (ui.tab === 'mine') body = mineHTML(G);
  else if (ui.tab === 'build') body = buildHTML(G);
  else body = supportHTML(G);
  return \`<div class="wrap col" style="max-width:1000px">
    <div class="card row">
      <span class="chip \${me}">\${me === 'A' ? '🔵' : '🔴'} \${esc(Sd.name)}</span><b style="font-size:18px">\${G.no}모둠 「\${esc(nm)}」</b>
      \${S.phase === 'prep' ? \`<span class="chip">⏱ <span class="timer js-timer" data-until="\${S.deadline}"></span></span>\` : ''}
      <span class="grow"></span>\${resChips(G.res)}
      \${practice ? '' : '<button class="btn sm ghost" data-act="home">나가기</button>'}
    </div>
    \${S.phase === 'prep' ? \`<div class="tabs">\${tabs.map(([k, n]) => \`<button class="tab \${ui.tab === k ? 'on' : ''}" data-act="tab" data-tab="\${k}">\${n}</button>\`).join('')}</div>\` : ''}
    \${body}
  </div>\`;
}
function mineHTML(G) {
  const C = S.cfg;
  const last = G.last && srvNow() - G.last.at < 5000 ? \`<div class="fb \${G.last.ok ? 'ok' : 'no'}">\${G.last.ok ? '✅' : '❌'} \${esc(G.last.text)} \${G.last.gain ? RES.filter((k) => G.last.gain[k]).map((k) => ICON[k] + '+' + G.last.gain[k]).join(' ') : ''}</div>\` : '';
  if (G.q) {
    const q = G.q, sj = SUBJ.find((x) => x[0] === q.subj);
    return \`<div class="card col">
      <div class="row"><span class="chip">\${ICON[sj[1]]} \${q.subj}</span><span class="tag">\${['', '기본', '심화', '도전'][q.diff]}</span><span class="grow"></span><button class="btn sm ghost" data-act="skip">건너뛰기</button></div>
      <div class="qbox">\${esc(q.text)}</div>
      <div class="choices">\${q.choices.map((c, i) => \`<button class="choice" data-act="answer" data-i="\${i}">\${['①', '②', '③', '④'][i]} \${esc(c)}</button>\`).join('')}</div>
      <div class="small muted">모둠 친구들과 의논해서 답을 고르세요. 틀리면 \${C.wrongCooldown}초 기다려야 해요.</div>
    </div>\`;
  }
  const cool = G.cooldownUntil > srvNow();
  return \`<div class="col">\${last}
    \${cool ? \`<div class="card" style="text-align:center"><div class="big">⏳ 다시 풀 수 있을 때까지 <span class="js-cool" data-until="\${G.cooldownUntil}"></span></div><div class="muted small">틀린 문제의 풀이를 모둠끼리 확인해 보세요. 선생님께 풀이를 설명하면 💎 보너스!</div></div>\` : ''}
    <div class="card col">
      <div class="small muted">필요한 자원의 과목을 골라 문제를 푸세요. 어려운 문제일수록 많이 받아요.</div>
      <div class="subj">\${SUBJ.map(([s, r, col]) => \`<div class="subjcard" style="border-color:\${col}55">
        <h3 style="color:\${col}">\${s} → \${ICON[r]} \${RNAME[r]}</h3>
        <div class="diff">
          <button class="btn" data-act="pick" data-subj="\${s}" data-diff="1" \${cool ? 'disabled' : ''}><span>기본</span><span>\${ICON[r]}+\${C.reward1}</span></button>
          <button class="btn" data-act="pick" data-subj="\${s}" data-diff="2" \${cool ? 'disabled' : ''}><span>심화</span><span>\${ICON[r]}+\${C.reward2}</span></button>
          <button class="btn gold" data-act="pick" data-subj="\${s}" data-diff="3" \${cool ? 'disabled' : ''}><span>도전</span><span>\${ICON[r]}+\${C.reward3} 💎+\${C.crystal3}</span></button>
        </div></div>\`).join('')}</div>
    </div>
    <div class="card small muted">맞힌 문제 \${G.solved}개 · 모은 자원으로 「🔧 우주선 조립」에서 우주선을 만들고, 남은 자원은 「🏠 기지 지원」에서 우리 반 기지에 기부할 수 있어요.</div>
  </div>\`;
}
function lookHTML(G) {
  return \`<div class="col" style="gap:8px">
    <div class="row"><span class="small muted" style="width:56px">색</span>\${COLORS.map((c, i) => \`<button class="swatch \${G.ship.color === i ? 'on' : ''}" style="background:\${c}" data-act="color" data-i="\${i}"></button>\`).join('')}</div>
    <div class="row"><span class="small muted" style="width:56px">엠블럼</span>\${EMBLEMS.map((e, i) => \`<button class="emb \${G.ship.emblem === i ? 'on' : ''}" data-act="emblem" data-i="\${i}">\${e}</button>\`).join('')}</div>
  </div>\`;
}
function buildHTML(G) {
  const D = S.data, sh = G.ship, st = SF.shipStats(sh, D), cost = SF.shipCost(sh, D);
  const hull = D.hulls[sh.hull];
  if (hull && ui.slot >= hull.slots) ui.slot = 0;
  const refund = (k) => { const r = { ...G.res }; const old = sh.parts[ui.slot]; if (old) for (const x of RES) r[x] += D.parts[old].cost[x] || 0; return r; };
  const canPart = (k) => hull && SF.canPay(refund(k), D.parts[k].cost);
  const hullCan = (k) => { const r = { ...G.res }; for (const x of RES) r[x] += cost[x] || 0; return SF.canPay(r, D.hulls[k].cost); };
  const groups = ['무기', '방어', '특수'];
  return \`<div class="grid" style="grid-template-columns:minmax(280px,1fr) minmax(300px,1.25fr);align-items:start">
    <div class="col">
      <div class="preview">\${shipSVG(sh, { slots: !!hull, sel: ui.slot })}</div>
      \${st ? \`<div class="stats"><div class="stat">❤ 내구도<b>\${st.hp}</b></div><div class="stat">⚔ 공격<b>\${st.atk}</b></div><div class="stat">💨 속도<b>\${st.spd}</b></div><div class="stat">🛡 막기<b>\${st.guard}</b></div></div>\` : '<div class="card muted">먼저 아래에서 선체를 고르세요.</div>'}
      <div class="card col">
        <div class="row"><b>「\${esc(sh.name || G.no + '모둠')}」</b><span class="grow"></span><button class="btn sm" data-act="shipname">✏ 이름</button></div>
        \${lookHTML(G)}
      </div>
      <div class="card col">
        <b>임무</b>
        <div class="seg"><button class="\${sh.role === 'atk' ? 'on' : ''}" data-act="role" data-role="atk">🚀 공격대<br><small>상대 기지로 출격</small></button><button class="\${sh.role === 'def' ? 'on' : ''}" data-act="role" data-role="def">🛡 방위대<br><small>우리 기지 2층을 지킴</small></button></div>
        <b>작전 카드</b>
        <div class="cards4">\${Object.entries(D.cards).map(([k, c]) => \`<button class="opcard \${sh.card === k ? 'on' : ''}" data-act="card" data-card="\${k}"><b>\${c.name}</b><small>\${c.tip}</small></button>\`).join('')}</div>
      </div>
    </div>
    <div class="col">
      <div class="card col">
        <b>① 선체 고르기 <span class="small muted">(바꾸면 붙인 부품은 모두 되돌려 받음)</span></b>
        <div class="hulls">\${Object.entries(D.hulls).map(([k, h]) => \`<button class="hull \${sh.hull === k ? 'on' : ''}" data-act="hull" data-hull="\${k}" \${sh.hull !== k && !hullCan(k) ? 'disabled' : ''}>
          \${shipSVG({ hull: k, parts: [], color: sh.color, emblem: sh.emblem })}<b>\${h.name}</b><div class="small">\${costTxt(h.cost)}</div><div class="small muted">칸 \${h.slots} · ❤\${h.hp} · 💨\${h.spd}</div></button>\`).join('')}</div>
      </div>
      \${hull ? \`<div class="card col">
        <b>② 부품 칸 고르기 <span class="small muted">(그림의 동그라미를 눌러도 됨)</span></b>
        <div class="slotbar">\${sh.parts.map((p, i) => \`<button class="slot \${ui.slot === i ? 'sel' : ''}" data-act="slot" data-i="\${i}">\${p ? glyphSVG(p) : '<div style="height:32px;line-height:32px">빈칸</div>'}\${i + 1}. \${(SLOTNAME[sh.hull] || [])[i] || ''}<br><span class="muted">\${p ? D.parts[p].name : ''}</span></button>\`).join('')}</div>
        \${sh.parts[ui.slot] ? \`<button class="btn sm red" data-act="unpart">\${ui.slot + 1}번 칸 부품 떼기 (자원 돌려받음)</button>\` : ''}
      </div>
      <div class="card col">
        <b>③ \${ui.slot + 1}번 칸에 붙일 부품</b>
        \${groups.map((gname) => \`<div class="small muted">\${gname}</div><div class="parts">\${Object.entries(D.parts).filter(([, p]) => p.group === gname).map(([k, p]) => \`<button class="part" data-act="part" data-part="\${k}" \${canPart(k) ? '' : 'disabled'}>\${glyphSVG(k)}<b>\${p.name}</b><span class="cost">\${costTxt(p.cost)}</span><span class="tip">\${p.atk ? '공격 ' + p.atk + ' · ' : ''}\${p.tip}</span></button>\`).join('')}</div>\`).join('')}
      </div>\` : ''}
      <div class="card small muted">상성: 🔴레이저 → 우주선 2배 · 🟠미사일 → 포탑 2배 · 🔵이온포 → 실드 돔 3배. 상대 기지를 정찰해 맞춤 설계를 하세요!</div>
    </div>
  </div>\`;
}
function exchangeHTML(c, side) {
  const r = S.cfg.exchangeRate;
  return \`<div class="col" style="gap:6px;border-top:1px solid var(--line);padding-top:8px"><b>💎 크리스탈 바꾸기</b><span class="small muted">크리스탈 1개 → 원하는 자원 \${r}개 (지금 💎 \${c}개)</span>
    <div class="row">\${['m', 'e', 'p'].map((k) => \`<button class="btn sm" data-act="exchange" data-to="\${k}" data-side="\${side}" \${c < 1 ? 'disabled' : ''}>💎1 → \${ICON[k]}\${r}</button>\`).join('')}</div></div>\`;
}
function supportHTML(G) {
  const Sd = S.sides[G.side];
  return \`<div class="grid" style="grid-template-columns:1fr 1fr;align-items:start">
    <div class="card col">
      <b>🏦 기지 금고에 기부하기</b>
      <div class="small muted">우리 반 선생님 화면에서 기뢰·포탑·실드 돔을 지을 때 이 금고의 자원을 씀.</div>
      \${RES.map((k) => \`<div class="row"><span class="chip" style="min-width:110px">\${ICON[k]} \${RNAME[k]} \${G.res[k]}</span>
        <button class="btn sm" data-act="donate" data-res="\${k}" data-n="1" \${G.res[k] < 1 ? 'disabled' : ''}>1개</button>
        <button class="btn sm" data-act="donate" data-res="\${k}" data-n="3" \${G.res[k] < 3 ? 'disabled' : ''}>3개</button>
        <button class="btn sm" data-act="donate" data-res="\${k}" data-n="\${G.res[k]}" \${G.res[k] < 1 ? 'disabled' : ''}>모두</button></div>\`).join('')}
      <div>금고: \${resChips(Sd.vault)}</div>
      \${exchangeHTML(G.res.c, '')}
    </div>
    <div class="card col"><b>🏠 우리 기지 방어</b>\${baseHTML(G.side, false)}
      \${Sd.scouted ? \`<b>🔭 정찰한 상대 기지</b>\${baseHTML(G.side === 'A' ? 'B' : 'A', false)}\` : '<div class="small muted">반 화면에서 정찰하면 상대 기지가 여기에도 보여요.</div>'}
    </div>
  </div>\`;
}

/* ══════════════════════════════════════════════════════════════
   전투 화면 (애니메이션이 끊기지 않도록 그림판은 한 번만 만듦)
   ══════════════════════════════════════════════════════════════ */
const PART_NAME = (k) => (S && S.data.parts[k] && S.data.parts[k].name) || { turret: '포탑 사격', mine: '기뢰', dodge: '기뢰 피함', heal: '수리', regen: '재충전', emg: '긴급 포격' }[k] || k;
const SHOT = { laser: '#ff5a5a', missile: '#ffb020', ion: '#2fd3e0', torpedo: '#c08bff', turret: '#ff8f6b', mine: '#ff9a3c', emg: '#ffd84a', heal: '#3ddc97', regen: '#7fd8ff' };
class BattleView {
  constructor() { this.el = document.createElement('div'); this.el.className = 'bv'; this.seq = 0; this.key = ''; this.pos = {}; this.waitUntil = 0; this.pending = null; }
  layout(b) {
    const P = {}, W = 1200, cy = 300;
    const colY = (n, i) => cy + (i - (n - 1) / 2) * Math.min(86, 470 / Math.max(1, n));
    const X = { A: { core: 80, tur: 178, mine: 238, def: 310, enemyAtk: 438 }, B: { core: W - 80, tur: W - 178, mine: W - 238, def: W - 310, enemyAtk: W - 438 } };
    for (const s of ['A', 'B']) {
      P[s + '_core'] = [X[s].core, cy];
      b.domes.filter((d) => d.side === s).forEach((d, i) => (P[d.id] = [X[s].core, cy - 90 - i * 20]));
      const ts = b.turrets.filter((t) => t.side === s); ts.forEach((t, i) => (P[t.id] = [X[s].tur, colY(ts.length, i)]));
      P[s + '_mine'] = [X[s].mine, cy];
      P[s + '_emg'] = [W / 2, -20];
      const def = Object.values(b.ships).filter((x) => x.side === s && x.role === 'def');
      def.forEach((x, i) => (P[x.id] = [X[s].def, colY(def.length, i)]));
      const o = s === 'A' ? 'B' : 'A';
      const atk = Object.values(b.ships).filter((x) => x.side === o && x.role === 'atk');
      atk.forEach((x, i) => (P[x.id] = [X[s].enemyAtk, colY(atk.length, i)]));
    }
    return P;
  }
  build(b, sides) {
    this.pos = this.layout(b);
    const P = this.pos, intro = b.sub === 'intro';
    let s = \`<svg viewBox="0 0 1200 620" xmlns="http://www.w3.org/2000/svg">\${SHADE}
      <defs><radialGradient id="coreA"><stop offset="0" stop-color="#cfe0ff"/><stop offset="1" stop-color="#2a55d6"/></radialGradient><radialGradient id="coreB"><stop offset="0" stop-color="#ffe0dc"/><stop offset="1" stop-color="#d63a2a"/></radialGradient></defs>
      <rect x="0" y="0" width="600" height="620" fill="#4f8cff" opacity=".05"/><rect x="600" y="0" width="600" height="620" fill="#ff6b5d" opacity=".05"/>
      <text x="20" y="30" font-size="22" font-weight="800" fill="#a9c6ff">🔵 \${esc(sides.A.name)}</text>
      <text x="1180" y="30" font-size="22" font-weight="800" fill="#ffb3aa" text-anchor="end">\${esc(sides.B.name)} 🔴</text>\`;
    for (const sd of ['A', 'B']) {
      const [x, y] = P[sd + '_core'];
      b.domes.filter((d) => d.side === sd).forEach((d, i) => { s += \`<circle id="u-\${d.id}" cx="\${x}" cy="\${y}" r="\${66 + i * 16}" fill="none" stroke="#7fd8ff" stroke-width="6" opacity=".8"/>\`; });
      s += \`<g id="u-\${sd}_core"><circle cx="\${x}" cy="\${y}" r="46" fill="url(#core\${sd})" stroke="#fff" stroke-width="3"/><text x="\${x}" y="\${y + 8}" text-anchor="middle" font-size="26">🏛️</text>
        <rect x="\${x - 50}" y="\${y + 104}" width="100" height="10" rx="5" fill="#0008"/><rect class="hpbar" data-w="100" x="\${x - 50}" y="\${y + 104}" width="100" height="10" rx="5" fill="\${sd === 'A' ? '#4f8cff' : '#ff6b5d'}"/>
        <text class="hptxt" x="\${x}" y="\${y + 132}" text-anchor="middle" font-size="16" font-weight="800" fill="#fff"></text></g>\`;
      const [mx, my] = P[sd + '_mine'];
      s += \`<g id="u-\${sd}_mine"><text x="\${mx}" y="\${my - 150}" text-anchor="middle" font-size="18">💣</text><text class="mines" x="\${mx}" y="\${my - 128}" text-anchor="middle" font-size="15" fill="#ffb37a" font-weight="800"></text></g>\`;
    }
    for (const t of b.turrets) {
      const [x, y] = P[t.id];
      s += \`<g class="unit" id="u-\${t.id}" style="transform:translate(\${x}px,\${y}px)"><rect x="-16" y="-16" width="32" height="32" rx="6" fill="#3a4466" stroke="\${t.side === 'A' ? '#4f8cff' : '#ff6b5d'}" stroke-width="2.5"/><text y="7" text-anchor="middle" font-size="18">🗼</text>
        <rect x="-20" y="22" width="40" height="5" rx="2" fill="#0008"/><rect class="hpbar" data-w="40" x="-20" y="22" width="40" height="5" rx="2" fill="#ffb020"/></g>\`;
    }
    for (const sh of Object.values(b.ships)) {
      const [x, y] = P[sh.id];
      // A반 우주선은 오른쪽(B반 쪽)을, B반 우주선은 왼쪽을 봄
      const faceLeft = sh.side === 'B';
      const startX = intro && sh.role === 'atk' ? (sh.side === 'A' ? 520 : 680) : x;
      const sc = sh.side === 'A' ? '#4f8cff' : '#ff6b5d';
      s += \`<g class="unit" id="u-\${sh.id}" data-x="\${x}" data-y="\${y}" style="transform:translate(\${startX}px,\${y}px)">
        <ellipse cx="0" cy="2" rx="46" ry="26" fill="\${sc}" opacity=".16" stroke="\${sc}" stroke-width="2" stroke-opacity=".7"/>
        <g transform="translate(-42,-28) scale(.66)">\${shipInner(sh.design, { flip: faceLeft })}</g>
        <rect x="-36" y="32" width="72" height="6" rx="3" fill="#0008"/><rect class="hpbar" data-w="72" x="-36" y="32" width="72" height="6" rx="3" fill="\${sh.side === 'A' ? '#4f8cff' : '#ff6b5d'}"/>
        <text x="0" y="52" text-anchor="middle" font-size="13" font-weight="700" fill="\${sh.side === 'A' ? '#cfe0ff' : '#ffd7d2'}">\${esc(sh.name)}</text></g>\`;
    }
    s += \`<g id="fx"></g><text id="turnlbl" x="600" y="32" text-anchor="middle" font-size="24" font-weight="900" fill="#ffc940"></text></svg>\`;
    this.el.innerHTML = s;
    this.svg = this.el.querySelector('svg');
    if (intro) requestAnimationFrame(() => requestAnimationFrame(() => {
      this.el.querySelectorAll('.unit[data-x]').forEach((g) => (g.style.transform = \`translate(\${g.dataset.x}px,\${g.dataset.y}px)\`));
    }));
    this.apply(b);
  }
  sync(b, sides, key) {
    if (this.key !== key) { this.key = key; this.seq = b.seq; this.build(b, sides); return; }
    if (b.seq !== this.seq) {
      this.seq = b.seq;
      const dur = this.animate(b.log || []);
      this.pending = b; this.waitUntil = Date.now() + dur;
      clearTimeout(this.ht); this.ht = setTimeout(() => this.pending && this.apply(this.pending), dur);
    } else if (Date.now() >= this.waitUntil) this.apply(b);
    else this.pending = b;
  }
  apply(b) {
    this.pending = null;
    const set = (id, frac) => { const g = this.svg.getElementById('u-' + id); if (!g) return; const bar = g.querySelector('.hpbar'); if (bar) bar.setAttribute('width', Math.max(0, frac) * (+bar.dataset.w)); g.classList.toggle('dead', frac <= 0); };
    for (const sh of Object.values(b.ships)) set(sh.id, sh.hp / sh.max);
    for (const t of b.turrets) set(t.id, t.hp / t.max);
    for (const d of b.domes) { const c = this.svg.getElementById('u-' + d.id); if (c) { c.setAttribute('opacity', d.absorb > 0 ? 0.25 + 0.65 * d.absorb / d.max : 0.12); c.setAttribute('stroke-dasharray', d.absorb > 0 ? '0' : '6 8'); } }
    for (const sd of ['A', 'B']) {
      const c = b.core[sd]; set(sd + '_core', c.hp / c.max);
      const g = this.svg.getElementById('u-' + sd + '_core');
      g.querySelector('.hptxt').textContent = \`\${c.hp} / \${c.max}\`;
      const m = this.svg.getElementById('u-' + sd + '_mine'); m.querySelector('.mines').textContent = '기뢰 ' + b.mines[sd];
    }
    const lbl = this.svg.getElementById('turnlbl');
    lbl.textContent = b.sub === 'intro' ? '출격!' : b.sub === 'end' ? '전투 끝' : \`\${b.turn}턴\`;
  }
  animate(log) {
    const fx = this.svg.getElementById('fx'), P = this.pos, NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); fx.appendChild(e); return e; };
    const step = Math.max(90, Math.min(240, 2600 / Math.max(1, log.length)));
    log.forEach((e, i) => setTimeout(() => {
      const a = P[e.a] || [600, 0], t = P[e.t] || [600, 300], col = SHOT[e.k] || '#fff';
      if (e.k === 'heal' || e.k === 'regen') {
        const tx = mk('text', { x: t[0], y: t[1] - 20, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 900, fill: col }); tx.textContent = '+' + e.d;
        tx.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], { duration: 900 }).onfinish = () => tx.remove();
        return;
      }
      if (e.k === 'dodge') {
        const tx = mk('text', { x: t[0], y: t[1] - 26, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: '#9fe3a1' }); tx.textContent = '레이더로 회피!';
        tx.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1100 }).onfinish = () => tx.remove();
        return;
      }
      if (e.k === 'mine') {
        const c = mk('circle', { cx: t[0], cy: t[1], r: 8, fill: col, opacity: .9 });
        c.animate([{ r: 8, opacity: .9 }, { r: 40, opacity: 0 }], { duration: 600 }).onfinish = () => c.remove();
      } else {
        const ln = mk('line', { x1: a[0], y1: a[1], x2: t[0], y2: t[1], stroke: col, 'stroke-width': e.k === 'torpedo' || e.k === 'emg' ? 7 : 4, 'stroke-linecap': 'round' });
        ln.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420 }).onfinish = () => ln.remove();
        const c = mk('circle', { cx: t[0], cy: t[1], r: 6, fill: col });
        c.animate([{ r: 6, opacity: 1 }, { r: e.kill ? 46 : 20, opacity: 0 }], { duration: e.kill ? 800 : 450 }).onfinish = () => c.remove();
      }
      const tx = mk('text', { x: t[0] + (Math.random() * 30 - 15), y: t[1] - 24, 'text-anchor': 'middle', 'font-size': e.x ? 26 : 20, 'font-weight': 900, fill: e.x ? '#ffc940' : '#fff', stroke: '#000', 'stroke-width': 3, 'paint-order': 'stroke' });
      tx.textContent = '-' + e.d + (e.x ? ' ×' + e.x : '') + (e.kill ? ' 💥' : '');
      tx.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-34px)', opacity: 0 }], { duration: 1100 }).onfinish = () => tx.remove();
      const g = this.svg.getElementById('u-' + e.t);
      if (g && g.animate) g.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 260 });
    }, i * step));
    return log.length * step + 500;
  }
}
const bview = new BattleView();

function unitName(id, b) {
  if (b.ships[id]) return '「' + b.ships[id].name + '」';
  const sd = id[0], nm = S.sides[sd] ? S.sides[sd].name : sd;
  if (/_t\\d/.test(id)) return nm + ' 포탑';
  if (/_d\\d/.test(id)) return nm + ' 실드 돔';
  if (/_core/.test(id)) return nm + ' 본부 코어';
  if (/_mine/.test(id)) return nm + ' 기뢰';
  if (/_emg/.test(id)) return nm + ' 긴급 지원';
  return id;
}
function logHTML(b) {
  const lines = (b.log || []).map((e) => {
    const side = e.a[0];
    if (e.k === 'heal') return \`<div class="\${side}">🔧 \${esc(unitName(e.a, b))} → \${esc(unitName(e.t, b))} +\${e.d} 수리</div>\`;
    if (e.k === 'regen') return \`<div class="\${side}">🫧 \${esc(unitName(e.t, b))} +\${e.d} 재충전</div>\`;
    if (e.k === 'dodge') return \`<div class="\${e.t[0]}">📡 \${esc(unitName(e.t, b))} 기뢰를 피함</div>\`;
    return \`<div class="\${side}">\${e.k === 'mine' ? '💣' : e.k === 'emg' ? '🌟' : '⚔'} \${esc(unitName(e.a, b))} \${PART_NAME(e.k)} → \${esc(unitName(e.t, b))} <b>\${e.d}</b>\${e.x ? \` <b style="color:#ffc940">(상성 ×\${e.x})</b>\` : ''}\${e.kill ? ' 💥파괴' : ''}</div>\`;
  });
  return lines.join('') || '<div class="muted">곧 전투가 시작돼요…</div>';
}
function coreBars(b) {
  return ['A', 'B'].map((s) => { const c = b.core[s], f = c.hp / c.max; return \`<div class="grow"><div class="row small"><b>\${s === 'A' ? '🔵' : '🔴'} \${esc(S.sides[s].name)}</b><span class="grow"></span>코어 \${c.hp}/\${c.max} (\${Math.round(f * 100)}%)</div><div class="corebar"><i style="width:\${f * 100}%;background:\${s === 'A' ? 'var(--A)' : 'var(--B)'}"></i></div></div>\`; }).join('');
}
function emgHTML(b, asGroup) {
  const e = b.emg;
  if (b.sub === 'intro') return \`<div class="card big" style="text-align:center">🚀 함대 출격! 기뢰밭을 지나 상대 기지로…</div>\`;
  if (!e || b.sub !== 'emg') {
    return \`<div class="card col"><b>\${b.turn}턴 전투 중…</b><div class="small muted">턴이 끝나면 긴급 문제가 나와요. 먼저 맞힌 반이 추가 사격이나 긴급 수리를 해요.</div>\${e && e.answer ? \`<div class="small">지난 긴급 문제 정답: <b>\${esc(e.answer)}</b></div>\` : ''}</div>\`;
  }
  const meKey = S.group && S.group.key, tried = S.group && S.group.emgTried === e.id;
  let st = '';
  if (e.winner) {
    st = \`<div class="fb ok">🌟 \${esc(S.sides[e.winner].name)} 「\${esc(e.byName)}」 정답! \${e.choice ? (e.choice === 'fire' ? '→ 🎯 추가 사격!' : '→ 🔧 긴급 수리!') : '→ 보상을 고르는 중…'}</div>\`;
    if (e.answer) st += \`<div class="small">정답: <b>\${esc(e.answer)}</b></div>\`;
  }
  let choose = '';
  if (asGroup && e.by === meKey && !e.choice) {
    choose = \`<div class="emgchoices"><button class="btn gold" style="padding:18px;font-size:18px" data-act="emgc" data-c="fire">🎯 추가 사격<br><small>상대 기지 바깥 층 −\${S.cfg.emgFire}</small></button><button class="btn pri" style="padding:18px;font-size:18px" data-act="emgc" data-c="repair">🔧 긴급 수리<br><small>우리 우주선 +\${S.cfg.emgRepair}</small></button></div>\`;
  }
  const btns = e.choices.map((c, i) => asGroup
    ? \`<button class="choice" data-act="emg" data-i="\${i}" \${tried || e.winner ? 'disabled' : ''}>\${['①', '②', '③', '④'][i]} \${esc(c)}</button>\`
    : \`<div class="choice">\${['①', '②', '③', '④'][i]} \${esc(c)}</div>\`).join('');
  return \`<div class="card col" style="border-color:#ffc940">
    <div class="row"><b style="color:#ffc940;font-size:20px">⚡ 긴급 문제</b><span class="chip">\${esc(e.subj)}</span><span class="grow"></span><span class="chip">⏱ <span class="timer js-timer" data-until="\${b.until}"></span></span></div>
    <div class="qbox" style="font-size:\${asGroup ? 22 : 28}px">\${esc(e.text)}</div>
    \${st}\${choose}
    <div class="choices">\${btns}</div>
    \${asGroup && tried && !e.winner ? '<div class="small muted">한 번만 답할 수 있어요. 결과를 기다려요!</div>' : ''}
  </div>\`;
}
function resultHTML() {
  const r = S.result; if (!r) return '';
  const wn = r.winner ? S.sides[r.winner].name : null;
  const reason = { core: '상대 본부 코어를 부쉈어요!', ratio: '남은 코어 비율이 더 높아요', damage: '코어 비율이 같아 준 피해가 많은 반이 이김', both: '두 코어가 함께 부서져 준 피해로 판정', draw: '무승부' }[r.reason];
  const pct = (s) => \`\${r.core[s].hp} ÷ \${r.core[s].max} = \${(r.ratio[s] * 100).toFixed(1)}%\`;
  const mvp = (s) => r.mvp[s] ? \`「\${esc(r.mvp[s].name)}」 피해 \${r.mvp[s].dmg} · 파괴 \${r.mvp[s].kills}\` : '없음';
  const hist = S.battle ? S.battle.history : [];
  const mx = Math.max(1, ...hist.map((h) => Math.max(h.A, h.B)));
  return \`<div class="card col">
    <div class="win">\${wn ? \`🏆 \${esc(wn)} 승리!\` : '🤝 무승부'}</div>
    <div style="text-align:center" class="big">\${reason}</div>
    <div class="grid" style="grid-template-columns:1fr 1fr">
      \${['A', 'B'].map((s) => \`<div class="card col"><span class="chip \${s}" style="font-size:18px">\${s === 'A' ? '🔵' : '🔴'} \${esc(S.sides[s].name)}</span>
        <div>남은 코어 비율: <b>\${pct(s)}</b></div><div>준 피해 합계: <b>\${r.dmg[s]}</b></div><div>⭐ MVP 우주선: \${mvp(s)}</div></div>\`).join('')}
    </div>
    <div class="card col"><b>턴별 준 피해</b>
      <svg viewBox="0 0 \${Math.max(1, hist.length) * 60} 130" style="width:100%;height:140px">\${hist.map((h, i) => \`<rect x="\${i * 60 + 8}" y="\${110 - (h.A / mx) * 100}" width="20" height="\${(h.A / mx) * 100}" fill="#4f8cff"/><rect x="\${i * 60 + 30}" y="\${110 - (h.B / mx) * 100}" width="20" height="\${(h.B / mx) * 100}" fill="#ff6b5d"/><text x="\${i * 60 + 29}" y="126" text-anchor="middle" font-size="11" fill="#9ab">\${h.turn}턴</text>\`).join('')}</svg>
    </div>
    <div class="small muted">돌아보기: 어떤 부품 조합이 잘 통했나요? 상대 기지의 어떤 층이 가장 뚫기 어려웠나요? 다음 판에는 무엇을 바꿀까요?</div>
    \${S.me.host ? '<div class="row"><button class="btn gold" data-act="reset">↺ 같은 모둠으로 새 판 (대기실로)</button></div>' : ''}
  </div>\`;
}
function renderBattle(app) {
  const b = S.battle, role = S.me.role, asGroup = role === 'group';
  const key = role + '|' + S.phase + '|' + (practice ? practice.cur : '');
  if (ui.layout !== key) {
    ui.layout = key;
    // 모둠 기기는 긴급 문제가 먼저 보이도록 문제 칸을 위에 둠
    app.innerHTML = asGroup && S.phase === 'battle'
      ? \`<div class="wrap col"><div id="b-head"></div><div id="b-side"></div><div id="b-view"></div></div>\`
      : \`<div class="wrap col"><div id="b-head"></div><div id="b-view"></div><div id="b-side"></div></div>\`;
    $('#b-view').appendChild(bview.el);
  }
  $('#b-head').innerHTML = \`<div class="card row">
    <span class="phase">\${S.phase === 'result' ? '결과' : '전투'}</span><span class="chip">턴 \${b.turn} / \${S.cfg.turns}</span>
    \${asGroup ? \`<span class="chip \${S.group.side}">\${esc(S.sides[S.group.side].name)} \${S.group.no}모둠</span>\` : ''}
    \${coreBars(b)}
    \${practice ? '' : '<button class="btn sm ghost" data-act="home">나가기</button>'}
  </div>\`;
  bview.sync(b, S.sides, S.code + '|' + b.id);
  if (S.phase === 'result') { $('#b-side').innerHTML = resultHTML(); tickTimers(); return; }
  $('#b-side').innerHTML = asGroup
    ? emgHTML(b, true)
    : \`<div class="grid" style="grid-template-columns:1.3fr 1fr;align-items:start">\${emgHTML(b, false)}<div class="card col"><b>전투 기록</b><div class="log">\${logHTML(b)}</div></div></div>\`;
  tickTimers();
}

/* ══════════════════════════════════════════════════════════════
   설정·문제 은행 (방장, 대기실)
   ══════════════════════════════════════════════════════════════ */
const CFG_FIELDS = [
  ['진행', [['prepMinutes', '준비 시간(분)'], ['turns', '전투 최대 턴'], ['emgSeconds', '긴급 문제 시간(초)'], ['wrongCooldown', '오답 대기(초)'], ['classCap', '반 자원 상한(0=없음)']]],
  ['보상', [['reward1', '기본 문제 보상'], ['reward2', '심화 문제 보상'], ['reward3', '도전 문제 보상'], ['crystal3', '도전 문제 💎'], ['startM', '시작 🔩'], ['startE', '시작 ⚡'], ['startP', '시작 👩‍🚀'], ['startC', '시작 💎']]],
  ['기지', [['coreHp', '본부 코어 내구도'], ['mineCostM', '기뢰 값 🔩'], ['mineDmg', '기뢰 피해'], ['mineMax', '기뢰 최대'], ['turretCostM', '포탑 값 🔩'], ['turretCostE', '포탑 값 ⚡'], ['turretHp', '포탑 내구도'], ['turretAtk', '포탑 공격'], ['turretMax', '포탑 최대'], ['domeCostE', '실드 돔 값 ⚡'], ['domeAbsorb', '실드 돔 흡수량'], ['domeRegen', '실드 돔 재충전'], ['domeMax', '실드 돔 최대'], ['coreUpCostM', '코어 보강 값 🔩'], ['coreUpCostP', '코어 보강 값 👩‍🚀'], ['coreUpHp', '코어 보강 +내구도'], ['coreUpMax', '코어 보강 최대'], ['scoutCostP', '정찰 값 👩‍🚀'], ['scoutCostE', '정찰 값 ⚡']]],
  ['전투', [['emgFire', '긴급 추가 사격 피해'], ['emgRepair', '긴급 수리량'], ['flankSpd', '기습 우회 최소 속도'], ['exchangeRate', '💎1개 → 자원 몇 개']]],
];
function savedSettings() { try { return JSON.parse(localStorage.getItem('sf_settings') || 'null'); } catch (e) { return null; } }
function bankToText(bank) { return bank.map((r) => r.join(' | ')).join('\\n'); }
function textToBank(t) { return t.split(/\\r?\\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split('|').map((x) => x.trim())); }
function openSettings() {
  const sv = savedSettings();
  const bankText = (sv && sv.bankText) || bankToText(SF.DEFAULT_BANK);
  const dataJson = JSON.stringify({ hulls: S.data.hulls, parts: S.data.parts }, null, 1);
  const m = $('#modal');
  m.innerHTML = \`<div class="card col">
    <div class="row"><h2>⚙ 설정 · 문제 은행</h2><span class="grow"></span><button class="btn sm ghost" data-act="mclose">닫기</button></div>
    \${CFG_FIELDS.map(([t, fs]) => \`<b>\${t}</b><div class="cfggrid">\${fs.map(([k, n]) => \`<label>\${n}<input type="number" step="\${k === 'prepMinutes' ? 0.5 : 1}" data-cfg="\${k}" value="\${S.cfg[k]}"></label>\`).join('')}</div>\`).join('')}
    <b>문제 은행 <span class="small muted">한 줄에 한 문제: 과목 | 난이도(1 기본·2 심화·3 도전) | 문제 | 정답 | 오답1 | 오답2 | 오답3 · 과목은 수학/과학/사회 · #으로 시작하면 무시</span></b>
    <textarea id="banktext">\${esc(bankText)}</textarea>
    <div class="row"><button class="btn sm ghost" data-act="bankdefault">예시 문제로 되돌리기</button><span class="small muted">예시 문제는 수업 전에 내용을 꼭 확인하세요.</span></div>
    <details><summary class="small">고급: 선체·부품 수치(JSON) — 숫자만 바꾸세요</summary><textarea id="datajson" style="min-height:260px">\${esc(dataJson)}</textarea></details>
    <div class="row"><span class="grow"></span><button class="btn gold" data-act="msave">저장하고 방에 적용</button></div>
  </div>\`;
  m.classList.add('show');
}
function saveSettings() {
  const cfg = {};
  document.querySelectorAll('[data-cfg]').forEach((i) => { const v = parseFloat(i.value); if (isFinite(v)) cfg[i.dataset.cfg] = v; });
  const bankText = $('#banktext').value;
  const bank = textToBank(bankText);
  let data = null;
  try { data = JSON.parse($('#datajson').value); } catch (e) { toast('부품 수치(JSON) 형식이 잘못돼서 그 부분은 저장하지 않았어요.'); }
  const bad = bank.filter((r) => r.length < 5 || !SF.SUBJECT_RES[r[0]]).length;
  localStorage.setItem('sf_settings', JSON.stringify({ cfg, bankText, data }));
  send({ t: 'cfg', cfg, bank, data });
  $('#modal').classList.remove('show');
  if (bad) toast(\`형식이 맞지 않는 \${bad}줄은 빼고 저장했어요.\`);
}

/* ══════════════════════════════════════════════════════════════
   버튼 처리
   ══════════════════════════════════════════════════════════════ */
async function createRoom(as) {
  const name = ($('#cname') && $('#cname').value.trim()) || '우리 반';
  let room;
  try {
    const r = await fetch(serverBase() + '/api/new');
    const j = await r.json();
    room = j.room;
    if (!room) throw new Error(j.reason || '');
  } catch (e) { toast('방 서버에 연결하지 못했어요. 인터넷과 서버 주소를 확인하거나 「혼자 체험」을 써 보세요.'); return; }
  goRoom(room, true, () => {
    if (as === 'class') send({ t: 'claim', role: 'class', side: 'A', name });
    else send({ t: 'claim', role: 'watch' });
    const sv = savedSettings();
    if (sv) send({ t: 'cfg', cfg: sv.cfg, bank: textToBank(sv.bankText || ''), data: sv.data });
  });
}
function goRoom(room, create, after) {
  if (conn) conn.close();
  if (practice) { practice.close(); practice = null; renderPracticeBar(); }
  conn = new NetConn(room, create);
  if (after) after();
  history.replaceState(null, '', '?room=' + room);
}
function goHome() {
  if (conn) { if (S && S.me.role !== 'none') conn.send({ t: 'leave' }); setTimeout(() => conn && conn.close && conn.close(), 50); }
  const c = conn; conn = null; setTimeout(() => c && c.close(), 60);
  if (practice) { practice.close(); practice = null; }
  S = null; ui.layout = ''; bview.key = ''; lastSig = '';
  renderPracticeBar(); render();
  history.replaceState(null, '', location.pathname);
}

function startPractice() {
  if (conn) conn.close();
  conn = null; S = null; lastSig = '';
  practice = new Practice(); conn = practice;
  renderPracticeBar(); practice.push();
  toast('A반 화면에서 「▶ 준비 시작」을 눌러 보세요.');
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act, d = el.dataset;
  switch (a) {
    case 'create': createRoom(d.as); break;
    case 'join': { const r = ($('#rcode').value || '').replace(/\\D/g, ''); if (r.length !== 6) { toast('방 번호 6자리를 넣어 주세요.'); return; } goRoom(r, false); break; }
    case 'rejoin': { const l = JSON.parse(localStorage.getItem('sf_last') || 'null'); if (l) { sessionStorage.setItem('sf_token', l.token); goRoom(l.room, false); } break; }
    case 'practice': startPractice(); break;
    case 'pview': practice.setView(d.cid); break;
    case 'pfast': { const g = practice.game; if (g.phase === 'prep') { g.deadline = Date.now() + 10000; practice.push(); } else toast('준비 단계에서 쓸 수 있어요.'); break; }
    case 'server': { const v = prompt('방 서버 주소 (비우면 기본 주소)', localStorage.getItem('sf_server') || ''); if (v === null) return; if (v.trim()) localStorage.setItem('sf_server', v.trim()); else localStorage.removeItem('sf_server'); render(); break; }
    case 'home': goHome(); break;
    case 'claimg': send({ t: 'claim', role: 'group', side: d.side, no: +d.no }); break;
    case 'claimc': send({ t: 'claim', role: 'class', side: d.side }); break;
    case 'claimw': send({ t: 'claim', role: 'watch' }); break;
    case 'settings': openSettings(); break;
    case 'mclose': $('#modal').classList.remove('show'); break;
    case 'msave': saveSettings(); break;
    case 'bankdefault': $('#banktext').value = bankToText(SF.DEFAULT_BANK); break;
    case 'start_prep': case 'add_time': send({ t: a }); break;
    case 'start_battle': if (confirm('준비를 끝내고 바로 전투를 시작할까요?')) send({ t: 'start_battle' }); break;
    case 'reset': if (confirm('대기실로 돌아가 새 판을 준비할까요? (자원·우주선·기지가 처음으로 돌아감)')) send({ t: 'reset' }); break;
    case 'rename': { const s = d.side || S.me.side; const v = prompt('반 이름 (최대 12자, 실명 금지)', S.sides[s].name); if (v) send({ t: 'class_name', side: s, name: v }); break; }
    case 'def': send({ t: 'def', side: d.side, kind: d.kind, dir: +d.dir }); break;
    case 'scout': send({ t: 'scout', side: d.side }); break;
    case 'bonus': send({ t: 'bonus', key: d.key }); toast('💎 크리스탈 1개를 줬어요.'); break;
    case 'rmg': if (confirm('이 모둠을 뺄까요?')) send({ t: 'remove_group', key: d.key }); break;
    case 'tab': ui.tab = d.tab; render(); break;
    case 'pick': send({ t: 'pick', subj: d.subj, diff: +d.diff }); break;
    case 'answer': send({ t: 'answer', i: +d.i }); break;
    case 'skip': send({ t: 'skip' }); break;
    case 'hull': ui.slot = 0; send({ t: 'build', op: 'hull', hull: d.hull }); break;
    case 'slot': ui.slot = +d.i; render(); break;
    case 'part': {
      send({ t: 'build', op: 'part', slot: ui.slot, part: d.part });
      const h = S.data.hulls[S.group.ship.hull]; // 다음 빈칸으로 자동 이동
      if (h) { const parts = S.group.ship.parts.slice(); parts[ui.slot] = d.part; const nx = parts.findIndex((p, i) => !p && i !== ui.slot); if (nx >= 0) ui.slot = nx; }
      break;
    }
    case 'unpart': send({ t: 'build', op: 'part', slot: ui.slot, part: null }); break;
    case 'color': send({ t: 'build', op: 'look', color: +d.i }); break;
    case 'emblem': send({ t: 'build', op: 'look', emblem: +d.i }); break;
    case 'shipname': { const v = prompt('우주선 이름 (최대 10자, 친구 실명은 쓰지 않기)', S.group.ship.name || ''); if (v !== null) send({ t: 'build', op: 'look', name: v }); break; }
    case 'role': send({ t: 'build', op: 'role', role: d.role }); break;
    case 'card': send({ t: 'build', op: 'card', card: d.card }); break;
    case 'donate': send({ t: 'donate', res: d.res, n: +d.n }); break;
    case 'exchange': send({ t: 'exchange', to: d.to, side: d.side || undefined }); break;
    case 'emg': send({ t: 'emg', i: +d.i }); break;
    case 'emgc': send({ t: 'emg_choice', choice: d.c }); break;
  }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'rcode') $('[data-act="join"]').click(); });

/* 시작: 주소에 ?room= 이 있으면 바로 그 방으로 */
(function boot() {
  const qs = new URLSearchParams(location.search);
  render();
  if (qs.has('practice')) startPractice();
  else if (/^\\d{6}$/.test(qs.get('room') || '')) goRoom(qs.get('room'), false);
})();
</script>
</body>
</html>
`;
const ROOM_TTL = 6 * 60 * 60 * 1000;   // 마지막 사용 뒤 6시간이 지나면 방을 지움
const MAX_MSG = 300 * 1024;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS },
});

/* ══════════════════════════════════════════════════════════════
   방 하나 = Durable Object 하나
   ══════════════════════════════════════════════════════════════ */
export class FleetRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.game = null;
    this.sockets = new Map();   // cid → WebSocket
    this.seq = 0;
    state.blockConcurrencyWhile(async () => {
      const saved = await state.storage.get('game');
      if (saved) this.game = new SpaceFleet.FleetGame(saved);
    });
  }

  async save() {
    if (!this.game) return;
    await this.state.storage.put('game', this.game.toJSON());
    const wake = this.game.nextWake();
    const t = wake > 0 ? wake : Date.now() + ROOM_TTL;
    await this.state.storage.setAlarm(t);
  }

  broadcast() {
    if (!this.game) return;
    const now = Date.now();
    for (const [cid, ws] of this.sockets) {
      const v = this.game.view(cid, now);
      if (!v) continue;
      try { ws.send(JSON.stringify(v)); } catch (e) { /* 끊긴 연결은 close 에서 정리 */ }
    }
  }

  async alarm() {
    if (!this.game) return;
    const now = Date.now();
    if (this.sockets.size === 0 && now - this.game.lastActive > ROOM_TTL) {
      this.game = null;
      await this.state.storage.deleteAll();
      return;
    }
    this.game.tick(now);
    this.broadcast();
    await this.save();
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/probe') return json({ used: !!this.game });

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('웹소켓 연결이 필요합니다.', { status: 426, headers: CORS });
    }
    const pair = new WebSocketPair();
    const client = pair[0], ws = pair[1];
    ws.accept();

    const now = Date.now();
    const room = String(url.searchParams.get('room') || '');
    const token = String(url.searchParams.get('token') || '').slice(0, 40);
    if (!this.game) {
      if (url.searchParams.get('create') !== '1') {
        ws.send(JSON.stringify({ t: 'error', reason: 'no_room', text: '그런 방이 없어요. 방 번호를 다시 확인해 주세요.' }));
        try { ws.close(1000, 'no_room'); } catch (e) {}
        return new Response(null, { status: 101, webSocket: client });
      }
      this.game = new SpaceFleet.FleetGame();
      this.game.setup({ code: room, hostToken: token, now });
    }
    if (this.sockets.size >= 80) {
      ws.send(JSON.stringify({ t: 'error', reason: 'full', text: '방에 사람이 너무 많아요.' }));
      try { ws.close(1000, 'full'); } catch (e) {}
      return new Response(null, { status: 101, webSocket: client });
    }

    const cid = 'c' + (++this.seq);
    this.sockets.set(cid, ws);
    this.game.connect(cid, token, now);
    this.game.tick(now);
    this.broadcast();
    await this.save();

    ws.addEventListener('message', async (ev) => {
      if (!this.game) return;
      if (typeof ev.data !== 'string' || ev.data.length > MAX_MSG) return;
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (!m || typeof m.t !== 'string') return;
      if (m.t === 'ping') { try { ws.send('{"t":"pong"}'); } catch (e) {} return; }
      const t = Date.now();
      const note = this.game.message(cid, m, t);
      this.game.tick(t);
      if (note) { try { ws.send(JSON.stringify({ t: 'note', text: note })); } catch (e) {} }
      this.broadcast();
      await this.save();
    });
    const bye = async () => {
      if (!this.sockets.has(cid)) return;
      this.sockets.delete(cid);
      if (this.game) { this.game.disconnect(cid); this.broadcast(); await this.save(); }
    };
    ws.addEventListener('close', bye);
    ws.addEventListener('error', bye);

    return new Response(null, { status: 101, webSocket: client });
  }
}

/* ══════════════════════════════════════════════════════════════
   입구 — 게임 화면 · 방 만들기 · 방 접속 · 상태 확인
   ══════════════════════════════════════════════════════════════ */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(APP_HTML, {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
      });
    }
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (url.pathname === '/api/health') return json({ ok: true, name: '별빛 함대 개척전 방 서버' });
    if (!env.FLEET_ROOM) {
      return json({ ok: false, reason: 'durable_object_not_bound', hint: 'wrangler.toml 과 함께 npx wrangler deploy 로 올려 주세요.' }, 500);
    }

    if (url.pathname === '/api/new') {
      for (let i = 0; i < 10; i++) {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const stub = env.FLEET_ROOM.get(env.FLEET_ROOM.idFromName(code));
        const r = await stub.fetch('https://room/probe');
        const j = await r.json().catch(() => ({ used: true }));
        if (!j.used) return json({ room: code });
      }
      return json({ ok: false, reason: '방 번호를 만들지 못했어요. 잠시 뒤 다시 해 주세요.' }, 503);
    }

    if (url.pathname === '/api/ws') {
      const room = String(url.searchParams.get('room') || '');
      if (!/^\d{6}$/.test(room)) return json({ ok: false, reason: '방 번호는 숫자 6자리예요.' }, 400);
      const stub = env.FLEET_ROOM.get(env.FLEET_ROOM.idFromName(room));
      return stub.fetch(request);
    }
    return json({ ok: false, reason: 'unknown_route' }, 404);
  },
};
