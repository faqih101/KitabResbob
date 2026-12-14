import type { FontId, RatioId, SiteSettings, ViewId } from "@/types/content";

export const VIEWS: { id: ViewId; label: string; href: string }[] = [
  { id: "beranda", label: "Beranda", href: "/" },
  { id: "pasal", label: "Pasal", href: "/pasal" },
  { id: "galeri", label: "Galeri", href: "/galeri" },
  { id: "lab", label: "Lab", href: "/lab" },
  { id: "pengaturan", label: "Pengaturan", href: "/pengaturan" },
];

export const RATIO_DIMS: Record<RatioId, { w: number; h: number; cls: string }> = {
  "1:1": { w: 1080, h: 1080, cls: "r-1-1" },
  "4:5": { w: 1080, h: 1350, cls: "r-4-5" },
  "9:16": { w: 1080, h: 1920, cls: "r-9-16" },
  "16:9": { w: 1920, h: 1080, cls: "r-16-9" },
};
export const RATIOS = Object.keys(RATIO_DIMS) as RatioId[];

export const FONT_PX: Record<FontId, string> = { sm: "13.5px", md: "16px", lg: "18.5px" };

export const TAG_FILTERS = ["Semua", "Favorit", "Mentalitas", "Keuangan", "Relasi", "Realita", "Tongkrongan", "Karier"] as const;

export const DEFAULT_SITE: SiteSettings = {
  qrVisible: true,
  qrHandle: "@nicegang.archive",
  qrTitle: "Dukung Kreator KitabResbob",
  qrMsg: "Scan QRIS buat traktir kopi kreator biar arsip Nicegang terus menyala dan bebas iklan!",
  qrImage: "",
};

/** Preferensi pembaca (tema, font, mode aman, favorit) tetap di perangkat pengguna. */
export const PREFS_KEY = "kitabresbob_v544_prefs";
/** Kunci localStorage versi lama (v5.4.3/5.4.4 HTML) — dibaca sekali untuk migrasi favorit & preferensi. */
export const LEGACY_STORAGE_KEY = "kitabresbob_v543_state";

export const STORAGE_BUCKET = "site-assets";
export const APP_VERSION = "5.4.4";
