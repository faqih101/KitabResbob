# Peta migrasi v5.4.4 → Next.js + Supabase

## Paritas fitur

| Fitur asli (HTML) | Sekarang |
|---|---|
| Navbar kaca + pill animasi, bottom bar mobile | `AppShell.tsx` (`<Link>` + rute nyata `/`, `/pasal`, `/galeri`, `/lab`, `/pengaturan`) |
| Hero acak, Salin, Favorit, Kartu PNG, Mode Fokus, Bagikan | `BerandaView.tsx` |
| Statistik, 3 pasal pilihan (indeks 0/25/30) | `BerandaView.tsx`, `lib/quotes.ts` |
| Kartu QR donasi (placeholder bergaya, zoom, simpan PNG) | `BerandaView`, `QrDisplay`, `lib/qr.ts` — gambar dari Supabase Storage |
| Arsip Pasal: cari, chip tag, favorit, tampilan Kartu/Ringkas, sensor 18+ | `PasalView.tsx` |
| Usulan Pasal | `Sheets.tsx` → server action → tabel `quote_suggestions` (moderasi) |
| Galeri 25 wallpaper, 4 rasio, pratinjau HD, unduh PNG | `GaleriView`, `Sheets.tsx` (WpSheet) |
| Engine canvas 25+25 template + watermark | `lib/canvas/engine.ts` (kode digambar identik; hanya diberi tipe) |
| Studio PNG (template, kutipan, teks kustom, rasio, rata, ukuran, acak) | `LabView.tsx` |
| Tes Mentalitas (30 soal rolling, anti-pola, kartu hasil PNG) | `LabView.tsx`, `lib/quiz.ts` |
| Gacha, Kamus 18 istilah, Kronik 5 era | `LabView.tsx` |
| Spotlight (Ctrl/⌘+K), Esc, dropdown portal kaca | `AppShell.tsx`, `Portals.tsx` |
| Tema Gelap/Terang/Kertas, ukuran huruf, Mode Aman | `AppProvider.tsx` (+ skrip anti-kilat tema di `layout.tsx`) |
| Ekspor/Impor JSON, Reset | `PengaturanView.tsx`, `lib/backup.ts` |
| Admin tersembunyi (ketuk footer 4×, 🔒) | tetap, menuju `/admin` |
| Admin CMS: CRUD pasal, QR & profil, tab Supabase | `/admin` — plus CRUD kamus & kronik, moderasi usulan, impor JSON |

Data dipindah **programatis** dari HTML asli (`scripts/extract-legacy.mjs`), bukan diketik ulang. Jumlah diverifikasi tes: 54 · 18 · 5 · 30 · 25 · 25.

## Penyimpanan: apa yang pindah ke Supabase

| Data | Dulu | Sekarang |
|---|---|---|
| Pasal, kamus, kronik, soal, template | `BASE_*` + `localStorage` (`quotes`) | tabel PostgreSQL |
| Pengaturan QR (teks, visibilitas) | `localStorage` | tabel `site_settings` |
| Gambar QRIS | base64 di `localStorage` | Supabase Storage (`site-assets`) |
| Favorit, tema, ukuran huruf, Mode Aman | `localStorage` | **tetap di perangkat pembaca** (preferensi pribadi). Kunci lama `kitabresbob_v543_state` dimigrasikan otomatis sekali. |

## Perubahan perilaku yang disengaja

1. **Login admin.** Versi asli menyimpan email/PIN di JavaScript klien (`admin@kitabresbob.id` / `resbob2026`, terlihat di layar) — siapa pun bisa membacanya. Diganti Supabase Auth + tabel `admins` + RLS. Kredensial lama **tidak berlaku**.
2. **Usulan pasal** dulu langsung masuk arsip lokal pengirim. Karena arsip kini dibagikan ke semua pengunjung, usulan masuk antrean dan tampil publik setelah admin menerbitkannya.
3. **Impor JSON di Pengaturan** memulihkan favorit saja. Pasal & QR hanya dapat diimpor admin (CMS → Supabase & Data), format cadangan v5.4.4 tetap diterima. Gambar QR base64 dari cadangan lama diabaikan (unggah ulang ke Storage).
4. **Reset Default** mereset preferensi & favorit lokal; konten server tidak ikut terhapus.
5. **Tab "Supabase & Schema"** di CMS menampilkan berkas migrasi sesungguhnya, bukan SQL contoh yang lebih sederhana.
6. Kanvas PNG digambar ulang setelah font web siap (sebelumnya bisa memakai font cadangan bila font belum termuat). Hitungan "Total Template" dan teks "25 template" kini dihitung dari data.

## Batasan yang perlu Anda ketahui

- **Belum diuji terhadap proyek Supabase sungguhan.** Yang sudah dibuktikan: SQL/RLS/seed di Postgres nyata (PGlite, termasuk kontrak kolom yang dipakai kode), build produksi, perilaku halaman lewat server produksi, 16 tes interaksi UI (jsdom), render 200 kombinasi canvas. Uji alur login → CRUD → unggah QR di proyek Anda memakai daftar periksa di `DEPLOYMENT.md`.
- Tidak diuji di browser sungguhan (tampilan piksel, gestur sentuh, Web Share). CSS dibawa apa adanya, jadi tampilan seharusnya identik.
- CMS belum punya UI untuk bank soal kuis dan template desain (data ada di database dan bisa diedit admin lewat Supabase Table Editor; RLS mengizinkan). Aplikasi asli juga tidak memilikinya.
- Form usulan belum punya rate limit (lihat saran di `DEPLOYMENT.md`).
