import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./legacy.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://kitabresbob.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "KitabResbob · Arsip Independen v5.4.4", template: "%s · KitabResbob" },
  description: "Arsip pasal & sabda komunitas Nicegang: cari, simpan favorit, buat kartu PNG dan wallpaper, tes mentalitas, serta kamus istilah.",
  applicationName: "KitabResbob",
  openGraph: { type: "website", siteName: "KitabResbob", title: "KitabResbob · Arsip Independen v5.4.4", locale: "id_ID" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07080b",
};

/** Terapkan tema & ukuran huruf tersimpan SEBELUM paint (menghindari kilatan tema). */
const PREFS_SCRIPT = `(function(){try{var r=localStorage.getItem("kitabresbob_v544_prefs")||localStorage.getItem("kitabresbob_v543_state");if(!r)return;var p=JSON.parse(r),d=document.documentElement;if(p.theme==="dark"||p.theme==="light"||p.theme==="paper")d.setAttribute("data-theme",p.theme);var f={sm:"13.5px",md:"16px",lg:"18.5px"};if(f[p.font]){d.setAttribute("data-font",p.font);d.style.fontSize=f[p.font]}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="dark" data-font="md" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Font dimuat via <link> (bukan next/font) agar nama family tetap "Newsreader", "Plus Jakarta Sans", "JetBrains Mono" — dipakai engine kanvas PNG. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
