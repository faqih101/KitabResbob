"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  deleteGlossary,
  deleteQuote,
  deleteSuggestion,
  deleteTimeline,
  importBackup,
  reviewSuggestion,
  saveGlossary,
  saveQuote,
  saveSiteSettings,
  saveTimeline,
  type Result,
} from "@/app/admin/actions";
import { buildBackup } from "@/lib/backup";
import { copyToClipboard, downloadJson } from "@/lib/browser";
import { STORAGE_BUCKET } from "@/lib/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { parseTags } from "@/lib/validation";
import type { GlossaryEntry, Quote, QuoteSuggestion, SiteSettings, TimelineEvent } from "@/types/content";

interface Props {
  quotes: Quote[];
  glossary: GlossaryEntry[];
  timeline: TimelineEvent[];
  suggestions: QuoteSuggestion[];
  site: SiteSettings;
  sql: string;
}

type Tab = "quotes" | "kamus" | "usulan" | "qr" | "data";

const ROW = "flex items-center justify-between gap-[0.6rem] rounded-[0.75rem] border border-[var(--glass-border)] bg-[var(--glass-card)] px-3 py-[0.6rem]";
const SMALL = { padding: "0.3rem 0.6rem", fontSize: "0.74rem" } as const;

export function AdminDashboard({ quotes, glossary, timeline, suggestions, site, sql }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("quotes");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const pending = suggestions.filter((s) => s.status === "pending");

  /** Menjalankan server action, menampilkan hasilnya, dan menyegarkan data server. */
  async function run(fn: () => Promise<Result>, okText: string): Promise<boolean> {
    setBusy(true);
    setMsg(null);
    const r = await fn();
    setBusy(false);
    if (r.ok) {
      setMsg({ ok: true, text: r.message ?? okText });
      router.refresh();
    } else setMsg({ ok: false, text: r.error });
    return r.ok;
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "quotes", label: "Kelola Pasal (CRUD)" },
    { id: "kamus", label: "Kamus & Kronik" },
    { id: "usulan", label: `Usulan (${pending.length})` },
    { id: "qr", label: "QR Donasi & Profil" },
    { id: "data", label: "Supabase & Data" },
  ];

  return (
    <div className="liquid-card p-5">
      <div className="mb-[0.9rem] flex flex-wrap gap-[0.4rem]" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "btn-primary" : "btn-pill"} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {msg && (
        <div role="status" className="mb-3 rounded-[0.7rem] border border-[var(--glass-border)] px-3 py-2 text-[0.84rem]" style={{ color: msg.ok ? "inherit" : "#fb7185" }}>
          {msg.ok ? "✓ " : "✗ "}
          {msg.text}
        </div>
      )}

      {tab === "quotes" && <QuotesTab quotes={quotes} busy={busy} run={run} />}
      {tab === "kamus" && <KamusTab glossary={glossary} timeline={timeline} busy={busy} run={run} />}
      {tab === "usulan" && <UsulanTab suggestions={suggestions} busy={busy} run={run} />}
      {tab === "qr" && <QrTab site={site} busy={busy} run={run} setMsg={setMsg} />}
      {tab === "data" && <DataTab quotes={quotes} site={site} sql={sql} busy={busy} run={run} setMsg={setMsg} />}
    </div>
  );
}

type Run = (fn: () => Promise<Result>, okText: string) => Promise<boolean>;

