"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FONT_PX, LEGACY_STORAGE_KEY, PREFS_KEY } from "@/lib/constants";
import { copyToClipboard } from "@/lib/browser";
import { quoteShareText } from "@/lib/quotes";
import type { ContentBundle, DesignTemplate, FontId, Quote, RatioId, ThemeId } from "@/types/content";

export type SheetName = "readSheet" | "wpSheet" | "cardSheet" | "qrZoomSheet" | "submitSheet" | "resetConfirmSheet";
export type QuotePortalMode = "galeri" | "wpSheet" | "modal" | "studio";
export type TemplatePortalMode = "studio" | "modal";
export type LabTab = "studio" | "quiz" | "kamus" | "sejarah";
export type PasalLayout = "card" | "compact";
export type StudioAlign = "left" | "center" | "right";
export type StudioSize = "sm" | "md" | "lg";

export interface Selections {
  heroId: number;
  gachaId: number;
  galeriQuoteId: number;
  activeWpTemplate: string;
  wpRatio: RatioId;
  studioQuoteId: number;
  studioTemplate: string;
  studioRatio: RatioId;
  studioAlign: StudioAlign;
  studioSize: StudioSize;
  studioCustomText: string;
  quickCardQuoteId: number;
  pasalLayout: PasalLayout;
  tagFilter: string;
  labTab: LabTab;
}

export interface PortalState {
  kind: "quote" | "template";
  mode: string;
  rect: { left: number; top: number; bottom: number; width: number };
}

interface Prefs {
  theme: ThemeId;
  font: FontId;
  safeMode: boolean;
}

interface AppContextValue {
  content: ContentBundle;
  quotes: Quote[];
  getQuote: (id: number | string) => Quote;
  getStudioTemplate: (id: string) => DesignTemplate;
  getWallpaperTemplate: (id: string) => DesignTemplate;

  prefs: Prefs;
  setTheme: (t: ThemeId) => void;
  setFont: (f: FontId) => void;
  toggleSafeMode: () => void;
  hydrated: boolean;

  favs: number[];
  toggleFav: (id: number) => void;
  replaceFavs: (ids: number[]) => void;
  resetLocalData: () => void;

  sel: Selections;
  setSel: (patch: Partial<Selections>) => void;
  quizUsedRef: React.MutableRefObject<number[]>;

  toastMsg: string;
  toastShow: boolean;
  toast: (msg: string) => void;

  sheets: Record<SheetName, boolean>;
  openSheet: (n: SheetName) => void;
  closeSheet: (n: SheetName) => void;
  closeAllSheets: () => void;

  portal: PortalState | null;
  openPortal: (kind: PortalState["kind"], mode: string, trigger: HTMLElement) => void;
  closePortal: () => void;

  spotlightOpen: boolean;
  setSpotlightOpen: (v: boolean) => void;
  focusOpen: boolean;
  focusStartId: number | null;
  openFocus: (startId?: number) => void;
  closeFocus: () => void;

  copyQuote: (id: number) => Promise<void>;
  shareQuote: (id: number) => Promise<void>;
  openCardModal: (id: number) => void;
}

const Ctx = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp harus dipakai di dalam <AppProvider>");
  return v;
}

const DEFAULT_PREFS: Prefs = { theme: "dark", font: "md", safeMode: false };
const CLOSED: Record<SheetName, boolean> = {
  readSheet: false,
  wpSheet: false,
  cardSheet: false,
  qrZoomSheet: false,
  submitSheet: false,
  resetConfirmSheet: false,
};

function readStored(): { prefs: Prefs; favs: number[] } {
  const out = { prefs: { ...DEFAULT_PREFS }, favs: [] as number[] };
  const apply = (saved: Record<string, unknown>) => {
    if (saved.theme === "dark" || saved.theme === "light" || saved.theme === "paper") out.prefs.theme = saved.theme;
    if (saved.font === "sm" || saved.font === "md" || saved.font === "lg") out.prefs.font = saved.font;
    if (typeof saved.safeMode === "boolean") out.prefs.safeMode = saved.safeMode;
    if (Array.isArray(saved.favs)) out.favs = saved.favs.filter((n): n is number => Number.isInteger(n));
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      apply(JSON.parse(raw));
    } else {
      // Migrasi sekali dari penyimpanan HTML lama (favorit + preferensi baca).
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) apply(JSON.parse(legacy));
    }
  } catch {
    /* data rusak → pakai bawaan */
  }
  return out;
}

