# Checks the repacked app.asar, then refreshes shortcuts and the Explorer icon cache.
$proj = 'C:\Users\Win 11\Downloads\projects\macrotrack'
$app  = Join-Path $env:LOCALAPPDATA 'Programs\macrotrack'
$exe  = Join-Path $app 'MacroTrack.exe'
$asar = Join-Path $app 'resources\app.asar'
$asarCli = Join-Path $proj 'node_modules\.bin\asar.cmd'

Get-Item $asar, "$asar.20261020-old.bak", $exe, "$exe.20261020-old.bak" | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize | Out-String
$old = (& $asarCli list "$asar.20261020-old.bak" | Measure-Object).Count
$new = (& $asarCli list $asar | Measure-Object).Count
"files in asar: old=$old new=$new"
$probe = Join-Path $proj 'build\icon-2026-10-20\asar-icon-check.png'
& $asarCli extract-file $asar 'assets\icon.png'
Move-Item -Force 'icon.png' $probe
"icon in asar matches new: $((Get-FileHash $probe).Hash -eq (Get-FileHash (Join-Path $proj 'assets\icon.png')).Hash)"
Remove-Item $probe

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
