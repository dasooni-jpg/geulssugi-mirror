// PDF.js ES Module 동적 로더 (jsdelivr 우선 + unpkg 폴백)
const PDFJS_SOURCES = [
  {
    lib: "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs",
    worker: "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs",
  },
  {
    lib: "https://unpkg.com/pdfjs-dist@4.8.69/build/pdf.min.mjs",
    worker: "https://unpkg.com/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs",
  },
];

let pdfjsLibPromise = null;

async function getPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = (async () => {
      for (const src of PDFJS_SOURCES) {
        try {
          const mod = await import(src.lib);
          mod.GlobalWorkerOptions.workerSrc = src.worker;
          return mod;
        } catch (err) {
          console.warn("PDF.js load failed from", src.lib, err);
        }
      }
      return null;
    })();
  }
  return pdfjsLibPromise;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const state = {
  settings: null,
  issues: [],
  isAdmin: false,
  activeIssueId: null,
  viewMode: "scroll", // "scroll" | "single"
  archiveMode: "calendar", // "calendar" | "list"
  selectedMonthFilter: "all",
  searchQuery: "",
  calendarYear: new Date().getFullYear(),
  calendarMonth: new Date().getMonth(), // 0-indexed
  zoomScale: 1, // 1 = 폭 맞춤
  pdfDoc: null,
  currentPage: 1,
  renderToken: 0,
  selectedUploadFile: null,
  detectedPageCount: null,
};

const $ = (id) => document.getElementById(id);

function formatKoreanDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return `${y}년 ${m}월 ${d}일 (${WEEKDAYS[dt.getDay()]})`;
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

let toastTimer = null;
function showToast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2800);
}

function getLikedSet() {
  try {
    const raw = localStorage.getItem("cn_liked_issues");
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveLikedSet(set) {
  try {
    localStorage.setItem("cn_liked_issues", JSON.stringify([...set]));
  } catch {
    // private browsing 등 무시
  }
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: "same-origin",
    ...options,
  });
  let data = null;
  const ct = res.headers.get("Content-Type") || "";
  if (ct.includes("application/json")) {
    data = await res.json();
  }
  if (!res.ok) {
    throw new Error((data && data.error) || `요청 처리에 실패했습니다. (${res.status})`);
  }
  return data;
}

/* ===== 헤더 및 설정 렌더링 ===== */
function renderHeader() {
  const s = state.settings;
  if (!s) return;

  document.title = s.title;
  $("todayDateText").textContent = formatKoreanDate(getTodayIso());
  $("classNameBadge").textContent = s.className || "우리 반";
  $("totalIssuesBadge").textContent = `총 ${state.issues.length}호 발행`;
  $("siteTitle").textContent = s.title;
  $("siteSubtitle").textContent = s.subtitle || "";
  $("teacherTag").textContent = `${s.teacherName || "담임 선생님"} 알림`;
  $("footerCopy").textContent = `${s.title} · 매일의 교실 이야기를 따뜻하게 기록합니다.`;
  $("adminBtnLabel").textContent = state.isAdmin ? "선생님 관리 (로그인됨)" : "선생님 관리";

  if (s.notice && s.notice.trim()) {
    $("siteNotice").textContent = s.notice;
    $("noticeBanner").hidden = false;
  } else {
    $("noticeBanner").hidden = true;
  }
}

/* ===== 활성 신문 선택 및 PDF.js 렌더링 ===== */
function getActiveIssue() {
  return state.issues.find((i) => i.id === state.activeIssueId) || null;
}

async function selectIssue(issueId, { scrollToTop = false, updateUrl = true } = {}) {
  const issue = state.issues.find((i) => i.id === issueId);
  if (!issue) return;

  state.activeIssueId = issue.id;
  state.currentPage = 1;
  state.zoomScale = 1;
  updateZoomLabel();

  // 달력도 선택한 신문의 연·월로 맞춤
  if (/^\d{4}-\d{2}-\d{2}$/.test(issue.issueDate)) {
    const [y, m] = issue.issueDate.split("-").map(Number);
    state.calendarYear = y;
    state.calendarMonth = m - 1;
  }

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set("issue", issue.id);
    window.history.replaceState({}, "", url.toString());
  }

  renderActiveIssueHeader(issue);
  renderIssuePager();
  renderArchive();

  if (scrollToTop) {
    $("viewerSection").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  await loadAndRenderPdf(issue);
}

