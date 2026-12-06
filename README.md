# Smart Hospital — Patient Record & Analytics System

A full-stack, security-hardened **Hospital Information & Big Data Analytics Platform** built with **MongoDB Aggregation Pipelines**, **Express.js**, **React 18**, **Tailwind CSS**, and **Recharts**. Designed with a clean modular architecture across backend services, validators, middleware, and frontend components, plus a **standalone Windows `.exe` installer**.

---

## Key Features

### Clinical & Operational Modules
- **Hospital Command Dashboard**: Live KPI summary cards (Patients, Specialists, Admissions, Appointments, Lab Alerts, Revenue) and interactive Recharts visualizations (Gender Split, Admissions by Department, Top Diagnoses, 12-Month Registration & Admission Trends).
- **Patient 360° Record View**: Unified patient timeline with Demographics, Emergency Contacts, Insurance Coverage, **Vital Signs Trend Chart** (Heart Rate & SpO2), Medical Visits, Lab Results, Admissions (with one-click Discharge & automatic Length-of-Stay calculation), Prescriptions, Appointments, Billing, and **Print 360 Summary**.
- **Appointments & Scheduling**: Outpatient, Follow-up, Emergency, Telehealth, and Diagnostic appointment booking with status workflow (`Scheduled` → `Confirmed` → `Completed` / `Cancelled`).
- **Billing & Invoices**: Multi-line itemized hospital invoices (`Consultation`, `Room & Bed`, `Laboratory`, `Pharmacy`, `Procedure`), automatic total and `Paid`/`Partial`/`Pending` computation, payment method tracking, and revenue analytics.
- **Doctors Directory**: Manage specialists, qualifications, consultation fees, cabin assignments, and availability status.
- **Medical Records, Laboratory & Prescriptions**: Full CRUD workflows with searchable patient selection across large datasets (`PatientSelector`) and **CSV / JSON export**.

### Analytics & Big Data Pipelines
- Server-side **MongoDB Aggregation Pipelines** (`$facet`, `$bucket`, `$group`, `$match`, `$dateToString`, `$round`) powering multi-dimensional filtering across **Gender**, **Age Group**, **Department**, **Diagnosis**, **Doctor**, **Admission Status**, **City**, and **Date Range**.
- **Database Architecture Inspector** (`DB Inspector` in the top navbar) displaying live collection document counts, sample `$facet`/`$bucket` pipelines, and active MongoDB index rules.

### UI/UX & Accessibility
- **Light / Dark / System Theme**: Respects OS `prefers-color-scheme` with FOUC-prevention `<meta name="color-scheme">` and a 3-state selector in Account Settings plus quick navbar toggle.
- **Native Top-Layer `<dialog>` Modals & Mobile Drawer**: Built with native `<dialog>` (`showModal()`, `closedby="any"` + fallback, `overscroll-behavior: contain`, `Esc` support, and focus restoration).
- **Quick Search (`Ctrl+K`)**: Instant modal search across patients and doctors from anywhere in the app.
- **Role-Aware Portal**: Distinct views for **Admin**, **Doctor**, and **Patient** accounts, including self-service **Patient Sign Up** and password management.

---

## Security Hardening

All endpoints and client utilities are hardened against common web and NoSQL vulnerabilities:
- **NoSQL Injection & Prototype Pollution Defense**: Global `mongoose.set('sanitizeFilter', true)` combined with recursive request sanitization stripping `$`-prefixed operators, dotted keys, and `__proto__`/`constructor`/`prototype`.
- **ReDoS & Regex Injection Prevention**: All search queries escape RegExp metacharacters and enforce bounded query lengths (`utils/regexHelper.js`).
- **Mass Assignment Protection**: Every `create` and `update` controller uses explicit field whitelisting (`pickAllowedFields`) instead of raw `Object.assign(doc, req.body)`.
- **Privilege Escalation Prevention & RBAC**: Public `/api/auth/register` is strictly locked to the `patient` role; staff creation requires `admin` authorization; write/delete routes enforce `admin`/`doctor` RBAC; `patient` users are isolated to their own linked records.
- **HTTP Security & Rate Limiting**: Configured `helmet` CSP/security headers, strict CORS origin checks, `100kb` payload caps, `express-rate-limit` on `/api` and `/api/auth`, and CSV formula-injection neutralization (`utils/exportCsv.js`).
- **Secret Hygiene**: Zero hardcoded credentials or fallback JWT secrets in source code; ephemeral cryptographic fallback in dev/test and explicit `.env` configuration.

---

## Modular Project Structure

