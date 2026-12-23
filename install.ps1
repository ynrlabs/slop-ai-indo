# Slop AI Indo Remote Installer (Windows PowerShell 5.1+)
# Penggunaan: irm https://raw.githubusercontent.com/ynrlabs/slop-ai-indo/master/install.ps1 | iex

$ErrorActionPreference = "Stop"
$target = (Get-Location).Path
$repoZipUrl = "https://github.com/ynrlabs/slop-ai-indo/archive/refs/heads/master.zip"
$tempZip = Join-Path $env:TEMP "slop-ai-indo-master-$([guid]::NewGuid().ToString().Substring(0,8)).zip"
$tempExtract = Join-Path $env:TEMP "slop-ai-indo-extract-$([guid]::NewGuid().ToString().Substring(0,8))"

Write-Host "`n=== Memasang Paket Lengkap Slop AI Indo (Human-Crafted Standard) ===" -ForegroundColor Cyan
Write-Host "Target folder: $target" -ForegroundColor Gray
Write-Host "Mengunduh dari GitHub (ynrlabs/slop-ai-indo)..." -ForegroundColor Yellow

try {
    # Download zip archive
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $repoZipUrl -OutFile $tempZip -UseBasicParsing

    if (Test-Path $tempExtract) { Remove-Item -Recurse -Force $tempExtract }
    Expand-Archive -Path $tempZip -DestinationPath $tempExtract -Force

    $sourceDir = Join-Path $tempExtract "slop-ai-indo-master"
    if (-not (Test-Path $sourceDir)) {
        $sourceDir = (Get-ChildItem -Path $tempExtract -Directory | Select-Object -First 1).FullName
    }

    # Salin berkas utama (non-destruktif terhadap DESIGN.md dan AGENTS.md existing)
    if (-not (Test-Path (Join-Path $target "DESIGN.md"))) {
        Copy-Item -Force "$sourceDir\DESIGN.md" "$target\"
    } else {
        Write-Host "[SKIP] DESIGN.md sudah ada dan dipertahankan." -ForegroundColor Yellow
    }
    if (-not (Test-Path (Join-Path $target "AGENTS.md"))) {
        Copy-Item -Force "$sourceDir\AGENTS.md" "$target\"
    } else {
        Write-Host "[SKIP] AGENTS.md sudah ada dan dipertahankan (gunakan npx slop-ai-indo untuk merge pointer)." -ForegroundColor Yellow
    }
    Copy-Item -Force "$sourceDir\slop-ai-indo.md" "$target\"

    # Salin folder konfigurasi .agents
    $targetAgents = Join-Path $target ".agents"
    if (-not (Test-Path $targetAgents)) {
        New-Item -ItemType Directory -Path $targetAgents -Force | Out-Null
    }
    Copy-Item -Recurse -Force "$sourceDir\.agents\*" "$targetAgents\"

    # Render PROJECT_MAP.json otomatis di proyek target
    $ignoreFolders = @('node_modules', 'vendor', '.git', '.svn', '.hg', '.next', '.nuxt', 'dist', 'build', 'out', 'coverage', '.turbo', 'venv', '.venv', '__pycache__', 'target', '.cache', 'tmp', 'temp', 'system')
    $scannedFiles = @()
    Get-ChildItem -Path $target -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
        if ($_.Name -ne "PROJECT_MAP.json") {
            $rel = $_.FullName.Substring($target.Length).TrimStart('\', '/') -replace '\\', '/'
            $parts = $rel.Split('/')
            $isIgnored = $false
            if ($parts.Length -gt 1) {
                foreach ($p in $parts[0..($parts.Length - 2)]) {
                    if ($ignoreFolders -contains $p) {
                        $isIgnored = $true
                        break
                    }
                }
            }
            if (-not $isIgnored) {
                $scannedFiles += $rel
            }
        }
    }
    $mapObj = [PSCustomObject]@{
        generated_at = (Get-Date).ToString("o")
        project_name = (Split-Path $target -Leaf)
        stats = [PSCustomObject]@{
            total_files = $scannedFiles.Count
        }
        files = ($scannedFiles | Sort-Object)
    }
    $mapObj | ConvertTo-Json -Depth 5 | Set-Content -Path (Join-Path $target "PROJECT_MAP.json") -Encoding UTF8

    Write-Host "`n[SUKSES] Paket lengkap Slop AI Indo & DESIGN.md berhasil dipasang!" -ForegroundColor Green
    Write-Host "Berkas terpasang:" -ForegroundColor Gray
    Write-Host "  - DESIGN.md (Standar estetika human-crafted)" -ForegroundColor White
    Write-Host "  - AGENTS.md (Inisialisasi aturan otomatis agen)" -ForegroundColor White
    Write-Host "  - slop-ai-indo.md (Filter inti 38 aturan)" -ForegroundColor White
    Write-Host "  - PROJECT_MAP.json (Peta direktori instan, $($scannedFiles.Count) berkas)" -ForegroundColor White
    Write-Host "  - .agents/ (Seluruh skill & rules)" -ForegroundColor White
    Write-Host "`nAI Agent Anda kini otomatis aktif menggunakan standar Human-Crafted!`n" -ForegroundColor Cyan
}
catch {
    Write-Host "`n[ERROR] Gagal memasang Slop AI Indo: $_" -ForegroundColor Red
}
finally {
    # Bersihkan file temporary
    if (Test-Path $tempZip) { Remove-Item -Force $tempZip -ErrorAction SilentlyContinue }
    if (Test-Path $tempExtract) { Remove-Item -Recurse -Force $tempExtract -ErrorAction SilentlyContinue }
}
