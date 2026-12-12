param([string]$Out = "$PSScriptRoot\shot.png")

# Capture the ETD window directly via PrintWindow instead of screen-grabbing.
#
# Two screen-grab pitfalls this avoids, both of which produced wrong pictures:
#  * DPI: a DPI-*unaware* caller gets virtualised coordinates, so Screen.Bounds and
#    CopyFromScreen cover only the top-left of a scaled display (on 2560x1600 @150%
#    they capture 1707x1067 - which looked exactly like the app's right side missing).
#  * Z-order: SetForegroundWindow is refused for a background process, so a screen grab
#    can land on an unrelated window entirely.
# PW_RENDERFULLCONTENT (2) makes the compositor redraw the window's contents, which
# works even when it is not the topmost window.
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class Cap {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
}
"@
[void][Cap]::SetProcessDpiAwarenessContext([IntPtr](-4))

$p = Get-Process easy-to-design -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $p -or $p.MainWindowHandle -eq 0) {
  Write-Output "ERROR: easy-to-design window not found"
  exit 1
}
$h = $p.MainWindowHandle
$r = New-Object Cap+RECT
[void][Cap]::GetWindowRect($h, [ref]$r)
$w = $r.R - $r.L
$hgt = $r.B - $r.T
if ($w -le 0 -or $hgt -le 0) { Write-Output "ERROR: bad window rect ${w}x${hgt}"; exit 1 }

Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap($w, $hgt)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$hdc = $g.GetHdc()
$ok = [Cap]::PrintWindow($h, $hdc, 2)
$g.ReleaseHdc($hdc)
$g.Dispose()
$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
if (-not $ok) { Write-Output "WARNING: PrintWindow returned false" }
Write-Output "wrote $Out (${w}x${hgt})"