/* ───────── Kelola Pasal ───────── */
function QuotesTab({ quotes, busy, run }: { quotes: Quote[]; busy: boolean; run: Run }) {
  const [q, setQ] = useState("");
  const [form, setForm] = useState<{ id?: number; pasal: string; source: string; tags: string; text: string; nsfw: boolean } | null>(null);
  const list = quotes.filter((x) => !q || `${x.pasal} ${x.text}`.toLowerCase().includes(q.toLowerCase()));

  const openForm = (x?: Quote) =>
    setForm(x ? { id: x.id, pasal: x.pasal, source: x.source, tags: x.tags.join(", "), text: x.text, nsfw: x.nsfw } : { pasal: "", source: "ResbobPedia", tags: "Mentalitas", text: "", nsfw: false });

  return (
    <div>
      <div className="mb-[0.65rem] flex flex-wrap gap-2">
        <input className="form-input flex-1" placeholder="Cari pasal untuk edit/hapus..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pasal" />
        <button className="btn-primary" onClick={() => openForm()}>
          + Tambah Pasal
        </button>
      </div>

      {form && (
        <div className="mb-3 rounded-[0.85rem] border border-[var(--glass-border)] bg-[var(--glass-card)] p-[0.85rem]">
          <div className="mb-2 grid grid-cols-1 gap-[0.45rem] sm:grid-cols-3">
            <input className="form-input" placeholder="Pasal / Label" value={form.pasal} maxLength={80} onChange={(e) => setForm({ ...form, pasal: e.target.value })} />
            <input className="form-input" placeholder="Sumber" value={form.source} maxLength={60} onChange={(e) => setForm({ ...form, source: e.target.value })} />
            <input className="form-input" placeholder="Tag (pisahkan koma)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <textarea className="form-textarea mb-2" placeholder="Isi kutipan..." value={form.text} maxLength={600} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-[0.4rem] text-[0.82rem]">
              <input type="checkbox" checked={form.nsfw} onChange={(e) => setForm({ ...form, nsfw: e.target.checked })} /> 18+
            </label>
            <div className="flex gap-[0.4rem]">
              <button className="btn-pill" onClick={() => setForm(null)}>
                Batal
              </button>
              <button
                className="btn-primary"
                disabled={busy}
                onClick={async () => {
                  const ok = await run(() => saveQuote({ id: form.id, pasal: form.pasal, source: form.source, tags: parseTags(form.tags), text: form.text, nsfw: form.nsfw }), "Pasal disimpan");
                  if (ok) setForm(null);
                }}
              >
                Simpan Pasal
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex max-h-[24rem] flex-col gap-[0.45rem] overflow-y-auto">
        {list.map((x) => (
          <div key={x.id} className={ROW}>
            <div className="min-w-0">
              <div className="font-mono text-[0.74rem] font-semibold text-text-2">
                {x.pasal} · {x.source}
              </div>
              <div className="overflow-hidden text-ellipsis whitespace-nowrap text-[0.84rem]">{x.text}</div>
            </div>
            <div className="flex shrink-0 gap-[0.35rem]">
              <button className="btn-pill" style={SMALL} onClick={() => openForm(x)}>
                Edit
              </button>
              <button
                className="btn-pill btn-danger"
                style={SMALL}
                disabled={busy}
                onClick={() => {
                  if (confirm(`Hapus "${x.pasal}"?`)) run(() => deleteQuote(x.id), "Pasal dihapus");
                }}
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
        {!list.length && <div className="p-4 text-center text-[0.84rem] text-text-2">Tidak ada pasal yang cocok.</div>}
      </div>
    </div>
  );
}

/* ───────── Kamus & Kronik ───────── */
function KamusTab({ glossary, timeline, busy, run }: { glossary: GlossaryEntry[]; timeline: TimelineEvent[]; busy: boolean; run: Run }) {
  const [g, setG] = useState<GlossaryEntry | null>(null);
  const [t, setT] = useState<TimelineEvent | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="m-0 text-[0.98rem]">Kamus Nicegang ({glossary.length})</h3>
          <button className="btn-primary" onClick={() => setG({ term: "", cat: "", def: "" })}>
            + Istilah
          </button>
        </div>
        {g && (
          <div className="mb-3 rounded-[0.85rem] border border-[var(--glass-border)] bg-[var(--glass-card)] p-[0.85rem]">
            <div className="mb-2 grid grid-cols-2 gap-[0.45rem]">
              <input className="form-input" placeholder="Istilah" value={g.term} maxLength={80} onChange={(e) => setG({ ...g, term: e.target.value })} />
              <input className="form-input" placeholder="Kategori" value={g.cat} maxLength={40} onChange={(e) => setG({ ...g, cat: e.target.value })} />
            </div>
            <textarea className="form-textarea mb-2" placeholder="Definisi" value={g.def} maxLength={500} onChange={(e) => setG({ ...g, def: e.target.value })} />
            <div className="flex justify-end gap-[0.4rem]">
              <button className="btn-pill" onClick={() => setG(null)}>
                Batal
              </button>
              <button className="btn-primary" disabled={busy} onClick={async () => (await run(() => saveGlossary(g), "Istilah disimpan")) && setG(null)}>
                Simpan
              </button>
            </div>
          </div>
        )}
        <div className="flex max-h-[16rem] flex-col gap-[0.45rem] overflow-y-auto">
          {glossary.map((x) => (
            <div key={x.id} className={ROW}>
              <div className="min-w-0">
                <div className="text-[0.84rem] font-semibold">
                  {x.term} <span className="badge ml-1">{x.cat}</span>
                </div>
                <div className="overflow-hidden text-ellipsis whitespace-nowrap text-[0.8rem] text-text-2">{x.def}</div>
              </div>
              <div className="flex shrink-0 gap-[0.35rem]">
                <button className="btn-pill" style={SMALL} onClick={() => setG(x)}>
                  Edit
                </button>
                <button className="btn-pill btn-danger" style={SMALL} disabled={busy} onClick={() => confirm(`Hapus "${x.term}"?`) && run(() => deleteGlossary(x.id), "Istilah dihapus")}>
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="m-0 text-[0.98rem]">Kronik Garis Waktu ({timeline.length})</h3>
          <button className="btn-primary" onClick={() => setT({ era: "", title: "", desc: "" })}>
            + Era
          </button>
        </div>
        {t && (
          <div className="mb-3 rounded-[0.85rem] border border-[var(--glass-border)] bg-[var(--glass-card)] p-[0.85rem]">
            <div className="mb-2 grid grid-cols-2 gap-[0.45rem]">
              <input className="form-input" placeholder="Era (cth: 2026)" value={t.era} maxLength={40} onChange={(e) => setT({ ...t, era: e.target.value })} />
              <input className="form-input" placeholder="Judul" value={t.title} maxLength={120} onChange={(e) => setT({ ...t, title: e.target.value })} />
            </div>
            <textarea className="form-textarea mb-2" placeholder="Deskripsi" value={t.desc} maxLength={700} onChange={(e) => setT({ ...t, desc: e.target.value })} />
            <div className="flex justify-end gap-[0.4rem]">
              <button className="btn-pill" onClick={() => setT(null)}>
                Batal
              </button>
              <button className="btn-primary" disabled={busy} onClick={async () => (await run(() => saveTimeline(t), "Era disimpan")) && setT(null)}>
                Simpan
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-col gap-[0.45rem]">
          {timeline.map((x) => (
            <div key={x.id} className={ROW}>
              <div className="min-w-0">
                <div className="text-[0.84rem] font-semibold">
                  <span className="badge mr-2">{x.era}</span>
                  {x.title}
                </div>
              </div>
              <div className="flex shrink-0 gap-[0.35rem]">
                <button className="btn-pill" style={SMALL} onClick={() => setT(x)}>
                  Edit
                </button>
                <button className="btn-pill btn-danger" style={SMALL} disabled={busy} onClick={() => confirm(`Hapus era "${x.title}"?`) && run(() => deleteTimeline(x.id), "Era dihapus")}>
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ───────── Usulan pengunjung ───────── */
function UsulanTab({ suggestions, busy, run }: { suggestions: QuoteSuggestion[]; busy: boolean; run: Run }) {
  if (!suggestions.length) return <div className="p-4 text-center text-[0.84rem] text-text-2">Belum ada usulan dari pengunjung.</div>;
  return (
    <div className="flex max-h-[30rem] flex-col gap-[0.45rem] overflow-y-auto">
      {suggestions.map((s) => (
        <div key={s.id} className={`${ROW} items-start`}>
          <div className="min-w-0 flex-1">
            <div className="mb-[0.2rem] flex flex-wrap items-center gap-[0.35rem] font-mono text-[0.74rem] text-text-2">
              <span className="badge">{s.status}</span>
              {s.pasal || "(tanpa label)"} · {s.source} · {s.tag}
              {s.nsfw ? " · 18+" : ""}
            </div>
            <div className="text-[0.86rem] leading-[1.45]">{s.text}</div>
          </div>
          <div className="flex shrink-0 flex-col gap-[0.35rem]">
            {s.status === "pending" && (
              <>
                <button className="btn-primary" style={SMALL} disabled={busy} onClick={() => run(() => reviewSuggestion(s.id, "approve"), "Usulan diterbitkan ke arsip")}>
                  Terbitkan
                </button>
                <button className="btn-pill" style={SMALL} disabled={busy} onClick={() => run(() => reviewSuggestion(s.id, "reject"), "Usulan ditolak")}>
                  Tolak
                </button>
              </>
            )}
            <button className="btn-pill btn-danger" style={SMALL} disabled={busy} onClick={() => confirm("Hapus usulan ini?") && run(() => deleteSuggestion(s.id), "Usulan dihapus")}>
              Hapus
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────── QR Donasi & Profil (+ unggah gambar ke Storage) ───────── */
async function compressToJpeg(file: File, maxDim = 512): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("Berkas bukan gambar yang valid"));
      im.src = url;
    });
    let w = img.width;
    let h = img.height;
    if (w > maxDim || h > maxDim) {
      const r = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * r);
      h = Math.round(h * r);
    }
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Kanvas tidak tersedia");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Kompresi gagal"))), "image/jpeg", 0.86));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function QrTab({ site, busy, run, setMsg }: { site: SiteSettings; busy: boolean; run: Run; setMsg: (m: { ok: boolean; text: string }) => void }) {
  const [s, setS] = useState<SiteSettings>(site);
  const [uploading, setUploading] = useState(false);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) return setMsg({ ok: false, text: "Pilih berkas gambar maksimal 10 MB." });
    setUploading(true);
    try {
      const blob = await compressToJpeg(file);
      const sb = createSupabaseBrowserClient();
      const path = `qris/qris-${Date.now()}.jpg`;
      const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (error) throw new Error("Unggah ditolak. Pastikan Anda login sebagai admin dan migrasi Storage sudah dijalankan.");
      const { data } = sb.storage.from(STORAGE_BUCKET).getPublicUrl(path);
      setS((cur) => ({ ...cur, qrImage: data.publicUrl }));
      setMsg({ ok: true, text: "Gambar diunggah. Klik “Simpan Pengaturan QR” untuk menerapkan." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Unggah gagal" });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-[0.86rem]">
        <input type="checkbox" checked={s.qrVisible} onChange={(e) => setS({ ...s, qrVisible: e.target.checked })} /> Tampilkan Kartu QR Donasi di Beranda
      </label>
      <div>
        <label className="ctrl-label">Handle Kreator</label>
        <input className="form-input" value={s.qrHandle} maxLength={60} onChange={(e) => setS({ ...s, qrHandle: e.target.value })} />
      </div>
      <div>
        <label className="ctrl-label">Judul Kartu Donasi</label>
        <input className="form-input" value={s.qrTitle} maxLength={80} onChange={(e) => setS({ ...s, qrTitle: e.target.value })} />
      </div>
      <div>
        <label className="ctrl-label">Pesan / Kata-kata Donasi</label>
        <textarea className="form-textarea" value={s.qrMsg} maxLength={300} onChange={(e) => setS({ ...s, qrMsg: e.target.value })} />
      </div>
      {s.qrImage && (
        // eslint-disable-next-line @next/next/no-img-element -- pratinjau URL Storage dinamis
        <img src={s.qrImage} alt="Pratinjau QRIS" className="h-32 w-32 rounded-lg bg-white object-contain p-1" />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn-pill cursor-pointer">
          {uploading ? "Mengunggah..." : "Unggah Gambar QRIS"}
          <input type="file" accept="image/*" className="hidden" onChange={onUpload} disabled={uploading} />
        </label>
        <button className="btn-pill btn-danger" onClick={() => setS({ ...s, qrImage: "" })}>
          Reset QR
        </button>
        <button className="btn-primary" disabled={busy || uploading} onClick={() => run(() => saveSiteSettings(s), "Pengaturan QR disimpan")}>
          Simpan Pengaturan QR
        </button>
      </div>
    </div>
  );
}

/* ───────── Supabase & Data ───────── */
function DataTab({ quotes, site, sql, busy, run, setMsg }: { quotes: Quote[]; site: SiteSettings; sql: string; busy: boolean; run: Run; setMsg: (m: { ok: boolean; text: string }) => void }) {
  function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let obj: unknown;
      try {
        obj = JSON.parse(String(reader.result));
      } catch {
        return setMsg({ ok: false, text: "File JSON tidak valid" });
      }
      void run(() => importBackup(obj), "Impor selesai");
    };
    reader.readAsText(file);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-[0.82rem] leading-[1.55] text-text-2">
        Skema di bawah adalah <code>supabase/migrations/0001_init.sql</code> (tabel, RLS, Storage). <strong>Impor JSON</strong> menerima berkas cadangan v5.4.4 (pasal + pengaturan QR) dan meng-upsert berdasarkan ID pasal.
      </p>
      <div className="code-block max-h-[16rem] overflow-auto whitespace-pre font-mono text-[0.74rem]">{sql}</div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" onClick={async () => setMsg({ ok: await copyToClipboard(sql), text: "SQL Schema disalin" })}>
          Salin SQL Schema
        </button>
        <button className="btn-pill" onClick={() => downloadJson("kitabresbob-v5.4.4-cms.json", buildBackup(quotes, [], site))}>
          Unduh CMS JSON (Seed)
        </button>
        <label className={`btn-pill cursor-pointer${busy ? " opacity-60" : ""}`}>
          Impor JSON
          <input type="file" accept="application/json" className="hidden" onChange={onImport} disabled={busy} />
        </label>
      </div>
    </div>
  );
}
