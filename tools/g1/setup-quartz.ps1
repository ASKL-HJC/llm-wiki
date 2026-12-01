param(
    [string]$RuntimePath = (Join-Path $PSScriptRoot '../quartz-runtime'),
    [string]$SourceArchive
)

$ErrorActionPreference = 'Stop'
$managed = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../config/quartz-runtime'))
$target = [IO.Path]::GetFullPath($RuntimePath)
$source = Get-Content -LiteralPath (Join-Path $managed 'source.json') -Raw | ConvertFrom-Json

# An existing runtime must be backed up explicitly by the operator first.
if ((Test-Path -LiteralPath $target) -and (Get-ChildItem -LiteralPath $target -Force | Select-Object -First 1)) {
    throw "Runtime directory is not empty: $target"
}
$nodeVersion = & node --version
if ($LASTEXITCODE -or $nodeVersion -notmatch "^v$($source.environment.node_major)\.") {
    throw "Node $($source.environment.node_major) is required."
}
$npmVersion = & npm --version
if ($LASTEXITCODE -or $npmVersion -notmatch "^$($source.environment.npm_major)\.") {
    throw "npm $($source.environment.npm_major) is required."
}

$scratch = Join-Path ([IO.Path]::GetTempPath()) ('quartz-setup-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $scratch | Out-Null
try {
    $archive = Join-Path $scratch 'source.archive'
    if ($SourceArchive) {
        Copy-Item -LiteralPath ([IO.Path]::GetFullPath($SourceArchive)) -Destination $archive
    } else {
        & curl.exe --fail --location --retry 2 --retry-all-errors --retry-delay 1 --output $archive $source.archive_url
        if ($LASTEXITCODE) { throw 'Could not download the pinned Quartz source.' }
    }
    & tar -xf $archive -C $scratch "$($source.archive_root)/$($source.subdirectory)"
    if ($LASTEXITCODE) { throw 'Could not extract the pinned Quartz source.' }
    $extracted = Join-Path $scratch "$($source.archive_root)/$($source.subdirectory)"
    $package = Get-Content -LiteralPath (Join-Path $extracted 'package.json') -Raw | ConvertFrom-Json
    if ($package.version -ne $source.quartz_version) { throw 'Unexpected Quartz source version.' }
    foreach ($patch in $source.patches) {
        $patchPath = Join-Path $managed $patch
        & git -C $extracted apply --check -- $patchPath
        if ($LASTEXITCODE) { throw "Patch check failed: $patch" }
        & git -C $extracted apply -- $patchPath
        if ($LASTEXITCODE) { throw "Patch failed: $patch" }
    }
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    Get-ChildItem -LiteralPath $extracted -Force |
        Where-Object { $_.Name -notin @('content', 'docs') } |
        Copy-Item -Destination $target -Recurse
    Copy-Item -LiteralPath (Join-Path $managed 'package.json'), (Join-Path $managed 'package-lock.json') -Destination $target -Force
    Push-Location -LiteralPath $target
    try {
        & npm ci --ignore-scripts --include=dev --include=optional
        if ($LASTEXITCODE) { throw 'npm ci failed; the incomplete runtime is retained for diagnosis.' }
    } finally { Pop-Location }
    Write-Output "Quartz $($source.quartz_version) installed at $target"
    Write-Output 'Build G1 with tools/g1/prepare.mjs, or build G2 with tools/g2/build.mjs.'
} finally {
    $resolvedScratch = [IO.Path]::GetFullPath($scratch)
    $tempBoundary = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
    if (-not $resolvedScratch.StartsWith($tempBoundary, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to clean a path outside TEMP: $resolvedScratch"
    }
    Remove-Item -LiteralPath $resolvedScratch -Recurse -Force
}
