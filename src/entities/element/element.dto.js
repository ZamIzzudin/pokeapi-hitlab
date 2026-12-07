const { validate } = require('../../lib/validator');

// validasi parameter :id di URL
const idParamsDTO = (params) =>
  validate({ id: { type: 'integer', required: true, min: 1 } }, params);

// bentuk data element yang dikirim ke client
function toElementResponse(row) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
  };
}

module.exports = { idParamsDTO, toElementResponse };
