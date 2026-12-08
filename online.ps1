# Menjalankan Bloom Bouquet Studio secara online lewat Cloudflare Quick Tunnel.
# Jalankan dari folder ini:
#   powershell -ExecutionPolicy Bypass -File .\online.ps1
# Tekan Ctrl+C untuk menghentikan server dan tunnel.

param([int]$Port = 8123)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) {
  throw 'Python tidak ditemukan. Install Python dari https://python.org lalu coba lagi.'
}

$exe = Join-Path $env:TEMP 'cloudflared.exe'
if (-not (Test-Path $exe)) {
  Write-Host 'Mengunduh cloudflared...'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile $exe
}

$server = Start-Process -FilePath $python.Source -ArgumentList @('-m', 'http.server', "$Port", '--bind', '127.0.0.1') -WorkingDirectory $root -PassThru
Write-Host "Server lokal aktif di http://127.0.0.1:$Port"
Write-Host 'Membuat tautan publik...'

try {
  & $exe tunnel --url "http://127.0.0.1:$Port" --no-autoupdate
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
}
