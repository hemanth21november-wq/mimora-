# Makes Mimora's own signing key. The password is asked for here and is never shown.
param(
  [string]$Folder = "$env:USERPROFILE\mimora-keys",
  [string]$Properties = "$env:USERPROFILE\.gradle\gradle.properties",
  [securestring]$Password
)
$ErrorActionPreference = 'Stop'
$key = Join-Path $Folder 'mimora.jks'
if (Test-Path $key) { Write-Host "A key already exists at $key. Nothing was changed."; exit 1 }
if ((Test-Path $Properties) -and (Select-String -Path $Properties -Pattern '^MIMORA_' -Quiet)) { Write-Host "Key settings already exist in $Properties. Nothing was changed."; exit 1 }

function ConvertTo-Text($secure) { (New-Object System.Net.NetworkCredential('', $secure)).Password }
if (-not $Password) {
  Write-Host 'Choose a password for the Mimora signing key: at least 12 letters, numbers or simple symbols.'
  Write-Host 'Nothing appears while you type. Save it in a password manager.'
  $Password = Read-Host 'Password' -AsSecureString
  $again = Read-Host 'Same password again' -AsSecureString
  if ((ConvertTo-Text $Password) -cne (ConvertTo-Text $again)) { Write-Host 'The two passwords are different. Nothing was made; please run this again.'; exit 1 }
}
$text = ConvertTo-Text $Password
if ($text -notmatch '^[\x21-\x7E]{12,}$') { Write-Host 'Please use at least 12 characters: English letters, numbers and symbols, without spaces. Nothing was made.'; exit 1 }

New-Item -ItemType Directory -Force $Folder | Out-Null
New-Item -ItemType Directory -Force (Split-Path $Properties) | Out-Null
$env:MIMORA_KEY_PASS = $text
try {
  $ErrorActionPreference = 'Continue' # keytool writes ordinary messages as errors.
  & keytool -genkeypair -storetype PKCS12 -keystore $key -alias mimora -keyalg RSA -keysize 4096 -validity 10950 -dname 'CN=Mimora' -storepass:env MIMORA_KEY_PASS 2>$null
  if (-not (Test-Path $key)) { Write-Host 'The key could not be made. Nothing was changed.'; exit 1 }
  $lines = "`nMIMORA_STORE_FILE=$($key.Replace('\', '/'))`nMIMORA_STORE_PASSWORD=$($text.Replace('\', '\\'))`n"
  [System.IO.File]::AppendAllText($Properties, $lines, (New-Object System.Text.UTF8Encoding $false))
  Write-Host "`nDone. Your key: $key"
  Write-Host 'Back up that file and its password somewhere safe. Neither can be replaced.'
  Write-Host "`nFingerprints for Firebase (safe to share):"
  & keytool -list -v -keystore $key -alias mimora -storepass:env MIMORA_KEY_PASS 2>$null | Select-String 'SHA1:|SHA256:' | ForEach-Object { $_.Line.Trim() }
} finally {
  Remove-Item Env:\MIMORA_KEY_PASS
}
