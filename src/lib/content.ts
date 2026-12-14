import "server-only";
import seed from "@/data/seed.json";
import { DEFAULT_SITE } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type {
  ContentBundle,
  DesignTemplate,
  GlossaryEntry,
  Quote,
  QuizQuestion,
  SiteSettings,
  TimelineEvent,
} from "@/types/content";

/** Data bawaan v5.4.4 (54 pasal, 18 istilah, 5 era, 30 soal, 25+25 template). */
export function seedContent(): ContentBundle {
  return {
    quotes: seed.quotes as Quote[],
    glossary: seed.glossary as GlossaryEntry[],
    timeline: seed.timeline as TimelineEvent[],
    quiz: seed.quiz as QuizQuestion[],
    wallpapers: seed.wallpapers as unknown as DesignTemplate[],
    studio: seed.studio as unknown as DesignTemplate[],
    site: { ...DEFAULT_SITE },
    source: "seed",
  };
}

type Row = Record<string, unknown>;

const toTemplate = (r: Row): DesignTemplate => ({
  id: String(r.id),
  name: String(r.name),
  swatch: String(r.swatch),
  bg: [String(r.bg_from), String(r.bg_to)],
  fg: String(r.fg),
  acc: String(r.acc),
  style: String(r.style),
});

export function mapSite(r: Row | null | undefined): SiteSettings {
  if (!r) return { ...DEFAULT_SITE };
  return {
    qrVisible: Boolean(r.qr_visible),
    qrHandle: String(r.qr_handle ?? ""),
    qrTitle: String(r.qr_title ?? DEFAULT_SITE.qrTitle),
    qrMsg: String(r.qr_message ?? ""),
    qrImage: String(r.qr_image_url ?? ""),
  };
}

/**
 * Membaca seluruh konten publik dari Supabase. Jika env belum diisi atau query gagal,
 * jatuh ke data bawaan agar situs tetap tampil (dan `next build` tetap berhasil).
 */
export async function getContent(): Promise<ContentBundle> {
  if (!isSupabaseConfigured()) return seedContent();
  try {
    const sb = createSupabasePublicClient();
    const [quotes, glossary, timeline, quiz, templates, site] = await Promise.all([
      sb.from("quotes").select("id,pasal,source,tags,text,nsfw").order("position").order("id"),
      sb.from("glossary").select("id,term,category,definition").order("position").order("id"),
      sb.from("timeline_events").select("id,era,title,description").order("position").order("id"),
      sb.from("quiz_questions").select("id,question,options").order("position").order("id"),
      sb.from("design_templates").select("id,kind,name,swatch,bg_from,bg_to,fg,acc,style").order("position"),
      sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    ]);

    const failed = [quotes, glossary, timeline, quiz, templates, site].find((r) => r.error);
    if (failed?.error || !quotes.data?.length) {
      console.warn("[content] Supabase tidak siap, memakai data bawaan:", failed?.error?.message ?? "tabel quotes kosong");
      return seedContent();
    }

    const fallback = seedContent();
    const tpl = (templates.data ?? []) as Row[];
    const wallpapers = tpl.filter((t) => t.kind === "wallpaper").map(toTemplate);
    const studio = tpl.filter((t) => t.kind === "studio").map(toTemplate);

    return {
      quotes: (quotes.data as Row[]).map((r) => ({
        id: Number(r.id),
        pasal: String(r.pasal),
        source: String(r.source),
        tags: (r.tags as string[]) ?? [],
        text: String(r.text),
        nsfw: Boolean(r.nsfw),
      })),
      glossary: (glossary.data as Row[]).map((r) => ({ id: Number(r.id), term: String(r.term), cat: String(r.category), def: String(r.definition) })),
      timeline: (timeline.data as Row[]).map((r) => ({ id: Number(r.id), era: String(r.era), title: String(r.title), desc: String(r.description) })),
      quiz: (quiz.data as Row[])
        .map((r) => ({ id: Number(r.id), q: String(r.question), opts: r.options as QuizQuestion["opts"] }))
        .filter((q) => Array.isArray(q.opts) && q.opts.length === 4),
      // Galeri & Studio butuh 25 template; jika tabel kosong, pakai bawaan.
      wallpapers: wallpapers.length ? wallpapers : fallback.wallpapers,
      studio: studio.length ? studio : fallback.studio,
      site: mapSite(site.data as Row | null),
      source: "supabase",
    };
  } catch (err) {
    console.warn("[content] Gagal membaca Supabase, memakai data bawaan:", err);
    return seedContent();
  }
}
