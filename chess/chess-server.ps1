# 어린이 체스 교실 서버 — 정적 파일 + 온라인 대결 방 API (인메모리)
# 실행: powershell -NoProfile -ExecutionPolicy Bypass -File chess-server.ps1
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = Join-Path $PSScriptRoot "chess"
$port = 5100
$listener = New-Object System.Net.HttpListener

# 1차: 모든 주소로 바인딩 시도(다른 컴퓨터에서 접속 가능, 관리자 권한 필요)
# 실패 시: localhost 전용으로 전환(이 컴퓨터에서만 접속 가능)
$lanMode = $true
try {
  $listener.Prefixes.Add("http://+:$port/")
  $listener.Start()
} catch {
  $lanMode = $false
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$port/")
  $listener.Start()
}

Write-Host "Serving $root"
Write-Host "  이 컴퓨터에서 접속: http://localhost:$port/"
if ($lanMode) {
  $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -ExpandProperty IPAddress
  foreach ($ip in $ips) { Write-Host "  친구(같은 네트워크)가 접속: http://${ip}:$port/" }
  Write-Host "  * 접속이 안 되면 Windows 방화벽에서 포트 $port 허용이 필요할 수 있어요."
} else {
  Write-Host "  * 지금은 이 컴퓨터 전용 모드예요. 다른 기기에서 접속하려면"
  Write-Host "    PowerShell을 '관리자 권한'으로 열어 이 서버를 다시 실행하세요."
}
$mime = @{ ".html"="text/html; charset=utf-8"; ".js"="application/javascript"; ".css"="text/css"; ".json"="application/json"; ".svg"="image/svg+xml"; ".png"="image/png"; ".ico"="image/x-icon" }

# 온라인 대결 방 저장소 (인메모리, 30분 미활동 시 자동 삭제)
$rooms = @{}

function Send-Json($ctx, $obj) {
  $json = if ($null -eq $obj) { 'null' } else { $obj | ConvertTo-Json -Depth 5 -Compress }
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  $ctx.Response.ContentType = 'application/json; charset=utf-8'
  $ctx.Response.ContentLength64 = $bytes.Length
  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Read-Body($ctx) {
  $reader = New-Object System.IO.StreamReader($ctx.Request.InputStream, [System.Text.Encoding]::UTF8)
  $raw = $reader.ReadToEnd()
  if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
  return $raw | ConvertFrom-Json
}

function Remove-StaleRooms {
  $now = Get-Date
  $stale = @($rooms.Keys | Where-Object { ($now - $rooms[$_].updatedAtRaw).TotalMinutes -gt 30 })
  foreach ($k in $stale) { $rooms.Remove($k) }
}

function Room-Dto($room) {
  # updatedAtRaw(내부용 DateTime)는 빼고 반환
  return [ordered]@{
    roomCode    = $room.roomCode
    status      = $room.status
    hostName    = $room.hostName
    guestName   = $room.guestName
    moves       = $room.moves
    currentTurn = $room.currentTurn
    result      = $room.result
    winner      = $room.winner
    createdAt   = $room.createdAt
    updatedAt   = $room.updatedAtRaw.ToString("o")
  }
}

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.LocalPath)
    $rel = $path.TrimStart('/')

    if ($rel.StartsWith('api/')) {
      Remove-StaleRooms
      $route = $rel.Substring(4)
      switch ($route) {
        'createRoom' {
          $body = Read-Body $ctx
          do { $code = '{0:d6}' -f (Get-Random -Maximum 1000000) } while ($rooms.ContainsKey($code))
          $room = @{
            roomCode = $code; status = 'waiting'
            hostName = [string]$body.hostName; guestName = $null
            moves = '[]'; currentTurn = 'white'
            result = $null; winner = $null
            createdAt = (Get-Date).ToString("o"); updatedAtRaw = Get-Date
          }
          $rooms[$code] = $room
          Write-Host "[room] created $code by $($room.hostName)"
          Send-Json $ctx (Room-Dto $room)
        }
        'joinRoom' {
          $body = Read-Body $ctx
          $code = [string]$body.roomCode
          if (-not $rooms.ContainsKey($code) -or $rooms[$code].status -ne 'waiting') {
            Send-Json $ctx $null
          } else {
            $room = $rooms[$code]
            $room.guestName = [string]$body.guestName
            $room.status = 'playing'
            $room.updatedAtRaw = Get-Date
            Write-Host "[room] $code joined by $($room.guestName)"
            Send-Json $ctx (Room-Dto $room)
          }
        }
        'makeMove' {
          $body = Read-Body $ctx
          $code = [string]$body.roomCode
          if (-not $rooms.ContainsKey($code)) { Send-Json $ctx $null }
          else {
            $room = $rooms[$code]
            $room.moves = [string]$body.moves
            $room.currentTurn = [string]$body.nextTurn
            if ($null -ne $body.finished) {
              $room.status = 'finished'
              $room.result = [string]$body.finished.result
              $room.winner = if ($null -ne $body.finished.winner) { [string]$body.finished.winner } else { $null }
            }
            $room.updatedAtRaw = Get-Date
            Send-Json $ctx (Room-Dto $room)
          }
        }
        'resign' {
          $body = Read-Body $ctx
          $code = [string]$body.roomCode
          if (-not $rooms.ContainsKey($code)) { Send-Json $ctx $null }
          else {
            $room = $rooms[$code]
            $room.status = 'finished'
            $room.result = 'resign'
            $room.winner = if ([string]$body.color -eq 'white') { 'black' } else { 'white' }
            $room.updatedAtRaw = Get-Date
            Write-Host "[room] $code resigned by $($body.color)"
            Send-Json $ctx (Room-Dto $room)
          }
        }
        'getRoom' {
          $code = $ctx.Request.QueryString['roomCode']
          if ($code -and $rooms.ContainsKey($code)) { Send-Json $ctx (Room-Dto $rooms[$code]) }
          else { Send-Json $ctx $null }
        }
        default {
          $ctx.Response.StatusCode = 404
          Send-Json $ctx @{ error = 'unknown api' }
        }
      }
    }
    else {
      if ([string]::IsNullOrEmpty($rel)) { $rel = "index.html" }
      $file = Join-Path $root $rel
      if (Test-Path $file -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($file)
        $ext = [System.IO.Path]::GetExtension($file).ToLower()
        if ($mime.ContainsKey($ext)) { $ctx.Response.ContentType = $mime[$ext] }
        $ctx.Response.ContentLength64 = $bytes.Length
        if ($ctx.Request.HttpMethod -ne 'HEAD') {
          $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        }
      } else {
        $ctx.Response.StatusCode = 404
        $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
      }
    }
  } catch {
    Write-Host "Error: $_"
    try { $ctx.Response.StatusCode = 500 } catch {}
  } finally {
    try { $ctx.Response.OutputStream.Close() } catch {}
  }
}
