@echo off
title Diwali Party offline
cd /d "%~dp0"
if not exist "%~dp0kit\server.ps1" (
  echo.
  echo   Please UNZIP the whole folder first: right-click the zip file, choose "Extract All",
  echo   then double-click START.bat inside the extracted folder.
  echo.
  pause
  exit /b 1
)
echo.
echo   Diwali Party offline copy is starting ...
echo   Keep this window open during class. Close it to stop.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0kit\server.ps1"
if errorlevel 1 pause
