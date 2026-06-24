# Run this once as Administrator to register the career-ops scan task.
# Right-click PowerShell → "Run as administrator" → paste or run this file.

$nodePath = "C:\Program Files\nodejs\node.exe"
$workDir  = "C:\Users\niels\Claude_Private\career-ops"
$batFile  = "$workDir\scan-scheduled.bat"

$action   = New-ScheduledTaskAction -Execute $batFile
$trigger  = New-ScheduledTaskTrigger -Daily -At "08:00"
$settings = New-ScheduledTaskSettingsSet `
              -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
              -RunOnlyIfNetworkAvailable `
              -StartWhenAvailable

Register-ScheduledTask `
    -TaskName    "career-ops-scan" `
    -Action      $action `
    -Trigger     $trigger `
    -Settings    $settings `
    -Description "career-ops: scan portals daily at 8am" `
    -Force

Write-Host ""
Write-Host "✅ Scheduled task 'career-ops-scan' created." -ForegroundColor Green
Write-Host "   Runs daily at 08:00, logs to: data\scan-log.txt"
Write-Host ""
Write-Host "To verify: Get-ScheduledTask -TaskName 'career-ops-scan'"
Write-Host "To run now: Start-ScheduledTask -TaskName 'career-ops-scan'"
