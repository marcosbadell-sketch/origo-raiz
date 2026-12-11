<#
.SYNOPSIS
  Comprime y normaliza los 15 clips maestros del Piloto Google Flow para ORIGO (RAÍZ) v1.1.
.DESCRIPTION
  Lee los archivos raw `<exercise_id>.mp4` en `docs/google-flow-pilot/raw/` y genera:
  - `origo-app/public/videos/pilot/<exercise_id>.mp4`  (H.264 main, yuv420p, +faststart, sin audio, 16:9)
  - `origo-app/public/videos/pilot/<exercise_id>.webm` (VP9 ligero, sin audio)
  - `origo-app/public/videos/pilot/<exercise_id>.webp` (póster instantáneo t=0.2s, <= 35 KB)
  Verifica además el presupuesto <= 1024 KB por vídeo (<= 15 MB todo el piloto).
#>

param(
  [string]$RawDir = "$PSScriptRoot\raw",
  [string]$OutDir = (Resolve-Path "$PSScriptRoot\..\..\origo-app\public\videos\pilot" -ErrorAction SilentlyContinue),
  [int]$MaxWidth = 960,
  [int]$TargetFps = 24
)

$ErrorActionPreference = 'Stop'

if (-not $OutDir) {
  $OutDir = Join-Path (Resolve-Path "$PSScriptRoot\..\..") "origo-app\public\videos\pilot"
}

$ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
if (-not $ffmpeg) {
  Write-Error "ffmpeg no está instalado o no está en PATH. Instálalo (p. ej. winget install Gyan.FFmpeg) antes de ejecutar este script."
  exit 1
}

New-Item -ItemType Directory -Force -Path $RawDir | Out-Null
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$PilotEntries = @(
  @{ Num = '01'; Id = 'dns-hard-rolling' },
  @{ Num = '02'; Id = 'dns-leopard-crawl' },
  @{ Num = '03'; Id = 'dns-quadruped-rocking' },
  @{ Num = '04'; Id = 'dns-naked-turkish-getup' },
  @{ Num = '05'; Id = 'dns-shin-box-flow' },
  @{ Num = '06'; Id = 'contrology-standing-rolldown' },
  @{ Num = '07'; Id = 'contrology-shoulder-bridge' },
  @{ Num = '08'; Id = 'contrology-swan-dive' },
  @{ Num = '09'; Id = 'primal-predator-uncoil' },
  @{ Num = '10'; Id = 'primal-crab-to-panther' },
  @{ Num = '11'; Id = 'primal-spine-wave' },
  @{ Num = '12'; Id = 'mob-cossack-squat-flow' },
  @{ Num = '13'; Id = 'elastic-adumu-jumps' },
  @{ Num = '14'; Id = 'leon-hindu-pushups' },
  @{ Num = '15'; Id = 'leon-pullups-passive-hang' }
)

$processed = 0
$totalMp4Bytes = 0
$warnings = @()

foreach ($entry in $PilotEntries) {
  $id = $entry.Id
  $folderRaw = Join-Path $PSScriptRoot "exercises\$($entry.Num)-$id\raw\$id.mp4"
  $flatRaw = Join-Path $RawDir "$id.mp4"
  $src = if (Test-Path $folderRaw) { $folderRaw } elseif (Test-Path $flatRaw) { $flatRaw } else { $null }
  if (-not $src) {
    Write-Host "[PENDIENTE] $($entry.Num)-$id -> coloca $id.mp4 en exercises\$($entry.Num)-$id\raw\" -ForegroundColor DarkYellow
    continue
  }

  $mp4Out = Join-Path $OutDir "$id.mp4"
  $webmOut = Join-Path $OutDir "$id.webm"
  $posterOut = Join-Path $OutDir "$id.webp"
  $scaleFilter = "scale='min($MaxWidth,iw)':-2:flags=lanczos,fps=$TargetFps"

  Write-Host "[PROCESANDO] $id ..." -ForegroundColor Cyan

  # 1) MP4 H.264 compatible con iOS Safari + Android (sin audio, faststart)
  & ffmpeg -y -i $src -an -vf $scaleFilter -c:v libx264 -profile:v main -level 3.1 -pix_fmt yuv420p -crf 24 -preset slow -movflags +faststart $mp4Out 2>$null
  if ($LASTEXITCODE -ne 0) { throw "Error codificando MP4 para $id" }

  # 2) WebM VP9 ligero (sin audio)
  & ffmpeg -y -i $src -an -vf $scaleFilter -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 $webmOut 2>$null
  if ($LASTEXITCODE -ne 0) { throw "Error codificando WebM para $id" }

  # 3) Póster WebP en t=0.2s
  & ffmpeg -y -ss 0.2 -i $src -vframes 1 -vf "scale='min($MaxWidth,iw)':-2:flags=lanczos" -c:v libwebp -quality 78 $posterOut 2>$null
  if ($LASTEXITCODE -ne 0) { throw "Error extrayendo póster WebP para $id" }

  $mp4Kb = [math]::Round((Get-Item $mp4Out).Length / 1KB, 1)
  $webmKb = [math]::Round((Get-Item $webmOut).Length / 1KB, 1)
  $posterKb = [math]::Round((Get-Item $posterOut).Length / 1KB, 1)
  $totalMp4Bytes += (Get-Item $mp4Out).Length
  $processed += 1

  Write-Host "  -> OK: MP4=${mp4Kb} KB | WebM=${webmKb} KB | Poster=${posterKb} KB" -ForegroundColor Green
  if ($mp4Kb -gt 1024) {
    $warnings += "$id.mp4 supera 1024 KB ($mp4Kb KB): prueba subir -crf a 26 o bajar MaxWidth a 854."
  }
  if ($posterKb -gt 40) {
    $warnings += "$id.webp supera 40 KB ($posterKb KB)."
  }
}

$totalMb = [math]::Round($totalMp4Bytes / 1MB, 2)
Write-Host ""
Write-Host "Resumen: $processed / $($PilotEntries.Count) clips procesados en $OutDir (Total MP4: $totalMb MB)." -ForegroundColor Cyan

if ($warnings.Count -gt 0) {
  Write-Host "Avisos de presupuesto:" -ForegroundColor Yellow
  foreach ($w in $warnings) { Write-Host "  - $w" -ForegroundColor Yellow }
}
