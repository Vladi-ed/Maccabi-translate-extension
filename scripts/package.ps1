<#
.SYNOPSIS
  Builds clean production ZIP packages for Chromium (Chrome/Edge/Opera) and Firefox (AMO).

.DESCRIPTION
  - Copies only runtime files needed by the extension (manifest.json, icons/, popup/, src/, LICENSE).
  - Excludes dev-only files (.agents/, *.md, scripts/, dist/, store-assets/, src/background.js).
  - Removes dev-only "background" and "permissions" (storage) from production manifests so store
    builds require ZERO API permissions (only the 6 Maccabi host_permissions).
  - Strips "browser_specific_settings" from the Chromium manifest to avoid Chrome/Edge warnings.
  - Preserves "browser_specific_settings.gecko" in the Firefox manifest.
  - Always writes POSIX forward-slash (/) entry paths inside ZIPs for cross-platform store compatibility.
#>

[CmdletBinding()]
param(
  [string]$OutDir = "dist"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$manifestPath = Join-Path $repoRoot "manifest.json"
$manifestRaw = Get-Content -Path $manifestPath -Raw -Encoding UTF8
$manifestObj = $manifestRaw | ConvertFrom-Json
$version = $manifestObj.version

if (-not $version) {
  throw "Could not read 'version' from manifest.json"
}

$outputPath = if ([System.IO.Path]::IsPathRooted($OutDir)) {
  $OutDir
} else {
  Join-Path $repoRoot $OutDir
}
New-Item -ItemType Directory -Path $outputPath -Force | Out-Null

# Runtime files relative to repo root (dev-only src/background.js is intentionally omitted)
$runtimeFiles = @(
  "LICENSE",
  "_locales/ru/messages.json",
  "icons/icon16.png",
  "icons/icon32.png",
  "icons/icon48.png",
  "icons/icon128.png",
  "popup/popup.html",
  "popup/popup.css",
  "popup/popup.js",
  "src/styles.css",
  "src/shared/constants.js",
  "src/shared/browser-api.js",
  "src/data/ui-phrases.js",
  "src/data/doctor-names.js",
  "src/data/specialties.js",
  "src/core/normalize.js",
  "src/core/transliterate.js",
  "src/core/resolver.js",
  "src/content/notranslate.js",
  "src/content/dom-translator.js",
  "src/content/serguide-search.js",
  "src/content/nav-search.js",
  "src/content/index.js"
)

# Optional 64x64 icon (used by Opera/Firefox once added in Phase 4)
if (Test-Path (Join-Path $repoRoot "icons/icon64.png")) {
  $runtimeFiles += "icons/icon64.png"
}

foreach ($rel in $runtimeFiles) {
  $full = Join-Path $repoRoot $rel
  if (-not (Test-Path $full)) {
    throw "Required runtime file missing: $rel"
  }
}

function New-ProductionManifestJson {
  param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("chromium", "firefox")]
    [string]$Target
  )

  # Deep-clone via JSON round-trip
  $clone = ($manifestRaw | ConvertFrom-Json)

  # Remove dev-only background worker & storage permission from production store builds
  if ($clone.PSObject.Properties["background"]) {
    $clone.PSObject.Properties.Remove("background")
  }
  if ($clone.PSObject.Properties["permissions"]) {
    $clone.PSObject.Properties.Remove("permissions")
  }

  if ($Target -eq "chromium") {
    if ($clone.PSObject.Properties["browser_specific_settings"]) {
      $clone.PSObject.Properties.Remove("browser_specific_settings")
    }
  }

  return ($clone | ConvertTo-Json -Depth 16) + "`n"
}

function Write-StoreZip {
  param(
    [Parameter(Mandatory = $true)]
    [string]$ZipPath,
    [Parameter(Mandatory = $true)]
    [string]$ManifestJson
  )

  if (Test-Path $ZipPath) {
    Remove-Item -Path $ZipPath -Force
  }

  $zip = [System.IO.Compression.ZipFile]::Open($ZipPath, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    # Write manifest.json as UTF-8 without BOM
    $manifestEntry = $zip.CreateEntry("manifest.json", [System.IO.Compression.CompressionLevel]::Optimal)
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    $writer = New-Object System.IO.StreamWriter($manifestEntry.Open(), $utf8NoBom)
    try {
      $writer.Write($ManifestJson)
    } finally {
      $writer.Dispose()
    }

    foreach ($rel in $runtimeFiles) {
      $full = Join-Path $repoRoot $rel
      $entryName = $rel -replace "\\", "/"
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $zip,
        $full,
        $entryName,
        [System.IO.Compression.CompressionLevel]::Optimal
      ) | Out-Null
    }
  } finally {
    $zip.Dispose()
  }
}

$chromiumZip = Join-Path $outputPath "maccabi-ru-chromium-v$version.zip"
$firefoxZip  = Join-Path $outputPath "maccabi-ru-firefox-v$version.zip"

Write-StoreZip -ZipPath $chromiumZip -ManifestJson (New-ProductionManifestJson -Target "chromium")
Write-StoreZip -ZipPath $firefoxZip  -ManifestJson (New-ProductionManifestJson -Target "firefox")

$cSize = [math]::Round((Get-Item $chromiumZip).Length / 1KB, 1)
$fSize = [math]::Round((Get-Item $firefoxZip).Length / 1KB, 1)

Write-Host "Built Chromium package: $chromiumZip ($cSize KB)"
Write-Host "Built Firefox  package: $firefoxZip ($fSize KB)"
