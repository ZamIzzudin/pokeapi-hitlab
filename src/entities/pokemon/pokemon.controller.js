const pokemonModel = require('./pokemon.model');
const { idParamsDTO, listPokemonQueryDTO, toPokemonResponse } = require('./pokemon.dto');
const { sendSuccess, sendError } = require('../../lib/response');
const { AppError } = require('../../lib/errors');
const { removeUploadFile } = require('../../lib/file');

// basis URL request, mis. http://localhost:3000 — dipakai untuk URL gambar
const baseUrl = (req) => `${req.protocol}://${req.get('host')}`;

// validasi req.params.id → kembalikan id angka, atau lempar AppError 400
async function parseId(req) {
  const { valid, errors, value } = await idParamsDTO(req.params);
  if (!valid) {
    throw new AppError(400, 'Parameter id tidak valid', errors);
  }
  return value.id;
}

async function list(req, res, next) {
  try {
    const { valid, errors, value } = await listPokemonQueryDTO(req.query);
    if (!valid) {
      return sendError(res, { status: 422, message: 'Query filter tidak valid', errors });
    }

    const { rows, total } = pokemonModel.findAll(value);

    sendSuccess(res, {
      message: 'Daftar pokemon',
      data: rows.map((row) => toPokemonResponse(row, baseUrl(req))),
      meta: {
        page: value.page,
        limit: value.limit,
        total,
        totalPages: Math.ceil(total / value.limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function detail(req, res, next) {
  try {
    const id = await parseId(req);
    const pokemon = pokemonModel.findById(id);
    if (!pokemon) {
      throw new AppError(404, 'Pokemon tidak ditemukan');
    }

    sendSuccess(res, { message: 'Detail pokemon', data: toPokemonResponse(pokemon, baseUrl(req)) });
  } catch (err) {
    next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const id = await parseId(req);
    const existing = pokemonModel.findById(id);
    if (!existing) {
      throw new AppError(404, 'Pokemon tidak ditemukan');
    }

    removeUploadFile(existing.image); // bersihkan file gambar terkait
    pokemonModel.remove(id);

    sendSuccess(res, { message: 'Pokemon berhasil dihapus', data: { id } });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, detail, destroy };
