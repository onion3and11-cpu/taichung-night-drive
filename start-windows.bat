@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  echo Open http://127.0.0.1:8000 in your browser.
  node start-local.mjs
  pause
  exit /b
)
where py >nul 2>nul
if %errorlevel%==0 (
  echo Open http://127.0.0.1:8000 in your browser.
  py -3 -m http.server 8000 --bind 127.0.0.1 --directory dist
  pause
  exit /b
)
echo Install Node.js or Python first, or use the published website.
pause
