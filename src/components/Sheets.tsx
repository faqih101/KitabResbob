"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { submitSuggestion } from "@/app/actions/suggestions";
import { downloadCanvas } from "@/lib/browser";
import { RATIOS, RATIO_DIMS } from "@/lib/constants";
import { downloadDonationQr } from "@/lib/qr";
import type { FontId, ThemeId } from "@/types/content";
import { useApp } from "./AppProvider";
import { DesignCanvas } from "./DesignCanvas";
import { Overlay, SheetHead } from "./Overlay";
import { QrDisplay } from "./QrDisplay";
import { QuoteTrigger, TemplateTrigger } from "./Portals";

export const THEME_OPTIONS: { id: ThemeId; label: string }[] = [
  { id: "dark", label: "Gelap" },
  { id: "light", label: "Terang" },
  { id: "paper", label: "Kertas Hangat" },
];
export const FONT_OPTIONS: { id: FontId; label: string }[] = [
  { id: "sm", label: "Kecil" },
  { id: "md", label: "Sedang" },
  { id: "lg", label: "Besar" },
];

export function RatioButtons({ value, onChange, className }: { value: string; onChange: (r: (typeof RATIOS)[number]) => void; className?: string }) {
  return (
    <div className={className}>
      {RATIOS.map((r) => (
        <button key={r} type="button" className={value === r ? "btn-primary" : "btn-pill"} onClick={() => onChange(r)}>
          {r}
        </button>
      ))}
    </div>
  );
}

