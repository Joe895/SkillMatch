@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install a supported Node.js release, version 22.13 or later, first.
  pause
  exit /b 1
)
echo SkillMatch local pilot. Open http://127.0.0.1:3000 in your browser.
node server.mjs
pause
