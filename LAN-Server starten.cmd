@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "Weltenwanderer.html" goto missing
if not exist "weltenwanderer-server.cjs" goto missing
where.exe node.exe >nul 2>nul
if errorlevel 1 (
  echo Der LAN-Host braucht Node.js. Installiere die LTS-Version von https://nodejs.org/
  echo Starte diese Datei danach erneut. Zum Solospielen reicht Spielen.cmd.
  pause
  exit /b 1
)
echo Dieses Fenster waehrend des Spiels offen lassen.
echo Oeffne nach dem Start http://localhost:8080 im Browser.
node.exe "weltenwanderer-server.cjs" 8080
if errorlevel 1 pause
popd
exit /b
:missing
echo Bitte das gesamte ZIP entpacken und den Server dort erneut starten.
pause
exit /b 1
