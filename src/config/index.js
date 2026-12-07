require('dotenv').config();

const path = require('path');

// folder root proyek = 2 level ke atas dari file ini (src/config → root)
const rootDir = path.join(__dirname, '..', '..');

module.exports = {
  app: {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT, 10) || 3000,
    apiPrefix: process.env.API_PREFIX || '/api',
  },
  db: {
    // file database SQLite di folder data/
    file: path.join(rootDir, 'data', 'pokemon.db'),
  },
  upload: {
    dir: path.join(rootDir, 'uploads'),       // folder penyimpanan gambar
    urlPrefix: '/uploads',                    // prefix URL untuk mengakses gambar
    maxFileSize: 2 * 1024 * 1024,             // 2 MB
    allowedMime: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  },
};
