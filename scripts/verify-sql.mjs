// Menguji migrasi + seed + RLS di Postgres sungguhan (PGlite, WASM) dengan stub skema Supabase.
// Jalankan: npm run verify:sql
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const ok = (c, m) => { if (!c) { console.error("✗", m); process.exitCode = 1; } else console.log("✓", m); };
const fails = async (sql, m) => { try { await db.exec(sql); ok(false, m + " (seharusnya ditolak)"); } catch { ok(true, m); } };

// Stub minimal lingkungan Supabase
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated;
`);

await db.exec(fs.readFileSync("supabase/migrations/0001_init.sql", "utf8"));
await db.exec(fs.readFileSync("supabase/seed.sql", "utf8"));
await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated;
               grant select, insert, update, delete on storage.objects to authenticated;
               grant usage, select on all sequences in schema public to anon, authenticated;`);
// idempoten: seed kedua kali tidak boleh error / menggandakan data
await db.exec(fs.readFileSync("supabase/seed.sql", "utf8"));

const count = async (t, w = "") => Number((await db.query(`select count(*)::int c from public.${t} ${w}`)).rows[0].c);
ok((await count("quotes")) === 54, "seed: 54 pasal");
ok((await count("glossary")) === 18, "seed: 18 istilah kamus");
ok((await count("timeline_events")) === 5, "seed: 5 era kronik");
ok((await count("quiz_questions")) === 30, "seed: 30 soal kuis");
ok((await count("design_templates", "where kind='wallpaper'")) === 25, "seed: 25 template galeri");
ok((await count("design_templates", "where kind='studio'")) === 25, "seed: 25 template studio");
ok((await count("site_settings")) === 1, "seed: 1 baris site_settings");

