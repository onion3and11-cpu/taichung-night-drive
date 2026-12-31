@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node start-local.mjs --aa
  pause
  exit /b
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 tools\aa\serve.py
  pause
  exit /b
)
echo Install Node.js or Python 3 first.
pause
