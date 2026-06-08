# MAPID Maps BE Proxy

Contoh implementasi **backend proxy** untuk [MAPID Basemap](https://basemap.mapid.io) menggunakan Fastify. Backend bertindak sebagai perantara — frontend (MapLibre GL JS) menembak ke backend sendiri, lalu backend meneruskan request ke `basemap.mapid.io` dan mengembalikan hasilnya ke frontend **tanpa mengekspos API Key**.

## Arsitektur

```
Frontend (HTML)  -->  Backend Proxy (Fastify:4000)  -->  basemap.mapid.io
                       |
                       API Key disimpan hanya di backend (.env)
```

## Struktur Project

```
mapid-maps-be-proxy/
├── backend/
│   ├── app.js            # Server Fastify + endpoint proxy
│   ├── .env.example      # Template environment variable
│   ├── package.json
│   └── node_modules/
└── frontend/
    └── index.html         # Halaman peta dengan MapLibre GL JS
```

## Cara Menjalankan

### 1. Backend

```bash
cd backend
cp .env.example .env     # lalu isi MAPID_API_KEY di .env
npm install
npm run dev
```

Server berjalan di `http://localhost:4000`.

### 2. Frontend

Buka `frontend/index.html` menggunakan **Live Server** (ekstensi VS Code) atau langsung drag file ke browser.

> Pastikan backend sudah berjalan sebelum membuka frontend.

> **Tip:** Gunakan **mode Incognito / Private Browsing** saat develop agar tidak terkena cache browser. Jika sudah pernah membuka versi lama, cache style atau tile bisa membuat perubahan tidak langsung terlihat.

## Konfigurasi Environment

Salin `.env.example` menjadi `.env` dan isi variabel berikut:

| Variabel | Deskripsi | Default |
|---|---|---|
| `HOST` | Host server backend | `0.0.0.0` |
| `PORT` | Port server backend | `4000` |
| `MAPID_API_KEY` | API Key dari MapID (wajib) | - |

## Endpoint Backend

| Endpoint | Deskripsi |
|---|---|
| `/api/map/style.json` | Mengambil style JSON, semua URL di-rewrite ke proxy dan API Key dihapus |
| `/api/map/proxy/*` | Proxy tile (`.pbf` / `.png`), sprite, glyph, dan response JSON lainnya |

## Cara Kerja

1. Frontend meminta style peta ke `/api/map/style.json`.
2. Backend mengambil style asli dari MapID, lalu:
   - Mengganti semua URL `basemap.mapid.io` mengarah ke endpoint proxy sendiri (`/api/map/proxy/*`).
   - Menghapus seluruh `?key=...` dari URL agar API Key tidak terlihat di frontend.
3. Frontend meminta tile/sprite/glyph ke `/api/map/proxy/*` **tanpa key**.
4. Backend menambahkan API Key, meneruskan request ke `basemap.mapid.io`, dan mengembalikan hasil ke frontend.
5. Jika response dari MapID berupa JSON (misal: TileJSON, sprite metadata), backend juga me-rewrite URL di dalamnya sebelum mengirim ke frontend.

Dengan cara ini, **API Key tidak pernah terlihat** oleh frontend atau pengguna.

## Mekanisme URL Rewrite

Backend melakukan dua rewrite pada setiap response JSON:

| Rewrite | Sebelum | Sesudah |
|---|---|---|
| Domain | `https://basemap.mapid.io` | `http://localhost:4000/api/map/proxy` |
| API Key | `?key=your_api_key` | *(dihapus)* |

Contoh URL style yang diterima frontend:

```
http://localhost:4000/api/map/proxy/data/mapidtiles/11/1631/1060.pbf
```

Bukan:

```
https://basemap.mapid.io/data/mapidtiles/11/1631/1060.pbf?key=your_api_key
```

## Troubleshooting

| Masalah | Solusi |
|---|---|
| Masih nembak ke `basemap.mapid.io` | Buka di **Incognito** atau hard refresh (`Ctrl+Shift+R`). Cache browser bisa menyimpan style lama. |
| API Key masih kelihatan di inspect | Pastikan backend sudah di-restart setelah perubahan kode. |
| Peta tidak muncul | Cek console browser untuk error, pastikan backend berjalan dan `MAPID_API_KEY` sudah terisi di `.env`. |

## Pengamanan (Opsional)

Project ini tidak menyertakan autentikasi karena bersifat contoh. Untuk production, tambahkan lapisan keamanan seperti:

- **JWT Token** — validasi token pada setiap request di backend
- **Rate Limiting** — batasi jumlah request per user
- **Allowed Origins** — batasi CORS hanya ke domain frontend tertentu (lihat `backend/app.js` baris 7)