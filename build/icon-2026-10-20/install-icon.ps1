# Puts the 2026-10-20 MacroTrack icon into the installed app:
#  - MacroTrack.exe's embedded icon (taskbar pin, Start Menu, Desktop),
#  - assets\icon.ico / icon.png inside resources\app.asar (window and sidebar),
#  - every MacroTrack shortcut, then refreshes the Explorer icon cache.
# Backups go to Programs\macrotrack\*.20261020-old.bak.
$ErrorActionPreference = 'Stop'
$proj = 'C:\Users\Win 11\Downloads\projects\macrotrack'
$app  = Join-Path $env:LOCALAPPDATA 'Programs\macrotrack'
$exe  = Join-Path $app 'MacroTrack.exe'
$asar = Join-Path $app 'resources\app.asar'
$rcedit = Join-Path $proj 'build\icon-2026-10-20\rcedit-x64.exe'
$asarCli = Join-Path $proj 'node_modules\.bin\asar.cmd'
$work = Join-Path $proj "build/icon-2026-10-20/asar-work"

if (Get-Process MacroTrack -ErrorAction SilentlyContinue) { throw 'Close MacroTrack first.' }

foreach ($f in $exe, $asar) { if (-not (Test-Path "$f.20261020-old.bak")) { Copy-Item $f "$f.20261020-old.bak" } }
'backups made'

& $rcedit $exe --set-icon (Join-Path $proj 'assets\icon.ico')
'exe icon set'

if (Test-Path $work) { Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue }
& $asarCli extract $asar $work
Copy-Item (Join-Path $proj 'assets\icon.ico') (Join-Path $work 'assets\icon.ico') -Force
Copy-Item (Join-Path $proj 'assets\icon.png') (Join-Path $work 'assets\icon.png') -Force
& $asarCli pack $work "$asar.new"
Move-Item "$asar.new" $asar -Force
Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
'app.asar icons replaced'

$sh = New-Object -ComObject WScript.Shell
$places = (Join-Path $env:USERPROFILE 'Desktop'), (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'), (Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned')
foreach ($l in Get-ChildItem $places -Filter *.lnk -Recurse -Force -ErrorAction SilentlyContinue | Where-Object Name -match 'macrotrack') {
  $s = $sh.CreateShortcut($l.FullName); $s.IconLocation = "$exe,0"; $s.Save()
  "shortcut refreshed: $($l.FullName)"
}

ie4uinit.exe -show
Stop-Process -Name explorer -Force
Start-Sleep 2
Remove-Item (Join-Path $env:LOCALAPPDATA 'IconCache.db') -Force -ErrorAction SilentlyContinue
Get-ChildItem (Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Explorer') -Filter 'iconcache_*.db' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
Start-Process explorer.exe
'done'
