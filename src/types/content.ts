/** Nama field mengikuti data asli v5.4.4 (cat/def/desc/q/opts) agar logika UI tetap identik. */
export interface Quote {
  id: number;
  pasal: string;
  source: string;
  tags: string[];
  text: string;
  nsfw: boolean;
}

export interface GlossaryEntry {
  id?: number;
  term: string;
  cat: string;
  def: string;
}

export interface TimelineEvent {
  id?: number;
  era: string;
  title: string;
  desc: string;
}

export interface QuizOption {
  t: string;
  s: number;
}

export interface QuizQuestion {
  id: number;
  q: string;
  opts: QuizOption[];
}

export interface DesignTemplate {
  id: string;
  name: string;
  swatch: string;
  bg: [string, string];
  fg: string;
  acc: string;
  style: string;
}

export interface SiteSettings {
  qrVisible: boolean;
  qrHandle: string;
  qrTitle: string;
  qrMsg: string;
  /** URL publik gambar QRIS di Supabase Storage ("" = pakai placeholder bergaya). */
  qrImage: string;
}

export interface QuoteSuggestion {
  id: number;
  pasal: string;
  source: string;
  tag: string;
  text: string;
  nsfw: boolean;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface ContentBundle {
  quotes: Quote[];
  glossary: GlossaryEntry[];
  timeline: TimelineEvent[];
  quiz: QuizQuestion[];
  wallpapers: DesignTemplate[];
  studio: DesignTemplate[];
  site: SiteSettings;
  /** "supabase" = dibaca dari database; "seed" = fallback bawaan v5.4.4 (env belum diisi / tabel kosong). */
  source: "supabase" | "seed";
}

export type ViewId = "beranda" | "pasal" | "galeri" | "lab" | "pengaturan";
export type RatioId = "1:1" | "4:5" | "9:16" | "16:9";
export type FontId = "sm" | "md" | "lg";
export type ThemeId = "dark" | "light" | "paper";
