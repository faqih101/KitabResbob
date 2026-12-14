"use client";

import { RATIO_DIMS } from "@/lib/constants";
import { useApp } from "../AppProvider";
import { DesignCanvas } from "../DesignCanvas";
import { QuoteTrigger } from "../Portals";
import { RatioButtons } from "../Sheets";

export function GaleriView() {
  const { content, sel, setSel, quotes, getQuote, openSheet } = useApp();
  const q = getQuote(sel.galeriQuoteId);
  const dim = RATIO_DIMS[sel.wpRatio];

  return (
    <section id="view-galeri" className="view active">
      <div className="section-head">
        <div>
          <h2 className="section-title">Galeri {content.wallpapers.length} Wallpaper</h2>
          <p className="section-sub">{content.wallpapers.length} gaya desain wallpaper artistik. Klik desain untuk pratinjau HD &amp; ubah rasio ekspor.</p>
        </div>
        <RatioButtons value={sel.wpRatio} onChange={(r) => setSel({ wpRatio: r })} className="flex flex-wrap gap-[0.4rem]" />
      </div>

      <div className="toolbar">
        <QuoteTrigger quote={q} mode="galeri" className="max-w-[28rem] flex-1" />
        <button className="btn-pill" onClick={() => setSel({ galeriQuoteId: quotes[Math.floor(Math.random() * quotes.length)].id })}>
          Acak Kutipan
        </button>
      </div>

      <div className="galeri-grid">
        {content.wallpapers.map((t, idx) => (
          <div
            key={t.id}
            className="liquid-card wp-card"
            role="button"
            tabIndex={0}
            onClick={() => {
              setSel({ activeWpTemplate: t.id });
              openSheet("wpSheet");
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.click()}
          >
            <div className={`wp-thumb-wrap ${dim.cls}`}>
              <DesignCanvas template={t} quote={q} width={Math.round(dim.w / 3)} height={Math.round(dim.h / 3)} />
            </div>
            <div className="wp-meta">
              <span className="wp-name">{t.name}</span>
              <span className="wp-num">{String(idx + 1).padStart(2, "0")}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
