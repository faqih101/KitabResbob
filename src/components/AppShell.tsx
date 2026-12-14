"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { VIEWS } from "@/lib/constants";
import { searchSpotlight } from "@/lib/quotes";
import type { ViewId } from "@/types/content";
import { useApp } from "./AppProvider";
import { PortalHost } from "./Portals";
import { Sheets } from "./Sheets";

export function viewFromPath(pathname: string): ViewId {
  const seg = pathname.split("/")[1] ?? "";
  return (VIEWS.find((v) => v.id === seg)?.id ?? "beranda") as ViewId;
}

const MOBILE_ICONS: Record<ViewId, ReactNode> = {
  beranda: <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  pasal: <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />,
  galeri: (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </>
  ),
  lab: (
    <>
      <path d="M9 3h6" />
      <path d="M10 9V3" />
      <path d="M14 9V3" />
      <path d="M6.864 18.364 10 9h4l3.136 9.364A2 2 0 0 1 15.24 21H8.76a2 2 0 0 1-1.896-2.636Z" />
    </>
  ),
  pengaturan: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </>
  ),
};
const MOBILE_LABELS: Record<ViewId, string> = { beranda: "Beranda", pasal: "Pasal", galeri: "Galeri", lab: "Lab", pengaturan: "Atur" };

function Topbar({ active }: { active: ViewId }) {
  const { prefs, setSpotlightOpen, openSheet } = useApp();
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  // Posisi "pill" navigasi desktop mengikuti tombol aktif (sama seperti updateNavPills v5.4.4).
  useLayoutEffect(() => {
    const update = () => {
      const btn = navRef.current?.querySelector<HTMLElement>(`.nav-btn[data-view="${active}"]`);
      const pill = pillRef.current;
      if (!btn || !pill) return;
      pill.style.width = `${btn.offsetWidth}px`;
      pill.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
    };
    update();
    const t = setTimeout(update, 30);
    window.addEventListener("resize", update);
    document.fonts?.ready.then(update);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", update);
    };
  }, [active, prefs.font]);

  return (
    <div className="topbar-wrap">
      <header className="topbar liquid-glass">
        <Link href="/" className="brand" aria-label="KitabResbob — Beranda">
          <span className="brand-dot" />
          <span>KitabResbob</span>
          <span className="brand-ver">v5.4.4</span>
        </Link>

        <nav className="desktop-nav" id="desktopNav" aria-label="Navigasi Utama" ref={navRef}>
          <div className="desktop-nav-pill" id="desktopNavPill" ref={pillRef} />
          {VIEWS.map((v) => (
            <Link key={v.id} href={v.href} data-view={v.id} className={`nav-btn${active === v.id ? " active" : ""}`} aria-current={active === v.id ? "page" : undefined}>
              {v.label}
            </Link>
          ))}
        </nav>

        <div className="topbar-actions">
          <button className="btn-pill" onClick={() => setSpotlightOpen(true)} aria-label="Cari">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <span>Cari</span>
          </button>
          <button className="btn-icon" onClick={() => openSheet("readSheet")} aria-label="Tampilan Baca" title="Tampilan Baca (Aa)">
            <span className="text-[0.86rem] font-bold">Aa</span>
          </button>
        </div>
      </header>
    </div>
  );
}

