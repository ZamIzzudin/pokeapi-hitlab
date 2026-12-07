# Referensi Live Coding — Menambah & Mengubah Pokemon (+ Upload Gambar)

> **Kondisi starter**: semua endpoint sudah jalan — element (list/detail), pokemon (list/filter/pagination/detail),
> dan delete pokemon (ikut menghapus gambarnya). Utility upload pun siap: middleware multer, file statis `/uploads`,
> helper hapus file. Yang belum ada hanya **POST /api/pokemons** dan **PUT/PATCH /api/pokemons/:id** —
> itulah yang dibangun saat demo, ± 15–20 menit, **termasuk alur upload gambarnya**.
>
> **Cara pakai**: setiap blok kode = kode yang **ditambahkan** ke file yang sudah ada.
> Letakkan sesuai petunjuk di tiap langkah. Setelah tiap langkah, nodemon restart sendiri —
> pastikan tidak ada error di console sebelum lanjut.

## Hasil akhir

| Method | Path | Status |
|---|---|---|
| GET | /api/elements | ✅ siap |
| GET | /api/elements/:id | ✅ siap |
| GET | /api/pokemons — `?name=&elementId=&page=&limit=` | ✅ siap |
| GET | /api/pokemons/:id | ✅ siap |
| DELETE | /api/pokemons/:id | ✅ siap |
| POST | /api/pokemons | 🎬 live coding |
| PUT/PATCH | /api/pokemons/:id | 🎬 live coding |

```
pokeapi-clean/
├── server.js                        [SIAP]
├── .env  .env.example  .gitignore   [SIAP]
├── package.json                     [SIAP]  (express · dotenv · multer · nodemon)
├── data/                            (db dibuat saat runtime)
├── uploads/                         (gambar upload tersimpan di sini)
└── src/
    ├── app.js                       [SIAP]  (semua routes + static /uploads sudah dipasang)
    ├── config/index.js              [SIAP]  (app · db · upload)
    ├── lib/
    │   ├── database.js              [SIAP]  (tabel + seed 8 element + 8 pokemon)
    │   ├── response.js              [SIAP]
    │   ├── errors.js                [SIAP]
    │   ├── validator.js             [SIAP]  (termasuk mode partial utk update)
    │   └── file.js                  [SIAP]  (removeUploadFile)
    ├── middlewares/
    │   ├── log.middleware.js        [SIAP]
    │   ├── error.middleware.js      [SIAP]  (termasuk error multer)
    │   └── upload.middleware.js     [SIAP]  (multer, siap dipakai di routes)
    └── entities/
        ├── element/                 [SIAP]  lengkap (termasuk existsById utk validasi)
        └── pokemon/                 [SIAP sebagian]
            ├── pokemon.routes.js     — tinggal tambah POST/PUT/PATCH + upload.single('image')
            ├── pokemon.dto.js        — tinggal tambah skema + 2 DTO
            ├── pokemon.controller.js — tinggal tambah create & update
            └── pokemon.model.js      — tinggal tambah create & update
```

**Uji kondisi awal sebelum demo** — `npm run dev`, lalu:

```bash
curl localhost:3000/api/pokemons                 # 200 — 8 pokemon dari seed
curl -X POST localhost:3000/api/pokemons -F "name=Test"
# 404 — "Endpoint POST /api/pokemons tidak ditemukan" ← inilah yang akan kita bangun
```

---

# LIVE CODING — 4 langkah

Urutan: dari dalam ke luar — **model** (simpan ke DB) → **dto** (validasi) → **controller** (orkestrasi) → **routes** (buka alamat).
Siswa sudah melihat pola keempatnya di endpoint GET — tugas kita mengulang polanya untuk data masuk,
plus satu bintang tamu: **multipart/form-data** (form berisi teks + file).

> **Cerita upload di 30 detik** (sampaikan sebelum mulai): body `multipart/form-data` TIDAK dipahami
> `express.json()`. Middleware **multer** yang mem-parse-nya: field teks masuk `req.body`, file gambar
> langsung disimpan multer ke folder `uploads/` dengan nama unik, lalu info file masuk `req.file`.
> Saat controller berjalan, semua data sudah rapi tersedia — pola entity tidak berubah.

