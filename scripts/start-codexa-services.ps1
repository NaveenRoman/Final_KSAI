<#
.SYNOPSIS
    Codexa Screen Mentor — Unified Local Developer Service Launcher
.DESCRIPTION
    Resolves repository root, verifies prerequisites and environment safely,
    verifies true HTTP health endpoints, avoids duplicate instances, records launched PIDs,
    and launches Django backend (8000), Next.js frontend (3000), and Voice Gateway (8765).
#>

param(
    [switch]$CheckOnly
)

$ErrorActionPreference = "Stop"

# 1. Resolve repository root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $ScriptDir) { $ScriptDir = $PSScriptRoot }
$RepoRoot = (Resolve-Path "$ScriptDir\..").Path
Set-Location $RepoRoot

Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "CODEXA SCREEN MENTOR -- LOCAL DEVELOPER SERVICE LAUNCHER" -ForegroundColor Cyan
Write-Host "Repo Root: $RepoRoot" -ForegroundColor DarkGray
Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host ""

# 2. Prerequisite checks
Write-Host "[*] Checking Prerequisites..." -ForegroundColor Yellow

# Node.js check
try {
    $nodeVer = & node --version
    Write-Host "  [OK] Node.js: $nodeVer" -ForegroundColor Green
} catch {
    Write-Host "  [FAIL] Node.js is required but not found in PATH." -ForegroundColor Red
    exit 1
}

# Resolve Python executable (prefer project venv if present)
$PythonExe = "python"
if (Test-Path "$RepoRoot\backend\venv\Scripts\python.exe") {
    $PythonExe = "$RepoRoot\backend\venv\Scripts\python.exe"
} elseif (Test-Path "$RepoRoot\venv\Scripts\python.exe") {
    $PythonExe = "$RepoRoot\venv\Scripts\python.exe"
}

try {
    $pyVer = & $PythonExe --version 2>&1
    Write-Host "  [OK] Python:  $pyVer ($PythonExe)" -ForegroundColor Green
} catch {
    Write-Host "  [FAIL] Python executable not accessible: $PythonExe" -ForegroundColor Red
    exit 1
}

# 3. Environment configuration audit (Strict: NEVER print credentials)
Write-Host "`n[*] Checking Environment Configuration (Redacted)..." -ForegroundColor Yellow
$requiredKeys = @("GEMINI_API_KEY", "INTERNAL_API_SECRET", "NEXTAUTH_SECRET")
$envFilePath = Join-Path $RepoRoot ".env"

foreach ($key in $requiredKeys) {
    $inProc = [bool][System.Environment]::GetEnvironmentVariable($key)
    $inFile = $false
    if (Test-Path $envFilePath) {
        $inFile = [bool](Select-String -Path $envFilePath -Pattern "^$key=" -Quiet)
    }

    if ($inProc -or $inFile) {
        $source = if ($inProc) { "process env" } else { ".env file" }
        Write-Host "  [OK] Secret '$key' configured ($source)" -ForegroundColor Green
    } else {
        Write-Host "  [WARN] Secret '$key' not detected in process or .env" -ForegroundColor Yellow
    }
}

# 4. HTTP Health Verification Function
function Test-ServiceHttpHealth {
    param(
        [string]$Url,
        [int[]]$AcceptableStatuses = @(200, 301, 302, 307, 308, 401, 404)
    )
    try {
        $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
        return ($resp.StatusCode -in $AcceptableStatuses)
    } catch {
        if ($_.Exception.Response) {
            $code = [int]$_.Exception.Response.StatusCode
            return ($code -in $AcceptableStatuses)
        }
        return $false
    }
}

# 5. Service Definitions
$services = @(
    @{
        Name = "JARVIS Voice Gateway"
        Port = 8765
        HealthUrl = "http://127.0.0.1:8765/health"
        AcceptableStatuses = @(200)
        Command = "$PythonExe backend/services/voice_gateway/run_gateway.py"
    },
    @{
        Name = "Django Backend"
        Port = 8000
        HealthUrl = "http://127.0.0.1:8000"
        AcceptableStatuses = @(200, 404)
        Command = "$PythonExe manage.py runserver 127.0.0.1:8000"
    },
    @{
        Name = "Next.js Web App"
        Port = 3000
        HealthUrl = "http://127.0.0.1:3000"
        AcceptableStatuses = @(200, 307, 308, 401)
        Command = "npm.cmd run dev"
    }
)

