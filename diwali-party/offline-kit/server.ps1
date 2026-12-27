# Diwali Party 離線版：只給這台電腦用的小型網頁伺服器（http://localhost:28128/）。
# 由 START.bat 啟動；關掉視窗就結束。不連網路、不安裝任何東西、不改電腦設定。
# 寫法要讓 Windows 內建的 PowerShell 5.1 讀得懂；這個檔要存成 UTF-8（有 BOM）。
param([int]$Port = 28128, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = [System.IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $here) 'site'))
$start = "http://localhost:${Port}/diwali-party/index.html"

function Open-Page([string]$u) {
  if ($NoBrowser) { return }
  try { Start-Process 'chrome.exe' -ArgumentList $u -ErrorAction Stop } catch { try { Start-Process $u } catch { } }
}

if (-not (Test-Path -LiteralPath (Join-Path $root 'diwali-party'))) {
  Write-Host ''
  Write-Host '  找不到 site 資料夾。請先把整個壓縮檔解壓縮，再點兩下 START.bat。' -ForegroundColor Yellow
  exit 1
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:${Port}/")
try { $listener.Start() } catch {
  Write-Host ''
  Write-Host "  離線版好像已經開著了（或 ${Port} 被別的程式用掉）。直接幫你打開瀏覽器。" -ForegroundColor Yellow
  Open-Page $start
  Start-Sleep -Seconds 8
  exit 0
}

$mime = @{
  '.html' = 'text/html; charset=utf-8'; '.htm' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.webmanifest' = 'application/manifest+json; charset=utf-8'; '.txt' = 'text/plain; charset=utf-8'
  '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.webp' = 'image/webp'; '.gif' = 'image/gif'; '.ico' = 'image/x-icon'
  '.mp3' = 'audio/mpeg'; '.wav' = 'audio/wav'; '.mp4' = 'video/mp4'; '.webm' = 'video/webm'; '.wasm' = 'application/wasm'; '.woff2' = 'font/woff2'; '.pdf' = 'application/pdf'
  '.docx' = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
}
$chunk = 4194304   # 影片、聲音一次最多給 4 MB，瀏覽器會自己接著要下一段
$buf = New-Object byte[] 65536
$sep = [System.IO.Path]::DirectorySeparatorChar

Write-Host ''
Write-Host '  土城國小 五甲英語　排燈節派對　離線版' -ForegroundColor Green
Write-Host "  已經開始：$start"
Write-Host '  上課中請不要關這個視窗；關掉視窗就是結束。'
Write-Host ''
Open-Page $start

while ($listener.IsListening) {
  try { $ctx = $listener.GetContext() } catch { break }
  $req = $ctx.Request
  $res = $ctx.Response
  try {
    $path = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
    if ($path.EndsWith('/')) { $path = $path + 'index.html' }
    $full = [System.IO.Path]::GetFullPath((Join-Path $root ($path.TrimStart('/').Replace('/', $sep))))
    $inside = $full.StartsWith($root + $sep, [System.StringComparison]::OrdinalIgnoreCase)
    if ($inside -and (Test-Path -LiteralPath $full -PathType Container)) {
      $res.StatusCode = 302
      $res.RedirectLocation = $req.Url.AbsolutePath + '/'
    }
    elseif (-not $inside -or -not (Test-Path -LiteralPath $full -PathType Leaf)) {
      $res.StatusCode = 404
      $res.ContentType = 'text/plain; charset=utf-8'
      $msg = [System.Text.Encoding]::UTF8.GetBytes('404')
      $res.ContentLength64 = $msg.Length
      if ($req.HttpMethod -ne 'HEAD') { $res.OutputStream.Write($msg, 0, $msg.Length) }
    }
    else {
      $fi = New-Object System.IO.FileInfo($full)
      [int64]$len = $fi.Length
      $ct = $mime[$fi.Extension.ToLowerInvariant()]
      if (-not $ct) { $ct = 'application/octet-stream' }
      $res.ContentType = $ct
      $res.Headers['Accept-Ranges'] = 'bytes'
      $res.Headers['Cache-Control'] = 'no-cache'
      [int64]$s = 0
      [int64]$e = $len - 1
      $partial = $false
      $bad = $false
      $range = $req.Headers['Range']
      if ($range -and ($range -match '^bytes=(\d*)-(\d*)$')) {
        $a = $Matches[1]
        $b = $Matches[2]
        if ($a -ne '') { $s = [int64]$a; if ($b -ne '') { $e = [Math]::Min([int64]$b, $len - 1) } }
        elseif ($b -ne '') { $s = [Math]::Max([int64]0, $len - [int64]$b) }
        if (($s -gt $e) -or ($s -ge $len)) { $bad = $true }
        else {
          $partial = $true
          if (($e - $s + 1) -gt $chunk) { $e = $s + $chunk - 1 }
        }
      }
      if ($bad) {
        $res.StatusCode = 416
        $res.Headers['Content-Range'] = "bytes */${len}"
      }
      else {
        if ($partial) {
          $res.StatusCode = 206
          $res.Headers['Content-Range'] = "bytes ${s}-${e}/${len}"
        }
        [int64]$left = $e - $s + 1
        if ($left -lt 0) { $left = 0 }
        $res.ContentLength64 = $left
        if (($req.HttpMethod -ne 'HEAD') -and ($left -gt 0)) {
          $fs = New-Object System.IO.FileStream($full, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
          try {
            $fs.Position = $s
            while ($left -gt 0) {
              $n = $fs.Read($buf, 0, [int][Math]::Min([int64]$buf.Length, $left))
              if ($n -le 0) { break }
              $res.OutputStream.Write($buf, 0, $n)
              $left -= $n
            }
          }
          finally { $fs.Close() }
        }
      }
    }
  }
  catch { }
  finally { try { $res.Close() } catch { } }
}