## Langkah 1 — model: `create` & `update` (± 3 menit)

**Katakan**: "Mulai dari lapisan paling dalam: fungsi penyimpanan. Create = INSERT lalu ambil barisnya; update = SET hanya field yang dikirim."

Buka `src/entities/pokemon/pokemon.model.js` — tambahkan **di atas `module.exports`**:

```js
function create({ name, elementId, level, description, image }) {
  const info = db
    .prepare('INSERT INTO pokemons (name, element_id, level, description, image) VALUES (?, ?, ?, ?, ?)')
    .run(name, elementId, level, description ?? null, image ?? null);

  return findById(Number(info.lastInsertRowid));
}

function update(id, fields = {}) {
  const allowed = {
    name: 'name',
    elementId: 'element_id',
    level: 'level',
    description: 'description',
    image: 'image',
  };

  const sets = [];
  const params = [];

  for (const [key, column] of Object.entries(allowed)) {
    if (fields[key] !== undefined) {
      sets.push(`${column} = ?`);
      params.push(fields[key]);
    }
  }

  if (sets.length === 0) return findById(id);

  sets.push(`updated_at = datetime('now')`);
  params.push(id);

  db.prepare(`UPDATE pokemons SET ${sets.join(', ')} WHERE id = ?`).run(...params);

  return findById(id);
}
```

Lalu ubah baris export menjadi:

```js
module.exports = { findAll, findById, remove, create, update };
```

*Checkpoint: nodemon restart tanpa error. POST masih 404 — wajar, routes belum dibuka.*

## Langkah 2 — dto: skema + `createPokemonDTO` + `updatePokemonDTO` (± 4 menit)

**Katakan**: "Pintu gerbang data: nama 2–50 karakter, level 1–100 default 1, dan elementId dicek ke master data — pokemon tidak boleh lahir dengan elemen palsu."

Buka `src/entities/pokemon/pokemon.dto.js` — tambahkan **di atas `module.exports`**:

```js
// skema data pokemon — dipakai create & update
const pokemonSchema = {
  name: { type: 'string', required: true, min: 2, max: 50 },
  level: { type: 'integer', required: false, default: 1, min: 1, max: 100 },
  description: { type: 'string', required: false, max: 500 },
  elementId: {
    type: 'integer',
    required: true,
    min: 1,
    custom: async (value) =>
      elementModel.existsById(value) ? true : 'elementId tidak terdaftar di master data element',
  },
};

// validasi body saat create
const createPokemonDTO = (body) => validate(pokemonSchema, body);

// validasi body saat update (partial = semua field opsional)
const updatePokemonDTO = (body) => validate(pokemonSchema, body, { partial: true });
```

Tambahkan require di baris paling atas (setelah baris `validate`):

```js
const elementModel = require('../element/element.model');
```

Lalu ubah baris export menjadi:

```js
module.exports = {
  idParamsDTO,
  listPokemonQueryDTO,
  toPokemonResponse,
  createPokemonDTO,
  updatePokemonDTO,
};
```

*Checkpoint: nodemon restart tanpa error.*

## Langkah 3 — controller: `create` & `update` (± 6 menit)

**Katakan**: "Controller = orkestrator: validasi dulu — kalau tidak valid, respons 422 DAN file yang terlanjur diupload dibuang supaya folder uploads tidak penuh sampah. Kalau valid lanjut ke model — nama file gambar dari `req.file.filename`."

Buka `src/entities/pokemon/pokemon.controller.js`.

Ganti blok require DTO di atas menjadi:

```js
const pokemonModel = require('./pokemon.model');
const {
  idParamsDTO,
  listPokemonQueryDTO,
  toPokemonResponse,
  createPokemonDTO,
  updatePokemonDTO,
} = require('./pokemon.dto');
```

Tambahkan **di atas `module.exports`**:

