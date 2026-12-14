"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { backupSchema, firstIssue, glossarySchema, isAllowedQrUrl, quoteSchema, siteSchema, timelineSchema } from "@/lib/validation";

export type Result = { ok: true; message?: string } | { ok: false; error: string };

class AdminError extends Error {}

type Sb = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/**
 * Setiap aksi CMS melewati gerbang ini: sesi valid (JWT diverifikasi ke Auth server) DAN user terdaftar di tabel `admins`.
 * Selain itu, RLS di database tetap menolak penulisan oleh non-admin — dua lapis pertahanan.
 */
async function requireAdmin(): Promise<Sb> {
  if (!isSupabaseConfigured()) throw new AdminError("Supabase belum dikonfigurasi di server ini.");
  const sb = await createSupabaseServerClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new AdminError("Sesi berakhir. Silakan masuk kembali.");
  const { data: isAdmin, error } = await sb.rpc("is_admin");
  if (error || isAdmin !== true) throw new AdminError("Akun ini bukan admin.");
  return sb;
}

async function guard(fn: (sb: Sb) => Promise<Result | void>): Promise<Result> {
  try {
    const sb = await requireAdmin();
    const res = await fn(sb);
    if (res && !res.ok) return res;
    revalidatePath("/", "layout");
    revalidatePath("/admin");
    return res ?? { ok: true };
  } catch (e) {
    if (e instanceof AdminError) return { ok: false, error: e.message };
    console.error("[admin action]", e);
    return { ok: false, error: "Terjadi kesalahan di server. Coba lagi." };
  }
}

const fail = (error: string): Result => ({ ok: false, error });
const idSchema = z.number().int().positive();

async function edgePosition(sb: Sb, table: string, dir: "min" | "max"): Promise<number> {
  const { data } = await sb.from(table).select("position").order("position", { ascending: dir === "min" }).limit(1);
  const cur = (data?.[0]?.position as number | undefined) ?? 0;
  return dir === "min" ? cur - 1 : cur + 1;
}

/* ── Autentikasi ─────────────────────────────────────────────────────────── */

export async function loginAction(input: unknown): Promise<Result> {
  const parsed = z.object({ email: z.string().trim().email("Email tidak valid").max(200), password: z.string().min(1, "Password wajib diisi").max(200) }).safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Data tidak valid");
  if (!isSupabaseConfigured()) return fail("Supabase belum dikonfigurasi di server ini.");

  const sb = await createSupabaseServerClient();
  const { error } = await sb.auth.signInWithPassword(parsed.data);
  if (error) return fail("Email atau password salah");

  const { data: isAdmin } = await sb.rpc("is_admin");
  if (isAdmin !== true) {
    await sb.auth.signOut();
    return fail("Akun ini bukan admin");
  }
  return { ok: true };
}

export async function logoutAction(): Promise<Result> {
  if (!isSupabaseConfigured()) return { ok: true };
  const sb = await createSupabaseServerClient();
  await sb.auth.signOut();
  return { ok: true };
}

/* ── Pasal ───────────────────────────────────────────────────────────────── */

export async function saveQuote(input: unknown): Promise<Result> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { id, ...row } = parsed.data;
  return guard(async (sb) => {
    if (id) {
      const { error } = await sb.from("quotes").update(row).eq("id", id);
      if (error) return fail("Gagal menyimpan pasal.");
    } else {
      // Pasal baru tampil paling awal, seperti `unshift` di v5.4.4.
      const position = await edgePosition(sb, "quotes", "min");
      const { error } = await sb.from("quotes").insert({ ...row, position });
      if (error) return fail("Gagal menambah pasal.");
    }
  });
}

export async function deleteQuote(id: unknown): Promise<Result> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return fail("ID tidak valid");
  return guard(async (sb) => {
    const { count } = await sb.from("quotes").select("id", { count: "exact", head: true });
    if ((count ?? 0) <= 1) return fail("Minimal harus ada 1 pasal di arsip.");
    const { error } = await sb.from("quotes").delete().eq("id", parsed.data);
    if (error) return fail("Gagal menghapus pasal.");
  });
}

/* ── Kamus & Kronik ──────────────────────────────────────────────────────── */

export async function saveGlossary(input: unknown): Promise<Result> {
  const parsed = glossarySchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { id, term, cat, def } = parsed.data;
  return guard(async (sb) => {
    const row = { term, category: cat, definition: def };
    const { error } = id
      ? await sb.from("glossary").update(row).eq("id", id)
      : await sb.from("glossary").insert({ ...row, position: await edgePosition(sb, "glossary", "max") });
    if (error) return fail(error.code === "23505" ? "Istilah itu sudah ada." : "Gagal menyimpan istilah.");
  });
}

export async function deleteGlossary(id: unknown): Promise<Result> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return fail("ID tidak valid");
  return guard(async (sb) => {
    const { error } = await sb.from("glossary").delete().eq("id", parsed.data);
    if (error) return fail("Gagal menghapus istilah.");
  });
}

