$ErrorActionPreference = 'Stop'

New-Item -ItemType Directory -Force -Path 'd:\laragon\www\jspwa\screenshots' | Out-Null

Add-Type -AssemblyName System.Drawing

function New-ScreenshotPng {
  param(
    [int]$width,
    [int]$height,
    [string]$path,
    [string]$title
  )

  $bmp = New-Object System.Drawing.Bitmap $width, $height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

  $bg = [System.Drawing.Color]::FromArgb(11, 16, 32)
  $accent = [System.Drawing.Color]::FromArgb(11, 95, 255)
  $g.Clear($bg)

  $rect1 = New-Object System.Drawing.RectangleF(0, 0, $width, $height)
  $brushAccent = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(70, $accent.R, $accent.G, $accent.B))
  $g.FillEllipse($brushAccent, -([int]($width*0.2)), -([int]($height*0.1)), [int]($width*0.9), [int]($height*0.7))
  $g.FillEllipse($brushAccent, [int]($width*0.5), [int]($height*0.2), [int]($width*0.8), [int]($height*0.7))

  $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $muted = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(200, 255, 255, 255))

  $titleSize = [Math]::Max([int]($height / 14), 28)
  $subSize = [Math]::Max([int]($height / 32), 16)
  $fontTitle = New-Object System.Drawing.Font('Segoe UI', $titleSize, [System.Drawing.FontStyle]::Bold)
  $fontSub = New-Object System.Drawing.Font('Segoe UI', $subSize, [System.Drawing.FontStyle]::Regular)

  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Near
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Near

  $pad = [int]([Math]::Max(32, $width * 0.08))
  $g.DrawString($title, $fontTitle, $white, (New-Object System.Drawing.PointF([single]$pad, [single]$pad)))
  $g.DrawString('Works offline • Fast caching • PWA-ready', $fontSub, $muted, (New-Object System.Drawing.PointF([single]$pad, [single]($pad + $titleSize + 12))))

  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

New-ScreenshotPng -width 540 -height 720 -path 'd:\laragon\www\jspwa\screenshots\screen-1.png' -title 'JSPWA'
New-ScreenshotPng -width 720 -height 540 -path 'd:\laragon\www\jspwa\screenshots\screen-2.png' -title 'JSPWA'

Write-Host 'Screenshots generated.'
