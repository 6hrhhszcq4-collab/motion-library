param(
    [int]$Port = 8765
)

# Starts the local preview server if needed, then opens the library in a
# standalone Microsoft Edge app window. Safe to run repeatedly.

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $Root '.run'
$Url = "http://127.0.0.1:$Port/"
$ServeScript = Join-Path $PSScriptRoot 'serve.mjs'
$PidFile = Join-Path $RunDir 'preview.pid'
$OutLog = Join-Path $RunDir 'preview.out.log'
$ErrLog = Join-Path $RunDir 'preview.err.log'
$ProfileDir = Join-Path $RunDir 'edge-profile'

New-Item -ItemType Directory -Path $RunDir -Force | Out-Null

function Test-PreviewServer {
    try {
        $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
        return ($response.StatusCode -eq 200)
    } catch {
        return $false
    }
}

if (-not (Test-PreviewServer)) {
    $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
    if (-not $nodeCommand) {
        Write-Error 'Node.js was not found on PATH. Install Node.js 18+ and run this script again.'
        exit 1
    }
    Write-Host "Starting motion library preview server on $Url ..."
    $server = Start-Process -FilePath $nodeCommand.Source `
        -ArgumentList @($ServeScript, "$Port") `
        -WorkingDirectory $Root `
        -WindowStyle Hidden `
        -RedirectStandardOutput $OutLog `
        -RedirectStandardError $ErrLog `
        -PassThru
    Set-Content -LiteralPath $PidFile -Value $server.Id -Encoding ascii

    $ready = $false
    for ($i = 0; $i -lt 40; $i++) {
        if (Test-PreviewServer) { $ready = $true; break }
        Start-Sleep -Milliseconds 250
    }
    if (-not $ready) {
        Write-Error "Preview server did not become ready. See $ErrLog"
        exit 1
    }
} else {
    Write-Host "Preview server is already running at $Url"
}

$edgeCandidates = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\Application\msedge.exe')
)
$edge = $edgeCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if ($edge) {
    $edgeArgs = @(
        "--app=$Url",
        "--user-data-dir=$ProfileDir",
        '--window-size=1440,1000',
        '--no-first-run',
        '--no-default-browser-check'
    )
    Start-Process -FilePath $edge -ArgumentList $edgeArgs | Out-Null
    Write-Host "Opened Motion Library in a standalone Edge app window: $Url"
} else {
    Start-Process $Url | Out-Null
    Write-Host "Edge was not found; opened the preview in the default browser: $Url"
}

Write-Host "To stop the local server later: Stop-Process -Id (Get-Content '$PidFile')"