function renderActiveIssueHeader(issue) {
  $("emptyState").hidden = true;
  $("issueReader").hidden = false;

  $("activeIssueNumber").textContent = `제 ${issue.issueNumber}호`;
  $("activeIssueDate").textContent = formatKoreanDate(issue.issueDate);

  const metaParts = [];
  if (issue.pageCount) metaParts.push(`${issue.pageCount}쪽`);
  if (issue.fileSize) metaParts.push(formatFileSize(issue.fileSize));
  $("activeIssueInfo").textContent = metaParts.join(" · ");

  $("activeIssueTitle").textContent = issue.title;
  if (issue.summary && issue.summary.trim()) {
    $("activeIssueSummary").textContent = issue.summary;
    $("activeIssueSummary").hidden = false;
  } else {
    $("activeIssueSummary").hidden = true;
  }

  const pdfInlineUrl = `/api/issues/${issue.id}/pdf`;
  const pdfDownloadUrl = `/api/issues/${issue.id}/pdf?download=1`;
  $("downloadPdfLink").href = pdfDownloadUrl;
  $("downloadPdfLink").setAttribute("download", issue.filename || "학급신문.pdf");
  $("fallbackOpenLink").href = pdfInlineUrl;
  $("fallbackDownloadLink").href = pdfDownloadUrl;

  // 공감 버튼 상태
  const liked = getLikedSet().has(issue.id);
  $("likeIssueBtn").classList.toggle("liked", liked);
  $("likeCount").textContent = String(issue.likes || 0);
}

function renderIssuePager() {
  const idx = state.issues.findIndex((i) => i.id === state.activeIssueId);
  const older = idx >= 0 && idx + 1 < state.issues.length ? state.issues[idx + 1] : null;
  const newer = idx > 0 ? state.issues[idx - 1] : null;

  const olderBtn = $("olderIssueBtn");
  const newerBtn = $("newerIssueBtn");

  if (older) {
    olderBtn.hidden = false;
    $("olderIssueTitle").textContent = `제 ${older.issueNumber}호 · ${older.title}`;
    olderBtn.onclick = () => selectIssue(older.id, { scrollToTop: true });
  } else {
    olderBtn.hidden = true;
  }

  if (newer) {
    newerBtn.hidden = false;
    $("newerIssueTitle").textContent = `제 ${newer.issueNumber}호 · ${newer.title}`;
    newerBtn.onclick = () => selectIssue(newer.id, { scrollToTop: true });
  } else {
    newerBtn.hidden = true;
  }
}

async function loadAndRenderPdf(issue) {
  const token = ++state.renderToken;
  const container = $("pdfPagesContainer");
  container.innerHTML = "";
  $("pdfFallback").hidden = true;
  $("pdfLoading").hidden = false;

  if (state.pdfDoc) {
    try {
      await state.pdfDoc.destroy();
    } catch {
      // ignore
    }
    state.pdfDoc = null;
  }

  const pdfjs = await getPdfJs();
  if (token !== state.renderToken) return;

  if (!pdfjs) {
    $("pdfLoading").hidden = true;
    $("pdfFallback").hidden = false;
    return;
  }

  try {
    const loadingTask = pdfjs.getDocument({
      url: `/api/issues/${issue.id}/pdf`,
      cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/cmaps/",
      cMapPacked: true,
    });
    const pdfDoc = await loadingTask.promise;
    if (token !== state.renderToken) {
      await pdfDoc.destroy();
      return;
    }
    state.pdfDoc = pdfDoc;

    // 메타에 쪽수가 없었던 경우 표시 보완
    if (!issue.pageCount) {
      const metaParts = [`${pdfDoc.numPages}쪽`];
      if (issue.fileSize) metaParts.push(formatFileSize(issue.fileSize));
      $("activeIssueInfo").textContent = metaParts.join(" · ");
    }

    await renderPdfPages(token);
  } catch (err) {
    console.error("PDF render error:", err);
    if (token !== state.renderToken) return;
    $("pdfLoading").hidden = true;
    $("pdfFallback").hidden = false;
  }
}

