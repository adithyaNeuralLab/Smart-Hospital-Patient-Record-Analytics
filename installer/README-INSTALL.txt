SMART HOSPITAL HIMS v3.0.0 — WINDOWS STANDALONE & INSTALLER GUIDE
====================================================================

Quick Start:
1. Ensure MongoDB Community Server is running on localhost (127.0.0.1:27017),
   or configure a custom MongoDB URI using the Setup Wizard.
2. Double-click "SmartHospital.exe" (or run "SmartHospital-Setup.exe" to install
   into %LOCALAPPDATA%\SmartHospital with Desktop & System Tray shortcuts).
3. Your browser opens automatically at http://localhost:5000 (Swagger API Docs: /api/docs).

CLI Utilities & Flags:
- SmartHospital.exe --setup          : Interactive Setup Wizard (Port, MongoDB URI, Backup dir, Redis)
- SmartHospital.exe --diagnose       : Database & Cache Connection Diagnostic Utility
- SmartHospital.exe --tray           : Launch alongside Windows System Tray companion (tray.ps1)
- SmartHospital.exe --check-updates  : Check GitHub Releases for newer HIMS versions
- SmartHospital.exe --no-open        : Start server headless without opening a browser tab

Default Accounts (seeded on initial setup):
- Super Admin : superadmin@smarthospital.com / superadmin123
- Admin       : admin@smarthospital.com      / admin123
- Doctor      : doctor@smarthospital.com     / doctor123
- Patient     : patient@smarthospital.com    / patient123
