"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { firstIssue, suggestionSchema } from "@/lib/validation";

export type ActionResult = { ok: true } | { ok: false; error: string };

/**
 * Usulan pasal dari pengunjung. Masuk ke tabel quote_suggestions berstatus `pending`
 * (RLS mengizinkan INSERT anon hanya untuk status pending) dan baru tampil publik setelah disetujui admin.
 */
export async function submitSuggestion(input: unknown): Promise<ActionResult> {
  const honeypot = (input as { website?: unknown } | null)?.website;
  if (typeof honeypot === "string" && honeypot.length > 0) return { ok: true }; // bot: pura-pura sukses

  const parsed = suggestionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase belum dikonfigurasi di server ini." };

  const { pasal, source, tag, text, nsfw } = parsed.data;
  const sb = createSupabasePublicClient();
  const { error } = await sb.from("quote_suggestions").insert({ pasal, source, tag, text, nsfw, status: "pending" });
  if (error) return { ok: false, error: "Usulan gagal dikirim. Coba lagi sebentar." };
  return { ok: true };
}
