const fs = require('fs');
const path = require('path');
const config = require('../config');

// hapus file upload dengan aman (diam bila file memang sudah tidak ada)
function removeUploadFile(filename) {
  if (!filename) return;

  const filePath = path.join(config.upload.dir, filename);
  fs.unlink(filePath, (err) => {
    if (err && err.code !== 'ENOENT') {
      console.error(`Gagal menghapus file: ${filePath} — ${err.message}`);
    }
  });
}

module.exports = { removeUploadFile };
