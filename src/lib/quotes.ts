import type { GlossaryEntry, Quote } from "@/types/content";

export function filterPasal(quotes: Quote[], favs: number[], tag: string, query: string): Quote[] {
  const q = query.toLowerCase().trim();
  return quotes.filter((item) => {
    if (tag === "Favorit" && !favs.includes(item.id)) return false;
    if (tag !== "Semua" && tag !== "Favorit" && !(item.tags || []).includes(tag)) return false;
    if (q) {
      const hay = `${item.pasal} ${item.source} ${(item.tags || []).join(" ")} ${item.text}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** 3 pasal pilihan di Beranda: indeks 0, 25 (atau 1), 30 (atau 2) — sama seperti v5.4.4. */
export function pickHighlights(quotes: Quote[]): Quote[] {
  return [quotes[0], quotes[25] || quotes[1], quotes[30] || quotes[2]].filter(Boolean);
}

export function searchSpotlight(quotes: Quote[], query: string): Quote[] {
  const q = query.toLowerCase().trim();
  return quotes
    .filter((x) => !q || `${x.pasal} ${x.text} ${x.source} ${(x.tags || []).join(" ")}`.toLowerCase().includes(q))
    .slice(0, 12);
}

export function searchPortalQuotes(quotes: Quote[], query: string): Quote[] {
  const f = query.toLowerCase().trim();
  return quotes.filter((q) => !f || `${q.pasal} ${q.text}`.toLowerCase().includes(f));
}

export function filterGlossary(list: GlossaryEntry[], query: string): GlossaryEntry[] {
  const f = query.toLowerCase().trim();
  return list.filter((g) => !f || `${g.term} ${g.cat} ${g.def}`.toLowerCase().includes(f));
}

export const quoteShareText = (q: Pick<Quote, "text" | "pasal">) => `“${q.text}” — ${q.pasal} · KitabResbob`;
