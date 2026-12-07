const db = require('../../lib/database');

// setiap pokemon langsung di-JOIN dengan element-nya
const SELECT_WITH_ELEMENT = `
  SELECT
    p.id, p.name, p.level, p.description, p.image,
    p.created_at, p.updated_at,
    e.id   AS element_id,
    e.name AS element_name,
    e.code AS element_code
  FROM pokemons p
  JOIN elements e ON e.id = p.element_id
`;

function findAll({ name, elementId, page = 1, limit = 10 } = {}) {
  const offset = (page - 1) * limit;

  // filter dinamis: kondisi WHERE dibangun sesuai filter yang dikirim
  const conditions = [];
  const params = [];

  if (name) {
    conditions.push('p.name LIKE ?');
    params.push(`%${name}%`);
  }
  if (elementId) {
    conditions.push('p.element_id = ?');
    params.push(elementId);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM pokemons p ${where}`).get(...params);

  const rows = db
    .prepare(`${SELECT_WITH_ELEMENT} ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  return { rows, total };
}

function findById(id) {
  return db.prepare(`${SELECT_WITH_ELEMENT} WHERE p.id = ?`).get(id);
}

function remove(id) {
  db.prepare('DELETE FROM pokemons WHERE id = ?').run(id);
}

module.exports = { findAll, findById, remove };