export async function saveTimeline(input: unknown): Promise<Result> {
  const parsed = timelineSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { id, era, title, desc } = parsed.data;
  return guard(async (sb) => {
    const row = { era, title, description: desc };
    const { error } = id
      ? await sb.from("timeline_events").update(row).eq("id", id)
      : await sb.from("timeline_events").insert({ ...row, position: await edgePosition(sb, "timeline_events", "max") });
    if (error) return fail(error.code === "23505" ? "Era dengan judul itu sudah ada." : "Gagal menyimpan era.");
  });
}

export async function deleteTimeline(id: unknown): Promise<Result> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return fail("ID tidak valid");
  return guard(async (sb) => {
    const { error } = await sb.from("timeline_events").delete().eq("id", parsed.data);
    if (error) return fail("Gagal menghapus era.");
  });
}

/* ── Pengaturan situs & QR donasi ────────────────────────────────────────── */

export async function saveSiteSettings(input: unknown): Promise<Result> {
  const parsed = siteSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const s = parsed.data;
  return guard(async (sb) => {
    const { error } = await sb.from("site_settings").upsert({
      id: 1,
      qr_visible: s.qrVisible,
      qr_handle: s.qrHandle,
      qr_title: s.qrTitle,
      qr_message: s.qrMsg,
      qr_image_url: s.qrImage,
    });
    if (error) return fail("Gagal menyimpan pengaturan.");
  });
}

/* ── Usulan pengunjung ───────────────────────────────────────────────────── */

export async function reviewSuggestion(id: unknown, decision: unknown): Promise<Result> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success || (decision !== "approve" && decision !== "reject")) return fail("Permintaan tidak valid");
  return guard(async (sb) => {
    const { data: sug, error: readErr } = await sb.from("quote_suggestions").select("*").eq("id", parsedId.data).eq("status", "pending").maybeSingle();
    if (readErr || !sug) return fail("Usulan tidak ditemukan atau sudah diproses.");

    if (decision === "approve") {
      const { count } = await sb.from("quotes").select("id", { count: "exact", head: true });
      const position = await edgePosition(sb, "quotes", "min");
      const { error } = await sb.from("quotes").insert({
        pasal: sug.pasal?.trim() || `Pasal ${(count ?? 0) + 1}`,
        source: sug.source,
        tags: [sug.tag],
        text: sug.text,
        nsfw: sug.nsfw,
        position,
      });
      if (error) return fail("Gagal menerbitkan usulan.");
    }
    const { error } = await sb.from("quote_suggestions").update({ status: decision === "approve" ? "approved" : "rejected" }).eq("id", parsedId.data);
    if (error) return fail("Gagal memperbarui status usulan.");
  });
}

export async function deleteSuggestion(id: unknown): Promise<Result> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return fail("ID tidak valid");
  return guard(async (sb) => {
    const { error } = await sb.from("quote_suggestions").delete().eq("id", parsed.data);
    if (error) return fail("Gagal menghapus usulan.");
  });
}

/* ── Impor cadangan JSON (pasal + pengaturan QR) ─────────────────────────── */

export async function importBackup(input: unknown): Promise<Result> {
  const parsed = backupSchema.safeParse(input);
  if (!parsed.success) return fail(`Berkas tidak valid: ${firstIssue(parsed.error)}`);
  const { quotes, site } = parsed.data;
  if (!quotes?.length && !site) return fail("Berkas tidak berisi pasal atau pengaturan situs.");

  return guard(async (sb) => {
    if (quotes?.length) {
      const rows = quotes.map((q, i) => ({ id: q.id, pasal: q.pasal, source: q.source, tags: q.tags, text: q.text, nsfw: q.nsfw, position: i + 1 }));
      const { error } = await sb.from("quotes").upsert(rows, { onConflict: "id" });
      if (error) return fail("Gagal mengimpor pasal.");
      await sb.rpc("admin_resync_quotes_seq");
    }
    if (site) {
      const patch: Record<string, unknown> = { id: 1 };
      if (typeof site.qrVisible === "boolean") patch.qr_visible = site.qrVisible;
      if (site.qrHandle !== undefined) patch.qr_handle = site.qrHandle.trim();
      if (site.qrTitle?.trim()) patch.qr_title = site.qrTitle.trim();
      if (site.qrMsg !== undefined) patch.qr_message = site.qrMsg.trim();
      // Gambar base64 dari v5.4.4 tidak diimpor; hanya URL bucket yang valid.
      if (site.qrImage !== undefined && isAllowedQrUrl(site.qrImage)) patch.qr_image_url = site.qrImage;
      const { error } = await sb.from("site_settings").upsert(patch);
      if (error) return fail("Gagal mengimpor pengaturan situs.");
    }
    return { ok: true, message: `Impor selesai${quotes?.length ? `: ${quotes.length} pasal` : ""}${site ? " + pengaturan situs" : ""}` };
  });
}
