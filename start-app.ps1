$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8123
$already = $false
try {
  $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($conn) { $already = $true }
} catch { $already = $false }

if (-not $already) {
  $py = (Get-Command python -ErrorAction SilentlyContinue)
  if ($py) {
    Start-Process -FilePath $py.Source -ArgumentList "-m","http.server",$port,"--bind","127.0.0.1" -WorkingDirectory $root -WindowStyle Hidden
  } else {
    $py = (Get-Command py -ErrorAction SilentlyContinue)
    if ($py) {
      Start-Process -FilePath $py.Source -ArgumentList "-m","http.server",$port,"--bind","127.0.0.1" -WorkingDirectory $root -WindowStyle Hidden
    }
  }
  Start-Sleep -Milliseconds 900
}

Start-Process "http://127.0.0.1:$port/index.html"
