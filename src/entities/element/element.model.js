const db = require('../../lib/database');

const SELECT = 'SELECT id, name, code FROM elements';

function findAll() {
  return db.prepare(`${SELECT} ORDER BY name ASC`).all();
}

function findById(id) {
  return db.prepare(`${SELECT} WHERE id = ?`).get(id);
}

// dipakai validasi DTO pokemon: elementId harus terdaftar di sini
function existsById(id) {
  return Boolean(db.prepare('SELECT 1 FROM elements WHERE id = ?').get(id));
}

module.exports = { findAll, findById, existsById };
