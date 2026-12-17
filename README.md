# KamarSunyi — Silent Virtual Co-Working Space (MVP)

Ruang kerja virtual senyap berbasis *body doubling*. Fokus bersama orang lain secara *real-time* **tanpa kamera, tanpa mikrofon, dan tanpa kolom chat**.

## Struktur Proyek

```
/
├── package.json       # Skrip root untuk menjalankan server & client bersamaan
├── render.yaml        # Blueprint deploy otomatis untuk backend Socket.io di Render
├── server/            # Express + Socket.io (port 3001)
└── client/            # Next.js App Router + Tailwind + Web Audio API (port 3000)
```

## Menjalankan Secara Lokal

```bash
# 1. Install seluruh dependensi (root, server, client)
npm install

# 2. Jalankan server (3001) dan client (3000) bersamaan
npm run dev
```

Buka `http://localhost:3000` di dua tab browser berbeda (atau aktifkan tombol **Demo Bots** di dalam ruangan) untuk menguji kehadiran *real-time*, reaksi senyap, dan *ambient sound mixer*.

## Deploy ke Production (Hybrid: Render + Vercel via GitHub)

Karena backend `/server` menggunakan koneksi WebSocket persisten dengan in-memory `Map`, cara paling stabil dan gratis adalah men-deploy `/server` ke **Render** (atau **Railway**) dan `/client` ke **Vercel**.

### 1. Push ke GitHub
Buat repositori baru di GitHub, lalu hubungkan dan push:
```bash
git remote add origin https://github.com/<username>/kamarsunyi.git
git branch -M main
git push -u origin main
```

### 2. Deploy Backend (`/server`) ke Render
1. Buka [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** (atau **Web Service**).
2. Pilih repositori `kamarsunyi` Anda (Render akan otomatis membaca `render.yaml`, atau jika memilih Web Service manual:
   - **Root Directory:** `server`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
   - **Instance Type:** `Free`)
3. Untuk sementara isi Environment Variable `CLIENT_ORIGIN` dengan `https://*.vercel.app` (nanti bisa diperketat ke domain Vercel persis Anda).
4. Setelah status **Live**, salin URL backend Render Anda, misal: `https://kamarsunyi-server.onrender.com`.

### 3. Deploy Frontend (`/client`) ke Vercel
1. Buka [vercel.com/new](https://vercel.com/new) dan **Import** repositori `kamarsunyi` dari GitHub.
2. Di halaman konfigurasi proyek:
   - **Root Directory:** klik **Edit** → pilih `client` (wajib, karena aplikasi Next.js berada di folder `client`).
   - **Framework Preset:** Next.js (terdeteksi otomatis).
   - **Environment Variables:** tambahkan:
     - Name: `NEXT_PUBLIC_SOCKET_URL`
     - Value: `https://kamarsunyi-server.onrender.com` *(ganti dengan URL Render Anda)*
3. Klik **Deploy**.
4. Setelah URL Vercel live (misal `https://kamarsunyi.vercel.app`), kembali ke Render → Environment Variables → perketat `CLIENT_ORIGIN` menjadi `https://kamarsunyi.vercel.app,https://*.vercel.app` lalu simpan (Render akan redeploy singkat).

## Skrip Tersedia

- `npm run dev` — Menjalankan server & client bersamaan (development).
- `npm run build` — Build TypeScript server & production bundle Next.js.
- `npm run start` — Menjalankan hasil build secara bersamaan.
- `npm run typecheck` — Pemeriksaan TypeScript di `/server` dan `/client`.
