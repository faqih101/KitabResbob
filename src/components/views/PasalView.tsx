"use client";

import { useState } from "react";
import { TAG_FILTERS } from "@/lib/constants";
import { filterPasal } from "@/lib/quotes";
import { useApp } from "../AppProvider";
import { QuoteCard } from "../QuoteCard";

export function PasalView() {
  const { quotes, prefs, favs, sel, setSel, openSheet, openFocus, toggleFav, copyQuote, openCardModal } = useApp();
  const [query, setQuery] = useState("");
  const list = filterPasal(quotes, favs, sel.tagFilter, query);

  return (
    <section id="view-pasal" className="view active">
      <div className="section-head">
        <div>
          <h2 className="section-title">Arsip Pasal &amp; Sabda</h2>
          <p className="section-sub">{quotes.length}+ pasal otentik komunitas Nicegang. Cari, simpan favorit, atau buat kartu PNG.</p>
        </div>
        <div className="flex flex-wrap gap-[0.45rem]">
          <button className="btn-primary" onClick={() => openSheet("submitSheet")}>
            + Usulan Pasal
          </button>
          <button className="btn-pill" onClick={() => setSel({ pasalLayout: sel.pasalLayout === "card" ? "compact" : "card" })}>
            {sel.pasalLayout === "card" ? "Tampilan: Kartu" : "Tampilan: Ringkas"}
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-input-wrap">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input type="text" className="search-input" placeholder="Cari pasal, kutipan, sumber, atau tag..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari pasal" />
        </div>
        <button className="btn-pill" onClick={() => openFocus()}>
          Mode Fokus
        </button>
      </div>

      <div className="chip-row">
        {TAG_FILTERS.map((t) => (
          <button key={t} className={`chip${sel.tagFilter === t ? " active" : ""}`} onClick={() => setSel({ tagFilter: t })}>
            {t === "Favorit" ? "★ Favorit" : t}
          </button>
        ))}
      </div>

      {!list.length ? (
        <div className="liquid-card p-8 text-center text-text-2">Tidak ada pasal yang cocok.</div>
      ) : sel.pasalLayout === "card" ? (
        <div className="quotes-grid">
          {list.map((q) => (
            <QuoteCard key={q.id} quote={q} />
          ))}
        </div>
      ) : (
        <div className="compact-list">
          {list.map((q) => {
            const isFav = favs.includes(q.id);
            return (
              <div key={q.id} className="liquid-card compact-row">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[0.74rem] text-text-2">
                    {q.pasal} · {q.source}
                  </div>
                  <div className="mt-[0.15rem] overflow-hidden text-ellipsis whitespace-nowrap text-[0.9rem]">{prefs.safeMode && q.nsfw ? "[Sensor Mode Aman]" : q.text}</div>
                </div>
                <div className="flex shrink-0 gap-[0.2rem]">
                  <button className={`mini-act${isFav ? " fav-on" : ""}`} onClick={() => toggleFav(q.id)} aria-label="Favorit">
                    {isFav ? "★" : "☆"}
                  </button>
                  <button className="mini-act" onClick={() => copyQuote(q.id)} aria-label="Salin">
                    ❐
                  </button>
                  <button className="mini-act" onClick={() => openCardModal(q.id)} aria-label="Kartu PNG">
                    ▣
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
