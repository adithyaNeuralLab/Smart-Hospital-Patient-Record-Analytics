# Smart Hospital — Enterprise HIMS, Clinical AI & Big Data Analytics (v3.0.0)

An AI-assisted, security-hardened **Enterprise Hospital Information Management System (HIMS)** built with **MongoDB Aggregation Pipelines**, **Express.js**, **Socket.IO**, **React 18**, **Tailwind CSS**, and **Recharts**. Features modular backend controllers/models/routes, interactive **Swagger/OpenAPI** docs, **Docker + GitHub Actions CI/CD**, and a **standalone Windows `.exe` installer** with setup wizard, diagnostics, and system tray companion.

---

## Key Enterprise Features (v3.0.0)

### 1. Clinical AI & Patient Engagement
- **AI Clinical Decision Support System (CDSS)**: Analyzes patient history, chronic conditions, allergies, vital signs, and lab reports to compute composite clinical risk scores, red flags, and preliminary differential diagnosis/workup suggestions.
- **Research AI Medical Imaging Assist**: Experimental X-Ray, CT Scan, and MRI evaluation module with explicit clinical disclaimer clarifying non-diagnostic decision support.
- **AI Medical Assistant Chatbot**: Context-aware floating chatbot helping patients and staff query upcoming appointments, digital prescriptions, lab reports, billing invoices, and hospital services.
- **WebRTC Video Telemedicine**: Peer-to-peer doctor-patient video consultations powered by Socket.IO signaling, live consultation chat, and integrated digital e-prescriptions.

### 2. Core Clinical & Hospital Operations
- **Electronic Health Record (EHR) Vault**: Chronological clinical archive supporting discharge summaries, scanned prescriptions, medical certificates, and time-limited inter-hospital sharing tokens.
- **Pharmacy Management**: Medicine inventory, batch numbers, expiry-date monitoring, low-stock alerts, supplier management, purchase orders with auto-restock on receipt, drug-interaction/allergy screening, and automated GST invoice billing.
- **Laboratory Information Management System (LIMS)**: Test booking, barcode sample identification (`SMP-...`), multi-stage workflow (`Booked` → `Sample Collected` → `Processing` → `Completed` → `Verified`), critical alerts, and CSV export.
- **Appointments & Queue Management**: Doctor-wise slot availability checker, queue tokens, estimated wait times, waitlist flags, recurring follow-ups, multi-channel reminder logs, and Telehealth video room links.
- **Inpatient Ward & ICU Management**: Bed allocation grid, ventilator/cardiac monitor tracking, occupancy analytics, and bedside nursing/physician progress notes.
- **Emergency & Ambulance (EMS)**: ESI-1 to ESI-4 priority triage queue, rapid intake, emergency contact notification flags, and ambulance fleet ETA tracking.
- **Staff & HR Management**: Doctors, nurses, technicians, pharmacists, and admin employee directories, clock-in/out attendance tracking, shift schedules, leave requests/approvals, and performance scores.
- **Expanded Billing & Insurance**: GST calculations, cashless & standard insurance claims tracking, online payment gateway simulation, refunds, and printable GST invoices.
- **Biomedical Assets, Digital Consents & Grievances**: Equipment maintenance logs, digital patient consent authorizations & privacy toggles, feedback ratings, and grievance resolution tickets.

### 3. Big Data Analytics, Multi-Branch & Real-Time Sync
- **Predictive Big Data Forecasting**: Linear admission & revenue projections, disease outbreak surveillance signals, bed occupancy forecasts, and readmission risk scoring, alongside multi-dimensional MongoDB aggregation dashboards (`$facet`, `$bucket`, `$group`).
- **No-Code Custom Report Builder**: Visual aggregation query builder across 8 MongoDB collections with Recharts visualization, CSV export, Excel (`.xls`) export, and printable PDF reports.
- **Multi-Hospital Network & Referrals**: Super-admin branch management, consolidated KPIs, and inter-hospital patient referrals.
- **Real-Time Socket.IO Event Stream**: Live admissions, bed updates, critical lab alerts, emergency triage broadcasts, appointment changes, and hospital notification centre.

### 4. Enterprise Security & Platform Engineering
- **Authentication & Access Control**: Two-Factor Authentication (RFC-6238 TOTP), Email OTP verification, refresh-token rotation, active device session management/revocation, 30-minute inactivity auto-logout, and fine-grained permissions across `super_admin`, `admin`, `doctor`, `nurse`, `pharmacist`, `lab_tech`, and `patient`.
- **Encryption, Backups & Audit Trails**: AES-256-GCM field-level encryption for sensitive clinical notes, AES-256-GCM encrypted backup/restore with dry-run verification, data retention archival, and clinical audit trails.
- **Hardening & API Docs**: `mongoose.set('sanitizeFilter', true)` + `mongoose.trusted(...)`, NoSQL/ReDoS/mass-assignment guards, `helmet`, rate limiting, Redis + in-memory cache adapter, background maintenance jobs, monitoring metrics, and OpenAPI 3.0.3 Swagger UI at `/api/docs`.
- **Multilingual UI & Accessibility**: Live **English (`en`)**, **Kannada (`kn`)**, and **Hindi (`hi`)** interface switching, semantic `<dialog>` modals, and 3-state Light/Dark/System theme.

