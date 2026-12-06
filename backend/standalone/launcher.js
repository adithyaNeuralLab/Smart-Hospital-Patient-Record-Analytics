const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const { exec, spawn } = require('child_process');
const dotenv = require('dotenv');

function resolvePaths() {
  const isPkgOrSea = Boolean(process.pkg) || path.basename(process.execPath).toLowerCase() !== 'node.exe';
  const baseDir = isPkgOrSea ? path.dirname(process.execPath) : path.resolve(__dirname, '../..');
  const appDataDir = path.join(
    process.env.LOCALAPPDATA || process.env.APPDATA || baseDir,
    'SmartHospital'
  );
  return { baseDir, appDataDir, localEnv: path.join(baseDir, '.env'), userEnv: path.join(appDataDir, '.env') };
}

function ensureStandaloneEnv() {
  const { baseDir, appDataDir, localEnv, userEnv } = resolvePaths();

  if (fs.existsSync(localEnv)) dotenv.config({ path: localEnv });
  if (fs.existsSync(userEnv)) dotenv.config({ path: userEnv });

  const defaultBackupDir = path.join(appDataDir, 'backups');
  if (!process.env.BACKUP_DIR) {
    process.env.BACKUP_DIR = defaultBackupDir;
  }
  try {
    fs.mkdirSync(process.env.BACKUP_DIR, { recursive: true });
  } catch {}

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
    try {
      fs.mkdirSync(appDataDir, { recursive: true });
      const generatedSecret = crypto.randomBytes(32).toString('hex');
      const content = [
        `PORT=${process.env.PORT || 5000}`,
        `NODE_ENV=production`,
        `MONGO_URI=${process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital'}`,
        `REDIS_HOST=${process.env.REDIS_HOST || ''}`,
        `BACKUP_DIR=${process.env.BACKUP_DIR}`,
        `JWT_SECRET=${generatedSecret}`,
      ].join('\n');
      fs.writeFileSync(userEnv, content, { encoding: 'utf8', mode: 0o600 });
      process.env.JWT_SECRET = generatedSecret;
    } catch {
      process.env.ALLOW_EPHEMERAL_SECRET = 'true';
    }
  }

  process.env.NODE_ENV = process.env.NODE_ENV || 'production';
  process.env.SERVE_STATIC = 'true';

  const candidates = [
    path.join(baseDir, 'public'),
    path.join(baseDir, 'frontend', 'dist'),
    path.resolve(__dirname, '../../frontend/dist'),
  ];
  const staticDir = candidates.find((p) => fs.existsSync(path.join(p, 'index.html'))) || candidates[0];
  return { baseDir, appDataDir, userEnv, staticDir };
}

async function runSetupWizard() {
  const { appDataDir, userEnv } = ensureStandaloneEnv();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (prompt) => new Promise((resolve) => rl.question(prompt, resolve));
  console.log('\n====================================================');
  console.log(' Smart Hospital HIMS v3.0 — Initial Setup Wizard');
  console.log('====================================================');
  try {
    const port = (await ask(`Server Port [${process.env.PORT || 5000}]: `)).trim() || process.env.PORT || '5000';
    const mongoUri =
      (await ask(`MongoDB URI [${process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital'}]: `)).trim() ||
      process.env.MONGO_URI ||
      'mongodb://127.0.0.1:27017/smart_hospital';
    const backupDir =
      (await ask(`Encrypted Backup Directory [${process.env.BACKUP_DIR}]: `)).trim() || process.env.BACKUP_DIR;
    const redisHost = (await ask(`Optional Redis Host (blank for in-memory cache) [${process.env.REDIS_HOST || ''}]: `)).trim();

    fs.mkdirSync(appDataDir, { recursive: true });
    fs.mkdirSync(backupDir, { recursive: true });
    const jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

    const lines = [
      `PORT=${port}`,
      `NODE_ENV=production`,
      `MONGO_URI=${mongoUri}`,
      `REDIS_HOST=${redisHost}`,
      `BACKUP_DIR=${backupDir}`,
      `JWT_SECRET=${jwtSecret}`,
    ].join('\n');

    fs.writeFileSync(userEnv, lines, { encoding: 'utf8', mode: 0o600 });
    console.log(`\nConfiguration saved to: ${userEnv}`);
    console.log(`Backup directory verified: ${backupDir}`);

    const testDb = (await ask('Test database connection and ensure admin accounts now? (Y/n): ')).trim().toLowerCase();
    if (testDb !== 'n') {
      process.env.MONGO_URI = mongoUri;
      const connectDB = require('../config/db');
      await connectDB();
      console.log('Database initialized successfully!');
    }
  } finally {
    rl.close();
  }
}

