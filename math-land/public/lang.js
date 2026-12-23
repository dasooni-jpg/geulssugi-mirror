// 화면 언어 고르기 — 다른 다람노트 앱과 같은 약속: ?lang=en / ?lang=ko, 고른 값은 dn_app_lang 에 기억.
// 처음 온 기기는 브라우저 언어가 한국어가 아니면 영어. 검색 로봇은 주소에 적힌 대로만 보여 줌
(function () {
  var KEY = 'dn_app_lang', q = (/[?&]lang=(en|ko)\b/.exec(location.search) || [])[1], saved = null;
  try { saved = localStorage.getItem(KEY); if (q) localStorage.setItem(KEY, q); } catch (e) { /* 저장이 막힌 기기 */ }
  var bot = /bot|crawl|spider|slurp|lighthouse|headless|inspectiontool/i.test(navigator.userAgent || '');
  var lang = q || (bot ? 'ko' : saved === 'en' || saved === 'ko' ? saved : /^ko\b/i.test(navigator.language || 'ko') ? 'ko' : 'en');
  window.mathLang = lang; document.documentElement.lang = lang;
  if (lang === 'en') { document.documentElement.classList.add('en'); document.write('<script src="en-words.js"><\/script><script src="en.js"><\/script>'); }
})();
