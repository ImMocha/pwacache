$ErrorActionPreference = 'Stop'

New-Item -ItemType Directory -Force -Path 'd:\laragon\www\jspwa\icons' | Out-Null

Add-Type -AssemblyName System.Drawing

foreach ($size in 192, 512) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(11, 95, 255))

  $brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $fontSize = [Math]::Max([int]($size / 5), 24)
  $font = New-Object System.Drawing.Font('Segoe UI', $fontSize, [System.Drawing.FontStyle]::Bold)

  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

  $rect = New-Object System.Drawing.RectangleF(0, 0, $size, $size)
  $g.DrawString('PWA', $font, $brush, $rect, $sf)

  $out = "d:\laragon\www\jspwa\icons\icon-${size}x${size}.png"
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)

  $g.Dispose()
  $bmp.Dispose()
}

Write-Host 'Icons generated.'
