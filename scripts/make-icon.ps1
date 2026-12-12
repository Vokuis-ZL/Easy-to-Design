Add-Type -AssemblyName System.Drawing

# ETD is a layout tool: the mark is a window frame with a toolbar strip and a
# left dock. Drawn at 1024 so `tauri icon` can downscale cleanly.
$S = 1024
$bmp = New-Object System.Drawing.Bitmap($S, $S)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::FromArgb(18, 18, 20))

function New-RoundRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $p.AddArc($x, $y, $d, $d, 180, 90)
    $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
}

$ink = [System.Drawing.Color]::FromArgb(244, 244, 246)
$dim = [System.Drawing.Color]::FromArgb(120, 120, 130)

# frame
$frame = New-RoundRectPath 232 232 560 560 52
$pen = New-Object System.Drawing.Pen($ink, 44)
$pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$g.DrawPath($pen, $frame)

# toolbar strip
$g.FillPath((New-Object System.Drawing.SolidBrush($ink)), (New-RoundRectPath 300 300 424 62 24))

# left dock
$g.FillPath((New-Object System.Drawing.SolidBrush($dim)), (New-RoundRectPath 300 412 130 300 24))

# canvas well
$g.FillPath((New-Object System.Drawing.SolidBrush($dim)), (New-RoundRectPath 476 412 248 130 24))
$g.FillPath((New-Object System.Drawing.SolidBrush($ink)), (New-RoundRectPath 476 590 248 122 24))

$out = Join-Path $PSScriptRoot 'app-icon.png'
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
Write-Output "wrote $out"