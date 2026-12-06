Smart Hospital Patient Record & Analytics v2.0 — Standalone Windows Edition
==========================================================================

Prerequisites:
- Windows 10 / 11 (x64)
- MongoDB running locally on mongodb://127.0.0.1:27017/smart_hospital
  (Or set a custom MONGO_URI inside a .env file in the installation directory)

Quick Start:
1. Run SmartHospital-Setup.exe to install to %LOCALAPPDATA%\SmartHospital and
   create a Desktop shortcut, OR run SmartHospital.exe directly from the
   SmartHospital-Standalone folder.
2. The application starts the Express API + React UI server at:
   http://localhost:5000
   and automatically opens your default web browser.

Default System Credentials (auto-initialized if Users collection is empty):
- Admin:  admin@smarthospital.com / admin123
- Doctor: doctor@smarthospital.com / doctor123
