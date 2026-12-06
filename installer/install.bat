@echo off
setlocal enabledelayedexpansion

set "TARGET_DIR=%LOCALAPPDATA%\SmartHospital"
echo ============================================================
echo  Smart Hospital HIMS v3.0.0 - Enterprise Windows Installer
echo ============================================================
echo.
echo Installing to: "%TARGET_DIR%"
if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"
if not exist "%TARGET_DIR%\backups" mkdir "%TARGET_DIR%\backups"
if not exist "%TARGET_DIR%\public" mkdir "%TARGET_DIR%\public"
if not exist "%TARGET_DIR%\public\assets" mkdir "%TARGET_DIR%\public\assets"

copy /Y "%~dp0SmartHospital.exe" "%TARGET_DIR%\SmartHospital.exe" >nul
copy /Y "%~dp0tray.ps1" "%TARGET_DIR%\tray.ps1" >nul
copy /Y "%~dp0.env.example" "%TARGET_DIR%\.env.example" >nul
copy /Y "%~dp0README-INSTALL.txt" "%TARGET_DIR%\README-INSTALL.txt" >nul
copy /Y "%~dp0index.html" "%TARGET_DIR%\public\index.html" >nul
for %%F in ("%~dp0*.js" "%~dp0*.css") do (
  if exist "%%F" copy /Y "%%F" "%TARGET_DIR%\public\assets\" >nul
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$WshShell = New-Object -ComObject WScript.Shell; " ^
  "$Desktop = [Environment]::GetFolderPath('Desktop'); " ^
  "$Shortcut = $WshShell.CreateShortcut((Join-Path $Desktop 'Smart Hospital HIMS.lnk')); " ^
  "$Shortcut.TargetPath = '%TARGET_DIR%\SmartHospital.exe'; " ^
  "$Shortcut.Arguments = '--tray'; " ^
  "$Shortcut.WorkingDirectory = '%TARGET_DIR%'; " ^
  "$Shortcut.Description = 'Smart Hospital HIMS v3.0 (with System Tray)'; " ^
  "$Shortcut.Save(); " ^
  "$Wizard = $WshShell.CreateShortcut((Join-Path $Desktop 'Smart Hospital Setup Wizard.lnk')); " ^
  "$Wizard.TargetPath = '%TARGET_DIR%\SmartHospital.exe'; " ^
  "$Wizard.Arguments = '--setup'; " ^
  "$Wizard.WorkingDirectory = '%TARGET_DIR%'; " ^
  "$Wizard.Save(); " ^
  "$Diag = $WshShell.CreateShortcut((Join-Path $Desktop 'Smart Hospital DB Diagnostics.lnk')); " ^
  "$Diag.TargetPath = 'cmd.exe'; " ^
  "$Diag.Arguments = '/k \"' + '%TARGET_DIR%\SmartHospital.exe' + '\" --diagnose'; " ^
  "$Diag.WorkingDirectory = '%TARGET_DIR%'; " ^
  "$Diag.Save();"

echo.
echo Installation complete!
echo Desktop shortcuts created:
echo  - Smart Hospital HIMS.lnk (launches server + System Tray)
echo  - Smart Hospital Setup Wizard.lnk (configure Port, MongoDB URI, Backup Folder)
echo  - Smart Hospital DB Diagnostics.lnk (verify MongoDB & Redis status)
echo.
start "" "%TARGET_DIR%\SmartHospital.exe" --tray
exit /b 0