```js
// POST /api/pokemons — tambah pokemon
async function create(req, res, next) {
  try {
    const { valid, errors, value } = await createPokemonDTO(req.body);
    if (!valid) {
      removeUploadFile(req.file?.filename); // data tidak valid → file terupload dibuang
      return sendError(res, { status: 422, message: 'Data pokemon tidak valid', errors });
    }

    const pokemon = pokemonModel.create({
      ...value,
      image: req.file ? req.file.filename : null,
    });

    sendSuccess(res, {
      status: 201,
      message: 'Pokemon berhasil ditambahkan',
      data: toPokemonResponse(pokemon, baseUrl(req)),
    });
  } catch (err) {
    next(err);
  }
}

// PUT/PATCH /api/pokemons/:id — ubah pokemon (partial)
async function update(req, res, next) {
  try {
    const id = await parseId(req);
    const existing = pokemonModel.findById(id);
    if (!existing) {
      removeUploadFile(req.file?.filename); // pokemon tidak ada → file terupload dibuang
      throw new AppError(404, 'Pokemon tidak ditemukan');
    }

    const { valid, errors, value } = await updatePokemonDTO(req.body);
    if (!valid) {
      removeUploadFile(req.file?.filename);
      return sendError(res, { status: 422, message: 'Data pokemon tidak valid', errors });
    }

    // jika ada gambar baru → gambar lama dihapus dari penyimpanan
    const newImage = req.file ? req.file.filename : undefined;
    if (newImage && existing.image) {
      removeUploadFile(existing.image);
    }

    const pokemon = pokemonModel.update(id, {
      ...value,
      ...(newImage ? { image: newImage } : {}),
    });

    sendSuccess(res, {
      message: 'Pokemon berhasil diperbarui',
      data: toPokemonResponse(pokemon, baseUrl(req)),
    });
  } catch (err) {
    next(err);
  }
}
```

Lalu ubah baris export menjadi:

```js
module.exports = { list, detail, destroy, create, update };
```

*Checkpoint: nodemon restart tanpa error. POST masih 404 — tinggal membuka alamatnya.*

## Langkah 4 — routes: buka POST, PUT, PATCH + pasang multer (± 2 menit)

**Katakan**: "Terakhir — bukti kekuatan polanya: field teks dan file datang bersamaan lewat satu field form bernama `image`, multer `upload.single('image')` yang mengurusnya sebelum controller. Tiga baris."

Buka `src/entities/pokemon/pokemon.routes.js` — tambahkan require setelah require controller:

```js
const { upload } = require('../../middlewares/upload.middleware');
```

Tambahkan **di atas `module.exports`**:

```js
router.post('/pokemons', upload.single('image'), controller.create);
router.put('/pokemons/:id', upload.single('image'), controller.update);
router.patch('/pokemons/:id', upload.single('image'), controller.update);
```

*Checkpoint: nodemon restart — selesai! Mari uji.*

---

## Uji hasil live coding

Siapkan gambar kecil (mis. `test.png`) di folder proyek, lalu:

```bash
# tambah — JSON tanpa gambar (201, image null) — bukti image opsional
curl -X POST localhost:3000/api/pokemons \
  -H "Content-Type: application/json" \
  -d '{"name":"Eevee","elementId":1,"level":5}'

# tambah — multipart + gambar (201) → cek isi "image": URL lengkap
curl -X POST localhost:3000/api/pokemons \
  -F "name=Charizard" -F "elementId=1" -F "level=36" -F "image=@test.png;type=image/png"

# buka URL gambar dari respons di browser / curl → 200 image/png (static /uploads)

# tambah — tidak valid + file (422): file terupload ikut dibuang, uploads/ tetap rapi
curl -X POST localhost:3000/api/pokemons \
  -F "name=X" -F "elementId=99" -F "image=@test.png;type=image/png"

# tambah — file > 2 MB (400): "Ukuran file melebihi batas 2 MB"
# tambah — field file salah (400): 'Gunakan field "image"'
curl -X POST localhost:3000/api/pokemons -F "name=X" -F "foto=@test.png;type=image/png"

# ubah — partial JSON: hanya level (200)
curl -X PUT localhost:3000/api/pokemons/1 -H "Content-Type: application/json" -d '{"level":50}'

# ubah — PATCH, hanya nama (200), field lain tak tersentuh
curl -X PATCH localhost:3000/api/pokemons/1 -H "Content-Type: application/json" -d '{"name":"Charmeleon"}'

# ubah — ganti gambar (200): gambar lama terhapus dari uploads/, yang baru tersimpan
curl -X PUT localhost:3000/api/pokemons/2 -F "level=37" -F "image=@test.png;type=image/png"

# ubah — pokemon tidak ada (404)
curl -X PUT localhost:3000/api/pokemons/999 -H "Content-Type: application/json" -d '{"level":5}'

# lihat hasil & endpoint lama tetap hidup
curl localhost:3000/api/pokemons
curl localhost:3000/api/pokemons/1
curl localhost:3000/api/elements
curl "localhost:3000/api/pokemons?name=cha"
curl -X DELETE localhost:3000/api/pokemons/9   # pokemon bergambar → file gambarnya ikut terhapus
```

