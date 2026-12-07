const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const config = require('../config');

fs.mkdirSync(path.dirname(config.db.file), { recursive: true });

const db = new DatabaseSync(config.db.file);

// jaga relasi pokemon → element
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS elements (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS pokemons (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    element_id  INTEGER NOT NULL,
    level       INTEGER NOT NULL DEFAULT 1,
    description TEXT,
    image       TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (element_id) REFERENCES elements (id)
  );
`);

// seed awal — hanya dijalankan saat tabel masih kosong
const { total: totalElements } = db.prepare('SELECT COUNT(*) AS total FROM elements').get();
if (totalElements === 0) {
  const insert = db.prepare('INSERT INTO elements (name, code) VALUES (?, ?)');
  for (const element of [
    { name: 'Fire', code: 'fire' },
    { name: 'Water', code: 'water' },
    { name: 'Grass', code: 'grass' },
    { name: 'Electric', code: 'electric' },
    { name: 'Ground', code: 'ground' },
    { name: 'Ice', code: 'ice' },
    { name: 'Psychic', code: 'psychic' },
    { name: 'Dragon', code: 'dragon' },
  ]) {
    insert.run(element.name, element.code);
  }
}

const { total: totalPokemons } = db.prepare('SELECT COUNT(*) AS total FROM pokemons').get();
if (totalPokemons === 0) {
  const insert = db.prepare(
    'INSERT INTO pokemons (name, element_id, level, description) VALUES (?, ?, ?, ?)'
  );
  for (const pokemon of [
    { name: 'Charmander', elementId: 1, level: 4, description: 'Pokemon kadal kecil dengan ujung ekor menyala.' },
    { name: 'Squirtle', elementId: 2, level: 7, description: 'Pokemon kura-kura kecil yang gesit di air.' },
    { name: 'Bulbasaur', elementId: 3, level: 1, description: 'Pokemon berkantung biji di punggungnya.' },
    { name: 'Pikachu', elementId: 4, level: 25, description: 'Pokemon listrik paling populer di dunia.' },
    { name: 'Sandshrew', elementId: 5, level: 12, description: 'Pokemon tikus tanah yang menggulung diri menjadi bola.' },
    { name: 'Lapras', elementId: 6, level: 20, description: 'Pokemon laut besar yang suka mengangkut penumpang.' },
    { name: 'Mewtwo', elementId: 7, level: 70, description: 'Pokemon hasil eksperimen genetik dengan kekuatan psikik.' },
    { name: 'Dratini', elementId: 8, level: 5, description: 'Pokemon ular naga kecil yang jarang terlihat.' },
  ]) {
    insert.run(pokemon.name, pokemon.elementId, pokemon.level, pokemon.description);
  }
}

module.exports = db;