export function AppProvider({ content, children }: { content: ContentBundle; children: ReactNode }) {
  const { quotes, studio, wallpapers } = content;
  const firstId = quotes[0]?.id ?? 1;

  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [favs, setFavs] = useState<number[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [sel, setSelState] = useState<Selections>({
    heroId: firstId,
    gachaId: firstId,
    galeriQuoteId: firstId,
    activeWpTemplate: wallpapers[0]?.id ?? "",
    wpRatio: "9:16",
    studioQuoteId: firstId,
    studioTemplate: studio[0]?.id ?? "",
    studioRatio: "4:5",
    studioAlign: "center",
    studioSize: "md",
    studioCustomText: "",
    quickCardQuoteId: firstId,
    pasalLayout: "card",
    tagFilter: "Semua",
    labTab: "studio",
  });
  const setSel = useCallback((patch: Partial<Selections>) => setSelState((s) => ({ ...s, ...patch })), []);
  const quizUsedRef = useRef<number[]>([]);

  const [toastMsg, setToastMsg] = useState("");
  const [toastShow, setToastShow] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastShow(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastShow(false), 2200);
  }, []);

  const [sheets, setSheets] = useState<Record<SheetName, boolean>>(CLOSED);
  const openSheet = useCallback((n: SheetName) => setSheets((s) => ({ ...s, [n]: true })), []);
  const closeSheet = useCallback((n: SheetName) => setSheets((s) => ({ ...s, [n]: false })), []);
  const closeAllSheets = useCallback(() => setSheets(CLOSED), []);

  const [portal, setPortal] = useState<PortalState | null>(null);
  const closePortal = useCallback(() => setPortal(null), []);
  const openPortal = useCallback((kind: PortalState["kind"], mode: string, trigger: HTMLElement) => {
    setPortal((cur) => {
      if (cur && cur.kind === kind) return null; // klik pemicu yang sama → tutup
      const r = trigger.getBoundingClientRect();
      return { kind, mode, rect: { left: r.left, top: r.top, bottom: r.bottom, width: r.width } };
    });
  }, []);

  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [focusStartId, setFocusStartId] = useState<number | null>(null);
  const openFocus = useCallback((startId?: number) => {
    setFocusStartId(startId ?? null);
    setFocusOpen(true);
  }, []);
  const closeFocus = useCallback(() => setFocusOpen(false), []);

  /* ── Muat preferensi lokal sekali (tema, font, mode aman, favorit) ── */
  useEffect(() => {
    const stored = readStored();
    setPrefs(stored.prefs);
    setFavs(stored.favs);
    setHydrated(true);
  }, []);

  /* ── Simpan + terapkan ke <html> setelah hydrasi ── */
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.setAttribute("data-theme", prefs.theme);
    root.setAttribute("data-font", prefs.font);
    root.style.fontSize = FONT_PX[prefs.font];
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, favs }));
    } catch {
      toast("Penyimpanan lokal penuh.");
    }
  }, [prefs, favs, hydrated, toast]);

  const setTheme = useCallback((theme: ThemeId) => setPrefs((p) => ({ ...p, theme })), []);
  const setFont = useCallback((font: FontId) => setPrefs((p) => ({ ...p, font })), []);
  const toggleSafeMode = useCallback(() => {
    toast(!prefs.safeMode ? "Mode Aman Aktif" : "Mode Aman Nonaktif");
    setPrefs((p) => ({ ...p, safeMode: !p.safeMode }));
  }, [prefs.safeMode, toast]);

  const toggleFav = useCallback(
    (id: number) => {
      if (favs.includes(id)) {
        toast("Dihapus dari favorit");
        setFavs(favs.filter((x) => x !== id));
      } else {
        toast("Disimpan ke favorit ★");
        setFavs([...favs, id]);
      }
    },
    [favs, toast],
  );
  const replaceFavs = useCallback((ids: number[]) => setFavs(ids), []);
  const resetLocalData = useCallback(() => {
    setFavs([]);
    setPrefs(DEFAULT_PREFS);
    try {
      localStorage.removeItem(PREFS_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      /* abaikan */
    }
  }, []);

  const getQuote = useCallback((id: number | string) => quotes.find((q) => q.id === Number(id)) ?? quotes[0], [quotes]);
  const getStudioTemplate = useCallback((id: string) => studio.find((t) => t.id === id) ?? studio[0], [studio]);
  const getWallpaperTemplate = useCallback((id: string) => wallpapers.find((t) => t.id === id) ?? wallpapers[0], [wallpapers]);

  const copyQuote = useCallback(
    async (id: number) => {
      const ok = await copyToClipboard(quoteShareText(getQuote(id)));
      toast(ok ? "Disalin ke papan klip" : "Gagal menyalin");
    },
    [getQuote, toast],
  );

  const shareQuote = useCallback(
    async (id: number) => {
      const q = getQuote(id);
      const txt = quoteShareText(q);
      if (typeof navigator !== "undefined" && navigator.share) {
        try {
          await navigator.share({ title: q.pasal, text: txt });
          return;
        } catch {
          /* dibatalkan → salin saja */
        }
      }
      const ok = await copyToClipboard(txt);
      toast(ok ? "Teks disalin untuk dibagikan" : "Gagal menyalin");
    },
    [getQuote, toast],
  );

  const openCardModal = useCallback(
    (id: number) => {
      setSel({ quickCardQuoteId: id, studioQuoteId: id });
      openSheet("cardSheet");
    },
    [setSel, openSheet],
  );

  const value: AppContextValue = useMemo(
    () => ({
      content,
      quotes,
      getQuote,
      getStudioTemplate,
      getWallpaperTemplate,
      prefs,
      setTheme,
      setFont,
      toggleSafeMode,
      hydrated,
      favs,
      toggleFav,
      replaceFavs,
      resetLocalData,
      sel,
      setSel,
      quizUsedRef,
      toastMsg,
      toastShow,
      toast,
      sheets,
      openSheet,
      closeSheet,
      closeAllSheets,
      portal,
      openPortal,
      closePortal,
      spotlightOpen,
      setSpotlightOpen,
      focusOpen,
      focusStartId,
      openFocus,
      closeFocus,
      copyQuote,
      shareQuote,
      openCardModal,
    }),
    [
      content, quotes, getQuote, getStudioTemplate, getWallpaperTemplate, prefs, setTheme, setFont, toggleSafeMode, hydrated,
      favs, toggleFav, replaceFavs, resetLocalData, sel, setSel, toastMsg, toastShow, toast, sheets, openSheet, closeSheet,
      closeAllSheets, portal, openPortal, closePortal, spotlightOpen, focusOpen, focusStartId, openFocus, closeFocus,
      copyQuote, shareQuote, openCardModal,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