---

## Cheat sheet (untuk ditanya ke siswa / ditulis di papan)

**Urutan eksekusi POST /api/pokemons (multipart/form-data)**:

```
request → requestLogger → express.json() ( dilewati: bukan JSON )
→ routes → upload.single('image')  ← MULTER: teks → req.body, file → uploads/ + req.file
→ controller → dto (validasi) → model (INSERT) → database
← 201 { success, message, data } — atau 422 { success, message, errors } (+ file dibuang)
```

**4 peran dalam entity**:

| File | Tugas | Tidak boleh |
|---|---|---|
| routes | alamat & method + middleware khusus (mis. `upload.single`) | logika bisnis |
| dto | validasi data masuk + bentuk data keluar | SQL, status code |
| controller | orkestrasi, status code, kirim respons, urus file | SQL |
| model | semua SQL, satu-satunya yang bicara database | HTTP / status code |

**Status code yang dipakai**:

| Kode | Arti | Kapan muncul |
|---|---|---|
| 200 | sukses | GET sukses, DELETE, PUT/PATCH sukses |
| 201 | sukses + data baru dibuat | POST sukses |
| 400 | permintaan salah format | `:id` bukan angka; file > 2 MB; field file salah |
| 404 | tidak ditemukan | data atau endpoint tak ada |
| 422 | data tidak lolos validasi | body/query salah; tipe file tidak diizinkan |
| 500 | error server | error tak terduga |

**Utility yang boleh dipanggil saat demo** (tidak perlu diketik ulang):

| Module | Ekspor yang dipakai |
|---|---|
| `../../lib/database` | `db` (instance SQLite siap pakai — `db.prepare(...)`) |
| `../../lib/validator` | `validate(schema, data, { partial? })` → `{ valid, errors, value }` |
| `../../lib/response` | `sendSuccess(res, { status?, message, data, meta? })` · `sendError(res, { status, message, errors? })` |
| `../../lib/errors` | `new AppError(status, message, errors?)` |
| `../../lib/file` | `removeUploadFile(filename)` — hapus file di uploads/ dengan aman |
| `../../middlewares/upload.middleware` | `upload.single('image')` — parse multipart + simpan file |
| `../element/element.model` | `existsById(id)` — cek elementId ke master data |

**Fakta multer yang mungkin ditanya siswa**:

- File disimpan di `uploads/` (dari `config.upload.dir`) dengan nama `<timestamp>-<randomhex>.<ext>` — unik, tidak menabrak, aman dari nama asli.
- Batas 2 MB (`config.upload.maxFileSize`) dan tipe jpg/png/webp/gif (`config.upload.allowedMime`) — melanggar langsung ditolak (400/422), file tidak pernah tersimpan.
- Di DB hanya disimpan **nama file**; URL lengkap dibentuk DTO (`toPokemonResponse`) saat dibaca, dan dilayani static di `/uploads`.
- JSON tanpa file tetap sah (201, `image: null`) — `express.json()` jalan duluan, multer dilewati.

---

# Lampiran — isi file yang sudah disiapkan (referensi)

> Kalau ada file rusak / siswa bertanya isi utility, blok di bawah adalah kondisi aslinya.

`package.json`:

