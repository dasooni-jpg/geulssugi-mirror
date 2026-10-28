/*
 * 우리 반 아이디어 보드 — 온라인 서버 (Cloudflare Worker + D1)
 * ──────────────────────────────────────────────────────────
 * 와우아이디어스처럼 교사가 게시판을 만들고, 학생들이 글·그림·파일을
 * 자유롭게 올리는 학급 게시판입니다. 학생은 주소만 열면 바로 접속됩니다.
 *  - 학생용:  https://<워커주소>/
 *  - 교사용:  https://<워커주소>/teacher.html  (같은 화면, 교사 탭이 먼저 열림)
 *
 * ※ 이 파일은 build-ideaboard-worker.ps1 이 만든 자동 생성본입니다.
 *    화면(ideaboard-app/app.html)을 고친 뒤에는 빌드 스크립트를 다시 실행하세요.
 *
 * 설정 (Cloudflare 대시보드에서 1회만):
 *  1. Storage & Databases → D1 → Create Database (이름 예: idea-board)
 *  2. Workers & Pages → Create → Worker 생성 (이름 예: idea-board)
 *  3. 이 파일(ideaboard-worker.js) 내용을 그대로 붙여넣고 Deploy
 *  4. Worker → Settings → Bindings → Add → D1 Database
 *     - Variable name: DB  (반드시 이 이름 그대로!)
 *     - D1 database: 위에서 만든 idea-board 선택
 *  5. 배포 주소를 학생 태블릿 홈 화면에 추가하면 끝!
 *
 * 초기 계정: 교사 teacher / 0000, 학급 코드 6-1 (설정에서 변경하세요)
 *
 * ✅ 사진은 학생 기기에서 자동 압축(최대 1280px)되어 올라갑니다.
 * ✅ 일반 파일 첨부는 1개당 1MB 까지입니다. (D1 무료 용량 보호)
 * ✅ 쪽지는 최근 600개까지 보관되고 오래된 읽은 쪽지부터 정리됩니다.
 */

