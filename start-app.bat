@echo off
setlocal
cd /d "%~dp0"
set PORT=8123
where python >nul 2>nul
if %errorlevel%==0 (
  start "" /min python -m http.server %PORT% --bind 127.0.0.1
) else (
  where py >nul 2>nul
  if %errorlevel%==0 (
    start "" /min py -m http.server %PORT% --bind 127.0.0.1
  )
)
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:%PORT%/index.html"
