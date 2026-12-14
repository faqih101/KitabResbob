import { describe, expect, it } from "vitest";
import seed from "@/data/seed.json";
import { getContent, seedContent } from "@/lib/content";

describe("data bawaan v5.4.4 (hasil ekstraksi dari HTML asli)", () => {
  it("jumlahnya sama dengan aplikasi asli", () => {
    expect(seed.quotes).toHaveLength(54);
    expect(seed.glossary).toHaveLength(18);
    expect(seed.timeline).toHaveLength(5);
    expect(seed.quiz).toHaveLength(30);
    expect(seed.wallpapers).toHaveLength(25);
    expect(seed.studio).toHaveLength(25);
  });

  it("ID pasal unik dan teks tidak kosong", () => {
    const ids = seed.quotes.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of seed.quotes) {
      expect(q.text.trim().length).toBeGreaterThanOrEqual(3);
      expect(q.text.length).toBeLessThanOrEqual(600);
      expect(q.pasal.length).toBeLessThanOrEqual(80);
    }
  });

  it("setiap soal kuis punya 4 opsi dengan tepat satu jawaban terbaik (s=4)", () => {
    for (const q of seed.quiz) {
      expect(q.opts).toHaveLength(4);
      expect(q.opts.filter((o) => o.s === 4)).toHaveLength(1);
    }
  });

  it("warna template berformat #RRGGBB (engine memakai akhiran alpha seperti acc+'44')", () => {
    const hex = /^#[0-9a-fA-F]{6}$/;
    for (const t of [...seed.wallpapers, ...seed.studio]) {
      for (const c of [t.swatch, t.fg, t.acc, ...t.bg]) expect(c).toMatch(hex);
    }
  });

  it("getContent() jatuh ke data bawaan bila Supabase belum dikonfigurasi", async () => {
    const c = await getContent();
    expect(c.source).toBe("seed");
    expect(c.quotes).toHaveLength(54);
    expect(c).toEqual(seedContent());
  });
});
