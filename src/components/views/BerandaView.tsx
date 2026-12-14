"use client";

import Link from "next/link";
import { downloadDonationQr } from "@/lib/qr";
import { pickHighlights } from "@/lib/quotes";
import { useApp } from "../AppProvider";
import { QrDisplay } from "../QrDisplay";
import { QuoteCard } from "../QuoteCard";

export function BerandaView() {
  const { content, quotes, sel, setSel, getQuote, prefs, favs, toggleFav, copyQuote, openCardModal, openFocus, shareQuote, openSheet, toast } = useApp();
  const q = getQuote(sel.heroId);
  const site = content.site;
  const censored = prefs.safeMode && q.nsfw;
  const isFav = favs.includes(q.id);

  const nextHero = () => {
    const pool = prefs.safeMode ? quotes.filter((x) => !x.nsfw) : quotes;
    const pick = pool[Math.floor(Math.random() * pool.length)] || quotes[0];
    setSel({ heroId: pick.id });
  };

  return (
    <section id="view-beranda" className="view active">
      <div className="liquid-card hero-card">
        <div className="hero-meta">
          <div className="flex flex-wrap items-center gap-[0.4rem]">
            <span className="badge">{q.pasal}</span>
            {(q.tags || []).map((t) => (
              <span key={t} className="badge">
                {t}
              </span>
            ))}
          </div>
          <button className="btn-pill" onClick={nextHero}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 16h5v5" />
            </svg>
            Acak
          </button>
        </div>
        <blockquote className="hero-quote">{censored ? "[Disembunyikan oleh Mode Aman]" : `“${q.text}”`}</blockquote>
        <div className="hero-actions">
          <button className="btn-primary" onClick={() => copyQuote(q.id)}>
            Salin
          </button>
          <button className="btn-pill" onClick={() => toggleFav(q.id)}>
            {isFav ? "★ Tersimpan" : "☆ Favorit"}
          </button>
          <button className="btn-pill" onClick={() => openCardModal(q.id)}>
            Kartu PNG
          </button>
          <button className="btn-pill" onClick={() => openFocus(q.id)}>
            Mode Fokus
          </button>
          <button className="btn-pill" onClick={() => shareQuote(q.id)}>
            Bagikan
          </button>
        </div>
      </div>

      <div className="stats-row">
        <div className="liquid-card stat-box">
          <div className="stat-num">{quotes.length}</div>
          <div className="stat-lbl">Total Pasal</div>
        </div>
        <div className="liquid-card stat-box">
          <div className="stat-num">{favs.length}</div>
          <div className="stat-lbl">Favorit Tersimpan</div>
        </div>
        <div className="liquid-card stat-box">
          <div className="stat-num">{content.wallpapers.length + content.studio.length}</div>
          <div className="stat-lbl">Total Template</div>
        </div>
      </div>

      <div className="liquid-card qr-card" id="creatorQrCard" style={{ display: site.qrVisible ? "flex" : "none" }}>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-[0.45rem]">
            <span className="badge">QRIS · Tip Jar</span>
            <span className="badge">{site.qrHandle || "@nicegang.archive"}</span>
          </div>
          <h3 className="mb-[0.4rem] mt-0 text-[1.05rem] font-bold">{site.qrTitle}</h3>
          <p className="mb-[0.85rem] mt-0 text-[0.84rem] leading-[1.5] text-text-2">{site.qrMsg}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => openSheet("qrZoomSheet")}>
              Perbesar QR
            </button>
            <button className="btn-pill" onClick={async () => toast((await downloadDonationQr(site)) ? "QR Donasi disimpan" : "Gagal menyimpan QR")}>
              Simpan QR
            </button>
          </div>
        </div>
        <div className="qr-thumb-box" onClick={() => openSheet("qrZoomSheet")} title="Klik untuk memperbesar QR">
          <QrDisplay image={site.qrImage} canvasSize={200} alt="QRIS Kreator" />
        </div>
      </div>

      <div className="section-head mt-[1.3rem]">
        <div>
          <h2 className="section-title text-[1.15rem]">Pasal Pilihan</h2>
          <p className="section-sub">Cuplikan arsip populer dari komunitas.</p>
        </div>
        <Link href="/pasal" className="btn-pill">
          Lihat Semua Pasal →
        </Link>
      </div>
      <div className="quotes-grid">
        {pickHighlights(quotes).map((item) => (
          <QuoteCard key={item.id} quote={item} />
        ))}
      </div>
    </section>
  );
}