const APP_HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>우리 반 아이디어 보드</title>
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#6c5ce7">
<style>
  /* ═══════════════════════════════════════════════════════════
     🎨 디자인(색) 설정 — 여기 값만 바꾸면 앱 전체 색이 바뀝니다!
     · --brand-1, --brand-2 : 상단 바·버튼의 그라데이션 두 색
     · --brand-3            : 로그인 배경 아래쪽 색
     · --accent            : 강조 글자색(이름·아이콘)
     · --action-1, -2       : '아이디어 올리기' 버튼 그라데이션
     · --page-bg           : 전체 배경색
     예) 초록 테마로: --brand-1:#2ecc71; --brand-2:#16a085; --accent:#0e8f6e;
     예) 분홍 테마로: --brand-1:#ff6aa2; --brand-2:#ff8f6b; --accent:#e0468a;
     ═══════════════════════════════════════════════════════════ */
  :root {
    --brand-1: #6d5dfc;
    --brand-2: #5267e8;
    --brand-3: #59c7d6;
    --accent:  #5a4bd4;
    --action-1: #ff9a68;
    --action-2: #ff6f7d;
    --page-bg: #f5f6fa;
    --ink: #172033;
    --muted: #70798f;
    --line: #e4e7f0;
    --surface: rgba(255, 255, 255, .92);
    --shadow-sm: 0 8px 24px rgba(36, 43, 76, .08);
    --shadow-md: 0 18px 48px rgba(36, 43, 76, .14);
    --brand-grad: linear-gradient(135deg, var(--brand-1), var(--brand-2));
    /* 반투명 유리(glass) 표면 — 카드·헤더·모달이 이 값을 함께 씀 */
    --glass: rgba(255, 255, 255, .78);
    --glass-strong: rgba(255, 255, 255, .94);
    --glass-border: rgba(255, 255, 255, .76);
    --glass-blur: blur(20px) saturate(145%);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; }
  body {
    font-family: "Pretendard Variable", Pretendard, "SUIT Variable", SUIT, "Segoe UI", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif;
    background: var(--page-bg); color: var(--ink); -webkit-tap-highlight-color: transparent;
    position: relative;
  }
  /* 반투명 카드 뒤로 은은하게 비치는 색 배경(블롭) */
  body::before {
    content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
    background:
      radial-gradient(760px circle at 8% -12%, rgba(109,93,252,.16), transparent 62%),
      radial-gradient(680px circle at 104% 3%, rgba(89,199,214,.16), transparent 60%),
      linear-gradient(rgba(116,124,151,.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(116,124,151,.045) 1px, transparent 1px);
    background-size: auto, auto, 32px 32px, 32px 32px;
  }
  button { font-family: inherit; cursor: pointer; border: none; background: none; font-size: 14px; }
  input, textarea, select { font-family: inherit; font-size: 15px; }
  [hidden] { display: none !important; }

  /* ── 로그인 ── */
  #scr-login {
    min-height: 100%; display: flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, var(--brand-1) 0%, var(--brand-2) 55%, var(--brand-3) 100%); padding: 20px;
  }
  .login-card {
    background: var(--glass-strong); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-border); border-radius: 22px; padding: 34px 30px; width: 360px; max-width: 94vw;
    box-shadow: 0 18px 50px rgba(20, 20, 60, .35); text-align: center;
  }
  .login-mascot { width: 104px; height: 104px; object-fit: contain; display: block; margin: -8px auto 2px; filter: drop-shadow(0 5px 10px rgba(92,46,13,.22)); }
  .login-card h1 { font-size: 24px; margin-bottom: 4px; }
  .login-card .sub { color: #888; font-size: 13px; margin-bottom: 20px; }
  .role-tabs { display: flex; gap: 6px; background: #eef0f6; border-radius: 12px; padding: 5px; margin-bottom: 18px; }
  .role-tabs button { flex: 1; padding: 9px 0; border-radius: 9px; font-weight: 700; color: #777; }
  .role-tabs button.on { background: #fff; color: var(--accent); box-shadow: 0 2px 6px rgba(0,0,0,.12); }
  .login-card input {
    width: 100%; padding: 12px 14px; margin-bottom: 10px; border: 2px solid #e3e6ef;
    border-radius: 11px; outline: none;
  }
  .login-card input:focus { border-color: var(--brand-1); }
  .btn-primary {
    background: var(--brand-grad); color: #fff; font-weight: 700;
    padding: 13px; border-radius: 12px; width: 100%; font-size: 16px;
  }
  .login-err { color: #e74c3c; font-size: 13px; min-height: 18px; margin-bottom: 8px; }
  .link-btn { display: block; width: 100%; margin-top: 12px; font-size: 13px; color: #778; text-decoration: underline; }
  .link-btn:hover { color: var(--accent); }
  .reg-tabs { display: flex; gap: 6px; background: #eef0f6; border-radius: 12px; padding: 5px; margin: 10px 0 14px; }
  .reg-tabs button { flex: 1; padding: 9px 0; border-radius: 9px; font-weight: 700; color: #777; font-size: 13px; }
  .reg-tabs button.on { background: #fff; color: var(--accent); box-shadow: 0 2px 6px rgba(0,0,0,.12); }
  .invite-box { background: #f2f4fb; border-radius: 12px; padding: 14px; text-align: center; margin-top: 8px; }
  .invite-box .code { font-size: 22px; font-weight: 800; letter-spacing: 3px; color: var(--accent); margin: 6px 0; }
  .invite-box .hint { font-size: 12px; color: #889; }

  /* ── 상단바 ── */
  header {
    position: sticky; top: 0; z-index: 30; color: #fff;
    background: linear-gradient(135deg,
      color-mix(in srgb, var(--brand-1) 82%, transparent),
      color-mix(in srgb, var(--brand-2) 82%, transparent));
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    border-bottom: 1px solid color-mix(in srgb, #fff 30%, transparent);
    display: flex; align-items: center; gap: 10px; padding: 12px 16px;
    box-shadow: 0 3px 12px rgba(60, 60, 130, .25);
    text-shadow: 0 1px 3px rgba(0,0,0,.15);
  }
  .hd-mascot { width: 36px; height: 36px; object-fit: contain; flex: none; filter: drop-shadow(0 2px 3px rgba(0,0,0,.2)); }
  header .title { font-size: 18px; font-weight: 800; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  header .who { font-size: 13px; background: rgba(255,255,255,.22); padding: 5px 12px; border-radius: 99px; white-space: nowrap; }
  .icon-btn { position: relative; font-size: 20px; color: #fff; padding: 5px 7px; border-radius: 9px; }
  .icon-btn:hover { background: rgba(255,255,255,.18); }
  .badge {
    position: absolute; top: -2px; right: -2px; background: #ff5252; color: #fff;
    font-size: 10px; font-weight: 800; border-radius: 99px; padding: 1px 5px; min-width: 16px;
  }
  /* 실시간 표시등 — 새 글이 저절로 올라오는 중이라는 안내 */
  .live {
    display: inline-flex; align-items: center; gap: 5px; flex: none;
    font-size: 12px; font-weight: 700; white-space: nowrap;
    background: rgba(255,255,255,.22); padding: 5px 10px; border-radius: 99px;
  }
  .live i { width: 8px; height: 8px; border-radius: 50%; background: #6cf59a; box-shadow: 0 0 0 0 rgba(108,245,154,.7); animation: live-pulse 2s infinite; }
  .live.bad i { background: #ffcf5c; animation: none; }
  @keyframes live-pulse {
    0% { box-shadow: 0 0 0 0 rgba(108,245,154,.7); }
    70% { box-shadow: 0 0 0 7px rgba(108,245,154,0); }
    100% { box-shadow: 0 0 0 0 rgba(108,245,154,0); }
  }

  main { max-width: 1200px; margin: 0 auto; padding: 20px 16px 60px; }

  /* ── 게시판 카드 그리드 ── */
  .board-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; }
  .board-card {
    background: color-mix(in srgb, var(--board-tint, #fff) 45%, var(--glass) 55%);
    backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    border: 1px solid color-mix(in srgb, var(--board-tint, #fff) 65%, white 20%);
    border-radius: 18px; padding: 20px 18px; min-height: 130px; cursor: pointer;
    display: flex; flex-direction: column; gap: 6px; position: relative;
    box-shadow: 0 4px 14px rgba(50, 50, 100, .1); transition: transform .12s;
    text-align: left;
  }
  .board-card:hover { transform: translateY(-3px); }
  .board-card .b-title { font-size: 17px; font-weight: 800; word-break: keep-all; }
  .board-card .b-desc { font-size: 13px; color: rgba(0,0,0,.55); flex: 1; word-break: keep-all; }
  .board-card .b-count { font-size: 12px; font-weight: 700; color: rgba(0,0,0,.45); }
  .board-card .b-tools { position: absolute; top: 10px; right: 10px; display: flex; gap: 2px; }
  .board-card .b-tools button { font-size: 14px; padding: 4px 6px; border-radius: 8px; opacity: .55; }
  .board-card .b-tools button:hover { background: rgba(255,255,255,.6); opacity: 1; }
  .board-card .b-tools button.on { opacity: 1; }
  /* 고정한 게시판 — 맨 앞에 오고 핀 표시가 붙는다 */
  .board-card.pinned { border: 2px solid #ffc93c; box-shadow: 0 5px 16px rgba(255, 190, 60, .35); }
  .board-card .b-pinmark { position: absolute; top: -9px; left: -6px; font-size: 19px; transform: rotate(-20deg); filter: drop-shadow(0 2px 2px rgba(0,0,0,.2)); }
  /* 순서 바꾸기 손잡이 (선생님에게만 보임) */
  .board-card .b-drag {
    position: absolute; right: 8px; bottom: 8px; font-size: 17px; line-height: 1; color: rgba(0,0,0,.3);
    padding: 4px 6px; border-radius: 8px; cursor: grab; touch-action: none; user-select: none;
  }
  .board-card .b-drag:hover { background: rgba(255,255,255,.6); color: rgba(0,0,0,.6); }
  .board-card.dragging { opacity: .55; transform: scale(.97); cursor: grabbing; }
  body.dragging-board { user-select: none; }
  body.dragging-board .board-card:hover { transform: none; }
  body.dragging-board .b-drag { cursor: grabbing; }
  .board-new {
    border: 3px dashed #b9c0d8; background: transparent; color: #8a92ad; font-weight: 800;
    align-items: center; justify-content: center; font-size: 15px; box-shadow: none;
  }
  .board-new:hover { border-color: var(--brand-1); color: var(--brand-1); }
  .empty-note { text-align: center; color: #99a; padding: 40px 10px; font-size: 15px; }
  .empty-mascot { width: 120px; height: 120px; object-fit: contain; display: block; margin: 0 auto 12px; opacity: .92; }

  /* ── 게시판 화면 ── */
  .board-head { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
  .board-head h2 { font-size: 21px; }
  .board-head .desc { color: #778; font-size: 13px; width: 100%; }
  .btn-back {
    font-size: 20px; background: var(--glass-strong); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-border); border-radius: 10px; padding: 6px 11px; box-shadow: 0 2px 8px rgba(0,0,0,.08);
  }
  .board-head-actions { margin-left: auto; display: flex; gap: 8px; }
  .btn-pdf {
    background: var(--glass-strong); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-border); color: var(--accent); font-weight: 800; padding: 10px 16px;
    border-radius: 12px; font-size: 15px; box-shadow: 0 2px 8px rgba(0,0,0,.08); white-space: nowrap;
  }
  .btn-write {
    background: linear-gradient(135deg, var(--action-1), var(--action-2)); color: #fff;
    font-weight: 800; padding: 10px 18px; border-radius: 12px; font-size: 15px;
    box-shadow: 0 4px 12px rgba(255, 100, 100, .35); white-space: nowrap;
  }
  .posts { columns: 300px; column-gap: 14px; }
  .post {
    background: var(--glass); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-border); border-radius: 16px; padding: 15px; margin-bottom: 14px;
    break-inside: avoid; box-shadow: 0 3px 12px rgba(50, 50, 100, .09);
  }
  .post.notice { border: 2.5px solid #ffc93c; background: color-mix(in srgb, #fffcf0 70%, transparent); }
  /* 방금 올라온 글은 잠깐 반짝여서 눈에 띄게 */
  .post.just-in { animation: just-in 2.4s ease-out 1; }
  @keyframes just-in {
    0% { transform: scale(.96); box-shadow: 0 0 0 3px var(--brand-2); }
    35% { box-shadow: 0 0 0 3px var(--brand-2); }
    100% { transform: scale(1); box-shadow: 0 3px 12px rgba(50, 50, 100, .09); }
  }
  @media (prefers-reduced-motion: reduce) { .post.just-in { animation: none; } .live i { animation: none; } }
  .chip-locked { background: #4a5168; color: #fff; font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 99px; }
  .chip-notice { background: #ffc93c; color: #6b4b00; font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 99px; }
  .tag-teacher { background: #ece4ff; color: var(--accent); font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 99px; margin-left: 4px; }
  .p-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .avatar {
    width: 32px; height: 32px; border-radius: 50%; color: #fff; font-weight: 800; font-size: 14px;
    display: flex; align-items: center; justify-content: center; flex: none;
  }
  .p-who { flex: 1; min-width: 0; }
  .p-name { font-size: 14px; font-weight: 700; }
  .p-time { font-size: 11px; color: #99a; }
  .p-tools { display: flex; gap: 2px; }
  .p-tools button { font-size: 13px; padding: 3px 5px; border-radius: 7px; color: #888; }
  .p-tools button:hover { background: #f0f1f7; }
  .p-text { font-size: 14px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; margin-bottom: 8px; }
  .p-text a { color: #3b6cff; word-break: break-all; }
  .p-img { width: 100%; border-radius: 10px; margin-bottom: 8px; cursor: zoom-in; display: block; background: #f4f4f8; }
  .p-file {
    display: flex; align-items: center; gap: 7px; background: #f2f4fb; border-radius: 10px;
    padding: 8px 11px; margin-bottom: 8px; font-size: 13px; color: #445; text-decoration: none;
    word-break: break-all;
  }
  .p-file:hover { background: #e7ebfa; }
  .p-foot { display: flex; align-items: center; gap: 4px; border-top: 1px solid #f0f1f6; padding-top: 8px; }
  .p-foot button { font-size: 13px; color: #778; padding: 5px 9px; border-radius: 9px; font-weight: 700; }
  .p-foot button:hover { background: #f4f5fa; }
  .p-foot .liked { color: #ff4d6d; }
  .p-time .edited { color: #b7bccb; font-size: 10px; }
  .like-adjust { display: inline-flex; align-items: center; gap: 2px; }
  .like-adjust button { font-size: 12px; color: var(--accent); padding: 4px 7px; border-radius: 8px; font-weight: 800; }
  .like-adjust .like-badge { font-size: 13px; font-weight: 700; color: #ff4d6d; padding: 0 3px; }
  .like-readonly { font-size: 13px; font-weight: 700; color: #ff8fa3; padding: 5px 9px; }
  .comments { margin-top: 8px; border-top: 1px dashed #e7e9f2; padding-top: 8px; }
  .cmt { display: flex; gap: 7px; margin-bottom: 7px; font-size: 13px; }
  .cmt .c-body { flex: 1; background: #f5f6fb; border-radius: 10px; padding: 6px 10px; }
  .cmt .c-name { font-weight: 700; font-size: 12px; margin-right: 4px; }
  .cmt .c-time { color: #aab; font-size: 10px; margin-left: 5px; }
  .cmt .c-del { color: #bbc; font-size: 12px; }
  .cmt-input { display: flex; gap: 6px; margin-top: 4px; }
  .cmt-input input { flex: 1; border: 1.5px solid #e3e6ef; border-radius: 9px; padding: 7px 10px; font-size: 13px; outline: none; }
  .cmt-input input:focus { border-color: var(--brand-1); }
  .cmt-input button { background: var(--brand-1); color: #fff; border-radius: 9px; padding: 0 13px; font-weight: 700; }

  /* ── 모달 공통 ── */
  .overlay {
    position: fixed; inset: 0; background: rgba(25, 25, 60, .45); z-index: 100;
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
  .modal {
    background: var(--glass-strong); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-border); border-radius: 18px; width: 520px; max-width: 96vw; max-height: 92vh;
    display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 70px rgba(10,10,40,.4);
  }
  .m-head { display: flex; align-items: center; padding: 15px 18px 12px; font-size: 17px; font-weight: 800; }
  .m-head .x { margin-left: auto; font-size: 19px; color: #99a; padding: 3px 8px; border-radius: 8px; }
  .m-head .x:hover { background: #f0f1f7; }
  .m-body { padding: 4px 18px 18px; overflow-y: auto; }
  .m-body label { display: block; font-size: 13px; font-weight: 700; color: #667; margin: 10px 0 5px; }
  .m-body input[type=text], .m-body input[type=password], .m-body input[type=number],
  .m-body textarea, .m-body select {
    width: 100%; border: 2px solid #e3e6ef; border-radius: 11px; padding: 10px 12px; outline: none;
  }
  .m-body input:focus, .m-body textarea:focus, .m-body select:focus { border-color: var(--brand-1); }
  .m-body textarea { min-height: 110px; resize: vertical; }
  .m-actions { display: flex; gap: 8px; margin-top: 15px; }
  .m-actions .grow { flex: 1; }
  .btn2 { background: #eef0f6; color: #556; font-weight: 700; padding: 11px 16px; border-radius: 11px; }
  .btn2:hover { background: #e3e6f0; }

  /* ── 글쓰기 첨부 ── */
  .attach-btns { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
  .attach-btns button { background: #f2f4fb; border-radius: 10px; padding: 9px 13px; font-weight: 700; color: #445; }
  .attach-btns button:hover { background: #e7ebfa; }
  .attach-list { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
  .att {
    position: relative; border-radius: 10px; overflow: hidden; background: #f2f4fb;
    font-size: 12px; color: #556;
  }
  .att img { width: 74px; height: 74px; object-fit: cover; display: block; }
  .att .att-file { padding: 10px 12px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; }
  .att .rm {
    position: absolute; top: 2px; right: 2px; background: rgba(0,0,0,.55); color: #fff;
    border-radius: 50%; width: 20px; height: 20px; font-size: 11px; line-height: 20px; text-align: center;
  }
  .check-row { display: flex; align-items: center; gap: 7px; margin-top: 10px; font-size: 14px; font-weight: 700; color: #556; }
  .check-row input { width: 17px; height: 17px; }

  /* ── 그리기 ── */
  .draw-modal { width: 1020px; }
  #draw-canvas {
    width: 100%; border: 2px solid #e3e6ef; border-radius: 12px; touch-action: none;
    display: block; background: #fff; cursor: crosshair;
  }
  .draw-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 10px 0 4px; }
  .draw-tools .dot { width: 26px; height: 26px; border-radius: 50%; border: 3px solid transparent; }
  .draw-tools .dot.on { border-color: #2d3436; transform: scale(1.15); }
  .draw-tools .szbtn { background: #f2f4fb; border-radius: 9px; padding: 5px 10px; font-weight: 700; color: #445; }
  .draw-tools .szbtn.on { background: var(--brand-1); color: #fff; }
  .draw-tools .sep { width: 1px; height: 24px; background: #e3e6ef; margin: 0 4px; }

  /* ── 쪽지 ── */
  .msg-tabs { display: flex; gap: 6px; margin-bottom: 10px; }
  .msg-tabs button { flex: 1; background: #eef0f6; border-radius: 10px; padding: 9px; font-weight: 700; color: #778; }
  .msg-tabs button.on { background: var(--brand-1); color: #fff; }
  .msg-item { background: #f6f7fc; border-radius: 12px; padding: 10px 13px; margin-bottom: 8px; }
  .msg-item.unread { background: #fff3f5; border: 1.5px solid #ffd3dc; }
  .msg-meta { font-size: 12px; color: #889; margin-bottom: 3px; display: flex; gap: 6px; }
  .msg-meta b { color: #445; }
  .msg-text { font-size: 14px; white-space: pre-wrap; word-break: break-word; }
  .msg-compose { border-top: 1px solid #eef0f6; padding-top: 12px; margin-top: 6px; }

  /* ── 새 쪽지 팝업 ── */
  .popup-modal { width: 430px; border-top: 6px solid #ff5e7e; }
  .popup-modal .m-head { font-size: 18px; }

  /* ── 학생 관리 표 ── */
  .stu-table { width: 100%; border-collapse: collapse; }
  .stu-table th { font-size: 12px; color: #889; text-align: left; padding: 4px 6px; }
  .stu-table td { padding: 3px 3px; }
  .stu-table input { width: 100%; border: 1.5px solid #e3e6ef; border-radius: 8px; padding: 7px 9px; font-size: 14px; outline: none; }
  .stu-table .st-no { text-align: center; font-weight: 700; -moz-appearance: textfield; }
  .stu-table .st-no::-webkit-outer-spin-button, .stu-table .st-no::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  .stu-table input:focus { border-color: var(--brand-1); }
  .stu-table .del { color: #e74c3c; font-size: 15px; padding: 4px 7px; }
  .stu-table .st-nick { font-size: 13px; color: var(--accent); font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px; }
  .stu-table .st-nick.none { color: #b5b9c6; font-weight: 400; }
  .stu-table .st-nick.cleared { text-decoration: line-through; color: #b5b9c6; }
  .stu-table .nick-x { font-size: 11px; color: #e74c3c; padding: 2px 4px; margin-left: 2px; }
  #admin-teachers { margin-top: 18px; padding-top: 14px; border-top: 1.5px dashed #d9dce6; }
  .admin-head { font-weight: 800; font-size: 15px; }
  .admin-head span { font-size: 12px; color: #889; font-weight: 600; }
  .admin-note { font-size: 12px; color: #889; margin: 3px 0 8px; }
  .admin-wrap { overflow-x: auto; }
  .admin-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .admin-table th { font-size: 12px; color: #889; text-align: left; padding: 4px 6px; white-space: nowrap; }
  .admin-table td { padding: 6px; border-top: 1px solid #eceef4; vertical-align: top; }
  .admin-table td .sub { font-size: 11px; color: #99a; }
  .admin-table td.n { text-align: center; }
  .admin-table td.d { white-space: nowrap; color: #778; font-size: 12px; }
  .admin-table tr.me td { background: #f6f2ff; }
  .tag-no { background: #eef1f7; color: #667; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 99px; margin-left: 4px; }
  .add-n { display: inline-flex; align-items: center; border: 2px solid #e3e6ef; border-radius: 11px; overflow: hidden; }
  .add-n input { width: 46px; text-align: center; border: none; padding: 9px 0; outline: none; font-weight: 700; -moz-appearance: textfield; }
  .add-n input::-webkit-outer-spin-button, .add-n input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  .add-n-btn { width: 34px; padding: 9px 0; font-size: 18px; font-weight: 800; color: var(--accent); background: #f5f6fb; }
  .add-n-btn:hover { background: #e9ebf6; }

  /* ── 사진 크게 보기 ── */
  #lightbox { background: rgba(10, 10, 30, .88); flex-direction: column; gap: 12px; padding: 14px; }
  #lightbox .lb-stage {
    flex: 1; min-height: 0; width: 100%; overflow: hidden; cursor: zoom-out;
    display: flex; align-items: center; justify-content: center;
  }
  #lightbox img {
    max-width: 94vw; max-height: 76vh; border-radius: 8px; background: #fff;
    transition: transform .2s ease; cursor: default;
  }
  #lightbox img.turn { max-width: 76vh; max-height: 94vw; }
  #lightbox .lb-bar {
    display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: center;
    background: rgba(255, 255, 255, .13); border: 1px solid rgba(255, 255, 255, .28);
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    padding: 7px; border-radius: 99px; box-shadow: 0 10px 30px rgba(0, 0, 0, .35);
  }
  #lightbox .lb-bar button {
    color: #fff; font-size: 14px; font-weight: 700; padding: 9px 14px;
    border-radius: 99px; background: rgba(255, 255, 255, .12); white-space: nowrap;
  }
  #lightbox .lb-bar button:hover { background: rgba(255, 255, 255, .3); }
  #lightbox .lb-bar .lb-save { background: var(--brand-1); }
  #lightbox .lb-bar .lb-save:hover { background: var(--brand-1); filter: brightness(1.1); }
  @media (max-width: 480px) {
    #lightbox .lb-bar button { font-size: 13px; padding: 8px 11px; }
  }

  /* ── 알림 토스트 ── */
  #toast {
    position: fixed; left: 50%; bottom: 30px; transform: translateX(-50%);
    background: #2d3436; color: #fff; padding: 11px 20px; border-radius: 99px;
    font-size: 14px; z-index: 300; opacity: 0; transition: opacity .25s; pointer-events: none;
    max-width: 90vw;
  }
  #toast.show { opacity: 1; }

  /* ── 포트폴리오 ── */
  .stu-table .pf { color: var(--accent); font-size: 15px; padding: 4px 7px; }
  .pf-stats { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
  .pf-stat { background: #f2f4fb; border-radius: 12px; padding: 8px 14px; text-align: center; flex: 1; min-width: 72px; }
  .pf-stat b { display: block; font-size: 20px; color: var(--accent); }
  .pf-stat span { font-size: 12px; color: #778; }
  .pf-section-title { font-size: 15px; font-weight: 800; margin: 16px 0 8px; color: #445; }
  .pf-item { border: 1.5px solid #eef0f6; border-radius: 12px; padding: 12px 14px; margin-bottom: 10px; }
  .pf-item .pf-meta { font-size: 12px; color: #889; margin-bottom: 6px; }
  .pf-item .pf-meta b { color: var(--accent); }
  .pf-item .pf-text { font-size: 14px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; margin-bottom: 8px; }
  .pf-item img { max-width: 220px; max-height: 220px; border-radius: 8px; margin: 4px 6px 4px 0; border: 1px solid #eee; vertical-align: top; }
  .pf-item .pf-file { display: inline-block; background: #f2f4fb; border-radius: 8px; padding: 5px 10px; font-size: 13px; color: #445; text-decoration: none; margin: 2px 4px 2px 0; }
  .pf-item .pf-badge { font-size: 12px; color: #889; }
  .pf-cmts { margin-top: 6px; padding-top: 6px; border-top: 1px dashed #eef0f6; font-size: 13px; }
  .pf-cmts .pf-c { color: #556; margin-bottom: 3px; }
  .pf-cmts .pf-c b { color: #445; }
  .pf-empty { color: #99a; font-size: 13px; padding: 8px 0; }
  /* 포트폴리오 (미리보기·PDF 공용) */
  .pfx { color: #1d2130; }
  .pfx-banner { display: flex; align-items: center; gap: 14px; padding: 22px 20px; border-radius: 16px; color: #fff;
    background: linear-gradient(135deg, var(--brand-1, #6c5ce7), var(--accent, #8e44ad)); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pfx-banner img { width: 64px; height: 64px; object-fit: contain; filter: drop-shadow(0 2px 4px rgba(0,0,0,.25)); }
  .pfx-cls { font-size: 20px; font-weight: 800; }
  .pfx-tch { font-size: 13px; opacity: .9; margin-top: 3px; }
  .pfx-hero { text-align: center; margin: 22px 0 4px; }
  .pfx-hero img { max-width: 100%; max-height: 360px; border-radius: 14px; box-shadow: 0 6px 18px rgba(30,35,60,.18); }
  .cover-box { display: flex; align-items: center; gap: 12px; margin-bottom: 4px; }
  .cover-prev { width: 120px; height: 80px; border-radius: 10px; background: #f2f4fb; border: 1.5px dashed #d3d7e3; overflow: hidden;
    display: flex; align-items: center; justify-content: center; flex: none; }
  .cover-prev img { width: 100%; height: 100%; object-fit: cover; }
  .cover-prev span { font-size: 12px; color: #99a; }
  .cover-btns { display: flex; flex-direction: column; gap: 6px; }
  .pfx-title { margin: 26px 0 14px; font-family: Georgia, "Times New Roman", serif; font-size: 40px; font-weight: 800; line-height: 1; }
  .pfx-title small { display: block; font-size: 17px; letter-spacing: 2px; color: #667; margin-bottom: 4px; }
  .pfx-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .pfx-who { display: flex; align-items: center; gap: 12px; background: #f3f4f8; border-radius: 16px; padding: 12px 22px 12px 14px; min-width: 200px;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pfx-who b { display: block; font-size: 18px; }
  .pfx-who div span { font-size: 12px; color: #778; }
  .pfx-av { width: 46px; height: 46px; border-radius: 50%; background: var(--accent, #8e44ad); color: #fff; font-weight: 800; font-size: 20px;
    display: inline-flex; align-items: center; justify-content: center; flex: none; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pfx-av.sm { width: 26px; height: 26px; font-size: 12px; }
  .pfx-stats { display: flex; gap: 10px; }
  .pfx-stat { display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 52px; }
  .pfx-stat i { font-style: normal; font-size: 14px; }
  .pfx-stat b { width: 40px; height: 40px; border-radius: 50%; background: #1fb5a8; color: #fff; font-size: 14px;
    display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 0 #13877d; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pfx-stat span { font-size: 11px; color: #778; }
  .pfx-date { font-size: 12px; font-weight: 700; margin: 16px 0 0 4px; }
  .pfx-tag { margin: 26px auto 6px; width: fit-content; border: 1.5px solid #c9ccd6; border-radius: 99px; padding: 7px 18px; font-size: 12px; color: #667; }
  .pfx-sec { font-size: 16px; font-weight: 800; margin: 22px 0 10px; }
  .pfx-card { border: 1px solid #e3e5ec; border-radius: 14px; padding: 14px 16px 10px; margin-bottom: 12px; box-shadow: 0 3px 8px rgba(30,35,60,.12); background: #fff; }
  .pfx-img { text-align: center; margin-bottom: 10px; }
  .pfx-img img { max-width: 100%; max-height: 340px; border-radius: 8px; }
  .pfx-text { font-size: 14px; font-weight: 600; line-height: 1.6; white-space: pre-wrap; word-break: break-word; margin: 4px 0 10px; }
  .pfx-files a { display: inline-block; background: #f2f4fb; border-radius: 8px; padding: 5px 10px; font-size: 13px; color: #445; text-decoration: none; margin: 0 6px 8px 0; }
  .pfx-foot { display: flex; align-items: center; gap: 8px; border-top: 1px solid #eef0f4; padding-top: 8px; font-size: 11px; color: #889; }
  .pfx-foot b { display: block; font-weight: 600; color: #667; }
  .pfx-cnt { margin-left: auto; display: flex; gap: 12px; }

  /* ══════════ refined classroom UI ══════════ */
  button, input, textarea, select { transition: border-color .18s ease, box-shadow .18s ease, background-color .18s ease, transform .18s ease; }
  button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible {
    outline: 3px solid rgba(109,93,252,.22); outline-offset: 2px;
  }
  button:active:not(:disabled) { transform: translateY(1px); }
  button:disabled { cursor: not-allowed; opacity: .58; }

  #scr-login {
    position: relative; overflow: hidden;
    background:
      radial-gradient(700px circle at 12% 10%, rgba(121,216,226,.42), transparent 58%),
      radial-gradient(600px circle at 92% 90%, rgba(255,138,126,.35), transparent 55%),
      linear-gradient(145deg, #342d78 0%, #5144b2 45%, #475fc0 100%);
  }
  #scr-login::before, #scr-login::after {
    content: ""; position: absolute; border: 1px solid rgba(255,255,255,.14); border-radius: 50%;
    pointer-events: none;
  }
  #scr-login::before { width: 430px; height: 430px; left: -210px; top: -180px; }
  #scr-login::after { width: 560px; height: 560px; right: -250px; bottom: -330px; }
  .login-card {
    position: relative; z-index: 1; width: 400px; padding: 38px 36px 34px;
    border: 1px solid rgba(255,255,255,.7); border-radius: 26px;
    box-shadow: 0 30px 90px rgba(24,20,67,.36);
  }
  .login-mascot { width: 112px; height: 112px; margin-top: -14px; }
  .login-card h1 { color: var(--ink); font-size: 27px; letter-spacing: -.7px; }
  .login-card .sub { color: var(--muted); line-height: 1.55; margin: 7px auto 22px; max-width: 290px; }
  .role-tabs, .reg-tabs { background: #eceef5; padding: 4px; border: 1px solid #e1e4ee; }
  .role-tabs button, .reg-tabs button { min-height: 42px; }
  .role-tabs button.on, .reg-tabs button.on { color: var(--accent); box-shadow: 0 5px 16px rgba(54,58,92,.10); }
  .login-card input {
    min-height: 48px; border: 1px solid var(--line); background: rgba(255,255,255,.88);
    color: var(--ink); border-radius: 12px; box-shadow: 0 1px 0 rgba(23,32,51,.02);
  }
  .login-card input:focus { border-color: var(--brand-1); box-shadow: 0 0 0 4px rgba(109,93,252,.10); }
  .btn-primary { box-shadow: 0 10px 24px rgba(82,87,218,.24); letter-spacing: -.15px; }
  .btn-primary:hover { filter: brightness(1.04); box-shadow: 0 13px 30px rgba(82,87,218,.30); transform: translateY(-1px); }

  header {
    min-height: 66px; padding: 10px max(18px, calc((100vw - 1240px) / 2));
    color: var(--ink); text-shadow: none;
    background: rgba(250,251,254,.82); border-bottom: 1px solid rgba(213,217,231,.82);
    box-shadow: 0 8px 28px rgba(42,48,79,.07);
  }
  .hd-mascot { width: 42px; height: 42px; }
  header .title { font-size: 18px; letter-spacing: -.3px; }
  header .who {
    color: #4f5870; background: rgba(255,255,255,.72); border: 1px solid #e0e3ed;
    font-weight: 700; padding: 7px 12px;
  }
  .live { color: #385b4b; background: #eaf8f0; border: 1px solid #d1eee0; padding: 6px 10px; }
  .live.bad { color: #80601d; background: #fff7df; border-color: #f5e4aa; }
  .icon-btn {
    display: inline-grid; place-items: center; width: 38px; height: 38px; padding: 0;
    font-size: 18px; color: var(--ink); background: rgba(255,255,255,.6); border: 1px solid transparent;
  }
  .icon-btn:hover { background: #fff; border-color: #dfe3ed; box-shadow: 0 6px 16px rgba(38,45,76,.08); }

  main { max-width: 1240px; padding: 32px 20px 80px; }
  .home-intro {
    position: relative; isolation: isolate; overflow: hidden; min-height: 182px;
    display: flex; align-items: center; justify-content: space-between; gap: 24px;
    margin-bottom: 26px; padding: 30px 34px;
    color: #fff; background: linear-gradient(125deg, #262b59 0%, #41438f 52%, #5a56c8 100%);
    border: 1px solid rgba(255,255,255,.16); border-radius: 24px;
    box-shadow: 0 22px 55px rgba(43,42,103,.19);
  }
  .home-intro::before {
    content: ""; position: absolute; z-index: -1; width: 390px; height: 390px; right: -95px; top: -215px;
    border-radius: 50%; background: radial-gradient(circle, rgba(117,222,222,.6), rgba(117,222,222,0) 68%);
  }
  .home-intro::after {
    content: ""; position: absolute; z-index: -1; width: 260px; height: 260px; right: 140px; bottom: -205px;
    border-radius: 50%; background: radial-gradient(circle, rgba(255,140,127,.52), rgba(255,140,127,0) 70%);
  }
  .home-copy { max-width: 700px; }
  .home-eyebrow { display: block; margin-bottom: 10px; color: #b9f1ed; font-size: 11px; font-weight: 800; letter-spacing: 1.6px; }
  .home-intro h1 { margin: 0 0 8px; font-size: clamp(26px, 3vw, 38px); line-height: 1.14; letter-spacing: -1.3px; }
  .home-intro p { margin: 0; color: rgba(255,255,255,.72); font-size: 14px; line-height: 1.65; }
  .home-summary {
    flex: none; min-width: 152px; padding: 18px 20px; text-align: right;
    background: rgba(255,255,255,.11); border: 1px solid rgba(255,255,255,.17); border-radius: 18px;
    backdrop-filter: blur(10px);
  }
  .home-summary strong { display: block; font-size: 20px; letter-spacing: -.4px; }
  .home-summary span { display: block; margin-top: 4px; color: rgba(255,255,255,.65); font-size: 11px; }

  .board-grid { grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 18px; }
  .board-card {
    min-height: 174px; padding: 24px 22px 20px; gap: 9px; overflow: hidden;
    background: rgba(255,255,255,.9); border: 1px solid rgba(219,223,235,.9); border-radius: 20px;
    box-shadow: var(--shadow-sm); transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
  }
  .board-card::before {
    content: ""; position: absolute; inset: 0 0 auto; height: 5px;
    background: linear-gradient(90deg, color-mix(in srgb, var(--board-tint, #8174ff) 65%, #6457d8), var(--board-tint, #8adfe1));
  }
  .board-card::after {
    content: ""; position: absolute; width: 140px; height: 140px; right: -70px; bottom: -90px;
    border-radius: 50%; background: var(--board-tint, #e9e6ff); opacity: .42; pointer-events: none;
  }
  .board-card:hover { transform: translateY(-5px); border-color: color-mix(in srgb, var(--board-tint, #ddd) 70%, #aaa); box-shadow: 0 20px 42px rgba(43,48,80,.13); }
  .board-card .b-index { position: relative; z-index: 1; color: #8a91a5; font-size: 10px; font-weight: 800; letter-spacing: 1.25px; }
  .board-card .b-title { position: relative; z-index: 1; max-width: calc(100% - 34px); color: var(--ink); font-size: 18px; line-height: 1.35; letter-spacing: -.35px; }
  .board-card .b-desc { position: relative; z-index: 1; color: var(--muted); font-size: 13px; line-height: 1.55; }
  .board-card .b-count {
    position: relative; z-index: 1; align-self: flex-start; color: #555f77; background: #f1f3f8;
    padding: 6px 9px; border-radius: 99px; font-size: 11px;
  }
  .board-card .b-tools { z-index: 3; top: 15px; right: 14px; opacity: 0; transform: translateY(-3px); transition: opacity .18s, transform .18s; }
  .board-card:hover .b-tools, .board-card:focus-within .b-tools { opacity: 1; transform: translateY(0); }
  .board-card .b-tools button, .board-card .b-drag { background: rgba(255,255,255,.82); border: 1px solid rgba(211,215,228,.8); }
  .board-card .b-tools button:hover, .board-card .b-drag:hover { background: #fff; }
  .board-card .b-drag { z-index: 3; right: 14px; bottom: 13px; }
  .board-card.pinned { border: 1px solid #e8cc70; box-shadow: 0 14px 36px rgba(178,136,35,.15); }
  .board-card .b-pinmark { z-index: 4; top: 10px; left: auto; right: 15px; font-size: 16px; transform: none; }
  .board-card.pinned .b-tools { right: 40px; }
  .board-new {
    min-height: 174px; border: 1.5px dashed #c8ccda; color: #687188;
    background: rgba(255,255,255,.46); box-shadow: none;
  }
  .board-new::before { height: 0; }
  .board-new::after { background: #e4e5fa; }
  .board-new:hover { color: var(--accent); background: rgba(255,255,255,.78); border-color: rgba(109,93,252,.5); }

  .board-head {
    position: relative; padding: 22px 24px; margin-bottom: 22px; background: rgba(255,255,255,.86);
    border: 1px solid rgba(218,222,234,.88); border-radius: 20px; box-shadow: var(--shadow-sm);
  }
  .board-head h2 { color: var(--ink); font-size: 24px; letter-spacing: -.65px; }
  .board-head .desc { padding-left: 50px; color: var(--muted); line-height: 1.55; }
  .btn-back { width: 40px; height: 40px; padding: 0; border: 1px solid #dde1eb; background: #fff; box-shadow: none; }
  .btn-back:hover { border-color: #c8cddd; background: #f7f8fb; }
  .btn-pdf, .btn-write { min-height: 42px; border-radius: 11px; }
  .btn-pdf { color: #58617a; background: #fff; border: 1px solid #dde1eb; box-shadow: none; }
  .btn-pdf:hover { background: #f7f8fb; }
  .btn-write { box-shadow: 0 10px 24px rgba(255,111,125,.22); }
  .posts { columns: 320px; column-gap: 18px; }
  .post {
    margin-bottom: 18px; padding: 18px; background: rgba(255,255,255,.94);
    border: 1px solid #e2e5ee; border-radius: 18px; box-shadow: var(--shadow-sm);
    transition: transform .18s ease, box-shadow .18s ease;
  }
  .post:hover { transform: translateY(-2px); box-shadow: 0 16px 36px rgba(43,48,80,.11); }
  .post.notice { border: 1px solid #e6c766; background: linear-gradient(145deg, #fffdf5, #fffaf0); }
  .post.locked { border: 2px dashed #9aa3b8; background: linear-gradient(145deg, #f4f5f9, #eceef4); }
  .avatar { width: 36px; height: 36px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.28); }
  .p-name { color: #2b344a; }
  .p-time { color: #969daf; }
  .p-text { color: #323a4e; font-size: 14px; line-height: 1.7; }
  .p-foot { border-color: #eceef4; }
  .p-foot button:hover, .p-tools button:hover { background: #f1f2f7; }
  .comments { border-color: #e1e4ed; }
  .cmt .c-body { background: #f3f4f8; color: #4a536a; }
  .cmt-input input { border: 1px solid #dfe3ec; }

  .overlay { background: rgba(20,24,49,.56); backdrop-filter: blur(6px); }
  .modal {
    border: 1px solid rgba(255,255,255,.78); border-radius: 22px;
    box-shadow: 0 34px 90px rgba(15,19,42,.34);
  }
  .m-head { padding: 20px 22px 14px; color: var(--ink); letter-spacing: -.25px; }
  .m-body { padding: 5px 22px 22px; }
  .m-body label { color: #596177; }
  .m-body input[type=text], .m-body input[type=password], .m-body input[type=number],
  .m-body textarea, .m-body select { border: 1px solid #dfe2eb; background: rgba(255,255,255,.86); }
  .m-body input:focus, .m-body textarea:focus, .m-body select:focus {
    border-color: var(--brand-1); box-shadow: 0 0 0 4px rgba(109,93,252,.09);
  }
  .btn2 { background: #eef0f5; color: #566078; }
  #toast { background: #252b3f; box-shadow: 0 12px 28px rgba(25,29,48,.24); }

  /* ── 인쇄(PDF 저장) 전용 ── */
  #print-area { display: none; }
  @media print {
    body { background: #fff; }
    body > *:not(#print-area) { display: none !important; }
    #print-area { display: block !important; padding: 0; color: #000; }
    #print-area .pf-print-head { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 16px; }
    #print-area .pf-print-head h1 { font-size: 22px; margin-bottom: 4px; }
    #print-area .pf-print-head .sub { font-size: 13px; color: #333; }
    #print-area .pf-stats { display: flex; gap: 10px; margin-bottom: 16px; }
    #print-area .pf-stat { border: 1px solid #ccc; }
    #print-area .pf-stat b { color: #000; }
    #print-area .pf-section-title { border-bottom: 1px solid #999; }
    #print-area .pf-item { border: 1px solid #bbb; page-break-inside: avoid; }
    #print-area .pf-item img { max-width: 260px; max-height: 260px; }
    #print-area .pfx-cover { break-after: page; padding-top: 10mm; }
    #print-area .pfx-block { break-inside: avoid; }
    #print-area .pfx-img img { max-height: 120mm; }
    #print-area .pfx-hero img { max-height: 115mm; box-shadow: none; }
    @page { margin: 14mm;
      @bottom-right { content: "페이지 " counter(page) " / " counter(pages); font-size: 8pt; color: #555; } }
  }

  @media (max-width: 560px) {
    header .who { display: none; }
    .live span { display: none; }        /* 좁은 화면에서는 점만 */
    .live { padding: 5px 7px; }
    main { padding: 14px 10px 60px; }
    .posts { columns: 1; }
  }
  @media (max-width: 760px) {
    header { padding: 9px 12px; gap: 7px; min-height: 60px; }
    .hd-mascot { width: 36px; height: 36px; }
    header .title { font-size: 16px; }
    .icon-btn { width: 34px; height: 34px; font-size: 16px; }
    main { padding: 20px 12px 64px; }
    .home-intro { min-height: auto; padding: 24px 22px; border-radius: 19px; align-items: flex-start; }
    .home-intro h1 { font-size: 27px; }
    .home-intro p { max-width: 230px; }
    .home-summary { min-width: 116px; padding: 14px; }
    .home-summary strong { font-size: 16px; }
    .board-grid { grid-template-columns: 1fr; gap: 13px; }
    .board-card, .board-new { min-height: 150px; border-radius: 17px; }
    .board-card .b-tools { opacity: 1; transform: none; }
    .board-head { padding: 17px; border-radius: 17px; }
    .board-head h2 { font-size: 21px; }
    .board-head .desc { padding-left: 0; order: 4; }
    .board-head-actions { width: 100%; margin-left: 0; }
    .board-head-actions button { flex: 1; padding-left: 10px; padding-right: 10px; font-size: 13px; }
    .modal { border-radius: 18px; }
  }
  @media (max-width: 480px) {
    .home-intro { display: block; }
    .home-summary { display: inline-block; margin-top: 18px; text-align: left; }
    .login-card { padding: 30px 22px; border-radius: 22px; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; }
  }
</style>
</head>
<body>

<!-- ═══════════ 로그인 ═══════════ -->
<div id="scr-login">
  <div class="login-card">
    <img class="login-mascot" src="/mascot.png" alt="다람쌤 마스코트">
    <h1>우리 반 아이디어 보드</h1>
    <div class="sub">다람쌤과 함께 글 · 그림 · 사진 · 파일로 아이디어를 나눠요</div>
    <div class="role-tabs">
      <button id="tab-student" class="on" onclick="IB.setRole('student')">🧑‍🎓 학생</button>
      <button id="tab-teacher" onclick="IB.setRole('teacher')">🧑‍🏫 선생님</button>
    </div>
    <div id="login-student">
      <input id="in-class" type="text" placeholder="학년-반 (예: 6-4)" autocomplete="off">
      <input id="in-number" type="number" placeholder="번호" min="1">
      <input id="in-pin" type="password" placeholder="PIN (숫자 4자리)" inputmode="numeric" maxlength="4">
    </div>
    <div id="login-teacher" hidden>
      <input id="in-tid" type="text" placeholder="교사 아이디" value="teacher" autocomplete="off">
      <input id="in-tpw" type="password" placeholder="비밀번호">
    </div>
    <div class="login-err" id="login-err"></div>
    <button class="btn-primary" onclick="IB.login()">들어가기</button>
    <button class="link-btn" id="btn-register" onclick="IB.openRegister()" hidden>선생님이 처음이신가요? 계정 만들기</button>
  </div>
</div>

<!-- ═══════════ 앱 본체 ═══════════ -->
<div id="scr-app" hidden>
  <header>
    <img class="hd-mascot" src="/mascot.png" alt="다람쌤">
    <div class="title" id="hd-title">우리 반 아이디어 보드</div>
    <span class="who" id="hd-who"></span>
    <span class="live" id="hd-live" hidden><i></i><span>실시간</span></span>
    <button class="icon-btn" title="쪽지" onclick="IB.openMsgs()">✉️<span class="badge" id="hd-badge" hidden></span></button>
    <button class="icon-btn" id="hd-nick" title="내 닉네임 바꾸기" onclick="IB.openNick()" hidden>✏️</button>
    <button class="icon-btn" id="hd-students" title="학생 관리" onclick="IB.openStudents()" hidden>👥</button>
    <button class="icon-btn" id="hd-teachers" title="선생님 계정 관리" onclick="IB.openTeachers()" hidden>🧑‍🏫</button>
    <button class="icon-btn" id="hd-settings" title="설정" onclick="IB.openSettings()" hidden>⚙️</button>
    <button class="icon-btn" title="나가기" onclick="IB.logout()">🚪</button>
  </header>

  <!-- 홈: 게시판 목록 -->
  <main id="view-home">
    <section class="home-intro" aria-labelledby="home-heading">
      <div class="home-copy">
        <span class="home-eyebrow">CLASSROOM IDEA LAB</span>
        <h1 id="home-heading">아이디어가 자라는 우리 반</h1>
        <p>생각을 나누고, 서로의 발견에 귀 기울이며 더 좋은 아이디어를 함께 만들어 가요.</p>
      </div>
      <div class="home-summary" aria-live="polite">
        <strong id="home-count">0개 게시판</strong>
        <span id="home-role">함께 만드는 생각의 공간</span>
      </div>
    </section>
    <div class="board-grid" id="board-grid"></div>
    <div class="empty-note" id="home-empty" hidden><img class="empty-mascot" src="/mascot.png" alt="다람쌤">아직 게시판이 없어요.<br>선생님이 게시판을 만들면 여기에 나타나요! 🌱</div>
  </main>

  <!-- 게시판: 글 목록 -->
  <main id="view-board" hidden>
    <div class="board-head">
      <button class="btn-back" onclick="IB.goHome()">←</button>
      <h2 id="bd-title"></h2>
      <div class="board-head-actions">
        <button class="btn-pdf" onclick="IB.printBoard()">📄 PDF 저장</button>
        <button class="btn-write" onclick="IB.openComposer()">✏️ 아이디어 올리기</button>
      </div>
      <div class="desc" id="bd-desc"></div>
    </div>
    <div class="posts" id="post-list"></div>
    <div class="empty-note" id="bd-empty" hidden><img class="empty-mascot" src="/mascot.png" alt="다람쌤">아직 올라온 아이디어가 없어요.<br>첫 번째 아이디어를 올려 볼까요? ✨</div>
  </main>
</div>

<!-- ═══════════ 글쓰기 모달 ═══════════ -->
<div class="overlay" id="md-compose" hidden>
  <div class="modal">
    <div class="m-head"><span id="cmp-head">✏️ 아이디어 올리기</span> <button class="x" onclick="IB.closeComposer()">✕</button></div>
    <div class="m-body">
      <textarea id="cmp-text" placeholder="생각을 자유롭게 써 보세요. 링크를 붙여 넣으면 자동으로 연결돼요!"></textarea>
      <div class="attach-btns">
        <button onclick="document.getElementById('cmp-photo').click()">📷 사진</button>
        <button onclick="IB.openDraw()">🎨 그림 그리기</button>
        <button onclick="document.getElementById('cmp-file').click()">📎 파일</button>
      </div>
      <input id="cmp-photo" type="file" accept="image/*" multiple hidden>
      <input id="cmp-file" type="file" multiple hidden>
      <div class="attach-list" id="cmp-attach"></div>
      <div class="check-row" id="cmp-notice-row" hidden>
        <input type="checkbox" id="cmp-notice"><label for="cmp-notice" style="margin:0">📌 공지로 고정하기</label>
      </div>
      <div class="m-actions">
        <button class="btn-primary grow" id="cmp-submit" onclick="IB.submitPost()">올리기</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 그리기 모달 ═══════════ -->
<div class="overlay" id="md-draw" hidden>
  <div class="modal draw-modal">
    <div class="m-head">🎨 그림 그리기 <button class="x" onclick="IB.closeDraw()">✕</button></div>
    <div class="m-body">
      <div class="draw-tools" id="draw-colors"></div>
      <div class="draw-tools">
        <button class="szbtn" data-sz="4" onclick="IB.drawSize(4,this)">가는 붓</button>
        <button class="szbtn on" data-sz="9" onclick="IB.drawSize(9,this)">보통 붓</button>
        <button class="szbtn" data-sz="20" onclick="IB.drawSize(20,this)">굵은 붓</button>
        <span class="sep"></span>
        <button class="szbtn" id="draw-eraser" onclick="IB.drawEraser(this)">🧽 지우개</button>
        <button class="szbtn" onclick="IB.drawUndo()">↩️ 되돌리기</button>
        <button class="szbtn" onclick="IB.drawClear()">🗑 모두 지우기</button>
      </div>
      <canvas id="draw-canvas" width="960" height="600"></canvas>
      <div class="m-actions">
        <button class="btn2" onclick="IB.closeDraw()">취소</button>
        <button class="btn-primary grow" onclick="IB.finishDraw()">✅ 그림 붙이기</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 쪽지함 모달 ═══════════ -->
<div class="overlay" id="md-msgs" hidden>
  <div class="modal">
    <div class="m-head">✉️ 쪽지 <button class="x" onclick="IB.hide('md-msgs')">✕</button></div>
    <div class="m-body">
      <div class="msg-tabs">
        <button id="mt-recv" class="on" onclick="IB.msgTab('recv')">받은 쪽지</button>
        <button id="mt-sent" onclick="IB.msgTab('sent')">보낸 쪽지</button>
      </div>
      <div id="msg-list"></div>
      <div class="msg-compose">
        <label id="msg-to-label">선생님께 쪽지 보내기 (고민 상담, 하고 싶은 말 무엇이든!)</label>
        <select id="msg-to" hidden></select>
        <textarea id="msg-text" style="min-height:70px" placeholder="쪽지 내용을 써 주세요"></textarea>
        <div class="m-actions">
          <button class="btn-primary grow" onclick="IB.sendMsg()">보내기 💌</button>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 새 쪽지 팝업 ═══════════ -->
<div class="overlay" id="md-popup" hidden>
  <div class="modal popup-modal">
    <div class="m-head">💌 새 쪽지가 도착했어요!</div>
    <div class="m-body">
      <div id="popup-list"></div>
      <div class="m-actions">
        <button class="btn-primary grow" onclick="IB.ackPopup()">확인했어요 👍</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 게시판 만들기/고치기 (교사) ═══════════ -->
<div class="overlay" id="md-board" hidden>
  <div class="modal">
    <div class="m-head" id="mb-title">새 게시판 <button class="x" onclick="IB.hide('md-board')">✕</button></div>
    <div class="m-body">
      <label>게시판 이름</label>
      <input type="text" id="mb-name" placeholder="예: 5/27 실과 바느질 작품">
      <label>안내 (선택)</label>
      <input type="text" id="mb-desc" placeholder="예: 완성한 작품 사진과 소감을 올려 주세요">
      <div class="check-row"><input type="checkbox" id="mb-likes" checked><label for="mb-likes" style="margin:0">❤️ 좋아요 사용하기</label></div>
      <div class="check-row"><input type="checkbox" id="mb-comments" checked><label for="mb-comments" style="margin:0">💬 댓글 사용하기</label></div>
      <div class="m-actions">
        <button class="btn-primary grow" onclick="IB.saveBoard()">저장</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 학생 관리 (교사) ═══════════ -->
<div class="overlay" id="md-students" hidden>
  <div class="modal">
    <div class="m-head">👥 학생 관리 <button class="x" onclick="IB.hide('md-students')">✕</button></div>
    <div class="m-body">
      <div style="font-size:13px;color:#889;margin-bottom:8px">
        학생은 <b>학년-반 + 번호 + PIN</b> 으로 로그인해요. PIN은 숫자 4자리입니다.<br>
        닉네임은 학생이 들어와서 ✏️ 버튼으로 직접 정해요. 이름 칸은 선생님만 보는 메모(비워도 돼요)이고, 닉네임이 없을 때 대신 보여요.
      </div>
      <table class="stu-table">
        <thead><tr><th style="width:76px">번호</th><th>이름 (선택)</th><th style="width:120px">닉네임</th><th style="width:74px">PIN</th><th style="width:64px"></th></tr></thead>
        <tbody id="stu-rows"></tbody>
      </table>
      <div class="m-actions" style="align-items:center;flex-wrap:wrap">
        <div class="add-n">
          <button class="add-n-btn" onclick="IB.stepAddCount(-1)">−</button>
          <input type="number" id="stu-addn" min="1" max="50" value="5" onchange="IB.clampAddCount()">
          <button class="add-n-btn" onclick="IB.stepAddCount(1)">+</button>
        </div>
        <button class="btn2" onclick="IB.addStudentRows()">명 추가 👥</button>
        <button class="btn-primary grow" onclick="IB.saveStudents()">저장</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 내 닉네임 (학생) ═══════════ -->
<div class="overlay" id="md-nick" hidden>
  <div class="modal" style="max-width:380px">
    <div class="m-head">✏️ 내 닉네임 <button class="x" onclick="IB.hide('md-nick')">✕</button></div>
    <div class="m-body">
      <div style="font-size:13px;color:#889;margin-bottom:8px" id="nick-hint">친구들에게 보일 이름을 정해요. 예전에 쓴 글에도 새 닉네임이 보여요.</div>
      <input type="text" id="nick-input" maxlength="12" placeholder="닉네임 (12자까지)" onkeydown="if(event.key==='Enter')IB.saveNick()">
      <div class="login-err" id="nick-err"></div>
      <div class="m-actions">
        <button class="btn-primary grow" onclick="IB.saveNick()">저장</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 학생 포트폴리오 (교사) ═══════════ -->
<div class="overlay" id="md-portfolio" hidden>
  <div class="modal" style="width:720px">
    <div class="m-head"><span id="pf-title">📁 포트폴리오</span>
      <button class="x" onclick="IB.hide('md-portfolio')">✕</button></div>
    <div class="m-body">
      <div id="pf-content"></div>
      <div class="m-actions">
        <button class="btn2" onclick="IB.hide('md-portfolio')">닫기</button>
        <button class="btn-primary grow" onclick="IB.printPortfolio()">📄 PDF로 저장 / 인쇄</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 선생님 계정 관리 (교사) ═══════════ -->
<div class="overlay" id="md-teachers" hidden>
  <div class="modal">
    <div class="m-head">🧑‍🏫 선생님 계정 관리 <button class="x" onclick="IB.hide('md-teachers')">✕</button></div>
    <div class="m-body">
      <div style="font-size:13px;color:#889;margin-bottom:8px">
        <b>우리 반을 같이 보는</b> 선생님 계정만 여기서 관리해요(같은 반의 학생·게시판을 공유).<br>
        완전히 다른 반을 새로 만들 선생님은 로그인 화면의 "계정 만들기"를 이용해 주세요.
      </div>
      <table class="stu-table">
        <thead><tr><th>이름</th><th>아이디</th><th style="width:90px">비밀번호</th><th style="width:36px"></th></tr></thead>
        <tbody id="tch-rows"></tbody>
      </table>
      <div class="m-actions">
        <button class="btn2" onclick="IB.addTeacherRow()">+ 선생님 추가</button>
        <button class="btn-primary grow" onclick="IB.saveTeachers()">저장</button>
      </div>
      <!-- 관리자 계정에서만 보임: 서비스 전체 선생님 계정(보기 전용, 비밀번호 없음) -->
      <div id="admin-teachers" hidden>
        <div class="admin-head">🛡️ 전체 선생님 계정 <span id="admin-sum"></span></div>
        <div class="admin-note">관리자 계정에서만 보이는 목록이에요. 비밀번호는 보이지 않아요.<br>
          안 쓰는 계정은 🗑로 지울 수 있어요. 반에 혼자인 선생님을 지우면 그 반의 학생·게시판·글도 함께 지워져요.</div>
        <div class="admin-wrap">
          <table class="admin-table">
            <thead><tr><th>반</th><th>이름</th><th>아이디</th><th>학생</th><th>게시판</th><th>글</th><th>만든 날</th><th>마지막 활동</th><th></th></tr></thead>
            <tbody id="admin-rows"></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 설정 (교사) ═══════════ -->
<div class="overlay" id="md-settings" hidden>
  <div class="modal">
    <div class="m-head">⚙️ 설정 <button class="x" onclick="IB.hide('md-settings')">✕</button></div>
    <div class="m-body">
      <label>우리 반 이름 (화면 맨 위에 표시)</label>
      <input type="text" id="set-classname">
      <label>학급 코드 = 학년-반 (학생 로그인용, 예: 6-4)</label>
      <input type="text" id="set-classcode">
      <label>학급 대표 이미지 (학생 포트폴리오 보고서 표지 가운데에 크게 들어가요)</label>
      <div class="cover-box">
        <div class="cover-prev" id="set-cover-prev"><span>아직 없어요</span></div>
        <div class="cover-btns">
          <button class="btn2" onclick="document.getElementById('set-cover-file').click()">🖼️ 이미지 고르기</button>
          <button class="btn2" id="set-cover-del" onclick="IB.removeCover()" hidden>지우기</button>
          <input type="file" id="set-cover-file" accept="image/*" hidden onchange="IB.uploadCover(this)">
        </div>
      </div>
      <label>내 비밀번호 바꾸기 (바꾸지 않으려면 비워 두세요)</label>
      <input type="password" id="set-newpw" placeholder="4자 이상 — 지금 로그인한 선생님 계정">
      <div class="invite-box">
        <div class="hint">다른 선생님이 우리 반에 함께 들어오려면 이 코드로 초대하세요</div>
        <div class="code" id="set-invite">------</div>
        <div class="hint">계정 만들기 화면 → "참여 코드로 합류"에 입력</div>
      </div>
      <div class="m-actions">
        <button class="btn-primary grow" onclick="IB.saveSettings()">저장</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 선생님 계정 만들기 (로그인 전) ═══════════ -->
<div class="overlay" id="md-register" hidden>
  <div class="modal">
    <div class="m-head">🧑‍🏫 선생님 계정 만들기 <button class="x" onclick="IB.hide('md-register')">✕</button></div>
    <div class="m-body">
      <div class="reg-tabs">
        <button id="reg-tab-new" class="on" onclick="IB.regSetMode('new')">🌱 새 반 만들기</button>
        <button id="reg-tab-join" onclick="IB.regSetMode('join')">🤝 참여 코드로 합류</button>
      </div>
      <label>이름</label>
      <input type="text" id="reg-name" placeholder="예: 김다솜">
      <label>아이디</label>
      <input type="text" id="reg-id" placeholder="로그인에 쓸 아이디" autocomplete="off">
      <label>비밀번호</label>
      <input type="password" id="reg-pw" placeholder="4자 이상">
      <div id="reg-new-fields">
        <label>우리 반 이름</label>
        <input type="text" id="reg-classname" placeholder="예: 6학년 1반 아이디어 보드">
        <label>학급 코드 = 학년-반 (학생 로그인용, 다른 반과 겹치면 안 돼요)</label>
        <input type="text" id="reg-classcode" placeholder="예: 6-4">
      </div>
      <div id="reg-join-fields" hidden>
        <label>참여 코드 (초대한 선생님에게 받은 코드)</label>
        <input type="text" id="reg-invitecode" placeholder="예: AB12CD34" style="text-transform:uppercase">
      </div>
      <div class="login-err" id="reg-err"></div>
      <div class="m-actions">
        <button class="btn-primary grow" id="reg-submit" onclick="IB.submitRegister()">계정 만들고 시작하기</button>
      </div>
    </div>
  </div>
</div>

<!-- ═══════════ 사진 크게 보기 ═══════════ -->
<div class="overlay" id="lightbox" hidden onclick="if(event.target===this)IB.hide('lightbox')">
  <div class="lb-stage" onclick="if(event.target===this)IB.hide('lightbox')">
    <img id="lightbox-img" alt="">
  </div>
  <div class="lb-bar">
    <button title="왼쪽으로 돌리기" onclick="IB.turn(-1)">↺ 왼쪽</button>
    <button title="오른쪽으로 돌리기" onclick="IB.turn(1)">↻ 오른쪽</button>
    <button class="lb-save" title="보이는 그대로 내 컴퓨터에 저장" onclick="IB.saveImage()">💾 저장</button>
    <button title="닫기" onclick="IB.hide('lightbox')">✕ 닫기</button>
  </div>
</div>

<!-- 인쇄(PDF 저장) 전용 영역 — 평소엔 숨김 -->
<div id="print-area"></div>

<div id="toast"></div>

<script>
"use strict";
window.IB = (() => {
  // ── 상태 ──
  const LS_KEY = "ideaboard_auth";
  let AUTH = null;          // {role:"student", classCode, number, pin} | {role:"teacher", id, pw}
  let ME = null;            // {type, id, name}
  let HOME = null;          // /api/home 응답
  let BOARD = null;         // 현재 게시판 {board, posts}
  let ADMIN_LIST = null;    // 관리자 화면의 전체 선생님 목록
  let loginRole = "student";
  let attachments = [];     // 글쓰기 첨부 (새 파일 {name,mime,data,isImage} | 기존 파일 {existing:true,id,name,isImage})
  let editingPostId = null; // 글 수정 중이면 그 글 id, 새 글이면 null
  let popupIds = [];        // 팝업에 떠 있는 쪽지 id
  let pollTimer = null;      // 실시간 확인 타이머 (setTimeout 을 계속 이어 감)
  let msgTabName = "recv";
  let msgCache = [];

  const $ = id => document.getElementById(id);
  const BOARD_COLORS = ["#ffe3ea", "#fff3c4", "#d7f5e2", "#dbeafe", "#f3e8ff", "#ffe8d6", "#d4f6f2"];
  const AVATAR_COLORS = ["#ff8fa3", "#ffb347", "#59c98f", "#5aa2ff", "#a980ff", "#ff8b66", "#38c1b8", "#e6739f"];

  // ── 도우미 ──
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g,
      c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function linkify(s) {
    return esc(s).replace(/(https?:\\/\\/[^\\s<]+)/g,
      u => '<a href="' + u + '" target="_blank" rel="noopener">' + u + "</a>");
  }
  function fmtTime(s) {
    if (!s) return "";
    // "2026-07-13 14:22:33" → "7/13 14:22"
    const mo = Number(s.slice(5, 7)), da = Number(s.slice(8, 10));
    return mo + "/" + da + " " + s.slice(11, 16);
  }
  function nowStr() {
    const d = new Date(), pad = n => String(n).padStart(2, "0");
    return (d.getMonth() + 1) + "/" + d.getDate() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove("show"), 2600);
  }
  function show(id) { $(id).hidden = false; }
  function hide(id) { $(id).hidden = true; }
  function avatarHtml(author) {
    const ch = author.type === "teacher" ? "🧑‍🏫" : esc(String(author.name || "?").charAt(0));
    const color = author.type === "teacher" ? "var(--accent)"
      : AVATAR_COLORS[Number(author.id) % AVATAR_COLORS.length];
    return '<span class="avatar" style="background:' + color + '">' + ch + "</span>";
  }
  // 글쓴이 이름 (선생님이면 이름 옆에 '선생님' 표시)
  function authorLabel(author) {
    // 학생 글은 닉네임만 보여 줌(번호 표시 없음). 선생님 화면에서 명단에서 빠진 학생만 따로 표시
    const forT = ME && ME.type === "teacher" && author.type === "student";
    const no = forT && author.removed ? ' <span class="tag-no">명단에서 빠짐</span>' : "";
    return esc(author.name) + (author.type === "teacher" ? ' <span class="tag-teacher">선생님</span>' : no);
  }
  function isMine(author) {
    return ME && author.type === ME.type && Number(author.id) === Number(ME.id);
  }

  async function api(path, body) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ auth: AUTH }, body || {})),
    });
    let data = null;
    try { data = await res.json(); } catch (e) { throw new Error("서버 응답 오류"); }
    if (!data.ok) {
      if (res.status === 401 && path !== "/api/login") { doLogout(); }
      throw new Error(data.error || "오류가 발생했어요");
    }
    return data;
  }
  function guard(fn) { return fn.catch(e => toast(e.message)); }

  // ── 로그인 ──
  function setRole(r) {
    loginRole = r;
    $("tab-student").classList.toggle("on", r === "student");
    $("tab-teacher").classList.toggle("on", r === "teacher");
    $("login-student").hidden = r !== "student";
    $("login-teacher").hidden = r !== "teacher";
    $("btn-register").hidden = r !== "teacher";
    $("login-err").textContent = "";
  }
  async function login() {
    $("login-err").textContent = "";
    let auth;
    if (loginRole === "teacher") {
      auth = { role: "teacher", id: $("in-tid").value.trim(), pw: $("in-tpw").value };
    } else {
      auth = {
        role: "student",
        classCode: $("in-class").value.trim(),
        number: Number($("in-number").value),
        pin: $("in-pin").value.trim(),
      };
    }
    try {
      const body = Object.assign({}, auth);
      delete body.auth;
      const r = await api("/api/login", body);
      AUTH = auth;
      localStorage.setItem(LS_KEY, JSON.stringify(auth));
      if (loginRole === "student") localStorage.setItem("ideaboard_class", auth.classCode);
      await enterApp();
    } catch (e) {
      $("login-err").textContent = e.message;
    }
  }
  async function enterApp() {
    hide("scr-login");
    show("scr-app");
    await loadHome();
    startPoll();
    // 닉네임을 아직 안 정한 학생은 처음 들어올 때 한 번 물어봄
    if (ME.type === "student" && !ME.nick) openNick(true);
  }

  // ── 학생: 내 닉네임 ──
  function openNick(first) {
    $("nick-input").value = (HOME && HOME.me.nick) || "";
    $("nick-err").textContent = "";
    $("nick-hint").textContent = first === true
      ? "처음 오셨네요! 친구들에게 보일 닉네임을 정해 주세요. (나중에 ✏️ 버튼으로 바꿀 수 있어요)"
      : "친구들에게 보일 이름을 정해요. 예전에 쓴 글에도 새 닉네임이 보여요.";
    show("md-nick");
    setTimeout(() => $("nick-input").focus(), 50);
  }
  function saveNick() {
    const nick = $("nick-input").value.trim();
    if (!nick) { $("nick-err").textContent = "닉네임을 써 주세요."; return; }
    guard((async () => {
      try {
        await api("/api/student/nick", { nick });
      } catch (e) { $("nick-err").textContent = e.message; return; }
      hide("md-nick");
      // 보고 있던 화면 그대로 다시 받아서 새 닉네임을 반영
      const onBoard = !$("view-board").hidden && BOARD;
      await loadHome();
      if (onBoard) await openBoard(BOARD.board.id);
      toast("닉네임을 '" + nick + "'(으)로 정했어요");
    })());
  }

  // ── 선생님 계정 만들기 (새 반 / 참여 코드로 합류) ──
  let regMode = "new";
  function openRegister() {
    regMode = "new";
    regSetMode("new");
    $("reg-name").value = ""; $("reg-id").value = ""; $("reg-pw").value = "";
    $("reg-classname").value = ""; $("reg-classcode").value = ""; $("reg-invitecode").value = "";
    $("reg-err").textContent = "";
    show("md-register");
  }
  function regSetMode(m) {
    regMode = m;
    $("reg-tab-new").classList.toggle("on", m === "new");
    $("reg-tab-join").classList.toggle("on", m === "join");
    $("reg-new-fields").hidden = m !== "new";
    $("reg-join-fields").hidden = m !== "join";
  }
  function submitRegister() {
    $("reg-err").textContent = "";
    const body = {
      name: $("reg-name").value.trim(),
      loginId: $("reg-id").value.trim(),
      pw: $("reg-pw").value,
      mode: regMode,
    };
    if (regMode === "new") {
      body.className = $("reg-classname").value.trim();
      body.classCode = $("reg-classcode").value.trim();
    } else {
      body.inviteCode = $("reg-invitecode").value.trim();
    }
    const btn = $("reg-submit");
    btn.disabled = true; btn.textContent = "만드는 중...";
    guard((async () => {
      try {
        const r = await api("/api/teacher/register", body);
        AUTH = { role: "teacher", id: body.loginId, pw: body.pw };
        localStorage.setItem(LS_KEY, JSON.stringify(AUTH));
        hide("md-register");
        await enterApp();
        if (regMode === "new")
          toast("반이 만들어졌어요! 참여 코드(설정에서 확인): " + r.inviteCode);
        else
          toast(r.classCode + "반에 합류했어요! 🎉");
      } catch (e) {
        $("reg-err").textContent = e.message;
      } finally {
        btn.disabled = false; btn.textContent = "계정 만들고 시작하기";
      }
    })());
  }

  function doLogout() {
    AUTH = null; ME = null; HOME = null; BOARD = null;
    localStorage.removeItem(LS_KEY);
    stopPoll();
    show("scr-login");
    hide("scr-app");
  }
  function logout() { doLogout(); }

  // ── 홈 (게시판 목록) ──
  async function loadHome() {
    const r = await api("/api/home");
    HOME = r;
    ME = r.me;
    $("hd-title").textContent = r.className;
    document.title = r.className;
    $("hd-who").textContent = (ME.type === "teacher" ? "🧑‍🏫 " : "🧑‍🎓 ") + ME.name;
    $("hd-nick").hidden = ME.type !== "student";
    $("hd-students").hidden = ME.type !== "teacher";
    $("hd-teachers").hidden = ME.type !== "teacher";
    $("hd-settings").hidden = ME.type !== "teacher";
    setBadge(r.unread);
    renderBoards();
    show("view-home");
    hide("view-board");
  }
  function renderBoards() {
    const g = $("board-grid");
    const isT = ME.type === "teacher";
    $("home-count").textContent = HOME.boards.length + "개 게시판";
    $("home-role").textContent = isT ? "선생님 관리 공간" : ME.name + "의 아이디어 공간";
    let html = "";
    HOME.boards.forEach((b, i) => {
      const color = BOARD_COLORS[i % BOARD_COLORS.length];
      html += '<div class="board-card' + (b.pinned ? " pinned" : "") + '" data-id="' + b.id +
        '" style="--board-tint:' + color + '" onclick="IB.openBoard(' + b.id + ')">' +
        (b.pinned ? '<span class="b-pinmark" title="맨 앞에 고정된 게시판">📌</span>' : "") +
        (isT ? '<span class="b-drag" title="끌어서 순서 바꾸기">⠿</span>' +
          '<span class="b-tools">' +
          '<button title="' + (b.pinned ? "고정 풀기" : "맨 앞에 고정하기") + '" class="' + (b.pinned ? "on" : "") +
            '" onclick="event.stopPropagation();IB.togglePinBoard(' + b.id + ')">📌</button>' +
          '<button title="이름 고치기" onclick="event.stopPropagation();IB.editBoard(' + b.id + ')">✏️</button>' +
          '<button title="게시판 지우기" onclick="event.stopPropagation();IB.deleteBoard(' + b.id + ')">🗑</button></span>' : "") +
        '<span class="b-index">BOARD ' + String(i + 1).padStart(2, "0") + "</span>" +
        '<span class="b-title">' + esc(b.title) + "</span>" +
        '<span class="b-desc">' + esc(b.desc || "") + "</span>" +
        '<span class="b-count">💡 아이디어 ' + b.postCount + "개</span></div>";
    });
    if (isT)
      html += '<div class="board-card board-new" onclick="IB.newBoard()">＋ 새 게시판 만들기</div>';
    g.innerHTML = html;
    $("home-empty").hidden = !(HOME.boards.length === 0 && !isT);
  }
  function goHome() { guard(loadHome()); }

  // ── 게시판 고정하기 / 순서 바꾸기 (선생님만) ──
  function togglePinBoard(id) {
    const b = HOME.boards.find(x => x.id === id);
    if (!b) return;
    const willPin = !b.pinned;
    guard((async () => {
      await api("/api/teacher/board/pin", { boardId: id, pinned: willPin });
      await loadHome();
      toast(willPin ? "📌 맨 앞에 고정했어요" : "고정을 풀었어요");
    })());
  }
  // 카드의 손잡이(⠿)를 끌어서 자리를 바꾼다. 마우스·터치 모두 같은 방식(포인터 이벤트).
  let dragCard = null;      // 지금 끌고 있는 카드
  let savingOrder = false;  // 순서 저장 중 (그 사이 자동 새로고침이 끼어들지 않게)
  let swallowClick = false; // 끌고 난 직후의 클릭이 게시판을 여는 것 막기
  function bindBoardDrag() {
    $("board-grid").addEventListener("pointerdown", onDragStart);
    // 끌어 놓은 직후에 따라오는 클릭은 삼킨다 (게시판이 열리지 않게)
    document.addEventListener("click", e => {
      if (!swallowClick) return;
      swallowClick = false;
      e.stopPropagation(); e.preventDefault();
    }, true);
  }
  function onDragStart(e) {
    if (!ME || ME.type !== "teacher" || dragCard) return;
    const handle = e.target.closest && e.target.closest(".b-drag");
    if (!handle) return;
    const card = handle.closest(".board-card");
    if (!card) return;
    e.preventDefault();
    dragCard = card;
    swallowClick = true;
    card.classList.add("dragging");
    document.body.classList.add("dragging-board");
    document.addEventListener("pointermove", onDragMove);
    document.addEventListener("pointerup", onDragEnd);
    document.addEventListener("pointercancel", onDragEnd);
  }
  function onDragMove(e) {
    if (!dragCard) return;
    e.preventDefault();
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const over = el && el.closest ? el.closest(".board-card") : null;
    if (!over || over === dragCard || over.classList.contains("board-new")) return;
    // 고정한 게시판끼리 / 아닌 것끼리만 자리를 바꾼다 (고정한 것은 항상 맨 앞)
    if (over.classList.contains("pinned") !== dragCard.classList.contains("pinned")) return;
    const r = over.getBoundingClientRect();
    const after = (e.clientX - r.left) > r.width / 2;
    over.parentNode.insertBefore(dragCard, after ? over.nextSibling : over);
  }
  function onDragEnd() {
    if (!dragCard) return;
    dragCard.classList.remove("dragging");
    document.body.classList.remove("dragging-board");
    dragCard = null;
    document.removeEventListener("pointermove", onDragMove);
    document.removeEventListener("pointerup", onDragEnd);
    document.removeEventListener("pointercancel", onDragEnd);
    setTimeout(() => { swallowClick = false; }, 300);
    saveBoardOrder();
  }
  function saveBoardOrder() {
    const ids = [...$("board-grid").querySelectorAll(".board-card[data-id]")].map(el => Number(el.dataset.id));
    const before = HOME.boards.map(b => b.id);
    if (ids.length === before.length && ids.every((id, i) => id === before[i])) return;  // 그대로면 저장 안 함
    // 화면에 보이는 차례대로 목록도 맞춰 둔다 (자동 새로고침이 되돌리지 않게)
    HOME.boards = ids.map(id => HOME.boards.find(b => b.id === id)).filter(Boolean);
    // 카드 색깔만 자리 순서에 맞춰 고쳐 준다 (다시 그리면 방금 끌던 카드가 사라져 클릭이 엉킴)
    [...$("board-grid").querySelectorAll(".board-card[data-id]")].forEach((el, i) =>
      el.style.setProperty("--board-tint", BOARD_COLORS[i % BOARD_COLORS.length]));
    savingOrder = true;
    guard((async () => {
      try {
        await api("/api/teacher/board/reorder", { orderedIds: ids });
        toast("순서를 바꿨어요 👍");
      } finally {
        savingOrder = false;
      }
    })());
  }

  // ── 게시판 ──
  async function openBoard(id) {
    const r = await api("/api/board", { boardId: id });
    BOARD = r;
    ME = r.me;
    $("bd-title").textContent = r.board.title;
    $("bd-desc").textContent = r.board.desc || "";
    renderPosts();
    hide("view-home");
    show("view-board");
    window.scrollTo(0, 0);
  }
  function renderPosts() {
    const isT = ME.type === "teacher";
    const allowLikes = BOARD.board.allowLikes !== false;
    const allowComments = BOARD.board.allowComments !== false;
    const wrap = $("post-list");
    let html = "";
    for (const p of BOARD.posts) {
      const isTeacherPost = p.author.type === "teacher";
      html += '<div class="post' + (p.isNotice ? " notice" : "") + (p.locked ? " locked" : "") + '" id="post-' + p.id + '">';
      html += '<div class="p-head">' + avatarHtml(p.author) +
        '<div class="p-who"><div class="p-name">' + authorLabel(p.author) +
        (p.isNotice ? ' <span class="chip-notice">📌 공지</span>' : "") +
        (p.locked ? ' <span class="chip-locked">🔒 선생님만 보기</span>' : "") +
        '</div><div class="p-time">' + fmtTime(p.createdAt) +
        (p.editedAt ? ' <span class="edited">(수정됨)</span>' : "") + "</div></div>" +
        '<div class="p-tools">' +
        (isT ? '<button title="공지 고정" onclick="IB.toggleNotice(' + p.id + ',' + (p.isNotice ? "false" : "true") + ')">📌</button>' : "") +
        (isT ? '<button title="' + (p.locked ? "잠금 풀기 (학생에게 다시 보이기)" : "잠그기 (선생님만 보기)") +
          '" onclick="IB.toggleLock(' + p.id + ',' + (p.locked ? "false" : "true") + ')">' + (p.locked ? "🔓" : "🔒") + "</button>" : "") +
        (p.canEdit ? '<button title="고치기" onclick="IB.editPost(' + p.id + ')">✏️</button>' : "") +
        (p.canEdit ? '<button title="지우기" onclick="IB.deletePost(' + p.id + ')">🗑</button>' : "") +
        "</div></div>";
      if (p.text) html += '<div class="p-text">' + linkify(p.text) + "</div>";
      for (const f of p.files) {
        if (f.isImage)
          html += '<img class="p-img" loading="lazy" src="/api/file/' + f.id + '" alt="' + esc(f.name) + '" onclick="IB.zoom(\\'' + f.id + "',this)\\">";
        else
          html += '<a class="p-file" href="/api/file/' + f.id + '">📎 ' + esc(f.name) + "</a>";
      }
      // 발(좋아요/댓글) — 게시판 설정에 따라 표시
      if (allowLikes || allowComments) {
        html += '<div class="p-foot">';
        if (allowLikes) {
          if (isT) {
            // 교사: 좋아요 수를 직접 늘리거나 줄임
            html += '<span class="like-adjust"><button title="좋아요 줄이기" onclick="IB.adjustLike(' + p.id + ',-1)">➖</button>' +
              '<span class="like-badge">❤️ <span id="likec-' + p.id + '">' + p.likeCount + '</span></span>' +
              '<button title="좋아요 늘리기" onclick="IB.adjustLike(' + p.id + ',1)">➕</button></span>';
          } else if (isTeacherPost) {
            // 학생이 보는 교사 글: 좋아요는 누를 수 없고 개수만 표시
            html += '<span class="like-readonly">❤️ <span id="likec-' + p.id + '">' + p.likeCount + '</span></span>';
          } else {
            html += '<button class="' + (p.liked ? "liked" : "") + '" onclick="IB.toggleLike(' + p.id + ')">' +
              (p.liked ? "❤️" : "🤍") + ' <span id="likec-' + p.id + '">' + p.likeCount + "</span></button>";
          }
        }
        if (allowComments)
          html += '<button onclick="IB.toggleComments(' + p.id + ')">💬 ' + p.comments.length + "</button>";
        html += "</div>";
      }
      // 댓글
      if (allowComments) {
        html += '<div class="comments" id="cmts-' + p.id + '" hidden>';
        for (const c of p.comments) {
          html += '<div class="cmt"><div class="c-body"><span class="c-name">' + authorLabel(c.author) + "</span>" +
            esc(c.text) + '<span class="c-time">' + fmtTime(c.createdAt) + "</span>" +
            ((isT || isMine(c.author)) ? ' <button class="c-del" onclick="IB.deleteComment(' + c.id + ')">✕</button>' : "") +
            "</div></div>";
        }
        html += '<div class="cmt-input"><input id="ci-' + p.id + '" maxlength="500" placeholder="댓글 쓰기..." ' +
          'onkeydown="if(event.key===\\'Enter\\')IB.addComment(' + p.id + ')">' +
          '<button onclick="IB.addComment(' + p.id + ')">등록</button></div></div>';
      }
      html += "</div>";
    }
    wrap.innerHTML = html;
    $("bd-empty").hidden = BOARD.posts.length > 0;
  }
  function adjustLike(pid, delta) {
    guard((async () => {
      const r = await api("/api/like/adjust", { postId: pid, delta });
      const el = $("likec-" + pid);
      if (el) el.textContent = r.likeCount;
      const bp = BOARD && BOARD.posts.find(x => x.id === pid);
      if (bp) bp.likeCount = r.likeCount;
    })());
  }
  async function refreshBoard() {
    if (BOARD) await openBoard(BOARD.board.id);
  }

  function toggleComments(pid) {
    const el = $("cmts-" + pid);
    el.hidden = !el.hidden;
    if (!el.hidden) { const i = $("ci-" + pid); if (i) i.focus(); }
  }
  function toggleLike(pid) {
    guard((async () => {
      await api("/api/like/toggle", { postId: pid });
      await refreshBoard();
    })());
  }
  function addComment(pid) {
    const inp = $("ci-" + pid);
    const text = inp.value.trim();
    if (!text) return;
    guard((async () => {
      await api("/api/comment/create", { postId: pid, text });
      await refreshBoard();
      const el = $("cmts-" + pid);
      if (el) el.hidden = false;
    })());
  }
  function deleteComment(cid) {
    if (!confirm("이 댓글을 지울까요?")) return;
    guard((async () => {
      await api("/api/comment/delete", { commentId: cid });
      await refreshBoard();
    })());
  }
  function deletePost(pid) {
    if (!confirm("이 글을 지울까요? 붙어 있는 사진·파일도 함께 지워져요.")) return;
    guard((async () => {
      await api("/api/post/delete", { postId: pid });
      await refreshBoard();
      toast("글을 지웠어요");
    })());
  }
  function toggleNotice(pid, on) {
    guard((async () => {
      await api("/api/post/notice", { postId: pid, isNotice: on });
      await refreshBoard();
    })());
  }
  // 글 잠그기: 잠근 글은 학생 화면에서 사라지고(글쓴이 본인 포함) 선생님만 볼 수 있음
  function toggleLock(pid, on) {
    if (on && !confirm("이 글을 잠글까요?\\n학생들(글쓴이 포함)에게는 안 보이고 선생님만 볼 수 있어요.")) return;
    guard((async () => {
      await api("/api/post/lock", { postId: pid, locked: on });
      await refreshBoard();
      toast(on ? "🔒 잠갔어요 — 선생님만 볼 수 있어요" : "🔓 잠금을 풀었어요");
    })());
  }
  // ── 사진 크게 보기(돌리기 · 저장) ──
  let lbFileId = null, lbName = "", lbRot = 0;
  function zoom(fileId, el) {
    lbFileId = fileId;
    lbName = (el && el.alt) || "사진";
    lbRot = 0;
    $("lightbox-img").src = "/api/file/" + fileId;
    applyRot();
    show("lightbox");
  }
  function applyRot() {
    const img = $("lightbox-img");
    img.style.transform = "rotate(" + lbRot + "deg)";
    img.classList.toggle("turn", lbRot % 180 !== 0);
  }
  function turn(dir) {
    lbRot = (lbRot + dir * 90 + 360) % 360;
    applyRot();
  }
  // 돌린 각도 그대로 캔버스에 다시 그려서 새 이미지 만들기
  function rotateBlob(blob, deg) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => {
        const swap = deg % 180 !== 0;
        const w = im.naturalWidth, h = im.naturalHeight;
        const cv = document.createElement("canvas");
        cv.width = swap ? h : w;
        cv.height = swap ? w : h;
        const ctx = cv.getContext("2d");
        const jpeg = blob.type === "image/jpeg";
        if (jpeg) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); }
        ctx.translate(cv.width / 2, cv.height / 2);
        ctx.rotate(deg * Math.PI / 180);
        ctx.drawImage(im, -w / 2, -h / 2);
        URL.revokeObjectURL(url);
        cv.toBlob(b => b ? resolve(b) : reject(new Error("사진을 저장하지 못했어요")), jpeg ? "image/jpeg" : "image/png", 0.92);
      };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("사진을 불러오지 못했어요")); };
      im.src = url;
    });
  }
  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function saveImage() {
    guard((async () => {
      if (!lbFileId) return;
      const res = await fetch("/api/file/" + lbFileId);
      if (!res.ok) throw new Error("사진을 가져오지 못했어요");
      let blob = await res.blob();
      let name = lbName || "사진";
      if (lbRot % 360 !== 0) {
        blob = await rotateBlob(blob, lbRot);
        const ext = blob.type === "image/jpeg" ? ".jpg" : ".png";
        name = name.replace(/\\.[^.]+$/, "") + "_돌린그림" + ext;
      } else if (!/\\.[a-z0-9]+$/i.test(name)) {
        name += blob.type === "image/jpeg" ? ".jpg" : ".png";
      }
      saveBlob(blob, name);
      toast("사진을 저장했어요 💾");
    })());
  }

  // ── 글쓰기 / 글 수정 ──
  function openComposer() {
    editingPostId = null;
    attachments = [];
    $("cmp-head").textContent = "✏️ 아이디어 올리기";
    $("cmp-submit").textContent = "올리기";
    $("cmp-text").value = "";
    $("cmp-notice").checked = false;
    $("cmp-notice-row").hidden = ME.type !== "teacher";
    renderAttach();
    show("md-compose");
    $("cmp-text").focus();
  }
  function editPost(pid) {
    const p = BOARD.posts.find(x => x.id === pid);
    if (!p) return;
    editingPostId = pid;
    // 기존 첨부는 서버에 있는 파일이므로 existing 표시로 담아 둠
    attachments = p.files.map(f => ({ existing: true, id: f.id, name: f.name, isImage: f.isImage }));
    $("cmp-head").textContent = "✏️ 아이디어 고치기";
    $("cmp-submit").textContent = "수정 저장";
    $("cmp-text").value = p.text || "";
    $("cmp-notice-row").hidden = true; // 공지 고정은 📌 버튼으로 따로
    renderAttach();
    show("md-compose");
    $("cmp-text").focus();
  }
  function closeComposer() { hide("md-compose"); }
  function renderAttach() {
    const w = $("cmp-attach");
    let html = "";
    attachments.forEach((a, i) => {
      const src = a.existing ? "/api/file/" + a.id : a.data;
      html += '<div class="att">' +
        (a.isImage ? '<img src="' + src + '" alt="">'
          : '<span class="att-file">📎 ' + esc(a.name) + "</span>") +
        '<button class="rm" onclick="IB.removeAttach(' + i + ')">✕</button></div>';
    });
    w.innerHTML = html;
  }
  function removeAttach(i) { attachments.splice(i, 1); renderAttach(); }

  // 사진: 기기에서 자동 압축 (최대 1280px, JPEG)
  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const MAX = 1280;
        let w = img.width, h = img.height;
        if (Math.max(w, h) > MAX) {
          const k = MAX / Math.max(w, h);
          w = Math.round(w * k); h = Math.round(h * k);
        }
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        const cx = cv.getContext("2d");
        cx.fillStyle = "#fff";
        cx.fillRect(0, 0, w, h);
        cx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("사진을 읽을 수 없어요")); };
      img.src = url;
    });
  }
  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error("파일을 읽을 수 없어요"));
      r.readAsDataURL(file);
    });
  }
  async function onPhotoPick(ev) {
    for (const f of ev.target.files) {
      if (attachments.length >= 4) { toast("첨부는 4개까지예요"); break; }
      try {
        const data = await compressImage(f);
        attachments.push({ name: f.name || "사진.jpg", mime: "image/jpeg", data, isImage: true });
      } catch (e) { toast(e.message); }
    }
    ev.target.value = "";
    renderAttach();
  }
  async function onFilePick(ev) {
    for (const f of ev.target.files) {
      if (attachments.length >= 4) { toast("첨부는 4개까지예요"); break; }
      if (f.size > 1024 * 1024) { toast('"' + f.name + '" 는 1MB가 넘어서 올릴 수 없어요'); continue; }
      try {
        if (f.type.startsWith("image/")) {
          const data = await compressImage(f);
          attachments.push({ name: f.name, mime: "image/jpeg", data, isImage: true });
        } else {
          const data = await readFileAsDataURL(f);
          attachments.push({ name: f.name, mime: f.type || "application/octet-stream", data, isImage: false });
        }
      } catch (e) { toast(e.message); }
    }
    ev.target.value = "";
    renderAttach();
  }
  function submitPost() {
    const text = $("cmp-text").value.trim();
    if (!text && attachments.length === 0) { toast("내용을 쓰거나 사진·그림·파일을 붙여 주세요"); return; }
    const btn = $("cmp-submit");
    const editing = editingPostId;
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = editing ? "저장 중..." : "올리는 중...";
    const newFiles = attachments.filter(a => !a.existing).map(a => ({ name: a.name, data: a.data }));
    guard((async () => {
      try {
        if (editing) {
          await api("/api/post/update", {
            postId: editing,
            text,
            keepFileIds: attachments.filter(a => a.existing).map(a => a.id),
            files: newFiles,
          });
          closeComposer();
          await refreshBoard();
          toast("아이디어를 고쳤어요! ✏️");
        } else {
          await api("/api/post/create", {
            boardId: BOARD.board.id,
            text,
            files: newFiles,
            isNotice: $("cmp-notice").checked,
          });
          closeComposer();
          await refreshBoard();
          toast("아이디어를 올렸어요! 🎉");
        }
      } finally {
        btn.disabled = false; btn.textContent = label;
      }
    })());
  }

  // ── 그리기 캔버스 ──
  const DRAW_COLORS = ["#2d3436", "#e74c3c", "#ff9f1a", "#f9ca24", "#2ecc71", "#3498db", "#9b59b6", "#e84393", "#8d6e63"];
  let drawCtx = null, strokes = [], curStroke = null, drawColor = DRAW_COLORS[0], drawWidth = 9, eraserOn = false;
  function initDraw() {
    const cv = $("draw-canvas");
    drawCtx = cv.getContext("2d");
    const colorWrap = $("draw-colors");
    colorWrap.innerHTML = DRAW_COLORS.map((c, i) =>
      '<button class="dot' + (i === 0 ? " on" : "") + '" style="background:' + c + '" data-c="' + c + '" onclick="IB.drawColor(this)"></button>').join("");
    const pos = ev => {
      const r = cv.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * cv.width / r.width, y: (ev.clientY - r.top) * cv.height / r.height };
    };
    cv.addEventListener("pointerdown", ev => {
      ev.preventDefault();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      curStroke = { color: eraserOn ? "#ffffff" : drawColor, width: eraserOn ? drawWidth * 3 : drawWidth, pts: [pos(ev)] };
    });
    cv.addEventListener("pointermove", ev => {
      if (!curStroke) return;
      curStroke.pts.push(pos(ev));
      redraw();
      paintStroke(curStroke);
    });
    const up = () => {
      if (!curStroke) return;
      strokes.push(curStroke);
      curStroke = null;
      redraw();
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
  }
  function paintStroke(s) {
    drawCtx.strokeStyle = s.color;
    drawCtx.lineWidth = s.width;
    drawCtx.lineCap = "round";
    drawCtx.lineJoin = "round";
    drawCtx.beginPath();
    s.pts.forEach((p, i) => i === 0 ? drawCtx.moveTo(p.x, p.y) : drawCtx.lineTo(p.x, p.y));
    if (s.pts.length === 1) drawCtx.lineTo(s.pts[0].x + .01, s.pts[0].y);
    drawCtx.stroke();
  }
  function redraw() {
    const cv = $("draw-canvas");
    drawCtx.fillStyle = "#ffffff";
    drawCtx.fillRect(0, 0, cv.width, cv.height);
    for (const s of strokes) paintStroke(s);
  }
  function openDraw() {
    if (attachments.length >= 4) { toast("첨부는 4개까지예요"); return; }
    strokes = []; curStroke = null; eraserOn = false;
    $("draw-eraser").classList.remove("on");
    if (!drawCtx) initDraw();
    redraw();
    show("md-draw");
  }
  function closeDraw() { hide("md-draw"); }
  function drawColorPick(btn) {
    drawColor = btn.dataset.c;
    eraserOn = false;
    $("draw-eraser").classList.remove("on");
    document.querySelectorAll("#draw-colors .dot").forEach(d => d.classList.toggle("on", d === btn));
  }
  function drawSize(sz, btn) {
    drawWidth = sz;
    document.querySelectorAll(".szbtn[data-sz]").forEach(b => b.classList.toggle("on", b === btn));
  }
  function drawEraser(btn) {
    eraserOn = !eraserOn;
    btn.classList.toggle("on", eraserOn);
  }
  function drawUndo() { strokes.pop(); redraw(); }
  function drawClear() { strokes = []; redraw(); }
  function finishDraw() {
    if (strokes.length === 0) { toast("아직 아무것도 그리지 않았어요"); return; }
    const data = $("draw-canvas").toDataURL("image/png");
    attachments.push({ name: "그림.png", mime: "image/png", data, isImage: true });
    renderAttach();
    hide("md-draw");
    toast("그림을 붙였어요! 🎨");
  }

  // ── 쪽지 ──
  function setBadge(n) {
    const b = $("hd-badge");
    b.hidden = !n;
    b.textContent = n > 99 ? "99+" : n;
  }
  function openMsgs() {
    const sel = $("msg-to");
    if (ME.type === "teacher") {
      // 교사: 받을 학생 선택
      $("msg-to-label").textContent = "쪽지 보내기 — 받을 사람";
      sel.hidden = false;
      sel.innerHTML = '<option value="all">📢 전체 학생</option>' +
        (HOME.students || []).map(s => '<option value="' + s.id + '">' + s.number + "번 " + esc(s.name) + "</option>").join("");
    } else {
      // 학생: 선생님이 여러 명이면 받을 선생님 선택, 한 명이면 자동
      const teachers = HOME.teacherList || [];
      if (teachers.length > 1) {
        $("msg-to-label").textContent = "쪽지 보낼 선생님을 골라 주세요 (고민 상담, 하고 싶은 말 무엇이든!)";
        sel.hidden = false;
        sel.innerHTML = teachers.map(t => '<option value="' + t.id + '">' + esc(t.name) + " 선생님</option>").join("");
      } else {
        $("msg-to-label").textContent = "선생님께 쪽지 보내기 (고민 상담, 하고 싶은 말 무엇이든!)";
        sel.hidden = true;
      }
    }
    $("msg-text").value = "";
    show("md-msgs");
    guard(loadMsgs());
  }
  async function loadMsgs() {
    const r = await api("/api/msg/list");
    msgCache = r.messages;
    renderMsgs();
    // 받은쪽지 탭을 열면 읽음 처리
    const unreadIds = msgCache.filter(m => m.received && !m.read).map(m => m.id);
    if (unreadIds.length) {
      await api("/api/msg/read", { ids: unreadIds });
      setBadge(0);
    }
  }
  function msgTab(t) {
    msgTabName = t;
    $("mt-recv").classList.toggle("on", t === "recv");
    $("mt-sent").classList.toggle("on", t === "sent");
    renderMsgs();
  }
  function renderMsgs() {
    const list = msgCache.filter(m => msgTabName === "recv" ? m.received : !m.received);
    $("msg-list").innerHTML = list.length === 0
      ? '<div style="text-align:center;color:#aab;padding:20px 0;font-size:13px">쪽지가 없어요</div>'
      : list.map(m => {
        const fromName = m.from.name + (m.from.type === "teacher" ? " 선생님" : "");
        const toName = m.toName + (m.toType === "teacher" ? " 선생님" : "");
        return '<div class="msg-item' + (m.received && !m.read ? " unread" : "") + '">' +
          '<div class="msg-meta">' +
          (msgTabName === "recv" ? "<b>" + esc(fromName) + "</b> 님이 보냄" : "<b>" + esc(toName) + "</b> 님에게 보냄") +
          "<span>" + fmtTime(m.createdAt) + "</span></div>" +
          '<div class="msg-text">' + esc(m.text) + "</div></div>";
      }).join("");
  }
  function sendMsg() {
    const text = $("msg-text").value.trim();
    if (!text) { toast("쪽지 내용을 써 주세요"); return; }
    guard((async () => {
      const body = { text };
      // 교사는 항상, 학생은 선생님 선택칸이 보일 때(선생님 여러 명)만 받는 사람을 넣음
      if (!$("msg-to").hidden) body.to = $("msg-to").value;
      await api("/api/msg/send", body);
      $("msg-text").value = "";
      toast("쪽지를 보냈어요 💌");
      await loadMsgs();
      msgTab("sent");
    })());
  }

  // ══════════ 실시간 새로고침 ══════════
  // 화면을 보고 있는 동안 몇 초마다 /api/ping 으로 "바뀐 거 있어?"(데이터 버전)만 물어보고,
  // 버전이 달라졌을 때만 실제 내용을 받아 와 다시 그린다. 새 쪽지 확인도 같이 처리하므로
  // 서버에 보내는 요청은 예전(8초·15초 두 가지 타이머)보다 오히려 줄어든다.
  //  · 선생님 화면(교실 TV로 띄워 두는 경우가 많음)은 더 빠르게
  //  · 학생 화면은 한동안 아무것도 안 만지면 느리게 (요청 아끼기)
  //  · 탭이 가려지면 아예 쉬고, 다시 보면 즉시 확인
  const TICK_TEACHER = 3000;
  const TICK_STUDENT = 6000;
  const TICK_IDLE = 20000;
  const IDLE_AFTER = 120000;   // 2분 동안 아무 조작이 없으면 '쉬는 중'
  let lastVersion = null;      // 서버 데이터 버전 (무엇이든 바뀌면 올라감)
  let lastActive = Date.now();
  let ticking = false;
  let liveBound = false;

  function markActive() { lastActive = Date.now(); }
  function tickDelay() {
    if (ME && ME.type === "teacher") return TICK_TEACHER;
    return (Date.now() - lastActive > IDLE_AFTER) ? TICK_IDLE : TICK_STUDENT;
  }
  function scheduleTick(ms) {
    if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
    if (!AUTH) return;
    pollTimer = setTimeout(runTick, ms == null ? tickDelay() : ms);
  }
  function startPoll() {
    stopPoll();
    markActive();
    bindLiveEvents();
    lastVersion = null;
    setLive("on");
    scheduleTick(800);          // 들어오자마자 한 번 확인
  }
  function stopPoll() {
    if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
    setLive("off");
  }
  function bindLiveEvents() {
    if (liveBound) return;
    liveBound = true;
    // 탭을 다시 보거나 창으로 돌아오면 곧바로 확인 (기다리지 않게)
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && AUTH) { markActive(); scheduleTick(0); }
    });
    window.addEventListener("focus", () => { if (AUTH) { markActive(); scheduleTick(0); } });
    // 학생이 화면을 만지면 다시 빠른 주기로
    for (const ev of ["pointerdown", "keydown"])
      document.addEventListener(ev, () => {
        const wasIdle = Date.now() - lastActive > IDLE_AFTER;
        markActive();
        if (AUTH && wasIdle && !ticking) scheduleTick(0);
      }, true);
  }
  async function runTick() {
    pollTimer = null;
    if (!AUTH || ticking) return;
    if (document.hidden) return;   // 가려져 있으면 멈춤 (다시 보면 위 이벤트가 깨움)
    ticking = true;
    try {
      const r = await api("/api/ping");
      showNewMessages(r);
      if (lastVersion === null) lastVersion = r.v;
      else if (r.v !== lastVersion) {
        // 글쓰기 중이면 이번엔 그리지 않고, 버전도 그대로 두어 나중에 다시 반영되게 함
        if (await refreshView()) lastVersion = r.v;
      }
      setLive("on");
    } catch (e) {
      setLive("bad");            // 인터넷이 잠깐 끊겨도 다음 차례에 다시 시도
    } finally {
      ticking = false;
      scheduleTick();
    }
  }
  // 지금 보고 있는 화면을 조용히 다시 불러옴. 그렸으면 true, 미뤘으면 false
  async function refreshView() {
    if (!$("md-compose").hidden || !$("md-draw").hidden) return false;  // 글 쓰는 중이면 방해 안 함
    if (!$("view-board").hidden && BOARD) return await refreshBoard();
    if (!$("view-home").hidden) return await refreshHome();
    return false;
  }
  async function refreshHome() {
    if (dragCard || savingOrder) return false;   // 순서를 바꾸는 중이면 나중에
    const r = await api("/api/home");
    HOME = r; ME = r.me;
    $("hd-title").textContent = r.className;
    setBadge(r.unread);
    renderBoards();
    return true;
  }
  function boardSignature(b) {
    return JSON.stringify((b.posts || []).map(p =>
      [p.id, p.text, p.likeCount, p.editedAt, p.isNotice, p.locked, p.files.length,
       p.comments.map(c => c.id + ":" + c.text)]));
  }
  async function refreshBoard() {
    // 댓글을 입력 중(글자가 있음)이면 이번 차례는 건너뜀
    const act = document.activeElement;
    if (act && act.closest && act.closest(".cmt-input") && act.value) return false;
    const r = await api("/api/board", { boardId: BOARD.board.id });
    if ($("view-board").hidden || !BOARD) return false;
    if (boardSignature(r) === boardSignature(BOARD)) return true;   // 변화 없으면 그대로 둠
    // 새로 올라온 글 찾기 (잠깐 반짝이게 + 알림)
    const before = new Set(BOARD.posts.map(p => p.id));
    const fresh = r.posts.filter(p => !before.has(p.id));
    const fromOthers = fresh.filter(p => !(ME && p.author.type === ME.type && p.author.id === ME.id));
    // 입력·펼침·스크롤 상태 보존
    const openCmts = [...document.querySelectorAll(".comments")].filter(el => !el.hidden).map(el => el.id.slice(5));
    const drafts = {};
    document.querySelectorAll(".cmt-input input").forEach(i => { if (i.value) drafts[i.id] = i.value; });
    const focusId = document.activeElement ? document.activeElement.id : null;
    const scrollY = window.scrollY;
    BOARD = r; ME = r.me;
    $("bd-title").textContent = r.board.title;
    $("bd-desc").textContent = r.board.desc || "";
    renderPosts();
    for (const pid of openCmts) { const el = $("cmts-" + pid); if (el) el.hidden = false; }
    for (const id in drafts) { const i = $(id); if (i) i.value = drafts[id]; }
    if (focusId) { const el = $(focusId); if (el && el.focus) { el.focus(); if (el.select) el.select(); } }
    window.scrollTo(0, scrollY);
    for (const p of fresh) { const el = $("post-" + p.id); if (el) el.classList.add("just-in"); }
    if (fromOthers.length)
      toast(fromOthers.length === 1
        ? "✨ " + fromOthers[0].author.name + " 님이 새 아이디어를 올렸어요!"
        : "✨ 새 아이디어 " + fromOthers.length + "개가 올라왔어요!");
    return true;
  }
  // 상단바 '실시간' 표시등
  function setLive(state) {
    const el = $("hd-live");
    if (!el) return;
    el.hidden = !AUTH;
    el.classList.toggle("bad", state === "bad");
    el.title = state === "bad"
      ? "연결이 잠시 끊겼어요. 다시 연결하는 중이에요."
      : "새 글이 자동으로 올라옵니다 (새로고침 안 해도 돼요)";
    const txt = el.querySelector("span");
    if (txt) txt.textContent = state === "bad" ? "연결 중" : "실시간";
  }
  // 새 쪽지 팝업 (예전 /api/poll 이 하던 일)
  function showNewMessages(r) {
    setBadge(r.unread);
    // 쪽지함이 열려 있으면 팝업 대신 목록 갱신
    if (r.messages.length && $("md-msgs").hidden && $("md-popup").hidden) {
      popupIds = r.messages.map(m => m.id);
      $("popup-list").innerHTML = r.messages.map(m => {
        const fromName = m.from.name + (m.from.type === "teacher" ? " 선생님" : "");
        return '<div class="msg-item unread"><div class="msg-meta"><b>' + esc(fromName) +
          "</b> 님이 보냄 <span>" + fmtTime(m.createdAt) + "</span></div>" +
          '<div class="msg-text">' + esc(m.text) + "</div></div>";
      }).join("");
      show("md-popup");
    }
  }
  function ackPopup() {
    guard((async () => {
      await api("/api/msg/read", { ids: popupIds });
      popupIds = [];
      hide("md-popup");
      setBadge(0);
    })());
  }

  // ── 교사: 게시판 관리 ──
  let editingBoardId = null;
  function newBoard() {
    editingBoardId = null;
    $("mb-title").firstChild.textContent = "새 게시판 ";
    $("mb-name").value = "";
    $("mb-desc").value = "";
    $("mb-likes").checked = true;
    $("mb-comments").checked = true;
    show("md-board");
    $("mb-name").focus();
  }
  function editBoard(id) {
    const b = HOME.boards.find(x => x.id === id);
    if (!b) return;
    editingBoardId = id;
    $("mb-title").firstChild.textContent = "게시판 고치기 ";
    $("mb-name").value = b.title;
    $("mb-desc").value = b.desc || "";
    $("mb-likes").checked = b.allowLikes !== false;
    $("mb-comments").checked = b.allowComments !== false;
    show("md-board");
  }
  function saveBoard() {
    guard((async () => {
      const title = $("mb-name").value.trim();
      const desc = $("mb-desc").value.trim();
      const allowLikes = $("mb-likes").checked;
      const allowComments = $("mb-comments").checked;
      if (editingBoardId) await api("/api/teacher/board/update", { boardId: editingBoardId, title, desc, allowLikes, allowComments });
      else await api("/api/teacher/board/create", { title, desc, allowLikes, allowComments });
      hide("md-board");
      await loadHome();
      toast("저장했어요");
    })());
  }
  function deleteBoard(id) {
    const b = HOME.boards.find(x => x.id === id);
    if (!b) return;
    if (!confirm('"' + b.title + '" 게시판을 지울까요?\\n안에 있는 글과 사진이 모두 지워져요!')) return;
    guard((async () => {
      await api("/api/teacher/board/delete", { boardId: id });
      await loadHome();
      toast("게시판을 지웠어요");
    })());
  }

  // ── 교사: 학생 관리 ──
  function openStudents() {
    const rows = (HOME.students || []).map(s =>
      studentRowHtml(s.id, s.number, s.name, s.pin, s.nick)).join("");
    $("stu-rows").innerHTML = rows;
    if (!rows) addStudentRow();
    show("md-students");
  }
  function studentRowHtml(id, number, name, pin, nick) {
    // 닉네임은 학생이 정하는 것이라 선생님은 보기만 하고, 부적절하면 ✕ 로 지울 수 있음(저장할 때 반영)
    const nickCell = nick
      ? '<span class="st-nick" title="' + esc(nick) + '">' + esc(nick) + "</span>" +
        '<button class="nick-x" title="닉네임 지우기" onclick="IB.clearNick(this)">✕</button>'
      : '<span class="st-nick none">아직 없음</span>';
    return '<tr data-id="' + (id || "") + '">' +
      '<td><input type="number" class="st-no" min="1" value="' + (number || "") + '"></td>' +
      '<td><input type="text" class="st-name" maxlength="20" placeholder="(비워도 돼요)" value="' + esc(name || "") + '"></td>' +
      '<td style="white-space:nowrap">' + nickCell + "</td>" +
      '<td><input type="text" class="st-pin" maxlength="4" inputmode="numeric" value="' + esc(pin || "0000") + '"></td>' +
      '<td style="white-space:nowrap">' +
      (id ? '<button class="pf" title="포트폴리오 보기" onclick="IB.openPortfolio(' + id + ')">📁</button>' : "") +
      '<button class="del" onclick="IB.removeStudentRow(this)">🗑</button></td></tr>';
  }
  // 명단에서 빼도 그 학생이 올린 글·댓글은 게시판에 그대로 남음(로그인만 못 하게 됨)
  function removeStudentRow(btn) {
    const tr = btn.closest("tr");
    if (tr.dataset.id) {
      const no = tr.querySelector(".st-no").value;
      if (!confirm(no + "번 학생을 명단에서 뺄까요?\\n이 학생이 올린 글과 댓글은 게시판에 그대로 남아요. (저장해야 반영돼요)")) return;
    }
    tr.remove();
  }
  function clearNick(btn) {
    const tr = btn.closest("tr");
    tr.dataset.clearNick = "1";
    tr.querySelector(".st-nick").classList.add("cleared");
    btn.remove();
    toast("저장하면 닉네임이 지워져요");
  }
  function addStudentRow() { addStudentRows(1); }
  // 원하는 인원수만큼 한 번에 추가 (번호는 이어서 자동 매김)
  function addStudentRows(n) {
    const tbody = $("stu-rows");
    if (typeof n !== "number") n = clampAddCount();
    const nums = [...tbody.querySelectorAll(".st-no")].map(i => Number(i.value) || 0);
    let next = nums.length ? Math.max(...nums) + 1 : 1;
    let firstNew = null;
    for (let i = 0; i < n; i++) {
      tbody.insertAdjacentHTML("beforeend", studentRowHtml("", next++, "", "0000"));
      if (!firstNew) firstNew = tbody.lastElementChild;
    }
    if (firstNew) firstNew.querySelector(".st-name").focus();
  }
  function clampAddCount() {
    const el = $("stu-addn");
    let v = Math.round(Number(el.value) || 1);
    v = Math.max(1, Math.min(50, v));
    el.value = v;
    return v;
  }
  function stepAddCount(delta) {
    $("stu-addn").value = clampAddCount() + delta;
    clampAddCount();
  }
  function saveStudents() {
    const rows = [...$("stu-rows").querySelectorAll("tr")];
    const students = rows.map(tr => ({
      id: tr.dataset.id ? Number(tr.dataset.id) : undefined,
      number: Number(tr.querySelector(".st-no").value),
      name: tr.querySelector(".st-name").value.trim(),
      pin: tr.querySelector(".st-pin").value.trim(),
      clearNick: tr.dataset.clearNick === "1" || undefined,
    }));
    guard((async () => {
      const r = await api("/api/teacher/students/save", { students });
      hide("md-students");
      await loadHome();
      toast("학생 " + r.count + "명을 저장했어요");
    })());
  }

  // ── 교사: 학생 포트폴리오 + PDF ──
  let portfolio = null;
  function openPortfolio(studentId) {
    guard((async () => {
      const r = await api("/api/teacher/portfolio", { studentId });
      portfolio = r;
      $("pf-title").textContent = "📁 " + pfFileName(r);
      $("pf-content").innerHTML = portfolioHtml(r, false);
      show("md-portfolio");
    })());
  }
  // 포트폴리오에 쓰는 이름: 선생님이 적어 둔 이름(실명) → 없으면 화면 이름(닉네임/N번)
  function pfName(r) { return r.student.realName || r.student.name; }
  function pfFileName(r) { return r.student.code + "(" + pfName(r) + ")의 포트폴리오"; }
  // 표지(반·학생·통계) + 게시판별 번호 제목 + 글 카드. 잠긴(비공개) 글은 서버에서 이미 빠져 있음
  function portfolioHtml(r, forPrint) {
    const s = r.stats;
    const name = pfName(r);
    const txt = t => forPrint ? esc(t) : linkify(t);
    const stat = (icon, n, label) =>
      '<div class="pfx-stat"><i>' + icon + "</i><b>" + n + "</b><span>" + label + "</span></div>";
    let h = '<div class="pfx">';
    h += '<section class="pfx-cover">' +
      '<div class="pfx-banner"><img src="/mascot.png" alt="">' +
        "<div><div class=\\"pfx-cls\\">" + esc(r.className) + "</div>" +
        '<div class="pfx-tch">' + esc(r.classCode) + (r.teachers && r.teachers.length
          ? " · " + esc(r.teachers.map(n => /선생님$/.test(n) ? n : n + " 선생님").join(", ")) : "") + "</div></div></div>" +
      // 담임 선생님이 올린 학급 대표 이미지 — 표지 한가운데에 크게
      (r.coverFileId ? '<div class="pfx-hero"><img src="/api/file/' + r.coverFileId + '" alt="학급 대표 이미지"></div>' : "") +
      '<div class="pfx-title"><small>IDEA BOARD</small>Portfolio</div>' +
      '<div class="pfx-row"><div class="pfx-who"><span class="pfx-av">' + esc(name.charAt(0)) + "</span>" +
        "<div><b>" + esc(name) + "</b><span>" + esc(r.student.code) + "</span></div></div>" +
        '<div class="pfx-stats">' + stat("📝", s.postCount, "올린 글") + stat("❤️", s.likeTotal, "받은 좋아요") +
          stat("💬", s.receivedComments || 0, "받은 댓글") + stat("✍️", s.commentCount, "쓴 댓글") + "</div></div>" +
      '<div class="pfx-date">작성일: ' + esc(r.generatedAt) + "</div>" +
      '<div class="pfx-tag">💎 빛나는 아이디어와 함께한 시작과 끝! IDEA BOARD PORTFOLIO</div>' +
      "</section>";

    const sections = r.sections || [];
    if (!sections.length) h += '<div class="pf-empty">아직 공개된 글이 없어요. (선생님이 잠근 글은 포트폴리오에 넣지 않아요)</div>';
    sections.forEach((sec, i) => {
      sec.posts.forEach((p, j) => {
        // 게시판 제목은 첫 카드와 한 덩어리로(제목만 페이지 끝에 홀로 남지 않게)
        h += '<div class="pfx-block">';
        if (j === 0) h += '<h2 class="pfx-sec">' + (i + 1) + ". " + esc(sec.boardTitle) + "</h2>";
        h += '<div class="pfx-card">';
        for (const f of p.files) if (f.isImage)
          h += '<div class="pfx-img"><img ' + (forPrint ? "" : 'loading="lazy" ') + 'src="/api/file/' + f.id + '" alt="' + esc(f.name) + '"></div>';
        if (p.text) h += '<div class="pfx-text">' + txt(p.text) + "</div>";
        const others = p.files.filter(f => !f.isImage);
        if (others.length) h += '<div class="pfx-files">' + others.map(f =>
          '<a href="/api/file/' + f.id + '">📎 ' + esc(f.name) + "</a>").join("") + "</div>";
        h += '<div class="pfx-foot"><span class="pfx-av sm">' + esc(name.charAt(0)) + "</span>" +
          "<div><b>" + esc(name) + " (" + esc(r.student.code) + ")</b><span>" + esc(p.createdAt.replace(/-/g, "/")) + "</span></div>" +
          '<div class="pfx-cnt"><span>❤️ ' + p.likeCount + "</span><span>💬 " + p.comments.length + "</span></div></div>";
        h += "</div></div>";
      });
    });
    return h + "</div>";
  }
  function printPortfolio() {
    if (!portfolio) return;
    const area = $("print-area");
    area.innerHTML = portfolioHtml(portfolio, true);
    // PDF 파일 이름이 "6402(문시원)의 포트폴리오.pdf" 가 되도록 인쇄하는 동안만 제목을 바꿈
    const oldTitle = document.title;
    document.title = pfFileName(portfolio);
    window.addEventListener("afterprint", () => { document.title = oldTitle; }, { once: true });
    // 사진이 다 불러와진 뒤에 인쇄해야 PDF에 빈칸이 안 생김(최대 15초 기다림)
    const imgs = [...area.querySelectorAll("img")].filter(i => !i.complete);
    const loaded = Promise.all(imgs.map(i => new Promise(res => { i.onload = i.onerror = res; })));
    if (imgs.length) toast("사진 " + imgs.length + "장을 불러오는 중이에요…");
    Promise.race([loaded, new Promise(res => setTimeout(res, 15000))])
      .then(() => setTimeout(() => window.print(), 150));
  }

  // ── 게시판 통째로 PDF 저장 ──
  function boardPrintHtml(b) {
    const posts = b.posts;
    const subParts = [];
    if (b.board.desc) subParts.push(b.board.desc);
    if (HOME && HOME.className) subParts.push(HOME.className);
    subParts.push("출력일 " + nowStr());
    let h = '<div class="pf-print-head"><h1>' + esc(b.board.title) + "</h1>" +
      '<div class="sub">' + esc(subParts.join(" · ")) + "</div></div>";
    h += '<div class="pf-stats">' +
      '<div class="pf-stat"><b>' + posts.length + '</b><span>올라온 글</span></div>' +
      '<div class="pf-stat"><b>' + posts.reduce((n, p) => n + p.files.length, 0) + '</b><span>사진·파일</span></div>' +
      '<div class="pf-stat"><b>' + posts.reduce((n, p) => n + p.likeCount, 0) + '</b><span>좋아요 합계</span></div>' +
      '<div class="pf-stat"><b>' + posts.reduce((n, p) => n + p.comments.length, 0) + '</b><span>댓글 합계</span></div></div>';
    if (posts.length === 0) h += '<div class="pf-empty">아직 올라온 아이디어가 없어요.</div>';
    for (const p of posts) {
      const authorName = p.author.name + (p.author.type === "teacher" ? " 선생님" : "");
      h += '<div class="pf-item"><div class="pf-meta"><b>' + esc(authorName) + "</b> · " + fmtTime(p.createdAt) +
        (p.isNotice ? " · 📌공지" : "") + (p.locked ? " · 🔒잠김" : "") + (p.editedAt ? " · (수정됨)" : "") +
        (b.board.allowLikes !== false ? " · ❤️ " + p.likeCount : "") + "</div>";
      if (p.text) h += '<div class="pf-text">' + esc(p.text) + "</div>";
      for (const f of p.files) {
        if (f.isImage) h += '<img loading="lazy" src="/api/file/' + f.id + '" alt="' + esc(f.name) + '">';
        else h += '<a class="pf-file" href="/api/file/' + f.id + '">📎 ' + esc(f.name) + "</a>";
      }
      if (p.comments.length) {
        h += '<div class="pf-cmts">';
        for (const c of p.comments) {
          const cn = c.author.name + (c.author.type === "teacher" ? " 선생님" : "");
          h += '<div class="pf-c"><b>' + esc(cn) + ":</b> " + esc(c.text) + "</div>";
        }
        h += "</div>";
      }
      h += "</div>";
    }
    return h;
  }
  function printBoard() {
    if (!BOARD) return;
    $("print-area").innerHTML = boardPrintHtml(BOARD);
    // 인쇄 대화상자에서 "PDF로 저장"을 고르면 파일로 저장됩니다
    setTimeout(() => window.print(), 150);
  }

  // ── 교사: 선생님 계정 관리 ──
  function openTeachers() {
    const rows = (HOME.teachers || []).map(t =>
      teacherRowHtml(t.id, t.name, t.loginId, t.pw)).join("");
    $("tch-rows").innerHTML = rows;
    if (!rows) addTeacherRow();
    $("admin-teachers").hidden = true;
    show("md-teachers");
    if (HOME.isAdmin) guard(loadAdminTeachers());
  }
  // 관리자: 모든 반의 선생님 계정 목록
  async function loadAdminTeachers() {
    const r = await api("/api/teacher/admin/teachers");
    ADMIN_LIST = r.teachers;
    $("admin-sum").textContent = "(" + r.teachers.length + "명 · 반 " + r.spaceCount + "개)";
    $("admin-rows").innerHTML = r.teachers.map(t =>
      "<tr" + (t.isAdmin ? ' class="me"' : "") + ">" +
      '<td><b>' + esc(t.classCode) + '</b><div class="sub">' + esc(t.className) + "</div></td>" +
      "<td>" + esc(t.name) + (t.isAdmin ? ' <span class="tag-teacher">관리자</span>' : "") + "</td>" +
      "<td>" + esc(t.loginId) + "</td>" +
      '<td class="n">' + t.studentCount + '</td><td class="n">' + t.boardCount + '</td><td class="n">' + t.postCount + "</td>" +
      '<td class="d">' + (t.createdAt ? esc(t.createdAt.slice(0, 10)) : "-") + "</td>" +
      '<td class="d">' + (t.lastActive ? esc(t.lastActive.slice(0, 10)) : "없음") + "</td>" +
      "<td>" + (t.isAdmin ? "" : '<button class="del" title="계정 지우기" onclick="IB.adminDeleteTeacher(' + t.id + ')">🗑</button>') +
      "</td></tr>").join("");
    $("admin-teachers").hidden = false;
  }
  function adminDeleteTeacher(id) {
    const t = (ADMIN_LIST || []).find(x => x.id === id);
    if (!t) return;
    const who = t.classCode + " " + t.name + " 선생님(" + t.loginId + ")";
    if (t.aloneInClass) {
      if (!confirm(who + " 계정을 지울까요?\\n\\n⚠️ 이 반에 선생님이 혼자라서 반 전체가 함께 지워져요.\\n" +
        "학생 " + t.studentCount + "명 · 게시판 " + t.boardCount + "개 · 글 " + t.postCount + "개와 사진·파일 모두\\n되돌릴 수 없어요!")) return;
      const typed = prompt("정말 지우려면 아이디 '" + t.loginId + "'를 똑같이 입력하세요.");
      if (typed === null) return;
      if (typed.trim() !== t.loginId) { toast("아이디가 달라서 지우지 않았어요"); return; }
    } else if (!confirm(who + " 계정을 지울까요?\\n같은 반의 다른 선생님이 있어서 학생·게시판·글은 그대로 남아요.")) return;
    guard((async () => {
      const r = await api("/api/teacher/admin/teacher/delete", { teacherId: id });
      toast(r.removedClass ? "계정과 " + t.classCode + " 반을 지웠어요" : "계정을 지웠어요");
      await loadHome();  // 우리 반 선생님을 지웠을 수도 있으니 위쪽 표도 새로
      $("tch-rows").innerHTML = (HOME.teachers || []).map(x => teacherRowHtml(x.id, x.name, x.loginId, x.pw)).join("");
      await loadAdminTeachers();
    })());
  }
  function teacherRowHtml(id, name, loginId, pw) {
    return '<tr data-id="' + (id || "") + '">' +
      '<td><input type="text" class="tc-name" maxlength="20" value="' + esc(name || "") + '" placeholder="예: 김담임"></td>' +
      '<td><input type="text" class="tc-login" maxlength="30" value="' + esc(loginId || "") + '" placeholder="예: kim" autocomplete="off"></td>' +
      '<td><input type="text" class="tc-pw" value="' + esc(pw || "") + '" placeholder="4자 이상"></td>' +
      '<td><button class="del" onclick="this.closest(\\'tr\\').remove()">🗑</button></td></tr>';
  }
  function addTeacherRow() {
    const tbody = $("tch-rows");
    tbody.insertAdjacentHTML("beforeend", teacherRowHtml("", "", "", ""));
    tbody.lastElementChild.querySelector(".tc-name").focus();
  }
  function saveTeachers() {
    const rows = [...$("tch-rows").querySelectorAll("tr")];
    if (rows.length === 0) { toast("선생님은 최소 한 명은 있어야 해요"); return; }
    const teachers = rows.map(tr => ({
      id: tr.dataset.id ? Number(tr.dataset.id) : undefined,
      name: tr.querySelector(".tc-name").value.trim(),
      loginId: tr.querySelector(".tc-login").value.trim(),
      pw: tr.querySelector(".tc-pw").value.trim(),
    }));
    guard((async () => {
      const r = await api("/api/teacher/teachers/save", { teachers });
      hide("md-teachers");
      // 내 계정 정보(비번 등)가 바뀌었을 수 있으니, 지금 로그인 정보가 아직 유효한지 확인
      try {
        await loadHome();
        toast("선생님 " + r.count + "명을 저장했어요");
      } catch (e) {
        toast("내 로그인 정보가 바뀌었어요. 다시 로그인해 주세요.");
        doLogout();
      }
    })());
  }

  // ── 교사: 설정 ──
  function openSettings() {
    $("set-classname").value = HOME.className || "";
    $("set-classcode").value = HOME.classCode || "";
    $("set-newpw").value = "";
    $("set-invite").textContent = HOME.inviteCode || "------";
    renderCoverPrev();
    show("md-settings");
  }
  // ── 학급 대표 이미지 (고르면 바로 올라감, 설정 '저장'과는 따로) ──
  function renderCoverPrev() {
    const id = HOME.coverFileId;
    $("set-cover-prev").innerHTML = id ? '<img src="/api/file/' + id + '" alt="학급 대표 이미지">' : "<span>아직 없어요</span>";
    $("set-cover-del").hidden = !id;
  }
  function uploadCover(input) {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    if (!/^image\\//.test(file.type)) { toast("사진(이미지) 파일만 올릴 수 있어요"); return; }
    guard((async () => {
      const data = await compressImage(file);
      const r = await api("/api/teacher/cover/save", { data });
      HOME.coverFileId = r.coverFileId;
      renderCoverPrev();
      toast("학급 대표 이미지를 올렸어요");
    })());
  }
  function removeCover() {
    if (!confirm("학급 대표 이미지를 지울까요?")) return;
    guard((async () => {
      await api("/api/teacher/cover/save", { data: null });
      HOME.coverFileId = null;
      renderCoverPrev();
      toast("학급 대표 이미지를 지웠어요");
    })());
  }
  function saveSettings() {
    guard((async () => {
      await api("/api/teacher/settings/save", {
        className: $("set-classname").value.trim(),
        classCode: $("set-classcode").value.trim(),
        newPw: $("set-newpw").value.trim(),
      });
      hide("md-settings");
      await loadHome();
      toast("설정을 저장했어요");
    })());
  }

  // ── 시작 ──
  // 학생 명단에서 ↑/↓ 화살표로 위/아래 학생 줄로 이동
  function stuNav(e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const input = e.target;
    const cls = ["st-no", "st-name", "st-pin"].find(c => input.classList && input.classList.contains(c));
    if (!cls) return;
    const tr = input.closest("tr");
    const sib = e.key === "ArrowDown" ? tr.nextElementSibling : tr.previousElementSibling;
    if (sib) {
      const t = sib.querySelector("." + cls);
      if (t) { e.preventDefault(); t.focus(); if (t.select) t.select(); }
    }
  }
  // 사진 크게 보기 단축키: Esc 닫기, ← → 돌리기
  function lbKeys(e) {
    if ($("lightbox").hidden) return;
    if (e.key === "Escape") { hide("lightbox"); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); turn(1); }
  }
  function boot() {
    $("cmp-photo").addEventListener("change", onPhotoPick);
    $("cmp-file").addEventListener("change", onFilePick);
    $("stu-rows").addEventListener("keydown", stuNav);
    document.addEventListener("keydown", lbKeys);
    bindBoardDrag();
    $("in-class").value = localStorage.getItem("ideaboard_class") || "6-1";
    // /teacher.html 로 들어오면 교사 탭 먼저
    if (location.pathname.indexOf("teacher") >= 0) setRole("teacher");
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      try { AUTH = JSON.parse(saved); } catch (e) { AUTH = null; }
      if (AUTH) {
        enterApp().catch(() => { doLogout(); });
        return;
      }
    }
  }
  document.addEventListener("DOMContentLoaded", boot);

  return {
    setRole, login, logout, goHome, openBoard, printBoard,
    openRegister, regSetMode, submitRegister,
    toggleComments, toggleLike, adjustLike, addComment, deleteComment, deletePost, editPost, toggleNotice, toggleLock, zoom, turn, saveImage,
    openComposer, closeComposer, removeAttach, submitPost,
    openDraw, closeDraw, drawColor: drawColorPick, drawSize, drawEraser, drawUndo, drawClear, finishDraw,
    openMsgs, msgTab, sendMsg, ackPopup,
    newBoard, editBoard, saveBoard, deleteBoard, togglePinBoard,
    openStudents, addStudentRow, addStudentRows, stepAddCount, clampAddCount, saveStudents, clearNick, removeStudentRow,
    openNick, saveNick,
    openPortfolio, printPortfolio,
    openTeachers, addTeacherRow, saveTeachers, adminDeleteTeacher,
    openSettings, saveSettings, uploadCover, removeCover,
    hide,
  };
})();
</script>
</body>
</html>
`;
// 다람쌤 마스코트 (build 스크립트가 ideaboard-app/mascot.png 를 base64 로 넣어 줌)
const MASCOT_PNG_B64 = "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";
// 전구 아이콘 (build 스크립트가 ideaboard-app/favicon.png · icon-180.png · icon-512.png 를 넣어 줌)
const ICONS = {
  "/favicon.png": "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",
  "/favicon.ico": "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",       // 주소창에서 기본으로 찾는 경로(PNG 그대로 돌려줘도 브라우저가 읽음)
  "/apple-touch-icon.png": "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",   // 아이폰용 — 흰 바탕(아이폰은 투명한 곳을 검게 칠함)
  "/icon-192.png": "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",           // 컴퓨터 바탕화면·안드로이드 앱 아이콘 — 배경 투명
  "/icon-512.png": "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",
};
// 휴대폰 "홈 화면에 추가" 때 쓰이는 앱 정보
const MANIFEST = JSON.stringify({
  name: "우리 반 아이디어 보드", short_name: "아이디어 보드", start_url: "/", display: "standalone",
  background_color: "#ffffff", theme_color: "#6c5ce7",
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
  ],
});

// ── 기본 데이터 ──
// "공간(space)" = 독립된 반 하나(학급 코드·이름·참여코드 + 그 반의 학생·게시판).
// 선생님을 새로 만들면 기본적으로 자기만의 새 공간이 생기고, 참여 코드를 입력하면
// 기존 공간(담임+전담처럼 같은 반을 같이 보는 경우)에 합류할 수도 있다.
function defaultState() {
  return {
    seq: 100,
    spaces: [{ id: 1, classCode: "6-1", className: "우리 반 아이디어 보드", inviteCode: "DEMO0001" }],
    // 선생님 계정(여러 명 가능). 각자 아이디·비밀번호·이름으로 로그인해 글·쪽지가 구분됨
    teachers: [{ id: 1, spaceId: 1, loginId: "teacher", pw: "0000", name: "선생님" }],
    students: [],  // {id, spaceId, number, name, nick, pin, active} — name: 선생님이 적는 이름(선택), nick: 학생이 정하는 닉네임
    boards: [],    // {id, spaceId, title, desc, allowLikes, allowComments, createdAt}
    posts: [],     // {id, boardId, author:{type,id,name}, text, files:[{id,name,mime,isImage}], isNotice, likeAdjust, createdAt, editedAt}
    comments: [],  // {id, postId, author:{type,id,name}, text, createdAt}
    likes: [],     // {postId, key}   key = "t<교사id>" | "s<학생id>"
    messages: [],  // {id, from:{type,id,name}, toType:"student"|"teacher", toId, text, createdAt, read}
  };
}
function genCode(len) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 글자(0,O,1,I) 제외
  const a = new Uint8Array(len);
  crypto.getRandomValues(a);
  let s = "";
  for (const b of a) s += chars[b % chars.length];
  return s;
}

// 예전(공간 분리 이전) 데이터를 새 구조(spaces 배열)로 맞춰 줌
function migrate(st) {
  if (!Array.isArray(st.teachers) || st.teachers.length === 0) {
    const s = st.settings || {};
    st.teachers = [{ id: 1, loginId: s.teacherId || "teacher", pw: s.teacherPw || "0000", name: "선생님" }];
  }
  if (!Array.isArray(st.spaces) || st.spaces.length === 0) {
    const s = st.settings || {};
    st.spaces = [{ id: 1, classCode: s.classCode || "6-1", className: s.className || "우리 반 아이디어 보드", inviteCode: genCode(8) }];
  }
  const legacySpaceId = st.spaces[0].id;
  for (const t of st.teachers) if (t.spaceId === undefined) t.spaceId = legacySpaceId;
  for (const s of st.students || []) if (s.spaceId === undefined) s.spaceId = legacySpaceId;
  for (const b of st.boards || []) if (b.spaceId === undefined) b.spaceId = legacySpaceId;
  delete st.settings;
  if ((st.seq | 0) < 100) st.seq = 100;
  // 게시판 기능 플래그 기본값(예전 데이터 보정)
  for (const b of st.boards || []) {
    if (b.allowLikes === undefined) b.allowLikes = true;
    if (b.allowComments === undefined) b.allowComments = true;
  }
  for (const p of st.posts || []) {
    if (p.likeAdjust === undefined) p.likeAdjust = 0;
  }
  // 게시판 고정·순서 기본값 — 예전 데이터는 지금 보이던 순서 그대로 번호를 매긴다(화면이 안 바뀜)
  const orderSeen = {};
  for (const b of st.boards || []) {
    if (b.pinned === undefined) b.pinned = false;
    if (b.sortOrder === undefined) b.sortOrder = (orderSeen[b.spaceId] = (orderSeen[b.spaceId] | 0) + 1) * 10;
  }
  return st;
}

// 홈 화면에 보여 줄 순서: 고정한 게시판 먼저 → 선생님이 정한 순서 → 만든 차례
function sortedBoards(st, spaceId) {
  return st.boards.filter(b => b.spaceId === spaceId)
    .sort((a, b) => (!!b.pinned - !!a.pinned) || ((a.sortOrder | 0) - (b.sortOrder | 0)) || (a.id - b.id));
}

// ── 한국 시간 (Worker 는 UTC 로 돌므로 반드시 서울 기준으로 변환) ──
function kst() {
  const s = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).format(new Date());
  return { date: s.slice(0, 10), time: s.slice(11, 16), datetime: s };
}

// ── 공통 도우미 ──
function nextId(st) { st.seq = (st.seq | 0) + 1; return st.seq; }
function randId() {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  let s = "";
  for (const b of a) s += b.toString(16).padStart(2, "0");
  return s;
}
function findTeacher(st, auth) {
  if (!auth) return null;
  return (st.teachers || []).find(t =>
    String(t.loginId) === String(auth.id) && String(t.pw) === String(auth.pw)) || null;
}
function getSpace(st, spaceId) {
  return st.spaces.find(s => s.id === Number(spaceId)) || null;
}
// 학년-반 표기 통일: "6-4", "6학년 4반", "6 4", "6.4", "6-04" → "6-4" (형식이 다르면 앞뒤 공백만 정리)
function normClassCode(v) {
  const t = String(v == null ? "" : v).trim();
  const m = t.match(/^(\d{1,2})\s*(?:학년|[-./_\s])\s*(\d{1,2})\s*반?$/);
  return m ? Number(m[1]) + "-" + Number(m[2]) : t;
}
function findSpaceByClassCode(st, classCode) {
  const c = normClassCode(classCode);
  return st.spaces.find(s => normClassCode(s.classCode) === c) || null;
}
// 학생이 화면에 보이는 이름: 닉네임 → 선생님이 적은 이름 → "N번"
function stuName(s) { return s.nick || s.name || (s.number + "번"); }
// 글·댓글·쪽지에 저장된 글쓴이 이름 대신 지금 닉네임을 보여 줌(닉네임을 바꾸면 예전 글에도 반영)
function liveAuthor(st, a) {
  if (!a || a.type !== "student") return a;
  const s = st.students.find(x => x.id === Number(a.id));
  // 명단에서 빠진 학생: 글은 남기고 그때 이름 그대로 보여 줌
  return s ? { type: a.type, id: a.id, name: stuName(s), number: s.number } : { type: a.type, id: a.id, name: a.name, removed: true };
}
function authStudent(st, auth) {
  if (!auth) return null;
  const sp = findSpaceByClassCode(st, auth.classCode);
  if (!sp) return null;
  return st.students.find(s =>
    s.spaceId === sp.id && Number(s.number) === Number(auth.number) && String(s.pin) === String(auth.pin) && s.active) || null;
}
// 요청의 auth 로 행위자(교사/학생)를 판별. spaceId 를 붙여 돌려주고, 이후 모든 API 가 이걸로 접근 범위를 가른다.
function getActor(st, auth) {
  if (!auth) return null;
  if (auth.role === "teacher") {
    const t = findTeacher(st, auth);
    return t ? { type: "teacher", id: t.id, name: t.name, spaceId: t.spaceId } : null;
  }
  const s = authStudent(st, auth);
  return s ? { type: "student", id: s.id, name: stuName(s), number: s.number, spaceId: s.spaceId } : null;
}
// 서비스 관리자: 이 아이디로 로그인한 선생님만 모든 반의 선생님 계정 목록을 볼 수 있음
const ADMIN_LOGIN_ID = "teacher";
function isAdminTeacher(st, actor) {
  if (!actor || actor.type !== "teacher") return false;
  const t = st.teachers.find(x => x.id === actor.id);
  return !!t && t.loginId === ADMIN_LOGIN_ID;
}
function likeKey(actor) { return (actor.type === "teacher" ? "t" : "s") + actor.id; }
function sameAuthor(actor, author) {
  return author && author.type === actor.type && Number(author.id) === Number(actor.id);
}
// 글이 실제로 이 사람의 반(공간) 소속인지 확인 (다른 반 글 id 를 추측해 접근하는 것 방지)
function findOwnPost(st, actor, postId) {
  const p = st.posts.find(x => x.id === Number(postId));
  if (!p) return null;
  const b = st.boards.find(x => x.id === p.boardId);
  if (!b || b.spaceId !== actor.spaceId) return null;
  // 선생님이 잠근 글은 학생에게 없는 글처럼 취급(글쓴이 본인도 못 보고, 댓글·좋아요·수정도 막힘)
  if (p.locked && actor.type !== "teacher") return null;
  return p;
}
// 이 사람에게 보이는 글인지 (잠긴 글은 선생님만)
function canSeePost(actor, p) { return !p.locked || actor.type === "teacher"; }
function findOwnBoard(st, actor, boardId) {
  const b = st.boards.find(x => x.id === Number(boardId));
  return (b && b.spaceId === actor.spaceId) ? b : null;
}

// ── 첨부 파일 검사 (data URL → {id,name,mime,isImage,dataB64}) ──
const MAX_FILES = 4;            // 글 1개당 첨부 수
const MAX_B64 = 1500000;        // 파일 1개당 base64 길이 (~1.1MB 원본)
const MAX_TOTAL_B64 = 4000000;  // 글 1개당 합계
function parseFiles(list) {
  if (!Array.isArray(list) || list.length === 0) return { files: [] };
  if (list.length > MAX_FILES) return { error: "첨부는 한 번에 " + MAX_FILES + "개까지예요." };
  const files = [];
  let total = 0;
  for (const f of list) {
    const m = /^data:([^;,]+);base64,(.+)$/s.exec(String(f && f.data || ""));
    if (!m) return { error: "첨부 파일 형식이 올바르지 않아요." };
    if (m[2].length > MAX_B64) return { error: "파일이 너무 커요. 1MB 이하만 올릴 수 있어요." };
    total += m[2].length;
    if (total > MAX_TOTAL_B64) return { error: "첨부 파일이 전부 합쳐서 너무 커요." };
    const mime = m[1].toLowerCase();
    files.push({
      id: randId(),
      name: String(f.name || "파일").slice(0, 120),
      mime,
      isImage: mime.startsWith("image/"),
      dataB64: m[2],
    });
  }
  return { files };
}

// ── 용량 관리 ──
function prune(st) {
  if (st.messages.length > 600) {
    let excess = st.messages.length - 600;
    st.messages = st.messages.filter(m => {
      if (excess > 0 && m.read) { excess--; return false; }
      return true;
    });
    if (st.messages.length > 800) st.messages = st.messages.slice(-800);
  }
}

// ── API 처리 ──
function fail(msg, status = 400) { return { status, body: { ok: false, error: msg } }; }
function ok(obj) { return { status: 200, body: Object.assign({ ok: true }, obj) }; }

function unreadOf(st, actor) {
  return st.messages.filter(m => !m.read &&
    (actor.type === "teacher"
      ? (m.toType === "teacher" && Number(m.toId) === Number(actor.id))
      : (m.toType === "student" && Number(m.toId) === Number(actor.id))));
}

function postLikeCount(st, p) {
  const base = st.likes.filter(l => l.postId === p.id).length;
  return Math.max(0, base + (p.likeAdjust | 0));
}
function postView(st, p, actor) {
  const likes = st.likes.filter(l => l.postId === p.id);
  return {
    id: p.id, boardId: p.boardId, author: liveAuthor(st, p.author), text: p.text,
    files: p.files, isNotice: !!p.isNotice, locked: !!p.locked, createdAt: p.createdAt, editedAt: p.editedAt || null,
    likeCount: Math.max(0, likes.length + (p.likeAdjust | 0)),
    liked: likes.some(l => l.key === likeKey(actor)),
    canEdit: actor.type === "teacher" || sameAuthor(actor, p.author),
    comments: st.comments.filter(c => c.postId === p.id)
      .map(c => ({ id: c.id, author: liveAuthor(st, c.author), text: c.text, createdAt: c.createdAt })),
  };
}

function handleApi(st, path, method, d, version) {
  if (method !== "POST") return fail("없는 주소입니다.", 404);

  // ══════════ 로그인 ══════════
  if (path === "/api/login") {
    if (d.role === "teacher") {
      const t = findTeacher(st, { id: d.id, pw: d.pw });
      if (t) return ok({ id: t.id, name: t.name });
      return fail("아이디 또는 비밀번호가 맞지 않습니다.", 401);
    }
    const stu = authStudent(st, { classCode: d.classCode, number: d.number, pin: d.pin });
    if (stu) return ok({ id: stu.id, number: stu.number, name: stuName(stu) });
    return fail("학년-반, 번호, PIN을 다시 확인하세요.", 401);
  }

  // ══════════ 선생님 계정 만들기 (아직 로그인 전 — 새 반 만들기 또는 참여 코드로 합류) ══════════
  if (path === "/api/teacher/register") {
    const loginId = String(d.loginId || "").trim().slice(0, 30);
    const name = String(d.name || "").trim().slice(0, 20);
    const pw = String(d.pw || "").trim();
    if (!loginId || !name) return fail("아이디와 이름을 모두 채워 주세요.");
    if (pw.length < 4) return fail("비밀번호는 4자 이상이어야 해요.");
    if (st.teachers.some(t => t.loginId === loginId)) return fail("이미 쓰고 있는 아이디예요.", 409);

    let space;
    if (d.mode === "join") {
      const code = String(d.inviteCode || "").trim().toUpperCase();
      space = st.spaces.find(s => s.inviteCode === code);
      if (!space) return fail("참여 코드를 다시 확인해 주세요.", 404);
    } else {
      const className = String(d.className || "").trim().slice(0, 40) || "우리 반 아이디어 보드";
      const classCode = normClassCode(d.classCode).slice(0, 20);
      if (!classCode) return fail("학급 코드를 정해 주세요.");
      if (findSpaceByClassCode(st, classCode)) return fail("이 학급 코드는 이미 쓰고 있어요. 다른 코드로 정해 주세요.", 409);
      space = { id: nextId(st), classCode, className, inviteCode: genCode(8) };
      st.spaces.push(space);
    }
    const teacher = { id: nextId(st), spaceId: space.id, loginId, pw, name, createdAt: kst().datetime };
    st.teachers.push(teacher);
    return Object.assign(ok({ id: teacher.id, name: teacher.name, classCode: space.classCode, inviteCode: space.inviteCode }),
      { mutated: true });
  }

  const actor = getActor(st, d.auth);
  if (!actor) return fail("로그인이 필요합니다.", 401);
  const isTeacher = actor.type === "teacher";

  // ══════════ 홈 (게시판 목록) ══════════
  if (path === "/api/home") {
    const space = getSpace(st, actor.spaceId);
    if (!space) return fail("소속된 반을 찾을 수 없어요.", 404);
    const boards = sortedBoards(st, actor.spaceId).map(b => ({
      id: b.id, title: b.title, desc: b.desc, createdAt: b.createdAt,
      allowLikes: b.allowLikes !== false, allowComments: b.allowComments !== false,
      pinned: !!b.pinned,
      postCount: st.posts.filter(p => p.boardId === b.id && canSeePost(actor, p)).length,
    }));
    const spaceTeachers = st.teachers.filter(t => t.spaceId === actor.spaceId);
    const res = {
      className: space.className,
      me: { type: actor.type, id: actor.id, name: actor.name, number: actor.number,
        nick: isTeacher ? undefined : (st.students.find(s => s.id === actor.id).nick || "") },
      boards, unread: unreadOf(st, actor).length,
      // 이름·id만 (비밀번호 제외) — 학생이 쪽지 받을 선생님을 고를 때 사용
      teacherList: spaceTeachers.map(t => ({ id: t.id, name: t.name })),
    };
    if (isTeacher) {
      res.students = st.students.filter(s => s.spaceId === actor.spaceId && s.active)
        .map(s => ({ id: s.id, number: s.number, name: s.name, nick: s.nick || "", pin: s.pin }))
        .sort((a, b) => a.number - b.number);
      res.classCode = space.classCode;
      res.inviteCode = space.inviteCode; // 다른 선생님을 같은 반에 초대할 때 공유하는 코드
      // 선생님 계정 관리용 (교사에게만 비밀번호 포함) — 내 반 소속 선생님만
      res.teachers = spaceTeachers.map(t => ({ id: t.id, loginId: t.loginId, name: t.name, pw: t.pw }));
      res.isAdmin = isAdminTeacher(st, actor);
      res.coverFileId = space.coverFileId || null;  // 학급 대표 이미지(보고서 표지용)
    }
    return ok(res);
  }

  // ══════════ 게시판 글 목록 ══════════
  if (path === "/api/board") {
    const b = st.boards.find(x => x.id === Number(d.boardId));
    if (!b || b.spaceId !== actor.spaceId) return fail("없는 게시판입니다.", 404);
    const posts = st.posts.filter(p => p.boardId === b.id && canSeePost(actor, p))
      .sort((a, x) => (!!x.isNotice - !!a.isNotice) || (a.createdAt < x.createdAt ? 1 : -1) || (x.id - a.id))
      .map(p => postView(st, p, actor));
    return ok({
      board: { id: b.id, title: b.title, desc: b.desc, allowLikes: b.allowLikes !== false, allowComments: b.allowComments !== false },
      me: { type: actor.type, id: actor.id, name: actor.name },
      posts,
    });
  }

  // ══════════ 글 쓰기 ══════════
  if (path === "/api/post/create") {
    const b = findOwnBoard(st, actor, d.boardId);
    if (!b) return fail("없는 게시판입니다.", 404);
    const text = String(d.text || "").trim().slice(0, 3000);
    const pf = parseFiles(d.files);
    if (pf.error) return fail(pf.error);
    if (!text && pf.files.length === 0) return fail("내용을 쓰거나 사진·그림·파일을 붙여 주세요.");
    const post = {
      id: nextId(st), boardId: b.id,
      author: { type: actor.type, id: actor.id, name: actor.name },
      text,
      files: pf.files.map(f => ({ id: f.id, name: f.name, mime: f.mime, isImage: f.isImage })),
      isNotice: isTeacher && !!d.isNotice,
      likeAdjust: 0,
      createdAt: kst().datetime,
    };
    st.posts.push(post);
    return Object.assign(ok({ post: postView(st, post, actor) }),
      { mutated: true, saveFiles: pf.files });
  }

  // ══════════ 글 수정 (본인 또는 교사) ══════════
  if (path === "/api/post/update") {
    const p = findOwnPost(st, actor, d.postId);
    if (!p) return fail("없는 글입니다.", 404);
    if (!isTeacher && !sameAuthor(actor, p.author)) return fail("자기가 쓴 글만 고칠 수 있어요.", 403);
    const text = String(d.text || "").trim().slice(0, 3000);
    // 남길 기존 첨부(keepFileIds)만 유지, 나머지는 삭제. 새 첨부는 추가.
    const keep = Array.isArray(d.keepFileIds) ? d.keepFileIds.map(String) : p.files.map(f => f.id);
    const keptFiles = p.files.filter(f => keep.includes(String(f.id)));
    const removedFileIds = p.files.filter(f => !keep.includes(String(f.id))).map(f => f.id);
    const pf = parseFiles(d.files);
    if (pf.error) return fail(pf.error);
    if (keptFiles.length + pf.files.length > MAX_FILES) return fail("첨부는 " + MAX_FILES + "개까지예요.");
    if (!text && keptFiles.length === 0 && pf.files.length === 0)
      return fail("내용을 쓰거나 사진·그림·파일을 붙여 주세요.");
    p.text = text;
    p.files = keptFiles.concat(pf.files.map(f => ({ id: f.id, name: f.name, mime: f.mime, isImage: f.isImage })));
    p.editedAt = kst().datetime;
    return Object.assign(ok({ post: postView(st, p, actor) }),
      { mutated: true, saveFiles: pf.files, deleteFiles: removedFileIds });
  }

  // ══════════ 글 지우기 (본인 또는 교사) ══════════
  if (path === "/api/post/delete") {
    const p = findOwnPost(st, actor, d.postId);
    if (!p) return fail("없는 글입니다.", 404);
    if (!isTeacher && !sameAuthor(actor, p.author)) return fail("자기가 쓴 글만 지울 수 있어요.", 403);
    const fileIds = p.files.map(f => f.id);
    st.posts = st.posts.filter(x => x.id !== p.id);
    st.comments = st.comments.filter(c => c.postId !== p.id);
    st.likes = st.likes.filter(l => l.postId !== p.id);
    return Object.assign(ok({}), { mutated: true, deleteFiles: fileIds });
  }

  // ══════════ 공지 고정 (교사) ══════════
  if (path === "/api/post/notice") {
    if (!isTeacher) return fail("선생님만 할 수 있어요.", 403);
    const p = findOwnPost(st, actor, d.postId);
    if (!p) return fail("없는 글입니다.", 404);
    p.isNotice = !!d.isNotice;
    return Object.assign(ok({ isNotice: p.isNotice }), { mutated: true });
  }

  // ══════════ 글 잠그기 (교사) — 잠근 글은 선생님만 보임 ══════════
  if (path === "/api/post/lock") {
    if (!isTeacher) return fail("선생님만 할 수 있어요.", 403);
    const p = findOwnPost(st, actor, d.postId);
    if (!p) return fail("없는 글입니다.", 404);
    p.locked = !!d.locked;
    return Object.assign(ok({ locked: p.locked }), { mutated: true });
  }

  // ══════════ 댓글 ══════════
  if (path === "/api/comment/create") {
    const p = findOwnPost(st, actor, d.postId);
    if (!p) return fail("없는 글입니다.", 404);
    const cb = st.boards.find(x => x.id === p.boardId);
    if (cb && cb.allowComments === false) return fail("이 게시판은 댓글을 쓸 수 없어요.", 403);
    const text = String(d.text || "").trim().slice(0, 500);
    if (!text) return fail("댓글 내용을 써 주세요.");
    const c = {
      id: nextId(st), postId: p.id,
      author: { type: actor.type, id: actor.id, name: actor.name },
      text, createdAt: kst().datetime,
    };
    st.comments.push(c);
    return Object.assign(ok({ comment: c }), { mutated: true });
  }
  if (path === "/api/comment/delete") {
    const c = st.comments.find(x => x.id === Number(d.commentId));
    if (!c || !findOwnPost(st, actor, c.postId)) return fail("없는 댓글입니다.", 404);
    if (!isTeacher && !sameAuthor(actor, c.author)) return fail("자기가 쓴 댓글만 지울 수 있어요.", 403);
    st.comments = st.comments.filter(x => x.id !== c.id);
    return Object.assign(ok({}), { mutated: true });
  }

  // ══════════ 좋아요 ══════════
  if (path === "/api/like/toggle") {
    const p = findOwnPost(st, actor, d.postId);
    if (!p) return fail("없는 글입니다.", 404);
    const lb = st.boards.find(x => x.id === p.boardId);
    if (lb && lb.allowLikes === false) return fail("이 게시판은 좋아요를 쓸 수 없어요.", 403);
    if (p.author.type === "teacher") return fail("선생님이 쓴 글에는 좋아요를 누를 수 없어요.", 403);
    const key = likeKey(actor);
    const has = st.likes.some(l => l.postId === p.id && l.key === key);
    if (has) st.likes = st.likes.filter(l => !(l.postId === p.id && l.key === key));
    else st.likes.push({ postId: p.id, key });
    return Object.assign(ok({
      liked: !has,
      likeCount: postLikeCount(st, p),
    }), { mutated: true });
  }
  // 교사 전용: 좋아요 수를 직접 올리거나 내림 (delta = +1 / -1)
  if (path === "/api/like/adjust") {
    if (!isTeacher) return fail("선생님만 할 수 있어요.", 403);
    const p = findOwnPost(st, actor, d.postId);
    if (!p) return fail("없는 글입니다.", 404);
    const lb = st.boards.find(x => x.id === p.boardId);
    if (lb && lb.allowLikes === false) return fail("이 게시판은 좋아요를 쓸 수 없어요.", 403);
    const delta = Number(d.delta) > 0 ? 1 : -1;
    // 내려서 총합이 0 밑으로 가지 않게 (표시 개수는 항상 0 이상)
    if (delta < 0 && postLikeCount(st, p) <= 0) return ok({ likeCount: 0 });
    p.likeAdjust = (p.likeAdjust | 0) + delta;
    return Object.assign(ok({ likeCount: postLikeCount(st, p) }), { mutated: true });
  }

  // ══════════ 쪽지 ══════════
  if (path === "/api/msg/send") {
    const text = String(d.text || "").trim().slice(0, 1000);
    if (!text) return fail("쪽지 내용을 써 주세요.");
    const from = { type: actor.type, id: actor.id, name: actor.name };
    const now = kst().datetime;
    if (isTeacher) {
      if (d.to === "all") {
        const targets = st.students.filter(s => s.spaceId === actor.spaceId && s.active);
        if (targets.length === 0) return fail("등록된 학생이 없어요.");
        for (const s of targets)
          st.messages.push({ id: nextId(st), from, toType: "student", toId: s.id, text, createdAt: now, read: false });
      } else {
        const s = st.students.find(x => x.id === Number(d.to) && x.spaceId === actor.spaceId && x.active);
        if (!s) return fail("받을 학생을 찾을 수 없어요.", 404);
        st.messages.push({ id: nextId(st), from, toType: "student", toId: s.id, text, createdAt: now, read: false });
      }
    } else {
      // 학생 → 선생님. 받는 사람은 반드시 같은 반 선생님(학생끼리, 다른 반 선생님에게 쪽지 불가).
      // 선생님이 여러 명이면 고른 선생님, 지정이 없거나 잘못됐고 선생님이 한 명뿐이면 그 선생님에게 자동 전송
      const spaceTeachers = st.teachers.filter(t => t.spaceId === actor.spaceId);
      let target = null;
      if (d.to) target = spaceTeachers.find(t => t.id === Number(d.to));
      if (!target && spaceTeachers.length === 1) target = spaceTeachers[0];
      if (!target) return fail("쪽지를 보낼 선생님을 골라 주세요.", 400);
      st.messages.push({ id: nextId(st), from, toType: "teacher", toId: target.id, text, createdAt: now, read: false });
    }
    return Object.assign(ok({}), { mutated: true });
  }
  if (path === "/api/msg/list") {
    const teacherName = id => (st.teachers.find(t => t.id === Number(id)) || { name: "선생님" }).name;
    const toName = m => m.toType === "teacher" ? teacherName(m.toId)
      : (s => s ? stuName(s) : "?")(st.students.find(s => s.id === Number(m.toId)));
    const receivedBy = m => actor.type === "teacher"
      ? (m.toType === "teacher" && Number(m.toId) === Number(actor.id))
      : (m.toType === "student" && Number(m.toId) === Number(actor.id));
    const sentBy = m => m.from.type === actor.type && Number(m.from.id) === Number(actor.id);
    const mine = st.messages.filter(m => receivedBy(m) || sentBy(m))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1) || (b.id - a.id))
      .slice(0, 200)
      .map(m => ({
        id: m.id, from: liveAuthor(st, m.from), toType: m.toType, toId: m.toId, toName: toName(m),
        text: m.text, createdAt: m.createdAt, read: !!m.read,
        received: receivedBy(m),
      }));
    return ok({ messages: mine });
  }
  if (path === "/api/msg/read") {
    const ids = Array.isArray(d.ids) ? d.ids.map(Number) : [];
    let changed = false;
    for (const m of st.messages) {
      const isMine = actor.type === "teacher"
        ? (m.toType === "teacher" && Number(m.toId) === Number(actor.id))
        : (m.toType === "student" && Number(m.toId) === Number(actor.id));
      if (isMine && !m.read && ids.includes(m.id)) { m.read = true; changed = true; }
    }
    if (!changed) return ok({});
    return Object.assign(ok({}), { mutated: true });
  }
  // 새 쪽지 확인 (학생·교사 화면이 주기적으로 호출 → 팝업 표시)
  if (path === "/api/poll") {
    const unread = unreadOf(st, actor)
      .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
      .slice(0, 10)
      .map(m => ({ id: m.id, from: liveAuthor(st, m.from), text: m.text, createdAt: m.createdAt }));
    return ok({ unread: unreadOf(st, actor).length, messages: unread });
  }
  // 실시간 새로고침용 가벼운 신호.
  //  v  = 데이터 버전(글·댓글·좋아요 등 무엇이든 바뀌면 1 올라감) → 화면이 이 값만 보고
  //       달라졌을 때만 실제 내용을 다시 받아 간다. 응답이 작아 자주 불러도 부담이 적다.
  if (path === "/api/ping") {
    const un = unreadOf(st, actor);
    const messages = un
      .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
      .slice(0, 10)
      .map(m => ({ id: m.id, from: liveAuthor(st, m.from), text: m.text, createdAt: m.createdAt }));
    return ok({ v: version | 0, unread: un.length, messages });
  }

  // ══════════ 학생 닉네임 바꾸기 (학생 본인) ══════════
  if (path === "/api/student/nick") {
    if (actor.type !== "student") return fail("학생만 닉네임을 바꿀 수 있어요.", 403);
    const nick = String(d.nick || "").replace(/\s+/g, " ").trim();
    if (nick.length > 12) return fail("닉네임은 12자까지 쓸 수 있어요.");
    const me = st.students.find(s => s.id === actor.id);
    if ((me.nick || "") === nick) return ok({ name: stuName(me), nick });
    me.nick = nick;
    return Object.assign(ok({ name: stuName(me), nick }), { mutated: true });
  }

  // ══════════ 교사 전용 ══════════
  if (path.startsWith("/api/teacher/")) {
    if (!isTeacher) return fail("선생님만 할 수 있어요.", 403);

    if (path === "/api/teacher/board/create") {
      const title = String(d.title || "").trim().slice(0, 60);
      if (!title) return fail("게시판 이름을 써 주세요.");
      const mine = st.boards.filter(x => x.spaceId === actor.spaceId);
      const maxOrder = mine.reduce((m, x) => Math.max(m, x.sortOrder | 0), 0);
      const b = {
        id: nextId(st), spaceId: actor.spaceId, title, desc: String(d.desc || "").trim().slice(0, 200),
        allowLikes: d.allowLikes !== false, allowComments: d.allowComments !== false,
        pinned: false, sortOrder: maxOrder + 10,   // 새 게시판은 맨 뒤에
        createdAt: kst().datetime,
      };
      st.boards.push(b);
      return Object.assign(ok({ board: b }), { mutated: true });
    }
    if (path === "/api/teacher/board/update") {
      const b = findOwnBoard(st, actor, d.boardId);
      if (!b) return fail("없는 게시판입니다.", 404);
      const title = String(d.title || "").trim().slice(0, 60);
      if (!title) return fail("게시판 이름을 써 주세요.");
      b.title = title;
      b.desc = String(d.desc || "").trim().slice(0, 200);
      b.allowLikes = d.allowLikes !== false;
      b.allowComments = d.allowComments !== false;
      return Object.assign(ok({}), { mutated: true });
    }
    // 게시판 고정하기 / 풀기 — 고정하면 홈 화면 맨 앞에 붙는다
    if (path === "/api/teacher/board/pin") {
      const b = findOwnBoard(st, actor, d.boardId);
      if (!b) return fail("없는 게시판입니다.", 404);
      const pin = !!d.pinned;
      if (pin && !b.pinned) {
        // 고정하면 맨 앞으로 (고정을 풀면 그 자리 그대로 일반 목록 맨 앞에 남는다)
        const minOrder = st.boards.filter(x => x.spaceId === actor.spaceId)
          .reduce((m, x) => Math.min(m, x.sortOrder | 0), 0);
        b.sortOrder = minOrder - 10;
      }
      b.pinned = pin;
      return Object.assign(ok({ pinned: b.pinned }), { mutated: true });
    }
    // 게시판 순서 바꾸기 — 화면에 보이는 차례대로 id 목록을 받는다
    if (path === "/api/teacher/board/reorder") {
      if (!Array.isArray(d.orderedIds)) return fail("순서 목록이 올바르지 않아요.");
      const mine = st.boards.filter(x => x.spaceId === actor.spaceId);
      const byId = new Map(mine.map(b => [b.id, b]));
      const seen = new Set();
      let n = 0;
      for (const raw of d.orderedIds) {
        const b = byId.get(Number(raw));
        if (!b) return fail("내 반 게시판이 아니에요.", 403);
        if (seen.has(b.id)) return fail("순서 목록에 같은 게시판이 두 번 있어요.");
        seen.add(b.id);
        b.sortOrder = ++n * 10;
      }
      // 목록에 안 들어온 게시판(다른 선생님이 방금 만든 것 등)은 뒤로 밀어 둔다
      for (const b of mine) if (!seen.has(b.id)) b.sortOrder = ++n * 10;
      return Object.assign(ok({}), { mutated: true });
    }
    if (path === "/api/teacher/board/delete") {
      const b = findOwnBoard(st, actor, d.boardId);
      if (!b) return fail("없는 게시판입니다.", 404);
      const posts = st.posts.filter(p => p.boardId === b.id);
      const fileIds = [];
      for (const p of posts) for (const f of p.files) fileIds.push(f.id);
      const postIds = new Set(posts.map(p => p.id));
      st.boards = st.boards.filter(x => x.id !== b.id);
      st.posts = st.posts.filter(p => p.boardId !== b.id);
      st.comments = st.comments.filter(c => !postIds.has(c.postId));
      st.likes = st.likes.filter(l => !postIds.has(l.postId));
      return Object.assign(ok({}), { mutated: true, deleteFiles: fileIds });
    }

    // 학생 명단 일괄 저장 (내 반 학생만 전달된 목록으로 교체, 다른 반 학생은 그대로 둠)
    if (path === "/api/teacher/students/save") {
      if (!Array.isArray(d.students)) return fail("목록이 올바르지 않아요.");
      const seen = new Set();
      const next = [];
      for (const s of d.students) {
        const number = Number(s.number);
        const name = String(s.name || "").trim().slice(0, 20);  // 이름은 선택(비우면 "N번" 또는 학생 닉네임으로 보임)
        const pin = String(s.pin || "").trim();
        if (!number || number < 1) return fail("번호를 채워 주세요.");
        if (!/^\d{4}$/.test(pin)) return fail(number + "번: PIN은 숫자 4자리여야 해요.");
        if (seen.has(number)) return fail("번호 " + number + "가 겹쳐요.");
        seen.add(number);
        // 기존 학생의 id 가 들어오면 반드시 내 반 소속인지 확인(다른 반 학생 id 도용 방지)
        let id = null, nick = "";
        if (s.id) {
          const existing = st.students.find(x => x.id === Number(s.id));
          if (!existing || existing.spaceId !== actor.spaceId) return fail("잘못된 학생 정보예요.", 403);
          id = existing.id;
          // 닉네임은 학생이 정한 것을 그대로 둠(선생님 화면을 연 사이 바뀌었어도 덮어쓰지 않게). clearNick 일 때만 지움
          nick = s.clearNick ? "" : (existing.nick || "");
        }
        next.push({ id: id || nextId(st), spaceId: actor.spaceId, number, name, nick, pin, active: true });
      }
      st.students = st.students.filter(x => x.spaceId !== actor.spaceId)
        .concat(next.sort((a, b) => a.number - b.number));
      return Object.assign(ok({ count: next.length }), { mutated: true });
    }

    // 학급 대표 이미지 올리기/지우기 — 포트폴리오(보고서) 표지 가운데에 크게 들어감
    if (path === "/api/teacher/cover/save") {
      const space = getSpace(st, actor.spaceId);
      const old = space.coverFileId || null;
      if (!d.data) {
        if (!old) return ok({ coverFileId: null });
        space.coverFileId = null;
        return Object.assign(ok({ coverFileId: null }), { mutated: true, deleteFiles: [old] });
      }
      const pf = parseFiles([{ name: "학급대표이미지.jpg", data: d.data }]);
      if (pf.error) return fail(pf.error);
      if (!pf.files[0].isImage) return fail("사진(이미지) 파일만 올릴 수 있어요.");
      space.coverFileId = pf.files[0].id;
      return Object.assign(ok({ coverFileId: space.coverFileId }),
        { mutated: true, saveFiles: pf.files, deleteFiles: old ? [old] : [] });
    }

    // 학생 포트폴리오: 한 학생이 올린 공개 글을 게시판별로 모아서 반환
    //  (선생님이 잠근 글과 그 글에 달린 댓글은 빼고, 지워진 게시판의 글도 뺌)
    if (path === "/api/teacher/portfolio") {
      const stu = st.students.find(s => s.id === Number(d.studentId));
      if (!stu || stu.spaceId !== actor.spaceId) return fail("학생을 찾을 수 없어요.", 404);
      const space = getSpace(st, actor.spaceId);
      const boards = st.boards.filter(b => b.spaceId === actor.spaceId);
      const boardById = new Map(boards.map(b => [b.id, b]));
      const isMe = a => a && a.type === "student" && Number(a.id) === Number(stu.id);
      const openPost = p => p && !p.locked && boardById.has(p.boardId);
      // 이 학생이 쓴 공개 글 (오래된 → 최신)
      const posts = st.posts.filter(p => isMe(p.author) && openPost(p))
        .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id - b.id))
        .map(p => ({
          id: p.id, boardId: p.boardId, boardTitle: boardById.get(p.boardId).title,
          text: p.text, files: p.files, isNotice: !!p.isNotice, createdAt: p.createdAt, editedAt: p.editedAt || null,
          likeCount: postLikeCount(st, p),
          comments: st.comments.filter(c => c.postId === p.id)
            .map(c => ({ author: liveAuthor(st, c.author), text: c.text, createdAt: c.createdAt })),
        }));
      // 게시판별 묶음 — 게시판을 만든 순서(= 수업 순서)대로, 이 학생 글이 있는 게시판만
      const sections = boards.slice().sort((a, b) => a.id - b.id)
        .map(b => ({ boardId: b.id, boardTitle: b.title, boardDesc: b.desc || "", posts: posts.filter(p => p.boardId === b.id) }))
        .filter(s => s.posts.length);
      // 이 학생이 남긴 댓글 (공개 글에 단 것만)
      const comments = st.comments.filter(c => isMe(c.author))
        .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))
        .map(c => ({ c, p: st.posts.find(x => x.id === c.postId) }))
        .filter(x => openPost(x.p))
        .map(({ c, p }) => ({
          text: c.text, createdAt: c.createdAt,
          onBoard: boardById.get(p.boardId).title,
          onPost: p.text ? p.text.slice(0, 40) : "(사진/파일 글)",
        }));
      const fileCount = posts.reduce((n, p) => n + p.files.length, 0);
      const likeTotal = posts.reduce((n, p) => n + p.likeCount, 0);
      const receivedComments = posts.reduce((n, p) => n + p.comments.filter(c => !isMe(c.author)).length, 0);
      // 학번: 학급 코드가 "6-4" 꼴이면 6402 처럼(학년·반·두 자리 번호)
      const m = normClassCode(space.classCode).match(/^(\d+)-(\d+)$/);
      const studentCode = m ? m[1] + m[2] + String(stu.number).padStart(2, "0") : String(stu.number);
      return ok({
        className: space.className,
        classCode: space.classCode,
        coverFileId: space.coverFileId || null,
        teachers: st.teachers.filter(t => t.spaceId === actor.spaceId).map(t => t.name),
        student: { id: stu.id, number: stu.number, name: stuName(stu), realName: stu.name || "", code: studentCode },
        posts, sections, comments,
        stats: { postCount: posts.length, fileCount, likeTotal, commentCount: comments.length, receivedComments },
        generatedAt: kst().datetime,
      });
    }

    // 관리자 전용: 서비스에 만들어진 모든 선생님 계정(비밀번호 제외)과 반별 현황
    if (path === "/api/teacher/admin/teachers") {
      if (!isAdminTeacher(st, actor)) return fail("관리자만 볼 수 있어요.", 403);
      const list = st.teachers.map(t => {
        const sp = getSpace(st, t.spaceId) || {};
        const boardIds = new Set(st.boards.filter(b => b.spaceId === t.spaceId).map(b => b.id));
        const spacePosts = st.posts.filter(p => boardIds.has(p.boardId));
        const postIds = new Set(spacePosts.map(p => p.id));
        // 마지막 활동 = 그 반에서 가장 최근에 올라온 글·댓글 시각 (안 쓰는 계정 고를 때 참고)
        let lastActive = "";
        for (const p of spacePosts) if (p.createdAt > lastActive) lastActive = p.createdAt;
        for (const c of st.comments) if (postIds.has(c.postId) && c.createdAt > lastActive) lastActive = c.createdAt;
        return {
          id: t.id, name: t.name, loginId: t.loginId, createdAt: t.createdAt || null,
          classCode: sp.classCode || "", className: sp.className || "",
          studentCount: st.students.filter(s => s.spaceId === t.spaceId && s.active).length,
          boardCount: boardIds.size,
          postCount: spacePosts.length,
          lastActive: lastActive || null,
          // 이 선생님이 반에 혼자면, 지울 때 반 전체(학생·게시판·글)가 함께 지워짐
          aloneInClass: st.teachers.filter(x => x.spaceId === t.spaceId).length === 1,
          isAdmin: t.loginId === ADMIN_LOGIN_ID,
        };
      }).sort((a, b) => String(a.classCode).localeCompare(String(b.classCode), "ko", { numeric: true }) || a.id - b.id);
      return ok({ teachers: list, spaceCount: st.spaces.length });
    }

    // 관리자 전용: 안 쓰는 선생님 계정 지우기
    //  - 같은 반에 다른 선생님이 남아 있으면 계정만 지움(반·학생·글은 그대로)
    //  - 반에 혼자 있던 선생님이면 그 반 전체(학생·게시판·글·댓글·좋아요·쪽지·첨부 파일)도 함께 지움
    if (path === "/api/teacher/admin/teacher/delete") {
      if (!isAdminTeacher(st, actor)) return fail("관리자만 지울 수 있어요.", 403);
      const t = st.teachers.find(x => x.id === Number(d.teacherId));
      if (!t) return fail("없는 선생님 계정이에요.", 404);
      if (t.id === actor.id || t.loginId === ADMIN_LOGIN_ID) return fail("관리자 계정은 지울 수 없어요.", 400);
      const sid = t.spaceId;
      const others = st.teachers.filter(x => x.spaceId === sid && x.id !== t.id);
      const isT = a => a && a.type === "teacher" && Number(a.id) === t.id;
      st.teachers = st.teachers.filter(x => x.id !== t.id);
      st.likes = st.likes.filter(l => l.key !== "t" + t.id);
      st.messages = st.messages.filter(m => !isT(m.from) && !(m.toType === "teacher" && Number(m.toId) === t.id));
      if (others.length) return Object.assign(ok({ removedClass: false }), { mutated: true });

      const boardIds = new Set(st.boards.filter(b => b.spaceId === sid).map(b => b.id));
      const posts = st.posts.filter(p => boardIds.has(p.boardId));
      const postIds = new Set(posts.map(p => p.id));
      const fileIds = [];
      for (const p of posts) for (const f of p.files) fileIds.push(f.id);
      const sp = getSpace(st, sid);
      if (sp && sp.coverFileId) fileIds.push(sp.coverFileId);
      const stuIds = new Set(st.students.filter(s => s.spaceId === sid).map(s => s.id));
      const isStu = a => a && a.type === "student" && stuIds.has(Number(a.id));
      st.boards = st.boards.filter(b => b.spaceId !== sid);
      st.posts = st.posts.filter(p => !postIds.has(p.id));
      st.comments = st.comments.filter(c => !postIds.has(c.postId));
      st.likes = st.likes.filter(l => !postIds.has(l.postId));
      st.messages = st.messages.filter(m => !isStu(m.from) && !(m.toType === "student" && stuIds.has(Number(m.toId))));
      st.students = st.students.filter(s => s.spaceId !== sid);
      st.spaces = st.spaces.filter(s => s.id !== sid);
      return Object.assign(ok({ removedClass: true, posts: posts.length, students: stuIds.size }),
        { mutated: true, deleteFiles: fileIds });
    }

    // 선생님 계정 명단 일괄 저장 — 내 반 소속 선생님만 교체(다른 반 선생님은 안 건드림)
    if (path === "/api/teacher/teachers/save") {
      if (!Array.isArray(d.teachers)) return fail("목록이 올바르지 않아요.");
      const others = st.teachers.filter(t => t.spaceId !== actor.spaceId);
      const seenIds = new Set();
      const next = [];
      for (const t of d.teachers) {
        const loginId = String(t.loginId || "").trim().slice(0, 30);
        const name = String(t.name || "").trim().slice(0, 20);
        const pw = String(t.pw || "").trim();
        if (!loginId || !name) return fail("아이디와 이름을 모두 채워 주세요.");
        if (pw.length < 4) return fail(name + " 선생님: 비밀번호는 4자 이상이어야 해요.");
        // 아이디는 전체 서비스에서 유일해야 함(로그인할 때 반 구분 없이 아이디+비번만 확인하므로)
        const dup = others.find(o => o.loginId === loginId) ||
          next.find(o => o.loginId === loginId);
        if (dup) return fail("아이디 '" + loginId + "'는 이미 다른 곳에서 쓰고 있어요.", 409);
        const id = t.id ? Number(t.id) : nextId(st);
        seenIds.add(id);
        const old = st.teachers.find(o => o.id === id);
        next.push({ id, spaceId: actor.spaceId, loginId, pw, name, createdAt: (old && old.createdAt) || kst().datetime });
      }
      if (next.length === 0) return fail("선생님은 최소 한 명은 있어야 해요.");
      if (!seenIds.has(actor.id)) return fail("본인 계정은 목록에서 지울 수 없어요.", 400);
      st.teachers = others.concat(next);
      return Object.assign(ok({ count: next.length }), { mutated: true });
    }

    // 우리 반 만들기: 참여 코드를 발급해 다른 선생님을 초대할 수 있음
    if (path === "/api/teacher/settings/save") {
      const classCode = normClassCode(d.classCode).slice(0, 20);
      const className = String(d.className || "").trim().slice(0, 40);
      if (!classCode || !className) return fail("학급 코드와 이름을 채워 주세요.");
      const dup = st.spaces.find(s => s.id !== actor.spaceId && normClassCode(s.classCode) === classCode);
      if (dup) return fail("이 학급 코드는 다른 반에서 이미 쓰고 있어요.", 409);
      const space = getSpace(st, actor.spaceId);
      space.classCode = classCode;
      space.className = className;
      if (d.newPw) {
        const pw = String(d.newPw).trim();
        if (pw.length < 4) return fail("새 비밀번호는 4자 이상이어야 해요.");
        const me = st.teachers.find(t => t.id === actor.id);  // 지금 로그인한 선생님 본인 비밀번호
        if (me) me.pw = pw;
      }
      return Object.assign(ok({}), { mutated: true });
    }
  }

  return fail("없는 주소입니다.", 404);
}

// ── D1 저장 (버전 잠금: 동시에 여러 명이 써도 기록이 사라지지 않음) ──
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS board_state (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL, data TEXT NOT NULL)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS board_files (id TEXT PRIMARY KEY, name TEXT, mime TEXT, data TEXT NOT NULL)").run();
  schemaReady = true;
}
async function loadState(db) {
  const row = await db.prepare("SELECT version, data FROM board_state WHERE id = 1").first();
  if (!row) return { version: 0, state: defaultState() };
  return { version: row.version, state: migrate(JSON.parse(row.data)) };
}
async function saveState(db, version, state) {
  prune(state);
  const json = JSON.stringify(state);
  if (version === 0) {
    try {
      await db.prepare("INSERT INTO board_state (id, version, data) VALUES (1, 1, ?)").bind(json).run();
      return true;
    } catch (e) { return false; }
  }
  const r = await db.prepare("UPDATE board_state SET version = version + 1, data = ? WHERE id = 1 AND version = ?").bind(json, version).run();
  return r.meta && r.meta.changes === 1;
}

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = decodeURIComponent(url.pathname);
    const method = request.method;

    // ── 정적 화면 ──
    if (method === "GET" || method === "HEAD") {
      if (path === "/" || path === "/index.html" || path === "/teacher.html")
        return new Response(APP_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
      if (ICONS[path]) {
        const bytes = Uint8Array.from(atob(ICONS[path]), c => c.charCodeAt(0));
        return new Response(bytes, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
      }
      if (path === "/manifest.webmanifest")
        return new Response(MANIFEST, { headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
      if (path === "/mascot.png") {
        const bytes = Uint8Array.from(atob(MASCOT_PNG_B64), c => c.charCodeAt(0));
        return new Response(bytes, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000, immutable" } });
      }
    }

    // ── 첨부 파일 내려주기 (주소는 무작위 24자리라 추측 불가) ──
    if (method === "GET" && path.startsWith("/api/file/")) {
      try {
        await ensureSchema(env.DB);
        const id = path.slice("/api/file/".length);
        const row = await env.DB.prepare("SELECT name, mime, data FROM board_files WHERE id = ?").bind(id).first();
        if (!row) return new Response("404", { status: 404 });
        const bytes = Uint8Array.from(atob(row.data), c => c.charCodeAt(0));
        const headers = {
          "Content-Type": row.mime || "application/octet-stream",
          "Cache-Control": "public, max-age=31536000, immutable",
        };
        if (!(row.mime || "").startsWith("image/"))
          headers["Content-Disposition"] = "attachment; filename*=UTF-8''" + encodeURIComponent(row.name || "file");
        return new Response(bytes, { headers });
      } catch (e) {
        return new Response("파일 오류", { status: 500 });
      }
    }

    if (!path.startsWith("/api/")) return new Response("404", { status: 404 });

    let d = {};
    if (method === "POST") {
      try { d = await request.json(); } catch (e) { d = {}; }
    }

    try {
      await ensureSchema(env.DB);
      // 버전 충돌 시 다시 읽어 재시도 (최대 5회)
      for (let attempt = 0; attempt < 5; attempt++) {
        const { version, state } = await loadState(env.DB);
        const r = handleApi(state, path, method, d, version);
        if (!r.mutated) return jsonResponse(r.body, r.status);
        if (await saveState(env.DB, version, state)) {
          // 상태 저장 성공 후 첨부 파일 반영 (재시도마다 id가 새로 나므로 마지막 것만 사용)
          if (r.saveFiles)
            for (const f of r.saveFiles)
              await env.DB.prepare("INSERT INTO board_files (id, name, mime, data) VALUES (?, ?, ?, ?)")
                .bind(f.id, f.name, f.mime, f.dataB64).run();
          if (r.deleteFiles)
            for (const id of r.deleteFiles)
              await env.DB.prepare("DELETE FROM board_files WHERE id = ?").bind(id).run();
          return jsonResponse(r.body, r.status);
        }
      }
      return jsonResponse({ ok: false, error: "저장이 겹쳤어요. 다시 시도해 주세요." }, 503);
    } catch (e) {
      return jsonResponse({ ok: false, error: "서버 오류: " + (e && e.message ? e.message : e) }, 500);
    }
  },
};
