@echo off
setlocal enabledelayedexpansion

set "TARGET_DIR=%LOCALAPPDATA%\SmartHospital"
echo ============================================================
echo  Smart Hospital Patient Record ^& Analytics - Installer
echo ============================================================
echo.
echo Installing to: "%TARGET_DIR%"
if not exist "%TARGET_DIR%" mkdir "%TARGET_DIR%"
if not exist "%TARGET_DIR%\public" mkdir "%TARGET_DIR%\public"
if not exist "%TARGET_DIR%\public\assets" mkdir "%TARGET_DIR%\public\assets"

copy /Y "%~dp0SmartHospital.exe" "%TARGET_DIR%\SmartHospital.exe" >nul
copy /Y "%~dp0.env.example" "%TARGET_DIR%\.env.example" >nul
copy /Y "%~dp0README-INSTALL.txt" "%TARGET_DIR%\README-INSTALL.txt" >nul
copy /Y "%~dp0index.html" "%TARGET_DIR%\public\index.html" >nul
for %%F in ("%~dp0*.js" "%~dp0*.css") do (
  if exist "%%F" copy /Y "%%F" "%TARGET_DIR%\public\assets\" >nul
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$WshShell = New-Object -ComObject WScript.Shell; " ^
  "$Desktop = [Environment]::GetFolderPath('Desktop'); " ^
  "$Shortcut = $WshShell.CreateShortcut((Join-Path $Desktop 'Smart Hospital.lnk')); " ^
  "$Shortcut.TargetPath = '%TARGET_DIR%\SmartHospital.exe'; " ^
  "$Shortcut.WorkingDirectory = '%TARGET_DIR%'; " ^
  "$Shortcut.Description = 'Smart Hospital Patient Record & Analytics'; " ^
  "$Shortcut.Save();"

echo.
echo Installation complete!
echo A "Smart Hospital" shortcut has been created on your Desktop.
echo Ensure MongoDB is running locally on 127.0.0.1:27017 (or edit %TARGET_DIR%\.env).
echo.
start "" "%TARGET_DIR%\SmartHospital.exe"
exit /b 0