/* ───────── Tampilan Baca (Aa) ───────── */
function ReadSheet() {
  const { prefs, setTheme, setFont, toggleSafeMode, closeSheet } = useApp();
  return (
    <Overlay name="readSheet" bottom>
      <SheetHead title="Tampilan Baca" onClose={() => closeSheet("readSheet")} />
      <div className="flex flex-col gap-4">
        <div>
          <label className="ctrl-label">Tema Warna</label>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((o) => (
              <button key={o.id} className={prefs.theme === o.id ? "btn-primary" : "btn-pill"} onClick={() => setTheme(o.id)}>
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="ctrl-label">Ukuran Huruf Global</label>
          <div className="grid grid-cols-3 gap-2">
            {FONT_OPTIONS.map((o) => (
              <button key={o.id} className={prefs.font === o.id ? "btn-primary" : "btn-pill"} onClick={() => setFont(o.id)}>
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <div className="settings-row">
          <span className="text-[0.88rem]">Mode Aman (Sensor 18+)</span>
          <button className="btn-pill" onClick={toggleSafeMode}>
            {prefs.safeMode ? "Aktif (Sensor)" : "Nonaktif"}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

/* ───────── Pratinjau Wallpaper + 4 rasio ───────── */
function WpSheet() {
  const { sheets, closeSheet, sel, setSel, getQuote, getWallpaperTemplate, toast } = useApp();
  const ref = useRef<HTMLCanvasElement | null>(null);
  const tpl = getWallpaperTemplate(sel.activeWpTemplate);
  const dim = RATIO_DIMS[sel.wpRatio];
  return (
    <Overlay name="wpSheet" maxWidth="33rem">
      <SheetHead
        title={tpl.name}
        onClose={() => closeSheet("wpSheet")}
        sub={<div className="font-mono text-[0.78rem] text-text-2">{`${dim.w}×${dim.h} PNG`}</div>}
      />
      {sheets.wpSheet && (
        <div className="mb-[0.9rem] flex justify-center">
          <DesignCanvas
            canvasRef={ref}
            template={tpl}
            quote={getQuote(sel.galeriQuoteId)}
            width={dim.w}
            height={dim.h}
            style={{ maxWidth: "100%", maxHeight: "44vh", width: "auto", height: "auto", borderRadius: "0.9rem", border: "1px solid var(--glass-border)", boxShadow: "0 16px 40px rgba(0,0,0,0.45)" }}
          />
        </div>
      )}
      <div className="mb-[0.8rem]">
        <label className="ctrl-label">Pilih Kutipan</label>
        <QuoteTrigger quote={getQuote(sel.galeriQuoteId)} mode="wpSheet" />
      </div>
      <div className="mb-[0.95rem]">
        <label className="ctrl-label">Rasio Ekspor</label>
        <RatioButtons value={sel.wpRatio} onChange={(r) => setSel({ wpRatio: r })} className="grid grid-cols-4 gap-[0.4rem]" />
      </div>
      <button
        className="btn-primary w-full"
        onClick={() => {
          if (!ref.current) return;
          downloadCanvas(`kitabresbob-${sel.activeWpTemplate}-${sel.wpRatio.replace(":", "x")}.png`, ref.current);
          toast("Wallpaper HD diunduh");
        }}
      >
        Unduh PNG HD
      </button>
    </Overlay>
  );
}

/* ───────── Studio Kartu Cepat ───────── */
function CardSheet() {
  const router = useRouter();
  const { sheets, closeSheet, sel, setSel, getQuote, getStudioTemplate, content, toast } = useApp();
  const ref = useRef<HTMLCanvasElement | null>(null);
  const tpl = getStudioTemplate(sel.studioTemplate);
  const idx = Math.max(0, content.studio.findIndex((t) => t.id === tpl.id));
  return (
    <Overlay name="cardSheet" maxWidth="32rem">
      <SheetHead title="Studio Kartu Cepat" onClose={() => closeSheet("cardSheet")} />
      {sheets.cardSheet && (
        <div className="mb-[0.85rem] flex justify-center">
          <DesignCanvas
            canvasRef={ref}
            template={tpl}
            quote={getQuote(sel.quickCardQuoteId)}
            width={1080}
            height={1350}
            style={{ maxWidth: "100%", maxHeight: "40vh", width: "auto", height: "auto", borderRadius: "0.9rem", border: "1px solid var(--glass-border)" }}
          />
        </div>
      )}
      <div className="mb-[0.7rem]">
        <label className="ctrl-label">Pilih Kutipan</label>
        <QuoteTrigger quote={getQuote(sel.quickCardQuoteId)} mode="modal" />
      </div>
      <div className="mb-[0.85rem]">
        <label className="ctrl-label">Desain Kartu ({content.studio.length} Template)</label>
        <TemplateTrigger template={tpl} index={idx} total={content.studio.length} mode="modal" />
      </div>
      <div className="flex gap-2">
        <button
          className="btn-primary flex-1"
          onClick={() => {
            if (!ref.current) return;
            downloadCanvas(`kitabresbob-pasal-${sel.quickCardQuoteId}.png`, ref.current);
            toast("Kartu PNG diunduh");
          }}
        >
          Unduh PNG
        </button>
        <button
          className="btn-pill"
          onClick={() => {
            closeSheet("cardSheet");
            setSel({ labTab: "studio" });
            router.push("/lab");
          }}
        >
          Buka Studio Penuh
        </button>
      </div>
    </Overlay>
  );
}

/* ───────── Zoom QR donasi ───────── */
function QrZoomSheet() {
  const { content, closeSheet, toast, sheets } = useApp();
  const site = content.site;
  return (
    <Overlay name="qrZoomSheet" maxWidth="24rem" center>
      <SheetHead title={site.qrTitle} onClose={() => closeSheet("qrZoomSheet")} />
      <div className="mb-[0.85rem] inline-flex items-center justify-center rounded-[1.2rem] bg-white p-[1.1rem] shadow-[0_12px_32px_rgba(0,0,0,0.3)]">
        {sheets.qrZoomSheet && (
          <QrDisplay image={site.qrImage} canvasSize={260} alt="QRIS Kreator" canvasStyle={{ width: "15rem", height: "15rem" }} imgStyle={{ width: "15rem", height: "15rem", objectFit: "contain" }} />
        )}
      </div>
      <p className="mb-[0.9rem] mt-0 text-[0.84rem] leading-[1.45] text-text-2">{site.qrMsg}</p>
      <button
        className="btn-primary w-full"
        onClick={async () => toast((await downloadDonationQr(site)) ? "QR Donasi disimpan" : "Gagal menyimpan QR")}
      >
        Simpan Gambar QR (PNG)
      </button>
    </Overlay>
  );
}

/* ───────── Usulan Pasal Baru ───────── */
function SubmitSheet() {
  const { closeSheet, toast } = useApp();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setPending(true);
    setError("");
    const res = await submitSuggestion({
      pasal: String(fd.get("pasal") ?? ""),
      source: String(fd.get("source") ?? ""),
      tag: String(fd.get("tag") ?? ""),
      text: String(fd.get("text") ?? ""),
      nsfw: fd.get("nsfw") === "on",
      website: String(fd.get("website") ?? ""),
    });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    form.reset();
    closeSheet("submitSheet");
    toast("Usulan terkirim — menunggu persetujuan admin");
  }

  return (
    <Overlay name="submitSheet" maxWidth="30rem">
      <SheetHead title="Usulan Pasal Baru" onClose={() => closeSheet("submitSheet")} />
      <form onSubmit={onSubmit} className="flex flex-col gap-[0.65rem]">
        <input className="form-input" name="pasal" placeholder="Label Pasal (cth: Pasal 55 Ayat 1)" maxLength={80} />
        <div className="grid grid-cols-2 gap-2">
          <input className="form-input" name="source" placeholder="Sumber (cth: TikTok)" defaultValue="Komunitas" maxLength={60} required />
          <input className="form-input" name="tag" placeholder="Tag (cth: Mentalitas)" defaultValue="Mentalitas" maxLength={40} required />
        </div>
        <textarea className="form-textarea" name="text" placeholder="Tulis teks sabda di sini..." minLength={3} maxLength={600} required />
        {/* honeypot anti-bot: disembunyikan dari manusia */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        <label className="flex items-center gap-2 text-[0.84rem]">
          <input type="checkbox" name="nsfw" /> Tandai sebagai konten 18+ (Mode Aman)
        </label>
        {error && (
          <div role="alert" className="text-[0.82rem]" style={{ color: "var(--danger, #fb7185)" }}>
            {error}
          </div>
        )}
        <button className="btn-primary" type="submit" disabled={pending}>
          {pending ? "Mengirim..." : "Kirim Usulan"}
        </button>
        <p className="m-0 text-center text-[0.74rem] text-text-3">Usulan ditinjau admin dulu sebelum tampil di arsip.</p>
      </form>
    </Overlay>
  );
}

/* ───────── Konfirmasi reset ───────── */
function ResetSheet() {
  const { closeSheet, resetLocalData, toast } = useApp();
  return (
    <Overlay name="resetConfirmSheet" maxWidth="24rem" center>
      <h3 className="sheet-title mb-2">Reset Data Lokal?</h3>
      <p className="mb-[1.1rem] mt-0 text-[0.84rem] leading-[1.5] text-text-2">
        Favorit, tema, ukuran huruf, dan Mode Aman di perangkat ini akan dikembalikan ke bawaan v5.4.4. Konten arsip di server tidak berubah.
      </p>
      <div className="flex justify-center gap-2">
        <button className="btn-pill" onClick={() => closeSheet("resetConfirmSheet")}>
          Batal
        </button>
        <button
          className="btn-pill btn-danger"
          onClick={() => {
            resetLocalData();
            closeSheet("resetConfirmSheet");
            toast("Data lokal direset ke bawaan");
          }}
        >
          Ya, Reset Default
        </button>
      </div>
    </Overlay>
  );
}

export function Sheets() {
  return (
    <>
      <ReadSheet />
      <WpSheet />
      <CardSheet />
      <QrZoomSheet />
      <SubmitSheet />
      <ResetSheet />
    </>
  );
}
