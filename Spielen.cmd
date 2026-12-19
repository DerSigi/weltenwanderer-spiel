@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "Weltenwanderer.html" (
  echo Bitte das gesamte ZIP entpacken und Spielen.cmd erneut starten.
  pause
  exit /b 1
)
if exist "Spielrunde.exe" (
  "Spielrunde.exe"
  if errorlevel 1 pause
) else (
  start "" "%CD%\Weltenwanderer.html"
)
popd