```text
Smart-Hospital-Patient-Record-Analytics/
├── backend/
│   ├── config/
│   │   ├── constants.js          # Domain enums (departments, diagnoses, statuses)
│   │   ├── db.js                 # MongoDB connection & sanitizeFilter setup
│   │   └── env.js                # Environment loader & JWT secret management
│   ├── controllers/              # Route handlers (auth, patients, doctors, clinical, billing, analytics)
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT Bearer verification
│   │   ├── errorMiddleware.js    # Centralized error formatting
│   │   ├── rateLimitMiddleware.js# Auth & API rate limiters
│   │   ├── roleMiddleware.js     # RBAC authorization guard
│   │   ├── securityMiddleware.js # Helmet headers, NoSQL sanitizer, ObjectId validator
│   │   └── validateMiddleware.js # Schema validation runner
│   ├── models/                   # Mongoose schemas & compound indexes (9 collections)
│   ├── routes/                   # Modular Express routers
│   ├── seed/seeder.js            # Synthetic healthcare dataset generator
│   ├── standalone/launcher.js    # Standalone executable server + browser launcher
│   ├── tests/                    # Node test runner unit + integration + security tests
│   ├── utils/                    # idGenerator, logger, queryHelper, regexHelper
│   ├── validators/               # Input validation rules per domain
│   ├── app.js                    # Express app factory (testable without port binding)
│   └── server.js                 # Server bootstrap & default user initialization
├── frontend/
│   ├── src/
│   │   ├── components/           # Native <dialog> Modals, Navbar, Sidebar, FiltersBar, KpiCard, etc.
│   │   ├── constants/            # Shared hospital options & chart palettes
│   │   ├── context/              # AuthContext, ThemeContext, ToastContext
│   │   ├── layouts/              # MainLayout with skip-link & mobile drawer state
│   │   ├── pages/                # Dashboard, Patients, PatientDetails, Appointments, Billing, Analytics, etc.
│   │   ├── services/             # Modular Axios API clients per resource
│   │   ├── tests/                # Vitest + React Testing Library suites
│   │   └── utils/                # CSV export, formatters, validators
│   └── vite.config.js
├── installer/
│   ├── build-installer.ps1       # Builds SmartHospital.exe (Node SEA) & SmartHospital-Setup.exe
│   ├── install.bat               # Windows installer script (%LOCALAPPDATA%\SmartHospital + Desktop shortcut)
│   ├── README-INSTALL.txt        # End-user installation guide
│   └── README.md                 # Installer build documentation
└── package.json                  # Unified root scripts (dev, build, start, test, build:installer)
```

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 8, Tailwind CSS 3, React Router 7, Recharts, Lucide React, Axios |
| **Backend** | Node.js 22, Express 4, Mongoose 8, JSON Web Tokens (`jsonwebtoken`), BcryptJS |
| **Security** | Helmet, Express Rate Limit, Custom NoSQL & ReDoS Sanitizers, RBAC Middleware |
| **Database** | MongoDB (Local or Atlas) across 9 indexed collections |
| **Testing** | Node.js Test Runner (`node --test`), Supertest, Vitest, React Testing Library |
| **Packaging** | `esbuild`, Node.js Single Executable Application (SEA), `postject`, Windows `iexpress` |

---

## Localhost Setup & Development

### Prerequisites
- **Node.js** v20+ (v22 recommended)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and customize values:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/smart_hospital
JWT_SECRET=replace_with_a_64_char_random_hex_secret
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000,http://localhost:5000
SEED_PATIENTS_COUNT=200
```

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Seed Synthetic Hospital Data
```bash
npm run seed
```
*(Populates patients, doctors, medical visits, lab results, admissions, prescriptions, appointments, and invoices.)*

### 4. Run in Development Mode
```bash
npm run dev
```
- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:5000`
- **Health Check**: `http://localhost:5000/api/health`

### 5. Run Unified Production Build Locally
```bash
npm run build
npm start
```
Serves both the compiled React UI and Express REST API together at `http://localhost:5000`.

---

## Standalone Windows `.exe` Installation

You can package the entire full-stack application as a standalone Windows `.exe` folder and installer:

```powershell
npm run build:installer
```

This creates:
- `installer/output/SmartHospital-Standalone/SmartHospital.exe` — Portable standalone executable + `public/` frontend assets.
- `installer/output/SmartHospital-Setup.exe` — Self-extracting Windows installer that installs to `%LOCALAPPDATA%\SmartHospital`, creates a **Smart Hospital** Desktop shortcut, and launches `http://localhost:5000` automatically.

---

## Testing & Security Verification

```bash
# Run all backend unit, integration, and security tests (15 tests)
npm run test:backend

# Run all frontend utility and component tests (10 tests)
npm run test:frontend

# Run full test suite
npm test

# Dependency vulnerability audits
npm --prefix backend audit
npm --prefix frontend audit
```

---

## Default Demo Credentials

| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@smarthospital.com` | `admin123` | Full CRUD, Deletes, Staff Management, Analytics |
| **Doctor** | `doctor@smarthospital.com` | `doctor123` | Clinical CRUD, Admissions, Labs, Rx, Billing, Analytics |
| **Patient** | `patient@smarthospital.com` | `patient123` | Personal 360 Record, Own Appointments, Labs, Rx, Invoices |

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
