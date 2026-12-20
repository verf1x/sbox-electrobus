# Install a trusted local copy alongside Publish.csx. Only the main branch of this checkout is eligible.
param([Parameter(Mandatory)][string]$Repo, [switch]$DryRun)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$base=Join-Path $env:LOCALAPPDATA 'ElectrobusRelease'
$project='verf1x/sbox-electrobus'
$cli=Join-Path $env:FACEPUNCH_ENGINE 'bin/managed/sbox-cli.exe'
Set-Location -LiteralPath $Repo
$sha=git rev-parse refs/heads/main
$version=(git show "${sha}:VERSION").Trim()
if ($version -notmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$') { throw 'Invalid VERSION' }
$tag="v$version"
$state="$base/published.txt"
if ((Test-Path $state) -and ([version](Get-Content $state -Raw).Trim() -ge [version]$version)) { return }
if (!(Get-Process steam -ErrorAction SilentlyContinue)) { return }
function Test-ReleaseHead {
    $head=gh api "repos/$project/commits/main" --jq .sha
    if ($sha -ne $head) { return $false }
    $runs=gh api "repos/$project/actions/workflows/release.yml/runs?branch=main&head_sha=$sha&per_page=5" | ConvertFrom-Json
    $run=$runs.workflow_runs | Where-Object { $_.event -in 'push','workflow_dispatch' } | Select-Object -First 1
    if ($run.conclusion -ne 'success' -or $run.head_sha -ne $sha) { return $false }
    $latest=gh api "repos/$project/releases/latest" --jq .tag_name
    if ($latest -ne $tag) { return $false }
    $ref=gh api "repos/$project/commits/$tag" --jq .sha
    return ($ref -eq $sha)
}
if (!(Test-ReleaseHead)) { return }
$dir=Join-Path $base $version
$file=Join-Path $dir 'electrobus.sbproj'
if (!(Test-Path "$dir/commit.txt")) {
    if (Test-Path $dir) { throw 'Unmarked build folder. Check before reusing.' }
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
    git archive -o "$dir/src.tar" $sha Assets electrobus.sbproj Workshop/HD/Cover.jpg Workshop/Description.txt
    tar -xf "$dir/src.tar" -C $dir
    $p=Get-Content $file -Raw | ConvertFrom-Json
    if ($p.Ident -ne 'electrobus' -or $p.Metadata.ParentPackage -ne 'facepunch.sandbox') { throw 'Invalid project' }
    $p.Metadata | Add-Member WorkshopId 3859289942
    $p.Metadata | Add-Member Version $version
    $p | ConvertTo-Json -Depth 10 | Set-Content $file
    Copy-Item "$dir/Workshop/HD/Cover.jpg" $dir
    (Get-Content "$dir/Workshop/Description.txt" -Raw).Replace('{{VERSION}}',$version).Trim() | Set-Content "$dir/description.txt"
    $version | Set-Content "$dir/version.txt"
    $sha | Set-Content "$dir/commit.txt"
}
if ((Get-Content "$dir/commit.txt" -Raw).Trim() -ne $sha) { throw 'Build folder belongs to a different commit' }
Set-Location $dir
function Find-ReleaseEditor {
    (& $cli --list | ConvertFrom-Json) | Where-Object project -eq $file | Select-Object -First 1
}
$editor=Find-ReleaseEditor
if (!$editor) {
    $process=Start-Process "$env:FACEPUNCH_ENGINE/sbox-dev.exe" -WorkingDirectory $env:FACEPUNCH_ENGINE -ArgumentList '-mcp','-project',('"'+$file+'"') -WindowStyle Hidden -PassThru
    for ($i=0; $i -lt 100 -and !$editor; $i++) {
        Start-Sleep 4
        if ($process.HasExited) { throw 'Editor closed during launch' }
        $editor=Find-ReleaseEditor
    }
}
if (!$editor) { throw 'Editor unavailable' }
try {
    $status=& $cli --call editor_status | ConvertFrom-Json
    if ($status.Project -ne 'electrobus' -or $status.IsPlaying -or $status.SceneHasUnsavedChanges -or $status.IsCompiling -or !$status.LastCompileSucceeded) { throw 'Editor not ready' }
    $preview=& $cli --call publishing_preview | ConvertFrom-Json
    if ($preview.Errors.Count -or $preview.WarningCount -or $preview.EstimateIssueCount) { throw 'Publishing preview failed' }
    $flag="$dir/publish.flag"
    if (Test-Path $flag) { Remove-Item -LiteralPath $flag }
    if (!$DryRun) {
        if (!(Test-ReleaseHead)) { throw 'Main moved' }
        $sha | Set-Content $flag
    }
    $result=& $cli --call run_csharp (@{path="$PSScriptRoot/Publish.csx"}|ConvertTo-Json -Compress)
    if ($result -notin 'Already published','Published','Dry run OK') { throw "$result" }
    if (!$DryRun -and $result -in 'Already published','Published') { $version | Set-Content $state }
    Write-Output "$tag $result"
} finally {
    if (Test-Path "$dir/publish.flag") { Remove-Item -LiteralPath "$dir/publish.flag" }
    if ($process -and !$process.HasExited) { $null=$process.CloseMainWindow() }
}