async function renderPdfPages(token = ++state.renderToken) {
  const pdfDoc = state.pdfDoc;
  if (!pdfDoc) return;

  const container = $("pdfPagesContainer");
  container.innerHTML = "";
  $("pdfLoading").hidden = true;

  const totalPages = pdfDoc.numPages;
  updatePageNavControls(totalPages);

  const stageWidth = Math.max(280, $("pdfStage").clientWidth - 36);
  const dpr = Math.min(window.devicePixelRatio || 1, 2.2);

  const pagesToRender =
    state.viewMode === "single"
      ? [Math.min(Math.max(1, state.currentPage), totalPages)]
      : Array.from({ length: totalPages }, (_, idx) => idx + 1);

  for (const pageNum of pagesToRender) {
    if (token !== state.renderToken) return;
    const page = await pdfDoc.getPage(pageNum);
    if (token !== state.renderToken) return;

    const baseViewport = page.getViewport({ scale: 1 });
    const fitWidth = Math.min(stageWidth, 860);
    const cssScale = (fitWidth / baseViewport.width) * state.zoomScale;
    const viewport = page.getViewport({ scale: cssScale });
    const renderViewport = page.getViewport({ scale: cssScale * dpr });

    const wrap = document.createElement("div");
    wrap.className = "pdf-page-wrap";
    wrap.style.width = `${Math.floor(viewport.width)}px`;

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(renderViewport.width);
    canvas.height = Math.floor(renderViewport.height);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    const badge = document.createElement("span");
    badge.className = "pdf-page-badge";
    badge.textContent = `${pageNum} / ${totalPages}`;

    wrap.appendChild(canvas);
    wrap.appendChild(badge);
    container.appendChild(wrap);

    const ctx = canvas.getContext("2d", { alpha: false });
    await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
  }
}

function updatePageNavControls(totalPages) {
  const isSingle = state.viewMode === "single";
  $("pageNavGroup").hidden = !isSingle;
  $("modeScrollBtn").classList.toggle("active", !isSingle);
  $("modeSingleBtn").classList.toggle("active", isSingle);

  if (isSingle) {
    $("pageIndicator").textContent = `${state.currentPage} / ${totalPages}`;
    $("prevPageBtn").disabled = state.currentPage <= 1;
    $("nextPageBtn").disabled = state.currentPage >= totalPages;
  }
}

function updateZoomLabel() {
  $("zoomResetBtn").textContent = state.zoomScale === 1 ? "폭 맞춤" : `${Math.round(state.zoomScale * 100)}%`;
}

/* ===== 지난 학급신문 아카이브 (달력 + 목록) ===== */
function getFilteredIssues() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.issues.filter((issue) => {
    if (state.selectedMonthFilter !== "all" && !issue.issueDate.startsWith(state.selectedMonthFilter)) {
      return false;
    }
    if (!q) return true;
    return (
      issue.title.toLowerCase().includes(q) ||
      (issue.summary || "").toLowerCase().includes(q) ||
      issue.issueDate.includes(q) ||
      String(issue.issueNumber).includes(q)
    );
  });
}

function renderArchive() {
  const isCal = state.archiveMode === "calendar" && !state.searchQuery.trim();
  $("viewCalendarBtn").classList.toggle("active", state.archiveMode === "calendar");
  $("viewListBtn").classList.toggle("active", state.archiveMode === "list");

  // 검색어가 입력되면 자동으로 목록으로 보여줘 검색 결과를 바로 확인 가능하게 함
  $("calendarView").hidden = !isCal;
  $("listView").hidden = isCal;

  if (isCal) {
    renderCalendar();
  } else {
    renderMonthChips();
    renderIssueCards();
  }
}

function renderCalendar() {
  const year = state.calendarYear;
  const month = state.calendarMonth; // 0-11
  $("calendarMonthLabel").textContent = `${year}년 ${month + 1}월`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = getTodayIso();

  const byDate = new Map();
  for (const issue of state.issues) {
    const arr = byDate.get(issue.issueDate) || [];
    arr.push(issue);
    byDate.set(issue.issueDate, arr);
  }

  const grid = $("calendarGrid");
  grid.innerHTML = "";

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-cell empty";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayIssues = byDate.get(iso) || [];

    const cell = document.createElement("div");
    cell.className = "cal-cell";
    if (iso === todayIso) cell.classList.add("today");
    if (dayIssues.length > 0) cell.classList.add("has-issue");

    const numEl = document.createElement("span");
    numEl.className = "cal-day";
    numEl.textContent = String(day);
    cell.appendChild(numEl);

    for (const issue of dayIssues) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-issue-pill";
      if (issue.id === state.activeIssueId) btn.classList.add("active");
      btn.textContent = `${issue.issueNumber}호`;
      btn.title = `제 ${issue.issueNumber}호: ${issue.title}`;
      btn.addEventListener("click", () => selectIssue(issue.id, { scrollToTop: true }));
      cell.appendChild(btn);
    }

    grid.appendChild(cell);
  }
}

