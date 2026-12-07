const { validate } = require('../../lib/validator');
const config = require('../../config');

// validasi parameter :id di URL
const idParamsDTO = (params) =>
  validate({ id: { type: 'integer', required: true, min: 1 } }, params);

// validasi query string list: ?name=&elementId=&page=&limit=
const listPokemonQueryDTO = (query) =>
  validate(
    {
      name: { type: 'string', required: false, max: 50 },
      elementId: { type: 'integer', required: false, min: 1 },
      page: { type: 'integer', required: false, default: 1, min: 1 },
      limit: { type: 'integer', required: false, default: 10, min: 1, max: 100 },
    },
    query
  );

// bentuk data pokemon yang dikirim ke client — nama file gambar diubah jadi URL lengkap
function toPokemonResponse(row, baseUrl) {
  return {
    id: row.id,
    name: row.name,
    level: row.level,
    description: row.description,
    image: row.image ? `${baseUrl}${config.upload.urlPrefix}/${row.image}` : null,
    element: {
      id: row.element_id,
      name: row.element_name,
      code: row.element_code,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = { idParamsDTO, listPokemonQueryDTO, toPokemonResponse };
