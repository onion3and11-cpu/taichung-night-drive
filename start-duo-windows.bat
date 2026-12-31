@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node start-duo.mjs %*
  pause
  exit /b
)
echo This needs Node.js 18 or newer: https://nodejs.org
echo Python alone can only run the single-player game.
pause