function renderMonthChips() {
  const months = [...new Set(state.issues.map((i) => i.issueDate.slice(0, 7)))].sort().reverse();
  const container = $("monthChips");
  container.innerHTML = "";

  const allChip = document.createElement("button");
  allChip.type = "button";
  allChip.className = `month-chip ${state.selectedMonthFilter === "all" ? "active" : ""}`;
  allChip.textContent = `전체 (${state.issues.length})`;
  allChip.onclick = () => {
    state.selectedMonthFilter = "all";
    renderArchive();
  };
  container.appendChild(allChip);

  for (const ym of months) {
    const [y, m] = ym.split("-");
    const count = state.issues.filter((i) => i.issueDate.startsWith(ym)).length;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `month-chip ${state.selectedMonthFilter === ym ? "active" : ""}`;
    chip.textContent = `${y}년 ${Number(m)}월 (${count})`;
    chip.onclick = () => {
      state.selectedMonthFilter = ym;
      renderArchive();
    };
    container.appendChild(chip);
  }
}

function renderIssueCards() {
  const list = getFilteredIssues();
  const grid = $("archiveList");
  grid.innerHTML = "";
  $("noSearchResult").hidden = list.length > 0;

  for (const issue of list) {
    const card = document.createElement("article");
    card.className = `archive-card ${issue.id === state.activeIssueId ? "active" : ""}`;

    const top = document.createElement("div");
    const meta = document.createElement("div");
    meta.className = "card-meta";
    meta.innerHTML = `<span class="issue-badge">제 ${issue.issueNumber}호</span><span>${formatKoreanDate(issue.issueDate)}</span>`;

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = issue.title;

    top.appendChild(meta);
    top.appendChild(title);

    if (issue.summary) {
      const sum = document.createElement("p");
      sum.className = "card-summary";
      sum.textContent = issue.summary;
      top.appendChild(sum);
    }

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const readBtn = document.createElement("button");
    readBtn.type = "button";
    readBtn.className = "btn-secondary";
    readBtn.textContent = issue.id === state.activeIssueId ? "읽는 중" : "바로 보기";
    readBtn.onclick = () => selectIssue(issue.id, { scrollToTop: true });

    const dlLink = document.createElement("a");
    dlLink.className = "btn-accent";
    dlLink.href = `/api/issues/${issue.id}/pdf?download=1`;
    dlLink.setAttribute("download", issue.filename || "학급신문.pdf");
    dlLink.textContent = `PDF (${formatFileSize(issue.fileSize) || "저장"})`;

    actions.appendChild(readBtn);
    actions.appendChild(dlLink);

    card.appendChild(top);
    card.appendChild(actions);
    grid.appendChild(card);
  }
}

/* ===== 선생님 관리 모달 ===== */
function openAdminModal() {
  $("adminModal").hidden = false;
  updateAdminModalView();
}

function closeAdminModal() {
  $("adminModal").hidden = true;
}

function updateAdminModalView() {
  $("adminLoginPanel").hidden = state.isAdmin;
  $("adminDashboardPanel").hidden = !state.isAdmin;
  $("loginErrorMsg").hidden = true;

  if (!state.isAdmin) {
    $("adminPasswordInput").value = "";
    setTimeout(() => $("adminPasswordInput").focus(), 40);
  } else {
    prefillUploadForm();
    renderManageIssuesList();
    prefillSettingsForm();
  }
}

