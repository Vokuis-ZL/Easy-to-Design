param(
  [Parameter(Mandatory=$true)][int]$X,
  [Parameter(Mandatory=$true)][int]$Y,
  [string]$Out = "",
  [int]$SettleMs = 1600
)

# Real cursor click into Easy to Design.
#
# -X/-Y are **window-relative physical pixels** — exactly the coordinates readable on
# `shot.ps1` output (PrintWindow captures the window 1:1). Taking screen coordinates
# meant recomputing the window origin each time, and it moves: a maximised window starts
# at (-11,-11) because of the invisible resize border.
#
# Two obstacles this works around, both of which silently produce "the button is dead":
#
# 1. **Z-order.** DaVinci Resolve is maximised on the same rectangle and sits above ETD,
#    so a click at the cursor goes to Resolve. `PostMessage` is not an alternative —
#    WebView2 feeds input from the raw-input path and ignores synthesised window messages.
#    So the other app has to get out of the way. We minimise it for the duration and
#    restore it immediately afterwards; nothing about it is changed permanently.
# 2. **Foreground.** `SetForegroundWindow` is refused for a background process. The
#    `AttachThreadInput` handshake lends the foreground thread's input queue to ours,
#    which makes the request succeed.
#
# DPI-aware throughout: an unaware caller gets virtualised coordinates and lands ~1.5x off
# on this 150% display.
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class Clicker {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, IntPtr pid);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int dx, int dy, uint d, IntPtr e);
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool attach);
  public static bool AttachThreadInputCompat(uint a, uint b) {
    AttachThreadInput(a, b, true);
    AttachThreadInput(a, b, false);
    return true;
  }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
}
"@
[void][Clicker]::SetProcessDpiAwarenessContext([IntPtr](-4))

$p = Get-Process easy-to-design -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $p -or $p.MainWindowHandle -eq 0) { Write-Output "ERROR: app window not found"; exit 1 }
$h = [IntPtr]$p.MainWindowHandle

$rect = New-Object Clicker+RECT
[void][Clicker]::GetWindowRect($h, [ref]$rect)

# ── move the pointer aside first so it does not "land" on the other app ──
[void][Clicker]::SetCursorPos(5, 5)
Start-Sleep -Milliseconds 150

# ── 1. get other maximised apps out of the way ──
$hidden = @()
foreach ($q in Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.ProcessName -ne "easy-to-design" }) {
  $qh = [IntPtr]$q.MainWindowHandle
  $qr = New-Object Clicker+RECT
  [void][Clicker]::GetWindowRect($qh, [ref]$qr)
  # Only touch windows that actually cover the point we need to click.
  $covers = ($qr.L -le $rect.L) -and ($qr.T -le $rect.T) -and ($qr.R -ge $rect.R) -and ($qr.B -ge $rect.B)
  if ($covers -and -not [Clicker]::IsIconic($qh)) {
    [void][Clicker]::ShowWindow($qh, 6)   # SW_MINIMIZE
    $hidden += $q.ProcessName
  }
}
if ($hidden.Count) { Write-Output ("temporarily minimised: " + ($hidden -join ", ")); Start-Sleep -Milliseconds 700 }

try {
  # ── 2. take the foreground ──
  $fg = [Clicker]::GetForegroundWindow()
  $fgThread = [Clicker]::GetWindowThreadProcessId($fg, [IntPtr]::Zero)
  $me = [Clicker]::GetCurrentThreadId()
  [void][Clicker]::AttachThreadInputCompat($me, $fgThread)
  if ([Clicker]::IsIconic($h)) { [void][Clicker]::ShowWindow($h, 9) }
  [void][Clicker]::BringWindowToTop($h)
  [void][Clicker]::SetForegroundWindow($h)
  [void][Clicker]::AttachThreadInputCompat($me, $fgThread)
  Start-Sleep -Milliseconds 400

  # ── 3. click ──
  $screen = New-Object Clicker+POINT
  $screen.X = $rect.L + $X
  $screen.Y = $rect.T + $Y
  [void][Clicker]::ClientToScreen($h, [ref]$screen)
  [void][Clicker]::SetCursorPos($screen.X, $screen.Y)
  Start-Sleep -Milliseconds 180
  [Clicker]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds 80
  [Clicker]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)
  Start-Sleep -Milliseconds $SettleMs
  Write-Output ("clicked window({0},{1}) -> screen({2},{3})" -f $X, $Y, $screen.X, $screen.Y)
}
finally {
  foreach ($name in $hidden) {
    $q = Get-Process -Name $name -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
    if ($q) { [void][Clicker]::ShowWindow([IntPtr]$q.MainWindowHandle, 4) }  # SW_RESTORE
  }
  if ($hidden.Count) { Start-Sleep -Milliseconds 500; Write-Output "restored the other app(s)" }
}

if ($Out) { & "$PSScriptRoot\shot.ps1" -Out $Out }