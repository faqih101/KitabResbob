# KitabResbob v5.4.4 — Next.js + Supabase

Migrasi penuh arsip HTML monolitik (±3.200 baris) menjadi aplikasi full-stack: **Next.js 15 (App Router) · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage) · Vercel**.

Desain "liquid glass", 3 tema, 25 wallpaper + 25 template studio, tes mentalitas, kamus, kronik, dan seluruh fitur v5.4.4 dipertahankan. Konten kini tersimpan di database dan dikelola lewat **Admin CMS** yang aman.

## Mulai cepat (lokal)

```bash
npm install
cp .env.example .env.local      # isi dua variabel Supabase (opsional untuk mode demo)
npm run dev                     # http://localhost:3000
```

Tanpa env Supabase, aplikasi tetap berjalan memakai data bawaan v5.4.4 (mode baca-saja; CMS dinonaktifkan).

## Struktur

```
src/
  app/
    (site)/            halaman publik: / /pasal /galeri /lab /pengaturan (+ layout yang memuat konten)
    admin/             CMS: login, dashboard, server actions (autentikasi + validasi zod)
    actions/           server action publik (usulan pasal)
    legacy.css         CSS asli v5.4.4 (identitas visual, diekstrak 1:1)
  components/
    AppProvider.tsx    state global (pengganti objek `state` HTML lama)
    AppShell.tsx       topbar, bottom bar, Spotlight, Mode Fokus, toast, pintasan keyboard
    Sheets.tsx Portals.tsx DesignCanvas.tsx QuoteCard.tsx ...
    views/             Beranda, Pasal, Galeri, Lab, Pengaturan
    admin/             AdminDashboard, AdminLoginForm
  lib/
    canvas/engine.ts   engine render PNG (25+25 template), dipindah 1:1 dari v5.4.4
    supabase/          klien browser/server/middleware
    content.ts         pembacaan konten publik + fallback data bawaan
    validation.ts      skema zod       quiz.ts quotes.ts backup.ts qr.ts ...
  data/seed.json       data asli (54 pasal, 18 istilah, 5 era, 30 soal, 50 template)
supabase/
  migrations/0001_init.sql   skema + RLS + Storage
  seed.sql                   data awal (dihasilkan dari HTML asli)
scripts/   extract-legacy.mjs · verify-sql.mjs · create-admin.mjs
legacy/    KitabResbob_v5.4.4.html (sumber asli, untuk referensi & regenerasi seed)
tests/     38 tes (data, kuis, validasi, canvas, UI)
docs/      DEPLOYMENT.md · MIGRATION.md
```

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` / `build` / `start` | Pengembangan / build produksi / jalankan build |
| `npm run typecheck` · `npm run lint` | Tipe TypeScript · ESLint |
| `npm test` | 38 tes (Vitest + jsdom + @napi-rs/canvas) |
| `npm run verify:sql` | Menguji migrasi, seed, dan RLS di Postgres sungguhan (PGlite) |
| `npm run admin:create -- email "password"` | Membuat user admin CMS (butuh service role key lokal) |
| `npm run seed:extract` | Meregenerasi `seed.json`, `seed.sql`, `legacy.css` dari HTML asli |

Dokumentasi lanjutan: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · [docs/MIGRATION.md](docs/MIGRATION.md)
