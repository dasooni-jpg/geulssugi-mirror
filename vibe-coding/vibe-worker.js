/*
 * 바이브코딩 놀이터 — 온라인 주소로 열기 (Cloudflare Worker)
 * ──────────────────────────────────────────────────────────
 * 화면 하나짜리 정적 앱이라 서버가 하는 일은 화면(HTML)을 내려 주는 것뿐임.
 * 데이터베이스·비밀키·설정이 필요 없음. 학생 정보를 받지도 저장하지도 않음.
 *
 * ※ 이 파일은 build-vibe-cloudflare.mjs 가 만든 자동 생성본임.
 *    화면(index.html, *.js)을 고친 뒤에는 빌드 스크립트를 다시 실행할 것.
 *
 * 올리는 법 (Cloudflare 대시보드에서 한 번만):
 *  1. Workers & Pages → Create → Worker 만들기 (이름 예: vibe-coding)
 *  2. 이 파일 내용을 그대로 붙여넣고 Deploy
 *  3. 끝. 주소는 https://vibe-coding.<계정이름>.workers.dev
 */

const APP_HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="theme-color" content="#7c6cf0" />
<title>바이브코딩 놀이터 — 말로 만드는 게임</title>
<style>
  :root{
    --bg:#f5f3ff; --card:#ffffff; --ink:#2d2a45; --muted:#7b7894;
    --brand:#7c6cf0; --brand-d:#5b49d6; --brand-l:#f1eeff;
    --green:#16a34a; --green-bg:#dcfce7;
    --orange:#ea8a0c; --orange-bg:#fff1d6;
    --red:#dc2626; --red-bg:#fee2e2;
    --gray-bg:#f1f5f9;
    --line:#e7e4f5; --radius:20px; --shadow:0 8px 28px rgba(91,73,214,.10);
  }
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  html,body{margin:0}
  body{font-family:"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.5;-webkit-font-smoothing:antialiased;word-break:keep-all}
  button,textarea,input,select{font-family:inherit}
  .app{max-width:1240px;margin:0 auto;padding:12px 16px 40px}

  /* 머리 */
  header.top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:4px 0 12px}
  .mascot{width:48px;height:48px;object-fit:contain}
  .title h1{margin:0;font-size:21px;font-weight:900;letter-spacing:-.5px}
  .title p{margin:0;font-size:12.5px;color:var(--muted)}
  nav.tabs{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
  .tab{border:none;background:#fff;color:var(--muted);font-weight:800;font-size:14.5px;padding:10px 14px;border-radius:14px;cursor:pointer;box-shadow:0 2px 8px rgba(91,73,214,.06)}
  .tab.on{background:var(--brand);color:#fff;box-shadow:0 6px 16px rgba(124,108,240,.35)}
  .view{display:none}
  .view.on{display:block;animation:fade .25s}
  @keyframes fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}

  .panel{background:var(--card);border-radius:var(--radius);box-shadow:var(--shadow);padding:16px}
  .btn{border:none;border-radius:14px;padding:11px 18px;font-size:15px;font-weight:800;cursor:pointer;transition:.12s;display:inline-flex;align-items:center;gap:6px;justify-content:center}
  .btn:active{transform:scale(.97)}
  .btn.primary{background:linear-gradient(135deg,var(--brand),var(--brand-d));color:#fff;box-shadow:0 6px 16px rgba(124,108,240,.35)}
  .btn.ghost{background:var(--brand-l);color:var(--brand-d)}
  .btn.light{background:#fff;color:var(--ink);border:2px solid var(--line)}
  .btn.sm{padding:8px 12px;font-size:13.5px;border-radius:12px}
  .btn:disabled{opacity:.5;cursor:default}
  .muted{color:var(--muted)}
  .small{font-size:13px}

  /* 만들기 화면 */
  .make-grid{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:16px;align-items:start}
  @media (max-width:900px){.make-grid{grid-template-columns:1fr}}
  .chat-panel{display:flex;flex-direction:column;gap:10px}
  .chat-head{display:flex;align-items:center;gap:8px;font-weight:900}
  .chat-head .sub{font-weight:600;font-size:12.5px;color:var(--muted)}
  .chat{min-height:160px;max-height:440px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:4px 2px;scroll-behavior:smooth}
  .msg{max-width:92%;padding:10px 13px;border-radius:16px;font-size:14.5px;white-space:pre-wrap}
  .msg.me{align-self:flex-end;background:var(--brand);color:#fff;border-bottom-right-radius:4px}
  .msg.me .vtag{display:inline-block;background:rgba(255,255,255,.25);border-radius:8px;padding:0 6px;margin-right:6px;font-size:12px;font-weight:800}
  .msg.ai{align-self:flex-start;background:#f7f6fd;border:1.5px solid var(--line);border-bottom-left-radius:4px;white-space:normal}
  .msg.ai .who{font-weight:900;font-size:13px;color:var(--brand-d);margin-bottom:4px}
  .msg.ai .line{font-size:13.5px;padding:2px 0;animation:fade .2s}
  .msg.ai .line.ok{color:#166534}
  .msg.ai .line.guess{color:#9a5b00}
  .msg.ai .line.warn{color:#b45309}
  .msg.ai .line.bad{color:var(--red)}
  .msg.ai .done{margin-top:8px;padding-top:8px;border-top:1.5px dashed var(--line)}
  .msg.ai .done b{color:var(--brand-d)}
  .msg.ai .tipbox{margin-top:6px;background:#fff;border-radius:12px;padding:8px 10px;font-size:13px;border:1.5px solid #e9e5ff}
  .msg.ai .skip{float:right;border:none;background:none;color:var(--muted);font-size:12px;cursor:pointer;font-weight:700}
  .welcome{background:linear-gradient(135deg,#f1eeff,#fdf2ff);border-radius:16px;padding:12px 14px;font-size:14px}
  .welcome b{color:var(--brand-d)}

  .composer{border-top:1.5px solid var(--line);padding-top:10px;display:flex;flex-direction:column;gap:8px}
  .seg{display:flex;background:var(--gray-bg);border-radius:12px;padding:3px;gap:3px}
  .seg button{flex:1;border:none;background:none;padding:8px 6px;border-radius:10px;font-weight:800;font-size:13.5px;color:var(--muted);cursor:pointer}
  .seg button.on{background:#fff;color:var(--brand-d);box-shadow:0 2px 6px rgba(0,0,0,.08)}
  .seg button:disabled{opacity:.45;cursor:default}
  textarea.prompt{width:100%;min-height:96px;resize:vertical;border:2px solid var(--line);border-radius:14px;padding:11px 13px;font-size:16px;line-height:1.55;color:var(--ink);background:#fff}
  textarea.prompt:focus{outline:none;border-color:var(--brand)}
  .live{display:flex;flex-wrap:wrap;gap:5px}
  .chip{display:inline-flex;align-items:center;gap:3px;border-radius:999px;padding:3px 9px;font-size:12.5px;font-weight:800;background:var(--gray-bg);color:#94a3b8;border:1.5px solid transparent;transition:.2s}
  .chip.ok{background:var(--green-bg);color:var(--green);border-color:#86efac}
  .chip.guess{background:var(--orange-bg);color:var(--orange)}
  .composer-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .composer-row .grow{flex:1}
  .live-score{font-size:12.5px;font-weight:800;color:var(--muted)}
  .examples{display:none;flex-direction:column;gap:6px;background:#fffbea;border-radius:14px;padding:10px;border:1.5px solid #fde68a}
  .examples.on{display:flex}
  .examples .ex{text-align:left;border:none;background:#fff;border-radius:10px;padding:8px 10px;font-size:13.5px;cursor:pointer;border:1.5px solid #fef3c7}
  .examples .ex:hover{border-color:#facc15}
  .examples .lv{font-weight:900;margin-right:4px}

  /* 무대 */
  .stage-panel{display:flex;flex-direction:column;gap:10px}
  .stage-tabs{display:flex;gap:6px;flex-wrap:wrap}
  .stab{border:none;background:var(--gray-bg);color:var(--muted);font-weight:800;padding:8px 12px;border-radius:12px;cursor:pointer;font-size:14px}
  .stab.on{background:var(--ink);color:#fff}
  .canvas-wrap{position:relative;width:100%;aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:#e2e8f0;box-shadow:inset 0 0 0 2px rgba(0,0,0,.04)}
  .canvas-wrap canvas{width:100%;height:100%;display:block;touch-action:none;cursor:pointer}
  .empty-stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:20px;color:var(--muted);background:repeating-linear-gradient(45deg,#f8f7ff,#f8f7ff 14px,#f1eeff 14px,#f1eeff 28px)}
  .empty-stage .big{font-size:46px}
  .empty-stage b{color:var(--ink);font-size:17px}
  .pad{display:none;gap:8px;justify-content:center;flex-wrap:wrap;user-select:none;-webkit-user-select:none}
  .pad.on{display:flex}
  .pad button{min-width:64px;height:54px;border:none;border-radius:14px;background:var(--ink);color:#fff;font-size:22px;font-weight:900;touch-action:none;cursor:pointer}
  .pad button.act{background:var(--brand);font-size:16px;min-width:90px}
  .pad button:active{transform:scale(.95);filter:brightness(1.2)}
  .stage-actions{display:flex;gap:6px;flex-wrap:wrap}
  .versions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .versions .lbl{font-size:12.5px;font-weight:800;color:var(--muted)}
  .vchip{border:2px solid var(--line);background:#fff;border-radius:12px;padding:5px 10px;font-weight:900;font-size:13px;cursor:pointer;color:var(--muted)}
  .vchip.on{border-color:var(--brand);color:var(--brand-d);background:var(--brand-l)}

  /* 이해 패널 */
  .hl{font-size:16px;line-height:2.1;background:#fafaff;border-radius:14px;padding:10px 12px;border:1.5px solid var(--line)}
  .hl .vt{display:inline-block;font-size:12px;font-weight:900;background:var(--ink);color:#fff;border-radius:8px;padding:0 6px;margin-right:6px;vertical-align:2px}
  .mk{border-radius:6px;padding:2px 2px;cursor:help}
  .mk-hero{background:#fde68a}
  .mk-thing{background:#bbf7d0}
  .mk-bad{background:#fecaca}
  .mk-remove{background:#e5e7eb;text-decoration:line-through}
  .mk-genre{background:#c7d2fe}
  .mk-rule{background:#fbcfe8}
  .mk-control{background:#a5f3fc}
  .mk-style{background:#e9d5ff}
  .mk-vague{text-decoration:underline wavy #f97316;text-underline-offset:4px;background:#fff7ed}
  .mk-unknown{text-decoration:underline dotted #64748b;text-underline-offset:4px;background:#f1f5f9;color:#475569}
  .legend{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px;font-size:12px}
  .legend span{padding:1px 7px;border-radius:6px}
  .scorebox{display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,#f1eeff,#fff);border-radius:16px;padding:12px;margin:12px 0}
  .ring{--v:0;width:86px;height:86px;border-radius:50%;flex:none;background:conic-gradient(var(--brand) calc(var(--v)*1%),#e7e4f5 0);display:grid;place-items:center}
  .ring div{width:66px;height:66px;border-radius:50%;background:#fff;display:grid;place-items:center;font-weight:900;font-size:22px;color:var(--brand-d);line-height:1}
  .ring small{display:block;font-size:10px;color:var(--muted);font-weight:700}
  .lvname{font-weight:900;font-size:18px}
  table.ut{width:100%;border-collapse:collapse;font-size:13.5px}
  table.ut th{text-align:left;color:var(--muted);font-size:12px;padding:4px 6px;border-bottom:2px solid var(--line)}
  table.ut td{padding:7px 6px;border-bottom:1px solid var(--line);vertical-align:top}
  .src{display:inline-block;border-radius:8px;padding:1px 7px;font-size:12px;font-weight:900;white-space:nowrap}
  .src.prompt{background:var(--green-bg);color:var(--green)}
  .src.guess{background:var(--orange-bg);color:var(--orange)}
  .src.default{background:var(--gray-bg);color:#64748b}
  .warnlist{display:flex;flex-direction:column;gap:6px;margin-top:10px}
  .warn{border-radius:12px;padding:8px 10px;font-size:13.5px}
  .warn.vague{background:#fff7ed;border:1.5px solid #fed7aa}
  .warn.homonym{background:#eff6ff;border:1.5px solid #bfdbfe}
  .warn.unknown{background:#f8fafc;border:1.5px solid #cbd5e1}
  .tips{margin-top:10px;background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:14px;padding:10px 12px;font-size:13.5px}
  .tips li{margin:3px 0}
  h3.sec{margin:14px 0 6px;font-size:15px}

  /* 코드 패널 */
  .code{background:#1e1b2e;color:#e2e8f0;border-radius:14px;padding:10px 0;font-family:"D2Coding","Consolas","Menlo",monospace;font-size:13px;line-height:1.65;overflow-x:auto}
  .code .ln{display:flex;white-space:pre;padding-right:12px;border-left:4px solid transparent}
  .code .ln.prompt{border-left-color:#4ade80;background:rgba(74,222,128,.07)}
  .code .ln.guess{border-left-color:#fb923c;background:rgba(251,146,60,.08)}
  .code .ln.default{border-left-color:#475569}
  .code .no{width:34px;text-align:right;padding-right:10px;color:#64748b;flex:none;user-select:none}
  .code .c{color:#94a3b8}
  .code .s{color:#fbbf24}
  .code .n{color:#7dd3fc}
  .code .k{color:#c4b5fd}
  .codestat{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:12.5px}

  /* 미션 */
  .mission-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
  .mcard{background:#fff;border-radius:18px;padding:14px;box-shadow:var(--shadow);cursor:pointer;border:2px solid transparent;transition:.15s;text-align:left}
  .mcard:hover{border-color:var(--brand);transform:translateY(-2px)}
  .mcard .ic{font-size:34px}
  .mcard .nm{font-weight:900;font-size:16px;margin:4px 0 2px}
  .mcard .lv{font-size:12.5px;color:var(--orange);font-weight:800}
  .mcard .st{font-size:12.5px;color:var(--muted);margin-top:6px}
  .mcard.done{background:linear-gradient(135deg,#f0fdf4,#fff);border-color:#86efac}
  .mission-detail .duo{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  @media (max-width:760px){.mission-detail .duo{grid-template-columns:1fr}}
  .duo h4{margin:0 0 6px;font-size:14.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .checklist{display:flex;flex-direction:column;gap:5px;margin-top:10px}
  .ck{display:flex;gap:8px;align-items:flex-start;border-radius:12px;padding:7px 10px;font-size:14px}
  .ck.ok{background:var(--green-bg)}
  .ck.no{background:var(--red-bg)}
  .ck.miss{background:#fff7ed}
  .bar{height:12px;border-radius:999px;background:#e7e4f5;overflow:hidden}
  .bar i{display:block;height:100%;background:linear-gradient(90deg,#a78bfa,#7c6cf0);border-radius:999px;transition:width .5s}
  .success{background:linear-gradient(135deg,#dcfce7,#fef9c3);border-radius:16px;padding:14px;text-align:center;font-weight:900;font-size:18px;animation:fade .3s}
  .hintbox{background:#fffbea;border:1.5px solid #fde68a;border-radius:12px;padding:9px 11px;font-size:13.5px;margin-top:8px}

  /* 비교 실험실 */
  .presets{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
  .cmp-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  @media (max-width:760px){.cmp-grid{grid-template-columns:1fr}}
  .cmp-col{display:flex;flex-direction:column;gap:8px}
  .cmp-col h4{margin:0;font-size:15px}
  .cmp-score{display:flex;align-items:center;gap:10px}
  .cmp-score .ring{width:64px;height:64px}
  .cmp-score .ring div{width:48px;height:48px;font-size:17px}
  .glist{font-size:13px;display:flex;flex-direction:column;gap:3px}

  /* 비법 */
  .guide-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
  .gcard h3{margin:0 0 8px;font-size:17px}
  .gcard p,.gcard li{font-size:14px}
  .formula{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-weight:900;font-size:14px}
  .formula span{background:var(--brand-l);color:var(--brand-d);padding:6px 10px;border-radius:10px}
  .formula i{font-style:normal;color:var(--muted)}
  .bad-good{display:grid;grid-template-columns:1fr;gap:6px}
  .bad-good div{border-radius:12px;padding:8px 10px;font-size:13.5px}
  .bad-good .b{background:var(--red-bg)}
  .bad-good .g{background:var(--green-bg)}
  .dict{display:flex;flex-wrap:wrap;gap:5px}
  .dict button{border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:4px 8px;font-size:13px;cursor:pointer}
  .dict button:hover{border-color:var(--brand)}
  .dict-group{margin:10px 0 4px;font-weight:900;font-size:13.5px}

  /* 내 작품 */
  .gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
  .gitem{background:#fff;border-radius:18px;padding:14px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:6px}
  .gitem .t{font-weight:900;font-size:16px}
  .gitem .p{font-size:13px;color:var(--muted);max-height:60px;overflow:hidden}
  .gitem .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}

  .toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);background:#1e1b4b;color:#fff;padding:12px 18px;border-radius:14px;font-weight:800;font-size:14px;opacity:0;transition:.25s;z-index:99;pointer-events:none;max-width:90vw;text-align:center}
  .toast.on{opacity:1;transform:translateX(-50%)}
  footer{margin-top:24px;text-align:center;font-size:12px;color:var(--muted)}
</style>
</head>
<body>
<div class="app">
  <header class="top">
    <img class="mascot" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAYoAAAGwCAYAAAC3nyLbAAABY2lDQ1BrQ0dDb2xvclNwYWNlRGlzcGxheVAzAAAokX2QsUvDUBDGv1aloHUQHRwcMolDlJIKuji0FURxCFXB6pS+pqmQxkeSIgU3/4GC/4EKzm4Whzo6OAiik+jm5KTgouV5L4mkInqP435877vjOCA5bnBu9wOoO75bXMorm6UtJfWMBL0gDObxnK6vSv6uP+P9PvTeTstZv///jcGK6TGqn5QZxl0fSKjE+p7PJe8Tj7m0FHFLshXyieRyyOeBZ71YIL4mVljNqBC/EKvlHt3q4brdYNEOcvu06WysyTmUE1jEDjxw2DDQhAId2T/8s4G/gF1yN+FSn4UafOrJkSInmMTLcMAwA5VYQ4ZSk3eO7ncX3U+NtYMnYKEjhLiItZUOcDZHJ2vH2tQ8MDIEXLW54RqB1EeZrFaB11NguASM3lDPtlfNauH26Tww8CjE2ySQOgS6LSE+joToHlPzA3DpfAEDp2ITpJYOWwAAAARjSUNQDA0AAW4D4+8AAACgZVhJZk1NACoAAAAIAAYBBgADAAAAAQACAAABDQACAAAAGwAAAFYBGgAFAAAAAQAAAHIBGwAFAAAAAQAAAHoBKAADAAAAAQACAACHaQAEAAAAAQAAAIIAAAAA7KCc66qpIOyXhuuKlCDslYTtirjsm4ztgawAAAAAAIQAAAABAAAAhAAAAAEAAqACAAQAAAABAAABiqADAAQAAAABAAABsAAAAAAJJITAAAAACXBIWXMAABRNAAAUTQGUyo0vAAAEDWlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iWE1QIENvcmUgNi4wLjAiPgogICA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPgogICAgICA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIgogICAgICAgICAgICB4bWxuczp0aWZmPSJodHRwOi8vbnMuYWRvYmUuY29tL3RpZmYvMS4wLyIKICAgICAgICAgICAgeG1sbnM6ZGM9Imh0dHA6Ly9wdXJsLm9yZy9kYy9lbGVtZW50cy8xLjEvIgogICAgICAgICAgICB4bWxuczpJcHRjNHhtcEV4dD0iaHR0cDovL2lwdGMub3JnL3N0ZC9JcHRjNHhtcEV4dC8yMDA4LTAyLTI5LyI+CiAgICAgICAgIDx0aWZmOkRvY3VtZW50TmFtZT7soJzrqqkg7JeG64qUIOyVhO2KuOybjO2BrDwvdGlmZjpEb2N1bWVudE5hbWU+CiAgICAgICAgIDx0aWZmOlJlc29sdXRpb25Vbml0PjI8L3RpZmY6UmVzb2x1dGlvblVuaXQ+CiAgICAgICAgIDx0aWZmOkNvbXByZXNzaW9uPjU8L3RpZmY6Q29tcHJlc3Npb24+CiAgICAgICAgIDx0aWZmOlhSZXNvbHV0aW9uPjEzMjwvdGlmZjpYUmVzb2x1dGlvbj4KICAgICAgICAgPHRpZmY6UGhvdG9tZXRyaWNJbnRlcnByZXRhdGlvbj4yPC90aWZmOlBob3RvbWV0cmljSW50ZXJwcmV0YXRpb24+CiAgICAgICAgIDx0aWZmOllSZXNvbHV0aW9uPjEzMjwvdGlmZjpZUmVzb2x1dGlvbj4KICAgICAgICAgPGRjOnRpdGxlPgogICAgICAgICAgICA8cmRmOkFsdD4KICAgICAgICAgICAgICAgPHJkZjpsaSB4bWw6bGFuZz0ieC1kZWZhdWx0Ij7soJzrqqkg7JeG64qUIOyVhO2KuOybjO2BrDwvcmRmOmxpPgogICAgICAgICAgICA8L3JkZjpBbHQ+CiAgICAgICAgIDwvZGM6dGl0bGU+CiAgICAgICAgIDxJcHRjNHhtcEV4dDpBcnR3b3JrVGl0bGU+7KCc66qpIOyXhuuKlCDslYTtirjsm4ztgaw8L0lwdGM0eG1wRXh0OkFydHdvcmtUaXRsZT4KICAgICAgPC9yZGY6RGVzY3JpcHRpb24+CiAgIDwvcmRmOlJERj4KPC94OnhtcG1ldGE+Cn5TvssAAEAASURBVHgB7L0JwCVXVS5a5597njsJGUgCISEkjFEThAAqJCi5eJ0R7nNABRV8KI4gDhfM9Smol0EExOdTUXioj0kMswSQKYYhCQmQeerudHd6/Pufz3nft+usU7t27RpPneE/Z1Xy957WXmvtb+9aq/ZQdYJAL0VAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUAQUAUVAEVAEFAFFQBFQBBQBRUARUASGHoHG0GuoCioCikBRBFoOod7fDiCarIaADqRquGktRWBQCLjOoIgeep8XQUlpUhHQAZQKzdgW5Bkie8yQ1k6PLWh9aHhevxRRQfuqCEpKk0BAB04CkrHO6MYY6Vjq3dDppl/StNL+SkNG8xMI6GBJQDKWGXUaIh1T9Q2hOvvFp5X2lQ8VzUsgoAMlAclYZfTKEOm4qj6MetUnPo20n3yoaF4CAR0oCUjGJqPXBknHVvmhVLlPDl33wo603Ve/i9iX4aV91UFPIz4EdID4UBn9vDJGpBs0dHwVR69Un9iOIU8EHEceCcu1r4qgNKY0OjjGr+NzDZIYIRqYtHgJ2HSMFQMrt1+EjfSJpIuGBWYa2ldFwRwzOh0Y49XhucaojBHSJ9VaBk9un9hSyvSPXS+KN4LdV/9DlEzG1CYkMRn7HB0U4zUEUo1StwaogNPQsZYca6n9IaTd9ovwiYeZzkL7KQ6WpoDAhKIwNgikGqU6jFEBHqnyx6YHSja0AKYlOQp5ZldkFgoHDccLAXUU49Xfidb2zhglRGlGCQR63S+95l+iqUq6DhBQR7EOOqkGFb1PiXUbi7r51dBumwUxqPJn86gz7u0TChhyHOvEQHmtEwTUUayTjqpbzV4Zo17xrdh+2zFUZJFwLlX5FKo3ZPgV0lmJRh8BdRSj38epT669anqGseuVLrZDsOO9aKLNX+K9kKM8FYGhQWBqaDRRRcYFARrXsidrWGeYr7Jt8rYnw8EOc9tVtzFAQGcUo93J690gUX9vG4aw20TX9aKv7oUM4SAaVpXUUQxrz/RIr7JPrbsu+4WAf2Uvyikry5IhRtfK6m30a9dOBvzrQmdbwSz9vY6kDrnsp/bb17YuGlcEukZAl566hnBoGSQMUlljFDmIhnEWh294e68am9C1TkF0AGUuG6cCLxJmsZZ2lV1qy+LpLdt12UtMfuvQ9ZDZCnrYV175mjnaCKijGO3+rdw620nI6g/zyhigHCMrRrSyjm7Fsg7Bre9Li9N44MZ3B0941ZqPpEhe7W21hYZ9FRdRtq9sfhpXBFwE1FG4iIxhWpyCOAFJ+6CoyQDFrZpPUMG8XjgHVzSdBC9XVheOIyZCnFEss2Ai3lcycakN3oJaKNmoI6COYjR7uJSloIOgwYkbHQEmyaomZyECCoWuMRXjXahyQaIzn/wTBSlDMttx1OU0yigQ9RcdhPSThGU4JWjJRLxOolAzxg8BdRTj1+cpLbaNTQpJn7JtA9wnkUGakyjqkETnsg7DdYBF2xs5CbtG3EkMwqHb2mh8dBDQU0+j05ddtiRuZPKY+Q1VXq3schpbMbguZVGD7dYb7bQ89Jfru9HGRFvXCwTUUfQC1SHkWfXJNa0psp+RVp6zkZ2oluYgbML14CyynJ3dlm7ioZNuOwnjIxgXp9ENZ62rCPgR0KUnPy5jlyv7FL1ueBGHkKZD2vJQGn3R/F7wZTtdvmWdZ7b+9BBwDsY/tOPZFcqUqtcpg9YY0OqMYgw6uRdNjD3VegTYMxh5yu7GSXhE9Dyr7hmMjYko373zEJuuy0+CqYb1I6COon5Mx4hjtnGiYfQZx2ECyH3q77VuLh5uupx84l/7bKKcCko9Fgjo0tNYdLM2st8IZDmg7pyDryV+h523j+TjpHmKgA8BnVH4UBnBvO6XOEYQlIwm1b3slCGqYhGXnGTZqSKL9Gp+z5NOryUjjoDOKEa8g6V59T/FCuf1G2Y99Q9rq6K9IbXlw9pHo6iXOopR7FVtUy4CvXQSveAddxA+J8HZhS8/FwofQc+mKj5hmjf8COjS0/D30VBqWMf6dxmz5hpfNz2UINWkVOQkshgKmj1dkspSQMtGGAF1FCPcuXbTiuxRFDX+Rels+b54N4+tvdxD6IZ3UQeG/ijRfJLSEYgz8KEZ5h2+4W34wi//evZJ+HThWjKyCKijGM2u9RqhVr6dyUSDxmcYDJBtyKs0qagxzwTDU1iWb1FnQcPfiyvl4cE7dnohX3muHwR0j2L99FXXmu557rtKv9cwDI4hq+Hr1arhcEEpH8d+CJegiIbMMCJkhr2fIk01th4R0BnFeuy1HuocGpzQ/I6j8bFnK2VgLjubKMNbaNkfYZ/EfUyVfkqZTYgoDRWBGALqKGJwjH6imIEYrp/SjJvF4eujfjgJu9W2Y7DjNk1WvNgYyOKgZeOGgC49jW6PJ9cn1mlb61xeKmPU6aDyZJfhVyf8VRxEnfKV13ghoDOK8epv01r3idJN122Ehn1GIEPAXnYaZich+vYgzPOLPRCpLNcDAjqjWA+9VF3H1FmF6xyY7tXb291an0E8tRfRmY5lELpVHw5B4PZ7N7y07vggoDOK8enrsW9p3Ua9bn4D7qAivnHAKqr4QSGgjmJQyPdPrhqANtb20pILf1aZS8v0enQSOpvw9aTmFUFAHUURlJSmKwS6Mard1HWVrpOXy3vY0+okhr2Hhls/3aMY7v6pSzvOKjL3lHu1P1FXA4RP2Sd/qVdnuJ4cTkEHobPOOgfICPLSGcUIdmpKk1KNwbA6iWE0yMOok7+/U7vbT665ikAGAuooMsAZsaLMGUWv21rWwJal77X+5D+MOqW3u3B3q0dJB1FL2gioo9Ch0DcEBmlou5HNut3U7xvA5QWpkyiP2VjWUEcxlt0eNXoYl53qNspF+BWhiVBbP7Gc/i087Vg/LVZNe4GAPlH0AtXh4+k1CDlGZPhaAY2qbGZXcQKUU6XeUILWVipjY1vtwDB33BDopjOKIegEVaF3CFQ19lXr9a4l3XNejw8G3bdaOdSBgDqKOlAcbh4jM5sYbphVO0VgdBFQRzG6fTu2LfN6xrFFo1DDFbJCMI0vkTqK0e57rwEYlSUIb+NGuz+7bl1G3yucXaM7ugzUUYxu345ky+y9g7Qd2LT8kQREG6UI9AEBdRR9AHlAIrxPiBlPlANSs7xY21mUr601MsaAd8woYoqAOgodAyOFgFq6kepObcyQIKCOYkg6omY1vPYy40myZvGDY2cvO+nMI70fxmEspLdeS8oioI6iLGLDT+91Er1T2zbNvZNSlrM6ibKIdeg5fvo8hjqyNTKkCKijGNKOqVut3j1BDsamZDmCrLK6cVV+isA4IDCcj4PjgHxv2ui12r1zEr1pRBmu7ic91EmUQS/3N7TVPpSDc2SpdSCMVtd26Sg4HLwsRgslbU0MAf0GVAwOTXgQ0KUnDyjjm6VOos6+33XZLwT8W8eXDoh13Hl1qq4/hVonmoPl1fVNrfOJ+jrQdhB23JZw+Ia320mNKwJDi4AuPQ1t15RWzOsoRnl/ojRCtVaIu9Vdl70E3L1dUEBqxGuQzkOXoAp01ZiS6IxiTDtem90dArsu+3mHgTiJyOg7BBlJqRuYpapBOosMJbVojBHQGcXodH5kbZw29XpWwaUVGrdwiSUylKNk8KLlo6h9IcySllsptRucXklLRvwO3/C2NKKe5GNGIcJd/tI4N1/TY4KADoDR6Wivheqlk4iMp4Bo2xkZWlSrAUfSX6MnGtUVRm1NayMl2WW+tK2NSyv0DKUr+4+bLj/ZfaRxQUCXngQJDWtAQAwcWaXFaxDTRxaRg6BQcX6igN1G5rlpofOFPlo3r6VLUT7oNK/vCLgjv+8KqMBaEHAtjGFa92wibjSr6N3/J+QqWrJO/ua0zAgkZC2Jy23l6xahsekZT7nIos2uX0t5KbMKaVSKopo9ygjoexSj0bs9v4njToLi5I8Aing3tMFlmc9w2jTDEQ/balnohFppbZH2MZQ4KwsujNv5jNtlTjHJreJ4H7Cwr5eteF8Fq7DBI6COYvB90DMNUp4MS8mjcUoaKNoM+SM7sSFuyDKxdGFZ+KTO/OG8orZSb2kPdZV2SCj6C43kuyHpSOPLZ55dZpEhGtUxiUH/Iw0YtB4qfwAI6B7FAEBfDyLTDWae9mL8hE4MaZSmsxi2ze2ovZGeYcy2j3bb7DgppZ1uyDKbVsrtOowP1WUrPFSKqTKDQUBnFIPBvW6ptvXp8K66RxEaTdoKXi5ryQ9Lk/+69DaF1M2isel7H2dbk07Clktd7T+WSTvcONO+K6+9drnNm/l2OnzPwiehD3m2kn0QpyKGCQF1FMPUG9V1iVuTinx4jj5cGiI7sQuM2+zT8vOECo8wHIYlqLiDEP2y2iE0NgYSz6pnlwmPtDyXn6R99Wwe9cXxgCFC62OqnNY1Auoo1nX31ac8jWbr0KdhIFwbwbSdJwZL8iWdp4vQC1149FNSgw/dNrJdbttII3lue+wW2HWFXsptOVl5Uiahr56UaagI9BYBdRS9xXddcI8/WVPlMkapDK0DRxdVHU6lk8k2CwsadlFMQilj6Muzy4Umj851IC6PtHTVemn8SuXnNaoUsxxiynL/7Cr91MWWO5ZxdRRj2e1Ro8svAdn3pxgtCSO+yZjQWPUlK0k8wBzRT0JXFSotiksoNG6a+Wl8mC/0dihx4SlhWr6Ur8uQIAhAdihxt1FCL+Vu2qXXdE0IqKOoCcgBs5Ebp4IaWVXzjJPUlTBLPGlcfo2cjeQsftXLon2YPB62vhJnO6QtEgofpnkJrRt300LPfF5Mu3nkxT/JlxBZ/b/shlWVLo20GyJxCavw7qZuFXljVUcdxVh1d9nG1nHv2bbF5Remy89qyrbDpadcVxehEX1t4+zGSSv1JYQ53/2MNpMoL6IjD5tPm9QEpJdyyWeaF8tsfgM9+WQ0KvmPNEDCktVLkceBKlVVibMQ0PcostAZ8bLQQMu9ZRsmabib56aFLisk/7R6zO+H/Yj0S9+bII3oI6GdZ8ej8sg5sBwc4CxwKCBMePkZKvwjuLdJvelIjlCtk9BtXD/VdmUTRL26REBnFF0COCTVS98MocG07ynG7bS0zM4TGlecm5a6DFkm9ex8xm3ebtkg0qKPhNk6uE4iSS18JBQKNy35bkg6H7a+PLfuwNJFG9cvBYdNn361u1Y5OqOoFc6BMSt1M6Q/VYsBKsJOHADbTHo77eKQVRbSUqdef/Quvd2uvnba17aWtcxk0/YqXqZfeqVDJt8iAyaTQVahvDjq9l++o+5wFf0EyE6BRoohoI6iGE5jRCX3FJsscdfQS74Niy/P5mHTunGXv1teNR3xjS+z+fiJDWE7onohpbStqoNw+fnku3lSR2SzXPJc2r6kKdy+bMXs/FJxOgH7m2TiFHxMoh/HCktliU8dhg+tevPczq+Xu3LrFwLemzbtpos2j73VMnR2h0vZ+hms20W9mlXEn0Zdg2ul2aROMyU/zGjsvjK3Aa1D17dpqmJjy3R5iGKhkr36XpZtuK0G28Kt7GrRtLGZx439+PW3f08q2RNetZZa5hRIe5xsTfoQ0BmFD5WRz7MNkBimIo0ODVQ00/DVcfm5aV+dKI+GoFfOIpJit5+5VjpmPiS/2Eyieychuvgwc/NEt6hVdcXcp/xu+Qq/Ks7hgRvfHRPvpmOFSHzt2smgoLMQAGM97vLTdIiAOooxGwnJJRi5X4oC0aZn0HCNF3m4/Ny0LcdXPzz+2XtnkaVHXK8iSxvhMoi0NV7fluSNGyztEh8fySMd+ff9shUoJNx2DHY8r3KeM8irT2chVwGnkUBf6moYIaCOIsJipGKHrnsR2uO7t+0826ClxVNg8TqJFFpvti0vSUCH1qullaQ0GxOWRuk8JyHr5CFPMeBR/aQsT45USxTZfCy8WshPrZNgUjojZempEJ8yDsFm2K1zsHnZcXEaOQ6DQPcQUVuj9RlXR7E++y1X691X/0OQf9O2DZG5Tdpxc79I3BVjGSvLmLpUxdIiw+Zp15RyO69aPL4/QR5pMsvxjzsJ1i2qcxH5QiOhpRuzcPXXmYYy0/7NH2vxmlUcA9FtNz3OrECqwJJUN+wLaLC+SdRRrO/+o/ZFrVN6SwvffVmihEkWjU8Fl5583DxfvTJ5Ls8s/nFaOgPfrCLpJOL1sp0R5WfR22U+Wml7VjuEpvdhGSdRxUFIC4hKN1eB2YWA3Y2YkayrjmIkuzUoMJtIa3hV41O1nm0UqVNVPmntKcPT1SVUJ+kUfLJsvT18fFW8eb66Pt4hXX82/5OKlnEOUrsbJyE86ghzZhcCNgHWq42Avpk90kPBN9Z9eXWDUEaG3JdJHZJLRkmavJxyPKiLo7uTjMtLK0xvU1if9Xw0afm2VKknoV3Wn3hZJ0EHMSxOoj8IjZ4UdRSj16dWi5LGJNwg9hk45vnyLXaFo0m5hasOlLBs+6u201ePeb58GxDRT0K7bDjjw+ogZBkqA7W8zsioOnpF6ihGr08LtMh3DxQxVAVYGxIasqrGzK7Xj8+Q2/KkfZInIfPtuND1O5R+YzgM+mS3f1idhGhdwFkI6diH6ihGegikGRNfvi+vKjjdOB0xhvXok/4+hvAXeWxrW28ePzWXhEzYcakbUiX/zStP1iifY+tTvnYva6ynpaYcZ0GQhxfoXnaiw1sdhQPIKCSjNeS0Mc5815il0VZBxOVdhUekT/TJkSp8fHVy9MspTrcdUjHS3Se9WJ7w8lFLmYQ+miJ5/vrR+PHzSHvPYj05CLtldBYFHIZdZezi6ijWd5fnWCS/IQibnFO1JC48Qip/SUOapYcIsmkkXq+OIimpX1QSxkS+m+9L27SuvmGZ4GKHkRy7vs3f5eUry6Kx6dPi6fXznEUax/Wcr84ivff0eGw6NiNQkjQEyVNANFRJuqKNp/FzLzsvPFpahL9NY8fJ3U27EqukbZ4uBnZZHm/SuvXDOlkfESRGxY7duvJFloRueX/Tw74PUTMa0tk1sx1+djqjGP4+StOwjDUzPJJOgtml2XT0sR1CJ9OJxGlo3NKurLK0OsXyk/sUIkvCYnziVHbdOIZsc7zd8ZrVU5QpshjaOlTn6qtZZLlvFJ1EzqyCUEkH+GAb2Tx1FCPWtcWWDHpnYHxw5htN2wDaHERPCe0yO55XbtMyLve6a2yL8Emn6Z2DaOvf2WSnDvwL2+F/AGjXKRGQj/yRd9aMJ22fooS4oSUt4CyGVvdeKaZLT71Ctrd8xdLFpGQ5iciYRAYmVrlkIt/4+xh61QZhXn5aucjILo/aLvR2aNe146TxYSU0Eoa8quHh42/rZusA2oYt046Hx4iTM6eIVzYGEZ0bCz+dXuwz627dfqWJBJGs8xJnkfIxwV6IrFP92nmpo6gd0p4ztC1EIWGRkRDDJLdVaVaF5PmIaEiznlCTdUTXsIRtyDKEyfp2TpxXWOLLs+swXgyfok6C7RdaMcB+Z0TZop/PJrl6hemon6U+Q7ncOpKfF2bXYyk1HeRVVL7oeuaTf8K8KS5hlu50GOosBt/HWX2kZUkEUu9aGiGfIU0aj1QWSWkpOWLsUopzs0OHIYbQRy5lEkY0vjZGpfFYvO3xsvSUK1PSEiZr5uEROch0HnGuNp0dj1OZlFg/T1H89vb1u83bjieZpbVRnryTNYYjh86gyiX7L6yfscxG0Mbi0hnFCHSzGKJ0w1hkPAuNWB6fYakLLNso2XHhL7Kr6xLHwidDZOWFokucLs1wxqkwJ4EDp8HmCajoF/CoDy+bN/I6vzNht9umCWvF/hVWsUxJ5NSNyZc66y+s6gyyWmrz5JJuirOQjspiNRJl6ijWTzfm3fUZLbGr0rLYaalm59lxKa8ztPnbcVuG6BkvjzsA0gudXdeNk0cROtYDrZDH2ER6FHUSrG7TynFZcewhe+rFC/w7PwYlukoYUkRtSMsnncVPqsXaLnUlFKKofWGOXS48hbZ3oRd6iLMNd++kK+c0BPo3AtI00PyiCLh3sqkXNzo+VnYX2yzEELihj0eUZxu+KLdaTJ62445L9KnGMzKmrG/x6lggKy9VRDpNne2neINBR7dUhdoF6XqFBFIuYR6/rHLy4CXK+Te0e7n0NGzOIWVWIUCFcI3ovzqjWB8da1v4ChpLdduASB7Z2fnZ7GnY6jWWth6U7aZtfeSezKKRMrtNiHdODEm5zdeN+2nqbXcokzwjZ2/r7OpUJC16S5hXR/AUOqeeWQrrVifhnR8Om2PI13h8KPQ9ilHva3P2XgwCDYHEpeGOcZDsvoSuLiKU+XaZHRcaJ/Q2Q+p5Cx0G2cleOIm4ROqap6dbLu2Lc4pSeeXkJ39RLROL7Zc4ZT1IqpPoAag1stQZRY1g9ptV9CSaIdnYCtvA2HExTr68DJ41FIW623KFqegkaYZCJyHcCJ7Es65C2HQY+GR2ChExINoZPYhHbctmLroUpRduafXcfKbBO7ZfQh7hC3h5uIu0MQrZEQLiyDZbZxSj1LUcsvJXqF0kdi9fXj/vA1d+UnYRY5VN4/J0ZRbBxKWpli7m0ERfhtRV9GUoZbZ8yZNyu56UCb3Nj3k2bzst9PWHOpuoH9O6OeqMom5E6+cnd24G57Yh6NgAMQxpVdzyrHSHKZiFdDRu2YY4TW5WvquD0NrND4+ZSkn10OaZx6Vcm/MMv+CWR0etWp+/Ml05G652vHHF9W16u30Slwp22khxZAidnS117LxknFSsXeRS51AEpeGhKdqvw6Px+GnivUsjQyM3toQEyI6XAUyGA0R27no/LzF4ZbgLbai7j6/kSSg1orCM3AijqH4US5cR0TBGOl7ebgiLUv8tKiPOoPWFtoMoKxLiGpeLs7B5FtHDpXHTIT8f/mVOPq13BzGuJ590RmHfT+skHjeAZa2Jr5FiFCxenTVqK8+qSh18RsMiyYn6+EqehDksKhWzrbyKyhC6rHqCX8g5+pd108osqqyZA8nyWEg5xJlZCNKNyz+DiqJ7JCuKSSXJcWndtNBVD9e7k6je8vVfU/cohrsPC9ytvOF5FSBtPx3TmGQua3T4CW9m2HFDYB3rDNNF/o07OdZI8s3ik6yfRe0rI05FsHLr2vWos623j5+U+8pC3sX6IUddihERlsjW558eCjH/CoGV1alk5/UuPuJOwgdw78AcAGedUQwA9HpFYoxymIqRMMyT49a3nNFxFpaxida5yUgYM7R5WhWMvG7+sfm6fKrL6d6huLrY6Sydhc6mSWmHZLuhsMgLpZ7Q2SKRxz73L0VJhd6Ho+YgMj7n0XswByhBZxQDBL+6aFoIXu1QkmFm4t+OQ3AMSYfQyqdxkSfd0LlYhSLPchplDHIqrRHha4RPNgyg+X5SR/ucCPn6eOdUSy2uh5fB1m2enfbJd0WT3s1jWvJQ3ul7H78e542ak+gxXEPNXobUUCs55sp5zUdoLNl93mLzNJkossntuA1wSn7jCq558xLr5Jfr7lvE9bSZ23HyddPMsy+33H8CKulE3Ho2z17H02XXasBtMRKXEE0MZ4mSwZCXv//C7hXakNL+1+1fKXM3tEfZSYzjhrYuPclI94cpd1Pnmc1fq77cNPltCSxO3viJp1VbH7EBaZyFpVPe+sLT28sYwsDHFOan87Tvo7OZ2nHyctM2f1+5/AKbT067LlmyuOAlRjBqg10xQ45NlnB4yXq1OgnK9kHn5sXetKZOSb1MMzqHGEyq0j+j7CQyACk52jI4DWGRLj2ld4p7q9mUWWU2XU/iSUMWqiPLRl7DQU1IZmsu9sLVkjQss69OvU7EKvXlWcUxoXa+HXcF2mV23FU6Q3YBlnQO8idSxGFIOtWoRgRWzNaHcTuNFE84+fTy5Vlcc6NS3xbXzovLZGZSr4i/zSDKFaXdmYNNwfiYOgkXhpFLq6NIdmnWXWRTp91RNk1f42IrYkK9maBw7YVNlxJPPgmT0Ca2JdvwCI2ENp3EhZ5LSq7xtutldY9NR75MC1+RE4VJhxCVxWPpPOJ0BVM2O1HZzivIJkbmq+/LS+AhCsS4IeHPT/m1N1NZnYSL4eik1VHE+9J7a8VJYqmy9LHKVRORgRND2Ag3oH3aMI9k7n3v0tppxiUtYVvZcIO7neg8mbrMpZyhXWYzs/MjOvnNBuEQttWu1ymRSDskP9DFSGOJGH2EYSy79wmqKX+URhVdKJhf5crl4yMQjGylINx8TJJKxOukzSjUSVTpsPVTRx1F2Fe8W+SOKdt7VeuVlePQ8wYW0RK2SeL3dkjmkDj3v8M7JdkWmZxZkLkrVHiwzBUuZRLabZG8vFB4sq61sZ2mBqkSM5U8GT0oFzhEfYqw41kiw6ZmUXjLoiPPWYKcsg6Oki+hV4RmjjgCupldTwfzLurcWvWwzOMiIp0bmFo4WR3N7Hw77qsj4u0y1rHTQmNCYZhKEKOOKyl1HZJ2kgY+uS8TFtozEJkl+GilzC+hP7mdvYKs5mbBl1WPTcgrT++8NgDCIE2JRvD4X/hUELwq4xtU/YEyV8quy17iANLAb8q/LQh/IVHaF+blMlOCYFwdBe8Ijha5ZORIuhO+4Q1vMPFXvvKVnbxBRyJDKDe2pZEnq2NAfK305VnsOnUlz8dfyjINkS3IjncqI4IltJRPg5Qx9K5jKVPX1qbeONuMKwu/NFjCmuX+bYvLlNfhaAu24x0CRNLybZrBx40jMBi7QLfaToI6smx9tGfwiIYajJujsEePHeeoybwG5DC6Gs2JyqVa3IYjwcQDk9x3mVbJFm7HhV9uFwhhoXA4nENcVS4BJZftLBofLFZxZtTtpzavaNmJtYsIEBqXYab0gRZGv6Pe1rkzlLLaELaTdQ/f8PaB6r8ehI/THoXcAb5+SS1zZxLiMDxMUnl4aPuS1ercMCniqHGe1iy3+djxBNvMwgR1mCF1iiiTwmJos9k2aV8PlHRZu2mvSJeIaXsQSLmdR0Zu2su875nhEpOIdXV000InYdjWyNFIvoYuAuPiKPJGjIvLsKS9ertPy521b1drX+00O+DWZdqllbRL28m3BXYyXWonbddxinqcbP3Cr/ZaAvhL+ySsUaTLkmkL9olrzNtzfoFu3Q6VXWAx65QPR4TGPbkPUVa3qK0Rv2weKW9lZ1cagdJxW3qq1GUve9nLTL0Wjgy+5S1vqcSj55WiMR8aCzvdrXDaC/LL5SmGpRBxqlZp+xSpFUoWtH7uFWGNzhHQkgw65AKMhFLgpiUfXcPlJ/7eRC6WUZ1SsTZfI+fQpz1ShEC42iR2/7HcLhP6wYfRDKAb/Xx9FO5jpC1FwUn4Kg0ekD5oICOjD6IGKqKbERUsLi7iJ4QjqGZnZ7MaExFmURUv8+oebWiHjDLXvovLiijllpAwKjGOKPwqqd1UUdNXgZWFVuiEYVp+WMc+1SQ1fOGdO84Lzj9yl6+ok9dxEJ0caPXXf2GloqiLb1Qi7ZMwKknG/DSJvnLJ8tIURBpeLpzIiu9LGCrm+olz8+161jFkYYuQX1TtxxU5iLqk2W2L83SdRdtJkMiDuKkrPRJnNCIpnVEU6EjbSRQg7wtJeLLneshKG7cokqFLEjeeUS1mO7LovLIzKnS+N2TfoBn04C8G211u84FMZ+Fe5/3w892s3LTI9BOKvhL6qcJcP03urEKq2TC5YoTGyg8/3OgpMDS+fBkUwsQnMKpX1GkLtzrD7peZRBtpo4SSHw8jpxTStQ69BEC0+C5OdsU4m5FJjcseReUOy9i8rsyzZEUOzJRLbmKQkMpHSRLmCyk5SR7jvsumtXm24+Gvp6GiobMJfMysvA6pLcAqT0Q7FYzDoAFPM+Jps4m7/uX9Ca6SkTabkPLsMNItm85Xiidz8wt0KMtiI/0kocXKnTWEaRfXLOZk5tLbaY9QS37/o7ZuVaS7WBThxzqCQxhi/BWpWEXBoa4zDo7C27F0AEWdwJvf/OZYJ+bU88qLMSifcEe5wwFPOvytZJ9kGeusYZfbceEmUiR06yAdM0iGzsdIGNoh6WzGdtymqx5PcxY+jsWcRIaOsf0Nl85N+zRAn2G/gg4j9uNCblWBtx1y1iBOwtQnD/z5L6nsL41yRShDiUeljBWZ0cVr1JeKnu674Wlj4bbRTYscqROFg8RBtBpEOPZLT2L03WOw7AwpG0THFJHJQds6RCPRHsgc7zKmycCOM+1eNr0dt+tZ+TGD5vJKTVsMUml8BVJPQh9NMo/OwrcEJZR5DiI+YxEgPDowq3MJnWS4acmX0C4P42nGXr6tVQ17kZcVJnUJnQXz7bIkj37sTdTjJGzdfW3y5dl1NB4b7iMMh3ckuI7AdhZuGbHh6SeZXdi0Htx6gau3DaFhE0OGEL8bYQh91EImCrtp5jOPgVka8TEJy7v7VwRLWJ5b0Sc7cRpFZxtxR5GmVxW97Tp23JWRVebS9iKdlJ+Gda8dRXUnkWxDMaTy66VhAf6sPLLXSDfO6jWvxfM5A6tOZnRYHAWVjBs3fkn26Zm6myEtiDj3RtqTbfSUabN2KttF3rhNL3EJ3Qpp+RFdxk0bEZWIxXGUivl6COX6D9lWXjI40OuYtaZdvXQU1ZxE7/sqAw8BLw2udZ0/9ktPZXtP3qlgvRxnUZZ1l/Ryk4Rr37zXzbKFZKeFkU1or3W7hFRL8rpU0Rgg4SWCJXR5p+W7dPWk/U6CvLP0YFt4ZdGEFOvjX7sd/qOw0o7hcxLULK5/PC2aFwlljEpYpM5o06ijqNi/dBgZjoIjVqxIRQmJaqmjlk854V4F67TJ8N5H+uwgwbtkhqhi35h5LOw6ErfrFM2L6tC4ZzzhRYQ5saST8OniYyLtL0rv4+HmkZd9iQw7rxdxtw39khtvS/czCWlHN/p3UzfenlFJuaNyVNrla0fp3vctTdkzCu5XZDiLXmCb2Ya4wZMbxlYjszowE1qhEx4Cp6QllPy00EcneRKm1S2eX8VZxLFyZVXRrUodkdtNXeFRJaRcXtLfYSoPz/pnEw18juPnQ+GV/+0PhinYCJCVtR/2iuNwPLZyH2Q4gSI843dfkRr5NJkDMhzEQiLi3VDKKcyOi3ChZ9qO22k3X+q6IelcGVJXQrfc5ZGXDj9NzhkVjX+2Awh5ZdIYtXx623r4dJb2kM5XnlaftHZdm66XcZFbTnb9TiLowkm4OEtawl7iN168x8lR1Dp65PSTb9YxyCHkf3vWNgaId5KdCFQmPHa6m1bYUOfxlHK7ThnZUl9CtAIOQy5xHnYoZd7QqMF/In5JuqyyJHUyx60vbZcwWaOeHJu/qwMlcF/iGV5R/AnUXjgJr7DCmdIGaZekJSzMSAlzEBCEc8hGprjSCMpzBhkzj17hW6gdtsGMOwKqJSzcOPvaLstKs6zKZcusUt+tI/wY8hL9w1T0r9BFOeVj3fDopm55TaMarlw3HVKmOQmWym9l9+K3savtS0Sti49tO7/eeAY+BHSkr3GaUVTuyAxHYHjmOZLKgtMrcmCWHJw0nlLFNqRu3E1TCbueXc6yOi7hb/Py5dnldpw6kZ5hL/SjLNGnKn/RT/hISN69vmydRY/iMsVJFK9RnLI7JyEY2u3zy6aRlz8/heZmITBup55kZPkwyRxtdBYVHAJ5Zsn06VEmL/Ou541hZhUdLaSJUk1Uk3xbtND4ymy6snHhy3p23OVTVm4Reh9Nlg62Tt3UJR+p74a2jKLxojrb/KQO5UtcytOPwvbSSYTSXV1Ep6xQ6giWbU4py2YuJ5kZxGfcLpWmbQR0RhGhwdHHv9Qra2aR4UTiozmVe+WCTJ3NTRGjYMI2Fj71hEZ0ijGQzAqhy9fWQ9jVJUv49TL0YZcmr852VZErWFO/KB4+ZeP3MQpcdS87hbOJMm2hku4YCvPE+BdoRoekSp1O5TGLqKNIdnidd7RwL3s3SL2iYabO8RtCVJHQJ8Iu892YUidTrBBZoc3Xyu5b1Kdvlk4+ejfPTduNYZmUZ8mx69QR98llnq0DXszMeQLv/WyibFvdNoT1/Qc4yvJW+iwE1FH40ZG72186nLmZOkdGIYvMV2YbF7vhpE0rc+nstB338SBPnx52vapxW98iMorQ2zSuXizLKnfpu01Lm3wy43nRePDLdJ1E3bMJv9S83HgbSJ3XjjyONZQL6DWwGl4W47ZH0XVPyPJTxlJTmgyO8oEOKrmpwrVZqiIqyQ0oYVoT7PwsWuFNepfOhsAus+vYciSeVy50aaFbX2S7+Wn1hV7CNLp+54v+bmjrES+TcWBTSNx1EJJfd1hsE1v09kvPaofUkH0IH62UCa2G6QiwJ/RKRyDTKvichTiSdJY9dxaZOotecWchuXWF9g1ux8k/LW3n23HRSfIklPyyoV3fjvv4sFwuH6x59aVur8I8+XZ5+oa1rV2ao6h7RtHtL9b5DL/djnqdgIwD73KdFNriRy6uS0/ZXVp6EPichyPCZ3GY58t3qhZKFtKZN1p8bTerGsvkT3TIorebYsdZNy1t50tcZDCUPAlFj6Kh8CpTn7TyV1ZOUfpu6Ky2dKLSTvJlZvgSXbyv/TL75SRC6R2F/cp0kdu9kyCGLo7IydnT6ULloa+qjiK/i+wRE6NOmz2UdBb2HWPHY7JKJlJ1dvmEDuMZyBbRvqoskz/hIPSSTgttfhJnKPG0enZ+UVl2HTdOHq7MbvlKfZuv5Lnyq6Rtvmn12zQppEUcBDmnOYk0qf3JZ6OSDcsy2PU4CV8f+vL6g8IwSNE9ihp7Ic1xpInAoG55Bj1HZPLuSGOSnk8ehUc39QhvMqmSVT2rjArZ5cKP+Wlxlsll10UeqzCrlsuWn8bQkW/IbAV8PHx5Pv4+3jadWy58Rb6k7TpuXpj2jCu7UizebydRfH+Carrti6keS3TvJGx2rlzpA5vGxEmYWpigXqcZOqMo1nGpA0Gcg4TF2GH4Z/9IuztKi7J16ai3/LlliXQR4wIa8Mu6NyguT323nHXkssvsuJRXCW3+efV9Mpnny8/j5ZaTh+giodAwnSbDJ5/0cR7sP/kTrnlhESdx/43vzmPTg3Jfm9Hini7/2H3gYlvsXZMeADEULONoDIVKQ61E2p1cSWk+AeUM/F70T24bYr/DnWiZqCRsmPbF29lC3uEj9FIgdTsEORGpn0NWqbgo76J0okRZel894SFhSJMzfoRRaljEUbByXZvZxWYTlBhvJ3N4pbU3ezbh5xVytP9Np0uT267NiiN96YxioN0bfiI7QwVa0bKWNIOdKcod1FzXDm8MH6mrjpumjHY9X/VOc6o2zScvr8mWTqJbkSqpNNTB27iUGj6d8+qzXORInOxDXuyfHOOVoks8+wmvWotneFJ1OQkP64wsH2YZ5J0iYuViW5RXUbqOsLGJ6B7FQLu68MAkoTv6e645HUb8SU0Mlq2OxBnacVFP6kg6LbSbRz7uJeW+MpfWShuVRAcJrfJYtAzvPNo8ffPqS3kY1uEUYk0dQKL4bKIb5QQ34ZHX50Jnh6XqSEfbDEYuro6ieJe6I7B4zRRKufkLLEGlcKicLYM7t02iIyWFS1L2TWRXl3xfXhE97Xo+eikXOT4aT55pqdSV0ENXOcvWxwgDJ8rhn6SFuU0reaBqr7uLU5Z0RDEqMX/7e9u6Kn1epU5vWzFo7uooivVApZFjH5PN2uymYRiAs2DLS9259lFLMWohfJXgKYZ8h0pUrVuW8O0IciK+cl8eq7m6+dLxurZTsOOOEpWS1z3+zejgUF4Lqlx908tK86ln2Una7OJRTp268SkjPeX+ZMPG4hqbhnbZm12NcHEYWc5CDG/GzdCrvqrcNtE53d+IgSiKfln6InxdnpJ2Q5uXlNl5jEu+hG65m7bponhGH7sMSqdvePUng8Mf+IZRlc4hmJgIGo12FzdbwVVf9zuLtE3tehxF2Ixul57ScIvGYWm4CldIkw0G7NiRv3RGkd/FlQ2psKaDoLPgX5qzkIGY8uQirIYqFJ2plP9mLQtdGr3ci1nlUhYZ5BAsyWdK+IQlUXleHeERD+322xwZD/uxf0cq6SDkooMwLeU/zWaYaODghBCMdej29ViDUbjx6iiyocq8t8oY9TQH4Yqn8UnhK7oYG+DWG3Q6y2jauvkdik3BuDRRmsxQ8mxauemFjmV2nGmhcctsOjtOOv8lbeRejb0M56MWWl9ZXXm2c7B57nr+Y4OHP3gboKCTwMFGeA62sNHyYWjXHN54fXgW62sbiQzZ6xdQu4EF4uooCoDkIxGDJ2HGYIpVL7IMFauQTJh7PpldKSf1rhEjdNkffU8lxmmVsnASLENjX+QeTFU/Tbwn33Yk8eI0XfOcRJxL/SnpGx9nuoQQOYRYdgpdBChzRg2PyaYtP/nkDENeNF5sbWTc+MZGel/bHDSeREBQTZZoDhHwjTY88V9vFcUHX5pxseGswVmQXR19522fzxDV7TBsPLLiSWMgzfaqnsIq3kcRUVo+wG2fRIpo+xvz9UGeBqGTwBIToDn8IexTYAYR7k8IZg3sUfxSKps0R1HHPkUv9ieSYyOtaen9nFbDzs8YCwKsTT6ScZ1RVOpW20jZcdybeNuaV8bgqiTRU4mC+zZQxXD122EIjoJriu+24HGNgp2246wS7zvmiDzGe30RU8FT8O1GZmIwYBPbDBIuPaEwUd6NsJJ1D9/w9qBbZ1FcpPSzhFLTTUu+hnkIqKNIRyhpRdJpEyU0bGlGRza3E5XKZ4iOfbMBtkETI1de7fI1iGXkLNz60nzCIZDYNGIg0spIi6WaPs0ibAztuK1x2bjMJqSeHHSKp33tF4pehg04iZ+vLKB8v0g7GUrfU7zkF1clQ7YMuuLM1jHlWDW2ZD+ljiq/wbIHZBRPG2iy/ESdsja6RVYaH6dNVfrT284yBsx2GFn1bDpH70JJwSKTWGxDJpG/sCDG/srIzWp7aqWaCsRRcNnp4Q9+I8BJWCw7WeOQckw6wPLTL3ul9nLpiQKrzijS+iV7PNi3gneIezGwM9PktmlsAXa1kYyPVWNL9mDq6PIPULkp42HWYCvnLLDejE9qFLjK9qm3nf0welUchx97FxXpAzef6WRZVh+5HPqBiyuzWJrdGO5PkL7zLgWaizcpcOKJy08IcQjqOV8dB0dRDLUsqpxxUfY+yxI19GW69NRVF9lGR+ytG6YLkJmE7TB81BywNJBFjmWivigw9ANZjG5Rh1HMSRBBgcCDJh+5gUyOEUhUFF0TBQPOCGcSVCLe3buff7FxFpLLs1AtTDPkTNSA1e6DeLY8YxzkaFB2fOSwW/fFeL7QqwwCcWNVfSDaMovuWRScUQjrepQTbj0MuzPCYgptBTPy+FTdp70IW6Mw7tMrSVUmB60BOf/C7m6vLpmTTzuvudjkcqnpqpt+Obj65pcFV6csO5WRWZWWG9p1XuzH9L60h7+Lu5uOa5XOs0OXzaBDNjqRsWtwia6zR1qnWtxRdLJTIwUGXWpdu4ByK/BK619v22x5jHdnwF1u+ekiM4ts/O3m2k1kfpgui2G/MchHKZuCE6bvuLbauy/DuEdRpL+yx4QPr2g8eEvTHyTsAearOrJ5Y9vwAj1qW5oOeTQoswebPOUVGegd5hmRio6CHO0+9rYpQ+w6chZp/RHml+mH9eUcWjhi+71ZXVi4rNeOgopU2dAu0nfRfZnX3LRxEtbLkWXfS3mCRqpcl55Kdmc0kGybK+NHQjINy4sP4GxFIrnZdBmltsIZZPEiPuUXedKP16qeKmKkQyyIdRLvpORyx16LyE/KGExO2Df1OIm0FlQaNGnMhiI/vUU595g92IaiJf1UQjezu0ab40cGn4Rkauf7hXQxS4gxFOOWYtBtpWL1yiRs3iKvTP0ytMLflunW535NthMW/Ivd3yLTlTNs6SxMutE1bTZRDL1uJA++bo6DoILjAENmR4w9AJnoRB4gRpZtoGKkJpE2EIVPWnmSUzLHNXBVDAl5VKkn2rg6SH5dYZZugqFPVlFce62/T7fsPN6WXFKqttfg4/2RS99iNrR9ZcxLcxQsq+MTHuTDK770FLYzLEn/t2g/Zo2FdO7wAul7ElJt7O2kzihkKFQOiw32NPYcpO4ALzBw09iVyrcNpMSrGCdfHeFXSqEKxIJVhGHYH5KfxbJfOmbp4Cu77I+e5csunHfDq/CbFB+6tfOY08SnxlvY5b7u0jfhx4teXphP3YRxJ0HutUx2u1KzwDgZeydBgBWE/GHmHc1ZHwa0WRYYiDa5cRpF66QZOp/htoWk1bNpODS6NljWbyTEeVdL5bVLnEUR/IphUE3PsrXy2pXH78uv/gR6K3zZztzQ+OfgB25BDrYgeQwK1wTyGLsq41fu0mYVvZtRGNVy/ynSn2Qi/Z/LEARFeZK0CL9Rp1EQ8nvY6yhYLT4wCWWStMSAzNfEoUgzdnmGJ62ew76TzOPXIcyJFJVry3Pr2GU54lKLXZ6phDUW1KG3Tx27Le13CQ0ZR+LhD94CMxfd4nxDm6/crbdfuSt7D9n3Zdm6DsYReE7BuCUViPweT1p/q044s2CGn6zLgWpJSkZtI+GWZhmmrHouH186i7eP3s6jbCLlG3hpfH36ptHasnxxHy8fXbd5VfUrKldmEaQP37duzygsYA99EMtPKA1fyiOVSab+drZvRlHnbILio+UnKmrfM5bisfxST/8UUddlK1QXz3XLR/couu46e7DHmQ3KScS1SKZoxLoxmHbdsgbRR2/zS2rrz2EdHy8/dZhbRU4WPykrq4fUKxr69G6bfcMitGhwCJg9mFmFmDgMTc4imviULJ2FyZYyj/D+/niRe98wTeXcfOSkv2zqr+BpW8msDJRKchoRcgWkWEcmR69VT6a64hgyBrZVq7uoz3i4HLMMWJH6Lr8i6SyZReqn0aTpW0ZeUR4+ujJy0tpQJt+ng1tfZhJhvhjaONWh9+MHjIyjoAmG2zB3fPryE2vbM4vezSjieoYp2xzFbzm5t3y1asyzFaiR7fpnpTOKYn3IARQfuVY9dxC7aYu0r1Eam0EZuLrlkp/PeBZto68uO8Onpy+vVx2XplcReWYDuz0sJR5ZujBGx4BfzoaD4Lu1GMLmd7MjqiJy+kuTepulqcHGlK7kMBtmQBxVB5NUgMrh3u2ADJofzGYxcU1+l5Q1Lj7DV5ZHOZgiap/sqLRcLEvnLDlp9bLqlNOsOHWaLsU5JCllGaq9uGQI2oedzAzi8AduDf0Dhh4dB8vwc9rBc77m/9w4GcisorczCo51534wP8Xn5IEq4+HLvmGSFdmY7Muun005xqUKUrXOrzIgc50EVclzFFUNjW0U/+H815pWX/SC767W+pK1bNklqybIi7TflpdGb9MkhNSQkSa3BtYdFrL0FDkKKQr3KpiiYzj4/ltwPDa81UNaeAksR1399ZdJhURIR1G3k6CQaDM7IdLKoK7xW6ygoyCPeMWIq9q6CIvSMQWvNGSdCmkDskNgR5ofAnlOjV45Cepx2z99rq0OlYi6vV/Ooi08FlQx1nUZ4CqyY8o7ibr0irNNGkyW2w5ClpyYL3F7ZmGo8ZR++EPYq8BUgmVN/E3AUbTwcsXVKT9idOi6F5Jl7VdxR0HR0Q1TwlF0dMZeIRigxbuvjAZ8p1QjZRDQPYoyaMVp/XdxnCaaRURj3qHIn0UkKnSVEb9n6EAG5SzEuNZttLuCJ6Wy6JpS3KNs/6ARR8DQdhoSD5VhKnok2P08/JARnAVdxQQchinD5sVHnvCXwVVf+6WE/ruvflfQK2eREBbLKHRbxWqkJeBc4oM9jVDzcxHgDpde9SPAAdrI2o/g7EH+iojv1lDZzsCOU3Y02yiiSd9oenqTd4tn31AwgvxQ2I6BTkMciP0k3sJsInQnQbATzsKsQLWXoQxdi1vd/ovOov+X3zn2Xw+VaCOgjsJGo1w8a0RHZdY9Lo4hb4nJVaNuoxbNIiI1XZmaHiYE/P3EoRXODaIw0tp2HNEg3PkDjw1/Ozv0GHicaZhZRVQvHuuNs4j0iUurlPKDU4mVVkpDQB1FGjI15MMh8GHOXGWdAyvRQdTrJNx7Sm7Y1rDOKkLwevBv2eWusvQ9UDnBkr0pziKcTdBthK5DHEhYbvyBmU3QP3CXQiYSXIrixvZ1T3hLgr9k1O8s3HEoktyQ2vOSMEzpv/1HQB1FdcwLjV46i6pOorpqaTXjKkdLUPH8tNqaP1wIhM4hPnMIU+28tj02kwd5YkETdmEJyvgHdDvLWvhnAhvb3K9Iu+p3FmmS7HxxKHB7eDtbr8EhoJvZvcNeRnkpCfXOIIqKpqqDcRbD+KReFLXhoIv6zp5FGN1CD2Gi3KuQi9kmNcnnRDgVTC9aTfDJGbF0Fv3d4BadcxSThmnYMwR0RtEdtDKSu+OC2vUvMyVVimYQUVmYV1szIsbdxWpSiGz8rDIcsr9Cd+3JrU2HKX+5xB6CyElEbZY8l5wv3O265rHBjqsvhIPgZjYWoPAGXgOO4yNPTJ9VuHzKp4tCK3R0EPyTdKpE9SSp0NRToDOK7nHkKK48UDMMVveaORyG9HSTo2WdycrdUqcSubzcWRXTRceFmFEuNnEY8r8wHv4rhlYmF3QSoeEFHao06CjCiPx0Ra6+1QmK9odL56YTGuR6kkQNzSiFgDqKUnDVS1zUGNQrNcnNN9Owjdew6JnUvCc5uVapTqk2zlX4ijug8Y+cBDlJM3w2NCyj0+CR2SMfvs3UZS1Sf+TJeLfixuS7FSzv5ir2sp0rgRpRX187XFpN9woBXXrqFbIZfGl4B2F8fQ7Bp6ZrvNy0r47mVUOgrnHQMp/+C3UIl5xoWPONqzHDOPVkrva0I3I+Ybb9bzeb2odveLvNqmC8rVvH8RWspmS1IqAzinrgNPdbGqsbXv0pFMmAT6PqT35RZ9EfbVRKGgJ0zllOJD57oEtIcwocd2FZuOwUpiRO+Twqy9+yIJk5LruW/hJemr6aP9oI6IyiL/07HE6iL00dDSFpVndoWpfuGGjvRf3ISbiKk0KoWEbK0PmwwC5hqV7jjoDOKOobAby71CPUh2fPOfGJvcyyWt5Tfi8ULqOfOwMRN8HZg2v6ZaAyn0+LLRLhf/4aHsOP4gW8tM+Q9/+YbIhsxg+CQeNEE8NK+m8tCOiMohZ1m5ZdAABAAElEQVQYlYkiUD8CZZwEpdv09tKUmSBYnoJW1b74WQ8eeWryXYr2+xTDtfhkKW8rrvG+IaCOog9Q2zewX5zeCB5cXHvmIelvlvvEXpf0OvmGY02OyMY1NNsQ1lALo4QZf3gzG/8jin9AyP8+8vh6P+tR7dQT2xAOhYxPjZNIrx4ioI6iXnCt27AM46GziWWUV9qhQ8AehvGxFdvEFr3hGHZ9P2YVvOgnYJgbIORy1HWPf3OYP5B/7XbAXehnPAbSCxSqjqJ+6OOju37+PeWYP/upT3yGrLh1q09kGU7rsh+//OpPoI1ceAr/c5fuZVbBkBfnHnQeNuDh6hNKQCO/jBdSd/dvteOxkUydUURY9DumjqLfiKu8DgJll1zK0ncElY/Qbtq203DIcGzlJVg1yvJNw4H54Ymn0AtEp58iYcYp0DG0W2c7jl3X4GOBKJgwTgZ1sBaVtVfRzTsVkQPL8seJLogaEo9lMYlTaqoSAnrqqRJs5SvRGKTd4OW5aY1RQaCIk/CNG8njvIGX7RSYZ6cFK3EOkjZh2xZ3TDKcQ8P82BF9BnLNxkWsRpcJ2nRKE4kSprEV+rRyze8HAjqj6AfKKkMRqIiAOIS06nQIXqcAQyz/SV1ZbuqkJWKFDaw7rbXWzJ85AbW6lrlPUWZWEW5m246hzESgDK3VII3WgoA6ilpgTDDxjuoiT48JTn3OyDNMfVanBnHerjB8B9kflJ0ln/1QtS/sFkfx0EDLUpMAa3JB1MlHhP9xb6KFdyrCN7ZxAupJdXxVNtImlG87DdHIDYvQuHU0XTcC6ijqRjSHX5ZxyKk6csX9wWL4DE1eu6s6CBkgdovDOP+NG2k6BmYx5AqT/O18Hk4/GWdBbiFRg8tRpgLzurlszcry6aZuWVlK7yKgexQuIvWleZd5R7cYim4NQn2qRpxEtygn/K0MO63x3iBQx3iw9ywkzkFoBmN7NKbZ/M6A5Q8ZNfD7FKjXwqMkw6xd7WpvanekkbteQ46AziiGvINGVT2fQ+p3W+swzHXp3CtdwoWkUEtxELKpLSHzTRlDkPJHjLiJzbwJOhccfWo217pqavJlO+8zVKoMPRqbCk1fCnRG0ReY/UJsY9krQ+GXvF5zacbKGZhha6nd53XrxhmEICSziVAGc9uxdlSchOQz3aEyTMIPlxsHgkIuP+k1vgjojKK3fc+7S+8wD8ZlHWNIX6+TKGu0y+rsNjtNXrd8bTlEKJxFhMMu7jBsynjcOIR2lvl5CjoOzCRwAMrMKPgp8sFcevsMBve4VHUUcTx6lcp1GGlGpFcKDQPfOg3kMLQnS4d+9S+dROgcQqcauQumoz86Bts5UHeecuJjTWsNHHBMlr+nbeqTNmSX1cSayozENi/GcwXbFWrSQdm4CKijcBHpbTpzUPfLmJRp4jAY82HQoQxmZWjrbJs4CYa0+GEYaZNlcsOlp/bnPOhBzHKTYWMcylU3/XLEyIkduu6FTk48Ge5PZA79dgWhkTBL47gMTfUWAXUUvcXXx13uAl9Z5tl6b4UuMumY5I9sBuGoaCizjGVWWRdN72vVNFx70bbQOYiBjeYWoduQoSezjhAGOgm5zEzDeA3ShvT8oGzVa9dlL2lXtYTEmAlzhqSRv4hIN7IjLAYVk14alPxxlpt25yQw6cag0EhJ/TSDlRBoZUhdK2ukokUxqYpDEf5VeWd1ROgixNSHt7lxCHyJru0AkvU5JBvBofd/wxQ1zFJUWPeqr78sSY6crNlE8qSTj4U4CF9ZmJfjKNSGpUNXW4mCXBuUlRgVdhaVuNdQqRdGrAa1amWRZ8yrYJDH021AFRkuDzdNZyFOIXIc2bf84baTMN95Amn4ol0ruOqml7vsTTrbURSZTYTOKWsvIsNRZDfGq7FmVkFAj8dWQa2+OhzoQ+ssemG86oOuPk6j1k7bQcjwEodB1OLlEY7MN4MR/9BBMMVPjj/3Zr+TiGomY8nvOiVpRLcoFJqhvi1EybEKdY9i8N2tT0WD74NaNSg7m6DwKnXylKZzoOE3xt8itgccl6Pk7+EP3BbSgqCJTNYLOViVrWjWbCIksyVZFTvRtPJQcjEeHWYa6SEC6ih6CG4J1rxj0u6aEmyUdD0jUJezsGcPjHNghWZfXEY01MzmtXX2VQwC384Of7Qooi2KbbQ3kZQX8Qi1Sh/2UlfCqKbG+o+AjIv+S1aJPgR495S/M32ciud5ZY7ackxxOLqjzDL2zQ9iKedD2YYvq36+ZuRNlxDKCGOMh+4ikhzFWNZq//7ErmsuMt92ohwzk7DJmFngipyEEItDkDRDO6+CEJuVxvuCgDqKvsBcWog4C68Rb3MTmqLMbXrhK3k1363Ctqhq65+OBj7LyNsOgnE6jbQri09aHeaHHKP5ROgefH1h57VfqmNtTC/4W9nG2ZiwEVx9s/+0U5YeoSMQCl87fXlCHw8zNrLjhJrqKQK6md1TeLtibt/NdtxmynzedWnlNi3jRenceiXTxQ1BScbrl9yGxI7X2CLbRXA2EXV2FIvEhcPG/IulJ84qOJJkdsH86u9PsHbeJTql0aI1u6/MYiIMsmi0rCYEdEZRE5ADZKM3TAnw5cm/zFO7r45d346nqTJxTbubLLvYi1mFyA+dBmWGckPHwQWl8D/mh5OHkIZ7FYfffwsmFVAQcaazLt9GdnLZyeVgMyUQFhguqaaHCgGdUQxVdwxEmb7drWJQ7f0PySvbcpuHr67wFTpJ27S+PLvcF7frMC78fbRuHp1FlnNw6cvyd+vbaZpo21mwzOxD0CvICGh7B0lGBTanrJfsQilxakm5ZXbajgt9pIXkaDg4BNhDeo03Aok7sozxKwKdbVyL0I8yjc9RdGYbnoZ32xd0DnJxliFpY5rba0v0D4fed4uhlF+yY95VN/n3J/yzCb5cF8kSmVFoJEbJnFjO3gSZ6dVHBHTpqY9gD6GorDu7FnXVScRhNE7BMXM+5xGvVSUVdq2Ikv0Lhp24HIuVUQDvIPR80c53+ZyEjy6Zl8IwSag5Q4iAOooh7JRRUWmcnUTr0KfTu9GxmXAetM9io2P1qmAos4YwjBxDyFiEc48iFHnoA98wG9dMhfsWraC8YRC+MfXbCV/T7Dw77qsfyytFHKupicoIKOiVoRuJiom7u9ulDkGlioGTuus9FCdRYfkk0R+CRV39IvzoRBpwFMZJIJOOgcL5jScuP6Udi/XNKPI3sSmVpia1eSToXBm4qb3qoNTfSPkHh/7qp9IUgVIbxv2Aqyaj3cKSUwvvVIQh4lm698rxci7Dk04ivDdOgi0TCWmtpA/A7Gf3M9IINH+ACOippwGCP2DRiTu3JgOY2yxXjhhBN99mlFYmdYU2jU7Ki4TkWZWPzCYoR+Kpxk8estsh9yqyNraL6G5mCv5VLJjq6GuyFMnZhHEUmE+soWxS9iyKCAJNsZmEzcxpsF1E3bKdBCvrNSAE1FEMCPhRFusab2lrmvFNy5d6WWE3ddP49oKnT9bE83Bclp/0EJcNU9gPZ0FdxOqG8xg4qPY2ifm8uE/ZWvKkoRIKU84kMl+uE0INB4SALj0NCPgBi3Xv1NrUSXMStQkYYkYyg3BVTMs3dHZP2HGXCdJFsA23rsUNJJmwnL85ceh9+HEieImOyFYzaOI3sovuTZSfTSR1iXI6WkRZGhsqBNRRDFV3rG9lsgxZv57S1xuCvqWmrOOyWRhHbfc7isPvu9U4CONMzAyivcVsphWN4Lm35P/uBB1ENSfh14k65yw5GZKobRobBAK69DQI1IdQZreGPMuAdct7COEqrRJnFZkGkXa0tgfrJCPzy3WQYZaWWAxHYX6cCE4iz0HwpFM15+DCJM4iqZ9LaaWlkpWl0X4joDOKfiOu8tY9AllOMatxaUtQZlbh2E77a7NZPIuUHcYyU+gguJnNC04C8jiRuDp/FtHYffW7ajDWbKD8hToYPXQDm2AM/aWOYui7aPgVrGo4h79l/dPQOIsazLGrMT/N0TQGOsn86lv8n+hwebQOXU8LX9MlevCUk25g1wRqz9no0lPPIR46ATXe9PkbrLrsVLz/zSko63cquj0BZTasMXvg06BsW3N/4qrCDuLTVB7jpc4hE/LKXIYLIROPEqb034EioI5ioPAPh/BeGfNe8R0O1KppUXivAvbUt9FNqZzBFcWW1pZOosASU6xB0TJZyCFWWDph8aCfyHcB+RSlddAK3SCgjqIb9NZf3TofDVOPaxY1YusPvlBjti99uc0yihUa6M4qyrOw5bcwe8g/yeTIaMBJWOPEijqExZMRj8aeZxSvppRDg4A6iqHpivWlSLqhXF/tqKpturOIjGIa77xZBWcS8nOpabOKNN6X/dGz0oqK5DtOokiVIjSh89LlpiJYDSeNOorh7Jeh1mrcnURa54ghjJZt0iixHJR3XJb+hvY146qxH+AguGHNc1D2jCRDeKEi4ZX7eQ5yy2ltIYFK1CME9NRTj4AdUrY9vxlHfdmpSL+Kw8ijzXIoZiYBs5328l0NToJjgQ6CTotOoq2uhHnap5Unh1gBPJKV0thr/kAQ0BnFQGAfTaHqJKJ+FeOY5Qwi6oxYTSb0use9qSOEruDqTz8eAZnbjsFNd6qUiNj87Hgqi5pamMpfC2pAQB1FDSCuIxaF7tx11J5UVRuTOBY6PRW08P2i5vJaKl2vC/IcRt4SFDe3u7mue9ybUT3sdv5LbiFH/tur4RDxlvZDmO8KVfGVaN5QIaCOYqi6o+fKRHdwz0UNTsDE5ETQmJ6Ao8Df5FTQ2DIRLJ9YDII1HBTFMjx/2G1iaiKYmpsOJmdwC+BzFnQoi4dPwXb6jWdjgjTxsvQN7WTbXYNpzzTSnEXZjWxKtWd1fNnOdga2Vf7IM74WXPXpxzuKxtvnFJZIFtqTKMFPSQeNgDqKQffAiMi3DVRak4yxhSFuwJC3VpteMpoq26B5ibIyUbkBJ0AHQDmTM5NITwYzcAYrx+Es8JVUvnQ2gbzWWjNYXVgx3BifRL0Wdu2aS+EMZBKOZGbLTDAxCx7wLpOYocwfON6pw4plnIWttus47LIy8Vvf8l/B/IPHTBXqh59BCprANnQSZTjVQ1uiXV11cz3aKpeiCKijKIqU0pVCwDzVw1DziXYCRru5vArD3Apmd2wIZrbOBWtYDlp46ETQXIkchjHIMOhri6ulZMWI4WmmNs6YmQEdU2NCnBL0gHOgJ1hrrmGmMWEM6sQ03QYcx4ZpM9tYehizCutqTE8apzO9eQ68GsG2TTPB4Vv2WRTVnUWMSYnEbX91Y7ByYgkzpslgbWnV4MnqXGKb2ghs6fyga+DMgEqIyCClfffPPNRJZMC2zovUUazzDqxDfZ6gKTIjyJK1YcfGYOFIaGSnYHRpxPhky6Wc1cUVmOIgmN46G8zt2oT8tWAZT/c04hMYgYYO5WaWgbypjTDaqNuEoUubeXh1gRDOImRPYmZm2nwhtQnHsLZAR9V2SrBzNPqTs1Pmz8Sh78rCsnEmXJZaOYU49jnIbwqOjnUbE5hZYDlrdtuGYOnYAlSIjKaNXw0nkrzN++rrPhNMzk0FS4cXgubaWtBYwe/SwflO0ClA10k4yAZ8M9s1txs4o3z5CPWs8/I7iYISCJhe6xAB7bh12Gk1qOy9221jlyWDhvUpr31WguRr134Oz5owqHhqb+BJnQ+eNFZrmE1w+WfDzo3mWXTtFJ54YdiMQQcvsyQEblwyooOZAx1nF6snV4LV+SVT3555JAQjg0tN0zCUTTgmPmVj2gAeYd4q5K/Nr5gyTFiMk2AbKG9qw0wwh1nOBJzK8vEFzGZWgqlZ7F1smjb6ra2sQocVQxNwaQoObOX4UrBw6GR8zwJ8zdIPP8tKf8Snech48h88w6du6byb3/AFgx11PX73ETP74ayIMqYxy+EeC/Vmms7j4Y9/CzIQh1M+de9Rjzx88+nTl3ryy2XpLKIcXuuVWmcU67XneqB30ZmFu6krqkxuwBM6DPYEnnqnYYBX4RBWsInMJ1waMBrwlfnlME1Div+nYdxWJ5Y6T/hcNoLNDQ07DDxpZvAET5nuslBHLmTyWp7nHkToCLhhbWY22KOY4T4Flo6oAx0XZwfTW2aNI5jdvjGYxAyoubQS0IHRQU1vmTOzGnNyCs5hEnmc9Zy8/yj2A45zkmTqc5ZCJ0gHMY29jFW0j8s+dEZG702zRq8q/9zzz98OFrAfcurgibDtRxeCTadvheHHb1ujPcSSenGWw+W8VSzXNaAYVDNOkg6thWU90m1+1C44waVg+SCcG4qpnlHQhNX+KeEgKCAUWU2U1hoCBNRRDEEnDECFtikrJplLMbR+XDIyl7FGybqX/Op3Bfe//3YzK2Dp2uaZYGYnDDSecLlpvHoSxgpLToxzSYcGbhIzjc1nbzdP6vwpThrhJgw5ZfGEEmcITdSj0d+wd0uwAGNniNriOTPg03RondEs/s8lLeTzh3lm4CAmpjBrgROgk5iAkW2tNcw+xgROQ4VP49APMjl7YP2lY6fAY2MwQycCYzyJWU6rCaeH5SjurywemsfJqUaw9dydZj9l+eRisHISS1VYlppqH8mlc5yGo7j9/7k5ePRPXZIEq51zGzajuTTHi7ptOWcHdIcjWIa+0GnDXjgH6D0D50X+NPzbHr0nmN6GPRPUYXoJToTLY3RsxGwFTpX7LpwBTU1ivwbxFujmTttiHPLCvuOeE0/UoCcX1dRrnSOgjmKdd2AX6vMGTph836zCnCCCsV1b5nHT8Kk8TW4DBnLpSHi6iDMBPsUvw5BxmYTGjkbrFJ6UKdosScHg0gkE3NOAIW5yWQqa0chzaWrC7GM0sBy1KcyHfDqLzt4FWwFaGkku9zThlALoyr2Q0LhiAxvX1CzKYGg5M1k+vmJmFTT21M/80hvyZ1GHzox60WhPgr4JA/t/vfNPgw9/9t+D7zz/KcFvXfMKM8PhXsAyaI1DoDOCg+BeCJ3UDGZTG8/YahzF0tFTwT3v+Sac0Fpw/osuNrrY/3CzHOqa5SLqdvL+Y8HysUWz/Mb9CJ62msDSEvvAnODi0tz2ENeTDx7Fstgy2oRmAPdJMOIMY/Hr+4NZyF+FU57ZheU+7mNgtrfzSWcGK+DNJbbW2kZUguMHXA3M6IpeJWYS7Bm9RgQB7cwR6ciKzUg4CpcP9y24eTsFQ7MMo0Sjyg3dS3/tcpfUpO+GUVzBEtBGPAnTOJp1fyyBzGJpZmYLNoFhXI/feSh8hwF8ZrAJzr2FxcPz5j2GFZRz+UdORvFpnnHOIlbhSKiDOb7aHrk0gu0fXDBPy2bfActZdBTc7yA/PrGb2RAMKg07DfA0Nsy5LzEFWVwy4pIY28nlMp7Q2oCnbxrmP/mb1wfv+vd3B/OL88HaGpZxNm4OvvS2zxraBsrXoBNPIJ3EU/os9KS+dDTckOe+inGQePpfwdLQuT/6GC9mt//tTWbWwH2cUzgJRuO95ZztcH6T4fsfaOvMpjk4hDVsuHNmhn6Ag+Nsgh246YwtmLnByWGDm5vcCzfuw4myec4jzMxp+eiimY1sPm+nmRU99pd2o2wRfpWOGx6vhSUs7K00JpbhNbCE1aAjj18lHAQrql2Jw7fuUzqjWPdd2NsGcIZx059+3giZwVLS3J4txqj5pN78+i9gOWkORnYTnoSxLHIEa/54F2Fu96yZifC9hEkY7S3n7AxamC1MbgidQIOP53hy5pHZKTw9b9i72cwQuIlMp8QlIy6vcFnFOAIYVBp+mXXwdNTkDJZZNkIO9xQgh5OFZZxMWsRJLOaZGQLy8dhvjDkNJJ0GRXPzeQrOwywdwcDPnLYZesxi5nLCOJmFZWxyN1fNMtix+ePBRS96QvDxd340uOhRFwansG/B47xzfHKHHrTcXEJbeHgBjhF7FGY5KIATxJJZyvXon740uPVNNwRTmyfgtFYwM5gyjmt682zAP7af+jWbcGqQxbbw2rx3B2YecOJo91377g5ece2vBfv3PRjs3Lg9+KurXgfnPmMc5RLaQYe1ypcOMeNpNDA7Q/vpSJprOGEWcOZC606HAUcxyZNS4cuJE3uehnipS51EKbjWB7E6ivXRTwPV8tLfuCK49S03YDN1m1k3h131Xtsu2A1HAiOP0mU8ZU9uwHHYnVNm9mD2H5A/A8NHA22WsMxsYDL4xOc+Hrzzg38XbJ3bHPz+z77azDDoGLgEs0bDCQNvjqpyWQfLPDSAq4uYWcCAzpzOPYgJ80TPE0urcCazMIrct6BT4VO+ea8CDoHLOCuoxydx7pXQGHLfYwOcglnm4nITdDN7IODDk1Ivf95Lg0995dPBt+6/3TgqNpxbxt/74mcH7/nTfwwuv+g7g9VVzCAwi6E+nMFghwUYwLhjFjaLZaIWVni4uZ91cXOdL/NxiY0zLM56uKTUamHTGu1fxdFdnt7iLIdGn0ttdEQNLElxueyv/+mvg7vuuzOYn58PHjy8P3jNx14f/M8rfxUOZyl42gd+siN6df/N4Mm9IPYiHQMdRHvpCc4COzRsIDKx7LfnSmYUvdRBFEVqHdJp567DTqtZZWMeyvK8573fDB75oxfGqu376D1mX4Dr+vNYSppuv0/BdfsGnvgbsE1LMP6wUlhO4tP/ZHD7XbcHr3nLHwS33XVbcPTkMWPgzzvzvODf/+IDwQJOGC1iVmBOUsHoc7ll6yN3YfIBU423p/kATyfBz3NwyYb7GTSgpJvdgaUnLCtxI52Ogk7k1IETxklwaYgXDfJGLDHRuXHJiPX4xE5HQMex8NBJ46i4hPaiP/u54OZ7+EmM9i1DAwsr+9AXsczDl/Qgl/LpLGjU+Z4FdeXTP4+omnrQd9dT91J04rr5z76I5TroghlCAzOKqY3hMxxnRSsnlnH66aTZsJ7ALIyG3LyUiJAOhXguT64G3/mSp2N5rH0IAOB86NlvDZ5z3YsTspixuu8OsOEyE09p8Y+tBnZwFI0JOLrdT/XW82SqDfGAMmpZ2smj1qPl2wNz07vr3vd9G04CRzixxk4DTQNMw8+nYS4fHXzwoeAnXv0/gnv33RssruBp3DzpYuYxNR38+cv/NLj8tCcbRzCDp36ektp42lYzQ6G9buKU0tKx5eDY3QfNUVBuik9hxsJlGrNxbjxJOMS56cvTVpzZ0LhOca8CexQzeOI3x2hh5HnqifsN3K/gkpWZ+cAR8a1sPt7ff+e9wTN/+7kdsOgo5mZmg2/im0rh50IwC8B/dBZcMuKxWbaRMxjjnKDP3med2akvkW+/42vB/IblYNvebcG2bTswA4FH5aM+NqeJ1zw2uLmBv+XM7WZGZDaw0WvkbdqMpSfq932//rzgvv33hWw5s2rMBMdX0pe8RH7FUG1HReDWYzXt7PXYa/Xq3FNHYau6/5P3mVkEDaF5gscSyiJOBZ1cXAi+76XPCQ4eOWQMrV3ney69Mrj2+a8JNp+13SzjzG6fg8EPHQ6Pj3IJiS+/8Sgq33XgSSXuc3C2csf9dwYnV+eDDVM40rq0aL7jtLi8GHzjjluDmbmZ4GRrMbhz353Bjbd8JViEDrPT2JdYWgiWlnHUFY7jSY96QvD3f/y3xqmRHzeSf+LXfzL47Fc+F6kI9H79x14R/NILXhpMwfnxuC8dBWdRnPksPYyjtJhQ8JitORqMpTTux5j2wwnxxcD/+TfXBtff+p8m769f947g4kddZByFmaHQmd53IJhewPYzluPodLiMde/x+4NvH7gTtBcH3/0j3/smTIYuuvvGbz370h9+iplhiIJ/+d//KHjxe39Dkl2HKw+uXA0P1ppaCq5vnNfg+p1eY4CAOoox6OQCTUw4iwc/dGfwiOedX6BqcZIDcBRcgjGnkGAg+dTNl8L4wtvRh48E1/yfPxjcg5kFN607F6Ivfe6Lg1+8+sXBRrxwNo03puFNgiU8+Zs9DM5SYJg34JQTn/y5t8FlpsOrR4MXv/6lwX0H7jengciPD+msywu22jgDypK/sKT9r6HDHsbchuCOj+AtZ1hi8z4InvAfefX5kY6gm5mcDr70+v8INmCjf2ozNuy5GY3lpwUsv83hVBeXtKgjj/Ryf8G8r8GTqfAT9zx0T/DDv/eTwdIqXkSEczlj9xnB3/3BO4PzzjvfOIT3XvfPwV/87RuD1ZWV4Pdf8Krg8XseGyytLQWv/eDrg8/e+vnjdEzvfec/v/uKJ19+9sJ9x5776B+4ODhxEien2tfebbuDb994x6/PnTP3esmrGi7evfg8LO3NNRsTR/FV3v2rS6ce3nTupn1V+Wm99YMAhqpeikASAW6cctmozotr4ItYz+cSEA3mBCw3ncUU9ge279gWfObv/iP4j//74zDo8eeXt133zuDI6nE4lHDdnp8DpzPgy3KcSYTLWPi0BjZ1eYqJSzIf+uyHg8NHH+6s2dMZcNnJvMDHeQvSXM83m+xcopKL0U4S72wsLgbnfM/5xgHNP3Qc4Sm8xIZTQqIjVF3Gy3hbzttlNp2xU2GWrdjObefvNg6Mx3t5HJd7Jdw34bHXtfay0Re+8WUsuWHTHrqsrK4EDxx8MPjgF/4dTgUvzmEp7A/f8trg3gP3mQ3qn33jLx4/70cu/cOjF6y+41M3XX8Cs6SNJ0+e3PDfXnjNjy/MLzxq4znbv/DYR2LfiPDhD61sHjh2cPX4iZPnSPOqhAv3LPz00r1LP0EnMdmYXMKuyzy2nA5tnNx4tHVLa6b1UGtzFb5aZ/0goI5i/fRVLzWNW2ZIai6HT7+HP38gOPDJ+4N7/7V7p8G3pbmEQyPLJ2yzCY33D07iM9mT2JPgksqFFzw2uP/jd8HOGUtn2kyjfs1rfsQs53BzmC+XmR8lAg86G/LjvgePyZ46cDJYwnLUjz/xB4O5ab4nYDghpPVPNDNyCh3nYES26cP4Kt6feMUf/5r5xtMsXho847QzhKgT8oW8ZTiRE3cfNnscfGubp7O4x8A9hbX2zImzC27kb8QRXG6m/+v17+/ogGYGSytLy0tTK1/cfuGejxxqHvnkkRNHl5GHCcrCEpzahsc943GvuPLyZ8zBScxBrwn+ocaW/7rpv7YBp7kf+7EX3EMHgTjgaMJnrjb/7K/+bGXx3sXfWLh34TVL9y+9evG+xTd2FE+JLN239EPL9y3/POhfRQeBQwMPgPTbK8srN602Vh+gFwpwoCzYFmzBIS+I4/xIr1FFQDt3VHu2RLsW7198nks+g5fEzBMwlkP44hhP4xz63P7g4Gf3d0jvS3Eeh794IDhy48Hg2NePBCe+Ef5WAuN8CY2/78D1el5cKtqCz3dse9QeMyvg5jFpuNH8f1wtRzpDA39i4WRwauUUDC9OTPFYKAwuT1BxeWeNMwKcOlrCBjRfluNJKJ4g+vQbPxpcccl3BbPYcJ7AVINLO/zjjGASbzBPI5zCMtHM9LR5kW7Lhs3B5g2bgu2bt0E7OBX6lbZv+ciXPmZmDNPYUD9t12nR0hMbgusv/+VtOD21yXyCYyPeA+EyUxOzHjqtPU8887f2POns/7X7otN/edfjH/E7Oy854507Lz3jH6fO3fjmW+699cTy2soyPn2+utpcxeneVvCbv/ybH4d7u+HI8SMHwdq4QugP1Sew/z4ziZlHC21YhePAx0hCPa9907U03c2f/CGDGz77BE+xhikUrr/5x7/+ERQ+jBkd3rILLgDdhXAA71m4b+nv4TQ+QRq5MHt4+ql7Vp4GtlOojLf8gnuajcmbcEBqojWBD4FsXF1YW1hbwqGzHUuLS6cj3HbyxMmNwR/C37W4oKfXKCIQzuVHsWXapkIItPa3zsMG7+OX711+w8w5M6+USjsvPv0DeIrYDxu8A4bv1iO3H/q9icnwsfvgpx7A8gr2AvD+wN3/jM9TYCmJG9Q8sLTjor3m6Z6nhyY3cLlnMnj4ywfNWX9+KwmGyiw38X0Bzgp4lJTLP+YILYw/EsboH13GOjvNDm1P2/z8yrW/Grz91W/FV2g34QW3zcHW83eZZaxj334oOHnvkfCpHctYm/G9JH6Blk/of/d77wwe2P8g9j7uCY4fORY84dFPCO548I5gcW05OO+MRwZb9mwLNm7aEBw9ejyYwHLP1pktwYc/d13wO3/7+wKFkQ9jDtWhG2YIV13x7ODLX/tyWN7W7a4H7zJ7LdsfveffUGE/DPi9rdbak7ecv+sUnu+Pon1LK63m/TONqcW11tpis9GY/PO3/e+n4IkfR5bwigcvWOXp6emVbVu2nY9mb33fv71vOxyIKSENncLrfvt1+6YmJw8vryyfBG5b8JLgBGs+fORhfKSktePE/IkNoENXoOdC3RrHTh7bjTnX3ESj9STwuQDlD0HU/ITpzsb9i/ctY4bR3IQ8bm5cjkeD29FUTN3wMkgzODW1htcjW82dE82JxbnW3CMCvEzfbK3tak1MnWw1VudnZmb2B88IjmBmF547BhO9RgsBdRSj1Z+lW7O0unQxXkSbX2mu3NK6f/nvcSan0VpevQDBo2H6H4axeSxM1TfwMt3v4qn2iTBKk3iav/Hk5+56Lc/ecwmJS0H8nhOPiPKFOjoEvkcw28D3hPBeAs/8c09hCieNAnx+nAacG7q/+OpfCj75n58MtuNI6Ot/+0+Cpz7xCvOC2DJeEnvE1tM6SzIwYOb66m1fw3IN3ubeAieA9fxlvDx38r4jeIfipJlh8AU3bh7zb8dj9r4PuqM5wZG1L6/9ws6ZbcHEo/FdJby8tmPbNnM0lvsF5l0L2NRZbKjzFBU3hx911vlmOYuGu3PB6G7CZ0n4CZEXPe3Hgz9627VhO/jNDFzzi6ea287f8y5AsrPVaG5DzSvxgL0NrYU9bp0E84tgoB/G1vsx7KJfD2O84cBD+y6EsQ+FoJAGfse2HfMw8igOgn983z+dj70LdAP33elFg+YPPveH/u3osYfvQnoKDogrAshvNI4cPbIVhnpp+9ZtD0HeTtQzelE3vBAINRrfAvu9EMYPwOP/CXwjpHkHik8H/4vBYhEKHEH+RnitB5oTzSdj5Won8jmz2IglvrOxlPUs6HgcqC62GhN4CaO11Gg275mZnp0/uPcg1/l6dhaX7dBrcAiooxgc9gOXjMWIbWvzy3NYwfhic7LxSDw2PgZPsPfhqfYgHMKmZmv1vInG1Ak4iD1YudkOw/R52KvvwkPunkd893nvOXzk0Im/+ou//Lm7DtwdXHnRFcHyLN6U3j8XfM+j8dkH2LUbvvgVswz04c9cF9xy+y3BQ0cPBlhOMeaXvzJnjqzCa/CzGD/z2y8O3vonb/3iNc/+gc+2mo3/xLsM/xJ6CtrH8OKm8ezOLdgIh6XbNHdgavvsrVsfueO3sBRyAM5uBk/X27F880zshFwIo7YXRu0QbOx1Zzzl3LeuTaxtvuNfv/4Zc2yVp4+w13HuNRf/BtTYA4e3Ac4P51mDz8EA797xpDPOW3vd2suBgRHOPRB+U2rr+bu/Ap2Wtl6wh98IeQo/AohLvAlsJlSbauA8bLADWF0Evpwp8MF9J3g8AEj2oew4Zk0b4R5a7//39z8K8ibhoDibaE1ik/tdb/2HT6LaVtQ8dujwQXwvBc/1NOzQBMtk8K8r8zu273gmvjm18eT8Sa7hQbsgwN4BmSxMT88cB7FRDDJh382Fb7e3+ALIGeAzBzoUtO5tAjOovwtlWNAL/guMvoGWbocu39/A8wB2ks7FQ8JJOL9NyMMYmHiYsxiwXWs0mvsxAbsDK37fCPAJrs1bN2978MFW8xGPaMR/IhBC9Vr/CKijWP99WL0Fa8HGxZWVb2P1mwYJprB11kxj4tRac+VxMCJb4CTOhZFYw+czpvAZ7tNhOTbDwN8O03T2saMnnvibr/2trR/9j48eP7VwauY9H3+vMVpQBrYmwMoKzFVoplo84YMHXFkKob44+DM5CaPTxF7BFIxw89iJY8GvvPpXHv+873vebTCNs4dnjr9xZW31F0ncfprG5zlW5zfs3PBXjbXJy7H0cRTG7f9dXsWHmBrBDth5Lr3MYHnktjUYfji0SVhOfCCqefVqo3UchvuO83/o0h/HaSJ+EQ9GvLG30WxchLnNIbTnEHR4BJT6boj75if+8xM3w3gb4ww62PrQFyDjHXAGO2BYr6L5pV7YBsADtyFo/M0/vX37z7/oJQ9gGW7H8vLS/Fe+8dWd+/bvn3jKE55y4qwzzz4Mg346oIHhb2z99Oc/dQFw22ScEQqMMASPe/Qld0GHyRPHTuATsbhQYGRhj2LL5i2N6anJnwK+++A0DLqoz++FTJxaon1u4buCk2diKWgCatHBsH54oe/QIVuwKIUubTyIM2f/AbxejDo7kD6J9asZONf94Hu01Zw4gtnEU0F4D8ST0QPwPF/DNKeJJs/hq7t8/XsfPtd+d2u2ubK4sDiNejt2BwGmgcGNbYkajBAC6ihGqDPLNAUGZmrlvpUzp6caZ3LNCOlz8bdzrTGxDabpQhgJ3vSLWNw4BoO7GYZ4L5ZEHgPDwTEzcfzkkeXPfelzGw4fObwZ9egWAth+WEz+j41P/IMVbl50HOYRFsYLhKHlQx0UwOJgE5flNLowNgt4kv4CvpO0cPNtN5MvHQ5sGwhwhcspXL5Z+RKeuo9Dxt6p1cnXY21mN6g+3FxpfRE71Y/Ap0LwgaVgAR/02A8h/D75HWBzJuTvhRM6ALm3g/dNCBfe/f53Nx86+NCTvnXHt5586+237f3mHbe9EAZ8A/Si46OV5sY3Xh3A0d6lU5fjvQossTQ+ibZegad7LOPguZsnftCc1/35656NvwZmStPLeGkP8jhxYJtnzz7j7MlbPnPL50HGmdn0/37HG5+EYnCl3YYYMIWc1W07tsFttu54+e++/Ocgfo648KIuO7fvJKI3HXr40J2zs7OPQz080Juy1sICm2u+kkJSnnii7pzUQECrtbS0ODs3O0ua4zD8/wXv9kzEsXneOIkOOsw6YPd8TJIOoJ8Po0FfwlzoBmC5htZNttYmtmAmeV4DL9ljAOyDe3xo08bpQ0uLzU0tdDvOrB3G6ayZ1oHWaY3TGgeohF6jg4A6itHpy1ItOXn7ycfMzcztwOvA2/CUPQ+jAOMwgQ3Y1jlgtBPGBQa2dQSGZhEGDbOJxg7YoQMwIGfA3E8ffPjQZ2Eof4ymCFeDhgnr6nzKRgQmCH+gD3VCYIho02DzwdvMODCTWaYxhdENtm/dvnLt77zueiQxu2kcef6zn//lW2675UWk58Ys5OCN6aVNrbW17wRTPkXzCf0xkIyPJzVugtD/xPIZvoTU3IZtgceBfBU67Xr9X75+85e++qVLrnn28z+6d+/uh6//3PVPu+m2m77rtjtuOw1LNzMwsFuhD7+9gdNT2A/oaMwcWHE4NOTTWrdOzJ+8ZHZ2DjvywVnbNm+bhEOhgzU0rHbw0MEN0zPTYGeayyzjbMh/30P7znrc0y+54qsf+8pbcJT3MTd+7cbN2JA2T/2UMT01vXrm6Wfi5+yCczGzedpHP/3R78DeAnwHDhthVYztf+lP/dJtcFh/s3PnzgPYk/jv4H86/uiIuUDVOPzw4cWtW7YtbN60dW3+1Pw5yIUHBlhYI4OIb6JxcOWNw3BJqLW2A32L42MNfAUQ+xet5tk4EIarhR5sTUHOA0D5cWA8j29CLWMecmhyau1LE8uTm1ZmpuZXVpfmVk7O752Y3XSksbJIO7Iwuzx7MDjH7AuRkV4jhIA6ihHqzDJNwW8xnI8vk+5tNhuzMMTz083pb+JU/hSe2mdhnBbxtgPWiozBwy/5BE/FHGEDHnkfxAe9b0b24Xvuv+9sGLIpHNOEn1mFm2i2YNWwdt1Y5VIVlt65/EHHsQpHsAojzydlpk9haaR5/jnnzZ7/yEfd/7u/+upvb9u6fctZZ5yJ+UNrFgs6F8M0B8+/+vlb/vgtf0wFYAnNUz2fnmHTJh4Lo8aTRGfACB7GQaw3LbfWZvBRCbzaDHOGk7w4nTWDJ+MLUH/7377nbzfvO7Bvw4c/8WEeAabDWcWfuYgXIngeZkthIfmrPxBi5KBM9oNZTke4K3yi34pyvDEIRCwnQV601219yYJJCGAJwFxbmzoxf3zXt+65ffMnP/vxjx98+KEXg7ZDAaeLCdXUSWA68b6P/Gvz2PFjsNdAdbWJo0T4Ou3UVOuKy77r/0O78WMRkxds3LhxATTY08fCGlXHfvWFT73wArKEA6PzYhvRCNOuiV//w1de9KZr33wbpkfnAmjsQTS47MUXQnDwFSeWJho3gDe+Dz+BAwAtvADCpargBNYN4Rin4CmXN06uwp9OYQMbjmFuZmJutTkzM9VY2YNexQ9eYCMb31iETGyI6zVqCKijGLUeLdCe5XuWnwIjhIfFxizWiPD0ODndWmotNDY0HgFDziWnz+Po6iz2FvA519VzsI3Al6224YF7I8rxIaRg9RlXPOMcLK9gYxQbvlh9wX9rFz/m4uu/eN0X/wpG8ZlYUdpy6MghHuNcPOu0s47s37/v6BlnnrFMgzgzhRcWguDRMHDb8VbDaXBYWB9vPYAnWuzINjEmWxdecvElx8CYjkXW4mEC6Uuan5yemP7QQrBwYnp1+jH4OYVzJvGoDAX4jgCXifZAzw2YcrQ+9umPbT3w0IE5c+onNNlQtzUNYwazioV9XMwgX8pCVugkEHKWgwtL9ViRwXXu2eceBfkeUJD8wCLWcpCNWVd0kZPxFcZDwClBddCiSqMFQ7+2d/feU4+94MKJF7z0x58FWj6/h26kzeKOu+84a8djdvzohg0bsE8QbqQLd7QhuPz7L3/lS37qJa03/P4bHo2TRmetrKwYZ0UaKMU3u7kERudjLqMPYsT0nz/43se96Y/e+A7sP+D18GAXkOSJpkUQn0KNY2j40VZj8puYTqA/Jh4BjqvYtzkHbYYvXjuCN7K5wU5B35ybm5vHkeqz0Dp8WqS1xp9/nV+aP2vzeZu/2hatwYghoI5ixDq0SHNgVI9gQQPPmsF+ziJmmhN7WnMTWyfWJs7CevMmGLbtDazRw9DMYCtzFnlTeALFsc5gGU+eO2GI9+zasWsD6LisgdWg8Cjmt+/69qVwLvg5CGyWTs3Mn7Hr9IN4N/h+TE3mzjrnkedDHjZCsVHaaD0KT7pzODmz3Gqs3Q2DegaOj87BuO+A/jtgnHBOPzgK4zqBZR8+HdNB4BBWi5vfn4DdPWeqMXNJMLl6I/aGJ2H8llDnlZgRzBw9fvzU1q2b92IlZss1z/lvJ7544xe5KSzLQ1DZXHj7wCyR0TfQkJu9AvzLWRG/7wS/Zexta9PGTavf+cTvPPwPf/muk7DBm2ArV1Cy4ZKLLjn6mc9fjydw2M6QlmLwQN5Y2LJpyxqMaWvr5q0tvCA3gVNkS8962vd++bW/+Yefu+PeO7bfefedPwuZK6iHD1cB1fCiTE6f+K0m7AvHL9BTzuw7/u4dr/mXD/5LC46DR39jjoY1yAMXo1JmPNup+VOn4YHgR+H6TsduBJascHaZy3fYo0DeUSw4nQnf8N3cAwdYkxgcIJ+EA1/FRjceDvAjhdD0O4DBxXD++zCh4suBh7HLshE/OIV9j4kFCtVrNBFQRzGa/ZrZKqwlP3B06mhzU3PTdhiBvSs4vt9orV0EI3AA6y3fxvLS8/Dm1Nl4lIdRh4HAqgusxwG86vsZpJ8Ao3U2nM2ps854xKGbjx3l0U9eNHjbYax/GDOVm7EJOrs2EezH+djTp5uTF8ChLMKY4FsdwT7sUPwEtl2xsBLsw9nQC1oTk/xcKz4F0cSLFzBbsGCnTp06TucAy8fjpTh62qTjmtp98W48FbfmVtZWZhDym1F4boeFxwoLHBhMJJZcoOx3POk7Tn78PR+983+98dpt2IvgGX9z0YriWgZNEwac7y20Ljjvgnksg5246lnPOXXFZU9tbpibm8by2GEsq+Esb+MEltzOR+UtqMN3FE4hPPGaV/zux5775ef+D/DispLZQyEI733be996+WWXH9q2dRuPlD4d9RZBvx9ubgGtueanX/7T56Fd8KVAA/sPKMfPVayaGQzaiJRRU4y8SfAf6EJY6NAaR45hW2BlxZyKgsiOozLeFPsRyAuX08La1K2FpSq+wfJ9gGoRIGFvAm9d4+cxUHkH+hS+u4n3KNDfmIBAtVNwo3iXpnkvPrK+AIf+PaC/BG3FclSDn/j9T7TthsnW5Cm8cIc1xbXjMxP4+pNeI4uAOoqR7drshs2uzuLZf20L7PXFsE5c98Z5+cbjYZdxRHQNS0OTeJpvzjWwNwEbfAoLJQeC1Yk9fK4HPdY8Gthb2LEdhgdv/fKRnAa7MQ2Lg9MxzT1IY/G88RgYmE3NRvM0GMH9MCjzoHoO7D/XtGlj9+AYzw6sn/BFLTxdN7hmvg8F2Iheuxd1eCJqmpvJJGaLFhYXdkEeLCq0CK8GXIkxUnQSyDKzgS9/9cubn/vCH9jCyQ6WkXiK1dDgcx4rP/OCn/nolZdf+ZlnXv5MvHu3/Upw4tvR+O5GA8turWMwlnizOsAJLDSrQWOKPZEguBOP+8dgqb8JwXe845/e8UTOpDADodHHsVGzRBZc+thLD+IY62PgXJ8AjfGUjflY0NoITo+CN5v9+q1fxwktxCCAddiOTbObVn/v1///9s4DzI6zvPfzzcype/Zs1XbtqnfJcpWxjG1sA8aFZjAETAngkAAXSEJySUJLgBRq7hNCia+dCwRMdSgGY+PgBrZVbLmoa7VN2t5P2VNn5v7eWdnYFCd54MmTaN+RVnv2nJn5vu8/q//7vf0D//e9H37v9czzGeYs+ZzzZQ2ivbF0uXJRnLBW+UwEQYhNa0trH+cEiViiqW+oT4IPuFgMcpaPeaiO03pB53Yu6Aao53NxjufQxBnreT3JeXm+urlvlDuXOSfNpSv5eQP3SXNOiddzyOejTDwUXJwv/pOcYCGv9Tg9EQh/UU/PpemqfhUCwTcCZ9qfbsZButxUiHqx7Scgwl4xRcE5EIeEncLLlp+EZsRMQbhsgNJhUkQY0ewamiC8FNo9jt1edrowpUN2FixSKQeDw4NzIiQQFrgOfMmu44IAU5DdzSkSYTRtXGoOIVTgmt0wcT3cvgw5IM7Tac6hc4+1OpWsvQZylE0y3MSQpw55LWPJ8eR78l3OgyRFIECVSBgqJ+3Zt6dL7sF8ZJ5iVgqjrT75gU+O4ixPkrhGlFEgzohGSJUddpCHOHHGBqNkfoiJ6xsMNsbnJYZLQ+sykT459+ZP3XwAjcQN58FMWFcouMrVymuwP8UIM3qAGR7gXK6xu/i4Zf2F67cwOZEPogWJ8Atn3dHWMfjON73z0VRN6n6ZI2M84+DsYPOGzTPr16zPcZ2s8+mgkFsRCdCAgqM/O9rbt6tvz1uuf8uwOL+fXDvfnWKxKGau46yPLGtrHc+QxEDCYnnY4I6GRdoc2iIrWcmElzN3iQRD+wiWsbJZYGczERzi+d+M9jHFuYYghijrr5FFJFYmBp4xaf3htEJABcVp9Tj//cWY64wHsSSjJNlRpmGLX60QTuo+l11/pGr8H+K0PER4UR77AyYH9pRi7oAk2TCu5GUN/CZ5CFhNnIa2lrYBPhPiDklSCAxSG4JEBrhfmXNW8dkQQuYEZEN1arKgsY3jJG1mP7qCsd4Cx0im7whKwglIaZCv73LN/2ElX2tf1j71iyvicz5mYowon/Ez+W1ic1o8GCN8T8iLlAePsNuQeGVucj7fmAL5B76ph8wl1LWFO1FyA7MK9Y/4oiWfdT+mFNbpXAipRv/lW//S/vY/e/u2+x+6fxtS7wrObXv84OOvZAwGFsEZHuHEljU3i4lnJULlcgY6h09bmG36ngfuSY9PjtOzTjb54RJCQQdGwYH7DnwBjaMNn8aFOLLteCwuvphQqHGmhA5nMKWd2HPnnkcGHx68C61IzEtyn3Bg0XvCwzZnMrflb339W59KegvfZzyen0RRXYHZ782st4PL2RAYqnEFZOqZcb6jObFtMGaar8PceIDbH+KNUV6LOtfL91voKj7n4oBCxcHdTgiE5RT5Pfoln0o4Mf3ntEFATU+nzaP8jy+EDtIlCP8EdSkaUQbaILaDsNxjEEUdWdloGKYdRpMiQ6shkBREn4eMoljUH4Q80AyImiGMlqxo8R3IDl42HMLU1s233Dzx5+96f8517EE+6YSoaBJhneTekgNQz/c1iJ5GmJ7cPjOI0UaIiBrhRN1YQR2vkwRs3mbH7brGhsbNJ0ZPXIVDOOzVICuUMZKJZECEj9jpZewAwbcYSrooC4T8Pc4pv+GVb5jb+9jexompieQpf8AiTwfWSvbRx1nPJczlYKlYXA05SxG8w5/9f5+tfv5Ln79hbHJsNffHZkVc1aISY3311q92dXd2n/n9L992pHVZqwiJkK5ZnyTLhaG1n/zsJ7vf9+73EVVkVRAWhOKipQSm8OP7ftzM+bKEpw7Wa7W3tM8h5yT5ou1Nv/OmE39/49+vlfshcCWCK9i0dtMsEWbTH/vA37HDN2mOIzOHpm5Jrkq9DnxtNAe5HxKdbIdqdSziRAYwPbH75+ahTJK7hRoX/xqEf3CEsW4jSOEc3kVAmijPnwgoq8IJu7jPDLKYMOWA/ApxiQT3og0SKx0mRmakVmAYp+wbBKLbjjqSiy9P3ieT0OP0RUAFxen7bH/tyvgPHq+Q1GZ7pZ8VilCob2di6Vij4wVN7IAv5cJOIpUG4BrIziabGBKxDf0OcIB6fgbSeIJmQ4n1q9Z3c66YQqTktRBTsP/Q/pGIZf8Ui3oz5QK3IyiSEGE7foQ5KKaLa+cRCmXsQVQG8iUE9nLICY3Frw4ND1q3/uDWCy7ZeVHjuWft+HAynnyY+14phIlpxUgpECHQW2+6tXDe2edm8guFLGXBjzKuRGAdxdQ1xjnDTiSKGclDAJrxl//uy2+ABEVAhYeQ+8c+87Fl+w7uS/90989WE+Vaw27bFaLl+2pOEtJdPLhIzFZCtLwh9Z7M0PBQ4orfeeHmvXfsvVNYlHdl085JHPyw9/G9hJjabyCngD7ZXj1aE2a1YPkLL33h+I1fvvEV0m0iPHfxH3/3nbvfxW3OYIie9/3hn0+iLURvuuWmdhzW9vKO5cVdt+8a4voGvqiugo8kwERk23fhw7+OW0R5X+YbhsWSK9KHSa0VwV4VXwzhy7FwmMW1B+9479u/8Q9/89mD0P9laHwdPAdCm6wpFnEWaxGtr4d7tSP9mKOZQ1eb96v2ACFiEwjMRp7Dcga6YdFfbk4gJCbx49/P+p8pAZ+2QH15eiDw9F/a02NFuopnRSDbm22hPHSZ+MrGIBKfjZsSu+EIu1gSu6p2nWeq52LSptYPoaAktElasonYM3iMB4nvaWXv7NqBF/e8yqqtGzZL3aQwRPbUoIZw1GvitfGfFBYKUjfpHEglA5U1QpgupH+fsCqENJBfyJ09NjF22R994I86jg8ej5IUR0hsWNLC+sjff+RVV1x6xdo7vn77Xem1wvEwHf8wr3CYc886dwRne7WmpmYBYsMG4n/H8Z1RhFE6YiIEW5mClNhjjpd/5H9/pPGSl19iEdIp17KBtqyP/sNHN5+6ZWg2Cz/gRvKenCMvZJ7hD/KaBYTCAl4VODK5TPCpL3xackFCjQKSlVM5k2qAdQ3gRA2lspVAyOQpUniQHXnh4vMu9j/4ng8e/MinPrI+X8iLBhE0NzSPp5O127nNaoav5W7173nbe8pveu2bHiZjcYYsa5aCT8OyprHzUMvd38dEhomMxcQX1kt5amAwCAjZFX8C/gXT85bXvKX4uS9+Lsb78nywsgXBHXffcRH+BZImxdRmyIkh+kk2AWKG8n1xZhMya8rIngHGJPTXkDfi7+TiCKoLCXp+7fvb4wAANv9JREFUiSVKWZF9yNtRfFZjiT53t6xdj9MbARUUp/fz/aXV4bTuIhyzTNZbK53LVpogniKgv2AT0URqAVVGnRk4ZwohMch2mlBO04y+sJLgmWMQwwSEArH4L4F/jnS0dz2ItvAeiCl0zEIiVjabTRcXimgJZgsE+jgTWMCRbHY9uuuHf/Anf/C2sfGx1+YWcmIPXwzhhOo4L+Ra+QdakzlH77znjh3Xv/31K+Radvr0zgl37aFvAtK/E1NREcdEE29LlVgJyR2B0I+QOVxL6CwV8+xmPCk9TfVNNmYoyQyX6CO23sK7iwfn/FwYCNlDy+EcAIAjnAg/h4dcIYJAnOKU2ii/9x3/e+Bjn/m7CyDi8P8Q54vW4Y+MjUg9LAqrSrSY1c94HYyzHmjib3/zO4Lnnv/c3f948z9umpyenLz1n2/9DDamsFkR15DcyCDGmmisa2zj+zJ+knpUy8CEKDILf4K9BrVmClNbqb6uvkoPCkkeDNfAGBb1n1o5X/ws5m/f97dHKAOylSQ+4mrxyyDPz9x25rd5vodAGae1tZIpo/dQ3E8CDGwj0W1VhFyWavFSFLGX+0jxw/P5nGQWf4B77yZF+xB2wONoJCVwzZrnaQ8KsDztDxUUp/0j/vkCITJT6stkCbyZLxWsfNSlU2bES0cISw150Q3WkdSWZceIScF/PoZpqRQ6B2mJY7WDDXU3hNIJIeOAtm5vb23dKLZ/dtnhILy28Sucee8D97rDY6Otn//SZ68eOjlUS10i8TF8nJOE1yRCSl6ExCpygevgpjAXgqFC3iOKKTCDJwfqiSwS4QBPhpqI7I79D3/6w8v++k/++h9son08qxTH3NSJxtLOvLGZ290Q/kpOIznOJFuWtdpbNm4p3PfQfeKs5i/0eGoi8h1MQooP34Il+TycA/PDyhN+Km9Jn4qA0t6Fv/mLvxl62VUvH+PnbuZmI7Q4FZbmLHCQulV9LOkJNAG6w9ndSKVLWSlCypoRhWTbpm3BFz7xhQcZj4q35gauOQzJfxMBPk7cMVWYvGs5lwCDYA5ksBBC4iTa8d48pVEOkk6SAouGd//eu3/2V5/8q8tZp8xSTHKmub5BhI5AK7fyHv7xI4cvf8Vl6ydnJp2u9q6Jb974zeP4oHJoI/Ws/CFOTCMOWym028zzL6OxzHHvJLeUiKdrQX0LcxZMSMoL9rFpwPTl11csr74mqBkrFUoEAgR57sP09DidEVBBcTo/3V9Ym/yHzh7N4md2YiknPi1u45ydK1lltwjPTKA5sIv11kEaq6E+OqXZ0otAiCIKcXRxO6KWAsiLGHtjXwhJJbGFS1CqhF6GDI85qfGa111zCWOxP4fdsV0IgUJkYu8Pw2jZhWNjsknhQP6gEnBueC3nPjVj8Uv83vW/N/d3n/146sTwkNQQIvJGzjSGYoE7MTOR/0cXPePMc4994bXGauWe5yN8KKeNLY3cDJQD/7Yv3vboBS++oOvA0QMSpiqczt/FoeQFtww1BZmjEC8O4iqhqmbbxm2lbZu3z730ihfvIUP78LpV61YwjiQFrswXyHRm9qcmLDcM7/jIE49IVViKJ5qNAJNGYyDM2MxC51M4gSm+Z8hZsHq4rlbcOuCwjrle4BmvF6zP5LM1eexykHu1Z3kP4ckyAv4hEh5lXXxO2Y3gsne/9d09m9dvnn/jO99Yh7Zkmhub/WK5Mh2Li5Chwi9lxVlW8bav3LYbwd2EKU+ilnbg7BZ/gwjNKPfE5EhYcOBn+c5+gd+IIKCOFtnbgbWH+ZDHQmg0ZijGnGT+hzkPKeJ2F4PKtkRP/EsyOz1OfwR+/j/z9F/rkl8huz83ezx7HtkJRVrMjVUSkYJTdraxn38+W3ZM0WYzNCq1niRrF2IO6uGyBARCxdGgH8Lr530hR/y6wTF21avXnb/udUQVNYQ7W0iZz8JsaUg03GXzVkig/Cy/a8LLoUiBIBdNQCHDy1vQJadgPvEpgeF/9M8+OnHdNdcVz7ninJZjfcdSp4iYM4yU27Z6H+zN0xv7UWQQuQzWGDR9go9q+DzOvOlras9ZVe9awjhPhHOy7HL/yf79O67c8TpMWXVkTtvbN23P7jx358hZZ5w1TzRTpLOjazbqRmbYSc+gTnQjQqiaKz0trEPEIT2Gz/4F3GslsyW81FQb1tW3ybrlkIXx2oOwi327+g8geMWev4AYlFIbssBJoBjjuvN4T3biRHgRe0QDIcKn7onYZo9nmcbBk4MpBO3vgmnXGZvPeOyOr91x0wO7f7rlln/9+vkPPfxQ17LmZbGR8ZEOBGnkhtfekBHnOFpc5PpXXE81XcxOTIVDYOIvWeWYihiX2ISgidckzJFD4QezfIi/iVqvmAZBfozP5fmIXyLH+Q8h6I6D70/zVW+McC6q8nr1kq+BBlUwRAskl0d3cb4eSwQB+eXQYwkhMHN4ZqdLxhsmkgKEmcR+/dx4NIrpgaQqE1CmwUxAtHQzc3rYsqNV4EuwsZUb57Oc8y7IR4jzJmzUlKAOkjhIt7/2919zHaaqRc1AfqMQBiFxsnXluzCphI+KEhEe4Yecwi7dpGvT5rILL/dff93r57s6OnvbWjvSqBrS/+IwmsLsdW+97rwf/duPehhbbELwmKFeYcQaf2J8CjI7wtySfETilxVDaJD+Yd/NOezcrZ18vglBJS1CC1z6ODfI8HqGNbDDx5Eb+Pgx7AuI/KT/s2g8snZDYybrMOQ9zndRMRIiOCDTKzl/FWto4B7if6i0b2tvxjEt+SEhOzOWn0zU+OMHxr7LmvvQaaTw3nKmJbv3XMQ4w8S8IjgCsrSpdyUVeoPgCCN/F5zC3Iftl29/PTWz3oTQkX4cUXHgC0FzSCiyfAeIRS1Ifm2ZL8vkD3Lq6hdcPXjL524ht2FRGrNmrEUkDAb+IfDkQQQUMgzEd4TWIe1Ppby6GQIL6UmR5Dop4zHOZ4OcQ5IdobG2nSH5MEGwQE/VVFEkgr6km+w1PVolVvBfKoeanpbKkz61TggPvhKDEi0GbNMapaopLobdjiNmaS8HaXRBnnWLu1DqAvmSD2AvkIW7jfJ2LlTlcX2CAoLzEMnyK593Zf3AnsF7tz5v6wX0QEjIDhtSFJWjyv0DTB3wVDBfk6pZaG9tz5+7/dzJs7ednd+0brPV0dp6srtrRZT7S2KahN6uJNrHhT2xKUkiXDB/1aVX/fiHd/3wzRBYKCRkGVJJlXuTyGdBpphY2EmzrgcwBKUIwd2JgLuI+hL0dSZXw9iYVay9UGcH56xkbgf4LklwJImZ5m/869c7aLiTeN0rX8d6QufuWdWqd95D+3bN3PvA3Scp0FfP+C01Nall+EzSjG3L+MxZ2BjTDFG1AMhcRSMCIcqdB/YkAhg3vMkyXgYAGgkbEoIfhbrFTCfVWnuh+wT0fwRs+7i2EWtaO8L7YjCs5yv8vxmORYkQWTfXC7JPHvKG4ADgUD6WuO/c/p2utm1t5dHHRu/mHcxVFHcMQ2utGFfOUXblMNjWS8l4bjfFdWiJ4isJ26MOc+9jYCNCAie3v5XldLI2EbwtbAw2YOY74TneECYwWbseSwgBFRRL6GHLUp0YhUE9a8ZzHS9u4scrpK7hOWiACKSAnRAIpcPJdbAsei/DRWxFMbnITjPle570K5ilB8IW3pYoIjGv5Gtra6NDDw/d/c3vf/Osr3z7KylILtve3j5Lwtrhl7zgJZmXvuilU+xYW+GzVRDa/dwrzTltEFkXZo1V5FYswLZt6DkJ7l1xIk6B3fkQTtbY+WfvWCfT4BBBwcvwEMasRZsYQwjRE8MukshBGQ6rwBxrERAID+hMdvK2neO+5Ar4o/DbNogaYeHhWLGcD378gy3f+v636jCn2F//3tfsufn5VP+J/iQd6ggVrrZDkptZpwwKd6Jw8M+ThxA4bEn/DjHjU+WPTGW0pioC5z4ml3F9W2pVrUSVquN9aicFJ4GM4ouCQ4AgCQZCWWPMvfTSQE56m4kObqFUe7y3v/dJ38fiYheVsqeTs0yEpbMK7FUIrXBi4GNnspn4+p3r1/Y+1HsjADSCxVYc5dIgivEFwGCC0AQc5dbj6EtiYkSwWatYWzfPYpZbPMbzIMoJM5Yh1NY2CF5+C8CTTYIAcWnJy0gordxDjyWCgAqKJfKgn1xmPKDsD+xGT4dCpVSZj6bsFFzTjtlGQlYJfTXjhO73elLXSWgBUw2Ui0AwdZDmz9jaUnLcaoRkNvJzIySJsxY3J36Ba69+xcgrr3nloxBlPVfm+ex7GJw2QEyrIUZ28ZbUgermnveKUYc5XcJ57ZCSx46b5mvBqFzH+3vZvUpeRXFkchSnbCghiNDkDwfkFfo3eDtHVsc84UYIHHsVYyzIfSG8GU6VUuVSUClKLt+ruK+UvYDcgsO8L8Kx/svf+vIGWrm6QvrY/fFtmDh+F4qZ80c260Ks/An/CoDyEywvf/niVqByKtkMR/djf/jWP8q+9trr26HwMgG9DdzmQrzKmHTMSd7DlOefCVCzXEnRQeqZ+9ZC4MaO4i9uBwxqMJkWChYO3nbXbVvQyEJhISMJQRNQJmNKEAC3CcPMkA8SmMVHzFSmJwdvBKxlDV2iEPyBNFkS0xy42JsRAAhssxWMKsieNLOXXBAJkQUyi452Bo0yTFRsQnDRW9WdZyypwbWGc3czkUGuXRFfUyeOcT2WEAIqKJbQwy4OFVcTBDlrHH+eKBs7ICbINcl5r1ISu/xXeQ+HBHzNxhTyuAiC2QnxUK2V3hXsPNlmUjbc+gpxL9Kj+rkQvFSJrbDzxjlqHoDMxGx0BrvmBVhtFPNRpFL1BiFlSnRLRI0/RZxThs9TkOQqGJ9IG0kORjsxfp5x4Ga/BIl1EtV0CMGxOxlNrn6KqMWNwETloJ2pv23TGVSqpbd1yOdWmvl2Mp8F5i9Z32QSmq8jPM7kdKZgT/K51JWSlp9BpVxxKD/uoPWE95N/QtaFdxmCjXj4Y/iZkK98xlSfvqsPTwhJGprmPpte+/LXjrLxFjKew+4Ux3qURoiVWNQMF7YhOEhDsIvcezNTGGJat0pbcs+Oj1Ct+yBj1OJYl8RCEYhocqDFZEQgvPplr75/45qNuWuvunZ3e2vLRL5UfMnA4EBLV0eXs2bHmjM4N5wrgivECFnS7bhuAsOU+Im2cj/8EOZBJi1Z7Di2WaCPIKF1He+VUBdiDCU+Gvw3/gLaXIn5HubaLaxb+m5IiZMVQNMQDqT/LCkEVFAsoccNoWPioZGDHa2rOJVYFF9pvpKX0hgZCFlahOJVMDFI5VXsHs+D0FLsTMuYbqSqLBm7QRk7t1QYzUMmGchEKr/OQyK0VrMPYr66CNIhQxqfh2+tY1veTUbvDhipG6Kkh4H1NTi3g635ekhyhs1xHKJvwyQzihaDYoNJjFLXMF2RLwe5VW5oqGtiXkLKixKC58U8AsJTpW3rGnbhJT6Y4xScttKEB/XE8oZEekDtmxAWI1zcxb1jkCbzIL+BEtqEwJpfKKex+JvACfxh6syW/BGGCkt8gwv3W1RmGFdeMyFmJpPjmJmbiTEXSpOL38KslL6vzPQxMGmHxGk3S2eOiDtEUvUQtXYxm9l30L81HynFnZJDWQ/bGqBASbaprmkHta2kCi5qGm59xqFY4MKNH7/x88xHGggdkRlGUvE127eeKQJZ+nZsZQqLTu2Q/32rd+B4sH71+jKCcphpklMifm0jiX/SF4Nw40AEK94q088iO1FKEghX+o5Y9zLGH6B9fBGBdSXypJHzeQA+AobaLz3Jdy0Cpf8uJQRUUCyhp53P5wN8FAkczLia6StBUSap4BGJRdxStUQbVBzIxl4FeZyNEGCT6Y8SIUX0jzS1sSmiZ9cgIMiFIGMXpzicNMQmW3aqRYTDdknLY/Mbt333QghSkrjiGEwQMBQFFAK1ERyBfT6Qr2UCZ/G6lh02FEblUuPvxyEyhMkJx6s3Vq06ogE0Hjh86F8RcFvYVYu3HZ5btADte/yRth3bd8xw3zhs2gWfSlHBPshaci5SzD2NOW07zm2iknDe0k+Di4e4g/SckPLaI3SyK2N2EsH41G8Br30isYap2Dpzyc5L+j7wxx96qKGhsTo41HdmY12zvWxZ0/706vT7uT/jIM5kUlzDHKUk963Ed1Eiw68V0mXOKxBIuIEqda4bQduw+kjYwL4fSFLbtjIixXeKs+JnIAarH90sPbeQSVCjCYWDP6FmQxMnhCLNnUiU80erJkLob8G2K/a9DP4oGewJBn8dYy1OhdlwpXXwyIHs+lXr7kEfKdEZ6VHK/A3wzHvA5nqeXw9nSY7HvODEtR3MnSJ/5gIehmRtx6kd/xG+A63pQ5Wip7Z1F0rOqsJg/oZET82NTwGmL5YEAioolsRjXlykceJ1uE3rQ+uSbzI0AVpglzsVFINWGpRVEQKt2NQxCVmzmEsIkwxNTgcdE22C2Lt8EzxKAcHnY6JKEfqZoLz0nZB9J7y0goilLhiqCc2gBZKk9Kn0ODBbee8IfHqMuCByuO1XQlC8F3ayS0LS0BuxupaJccV2jO0LEC6Va+3lmKJOIhIuJFGshfBQ0R4WJcSp5/XYwceQMYaGQpKKgB3elkQzC0exdRxnfA8Utxy3Bxtz6hQRUQUhNkCM0oMhBnlyf8v69Ic+3X/Dn9ywQW4JUYp+YNHhbvrOb/z4S5B0F36CHO/RsjXIrF21fpBLNs5nMxdDrBF23fwo14WUblFShOXht7H8Tt6dQASPMkFqKHmUXYyKn6CdKwj7DYh0MpxsCd5U4Q3WMH+XFMa1Qto1iRpJlhNNAuZfnBfOdhc8KLGCtZB7WFSE9yJBD4NPzGXmejg/nIucL0JCfiJ5UgodTjJeBK9SDc+rHnNeP3P6HFh+EA8MUU/+o/wsAQniUwJhbxxMpSLsHO8JN4ggGUbY/sQreXudWLXXsWNaUlxwXmKHCool9MBrXBfbM8YjmB/iyEEK5Rq3Zp7aqsXcVG6E3e845R2kG10B1mQH79GbwVlOYTuKzdl3wG3SwGcvpFLP94dxD1cQCIPs4vPQ7NmYNyh25/dVLX8Lu2SJRpoB3ii7Z/wZQTPj9kLikhRAwUFTYS5iF59mzAMQrvSQlvpGPZhLSB6zhJAK5Hj8kKihl4hQYVwx+YRPrCaR+gnn72eneyZuBbQgT5rviNZANrmNhhMMcD46TtDBe0WExCAsigZkfYvX7SQlBNe88JqO6F9E14opiTVTZs+xDh490AIBv5pBJjgfYRXs4nw61TG05ydd29nCeRJTzPAcqENCzNwDe1ToixCyppie1QBuT0Rsaw9dL4om4m/gzEsREkmeQB/r2CVpDHSKGEf7ItKMsGNCZPlqYL2Szs5d5VaLIU8ve8OLa776T199oMFuKJUiwe8jRciDMNb37vjeTsElBIV/ECZPChjRrJrR+CoIDcn9KIH3RoT7Sk77EYJOkgGzYPMaLka3sW7jHMxUVp8n50tZeWM6kX7SJ30Q7WvB6sThrceSREAFxVJ67BRrIGGq7Jf9QiEozDf6jSVrAYrISPRN6NiUMg4UmnMSREhiN4fCxVltBz+E6HGK2lezG4cPvbuBbTlCoofvHWgLg5bv7ccUsxVfRRbN4zieTzEr9cOkNZD1OHz6A0h9I9dLFjfFBQO0DOt7UOXvQrrSYa4EqcW5ZgryyjEP8ZlQTsLaQolxh111qFEwuNBzcPtPfnDxJ/7yEz8igOsg+QrbYVk229YyduqYx8IeGpQdQXeS3TKEyCrbYXQpINjGTn4/bHoQ279BEwgKBUw5i/2rrYWitMRmZYsRYM3MZSeltPuhbNEI1kxOTTaIA1xUFdYgO39kjzFkes8yPj2kwwZAUuZDopaSVR+fj1sdhPxXcE9KnxBBFjrc/QZ0Ctnti+YlApXbmyeiTrSJ8iEZfB7S6e+pg1pNnX/6/j/90zvuueO5lE2pZb6Ss5IYODHQiRCV0iih0xshJleZFzzvBTnWSySbf5z149C314FLK3iKT2eP5do/QtvZCT4SjTbONftZDo/aJnIaZcSnhhNlXcibOCbBBpZdrKkOB+tcO/EY59LsSI+lhIAKiiX0tPvn+ye6Y91CnCbqRWNFt9gYd+PFyYXJXDqRrsPdSU1vzEL0BgIW2p7Soc3yIUnrcggRsotI/+peCK2Bn9fzvQN2q4GlImTvJSkxuBkDk8+OGZNNMCXCABrdynBCLG/EVv4TDCqP85mE1Z6HieNC6LZAkt0jOH9bEBJUm0UJME4L5wtZjaAZ1GMi4zT4mEF5PzyK5TJOWT9Gpwq28uYI2sxGPkhyYndoYiLck9NbEG/pUBfw/QbknsT+S1QVmdUklcGYUlkWH4A4juX2VF+vBrmF7L/VJGsJ2w3jftcj4DZx3RzXTS7v6qkQTXQWvSZEuwlnJN+JePoi50yiPSHR/DYEGiYrNC2fNrCBsx6zDiYvpxGtap654s8wTahIuyksKD6KatEuOpgArYnszGaisWqYxzP+b970lZv+jPmHfT/A4ske3VJZ96kw2lOakdSq8lOp1DHmkaSclmhvyAj/KPMRjY3z6XPuezcImMzhBPfrZ/2b8Q9hNsPZHfiTjHUIAX0XsODayqcIaUizhaiNdIXPktP0WEoIPOOXcSktfCmudfPmzeVvfCOYfuUFGJsqtP10rVwmk0nUJeokEa4H+wuk4ixgZeELM4NtdrPzxuyCq5UdPvy0gGFDehlQFdXkIRQpbRFBmAi5HBSNAdPTCJoFtaEo/WCCWhSRm7FxV0hZvp18hkvQUMYh+HMhUGL8qajqWNWKVz0Xwvw+EVCYSOx5TDb3soslzNXgCwmk77WHRkH0LbQGu4kEKZVK0Qjb9KrnZ5mDNNu5mo9qIUEpBEiymIXJyc9BzCfZaxPzynqlAquxJ7gv0UKEzRp/WASE/Dl1hNJixwt3XLX//oMPgINoC8dkTKKWZOS2bC4DiVfC0FXWEZI0c/Uefvzh8xEYuyFkj9F+IlIHTCRhr8Fygzob+xLDTOKHySG8KKwIIRt/DrHiTOWnis31zcWyKTe/+i3XvpdoLEmEe8bBfFk3/zAJcED2suJfcXDKYoAT5cllxuGCPB/zmTSeom6VoWCiRf9zMra5HPsZYgoguKqNnwWXNHOek5yL7FzWc2vceuZbjq2O9TPk0V8xpL61BBBQQbEEHvLTl3gdPbODscAZnx53WpOt1XR9uoacAmklKmUw2On6X6HJ6BDW/enyZE0h2Vy6Hp6N4aDGXm3th1CkJPgqdvoJXtLC1KcMtr0WTn0Vu3S25sEwpJqm58UOeJwuaWaD+AswTVE5wqaDnr8SgdRIYOYwbEdyX5jbwFZeEsRkl+9/mUirLIQljnB8H9ZwMpm8nfIgL4If8YGImAj/ive1B4H1NmFwrj3ER2vFAsN3HNpmBn9CD+fic8Hg79AD3PJrGJ/6Sza7fm+EknwvoO+3PTWz2Jqbu0qfJnvg5ED7hp3rnncqz0Kymn1MVBky0OswPTVhelrspXEKWO7p9A/1dzOLPgg5z+k5JIv4b04iRE9S7qQOoRtFBclBy4TwelNoVifjdkIc18VQfytaTVOZqUsHTw71QOSUCZdEuGccQMKqFv0RIgz4y4TDtXOXpx1oFDj5g+/wrsv3LM9LCj12cG071/AYEVricEe7gPzRHnGwU5AQ0YbApcaTFTyKBjTnJt0Y1yZpS5ssDZVSub7Z2tSqBjE96bHEEGCjpcdSQ4CaqBOt21rLc+5comiK+KTDkh39kNxJKoaORKqRCrtIP9awsA7yk3oSFBE0/fIZu02KwwWTEOEGfnmkXtG5xOhsgXFE66AokS+RRQmM/lRhDQ6jIRyAHCXUdQ8kJF9TbGNzxFMR1mlthezXwHZpvqSv9acxzzzEfaTOCHH9wfMZuuH4g8c/Q/e2HzF2FbILsKHbr37p71R4bi/mS3b1J7hmFSYndu1mEEHQi1RySbGmVajMKiTePHUL5ada5tjBfRvZNTt//Pt/jEMX3YPBEG7iewgd28Ojw3Vz83M1CIt6TFON+AxWnBg+0VQsYiIKN/bP+K0xnNeIMJPktb0Y36ZOhQKT/WzREpZKscyM66R1ac6rWLsSxURfMYsBrVROpIN0Paan5sZ0YyGdqpsCBymZUmQEEQRyyHfIffEQwcV85Wd841Sp/fl5LN8Et3z+lk+AEwLcpDAnrWdFY6w7hZDHtIiWFuaS8A7RCcwHYS7hwmE2PQLGzGH8G3UjqRwQviQoV3cQVttpe1UVEqfwX4rfVKNYik9d1vyX1I1+e72Xm8sV7LBiXRDEo/EqTm5kBBb4iFehepE4dfFzuzdBZLVu1ZWyHXuiOGQ5qQrhP5fM42WYd8oQTBmDyBOQ9d3w7R3EOj3hFbxudrcTEBS5FXauQmAS5z6B1/UyePlFwm9oFWyNqS/lBHPs5ofQQpxy1bsIwdODoWmEEyisZ7/xoR88kL/3gftm3/EX/yu2ce0m84kPfBJOtEaQAieheUkGjFFNYwotpxdBsJxby/UxBEKWISrCtDAjadCSeBdECMft4wb9OH3xK/iX8iVE/tRvg8yD+bDEp73Jp2g1TJ3tvGzuf34E52w/Z4bWrE2sFX8AQoukQqCTIkkShjqHMkTfaztTNeV5dIueXCk3Q5fBBV4nTNU0V61qAlIf33f3I2++56f3dF3/tuv/nJara9BeKO1B68FodADN6kQ+l8elY8efc95zdm1et7n56PGj3cs7lyeP9B5pokZUw7XXXPvolZddifD0tyJKxsFiCIGNb8OwXsxOhiqxkqWNCRDRNc5rMcVRskPKp9Du1vNPenb1iFPxWgnuypNKHsNfMplYU7v/58vVV0sNgaf/si+1tet6QSDYS5w9hhH8FfK7EIdaXVqV2qlYKlLySpTjwO9teaPkMhD/HyyHI9ezYxcl4wD/QJfBegh1nn39Y6ZaGV3wqrkap6aZXewOnKtBMp58mB35iyGkPL4GSYQbwjL+PmhWNIhBSJUWoD7lLax6nBBCzJTJNvtcx3kYDWfKq5ATQcMdttAriOKkbYOT51qyuu3P4fs4zPndmJESFd/v4X4d7Lu3c/5G7isaDpt5vOM2pUeMPQCF0/gn6IT6MU/RzQ1fCmT8eNeZXe+AKEWTEG0h/D+Bz4Q9O4GlIkFkn45Eg6AXfQPIE9YsIbF8YIKV3SuHDt57cB/jiWD9MeRMgT1HMqYpcytjWVIuPM37R9GGRhCyc+DtFyvF2YgVKSAIGrmbhLPWcG4ETDOoeZiDgsZQ5XftMrbBeZwTGZ4JGfF2klIr9dx7G9dIkyFplzrMbA3zpiESyoZNCCzSgrFKzHWG5/dizu/n+UlNL5QrfxpTYJpzZJz13OdY1bMOYDosY3YcQffp4PPzOH8u3hP/AufpsYQRUI1iCT98Wbo5x0j+AnnLViJTydhQq5+OpemWVox7tjcStaJx+DFNVdcSWcUkmvkDTsQ8HAncyWwlm4pH4gfyNfm+xhlqCNYEDVEn5RF/eyWVQuiRGhS4zxVc/xz4dBrCkkilV0C8dXDvMGT4kOWQQ4DA4b0TfJ9BgxiCqW3MQM9jLveQa7cPQqbJD329A7eVM2uI2Z2EhK/GJ7wCAfNo1DETdF2bxNR0OUydedKSTx0MKnmQkUdsJxniHoOk+DcC6dMbmnBcnAXlarkR30M5l8vFeB/HLpln+CkSsYQkJEoOgTjRE2BEFC5ikxtSONAnSmy+s71z9Ds3f+fWttY2NCppfWoNIuQk8W8aDSkD0VKLiixtIrfQ0uaZx8qK5y1HsxmpFqpHItFIGWe2u+AuzETdKDksnF8ho9uyexC0InSkm2CWAABxfNci86KRINKIOJKZkJ/iC9ETfoyvx5ghtDeSHQMpbf4A14pWI9Fpnbwf4/thxtrlR31JaqxDQL2I96QPCUX/MHVRBdiN2D1oXEWCENJogERoUR/Lr0qlWD2WOAKqUSzxXwBZfnCAVqcpupvZVnHBW6gnaSFBd9Miu0oPs1Oa4oFtfJfQ0aFcJTfbPNpcKK6pvAF94gIY6zBb9vvnxqYeb1zW8Ck4fgWZFn2Qj4/ZZIYt+MXs4o/RCOg+yEsigl7Od6RKIDWixMmKecgi+sh+EOJqJ2gIM41L5dLgCGb97Zx7IWQmpcYP4WF4gvj/H+D55jr7Kj5biQaxDOJjvkHade1e9v0HMLGcjTrQwBzI+vZn4P5BXpM8SCQXjmfInLBRmvQ4VjNaRuTgkf2dr3/nGzf0DfVJKQvT2dY5cvhnh98PIT9ClkMS0t+Enb52cGTwzGVNyzxCalk6mDF3CPokrymqSGQXwgwzGeVEPNw4ZhjCLhHB1cTuvxshIDWm2khjLLLzP1CxKneTLzFPTFkC7aKKFlcgO57i7842xl3BvQkwswtgsoBZqo91VhFQnWgWLQQXINAQg5RaYRyil8R8hNlosfkQuSfBowg4+mEHEu7ahcCYYow7EbhZmg6VK35lDQLs5ZwjghuY6c1tef2MMRjYboXywEWPzQH44rhxB2pWGCk/oscSRkAFxRJ++M+29GxvtgXntfTJbsPUQZKW6UdTiLJLJpFNemfT5Y1CHRydJIDdTq2oTXgCtmLmORsilmSIOHakEcJBv2tVqnQ0wOrtlYiSje2Emi6QsSFSqSrbiMUfE1RAxI39t7xNirQ9B39lsJe/mZ/OgFyPM540+1kH+ZGPEOZLsJNG/7ANpiuTJMSWjGb7uFiJiOmRMugYd4IFfCKH0DqwEQX7cRgcRzN6hBLr7TDtCtcO6qpVPwkjExpqD+KwTnz7h9+Or12xdvTyiy/fx1g4dAMihYz0qqbOoX8WwakrCAMmQij0XUh01iEIXYi5HvKNMnfajQYVxhdXhjRNKvO9C5JPox2w4/eGK8XK3XbMnsU8lbDpqy0OFhEqYJlBM+qiSGOcedex5qRcj2CZ4b51MgZCEYXEkv6vy1hDB6+lAiz9NoIHOV+CCaQcR00IL2XVGZvaUNaRGBVhFwhQcGNuA9W33sB5RK0Zmbdcm0fryTIfNMCgiHgNI65IP88lViUG5VnpsbQRUEGxtJ//s65+ZO9Isv3s9srCiYVlhHhKxE4LBFbLDneU4M1JXN7VukKlmo/KFtuSJLnLIJ4zYO+fIip+GouXpzNetD7umQhmnGIkHqmnnvhFEOYWdr/1MjikNocdno2yd4zU74cxiYxjkkoSotvmsl/HLo8Vy1tG4jQ9HczbfClsZ9lxPMZzmKCOcT3hrlL/iCQ2234Qc5VUYkXOeDsc1A8SjQdhYRL/gkOYbzL4CHz2/cVIIhKjLmIUEpbub8Ps+Ffx1QbZz0HY0LHXz8/zaAONELf4A9YhgrYzb7QZSpf4wUkEUC+OC1qysnM3VhOegRLjk9FMHop0yyPnnbCiAv4W6SInhL0PXMgtCRYiJjKa9/ItfF/NvMYx4cmuf65QKUTInG+ieVMjQsNIJBZObkqz41Q2VVaGAdB11nEPyX2pQUhRIdY/BuZ7mcNZzH8Vz4DIs7AkiiQ6Fnh9gnsbnmEj51KN1+oEP7oXBuM47SfRejIIogJzl7Ts6cArVWt7ag/I89FDERAE1Eehvwe/FoGOczqEaOQYyfYGLZFIqZUdLSly1lh2Mptvr2NjTsZAUJ9LQE7sdP15iOpHpFfAndbZfrZ8rx/1pnwnvi2ejGwiTIpKrdjUA9znlCZHp8D3gMPaBHfB6SciZadACfRsJVY8C+PKy3BDFxjrHth+AWLbRom/efIv7iNqSRzV2OgDqgoGP0MQVEKzfeBPUxm3yv2kTDkVvWk6YSIn8Dxg1LHbuJc0JYqz767BLEY9JvIGbHuE9dHkiMZMmF4QhGG5DyFkhEg9/0Ok7lGEdYkGJZrVOMIiw3klbFgIqaAODQk/CKXO2d0TliulPgYgbnIBvSZx+HO9R76H1FwivreKwgUGvlkBRmvkUtd2JzDpOaQEem7KpXKrUxuSOuoG1dCztGZNk1tSZscvjZkQnsG9+DIKkDthvtY00WkDCI1zEKtt3DvBlzyHcTAo4YypoxDwNKZDhgskgGCOJoLHEBDiaJevCfDNFqvFOcqHEGEV0IgileW+eigCTyGgGsVTUOiLfw+B6WMBpbunguY0qQH/RKG7D0HZh4PabDAc9d1UqCGwE46SCScEBgeZOBUIidjxieF3MA2RAGbQKCSTusqmPWKegOCyxBIVqEo3C/GeYNdOkx37BdhtMpD/bsxXXYTKpiB0qQArDYDIBof1MMMQVzuNfHoMKqa0CKYrO8C5a0PSYT9sKb/tY+kfZYxcNOomigv+CPW5UxjMJJ6J5DzMZ5Y/SZKItFStQp6Sm0GammvTb2gccpVoIDoAejh76W0h2c706JC14dUWYcjU0CACfAA4Q5iftIoVU5PUTuIkop5sa4r78pqILuPNep49jg+ghI/CqixULEJkGxAUwuKUJfQlOa4BIRRjd4/cwRyFSYgLRZvznagjJE81J2fad/wy/ow6pEx7peJtj7jSUc8i+AsrH0UMZU6CLfc6Sr8LyY2pwzTYQfLcBHn0C2C/EYf1BGuTSrH4+D0pN56i+F+v5NmE89d/FIFTCKig0F+F3woCBw4ciK5wVjRDYA30tyhSYmMZTlnfVOhoZ7Pht6KbIfIryJauw8o+jQnqIEKD2k7WpXwRzYTgsJ0CO3mJNEJzKd9O7sGZkF03woACg6YMEUYgwlrCa9n3WrtQYbiVNYg2QMkQdBLug79jHaPWco9jjFdHxOijVHDtFi2A6/eKeYUwW4pdRWy0CrpVU8Hc9WLs2DtJ8qhBAOCIptZRYFPCxHoOc1wGheOkNq0ETpUgcvwZzEPGk1LcIjDC/uJmQYiaOdFAyTrKeAUERg4hgB7hi1kuzs9ZdvREEgV58iLypUIphnDZwuc5NBBwwhuDc507Ig1oFlViyfGIJNSRKeJT1DBowAwl2dYECaAZ+JVhhJCY/S5DICwHK/qcU3nWqs5gvkNIS3dCI6XCh9Ad9iRSiRJJge0SmYuE6kHjiTCOVE7MIlPTLJzKfzV7zWr8PnooAk9DQAXF08DQl78ZAhCV/D45c/1znU7V2YrjdBZiP26Xi47vxjcQ6joQC4ozVavmHPwDOyA7Ib0keW1J+I06InY/O/iT7G6pF2WkWdFl3JP6TOyw2b3zmnBPNBnf/2YYx2r5dJWLZDDfSKVVAnWs9YwvNaKmq563mS15FNId5TOcs/YAXbkPViuElRrKhSN0SPMmrBWNxyZp0DI9EDUVYPkyph+/xAQmHoSHuwbVQe4pJbtxXlvbsf5I0loqFBYMiC1JtJxpyHqEXfsE4qMGgVRA8o1jgJokqS6G4AnnyA5+NBaLSXVcRi+4lkPYcaVWxJchCc9NRVIV4sCk30ViobLQjKCpcM20PBmEVILIszXkSkitpse4zyh9zxHA5iJwTqJFEGIczDAh/D0ezZLcLWhV9OymEmxAdBYaCiYvxhRXPP0s+AHDYTWxMvXPwd1oacRTmc20RtVDEfgFBFRQ/AIg+uNvhkDQT7VXU3iTT/8IKHS/40aPQKBOMV8k4tafaVjVkC8P5tZiuF9D2aHN0OU6CPgIJ+NcRfuwaF3Kbp09NKYeJwY7SsRTjLLnYn+XmH+aR+DINtZhiJyWrJQt9xAU9LGACOvFN0DoaD9kSdinUCKd+FBpOEeEhiS71UupWFQRqVlFST4c0D5CyFDKgvMQQhTuYzfPOdxPtAJ81NZKhBZ5DPg+qHMFMWPm8RFedN1j3lir0Iyc4ySAx8jw20ikl7QPpf8DEUuWPc2mfVq8ARD+SMyKzSIGsKrxp4j9aY+VNVJ/SxIfm3h/BdkOcgxbHZiZ6AMSFPEdZEpWiQgpu65qV12v6PWlEim8KJZTLFeudmk2hP/nJJauI3Y0QtkOQnDp3Y15rYX5toMFCpGpwWl9JOEk9nH3RqLUtqAhdSdWabe6EG/951kRUEHxrPDoh78JAggNcgcGrKlSKoLJxTTWEXSThdyc4ivYAUujIDbiiAcpBgiDQ9SSzZxHrqzGhCPNfKgCC/FzgmgfmEoykB4cT+gt5T7YMQ9isXo+PEj7TkP/bWz6rqGvQliMb46oIVwUwTJIcrxYqkjZcekT3YhmI8UFE9xTuruJ+aXITp1qhw6+XycjAUO4kXNuJCyUGK94QRdehPCg0hSxWL40JsLpIGG3lMIIqod9O1YylSIBTk4Lid+dpG3Dzk6FUFr6N+FEN868G7F6EQX5+Swii4T0umRd1SzDef5rjvKJ8g6EGIoPeSIQPdFfM7SynUeUGLpwLyA4pGhfI9pCnKXi37Y8xzetErsk2FUpXRU1mLrwiViRKNl6RFWVCvTCTTSi8fSaDi0Z/mug17d/AQGNevoFQPTH3x4CZmVY2M6aOppdiY2ItDLreMktPU924zicKVceTCEwpBwtPE/NIxgNIdHG+3PY/+F7Wo7SE1tmFIaJ2g6ZxF4JB3ISQq6F5J9DYp04ziX34hhO8aPkM59MmMpIrmBmqXm7AU0ijhmKbn5SejYySditCCDJEl9w4y5ZgX4DWoP0icBhTi6yh5kmEqEEiWmmvwZaRkDBK0qCV4MSEVVRSlwRIcWJDnOgdLlIFO7d7ARVDDl2plyNDNY41omy8aRBk5T0JukvqESizmSOvhMp7Fh1vlUYnV6w68+pfzKqTJb4S0ckEzlQqi1dIOAw3wkv5g3h+6k2pBtqECAe+SldlLZtQbMiTYKaXGHehTTowF1t+TSCsvP4P+bLdnku8KKoNVaRoiUmeUby5C8Npm8oAs+CgGoUzwKOfvTbQyB/PH9VNBKlvIa3EZv+SoiPWktGykNIbkAJOp2XXTCk3cIWnHwGfBFhq85gHLKth4VTkJ6U4JCeChdyzhA2ITbb/gJGpD6EzzD3E38E4UF+OeF4JUpD1ZWDStyvutliqWjqN9QPMZ6YYXB1PPOYPTS7Ih6Pr2CHPiZJ6DEnVil75TS+iiSahugAjmNHVzBvBBTqgvg3KHSIVwbTFUnTrlvEuJZJxaNT2YUyTudgFSYgdCZnjvbVJyulbJZSIRbGJg9vyOwzR/+P/xRMBrXcI8bc2sGzR5LzAlMly90psnbyS/xmBG604vnThNWOp1cl9/6q9f7HR9QzFQHNo9Dfgf8CBBAApjJcOYlj9hjmEDYnQYXXlAz0yH7ziex0pyoePTCo2YQ5SApoN+KYJoDJokep3cnOvAb+l2zhPKRHopsvrVkX2JwXLNstBdUS0USRCuVH2HTHPLtUji5EI14yRtWRij2TZD+e2Ngw9mxLbdjYMMDn8vXUMTIykqzz6uoo35GivEYKYRGD+BcQVrMEH0mZ8hqaMUVQiU6yuyermgOmJgU9T1bcNDWxSK5ziYQq0Re2VkxMDkLiWbWIpwb/dS9odVSOlXsQrFHGyqBNzLmkZ4ADVbro0UrJV6K0xqI9cfFF6KEI/FYQUI3itwKj3uQ/gwBNcF7Czn0WkZGkfMWUU/HnY0Flvmjc0MzE7nwdkUkpdshSiE9qFhUJgY3hb6BkuBnEKRwnimga4VHEnOXE3NgUDuJSvpRPR0zQ4FWdXCIW1lZKVFAOot01e/4z8/tV59LsqQU/xlbmNkGewRNPPyf4ELYockqe/t6Tr4MB8jv+i2oliUCmrGKtaTKZJ8fX74rAbwMBFRS/DRT1Hr8xAhKeWe4ub8TsI2U0pGx5hDKv2OKdLKakHAMYcg/GS5VSHbU3Kpl8eT4dTVfxCResLsJfsdEXvEIDWcqS9U192IoTicfSpiNy/288Ob2BIrDEEVBBscR/Af67Lr8wEvT45QXJcvbZxaeqXizvuiXxU5QQDVYimZBUt2ns9WGKWiFbaMA8FEXDcElEi6TSqSnTahYzpP+7LlLnpQj8D0FABcX/kAel08SzIY7cnOga5FO41ixu5Cj9pqulTEkipUqJ1QlxVuuhCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCioAioAgoAoqAIqAIKAKKgCKgCCgCSw+B/w8CzOLimTB/QAAAAABJRU5ErkJggg==" alt="" onerror="this.style.display='none'" />
    <div class="title">
      <h1>바이브코딩 놀이터</h1>
      <p>말(명령어)로 설명하면 AI가 게임을 만들어 줘요 · 명령어가 자세할수록 내 생각과 같아져요</p>
    </div>
    <nav class="tabs" id="tabs">
      <button class="tab on" data-view="make">🛠 만들기</button>
      <button class="tab" data-view="mission">🎯 도전 미션</button>
      <button class="tab" data-view="compare">⚖️ 비교 실험실</button>
      <button class="tab" data-view="guide">📘 명령어 비법</button>
      <button class="tab" data-view="gallery">🗂 내 작품</button>
    </nav>
  </header>

  <!-- ───────── 만들기 ───────── -->
  <section class="view on" id="view-make">
    <div class="make-grid">
      <div class="panel chat-panel">
        <div class="chat-head">🤖 AI 바이비와 대화 <span class="sub" id="chat-sub">명령어를 쓰면 게임을 만들어 줘요</span></div>
        <div class="chat" id="chat">
          <div class="welcome">
            안녕! 나는 게임을 만드는 AI <b>바이비</b>야. 🤖<br />
            만들고 싶은 게임을 <b>말로 설명</b>해 줘. 코드는 내가 쓸게!<br />
            <span class="muted small">단, 나는 네 마음을 읽지 못해. 명령어에 없는 건 내가 <b>마음대로 추측</b>해서 정해. 🎲</span>
          </div>
        </div>
        <div class="composer">
          <div class="seg" id="mode-seg">
            <button data-mode="new" class="on">✨ 새로 만들기</button>
            <button data-mode="edit" disabled>🔧 지금 게임 고치기</button>
          </div>
          <textarea class="prompt" id="prompt" placeholder="예) 고양이가 바닷가에서 떨어지는 생선을 받는 게임. 폭탄은 피해야 하고 목숨은 3개야."></textarea>
          <div class="live" id="live"></div>
          <div class="examples" id="examples"></div>
          <div class="composer-row">
            <button class="btn ghost sm" id="btn-ex">💡 예시 보기</button>
            <span class="live-score grow" id="live-score"></span>
            <button class="btn primary" id="btn-send">✨ 만들어 줘!</button>
          </div>
        </div>
      </div>

      <div class="panel stage-panel">
        <div class="stage-tabs" id="stage-tabs">
          <button class="stab on" data-st="game">🎮 게임</button>
          <button class="stab" data-st="und">🧠 AI가 이해한 것</button>
          <button class="stab" data-st="code">💻 코드</button>
        </div>
        <div id="st-game">
          <div class="canvas-wrap">
            <canvas id="cv-make" width="480" height="360"></canvas>
            <div class="empty-stage" id="empty-stage"><div class="big">🎮</div><b>아직 게임이 없어요</b><span>왼쪽에 명령어를 쓰고 <b style="font-size:inherit;color:var(--brand-d)">✨ 만들어 줘!</b>를 누르면<br />여기에 게임이 나타나요.</span></div>
          </div>
          <div class="pad" id="pad-make"></div>
          <div class="stage-actions" style="margin-top:8px">
            <button class="btn light sm" id="btn-restart">🔁 다시 하기</button>
            <button class="btn light sm" id="btn-save">💾 내 작품에 저장</button>
            <button class="btn light sm" id="btn-share">🔗 공유 링크</button>
          </div>
        </div>
        <div id="st-und" style="display:none"></div>
        <div id="st-code" style="display:none"></div>
        <div class="versions" id="versions"></div>
      </div>
    </div>
  </section>

  <!-- ───────── 도전 미션 ───────── -->
  <section class="view" id="view-mission">
    <div id="mission-home">
      <div class="panel" style="margin-bottom:14px">
        <b style="font-size:17px">🎯 똑같이 만들기 미션</b>
        <p class="small" style="margin:4px 0 0">목표 게임을 <b>눈으로 잘 관찰</b>하고, 똑같은 게임이 나오도록 <b>명령어를 써 보세요</b>. 무엇을 보고 어떻게 말하느냐가 바이브코딩 실력이에요!</p>
      </div>
      <div class="mission-list" id="mission-list"></div>
    </div>
    <div id="mission-detail" class="mission-detail" style="display:none"></div>
  </section>

  <!-- ───────── 비교 실험실 ───────── -->
  <section class="view" id="view-compare">
    <div class="panel">
      <b style="font-size:17px">⚖️ 명령어 비교 실험실</b>
      <p class="small" style="margin:4px 0 0">같은 AI에게 <b>다른 명령어</b>를 주면 결과가 어떻게 달라질까요? 실험 주제를 골라 두 게임을 나란히 비교해 보세요.</p>
      <div class="presets" id="presets"></div>
      <div class="cmp-grid">
        <div class="cmp-col" id="cmp-a"></div>
        <div class="cmp-col" id="cmp-b"></div>
      </div>
      <div class="hintbox" id="cmp-q" style="margin-top:12px"></div>
    </div>
  </section>

  <!-- ───────── 명령어 비법 ───────── -->
  <section class="view" id="view-guide">
    <div class="guide-grid" id="guide"></div>
  </section>

  <!-- ───────── 내 작품 ───────── -->
  <section class="view" id="view-gallery">
    <div class="panel" style="margin-bottom:14px">
      <b style="font-size:17px">🗂 내 작품</b>
      <p class="small muted" style="margin:4px 0 0">저장한 게임은 <b>이 기기(브라우저)에만</b> 남아요. 이름·사진 같은 개인정보는 저장하지 않아요. 친구에게 보여 주려면 🔗 링크를 복사하세요.</p>
    </div>
    <div class="gal" id="gal"></div>
  </section>

  <footer>바이브코딩 놀이터 · 인터넷이 없어도 동작함 · 실제 AI 대신 규칙으로 움직이는 ‘연습용 AI’라서 학생 정보가 밖으로 나가지 않음</footer>
</div>
<div class="toast" id="toast"></div>

<script>
/* ── lexicon.js ── */
/* =========================================================
 * 바이브코딩 놀이터 — AI 사전 (lexicon.js)
 * ---------------------------------------------------------
 * AI(바이비)가 "알아듣는 말"의 목록임.
 * 여기에 없는 낱말은 AI가 모르는 말로 처리됨.
 * 새 캐릭터·물건을 넣고 싶으면 ENTITIES 에 한 줄 추가하면 됨.
 *   [키, 화면 이름, 그림(이모지 또는 shape:모양), 종류, [알아듣는 낱말들...]]
 *   종류: char(캐릭터) / item(좋은 물건) / hazard(나쁜 물건) / shape(도형)
 * 학교 패드에서도 보이도록 오래된 기기에서도 나오는 이모지만 사용함.
 * ========================================================= */
(function () {
  "use strict";

  const ENTITIES = [
    // ── 캐릭터 ──
    ["cat", "고양이", "🐱", "char", ["고양이", "냥이", "야옹이"]],
    ["dog", "강아지", "🐶", "char", ["강아지", "멍멍이", "댕댕이"]],
    ["squirrel", "다람쥐", "🐿️", "char", ["다람쥐"]],
    ["rabbit", "토끼", "🐰", "char", ["토끼"]],
    ["penguin", "펭귄", "🐧", "char", ["펭귄"]],
    ["bear", "곰", "🐻", "char", ["곰돌이", "곰"]],
    ["panda", "판다", "🐼", "char", ["판다", "팬더"]],
    ["fox", "여우", "🦊", "char", ["여우"]],
    ["lion", "사자", "🦁", "char", ["사자"]],
    ["tiger", "호랑이", "🐯", "char", ["호랑이", "호랭이"]],
    ["monkey", "원숭이", "🐵", "char", ["원숭이"]],
    ["pig", "돼지", "🐷", "char", ["돼지", "꿀꿀이"]],
    ["frog", "개구리", "🐸", "char", ["개구리"]],
    ["chick", "병아리", "🐥", "char", ["병아리"]],
    ["chicken", "닭", "🐔", "char", ["닭"]],
    ["duck", "오리", "🦆", "char", ["오리"]],
    ["owl", "부엉이", "🦉", "char", ["부엉이", "올빼미"]],
    ["dino", "공룡", "🦖", "char", ["공룡", "티라노"]],
    ["dragon", "용", "🐉", "char", ["드래곤", "용"]],
    ["unicorn", "유니콘", "🦄", "char", ["유니콘"]],
    ["horse", "말", "🐴", "char", ["조랑말"]],
    ["turtle", "거북이", "🐢", "char", ["거북이", "거북"]],
    ["snail", "달팽이", "🐌", "char", ["달팽이"]],
    ["whale", "고래", "🐳", "char", ["고래"]],
    ["octopus", "문어", "🐙", "char", ["문어"]],
    ["dolphin", "돌고래", "🐬", "char", ["돌고래"]],
    ["hamster", "햄스터", "🐹", "char", ["햄스터"]],
    ["mole", "두더지", "🐹", "char", ["두더지"]],
    ["koala", "코알라", "🐨", "char", ["코알라"]],
    ["elephant", "코끼리", "🐘", "char", ["코끼리"]],
    ["mouse", "생쥐", "🐭", "char", ["생쥐", "쥐"]],
    ["butterfly", "나비", "🦋", "char", ["나비"]],
    ["ladybug", "무당벌레", "🐞", "char", ["무당벌레"]],
    ["robot", "로봇", "🤖", "char", ["로봇"]],
    ["hammer", "뿅망치", "🔨", "char", ["뿅망치", "망치"]],
    ["hand", "손", "👆", "char", []],
    ["rocket", "로켓", "🚀", "char", ["우주선", "로켓"]],
    ["plane", "비행기", "✈️", "char", ["비행기"]],
    ["car", "자동차", "🚗", "char", ["자동차", "차"]],
    ["bus", "버스", "🚌", "char", ["버스"]],
    ["boat", "배(탈것)", "⛵", "char", ["보트", "요트", "돛단배"]],
    ["ship", "큰 배", "🚢", "char", ["여객선"]],
    ["heli", "헬리콥터", "🚁", "char", ["헬리콥터", "헬기"]],
    ["bike", "자전거", "🚲", "char", ["자전거"]],
    ["alien", "외계인", "👽", "char", ["외계인"]],
    ["ghost", "유령", "👻", "char", ["유령", "귀신"]],
    ["zombie", "좀비", "🧟", "char", ["좀비"]],
    ["wizard", "마법사", "🧙", "char", ["마법사"]],
    ["fairy", "요정", "🧚", "char", ["요정"]],
    ["princess", "공주", "👸", "char", ["공주"]],
    ["prince", "왕자", "🤴", "char", ["왕자"]],
    ["hero", "슈퍼히어로", "🦸", "char", ["슈퍼히어로", "히어로", "영웅"]],
    ["kid", "어린이", "🧒", "char", ["어린이", "아이", "학생", "꼬마"]],
    ["boy", "남자아이", "👦", "char", ["남자아이", "소년"]],
    ["girl", "여자아이", "👧", "char", ["여자아이", "소녀"]],
    ["police", "경찰", "👮", "char", ["경찰"]],
    ["monster", "괴물", "👾", "char", ["괴물", "몬스터"]],
    ["snowman", "눈사람", "⛄", "char", ["눈사람"]],
    // ↓ 추가 캐릭터
    ["giraffe", "기린", "🦒", "char", ["기린"]],
    ["zebra", "얼룩말", "🦓", "char", ["얼룩말"]],
    ["hippo", "하마", "🦛", "char", ["하마"]],
    ["camel", "낙타", "🐫", "char", ["낙타"]],
    ["kangaroo", "캥거루", "🦘", "char", ["캥거루"]],
    ["parrot", "앵무새", "🦜", "char", ["앵무새"]],
    ["peacock", "공작새", "🦚", "char", ["공작새"]],
    ["eagle", "독수리", "🦅", "char", ["독수리"]],
    ["bird", "새", "🐦", "char", ["참새", "파랑새", "아기새", "새"]],
    ["dove", "비둘기", "🕊️", "char", ["비둘기"]],
    ["crab", "꽃게", "🦀", "char", ["꽃게", "게"]],
    ["shrimp", "새우", "🦐", "char", ["새우"]],
    ["squid", "오징어", "🦑", "char", ["오징어"]],
    ["cow", "소", "🐮", "char", ["젖소", "소"]],
    ["sheep", "양", "🐑", "char", ["양떼", "어린양", "양"]],
    ["goat", "염소", "🐐", "char", ["염소"]],
    ["hedgehog", "고슴도치", "🦔", "char", ["고슴도치"]],
    ["raccoon", "너구리", "🦝", "char", ["너구리"]],
    ["ant", "개미", "🐜", "char", ["개미"]],
    ["caterpillar", "애벌레", "🐛", "char", ["애벌레"]],
    ["crocodile", "악어", "🐊", "char", ["악어"]],
    ["lizard", "도마뱀", "🦎", "char", ["도마뱀"]],
    ["santa", "산타", "🎅", "char", ["산타클로스", "산타 할아버지", "산타"]],
    ["angel", "천사", "👼", "char", ["천사"]],
    ["goblin", "도깨비", "👹", "char", ["도깨비"]],
    ["mermaid", "인어", "🧜", "char", ["인어공주", "인어"]],
    ["vampire", "뱀파이어", "🧛", "char", ["뱀파이어", "드라큘라"]],
    ["genie", "지니", "🧞", "char", ["램프의 요정", "지니"]],
    ["witch", "마녀", "🧙", "char", ["마녀"]],
    ["train", "기차", "🚂", "char", ["기차", "열차"]],
    ["truck", "트럭", "🚚", "char", ["트럭"]],
    ["taxi", "택시", "🚕", "char", ["택시"]],
    ["policecar", "경찰차", "🚓", "char", ["경찰차"]],
    ["firetruck", "소방차", "🚒", "char", ["소방차"]],
    ["ambulance", "구급차", "🚑", "char", ["구급차"]],
    ["motorbike", "오토바이", "🏍️", "char", ["오토바이"]],
    ["ufo", "비행접시", "🛸", "char", ["비행접시", "유에프오", "UFO"]],
    ["sled", "썰매", "🛷", "char", ["썰매"]],
    ["skateboard", "스케이트보드", "🛹", "char", ["스케이트보드"]],

    // ── 좋은 물건(먹거나 모으는 것) ──
    ["apple", "사과", "🍎", "item", ["사과"]],
    ["banana", "바나나", "🍌", "item", ["바나나"]],
    ["strawberry", "딸기", "🍓", "item", ["딸기"]],
    ["grape", "포도", "🍇", "item", ["포도"]],
    ["watermelon", "수박", "🍉", "item", ["수박"]],
    ["peach", "복숭아", "🍑", "item", ["복숭아"]],
    ["cherry", "체리", "🍒", "item", ["체리"]],
    ["orange", "귤", "🍊", "item", ["오렌지", "귤"]],
    ["lemon", "레몬", "🍋", "item", ["레몬"]],
    ["pear", "배(과일)", "🍐", "item", []],
    ["carrot", "당근", "🥕", "item", ["당근"]],
    ["corn", "옥수수", "🌽", "item", ["옥수수"]],
    ["mushroom", "버섯", "🍄", "item", ["버섯"]],
    ["acorn", "도토리", "🌰", "item", ["도토리"]],
    ["chestnut", "밤(열매)", "🌰", "item", ["알밤"]],
    ["peanut", "땅콩", "🥜", "item", ["땅콩"]],
    ["bread", "빵", "🍞", "item", ["식빵", "빵"]],
    ["cake", "케이크", "🍰", "item", ["케이크", "케익"]],
    ["pizza", "피자", "🍕", "item", ["피자"]],
    ["burger", "햄버거", "🍔", "item", ["햄버거"]],
    ["chicken_leg", "치킨", "🍗", "item", ["치킨", "닭다리"]],
    ["icecream", "아이스크림", "🍦", "item", ["아이스크림"]],
    ["candy", "사탕", "🍬", "item", ["사탕", "캔디"]],
    ["lollipop", "막대사탕", "🍭", "item", ["막대사탕"]],
    ["chocolate", "초콜릿", "🍫", "item", ["초콜릿", "초콜렛", "초코"]],
    ["cookie", "쿠키", "🍪", "item", ["쿠키", "과자"]],
    ["donut", "도넛", "🍩", "item", ["도넛", "도너츠"]],
    ["milk", "우유", "🥛", "item", ["우유"]],
    ["honey", "꿀", "🍯", "item", ["꿀단지", "꿀"]],
    ["lunchbox", "도시락", "🍱", "item", ["도시락"]],
    ["fish", "생선", "🐟", "item", ["물고기", "생선", "고등어"]],
    ["bone", "뼈다귀", "🦴", "item", ["뼈다귀", "뼈"]],
    ["meat", "고기", "🍖", "item", ["고기"]],
    ["cheese", "치즈", "🧀", "item", ["치즈"]],
    ["star", "별", "⭐", "item", ["별"]],
    ["heart", "하트", "❤️", "item", ["하트"]],
    ["gem", "보석", "💎", "item", ["보물상자", "보석", "다이아몬드", "다이아"]],
    ["coin", "동전", "shape:coin", "item", ["동전", "금화", "코인"]],
    ["money", "돈주머니", "💰", "item", ["돈주머니", "돈"]],
    ["gift", "선물", "🎁", "item", ["선물상자", "선물"]],
    ["crown", "왕관", "👑", "item", ["왕관"]],
    ["flower", "꽃", "🌸", "item", ["벚꽃", "꽃"]],
    ["rose", "장미", "🌹", "item", ["장미"]],
    ["sunflower", "해바라기", "🌻", "item", ["해바라기"]],
    ["clover", "네잎클로버", "🍀", "item", ["네잎클로버", "클로버"]],
    ["leaf", "나뭇잎", "🍃", "item", ["나뭇잎", "잎사귀"]],
    ["snowflake", "눈송이", "❄️", "item", ["눈송이"]],
    ["balloon", "풍선", "🎈", "item", ["풍선"]],
    ["book", "책", "📚", "item", ["책"]],
    ["pencil", "연필", "✏️", "item", ["연필"]],
    ["trophy", "트로피", "🏆", "item", ["트로피"]],
    ["medal", "메달", "🏅", "item", ["메달"]],
    ["key", "열쇠", "🔑", "item", ["열쇠"]],
    ["drop", "물방울", "💧", "item", ["물방울"]],
    ["note", "음표", "🎵", "item", ["음표"]],
    ["ball", "축구공", "⚽", "item", ["축구공"]],
    ["basketball", "농구공", "🏀", "item", ["농구공"]],
    ["baseball", "야구공", "⚾", "item", ["야구공"]],
    // ↓ 추가 물건
    ["pineapple", "파인애플", "🍍", "item", ["파인애플"]],
    ["kiwi", "키위", "🥝", "item", ["키위"]],
    ["tomato", "토마토", "🍅", "item", ["토마토"]],
    ["potato", "감자", "🥔", "item", ["감자"]],
    ["sweetpotato", "고구마", "🍠", "item", ["고구마"]],
    ["broccoli", "브로콜리", "🥦", "item", ["브로콜리"]],
    ["cucumber", "오이", "🥒", "item", ["오이"]],
    ["riceball", "주먹밥", "🍙", "item", ["주먹밥", "김밥"]],
    ["ricecake", "떡", "🍡", "item", ["떡꼬치", "떡"]],
    ["ramen", "라면", "🍜", "item", ["라면"]],
    ["hotdog", "핫도그", "🌭", "item", ["핫도그"]],
    ["fries", "감자튀김", "🍟", "item", ["감자튀김"]],
    ["popcorn", "팝콘", "🍿", "item", ["팝콘"]],
    ["pudding", "푸딩", "🍮", "item", ["푸딩"]],
    ["drink", "음료수", "🥤", "item", ["음료수", "주스", "콜라"]],
    ["egg", "달걀", "🥚", "item", ["공룡알", "달걀", "계란"]],
    ["umbrella", "우산", "☂️", "item", ["우산"]],
    ["clock", "시계", "⏰", "item", ["시계"]],
    ["bulb", "전구", "💡", "item", ["전구"]],
    ["letter", "편지", "💌", "item", ["편지"]],
    ["ribbon", "리본", "🎀", "item", ["리본"]],
    ["ring", "반지", "💍", "item", ["반지"]],
    ["bell", "방울", "🔔", "item", ["방울", "종"]],
    ["drum", "북", "🥁", "item", ["북"]],
    ["guitar", "기타", "🎸", "item", ["기타"]],
    ["pill", "비타민", "💊", "item", ["비타민", "약"]],
    ["flag", "깃발", "🚩", "item", ["깃발"]],
    ["battery", "배터리", "🔋", "item", ["배터리", "건전지"]],
    ["shell", "조개", "🐚", "item", ["조개껍데기", "조개"]],
    ["moon", "달", "🌙", "item", ["초승달", "달"]],
    ["sun", "해님", "☀️", "item", ["해님", "태양"]],
    ["door", "문", "🚪", "item", ["대문", "문"]],

    // ── 나쁜 물건(피해야 하는 것) ──
    ["bomb", "폭탄", "💣", "hazard", ["폭탄"]],
    ["meteor", "운석", "☄️", "hazard", ["별똥별", "운석", "혜성"]],
    ["rock", "돌", "shape:rock", "hazard", ["바위", "돌멩이", "돌"]],
    ["lightning", "번개", "⚡", "hazard", ["번개", "벼락"]],
    ["fire", "불", "🔥", "hazard", ["불꽃", "불덩이", "불"]],
    ["poop", "똥", "💩", "hazard", ["똥"]],
    ["bee", "벌", "🐝", "hazard", ["꿀벌", "벌"]],
    ["cactus", "선인장", "🌵", "hazard", ["선인장", "가시"]],
    ["spider", "거미", "🕷️", "hazard", ["거미"]],
    ["poison", "독버섯", "🍄", "hazard", ["독버섯"]],
    ["skull", "해골", "💀", "hazard", ["해골"]],
    ["trash", "쓰레기", "🗑️", "hazard", ["쓰레기", "휴지통"]],
    ["virus", "세균", "🦠", "hazard", ["바이러스", "세균", "병균"]],
    ["shark", "상어", "🦈", "hazard", ["상어"]],
    ["snake", "뱀", "🐍", "hazard", ["뱀"]],
    ["bat", "박쥐", "🦇", "hazard", ["박쥐"]],
    ["block", "벽돌", "shape:block", "hazard", ["장애물", "벽돌", "벽", "상자"]],
    ["cloud", "먹구름", "🌧️", "hazard", ["먹구름", "비구름"]],
    // ↓ 추가 나쁜 것
    ["tornado", "회오리", "🌪️", "hazard", ["토네이도", "회오리바람", "회오리", "태풍"]],
    ["fart", "방귀", "💨", "hazard", ["방귀"]],
    ["wave", "파도", "🌊", "hazard", ["파도", "해일"]],
    ["pin", "압정", "📌", "hazard", ["압정"]],
    ["scorpion", "전갈", "🦂", "hazard", ["전갈"]],
    ["mosquito", "모기", "🦟", "hazard", ["모기"]],
    ["web", "거미줄", "🕸️", "hazard", ["거미줄", "덫"]],

    // ── 도형 (색을 붙이면 그 색으로 그려짐) ──
    ["circle", "동그라미", "shape:circle", "shape", ["동그라미", "원", "공"]],
    ["square", "네모", "shape:square", "shape", ["네모", "사각형", "정사각형"]],
    ["triangle", "세모", "shape:triangle", "shape", ["세모", "삼각형"]],
    ["starshape", "별 모양", "shape:star", "shape", ["별모양", "별 모양"]],
  ];

  // 원래 '나쁜 쪽'으로 쓰이는 캐릭터(악당 후보)
  const VILLAINS = ["ghost", "zombie", "monster", "alien", "fox", "tiger", "lion", "shark", "snake", "bat", "spider", "bee", "dragon", "crocodile", "goblin", "vampire", "witch", "scorpion", "mosquito"];

  const BACKGROUNDS = [
    ["sky", "파란 하늘", ["하늘나라", "하늘", "구름 위"]],
    ["space", "우주", ["우주 공간", "우주", "은하수", "은하", "달나라", "화성", "행성"]],
    ["beach", "바닷가", ["바닷가", "해변", "모래사장", "바다"]],
    ["underwater", "바닷속", ["바닷속", "바다 속", "물속", "물 속", "수족관", "수영장", "해저"]],
    ["forest", "숲", ["숲속", "숲", "정글", "밀림", "나무숲", "늪"]],
    ["night", "밤하늘", ["밤하늘", "밤 하늘", "한밤중", "깜깜한 밤"]],
    ["desert", "사막", ["사막"]],
    ["snow", "눈 내리는 겨울", ["눈밭", "설원", "겨울", "북극", "남극", "얼음나라"]],
    ["city", "도시", ["도시", "빌딩", "거리", "시내"]],
    ["school", "교실", ["교실", "학교", "운동장"]],
    ["volcano", "화산", ["화산", "용암"]],
    ["field", "들판", ["들판", "초원", "풀밭", "잔디", "꽃밭", "농장", "산"]],
    ["cave", "동굴", ["동굴", "땅속"]],
    ["rainbow", "무지개 나라", ["무지개"]],
    ["candyland", "과자 나라", ["과자나라", "과자 나라", "사탕나라", "사탕 나라"]],
    ["road", "도로", ["고속도로", "도로", "찻길", "차도"]],
    ["castle", "성", ["궁전", "왕국", "성 안", "성"]],
    ["park", "놀이공원", ["놀이공원", "놀이동산", "유원지", "공원"]],
    ["home", "우리 집", ["우리 집", "집 안", "거실", "부엌", "방 안", "집"]],
  ];

  const COLORS = [
    ["red", "빨간색", "#ef4444", ["빨간색", "빨강색", "빨간", "빨강", "붉은", "새빨간"]],
    ["orange", "주황색", "#f97316", ["주황색", "주황", "오렌지색"]],
    ["yellow", "노란색", "#facc15", ["노란색", "노랑색", "노란", "노랑", "샛노란"]],
    ["green", "초록색", "#22c55e", ["초록색", "초록", "녹색", "연두색", "연두"]],
    ["sky", "하늘색", "#38bdf8", ["하늘색"]],
    ["blue", "파란색", "#3b82f6", ["파란색", "파랑색", "파란", "파랑", "새파란"]],
    ["navy", "남색", "#1e3a8a", ["남색", "군청색"]],
    ["purple", "보라색", "#a855f7", ["보라색", "보라", "보랏빛"]],
    ["pink", "분홍색", "#f472b6", ["분홍색", "분홍", "핑크색", "핑크"]],
    ["black", "검은색", "#111827", ["검은색", "검정색", "검은", "검정", "까만색", "까만", "깜깜한"]],
    ["white", "흰색", "#f8fafc", ["흰색", "하얀색", "하얀", "하양", "새하얀"]],
    ["gray", "회색", "#9ca3af", ["회색", "잿빛"]],
    ["mint", "민트색", "#2dd4bf", ["민트색", "민트", "청록색", "청록"]],
    ["silver", "은색", "#cbd5e1", ["은색", "은빛"]],
    ["brown", "갈색", "#a16207", ["갈색", "밤색"]],
    ["gold", "금색", "#eab308", ["금색", "황금색", "황금"]],
  ];

  // 게임 종류(장르)
  const GENRES = {
    catch:   { name: "받기 게임",    icon: "🧺", desc: "하늘에서 떨어지는 것을 받아요" },
    dodge:   { name: "피하기 게임",  icon: "🏃", desc: "떨어지는 것을 피해서 버텨요" },
    runner:  { name: "점프 게임",    icon: "🦘", desc: "달려오는 장애물을 뛰어넘어요" },
    shooter: { name: "쏘기 게임",    icon: "🎯", desc: "내려오는 것을 쏘아 맞혀요" },
    whack:   { name: "두더지 게임",  icon: "🔨", desc: "튀어나오는 것을 톡 눌러요" },
    collect: { name: "모으기 게임",  icon: "🧭", desc: "돌아다니며 모으고 술래를 피해요" },
    maze:    { name: "미로 게임",    icon: "🌀", desc: "미로를 빠져나가 목표에 닿아요" },
    memory:  { name: "짝 맞추기 게임", icon: "🃏", desc: "카드를 뒤집어 같은 그림 짝을 찾아요" },
    fly:     { name: "날기 게임",    icon: "🕊️", desc: "누를 때마다 날아올라 장애물을 피해요" },
  };

  // 묶음 낱말 — '과일'처럼 종류만 말하면 AI가 그 안에서 골라 줌(무엇을 고를지는 AI 추측)
  const CATEGORIES = [
    ["fruit", "과일", "item", ["과일", "열매"], ["apple", "banana", "strawberry", "grape", "watermelon", "peach", "cherry", "orange", "lemon", "pineapple", "kiwi"]],
    ["veggie", "채소", "item", ["채소", "야채"], ["carrot", "corn", "potato", "sweetpotato", "broccoli", "cucumber", "tomato", "mushroom"]],
    ["snack", "간식", "item", ["간식", "먹을 것", "먹을거리", "음식", "디저트"], ["candy", "cookie", "donut", "cake", "icecream", "pizza", "burger", "chocolate", "popcorn", "hotdog"]],
    ["treasure", "보물", "item", ["보물"], ["gem", "crown", "coin", "money", "trophy", "medal", "ring"]],
    ["animal", "동물", "char", ["동물", "동물들"], ["cat", "dog", "rabbit", "squirrel", "bear", "panda", "pig", "frog", "chick", "monkey", "elephant", "giraffe", "zebra", "koala", "hamster"]],
    ["sea", "바다 동물", "char", ["바다 동물", "바다동물", "바다 생물", "물고기들"], ["fish", "whale", "octopus", "dolphin", "crab", "shrimp", "squid"]],
    ["bug", "곤충", "char", ["곤충", "벌레"], ["butterfly", "ladybug", "ant", "caterpillar"]],
    ["vehicle", "탈것", "char", ["탈것", "탈 것", "자동차들"], ["car", "bus", "train", "truck", "taxi", "plane", "heli", "bike", "boat", "rocket"]],
  ];

  // 장르마다 '좋은 것 / 나쁜 것'을 부르는 이름
  const ROLE_LABELS = {
    catch:   { goods: "받을 것", bads: "피할 것" },
    dodge:   { goods: "보너스", bads: "피할 것" },
    runner:  { goods: "보너스", bads: "장애물" },
    shooter: { goods: "보너스", bads: "맞힐 것" },
    whack:   { goods: "누를 것", bads: "누르면 안 되는 것" },
    collect: { goods: "모을 것", bads: "쫓아오는 술래" },
    maze:    { goods: "찾을 것(출구)", bads: "돌아다니는 술래" },
    memory:  { goods: "카드 그림", bads: "꽝 카드" },
    fly:     { goods: "보너스", bads: "피할 것" },
  };

  // 장르를 알아보는 낱말 (점수가 가장 높은 장르로 정함)
  const GENRE_CUES = {
    catch:   [["받기 게임", 6], ["받아", 4], ["받는", 4], ["받기", 4], ["받으", 4], ["받을", 4], ["받고", 4], ["받게", 4], ["받자", 4], ["바구니", 3], ["담는", 3], ["담아", 3], ["캐치", 3]],
    dodge:   [["피하기 게임", 6], ["피하", 3], ["피해", 3], ["피할", 3], ["살아남", 3], ["버티", 3], ["버텨", 3], ["회피", 3]],
    runner:  [["점프 게임", 6], ["달리기 게임", 6], ["러너", 5], ["점프", 4], ["뛰어넘", 5], ["뛰어 넘", 5], ["뛰어오르", 4], ["폴짝", 4], ["달리는", 1], ["달려", 1]],
    shooter: [["슈팅 게임", 6], ["쏘기 게임", 6], ["쏘아", 5], ["쏘는", 5], ["쏘면", 5], ["쏴", 5], ["쏘고", 5], ["쏜다", 5], ["발사", 5], ["맞히", 4], ["맞춰", 3], ["맞추", 3], ["터트", 4], ["터뜨", 4], ["슈팅", 5], ["레이저", 3], ["물총", 4], ["총알", 3]],
    whack:   [["두더지 게임", 7], ["두더지 잡기", 7], ["두더지", 4], ["누르면", 3], ["누르는", 3], ["눌러", 3], ["클릭하면", 3], ["클릭하는", 3], ["클릭해", 3], ["터치하면", 3], ["톡톡", 3], ["튀어나오", 4], ["튀어나와", 4], ["쏙쏙", 3], ["두드리", 3], ["뿅", 2]],
    collect: [["모으기 게임", 6], ["수집 게임", 6], ["술래잡기", 6], ["모으", 3], ["모아", 3], ["모을", 3], ["수집", 3], ["돌아다니", 4], ["돌아다녀", 4], ["찾아", 2], ["찾는", 2], ["먹는", 2], ["먹으", 2], ["먹어", 2], ["먹고", 2], ["먹을", 2], ["쫓아", 4], ["술래", 4], ["따라오", 3], ["따라와", 3], ["도망", 3], ["줍", 2], ["주워", 2]],
    maze:    [["미로 게임", 7], ["미로 탈출", 7], ["미로", 5], ["출구", 4], ["탈출", 3], ["빠져나가", 4], ["빠져나와", 4], ["길 찾기", 4], ["길찾기", 4]],
    memory:  [["짝 맞추기", 7], ["짝맞추기", 7], ["짝 찾기", 6], ["짝찾기", 6], ["카드 뒤집기", 7], ["카드를 뒤집", 6], ["뒤집", 4], ["같은 그림", 5], ["기억력", 5], ["카드 게임", 6], ["메모리", 5], ["카드", 2], ["짝", 3]],
    fly:     [["날기 게임", 7], ["비행 게임", 6], ["날갯짓", 5], ["파닥", 5], ["날아다니", 4], ["하늘을 나", 4], ["날아올라", 4], ["날아오르", 4], ["날면서", 4], ["날며", 4], ["날아다녀", 4], ["날개를", 3], ["날아서", 3], ["훨훨", 4]],
  };
  const FALL_CUES = ["떨어지", "떨어져", "떨어진", "내려오", "내려와", "쏟아지", "쏟아져", "비처럼", "하늘에서", "위에서"];

  // 물건 하나하나가 좋은 것인지 나쁜 것인지 알아보는 낱말 (명사 바로 뒤에 오는 말을 봄)
  const BAD_CUES = ["뛰어넘", "뛰어 넘", "넘어", "피하", "피해", "피할", "조심", "닿으면", "닿지", "닿아", "맞으면", "맞지", "부딪", "안 돼", "안돼", "안 되", "감점", "깎", "줄어", "죽", "쫓아", "따라오", "따라와", "공격", "위험", "방해", "끝나", "게임오버", "게임 오버", "아야", "다쳐", "다치"];
  const GOOD_CUES = ["받", "먹", "모으", "모아", "모을", "줍", "주워", "잡", "얻", "획득", "수집", "찾", "담", "점수", "누르", "눌러", "클릭", "터치하면", "톡", "때리", "두드리", "구하", "구출"];
  const TARGET_CUES = ["쏘", "쏴", "맞히", "맞춰", "맞추", "터트", "터뜨", "물리치", "없애"];
  const BAD_PREFIX = ["나쁜", "위험한", "무서운", "못된", "사나운"];
  const REMOVE_CUES = ["빼", "없애", "지워", "말고", "없이", "없게", "치워", "그만"];

  // 알아듣지 못하는 '모호한 말' — 사람마다 뜻이 달라서 AI가 정할 수 없음
  const VAGUE = [
    ["재밌", "‘재밌는’은 사람마다 생각이 달라요. 어떤 점이 재밌으면 좋겠는지(예: 점점 빨라지게) 써 보세요."],
    ["재미있", "‘재미있는’은 사람마다 생각이 달라요. 무엇이 재미있는지 구체적으로 써 보세요."],
    ["멋진", "‘멋진’이 무엇인지 AI는 알 수 없어요. 색깔·배경·효과로 바꿔 써 보세요(예: 반짝이는 효과)."],
    ["멋지게", "‘멋지게’ 대신 ‘반짝이는 효과를 넣어 줘’처럼 무엇을 할지 써 보세요."],
    ["신나는", "‘신나는’은 AI가 그릴 수 없어요. ‘효과음을 넣어 줘’, ‘점점 빨라지게’처럼 써 보세요."],
    ["예쁜", "‘예쁜’은 사람마다 달라요. 색깔이나 배경을 정확히 써 보세요(예: 분홍색 배경)."],
    ["예쁘게", "‘예쁘게’ 대신 색깔·배경·효과를 정확히 말해 보세요."],
    ["귀여운", "‘귀여운’은 AI가 정할 수 없어요. 어떤 캐릭터인지 이름으로 말해 보세요(예: 병아리)."],
    ["대박", "‘대박’은 뜻이 너무 넓어서 AI가 무엇을 할지 몰라요."],
    ["짱", "‘짱’은 뜻이 너무 넓어서 AI가 무엇을 할지 몰라요."],
    ["아무거나", "‘아무거나’라고 하면 AI가 정말 아무렇게나 정해요. 원하는 것이 있으면 꼭 써 주세요."],
    ["알아서", "‘알아서’라고 하면 AI가 마음대로 정해요. 결과가 내 생각과 다를 수 있어요."],
    ["적당히", "‘적당히’는 얼마큼인지 몰라요. 숫자로 말해 보세요(예: 30초, 목숨 3개)."],
    ["좋은 게임", "‘좋은 게임’이 어떤 게임인지 AI는 알 수 없어요. 할 일과 규칙을 써 보세요."],
    ["이상한", "‘이상한’이 무엇인지 AI는 알 수 없어요. 무엇이 어떻게 이상한지 써 보세요."],
    ["웃긴", "‘웃긴’은 AI가 그릴 수 없어요. 캐릭터 이름이나 효과로 바꿔 써 보세요."],
    ["대충", "‘대충’이라고 하면 AI도 대충 정해요."],
    ["그런 거", "‘그런 거’가 무엇인지 AI는 알 수 없어요. 이름을 정확히 써 보세요."],
    ["이것저것", "‘이것저것’ 대신 넣고 싶은 것을 하나씩 이름으로 써 보세요."],
    ["많이", "‘많이’는 얼마나인지 애매해요. ‘더 많이 떨어지게’처럼 무엇이 많아지는지도 함께 써 보세요."],
  ];

  // AI가 모르는 말을 찾을 때 빼고 보는 낱말(문법·규칙 낱말)
  const COMMON_WORDS = ["게임", "주인공", "배경", "점수", "목숨", "생명", "시간", "속도", "제목", "이름", "규칙", "방향키", "화살표", "마우스", "화면", "손가락", "하나", "모두", "처음", "마지막", "끝", "위", "아래", "옆", "소리", "효과", "효과음", "크기", "색", "색깔", "목표", "나", "내", "너", "우리", "친구들", "것", "거", "이것", "그것", "저것", "누구", "무엇", "뭐", "개수", "숫자", "물건", "캐릭터", "적", "악당", "보너스", "아이템", "음악", "점프", "스페이스", "스페이스바", "키보드", "터치", "클릭", "바닥", "땅", "하늘에서", "장면", "판", "레벨", "단계", "난이도", "기회", "하트", "동안", "다음", "전부", "빨리", "같이", "많이", "조금", "정도", "모양", "그림", "글자", "말", "때", "곳", "쪽", "중", "만", "속", "앞", "뒤", "편", "버전", "코드", "명령어", "프롬프트", "바이비", "AI", "인공지능", "선생님", "깨끗", "똑같", "가까", "반가", "즐거", "높", "멀", "나쁜", "좋은", "자기", "자신", "자리", "방향", "가운데", "오른쪽", "왼쪽", "위쪽", "아래쪽", "모든", "하늘"];

  window.LEX = { CATEGORIES, ENTITIES, VILLAINS, BACKGROUNDS, COLORS, GENRES, ROLE_LABELS, GENRE_CUES, FALL_CUES, BAD_CUES, GOOD_CUES, TARGET_CUES, BAD_PREFIX, REMOVE_CUES, VAGUE, COMMON_WORDS };
})();

</script>
<script>
/* ── parser.js ── */
/* =========================================================
 * 바이브코딩 놀이터 — 명령어 해석기 (parser.js)
 * ---------------------------------------------------------
 * 학생이 쓴 명령어(프롬프트)를 읽어서 '게임 설계도(spec)'를 만듦.
 * 실제 생성형 AI가 아니라 규칙으로 동작하는 '흉내 AI'임.
 *   - 학생이 AI를 직접 호출하지 않음(연령 약관 문제 없음)
 *   - 인터넷이 없어도 동작함
 *   - 같은 명령어에는 같은 해석 → 수업에서 "왜 이렇게 나왔는지" 설명 가능
 * 명령어에 없는 부분은 AI가 '추측'으로 채우며, 추측은 매번 달라질 수 있음.
 * ========================================================= */
(function () {
  "use strict";
  const L = window.LEX;

  // ── 사전 준비 ─────────────────────────────────────────
  const ENT = {};
  L.ENTITIES.forEach(([key, name, pic, type, words]) => {
    ENT[key] = { key, name, pic, type, words };
  });
  // 동음이의어용 특수 낱말(해석기 안에서 문맥을 보고 정함)
  const HOMONYMS = ["배", "눈", "밤", "말"];
  // 다른 낱말 속에 숨어 있어 잘못 알아듣기 쉬운 말 → 먼저 자리를 차지해 막음
  const BLOCKERS = ["아이템", "특별", "불가능", "불가", "공부", "공간", "공격", "성공", "별로", "차례", "차가", "차이", "눈치", "배우", "종이", "종류", "나오는 양", "떨어지는 양", "양을 늘", "양을 줄", "양이 많", "공작", "약속", "약간", "문제", "새로", "용도", "산책", "원래", "원하", "가시오", "점점", "벌써", "말고", "말해", "말하", "돈다", "책상", "불러", "불편", "하트비트", "배열", "곰곰"];

  const TERMS = [];
  L.ENTITIES.forEach(([key, , , , words]) => words.forEach((w) => TERMS.push({ w, kind: "ent", ref: key })));
  L.BACKGROUNDS.forEach(([key, , words]) => words.forEach((w) => TERMS.push({ w, kind: "bg", ref: key })));
  L.COLORS.forEach(([key, , , words]) => words.forEach((w) => TERMS.push({ w, kind: "color", ref: key })));
  HOMONYMS.forEach((w) => TERMS.push({ w, kind: "homo", ref: w }));
  const CAT = {};
  L.CATEGORIES.forEach(([key, name, type, words, members]) => { CAT[key] = { key, name, type, members }; words.forEach((w) => TERMS.push({ w, kind: "cat", ref: key })); });
  BLOCKERS.forEach((w) => TERMS.push({ w, kind: "block", ref: null }));
  TERMS.push({ w: "배경", kind: "bgword", ref: null });
  TERMS.push({ w: "주인공", kind: "heroword", ref: null });
  TERMS.sort((a, b) => b.w.length - a.w.length);

  const COLOR = {};
  L.COLORS.forEach(([key, name, hex]) => (COLOR[key] = { key, name, hex }));
  const BG = {};
  L.BACKGROUNDS.forEach(([key, name]) => (BG[key] = { key, name }));

  const PARTICLE_START = "가이을를은는도와과랑만에의로으들처까부마께";
  const isSpaceOrPunct = (ch) => !ch || /[\\s.,!?~'"“”‘’()\\[\\]{}…·:;\\-]/.test(ch);
  const ADJ_TAIL = "간란은는운얀큰색";

  // ── 숫자 읽기 ───────────────────────────────────────────
  const KNUM = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 석: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 스무: 20, 스물: 20, 서른: 30, 마흔: 40, 쉰: 50, 예순: 60 };
  const SINO = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 };
  const NUM_RE = "(\\\\d+|열\\\\s?(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)|스물\\\\s?(?:한|두|세|네|다섯)|하나|한|두|둘|세|셋|석|네|넷|다섯|여섯|일곱|여덟|아홉|열|스무|스물|서른|마흔|쉰|예순|[일이삼사오육칠팔구]?십\\\\s?[일이삼사오육칠팔구]?)";
  function parseNum(s) {
    if (s == null) return NaN;
    s = String(s).replace(/\\s/g, "");
    if (/^\\d+$/.test(s)) return parseInt(s, 10);
    if (KNUM[s] != null) return KNUM[s];
    let m = s.match(/^열(.+)$/);
    if (m && KNUM[m[1]] != null) return 10 + KNUM[m[1]];
    m = s.match(/^스물(.+)$/);
    if (m && KNUM[m[1]] != null) return 20 + KNUM[m[1]];
    m = s.match(/^([일이삼사오육칠팔구]?)십([일이삼사오육칠팔구]?)$/);
    if (m) return (m[1] ? SINO[m[1]] : 1) * 10 + (m[2] ? SINO[m[2]] : 0);
    if (SINO[s] != null) return SINO[s];
    return NaN;
  }

  // ── 도우미 ─────────────────────────────────────────────
  function findAll(text, word) {
    const out = [];
    let i = text.indexOf(word);
    while (i >= 0) { out.push(i); i = text.indexOf(word, i + 1); }
    return out;
  }
  function overlaps(claimed, s, e) {
    for (let i = s; i < e; i++) if (claimed[i]) return true;
    return false;
  }
  function claim(claimed, s, e, v) { for (let i = s; i < e; i++) claimed[i] = v || true; }
  function firstCue(windowText, list) {
    let best = -1, word = null;
    list.forEach((c) => {
      const i = windowText.indexOf(c);
      if (i >= 0 && (best < 0 || i < best)) { best = i; word = c; }
    });
    return best < 0 ? null : { i: best, word };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── 1단계: 명령어 읽기 ─────────────────────────────────
  // 반환: 명령어에서 '확실히 알아들은 것'만 담은 결과(found) + 하이라이트(marks) + 경고
  function analyze(raw) {
    const text = String(raw || "").replace(/\\r/g, "");
    const n = text.length;
    const claimed = new Array(n).fill(false);
    const marks = []; // {s,e,cat,tip}
    const warnings = [];
    const found = {};
    const tokens = [];
    const mark = (s, e, cat, tip) => marks.push({ s, e, cat, tip });

    // (0) 따옴표 속 글자(제목·문구)는 따로 떼어 둠
    const quotes = [];
    const qre = /['"“‘「]([^'"”’」\\n]{1,30})['"”’」]/g;
    let qm;
    while ((qm = qre.exec(text))) {
      quotes.push({ s: qm.index, e: qm.index + qm[0].length, inner: qm[1].trim() });
      claim(claimed, qm.index, qm.index + qm[0].length, "quote");
    }

    // (1) 규칙(숫자) 먼저 읽기 — '하트 3개'의 하트를 물건으로 착각하지 않도록
    const numUsed = new Array(n).fill(false);
    const takeRe = (re, fn) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        if (overlaps(numUsed, m.index, m.index + m[0].length)) continue;
        if (overlaps(claimed, m.index, m.index + m[0].length) && claimed.slice(m.index, m.index + m[0].length).includes("quote")) continue;
        const ok = fn(m);
        if (ok !== false) {
          claim(numUsed, m.index, m.index + m[0].length);
          claim(claimed, m.index, m.index + m[0].length, "rule");
        }
      }
    };
    // 카드 짝 수
    takeRe(new RegExp(NUM_RE + "\\\\s*(쌍|짝)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 2 && v <= 8)) return false;
      found.pairs = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`카드 \${v}쌍\`);
    });
    takeRe(new RegExp("카드\\\\s*(?:를|가|는)?\\\\s*" + NUM_RE + "\\\\s*장", "g"), (m) => {
      const v = Math.round(parseNum(m[1]) / 2); if (!(v >= 2 && v <= 8)) return false;
      found.pairs = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`카드 \${v * 2}장(\${v}쌍)\`);
    });
    takeRe(new RegExp(NUM_RE + "\\\\s*번\\\\s*(?:까지)?\\\\s*(?:틀리|틀려|실수)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`기회 \${v}번\`);
    });
    // 미로 크기
    takeRe(/(아주\\s*|엄청\\s*)?(큰|커다란|넓은|복잡한|어려운|거대한)\\s*미로/g, (m) => {
      found.mazeSize = { value: "L", word: m[0] }; mark(m.index, m.index + m[0].length - 2, "style", "큰 미로");
    });
    takeRe(/(작은|쉬운|간단한|좁은|조그만)\\s*미로/g, (m) => {
      found.mazeSize = { value: "S", word: m[0] }; mark(m.index, m.index + m[0].length - 2, "style", "작은 미로");
    });
    // 목숨
    takeRe(new RegExp("(목숨|생명|하트|라이프|기회|체력|실수)\\\\s*(?:은|는|이|가|을|를|도)?\\\\s*" + NUM_RE + "\\\\s*(개|번|칸|번의)?", "g"), (m) => {
      const v = parseNum(m[2]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`목숨 \${v}개\`);
    });
    takeRe(new RegExp(NUM_RE + "\\\\s*(?:개의|개|번의)\\\\s*(목숨|생명|기회|하트)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`목숨 \${v}개\`);
    });
    takeRe(/(한\\s?번만|한\\s?번이라도|한\\s?번\\s?만이라도)\\s*(부딪|맞|닿)/g, (m) => {
      found.lives = { value: 1, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", "한 번 닿으면 끝(목숨 1개)");
    });
    takeRe(new RegExp(NUM_RE + "\\\\s*번\\\\s*(?:을|이)?\\\\s*(?:부딪|맞으|맞으면|닿으|닿으면|맞|닿)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`목숨 \${v}개\`);
    });
    takeRe(/(목숨|생명)\\s*(은|는)?\\s*(없이|없게|무한)/g, (m) => {
      found.lives = { value: 0, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", "목숨 없음");
    });
    // 시간
    takeRe(new RegExp(NUM_RE + "\\\\s*(분)\\\\s*(?:" + NUM_RE + "\\\\s*초)?(?!\\\\s*(?:마다|에\\\\s?한))", "g"), (m) => {
      const v = parseNum(m[1]) * 60 + (m[3] ? parseNum(m[3]) : 0);
      if (!(v >= 5 && v <= 600)) return false;
      found.timeLimit = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`제한 시간 \${v}초\`);
    });
    takeRe(new RegExp(NUM_RE + "\\\\s*초(?!\\\\s*(?:마다|에\\\\s?한|에\\\\s?하나))", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 5 && v <= 600)) return false;
      found.timeLimit = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`제한 시간 \${v}초\`);
    });
    takeRe(/(시간\\s?제한|제한\\s?시간)\\s*(은|는|이|가)?\\s*(없이|없게|없는|없어)|무제한/g, (m) => {
      found.timeLimit = { value: 0, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", "시간 제한 없음");
    });
    // 목표 점수
    takeRe(/목표\\s*(?:점수)?\\s*(?:는|은|를|을)?\\s*(\\d+)\\s*(점|개)?/g, (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 500)) return false;
      found.goal = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`목표 \${v}점\`);
    });
    // 목표 점수 (2)
    takeRe(new RegExp(NUM_RE + "\\\\s*(점|개|번)\\\\s*(?:을|를|이|가|만|을\\\\s?다|를\\\\s?다|모두|이상|넘게)?\\\\s*(?:이상)?\\\\s*(모으|모아|모이|되|넘|채우|받|먹|맞히|맞추|맞춰|터트|터뜨|누르|눌러|잡|얻|쏘|뛰어넘|피하|피해|달성|찾|줍|주우|주워)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 500)) return false;
      found.goal = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`목표 \${v}점\`);
    });
    takeRe(new RegExp(NUM_RE + "\\\\s*(마리|명)\\\\s*(?:을|를|이|가|만|모두|이상)?\\\\s*(모으|모아|잡|맞히|맞추|터트|터뜨|찾|구하|구출)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 500)) return false;
      found.goal = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", \`목표 \${v}점\`);
    });
    // 술래(적) 수
    takeRe(new RegExp(NUM_RE + "\\\\s*(마리|명)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 8)) return false;
      found.enemyCount = { value: v, word: m[0], at: m.index }; mark(m.index, m.index + m[0].length, "rule", \`\${v}마리\`);
    });

    // (2) 낱말 찾기(가장 긴 낱말부터 자리를 차지함)
    TERMS.forEach((t) => {
      findAll(text, t.w).forEach((s) => {
        const e = s + t.w.length;
        if (overlaps(claimed, s, e)) return;
        if (t.w.length === 1 || t.kind === "homo") {
          const prev = text[s - 1], next = text[e];
          const prevOk = s === 0 || isSpaceOrPunct(prev) || ADJ_TAIL.includes(prev);
          const nextOk = e >= n || isSpaceOrPunct(next) || PARTICLE_START.includes(next);
          if (!prevOk || !nextOk) return;
          // '두 배', '세 개'처럼 앞에 숫자가 오면 낱말이 아님
          const before = text.slice(Math.max(0, s - 4), s);
          if (/(\\d|한|두|세|네|다섯|열)\\s$/.test(before) && t.kind !== "color") return;
        }
        claim(claimed, s, e, t.kind);
        tokens.push({ s, e, w: t.w, kind: t.kind, ref: t.ref });
      });
    });
    tokens.sort((a, b) => a.s - b.s);

    // (3) 동음이의어 풀기
    const after = (tk, len) => text.slice(tk.e, Math.min(n, tk.e + (len || 10)));
    const beforeT = (tk, len) => text.slice(Math.max(0, tk.s - (len || 8)), tk.s);
    tokens.forEach((tk) => {
      if (tk.kind !== "homo") return;
      const a = after(tk, 10), b = beforeT(tk, 8);
      if (tk.w === "배") {
        if (/^\\s*(를|을)?\\s*타/.test(a) || /^\\s*(가|는)\\s*(떠|바다|항해|물)/.test(a) || /(바다|항구|돛|큰)\\s*$/.test(b)) {
          tk.kind = "ent"; tk.ref = "boat"; tk.homo = "boat";
        } else {
          tk.kind = "ent"; tk.ref = "pear"; tk.homo = "pear";
          warnings.push({ type: "homonym", word: "배", text: "‘배’를 먹는 과일 🍐로 알아들었어요. 타는 배 ⛵를 말한 거라면 ‘배를 타고’ 또는 ‘보트’처럼 써 보세요." });
        }
      } else if (tk.w === "눈") {
        if (/^\\s*(이|가)?\\s*(펑펑\\s*)?(내리|오는|와|오고|쌓|내려|온)/.test(a) || /^\\s*(내리는|오는)/.test(a)) {
          tk.kind = "bg"; tk.ref = "snow"; tk.homo = "snow";
        } else {
          tk.kind = "ent"; tk.ref = "snowflake"; tk.homo = "snowflake";
          warnings.push({ type: "homonym", word: "눈", text: "‘눈’을 하늘에서 내리는 눈 ❄️으로 알아들었어요. 얼굴의 눈 👀이라면 AI가 헷갈릴 수 있으니 다른 말로 바꿔 보세요." });
        }
      } else if (tk.w === "밤") {
        if (/^\\s*(을|를)/.test(a) || /^\\s*(이|가)\\s*(떨어|나무|열)/.test(a) || /^\\s*(줍|주워|모으)/.test(a)) {
          tk.kind = "ent"; tk.ref = "chestnut"; tk.homo = "chestnut";
          warnings.push({ type: "homonym", word: "밤", text: "‘밤’을 먹는 열매 🌰로 알아들었어요. 깜깜한 밤 🌙을 말한 거라면 ‘밤하늘 배경’처럼 써 보세요." });
        } else {
          tk.kind = "bg"; tk.ref = "night"; tk.homo = "night";
          if (!/^\\s*(에|의|하늘|배경|이\\s*되|이\\s*된|이야|처럼)/.test(a) && !/(깜깜한|어두운|캄캄한)\\s*$/.test(b)) {
            warnings.push({ type: "homonym", word: "밤", text: "‘밤’을 깜깜한 밤 🌙(배경)으로 알아들었어요. 먹는 밤 🌰이라면 ‘알밤’이라고 써 보세요." });
          }
        }
      } else if (tk.w === "말") {
        if (/^\\s*(을|를)\\s*타/.test(a) || /^\\s*(이|가)\\s*(달리|뛰|히힝|점프)/.test(a)) {
          tk.kind = "ent"; tk.ref = "horse"; tk.homo = "horse";
        } else {
          tk.kind = "skip";
        }
      }
    });

    // (4) 색깔 → 바로 뒤 낱말에 붙이기
    tokens.forEach((tk, i) => {
      if (tk.kind !== "color") return;
      mark(tk.s, tk.e, "style", COLOR[tk.ref].name);
      const nx = tokens[i + 1];
      const gap = nx ? text.slice(tk.e, nx.s) : "";
      if (nx && gap.length <= 4 && /^(\\s|색|의|색의|빛|빛의)*$/.test(gap)) {
        if (nx.kind === "ent") nx.color = tk.ref;
        else if (nx.kind === "bg" || nx.kind === "bgword") { found.bgColor = { value: tk.ref, word: text.slice(tk.s, nx.e) }; }
        else if (nx.kind === "heroword") nx.color = tk.ref;
        return;
      }
      // '배경은 파란색' 처럼 색이 뒤에 오는 경우
      const pv = tokens[i - 1];
      if (pv && (pv.kind === "bgword") && tk.s - pv.e <= 8) {
        found.bgColor = { value: tk.ref, word: text.slice(pv.s, tk.e) };
        return;
      }
      if (pv && pv.kind === "ent" && tk.s - pv.e <= 4 && /^(은|는|이|가)?\\s*$/.test(text.slice(pv.e, tk.s))) {
        if (!pv.color) pv.color = tk.ref;
      }
    });

    // (5) 배경
    tokens.forEach((tk) => {
      if (tk.kind === "bg") {
        found.bg = { value: tk.ref, word: tk.w };
        mark(tk.s, tk.e, "style", "배경: " + BG[tk.ref].name);
      }
      if (tk.kind === "bgword") mark(tk.s, tk.e, "style", "배경");
      if (tk.kind === "heroword") mark(tk.s, tk.e, "hero", "주인공");
    });

    // (6) 캐릭터·물건마다 역할 정하기 (명사 뒤에 오는 말을 봄)
    const ents = tokens.filter((t) => t.kind === "ent");
    const isClauseEnd = (ch) => /[.!?\\n]/.test(ch);
    ents.forEach((tk, i) => {
      const nx = ents[i + 1];
      let end = nx ? nx.s : n;
      // 문장 끝까지만 봄
      for (let j = tk.e; j < end; j++) if (isClauseEnd(text[j])) { end = j; break; }
      let win = text.slice(tk.e, Math.min(end, tk.e + 24));
      // 사이에 색깔 낱말이 끼면 그 앞까지만
      tk.win = win;
      tk.connector = /^\\s*(와|과|랑|이랑|하고|,|및|또는|이나|나|그리고|도|)\\s*,?\\s*$/.test(win) && !!nx && !isClauseEnd(text[tk.e] || "");
      const pre = text.slice(Math.max(0, tk.s - 6), tk.s);
      tk.particle = (win.match(/^(이|가|은|는|을|를|도|와|과|랑)/) || [""])[0];
      // '짝 맞추기'의 '맞추'를 '쏘아 맞추기'로 착각하지 않도록 지움
      const winC = win.replace(/짝\\s?맞추기|짝\\s?맞추는|짝\\s?찾기|짝\\s?맞춰/g, (m) => " ".repeat(m.length));
      const cues = [
        ["remove", firstCue(winC, L.REMOVE_CUES)],
        ["target", firstCue(winC, L.TARGET_CUES)],
        ["bad", firstCue(winC, L.BAD_CUES)],
        ["good", firstCue(winC, L.GOOD_CUES)],
        ["ride", /^\\s*(을|를)\\s*타/.test(win) ? { i: 0, word: "타" } : null],
      ].filter((c) => c[1]);
      cues.sort((a, b) => a[1].i - b[1].i);
      tk.cue = cues.length ? cues[0][0] : null;
      tk.cueWord = cues.length ? cues[0][1].word : null;
      // "로봇이 출구를 찾아"처럼 '○○이/가 □□을/를 ~' 이면 ○○은 하는 쪽(주어)임
      if (/^(이|가)$/.test(tk.particle) && ["good", "target"].includes(tk.cue) && /(을|를)(\\s|$)/.test(winC.slice(0, cues[0][1].i))) { tk.cue = null; tk.cueWord = null; }
      if (tk.cue !== "remove" && /(안\\s?돼|안\\s?되|면\\s?안|지\\s?마|말아야|금지)/.test(win)) { tk.cue = "bad"; tk.cueWord = "안 돼"; }
      if (L.BAD_PREFIX.some((p) => pre.includes(p))) { tk.cue = "bad"; tk.cueWord = L.BAD_PREFIX.find((p) => pre.includes(p)); }
      // "주인공은 고양이" / "고양이가 주인공"
      const heroBefore = /주인공\\s*(은|는|이|을|를)?\\s*(\\S{0,4}\\s)?$/.test(text.slice(Math.max(0, tk.s - 10), tk.s));
      const heroAfter = /^\\s*(가|이|는|은)?\\s*주인공/.test(win) || /^\\s*(가|이)\\s*(되어|돼서|되는|돼)/.test(win);
      tk.heroWord = heroBefore || heroAfter;
      tk.subject = /^(이|가|은|는)/.test(tk.particle);
    });
    // 나열(사과, 바나나를 받는)은 뒤 낱말의 역할을 이어받음
    for (let i = ents.length - 2; i >= 0; i--) {
      const tk = ents[i], nx = ents[i + 1];
      if (!tk.cue && tk.connector && nx.cue && nx.cue !== "ride") { tk.cue = nx.cue; tk.cueWord = nx.cueWord; }
    }

    // 역할 결정
    let player = null;
    const goods = [], bads = [], removed = [];
    const push = (arr, tk) => {
      const e = { key: tk.ref, color: tk.color || null, word: tk.w };
      if (!arr.some((x) => x.key === e.key && x.color === e.color)) arr.push(e);
    };
    // 주인공 먼저
    let playerHow = null;
    const pickPlayer = (tk, how) => { player = { key: tk.ref, color: tk.color || null, word: tk.w }; tk.role = "player"; playerHow = playerHow || how; };
    ents.forEach((tk) => { if (!player && tk.heroWord && tk.cue !== "remove") pickPlayer(tk, "hero"); });
    ents.forEach((tk) => { if (!player && tk.cue === "ride") pickPlayer(tk, "ride"); });
    ents.forEach((tk) => {
      if (player || tk.role) return;
      const t = ENT[tk.ref].type;
      if ((t === "char" || t === "shape") && tk.subject && !["bad", "target", "remove", "good"].includes(tk.cue)) {
        if (t === "char" && L.VILLAINS.includes(tk.ref) && /쫓|따라/.test(tk.win)) return;
        if (ents.some((o) => o !== tk && o.ref === tk.ref && ["good", "bad", "target"].includes(o.cue))) return;
        pickPlayer(tk, "subject");
      }
    });
    ents.forEach((tk) => {
      if (player || tk.role) return;
      if (ENT[tk.ref].type === "char" && !tk.cue && !L.VILLAINS.includes(tk.ref) && !ents.some((o) => o.ref === tk.ref && o.cue)) pickPlayer(tk, "fallback");
    });
    // 같은 낱말이 여러 번 나오면 처음 분명하게 정해진 역할을 따름
    const roleOf = {};
    ents.forEach((tk) => { if (!roleOf[tk.ref] && tk.cue && tk.cue !== "ride") roleOf[tk.ref] = tk.cue === "target" ? "bad" : tk.cue; });
    ents.forEach((tk) => { if (!tk.cue && !tk.role && roleOf[tk.ref]) tk.cue = roleOf[tk.ref]; });
    // 나머지 (주인공과 같은 낱말이 또 나오면 주인공으로 봄)
    ents.forEach((tk) => {
      if (player && !tk.role && tk.ref === player.key && tk.cue !== "remove" && tk.cue !== "bad" && tk.cue !== "target") tk.role = "player";
      if (tk.role === "player") return;
      const t = ENT[tk.ref].type;
      let role;
      if (tk.cue === "remove") role = "remove";
      else if (tk.cue === "bad" || tk.cue === "target") role = "bad";
      else if (tk.cue === "good") role = "good";
      else if (t === "hazard") role = "bad";
      else if (t === "char") role = L.VILLAINS.includes(tk.ref) ? "bad" : "good";
      else role = "good";
      tk.role = role;
      if (role === "remove") removed.push({ key: tk.ref, color: tk.color || null, word: tk.w });
      else push(role === "bad" ? bads : goods, tk);
    });
    ents.forEach((tk) => {
      const e = ENT[tk.ref];
      const tip = tk.role === "player" ? \`주인공 \${pic(e)}\` : tk.role === "bad" ? \`나쁜 것 \${pic(e)}\` : tk.role === "remove" ? \`빼기 \${pic(e)}\` : \`좋은 것 \${pic(e)}\`;
      mark(tk.s, tk.e, tk.role === "player" ? "hero" : tk.role === "bad" ? "bad" : tk.role === "remove" ? "remove" : "thing", tip);
    });
    // 묶음 낱말(과일·동물…) 역할
    tokens.filter((t) => t.kind === "cat").forEach((tk) => {
      const nxt = tokens.find((t) => t.s >= tk.e && (t.kind === "ent" || t.kind === "cat"));
      let end = nxt ? nxt.s : n;
      for (let j = tk.e; j < end; j++) if (isClauseEnd(text[j])) { end = j; break; }
      const win = text.slice(tk.e, Math.min(end, tk.e + 24)).replace(/짝\\s?맞추기|짝\\s?찾기|짝맞추기/g, (m) => " ".repeat(m.length));
      const c = CAT[tk.ref];
      const cs = [["remove", firstCue(win, L.REMOVE_CUES)], ["bad", firstCue(win, L.TARGET_CUES)], ["bad", firstCue(win, L.BAD_CUES)], ["good", firstCue(win, L.GOOD_CUES)]].filter((x) => x[1]).sort((a, b) => a[1].i - b[1].i);
      let role = cs.length ? cs[0][0] : null;
      const subj = /^\\s*(이|가|들이)/.test(win);
      if (subj && role === "good" && /(을|를)(\\s|$)/.test(win.slice(0, cs[0][1].i))) role = null;
      if (!role) role = c.type === "char" && subj && !player ? "player" : "good";
      if (role === "remove") return;
      const key = role === "player" ? "catPlayer" : role === "bad" ? "catBads" : "catGoods";
      found[key] = found[key] || [];
      if (!found[key].includes(tk.ref)) found[key].push(tk.ref);
      mark(tk.s, tk.e, role === "player" ? "hero" : role === "bad" ? "bad" : "thing", \`\${c.name} 중 하나(무엇인지는 AI가 고름)\`);
    });
    if (player) { player.how = playerHow; found.player = player; }
    if (goods.length) found.goods = goods;
    if (bads.length) found.bads = bads;
    if (removed.length) found.removed = removed;
    if (/(나쁜\\s?것|피할\\s?것|장애물|방해물)\\s*(은|는|이|가)?\\s*(없이|없게|빼|없어)/.test(text)) found.noBads = true;

    // (7) 장르 점수 매기기
    const gScore = {}, gWords = {};
    Object.keys(L.GENRES).forEach((g) => { gScore[g] = 0; gWords[g] = []; });
    const cueList = [];
    Object.keys(L.GENRE_CUES).forEach((g) => L.GENRE_CUES[g].forEach(([w, sc]) => cueList.push({ g, w, sc })));
    cueList.sort((a, b) => b.w.length - a.w.length);
    const gClaim = new Array(n).fill(false);
    cueList.forEach((c) => {
      findAll(text, c.w).forEach((s) => {
        const e = s + c.w.length;
        if (overlaps(gClaim, s, e)) return;
        const cl = claimed.slice(s, e);
        if (cl.includes("quote") || cl.includes("ent") || cl.includes("bg")) return;
        claim(gClaim, s, e);
        gScore[c.g] += c.sc; gWords[c.g].push(c.w);
        mark(s, e, "genre", L.GENRES[c.g].name);
      });
    });
    const fall = L.FALL_CUES.filter((w) => findAll(text, w).some((s) => !overlaps(claimed, s, s + w.length)));
    fall.forEach((w) => findAll(text, w).forEach((s) => { if (!overlaps(claimed, s, s + w.length)) mark(s, s + w.length, "genre", "떨어지는 방향"); }));
    const strongCollect = /돌아다니|돌아다녀|쫓아|술래|수집 게임|모으기 게임|따라오|따라와/.test(text) || (!!found.enemyCount && bads.some((b) => ENT[b.key].type === "char"));
    if (fall.length && gScore.collect > 0 && !strongCollect) { gScore.catch += gScore.collect; gScore.collect = 0; }
    if (fall.length && !gScore.catch && !gScore.dodge && !gScore.shooter && !gScore.whack && !gScore.runner) {
      if (goods.length || !bads.length) gScore.catch += 2; else gScore.dodge += 2;
    }
    if (gScore.catch > 0 && gScore.dodge > 0) gScore.catch += 1;
    if (gScore.collect > 0 && gScore.dodge > 0 && strongCollect) gScore.collect += 2;
    if (gScore.runner > 0 && gScore.dodge > 0) gScore.runner += 1;
    if (gScore.whack > 0 && gScore.collect > 0 && !strongCollect) gScore.whack += 1;
    if (gScore.maze > 0) { gScore.maze += gScore.collect; gScore.collect = 0; }
    if (gScore.memory > 0 && gScore.whack > 0) gScore.memory += 1;
    if (gScore.fly > 0 && gScore.dodge > 0) gScore.fly += 1;
    const order = ["memory", "maze", "whack", "shooter", "fly", "runner", "catch", "dodge", "collect"];
    let best = null;
    order.forEach((g) => { if (gScore[g] >= 2 && (!best || gScore[g] > gScore[best])) best = g; });
    if (best) found.genre = { value: best, word: gWords[best].join(", ") || fall.join(", "), explicit: /게임|잡기/.test(gWords[best].join(" ")) };

    // (8) 속도·양·변화
    const take2 = (re, fn) => { re.lastIndex = 0; let m; while ((m = re.exec(text))) { if (overlaps(claimed, m.index, m.index + m[0].length) && claimed.slice(m.index, m.index + m[0].length).includes("quote")) continue; fn(m); } };
    take2(/(점점|갈수록|시간이\\s?지날수록|점점\\s?더|단계마다)\\s*(더\\s*)?(빨라|빠르|어려워|어렵|빠른)/g, (m) => { found.accel = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "점점 빨라짐"); claim(claimed, m.index, m.index + m[0].length, "rule"); });
    take2(/(점점|갈수록|시간이\\s?지날수록)\\s*(더\\s*)?(많아|늘어|많이)/g, (m) => { found.more = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "점점 많아짐"); claim(claimed, m.index, m.index + m[0].length, "rule"); });
    let speedSet = false;
    take2(/속도\\s*(?:는|를|은)?\\s*(\\d)/g, (m) => { found.speed = { value: clamp(+m[1], 1, 5), word: m[0] }; speedSet = true; mark(m.index, m.index + m[0].length, "style", "속도 " + m[1]); });
    const speedRules = [
      [/더\\s*(빠르|빠른|빨리|빨라)/g, { rel: +1 }, "조금 더 빠르게"],
      [/더\\s*(느리|느린|느릿|천천히)/g, { rel: -1 }, "조금 더 느리게"],
      [/(아주|엄청|매우|정말|완전|진짜|무척|너무|초|겁나|번개처럼)\\s*(빠르|빠른|빨리|빨라)/g, { value: 5 }, "아주 빠르게(5)"],
      [/(아주|엄청|매우|정말|완전|진짜|무척|너무)\\s*(느리|느린|느릿|천천히)/g, { value: 1 }, "아주 느리게(1)"],
      [/(빠르게|빠른|빨리|빠르)/g, { value: 4 }, "빠르게(4)"],
      [/(느리게|느린|느릿|천천히|느리)/g, { value: 2 }, "느리게(2)"],
      [/(보통\\s?속도|중간\\s?속도|속도는\\s?보통)/g, { value: 3 }, "보통 속도(3)"],
      [/빨라지/g, { rel: +1, soft: true }, "빨라지게"],
    ];
    const spClaim = new Array(n).fill(false);
    speedRules.forEach(([re, v, tip]) => {
      take2(re, (m) => {
        if (speedSet && !v.rel) return;
        if (overlaps(spClaim, m.index, m.index + m[0].length)) return;
        const cl = claimed.slice(m.index, m.index + m[0].length);
        if (cl.includes("rule")) return;
        claim(spClaim, m.index, m.index + m[0].length);
        if (found.speed && !found.speed.soft) return;
        found.speed = Object.assign({ word: m[0] }, v);
        mark(m.index, m.index + m[0].length, "style", tip);
      });
    });
    take2(/(엄청|아주|정말|매우)\\s*많이|우르르|잔뜩|가득|비처럼|폭포처럼/g, (m) => { if (!found.density) { found.density = { value: 5, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "아주 많이"); } });
    take2(/더\\s*많이|더\\s*자주/g, (m) => { found.density = { rel: +1, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "더 많이"); });
    take2(/더\\s*적게|덜\\s*나오|덜\\s*떨어/g, (m) => { found.density = { rel: -1, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "더 적게"); });
    take2(/조금씩|가끔|드문드문|적게|띄엄띄엄/g, (m) => { if (!found.density) { found.density = { value: 2, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "조금씩"); } });
    take2(/많이\\s*(떨어|나오|나타|내려|생기)/g, (m) => { if (!found.density) { found.density = { value: 4, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "많이"); } });

    // (9) 크기
    const sizeWords = [
      [/더\\s*크게|더\\s*큰/g, "up"], [/더\\s*작게|더\\s*작은/g, "down"],
      [/(아주|엄청|매우)\\s*(큰|크게)|거대한|커다란|대왕|큰|크게/g, "L"],
      [/(아주|엄청|매우)\\s*(작은|작게)|조그만|조그마한|작은|작게|미니/g, "S"],
    ];
    const szClaim = new Array(n).fill(false);
    sizeWords.forEach(([re, v]) => {
      take2(re, (m) => {
        if (overlaps(szClaim, m.index, m.index + m[0].length)) return;
        if (overlaps(claimed, m.index, m.index + m[0].length)) return;
        claim(szClaim, m.index, m.index + m[0].length);
        // 누구의 크기인가? 뒤 6자 안의 낱말 → 없으면 앞 10자 안의 낱말 → 없으면 주인공
        const nxt = ents.find((t) => t.s >= m.index + m[0].length && t.s - (m.index + m[0].length) <= 6);
        const prv = [...ents].reverse().find((t) => t.e <= m.index && m.index - t.e <= 10);
        const who = nxt || prv;
        const target = who && who.role !== "player" && who.role ? "item" : "player";
        const key = target === "player" ? "playerSize" : "itemSize";
        found[key] = v === "up" || v === "down" ? { rel: v === "up" ? 1 : -1, word: m[0] } : { value: v, word: m[0] };
        mark(m.index, m.index + m[0].length, "style", (target === "player" ? "주인공 크기 " : "물건 크기 ") + (v === "L" ? "크게" : v === "S" ? "작게" : v === "up" ? "+1" : "-1"));
      });
    });

    // (10) 조작 방법
    const keysRe = /방향키|화살표|키보드|wasd|WASD|스페이스바|스페이스/g, ptrRe = /마우스|터치로|터치해서|손가락|드래그|끌어서|끌면|손으로|화면을\\s?눌러|화면을\\s?끌/g;
    let usesKeys = false, usesPtr = false;
    take2(keysRe, (m) => { usesKeys = true; mark(m.index, m.index + m[0].length, "control", "키보드로 조작"); });
    take2(ptrRe, (m) => { usesPtr = true; mark(m.index, m.index + m[0].length, "control", "터치·마우스로 조작"); });
    if (usesKeys || usesPtr) found.control = { value: usesKeys && usesPtr ? "both" : usesKeys ? "keys" : "pointer", word: "" };

    // (11) 소리·효과
    take2(/(소리|효과음|음악|사운드)\\s*(는|은|를|을)?\\s*(없이|없게|끄|빼|말고|안\\s?나)|조용히|조용한/g, (m) => { found.sound = { value: false, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "소리 끄기"); claim(claimed, m.index, m.index + m[0].length, "rule"); });
    take2(/효과음|소리|음악|사운드|뿅뿅|띠링/g, (m) => { if (overlaps(claimed, m.index, m.index + m[0].length)) return; if (!found.sound) { found.sound = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "효과음 켜기"); } });
    take2(/(효과|반짝)\\s*(는|은)?\\s*(없이|빼|끄)/g, (m) => { found.effect = { value: false, word: m[0] }; claim(claimed, m.index, m.index + m[0].length, "rule"); });
    take2(/반짝|폭죽|불꽃놀이|파티클|빛나|이펙트|효과(?!음)/g, (m) => { if (overlaps(claimed, m.index, m.index + m[0].length)) return; if (!found.effect) { found.effect = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "반짝 효과"); } });
    take2(/흔들|진동|덜컹/g, (m) => { found.shake = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "화면 흔들림"); });

    // (12) 제목·문구
    quotes.forEach((q) => {
      const b = text.slice(Math.max(0, q.s - 16), q.s);
      const a = text.slice(q.e, q.e + 14);
      let kind = null;
      if (/(제목|이름)\\s*(은|는|을|를|이|가)?\\s*$/.test(b) || /^\\s*(이라는|라는)\\s*(제목|이름)/.test(a)) kind = "title";
      else if (/(이기면|이겼을\\s?때|성공하면|클리어하면|승리하면|다\\s?모으면|끝까지\\s?버티면|통과하면)/.test(b)) kind = "winText";
      else if (/(지면|졌을\\s?때|실패하면|게임\\s?오버|죽으면|끝나면|부딪히면|목숨이\\s?다)/.test(b)) kind = "loseText";
      else if (!found.title && /^\\s*(이라는|라는|이란|란)\\s*(게임|제목)/.test(a)) kind = "title";
      if (kind && !found[kind]) { found[kind] = { value: q.inner.slice(0, 20), word: q.inner }; mark(q.s, q.e, "style", kind === "title" ? "제목" : kind === "winText" ? "이겼을 때 문구" : "졌을 때 문구"); }
    });
    if (!found.title) {
      const tm = text.match(/(?:제목|게임\\s?이름)\\s*(?:은|는|을|를)\\s*([^\\s,.!'"“”‘’]{1,14}(?:\\s[^\\s,.!'"“”‘’]{1,10})?)\\s*(?:으로|로|이라고|라고|이야|야|입니다|예요|이에요)/);
      if (tm) { found.title = { value: tm[1], word: tm[1] }; mark(tm.index, tm.index + tm[0].length, "style", "제목"); }
    }

    // (13) 모호한 말
    L.VAGUE.forEach(([w, tip]) => {
      findAll(text, w).forEach((s) => {
        if (overlaps(claimed, s, s + w.length) && claimed.slice(s, s + w.length).includes("quote")) return;
        if (w === "많이" && (found.density || found.more)) return;
        mark(s, s + w.length, "vague", "모호한 말");
        if (!warnings.some((x) => x.type === "vague" && x.word === w)) warnings.push({ type: "vague", word: w, text: tip });
      });
    });

    // (14) AI가 모르는 말 찾기 (조사 '을/를/이/가'가 붙은 낱말 중 사전에 없는 것)
    const ure = /([가-힣]{2,6})(을|를|이|가)(?=[\\s,.!?]|$)/g;
    let um;
    const markedAt = (s, e) => marks.some((m) => m.s < e && m.e > s);
    while ((um = ure.exec(text))) {
      const stem = um[1], s = um.index, e = s + stem.length;
      if (overlaps(claimed, s, e) || markedAt(s, e)) continue;
      if (L.COMMON_WORDS.includes(stem)) continue;
      if (/(기|음|것|거|함|게|지|히|리|이|니|면|서|고|며|도|만|에|던|까|데|요|죠|네|군|때|등|들)$/.test(stem)) continue;
      if (/^(그|이|저|어떤|무슨|모든|다른)/.test(stem) && stem.length <= 3) continue;
      if (!warnings.some((x) => x.type === "unknown" && x.word === stem)) {
        warnings.push({ type: "unknown", word: stem, text: \`‘\${stem}’은(는) 아직 AI 사전에 없는 말이에요. AI는 배운 말만 알아들어요. 📘 명령어 비법의 ‘AI 사전’에서 비슷한 말을 찾아 바꿔 보세요.\` });
        mark(s, e, "unknown", "AI가 모르는 말");
      }
    }

    marks.sort((a, b) => a.s - b.s || b.e - a.e);
    return { text, found, marks, warnings, tokens };
  }

  // ── 2단계: 설계도(spec) 만들기 ─────────────────────────
  const PLAYER_POOL = ["cat", "dog", "squirrel", "rabbit", "penguin", "robot", "rocket", "dino", "frog", "bear", "unicorn", "kid", "chick", "panda"];
  const GOOD_POOL = ["apple", "star", "fish", "acorn", "coin", "gem", "candy", "strawberry", "heart", "carrot", "cookie", "flower", "donut", "banana"];
  const BAD_POOL = ["bomb", "meteor", "rock", "poop", "fire", "lightning", "bee", "cactus", "virus", "skull"];
  const ENEMY_POOL = ["ghost", "fox", "zombie", "monster", "bee", "alien", "spider"];
  const BG_POOL = ["sky", "space", "beach", "underwater", "forest", "night", "desert", "snow", "city", "school", "field", "candyland", "rainbow", "cave"];
  const GOOD_AFFINITY = { cat: "fish", dog: "bone", squirrel: "acorn", rabbit: "carrot", penguin: "fish", monkey: "banana", bear: "honey", mouse: "cheese", rocket: "star", dino: "meat", pig: "apple", panda: "leaf", chick: "corn", hamster: "peanut", frog: "drop", whale: "fish", unicorn: "star", robot: "coin", kid: "candy", lion: "meat", tiger: "meat", owl: "star" };
  const BG_AFFINITY = { penguin: "snow", rocket: "space", alien: "space", fish: "underwater", shark: "underwater", octopus: "underwater", whale: "underwater", dolphin: "underwater", dino: "desert", cactus: "desert", squirrel: "forest", acorn: "forest", ghost: "night", owl: "night", snowman: "snow", star: "night", meteor: "space", robot: "city", car: "city", bus: "city", kid: "school", pencil: "school", book: "school", boat: "beach", ship: "beach", candy: "candyland", unicorn: "rainbow", bat: "cave", monkey: "forest", frog: "field", rabbit: "field", carrot: "field", plane: "sky", heli: "sky", balloon: "sky", bee: "field", flower: "field" };
  const RUNNER_BADS = ["cactus", "rock", "block", "fire", "poop"];

  const DEFAULTS = { pairs: 6, mazeSize: "M", bgColor: null, density: 3, accel: false, more: false, control: "both", playerSize: "M", itemSize: "M", sound: false, effect: false, shake: false, winText: "🎉 성공!", loseText: "💥 게임 끝!", enemyCount: 2 };

  function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }
  function entObj(key, color) { const e = ENT[key]; return { key, name: e.name, pic: e.pic, type: e.type, color: color || null }; }
  function pic(e) { if (!e) return ""; return e.pic && e.pic.startsWith("shape:") ? shapeIcon(e.pic.slice(6)) : e.pic; }
  function shapeIcon(s) { return { circle: "⚪", square: "⬜", triangle: "🔺", star: "✴️", coin: "🟡", rock: "🪨", block: "🟫" }[s] || "⬜"; }
  function entLabel(e) {
    if (!e) return "";
    const c = e.color && COLOR[e.color] ? COLOR[e.color].name.replace("색", "") + " " : "";
    return \`\${pic(e)} \${c}\${ENT[e.key] ? ENT[e.key].name : e.name}\`;
  }
  const cloneSpec = (s) => JSON.parse(JSON.stringify(s));

  /**
   * analysis: analyze() 결과
   * base: 고치기 모드일 때 바로 전 설계도 (없으면 새로 만들기)
   * rng: 추측에 쓰는 난수(기본 Math.random) — 추측은 매번 달라질 수 있음
   * 반환: { spec, changed:[필드], guessed:[{field, label, why}], notes:[문장] }
   */
  function buildSpec(analysis, base, rng) {
    rng = rng || Math.random;
    const f = analysis.found;
    const edit = !!base;
    const spec = edit ? cloneSpec(base) : { src: {} };
    const src = spec.src;
    const changed = [], notes = [];
    let guessed = [];
    const set = (k, v) => { spec[k] = v; src[k] = "prompt"; changed.push(k); };

    // 장르
    if (f.genre && (!edit || f.genre.explicit || !spec.genre)) set("genre", f.genre.value);
    else if (f.genre && edit && f.genre.value !== spec.genre) notes.push(\`게임 종류를 바꾸려면 ‘\${L.GENRES[f.genre.value].name}으로 바꿔 줘’처럼 분명히 말해 주세요.\`);

    // 주인공 (두더지 게임에서 '누르는 대상'을 주인공으로 착각한 경우 바로잡음)
    let fPlayer = f.player, fGoods = f.goods ? f.goods.slice() : null;
    const G0 = (f.genre && f.genre.value) || spec.genre;
    if ((G0 === "whack" || G0 === "memory") && fPlayer && fPlayer.how !== "hero" && !["hammer", "hand"].includes(fPlayer.key)) {
      fGoods = (fGoods || []).concat(fGoods && fGoods.some((g) => g.key === fPlayer.key) ? [] : [fPlayer]);
      fPlayer = null;
    }
    if (fPlayer) set("player", entObj(fPlayer.key, fPlayer.color));

    // 물건
    if (edit) {
      spec.goods = spec.goods || []; spec.bads = spec.bads || [];
      if (f.removed) {
        f.removed.forEach((r) => {
          const before = spec.goods.length + spec.bads.length;
          spec.goods = spec.goods.filter((x) => x.key !== r.key);
          spec.bads = spec.bads.filter((x) => x.key !== r.key);
          if (spec.goods.length + spec.bads.length < before) { changed.push("goods"); src.goods = src.goods || "prompt"; src.bads = src.bads || "prompt"; }
        });
      }
      if (fGoods) { fGoods.forEach((g) => { spec.bads = spec.bads.filter((x) => x.key !== g.key); if (!spec.goods.some((x) => x.key === g.key && x.color === g.color)) spec.goods.push(entObj(g.key, g.color)); }); if (src.goods === "guess" && changed.indexOf("goods") < 0) spec.goods = spec.goods.filter((x) => fGoods.some((g) => g.key === x.key)); src.goods = "prompt"; changed.push("goods"); }
      if (f.bads) { f.bads.forEach((g) => { spec.goods = spec.goods.filter((x) => x.key !== g.key); if (!spec.bads.some((x) => x.key === g.key && x.color === g.color)) spec.bads.push(entObj(g.key, g.color)); }); if (src.bads === "guess") spec.bads = spec.bads.filter((x) => f.bads.some((g) => g.key === x.key)); src.bads = "prompt"; changed.push("bads"); }
      if (f.noBads) { spec.bads = []; src.bads = "prompt"; changed.push("bads"); }
    } else {
      const removedKeys = (f.removed || []).map((r) => r.key);
      if (fGoods) set("goods", fGoods.filter((g) => !removedKeys.includes(g.key)).map((g) => entObj(g.key, g.color)));
      if (f.bads) set("bads", f.bads.filter((g) => !removedKeys.includes(g.key)).map((g) => entObj(g.key, g.color)));
      if (f.noBads) set("bads", []);
      spec._removed = removedKeys;
    }

    // 배경
    if (f.bg) set("bg", f.bg.value);
    if (f.bgColor) { set("bgColor", f.bgColor.value); if (!f.bg && !edit) { spec.bg = "plain"; src.bg = "prompt"; } }

    // 수치·켜고 끄기
    const relOrSet = (k, fv, lo, hi, fallback) => {
      if (!fv) return;
      if (fv.rel != null) {
        if (!edit && fv.soft) { set("accel", true); return; }
        const cur = spec[k] != null ? spec[k] : fallback;
        set(k, clamp(cur + fv.rel, lo, hi));
      } else set(k, fv.value);
    };
    relOrSet("speed", f.speed, 1, 5, 3);
    relOrSet("density", f.density, 1, 5, 3);
    ["accel", "more", "sound", "effect", "shake", "control", "title", "winText", "loseText"].forEach((k) => { if (f[k]) set(k, f[k].value); });
    const sizeStep = ["S", "M", "L"];
    ["playerSize", "itemSize"].forEach((k) => {
      if (!f[k]) return;
      if (f[k].rel != null) { const i = sizeStep.indexOf(spec[k] || "M"); set(k, sizeStep[clamp(i + f[k].rel, 0, 2)]); }
      else set(k, f[k].value);
    });
    if (f.enemyCount) set("enemyCount", f.enemyCount.value);
    if (f.pairs) set("pairs", f.pairs.value);
    if (f.mazeSize) set("mazeSize", f.mazeSize.value);

    // 규칙(시간·목숨·목표)
    const ruleFound = ["timeLimit", "lives", "goal"].filter((k) => f[k]);
    ruleFound.forEach((k) => set(k, f[k].value));
    if (edit) {
      if (/시간\\s*(을|를)?\\s*(늘려|더\\s*길게|더\\s*줘|늘리)/.test(analysis.text) && !f.timeLimit) set("timeLimit", (spec.timeLimit || 30) + 15);
      if (/시간\\s*(을|를)?\\s*(줄여|짧게|줄이)/.test(analysis.text) && !f.timeLimit) set("timeLimit", Math.max(10, (spec.timeLimit || 30) - 10));
      if (/(목숨|생명|하트)\\s*(을|를)?\\s*(늘려|하나\\s*더|더\\s*줘|많이)/.test(analysis.text) && !f.lives) set("lives", (spec.lives || 3) + 1);
    }

    // ── 명령어에 없는 부분 채우기 ──
    if (!edit) {
      // 장르
      if (!spec.genre) {
        let g = pick(Object.keys(L.GENRES), rng);
        if (f.bads && !f.goods) g = pick(["dodge", "runner", "shooter"], rng);
        if (f.goods && !f.bads) g = pick(["catch", "collect", "whack"], rng);
        spec.genre = g; src.genre = "guess";
        guessed.push({ field: "genre", label: "게임 종류", value: L.GENRES[g].name, why: "무엇을 하는 게임인지 명령어에 없어서" });
      }
      const G = spec.genre;
      // 주인공
      if (!spec.player && G === "whack") { spec.player = entObj("hammer"); src.player = "default"; }
      if (!spec.player && G === "memory") { spec.player = entObj("hand"); src.player = "default"; }
      if (!spec.player) {
        const pool = (spec.goods || []).concat(spec.bads || []).map((x) => x.key);
        let k = pick(PLAYER_POOL.filter((p) => !pool.includes(p)), rng);
        // 좋은 것에 어울리는 주인공 고르기(사람처럼 '그럴듯하게' 추측함)
        const g0 = spec.goods && spec.goods[0] && spec.goods[0].key;
        const fit = Object.keys(GOOD_AFFINITY).filter((p) => GOOD_AFFINITY[p] === g0 && PLAYER_POOL.includes(p));
        if (fit.length && rng() < 0.75) k = pick(fit, rng);
        if (f.catPlayer) k = pick(CAT[f.catPlayer[0]].members.filter((x) => !pool.includes(x)), rng);
        spec.player = entObj(k); src.player = "guess";
        guessed.push({ field: "player", label: "주인공", value: entLabel(spec.player), why: f.catPlayer ? \`‘\${CAT[f.catPlayer[0]].name}’이라고만 해서 그중 하나를\` : "누가 주인공인지 명령어에 없어서" });
      }
      // 좋은 것
      const needGoods = ["catch", "whack", "collect", "maze", "memory"].includes(G);
      if (!spec.goods || (!spec.goods.length && needGoods && src.goods !== "prompt")) {
        spec.goods = [];
        if (G !== "memory" && (needGoods || (G !== "shooter" && rng() < 0.5))) {
          let k = GOOD_AFFINITY[spec.player.key];
          const catG = f.catGoods ? CAT[f.catGoods[0]] : null;
          if (!k || rng() < 0.3) k = G === "maze" && rng() < 0.6 ? "door" : pick(GOOD_POOL, rng);
          if ((spec._removed || []).includes(k)) k = pick(GOOD_POOL.filter((x) => !(spec._removed || []).includes(x)), rng);
          if (catG) k = pick(catG.members.filter((x) => x !== spec.player.key), rng);
          spec.goods = [entObj(k)];
          guessed.push({ field: "goods", label: L.ROLE_LABELS[G].goods, value: entLabel(spec.goods[0]), why: catG ? \`‘\${catG.name}’이라고만 해서 그중 하나를\` : GOOD_AFFINITY[spec.player.key] === k ? \`\${spec.player.name}에게 어울릴 것 같아서\` : "명령어에 없어서" });
        }
        src.goods = "guess";
      }
      if (G === "maze" && src.goods !== "prompt" && /출구|탈출구/.test(analysis.text) && !f.catGoods) { spec.goods = [entObj("door")]; src.goods = "prompt"; guessed = guessed.filter((g) => g.field !== "goods"); }
      // 나쁜 것
      const needBads = ["dodge", "runner", "shooter", "fly"].includes(G);
      if (G === "shooter" && (!spec.bads || !spec.bads.length) && spec.goods && spec.goods.length && src.goods === "prompt") {
        spec.bads = spec.goods; spec.goods = []; src.bads = "prompt"; src.goods = "default";
      }
      if (!spec.bads || (!spec.bads.length && needBads)) {
        spec.bads = [];
        if (needBads || (G !== "memory" && rng() < 0.55)) {
          let pool = G === "runner" ? RUNNER_BADS : G === "collect" || G === "maze" ? ENEMY_POOL : BAD_POOL;
          pool = pool.filter((x) => !(spec._removed || []).includes(x) && x !== spec.player.key);
          if (f.catBads) pool = CAT[f.catBads[0]].members.filter((x) => x !== spec.player.key);
          spec.bads = [entObj(pick(pool, rng))];
          guessed.push({ field: "bads", label: L.ROLE_LABELS[G].bads, value: entLabel(spec.bads[0]), why: needBads ? "이 게임에는 꼭 필요한데 명령어에 없어서" : "명령어에 없어서 넣어 봤어요" });
        }
        src.bads = "guess";
      }
      // 배경
      if (!spec.bg) {
        const hints = [spec.player.key].concat((spec.goods || []).map((x) => x.key), (spec.bads || []).map((x) => x.key));
        const fit = hints.map((h) => BG_AFFINITY[h]).filter(Boolean);
        const k = fit.length && rng() < 0.65 ? pick(fit, rng) : pick(BG_POOL, rng);
        spec.bg = k; src.bg = "guess";
        guessed.push({ field: "bg", label: "배경", value: BG[k].name, why: fit.includes(k) ? "등장하는 것들과 어울릴 것 같아서" : "명령어에 없어서" });
      }
      // 속도
      if (spec.speed == null) {
        spec.speed = 2 + Math.floor(rng() * 3); src.speed = "guess";
        guessed.push({ field: "speed", label: "속도", value: ["", "아주 느림", "느림", "보통", "빠름", "아주 빠름"][spec.speed], why: "얼마나 빠른지 명령어에 없어서" });
      }
      // 규칙
      if (!ruleFound.length) {
        const combos = G === "maze" ? [{ timeLimit: 60 }, { timeLimit: 90 }, { lives: 3 }]
          : G === "memory" ? [{ timeLimit: 60 }, { lives: 5 }, { timeLimit: 90 }, {}]
          : G === "fly" ? [{ lives: 3 }, { timeLimit: 30 }, { lives: 1 }, { goal: 10, lives: 3 }]
          : G === "dodge" ? [{ lives: 3 }, { timeLimit: 30 }, { lives: 1 }, { timeLimit: 20, lives: 3 }]
          : G === "runner" ? [{ lives: 3 }, { lives: 1 }, { goal: 10, lives: 3 }]
          : [{ timeLimit: 30 }, { lives: 3 }, { timeLimit: 30, goal: 10 }, { goal: 15, lives: 3 }, { timeLimit: 45 }];
        const c = pick(combos, rng);
        ["timeLimit", "lives", "goal"].forEach((k) => { spec[k] = c[k] || 0; src[k] = "guess"; });
        const txt = [c.timeLimit ? \`\${c.timeLimit}초\` : "", c.lives ? \`목숨 \${c.lives}개\` : "", c.goal ? \`\${c.goal}점 모으면 성공\` : ""].filter(Boolean).join(", ") || (G === "memory" ? "짝을 다 찾으면 끝" : "없음");
        guessed.push({ field: "rule", label: "규칙", value: txt, why: "언제 이기고 지는지 명령어에 없어서" });
      } else {
        ["timeLimit", "lives", "goal"].forEach((k) => { if (spec[k] == null) { spec[k] = 0; src[k] = "default"; } });
      }
      // 기본값
      Object.keys(DEFAULTS).forEach((k) => { if (spec[k] === undefined) { spec[k] = DEFAULTS[k]; src[k] = "default"; } });
      if ((G === "collect" || G === "maze") && spec.bads.length && src.enemyCount !== "prompt") spec.enemyCount = 2;
      delete spec._removed;
    } else {
      // 고치기: 장르를 바꿨는데 꼭 필요한 것이 없으면 채움
      const G = spec.genre;
      if (G === "shooter" && !spec.bads.length && spec.goods.length) { spec.bads = spec.goods; spec.goods = []; }
      if (["dodge", "runner", "shooter"].includes(G) && !spec.bads.length) {
        spec.bads = [entObj(pick(G === "runner" ? RUNNER_BADS : BAD_POOL, rng))]; src.bads = "guess";
        guessed.push({ field: "bads", label: L.ROLE_LABELS[G].bads, value: entLabel(spec.bads[0]), why: "바뀐 게임에 꼭 필요해서" });
      }
      if (["catch", "whack", "collect"].includes(G) && !spec.goods.length) {
        spec.goods = [entObj(GOOD_AFFINITY[spec.player.key] || pick(GOOD_POOL, rng))]; src.goods = "guess";
        guessed.push({ field: "goods", label: L.ROLE_LABELS[G].goods, value: entLabel(spec.goods[0]), why: "바뀐 게임에 꼭 필요해서" });
      }
    }
    // 짝 맞추기: 카드 그림 수와 짝 수를 맞춤
    if (spec.genre === "memory") {
      if (spec.pairs == null) { spec.pairs = 6; src.pairs = "default"; }
      if (src.pairs !== "prompt" && src.goods === "prompt" && spec.goods.length >= 2) spec.pairs = clamp(spec.goods.length, 2, 8);
      spec.pairs = clamp(spec.pairs, 2, 8);
      if (spec.goods.length > spec.pairs) spec.goods = spec.goods.slice(0, spec.pairs);
      if (spec.goods.length < spec.pairs) {
        const have = spec.goods.map((x) => x.key);
        const catPool = (f.catGoods || []).reduce((a, c) => a.concat(CAT[c].members), []).filter((k) => !have.includes(k));
        const pool = catPool.length >= spec.pairs - have.length ? catPool : catPool.concat(GOOD_POOL.concat(["grape", "cherry", "peach", "watermelon", "lemon", "pizza", "icecream", "cake"]).filter((k) => !have.includes(k) && !catPool.includes(k)));
        const add = [];
        while (spec.goods.length < spec.pairs && pool.length) { const k = pool.splice(Math.floor(rng() * pool.length), 1)[0]; spec.goods.push(entObj(k)); add.push(entLabel(entObj(k))); }
        if (src.goods !== "prompt") src.goods = "guess";
        guessed.push({ field: "goods", label: "카드 그림", value: add.join(" "), why: f.catGoods ? \`‘\${f.catGoods.map((c) => CAT[c].name).join("·")}’이라고만 해서 그중에서\` : \`카드가 \${spec.pairs}쌍인데 정해 준 그림이 \${spec.pairs - add.length}가지뿐이라서\` });
      }
      if (spec.bads.length > 2) spec.bads = spec.bads.slice(0, 2);
    }
    // 제목 자동
    if (!spec.title || src.title !== "prompt") {
      spec.title = spec.genre === "memory" ? \`\${spec.goods[0] ? spec.goods[0].name.replace(/\\(.+\\)/, "") : "그림"} 카드 짝 맞추기\` : spec.genre === "maze" ? \`\${spec.player.name.replace(/\\(.+\\)/, "")}의 미로 탈출\` : spec.genre === "whack" && spec.player.key === "hammer" && spec.goods[0] ? \`뿅뿅 \${spec.goods[0].name.replace(/\\(.+\\)/, "")} 잡기\` : \`\${spec.player.name.replace(/\\(.+\\)/, "")}의 \${L.GENRES[spec.genre].name}\`;
      if (!src.title || src.title !== "prompt") src.title = "default";
    }
    return { spec, changed: Array.from(new Set(changed)), guessed, notes };
  }

  // ── 3단계: 명령어 점수 (내가 정한 것이 얼마나 되나) ────────
  const ELEMENTS = [
    { id: "genre", icon: "🎯", name: "할 일(게임 종류)", pts: 20, ok: (s) => s.genre === "prompt", tip: "무엇을 하는 게임인지 써 보세요. 예) ‘떨어지는 것을 받는 게임’, ‘장애물을 뛰어넘는 점프 게임’" },
    { id: "player", icon: "🦸", name: "주인공", pts: 15, ok: (s) => s.player === "prompt", tip: "누가 주인공인지 써 보세요. 예) ‘펭귄이 주인공이야’, ‘빨간 네모가’" },
    { id: "things", icon: "🍎", name: "등장하는 것", pts: 15, ok: (s) => s.goods === "prompt" || s.bads === "prompt" || s.pairs === "prompt", tip: "무엇을 받거나 피하는지 써 보세요. 예) ‘물고기는 받고 폭탄은 피해’" },
    { id: "control", icon: "🎮", name: "조작 방법", pts: 10, ok: (s) => s.control === "prompt", tip: "어떻게 움직이는지 써 보세요. 예) ‘방향키로 움직여’, ‘화면을 끌어서 움직여’" },
    { id: "rule", icon: "🏁", name: "규칙(이기고 지기)", pts: 20, ok: (s) => s.timeLimit === "prompt" || s.lives === "prompt" || s.goal === "prompt", tip: "언제 이기고 지는지 써 보세요. 예) ‘30초 안에 10개 모으면 성공, 목숨은 3개’" },
    { id: "scene", icon: "🖼️", name: "배경", pts: 10, ok: (s) => s.bg === "prompt" || s.bgColor === "prompt", tip: "어디에서 하는지 써 보세요. 예) ‘배경은 우주’, ‘눈 내리는 겨울에서’" },
    { id: "style", icon: "✨", name: "꾸미기(속도·크기·효과)", pts: 10, ok: (s) => ["speed", "density", "accel", "more", "playerSize", "itemSize", "sound", "effect", "shake", "title", "mazeSize"].some((k) => s[k] === "prompt"), tip: "속도·크기·효과를 정해 보세요. 예) ‘점점 빨라지게’, ‘주인공은 크게’, ‘효과음 넣어 줘’" },
  ];
  const LEVELS = [
    { min: 0, icon: "🥚", name: "알" },
    { min: 25, icon: "🐣", name: "병아리 코더" },
    { min: 50, icon: "🌿", name: "새싹 코더" },
    { min: 75, icon: "🌳", name: "나무 코더" },
    { min: 95, icon: "🏆", name: "명령어 장인" },
  ];
  function scoreSpec(spec) {
    const s = spec.src || {};
    let total = 0;
    const items = ELEMENTS.map((el) => { const ok = el.ok(s); if (ok) total += el.pts; return { id: el.id, icon: el.icon, name: el.name, pts: el.pts, ok, tip: el.tip }; });
    const level = LEVELS.filter((l) => total >= l.min).pop();
    return { total, items, level };
  }

  // ── 4단계: 코드 만들기 (학생에게 보여 주는 '설계도 코드') ──
  function genCode(spec, version, prompt) {
    const s = spec.src || {};
    const lines = [];
    const L1 = (code, field, note) => lines.push({ code, src: field ? (Array.isArray(field) ? (field.some((x) => s[x] === "prompt") ? "prompt" : field.some((x) => s[x] === "guess") ? "guess" : "default") : s[field] || "default") : "fixed", note });
    const q = (v) => \`"\${String(v).replace(/"/g, "'")}"\`;
    const yn = (v) => (v ? "예" : "아니오");
    const ent = (e) => \`캐릭터(\${q(pic(e) + " " + ENT[e.key].name.replace(/\\(.+\\)/, ""))}\${e.color ? \`, { 색: \${q(COLOR[e.color].name)} }\` : ""})\`;
    const R = L.ROLE_LABELS[spec.genre];
    L1(\`// 🤖 바이비가 만든 게임 코드 v\${version || 1}\`, null);
    if (prompt) L1(\`// 명령어: \${prompt.replace(/\\n/g, " ").slice(0, 60)}\${prompt.length > 60 ? "…" : ""}\`, null);
    L1(\`const 게임 = new 게임판({ 너비: 480, 높이: 360 });\`, null);
    L1(\`\`, null);
    L1(\`게임.제목 = \${q(spec.title)};\`, "title");
    L1(\`게임.종류 = \${q(L.GENRES[spec.genre].name)};\`, "genre", L.GENRES[spec.genre].desc);
    L1(\`게임.배경 = \${q(spec.bg === "plain" ? "단색" : BG[spec.bg] ? BG[spec.bg].name : spec.bg)};\`, "bg");
    if (spec.bgColor) L1(\`게임.배경색 = \${q(COLOR[spec.bgColor].name)};\`, "bgColor");
    L1(\`\`, null);
    L1(\`게임.주인공 = \${ent(spec.player)};\`, "player");
    L1(\`게임.주인공.크기 = \${q({ S: "작게", M: "보통", L: "크게" }[spec.playerSize])};\`, "playerSize");
    L1(\`게임.\${R.goods.replace(/\\s/g, "_")} = [\${spec.goods.map(ent).join(", ")}];\`, "goods");
    L1(\`게임.\${R.bads.replace(/\\s/g, "_")} = [\${spec.bads.map(ent).join(", ")}];\`, "bads");
    if ((spec.genre === "collect" || spec.genre === "maze") && spec.bads.length) L1(\`게임.술래수 = \${spec.enemyCount};\`, "enemyCount");
    if (spec.genre === "memory") L1(\`게임.카드짝수 = \${spec.pairs};       // 카드 \${spec.pairs * 2}장\`, "pairs");
    if (spec.genre === "maze") L1(\`게임.미로크기 = \${q({ S: "작게", M: "보통", L: "크게" }[spec.mazeSize || "M"])};\`, "mazeSize");
    L1(\`게임.물건크기 = \${q({ S: "작게", M: "보통", L: "크게" }[spec.itemSize])};\`, "itemSize");
    L1(\`\`, null);
    L1(\`게임.속도 = \${spec.speed};          // 1(느림) ~ 5(빠름)\`, "speed");
    L1(\`게임.나오는양 = \${spec.density};       // 1(조금) ~ 5(아주 많이)\`, "density");
    L1(\`게임.점점빨라짐 = \${yn(spec.accel)};\`, "accel");
    L1(\`게임.점점많아짐 = \${yn(spec.more)};\`, "more");
    L1(\`게임.조작 = [\${(spec.control === "keys" ? ["방향키"] : spec.control === "pointer" ? ["터치·마우스"] : ["방향키", "터치·마우스"]).map(q).join(", ")}];\`, "control");
    L1(\`\`, null);
    L1(\`게임.제한시간 = \${spec.timeLimit ? spec.timeLimit + "초" : "없음"};\`, "timeLimit");
    L1(\`게임.목숨 = \${spec.lives ? spec.lives + "개" : "없음"};\`, "lives");
    L1(\`게임.목표점수 = \${spec.goal ? spec.goal + "점" : "없음"};\`, "goal");
    L1(\`게임.효과음 = \${yn(spec.sound)};\`, "sound");
    L1(\`게임.반짝효과 = \${yn(spec.effect)};\`, "effect");
    L1(\`게임.화면흔들기 = \${yn(spec.shake)};\`, "shake");
    L1(\`게임.이기면 = \${q(spec.winText)};\`, "winText");
    L1(\`게임.지면 = \${q(spec.loseText)};\`, "loseText");
    L1(\`\`, null);
    const rules = {
      catch: ["게임.매순간(() => {", "  위에서_떨어뜨리기(게임.받을_것, 게임.피할_것);", "  if (닿았다(주인공, 받을_것)) 점수 += 1;", "  if (닿았다(주인공, 피할_것)) 목숨 -= 1;", "});"],
      dodge: ["게임.매순간(() => {", "  위에서_떨어뜨리기(게임.피할_것);", "  점수 = 버틴_시간;", "  if (닿았다(주인공, 피할_것)) 목숨 -= 1;", "});"],
      runner: ["게임.매순간(() => {", "  오른쪽에서_다가오기(게임.장애물);", "  if (눌렀다(\\"점프\\")) 주인공.점프();", "  if (뛰어넘었다(장애물)) 점수 += 1;", "  if (닿았다(주인공, 장애물)) 목숨 -= 1;", "});"],
      shooter: ["게임.매순간(() => {", "  위에서_내려오기(게임.맞힐_것);", "  if (눌렀다(\\"발사\\")) 주인공.쏘기();", "  if (맞았다(총알, 맞힐_것)) 점수 += 1;", "  if (바닥에_닿았다(맞힐_것)) 목숨 -= 1;", "});"],
      whack: ["게임.매순간(() => {", "  구멍에서_튀어나오기(게임.누를_것, 게임.누르면_안_되는_것);", "  if (눌렀다(누를_것)) 점수 += 1;", "  if (눌렀다(누르면_안_되는_것)) 목숨 -= 1;", "});"],
      maze: ["게임.미로_만들기(게임.미로크기);", "게임.매순간(() => {", "  주인공.한칸씩_움직이기(방향키_또는_손가락);", "  if (닿았다(주인공, 출구)) 게임.이겼다();", "  if (닿았다(주인공, 술래)) 목숨 -= 1;", "});"],
      memory: ["게임.카드_섞어서_놓기(게임.카드_그림, 게임.카드짝수);", "게임.카드를_눌렀을때((카드1, 카드2) => {", "  if (같은그림(카드1, 카드2)) 점수 += 1;", "  else { 다시_뒤집기(카드1, 카드2); 목숨 -= 1; }", "  if (모든_짝_찾음()) 게임.이겼다();", "});"],
      fly: ["게임.매순간(() => {", "  주인공.떨어지기(중력);", "  if (눌렀다(\\"날기\\")) 주인공.날아오르기();", "  오른쪽에서_다가오기(게임.피할_것);", "  if (닿았다(주인공, 피할_것)) 목숨 -= 1;", "});"],
      collect: ["게임.매순간(() => {", "  주인공.움직이기(방향키_또는_손가락);", "  술래.주인공_쫓아가기();", "  if (닿았다(주인공, 모을_것)) 점수 += 1;", "  if (닿았다(주인공, 술래)) 목숨 -= 1;", "});"],
    };
    rules[spec.genre].forEach((c) => L1(c, "genre"));
    L1(\`\`, null);
    L1(\`게임.시작();\`, null);
    return lines;
  }

  window.VIBE = { CAT, analyze, buildSpec, scoreSpec, genCode, ENT, BG, COLOR, ELEMENTS, entObj, entLabel, pic, shapeIcon, cloneSpec, parseNum };
})();

</script>
<script>
/* ── engine.js ── */
/* =========================================================
 * 바이브코딩 놀이터 — 게임 엔진 (engine.js)
 * ---------------------------------------------------------
 * 설계도(spec) 한 장을 받아 캔버스에 게임을 돌림.
 * 6가지 게임: 받기 / 피하기 / 점프 / 쏘기 / 두더지 / 모으기
 * autoplay=true 이면 컴퓨터가 스스로 플레이함(미션 미리보기용).
 * 외부 라이브러리 없음. 학교망·오프라인에서도 동작함.
 * ========================================================= */
(function () {
  "use strict";
  const W = 480, H = 360;
  const V = () => window.VIBE;
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif';
  const KFONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';

  // ── 소리 (WebAudio, 파일 없이 삑 소리) ──
  let actx = null;
  function beep(freq, dur, type, vol, delay) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t0 = actx.currentTime + (delay || 0);
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* 소리가 안 나도 게임은 계속 */ }
  }
  const SFX = {
    good: () => { beep(880, 0.09, "triangle"); beep(1320, 0.08, "triangle", 0.06, 0.06); },
    bad: () => beep(150, 0.25, "square", 0.06),
    jump: () => beep(520, 0.1, "sine", 0.06),
    shoot: () => beep(1200, 0.05, "square", 0.03),
    win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.16, "triangle", 0.08, i * 0.11)),
    lose: () => [392, 330, 262].forEach((f, i) => beep(f, 0.22, "sawtooth", 0.05, i * 0.15)),
  };

  // ── 그림 그리기 ──
  const spriteCache = new Map();
  function emojiSprite(ch, size) {
    const k = ch + "|" + size;
    if (spriteCache.has(k)) return spriteCache.get(k);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement("canvas");
    const S = Math.ceil(size * 1.3 * dpr);
    c.width = c.height = S;
    const x = c.getContext("2d");
    x.textAlign = "center"; x.textBaseline = "middle";
    x.font = \`\${Math.round(size * dpr)}px \${EMOJI_FONT}\`;
    x.fillText(ch, S / 2, S / 2 + size * dpr * 0.06);
    spriteCache.set(k, c);
    return c;
  }
  const SHAPE_DEFAULT = { circle: "#f59e0b", square: "#3b82f6", triangle: "#22c55e", star: "#facc15", coin: "#eab308", rock: "#8b8f98", block: "#b45309" };
  function colorHex(key) { const c = V().COLOR[key]; return c ? c.hex : null; }
  function drawEnt(ctx, ent, x, y, size, rot) {
    if (!ent) return;
    const pic = ent.pic || "❓";
    const col = ent.color ? colorHex(ent.color) : null;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (pic.startsWith("shape:")) {
      const sh = pic.slice(6);
      const c = col || SHAPE_DEFAULT[sh] || "#888";
      const r = size / 2;
      ctx.fillStyle = c; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2;
      ctx.beginPath();
      if (sh === "circle" || sh === "coin") ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      else if (sh === "square") ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
      else if (sh === "block") { ctx.rect(-r * 0.9, -r * 0.8, r * 1.8, r * 1.6); }
      else if (sh === "triangle") { ctx.moveTo(0, -r * 0.95); ctx.lineTo(r * 0.95, r * 0.8); ctx.lineTo(-r * 0.95, r * 0.8); ctx.closePath(); }
      else if (sh === "star") { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
      else if (sh === "rock") { const pts = [[-0.9, 0.3], [-0.6, -0.6], [0, -0.85], [0.7, -0.5], [0.9, 0.35], [0.4, 0.8], [-0.5, 0.75]]; pts.forEach(([a, b], i) => (i ? ctx.lineTo(a * r, b * r) : ctx.moveTo(a * r, b * r))); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
      if (sh === "coin") { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = "#92400e"; ctx.font = \`bold \${Math.round(r * 0.9)}px \${KFONT}\`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("₩", 0, 1); }
      if (sh === "block") { ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-r * 0.9, 0); ctx.lineTo(r * 0.9, 0); ctx.moveTo(0, -r * 0.8); ctx.lineTo(0, 0); ctx.moveTo(-r * 0.4, 0); ctx.lineTo(-r * 0.4, r * 0.8); ctx.moveTo(r * 0.45, 0); ctx.lineTo(r * 0.45, r * 0.8); ctx.stroke(); }
      if (sh === "square" || sh === "circle" || sh === "triangle") { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.18, 0, Math.PI * 2); ctx.fill(); }
    } else {
      if (col) { ctx.fillStyle = col; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      const sp = emojiSprite(pic, size);
      const s = size * 1.3;
      ctx.drawImage(sp, -s / 2, -s / 2, s, s);
    }
    ctx.restore();
  }

  // ── 배경 ──
  const BG_STYLE = {
    plain: { top: "#f8fafc", bot: "#e2e8f0", ground: "#cbd5e1" },
    sky: { top: "#60c5fa", bot: "#e0f4ff", ground: "#86d17a" },
    space: { top: "#070b1f", bot: "#2a1b5c", ground: "#4b4370" },
    beach: { top: "#7dd3fc", bot: "#bae6fd", ground: "#f4d58d" },
    underwater: { top: "#38bdf8", bot: "#0c4a6e", ground: "#d6b77a" },
    forest: { top: "#c7f0d2", bot: "#6fcf8a", ground: "#5b8c3a" },
    night: { top: "#0f0c3a", bot: "#3b3486", ground: "#2b2560" },
    desert: { top: "#fde9a8", bot: "#f8b85a", ground: "#e8a44a" },
    snow: { top: "#cfe8fb", bot: "#ffffff", ground: "#f1f5f9" },
    city: { top: "#fbcfe8", bot: "#fde2c7", ground: "#6b7280" },
    school: { top: "#fff7e0", bot: "#fdecc8", ground: "#c08a52" },
    volcano: { top: "#5b1010", bot: "#f97316", ground: "#3b1f1f" },
    field: { top: "#9fdcff", bot: "#e6f8ff", ground: "#6cc04a" },
    cave: { top: "#1c1917", bot: "#57534e", ground: "#3f3a36" },
    rainbow: { top: "#fbe7ff", bot: "#e0f2fe", ground: "#a7f3d0" },
    candyland: { top: "#ffd6ec", bot: "#fff1c7", ground: "#f9a8d4" },
    road: { top: "#bfe3ff", bot: "#eaf6ff", ground: "#4b5563" },
    castle: { top: "#c4b5fd", bot: "#fde7f3", ground: "#8b7fa8" },
    park: { top: "#93d5ff", bot: "#fff3d6", ground: "#7cc96a" },
    home: { top: "#fff6dd", bot: "#ffe9b8", ground: "#b7834a" },
  };
  function mkRng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function makeDeco(bg, seed) {
    const r = mkRng(seed);
    const d = { stars: [], clouds: [], bubbles: [], flakes: [], trees: [], buildings: [], flowers: [], embers: [] };
    for (let i = 0; i < 60; i++) d.stars.push({ x: r() * W, y: r() * H * 0.85, s: 0.6 + r() * 1.6, p: r() * 6 });
    for (let i = 0; i < 5; i++) d.clouds.push({ x: r() * W, y: 30 + r() * 110, s: 0.6 + r() * 0.8, v: 6 + r() * 10 });
    for (let i = 0; i < 18; i++) d.bubbles.push({ x: r() * W, y: r() * H, s: 2 + r() * 6, v: 15 + r() * 25 });
    for (let i = 0; i < 50; i++) d.flakes.push({ x: r() * W, y: r() * H, s: 1 + r() * 2.5, v: 15 + r() * 30, w: r() * 6 });
    for (let i = 0; i < 9; i++) d.trees.push({ x: i * 58 + r() * 30 - 10, h: 60 + r() * 60, w: 34 + r() * 20 });
    let bx = -10; while (bx < W) { const w = 36 + r() * 40; d.buildings.push({ x: bx, w, h: 70 + r() * 140, win: Math.floor(r() * 1000) }); bx += w + 4; }
    for (let i = 0; i < 26; i++) d.flowers.push({ x: r() * W, y: H - 40 + r() * 34, c: ["#f472b6", "#facc15", "#fb7185", "#ffffff", "#a78bfa"][Math.floor(r() * 5)] });
    for (let i = 0; i < 30; i++) d.embers.push({ x: r() * W, y: r() * H, s: 1 + r() * 2.5, v: 20 + r() * 40 });
    return d;
  }
  function drawBg(g) {
    const ctx = g.ctx, sp = g.spec, t = g.t, d = g.deco;
    const st = BG_STYLE[sp.bg] || BG_STYLE.plain;
    let top = st.top, bot = st.bot;
    if (sp.bg === "plain" && sp.bgColor) { const c = colorHex(sp.bgColor); top = c; bot = shade(c, -0.18); }
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, top); gr.addColorStop(1, bot);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const k = sp.bg;
    if (k === "space" || k === "night") {
      d.stars.forEach((s) => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p); ctx.fillStyle = "#fff"; ctx.fillRect(s.x, s.y, s.s, s.s); });
      ctx.globalAlpha = 1;
      if (k === "night") { ctx.fillStyle = "#fef9c3"; ctx.beginPath(); ctx.arc(400, 62, 24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = top; ctx.beginPath(); ctx.arc(410, 55, 22, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillStyle = "#a78bfa"; ctx.beginPath(); ctx.arc(70, 80, 26, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#ddd6fe"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(70, 80, 42, 10, -0.3, 0, Math.PI * 2); ctx.stroke(); }
    }
    if (k === "sky" || k === "beach" || k === "field" || k === "rainbow" || k === "city" || k === "candyland") {
      if (k === "rainbow") { ["#f87171", "#fb923c", "#facc15", "#4ade80", "#60a5fa", "#a78bfa"].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(W / 2, H + 40, 260 - i * 9, Math.PI, 0); ctx.stroke(); }); ctx.globalAlpha = 1; }
      d.clouds.forEach((c) => { const x = ((c.x + t * c.v) % (W + 120)) - 60; cloud(ctx, x, c.y, c.s); });
    }
    if (k === "beach") { ctx.fillStyle = "#38bdf8"; ctx.fillRect(0, H * 0.62, W, H * 0.2); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); const yy = H * 0.66 + i * 8; for (let x = 0; x <= W; x += 10) ctx.lineTo(x, yy + Math.sin(x / 20 + t * 2 + i) * 2); ctx.stroke(); } ctx.fillStyle = st.ground; ctx.fillRect(0, H * 0.82, W, H * 0.18); ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(420, 50, 22, 0, Math.PI * 2); ctx.fill(); }
    if (k === "underwater") { d.bubbles.forEach((b) => { const y = ((b.y - t * b.v) % H + H) % H; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x + Math.sin(t + b.y) * 4, y, b.s, 0, Math.PI * 2); ctx.stroke(); }); for (let i = 0; i < 9; i++) { ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 5; ctx.beginPath(); const x0 = 20 + i * 55; ctx.moveTo(x0, H); for (let y = 0; y < 70; y += 8) ctx.lineTo(x0 + Math.sin(t * 1.5 + y / 12 + i) * 6, H - y); ctx.stroke(); } }
    if (k === "forest") { d.trees.forEach((tr) => { ctx.fillStyle = "#7c4a1e"; ctx.fillRect(tr.x + tr.w / 2 - 5, H - 40, 10, 40); ctx.fillStyle = "#2f9e44"; ctx.beginPath(); ctx.moveTo(tr.x, H - 36); ctx.lineTo(tr.x + tr.w / 2, H - 36 - tr.h); ctx.lineTo(tr.x + tr.w, H - 36); ctx.closePath(); ctx.fill(); }); }
    if (k === "desert") { ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(400, 60, 30, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#f2b55c"; ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(120, H - 90, 260, H - 30); ctx.quadraticCurveTo(380, H - 100, W, H - 40); ctx.lineTo(W, H); ctx.fill(); }
    if (k === "snow") { ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.moveTo(0, H - 30); ctx.lineTo(90, H - 120); ctx.lineTo(170, H - 40); ctx.lineTo(260, H - 140); ctx.lineTo(360, H - 50); ctx.lineTo(440, H - 110); ctx.lineTo(W, H - 60); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); d.flakes.forEach((f) => { const y = (f.y + t * f.v) % H; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(f.x + Math.sin(t + f.w) * 6, y, f.s, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "rgba(148,163,184,.4)"; ctx.stroke(); }); }
    if (k === "city") { d.buildings.forEach((b) => { ctx.fillStyle = "#475569"; ctx.fillRect(b.x, H - b.h, b.w, b.h); ctx.fillStyle = "#fde68a"; for (let yy = H - b.h + 10; yy < H - 14; yy += 18) for (let xx = b.x + 6; xx < b.x + b.w - 8; xx += 14) if (((xx * 7 + yy * 3 + b.win) % 5) > 1) ctx.fillRect(xx, yy, 7, 9); }); }
    if (k === "school") { ctx.fillStyle = "#2f5d3a"; ctx.fillRect(60, 40, 360, 130); ctx.strokeStyle = "#a16207"; ctx.lineWidth = 8; ctx.strokeRect(60, 40, 360, 130); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = \`bold 20px \${KFONT}\`; ctx.textAlign = "center"; ctx.fillText("바이브코딩 시간 ✏️", 240, 108); ctx.fillStyle = st.ground; ctx.fillRect(0, H - 40, W, 40); ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 2; for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, H - 40); ctx.lineTo(x, H); ctx.stroke(); } }
    if (k === "volcano") { ctx.fillStyle = "#3b1f1f"; ctx.beginPath(); ctx.moveTo(120, H); ctx.lineTo(220, 150); ctx.lineTo(270, 150); ctx.lineTo(380, H); ctx.fill(); ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.ellipse(245, 152, 26, 7, 0, 0, Math.PI * 2); ctx.fill(); d.embers.forEach((e) => { const y = ((e.y - t * e.v) % H + H) % H; ctx.fillStyle = "#fdba74"; ctx.fillRect(e.x, y, e.s, e.s); }); }
    if (k === "field") { ctx.fillStyle = "#86d17a"; ctx.beginPath(); ctx.moveTo(0, H - 60); ctx.quadraticCurveTo(160, H - 110, 300, H - 70); ctx.quadraticCurveTo(400, H - 40, W, H - 80); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); d.flowers.forEach((f) => { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, Math.PI * 2); ctx.fill(); }); }
    if (k === "cave") { ctx.fillStyle = "#292524"; for (let i = 0; i < 12; i++) { ctx.beginPath(); const x = i * 42; ctx.moveTo(x, 0); ctx.lineTo(x + 21, 30 + ((i * 37) % 40)); ctx.lineTo(x + 42, 0); ctx.fill(); } }
    if (k === "candyland") { for (let i = 0; i < 7; i++) { const x = 30 + i * 70; ctx.fillStyle = "#fff"; ctx.fillRect(x - 2, H - 90, 4, 60); ctx.fillStyle = ["#f472b6", "#60a5fa", "#facc15", "#34d399"][i % 4]; ctx.beginPath(); ctx.arc(x, H - 96, 14, 0, Math.PI * 2); ctx.fill(); } }
    if (k === "road") { ctx.fillStyle = "#86d17a"; ctx.fillRect(0, H * 0.42, W, H * 0.58); ctx.fillStyle = "#4b5563"; ctx.beginPath(); ctx.moveTo(W * 0.38, H * 0.42); ctx.lineTo(W * 0.62, H * 0.42); ctx.lineTo(W * 0.98, H); ctx.lineTo(W * 0.02, H); ctx.fill(); ctx.fillStyle = "#fde047"; for (let i = 0; i < 8; i++) { const f = ((i / 8 + t * 0.35) % 1); const y = H * 0.42 + f * f * H * 0.58, w = 2 + f * 8, h = 6 + f * 26; ctx.fillRect(W / 2 - w / 2, y, w, h); } }
    if (k === "castle") { ctx.fillStyle = "#a78bfa"; const cx = W / 2; ctx.fillRect(cx - 120, H - 170, 240, 170); [[-150, 200], [-40, 250], [100, 210]].forEach(([dx, h]) => { ctx.fillStyle = "#8b5cf6"; ctx.fillRect(cx + dx, H - h, 50, h); ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.moveTo(cx + dx - 6, H - h); ctx.lineTo(cx + dx + 25, H - h - 46); ctx.lineTo(cx + dx + 56, H - h); ctx.fill(); }); ctx.fillStyle = "#4c1d95"; ctx.beginPath(); ctx.arc(cx, H - 50, 26, Math.PI, 0); ctx.fillRect(cx - 26, H - 50, 52, 50); ctx.fill(); ctx.fillStyle = "#fef3c7"; for (let i = 0; i < 4; i++) ctx.fillRect(cx - 95 + i * 56, H - 130, 14, 20); }
    if (k === "park") { d.clouds.forEach((c) => { const x = ((c.x + t * c.v) % (W + 120)) - 60; cloud(ctx, x, c.y, c.s); }); const fx = 360, fy = 150, R = 90; ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(fx, fy, R, 0, Math.PI * 2); ctx.stroke(); for (let i = 0; i < 8; i++) { const a = t * 0.4 + (i * Math.PI) / 4; ctx.strokeStyle = "rgba(244,114,182,.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * R, fy + Math.sin(a) * R); ctx.stroke(); ctx.fillStyle = ["#facc15", "#60a5fa", "#34d399", "#fb923c"][i % 4]; ctx.fillRect(fx + Math.cos(a) * R - 8, fy + Math.sin(a) * R - 4, 16, 14); } ctx.strokeStyle = "#9d174d"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fx - 50, H - 40); ctx.lineTo(fx, fy); ctx.lineTo(fx + 50, H - 40); ctx.stroke(); ctx.fillStyle = st.ground; ctx.fillRect(0, H - 40, W, 40); }
    if (k === "home") { ctx.fillStyle = "#bae6fd"; ctx.fillRect(300, 50, 130, 100); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 8; ctx.strokeRect(300, 50, 130, 100); ctx.beginPath(); ctx.moveTo(365, 50); ctx.lineTo(365, 150); ctx.moveTo(300, 100); ctx.lineTo(430, 100); ctx.stroke(); ctx.fillStyle = "#fca5a5"; ctx.fillRect(70, 70, 90, 70); ctx.strokeStyle = "#a16207"; ctx.lineWidth = 6; ctx.strokeRect(70, 70, 90, 70); ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(115, 105, 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = st.ground; ctx.fillRect(0, H - 44, W, 44); ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, H - 44); ctx.lineTo(x, H); ctx.stroke(); } }
    if (sp.bgColor && sp.bg !== "plain") { ctx.globalAlpha = 0.28; ctx.fillStyle = colorHex(sp.bgColor); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
  function cloud(ctx, x, y, s) { ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.arc(x, y, 16 * s, 0, Math.PI * 2); ctx.arc(x + 18 * s, y - 8 * s, 20 * s, 0, Math.PI * 2); ctx.arc(x + 40 * s, y, 16 * s, 0, Math.PI * 2); ctx.fill(); }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  function isDarkBg(sp) { if (sp.bg === "plain" && sp.bgColor) return ["black", "navy", "purple", "blue", "brown", "gray", "red", "green"].includes(sp.bgColor); return ["space", "night", "underwater", "cave", "volcano"].includes(sp.bg); }

  // ── 게임 ──
  const PSIZE = { S: 32, M: 44, L: 62 }, ISIZE = { S: 24, M: 34, L: 48 };
  const SPEEDF = [0.6, 0.8, 1, 1.3, 1.7], DENSF = [0.55, 0.75, 1, 1.35, 1.8];

  class VibeGame {
    constructor(canvas, spec, opts) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.opts = opts || {};
      this.autoplay = !!this.opts.autoplay;
      this.running = false; this.raf = 0;
      this.keys = { left: false, right: false, up: false, down: false, action: false };
      this.ptr = { active: false, x: W / 2, y: H / 2, down: false, type: "mouse" };
      this.hint = null;
      this._resize();
      this._bind();
      this.setSpec(spec);
      VibeGame.all.add(this);
    }
    _resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.cv.width = W * dpr; this.cv.height = H * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setSpec(spec) {
      this.spec = spec;
      this.deco = makeDeco(spec.bg, (spec.bg || "x").length * 997 + 13);
      this.reset();
    }
    setAutoplay(on) { this.autoplay = on; this.reset(); }
    reset() {
      const sp = this.spec;
      this.state = this.autoplay ? "play" : "ready";
      this.t = 0; this.elapsed = 0; this.score = 0; this.bonus = 0;
      this.livesLeft = sp.lives || 0; this.inv = 0; this.shakeT = 0; this.flashT = 0;
      this.objs = []; this.shots = []; this.fx = []; this.spawnT = 0.6; this.goodSpawnT = 1.5; this.fireCd = 0; this.endT = 0;
      this.botT = 0; this.botTarget = null; this.hint = null; this.hintT = 0;
      const ps = PSIZE[sp.playerSize] || 44;
      this.p = { x: W / 2, y: H - 20 - ps / 2, vx: 0, vy: 0, size: ps, onGround: true, face: 1 };
      this.isz = ISIZE[sp.itemSize] || 34;
      if (sp.genre === "runner") { this.ground = H - 46; this.p.x = 90; this.p.y = this.ground - ps / 2; }
      if (sp.genre === "collect") { this.p.x = W / 2; this.p.y = H / 2 + 20; this._initCollect(); }
      if (sp.genre === "maze") this._initMaze();
      if (sp.genre === "memory") this._initMemory();
      if (sp.genre === "fly") { this.p.x = 110; this.p.y = H / 2; }
      if (sp.genre === "whack") { this.holes = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) this.holes.push({ x: 90 + c * 150, y: 120 + r * 85, busy: false }); this.cursor = 4; }
    }
    start() { if (this.running) return; this.running = true; this.last = performance.now(); const loop = (now) => { if (!this.running) return; const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (!document.hidden) { this.update(dt); this.draw(); } this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
    stop() { this.running = false; cancelAnimationFrame(this.raf); }
    destroy() { this.stop(); this._unbind(); VibeGame.all.delete(this); if (VibeGame.active === this) VibeGame.active = null; }

    // 입력
    _bind() {
      const cv = this.cv;
      this._pd = (e) => { VibeGame.active = this; const p = this._pos(e); this.ptr.x = p.x; this.ptr.y = p.y; this.ptr.type = e.pointerType || "mouse"; if (this.state === "ready" && !this.autoplay) { this.state = "play"; if (actx && actx.state === "suspended") actx.resume(); return; } if (this.state === "win" || this.state === "lose") { if (!this.autoplay && this.endT > 0.6) this.reset(), (this.state = "play"); return; } if (this.autoplay) return; if (!this._ptrOk()) { this._needKeys(); return; } this.ptr.down = true; this.ptr.active = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { } this._tap(p.x, p.y); e.preventDefault(); };
      this._pm = (e) => { const p = this._pos(e); this.ptr.x = p.x; this.ptr.y = p.y; if (e.pointerType === "mouse" && this.state === "play" && !this.autoplay && this._ptrOk()) this.ptr.active = true; };
      this._pu = () => { this.ptr.down = false; if (this.ptr.type !== "mouse") this.ptr.active = false; };
      this._pl = () => { if (this.ptr.type === "mouse") this.ptr.active = false; };
      cv.addEventListener("pointerdown", this._pd); cv.addEventListener("pointermove", this._pm); cv.addEventListener("pointerup", this._pu); cv.addEventListener("pointercancel", this._pu); cv.addEventListener("pointerleave", this._pl);
    }
    _unbind() { const cv = this.cv; cv.removeEventListener("pointerdown", this._pd); cv.removeEventListener("pointermove", this._pm); cv.removeEventListener("pointerup", this._pu); cv.removeEventListener("pointercancel", this._pu); cv.removeEventListener("pointerleave", this._pl); }
    _pos(e) { const r = this.cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; }
    _ptrOk() { return this.spec.control !== "keys"; }
    _keysOk() { return this.spec.control !== "pointer"; }
    _needKeys() { this._hint("이 게임은 ‘방향키로’ 움직이게 만들었어요. 아래 버튼이나 키보드를 써 보세요!"); }
    _needPtr() { this._hint("이 게임은 ‘터치·마우스로’ 움직이게 만들었어요. 화면을 눌러 보세요!"); }
    _hint(s) { this.hint = s; this.hintT = 2.6; }
    // 화면 버튼/키보드 공통
    press(name, down, fromPad) {
      if (this.autoplay) return;
      if (down && this.state === "ready") { this.state = "play"; return; }
      if (down && (this.state === "win" || this.state === "lose")) { if (this.endT > 0.6) { this.reset(); this.state = "play"; } return; }
      if (!this._keysOk()) { if (down) this._needPtr(); return; }
      this.ptr.active = false;
      const wasDown = this.keys[name];
      this.keys[name] = down;
      if (down && !wasDown && name === "action") this._action();
      if (down && !wasDown && this.spec.genre === "memory" && this.cards) {
        const c = this.cursor, C = this.memCols, N = this.cards.length;
        if (name === "left" && c % C > 0) this.cursor--; if (name === "right" && c % C < C - 1 && c + 1 < N) this.cursor++;
        if (name === "up" && c - C >= 0) this.cursor -= C; if (name === "down" && c + C < N) this.cursor += C;
        this.showCursor = true;
      }
      if (down && !wasDown && this.spec.genre === "whack") {
        const c = this.cursor;
        if (name === "left" && c % 3 > 0) this.cursor--; if (name === "right" && c % 3 < 2) this.cursor++;
        if (name === "up" && c > 2) this.cursor -= 3; if (name === "down" && c < 6) this.cursor += 3;
      }
    }
    _action() {
      const g = this.spec.genre;
      if (g === "runner") this._jump();
      else if (g === "shooter") this._fire();
      else if (g === "whack") { const h = this.holes[this.cursor]; this._whackAt(h.x, h.y - 10); }
      else if (g === "memory") this._flipCard(this.cursor);
      else if (g === "fly") this._flap();
    }
    _tap(x, y) {
      const g = this.spec.genre;
      if (g === "runner") this._jump();
      else if (g === "shooter") this._fire();
      else if (g === "whack") this._whackAt(x, y);
      else if (g === "fly") this._flap();
      else if (g === "memory") { const i = (this.cards || []).findIndex((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h); if (i >= 0) { this.cursor = i; this._flipCard(i); } }
    }

    // ── 업데이트 ──
    update(dt) {
      this.t += dt;
      if (this.hintT > 0) this.hintT -= dt;
      if (this.state === "ready") return;
      if (this.state === "win" || this.state === "lose") {
        this.endT += dt;
        this._updFx(dt);
        if (this.autoplay && this.endT > 2.2) this.reset();
        return;
      }
      const sp = this.spec;
      this.elapsed += dt;
      this.inv = Math.max(0, this.inv - dt); this.shakeT = Math.max(0, this.shakeT - dt); this.flashT = Math.max(0, this.flashT - dt);
      this.fireCd = Math.max(0, this.fireCd - dt);
      const acc = sp.accel ? 1 + Math.min(1.3, this.elapsed / 30) : 1;
      this.sf = SPEEDF[(sp.speed || 3) - 1] * acc;
      this.df = DENSF[(sp.density || 3) - 1] * (sp.more ? 1 + Math.min(1.6, this.elapsed / 20) : 1);
      if (this.autoplay) this._bot(dt);
      this["_" + sp.genre](dt);
      this._updFx(dt);
      // 이기고 지기
      if (sp.genre === "dodge") this.score = Math.floor(this.elapsed) + this.bonus;
      if (sp.lives > 0 && this.livesLeft <= 0) return this._end("lose");
      if (sp.goal > 0 && this.score >= sp.goal) return this._end("win");
      if (sp.timeLimit > 0 && this.elapsed >= sp.timeLimit) return this._end(sp.goal > 0 && this.score < sp.goal ? "lose" : "win");
      if (this.autoplay && !sp.timeLimit && !sp.goal && !sp.lives && this.elapsed > (sp.genre === "maze" || sp.genre === "memory" ? 90 : 30)) this.reset();
    }
    _end(r) {
      if (this.state !== "play") return;
      this.state = r; this.endT = 0;
      if (this.spec.sound && !this.autoplay) (r === "win" ? SFX.win : SFX.lose)();
      if (r === "win" && this.spec.effect) for (let i = 0; i < 40; i++) this._particle(W / 2, H / 2, ["#f472b6", "#facc15", "#60a5fa", "#4ade80"][i % 4], 260);
      if (this.opts.onEnd) this.opts.onEnd(r, this.score);
    }
    _good(o) {
      this.score += 1;
      if (this.spec.sound && !this.autoplay) SFX.good();
      this.fx.push({ kind: "text", x: o.x, y: o.y - 10, txt: "+1", c: "#16a34a", life: 0.8 });
      if (this.spec.effect) for (let i = 0; i < 12; i++) this._particle(o.x, o.y, ["#facc15", "#f472b6", "#60a5fa", "#fff"][i % 4], 150);
    }
    _hit(o) {
      if (this.inv > 0) return;
      const sp = this.spec;
      if (sp.lives > 0) this.livesLeft--; else { this.score = Math.max(0, this.score - 1); if (sp.genre === "dodge") this.bonus -= 1; }
      this.inv = 1.0; this.flashT = 0.25;
      if (sp.shake) this.shakeT = 0.35;
      if (sp.sound && !this.autoplay) SFX.bad();
      this.fx.push({ kind: "text", x: (o && o.x) || this.p.x, y: ((o && o.y) || this.p.y) - 14, txt: sp.lives > 0 ? "아야!" : "-1", c: "#dc2626", life: 0.9 });
    }
    _particle(x, y, c, sp) { const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * sp; this.fx.push({ kind: "p", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: 0.6 + Math.random() * 0.4 }); }
    _updFx(dt) { this.fx.forEach((f) => { f.life -= dt; if (f.kind === "p") { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; } else f.y -= 30 * dt; }); this.fx = this.fx.filter((f) => f.life > 0); }
    _pickItem(badProb) {
      const sp = this.spec;
      const bad = sp.bads.length && (!sp.goods.length || Math.random() < badProb);
      const list = bad ? sp.bads : sp.goods;
      if (!list.length) return null;
      return { ent: list[Math.floor(Math.random() * list.length)], bad: !!bad };
    }
    _moveH(dt) {
      const p = this.p, sp = 300 * (p.size > 50 ? 0.9 : 1);
      let vx = 0;
      if (this.keys.left) vx -= sp; if (this.keys.right) vx += sp;
      if (this.ptr.active && (this._ptrOk() || this.autoplay)) { const dx = this.ptr.x - p.x; vx = Math.max(-900, Math.min(900, dx * 12)); }
      p.x = Math.max(p.size / 2, Math.min(W - p.size / 2, p.x + vx * dt));
      if (vx) p.face = vx > 0 ? 1 : -1;
    }
    _fallSpawn(dt, base, badProb) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (base / this.df) * (0.7 + Math.random() * 0.6);
        const it = this._pickItem(badProb);
        if (it) this.objs.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: 95 * (0.85 + Math.random() * 0.3), ent: it.ent, bad: it.bad, rot: 0, vr: (Math.random() - 0.5) * 2 });
      }
    }
    _touch(o, extra) { const r = (this.p.size + this.isz) * 0.36 + (extra || 0); return Math.hypot(o.x - this.p.x, o.y - this.p.y) < r; }
    _catch(dt) {
      this._moveH(dt);
      this._fallSpawn(dt, 0.85, 0.32);
      this.objs.forEach((o) => { o.y += o.vy * this.sf * dt; o.rot += o.vr * dt; if (!o.dead && this._touch(o)) { o.dead = true; o.bad ? this._hit(o) : this._good(o); } if (o.y > H + 30) o.dead = true; });
      this.objs = this.objs.filter((o) => !o.dead);
    }
    _dodge(dt) {
      this._moveH(dt);
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (0.5 / this.df) * (0.7 + Math.random() * 0.6);
        const sp = this.spec;
        const list = sp.bads.length ? sp.bads : sp.goods;
        this.objs.push({ x: 15 + Math.random() * (W - 30), y: -20, vy: 120 * (0.8 + Math.random() * 0.5), ent: list[Math.floor(Math.random() * list.length)], bad: true, rot: 0, vr: (Math.random() - 0.5) * 3 });
      }
      if (this.spec.goods.length && this.spec.bads.length) {
        this.goodSpawnT -= dt;
        if (this.goodSpawnT <= 0) { this.goodSpawnT = 2.5 + Math.random() * 2; const g = this.spec.goods; this.objs.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: 90, ent: g[Math.floor(Math.random() * g.length)], bad: false, rot: 0, vr: 0 }); }
      }
      this.objs.forEach((o) => { o.y += o.vy * this.sf * dt; o.rot += o.vr * dt; if (!o.dead && this._touch(o, -4)) { o.dead = true; if (o.bad) this._hit(o); else { this.bonus += 3; this.fx.push({ kind: "text", x: o.x, y: o.y, txt: "+3", c: "#16a34a", life: 0.8 }); if (this.spec.sound && !this.autoplay) SFX.good(); if (this.spec.effect) for (let i = 0; i < 12; i++) this._particle(o.x, o.y, "#facc15", 150); } } if (o.y > H + 30) o.dead = true; });
      this.objs = this.objs.filter((o) => !o.dead);
    }
    _jump() { const p = this.p; if (p.onGround) { p.vy = -560; p.onGround = false; if (this.spec.sound && !this.autoplay) SFX.jump(); } }
    _runner(dt) {
      const p = this.p, sp = this.spec;
      if (this.keys.up) this._jump();
      p.vy += 1500 * dt; p.y += p.vy * dt;
      const gy = this.ground - p.size / 2;
      if (p.y >= gy) { p.y = gy; p.vy = 0; p.onGround = true; }
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (1.5 / Math.sqrt(this.df)) * (0.75 + Math.random() * 0.7) / Math.min(1.6, this.sf);
        if (sp.bads.length) { const e = sp.bads[Math.floor(Math.random() * sp.bads.length)]; this.objs.push({ x: W + 30, y: this.ground - this.isz / 2, ent: e, bad: true }); }
        if (sp.goods.length && Math.random() < 0.45) { const e = sp.goods[Math.floor(Math.random() * sp.goods.length)]; this.objs.push({ x: W + 30 + 60 + Math.random() * 60, y: this.ground - 110 - Math.random() * 40, ent: e, bad: false }); }
      }
      const vx = 220 * this.sf;
      this.objs.forEach((o) => {
        o.x -= vx * dt;
        if (!o.dead && this._touch(o, -6)) { o.dead = true; o.bad ? this._hit(o) : this._good(o); }
        if (o.bad && !o.passed && o.x < p.x - p.size / 2) { o.passed = true; if (!o.dead) { this.score += 1; this.fx.push({ kind: "text", x: o.x, y: o.y - 24, txt: "+1", c: "#16a34a", life: 0.6 }); } }
        if (o.x < -40) o.dead = true;
      });
      this.objs = this.objs.filter((o) => !o.dead || (o.bad && o.x > -40 && false));
      this.scroll = (this.scroll || 0) + vx * dt;
    }
    _fire() { if (this.fireCd > 0) return; this.fireCd = 0.22; this.shots.push({ x: this.p.x, y: this.p.y - this.p.size / 2 }); if (this.spec.sound && !this.autoplay) SFX.shoot(); }
    _shooter(dt) {
      this._moveH(dt);
      if (this.keys.action || (this.ptr.down && this._ptrOk())) this._fire();
      const sp = this.spec;
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (1.0 / this.df) * (0.7 + Math.random() * 0.6);
        const list = sp.bads.length ? sp.bads : sp.goods;
        if (list.length) this.objs.push({ x: 30 + Math.random() * (W - 60), y: -20, vy: 48 * (0.8 + Math.random() * 0.5), ent: list[Math.floor(Math.random() * list.length)], bad: true, ph: Math.random() * 6 });
      }
      this.shots.forEach((s) => { s.y -= 520 * dt; if (s.y < -10) s.dead = true; });
      this.objs.forEach((o) => {
        o.y += o.vy * this.sf * dt; o.x += Math.sin(this.t * 2 + o.ph) * 20 * dt;
        this.shots.forEach((s) => { if (!s.dead && !o.dead && Math.hypot(s.x - o.x, s.y - o.y) < this.isz * 0.6) { s.dead = true; o.dead = true; this._good(o); } });
        if (!o.dead && this._touch(o, -4)) { o.dead = true; this._hit(o); }
        if (!o.dead && o.y > H - 8) { o.dead = true; this._hit({ x: o.x, y: H - 30 }); }
      });
      this.objs = this.objs.filter((o) => !o.dead); this.shots = this.shots.filter((s) => !s.dead);
    }
    _whackAt(x, y) {
      let hit = null;
      this.objs.forEach((o) => { if (!o.dead && o.up > 0.4 && Math.hypot(o.x - x, o.y - 8 - y) < 46) hit = o; });
      this.fx.push({ kind: "hammer", x, y, life: 0.25 });
      if (hit) { hit.dead = true; hit.whacked = 0.3; if (hit.bad) this._hit(hit); else this._good(hit); }
    }
    _whack(dt) {
      const sp = this.spec;
      const maxUp = 1 + Math.floor((sp.density || 3) / 2) + (sp.more ? Math.floor(this.elapsed / 15) : 0);
      this.spawnT -= dt;
      const live = this.objs.filter((o) => !o.dead).length;
      if (this.spawnT <= 0 && live < maxUp) {
        this.spawnT = (0.75 / this.df) * (0.6 + Math.random() * 0.8);
        const free = this.holes.map((h, i) => i).filter((i) => !this.objs.some((o) => o.hole === i));
        if (free.length) {
          const i = free[Math.floor(Math.random() * free.length)];
          const it = this._pickItem(0.25);
          if (it) this.objs.push({ hole: i, x: this.holes[i].x, y: this.holes[i].y, ent: it.ent, bad: it.bad, age: 0, dur: 1.5 / this.sf, up: 0 });
        }
      }
      this.objs.forEach((o) => { o.age += dt; o.up = o.dead ? Math.max(0, o.up - dt * 5) : o.age < 0.15 ? o.age / 0.15 : o.age > o.dur - 0.15 ? Math.max(0, (o.dur - o.age) / 0.15) : 1; if (o.age > o.dur) o.gone = true; if (o.dead && o.up <= 0) o.gone = true; });
      this.objs = this.objs.filter((o) => !o.gone);
    }
    _initCollect() {
      const sp = this.spec;
      this.objs = [];
      const n = 3 + (sp.density || 3);
      for (let i = 0; i < n; i++) this._spawnGood();
      this.enemies = [];
      if (sp.bads.length) for (let i = 0; i < (sp.enemyCount || 2); i++) this.enemies.push(this._enemyAt(i));
    }
    _spawnGood() {
      const sp = this.spec; if (!sp.goods.length) return;
      let x, y, k = 0;
      do { x = 30 + Math.random() * (W - 60); y = 60 + Math.random() * (H - 90); k++; } while (k < 20 && Math.hypot(x - this.p.x, y - this.p.y) < 90);
      this.objs.push({ x, y, ent: sp.goods[Math.floor(Math.random() * sp.goods.length)], bad: false, ph: Math.random() * 6 });
    }
    _enemyAt(i) {
      const corners = [[30, 60], [W - 30, 60], [30, H - 30], [W - 30, H - 30], [W / 2, 60], [W / 2, H - 30], [30, H / 2], [W - 30, H / 2]];
      let best = corners[i % corners.length];
      if (i < 0) best = corners.slice().sort((a, b) => Math.hypot(b[0] - this.p.x, b[1] - this.p.y) - Math.hypot(a[0] - this.p.x, a[1] - this.p.y))[0];
      const sp = this.spec;
      return { x: best[0], y: best[1], ent: sp.bads[Math.abs(i) % sp.bads.length], wob: Math.random() * 6 };
    }
    _collect(dt) {
      const p = this.p, spd = 190;
      let vx = 0, vy = 0;
      if (this.keys.left) vx -= 1; if (this.keys.right) vx += 1; if (this.keys.up) vy -= 1; if (this.keys.down) vy += 1;
      if ((this.ptr.down || (this.ptr.active && this.ptr.type === "mouse" && false)) && this._ptrOk()) { const dx = this.ptr.x - p.x, dy = this.ptr.y - p.y, d = Math.hypot(dx, dy); if (d > 6) { vx = dx / d; vy = dy / d; } }
      if (this.autoplay && this.botV) { vx = this.botV.x; vy = this.botV.y; }
      const m = Math.hypot(vx, vy) || 1;
      p.x = Math.max(p.size / 2, Math.min(W - p.size / 2, p.x + (vx / m) * spd * dt * (vx || vy ? 1 : 0)));
      p.y = Math.max(40 + p.size / 2, Math.min(H - p.size / 2, p.y + (vy / m) * spd * dt * (vx || vy ? 1 : 0)));
      if (vx) p.face = vx > 0 ? 1 : -1;
      this.objs.forEach((o) => { if (!o.dead && this._touch(o)) { o.dead = true; this._good(o); } });
      const eaten = this.objs.filter((o) => o.dead).length;
      this.objs = this.objs.filter((o) => !o.dead);
      for (let i = 0; i < eaten; i++) this._spawnGood();
      const es = 62 * this.sf;
      (this.enemies || []).forEach((e) => {
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * es * dt + Math.sin(this.t * 3 + e.wob) * 18 * dt;
        e.y += (dy / d) * es * dt + Math.cos(this.t * 2.5 + e.wob) * 18 * dt;
        if (this.inv <= 0 && d < (p.size + this.isz) * 0.36) { this._hit(e); const n = this._enemyAt(-1); e.x = n.x; e.y = n.y; }
      });
    }

    // ── 미로 게임 ──
    _initMaze() {
      const sp = this.spec, [cw, ch] = { S: [6, 4], M: [8, 5], L: [11, 7] }[sp.mazeSize || "M"] || [8, 5];
      const TW = 2 * cw + 1, TH = 2 * ch + 1;
      const tile = Math.floor(Math.min((W - 16) / TW, (H - 52) / TH));
      const ox = Math.floor((W - tile * TW) / 2), oy = 44 + Math.floor((H - 48 - tile * TH) / 2);
      const g = []; for (let y = 0; y < TH; y++) { g.push([]); for (let x = 0; x < TW; x++) g[y].push(1); }
      const seen = {}, stack = [[0, 0]]; seen["0,0"] = 1; g[1][1] = 0;
      while (stack.length) {
        const [cx, cy] = stack[stack.length - 1];
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !seen[x + "," + y]);
        if (!nb.length) { stack.pop(); continue; }
        const [nx, ny, dx, dy] = nb[Math.floor(Math.random() * nb.length)];
        seen[nx + "," + ny] = 1; g[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0; g[ny * 2 + 1][nx * 2 + 1] = 0; stack.push([nx, ny]);
      }
      // 막다른 길만 있으면 술래를 피할 곳이 없어서 벽을 조금 뚫음
      for (let k = 0; k < Math.floor((cw * ch) / 5); k++) { const x = 1 + Math.floor(Math.random() * (TW - 2)), y = 1 + Math.floor(Math.random() * (TH - 2)); if ((x % 2) !== (y % 2)) g[y][x] = 0; }
      this.mz = { g, TW, TH, tile, ox, oy };
      this.p.size = tile * 0.9; this.isz = tile * 0.78;
      this.mp = { x: 1, y: 1, tx: 1, ty: 1 };
      this.exit = { tx: TW - 2, ty: TH - 2, ent: sp.goods[0] };
      const open = []; for (let y = 1; y < TH - 1; y++) for (let x = 1; x < TW - 1; x++) if (!g[y][x] && !(x === 1 && y === 1) && !(x === TW - 2 && y === TH - 2)) open.push([x, y]);
      const extra = sp.goods.slice(1);
      this.objs = [];
      if (extra.length) for (let i = 0; i < 1 + (sp.density || 3); i++) { const [x, y] = open.splice(Math.floor(Math.random() * open.length), 1)[0] || [1, 1]; this.objs.push({ tx: x, ty: y, ent: extra[i % extra.length], bad: false }); }
      this.enemies = [];
      const far = open.filter(([x, y]) => x + y > (TW + TH) / 2);
      if (sp.bads.length) for (let i = 0; i < (sp.enemyCount || 2); i++) { const [x, y] = far[Math.floor(Math.random() * far.length)] || [TW - 2, 1]; this.enemies.push({ x, y, tx: x, ty: y, dx: 0, dy: 0, ent: sp.bads[i % sp.bads.length], wob: Math.random() * 6 }); }
      this._mzPix();
    }
    _mzOpen(x, y) { const m = this.mz; return x >= 0 && y >= 0 && x < m.TW && y < m.TH && !m.g[y][x]; }
    _mzPix() { const m = this.mz; this.p.x = m.ox + (this.mp.x + 0.5) * m.tile; this.p.y = m.oy + (this.mp.y + 0.5) * m.tile; this.objs.forEach((o) => { o.x = m.ox + (o.tx + 0.5) * m.tile; o.y = m.oy + (o.ty + 0.5) * m.tile; }); }
    _maze(dt) {
      const m = this.mz, mp = this.mp, sp = this.spec;
      const spd = Math.max(4, Math.min(10, 6.5 * this.sf));
      if (mp.x === mp.tx && mp.y === mp.ty) {
        let dx = 0, dy = 0;
        if (this.keys.left) dx = -1; else if (this.keys.right) dx = 1; else if (this.keys.up) dy = -1; else if (this.keys.down) dy = 1;
        if (this.ptr.down && this._ptrOk() && !this.autoplay) { const ddx = this.ptr.x - this.p.x, ddy = this.ptr.y - this.p.y; if (Math.hypot(ddx, ddy) > m.tile * 0.4) { if (Math.abs(ddx) > Math.abs(ddy)) { dx = Math.sign(ddx); dy = 0; } else { dy = Math.sign(ddy); dx = 0; } if (!this._mzOpen(mp.x + dx, mp.y + dy)) { const alt = Math.abs(ddx) > Math.abs(ddy) ? [0, Math.sign(ddy)] : [Math.sign(ddx), 0]; if (Math.abs(alt[0]) + Math.abs(alt[1]) && this._mzOpen(mp.x + alt[0], mp.y + alt[1])) { dx = alt[0]; dy = alt[1]; } } } }
        if (this.autoplay && this.botDir) { dx = this.botDir[0]; dy = this.botDir[1]; }
        if ((dx || dy) && this._mzOpen(mp.x + dx, mp.y + dy)) { mp.tx = mp.x + dx; mp.ty = mp.y + dy; if (dx) this.p.face = dx; }
      }
      const step = spd * dt;
      if (mp.x !== mp.tx) mp.x = Math.abs(mp.tx - mp.x) <= step ? mp.tx : mp.x + Math.sign(mp.tx - mp.x) * step;
      if (mp.y !== mp.ty) mp.y = Math.abs(mp.ty - mp.y) <= step ? mp.ty : mp.y + Math.sign(mp.ty - mp.y) * step;
      this._mzPix();
      this.objs.forEach((o) => { if (!o.dead && Math.hypot(o.tx - mp.x, o.ty - mp.y) < 0.5) { o.dead = true; this._good(o); } });
      this.objs = this.objs.filter((o) => !o.dead);
      const es = Math.max(1.2, Math.min(5, 2.4 * this.sf));
      this.enemies.forEach((e) => {
        if (e.x === e.tx && e.y === e.ty) {
          let dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => this._mzOpen(e.x + dx, e.y + dy));
          const fwd = dirs.filter(([dx, dy]) => !(dx === -e.dx && dy === -e.dy));
          if (fwd.length) dirs = fwd;
          const d = dirs[Math.floor(Math.random() * dirs.length)] || [0, 0];
          e.dx = d[0]; e.dy = d[1]; e.tx = e.x + d[0]; e.ty = e.y + d[1];
        }
        const st = es * dt;
        if (e.x !== e.tx) e.x = Math.abs(e.tx - e.x) <= st ? e.tx : e.x + Math.sign(e.tx - e.x) * st;
        if (e.y !== e.ty) e.y = Math.abs(e.ty - e.y) <= st ? e.ty : e.y + Math.sign(e.ty - e.y) * st;
        e.px = m.ox + (e.x + 0.5) * m.tile; e.py = m.oy + (e.y + 0.5) * m.tile;
        if (this.inv <= 0 && Math.hypot(e.x - mp.x, e.y - mp.y) < 0.6) {
          this._hit({ x: e.px, y: e.py });
          if (!sp.lives) { mp.x = mp.tx = 1; mp.y = mp.ty = 1; this._mzPix(); this._hint("술래에게 잡혀서 처음 자리로 돌아갔어요!"); }
        }
      });
      if (Math.abs(mp.x - this.exit.tx) < 0.3 && Math.abs(mp.y - this.exit.ty) < 0.3) { this.score += 5; if (this.spec.sound && !this.autoplay) SFX.good(); this._end("win"); }
    }
    _mazeBot() {
      const m = this.mz, mp = this.mp;
      if (mp.x !== mp.tx || mp.y !== mp.ty) return;
      const goals = this.objs.map((o) => [o.tx, o.ty]).concat([[this.exit.tx, this.exit.ty]]);
      const prev = {}, q = [[mp.x, mp.y]]; prev[mp.x + "," + mp.y] = null; let hit = null;
      while (q.length && !hit) { const [x, y] = q.shift(); if (goals.some(([gx, gy]) => gx === x && gy === y) && !(x === mp.x && y === mp.y)) { hit = [x, y]; break; } [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const k = (x + dx) + "," + (y + dy); if (this._mzOpen(x + dx, y + dy) && !(k in prev)) { prev[k] = [x, y]; q.push([x + dx, y + dy]); } }); }
      if (!hit) { this.botDir = null; return; }
      let cur = hit; while (prev[cur[0] + "," + cur[1]] && !(prev[cur[0] + "," + cur[1]][0] === mp.x && prev[cur[0] + "," + cur[1]][1] === mp.y)) cur = prev[cur[0] + "," + cur[1]];
      const dir = [cur[0] - mp.x, cur[1] - mp.y];
      const danger = (this.enemies || []).some((e) => Math.hypot(e.x - cur[0], e.y - cur[1]) < 1.3);
      this.botDir = danger && Math.random() < 0.85 ? null : dir;
    }
    _drawMaze(ctx) {
      const m = this.mz, sp = this.spec, st = BG_STYLE[sp.bg] || BG_STYLE.plain;
      ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(m.ox, m.oy, m.TW * m.tile, m.TH * m.tile);
      const wall = sp.bg === "plain" && sp.bgColor ? shade(colorHex(sp.bgColor), -0.45) : shade(st.ground, -0.15);
      ctx.fillStyle = wall;
      for (let y = 0; y < m.TH; y++) for (let x = 0; x < m.TW; x++) if (m.g[y][x]) ctx.fillRect(m.ox + x * m.tile, m.oy + y * m.tile, m.tile + 0.5, m.tile + 0.5);
      const ex = m.ox + (this.exit.tx + 0.5) * m.tile, ey = m.oy + (this.exit.ty + 0.5) * m.tile;
      ctx.fillStyle = \`rgba(250,204,21,\${0.35 + 0.25 * Math.sin(this.t * 5)})\`; ctx.beginPath(); ctx.arc(ex, ey, m.tile * 0.65, 0, Math.PI * 2); ctx.fill();
      drawEnt(ctx, this.exit.ent, ex, ey, m.tile * 0.85, 0);
      ctx.fillStyle = "rgba(34,197,94,.35)"; ctx.fillRect(m.ox + m.tile, m.oy + m.tile, m.tile, m.tile);
      (this.enemies || []).forEach((e) => drawEnt(ctx, e.ent, e.px || 0, e.py || 0, m.tile * 0.85, Math.sin(this.t * 4 + e.wob) * 0.12));
    }

    // ── 짝 맞추기 게임 ──
    _initMemory() {
      const sp = this.spec;
      const faces = sp.goods.slice(0, sp.pairs || 6);
      const cards = [];
      faces.forEach((e) => { const key = e.key + "|" + (e.color || ""); cards.push({ ent: e, key }, { ent: e, key }); });
      sp.bads.slice(0, 2).forEach((e) => cards.push({ ent: e, key: "bad|" + e.key, bad: true }));
      for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
      const n = cards.length, cols = Math.min(6, Math.max(2, Math.ceil(Math.sqrt(n * 1.5)))), rows = Math.ceil(n / cols);
      const gap = 8, top = 48, aw = W - 24, ah = H - top - 10;
      let cw = (aw - gap * (cols - 1)) / cols, chh = (ah - gap * (rows - 1)) / rows;
      cw = Math.min(cw, chh * 0.85); chh = Math.min(chh, cw / 0.75);
      const ox = (W - (cw * cols + gap * (cols - 1))) / 2, oy = top + (ah - (chh * rows + gap * (rows - 1))) / 2;
      cards.forEach((c, i) => { c.x = ox + (i % cols) * (cw + gap); c.y = oy + Math.floor(i / cols) * (chh + gap); c.w = cw; c.h = chh; c.open = false; c.matched = false; c.flip = 0; });
      this.cards = cards; this.memCols = cols; this.opened = []; this.lock = 0; this.cursor = 0; this.seen = {}; this.showCursor = false;
    }
    _flipCard(i) {
      const c = this.cards && this.cards[i];
      if (!c || this.lock > 0 || c.open || c.matched || this.state !== "play") return;
      c.open = true;
      if (this.spec.sound && !this.autoplay) beep(660, 0.05, "triangle", 0.05);
      (this.seen[c.key] = this.seen[c.key] || []).includes(i) || this.seen[c.key].push(i);
      const pos = { x: c.x + c.w / 2, y: c.y + c.h / 2 };
      if (c.bad) { c.matched = true; c.trap = true; this.inv = 0; this._hit(pos); return; }
      this.opened.push(i);
      if (this.opened.length === 2) {
        const [a, b] = this.opened.map((k) => this.cards[k]);
        if (a.key === b.key) { a.matched = b.matched = true; this.opened = []; this._good({ x: b.x + b.w / 2, y: b.y + b.h / 2 }); if (this.cards.every((k) => k.matched || k.bad)) this._end("win"); }
        else { this.lock = 0.85; this.missPos = pos; }
      }
    }
    _memory(dt) {
      (this.cards || []).forEach((c) => { c.flip = Math.max(0, Math.min(1, c.flip + (c.open || c.matched ? 1 : -1) * dt * 7)); });
      if (this.lock > 0) {
        this.lock -= dt;
        if (this.lock <= 0) {
          this.opened.forEach((k) => (this.cards[k].open = false)); this.opened = [];
          if (this.spec.lives > 0) { this.inv = 0; this._hit(this.missPos); }
        }
      }
    }
    _memoryBot() {
      if (this.lock > 0) return;
      this.botT -= 1 / 60;
      if (this.botT > 0) return;
      this.botT = 0.55;
      const C = this.cards, avail = (i) => !C[i].open && !C[i].matched;
      const pairOf = (key, not) => (this.seen[key] || []).find((i) => i !== not && avail(i));
      let pickI = -1;
      if (this.opened.length === 1) { const f = C[this.opened[0]]; const k = pairOf(f.key, this.opened[0]); if (k != null && Math.random() < 0.85) pickI = k; }
      else { for (const key in this.seen) { const l = (this.seen[key] || []).filter(avail); if (!key.startsWith("bad") && l.length >= 2) { pickI = l[0]; break; } } }
      if (pickI < 0) {
        const seenSet = new Set([].concat(...Object.values(this.seen)));
        const unknown = C.map((c, i) => i).filter((i) => avail(i) && !seenSet.has(i));
        const any = C.map((c, i) => i).filter((i) => avail(i) && !(C[i].bad && seenSet.has(i)));
        const list = unknown.length ? unknown : any;
        if (list.length) pickI = list[Math.floor(Math.random() * list.length)];
      }
      if (pickI >= 0) this._flipCard(pickI);
    }
    _drawMemory(ctx) {
      const sp = this.spec;
      (this.cards || []).forEach((c, i) => {
        const sx = Math.abs(Math.cos(c.flip * Math.PI)) || 0.02, face = c.flip > 0.5;
        ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.scale(sx, 1);
        const r = Math.min(10, c.w * 0.15);
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-c.w / 2, -c.h / 2, c.w, c.h, r); else ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h);
        if (face) {
          ctx.fillStyle = c.trap ? "#fee2e2" : c.matched ? "#dcfce7" : "#ffffff"; ctx.fill();
          ctx.strokeStyle = c.trap ? "#ef4444" : c.matched ? "#22c55e" : "#c4b5fd"; ctx.lineWidth = 3; ctx.stroke();
          ctx.globalAlpha = c.matched && !c.trap ? 0.75 : 1;
          drawEnt(ctx, c.ent, 0, 0, Math.min(c.w, c.h) * 0.62, 0); ctx.globalAlpha = 1;
        } else {
          const gr = ctx.createLinearGradient(0, -c.h / 2, 0, c.h / 2); gr.addColorStop(0, "#8b7cf6"); gr.addColorStop(1, "#5b49d6");
          ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.font = \`900 \${Math.round(c.h * 0.36)}px \${KFONT}\`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", 0, 2); ctx.textBaseline = "alphabetic";
        }
        ctx.restore();
        if (!this.autoplay && this.showCursor && this.cursor === i) { ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4; ctx.strokeRect(c.x - 3, c.y - 3, c.w + 6, c.h + 6); }
      });
    }

    // ── 날기 게임 ──
    _flap() { if (this.state !== "play") return; this.p.vy = -310; if (this.spec.sound && !this.autoplay) SFX.jump(); }
    _fly(dt) {
      const p = this.p, sp = this.spec;
      p.vy = Math.min(420, p.vy + 820 * dt); p.y += p.vy * dt;
      if (p.y < 44 + p.size / 2) { p.y = 44 + p.size / 2; p.vy = Math.max(0, p.vy); }
      if (p.y > H - p.size / 2) { p.y = H - p.size / 2; p.vy = 0; }
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (1.3 / Math.sqrt(this.df)) * (0.7 + Math.random() * 0.6) / Math.min(1.6, this.sf);
        if (sp.bads.length) { const e = sp.bads[Math.floor(Math.random() * sp.bads.length)]; this.objs.push({ x: W + 30, y: 70 + Math.random() * (H - 100), ent: e, bad: true, ph: Math.random() * 6 }); }
        if (sp.goods.length && Math.random() < 0.4) { const e = sp.goods[Math.floor(Math.random() * sp.goods.length)]; this.objs.push({ x: W + 90, y: 70 + Math.random() * (H - 100), ent: e, bad: false, ph: 0 }); }
      }
      const vx = 175 * this.sf;
      this.objs.forEach((o) => {
        o.x -= vx * dt; if (o.bad) o.y += Math.sin(this.t * 2 + o.ph) * 14 * dt;
        if (!o.dead && this._touch(o, -6)) { o.dead = true; o.bad ? this._hit(o) : this._good(o); }
        if (o.bad && !o.passed && o.x < p.x - p.size / 2) { o.passed = true; if (!o.dead) { this.score += 1; this.fx.push({ kind: "text", x: o.x, y: o.y - 24, txt: "+1", c: "#16a34a", life: 0.6 }); } }
        if (o.x < -40) o.dead = true;
      });
      this.objs = this.objs.filter((o) => !o.dead);
    }
    _flyBot() {
      const p = this.p;
      this.botT -= 1 / 60;
      const ahead = this.objs.filter((o) => o.x > p.x - 20 && o.x < p.x + 220).sort((a, b) => a.x - b.x);
      let aim = H / 2;
      const bad = ahead.find((o) => o.bad), good = ahead.find((o) => !o.bad);
      if (good && (!bad || good.x < bad.x)) aim = good.y;
      else if (bad) aim = bad.y > H / 2 ? bad.y - 95 : bad.y + 95;
      if (p.y > aim + 6 && p.vy > -40 && this.botT <= 0) { this._flap(); this.botT = 0.16; }
    }

    // ── 자동 플레이(미리보기용 컴퓨터) ──
    _bot(dt) {
      const g = this.spec.genre, p = this.p;
      this.botT -= dt;
      this.ptr.active = false; this.ptr.down = false;
      const goTo = (x) => { this.ptr.active = true; this.ptr.x = x; this.ptr.forceOk = true; };
      if (g === "catch" || g === "dodge" || g === "shooter") {
        let tx = p.x;
        if (g === "catch") {
          const goods = this.objs.filter((o) => !o.bad && o.y < p.y).sort((a, b) => b.y - a.y);
          if (goods[0]) tx = goods[0].x;
          const danger = this.objs.filter((o) => o.bad && o.y > p.y - 140 && o.y < p.y && Math.abs(o.x - tx) < 40);
          if (danger.length) tx = danger[0].x + (tx > danger[0].x ? 60 : -60);
        } else if (g === "dodge") {
          let best = p.x, bs = -1e9;
          for (let x = 30; x <= W - 30; x += 30) {
            let s = -Math.abs(x - p.x) * 0.3;
            this.objs.forEach((o) => { if (o.y < p.y && o.y > p.y - 200) { const dd = Math.abs(o.x - x); if (dd < 50) s -= o.bad ? (200 - (p.y - o.y)) * 2 : -60; } });
            if (s > bs) { bs = s; best = x; }
          }
          tx = best;
        } else {
          const t = this.objs.slice().sort((a, b) => b.y - a.y)[0];
          if (t) { tx = t.x; if (Math.abs(t.x - p.x) < 18 && this.botT <= 0) { this._fire(); this.botT = 0.3; } }
        }
        goTo(Math.max(20, Math.min(W - 20, tx)));
        this._moveHBot(dt);
      } else if (g === "runner") {
        const o = this.objs.find((o) => o.bad && !o.passed && o.x > p.x && o.x - p.x < 70 + 40 * this.sf);
        if (o && p.onGround && Math.random() < 0.9) this._jump();
      } else if (g === "maze") { this._mazeBot();
      } else if (g === "memory") { this._memoryBot();
      } else if (g === "fly") { this._flyBot();
      } else if (g === "whack") {
        this.objs.forEach((o) => { if (!o.dead && !o.bad && o.up >= 1 && o.age > 0.35 && !o.tried) { o.tried = true; if (Math.random() < 0.85) this._whackAt(o.x, o.y - 8); } });
      } else if (g === "collect") {
        let tx = W / 2, ty = H / 2;
        const tgt = this.objs.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        if (tgt) { tx = tgt.x; ty = tgt.y; }
        let vx = tx - p.x, vy = ty - p.y; const d = Math.hypot(vx, vy) || 1; vx /= d; vy /= d;
        (this.enemies || []).forEach((e) => { const ex = p.x - e.x, ey = p.y - e.y, ed = Math.hypot(ex, ey) || 1; if (ed < 100) { vx += (ex / ed) * (100 - ed) / 40; vy += (ey / ed) * (100 - ed) / 40; } });
        this.botV = { x: vx, y: vy };
      }
    }
    _moveHBot(dt) { /* _moveH 가 ptr 로 처리함 */ }

    // ── 그리기 ──
    draw() {
      const ctx = this.ctx, sp = this.spec, p = this.p;
      ctx.save();
      if (this.shakeT > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      drawBg(this);
      const g = sp.genre;
      if (g === "runner") {
        const st = BG_STYLE[sp.bg] || BG_STYLE.plain;
        ctx.fillStyle = sp.bg === "plain" && sp.bgColor ? shade(colorHex(sp.bgColor), -0.35) : st.ground;
        ctx.fillRect(0, this.ground, W, H - this.ground);
        ctx.fillStyle = "rgba(0,0,0,.12)";
        const off = (this.scroll || 0) % 40;
        for (let x = -off; x < W; x += 40) ctx.fillRect(x, this.ground + 10, 20, 4);
      }
      if (g === "maze") this._drawMaze(ctx);
      if (g === "memory") this._drawMemory(ctx);
      if (g === "whack") {
        this.holes.forEach((h, i) => {
          ctx.fillStyle = "rgba(60,35,20,.85)"; ctx.beginPath(); ctx.ellipse(h.x, h.y + 22, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
          if (!this.autoplay && this._keysOk() && this.cursor === i && sp.control === "keys") { ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(h.x, h.y + 22, 52, 18, 0, 0, Math.PI * 2); ctx.stroke(); }
        });
        this.objs.forEach((o) => {
          const h = this.holes[o.hole];
          ctx.save(); ctx.beginPath(); ctx.rect(h.x - 60, h.y - 70, 120, 92); ctx.clip();
          drawEnt(ctx, o.ent, o.x, h.y + 22 - o.up * 40, this.isz * 1.25, o.dead ? 0.4 : 0);
          ctx.restore();
          ctx.fillStyle = "rgba(60,35,20,1)"; ctx.beginPath(); ctx.ellipse(h.x, h.y + 26, 46, 8, 0, 0, Math.PI); ctx.fill();
        });
      } else if (g !== "memory") {
        this.objs.forEach((o) => drawEnt(ctx, o.ent, o.x, o.y, this.isz, o.rot || 0));
      }
      if (g === "collect") (this.enemies || []).forEach((e) => drawEnt(ctx, e.ent, e.x, e.y, this.isz * 1.1, Math.sin(this.t * 4 + e.wob) * 0.12));
      this.shots.forEach((s) => { ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      // 주인공
      if (g !== "whack" && g !== "memory") {
        if (!(this.inv > 0 && Math.floor(this.t * 12) % 2 === 0)) {
          ctx.save();
          if (p.face < 0 && !(sp.player.pic || "").startsWith("shape:")) { ctx.translate(p.x, 0); ctx.scale(-1, 1); ctx.translate(-p.x, 0); }
          drawEnt(ctx, sp.player, p.x, p.y + (g === "runner" || g === "fly" || g === "maze" ? 0 : Math.sin(this.t * 6) * 1.5), p.size, g === "fly" ? Math.max(-0.5, Math.min(0.6, p.vy / 700)) * p.face : 0);
          ctx.restore();
        }
      } else if (g === "whack" && !this.autoplay && sp.control !== "keys" && this.ptr.active) {
        drawEnt(ctx, sp.player, this.ptr.x + 14, this.ptr.y - 14, 34, -0.4);
      }
      // 효과
      this.fx.forEach((f) => {
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
        if (f.kind === "p") { ctx.fillStyle = f.c; ctx.fillRect(f.x - 2.5, f.y - 2.5, 5, 5); }
        else if (f.kind === "text") { ctx.fillStyle = f.c; ctx.font = \`900 20px \${KFONT}\`; ctx.textAlign = "center"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.strokeText(f.txt, f.x, f.y); ctx.fillText(f.txt, f.x, f.y); }
        else if (f.kind === "hammer") { drawEnt(ctx, sp.player, f.x + 10, f.y - 10, 40, -0.9 + (0.25 - f.life) * 4); }
        ctx.globalAlpha = 1;
      });
      if (this.flashT > 0) { ctx.fillStyle = \`rgba(239,68,68,\${this.flashT})\`; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
      this._hud();
      if (this.state === "ready") this._overlayReady();
      if (this.state === "win" || this.state === "lose") this._overlayEnd();
      if (this.hintT > 0 && this.hint) this._toast(this.hint);
      if (this.autoplay) { this._pill(W - 76, H - 26, 70, 20, "rgba(0,0,0,.45)"); ctx.fillStyle = "#fff"; ctx.font = \`700 11px \${KFONT}\`; ctx.textAlign = "center"; ctx.fillText("🤖 자동 시범", W - 41, H - 12); }
    }
    _pill(x, y, w, h, c) { const ctx = this.ctx; ctx.fillStyle = c; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h); ctx.fill(); }
    _hud() {
      const ctx = this.ctx, sp = this.spec;
      ctx.textBaseline = "middle";
      // 점수
      const scoreTxt = sp.genre === "memory" ? \`🃏 \${Math.max(0, this.score)} / \${sp.pairs}\` : sp.goal > 0 ? \`⭐ \${Math.max(0, this.score)} / \${sp.goal}\` : \`⭐ \${Math.max(0, this.score)}\`;
      this._pill(8, 8, 96 + (sp.goal > 0 || sp.genre === "memory" ? 28 : 0), 28, "rgba(255,255,255,.85)");
      ctx.fillStyle = "#1f2937"; ctx.font = \`800 15px \${KFONT}\`; ctx.textAlign = "left"; ctx.fillText(scoreTxt, 18, 23);
      let x = W - 8;
      if (sp.timeLimit > 0) {
        const left = Math.max(0, Math.ceil(sp.timeLimit - this.elapsed));
        this._pill(x - 70, 8, 70, 28, left <= 5 && this.state === "play" ? "rgba(254,202,202,.95)" : "rgba(255,255,255,.85)");
        ctx.fillStyle = "#1f2937"; ctx.textAlign = "center"; ctx.fillText(\`⏱ \${left}\`, x - 35, 23); x -= 78;
      }
      if (sp.lives > 0) {
        const n = Math.max(0, this.livesLeft);
        const txt = sp.lives <= 5 ? "❤️".repeat(n) + "🤍".repeat(Math.max(0, sp.lives - n)) : \`❤️ × \${n}\`;
        const w = sp.lives <= 5 ? 16 + sp.lives * 19 : 70;
        this._pill(x - w, 8, w, 28, "rgba(255,255,255,.85)");
        ctx.font = \`14px \${EMOJI_FONT}\`; ctx.textAlign = "center"; ctx.fillText(txt, x - w / 2, 23); x -= w + 8;
      }
      if (!sp.timeLimit && !sp.lives && !sp.goal && this.state === "play" && sp.genre !== "maze" && sp.genre !== "memory") {
        this._pill(8, H - 30, 168, 22, "rgba(0,0,0,.45)");
        ctx.fillStyle = "#fff"; ctx.font = \`700 11px \${KFONT}\`; ctx.textAlign = "left"; ctx.fillText("♾ 끝나는 규칙이 없는 게임이에요", 16, H - 19);
      }
      ctx.textBaseline = "alphabetic";
    }
    _wrap(text, x, y, maxW, lh) {
      const ctx = this.ctx; const words = String(text).split(" "); let line = "", yy = y;
      words.forEach((w) => { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; });
      if (line) ctx.fillText(line, x, yy);
      return yy;
    }
    controlsText() {
      const sp = this.spec, g = sp.genre, c = sp.control;
      const K = c === "keys", P = c === "pointer";
      const mv = K ? "← → 방향키로 움직여요" : P ? "화면을 끌어서(마우스로) 움직여요" : "← → 방향키 또는 화면을 끌어서 움직여요";
      if (g === "catch" || g === "dodge") return mv;
      if (g === "shooter") return mv + " · " + (K ? "스페이스로 쏘기" : P ? "누르면 쏘기" : "스페이스나 화면 누르기로 쏘기");
      if (g === "runner") return K ? "스페이스·↑ 키로 점프" : P ? "화면을 눌러서 점프" : "스페이스·↑ 키 또는 화면을 눌러 점프";
      if (g === "whack") return K ? "방향키로 고르고 스페이스로 뿅!" : P ? "튀어나온 것을 눌러요" : "튀어나온 것을 누르거나, 방향키+스페이스";
      if (g === "maze") return K ? "방향키로 한 칸씩 움직여 출구로!" : P ? "가고 싶은 쪽 화면을 누르고 있어요" : "방향키 또는 가고 싶은 쪽 화면을 눌러요";
      if (g === "memory") return K ? "방향키로 고르고 스페이스로 뒤집어요" : P ? "카드를 눌러서 뒤집어요" : "카드를 누르거나, 방향키+스페이스로 뒤집어요";
      if (g === "fly") return K ? "스페이스·↑ 키를 누를 때마다 날아올라요" : P ? "화면을 누를 때마다 날아올라요" : "스페이스·↑ 키나 화면을 눌러 날아올라요";
      if (g === "collect") return K ? "방향키로 위아래·좌우 이동" : P ? "가고 싶은 곳을 누르고 있어요" : "방향키 또는 가고 싶은 곳을 눌러 이동";
      return "";
    }
    rulesText() {
      const sp = this.spec, R = window.LEX.ROLE_LABELS[sp.genre];
      const a = [];
      if (sp.goods.length && sp.genre !== "shooter") a.push(\`\${R.goods}: \${sp.goods.map((e) => V().pic(e)).join(" ")}\`);
      if (sp.bads.length) a.push(\`\${R.bads}: \${sp.bads.map((e) => V().pic(e)).join(" ")}\`);
      const r = [];
      if (sp.timeLimit) r.push(\`⏱ \${sp.timeLimit}초\`);
      if (sp.lives) r.push(\`❤️ 목숨 \${sp.lives}\`);
      if (sp.goal) r.push(\`🎯 \${sp.goal}점이면 성공\`);
      if (sp.genre === "maze") r.unshift("🚪 목표에 닿으면 성공");
      if (sp.genre === "memory") r.unshift(\`🃏 \${sp.pairs}쌍을 다 찾으면 성공\`);
      return { things: a.join("   "), rules: r.length ? r.join(" · ") : "♾ 끝나는 규칙 없음" };
    }
    _overlayReady() {
      const ctx = this.ctx, sp = this.spec;
      ctx.fillStyle = "rgba(15,23,42,.62)"; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.font = \`900 26px \${KFONT}\`; ctx.fillText(sp.title, W / 2, 92);
      ctx.font = \`46px \${EMOJI_FONT}\`;
      drawEnt(ctx, sp.player, W / 2, 140, 54, 0);
      const rt = this.rulesText();
      ctx.font = \`700 15px \${KFONT}\`; ctx.fillStyle = "#e0e7ff";
      this._wrap(rt.things, W / 2, 196, 420, 20);
      ctx.fillStyle = "#fde68a"; ctx.fillText(rt.rules, W / 2, 226);
      ctx.fillStyle = "#fff"; ctx.font = \`600 13px \${KFONT}\`; this._wrap("🎮 " + this.controlsText(), W / 2, 252, 430, 17);
      const pulse = 1 + Math.sin(this.t * 4) * 0.04;
      ctx.save(); ctx.translate(W / 2, 306); ctx.scale(pulse, pulse);
      this._pill(-96, -22, 192, 44, "#7c6cf0"); ctx.fillStyle = "#fff"; ctx.font = \`900 18px \${KFONT}\`; ctx.textBaseline = "middle"; ctx.fillText("▶ 눌러서 시작", 0, 1);
      ctx.restore(); ctx.textBaseline = "alphabetic";
    }
    _overlayEnd() {
      const ctx = this.ctx, sp = this.spec, win = this.state === "win";
      ctx.fillStyle = win ? "rgba(22,101,52,.55)" : "rgba(127,29,29,.55)"; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.font = \`900 34px \${KFONT}\`; ctx.fillText(win ? sp.winText : sp.loseText, W / 2, 150);
      ctx.font = \`800 20px \${KFONT}\`; ctx.fillText(\`점수 \${Math.max(0, this.score)}점\`, W / 2, 192);
      if (!this.autoplay && this.endT > 0.6) { ctx.font = \`700 15px \${KFONT}\`; ctx.fillStyle = "#fef3c7"; ctx.fillText("화면을 누르면 다시 시작해요", W / 2, 240); }
    }
    _toast(s) {
      const ctx = this.ctx; ctx.font = \`700 13px \${KFONT}\`;
      const w = Math.min(W - 20, ctx.measureText(s).width + 28);
      this._pill((W - w) / 2, H - 62, w, 30, "rgba(30,27,75,.88)");
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, W / 2, H - 47, W - 30); ctx.textBaseline = "alphabetic";
    }
  }
  VibeGame.all = new Set();
  VibeGame.active = null;
  VibeGame.W = W; VibeGame.H = H;

  // 키보드 → 마지막으로 만진 게임에 전달
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down", Space: "action", Enter: "action" };
  function onKey(e, down) {
    const g = VibeGame.active;
    if (!g || g.autoplay || !g.running) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (e.repeat && down) return;
    if ((g.spec.genre === "runner" || g.spec.genre === "fly") && k === "up" && down) { g.press("action", true); g.press("action", false); return; }
    g.press(k, down);
  }
  document.addEventListener("keydown", (e) => onKey(e, true));
  document.addEventListener("keyup", (e) => onKey(e, false));
  window.addEventListener("blur", () => { VibeGame.all.forEach((g) => Object.keys(g.keys).forEach((k) => (g.keys[k] = false))); });

  window.VibeGame = VibeGame;
  window.VibeGame.isDarkBg = isDarkBg;
})();

</script>
<script>
/* ── app.js ── */
/* =========================================================
 * 바이브코딩 놀이터 — 화면 (app.js)
 * 만들기 / 도전 미션 / 비교 실험실 / 명령어 비법 / 내 작품
 * 저장은 이 기기(localStorage)에만 함. 개인정보 입력란 없음.
 * ========================================================= */
(function () {
  "use strict";
  const V = window.VIBE, L = window.LEX, Game = window.VibeGame;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } },
  };
  let toastT = 0;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ── 설명 글 만들기 ──────────────────────────────────
  const SIZE_TXT = { S: "작게", M: "보통", L: "크게" };
  const SPEED_TXT = ["", "아주 느림", "느림", "보통", "빠름", "아주 빠름"];
  const CONTROL_TXT = { keys: "⌨️ 방향키(키보드)", pointer: "👆 터치·마우스", both: "⌨️ 방향키 + 👆 터치 둘 다" };
  const FIELD_LABEL = { genre: "게임 종류", player: "주인공", goods: "좋은 것", bads: "나쁜 것", bg: "배경", bgColor: "배경색", speed: "속도", density: "나오는 양", accel: "점점 빨라짐", more: "점점 많아짐", control: "조작", timeLimit: "제한 시간", lives: "목숨", goal: "목표 점수", playerSize: "주인공 크기", itemSize: "물건 크기", sound: "효과음", effect: "반짝 효과", shake: "화면 흔들림", title: "제목", winText: "이겼을 때 문구", loseText: "졌을 때 문구", enemyCount: "술래 수", pairs: "카드 짝 수", mazeSize: "미로 크기" };
  const colorName = (k) => (V.COLOR[k] ? V.COLOR[k].name : k);
  const bgName = (s) => (s.bg === "plain" ? "단색" : V.BG[s.bg] ? V.BG[s.bg].name : s.bg) + (s.bgColor ? \` (\${colorName(s.bgColor)})\` : "");
  function fieldText(s, k) {
    const v = s[k];
    switch (k) {
      case "genre": return \`\${L.GENRES[v].icon} \${L.GENRES[v].name}\`;
      case "player": return V.entLabel(v);
      case "goods": case "bads": return v && v.length ? v.map(V.entLabel).join(", ") : "없음";
      case "bg": return bgName(s);
      case "bgColor": return v ? colorName(v) : "없음";
      case "speed": return \`\${v} (\${SPEED_TXT[v]})\`;
      case "density": return \`\${v}\`;
      case "accel": case "more": case "sound": case "effect": case "shake": return v ? "켜짐" : "꺼짐";
      case "control": return CONTROL_TXT[v];
      case "timeLimit": return v ? \`\${v}초\` : "없음";
      case "lives": return v ? \`\${v}개\` : "없음";
      case "goal": return v ? \`\${v}점\` : "없음";
      case "enemyCount": return \`\${v}마리\`;
      case "pairs": return \`\${v}쌍 (카드 \${v * 2}장)\`;
      case "mazeSize": return { S: "작게", M: "보통", L: "크게" }[v] || "보통";
      case "playerSize": case "itemSize": return SIZE_TXT[v];
      default: return String(v);
    }
  }
  function ruleTxt(s) {
    const r = [];
    if (s.timeLimit) r.push(\`⏱ \${s.timeLimit}초\`);
    if (s.lives) r.push(\`❤️ 목숨 \${s.lives}개\`);
    if (s.goal) r.push(\`🎯 \${s.goal}점이면 성공\`);
    return r.length ? r.join(" · ") : "끝나는 규칙 없음";
  }
  function thingsTxt(s) {
    const R = L.ROLE_LABELS[s.genre], a = [];
    if (s.goods.length) a.push(\`\${R.goods}: \${s.goods.map(V.entLabel).join(", ")}\`);
    if (s.bads.length) a.push(\`\${R.bads}: \${s.bads.map(V.entLabel).join(", ")}\${s.genre === "collect" || s.genre === "maze" ? \` × \${s.enemyCount}마리\` : ""}\`);
    if (s.genre === "memory") a.push(\`\${s.pairs}쌍\`);
    return a.join(" / ") || "없음";
  }
  function styleTxt(s) {
    const a = [\`속도 \${SPEED_TXT[s.speed]}\`];
    if (s.density !== 3) a.push(\`나오는 양 \${s.density}\`);
    if (s.accel) a.push("점점 빨라짐");
    if (s.more) a.push("점점 많아짐");
    if (s.playerSize !== "M") a.push(\`주인공 \${SIZE_TXT[s.playerSize]}\`);
    if (s.itemSize !== "M") a.push(\`물건 \${SIZE_TXT[s.itemSize]}\`);
    if (s.sound) a.push("효과음");
    if (s.effect) a.push("반짝 효과");
    if (s.shake) a.push("흔들림");
    if (s.genre === "maze" && s.mazeSize !== "M") a.push(\`미로 \${SIZE_TXT[s.mazeSize]}\`);
    if (s.src.title === "prompt") a.push(\`제목 ‘\${s.title}’\`);
    return a.join(" · ");
  }
  function groupSrc(s, keys) { const src = s.src || {}; if (keys.some((k) => src[k] === "prompt")) return "prompt"; if (keys.some((k) => src[k] === "guess")) return "guess"; return "default"; }
  const SRC_LABEL = { prompt: "🙋 내 명령어", guess: "🎲 AI 추측", default: "⚪ 기본값" };
  const ELEMENT_ROWS = [
    { id: "genre", keys: ["genre"], val: (s) => fieldText(s, "genre") },
    { id: "player", keys: ["player"], val: (s) => fieldText(s, "player") },
    { id: "things", keys: ["goods", "bads", "enemyCount", "pairs"], val: thingsTxt },
    { id: "control", keys: ["control"], val: (s) => CONTROL_TXT[s.control] },
    { id: "rule", keys: ["timeLimit", "lives", "goal"], val: ruleTxt },
    { id: "scene", keys: ["bg", "bgColor"], val: bgName },
    { id: "style", keys: ["speed", "density", "accel", "more", "playerSize", "itemSize", "sound", "effect", "shake", "title", "mazeSize"], val: styleTxt },
  ];

  // ── 하이라이트 ──
  function highlight(text, marks) {
    const keep = [];
    marks.slice().sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s)).forEach((m) => { if (!keep.some((k) => m.s < k.e && m.e > k.s)) keep.push(m); });
    keep.sort((a, b) => a.s - b.s);
    let out = "", i = 0;
    keep.forEach((m) => { out += esc(text.slice(i, m.s)); out += \`<span class="mk mk-\${m.cat}" title="\${esc(m.tip)}">\${esc(text.slice(m.s, m.e))}</span>\`; i = m.e; });
    return out + esc(text.slice(i));
  }
  const LEGEND = \`<div class="legend"><span class="mk-hero">주인공</span><span class="mk-thing">좋은 것</span><span class="mk-bad">나쁜 것</span><span class="mk-genre">할 일</span><span class="mk-rule">규칙</span><span class="mk-control">조작</span><span class="mk-style">배경·꾸미기</span><span class="mk-vague">모호한 말</span><span class="mk-unknown">AI가 모르는 말</span></div>\`;

  // ── 코드 보기 ──
  function codeHTML(spec, v, prompt) {
    const lines = V.genCode(spec, v, prompt);
    const cnt = { prompt: 0, guess: 0, default: 0 };
    const body = lines.map((ln, i) => {
      if (cnt[ln.src] != null) cnt[ln.src]++;
      let c = esc(ln.code);
      if (/^\\s*\\/\\//.test(ln.code)) c = \`<span class="c">\${c}</span>\`;
      else c = c.replace(/(\\/\\/.*)$/, '<span class="c">$1</span>').replace(/(&quot;[^&]*?&quot;)/g, '<span class="s">$1</span>').replace(/\\b(\\d+)(?![^<]*>)/g, '<span class="n">$1</span>').replace(/^(\\s*)(const|if|new)\\b/, '$1<span class="k">$2</span>');
      return \`<div class="ln \${ln.src}" title="\${ln.src === "prompt" ? "내 명령어로 정해진 줄" : ln.src === "guess" ? "AI가 추측해서 쓴 줄" : ln.src === "default" ? "기본값으로 둔 줄" : ""}"><span class="no">\${i + 1}</span>\${c || " "}</div>\`;
    }).join("");
    return \`<div class="codestat"><span class="src prompt">🙋 내 명령어로 정한 줄 \${cnt.prompt}</span><span class="src guess">🎲 AI가 추측한 줄 \${cnt.guess}</span><span class="src default">⚪ 기본값 \${cnt.default}</span></div>
      <div class="code">\${body}</div>
      <p class="small muted" style="margin:8px 0 0">💡 바이브코딩에서는 코드를 직접 쓰지 않아도 돼요. 하지만 <b>AI가 어떤 코드를 썼는지 살펴보고</b>, 추측한 줄(주황색)을 명령어로 바로잡는 것이 실력이에요.</p>\`;
  }

  // ── 무대(게임 캔버스) 공통 ──
  const coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  function renderPad(padEl, game) {
    const s = game.spec;
    const show = s.control === "keys" && !game.autoplay;
    padEl.classList.toggle("on", show);
    if (!show) { padEl.innerHTML = ""; return; }
    const g = s.genre;
    const btns = g === "runner" ? [["action", "⬆ 점프", "act"]]
      : g === "fly" ? [["action", "🕊️ 날기", "act"]]
      : g === "maze" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"]]
      : g === "memory" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"], ["action", "🃏 뒤집기", "act"]]
      : g === "shooter" ? [["left", "◀"], ["action", "💥 쏘기", "act"], ["right", "▶"]]
      : g === "whack" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"], ["action", "🔨 뿅", "act"]]
      : g === "collect" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"]]
      : [["left", "◀"], ["right", "▶"]];
    padEl.innerHTML = btns.map(([k, t, c]) => \`<button data-k="\${k}" class="\${c || ""}">\${t}</button>\`).join("");
    $$("button", padEl).forEach((b) => {
      const k = b.dataset.k;
      const dn = (e) => { e.preventDefault(); Game.active = game; game.press(k, true, true); };
      const up = (e) => { e.preventDefault(); game.press(k, false, true); };
      b.addEventListener("pointerdown", dn); b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); b.addEventListener("pointercancel", up);
    });
  }

  // ════════════════ 만들기 ════════════════
  const S = { chain: [], cur: -1, mode: "new", busy: false, game: null, skip: false };
  function curItem() { return S.chain[S.cur]; }
  function saveSession() { store.set("vibe.session.v1", { chain: S.chain.map((c) => ({ p: c.prompt, s: c.spec })), cur: S.cur }); }

  function setMode(m) {
    S.mode = m;
    $$("#mode-seg button").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
    $("#mode-seg [data-mode=edit]").disabled = !S.chain.length;
    $("#btn-send").innerHTML = m === "edit" ? "🔧 고쳐 줘!" : "✨ 만들어 줘!";
    $("#prompt").placeholder = m === "edit" ? "예) 더 빠르게 해 줘 / 배경을 우주로 바꿔 줘 / 폭탄은 빼 줘 / 주인공을 크게 해 줘" : "예) 고양이가 바닷가에서 떨어지는 생선을 받는 게임. 폭탄은 피해야 하고 목숨은 3개야.";
    $("#chat-sub").textContent = m === "edit" && curItem() ? \`지금 v\${curItem().v}를 고치는 중\` : "명령어를 쓰면 게임을 만들어 줘요";
    renderExamples(); updateLive();
  }

  // 실시간 체크(쓰는 동안 7가지 재료에 불이 켜짐)
  let liveT = 0;
  function updateLive() {
    clearTimeout(liveT);
    liveT = setTimeout(() => {
      const text = $("#prompt").value;
      const an = V.analyze(text);
      const base = S.mode === "edit" && curItem() ? curItem().spec : null;
      const r = V.buildSpec(an, base, () => 0.5);
      const sc = V.scoreSpec(r.spec);
      $("#live").innerHTML = sc.items.map((it) => \`<span class="chip \${it.ok ? "ok" : ""}" title="\${esc(it.tip)}">\${it.icon} \${it.name.replace(/\\(.+\\)/, "")}\${it.ok ? " ✔" : ""}</span>\`).join("");
      $("#live-score").textContent = text.trim() ? (base ? \`고친 뒤 예상 점수 \${sc.total}점\` : \`예상 명령어 점수 \${sc.total}점 \${sc.level.icon}\`) : "쓰는 동안 재료 칸에 불이 켜져요";
    }, 120);
  }

  const EXAMPLES_NEW = [
    ["🥚", "게임 만들어 줘"],
    ["🐣", "고양이 게임"],
    ["🌿", "고양이가 생선을 받는 게임"],
    ["🌳", "고양이가 바닷가에서 떨어지는 생선을 받는 게임. 폭탄은 피해야 해. 목숨은 3개, 30초 동안 해."],
    ["🏆", "펭귄이 눈 내리는 겨울에서 물고기를 받는 게임. 폭탄에 닿으면 목숨이 줄어. 목숨은 3개, 1분 동안 하고 점점 빨라지게 해 줘. 방향키로 움직이고 효과음과 반짝 효과도 넣어 줘."],
    ["🦖", "공룡이 사막에서 선인장을 뛰어넘는 점프 게임. 화면을 눌러서 점프해. 선인장 10개를 뛰어넘으면 이겨."],
    ["🔨", "두더지 잡기 게임. 들판에서 두더지가 튀어나오면 눌러. 폭탄은 누르면 안 돼. 30초 동안 해."],
    ["🌰", "다람쥐가 숲에서 도토리를 모으는 게임. 여우 2마리가 쫓아와. 도토리 10개를 모으면 이겨."],
    ["🌀", "생쥐가 미로를 빠져나가 치즈를 찾는 게임. 고양이 1마리가 돌아다녀. 1분 안에 탈출해야 해."],
    ["🃏", "사과, 바나나, 포도, 딸기, 수박, 체리 카드로 짝 맞추기 게임. 3번 틀리면 끝."],
    ["🕊️", "앵무새가 하늘을 날며 번개를 피하는 날기 게임. 화면을 누르면 날아올라. 목숨은 3개."],
  ];
  const EXAMPLES_EDIT = [["⚡", "더 빠르게 해 줘"], ["🌌", "배경을 우주로 바꿔 줘"], ["🗑", "폭탄은 빼 줘"], ["🔍", "주인공을 크게 해 줘"], ["🔔", "효과음이랑 반짝 효과 넣어 줘"], ["⏱", "시간은 20초로 하고 점점 빨라지게 해 줘"], ["🦄", "주인공을 유니콘으로 바꿔 줘"], ["🏷", "제목은 '나의 첫 게임'으로 해 줘"]];
  function renderExamples() {
    const list = S.mode === "edit" ? EXAMPLES_EDIT : EXAMPLES_NEW;
    $("#examples").innerHTML = \`<div class="small muted" style="font-weight:800">\${S.mode === "edit" ? "🔧 고칠 때 쓰는 명령어 예시" : "💡 아래로 갈수록 자세한 명령어예요. 결과를 비교해 보세요!"}</div>\` + list.map(([lv, t]) => \`<button class="ex" data-t="\${esc(t)}"><span class="lv">\${lv}</span>\${esc(t)}</button>\`).join("");
    $$("#examples .ex").forEach((b) => b.addEventListener("click", () => { $("#prompt").value = b.dataset.t; $("#examples").classList.remove("on"); updateLive(); $("#prompt").focus(); }));
  }

  function addMsg(cls, html) { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; $("#chat").appendChild(d); scrollChat(); return d; }
  function scrollChat() { const c = $("#chat"); c.scrollTop = c.scrollHeight; }

  function thinkingLines(an, res, base) {
    const lines = [{ c: "", t: "📖 명령어를 읽고 있어요…" }];
    const seen = new Set();
    an.marks.filter((m) => ["hero", "thing", "bad", "remove", "genre", "rule", "control", "style"].includes(m.cat)).forEach((m) => {
      const w = an.text.slice(m.s, m.e), key = w + m.tip;
      if (seen.has(key) || seen.size > 12) return; seen.add(key);
      lines.push({ c: "ok", t: \`✔ ‘\${w}’ → \${m.tip}\` });
    });
    if (seen.size === 0) lines.push({ c: "bad", t: "😵 알아들은 말이 하나도 없어요…" });
    an.warnings.forEach((w) => lines.push({ c: "warn", t: \`🤔 \${w.text}\` }));
    res.notes.forEach((n) => lines.push({ c: "warn", t: \`🤔 \${n}\` }));
    if (base) {
      res.changed.forEach((k) => {
        if (k === "title" && res.spec.src.title !== "prompt") return;
        const b = fieldText(base, k), a = fieldText(res.spec, k);
        if (b !== a) lines.push({ c: "ok", t: \`🔧 \${FIELD_LABEL[k] || k}: \${b} → \${a}\` });
      });
    }
    res.guessed.forEach((g) => lines.push({ c: "guess", t: \`🎲 \${g.label}: \${g.why} → 제가 ‘\${g.value}’(으)로 정했어요\` }));
    const n = V.genCode(res.spec).length;
    lines.push({ c: "", t: \`💻 코드 \${n}줄을 썼어요. 게임을 실행할게요!\` });
    return lines;
  }

  async function send() {
    if (S.busy) return;
    const text = $("#prompt").value.trim();
    if (!text) { $("#prompt").focus(); toast("명령어를 먼저 써 주세요 ✏️"); return; }
    const editing = S.mode === "edit" && curItem();
    if (!editing && S.chain.length >= 2 && !S.saved) {
      if (!confirm("새로 만들면 지금 고치던 게임(v1~v" + S.chain.length + ")이 사라져요.\\n먼저 💾 저장하고 싶으면 ‘취소’를 누르세요.")) return;
    }
    const an = V.analyze(text);
    const base = editing ? curItem().spec : null;
    const res = V.buildSpec(an, base);
    const vNum = editing ? S.chain.length + 1 : 1;
    if (editing && !res.changed.length && !res.guessed.length) {
      addMsg("me", \`<span class="vtag">고치기</span>\${esc(text)}\`);
      addMsg("ai", \`<div class="who">🤖 바이비</div><div class="line warn">🤔 무엇을 바꾸라는 건지 알아듣지 못했어요.</div>\${an.warnings.map((w) => \`<div class="line warn">🤔 \${esc(w.text)}</div>\`).join("")}<div class="tipbox">이렇게 말해 보세요: ‘더 빠르게 해 줘’, ‘배경을 우주로 바꿔 줘’, ‘폭탄은 빼 줘’, ‘목숨은 5개로 해 줘’</div>\`);
      $("#prompt").value = ""; updateLive();
      return;
    }
    S.busy = true; S.skip = false; $("#btn-send").disabled = true;
    addMsg("me", \`<span class="vtag">\${editing ? "v" + vNum + " 고치기" : "v1 새로"}</span>\${esc(text)}\`);
    const box = addMsg("ai", \`<div class="who">🤖 바이비 <button class="skip">⏩ 건너뛰기</button></div><div class="lines"></div>\`);
    $(".skip", box).addEventListener("click", () => (S.skip = true));
    const lines = thinkingLines(an, res, base);
    for (const ln of lines) {
      const d = document.createElement("div"); d.className = "line " + ln.c; d.textContent = ln.t;
      $(".lines", box).appendChild(d); scrollChat();
      if (!S.skip) await sleep(ln.c === "guess" ? 420 : ln.c === "warn" ? 520 : 170);
    }
    const skipBtn = $(".skip", box); if (skipBtn) skipBtn.remove();
    // 버전 기록
    if (editing) { S.chain = S.chain.slice(0, S.cur + 1); }
    else { S.chain = []; S.saved = false; }
    const item = { v: editing ? S.chain.length + 1 : 1, prompt: text, spec: res.spec, an, guessed: res.guessed };
    S.chain.push(item); S.cur = S.chain.length - 1; S.saved = false;
    const sc = V.scoreSpec(res.spec);
    const mine = sc.items.filter((x) => x.ok).length;
    const firstMiss = sc.items.find((x) => !x.ok);
    const done = document.createElement("div"); done.className = "done";
    done.innerHTML = \`✅ <b>v\${item.v} 완성!</b> 명령어 점수 <b>\${sc.total}점</b> \${sc.level.icon} \${sc.level.name}<br>
      <span class="small">🙋 내가 정한 재료 \${mine}/7 · 🎲 이번에 AI가 추측한 것 \${res.guessed.length}개</span>
      \${firstMiss ? \`<div class="tipbox">👉 <b>다음 도전:</b> \${esc(firstMiss.icon + " " + firstMiss.name)}을(를) 정해 보세요.<br><span class="muted">\${esc(firstMiss.tip)}</span></div>\` : \`<div class="tipbox">🏆 7가지 재료를 모두 직접 정했어요! 이제 AI가 마음대로 정한 것이 거의 없어요.</div>\`}
      <div style="margin-top:6px"><button class="btn ghost sm" data-go="und">🧠 AI가 이해한 것 보기</button> <button class="btn ghost sm" data-go="code">💻 코드 보기</button></div>\`;
    box.appendChild(done);
    $$("[data-go]", done).forEach((b) => b.addEventListener("click", () => setStageTab(b.dataset.go)));
    scrollChat();
    loadVersion(S.cur);
    $("#prompt").value = "";
    setMode("edit");
    if (window.innerWidth <= 900) { setStageTab("game"); $(".stage-panel").scrollIntoView({ behavior: "smooth", block: "start" }); }
    S.busy = false; $("#btn-send").disabled = false;
    saveSession();
  }

  function loadVersion(i) {
    S.cur = i;
    const it = curItem();
    $("#empty-stage").style.display = "none";
    if (!S.game) { S.game = new Game($("#cv-make"), it.spec, {}); S.game.start(); }
    else S.game.setSpec(it.spec);
    Game.active = S.game;
    renderPad($("#pad-make"), S.game);
    renderUnderstand(); renderCode(); renderVersions();
    $("#chat-sub").textContent = S.mode === "edit" ? \`지금 v\${it.v}를 고치는 중\` : "";
    updateLive();
  }
  function renderVersions() {
    if (!S.chain.length) { $("#versions").innerHTML = ""; return; }
    $("#versions").innerHTML = \`<span class="lbl">버전 기록:</span>\` + S.chain.map((c, i) => \`<button class="vchip \${i === S.cur ? "on" : ""}" data-i="\${i}" title="\${esc(c.prompt)}">v\${c.v}</button>\`).join("") + \`<span class="lbl" style="font-weight:600">· 예전 버전을 눌러 되돌아갈 수 있어요</span>\`;
    $$("#versions .vchip").forEach((b) => b.addEventListener("click", () => { loadVersion(+b.dataset.i); setMode("edit"); toast(\`v\${curItem().v}로 돌아왔어요. 여기서부터 다시 고칠 수 있어요.\`); }));
  }
  function renderUnderstand() {
    const it = curItem(); if (!it) return;
    const s = it.spec, sc = V.scoreSpec(s);
    const hist = S.chain.slice(0, S.cur + 1).map((c) => { const an = c.an || V.analyze(c.prompt); c.an = an; return \`<div class="hl" style="margin-bottom:6px"><span class="vt">v\${c.v}</span>\${highlight(c.prompt, an.marks)}</div>\`; }).join("");
    const rows = ELEMENT_ROWS.map((r) => { const el = sc.items.find((x) => x.id === r.id); const src = groupSrc(s, r.keys); return \`<tr><td>\${el.icon} <b>\${el.name}</b></td><td>\${esc(r.val(s))}</td><td><span class="src \${src}">\${SRC_LABEL[src]}</span></td></tr>\`; }).join("");
    const an = it.an || V.analyze(it.prompt);
    const warns = an.warnings.map((w) => \`<div class="warn \${w.type}">\${w.type === "vague" ? "🌫️ <b>모호한 말</b> " : w.type === "homonym" ? "🔀 <b>헷갈리는 말</b> " : "❓ <b>AI가 모르는 말</b> "}\${esc(w.text)}</div>\`).join("");
    const miss = sc.items.filter((x) => !x.ok);
    $("#st-und").innerHTML = \`
      <h3 class="sec" style="margin-top:0">🔎 명령어 돋보기 — AI는 이 낱말들을 보고 알아들었어요</h3>
      \${hist}\${LEGEND}
      <div class="scorebox"><div class="ring" style="--v:\${sc.total}"><div><span>\${sc.total}<small>점</small></span></div></div>
        <div><div class="lvname">\${sc.level.icon} \${sc.level.name}</div><div class="small muted">명령어 점수는 ‘내가 직접 정한 재료’가 많을수록 올라가요.<br>AI가 추측한 것이 많으면 내 생각과 다른 게임이 나오기 쉬워요.</div></div></div>
      <table class="ut"><tr><th>재료</th><th>결과</th><th>누가 정했나?</th></tr>\${rows}</table>
      \${warns ? \`<div class="warnlist">\${warns}</div>\` : ""}
      \${miss.length ? \`<div class="tips"><b>👉 이렇게 덧붙이면 점수가 올라가요</b><ul style="margin:6px 0 0;padding-left:18px">\${miss.map((m) => \`<li>\${m.icon} <b>\${esc(m.name)}</b> — \${esc(m.tip)}</li>\`).join("")}</ul></div>\` : ""}\`;
  }
  function renderCode() { const it = curItem(); if (it) $("#st-code").innerHTML = codeHTML(it.spec, it.v, it.prompt); }
  function setStageTab(t) {
    $$("#stage-tabs .stab").forEach((b) => b.classList.toggle("on", b.dataset.st === t));
    $("#st-game").style.display = t === "game" ? "" : "none";
    $("#st-und").style.display = t === "und" ? "" : "none";
    $("#st-code").style.display = t === "code" ? "" : "none";
    if (t !== "game" && !curItem()) { $("#st-" + t).innerHTML = \`<p class="muted">먼저 게임을 만들어 보세요.</p>\`; }
  }

  function shareLink(chain) {
    const data = { c: chain.slice(-6).map((c) => ({ p: c.prompt, s: c.spec })) };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
    return location.origin + location.pathname + "#w=" + b64;
  }
  function readShare(h) {
    try { const b = h.replace(/-/g, "+").replace(/_/g, "/"); const j = JSON.parse(decodeURIComponent(escape(atob(b)))); return j.c; } catch (e) { return null; }
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) { } ta.remove(); return ok; }
  }
  function loadChain(list, msg) {
    S.chain = list.map((c, i) => ({ v: i + 1, prompt: c.p, spec: c.s }));
    S.cur = S.chain.length - 1; S.saved = true;
    loadVersion(S.cur); setMode("edit");
    addMsg("ai", \`<div class="who">🤖 바이비</div>\${esc(msg)} (v\${S.chain.length})\`);
    saveSession();
  }

  function initMake() {
    $$("#mode-seg button").forEach((b) => b.addEventListener("click", () => { if (!b.disabled) setMode(b.dataset.mode); }));
    $("#prompt").addEventListener("input", updateLive);
    $("#prompt").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
    $("#btn-send").addEventListener("click", send);
    $("#btn-ex").addEventListener("click", () => $("#examples").classList.toggle("on"));
    $$("#stage-tabs .stab").forEach((b) => b.addEventListener("click", () => setStageTab(b.dataset.st)));
    $("#btn-restart").addEventListener("click", () => { if (S.game) { S.game.reset(); Game.active = S.game; } });
    $("#btn-save").addEventListener("click", () => {
      const it = curItem(); if (!it) return toast("먼저 게임을 만들어 주세요");
      const gal = store.get("vibe.gallery.v1", []);
      gal.unshift({ id: Date.now(), title: it.spec.title, chain: S.chain.slice(0, S.cur + 1).map((c) => ({ p: c.prompt, s: c.spec })), score: V.scoreSpec(it.spec).total, at: new Date().toLocaleDateString("ko-KR") });
      store.set("vibe.gallery.v1", gal.slice(0, 30)); S.saved = true;
      toast("💾 ‘내 작품’에 저장했어요");
    });
    $("#btn-share").addEventListener("click", async () => {
      if (!curItem()) return toast("먼저 게임을 만들어 주세요");
      const ok = await copy(shareLink(S.chain.slice(0, S.cur + 1)));
      toast(ok ? "🔗 링크를 복사했어요. 친구에게 붙여 넣어 보여 주세요!" : "복사가 안 됐어요. 주소창의 주소를 직접 복사해 주세요.");
      if (!ok) location.hash = shareLink(S.chain.slice(0, S.cur + 1)).split("#")[1];
    });
    renderExamples(); setMode("new");
    // 공유 링크 / 지난 기록 불러오기
    const h = location.hash.match(/#w=([\\w-]+)/);
    if (h) { const c = readShare(h[1]); if (c && c.length) { loadChain(c, "공유 링크로 받은 게임을 불러왔어요. 고쳐서 나만의 게임으로 바꿔 보세요!"); history.replaceState(null, "", location.pathname); return; } }
    const ss = store.get("vibe.session.v1", null);
    if (ss && ss.chain && ss.chain.length) loadChain(ss.chain.slice(0, (ss.cur | 0) + 1), "지난번에 만들던 게임을 불러왔어요. 이어서 고치거나 ‘새로 만들기’를 눌러요.");
  }

  // ════════════════ 도전 미션 ════════════════
  const E = (k, c) => V.entObj(k, c);
  function mk(o) {
    const s = Object.assign({ goods: [], bads: [], bgColor: null, speed: 3, density: 3, accel: false, more: false, control: "both", playerSize: "M", itemSize: "M", sound: false, effect: false, shake: false, winText: "🎉 성공!", loseText: "💥 게임 끝!", enemyCount: 2, timeLimit: 0, lives: 0, goal: 0, pairs: 6, mazeSize: "M" }, o);
    s.title = s.title || "목표 게임"; s.src = {};
    return s;
  }
  const MISSIONS = [
    { id: "m1", icon: "🐟", name: "바닷가 고양이", lv: 1, spec: mk({ genre: "catch", player: E("cat"), goods: [E("fish")], bg: "beach", timeLimit: 30 }), checks: ["genre", "player", "goods", "bg"], hints: ["떨어지는 것을 어떻게 하는지 보세요. 받나요, 피하나요?", "배경에 모래와 바다가 보여요."] },
    { id: "m2", icon: "🚀", name: "우주 탈출", lv: 1, spec: mk({ genre: "dodge", player: E("rocket"), bads: [E("meteor")], bg: "space", lives: 3 }), checks: ["genre", "player", "bads", "bg", "lives"], hints: ["오른쪽 위의 하트 개수를 세어 보세요.", "떨어지는 것은 무엇인가요? (별똥별처럼 꼬리가 있어요)"] },
    { id: "m3", icon: "🦖", name: "공룡 점프", lv: 2, spec: mk({ genre: "runner", player: E("dino"), bads: [E("cactus")], bg: "desert", timeLimit: 30 }), checks: ["genre", "player", "bads", "bg", "timeLimit"], hints: ["주인공은 무엇을 하며 장애물을 넘나요?", "오른쪽 위 ⏱ 숫자가 처음에 몇이었는지 보세요."] },
    { id: "m4", icon: "🌰", name: "다람쥐의 도토리", lv: 2, spec: mk({ genre: "collect", player: E("squirrel"), goods: [E("acorn")], bads: [E("fox")], enemyCount: 2, bg: "forest", goal: 10 }), checks: ["genre", "player", "goods", "bads", "enemyCount", "bg", "goal"], hints: ["쫓아오는 동물이 몇 마리인지 세어 보세요.", "왼쪽 위 점수 옆의 ‘/ 숫자’가 목표 점수예요."] },
    { id: "m5", icon: "🎈", name: "풍선 터트리기", lv: 2, spec: mk({ genre: "shooter", player: E("robot"), bads: [E("balloon")], bg: "sky", speed: 2, timeLimit: 30 }), checks: ["genre", "player", "bads", "bg", "speed"], hints: ["풍선이 내려오는 속도가 빠른가요, 느린가요?", "주인공은 풍선을 받는 게 아니라 ○○서 터트려요."] },
    { id: "m6", icon: "🔨", name: "두더지 잡기", lv: 2, spec: mk({ genre: "whack", player: E("hammer"), goods: [E("mole")], bads: [E("bomb")], bg: "field", timeLimit: 30 }), checks: ["genre", "goods", "bads", "bg", "timeLimit"], hints: ["누르면 안 되는 것도 말해 주어야 해요.", "배경은 풀과 꽃이 있는 곳이에요."] },
    { id: "m7", icon: "🟥", name: "도형 나라", lv: 3, spec: mk({ genre: "catch", player: E("square", "red"), goods: [E("circle", "yellow")], bads: [E("triangle", "blue")], bg: "plain", bgColor: "black", lives: 3 }), checks: ["genre", "player", "goods", "bads", "bgColor", "lives"], hints: ["모양과 색깔을 함께 말해야 해요. 예) ○○색 네모", "배경색도 말해야 해요."] },
    { id: "m8", icon: "🐧", name: "눈밭 펭귄", lv: 3, spec: mk({ genre: "catch", player: E("penguin"), goods: [E("fish")], bads: [E("bomb")], bg: "snow", lives: 3, timeLimit: 60, accel: true }), checks: ["genre", "player", "goods", "bads", "bg", "lives", "timeLimit", "accel"], hints: ["시간이 지날수록 떨어지는 속도가 어떻게 변하나요?", "시간은 1분이에요. ‘60초’나 ‘1분’ 모두 알아들어요."] },
    { id: "m9", icon: "👻", name: "유령의 밤", lv: 3, spec: mk({ genre: "collect", player: E("wizard"), goods: [E("star")], bads: [E("ghost")], enemyCount: 3, bg: "night", goal: 15, speed: 4 }), checks: ["genre", "player", "goods", "bads", "enemyCount", "bg", "goal", "speed"], hints: ["유령이 움직이는 속도를 보세요. 보통보다 빠른가요?", "달이 떠 있는 하늘이에요."] },
    { id: "m11", icon: "🧀", name: "생쥐의 미로 탈출", lv: 2, spec: mk({ genre: "maze", player: E("mouse"), goods: [E("cheese")], bg: "field", timeLimit: 60 }), checks: ["genre", "player", "goods", "timeLimit"], hints: ["주인공은 길을 따라 무엇을 찾아가나요?", "오른쪽 위 ⏱ 숫자를 보세요. 1분은 60초예요."] },
    { id: "m12", icon: "🃏", name: "과일 짝 맞추기", lv: 3, spec: mk({ genre: "memory", player: E("hand"), goods: [E("apple"), E("banana"), E("grape"), E("strawberry")], pairs: 4, bg: "candyland", lives: 3 }), checks: ["genre", "goods", "pairs", "bg", "lives"], hints: ["카드에 나오는 그림을 하나도 빠짐없이 말해야 해요. ‘과일’이라고만 하면 AI가 마음대로 골라요!", "카드가 모두 몇 장인지 세어 보세요. ‘○쌍’ 또는 ‘카드 ○장’으로 말할 수 있어요.", "틀리면 하트가 줄어요. 하트가 몇 개인지 보세요."] },
    { id: "m13", icon: "🦜", name: "앵무새 비행", lv: 3, spec: mk({ genre: "fly", player: E("parrot"), bads: [E("lightning")], goods: [E("star")], bg: "sky", lives: 3 }), checks: ["genre", "player", "bads", "goods", "bg", "lives"], hints: ["주인공은 달리지 않고 하늘을 ○○요.", "피하는 것 말고 가끔 나오는 보너스도 있어요."] },
    { id: "m10", icon: "🐶", name: "교실 대소동", lv: 4, spec: mk({ genre: "dodge", player: E("dog"), playerSize: "L", bads: [E("poop")], goods: [E("bone")], bg: "school", timeLimit: 45, more: true }), checks: ["genre", "player", "playerSize", "bads", "goods", "bg", "timeLimit", "more"], hints: ["주인공의 크기를 잘 보세요.", "시간이 지날수록 떨어지는 개수가 어떻게 변하나요?", "가끔 떨어지는 좋은 것(보너스)도 있어요."] },
  ];
  MISSIONS.forEach((m) => { m.spec.title = m.name; });
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.some((y) => y.key === x.key && (y.color || null) === (x.color || null)));
  const CHECK = {
    genre: { lb: () => "🎯 게임 종류", ok: (s, t) => s.genre === t.genre, keys: ["genre"] },
    player: { lb: () => "🦸 주인공", ok: (s, t) => s.player.key === t.player.key && (s.player.color || null) === (t.player.color || null), keys: ["player"] },
    goods: { lb: (t) => "🍎 " + L.ROLE_LABELS[t.genre].goods, ok: (s, t) => sameSet(s.goods, t.goods), keys: ["goods"] },
    bads: { lb: (t) => "💣 " + L.ROLE_LABELS[t.genre].bads, ok: (s, t) => sameSet(s.bads, t.bads), keys: ["bads"] },
    bg: { lb: () => "🖼️ 배경", ok: (s, t) => s.bg === t.bg, keys: ["bg"] },
    bgColor: { lb: () => "🎨 배경색", ok: (s, t) => s.bgColor === t.bgColor, keys: ["bgColor"] },
    timeLimit: { lb: () => "⏱ 제한 시간", ok: (s, t) => s.timeLimit === t.timeLimit, keys: ["timeLimit"] },
    lives: { lb: () => "❤️ 목숨", ok: (s, t) => s.lives === t.lives, keys: ["lives"] },
    goal: { lb: () => "🏁 목표 점수", ok: (s, t) => s.goal === t.goal, keys: ["goal"] },
    speed: { lb: () => "💨 속도", ok: (s, t) => s.speed === t.speed, keys: ["speed"] },
    accel: { lb: () => "📈 점점 빨라짐", ok: (s, t) => s.accel === t.accel, keys: ["accel"] },
    more: { lb: () => "📈 점점 많아짐", ok: (s, t) => s.more === t.more, keys: ["more"] },
    enemyCount: { lb: () => "🔢 술래 수", ok: (s, t) => s.enemyCount === t.enemyCount, keys: ["enemyCount"] },
    playerSize: { lb: () => "🔍 주인공 크기", ok: (s, t) => s.playerSize === t.playerSize, keys: ["playerSize"] },
    pairs: { lb: () => "🃏 카드 짝 수", ok: (s, t) => s.pairs === t.pairs, keys: ["pairs"] },
    mazeSize: { lb: () => "🌀 미로 크기", ok: (s, t) => s.mazeSize === t.mazeSize, keys: ["mazeSize"] },
  };
  const M = { cur: null, target: null, mine: null, tries: 0, hintLv: 0 };
  function missionState() { return store.get("vibe.missions.v1", {}); }
  function renderMissionList() {
    const st = missionState();
    $("#mission-list").innerHTML = MISSIONS.map((m, i) => { const r = st[m.id]; return \`<button class="mcard \${r && r.done ? "done" : ""}" data-i="\${i}"><div class="ic">\${m.icon}</div><div class="nm">\${i + 1}. \${esc(m.name)}</div><div class="lv">\${"⭐".repeat(m.lv)} · 맞출 것 \${m.checks.length}가지</div><div class="st">\${r && r.done ? \`✅ 성공! \${"🌟".repeat(r.stars)} (\${r.tries}번 만에)\` : r && r.tries ? \`도전 \${r.tries}번째…\` : "아직 도전 전"}</div></button>\`; }).join("");
    $$("#mission-list .mcard").forEach((b) => b.addEventListener("click", () => openMission(+b.dataset.i)));
  }
  function stopMissionGames() { [M.target, M.mine].forEach((g) => g && g.destroy()); M.target = M.mine = null; }
  function openMission(i) {
    stopMissionGames();
    const m = MISSIONS[i]; M.cur = i; M.tries = (missionState()[m.id] || {}).tries || 0; M.hintLv = 0;
    $("#mission-home").style.display = "none";
    const d = $("#mission-detail"); d.style.display = "";
    d.innerHTML = \`
      <div class="panel">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
          <button class="btn light sm" id="m-back">← 미션 목록</button>
          <b style="font-size:18px">\${m.icon} 미션 \${i + 1}. \${esc(m.name)}</b><span class="small" style="color:var(--orange);font-weight:800">\${"⭐".repeat(m.lv)}</span>
        </div>
        <p class="small" style="margin:0 0 10px">👀 왼쪽 <b>목표 게임</b>을 잘 관찰하세요. 똑같은 게임이 나오도록 명령어를 쓰면 성공! <span class="muted">(맞춰야 할 것 \${m.checks.length}가지)</span></p>
        <div class="duo">
          <div><h4>🎯 목표 게임 <button class="btn light sm" id="m-play-t">🎮 직접 해 보기</button></h4><div class="canvas-wrap"><canvas id="cv-target"></canvas></div><div class="pad" id="pad-t"></div></div>
          <div><h4>🙋 내 명령어로 만든 게임 <button class="btn light sm" id="m-play-m" style="display:none">🎮 직접 해 보기</button></h4><div class="canvas-wrap"><canvas id="cv-mine"></canvas><div class="empty-stage" id="m-empty"><div class="big">✏️</div><b>아직 비어 있어요</b><span>아래에 명령어를 쓰고 ‘확인하기’를 눌러요</span></div></div><div class="pad" id="pad-m"></div></div>
        </div>
        <textarea class="prompt" id="m-prompt" style="margin-top:12px" placeholder="목표 게임을 설명하는 명령어를 써 보세요"></textarea>
        <div class="composer-row" style="margin-top:8px">
          <button class="btn ghost sm" id="m-hint">💡 힌트</button>
          <span class="grow small muted" id="m-tries">\${M.tries ? \`지금까지 \${M.tries}번 도전\` : ""}</span>
          <button class="btn primary" id="m-check">✅ 확인하기</button>
        </div>
        <div id="m-hintbox"></div>
        <div id="m-result"></div>
      </div>\`;
    M.target = new Game($("#cv-target"), m.spec, { autoplay: true }); M.target.start();
    $("#m-back").addEventListener("click", closeMission);
    $("#m-check").addEventListener("click", checkMission);
    $("#m-prompt").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); checkMission(); } });
    $("#m-hint").addEventListener("click", () => {
      M.hintLv++;
      const list = m.checks.map((k) => CHECK[k].lb(m.spec)).join(", ");
      let h = \`<div class="hintbox">🧩 <b>맞춰야 할 것:</b> \${esc(list)}</div>\`;
      if (M.hintLv >= 2) h += m.hints.slice(0, M.hintLv - 1).map((x) => \`<div class="hintbox">💡 \${esc(x)}</div>\`).join("");
      if (M.hintLv > m.hints.length + 1) h += \`<div class="hintbox muted">힌트를 모두 봤어요. 📘 명령어 비법의 ‘AI 사전’도 참고해 보세요.</div>\`;
      $("#m-hintbox").innerHTML = h;
    });
    toggleBtn("#m-play-t", () => M.target, "#pad-t");
    toggleBtn("#m-play-m", () => M.mine, "#pad-m");
  }
  function toggleBtn(sel, getG, padSel) {
    $(sel).addEventListener("click", () => {
      const g = getG(); if (!g) return;
      g.setAutoplay(!g.autoplay); Game.active = g;
      $(sel).textContent = g.autoplay ? "🎮 직접 해 보기" : "🤖 자동 시범 보기";
      renderPad($(padSel), g);
    });
  }
  function closeMission() { stopMissionGames(); $("#mission-detail").style.display = "none"; $("#mission-home").style.display = ""; renderMissionList(); }
  function checkMission() {
    const m = MISSIONS[M.cur];
    const text = $("#m-prompt").value.trim();
    if (!text) { toast("명령어를 먼저 써 주세요 ✏️"); return; }
    M.tries++;
    const an = V.analyze(text);
    const res = V.buildSpec(an, null);
    const s = res.spec, t = m.spec;
    if (!M.mine) { M.mine = new Game($("#cv-mine"), s, { autoplay: true }); M.mine.start(); } else { M.mine.setSpec(s); M.mine.setAutoplay(true); }
    $("#m-empty").style.display = "none"; $("#m-play-m").style.display = ""; $("#m-play-m").textContent = "🎮 직접 해 보기"; renderPad($("#pad-m"), M.mine);
    const results = m.checks.map((k) => {
      const c = CHECK[k];
      const fromPrompt = c.keys.some((x) => s.src[x] === "prompt") || (k === "bg" && s.src.bgColor === "prompt" && t.bg === "plain") || (k === "pairs" && s.src.goods === "prompt");
      const ok = c.ok(s, t);
      const lb = c.lb(t);
      const cur = fieldText(s, k);
      if (fromPrompt && ok) return { st: "ok", html: \`✔ <b>\${esc(lb)}</b> — 맞았어요! (\${esc(cur)})\` };
      if (!fromPrompt) return { st: "miss", html: \`✋ <b>\${esc(lb)}</b> — 명령어에 없어요. 그래서 AI가 ‘\${esc(cur)}’(으)로 \${s.src[c.keys[0]] === "guess" ? "추측" : "정"}했어요.\` };
      let more = "";
      if (k === "goods" || k === "bads") { const tl = t[k], sl = s[k]; if (sl.length > tl.length) more = " 필요 없는 것이 섞여 있어요."; else if (sl.length < tl.length) more = " 빠진 것이 있어요."; else more = " 종류나 색깔이 달라요."; }
      return { st: "no", html: \`✖ <b>\${esc(lb)}</b> — 목표와 달라요. (지금: \${esc(cur)})\${more}\` };
    });
    const okN = results.filter((r) => r.st === "ok").length;
    const pct = Math.round((okN / results.length) * 100);
    const st = missionState(); const prev = st[m.id] || {};
    let banner = "";
    if (okN === results.length) {
      const stars = M.tries <= 1 ? 3 : M.tries <= 3 ? 2 : 1;
      if (!prev.done || stars > (prev.stars || 0)) st[m.id] = { done: true, stars, tries: M.tries }; else st[m.id] = Object.assign(prev, { tries: prev.tries });
      banner = \`<div class="success">🎉 미션 성공! \${"🌟".repeat(stars)}<div class="small" style="font-weight:700;margin-top:4px">\${M.tries}번 만에 목표 게임과 똑같이 만들었어요. 관찰한 것을 정확한 말로 바꾸는 것, 그게 바이브코딩이에요!</div>\${M.cur < MISSIONS.length - 1 ? \`<button class="btn primary sm" id="m-next" style="margin-top:8px">다음 미션 →</button>\` : ""}</div>\`;
      if (s.sound !== false) { /* 소리 없음 */ }
    } else st[m.id] = Object.assign(prev, { tries: M.tries });
    store.set("vibe.missions.v1", st);
    const warns = an.warnings.map((w) => \`<div class="warn \${w.type}">\${esc(w.text)}</div>\`).join("");
    $("#m-result").innerHTML = \`
      <div style="margin-top:12px;display:flex;align-items:center;gap:10px"><b style="white-space:nowrap">일치도 \${pct}%</b><div class="bar" style="flex:1"><i style="width:\${pct}%"></i></div></div>
      \${banner}
      <div class="checklist">\${results.map((r) => \`<div class="ck \${r.st}">\${r.html}</div>\`).join("")}</div>
      \${warns ? \`<div class="warnlist">\${warns}</div>\` : ""}
      <div class="hl" style="margin-top:10px">\${highlight(text, an.marks)}</div>\${LEGEND}\`;
    $("#m-tries").textContent = \`지금까지 \${M.tries}번 도전\`;
    const nx = $("#m-next"); if (nx) nx.addEventListener("click", () => openMission(M.cur + 1));
  }

  // ════════════════ 비교 실험실 ════════════════
  const PRESETS = [
    { name: "🥚 짧게 vs 자세히", a: "게임 만들어 줘", b: "고양이가 바닷가에서 떨어지는 생선을 받는 게임. 폭탄은 피해야 하고 목숨은 3개야.", q: "왼쪽은 AI가 거의 모든 것을 추측했어요. 오른쪽은 무엇이 달라졌나요? ‘🎲 같은 명령어로 다시’를 여러 번 눌러 보세요. 어느 쪽 결과가 계속 바뀌나요?" },
    { name: "🌫️ 모호한 말", a: "빠르고 재밌는 게임", b: "운석이 아주 빠르게 떨어지는 우주 피하기 게임. 30초 버티면 성공. 점점 빨라지게 해 줘.", q: "‘재밌는’, ‘빠른’처럼 사람마다 뜻이 다른 말은 AI가 정확히 알 수 없어요. 오른쪽은 ‘무엇이’ ‘얼마나’ 빠른지 정해 주었어요." },
    { name: "🔀 헷갈리는 말(배)", a: "배를 모으는 게임", b: "배를 타고 바다를 다니며 물고기를 모으는 게임", q: "같은 ‘배’인데 왼쪽은 과일 🍐, 오른쪽은 타는 배 ⛵가 되었어요. AI는 앞뒤 말(문맥)을 보고 뜻을 짐작해요." },
    { name: "🎨 색과 모양", a: "공이 점프하는 게임", b: "빨간 공이 점프해서 파란 네모를 뛰어넘는 게임. 배경은 노란색. 목숨은 3개.", q: "색깔과 모양을 말해 주면 AI는 그대로 그려 줘요. 말하지 않은 부분은 어떻게 되었나요?" },
    { name: "🎮 조작 방법", a: "로봇이 사과를 받는 게임. 방향키로 움직여.", b: "로봇이 사과를 받는 게임. 화면을 끌어서 움직여.", q: "두 게임을 ‘직접 해 보기’로 바꿔서 화면을 눌러 보세요. 명령어에 쓴 조작 방법대로만 움직여요. 패드에서는 어떤 명령어가 더 알맞을까요?" },
    { name: "🧺 묶음 말(과일)", a: "과일 카드 짝 맞추기 게임", b: "사과, 바나나, 포도, 딸기 카드로 짝 맞추기 게임. 4쌍", q: "‘과일’이라고만 하면 어떤 과일인지는 AI가 골라요. 왼쪽을 ‘🎲 같은 명령어로 다시’로 여러 번 만들어 보세요. 카드 그림이 어떻게 되나요?" },
    { name: "🎲 같은 명령어 두 번", a: "동물이 나오는 게임", b: "동물이 나오는 게임", q: "똑같은 명령어인데 결과가 다를 수 있어요! 진짜 AI도 그래요. 결과를 내 마음대로 정하려면 어떻게 해야 할까요?" },
  ];
  const C = { a: null, b: null };
  function cmpCol(side, title) {
    const el = $("#cmp-" + side);
    el.innerHTML = \`<h4>\${title}</h4>
      <textarea class="prompt" id="cp-\${side}" style="min-height:76px"></textarea>
      <div class="composer-row"><button class="btn primary sm" data-act="make">✨ 만들기</button><button class="btn ghost sm" data-act="again">🎲 같은 명령어로 다시</button><button class="btn light sm" data-act="play">🎮 직접 해 보기</button></div>
      <div class="canvas-wrap"><canvas id="cc-\${side}"></canvas></div><div class="pad" id="cpad-\${side}"></div>
      <div id="cinfo-\${side}"></div>\`;
    $$("[data-act]", el).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.act === "play") { const g = C[side]; if (!g) return; g.setAutoplay(!g.autoplay); Game.active = g; b.textContent = g.autoplay ? "🎮 직접 해 보기" : "🤖 자동 시범"; renderPad($("#cpad-" + side), g); return; }
      cmpMake(side);
    }));
  }
  function cmpMake(side) {
    const text = $("#cp-" + side).value.trim(); if (!text) return toast("명령어를 써 주세요");
    const an = V.analyze(text), res = V.buildSpec(an, null), s = res.spec, sc = V.scoreSpec(s);
    if (!C[side]) { C[side] = new Game($("#cc-" + side), s, { autoplay: true }); C[side].start(); } else { C[side].setSpec(s); C[side].setAutoplay(true); }
    $(\`#cmp-\${side} [data-act=play]\`).textContent = "🎮 직접 해 보기"; renderPad($("#cpad-" + side), C[side]);
    $("#cinfo-" + side).innerHTML = \`<div class="cmp-score"><div class="ring" style="--v:\${sc.total}"><div>\${sc.total}</div></div><div><b>\${sc.level.icon} \${sc.level.name}</b><div class="small muted">🙋 내가 정한 재료 \${sc.items.filter((x) => x.ok).length}/7</div></div></div>
      <div class="glist" style="margin-top:6px">\${res.guessed.length ? res.guessed.map((g) => \`<div>🎲 <b>\${esc(g.label)}</b>: AI가 ‘\${esc(g.value)}’(으)로 추측</div>\`).join("") : \`<div style="color:var(--green);font-weight:800">AI가 추측한 것이 없어요 👍</div>\`}
      \${an.warnings.map((w) => \`<div class="warn \${w.type}" style="margin-top:4px">\${esc(w.text)}</div>\`).join("")}</div>
      <div class="hl" style="margin-top:6px;font-size:14px">\${highlight(text, an.marks)}</div>\`;
  }
  function initCompare() {
    $("#presets").innerHTML = PRESETS.map((p, i) => \`<button class="btn \${i ? "light" : "ghost"} sm" data-i="\${i}">\${p.name}</button>\`).join("");
    cmpCol("a", "🅰 명령어 A"); cmpCol("b", "🅱 명령어 B");
    $$("#presets button").forEach((b) => b.addEventListener("click", () => {
      $$("#presets button").forEach((x) => (x.className = "btn light sm")); b.className = "btn ghost sm";
      const p = PRESETS[+b.dataset.i];
      $("#cp-a").value = p.a; $("#cp-b").value = p.b; $("#cmp-q").innerHTML = "🤔 <b>생각해 보기</b> — " + esc(p.q);
      if ($("#view-compare").classList.contains("on")) { cmpMake("a"); cmpMake("b"); }
    }));
    const p = PRESETS[0]; $("#cp-a").value = p.a; $("#cp-b").value = p.b; $("#cmp-q").innerHTML = "🤔 <b>생각해 보기</b> — " + esc(p.q);
  }

  // ════════════════ 명령어 비법 ════════════════
  function initGuide() {
    const groups = [["🦸 캐릭터", "char"], ["🍎 좋은 물건", "item"], ["💣 나쁜 물건", "hazard"], ["🔷 도형 (색을 붙여 보세요)", "shape"]];
    const ents = L.ENTITIES.filter((e) => e[4].length);
    const dict = groups.map(([t, ty]) => \`<div class="dict-group">\${t}</div><div class="dict">\${ents.filter((e) => e[3] === ty).map((e) => \`<button data-w="\${esc(e[4][0])}">\${V.pic({ pic: e[2] })} \${esc(e[4][0])}</button>\`).join("")}</div>\`).join("")
      + \`<div class="dict-group">🧺 묶음 말 (이 안에서 AI가 골라요)</div><div class="dict">\${L.CATEGORIES.map((c) => \`<button data-w="\${esc(c[3][0])}">\${esc(c[3][0])} <span class="muted">(\${c[4].slice(0, 3).map((k) => V.pic(V.ENT[k])).join("")}…)</span></button>\`).join("")}</div>\`
      + \`<div class="dict-group">🖼️ 배경</div><div class="dict">\${L.BACKGROUNDS.map((b) => \`<button data-w="\${esc(b[2][0])}">\${esc(b[2][0])}</button>\`).join("")}<button data-w="밤하늘">밤하늘</button></div>\`
      + \`<div class="dict-group">🎨 색깔</div><div class="dict">\${L.COLORS.map((c) => \`<button data-w="\${esc(c[3][0])}"><span style="color:\${c[2]};text-shadow:0 0 1px #000">●</span> \${esc(c[3][0])}</button>\`).join("")}</div>\`
      + \`<div class="dict-group">🎯 게임 종류를 정하는 말</div><div class="dict">\${Object.keys(L.GENRES).map((g) => \`<button data-w="\${esc(L.GENRES[g].name)}">\${L.GENRES[g].icon} \${esc(L.GENRES[g].name)}</button>\`).join("")}</div>\`;
    const elements = V.ELEMENTS.map((e) => \`<li><b>\${e.icon} \${esc(e.name)}</b> <span class="muted small">(\${e.pts}점)</span><br><span class="small">\${esc(e.tip)}</span></li>\`).join("");
    $("#guide").innerHTML = \`
      <div class="panel gcard"><h3>🤖 바이브코딩이 뭐예요?</h3>
        <p>코드를 한 줄 한 줄 직접 쓰는 대신, <b>만들고 싶은 것을 말(명령어·프롬프트)로 설명</b>하면 AI가 코드를 써 주는 방법이에요.</p>
        <p>그래서 바이브코딩의 실력은 <b>“무엇을, 얼마나 정확하게 말하느냐”</b>예요.</p>
        <div class="formula"><span>① 말로 설명</span><i>→</i><span>② AI가 코드 작성</span><i>→</i><span>③ 실행해서 확인</span><i>→</i><span>④ 고쳐 달라고 말하기</span><i>↺</i></div></div>
      <div class="panel gcard"><h3>🧂 좋은 명령어의 7가지 재료</h3><ul style="padding-left:18px;margin:0">\${elements}</ul></div>
      <div class="panel gcard"><h3>🧪 명령어 공식</h3>
        <div class="formula"><span>누가</span><i>+</i><span>어디서</span><i>+</i><span>무엇을 하는</span><i>+</i><span>어떻게 움직여</span><i>+</i><span>규칙</span><i>+</i><span>꾸미기</span></div>
        <p class="small" style="margin-top:10px">예) <b>펭귄이</b> <b>눈 내리는 겨울에서</b> <b>물고기를 받는 게임</b>. <b>방향키로 움직여</b>. <b>폭탄에 닿으면 목숨이 줄고, 목숨은 3개, 1분 동안 해</b>. <b>점점 빨라지게, 효과음도 넣어 줘</b>.</p></div>
      <div class="panel gcard"><h3>✏️ 이렇게 바꿔 보세요</h3><div class="bad-good">
        <div class="b">😕 재밌는 게임 만들어 줘</div><div class="g">😀 토끼가 들판에서 당근을 모으는 게임. 여우 2마리가 쫓아와. 30초 안에 10개 모으면 성공.</div>
        <div class="b">😕 빠르게 해 줘</div><div class="g">😀 운석이 떨어지는 속도를 아주 빠르게 해 줘</div>
        <div class="b">😕 이상해, 고쳐 줘</div><div class="g">😀 폭탄은 빼 주고, 목숨은 5개로 해 줘</div></div></div>
      <div class="panel gcard"><h3>🌫️ AI가 헷갈리는 말</h3>
        <p><b>① 모호한 말</b> — ‘재밌는’, ‘멋진’, ‘예쁜’, ‘적당히’, ‘알아서’는 사람마다 뜻이 달라서 AI가 정할 수 없어요. → 숫자·이름·색깔로 바꿔 말해요.</p>
        <p><b>② 뜻이 여러 개인 말</b> — ‘배’(🍐/⛵), ‘눈’(❄️/👀), ‘밤’(🌙/🌰)은 앞뒤 말을 보고 뜻을 짐작해요. → ‘배를 타고’, ‘알밤’처럼 분명하게!</p>
        <p><b>③ 묶음 말</b> — ‘과일’, ‘동물’처럼 종류만 말하면 그 안에서 <b>무엇을 고를지는 AI가 정해요</b>. 원하는 것이 있으면 ‘사과’, ‘토끼’처럼 이름으로!</p>
        <p><b>④ AI가 모르는 말</b> — AI는 <b>배운 말만</b> 알아들어요. 아래 ‘AI 사전’에 없는 말은 비슷한 말로 바꿔요.</p></div>
      <div class="panel gcard"><h3>🔧 고쳐 달라고 할 때</h3><ul style="padding-left:18px;margin:0">
        <li><b>한 번에 한두 가지씩</b> 고쳐 달라고 해요. 무엇이 바뀌었는지 확인하기 쉬워요.</li>
        <li><b>무엇을 어떻게</b> 바꿀지 말해요. ‘이상해’보다 ‘배경을 우주로 바꿔 줘’.</li>
        <li>잘못 고쳐졌으면 <b>버전 기록(v1, v2…)</b>을 눌러 예전으로 돌아가요.</li>
        <li>‘🧠 AI가 이해한 것’에서 <b>🎲 AI 추측</b>이 남아 있는 재료를 찾아 하나씩 정해 줘요.</li></ul></div>
      <div class="panel gcard"><h3>🤝 바이브코딩 약속</h3><ul style="padding-left:18px;margin:0">
        <li>AI가 만든 결과는 <b>꼭 직접 실행해서 확인</b>해요. AI도 틀려요.</li>
        <li>명령어에 <b>내 이름·전화번호·사진 같은 개인정보</b>는 쓰지 않아요.</li>
        <li>친구 작품을 고쳐서 쓸 때는 <b>처음 만든 친구를 밝혀요</b>.</li>
        <li>AI가 다 해 주는 게 아니라, <b>무엇을 만들지 정하는 사람은 나</b>예요.</li></ul></div>
      <div class="panel gcard" style="grid-column:1/-1"><h3>📖 AI 사전 — 바이비가 알아듣는 말</h3><p class="small muted" style="margin:0">낱말을 누르면 🛠 만들기의 명령어 칸에 들어가요.</p>\${dict}</div>
      <div class="panel gcard" style="grid-column:1/-1"><details><summary style="cursor:pointer;font-weight:900">👩‍🏫 선생님께 (수업 운영 안내)</summary>
        <ul class="small" style="padding-left:18px">
          <li>이 앱의 AI는 <b>실제 생성형 AI가 아니라 규칙으로 동작하는 연습용 AI</b>임. 학생이 외부 AI를 직접 호출하지 않으므로 연령 약관·개인정보 문제가 없음. 인터넷이 끊겨도 동작함.</li>
          <li>명령어에 없는 부분은 AI가 <b>무작위로 추측</b>하도록 설계함. 같은 모호한 명령어를 여러 번 넣으면 결과가 달라지는 것을 학생이 직접 경험함(실제 생성형 AI의 비결정성 체험).</li>
          <li>추천 흐름(2차시): ① 비교 실험실 ‘짧게 vs 자세히’로 문제 제기 → ② 명령어 비법에서 7가지 재료 학습 → ③ 도전 미션 1~4로 관찰·설명 연습 → ④ 만들기에서 나만의 게임 제작·고치기 → ⑤ 공유 링크로 친구 작품 체험·피드백.</li>
          <li>학생 기록(미션 성공, 내 작품)은 <b>각 기기의 브라우저에만</b> 저장되며 서버로 전송하지 않음.</li></ul></details></div>\`;
    $$("#guide .dict button").forEach((b) => b.addEventListener("click", () => {
      const ta = $("#prompt"); ta.value = (ta.value ? ta.value.replace(/\\s*$/, " ") : "") + b.dataset.w; updateLive(); toast(\`‘\${b.dataset.w}’을(를) 명령어 칸에 넣었어요 (🛠 만들기)\`);
    }));
  }

  // ════════════════ 내 작품 ════════════════
  function renderGallery() {
    const gal = store.get("vibe.gallery.v1", []);
    if (!gal.length) { $("#gal").innerHTML = \`<div class="panel muted">아직 저장한 작품이 없어요. 🛠 만들기에서 게임을 만든 뒤 💾 저장을 눌러 보세요.</div>\`; return; }
    $("#gal").innerHTML = gal.map((g, i) => { const s = g.chain[g.chain.length - 1].s; return \`<div class="gitem"><div class="t">\${V.pic(s.player)} \${esc(g.title)}</div><div class="small muted">\${esc(g.at)} · v\${g.chain.length} · 명령어 점수 \${g.score}점</div><div class="p">\${g.chain.map((c, j) => \`<b>v\${j + 1}</b> \${esc(c.p)}\`).join("<br>")}</div><div class="row"><button class="btn primary sm" data-open="\${i}">▶ 열기</button><button class="btn light sm" data-link="\${i}">🔗 링크</button><button class="btn light sm" data-del="\${i}">🗑 삭제</button></div></div>\`; }).join("");
    $$("[data-open]").forEach((b) => b.addEventListener("click", () => { const g = gal[+b.dataset.open]; showView("make"); loadChain(g.chain, \`‘\${g.title}’을(를) 불러왔어요.\`); }));
    $$("[data-link]").forEach((b) => b.addEventListener("click", async () => { const g = gal[+b.dataset.link]; const ok = await copy(shareLink(g.chain.map((c, i) => ({ v: i + 1, prompt: c.p, spec: c.s })))); toast(ok ? "🔗 링크를 복사했어요" : "복사가 안 됐어요"); }));
    $$("[data-del]").forEach((b) => b.addEventListener("click", () => { if (!confirm("이 작품을 지울까요?")) return; gal.splice(+b.dataset.del, 1); store.set("vibe.gallery.v1", gal); renderGallery(); }));
  }

  // ════════════════ 탭 전환 ════════════════
  function showView(v) {
    $$("#tabs .tab").forEach((t) => t.classList.toggle("on", t.dataset.view === v));
    $$(".view").forEach((s) => s.classList.toggle("on", s.id === "view-" + v));
    // 보이지 않는 게임은 멈춰서 패드 배터리를 아낌
    if (S.game) (v === "make" ? S.game.start() : S.game.stop());
    if (v !== "mission") closeMissionQuiet(); else renderMissionList();
    ["a", "b"].forEach((k) => C[k] && (v === "compare" ? C[k].start() : C[k].stop()));
    if (v === "compare" && !C.a) { cmpMake("a"); cmpMake("b"); }
    if (v === "gallery") renderGallery();
    if (v === "make" && S.game) Game.active = S.game;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function closeMissionQuiet() { if (M.target || M.mine) { stopMissionGames(); $("#mission-detail").style.display = "none"; $("#mission-home").style.display = ""; } }

  $$("#tabs .tab").forEach((t) => t.addEventListener("click", () => showView(t.dataset.view)));
  initMake(); initCompare(); initGuide(); renderMissionList();
  window.__vibe = { S, M, C, MISSIONS, PRESETS, showView, send, openMission, checkMission };
})();

</script>
</body>
</html>
`;

export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }
    return new Response(APP_HTML, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-cache',
        'x-content-type-options': 'nosniff',
      },
    });
  },
};