function switchAdminTab(tabName) {
  document.querySelectorAll(".admin-tab[data-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  $("tabUpload").hidden = tabName !== "upload";
  $("tabManage").hidden = tabName !== "manage";
  $("tabSettings").hidden = tabName !== "settings";
}

function prefillUploadForm() {
  if (!$("issueDateInput").value) {
    $("issueDateInput").value = getTodayIso();
  }
  const maxNum = state.issues.reduce((m, i) => Math.max(m, Number(i.issueNumber) || 0), 0);
  $("issueNumberInput").value = String(maxNum + 1);
}

async function handleSelectedPdfFile(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
    $("uploadErrorMsg").textContent = "PDF 파일(.pdf)만 선택할 수 있습니다.";
    $("uploadErrorMsg").hidden = false;
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    $("uploadErrorMsg").textContent = "PDF 파일 크기는 20MB 이하만 업로드할 수 있습니다.";
    $("uploadErrorMsg").hidden = false;
    return;
  }

  $("uploadErrorMsg").hidden = true;
  state.selectedUploadFile = file;
  state.detectedPageCount = null;

  $("dropZoneEmpty").hidden = true;
  $("dropZoneSelected").hidden = false;
  $("selectedFileName").textContent = file.name;
  $("selectedFileMeta").textContent = `${formatFileSize(file.size)} · 미리보기 생성 중...`;

  // 파일명에서 날짜(YYYY-MM-DD 또는 YYYYMMDD) 자동 인식
  const dateDash = file.name.match(/(\d{4})-(\d{2})-(\d{2})/);
  const dateCompact = file.name.match(/(20\d{2})(\d{2})(\d{2})/);
  if (dateDash) {
    $("issueDateInput").value = `${dateDash[1]}-${dateDash[2]}-${dateDash[3]}`;
  } else if (dateCompact) {
    $("issueDateInput").value = `${dateCompact[1]}-${dateCompact[2]}-${dateCompact[3]}`;
  }

  if (!$("issueTitleInput").value.trim()) {
    const baseName = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();
    if (baseName) $("issueTitleInput").value = baseName;
  }

  // PDF.js로 페이지 수 파악 + 1페이지 썸네일 렌더링
  const pdfjs = await getPdfJs();
  if (!pdfjs) {
    $("selectedFileMeta").textContent = formatFileSize(file.size);
    return;
  }

  try {
    const buf = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: buf }).promise;
    state.detectedPageCount = doc.numPages;
    $("selectedFileMeta").textContent = `${doc.numPages}쪽 · ${formatFileSize(file.size)}`;

    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 1 });
    const scale = 144 / vp.width;
    const thumbVp = page.getViewport({ scale });
    const canvas = $("uploadPreviewCanvas");
    canvas.width = Math.floor(thumbVp.width);
    canvas.height = Math.floor(thumbVp.height);
    const ctx = canvas.getContext("2d", { alpha: false });
    await page.render({ canvasContext: ctx, viewport: thumbVp }).promise;
    await doc.destroy();
  } catch (err) {
    console.warn("Preview render skipped:", err);
    $("selectedFileMeta").textContent = formatFileSize(file.size);
  }
}

function resetUploadForm() {
  state.selectedUploadFile = null;
  state.detectedPageCount = null;
  $("uploadForm").reset();
  $("dropZoneEmpty").hidden = false;
  $("dropZoneSelected").hidden = true;
  $("uploadErrorMsg").hidden = true;
  prefillUploadForm();
}

function renderManageIssuesList() {
  const container = $("manageIssuesList");
  container.innerHTML = "";
  $("manageEmptyMsg").hidden = state.issues.length > 0;

  for (const issue of state.issues) {
    const row = document.createElement("div");
    row.className = "manage-item";

    const info = document.createElement("div");
    info.className = "manage-item-info";
    info.innerHTML = `
      <div class="manage-item-meta">제 ${issue.issueNumber}호 · ${formatKoreanDate(issue.issueDate)} · ${formatFileSize(issue.fileSize)}</div>
      <div class="manage-item-title"></div>
    `;
    info.querySelector(".manage-item-title").textContent = issue.title;

    const actions = document.createElement("div");
    actions.className = "manage-item-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-secondary btn-sm";
    editBtn.textContent = "수정";
    editBtn.onclick = () => openEditIssueModal(issue);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-danger";
    delBtn.textContent = "삭제";
    delBtn.onclick = () => deleteIssue(issue);

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    row.appendChild(info);
    row.appendChild(actions);
    container.appendChild(row);
  }
}

function openEditIssueModal(issue) {
  $("editIssueId").value = issue.id;
  $("editIssueDate").value = issue.issueDate;
  $("editIssueNumber").value = String(issue.issueNumber);
  $("editIssueTitle").value = issue.title;
  $("editIssueSummary").value = issue.summary || "";
  $("editPdfFile").value = "";
  $("editErrorMsg").hidden = true;
  $("editIssueModal").hidden = false;
}

