// Membuat (atau mempromosikan) user admin CMS.
// Pakai:  npm run admin:create -- email@domain.com "PasswordKuat123!"
// Butuh NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local (service role HANYA lokal).
import { createClient } from "@supabase/supabase-js";

const [email, password] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local terlebih dahulu.");
  process.exit(1);
}
if (!email || !password || password.length < 10) {
  console.error('Pakai: npm run admin:create -- email@domain.com "PasswordMinimal10Karakter"');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let userId;
const created = await sb.auth.admin.createUser({ email, password, email_confirm: true });
if (created.error) {
  if (!/already|registered|exists/i.test(created.error.message)) {
    console.error("Gagal membuat user:", created.error.message);
    process.exit(1);
  }
  const { data, error } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
  if (!userId) {
    console.error("User sudah ada tetapi tidak ditemukan di 1000 user pertama.");
    process.exit(1);
  }
  console.log("User sudah ada — dipromosikan menjadi admin (password tidak diubah).");
} else {
  userId = created.data.user.id;
  console.log("User dibuat.");
}

const { error } = await sb.from("admins").upsert({ user_id: userId });
if (error) {
  console.error("Gagal mendaftarkan admin (sudah menjalankan migrasi 0001_init.sql?):", error.message);
  process.exit(1);
}
console.log(`✓ ${email} sekarang admin CMS. Masuk di /admin/login`);
