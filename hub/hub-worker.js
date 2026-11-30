/*
 * 다람쌤 앱 허브 — Cloudflare Worker
 * ──────────────────────────────────────────────────────────
 * 이 파일은 원본(템플릿)임. 화면(app.html)을 고친 뒤
 *   node build-hub-worker.mjs
 * 를 실행하면 hub-worker.js 가 새로 만들어짐.
 * Cloudflare 에는 hub-worker.js 를 올림.
 *
 * 필요한 설정 (Cloudflare 대시보드 → 이 Worker → Settings)
 *   1) Bindings → KV namespace → 변수 이름: HUB   (앱 목록 저장소)
 *   2) Variables and Secrets → Secret → 이름: TEACHER_CODE  (교사 모드 비밀번호)
 *
 * 저장하는 것: 앱 이름·아이콘·설명·주소 목록뿐. 학생 개인정보는 받지도 저장하지도 않음.
 */

const APP_HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>다람쌤 앱 허브</title>
<style>
/* 외부 글꼴·라이브러리 없음 — 학교망에서 CDN이 막혀도 그대로 뜸 */
:root{
  --bg:#FBF4E9; --card:#FFFDF8; --line:#E8DCC8; --text:#3D2B1F; --muted:#8A7562;
  --brown:#8B4513; --brown-dark:#5C2E0D; --orange:#E8871E; --orange-soft:#FDEBD3;
  --teacher:#2F6F8F; --teacher-soft:#E2F0F6; --warn:#B4541A; --warn-soft:#FFF1E0;
  --shadow:0 2px 8px rgba(92,46,13,.08);
}
@media (prefers-color-scheme: dark){
  :root:not([data-theme="light"]){
    --bg:#1F1A16; --card:#2A231E; --line:#40362E; --text:#F1E6DA; --muted:#B5A390;
    --brown:#E0A26B; --brown-dark:#F1C08F; --orange:#F2A04A; --orange-soft:#3D2C1C;
    --teacher:#7FC0DE; --teacher-soft:#1E3440; --warn:#F2A365; --warn-soft:#3B2718;
    --shadow:0 2px 8px rgba(0,0,0,.3);
  }
}
:root[data-theme="dark"]{
  --bg:#1F1A16; --card:#2A231E; --line:#40362E; --text:#F1E6DA; --muted:#B5A390;
  --brown:#E0A26B; --brown-dark:#F1C08F; --orange:#F2A04A; --orange-soft:#3D2C1C;
  --teacher:#7FC0DE; --teacher-soft:#1E3440; --warn:#F2A365; --warn-soft:#3B2718;
  --shadow:0 2px 8px rgba(0,0,0,.3);
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);
  font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","맑은 고딕",sans-serif;line-height:1.5}
button,input,select,textarea{font:inherit;color:inherit}
.wrap{max-width:1080px;margin:0 auto;padding:20px 16px 60px}
header{display:flex;flex-wrap:wrap;align-items:center;gap:12px;justify-content:space-between;margin-bottom:16px}
h1{margin:0;font-size:1.6rem;color:var(--brown-dark);display:flex;align-items:center;gap:8px}
.sub{margin:2px 0 0;color:var(--muted);font-size:.92rem}
.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.btn{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:8px 14px;cursor:pointer;
  box-shadow:var(--shadow);font-weight:600;white-space:nowrap}
