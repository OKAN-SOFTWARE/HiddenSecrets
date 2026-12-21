# Windows PowerShell 5.1 integration fixture. Runs an isolated copy of the launcher.
# No network reads, prompts, waiting, or browser launch in this test.
$ErrorActionPreference = 'Stop'
$root = Join-Path ([IO.Path]::GetTempPath()) ("Hidden Secrets test " + [guid]::NewGuid())
New-Item -ItemType Directory -Path $root | Out-Null
try {
    $base = Get-Content 'Windows Check.cmd' -Raw
    Copy-Item 'HiddenSecrets.html' $root
    $fixture = $base -replace '(?m)^"[^"\r\n]+choice\.exe".*$', 'ver >nul'
    $fixture = $fixture.Replace('if not "%errorlevel%"=="1" exit /b', 'rem Test run already confirmed')
    $fixture = $fixture.Replace('pause', 'echo End of test')
    $fixture = $fixture.Replace('Get-NetIPConfiguration |', "[pscustomobject]@{IPv4Address='10.1.1.3'; InterfaceIndex=4; IPv4DefaultGateway=[pscustomobject]@{NextHop='10.1.1.1'}} |")
    $fixture = $fixture.Replace('Get-DnsClientCache -Data $nearby.IPAddress -Type 1 -ErrorAction SilentlyContinue |', "[pscustomobject]@{Entry='porch-camera.local';Data='10.1.1.4'} |")
    $fixture = $fixture.Replace('Start-Process -FilePath $file;', 'Copy-Item -LiteralPath $file -Destination ($env:HS_APP + ''.fixture'');')
    $fixture = $fixture.Replace('Start-Sleep -Seconds 60;', 'Write-Host ''Test finished'';')
    $source = 'Get-NetNeighbor -AddressFamily IPv4 -InterfaceIndex $configs.InterfaceIndex -ErrorAction Stop'
    $valid = "[pscustomobject]@{IPAddress='10.1.1.4';LinkLayerAddress='EC-71-DB-00-04-02';State='Stale'}"
    $outside = "[pscustomobject]@{IPAddress='192.0.2.11';LinkLayerAddress='EC-71-DB-00-04-03';State='Reachable'}"
    $blocked = "[pscustomobject]@{IPAddress='10.1.1.7';LinkLayerAddress='00-00-00-00-00-00';State='Stale'}"
    foreach ($rows in @($outside, "$valid,$outside,$blocked")) {
        $cmd = $fixture.Replace($source, "@($rows)")
        if ($cmd -match 'choice\.exe|Get-NetNeighbor|Get-NetIPConfiguration|Get-DnsClientCache|Start-Process|Start-Sleep') {
            throw "Fixture did not isolate all side effects"
        }
        $testFile = Join-Path $root 'Test.cmd'
        Set-Content -Path $testFile -Value $cmd -Encoding Ascii
        & $testFile
        if ($LASTEXITCODE -ne 0) { throw "Launcher failed" }
        $out = Join-Path $root 'HiddenSecrets.html.fixture'
        $html = [IO.File]::ReadAllText($out)
        if ($html -notmatch '<template id="windows">([A-Za-z0-9+/=]+)</template>') { throw 'Missing data' }
        $json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Matches[1]))
        if ($rows -eq $outside) {
            if ($json -ne '[]') { throw "Unexpected non-local entries" }
        } else {
            $parsed = ConvertFrom-Json $json
            if (-not $json.StartsWith('[') -or @($parsed).Count -ne 1 -or $parsed.name -ne 'porch-camera.local') {
                throw 'Unexpected fixture result'
            }
        }
        Remove-Item -LiteralPath $out
    }
} finally {
    Remove-Item -LiteralPath $root -Recurse -Force
}