---

## Modular Project Structure

```text
Smart-Hospital-Patient-Record-Analytics/
├── .github/workflows/ci.yml      # GitHub Actions CI/CD (audit, backend/frontend tests, Vite build)
├── Dockerfile & docker-compose.yml # Full-stack containerization (App + MongoDB 8 + Redis 7)
├── backend/
│   ├── config/                   # Enums/permissions, MongoDB db.js, env loader
│   ├── controllers/              # 18 modular controllers (AI, EHR, Pharmacy, LIMS, Inpatient, EMS, etc.)
│   ├── docs/openapi.js           # OpenAPI 3.0.3 specification (/api/docs)
│   ├── jobs/scheduler.js         # Background inventory & appointment sweeps
│   ├── middleware/               # Auth, RBAC/permissions, auditTrail, rate limiter, sanitization
│   ├── models/                   # 23 indexed Mongoose schemas
│   ├── realtime/socketServer.js  # Socket.IO real-time hub & WebRTC signaling
│   ├── routes/                   # 18 modular Express routers
│   ├── seed/seeder.js            # Enterprise HIMS synthetic dataset generator
│   ├── standalone/launcher.js    # Standalone .exe server (--setup, --diagnose, --tray, --check-updates)
│   ├── tests/                    # Node test runner unit + v2/v3 integration suites (21 tests)
│   └── utils/                    # AES-256-GCM & TOTP cryptoHelper, cacheManager, metricsTracker, regexHelper
├── frontend/
│   ├── src/
│   │   ├── components/           # Native <dialog> Modals, Navbar, Sidebar, ChatbotWidget, PatientSelector
│   │   ├── context/              # AuthContext, ThemeContext, ToastContext, I18nContext, SocketContext
│   │   ├── i18n/                 # English, Kannada, Hindi translation dictionaries
│   │   ├── pages/                # 19 modular clinical, operational & admin views
│   │   ├── services/             # Modular Axios API clients with auto refresh-token rotation
│   │   └── tests/                # Vitest + React Testing Library suites (13 tests)
│   └── vite.config.js
└── installer/
    ├── build-installer.ps1       # Builds SmartHospital.exe (Node SEA) & SmartHospital-Setup.exe
    ├── install.bat               # Windows installer (%LOCALAPPDATA%\SmartHospital + Desktop shortcuts)
    └── tray.ps1                  # Windows System Tray companion
```

---

## Localhost & Docker Quick Start

### Option A: Localhost Development
1. Copy `backend/.env.example` to `backend/.env` and ensure MongoDB (`127.0.0.1:27017`) is running.
2. Install dependencies & seed synthetic hospital data:
   ```bash
   npm run install:all
   npm run seed
   ```
3. Run development servers (`http://localhost:3000` UI + `http://localhost:5000` API):
   ```bash
   npm run dev
   ```
4. Or run the unified production build locally on `http://localhost:5000`:
   ```bash
   npm run build
   npm start
   ```

### Option B: Docker Compose (App + MongoDB + Redis)
```bash
docker compose up --build -d
```

### Option C: Standalone Windows `.exe` Installer
Build the portable standalone folder and self-extracting Windows installer:
```powershell
npm run build:installer
```
Outputs:
- `installer/output/SmartHospital-Standalone/SmartHospital.exe`
- `installer/output/SmartHospital-Setup.exe` (installs to `%LOCALAPPDATA%\SmartHospital` with Desktop shortcuts for **Smart Hospital HIMS**, **Setup Wizard**, and **DB Diagnostics**).

Supported CLI flags for `SmartHospital.exe`:
- `--setup`: Interactive wizard for Port, MongoDB URI, Redis Host, Backup directory, and DB initialization.
- `--diagnose`: Connectivity and latency check for MongoDB and Redis.
- `--tray`: Launch alongside Windows System Tray menu (`tray.ps1`).
- `--check-updates`: Check GitHub Releases for newer versions.

---

## Testing & Security Verification

```bash
npm run test:backend    # 21 backend unit, integration & HIMS v3.0 security tests
npm run test:frontend   # 13 frontend Vitest & accessibility component tests
npm test                # Full test suite
npm --prefix backend audit && npm --prefix frontend audit
```

---

## Default Demo Credentials

| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin@smarthospital.com` | `superadmin123` | Multi-Branch HQ, System Backups, Audits, Full Access |
| **Hospital Admin** | `admin@smarthospital.com` | `admin123` | Full CRUD, Deletes, Staff Management, Analytics |
| **Doctor** | `doctor@smarthospital.com` | `doctor123` | AI CDSS, EHR, Labs, Admissions, Rx, Telemedicine, Billing |
| **Patient** | `patient@smarthospital.com` | `patient123` | Patient Portal, Telemedicine, Labs, Rx, Consents, Invoices |

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
