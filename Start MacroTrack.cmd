@echo off
rem Double-click to launch MacroTrack (no console window stays open).
if not exist "%~dp0node_modules\electron\dist\electron.exe" (
  echo Installing dependencies, one moment...
  pushd "%~dp0" && call npm install && popd
)
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0."
