# Deployment — Supabase + Vercel

## 1. Siapkan Supabase

1. Buat proyek di <https://supabase.com/dashboard>.
2. **SQL Editor** → jalankan berurutan:
   1. isi `supabase/migrations/0001_init.sql` (tabel, RLS, bucket Storage `site-assets`)
   2. isi `supabase/seed.sql` (54 pasal, 18 istilah, 5 era, 30 soal, 50 template; aman dijalankan ulang)
3. **Authentication → Providers → Email**: matikan **"Allow new users to sign up"**. (Pengguna baru memang tidak otomatis admin, tetapi tidak ada alasan membiarkan pendaftaran publik.)
4. **Authentication → URL Configuration**: isi *Site URL* dengan domain Vercel Anda.
5. **Project Settings → API**: salin **Project URL** dan **anon public key**.

## 2. Buat akun admin

Di komputer Anda (service role key **jangan** dimasukkan ke Vercel):

```bash
cp .env.example .env.local
# isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY
npm run admin:create -- admin@domainanda.com "PasswordMinimal10Karakter!"
```

Script membuat user Supabase Auth dan mendaftarkannya di tabel `admins`. Hanya user di tabel itu yang lolos `is_admin()` (dipakai RLS dan server actions).

## 3. Deploy ke Vercel

1. Push proyek ke GitHub → **Vercel → Add New → Project** → pilih repo (framework Next.js terdeteksi otomatis).
2. **Environment Variables** (Production + Preview):

   | Nama | Nilai |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
   | `NEXT_PUBLIC_SITE_URL` | `https://domain-anda.vercel.app` (untuk sitemap/metadata) |

   ⚠️ Variabel `NEXT_PUBLIC_*` di-inline **saat build**: ubah nilainya → **Redeploy**.
   ⚠️ Jangan set `SUPABASE_SERVICE_ROLE_KEY` di Vercel.
3. Deploy. Build tetap berhasil walau database belum dimigrasi (halaman memakai data bawaan; log `[content] Supabase tidak siap`).

## 4. Daftar periksa setelah deploy

- [ ] `/` menampilkan 54 pasal (statistik "Total Pasal"), `/galeri` 25 wallpaper
- [ ] `/admin` → diarahkan ke `/admin/login`; login berhasil; user non-admin ditolak
- [ ] Tambah/edit/hapus pasal di CMS → langsung tampil di `/pasal` (revalidasi otomatis)
- [ ] Tab **QR Donasi** → unggah gambar → *Simpan* → kartu QR di Beranda berganti, "Simpan QR" mengunduh PNG
- [ ] Kirim usulan dari `/pasal` → muncul di CMS tab **Usulan** → *Terbitkan*
- [ ] Tampilan Baca (Aa), tema, Mode Aman, Ctrl/⌘+K, Mode Fokus, ekspor/impor JSON

## Keamanan — ringkasan

- **RLS aktif di semua tabel.** Publik: baca konten saja. Tulis: hanya `is_admin()`. Usulan: INSERT anon wajib `status='pending'`; baca/ubah hanya admin.
- **Dua lapis otorisasi CMS:** middleware memeriksa sesi (JWT divalidasi ke Auth server) + setiap server action memanggil `requireAdmin()`; RLS tetap menolak non-admin walau aksi dilewati.
- **Validasi** zod di server (panjang, tipe, URL gambar harus dari bucket proyek) + `CHECK` constraint di database.
- **Storage:** bucket publik hanya-baca; unggah/ubah/hapus khusus admin; batas 2 MB, hanya PNG/JPEG/WebP.
- **Secrets:** hanya anon key (publik, dilindungi RLS) yang ada di aplikasi. Service role hanya untuk script lokal.
- Header keamanan (HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy); `/admin` tidak di-cache dan `noindex`.
- **Disarankan tambahan:** form usulan memakai honeypot, tetapi belum ada rate limit. Untuk lalu lintas publik, aktifkan Vercel Firewall/rate limiting atau Cloudflare Turnstile.

## Pemecahan masalah

| Gejala | Penyebab / solusi |
|---|---|
| Situs menampilkan data bawaan walau database terisi | Env belum diisi saat build, atau migrasi belum dijalankan. Periksa log build; set env lalu Redeploy. |
| Login berhasil tapi "Akun ini bukan admin" | User belum ada di tabel `admins` → jalankan `npm run admin:create`. |
| Unggah QR ditolak | Belum login sebagai admin, atau bagian Storage di migrasi belum dijalankan. |
| "Simpan QR" gagal di Beranda | URL gambar bukan dari bucket publik Supabase (CORS diperlukan untuk menggambar ke kanvas). |
| Perubahan CMS tidak langsung tampil | Cache ISR maksimal 60 dtk; aksi CMS memanggil `revalidatePath` sehingga biasanya langsung. |
