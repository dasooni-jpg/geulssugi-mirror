var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/worker.js
var SETTINGS_KEY = "site:settings";
var ISSUES_INDEX_KEY = "issues:index";
var PDF_PREFIX = "pdf:";
var REACTION_PREFIX = "reaction:";
var SESSION_COOKIE_NAME = "cn_admin_session";
var MAX_PDF_BYTES = 20 * 1024 * 1024;
var SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
var DEFAULT_SETTINGS = Object.freeze({
  title: "\uC6B0\uB9AC\uBC18 \uB9E4\uC77C \uD559\uAE09\uC2E0\uBB38",
  subtitle: "\uB9E4\uC77C\uB9E4\uC77C \uC790\uB77C\uB098\uB294 \uC6B0\uB9AC \uBC18\uC758 \uC18C\uC911\uD55C \uC774\uC57C\uAE30",
  className: "\uC6B0\uB9AC \uBC18",
  teacherName: "\uB2F4\uC784 \uC120\uC0DD\uB2D8",
  notice: "\uC624\uB298\uC758 \uD559\uAE09\uC2E0\uBB38\uC744 \uD654\uBA74\uC5D0\uC11C \uBC14\uB85C \uB118\uACA8\uBCF4\uACE0, \uD544\uC694\uD560 \uB54C PDF\uB85C \uC800\uC7A5\uD574 \uBCF4\uC138\uC694!"
});
var encoder = new TextEncoder();
function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}
__name(jsonResponse, "jsonResponse");
function logInfo(message, fields = {}) {
  console.log(JSON.stringify({ level: "info", message, ...fields }));
}
__name(logInfo, "logInfo");
function logError(message, error, fields = {}) {
  console.error(
    JSON.stringify({
      level: "error",
      message,
      error: error instanceof Error ? error.message : String(error),
      ...fields
    })
  );
}
__name(logError, "logError");
function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
__name(bytesToHex, "bytesToHex");
function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    const val = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(val)) return null;
    out[i] = val;
  }
  return out;
}
__name(hexToBytes, "hexToBytes");
function base64UrlEncode(input) {
  const bytes = typeof input === "string" ? encoder.encode(input) : new Uint8Array(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(base64UrlEncode, "base64UrlEncode");
function base64UrlDecodeToString(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - str.length % 4) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}
__name(base64UrlDecodeToString, "base64UrlDecodeToString");
async function timingSafeCompareStrings(a, b) {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(String(a))),
    crypto.subtle.digest("SHA-256", encoder.encode(String(b)))
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(bytesA, bytesB);
  }
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}
__name(timingSafeCompareStrings, "timingSafeCompareStrings");
async function hashPasswordWithSalt(password, existingSaltHex = null) {
  const salt = existingSaltHex ? hexToBytes(existingSaltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 1e5,
      hash: "SHA-256"
    },
    keyMaterial,
    256
  );
  return {
    saltHex: bytesToHex(salt),
    hashHex: bytesToHex(new Uint8Array(derivedBits))
  };
}
__name(hashPasswordWithSalt, "hashPasswordWithSalt");
async function verifyPassword(provided, settings, env) {
  if (typeof provided !== "string" || provided.length === 0) return false;
  if (settings.passwordSalt && settings.passwordHash) {
    const { hashHex } = await hashPasswordWithSalt(provided, settings.passwordSalt);
    return timingSafeCompareStrings(hashHex, settings.passwordHash);
  }
  const fallbackSecret = env.ADMIN_PASSWORD;
  if (!fallbackSecret) return false;
  return timingSafeCompareStrings(provided, fallbackSecret);
}
__name(verifyPassword, "verifyPassword");
async function signSessionToken(payloadObj, secret) {
  const payloadB64 = base64UrlEncode(JSON.stringify(payloadObj));
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  const sigB64 = base64UrlEncode(sig);
  return `${payloadB64}.${sigB64}`;
}
__name(signSessionToken, "signSessionToken");
async function verifySessionToken(token, secret) {
  if (!token || !secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const expectedSig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  const expectedSigB64 = base64UrlEncode(expectedSig);
  const valid = await timingSafeCompareStrings(sigB64, expectedSigB64);
  if (!valid) return null;
  try {
    const payload = JSON.parse(base64UrlDecodeToString(payloadB64));
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
__name(verifySessionToken, "verifySessionToken");
function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";");
  for (const raw of cookies) {
    const idx = raw.indexOf("=");
    if (idx === -1) continue;
    const key = raw.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(raw.slice(idx + 1).trim());
    }
  }
  return null;
}
__name(getCookie, "getCookie");
function buildSessionCookie(request, value, maxAge) {
  const isHttps = new URL(request.url).protocol === "https:";
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}
__name(buildSessionCookie, "buildSessionCookie");
async function isAdminAuthenticated(request, env) {
  const token = getCookie(request, SESSION_COOKIE_NAME);
  if (!token) return false;
  const sessionSecret = env.SESSION_SECRET || env.ADMIN_PASSWORD;
  if (!sessionSecret) return false;
  const payload = await verifySessionToken(token, sessionSecret);
  return Boolean(payload && payload.role === "admin");
}
__name(isAdminAuthenticated, "isAdminAuthenticated");
async function getSettings(env) {
  const stored = await env.NEWSPAPER_KV.get(SETTINGS_KEY, { type: "json" });
  return { ...DEFAULT_SETTINGS, ...stored || {} };
}
__name(getSettings, "getSettings");
function sanitizePublicSettings(settings) {
  return {
    title: settings.title || DEFAULT_SETTINGS.title,
    subtitle: settings.subtitle || DEFAULT_SETTINGS.subtitle,
    className: settings.className || DEFAULT_SETTINGS.className,
    teacherName: settings.teacherName || DEFAULT_SETTINGS.teacherName,
    notice: settings.notice ?? DEFAULT_SETTINGS.notice,
    updatedAt: settings.updatedAt || null
  };
}
__name(sanitizePublicSettings, "sanitizePublicSettings");
async function getIssuesIndex(env) {
  const list = await env.NEWSPAPER_KV.get(ISSUES_INDEX_KEY, { type: "json" });
  if (!Array.isArray(list)) return [];
  return sortIssues(list);
}
__name(getIssuesIndex, "getIssuesIndex");
function sortIssues(list) {
  return [...list].sort((a, b) => {
    const dateCompare = String(b.issueDate || "").localeCompare(String(a.issueDate || ""));
    if (dateCompare !== 0) return dateCompare;
    const numCompare = (Number(b.issueNumber) || 0) - (Number(a.issueNumber) || 0);
    if (numCompare !== 0) return numCompare;
    return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
  });
}
__name(sortIssues, "sortIssues");
async function saveIssuesIndex(env, list) {
  const sorted = sortIssues(list);
  await env.NEWSPAPER_KV.put(ISSUES_INDEX_KEY, JSON.stringify(sorted));
  return sorted;
}
__name(saveIssuesIndex, "saveIssuesIndex");
function isValidDateString(str) {
  return typeof str === "string" && /^\d{4}-\d{2}-\d{2}$/.test(str);
}
__name(isValidDateString, "isValidDateString");
function sanitizeFilename(name, fallbackDate) {
  const base = (name || `${fallbackDate}-\uD559\uAE09\uC2E0\uBB38.pdf`).trim();
  const cleaned = base.replace(/[\\/:*?"<>|\r\n]/g, "_");
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}
__name(sanitizeFilename, "sanitizeFilename");
function isPdfBuffer(arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength < 5) return false;
  const head = new Uint8Array(arrayBuffer.slice(0, 5));
  return head[0] === 37 && head[1] === 80 && head[2] === 68 && head[3] === 70 && head[4] === 45;
}
__name(isPdfBuffer, "isPdfBuffer");
function sanitizeText(val, maxLen = 200) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}
__name(sanitizeText, "sanitizeText");
async function handleBootstrap(request, env) {
  const [settings, issues, isAdmin] = await Promise.all([
    getSettings(env),
    getIssuesIndex(env),
    isAdminAuthenticated(request, env)
  ]);
  const withLikes = await Promise.all(
    issues.map(async (issue) => {
      const reaction = await env.NEWSPAPER_KV.get(`${REACTION_PREFIX}${issue.id}`, { type: "json" });
      return {
        ...issue,
        likes: reaction && typeof reaction.likes === "number" ? reaction.likes : issue.likes || 0
      };
    })
  );
  return jsonResponse({
    settings: sanitizePublicSettings(settings),
    issues: withLikes,
    isAdmin
  });
}
__name(handleBootstrap, "handleBootstrap");
async function handleGetPdf(request, env, issueId) {
  const url = new URL(request.url);
  const isDownload = url.searchParams.get("download") === "1";
  const { value: stream, metadata } = await env.NEWSPAPER_KV.getWithMetadata(
    `${PDF_PREFIX}${issueId}`,
    { type: "stream" }
  );
  if (!stream) {
    return jsonResponse({ error: "\uD574\uB2F9 \uD559\uAE09\uC2E0\uBB38 PDF\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." }, 404);
  }
  const filename = metadata && metadata.filename || `class-newspaper-${issueId}.pdf`;
  const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "");
  const encodedFilename = encodeURIComponent(filename);
  const dispositionType = isDownload ? "attachment" : "inline";
  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodedFilename}`,
    "Cache-Control": "public, max-age=3600",
    "X-Content-Type-Options": "nosniff"
  });
  if (metadata && metadata.fileSize) {
    headers.set("Content-Length", String(metadata.fileSize));
  }
  return new Response(request.method.toUpperCase() === "HEAD" ? null : stream, {
    status: 200,
    headers
  });
}
__name(handleGetPdf, "handleGetPdf");
async function handleLikeIssue(env, issueId) {
  const issues = await getIssuesIndex(env);
  const target = issues.find((item) => item.id === issueId);
  if (!target) {
    return jsonResponse({ error: "\uC2E0\uBB38\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." }, 404);
  }
  const key = `${REACTION_PREFIX}${issueId}`;
  const current = await env.NEWSPAPER_KV.get(key, { type: "json" }) || { likes: 0 };
  const nextLikes = (Number(current.likes) || 0) + 1;
  await env.NEWSPAPER_KV.put(key, JSON.stringify({ likes: nextLikes }));
  return jsonResponse({ id: issueId, likes: nextLikes });
}
__name(handleLikeIssue, "handleLikeIssue");
async function handleAdminLogin(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "\uC694\uCCAD \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 400);
  }
  const password = body && typeof body.password === "string" ? body.password : "";
  const settings = await getSettings(env);
  const ok = await verifyPassword(password, settings, env);
  if (!ok) {
    logInfo("admin_login_failed", { ip: request.headers.get("CF-Connecting-IP") || "local" });
    return jsonResponse({ error: "\uBE44\uBC00\uBC88\uD638\uAC00 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 401);
  }
  const sessionSecret = env.SESSION_SECRET || env.ADMIN_PASSWORD;
  const token = await signSessionToken(
    {
      role: "admin",
      jti: crypto.randomUUID(),
      exp: Date.now() + SESSION_TTL_SECONDS * 1e3
    },
    sessionSecret
  );
  logInfo("admin_login_success");
  return jsonResponse(
    { ok: true },
    200,
    { "Set-Cookie": buildSessionCookie(request, token, SESSION_TTL_SECONDS) }
  );
}
__name(handleAdminLogin, "handleAdminLogin");
function handleAdminLogout(request) {
  return jsonResponse(
    { ok: true },
    200,
    { "Set-Cookie": buildSessionCookie(request, "", 0) }
  );
}
__name(handleAdminLogout, "handleAdminLogout");
async function handleCreateIssue(request, env) {
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return jsonResponse({ error: "PDF \uD30C\uC77C \uC5C5\uB85C\uB4DC \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 400);
  }
  const formData = await request.formData();
  const pdfFile = formData.get("pdf");
  if (!pdfFile || typeof pdfFile === "string") {
    return jsonResponse({ error: "PDF \uD30C\uC77C\uC744 \uC120\uD0DD\uD574 \uC8FC\uC138\uC694." }, 400);
  }
  if (pdfFile.size === 0) {
    return jsonResponse({ error: "\uBE48 \uD30C\uC77C\uC740 \uC5C5\uB85C\uB4DC\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." }, 400);
  }
  if (pdfFile.size > MAX_PDF_BYTES) {
    return jsonResponse(
      { error: "PDF \uD30C\uC77C \uD06C\uAE30\uB294 \uCD5C\uB300 20MB\uAE4C\uC9C0 \uC5C5\uB85C\uB4DC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." },
      413
    );
  }
  const arrayBuffer = await pdfFile.arrayBuffer();
  if (!isPdfBuffer(arrayBuffer)) {
    return jsonResponse(
      { error: "\uC62C\uBC14\uB978 PDF \uD30C\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4. (.pdf \uD655\uC7A5\uC790\uC758 PDF \uBB38\uC11C\uB9CC \uC5C5\uB85C\uB4DC \uAC00\uB2A5\uD569\uB2C8\uB2E4)" },
      400
    );
  }
  const issueDate = sanitizeText(formData.get("issueDate"), 20);
  if (!isValidDateString(issueDate)) {
    return jsonResponse({ error: "\uBC1C\uD589\uC77C(YYYY-MM-DD)\uC744 \uC62C\uBC14\uB974\uAC8C \uC785\uB825\uD574 \uC8FC\uC138\uC694." }, 400);
  }
  const issues = await getIssuesIndex(env);
  const rawNumber = Number(formData.get("issueNumber"));
  const maxNumber = issues.reduce((acc, item) => Math.max(acc, Number(item.issueNumber) || 0), 0);
  const issueNumber = Number.isFinite(rawNumber) && rawNumber > 0 ? Math.floor(rawNumber) : maxNumber + 1;
  const title = sanitizeText(formData.get("title"), 120) || `${issueDate} \uD559\uAE09\uC2E0\uBB38 \uC81C ${issueNumber}\uD638`;
  const summary = sanitizeText(formData.get("summary"), 300);
  const rawPageCount = Number(formData.get("pageCount"));
  const pageCount = Number.isFinite(rawPageCount) && rawPageCount > 0 ? Math.floor(rawPageCount) : null;
  const id = crypto.randomUUID();
  const filename = sanitizeFilename(pdfFile.name, issueDate);
  await env.NEWSPAPER_KV.put(`${PDF_PREFIX}${id}`, arrayBuffer, {
    metadata: {
      filename,
      contentType: "application/pdf",
      fileSize: arrayBuffer.byteLength
    }
  });
  const newIssue = {
    id,
    issueDate,
    issueNumber,
    title,
    summary,
    filename,
    fileSize: arrayBuffer.byteLength,
    pageCount,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  issues.push(newIssue);
  await saveIssuesIndex(env, issues);
  logInfo("issue_created", { id, issueDate, issueNumber, fileSize: arrayBuffer.byteLength });
  return jsonResponse({ issue: { ...newIssue, likes: 0 } }, 201);
}
__name(handleCreateIssue, "handleCreateIssue");
async function handleUpdateIssue(request, env, issueId) {
  const issues = await getIssuesIndex(env);
  const idx = issues.findIndex((item) => item.id === issueId);
  if (idx === -1) {
    return jsonResponse({ error: "\uC218\uC815\uD560 \uD559\uAE09\uC2E0\uBB38\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." }, 404);
  }
  const existing = issues[idx];
  const contentType = request.headers.get("Content-Type") || "";
  let nextDate = existing.issueDate;
  let nextNumber = existing.issueNumber;
  let nextTitle = existing.title;
  let nextSummary = existing.summary;
  let nextFilename = existing.filename;
  let nextFileSize = existing.fileSize;
  let nextPageCount = existing.pageCount;
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const d = sanitizeText(formData.get("issueDate"), 20);
    if (d) {
      if (!isValidDateString(d)) {
        return jsonResponse({ error: "\uBC1C\uD589\uC77C \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 400);
      }
      nextDate = d;
    }
    const num = Number(formData.get("issueNumber"));
    if (Number.isFinite(num) && num > 0) nextNumber = Math.floor(num);
    const t = sanitizeText(formData.get("title"), 120);
    if (t) nextTitle = t;
    if (formData.has("summary")) nextSummary = sanitizeText(formData.get("summary"), 300);
    const pc = Number(formData.get("pageCount"));
    if (Number.isFinite(pc) && pc > 0) nextPageCount = Math.floor(pc);
    const pdfFile = formData.get("pdf");
    if (pdfFile && typeof pdfFile !== "string" && pdfFile.size > 0) {
      if (pdfFile.size > MAX_PDF_BYTES) {
        return jsonResponse({ error: "PDF \uD30C\uC77C \uD06C\uAE30\uB294 \uCD5C\uB300 20MB\uAE4C\uC9C0 \uAC00\uB2A5\uD569\uB2C8\uB2E4." }, 413);
      }
      const arrayBuffer = await pdfFile.arrayBuffer();
      if (!isPdfBuffer(arrayBuffer)) {
        return jsonResponse({ error: "\uC62C\uBC14\uB978 PDF \uD30C\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4." }, 400);
      }
      nextFilename = sanitizeFilename(pdfFile.name, nextDate);
      nextFileSize = arrayBuffer.byteLength;
      await env.NEWSPAPER_KV.put(`${PDF_PREFIX}${issueId}`, arrayBuffer, {
        metadata: {
          filename: nextFilename,
          contentType: "application/pdf",
          fileSize: nextFileSize
        }
      });
    }
  } else {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "\uC694\uCCAD \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 400);
    }
    if (body.issueDate) {
      if (!isValidDateString(body.issueDate)) {
        return jsonResponse({ error: "\uBC1C\uD589\uC77C \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 400);
      }
      nextDate = body.issueDate;
    }
    if (Number.isFinite(Number(body.issueNumber)) && Number(body.issueNumber) > 0) {
      nextNumber = Math.floor(Number(body.issueNumber));
    }
    if (typeof body.title === "string" && body.title.trim()) {
      nextTitle = sanitizeText(body.title, 120);
    }
    if (typeof body.summary === "string") {
      nextSummary = sanitizeText(body.summary, 300);
    }
  }
  const updated = {
    ...existing,
    issueDate: nextDate,
    issueNumber: nextNumber,
    title: nextTitle,
    summary: nextSummary,
    filename: nextFilename,
    fileSize: nextFileSize,
    pageCount: nextPageCount,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  issues[idx] = updated;
  await saveIssuesIndex(env, issues);
  logInfo("issue_updated", { id: issueId });
  return jsonResponse({ issue: updated });
}
__name(handleUpdateIssue, "handleUpdateIssue");
async function handleDeleteIssue(env, issueId) {
  const issues = await getIssuesIndex(env);
  const exists = issues.some((item) => item.id === issueId);
  if (!exists) {
    return jsonResponse({ error: "\uC0AD\uC81C\uD560 \uD559\uAE09\uC2E0\uBB38\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." }, 404);
  }
  const nextIssues = issues.filter((item) => item.id !== issueId);
  await Promise.all([
    saveIssuesIndex(env, nextIssues),
    env.NEWSPAPER_KV.delete(`${PDF_PREFIX}${issueId}`),
    env.NEWSPAPER_KV.delete(`${REACTION_PREFIX}${issueId}`)
  ]);
  logInfo("issue_deleted", { id: issueId });
  return jsonResponse({ ok: true, id: issueId });
}
__name(handleDeleteIssue, "handleDeleteIssue");
async function handleUpdateSettings(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "\uC694\uCCAD \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 400);
  }
  const current = await getSettings(env);
  const next = {
    ...current,
    title: sanitizeText(body.title, 60) || current.title,
    subtitle: sanitizeText(body.subtitle, 120) || current.subtitle,
    className: sanitizeText(body.className, 40) || current.className,
    teacherName: sanitizeText(body.teacherName, 40) || current.teacherName,
    notice: typeof body.notice === "string" ? sanitizeText(body.notice, 240) : current.notice,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
    if (body.newPassword.length < 4 || body.newPassword.length > 64) {
      return jsonResponse({ error: "\uC0C8 \uBE44\uBC00\uBC88\uD638\uB294 4\uC790 \uC774\uC0C1 64\uC790 \uC774\uD558\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694." }, 400);
    }
    const currentPasswordOk = await verifyPassword(body.currentPassword || "", current, env);
    if (!currentPasswordOk) {
      return jsonResponse({ error: "\uD604\uC7AC \uBE44\uBC00\uBC88\uD638\uAC00 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." }, 400);
    }
    const { saltHex, hashHex } = await hashPasswordWithSalt(body.newPassword);
    next.passwordSalt = saltHex;
    next.passwordHash = hashHex;
    logInfo("admin_password_changed");
  }
  await env.NEWSPAPER_KV.put(SETTINGS_KEY, JSON.stringify(next));
  logInfo("settings_updated");
  return jsonResponse({ settings: sanitizePublicSettings(next) });
}
__name(handleUpdateSettings, "handleUpdateSettings");
// ── 자동 발행 API (POST /api/publish) ─────────────────────────────
// 인증: Authorization: Bearer <토큰> 을 Worker 비밀값 PUBLISH_TOKEN 과 비교함.
// 같은 발행일(issueDate)의 신문이 있으면 id 를 유지한 채 교체(200), 없으면 새로 만듦(201).
var PUBLIC_BASE_URL = "https://paper.daramnote.com";
function getBearerToken(request) {
  const header = request.headers.get("Authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}
__name(getBearerToken, "getBearerToken");
async function handlePublish(request, env) {
  const provided = getBearerToken(request);
  if (!provided) {
    return jsonResponse({ error: "인증 토큰이 없습니다. (Authorization: Bearer)" }, 401);
  }
  if (!env.PUBLISH_TOKEN) {
    logError("publish_token_not_configured", "PUBLISH_TOKEN secret is missing");
    return jsonResponse({ error: "서버에 발행 토큰이 설정되지 않았습니다." }, 503);
  }
  const tokenOk = await timingSafeCompareStrings(provided, env.PUBLISH_TOKEN);
  if (!tokenOk) {
    logInfo("publish_auth_failed", { ip: request.headers.get("CF-Connecting-IP") || "local" });
    return jsonResponse({ error: "인증 토큰이 올바르지 않습니다." }, 401);
  }
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return jsonResponse({ error: "multipart/form-data 형식으로 보내 주세요." }, 400);
  }
  const declaredLength = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_PDF_BYTES + 1024 * 1024) {
    return jsonResponse({ error: "PDF 파일 크기는 최대 20MB까지 가능합니다." }, 413);
  }
  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ error: "요청 형식이 올바르지 않습니다." }, 400);
  }
  const pdfFile = formData.get("file");
  if (!pdfFile || typeof pdfFile === "string" || pdfFile.size === 0) {
    return jsonResponse({ error: "file 항목에 PDF 파일을 넣어 주세요." }, 400);
  }
  if (pdfFile.size > MAX_PDF_BYTES) {
    return jsonResponse({ error: "PDF 파일 크기는 최대 20MB까지 가능합니다." }, 413);
  }
  const issueDate = sanitizeText(formData.get("date"), 20);
  if (!isValidDateString(issueDate) || Number.isNaN(Date.parse(`${issueDate}T00:00:00Z`))) {
    return jsonResponse({ error: "date(발행일)는 YYYY-MM-DD 형식으로 넣어 주세요." }, 400);
  }
  const arrayBuffer = await pdfFile.arrayBuffer();
  if (!isPdfBuffer(arrayBuffer)) {
    return jsonResponse({ error: "올바른 PDF 파일이 아닙니다." }, 400);
  }
  const issues = await getIssuesIndex(env);
  const idx = issues.findIndex((item) => item.issueDate === issueDate);
  const existing = idx === -1 ? null : issues[idx];
  const rawNumber = Number(formData.get("issueNo"));
  const maxNumber = issues.reduce((acc, item) => Math.max(acc, Number(item.issueNumber) || 0), 0);
  const issueNumber = Number.isFinite(rawNumber) && rawNumber > 0 ? Math.floor(rawNumber) : existing ? existing.issueNumber : maxNumber + 1;
  const title = sanitizeText(formData.get("title"), 120) || `${issueDate} 학급신문 제 ${issueNumber}호`;
  const summary = sanitizeText(formData.get("summary"), 300);
  const rawPageCount = Number(formData.get("pageCount"));
  const pageCount = Number.isFinite(rawPageCount) && rawPageCount > 0 ? Math.floor(rawPageCount) : null;
  const id = existing ? existing.id : crypto.randomUUID();
  const filename = sanitizeFilename(pdfFile.name, issueDate);
  const fileSize = arrayBuffer.byteLength;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  await env.NEWSPAPER_KV.put(`${PDF_PREFIX}${id}`, arrayBuffer, {
    metadata: { filename, contentType: "application/pdf", fileSize }
  });
  if (existing) {
    issues[idx] = { ...existing, issueNumber, title, summary, pageCount, filename, fileSize, updatedAt: now };
  } else {
    issues.push({ id, issueDate, issueNumber, title, summary, filename, fileSize, pageCount, createdAt: now });
  }
  await saveIssuesIndex(env, issues);
  logInfo(existing ? "issue_published_replaced" : "issue_published_created", { id, issueDate, issueNumber, fileSize });
  return jsonResponse(
    { ok: true, id, url: `${PUBLIC_BASE_URL}/?issue=${id}`, replaced: Boolean(existing) },
    existing ? 200 : 201
  );
}
__name(handlePublish, "handlePublish");
var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();
    try {
      if (pathname.startsWith("/api/")) {
        if (pathname === "/api/publish") {
          if (method !== "POST") {
            return jsonResponse({ error: "POST \uC694\uCCAD\uB9CC \uD5C8\uC6A9\uB429\uB2C8\uB2E4." }, 405, { Allow: "POST" });
          }
          return await handlePublish(request, env);
        }
        if (pathname === "/api/bootstrap" && method === "GET") {
          return await handleBootstrap(request, env);
        }
        if (pathname === "/api/issues" && method === "GET") {
          const issues = await getIssuesIndex(env);
          return jsonResponse({ issues });
        }
        const pdfMatch = pathname.match(/^\/api\/issues\/([a-zA-Z0-9-]+)\/pdf$/);
        if (pdfMatch && (method === "GET" || method === "HEAD")) {
          return await handleGetPdf(request, env, pdfMatch[1]);
        }
        const likeMatch = pathname.match(/^\/api\/issues\/([a-zA-Z0-9-]+)\/like$/);
        if (likeMatch && method === "POST") {
          return await handleLikeIssue(env, likeMatch[1]);
        }
        if (pathname === "/api/admin/login" && method === "POST") {
          return await handleAdminLogin(request, env);
        }
        if (pathname === "/api/admin/logout" && method === "POST") {
          return handleAdminLogout(request);
        }
        if (pathname === "/api/admin/me" && method === "GET") {
          const isAdmin = await isAdminAuthenticated(request, env);
          return jsonResponse({ isAdmin });
        }
        if (pathname.startsWith("/api/admin/")) {
          const authed = await isAdminAuthenticated(request, env);
          if (!authed) {
            return jsonResponse({ error: "\uC120\uC0DD\uB2D8 \uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." }, 401);
          }
          if (pathname === "/api/admin/issues" && method === "POST") {
            return await handleCreateIssue(request, env);
          }
          const issueMatch = pathname.match(/^\/api\/admin\/issues\/([a-zA-Z0-9-]+)$/);
          if (issueMatch && method === "PUT") {
            return await handleUpdateIssue(request, env, issueMatch[1]);
          }
          if (issueMatch && method === "DELETE") {
            return await handleDeleteIssue(env, issueMatch[1]);
          }
          if (pathname === "/api/admin/settings" && method === "PUT") {
            return await handleUpdateSettings(request, env);
          }
        }
        return jsonResponse({ error: "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 API \uACBD\uB85C\uC785\uB2C8\uB2E4." }, 404);
      }
      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }
      return new Response("Not Found", { status: 404 });
    } catch (error) {
      logError("unhandled_request_error", error, { method, pathname });
      return jsonResponse({ error: "\uC11C\uBC84 \uCC98\uB9AC \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." }, 500);
    }
  }
};
export {
  worker_default as default
};