```json
{
  "name": "pokeapi-clean",
  "version": "1.0.0",
  "description": "Pokemon API starter live coding — semua endpoint siap kecuali add & edit pokemon",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "engines": {
    "node": ">=22.5.0"
  },
  "dependencies": {
    "dotenv": "^16.4.5",
    "express": "^5.1.0",
    "multer": "^2.0.2"
  },
  "devDependencies": {
    "nodemon": "^3.1.14"
  }
}
```

`.env`:

```bash
# konfigurasi environment (disalin dari .env.example)
NODE_ENV=development
PORT=3000
API_PREFIX=/api
```

`.gitignore`:

```bash
node_modules/
.env

# file database sqlite (dibuat saat runtime)
data/*
!data/.gitkeep

# file gambar upload (dibuat saat runtime)
uploads/*
!uploads/.gitkeep
```

`src/config/index.js`:

```js
require('dotenv').config();

const path = require('path');

// folder root proyek = 2 level ke atas dari file ini (src/config → root)
const rootDir = path.join(__dirname, '..', '..');

module.exports = {
  app: {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT, 10) || 3000,
    apiPrefix: process.env.API_PREFIX || '/api',
  },
  db: {
    // file database SQLite di folder data/
    file: path.join(rootDir, 'data', 'pokemon.db'),
  },
  upload: {
    dir: path.join(rootDir, 'uploads'),       // folder penyimpanan gambar
    urlPrefix: '/uploads',                    // prefix URL untuk mengakses gambar
    maxFileSize: 2 * 1024 * 1024,             // 2 MB
    allowedMime: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  },
};
```

`src/app.js`:

```js
const express = require('express');

const config = require('./config');
const { requestLogger } = require('./middlewares/log.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const elementRoutes = require('./entities/element/element.routes');
const pokemonRoutes = require('./entities/pokemon/pokemon.routes');

const app = express();
app.disable('x-powered-by');

// urutan app.use() = urutan eksekusi setiap request
app.use(requestLogger);
app.use(express.json());                                           // body application/json
app.use(express.urlencoded({ extended: true }));                   // body form urlencoded
app.use(config.upload.urlPrefix, express.static(config.upload.dir)); // layani file upload di /uploads

app.use(config.app.apiPrefix, elementRoutes); // /api/elements
app.use(config.app.apiPrefix, pokemonRoutes); // /api/pokemons

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
```

`server.js`:

```js
require('dotenv').config();

const app = require('./src/app');
const config = require('./src/config');

// require database: tabel dibuat + seed data dijalankan saat startup
require('./src/lib/database');

app.listen(config.app.port, () => {
  console.log('=====================================');
  console.log('  Pokemon API');
  console.log('=====================================');
  console.log(`ENV      : ${config.app.env}`);
  console.log(`Database : ${config.db.file}`);
  console.log(`Base URL : http://localhost:${config.app.port}${config.app.apiPrefix}`);
  console.log('=====================================');
});
```

`src/lib/response.js`:

```js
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
```

`src/lib/errors.js`:

```js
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
```

`src/lib/file.js`:

```js
const fs = require('fs');
const path = require('path');
const config = require('../config');

// hapus file upload dengan aman (diam bila file memang sudah tidak ada)
function removeUploadFile(filename) {
  if (!filename) return;

  const filePath = path.join(config.upload.dir, filename);
  fs.unlink(filePath, (err) => {
    if (err && err.code !== 'ENOENT') {
      console.error(`Gagal menghapus file: ${filePath} — ${err.message}`);
    }
  });
}

module.exports = { removeUploadFile };
```

`src/lib/validator.js`:

```js
/**
 * Validator sederhana yang dipakai oleh DTO.
 * Skema per field: { type, required, default, min, max, custom }
 * Hasil: { valid, errors, value } — value hanya berisi field yang lolos validasi.
 * Opsi partial: semua field jadi opsional (dipakai untuk update).
 */
