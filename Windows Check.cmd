@echo off
setlocal DisableDelayedExpansion
title Hidden Secrets - Windows device check
set "HS_APP=%~dp0HiddenSecrets.html"
if not exist "%HS_APP%" goto :missing
echo.
echo  Hidden Secrets    /    Windows device check
echo.
echo  This reads local IPv4 entries your PC remembers on connected physical
echo  networks, plus matching local names. It never contacts those devices.
echo  Use it only where you have permission. This is a partial list.
echo.
echo  A private copy opens in your browser. Leave this window open for
echo  one minute so the temporary copy can be deleted automatically.
echo.
"%SystemRoot%\System32\choice.exe" /C YN /M "  Open a new check"
if not "%errorlevel%"=="1" exit /b
echo.
echo  Reading this PC's device list...
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -Command ^
  "$ErrorActionPreference = 'Stop';" ^
  "$html = [IO.File]::ReadAllText($env:HS_APP);" ^
  "$marker = '<template id=' + [char]34 + 'windows' + [char]34 + '></template>';" ^
  "if (-not $html.Contains($marker)) { throw 'The app file does not match this launcher.' };" ^
  "$configs = @(Get-NetIPConfiguration | Where-Object { $_.IPv4Address });" ^
  "if ($configs.Count -eq 0) { throw 'No connected physical network with IPv4 was found.' };" ^
  "$gateways = @($configs.IPv4DefaultGateway.NextHop);" ^
  "$nearby = @(Get-NetNeighbor -AddressFamily IPv4 -InterfaceIndex $configs.InterfaceIndex -ErrorAction Stop | Where-Object {" ^
  "  $_.State -in @('Reachable','Stale','Delay','Probe') -and" ^
  "  $_.IPAddress -match '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -and" ^
  "  $_.LinkLayerAddress -match '^[a-f0-9][02468ace](-[a-f0-9]{2}){5}$' -and $_.LinkLayerAddress -ne '00-00-00-00-00-00'" ^
  "} | Sort-Object IPAddress,LinkLayerAddress -Unique);" ^
  "if ($nearby.Count -gt 1000) { throw 'Too many entries. Use a smaller list from your router.' };" ^
  "$names = @{};" ^
  "if ($nearby.Count -gt 0) {" ^
  "  try { Get-DnsClientCache -Data $nearby.IPAddress -Type 1 -ErrorAction SilentlyContinue | Where-Object {" ^
  "    $_.Entry -match '^[a-z0-9_-]{1,63}\.(local|lan|home\.arpa)\.?$'" ^
  "  } | ForEach-Object { $names[$_.Data] = $_.Entry } } catch { Write-Host '  Cached names unavailable. Continuing with addresses.' }" ^
  "};" ^
  "$items = @(foreach ($n in $nearby) {" ^
  "  $name = $names[$n.IPAddress]; if ($gateways -contains $n.IPAddress) { $name = 'Network gateway' };" ^
  "  [pscustomobject]@{ip=$n.IPAddress; mac=$n.LinkLayerAddress; name=$name}" ^
  "});" ^
  "$payload = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $items -Compress)));" ^
  "$html = $html.Replace($marker, $marker.Replace('></template>', '>' + $payload + '</template>'));" ^
  "$file = Join-Path ([IO.Path]::GetTempPath()) ('HiddenSecrets-' + [guid]::NewGuid().ToString('N') + '.html');" ^
  "$stream = [IO.File]::Open($file, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None);" ^
  "try {" ^
  "  try { $bytes = [Text.Encoding]::UTF8.GetBytes($html); $stream.Write($bytes, 0, $bytes.Length) } finally { $stream.Dispose() };" ^
  "  Start-Process -FilePath $file;" ^
  "  Write-Host '  Your check is open. You can use the browser now.';" ^
  "  Write-Host '  Keeping this window open for 60 seconds to clean up the temporary file.';" ^
  "  Start-Sleep -Seconds 60;" ^
  "} finally { Remove-Item -LiteralPath $file -Force -ErrorAction Stop }"
if errorlevel 1 goto :problem
exit /b 0
:missing
echo  I could not find HiddenSecrets.html. Extract the entire ZIP first.
pause
exit /b 1
:problem
echo.
echo  The Windows check could not finish. You can open HiddenSecrets.html
echo  directly and import a list. No administrator access is needed.
echo  If cleanup failed, check your Temp folder for HiddenSecrets-*.html.
pause
exit /b 1
