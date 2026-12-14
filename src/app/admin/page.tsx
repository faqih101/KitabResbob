import { readFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { mapSite } from "@/lib/content";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { GlossaryEntry, Quote, QuoteSuggestion, TimelineEvent } from "@/types/content";
import Link from "next/link";

type Row = Record<string, unknown>;

export default async function AdminPage() {
  if (!isSupabaseConfigured()) redirect("/admin/login");

  const sb = await createSupabaseServerClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect("/admin/login");
  const { data: isAdmin } = await sb.rpc("is_admin");

  if (isAdmin !== true) {
    return (
      <div className="mx-auto mt-[8vh] w-full max-w-[26rem]">
        <div className="liquid-card p-6">
          <h1 className="mt-0 text-[1.1rem] font-bold">Akses ditolak</h1>
          <p className="text-[0.85rem] leading-[1.55] text-text-2">Akun {auth.user.email} belum terdaftar sebagai admin. Tambahkan lewat <code>npm run admin:create</code>.</p>
          <LogoutButton />
        </div>
      </div>
    );
  }

  const [quotes, glossary, timeline, suggestions, site] = await Promise.all([
    sb.from("quotes").select("id,pasal,source,tags,text,nsfw").order("position").order("id"),
    sb.from("glossary").select("id,term,category,definition").order("position").order("id"),
    sb.from("timeline_events").select("id,era,title,description").order("position").order("id"),
    sb.from("quote_suggestions").select("*").order("created_at", { ascending: false }).limit(200),
    sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  let sql = "-- supabase/migrations/0001_init.sql tidak ditemukan di build ini.";
  try {
    sql = await readFile(path.join(process.cwd(), "supabase/migrations/0001_init.sql"), "utf8");
  } catch {
    /* tetap tampilkan petunjuk */
  }

  return (
    <div className="mx-auto w-full max-w-[56rem]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="m-0 text-[1.15rem] font-bold">Admin CMS · KitabResbob v5.4.4</h1>
          <div className="font-mono text-[0.76rem] text-text-2">{auth.user.email}</div>
        </div>
        <div className="flex gap-[0.4rem]">
          <Link href="/" className="btn-pill">
            ← Situs
          </Link>
          <LogoutButton />
        </div>
      </div>
      <AdminDashboard
        quotes={((quotes.data ?? []) as Row[]).map((r) => ({ id: Number(r.id), pasal: String(r.pasal), source: String(r.source), tags: (r.tags as string[]) ?? [], text: String(r.text), nsfw: Boolean(r.nsfw) })) as Quote[]}
        glossary={((glossary.data ?? []) as Row[]).map((r) => ({ id: Number(r.id), term: String(r.term), cat: String(r.category), def: String(r.definition) })) as GlossaryEntry[]}
        timeline={((timeline.data ?? []) as Row[]).map((r) => ({ id: Number(r.id), era: String(r.era), title: String(r.title), desc: String(r.description) })) as TimelineEvent[]}
        suggestions={(suggestions.data ?? []) as QuoteSuggestion[]}
        site={mapSite(site.data as Row | null)}
        sql={sql}
      />
    </div>
  );
}
