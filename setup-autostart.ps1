# TIMS Auto-Start Setup Script
# Jalankan PowerShell ini sebagai Administrator untuk mendaftarkan startup task

$TaskName = "TIMS AutoStart"
$TaskDescription = "Auto-start TIMS (Tax Invoice Monitoring System) services via PM2"

$BatPath = "C:\project\tims\start-tims.bat"
$Action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c `"$BatPath`""
$Trigger = New-ScheduledTaskTrigger -AtStartup
$Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries
$Principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Description $TaskDescription -Action $Action -Trigger $Trigger -Settings $Settings -Principal $Principal -Force

Write-Host "Task '$TaskName' berhasil didaftarkan!"
Write-Host "Service akan auto-start saat Windows boot."
