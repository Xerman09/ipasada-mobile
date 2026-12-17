<#
Phase 40.5: measures an installed iPasada app on a phone plugged in over USB (USB debugging on).
  Start time: the app is closed and opened 5 times; the middle value is reported.
  Memory: what the app holds (PSS) after it has been open for 20 seconds.
  Battery: resets Android's battery stats, so the next run reports only your test drive.

  powershell -ExecutionPolicy Bypass -File scripts/phone-speed.ps1 -App rider
  powershell -ExecutionPolicy Bypass -File scripts/phone-speed.ps1 -App rider -Battery   (after a test drive)
Needs adb (Android platform-tools) on PATH. See docs/PHONE_CHECKS.md, section 5.
#>
param(
  [ValidateSet('rider', 'customer')][string]$App = 'rider',
  [string]$Package = '',
  [switch]$Battery
)

if (-not $Package) { $Package = if ($App -eq 'rider') { 'ph.itrike.rider' } else { 'ph.itrike.customer' } }
if (-not (Get-Command adb -ErrorAction SilentlyContinue)) { Write-Error 'adb was not found. Install Android platform-tools and add it to PATH.'; exit 1 }

$model = (adb shell getprop ro.product.model).Trim()
$android = (adb shell getprop ro.build.version.release).Trim()
$abi = (adb shell getprop ro.product.cpu.abilist).Trim()
$ramKb = [int](((adb shell cat /proc/meminfo) | Select-String 'MemTotal').ToString() -replace '\D', '')
Write-Output ("Phone: {0}, Android {1}, {2:N1} GB RAM, ABIs {3}" -f $model, $android, ($ramKb / 1MB), $abi)
if ($abi -notmatch 'arm64') { Write-Output 'This phone runs 32-bit apps only: the APK must include armeabi-v7a.' }

if ($Battery) {
  $stats = adb shell dumpsys batterystats $Package
  Write-Output ''
  Write-Output 'Battery use since the reset (look for the app''s uid line):'
  $stats | Select-String -Pattern 'Estimated power use', 'Uid u0a', 'Computed drain', 'Wake lock', 'Foreground service' | Select-Object -First 25 | ForEach-Object { $_.Line.Trim() }
  exit 0
}

$times = @()
for ($i = 1; $i -le 5; $i++) {
  $out = adb shell am start -W -S -n "$Package/.MainActivity"
  $line = $out | Select-String 'TotalTime'
  if ($line) { $times += [int]($line.ToString() -replace '\D', '') }
  Start-Sleep -Seconds 3
}
if ($times.Count -eq 0) { Write-Error "Could not open $Package. Is it installed?"; exit 1 }
$sorted = $times | Sort-Object
Write-Output ("Cold start: {0} ms (middle of {1}; all: {2})" -f $sorted[[math]::Floor($sorted.Count / 2)], $sorted.Count, ($times -join ', '))

Start-Sleep -Seconds 20
$mem = adb shell dumpsys meminfo $Package
$total = $mem | Select-String 'TOTAL PSS:|TOTAL:' | Select-Object -First 1
if ($total) { Write-Output ("Memory after 20 s: {0} MB" -f [math]::Round(([int](($total.ToString().Trim() -split '\s+')[2] -replace '\D', '')) / 1024)) }

adb shell dumpsys batterystats --reset | Out-Null
Write-Output ''
Write-Output 'Battery stats were reset. Unplug the phone, do the test drive, plug it in again and run this with -Battery.'