function MobileBar({ active }: { active: ViewId }) {
  const idx = VIEWS.findIndex((v) => v.id === active);
  return (
    <div className="mobile-bar-wrap">
      <nav className="mobile-bar liquid-glass" id="mobileBar" aria-label="Navigasi Mobile">
        <div className="mobile-pill" id="mobilePill" style={{ transform: `translateX(${idx * 100}%)` }} />
        {VIEWS.map((v) => (
          <Link key={v.id} href={v.href} data-view={v.id} className={`mob-btn${active === v.id ? " active" : ""}`} aria-current={active === v.id ? "page" : undefined}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {MOBILE_ICONS[v.id]}
            </svg>
            <span>{MOBILE_LABELS[v.id]}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Spotlight() {
  const router = useRouter();
  const { quotes, spotlightOpen, setSpotlightOpen, setSel } = useApp();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (spotlightOpen) {
      setQuery("");
      inputRef.current?.focus();
    }
  }, [spotlightOpen]);

  const results = searchSpotlight(quotes, query);
  return (
    <div className={`overlay${spotlightOpen ? " open" : ""}`} id="spotlightOverlay" onClick={(e) => e.target === e.currentTarget && setSpotlightOpen(false)}>
      <div className="spotlight-box liquid-glass" role="dialog" aria-modal="true" aria-label="Pencarian">
        <input ref={inputRef} type="text" className="spotlight-input" placeholder="Cari pasal, kutipan, atau tag... (ESC untuk tutup)" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="spotlight-results">
          {results.map((x) => (
            <div
              key={x.id}
              className="spot-item"
              role="button"
              tabIndex={0}
              onClick={() => {
                setSpotlightOpen(false);
                setSel({ heroId: x.id });
                router.push("/");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.click();
              }}
            >
              <span className="font-mono text-[0.74rem] text-brand">
                {x.pasal} · {x.source}
              </span>
              <span className="text-[0.9rem]">{x.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FocusMode() {
  const { quotes, prefs, favs, toggleFav, copyQuote, focusOpen, focusStartId, closeFocus } = useApp();
  const list = prefs.safeMode ? quotes.filter((q) => !q.nsfw) : quotes;

  useEffect(() => {
    if (focusOpen && focusStartId) {
      document.getElementById(`fslide_${focusStartId}`)?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
    }
  }, [focusOpen, focusStartId]);

  return (
    <div id="focusOverlay" className={focusOpen ? "open" : undefined} aria-hidden={!focusOpen}>
      <div className="focus-top">
        <span className="badge liquid-glass">Mode Fokus · Gulir Vertikal</span>
        <button className="btn-pill liquid-glass" onClick={closeFocus}>
          Tutup ✕
        </button>
      </div>
      <div className="focus-scroller" id="focusScroller">
        {focusOpen &&
          list.map((q) => (
            <div key={q.id} className="focus-slide" id={`fslide_${q.id}`}>
              <span className="badge mb-[1.1rem]">
                {q.pasal} · {q.source}
              </span>
              <blockquote className="mb-[1.4rem] mt-0 max-w-[42rem] font-serif leading-[1.42]" style={{ fontSize: "clamp(1.35rem,4vw,2.15rem)" }}>
                “{q.text}”
              </blockquote>
              <div className="flex gap-2">
                <button className="btn-pill" onClick={() => copyQuote(q.id)}>
                  Salin
                </button>
                <button className="btn-pill" onClick={() => toggleFav(q.id)}>
                  {favs.includes(q.id) ? "★ Favorit" : "☆ Favorit"}
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

function Toast() {
  const { toastMsg, toastShow } = useApp();
  return (
    <div id="toast" className={`liquid-glass${toastShow ? " show" : ""}`} role="status" aria-live="polite">
      {toastMsg}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const active = viewFromPath(pathname);
  const { portal, closePortal, closeAllSheets, setSpotlightOpen, closeFocus } = useApp();

  // Tutup portal saat pindah halaman (switchView → closeAllPortals).
  useEffect(() => {
    closePortal();
  }, [pathname, closePortal]);

  // Klik di luar portal menutupnya; gulir halaman juga menutupnya.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest(".portal-menu") && !t?.closest(".lg-dropdown-trigger")) closePortal();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [closePortal]);

  useEffect(() => {
    if (!portal) return;
    const onScroll = () => closePortal();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [portal, closePortal]);

  // Pintasan: Ctrl/⌘ + K → Spotlight; Esc → tutup semuanya.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen(true);
      } else if (e.key === "Escape") {
        setSpotlightOpen(false);
        closePortal();
        closeFocus();
        closeAllSheets();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setSpotlightOpen, closePortal, closeFocus, closeAllSheets]);

  return (
    <>
      <Topbar active={active} />
      <main className="app-main">{children}</main>
      <MobileBar active={active} />
      <PortalHost />
      <Sheets />
      <Spotlight />
      <FocusMode />
      <Toast />
    </>
  );
}