async function runDiagnostics() {
  const { appDataDir } = ensureStandaloneEnv();
  const mongoose = require('mongoose');
  const connectDB = require('../config/db');
  const cacheManager = require('../utils/cacheManager');

  console.log('====================================================');
  console.log(' Smart Hospital HIMS — Database & System Diagnostics');
  console.log('====================================================');
  console.log(`Target MONGO_URI : ${process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital'}`);
  console.log(`AppData Directory: ${appDataDir}`);
  console.log(`Backup Directory : ${process.env.BACKUP_DIR}`);

  try {
    const t0 = Date.now();
    await connectDB();
    await mongoose.connection.db.admin().ping();
    const pingMs = Date.now() - t0;

    const Patient = require('../models/Patient');
    const User = require('../models/User');
    const Appointment = require('../models/Appointment');
    const [pCount, uCount, aCount, redisOk] = await Promise.all([
      Patient.countDocuments(),
      User.countDocuments(),
      Appointment.countDocuments(),
      cacheManager.pingRedis(),
    ]);

    console.log(`MongoDB Status   : CONNECTED (${pingMs} ms)`);
    console.log(`Database Name    : ${mongoose.connection.name}`);
    console.log(`Records Summary  : Users=${uCount}, Patients=${pCount}, Appointments=${aCount}`);
    console.log(`Redis Status     : ${redisOk ? 'ONLINE' : 'Memory Fallback (OK)'}`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error(`MongoDB Status   : FAILED (${err.message})`);
    process.exit(1);
  }
}

async function runUpdateCheck() {
  ensureStandaloneEnv();
  const { checkForUpdates } = require('../controllers/systemController');
  await checkForUpdates({}, {
    json: (payload) => {
      console.log('Update Check:', JSON.stringify(payload, null, 2));
      process.exit(0);
    },
  });
}

function openBrowser(url) {
  if (process.argv.includes('--no-open') || process.env.NO_BROWSER === 'true') return;
  if (process.platform === 'win32') {
    exec(`cmd /c start "" "${url}"`);
  }
}

function maybeLaunchTray(baseDir, port) {
  if (!process.argv.includes('--tray') || process.platform !== 'win32') return;
  const trayScript = path.join(baseDir, 'tray.ps1');
  if (fs.existsSync(trayScript)) {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', trayScript, '-Port', String(port)],
      { detached: true, stdio: 'ignore' }
    );
    child.unref();
  }
}

async function main() {
  if (process.argv.includes('--setup')) {
    await runSetupWizard();
    return;
  }
  if (process.argv.includes('--diagnose')) {
    await runDiagnostics();
    return;
  }
  if (process.argv.includes('--check-updates')) {
    await runUpdateCheck();
    return;
  }

  const { baseDir, staticDir } = ensureStandaloneEnv();
  const { startServer } = require('../server');

  const port = parseInt(process.env.PORT, 10) || 5000;
  console.log('====================================================');
  console.log(' Smart Hospital HIMS v3.0.0 — Enterprise Server');
  console.log('====================================================');
  console.log(`Serving UI assets from: ${staticDir}`);
  console.log(`Encrypted backup path : ${process.env.BACKUP_DIR}`);

  try {
    const { port: boundPort } = await startServer({
      staticDir,
      serveStatic: true,
      port,
    });
    const url = `http://localhost:${boundPort}`;
    console.log(`Application ready at: ${url}`);
    console.log(`Swagger API Docs at : ${url}/api/docs`);
    console.log('Default Logins -> Super Admin: superadmin@smarthospital.com / superadmin123 | Admin: admin@smarthospital.com / admin123');
    console.log('CLI Tools -> --setup (Config Wizard) | --diagnose (DB Check) | --check-updates | --tray');
    console.log('Press Ctrl+C to stop the server.');
    maybeLaunchTray(baseDir, boundPort);
    openBrowser(url);
  } catch (err) {
    console.error('\nFailed to start Smart Hospital server:');
    console.error(err.message);
    console.error('\nRun "SmartHospital.exe --diagnose" or "SmartHospital.exe --setup" to configure MongoDB and Port.');
    process.exit(1);
  }
}

main();
