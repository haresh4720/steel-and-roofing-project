const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const ROOT_DIR = path.resolve(__dirname, '../..');

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT, 10) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'svs-fallback-dev-secret-please-set-env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: path.resolve(ROOT_DIR, process.env.DB_PATH || './server/db/sri_velan.db'),
  uploadDir: path.resolve(ROOT_DIR, 'server/uploads'),
  publicDir: path.resolve(ROOT_DIR, 'public'),
  maxUploadSizeBytes: (parseInt(process.env.MAX_UPLOAD_SIZE_MB, 10) || 5) * 1024 * 1024,
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};

if (config.isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production environment');
}

module.exports = config;
