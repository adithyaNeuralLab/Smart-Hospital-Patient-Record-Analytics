const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');
const dotenv = require('dotenv');

function ensureStandaloneEnv() {
  const isPkgOrSea = Boolean(process.pkg) || path.basename(process.execPath).toLowerCase() !== 'node.exe';
  const baseDir = isPkgOrSea ? path.dirname(process.execPath) : path.resolve(__dirname, '../..');
  const appDataDir = path.join(
    process.env.LOCALAPPDATA || process.env.APPDATA || baseDir,
    'SmartHospital'
  );

  // Load local .env alongside executable if provided
  const localEnv = path.join(baseDir, '.env');
  if (fs.existsSync(localEnv)) {
    dotenv.config({ path: localEnv });
  }

  // Ensure persistent per-machine JWT_SECRET in %LOCALAPPDATA%\SmartHospital\.env
  const userEnv = path.join(appDataDir, '.env');
  if (fs.existsSync(userEnv)) {
    dotenv.config({ path: userEnv });
  }

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
    try {
      fs.mkdirSync(appDataDir, { recursive: true });
      const generatedSecret = crypto.randomBytes(32).toString('hex');
      const content = [
        `PORT=${process.env.PORT || 5000}`,
        `NODE_ENV=production`,
        `MONGO_URI=${process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital'}`,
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
  return { baseDir, staticDir };
}

function openBrowser(url) {
  if (process.argv.includes('--no-open') || process.env.NO_BROWSER === 'true') return;
  if (process.platform === 'win32') {
    exec(`cmd /c start "" "${url}"`);
  }
}

async function main() {
  const { staticDir } = ensureStandaloneEnv();
  const { startServer } = require('../server');

  const port = parseInt(process.env.PORT, 10) || 5000;
  console.log('====================================================');
  console.log(' Smart Hospital Patient Record & Analytics System');
  console.log('====================================================');
  console.log(`Serving UI assets from: ${staticDir}`);

  try {
    const { port: boundPort } = await startServer({
      staticDir,
      serveStatic: true,
      port,
    });
    const url = `http://localhost:${boundPort}`;
    console.log(`Application ready at: ${url}`);
    console.log('Default Login -> Admin: admin@smarthospital.com / admin123');
    console.log('Press Ctrl+C to stop the server.');
    openBrowser(url);
  } catch (err) {
    console.error('\nFailed to start Smart Hospital server:');
    console.error(err.message);
    console.error('\nEnsure MongoDB is running locally on 127.0.0.1:27017 or configure MONGO_URI in .env.');
    process.exit(1);
  }
}

main();
