// error resmi aplikasi: membawa HTTP status + detail errors
class AppError extends Error {
  constructor(status = 500, message = 'Terjadi kesalahan pada server', errors = null) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errors = errors;
  }
}

module.exports = { AppError };
