const multer = require('multer');

const config = require('../config');
const { AppError } = require('../lib/errors');
const { sendError } = require('../lib/response');

function notFoundHandler(req, res) {
  sendError(res, { status: 404, message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` });
}

// error handler Express wajib punya 4 parameter
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // error resmi dari aplikasi (mis. 404, validasi)
  if (err instanceof AppError) {
    return sendError(res, { status: err.status, message: err.message, errors: err.errors });
  }

  // error dari middleware multer (upload)
  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: `Ukuran file melebihi batas ${config.upload.maxFileSize / (1024 * 1024)} MB`,
      LIMIT_UNEXPECTED_FILE: 'Field file tidak dikenal. Gunakan field "image"',
    };
    return sendError(res, {
      status: 400,
      message: messages[err.code] || `Kesalahan upload file: ${err.message}`,
    });
  }

  console.error(err);
  return sendError(res, { status: 500, message: 'Terjadi kesalahan pada server' });
}

module.exports = { notFoundHandler, errorHandler };
