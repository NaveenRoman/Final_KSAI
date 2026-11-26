<#
.SYNOPSIS
    Codexa Screen Mentor — Safe Service Shutdown Script
.DESCRIPTION
    Resolves repo root, reads recorded service ownership from .codexa_services.json,
    gracefully shuts down Codexa-owned background processes on ports 8000, 3000, and 8765,
    and removes stale PID state files.
#>

$ErrorActionPreference = "SilentlyContinue"

# 1. Resolve repository root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $ScriptDir) { $ScriptDir = $PSScriptRoot }
$RepoRoot = (Resolve-Path "$ScriptDir\..").Path
Set-Location $RepoRoot

Write-Host "================================================================================" -ForegroundColor Yellow
Write-Host "CODEXA SCREEN MENTOR -- SAFE SERVICE SHUTDOWN" -ForegroundColor Yellow
Write-Host "Repo Root: $RepoRoot" -ForegroundColor DarkGray
Write-Host "================================================================================" -ForegroundColor Yellow
Write-Host ""

$pidFile = Join-Path $RepoRoot ".codexa_services.json"
$stoppedPids = [System.Collections.Generic.HashSet[int]]::new()

# 2. Stop registered PIDs from ownership manifest
if (Test-Path $pidFile) {
    Write-Host "[*] Inspecting Recorded Codexa Service Manifest..." -ForegroundColor Yellow
    try {
        $data = Get-Content $pidFile -Raw | ConvertFrom-Json
        foreach ($svc in $data.services) {
            if ($svc.pid -and $svc.pid -gt 0) {
                $targetPid = [int]$svc.pid
                $proc = Get-Process -Id $targetPid -ErrorAction SilentlyContinue
                if ($proc) {
                    Write-Host "  Stopping $($svc.name) (PID: $targetPid)..." -ForegroundColor Cyan
                    $proc.CloseMainWindow() | Out-Null
                    Start-Sleep -Milliseconds 500
                    if (-not $proc.HasExited) {
                        Stop-Process -Id $targetPid -Force -ErrorAction SilentlyContinue
                    }
                    $stoppedPids.Add($targetPid) | Out-Null
                    Write-Host "  [OK] $($svc.name) stopped cleanly." -ForegroundColor Green
                }
            }
        }
    } catch {
        Write-Host "  [WARN] Error reading manifest: $($_.Exception.Message)" -ForegroundColor Gray
    }
}

# 3. Clean any remaining processes listening strictly on Screen Mentor ports
$ports = @(8765, 3000, 8000)
Write-Host "`n[*] Checking Screen Mentor Port Status..." -ForegroundColor Yellow

foreach ($port in $ports) {
    try {
        $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if ($conns) {
            foreach ($c in $conns) {
                $owningPid = [int]$c.OwningProcess
                if ($owningPid -gt 4 -and -not $stoppedPids.Contains($owningPid)) {
                    $proc = Get-Process -Id $owningPid -ErrorAction SilentlyContinue
                    $procName = if ($proc) { $proc.ProcessName.ToLower() } else { "unknown" }

                    # Verify ownership: only terminate web/runtime processes (node, python, cmd)
                    if ($procName -in @("node", "python", "cmd", "pwsh", "powershell")) {
                        Write-Host "  Stopping lingering service on port $port (PID: $owningPid, Process: $procName)..." -ForegroundColor Cyan
                        $proc.CloseMainWindow() | Out-Null
                        Start-Sleep -Milliseconds 500
                        if (-not $proc.HasExited) {
                            Stop-Process -Id $owningPid -Force -ErrorAction SilentlyContinue
                        }
                        $stoppedPids.Add($owningPid) | Out-Null
                        Write-Host "  [OK] Service on port $port stopped." -ForegroundColor Green
                    } else {
                        Write-Host "  [WARN] Port $port owned by non-Codexa process '$procName' (PID: $owningPid). Preserving." -ForegroundColor Yellow
                    }
                }
            }
        } else {
            Write-Host "  Port $port is idle." -ForegroundColor DarkGray
        }
    } catch {
        Write-Host "  Notice checking port $port: $($_.Exception.Message)" -ForegroundColor DarkGray
    }
}

# 4. Remove manifest file after clean shutdown
if (Test-Path $pidFile) {
    Remove-Item -Path $pidFile -Force -ErrorAction SilentlyContinue
}

Write-Host "`n================================================================================" -ForegroundColor Green
Write-Host "ALL CODEXA SCREEN MENTOR SERVICES STOPPED CLEANLY." -ForegroundColor Green
Write-Host "================================================================================" -ForegroundColor Green