async function deleteIssue(issue) {
  if (!window.confirm(`제 ${issue.issueNumber}호 "${issue.title}" 학급신문을 삭제할까요?`)) {
    return;
  }
  try {
    await apiFetch(`/api/admin/issues/${issue.id}`, { method: "DELETE" });
    state.issues = state.issues.filter((i) => i.id !== issue.id);
    showToast("학급신문이 삭제되었습니다.");
    renderHeader();
    renderManageIssuesList();
    prefillUploadForm();

    if (state.issues.length === 0) {
      state.activeIssueId = null;
      $("issueReader").hidden = true;
      $("emptyState").hidden = false;
      renderArchive();
    } else if (state.activeIssueId === issue.id) {
      await selectIssue(state.issues[0].id);
    } else {
      renderIssuePager();
      renderArchive();
    }
  } catch (err) {
    showToast(err.message);
  }
}

function prefillSettingsForm() {
  const s = state.settings;
  if (!s) return;
  $("settingTitleInput").value = s.title || "";
  $("settingSubtitleInput").value = s.subtitle || "";
  $("settingClassNameInput").value = s.className || "";
  $("settingTeacherNameInput").value = s.teacherName || "";
  $("settingNoticeInput").value = s.notice || "";
  $("currentPwdInput").value = "";
  $("newPwdInput").value = "";
  $("settingsErrorMsg").hidden = true;
}

