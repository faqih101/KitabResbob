import { describe, expect, it } from "vitest";
import seed from "@/data/seed.json";
import { buildBackup, parseBackupText } from "@/lib/backup";
import { DEFAULT_SITE } from "@/lib/constants";
import { filterGlossary, filterPasal, pickHighlights, searchPortalQuotes, searchSpotlight } from "@/lib/quotes";
import { isAllowedQrUrl, parseTags, quoteSchema, siteSchema, suggestionSchema } from "@/lib/validation";
import type { Quote } from "@/types/content";

const quotes = seed.quotes as Quote[];

describe("filter & pencarian", () => {
  it("filter tag, favorit, dan kata kunci bekerja seperti v5.4.4", () => {
    expect(filterPasal(quotes, [], "Semua", "")).toHaveLength(54);
    expect(filterPasal(quotes, [1, 2], "Favorit", "").map((q) => q.id)).toEqual([1, 2]);
    expect(filterPasal(quotes, [], "Relasi", "").every((q) => q.tags.includes("Relasi"))).toBe(true);
    expect(filterPasal(quotes, [], "Semua", "KUBURAN").length).toBeGreaterThan(0);
    expect(filterPasal(quotes, [], "Semua", "zzzz-tidak-ada")).toHaveLength(0);
  });

  it("3 pasal pilihan Beranda = indeks 0, 25, 30", () => {
    expect(pickHighlights(quotes).map((q) => q.id)).toEqual([quotes[0].id, quotes[25].id, quotes[30].id]);
    expect(pickHighlights(quotes.slice(0, 3)).map((q) => q.id)).toEqual([1, 2, 3]);
  });

  it("spotlight dibatasi 12 hasil; portal & kamus memfilter", () => {
    expect(searchSpotlight(quotes, "")).toHaveLength(12);
    expect(searchPortalQuotes(quotes, "pasal 1 ayat 1").length).toBeGreaterThan(0);
    expect(filterGlossary(seed.glossary, "nicegang").length).toBeGreaterThan(0);
  });
});

describe("validasi (zod)", () => {
  it("pasal: menolak kosong/terlalu panjang, memangkas spasi", () => {
    const ok = quoteSchema.safeParse({ pasal: "  Pasal 99 ", source: "X", tags: ["A"], text: " isi kutipan ", nsfw: false });
    expect(ok.success && ok.data.pasal).toBe("Pasal 99");
    expect(quoteSchema.safeParse({ pasal: "", source: "X", tags: ["A"], text: "abc", nsfw: false }).success).toBe(false);
    expect(quoteSchema.safeParse({ pasal: "P", source: "X", tags: ["A"], text: "x".repeat(601), nsfw: false }).success).toBe(false);
    expect(quoteSchema.safeParse({ pasal: "P", source: "X", tags: [], text: "abc", nsfw: false }).success).toBe(false);
  });

  it("usulan pengunjung: honeypot harus kosong", () => {
    const base = { pasal: "", source: "Komunitas", tag: "Mentalitas", text: "usulan sah", nsfw: false };
    expect(suggestionSchema.safeParse(base).success).toBe(true);
    expect(suggestionSchema.safeParse({ ...base, website: "http://spam" }).success).toBe(false);
  });

  it("parseTags: koma, tanpa duplikat, maks 8", () => {
    expect(parseTags(" Realita, realita ,Relasi,, ")).toEqual(["Realita", "Relasi"]);
    expect(parseTags("a,b,c,d,e,f,g,h,i,j")).toHaveLength(8);
  });

  it("URL QRIS: hanya kosong atau bucket Supabase proyek (env kosong → hanya kosong)", () => {
    expect(isAllowedQrUrl("")).toBe(true);
    expect(isAllowedQrUrl("https://evil.example/qr.png")).toBe(false);
    expect(isAllowedQrUrl("javascript:alert(1)")).toBe(false);
    expect(siteSchema.safeParse({ ...DEFAULT_SITE, qrImage: "https://evil.example/qr.png" }).success).toBe(false);
    expect(siteSchema.safeParse(DEFAULT_SITE).success).toBe(true);
  });
});

describe("cadangan JSON", () => {
  it("ekspor → impor round-trip, dan menerima format ekspor v5.4.4 asli (qrImage base64)", () => {
    const text = JSON.stringify(buildBackup(quotes, [1, 5], DEFAULT_SITE));
    const res = parseBackupText(text);
    expect(res.ok && res.data.quotes).toHaveLength(54);
    expect(res.ok && res.data.favs).toEqual([1, 5]);

    const legacy = JSON.stringify({ version: "5.4.4", exportedAt: "2026-01-01T00:00:00Z", quotes: quotes.slice(0, 2), favs: [], site: { ...DEFAULT_SITE, qrImage: "data:image/jpeg;base64,/9j/4AAQ" } });
    expect(parseBackupText(legacy).ok).toBe(true);
  });

  it("menolak JSON rusak dan struktur salah", () => {
    expect(parseBackupText("{bukan json").ok).toBe(false);
    expect(parseBackupText(JSON.stringify({ quotes: [{ id: "x" }] })).ok).toBe(false);
    expect(parseBackupText(JSON.stringify({ favs: ["a"] })).ok).toBe(false);
  });
});
