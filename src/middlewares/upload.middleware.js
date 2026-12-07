// multer: middleware yang mem-parse multipart/form-data —
// field teks masuk req.body, file gambar disimpan ke uploads/ lalu info file masuk req.file
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const config = require('../config');
const { AppError } = require('../lib/errors');

// pastikan folder penyimpanan gambar ada
fs.mkdirSync(config.upload.dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.upload.dir),

  // nama file baru: <timestamp>-<random hex><ext> → unik & aman dari nama asli
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${unique}${ext}`);
  },
});

// hanya izinkan tipe gambar tertentu; error diteruskan ke error middleware
function fileFilter(req, file, cb) {
  if (config.upload.allowedMime.includes(file.mimetype)) {
    return cb(null, true);
  }
  return cb(new AppError(422, `Tipe file "${file.mimetype}" tidak diizinkan. Gunakan: jpg, png, webp, gif`));
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.upload.maxFileSize },
});

module.exports = { upload };