/* ===== 이벤트 바인딩 ===== */
function bindEvents() {
  // 뷰어 모드 전환
  $("modeScrollBtn").addEventListener("click", () => {
    if (state.viewMode === "scroll") return;
    state.viewMode = "scroll";
    renderPdfPages();
  });

  $("modeSingleBtn").addEventListener("click", () => {
    if (state.viewMode === "single") return;
    state.viewMode = "single";
    state.currentPage = 1;
    renderPdfPages();
  });

  $("prevPageBtn").addEventListener("click", () => {
    if (state.currentPage > 1) {
      state.currentPage -= 1;
      renderPdfPages();
    }
  });

  $("nextPageBtn").addEventListener("click", () => {
    if (state.pdfDoc && state.currentPage < state.pdfDoc.numPages) {
      state.currentPage += 1;
      renderPdfPages();
    }
  });

  // 확대 / 축소 / 폭 맞춤
  $("zoomInBtn").addEventListener("click", () => {
    state.zoomScale = Math.min(2.2, Number((state.zoomScale + 0.2).toFixed(2)));
    updateZoomLabel();
    renderPdfPages();
  });

  $("zoomOutBtn").addEventListener("click", () => {
    state.zoomScale = Math.max(0.6, Number((state.zoomScale - 0.2).toFixed(2)));
    updateZoomLabel();
    renderPdfPages();
  });

  $("zoomResetBtn").addEventListener("click", () => {
    state.zoomScale = 1;
    updateZoomLabel();
    renderPdfPages();
  });

  // 키보드 좌우 화살표 (한 쪽씩 보기 모드)
  window.addEventListener("keydown", (e) => {
    if (!$("adminModal").hidden || !$("editIssueModal").hidden) {
      if (e.key === "Escape") {
        $("editIssueModal").hidden = true;
        closeAdminModal();
      }
      return;
    }
    if (state.viewMode !== "single" || !state.pdfDoc) return;
    if (e.key === "ArrowLeft" && state.currentPage > 1) {
      state.currentPage -= 1;
      renderPdfPages();
    } else if (e.key === "ArrowRight" && state.currentPage < state.pdfDoc.numPages) {
      state.currentPage += 1;
      renderPdfPages();
    }
  });

  // 화면 리사이즈 시 폭 맞춤 재렌더링 (디바운스)
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    if (!state.pdfDoc) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderPdfPages(), 220);
  });

  // 공감 버튼
  $("likeIssueBtn").addEventListener("click", async () => {
    const issue = getActiveIssue();
    if (!issue) return;
    const likedSet = getLikedSet();
    if (likedSet.has(issue.id)) {
      showToast("이미 '잘 읽었어요'를 누르셨어요!");
      return;
    }
    likedSet.add(issue.id);
    saveLikedSet(likedSet);
    issue.likes = (issue.likes || 0) + 1;
    $("likeIssueBtn").classList.add("liked");
    $("likeCount").textContent = String(issue.likes);

    try {
      const res = await apiFetch(`/api/issues/${issue.id}/like`, { method: "POST" });
      issue.likes = res.likes;
      $("likeCount").textContent = String(res.likes);
      showToast("따뜻한 응원을 전했어요!");
    } catch {
      // UI 상태 유지
    }
  });

  // 링크 복사
  $("shareLinkBtn").addEventListener("click", async () => {
    const issue = getActiveIssue();
    if (!issue) return;
    const shareUrl = `${window.location.origin}/?issue=${encodeURIComponent(issue.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("이 학급신문 링크가 복사되었습니다. 카카오톡 등에 붙여넣어 공유하세요!");
    } catch {
      window.prompt("아래 링크를 복사해 공유하세요:", shareUrl);
    }
  });

  // 인쇄
  $("printPdfBtn").addEventListener("click", () => {
    const issue = getActiveIssue();
    if (!issue) return;
    window.open(`/api/issues/${issue.id}/pdf`, "_blank", "noopener");
  });

  // 아카이브 달력 / 목록 전환 & 검색
  $("viewCalendarBtn").addEventListener("click", () => {
    state.archiveMode = "calendar";
    state.searchQuery = "";
    $("searchInput").value = "";
    renderArchive();
  });

  $("viewListBtn").addEventListener("click", () => {
    state.archiveMode = "list";
    renderArchive();
  });

  $("searchInput").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderArchive();
  });

  $("prevMonthBtn").addEventListener("click", () => {
    if (state.calendarMonth === 0) {
      state.calendarYear -= 1;
      state.calendarMonth = 11;
    } else {
      state.calendarMonth -= 1;
    }
    renderCalendar();
  });

  $("nextMonthBtn").addEventListener("click", () => {
    if (state.calendarMonth === 11) {
      state.calendarYear += 1;
      state.calendarMonth = 0;
    } else {
      state.calendarMonth += 1;
    }
    renderCalendar();
  });

  // 관리자 모달 열기/닫기
  $("openAdminBtn").addEventListener("click", openAdminModal);
  $("emptyUploadBtn").addEventListener("click", openAdminModal);
  $("closeAdminBtn").addEventListener("click", closeAdminModal);
  $("adminModal").addEventListener("click", (e) => {
    if (e.target === $("adminModal")) closeAdminModal();
  });

  document.querySelectorAll(".admin-tab[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchAdminTab(btn.dataset.tab));
  });

  // 관리자 로그인
  $("adminLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("loginSubmitBtn");
    btn.disabled = true;
    $("loginErrorMsg").hidden = true;
    try {
      await apiFetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: $("adminPasswordInput").value }),
      });
      state.isAdmin = true;
      renderHeader();
      updateAdminModalView();
      showToast("선생님 계정으로 로그인되었습니다.");
    } catch (err) {
      $("loginErrorMsg").textContent = err.message;
      $("loginErrorMsg").hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  // 로그아웃
  $("adminLogoutBtn").addEventListener("click", async () => {
    await apiFetch("/api/admin/logout", { method: "POST" });
    state.isAdmin = false;
    renderHeader();
    updateAdminModalView();
    showToast("로그아웃되었습니다.");
  });

  // 드래그&드롭 업로드 존
  const dropZone = $("dropZone");
  const fileInput = $("pdfFileInput");

  dropZone.addEventListener("click", (e) => {
    if (e.target === $("changeFileBtn")) return;
    fileInput.click();
  });

  $("changeFileBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  dropZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) handleSelectedPdfFile(file);
  });

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) handleSelectedPdfFile(file);
  });

  // 새 학급신문 발행 폼 제출
  $("uploadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.selectedUploadFile) {
      $("uploadErrorMsg").textContent = "학급신문 PDF 파일을 먼저 선택해 주세요.";
      $("uploadErrorMsg").hidden = false;
      return;
    }

    const btn = $("uploadSubmitBtn");
    btn.disabled = true;
    btn.textContent = "발행 중...";
    $("uploadErrorMsg").hidden = true;

    try {
      const formData = new FormData();
      formData.append("pdf", state.selectedUploadFile);
      formData.append("issueDate", $("issueDateInput").value);
      formData.append("issueNumber", $("issueNumberInput").value);
      formData.append("title", $("issueTitleInput").value.trim());
      formData.append("summary", $("issueSummaryInput").value.trim());
      if (state.detectedPageCount) {
        formData.append("pageCount", String(state.detectedPageCount));
      }

      const res = await apiFetch("/api/admin/issues", {
        method: "POST",
        body: formData,
      });

      state.issues = [res.issue, ...state.issues].sort((a, b) =>
        b.issueDate.localeCompare(a.issueDate) || b.issueNumber - a.issueNumber
      );

      resetUploadForm();
      renderHeader();
      renderManageIssuesList();
      closeAdminModal();
      showToast(`제 ${res.issue.issueNumber}호 학급신문이 발행되었습니다!`);
      await selectIssue(res.issue.id, { scrollToTop: true });
    } catch (err) {
      $("uploadErrorMsg").textContent = err.message;
      $("uploadErrorMsg").hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = "학급신문 발행하기";
    }
  });

  // 신문 수정 서브 모달
  $("closeEditBtn").addEventListener("click", () => {
    $("editIssueModal").hidden = true;
  });
  $("editIssueModal").addEventListener("click", (e) => {
    if (e.target === $("editIssueModal")) $("editIssueModal").hidden = true;
  });

  $("editIssueForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("editIssueId").value;
    const btn = $("editSubmitBtn");
    btn.disabled = true;
    $("editErrorMsg").hidden = true;

    try {
      const formData = new FormData();
      formData.append("issueDate", $("editIssueDate").value);
      formData.append("issueNumber", $("editIssueNumber").value);
      formData.append("title", $("editIssueTitle").value.trim());
      formData.append("summary", $("editIssueSummary").value.trim());
      const newPdf = $("editPdfFile").files?.[0];
      if (newPdf) formData.append("pdf", newPdf);

      const res = await apiFetch(`/api/admin/issues/${id}`, {
        method: "PUT",
        body: formData,
      });

      const idx = state.issues.findIndex((i) => i.id === id);
      if (idx !== -1) {
        state.issues[idx] = { ...state.issues[idx], ...res.issue };
      }
      state.issues.sort((a, b) =>
        b.issueDate.localeCompare(a.issueDate) || b.issueNumber - a.issueNumber
      );

      $("editIssueModal").hidden = true;
      renderManageIssuesList();
      renderArchive();
      if (state.activeIssueId === id) {
        await selectIssue(id, { updateUrl: false });
      }
      showToast("학급신문 정보가 수정되었습니다.");
    } catch (err) {
      $("editErrorMsg").textContent = err.message;
      $("editErrorMsg").hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  // 신문 설정 저장
  $("settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("settingsSubmitBtn");
    btn.disabled = true;
    $("settingsErrorMsg").hidden = true;

    try {
      const payload = {
        title: $("settingTitleInput").value.trim(),
        subtitle: $("settingSubtitleInput").value.trim(),
        className: $("settingClassNameInput").value.trim(),
        teacherName: $("settingTeacherNameInput").value.trim(),
        notice: $("settingNoticeInput").value.trim(),
      };

      const newPwd = $("newPwdInput").value;
      if (newPwd) {
        payload.currentPassword = $("currentPwdInput").value;
        payload.newPassword = newPwd;
      }

      const res = await apiFetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      state.settings = res.settings;
      renderHeader();
      $("currentPwdInput").value = "";
      $("newPwdInput").value = "";
      showToast(newPwd ? "설정과 관리자 비밀번호가 저장되었습니다." : "신문 설정이 저장되었습니다.");
    } catch (err) {
      $("settingsErrorMsg").textContent = err.message;
      $("settingsErrorMsg").hidden = false;
    } finally {
      btn.disabled = false;
    }
  });
}

/* ===== 초기화 ===== */
async function init() {
  bindEvents();

  try {
    const data = await apiFetch("/api/bootstrap");
    state.settings = data.settings;
    state.issues = data.issues || [];
    state.isAdmin = Boolean(data.isAdmin);

    $("initialLoading").hidden = true;
    renderHeader();

    if (state.issues.length === 0) {
      $("emptyState").hidden = false;
      renderArchive();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("issue");
    const target = state.issues.find((i) => i.id === requestedId) || state.issues[0];
    await selectIssue(target.id, { updateUrl: false });
  } catch (err) {
    console.error("Bootstrap error:", err);
    $("initialLoading").innerHTML = `
      <p class="state-title">신문을 불러오는 중 문제가 발생했습니다.</p>
      <p class="state-desc">${err.message}</p>
    `;
  }
}

init();
