# KamarSunyi — Silent Virtual Co-Working Space (MVP)

Ruang kerja virtual senyap berbasis *body doubling*. Fokus bersama orang lain secara *real-time* **tanpa kamera, tanpa mikrofon, dan tanpa kolom chat**.

## Struktur Proyek

```
/
├── package.json       # Skrip root untuk development lokal
├── client/            # Next.js App Router + Tailwind + Web Audio API + Supabase Realtime (port 3000)
└── server/            # Express + Socket.io opsional untuk mode lokal tanpa Supabase (port 3001)
```

## Menjalankan Secara Lokal

```bash
# 1. Install seluruh dependensi (root, server, client)
npm install

# 2. Jalankan server (3001) dan client (3000) bersamaan
npm run dev
```

Buka `http://localhost:3000` di dua tab browser berbeda (atau aktifkan tombol **Demo Bots** di dalam ruangan) untuk menguji kehadiran *real-time*, reaksi senyap, dan *ambient sound mixer*.

## Deploy ke Production (Full Vercel + Supabase Realtime — Gratis Tanpa Kartu Kredit)

Tidak perlu hosting `/server` terpisah dan tidak pernah *sleep*. Cukup pakai **Supabase Free Tier** (untuk *Presence* & *Broadcast* real-time) dan **Vercel Hobby** (untuk Next.js `/client`) — keduanya 100% gratis tanpa kartu kredit.

### 1. Buat Proyek Gratis di Supabase
1. Buka [supabase.com](https://supabase.com) → login dengan GitHub → **New Project** (paket Free).
2. Setelah proyek aktif, buka **Project Settings → API** (atau **API Keys**).
3. Salin 2 nilai berikut:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key** (atau **Publishable key**)

*(Tidak perlu membuat tabel database apa pun — KamarSunyi hanya memakai Supabase Realtime Presence & Broadcast.)*

### 2. Push ke GitHub
Buat repositori kosong baru di GitHub (mis. `kamarsunyi`), lalu jalankan:
```bash
git add .
git commit -m "Initial KamarSunyi with Supabase Realtime"
git remote add origin https://github.com/<username>/kamarsunyi.git
git push -u origin main
```

### 3. Deploy ke Vercel
1. Buka [vercel.com/new](https://vercel.com/new) → login dengan GitHub → **Import** repo `kamarsunyi`.
2. Di konfigurasi proyek:
   - **Root Directory:** klik **Edit** → pilih **`client`** *(wajib)*.
   - **Framework Preset:** Next.js (terdeteksi otomatis).
   - **Environment Variables:** tambahkan 2 variabel berikut:
     - `NEXT_PUBLIC_SUPABASE_URL` = *(Project URL dari langkah 1)*
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(anon / publishable key dari langkah 1)*
3. Klik **Deploy**. Selesai!

## Skrip Tersedia

- `npm run dev` — Menjalankan server & client bersamaan (development lokal).
- `npm run build` — Build TypeScript server & production bundle Next.js.
- `npm run typecheck` — Pemeriksaan TypeScript di `/server` dan `/client`.
