@echo off
setlocal
cd /d "%~dp0"
if not defined PORT set PORT=4187
set "RUNTIME=node.exe"
where node.exe >nul 2>nul
if errorlevel 1 set "RUNTIME=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
"%RUNTIME%" -e "process.exit(Number(process.versions.node.split('.')[0])>=20?0:1)" >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 20 or later for live data. Opening offline preview.
  start "" "%~dp0dist\index.html"
  pause
  exit /b 1
)
"%RUNTIME%" server.mjs --open
if errorlevel 1 pause