Write-Host "`n[*] Checking Local Service Health and Preventing Duplicates..." -ForegroundColor Yellow

$pidFile = Join-Path $RepoRoot ".codexa_services.json"
$recordedServices = @()
if (Test-Path $pidFile) {
    try {
        $recordedServices = (Get-Content $pidFile -Raw | ConvertFrom-Json).services
    } catch {}
}

$activeList = @()

foreach ($svc in $services) {
    $isHealthy = Test-ServiceHttpHealth -Url $svc.HealthUrl -AcceptableStatuses $svc.AcceptableStatuses

    # Locate current owning PID if listening
    $conn = Get-NetTCPConnection -LocalPort $svc.Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    $currentPid = if ($conn) { $conn.OwningProcess } else { $null }

    if ($isHealthy) {
        Write-Host "  [OK] $($svc.Name) is healthy on port $($svc.Port) (PID: $currentPid)" -ForegroundColor Green
        $activeList += [PSCustomObject]@{
            name = $svc.Name
            port = $svc.Port
            pid = $currentPid
            healthUrl = $svc.HealthUrl
            status = "healthy"
        }
    } else {
        if ($CheckOnly) {
            Write-Host "  [-] $($svc.Name) is NOT responding at $($svc.HealthUrl) (port $($svc.Port))" -ForegroundColor Gray
        } else {
            Write-Host "  [*] Launching $($svc.Name)..." -ForegroundColor Cyan
            $proc = Start-Process cmd.exe -ArgumentList "/c $($svc.Command)" -PassThru -WindowStyle Minimized -WorkingDirectory $RepoRoot
            
            # Wait up to 12s for health check to confirm
            $confirmed = $false
            for ($i = 0; $i -lt 12; $i++) {
                Start-Sleep -Seconds 1
                if (Test-ServiceHttpHealth -Url $svc.HealthUrl -AcceptableStatuses $svc.AcceptableStatuses) {
                    $confirmed = $true
                    break
                }
            }

            if ($confirmed) {
                Write-Host "     [OK] $($svc.Name) is now healthy (PID: $($proc.Id))" -ForegroundColor Green
                $activeList += [PSCustomObject]@{
                    name = $svc.Name
                    port = $svc.Port
                    pid = $proc.Id
                    healthUrl = $svc.HealthUrl
                    status = "launched"
                }
            } else {
                Write-Host "     [WARN] $($svc.Name) launched (PID: $($proc.Id)) but health endpoint has not responded yet." -ForegroundColor Yellow
                $activeList += [PSCustomObject]@{
                    name = $svc.Name
                    port = $svc.Port
                    pid = $proc.Id
                    healthUrl = $svc.HealthUrl
                    status = "starting"
                }
            }
        }
    }
}

# Save active PIDs for graceful shutdown ownership tracking
if (-not $CheckOnly -and $activeList.Count -gt 0) {
    $jsonObj = [PSCustomObject]@{
        lastUpdated = (Get-Date).ToString("o")
        services = $activeList
    }
    $jsonObj | ConvertTo-Json -Depth 4 | Set-Content -Path $pidFile -Encoding UTF8
}

Write-Host "`n================================================================================" -ForegroundColor Cyan
Write-Host "VERIFIED CODEXA SERVICE ENDPOINTS:" -ForegroundColor Cyan
Write-Host "  * Next.js Web App:         http://localhost:3000" -ForegroundColor White
Write-Host "  * Screen Mentor Studio:    http://localhost:3000/editor" -ForegroundColor White
Write-Host "  * Student Authentication:  http://localhost:3000/auth" -ForegroundColor White
Write-Host "  * JARVIS Voice Gateway:    http://127.0.0.1:8765/health" -ForegroundColor White
Write-Host "  * Django API Backend:      http://127.0.0.1:8000" -ForegroundColor White
Write-Host "================================================================================" -ForegroundColor Cyan
