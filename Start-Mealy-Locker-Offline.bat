@echo off
setlocal
cd /d "%~dp0"

where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js once while online, then try again.
  pause
  exit /b 1
)

node "%~dp0scripts\offline-launcher.mjs"
if errorlevel 1 pause
