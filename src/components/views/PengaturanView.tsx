"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { buildBackup, parseBackupText } from "@/lib/backup";
import { downloadJson } from "@/lib/browser";
import { useApp } from "../AppProvider";
import { FONT_OPTIONS, THEME_OPTIONS } from "../Sheets";

export function PengaturanView() {
  const router = useRouter();
  const { content, quotes, favs, prefs, setTheme, setFont, toggleSafeMode, replaceFavs, openSheet, toast } = useApp();
  const taps = useRef({ count: 0, timer: null as ReturnType<typeof setTimeout> | null });

  // Ketuk teks footer 4× dalam 1,2 dtk → buka Admin CMS (perilaku v5.4.4).
  const secretTap = () => {
    const t = taps.current;
    t.count++;
    if (t.timer) clearTimeout(t.timer);
    t.timer = setTimeout(() => (t.count = 0), 1200);
    if (t.count >= 4) {
      t.count = 0;
      router.push("/admin");
    }
  };

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseBackupText(String(reader.result));
      if (!res.ok) return toast(res.error);
      const ids = new Set(quotes.map((q) => q.id));
      if (res.data.favs) replaceFavs(res.data.favs.filter((id) => ids.has(id)));
      toast(res.data.quotes || res.data.site ? "Favorit dipulihkan. Pasal & QR dipulihkan lewat Admin CMS." : "Data JSON berhasil dipulihkan");
    };
    reader.readAsText(file);
  };

  return (
    <section id="view-pengaturan" className="view active">
      <div className="section-head">
        <div>
          <h2 className="section-title">Pengaturan</h2>
          <p className="section-sub">Atur tema, skala huruf global, mode aman, serta cadangan data JSON.</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="liquid-card settings-card">
          <h3 className="m-0 text-[0.98rem]">Tampilan &amp; Ukuran Huruf</h3>
          <div className="settings-row">
            <span className="text-[0.85rem] text-text-2">Tema</span>
            <div className="flex flex-wrap gap-[0.4rem]">
              {THEME_OPTIONS.map((o) => (
                <button key={o.id} className={prefs.theme === o.id ? "btn-primary" : "btn-pill"} onClick={() => setTheme(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div className="settings-row">
            <span className="text-[0.85rem] text-text-2">Ukuran Huruf Global</span>
            <div className="flex flex-wrap gap-[0.4rem]">
              {FONT_OPTIONS.map((o) => (
                <button key={o.id} className={prefs.font === o.id ? "btn-primary" : "btn-pill"} onClick={() => setFont(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div className="settings-row">
            <span className="text-[0.85rem] text-text-2">Mode Aman (Sensor 18+)</span>
            <button className="btn-pill" onClick={toggleSafeMode}>
              {prefs.safeMode ? "Aktif (Sensor)" : "Nonaktif"}
            </button>
          </div>
        </div>
      </div>

      <footer className="app-footer">
        <span className="secret-trigger" onClick={secretTap}>
          Copyright KitabResbob · 2026
        </span>
        <Link href="/admin" className="secret-lock" title="Admin CMS" aria-label="Admin CMS">
          v5.4.4
        </Link>
      </footer>
    </section>
  );
}
