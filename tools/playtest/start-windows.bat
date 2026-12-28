@echo off
cd /d "%~dp0"
where node >nul 2>nul
if not %errorlevel%==0 (
  echo Install Node.js first.
  pause
  exit /b
)
echo Open http://127.0.0.1:8098/route in your browser.
node serve.mjs
pause
