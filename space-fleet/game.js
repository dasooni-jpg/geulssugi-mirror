/*
 * 별빛 함대 개척전 — 게임 규칙 엔진
 * ─────────────────────────────────────────────
 * 이 파일 하나를 방 서버(Cloudflare Durable Object)와
 * 화면의 "혼자 체험" 모드가 함께 씀. 규칙을 고칠 때는 이 파일만 고침.
 *
 * 흐름: 대기실(lobby) → 준비(prep: 문제풀이·우주선 조립·기지 방어) → 전투(battle) → 결과(result)
 *
 * 참가 단위: 학생 한 명 = 기기 한 대 = 우주선 한 척 (반마다 최대 maxGroups명, 기본 25명).
 *   코드 안의 'group' 은 학생 한 명(조종사)을 뜻함.
 *
 * 개인정보: 반 이름·출석번호·우주선 이름(별명)만 다룸. 실명·사진·연락처는 받지 않음.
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
    coreHp: 60,          // 본부 코어 기본 내구도
    corePerShip: 25,     // 우주선 한 척마다 늘어나는 코어 내구도 (두 반 평균 척수 기준, 인원이 달라도 공평)
    wrongCooldown: 8,    // 오답 뒤 다시 풀기까지 기다리는 초
    emgSeconds: 20,      // 긴급 문제 제한 시간(초)
    classCap: 0,         // 반 전체 자원 획득 상한 (0 = 제한 없음)
    reward1: 1, reward2: 2, reward3: 2, crystal3: 1, // 기본·심화·도전 보상, 도전 문제 크리스탈
    startM: 0, startE: 0, startP: 0, startC: 0,      // 학생 한 명의 시작 자원
    mineCostM: 1, mineDmg: 12, mineMax: 12,
    turretCostM: 2, turretCostE: 1, turretHp: 30, turretAtk: 10, turretMax: 8,
    domeCostE: 3, domeAbsorb: 40, domeRegen: 10, domeMax: 3,
    coreUpCostM: 1, coreUpCostP: 1, coreUpHp: 15, coreUpMax: 10,
    scoutCostP: 2, scoutCostE: 1,
    emgFire: 15, emgRepair: 20,  // 긴급 보상 (우주선이 많으면 척수에 맞춰 자동으로 커짐)
    flankSpd: 3,
    exchangeRate: 2,     // 크리스탈 1개 → 원하는 기본 자원 몇 개
    maxGroups: 25,       // 반마다 들어올 수 있는 학생 수(번호 1~25)
  };
  const CFG_LIMIT = { prepMinutes: [1, 90], turns: [3, 15], coreHp: [50, 2000], wrongCooldown: [0, 60], emgSeconds: [8, 90], classCap: [0, 9999], maxGroups: [1, 30] };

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
        key, side, no, token, name: no + '번', res: emptyRes(), solved: 0, wrong: 0,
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
            if (!s || !(no >= 1 && no <= C.maxGroups)) return '반과 번호를 골라 주세요.';
            if (this.phase === 'battle' || this.phase === 'result') {
              if (!this.groups[s + no]) return '전투 중에는 새로 들어올 수 없어요.';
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
        case 'reset': { // 같은 학생 그대로 새 판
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
            if (!canPay(S.vault, cost)) return '기지 금고의 자원이 모자라요. 친구들에게 기부를 부탁하세요.';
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

        /* ── 학생 기기 ── */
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
      // 우주선 수에 맞춰 코어 크기를 정함 (두 반 평균이라 인원 차이가 있어도 공평)
      const cnt = { A: 0, B: 0 };
      for (const g of Object.values(this.groups)) if (D.hulls[g.ship.hull]) cnt[g.side]++;
      const avg = Math.max(1, (cnt.A + cnt.B) / 2);
      b.scale = Math.max(1, avg / 4);
      for (const s of SIDES) {
        const S = this.sides[s];
        const coreMax = C.coreHp + Math.round(C.corePerShip * avg) + S.def.coreUp * C.coreUpHp;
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
        this._damage({ id: S + '_emg', side: S, kind: 'emg' }, this._front(other(S)), { k: 'emg', atk: Math.round(C.emgFire * (b.scale || 1)), vs: {} }, ev);
      } else {
        const mine = Object.values(b.ships).filter((s) => s.side === S && s.hp > 0 && s.hp < s.max).sort((x, y) => (y.max - y.hp) - (x.max - x.hp));
        const t = mine[0] || b.core[S];
        const h = Math.min(Math.round(C.emgRepair * (b.scale || 1)), t.max - t.hp);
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
      const top = {};
      for (const s of SIDES) {
        top[s] = Object.values(b.ships).filter((sh) => sh.side === s).sort((x, y) => b.stats[y.id].dmg - b.stats[x.id].dmg).slice(0, 5)
          .map((sh) => ({ id: sh.id, name: sh.name, dmg: b.stats[sh.id].dmg, kills: b.stats[sh.id].kills }));
      }
      this.result = { top, winner, reason, ratio, core: { A: { hp: b.core.A.hp, max: b.core.A.max }, B: { hp: b.core.B.hp, max: b.core.B.max } }, dmg: { ...b.dmg }, mvp, turns: b.turn };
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
          b.until = now + 2200 + Math.min(n, 30) * 200;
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
        const slim = c.role === 'group' || c.role === 'none';      // 학생 기기·역할 고르기 화면은 목록만 (40명이 들어와도 가볍게)
        const enemyScout = mySide && s !== mySide && this.sides[mySide].scouted;
        sides[s] = {
          name: S.name, scouted: S.scouted, screens: S.screens.length,
          vault: own ? S.vault : null,
          def: own || reveal || enemyScout ? S.def : null,
          groups: Object.values(this.groups).filter((g) => g.side === s).sort((x, y) => x.no - y.no).map((g) => ({
            key: g.key, no: g.no, name: this._shipName(g), online: this._online(g.key), solved: g.solved,
            hasShip: !!g.ship.hull,
            ship: !slim && (own || reveal) ? g.ship : null,
            res: !slim && own ? g.res : null,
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
