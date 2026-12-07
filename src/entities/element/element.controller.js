const elementModel = require('./element.model');
const { idParamsDTO, toElementResponse } = require('./element.dto');
const { sendSuccess, sendError } = require('../../lib/response');
const { AppError } = require('../../lib/errors');

async function list(req, res, next) {
  try {
    const data = elementModel.findAll().map(toElementResponse);
    sendSuccess(res, { message: 'Daftar element (master data)', data });
  } catch (err) {
    next(err);
  }
}

async function detail(req, res, next) {
  try {
    const { valid, errors, value } = await idParamsDTO(req.params);
    if (!valid) {
      return sendError(res, { status: 400, message: 'Parameter tidak valid', errors });
    }

    const element = elementModel.findById(value.id);
    if (!element) {
      throw new AppError(404, 'Element tidak ditemukan');
    }

    sendSuccess(res, { message: 'Detail element', data: toElementResponse(element) });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, detail };
