import { z } from "zod";
import { supabaseUrl } from "@/lib/supabase/env";
import { STORAGE_BUCKET } from "@/lib/constants";

const str = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, { message: min === 1 ? "tidak boleh kosong" : `minimal ${min} karakter` })
    .max(max, { message: `maksimal ${max} karakter` });

const FIELD_LABELS: Record<string, string> = {
  pasal: "Label pasal",
  source: "Sumber",
  tag: "Tag",
  tags: "Tag",
  text: "Teks sabda",
  term: "Istilah",
  cat: "Kategori",
  def: "Definisi",
  era: "Era",
  title: "Judul",
  desc: "Deskripsi",
  qrTitle: "Judul kartu donasi",
  qrHandle: "Handle kreator",
  qrMsg: "Pesan donasi",
  qrImage: "Gambar QRIS",
};

/** Pesan galat pertama dalam bahasa Indonesia, mis. "Teks sabda: minimal 3 karakter". */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Data tidak valid";
  const key = String(issue.path[0] ?? "");
  const label = FIELD_LABELS[key];
  return label ? `${label}: ${issue.message}` : issue.message;
}

export const quoteSchema = z.object({
  id: z.number().int().positive().optional(),
  pasal: str(1, 80),
  source: str(1, 60),
  tags: z.array(str(1, 40)).min(1).max(8),
  text: str(3, 600),
  nsfw: z.boolean(),
});
export type QuoteInput = z.infer<typeof quoteSchema>;

export const suggestionSchema = z.object({
  pasal: z.string().trim().max(80),
  source: str(1, 60),
  tag: str(1, 40),
  text: str(3, 600),
  nsfw: z.boolean(),
  /** Honeypot anti-bot: harus kosong. */
  website: z.string().max(0).optional(),
});
export type SuggestionInput = z.infer<typeof suggestionSchema>;

export const glossarySchema = z.object({
  id: z.number().int().positive().optional(),
  term: str(1, 80),
  cat: str(1, 40),
  def: str(3, 500),
});

export const timelineSchema = z.object({
  id: z.number().int().positive().optional(),
  era: str(1, 40),
  title: str(1, 120),
  desc: str(3, 700),
});

/** Gambar QRIS hanya boleh berasal dari bucket publik proyek Supabase ini (atau kosong). */
export function isAllowedQrUrl(url: string): boolean {
  if (url === "") return true;
  if (!supabaseUrl) return false;
  return url.startsWith(`${supabaseUrl}/storage/v1/object/public/${STORAGE_BUCKET}/`);
}

export const siteSchema = z.object({
  qrVisible: z.boolean(),
  qrHandle: z.string().trim().max(60),
  qrTitle: str(1, 80),
  qrMsg: z.string().trim().max(300),
  qrImage: z.string().max(600).refine(isAllowedQrUrl, "URL gambar harus dari bucket site-assets Supabase"),
});

/** Format berkas cadangan JSON — kompatibel dengan ekspor v5.4.4 asli. */
export const backupSchema = z.object({
  version: z.string().optional(),
  exportedAt: z.string().optional(),
  quotes: z
    .array(
      z.object({
        id: z.number().int().positive(),
        pasal: str(1, 80),
        source: str(1, 60),
        tags: z.array(str(1, 40)).max(8).default([]),
        text: str(3, 600),
        nsfw: z.boolean().default(false),
      }),
    )
    .max(2000)
    .optional(),
  favs: z.array(z.number().int().positive()).max(5000).optional(),
  site: z
    .object({
      qrVisible: z.boolean().optional(),
      qrHandle: z.string().max(60).optional(),
      qrTitle: z.string().max(80).optional(),
      qrMsg: z.string().max(300).optional(),
      qrImage: z.string().max(600).optional(),
    })
    .optional(),
});
export type Backup = z.infer<typeof backupSchema>;

/** "Mentalitas, Realita" → ["Mentalitas","Realita"] (maks. 8, tanpa duplikat). */
export function parseTags(input: string): string[] {
  const out: string[] = [];
  for (const raw of input.split(",")) {
    const t = raw.trim();
    if (t && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
  }
  return out.slice(0, 8);
}