const adminId = "11111111-1111-1111-1111-111111111111";
const userId = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users values ('${adminId}'), ('${userId}'); insert into public.admins values ('${adminId}');`);

// ── anon
await db.exec(`set role anon; reset "request.jwt.claim.sub"`);
ok((await count("quotes")) === 54, "anon: boleh membaca pasal");
await fails(`insert into public.quotes (pasal, text) values ('X', 'abc')`, "anon: tidak boleh menulis pasal");
// RLS pada UPDATE/DELETE tidak melempar error: baris yang tak diizinkan disaring (0 baris terdampak).
ok((await db.query(`update public.site_settings set qr_title = 'hack' returning id`)).rows.length === 0, "anon: tidak boleh ubah pengaturan (0 baris terdampak)");
ok((await db.query(`delete from public.quotes returning id`)).rows.length === 0, "anon: tidak boleh hapus pasal (0 baris terdampak)");
await db.exec(`insert into public.quote_suggestions (text, source, tag) values ('usulan dari pengunjung', 'TikTok', 'Realita')`);
ok(true, "anon: boleh mengirim usulan (pending)");
await fails(`insert into public.quote_suggestions (text, status) values ('curang', 'approved')`, "anon: tidak boleh kirim usulan berstatus approved");
ok((await count("quote_suggestions")) === 0, "anon: tidak bisa membaca daftar usulan (RLS)");
await fails(`insert into public.admins values ('${userId}')`, "anon: tidak boleh menambah admin");

// ── user biasa (login tapi bukan admin)
await db.exec(`reset role; set role authenticated; set "request.jwt.claim.sub" = '${userId}'`);
await fails(`select public.admin_resync_quotes_seq()`, "user non-admin: tidak boleh memanggil admin_resync_quotes_seq");
await fails(`insert into public.quotes (pasal, text) values ('X', 'abc')`, "user non-admin: tidak boleh menulis pasal");
await fails(`insert into storage.objects (bucket_id, name) values ('site-assets', 'x.png')`, "user non-admin: tidak boleh upload ke bucket");
await fails(`insert into public.admins values ('${userId}')`, "user non-admin: tidak bisa mengangkat diri jadi admin");
ok((await db.query(`select public.is_admin() a`)).rows[0].a === false, "is_admin() = false untuk user biasa");

// ── admin
await db.exec(`reset role; set role authenticated; set "request.jwt.claim.sub" = '${adminId}'`);
ok((await db.query(`select public.is_admin() a`)).rows[0].a === true, "is_admin() = true untuk admin");
await db.exec(`insert into public.quotes (pasal, text, tags, position) values ('Pasal Uji', 'kutipan uji coba', array['Realita'], 0)`);
await db.exec(`update public.quotes set nsfw = true where pasal = 'Pasal Uji'`);
await db.exec(`update public.site_settings set qr_title = 'Judul Baru'`);
await db.exec(`insert into storage.objects (bucket_id, name) values ('site-assets', 'qris.jpg')`);
ok((await count("quote_suggestions")) === 1, "admin: bisa membaca usulan");
await db.exec(`delete from public.quotes where pasal = 'Pasal Uji'`);
ok((await count("quotes")) === 54, "admin: CRUD pasal berfungsi");
await db.exec(`insert into public.quotes (id, pasal, text) overriding system value values (500, 'Impor', 'hasil impor id besar')`);
await db.exec(`select public.admin_resync_quotes_seq()`);
await db.exec(`insert into public.quotes (pasal, text) values ('Setelah impor', 'tidak bentrok primary key')`);
ok(true, "admin: resync sequence setelah impor ID eksplisit");
ok((await db.query(`select qr_title from public.site_settings`)).rows[0].qr_title === "Judul Baru", "admin: ubah pengaturan berfungsi; perubahan anon tadi tidak berlaku");

// ── kontrak kolom: bentuk query yang dipakai src/lib/content.ts & src/app/admin/actions.ts
await db.exec(`reset role; set role anon; reset "request.jwt.claim.sub"`);
for (const q of [
  `select id,pasal,source,tags,text,nsfw from public.quotes order by position, id`,
  `select id,term,category,definition from public.glossary order by position, id`,
  `select id,era,title,description from public.timeline_events order by position, id`,
  `select id,question,options from public.quiz_questions order by position, id`,
  `select id,kind,name,swatch,bg_from,bg_to,fg,acc,style from public.design_templates order by position`,
  `select qr_visible,qr_handle,qr_title,qr_message,qr_image_url from public.site_settings where id = 1`,
]) { try { await db.query(q); ok(true, "kontrak baca: " + q.slice(0, 60)); } catch (e) { ok(false, "kontrak baca gagal: " + e.message); } }
await db.exec(`reset role; set role authenticated; set "request.jwt.claim.sub" = '${adminId}'`);
for (const q of [
  `insert into public.quotes (pasal,source,tags,text,nsfw,position) values ('Uji','Src',array['A','B'],'isi uji',false,-1)`,
  `insert into public.glossary (term,category,definition,position) values ('Uji','Cat','definisi uji',99)`,
  `insert into public.timeline_events (era,title,description,position) values ('2027','Uji','deskripsi uji',99)`,
  `insert into public.site_settings (id,qr_visible,qr_handle,qr_title,qr_message,qr_image_url) values (1,true,'@x','T','M','') on conflict (id) do update set qr_visible=excluded.qr_visible, qr_handle=excluded.qr_handle, qr_title=excluded.qr_title, qr_message=excluded.qr_message, qr_image_url=excluded.qr_image_url`,
  `update public.quote_suggestions set status = 'approved' where id = 1`,
  `select * from public.quote_suggestions order by created_at desc limit 200`,
]) { try { await db.exec(q); ok(true, "kontrak tulis: " + q.slice(0, 60)); } catch (e) { ok(false, "kontrak tulis gagal: " + e.message); } }
await db.exec(`delete from public.quotes where pasal='Uji'; delete from public.glossary where term='Uji'; delete from public.timeline_events where title='Uji'`);

// ── constraint validasi
await fails(`insert into public.quotes (pasal, text) values ('', 'abc')`, "constraint: pasal kosong ditolak");
await fails(`insert into public.quotes (pasal, text) values ('P', repeat('x', 601))`, "constraint: teks > 600 karakter ditolak");
await fails(`update public.site_settings set qr_image_url = 'javascript:alert(1)'`, "constraint: qr_image_url non-https ditolak");
await fails(`insert into public.design_templates values ('x','studio','n','red','#000000','#000000','#000000','#000000','s',1)`, "constraint: warna non-hex ditolak");

await db.exec("reset role");
console.log(process.exitCode ? "\nSQL GAGAL" : "\nSemua pemeriksaan SQL lulus.");
