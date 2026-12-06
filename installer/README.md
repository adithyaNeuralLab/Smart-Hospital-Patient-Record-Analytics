# Standalone Windows `.exe` Installer

This folder builds a self-contained Windows executable (`SmartHospital.exe`) using **Node.js Single Executable Applications (SEA)** + **esbuild**, and packages it into a Windows self-extracting installer (`SmartHospital-Setup.exe`) using Windows `iexpress.exe`.

## How to Build the `.exe` & Installer

From the repository root:

```powershell
npm run build:installer
```

This generates two outputs inside `installer/output/`:
1. `installer/output/SmartHospital-Standalone/` — Portable folder containing `SmartHospital.exe`, `public/` (built React UI), `.env.example`, and `README-INSTALL.txt`.
2. `installer/output/SmartHospital-Setup.exe` — Single-file Windows installer that installs to `%LOCALAPPDATA%\SmartHospital`, creates a **Smart Hospital** Desktop shortcut, and launches the app.

> **Note:** Pre-built `.exe` binaries are excluded from Git commits via `.gitignore` due to GitHub binary size limits; build locally or attach `SmartHospital-Setup.exe` to a GitHub Release.
