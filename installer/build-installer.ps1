$ErrorActionPreference = 'Stop'

$RootDir = Resolve-Path (Join-Path $PSScriptRoot '..')
$FrontendDir = Join-Path $RootDir 'frontend'
$BackendLauncher = Join-Path $RootDir 'backend\standalone\launcher.js'
$OutputDir = Join-Path $PSScriptRoot 'output'
$StagingDir = Join-Path $OutputDir 'staging'
$StandaloneDir = Join-Path $OutputDir 'SmartHospital-Standalone'

Write-Host '=== 1. Building Frontend Production Bundle ===' -ForegroundColor Cyan
Push-Location $FrontendDir
node ./node_modules/vite/bin/vite.js build
if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
Pop-Location

Write-Host '=== 2. Preparing Output Directories ===' -ForegroundColor Cyan
if (Test-Path $OutputDir) {
  Remove-Item -Recurse -Force $OutputDir
}
New-Item -ItemType Directory -Path $StagingDir | Out-Null
New-Item -ItemType Directory -Path $StandaloneDir | Out-Null
New-Item -ItemType Directory -Path (Join-Path $StandaloneDir 'public') | Out-Null

Write-Host '=== 3. Bundling Backend Standalone Server with esbuild ===' -ForegroundColor Cyan
$EsbuildJs = Join-Path $RootDir 'node_modules\esbuild\bin\esbuild'
$BundlePath = Join-Path $StagingDir 'app.cjs'

node $EsbuildJs $BackendLauncher `
  --bundle `
  --platform=node `
  --target=node22 `
  --format=cjs `
  --outfile="$BundlePath" `
  --external:kerberos `
  --external:@mongodb-js/zstd `
  --external:@aws-sdk/credential-providers `
  --external:gcp-metadata `
  --external:snappy `
  --external:socks `
  --external:mongodb-client-encryption `
  --external:aws4

if ($LASTEXITCODE -ne 0) { throw 'esbuild bundling failed' }

Write-Host '=== 4. Building Node.js Single Executable Application (SmartHospital.exe) ===' -ForegroundColor Cyan
$SeaConfig = @{
  main = $BundlePath
  output = (Join-Path $StagingDir 'sea-prep.blob')
  disableExperimentalSEAWarning = $true
} | ConvertTo-Json

$SeaConfigPath = Join-Path $StagingDir 'sea-config.json'
[System.IO.File]::WriteAllText($SeaConfigPath, $SeaConfig, [System.Text.UTF8Encoding]::new($false))

node --experimental-sea-config "$SeaConfigPath"
if ($LASTEXITCODE -ne 0) { throw 'SEA blob generation failed' }

$NodeExe = (Get-Command node).Source
$TargetExe = Join-Path $StandaloneDir 'SmartHospital.exe'
Copy-Item $NodeExe $TargetExe -Force

$PostjectJs = Join-Path $RootDir 'node_modules\postject\dist\cli.js'
node $PostjectJs $TargetExe NODE_SEA_BLOB (Join-Path $StagingDir 'sea-prep.blob') `
  --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2
if ($LASTEXITCODE -ne 0) { throw 'postject injection failed' }

Write-Host '=== 5. Populating Standalone Folder ===' -ForegroundColor Cyan
Copy-Item -Recurse -Force (Join-Path $FrontendDir 'dist\*') (Join-Path $StandaloneDir 'public')
Copy-Item (Join-Path $RootDir 'backend\.env.example') (Join-Path $StandaloneDir '.env.example')
Copy-Item (Join-Path $PSScriptRoot 'tray.ps1') (Join-Path $StandaloneDir 'tray.ps1')
Copy-Item (Join-Path $PSScriptRoot 'README-INSTALL.txt') (Join-Path $StandaloneDir 'README-INSTALL.txt')

Write-Host '=== 6. Packaging Windows Installer (SmartHospital-Setup.exe) ===' -ForegroundColor Cyan
$IExpressTemp = Join-Path $env:TEMP 'sh_iexpress_build'
if (Test-Path $IExpressTemp) { Remove-Item -Recurse -Force $IExpressTemp }
New-Item -ItemType Directory -Path $IExpressTemp | Out-Null

Copy-Item $TargetExe $IExpressTemp -Force
Copy-Item (Join-Path $PSScriptRoot 'install.bat') $IExpressTemp -Force
Copy-Item (Join-Path $PSScriptRoot 'tray.ps1') $IExpressTemp -Force
Copy-Item (Join-Path $RootDir 'backend\.env.example') $IExpressTemp -Force
Copy-Item (Join-Path $PSScriptRoot 'README-INSTALL.txt') $IExpressTemp -Force
Copy-Item (Join-Path $FrontendDir 'dist\index.html') $IExpressTemp -Force

$AssetFiles = Get-ChildItem (Join-Path $FrontendDir 'dist\assets') -File
foreach ($af in $AssetFiles) {
  Copy-Item $af.FullName $IExpressTemp -Force
}

$SetupExeTemp = Join-Path $IExpressTemp 'SmartHospital-Setup.exe'
$SetupExe = Join-Path $OutputDir 'SmartHospital-Setup.exe'
$SedPath = Join-Path $IExpressTemp 'setup.sed'

$FileEntries = @(
  'SmartHospital.exe',
  'install.bat',
  'tray.ps1',
  '.env.example',
  'README-INSTALL.txt',
  'index.html'
) + ($AssetFiles | ForEach-Object { $_.Name })

$SourceFilesSection = @()
$StringsSection = @()
for ($i = 0; $i -lt $FileEntries.Count; $i++) {
  $SourceFilesSection += "%FILE$i%="
  $StringsSection += "FILE$i=""$($FileEntries[$i])"""
}

$SedContent = @"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=0
HideExtractAnimation=0
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=
DisplayLicense=
FinishMessage=
TargetName=$SetupExeTemp
FriendlyName=Smart Hospital Setup
AppLaunched=cmd.exe /c install.bat
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
SourceFiles=SourceFiles
[Strings]
$($StringsSection -join "`r`n")
[SourceFiles]
SourceFiles0=$IExpressTemp
[SourceFiles0]
$($SourceFilesSection -join "`r`n")
"@

Set-Content -Path $SedPath -Value $SedContent -Encoding ASCII

$IExpress = Get-Command iexpress.exe -ErrorAction SilentlyContinue
if ($IExpress) {
  $ip = Start-Process $IExpress.Source -ArgumentList '/N', '/Q', $SedPath -Wait -PassThru
  if ($ip.ExitCode -eq 0 -and (Test-Path $SetupExeTemp)) {
    Copy-Item $SetupExeTemp $SetupExe -Force
  }
}

Remove-Item -Recurse -Force $IExpressTemp -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $StagingDir -ErrorAction SilentlyContinue

Write-Host ''
Write-Host '=== Build Complete ===' -ForegroundColor Green
Write-Host "Standalone Folder: $StandaloneDir"
if (Test-Path $SetupExe) {
  Write-Host "Windows Installer: $SetupExe"
}