.btn:hover{border-color:var(--orange)}
.btn.primary{background:var(--orange);border-color:var(--orange);color:#fff}
.btn.teacher{background:var(--teacher-soft);border-color:var(--teacher);color:var(--teacher)}
.btn.small{padding:5px 10px;font-size:.85rem;box-shadow:none}
.btn.danger{color:#C62828;border-color:#E7B4B4}
.btn.on{background:var(--teacher);border-color:var(--teacher);color:#fff}
.search{flex:1 1 220px;min-width:0;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 18px}
.tab{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:6px 14px;cursor:pointer;font-weight:600}
.tab[aria-selected="true"]{background:var(--brown);border-color:var(--brown);color:#fff}
.section-title{margin:22px 0 10px;font-size:1.05rem;color:var(--brown);display:flex;align-items:center;gap:6px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;box-shadow:var(--shadow);
  display:flex;flex-direction:column;gap:8px;min-width:0;position:relative}
.card.need{border-style:dashed;border-color:var(--warn);background:var(--warn-soft)}
.card-top{display:flex;gap:10px;align-items:flex-start}
.icon{font-size:2rem;line-height:1;width:44px;height:44px;display:grid;place-items:center;background:var(--orange-soft);border-radius:12px;flex:none}
.name{font-weight:800;font-size:1.05rem;word-break:keep-all}
.desc{color:var(--muted);font-size:.86rem;word-break:keep-all}
.badges{display:flex;gap:4px;flex-wrap:wrap}
.badge{font-size:.72rem;padding:1px 8px;border-radius:999px;background:var(--orange-soft);color:var(--brown)}
.badge.t{background:var(--teacher-soft);color:var(--teacher)}
.badge.w{background:var(--warn-soft);color:var(--warn);border:1px solid var(--warn)}
.actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}
.actions a,.actions button{text-decoration:none}
.open{flex:1;text-align:center}
.star{position:absolute;top:10px;right:10px;border:none;background:none;cursor:pointer;font-size:1.15rem;opacity:.35;padding:2px}
.star.on{opacity:1}
.edit-row{display:flex;gap:4px;flex-wrap:wrap;border-top:1px dashed var(--line);padding-top:8px}
.empty{color:var(--muted);text-align:center;padding:40px 0}
.notice{background:var(--teacher-soft);border:1px solid var(--teacher);color:var(--text);border-radius:12px;padding:10px 14px;font-size:.9rem;margin-bottom:12px}
footer{margin-top:40px;color:var(--muted);font-size:.82rem;text-align:center}
/* 대화상자 */
dialog{border:none;border-radius:16px;padding:0;background:var(--card);color:var(--text);width:min(520px,calc(100% - 32px));box-shadow:0 10px 40px rgba(0,0,0,.3)}
dialog::backdrop{background:rgba(0,0,0,.45)}
.dlg{padding:18px}
.dlg h2{margin:0 0 12px;font-size:1.2rem}
.field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.field label{font-weight:700;font-size:.88rem}
.field input,.field select,.field textarea{padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);width:100%}
.field small{color:var(--muted)}
.row2{display:grid;grid-template-columns:90px 1fr;gap:10px}
.dlg-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:6px}
/* QR 전체화면 */
.qr-ov{position:fixed;inset:0;background:#fff;color:#000;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:50;cursor:pointer;padding:16px}
.qr-ov.show{display:flex}
.qr-ov svg{width:min(70vmin,560px);height:auto}
.qr-ov .qn{font-size:clamp(1.4rem,4vw,2.4rem);font-weight:800}
.qr-ov .qu{font-size:clamp(.9rem,2vw,1.2rem);word-break:break-all;text-align:center}
.qr-ov .qh{color:#666;font-size:.9rem}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--brown-dark);color:var(--bg);padding:10px 18px;border-radius:999px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:60}
.toast.show{opacity:1}
@media (max-width:520px){ h1{font-size:1.3rem} .grid{grid-template-columns:1fr} }
</style>
<style>
.banner{border-radius:12px;padding:10px 14px;font-size:.9rem;margin-bottom:12px;border:1px solid var(--warn);background:var(--warn-soft);color:var(--text)}
.saving{font-size:.85rem;color:var(--muted)}
.check{display:flex;gap:6px;align-items:center;font-size:.9rem;margin-bottom:10px}
.err{color:#C62828;font-size:.88rem;min-height:1.2em;margin:0 0 6px}
.loading{color:var(--muted);text-align:center;padding:40px 0}
.del-x{color:#C62828}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>🐿️ 다람쌤 앱 허브</h1>
      <p class="sub">우리 반에서 쓰는 앱을 한곳에 모았어요. 카드를 눌러 바로 들어가요.</p>
    </div>
    <div class="toolbar">
      <button class="btn" id="btn-theme" title="화면 밝기 바꾸기">🌓</button>
      <button class="btn teacher" id="btn-mode">🔒 선생님 모드</button>
    </div>
  </header>

  <div id="banner"></div>

  <div id="teacher-bar" hidden>
    <div class="notice">선생님 모드: 앱을 추가·삭제·고칠 수 있고, 바꾼 내용은 <b>모든 기기에 바로 반영</b>돼요. 학생에게 TV로 보여 줄 때는 모드를 끄세요.</div>
    <div class="toolbar" style="margin-bottom:8px">
      <button class="btn primary" id="btn-add">＋ 앱 추가</button>
      <button class="btn" id="btn-edit">✏️ 편집 모드</button>
      <button class="btn" id="btn-export">💾 목록 내보내기</button>
      <button class="btn" id="btn-import">📂 목록 불러오기</button>
      <button class="btn danger" id="btn-reset">↺ 처음 목록으로</button>
      <span class="saving" id="saving"></span>
      <input type="file" id="file-import" accept="application/json,.json" hidden>
    </div>
  </div>

  <div class="toolbar">
    <input class="search" id="search" type="search" placeholder="🔍 앱 이름으로 찾기" autocomplete="off">
  </div>
  <div class="tabs" id="tabs" role="tablist"></div>
  <main id="list"><p class="loading">앱 목록을 불러오는 중…</p></main>

  <footer>
    앱 목록은 선생님 모드에서만 바꿀 수 있어요. ⭐ 즐겨찾기는 이 기기에만 저장돼요.<br>
    학생 개인정보는 이 허브에 저장하지 않아요.
  </footer>
</div>

<!-- 선생님 모드 로그인 -->
<dialog id="dlg-login">
  <form class="dlg" id="form-login" method="dialog">
    <h2>🔒 선생님 모드</h2>
    <div class="field"><label for="f-code">교사 비밀번호</label>
      <input id="f-code" type="password" autocomplete="current-password" required></div>
    <label class="check"><input type="checkbox" id="f-remember"> 이 기기에서 비밀번호 기억하기 (교사용 기기에서만)</label>
    <p class="err" id="login-err"></p>
    <div class="dlg-actions">
      <button type="button" class="btn" id="login-cancel">취소</button>
      <button type="submit" class="btn primary">들어가기</button>
    </div>
  </form>
</dialog>

<!-- 앱 추가·편집 -->
<dialog id="dlg">
  <form class="dlg" id="form" method="dialog">
    <h2 id="dlg-title">앱 추가</h2>
    <div class="row2">
      <div class="field"><label for="f-icon">아이콘</label><input id="f-icon" maxlength="8" placeholder="📦"></div>
      <div class="field"><label for="f-name">이름 *</label><input id="f-name" required maxlength="30"></div>
    </div>
    <div class="field"><label for="f-desc">한 줄 설명</label><input id="f-desc" maxlength="60"></div>
    <div class="field"><label for="f-url">학생용 주소</label><input id="f-url" type="url" placeholder="https://...">
      <small>비워 두면 '주소 입력 필요' 카드로 남고, 학생 화면에는 보이지 않아요.</small></div>
    <div class="field"><label for="f-turl">선생님용 주소 (선택)</label><input id="f-turl" type="url" placeholder="https://.../teacher.html">
      <small>선생님 모드에서만 버튼이 보이고, 학생 기기에는 주소가 전송되지 않아요.</small></div>
    <div class="row2" style="grid-template-columns:1fr 1fr">
      <div class="field"><label for="f-cat">분류</label><select id="f-cat"></select></div>
      <div class="field"><label for="f-teacherOnly">누가 쓰나요?</label>
        <select id="f-teacherOnly"><option value="0">학생도 사용</option><option value="1">선생님만 사용</option></select></div>
    </div>
    <div class="dlg-actions">
      <button type="button" class="btn danger" id="dlg-del" hidden>🗑️ 삭제</button>
      <span style="flex:1"></span>
      <button type="button" class="btn" id="dlg-cancel">취소</button>
      <button type="submit" class="btn primary" id="dlg-save">저장</button>
    </div>
  </form>
</dialog>

<div class="qr-ov" id="qr-ov" role="dialog" aria-label="QR 코드 크게 보기">
  <div class="qn" id="qr-name"></div>
  <div id="qr-box"></div>
  <div class="qu" id="qr-url"></div>
  <div class="qh">화면을 누르거나 ESC를 누르면 닫혀요</div>
</div>
<div class="toast" id="toast"></div>

<script>
(function(){
"use strict";

var CATS = [
  { id:"learn",  name:"📚 공부해요" },
  { id:"class",  name:"🧑‍🏫 수업 도구" },
  { id:"manage", name:"🏦 학급 운영" },
  { id:"play",   name:"🎲 쉬는 시간" },
  { id:"etc",    name:"📦 기타" }
];

/* ── 브라우저 저장(즐겨찾기·화면 설정·교사 비밀번호) — 막혀 있어도 동작 ── */
function getPref(k, def){ try { var v = localStorage.getItem("daramHub."+k); return v === null ? def : v; } catch(e){ return def; } }
function setPref(k, v){ try { if (v === null) localStorage.removeItem("daramHub."+k); else localStorage.setItem("daramHub."+k, v); } catch(e){} }
function getSess(k){ try { return sessionStorage.getItem("daramHub."+k); } catch(e){ return null; } }
function setSess(k, v){ try { if (v === null) sessionStorage.removeItem("daramHub."+k); else sessionStorage.setItem("daramHub."+k, v); } catch(e){} }

var favs = []; try { favs = JSON.parse(getPref("favs","[]")) || []; } catch(e){ favs = []; }
var apps = [];
var ui = { teacher:false, edit:false, cat:getPref("cat","all"), q:"", storage:true, loaded:false };
var teacherCode = getSess("code") || getPref("code", null);

var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function safeUrl(u){ u = String(u||"").trim(); return /^https?:\\/\\//i.test(u) ? u : ""; }
function toast(msg){ var t=$("toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(toast._t); toast._t=setTimeout(function(){t.classList.remove("show");},2000); }
function find(id){ for (var i=0;i<apps.length;i++) if (apps[i].id===id) return apps[i]; return null; }
function saveFavs(){ setPref("favs", JSON.stringify(favs)); }

/* ── 서버와 주고받기 ── */
function api(method, path, body){
  var h = { "content-type":"application/json" };
  if (teacherCode) h["x-teacher-code"] = teacherCode;
  return fetch(path, { method:method, headers:h, body: body ? JSON.stringify(body) : undefined, cache:"no-store" })
    .then(function(r){ return r.json().catch(function(){ return { ok:false, error:"서버 응답을 읽지 못했어요." }; })
      .then(function(d){ d._status = r.status; return d; }); });
}
function loadApps(){
  return api("GET", "/api/apps").then(function(d){
    if (!d.ok) throw new Error(d.error || "불러오기 실패");
    apps = d.apps || []; ui.storage = d.storage !== false; ui.loaded = true;
    if (teacherCode && !d.teacher) { forgetCode(); }        // 비밀번호가 바뀐 경우
    ui.teacher = !!d.teacher; if (!ui.teacher) ui.edit = false;
    render();
  }).catch(function(){
    ui.loaded = true;
    $("list").innerHTML = '<p class="empty">앱 목록을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.</p>';
  });
}
function forgetCode(){ teacherCode = null; setSess("code", null); setPref("code", null); }

var saveSeq = 0;
function pushApps(msg){
  var my = ++saveSeq;
  $("saving").textContent = "저장 중…";
  return api("PUT", "/api/apps", { apps: apps }).then(function(d){
    if (my !== saveSeq) return;
    if (!d.ok) {
      $("saving").textContent = "";
      alert("저장하지 못했어요: " + (d.error || "알 수 없는 오류"));
      if (d._status === 401) { forgetCode(); }
      return loadApps();
    }
    apps = d.apps; $("saving").textContent = "✔ 모든 기기에 저장됨"; render(); if (msg) toast(msg);
  }).catch(function(){ $("saving").textContent = ""; alert("인터넷 연결 문제로 저장하지 못했어요."); return loadApps(); });
}

/* ── 화면 그리기 ── */
function renderTabs(){
  var used = {}; apps.forEach(function(a){ used[a.cat] = true; });
  var tabs = [{id:"all",name:"전체"},{id:"fav",name:"⭐ 즐겨찾기"}].concat(CATS.filter(function(c){ return used[c.id] || ui.cat === c.id; }));
  $("tabs").innerHTML = tabs.map(function(t){
    return '<button class="tab" role="tab" data-cat="'+t.id+'" aria-selected="'+(ui.cat===t.id)+'">'+esc(t.name)+'</button>';
  }).join("");
}
function visibleApps(){
  var q = ui.q.trim().toLowerCase();
  return apps.filter(function(a){
    if (!ui.teacher && (a.teacherOnly || !safeUrl(a.url))) return false;
    if (ui.cat === "fav" && favs.indexOf(a.id) < 0) return false;
    if (ui.cat !== "all" && ui.cat !== "fav" && a.cat !== ui.cat) return false;
    if (q && (a.name+" "+(a.desc||"")).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function cardHtml(a){
  var url = safeUrl(a.url), turl = safeUrl(a.turl), fav = favs.indexOf(a.id) >= 0, id = esc(a.id);
  var b = [];
  if (a.teacherOnly) b.push('<span class="badge t">선생님용</span>');
  if (!url) b.push('<span class="badge w">주소 입력 필요</span>');
  var acts = [];
  if (url) acts.push('<a class="btn primary open" href="'+esc(url)+'" target="_blank" rel="noopener">열기</a>');
  else if (ui.teacher) acts.push('<button class="btn open" data-act="edit" data-id="'+id+'">주소 넣기</button>');
  if (ui.teacher && turl) acts.push('<a class="btn teacher" href="'+esc(turl)+'" target="_blank" rel="noopener" title="선생님 화면">🧑‍🏫</a>');
  if (url && !a.teacherOnly) acts.push('<button class="btn" data-act="qr" data-id="'+id+'" title="QR 크게 보기">QR</button>');
  if (url) acts.push('<button class="btn" data-act="copy" data-id="'+id+'" title="주소 복사">🔗</button>');
  var edit = (ui.teacher && ui.edit) ?
    '<div class="edit-row">'+
      '<button class="btn small" data-act="up" data-id="'+id+'">◀ 앞으로</button>'+
      '<button class="btn small" data-act="down" data-id="'+id+'">뒤로 ▶</button>'+
      '<button class="btn small" data-act="edit" data-id="'+id+'">✏️ 고치기</button>'+
      '<button class="btn small del-x" data-act="del" data-id="'+id+'">🗑️ 삭제</button>'+
    '</div>' : '';
  return '<article class="card'+(url?'':' need')+'">'+
    '<button class="star'+(fav?' on':'')+'" data-act="fav" data-id="'+id+'" aria-label="즐겨찾기">⭐</button>'+
    '<div class="card-top"><div class="icon">'+esc(a.icon||"📦")+'</div>'+
      '<div style="min-width:0;padding-right:22px"><div class="name">'+esc(a.name)+'</div><div class="desc">'+esc(a.desc||"")+'</div></div></div>'+
    (b.length?'<div class="badges">'+b.join("")+'</div>':'')+
    '<div class="actions">'+acts.join("")+'</div>'+edit+
  '</article>';
}
function render(){
  $("teacher-bar").hidden = !ui.teacher;
  $("btn-mode").textContent = ui.teacher ? "🔓 선생님 모드 끄기" : "🔒 선생님 모드";
  $("btn-mode").classList.toggle("on", ui.teacher);
  $("btn-edit").classList.toggle("on", ui.edit);
  $("banner").innerHTML = (ui.teacher && !ui.storage) ?
    '<div class="banner">⚠️ 저장소(KV)가 연결되지 않아 바꾼 내용을 저장할 수 없어요. Cloudflare에서 KV 바인딩 이름을 <b>HUB</b>로 연결해 주세요.</div>' : '';
  renderTabs();
  var list = visibleApps(), html = "";
  if (!list.length) {
    if (ui.cat === "fav") html = '<p class="empty">카드 오른쪽 위 ⭐을 누르면 여기에 모여요.</p>';
    else if (ui.q.trim()) html = '<p class="empty">찾는 앱이 없어요.</p>';
    else html = '<p class="empty">아직 등록된 앱이 없어요.'+(ui.teacher?'<br>[＋ 앱 추가]를 눌러 넣어 보세요.':'<br>선생님이 곧 앱을 넣어 주실 거예요.')+'</p>';
  } else if (ui.cat === "all" && !ui.q.trim()) {
    var favApps = list.filter(function(a){ return favs.indexOf(a.id) >= 0; });
    if (favApps.length) html += '<h2 class="section-title">⭐ 즐겨찾기</h2><div class="grid">'+favApps.map(cardHtml).join("")+'</div>';
    CATS.forEach(function(c){
      var g = list.filter(function(a){ return a.cat === c.id; });
      if (g.length) html += '<h2 class="section-title">'+esc(c.name)+'</h2><div class="grid">'+g.map(cardHtml).join("")+'</div>';
    });
  } else {
    html = '<div class="grid">'+list.map(cardHtml).join("")+'</div>';
  }
  $("list").innerHTML = html;
}

/* ── 선생님 모드 로그인 ── */
$("btn-mode").onclick = function(){
  if (ui.teacher) {                                   // 끄기
    forgetCode(); ui.teacher = false; ui.edit = false; $("saving").textContent = "";
    loadApps(); toast("선생님 모드를 껐어요"); return;
  }
  $("login-err").textContent = ""; $("f-code").value = ""; $("f-remember").checked = false;
  $("dlg-login").showModal(); setTimeout(function(){ $("f-code").focus(); }, 30);
};
$("login-cancel").onclick = function(){ $("dlg-login").close(); };
$("form-login").addEventListener("submit", function(e){
  e.preventDefault();
  var code = $("f-code").value; if (!code) return;
  $("login-err").textContent = "확인 중…";
  api("POST", "/api/login", { code: code }).then(function(d){
    if (!d.ok) { $("login-err").textContent = d.error || "들어가지 못했어요."; return; }
    teacherCode = code;
    if ($("f-remember").checked) setPref("code", code); else setSess("code", code);
    $("dlg-login").close(); toast("선생님 모드를 켰어요");
    loadApps();
  }).catch(function(){ $("login-err").textContent = "인터넷 연결을 확인해 주세요."; });
});

/* ── 앱 추가·편집 대화상자 ── */
var editingId = null;
$("f-cat").innerHTML = CATS.map(function(c){ return '<option value="'+c.id+'">'+esc(c.name)+'</option>'; }).join("");
function openDialog(id){
  editingId = id || null;
  var a = id ? find(id) : { icon:"", name:"", desc:"", url:"", turl:"", cat:(CATS.some(function(c){return c.id===ui.cat;})?ui.cat:"learn"), teacherOnly:false };
  $("dlg-title").textContent = id ? "앱 고치기" : "앱 추가";
  $("f-icon").value = a.icon||""; $("f-name").value = a.name||""; $("f-desc").value = a.desc||"";
  $("f-url").value = a.url||""; $("f-turl").value = a.turl||""; $("f-cat").value = a.cat||"learn";
  $("f-teacherOnly").value = a.teacherOnly ? "1" : "0";
  $("dlg-del").hidden = !id;
  $("dlg").showModal();
  setTimeout(function(){ (a.name ? $("f-url") : $("f-name")).focus(); }, 30);
}
function deleteApp(id){
  var a = find(id); if (!a) return false;
  if (!confirm("'"+a.name+"' 카드를 지울까요?\\n모든 기기에서 사라져요.")) return false;
  apps = apps.filter(function(x){ return x.id !== id; });
  favs = favs.filter(function(x){ return x !== id; }); saveFavs();
  render(); pushApps("지웠어요"); return true;
}
$("form").addEventListener("submit", function(e){
  e.preventDefault();
  var name = $("f-name").value.trim(); if (!name) return;
  var url = $("f-url").value.trim(), turl = $("f-turl").value.trim();
  if (url && !safeUrl(url)) { alert("학생용 주소는 https:// 로 시작해야 해요."); return; }
  if (turl && !safeUrl(turl)) { alert("선생님용 주소는 https:// 로 시작해야 해요."); return; }
  var data = { icon:$("f-icon").value.trim()||"📦", name:name, desc:$("f-desc").value.trim(), url:url, turl:turl,
               cat:$("f-cat").value, teacherOnly:$("f-teacherOnly").value==="1" };
  if (editingId) { var a = find(editingId); Object.keys(data).forEach(function(k){ a[k]=data[k]; }); }
  else { data.id = "app" + Date.now().toString(36); apps.push(data); }
  $("dlg").close(); render(); pushApps(editingId ? "고쳤어요" : "추가했어요");
});
$("dlg-cancel").onclick = function(){ $("dlg").close(); };
$("dlg-del").onclick = function(){ if (deleteApp(editingId)) $("dlg").close(); };

/* ── 카드 버튼 ── */
$("list").addEventListener("click", function(e){
  var el = e.target.closest("[data-act]"); if (!el) return;
  var id = el.getAttribute("data-id"), act = el.getAttribute("data-act"), a = find(id); if (!a) return;
  if (act === "fav") {
    var i = favs.indexOf(id); if (i>=0) favs.splice(i,1); else favs.push(id);
    saveFavs(); render();
  } else if (act === "edit") openDialog(id);
  else if (act === "del") deleteApp(id);
  else if (act === "copy") copyText(safeUrl(a.url));
  else if (act === "qr") showQr(a);
  else if (act === "up" || act === "down") {
    var idx = apps.indexOf(a), dir = act === "up" ? -1 : 1, j = idx + dir;
    while (j >= 0 && j < apps.length && apps[j].cat !== a.cat) j += dir;   // 같은 분류 안에서만 이동
    if (j < 0 || j >= apps.length) return;
    apps[idx] = apps[j]; apps[j] = a; render(); pushApps();
  }
});
function copyText(t){
  if (!t) return;
  var done = function(){ toast("주소를 복사했어요"); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
  function fallback(){ var ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); done(); }catch(e){ prompt("이 주소를 복사하세요", t); } ta.remove(); }
}

/* ── QR 전체화면 (TV·빔 프로젝터용) ── */
function showQr(a){
  var url = safeUrl(a.url); if (!url) return;
  $("qr-box").innerHTML = qrSvg(url) || "<p>주소가 너무 길어 QR을 만들 수 없어요.</p>";
  $("qr-name").textContent = (a.icon||"") + " " + a.name;
  $("qr-url").textContent = url;
  $("qr-ov").classList.add("show");
}
$("qr-ov").onclick = function(){ $("qr-ov").classList.remove("show"); };
document.addEventListener("keydown", function(e){ if (e.key === "Escape") $("qr-ov").classList.remove("show"); });

/* ── 상단 버튼 ── */
$("tabs").addEventListener("click", function(e){
  var t = e.target.closest(".tab"); if (!t) return;
  ui.cat = t.getAttribute("data-cat"); setPref("cat", ui.cat); render();
});
$("search").addEventListener("input", function(){ ui.q = this.value; render(); });
$("btn-edit").onclick = function(){ ui.edit = !ui.edit; render(); };
$("btn-add").onclick = function(){ openDialog(null); };
$("btn-reset").onclick = function(){
  if (!confirm("추가·수정한 앱이 모두 지워지고 처음 목록(다람연산·아이디어 보드·학급은행)으로 돌아가요.\\n먼저 [목록 내보내기]로 백업해 두는 것을 권해요. 계속할까요?")) return;
  api("POST", "/api/apps/reset").then(function(d){
    if (!d.ok) { alert(d.error || "되돌리지 못했어요."); return; }
    toast("처음 목록으로 돌렸어요"); loadApps();
  });
};
$("btn-export").onclick = function(){
  var blob = new Blob([JSON.stringify({ type:"daram-hub", version:1, apps:apps }, null, 2)], {type:"application/json"});
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "앱허브-목록.json";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
};
$("btn-import").onclick = function(){ $("file-import").click(); };
$("file-import").onchange = function(){
  var f = this.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function(){
    try {
      var d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.apps)) throw 0;
      if (!confirm("지금 목록을 파일의 앱 " + d.apps.length + "개로 바꿀까요?")) return;
      apps = d.apps; render(); pushApps("목록을 불러왔어요");
    } catch(e){ alert("앱 허브 목록 파일이 아니에요."); }
  };
  r.readAsText(f); this.value = "";
};
var THEMES = ["auto","light","dark"];
function applyTheme(t){ if (t==="auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t); }
applyTheme(getPref("theme","auto"));
$("btn-theme").onclick = function(){
  var t = THEMES[(THEMES.indexOf(getPref("theme","auto"))+1)%3]; setPref("theme", t); applyTheme(t);
  toast(t==="auto"?"기기 설정 따라가기":t==="light"?"밝은 화면":"어두운 화면");
};


  // ── 아주 작은 QR 코드 생성기 (바이트 모드, 오류정정 L, 버전 1~10) ──
  // 외부 라이브러리 없이 동작하도록 앱 안에 직접 넣음.
  function qrMatrix(text) {
    // 오류정정 L 기준 [EC코드워드수, 그룹1블록수, 그룹1데이터수, 그룹2블록수, 그룹2데이터수]
    var EC = {
      1:[7,1,19,0,0], 2:[10,1,34,0,0], 3:[15,1,55,0,0], 4:[20,1,80,0,0], 5:[26,1,108,0,0],
      6:[18,2,68,0,0], 7:[20,2,78,0,0], 8:[24,2,97,0,0], 9:[30,2,116,0,0], 10:[18,2,68,2,69]
    };
    var ALIGN = {1:[],2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38],8:[6,24,42],9:[6,26,46],10:[6,28,50]};
    var REMAIN = {1:0,2:7,3:7,4:7,5:7,6:7,7:0,8:0,9:0,10:0};
    var FORMAT_L = [0x77C4,0x72F3,0x7DAA,0x789D,0x662F,0x6318,0x6C41,0x6976];
    var VERINFO = {7:0x07C94,8:0x085BC,9:0x09A99,10:0x0A4D3};

    // GF(256) 표
    var EXP = new Array(512), LOG = new Array(256), x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    function gmul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

    function genPoly(n) {
      var g = [1];
      for (var i = 0; i < n; i++) {
        var res = [];
        for (var k = 0; k <= g.length; k++) res.push(0);
        for (var j = 0; j < g.length; j++) { res[j] ^= g[j]; res[j + 1] ^= gmul(g[j], EXP[i]); }
        g = res;
      }
      return g;
    }
    function ecBytes(block, ecLen) {
      var g = genPoly(ecLen), rem = block.slice();
      for (var i = 0; i < ecLen; i++) rem.push(0);
      for (i = 0; i < block.length; i++) {
        var coef = rem[i];
        if (coef !== 0) for (var j = 1; j < g.length; j++) rem[i + j] ^= gmul(g[j], coef);
      }
      return rem.slice(block.length);
    }

    // UTF-8 바이트로
    var data = [];
    for (i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (c < 0x80) data.push(c);
      else if (c < 0x800) data.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0xD800 || c >= 0xE000) data.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else { i++; var cp = 0x10000 + (((c & 0x3FF) << 10) | (text.charCodeAt(i) & 0x3FF));
             data.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)); }
    }

    // 들어갈 수 있는 가장 작은 버전 고르기
    var ver = 0;
    for (var v = 1; v <= 10; v++) {
      var t0 = EC[v], capBytes = t0[1] * t0[2] + t0[3] * t0[4];
      if (4 + (v < 10 ? 8 : 16) + data.length * 8 <= capBytes * 8) { ver = v; break; }
    }
    if (!ver) return null; // 너무 긴 주소 — QR 생략

    var t = EC[ver], ecLen = t[0];
    var totalData = t[1] * t[2] + t[3] * t[4];

    // 비트열 만들기
    var bits = [];
    function push(val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1); }
    push(4, 4);
    push(data.length, ver < 10 ? 8 : 16);
    for (i = 0; i < data.length; i++) push(data[i], 8);
    push(0, Math.min(4, totalData * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var bytes = [];
    for (i = 0; i < bits.length; i += 8) {
      var byte = 0;
      for (var j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      bytes.push(byte);
    }
    var pad = [0xEC, 0x11], p = 0;
    while (bytes.length < totalData) bytes.push(pad[(p++) & 1]);

    // 블록 나누고 오류정정 붙이고 섞기
    var dBlocks = [], eBlocks = [], off = 0;
    function take(n, count) {
      for (var k = 0; k < count; k++) {
        var blk = bytes.slice(off, off + n); off += n;
        dBlocks.push(blk); eBlocks.push(ecBytes(blk, ecLen));
      }
    }
    take(t[2], t[1]);
    if (t[3]) take(t[4], t[3]);
    var maxLen = Math.max(t[2], t[4]), stream = [];
    for (i = 0; i < maxLen; i++) for (var b2 = 0; b2 < dBlocks.length; b2++) if (i < dBlocks[b2].length) stream.push(dBlocks[b2][i]);
    for (i = 0; i < ecLen; i++) for (b2 = 0; b2 < eBlocks.length; b2++) stream.push(eBlocks[b2][i]);

    var allBits = [];
    for (i = 0; i < stream.length; i++) for (j = 7; j >= 0; j--) allBits.push((stream[i] >> j) & 1);
    for (i = 0; i < REMAIN[ver]; i++) allBits.push(0);

    // 판 만들기
    var size = 17 + 4 * ver, m = [], fixed = [];
    for (var r = 0; r < size; r++) {
      m.push([]); fixed.push([]);
      for (var c = 0; c < size; c++) { m[r].push(0); fixed[r].push(0); }
    }
    function set(row, col, val) { if (row >= 0 && row < size && col >= 0 && col < size) { m[row][col] = val ? 1 : 0; fixed[row][col] = 1; } }

    function finder(r0, c0) {
      for (var r = -1; r <= 7; r++) for (var c = -1; c <= 7; c++) {
        var on = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6)) || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        set(r0 + r, c0 + c, on);
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

    for (i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }

    var ap = ALIGN[ver], last = ap.length - 1;
    for (var ai = 0; ai <= last; ai++) for (var bi = 0; bi <= last; bi++) {
      if ((ai === 0 && bi === 0) || (ai === 0 && bi === last) || (ai === last && bi === 0)) continue;
      for (r = -2; r <= 2; r++) for (c = -2; c <= 2; c++) {
        set(ap[ai] + r, ap[bi] + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
      }
    }

    set(size - 8, 8, 1); // 항상 검은 칸

    // 형식/버전 정보 자리 미리 잡아두기
    for (i = 0; i <= 8; i++) { fixed[8][i] = 1; fixed[i][8] = 1; }
    for (i = 0; i < 8; i++) { fixed[8][size - 1 - i] = 1; fixed[size - 1 - i][8] = 1; }
    if (ver >= 7) for (i = 0; i < 18; i++) { fixed[i / 3 | 0][size - 11 + i % 3] = 1; fixed[size - 11 + i % 3][i / 3 | 0] = 1; }

    // 데이터 채우기 (오른쪽 아래에서 지그재그)
    var idx = 0, col2 = size - 1, up = true;
    while (col2 > 0) {
      if (col2 === 6) col2--;
      for (var k2 = 0; k2 < size; k2++) {
        var row2 = up ? size - 1 - k2 : k2;
        for (var d = 0; d < 2; d++) {
          var cc = col2 - d;
          if (fixed[row2][cc]) continue;
          m[row2][cc] = idx < allBits.length ? allBits[idx] : 0;
          idx++;
        }
      }
      col2 -= 2; up = !up;
    }

    function maskAt(k, r, c) {
      if (k === 0) return (r + c) % 2 === 0;
      if (k === 1) return r % 2 === 0;
      if (k === 2) return c % 3 === 0;
      if (k === 3) return (r + c) % 3 === 0;
      if (k === 4) return ((r / 2 | 0) + (c / 3 | 0)) % 2 === 0;
      if (k === 5) return (r * c) % 2 + (r * c) % 3 === 0;
      if (k === 6) return ((r * c) % 2 + (r * c) % 3) % 2 === 0;
      return ((r + c) % 2 + (r * c) % 3) % 2 === 0;
    }

    function penalty(g) {
      var n = g.length, score = 0, i, j, run, prev;
      // 규칙1: 같은 색 5칸 이상 연속
      for (i = 0; i < n; i++) {
        run = 1; prev = g[i][0];
        for (j = 1; j < n; j++) { if (g[i][j] === prev) run++; else { if (run >= 5) score += run - 2; run = 1; prev = g[i][j]; } }
        if (run >= 5) score += run - 2;
        run = 1; prev = g[0][i];
        for (j = 1; j < n; j++) { if (g[j][i] === prev) run++; else { if (run >= 5) score += run - 2; run = 1; prev = g[j][i]; } }
        if (run >= 5) score += run - 2;
      }
      // 규칙2: 2x2 같은 색 덩어리
      for (i = 0; i < n - 1; i++) for (j = 0; j < n - 1; j++) {
        var q = g[i][j];
        if (q === g[i][j + 1] && q === g[i + 1][j] && q === g[i + 1][j + 1]) score += 3;
      }
      // 규칙3: 1011101 앞뒤로 흰칸 4개인 무늬
      var P1 = [1,0,1,1,1,0,1,0,0,0,0], P2 = [0,0,0,0,1,0,1,1,1,0,1];
      function match(arr, s, pat) {
        for (var z = 0; z < 11; z++) if (arr[s + z] !== pat[z]) return false;
        return true;
      }
      for (i = 0; i < n; i++) {
        var rowArr = g[i], colArr = [];
        for (j = 0; j < n; j++) colArr.push(g[j][i]);
        for (j = 0; j + 11 <= n; j++) {
          if (match(rowArr, j, P1) || match(rowArr, j, P2)) score += 40;
          if (match(colArr, j, P1) || match(colArr, j, P2)) score += 40;
        }
      }
      // 규칙4: 검은 칸 비율이 50%에서 멀수록 감점
      var dark = 0;
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) dark += g[i][j];
      var pct = dark * 100 / (n * n);
      score += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return score;
    }

    // 마스크 8개 중 가장 점수 낮은 것 고르기
    var best = null, bestScore = Infinity, bestMask = 0;
    for (var mk = 0; mk < 8; mk++) {
      var g2 = [];
      for (r = 0; r < size; r++) {
        g2.push([]);
        for (c = 0; c < size; c++) g2[r].push(fixed[r][c] ? m[r][c] : (m[r][c] ^ (maskAt(mk, r, c) ? 1 : 0)));
      }
      // 형식 정보 써넣기
      var fmt = FORMAT_L[mk];
      function fbit(z) { return (fmt >> z) & 1; }
      for (i = 0; i <= 5; i++) g2[i][8] = fbit(i);
      g2[7][8] = fbit(6); g2[8][8] = fbit(7); g2[8][7] = fbit(8);
      for (i = 9; i < 15; i++) g2[8][14 - i] = fbit(i);
      for (i = 0; i < 8; i++) g2[8][size - 1 - i] = fbit(i);
      for (i = 8; i < 15; i++) g2[size - 15 + i][8] = fbit(i);
      g2[size - 8][8] = 1;
      if (ver >= 7) {
        var vi = VERINFO[ver];
        for (i = 0; i < 18; i++) {
          var vb = (vi >> i) & 1, a1 = size - 11 + i % 3, b1 = i / 3 | 0;
          g2[b1][a1] = vb; g2[a1][b1] = vb;
        }
      }
      var sc = penalty(g2);
      if (sc < bestScore) { bestScore = sc; best = g2; bestMask = mk; }
    }
    return best;
  }

  /** QR 판을 SVG 문자열로 (테두리 여백 4칸 포함) */
  function qrSvg(text) {
    var g = qrMatrix(text);
    if (!g) return "";
    var n = g.length, quiet = 4, side = n + quiet * 2, d = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      if (g[r][c]) d += "M" + (c + quiet) + " " + (r + quiet) + "h1v1h-1z";
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + side + ' ' + side + '"' +
      ' width="160" height="160" shape-rendering="crispEdges" role="img" aria-label="앱 주소 QR코드">' +
      '<rect width="' + side + '" height="' + side + '" fill="#ffffff"/>' +
      '<path d="' + d + '" fill="#000000"/></svg>';
  }

loadApps();
})();
</script>
</body>
</html>
`;

const KV_KEY = "apps.v1";
const MAX_APPS = 100;
const CATS = ["learn", "class", "manage", "play", "etc"];

// 처음 설치했을 때(저장된 목록이 없을 때) 보여 줄 목록
const DEFAULT_APPS = [
  { id: "daram", icon: "🐿️", name: "다람연산", cat: "learn", desc: "레벨·코인으로 키우는 연산 연습",
    url: "https://darammath2.dasooni.workers.dev/", turl: "https://darammath2.dasooni.workers.dev/teacher.html", teacherOnly: false },
  { id: "idea", icon: "💡", name: "우리 반 아이디어 보드", cat: "class", desc: "글·그림·파일을 함께 올리는 게시판",
    url: "", turl: "", teacherOnly: false },
  { id: "bank", icon: "🏦", name: "학급은행", cat: "manage", desc: "우리 반 화폐·통장 관리",
    url: "", turl: "", teacherOnly: false },
];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// 길이가 같을 때 끝까지 비교하는 문자열 비교 (비밀번호 비교용)
function sameText(a, b) {
  a = String(a || ""); b = String(b || "");
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
function isTeacher(request, env) {
  if (!env.TEACHER_CODE) return false;
  return sameText(request.headers.get("x-teacher-code"), env.TEACHER_CODE);
}

const cut = (s, n) => String(s == null ? "" : s).trim().slice(0, n);
const httpsOnly = (u) => { u = cut(u, 500); return /^https?:\/\/[^\s]+$/i.test(u) ? u : ""; };

// 받은 목록을 검사해서 안전한 모양으로만 저장
function cleanApps(list) {
  if (!Array.isArray(list)) return null;
  const seen = new Set();
  const out = [];
  for (const a of list.slice(0, MAX_APPS)) {
    if (!a || typeof a !== "object") continue;
    const name = cut(a.name, 30);
    if (!name) continue;
    let id = cut(a.id, 40).replace(/[^a-zA-Z0-9_-]/g, "");
    if (!id || seen.has(id)) id = "app" + Date.now().toString(36) + out.length;
    seen.add(id);
    out.push({
      id, name,
      icon: cut(a.icon, 8) || "📦",
      desc: cut(a.desc, 60),
      url: httpsOnly(a.url),
      turl: httpsOnly(a.turl),
      cat: CATS.includes(a.cat) ? a.cat : "etc",
      teacherOnly: !!a.teacherOnly,
    });
  }
  return out;
}

async function readApps(env) {
  if (!env.HUB) return DEFAULT_APPS;
  const raw = await env.HUB.get(KV_KEY);
  if (!raw) return DEFAULT_APPS;
  try { return cleanApps(JSON.parse(raw)) || DEFAULT_APPS; } catch (e) { return DEFAULT_APPS; }
}

// 학생에게는 선생님 전용 앱·선생님 주소·주소 없는 카드를 보내지 않음
function forStudents(apps) {
  return apps
    .filter((a) => !a.teacherOnly && a.url)
    .map(({ turl, teacherOnly, ...rest }) => rest);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/apps" && request.method === "GET") {
      const apps = await readApps(env);
      const teacher = isTeacher(request, env);
      return json({ ok: true, teacher, storage: !!env.HUB, apps: teacher ? apps : forStudents(apps) });
    }

    if (path === "/api/login" && request.method === "POST") {
      if (!env.TEACHER_CODE) return json({ ok: false, error: "교사 비밀번호(TEACHER_CODE)가 아직 설정되지 않았어요." }, 503);
      let body = {};
      try { body = await request.json(); } catch (e) {}
      if (!sameText(body.code, env.TEACHER_CODE)) {
        await new Promise((r) => setTimeout(r, 800));   // 마구 넣어 보기 늦추기
        return json({ ok: false, error: "비밀번호가 맞지 않아요." }, 401);
      }
      return json({ ok: true });
    }

    if (path === "/api/apps" && request.method === "PUT") {
      if (!isTeacher(request, env)) return json({ ok: false, error: "선생님 모드에서만 바꿀 수 있어요." }, 401);
      if (!env.HUB) return json({ ok: false, error: "저장소(KV 바인딩 HUB)가 연결되지 않았어요." }, 503);
      let body = {};
      try { body = await request.json(); } catch (e) {}
      const apps = cleanApps(body.apps);
      if (!apps) return json({ ok: false, error: "목록 형식이 올바르지 않아요." }, 400);
      await env.HUB.put(KV_KEY, JSON.stringify(apps));
      return json({ ok: true, apps });
    }

    if (path === "/api/apps/reset" && request.method === "POST") {
      if (!isTeacher(request, env)) return json({ ok: false, error: "선생님 모드에서만 바꿀 수 있어요." }, 401);
      if (!env.HUB) return json({ ok: false, error: "저장소(KV 바인딩 HUB)가 연결되지 않았어요." }, 503);
      await env.HUB.delete(KV_KEY);
      return json({ ok: true, apps: DEFAULT_APPS });
    }

    if (path.startsWith("/api/")) return json({ ok: false, error: "없는 주소예요." }, 404);

    if (request.method === "GET" && (path === "/" || path === "/index.html")) {
      return new Response(APP_HTML, {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
      });
    }
    return Response.redirect(url.origin + "/", 302);
  },
};
