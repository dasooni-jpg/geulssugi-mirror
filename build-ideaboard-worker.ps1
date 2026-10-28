# ─────────────────────────────────────────────────────────────
#  IdeaBoard Cloudflare Worker builder
#  ideaboard-app/app.html + ideaboard-worker.template.js → ideaboard-worker.js
#  Run:  powershell -ExecutionPolicy Bypass -File build-ideaboard-worker.ps1
# ─────────────────────────────────────────────────────────────
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

function Read-Utf8($path) { [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8) }

# escape for JS template literal
function Escape-ForTemplateLiteral($s) {
  $s = $s.Replace('\', '\\')
  $s = $s.Replace('`', '\`')
  $s = $s.Replace('${', '\${')
  return $s
}

$app = Escape-ForTemplateLiteral (Read-Utf8 (Join-Path $root "ideaboard-app\app.html"))
$tpl = Read-Utf8 (Join-Path $root "ideaboard-worker.template.js")
function B64($name) { [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $root "ideaboard-app\$name"))) }

$out = $tpl.Replace('__APP_HTML__', ('`' + $app + '`'))
$out = $out.Replace('__MASCOT_B64__', (B64 "mascot.png"))
# 전구 아이콘(탭 아이콘 · 홈 화면 아이콘)
$out = $out.Replace('__FAVICON_B64__', (B64 "favicon.png"))
$out = $out.Replace('__ICON180_B64__', (B64 "icon-180.png"))
$out = $out.Replace('__ICON192_B64__', (B64 "icon-192.png"))
$out = $out.Replace('__ICON512_B64__', (B64 "icon-512.png"))

$dest = Join-Path $root "ideaboard-worker.js"
[IO.File]::WriteAllText($dest, $out, (New-Object Text.UTF8Encoding $false))

# copy for the browser test harness (ideaboard-app/_test.html)
Copy-Item $dest (Join-Path $root "ideaboard-app\_worker.js") -Force

Write-Host "OK: $dest ($([Math]::Round((Get-Item $dest).Length/1KB)) KB)"
Write-Host "-> Paste the whole file into the Cloudflare Worker editor and Deploy."
Write-Host "-> Verify: run ideaboard-server.ps1 then open http://localhost:4195/_test.html (all PASS)"
