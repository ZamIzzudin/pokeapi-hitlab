// bentuk respons JSON yang seragam di seluruh API
function sendSuccess(res, { status = 200, message = 'Sukses', data = null, meta = null } = {}) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

function sendError(res, { status = 500, message = 'Terjadi kesalahan', errors = null } = {}) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(status).json(body);
}

module.exports = { sendSuccess, sendError };
