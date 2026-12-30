# Saves your Groq key in mimora-backend\.env on this computer. It is hidden while you paste it.
$secure = Read-Host "Paste your Groq key, then press Enter" -AsSecureString
$key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)).Trim()
if ($key -notmatch '^gsk_[A-Za-z0-9_-]{20,}$') {
  Write-Host "That does not look like a Groq key (they start with gsk_). Nothing was saved." -ForegroundColor Yellow
  exit 1
}
$file = Join-Path (Split-Path $PSScriptRoot -Parent) ".env"
$rest = @()
if (Test-Path $file) { $rest = @(Get-Content $file | Where-Object { $_ -notmatch '^GROQ_API_KEY=' }) }
[IO.File]::WriteAllText($file, ((@($rest) + "GROQ_API_KEY=$key") -join "`n") + "`n")
Write-Host "Saved. Now run: npm --prefix C:\pgi\mimora-backend run ai" -ForegroundColor Green
