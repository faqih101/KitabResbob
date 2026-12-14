import { APP_VERSION } from "@/lib/constants";
import { backupSchema, type Backup } from "@/lib/validation";
import type { Quote, SiteSettings } from "@/types/content";

/** Format ekspor identik dengan v5.4.4: { version, exportedAt, quotes, favs, site }. */
export function buildBackup(quotes: Quote[], favs: number[], site: SiteSettings) {
  return { version: APP_VERSION, exportedAt: new Date().toISOString(), quotes, favs, site };
}

export function parseBackupText(text: string): { ok: true; data: Backup } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "File JSON tidak valid" };
  }
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: `Struktur cadangan tidak valid: ${first?.path.join(".") || "root"} — ${first?.message ?? ""}` };
  }
  return { ok: true, data: parsed.data };
}
