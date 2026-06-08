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
    └── index.html        # Halaman peta dengan MapLibre GL JS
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
| `/api/map/style.json` | Mengambil style JSON, URL tile diganti ke proxy |
| `/api/map/proxy/*` | Proxy tile (`.pbf` / `.png`), sprite, dan glyph |

## Cara Kerja

1. Frontend meminta style peta ke `/api/map/style.json`.
2. Backend mengambil style asli dari MapID, lalu mengganti semua URL tile mengarah ke endpoint proxy sendiri (`/api/map/proxy/*`).
3. Frontend meminta tile ke `/api/map/proxy/*`.
4. Backend meneruskan request ke `basemap.mapid.io` dengan API Key, lalu mengembalikan binary tile ke frontend.

Dengan cara ini, **API Key tidak pernah terlihat** oleh frontend atau pengguna.

## Pengamanan (Opsional)

Project ini tidak menyertakan autentikasi karena bersifat contoh. Untuk production, tambahkan lapisan keamanan seperti:

- **JWT Token** — validasi token pada setiap request di backend
- **Rate Limiting** — batasi jumlah request per user
- **Allowed Origins** — batasi CORS hanya ke domain frontend tertentu (lihat `backend/app.js` baris 7)
