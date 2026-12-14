"use client";

import { useState } from "react";
import type { Quote } from "@/types/content";
import { useApp } from "./AppProvider";

export function QuoteCard({ quote: q }: { quote: Quote }) {
  const { prefs, favs, toggleFav, copyQuote, openCardModal, openFocus, shareQuote } = useApp();
  const [revealed, setRevealed] = useState(false);
  const isFav = favs.includes(q.id);
  const cens = prefs.safeMode && q.nsfw;

  return (
    <article className="liquid-card quote-card">
      <div className="quote-card-top">
        <span className="quote-pasal">{q.pasal}</span>
        <span className="badge">
          {q.source}
          {q.nsfw ? " · 18+" : ""}
        </span>
      </div>
      <p
        className={`quote-text${cens ? " censored" : ""}${cens && revealed ? " revealed" : ""}`}
        onClick={() => cens && setRevealed((v) => !v)}
      >
        “{q.text}”
      </p>
      <div className="quote-card-foot">
        <div className="flex flex-wrap gap-[0.3rem]">
          {(q.tags || []).map((tg) => (
            <span key={tg} className="badge text-[0.65rem]">
              {tg}
            </span>
          ))}
        </div>
        <div className="quote-actions">
          <button className={`mini-act${isFav ? " fav-on" : ""}`} onClick={() => toggleFav(q.id)} title="Favorit" aria-label="Favorit">
            {isFav ? "★" : "☆"}
          </button>
          <button className="mini-act" onClick={() => copyQuote(q.id)} title="Salin" aria-label="Salin">
            ❐
          </button>
          <button className="mini-act" onClick={() => openCardModal(q.id)} title="Kartu PNG" aria-label="Kartu PNG">
            ▣
          </button>
          <button className="mini-act" onClick={() => openFocus(q.id)} title="Mode Fokus" aria-label="Mode Fokus">
            ◎
          </button>
          <button className="mini-act" onClick={() => shareQuote(q.id)} title="Bagikan" aria-label="Bagikan">
            ↗
          </button>
        </div>
      </div>
    </article>
  );
}
