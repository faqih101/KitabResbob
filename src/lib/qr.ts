import type { SiteSettings } from "@/types/content";

/** Placeholder QR bergaya (v5.4.4) — dipakai selama admin belum mengunggah gambar QRIS asli. */
export function drawStylizedPlaceholderQR(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const s = canvas.width;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, s, s);
  const cells = 21;
  const pad = Math.round(s * 0.08);
  const cell = (s - pad * 2) / cells;
  ctx.fillStyle = "#0f172a";

  const drawFinder = (gx: number, gy: number) => {
    ctx.fillRect(pad + gx * cell, pad + gy * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(pad + (gx + 1) * cell, pad + (gy + 1) * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(pad + (gx + 2) * cell, pad + (gy + 2) * cell, 3 * cell, 3 * cell);
  };
  drawFinder(0, 0);
  drawFinder(cells - 7, 0);
  drawFinder(0, cells - 7);

  let seed = 4219;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const inFinder = (x < 8 && y < 8) || (x >= cells - 8 && y < 8) || (x < 8 && y >= cells - 8);
      if (inFinder) continue;
      seed = (seed * 16807) % 2147483647;
      if (seed % 2 === 0) ctx.fillRect(pad + x * cell, pad + y * cell, cell * 0.92, cell * 0.92);
    }
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(s * 0.28, s * 0.41, s * 0.44, s * 0.18);
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 ${Math.round(s * 0.072)}px Plus Jakarta Sans, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("QRIS Kreator", s / 2, s / 2);
}

/** Menyimpan kartu QR donasi (PNG 900×1060). Mengembalikan false bila gambar gagal dimuat. */
export function downloadDonationQr(site: SiteSettings): Promise<boolean> {
  return new Promise((resolve) => {
    const out = document.createElement("canvas");
    out.width = 900;
    out.height = 1060;
    const ctx = out.getContext("2d");
    if (!ctx) return resolve(false);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 34px Plus Jakarta Sans, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(site.qrTitle, 450, 74);

    const finish = () => {
      ctx.fillStyle = "#64748b";
      ctx.font = "600 22px JetBrains Mono, monospace";
      ctx.fillText(`${site.qrHandle || "@nicegang.archive"} · KitabResbob`, 450, 995);
      const a = document.createElement("a");
      a.download = "kitabresbob-qris-kreator.png";
      a.href = out.toDataURL("image/png");
      a.click();
      resolve(true);
    };

    if (site.qrImage) {
      const im = new Image();
      im.crossOrigin = "anonymous"; // gambar kini di Supabase Storage (lintas-origin); bucket publik mengirim header CORS
      im.onload = () => {
        ctx.drawImage(im, 90, 125, 720, 720);
        finish();
      };
      im.onerror = () => resolve(false);
      im.src = site.qrImage;
    } else {
      const tmp = document.createElement("canvas");
      tmp.width = 720;
      tmp.height = 720;
      drawStylizedPlaceholderQR(tmp);
      ctx.drawImage(tmp, 90, 125);
      finish();
    }
  });
}
