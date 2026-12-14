"use client";

import { useState } from "react";
import { searchPortalQuotes } from "@/lib/quotes";
import type { DesignTemplate, Quote } from "@/types/content";
import { useApp } from "./AppProvider";

/* ── Pemicu dropdown (tombol .lg-dropdown-trigger) ─────────────────────── */

export function QuoteTrigger({ quote, mode, className }: { quote: Quote; mode: "galeri" | "wpSheet" | "modal" | "studio"; className?: string }) {
  const { openPortal } = useApp();
  return (
    <button type="button" className={`lg-dropdown-trigger ${className ?? ""}`} onClick={(e) => openPortal("quote", mode, e.currentTarget)} aria-haspopup="listbox">
      <span className="lg-trigger-main">
        <span className="badge">{quote.pasal}</span>
        <span className="lg-trigger-text" style={{ color: "var(--text-2)" }}>
          {quote.text}
        </span>
      </span>
      <span className="shrink-0 text-text-2">▾</span>
    </button>
  );
}

export function TemplateTrigger({ template, index, total, mode }: { template: DesignTemplate; index: number; total: number; mode: "studio" | "modal" }) {
  const { openPortal } = useApp();
  return (
    <button type="button" className="lg-dropdown-trigger" onClick={(e) => openPortal("template", mode, e.currentTarget)} aria-haspopup="listbox">
      <span className="lg-trigger-main">
        <span className="lg-swatch" style={{ background: template.swatch }} />
        <span className="lg-trigger-text font-semibold">{template.name}</span>
      </span>
      <span className="flex shrink-0 items-center gap-[0.35rem] text-[0.76rem] text-text-2">
        <span className="font-mono">
          {String(index + 1).padStart(2, "0")}/{total}
        </span>
        <span>▾</span>
      </span>
    </button>
  );
}

/* ── Menu portal mengambang (fixed) ────────────────────────────────────── */

function position(rect: { left: number; top: number; bottom: number; width: number }) {
  const w = Math.min(window.innerWidth - 24, Math.max(270, rect.width));
  const spaceBelow = window.innerHeight - rect.bottom;
  const top = spaceBelow < 240 && rect.top > 260 ? Math.max(12, rect.top - Math.min(330, rect.top - 16)) : rect.bottom + 6;
  const left = Math.min(window.innerWidth - w - 12, Math.max(12, rect.left));
  return { width: w, top, left };
}

function QuotePortalBody({ mode }: { mode: string }) {
  const { quotes, sel, setSel, closePortal } = useApp();
  const [filter, setFilter] = useState("");
  const activeId = mode === "galeri" || mode === "wpSheet" ? sel.galeriQuoteId : mode === "modal" ? sel.quickCardQuoteId : sel.studioQuoteId;
  const list = searchPortalQuotes(quotes, filter);

  const select = (id: number) => {
    closePortal();
    if (mode === "galeri" || mode === "wpSheet") setSel({ galeriQuoteId: id });
    else if (mode === "modal") setSel({ quickCardQuoteId: id, studioQuoteId: id });
    else setSel({ studioQuoteId: id });
  };

  return (
    <>
      <div className="portal-search-wrap">
        <input type="text" className="portal-search-input" placeholder="Cari pasal atau kutipan..." value={filter} onChange={(e) => setFilter(e.target.value)} autoFocus aria-label="Cari pasal" />
      </div>
      <div className="portal-list" role="listbox">
        {list.length ? (
          list.map((q) => (
            <button key={q.id} type="button" role="option" aria-selected={q.id === activeId} className={`portal-item${q.id === activeId ? " active" : ""}`} onClick={() => select(q.id)}>
              <span className="flex min-w-0 flex-1 flex-col gap-[0.12rem]">
                <span className="font-mono text-[0.72rem] font-bold text-brand">{q.pasal}</span>
                <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[0.82rem]">{q.text}</span>
              </span>
              <span className="shrink-0">{q.id === activeId ? "✓" : ""}</span>
            </button>
          ))
        ) : (
          <div className="p-4 text-center text-[0.82rem] text-text-2">Tidak ditemukan</div>
        )}
      </div>
    </>
  );
}

function TemplatePortalBody({ mode }: { mode: string }) {
  const { content, sel, setSel, closePortal } = useApp();
  const [filter, setFilter] = useState("");
  const f = filter.toLowerCase().trim();
  const items = content.studio.map((t, idx) => ({ t, idx })).filter(({ t }) => !f || t.name.toLowerCase().includes(f));
  void mode;

  return (
    <>
      <div className="portal-search-wrap">
        <input type="text" className="portal-search-input" placeholder="Cari template..." value={filter} onChange={(e) => setFilter(e.target.value)} autoFocus aria-label="Cari template" />
      </div>
      <div className="portal-list" role="listbox">
        {items.length ? (
          items.map(({ t, idx }) => (
            <button
              key={t.id}
              type="button"
              role="option"
              aria-selected={t.id === sel.studioTemplate}
              className={`portal-item${t.id === sel.studioTemplate ? " active" : ""}`}
              onClick={() => {
                setSel({ studioTemplate: t.id });
                closePortal();
              }}
            >
              <span className="flex min-w-0 items-center gap-[0.55rem]">
                <span className="lg-swatch" style={{ background: t.swatch }} />
                <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                  {String(idx + 1).padStart(2, "0")}/{content.studio.length} · {t.name}
                </span>
              </span>
              <span>{t.id === sel.studioTemplate ? "✓" : ""}</span>
            </button>
          ))
        ) : (
          <div className="p-4 text-center text-[0.82rem] text-text-2">Tidak ditemukan</div>
        )}
      </div>
    </>
  );
}

/** Dua portal (#quotePortal, #templatePortal) — hanya satu yang terbuka pada satu waktu. */
export function PortalHost() {
  const { portal } = useApp();
  const pos = portal ? position(portal.rect) : undefined;
  const style = pos ? { width: pos.width, top: pos.top, left: pos.left } : undefined;
  return (
    <>
      <div id="templatePortal" className={`portal-menu${portal?.kind === "template" ? " open" : ""}`} style={portal?.kind === "template" ? style : undefined}>
        {portal?.kind === "template" && <TemplatePortalBody key={portal.mode} mode={portal.mode} />}
      </div>
      <div id="quotePortal" className={`portal-menu${portal?.kind === "quote" ? " open" : ""}`} style={portal?.kind === "quote" ? style : undefined}>
        {portal?.kind === "quote" && <QuotePortalBody key={portal.mode} mode={portal.mode} />}
      </div>
    </>
  );
}
