# Pokemon API — starter live coding (add & edit pokemon + upload gambar)

REST API Pokemon dengan Express + SQLite bawaan Node (`node:sqlite`) + upload gambar lokal via multer.

**Kondisi starter**: semua endpoint **sudah jalan** — daftar/detail element, daftar/filter/pagination/detail pokemon,
dan delete pokemon (ikut menghapus gambarnya). Utility upload pun siap: middleware multer, penyajian file statis
`/uploads`, pembersihan file. Yang **belum ada**: **POST (tambah pokemon)** dan **PUT/PATCH (ubah pokemon)**
— bagian itulah yang dibangun saat live coding, termasuk alur upload gambarnya.

Tanpa yumerize, supaya demo fokus. Urutan, kode lengkap, dan perintah ujinya ada di
[REFERENSI-LIVE-CODING.md](REFERENSI-LIVE-CODING.md). Versi lengkap dengan dokumentasi otomatis ada di `../api`.

## Menjalankan

```bash
npm install
npm run dev        # nodemon, auto-restart saat file berubah
```

Database + seed data (8 element, 8 pokemon) dibuat otomatis saat startup di folder `data/`.

## Endpoint

| Method | Path | Status |
|---|---|---|
| GET | /api/elements | ✅ siap |
| GET | /api/elements/:id | ✅ siap |
| GET | /api/pokemons — `?name=&elementId=&page=&limit=` | ✅ siap |
| GET | /api/pokemons/:id | ✅ siap |
| DELETE | /api/pokemons/:id | ✅ siap (ikut hapus gambarnya) |
| POST | /api/pokemons — `multipart/form-data`, field `image` opsional | 🎬 live coding |
| PUT/PATCH | /api/pokemons/:id — `multipart/form-data`, field `image` opsional | 🎬 live coding |

## Struktur

```
server.js                 # entry point (SIAP)
src/
  app.js                  # middleware + routes + static /uploads (SIAP)
  config/index.js         # konfigurasi: app, db, upload (SIAP)
  lib/                    # database+seed · response · errors · validator · file (SIAP)
  middlewares/            # log · error · upload/multer (SIAP)
  entities/
    element/              # routes · dto · controller · model (SIAP)
    pokemon/              # routes · dto · controller · model
                          #   — GET & DELETE siap; create & update dibangun live
uploads/                  # folder gambar upload (dibuat otomatis)
```
