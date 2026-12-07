@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 가 없어요. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 더블클릭하세요.
  pause
  exit /b 1
)
node deploy-hub.mjs
pause