async function validate(schema, data = {}, { partial = false } = {}) {
  const errors = [];
  const value = {};

  for (const [field, rule] of Object.entries(schema)) {
    const raw = data ? data[field] : undefined;
    const missing =
      raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '');

    if (missing) {
      if (rule.required && !partial) {
        errors.push({ field, message: `Field "${field}" wajib diisi` });
      } else if (rule.default !== undefined && !partial) {
        value[field] = rule.default;
      }
      continue;
    }

    // cek tipe + konversi
    let parsed;

    if (rule.type === 'string') {
      if (typeof raw !== 'string') {
        errors.push({ field, message: `Field "${field}" harus berupa teks` });
        continue;
      }
      parsed = raw.trim();
    } else if (rule.type === 'integer') {
      const num = Number(raw);
      if (!Number.isInteger(num)) {
        errors.push({ field, message: `Field "${field}" harus berupa angka bulat` });
        continue;
      }
      parsed = num;
    } else {
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors.push({ field, message: `Field "${field}" harus berupa angka` });
        continue;
      }
      parsed = num;
    }

    // cek min/max
    if (rule.type === 'string') {
      if (rule.min !== undefined && parsed.length < rule.min) {
        errors.push({ field, message: `Field "${field}" minimal ${rule.min} karakter` });
        continue;
      }
      if (rule.max !== undefined && parsed.length > rule.max) {
        errors.push({ field, message: `Field "${field}" maksimal ${rule.max} karakter` });
        continue;
      }
    } else {
      if (rule.min !== undefined && parsed < rule.min) {
        errors.push({ field, message: `Field "${field}" minimal bernilai ${rule.min}` });
        continue;
      }
      if (rule.max !== undefined && parsed > rule.max) {
        errors.push({ field, message: `Field "${field}" maksimal bernilai ${rule.max}` });
        continue;
      }
    }

    // aturan tambahan (mis. cek ke database)
    if (typeof rule.custom === 'function') {
      const result = await rule.custom(parsed, data);
      if (result !== true) {
        errors.push({
          field,
          message: typeof result === 'string' ? result : `Field "${field}" tidak valid`,
        });
        continue;
      }
    }

    value[field] = parsed;
  }

  return { valid: errors.length === 0, errors, value };
}

module.exports = { validate };
```

`src/lib/database.js`:

```js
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
```

`src/middlewares/log.middleware.js`:

```js
function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`
    );
  });

  next(); // panggil next() agar request lanjut
}

module.exports = { requestLogger };
```

`src/middlewares/error.middleware.js`:

```js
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
```

`src/middlewares/upload.middleware.js`:

```js
// multer: middleware yang mem-parse multipart/form-data —
// field teks masuk req.body, file gambar disimpan ke uploads/ lalu info file masuk req.file
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const config = require('../config');
const { AppError } = require('../lib/errors');

// pastikan folder penyimpanan gambar ada
fs.mkdirSync(config.upload.dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.upload.dir),

  // nama file baru: <timestamp>-<random hex><ext> → unik & aman dari nama asli
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${unique}${ext}`);
  },
});

// hanya izinkan tipe gambar tertentu; error diteruskan ke error middleware
function fileFilter(req, file, cb) {
  if (config.upload.allowedMime.includes(file.mimetype)) {
    return cb(null, true);
  }
  return cb(new AppError(422, `Tipe file "${file.mimetype}" tidak diizinkan. Gunakan: jpg, png, webp, gif`));
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.upload.maxFileSize },
});

module.exports = { upload };
```

`src/entities/element/element.model.js`:

```js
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
```

`src/entities/element/element.dto.js`:

```js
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
```

`src/entities/element/element.controller.js`:

```js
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
```

`src/entities/element/element.routes.js`:

```js
const router = require('express').Router();

const controller = require('./element.controller');

router.get('/elements', controller.list);
router.get('/elements/:id', controller.detail);

module.exports = router;
```

`src/entities/pokemon/pokemon.model.js` **(kondisi awal — sebelum live coding)**:

```js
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
```

`src/entities/pokemon/pokemon.dto.js` **(kondisi awal — sebelum live coding)**:

```js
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
```

`src/entities/pokemon/pokemon.controller.js` **(kondisi awal — sebelum live coding)**:

```js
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
```

`src/entities/pokemon/pokemon.routes.js` **(kondisi awal — sebelum live coding)**:

```js
const router = require('express').Router();

const controller = require('./pokemon.controller');

router.get('/pokemons', controller.list);
router.get('/pokemons/:id', controller.detail);
router.delete('/pokemons/:id', controller.destroy);

module.exports = router;
```
