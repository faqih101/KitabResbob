/**
 * Engine canvas KitabResbob — dimigrasikan 1:1 dari v5.4.4 (25 galeri + 25 studio template).
 * Logika gambar TIDAK diubah; hanya ditambah tipe TypeScript.
 */
import type { DesignTemplate } from "@/types/content";

export type Ctx = CanvasRenderingContext2D;

/** Subset HTMLCanvasElement yang dipakai engine (juga kompatibel dengan canvas Node untuk tes). */
export interface CanvasLike {
  width: number;
  height: number;
  getContext(type: "2d"): unknown;
}

export interface CanvasQuote {
  id: number;
  pasal: string;
  text: string;
}

export interface RenderOptions {
  align?: "left" | "center" | "right";
  size?: "sm" | "md" | "lg";
  customText?: string;
}

export function wrapCanvasText(ctx: Ctx, text: string, maxWidth: number): string[] {
  const paragraphs = String(text).split(/\n/);
  const lines: string[] = [];
  for (const p of paragraphs) {
    const words = p.split(/\s+/);
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

export function drawRoundedRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderDesignToCanvas(
  canvas: CanvasLike,
  tplObj: DesignTemplate,
  quoteObj: CanvasQuote,
  opts: RenderOptions = {},
): void {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext("2d") as Ctx | null;
  if (!ctx) return;
  const minD = Math.min(W, H);
  const isWide = W > H;
  const textStr = (opts.customText && opts.customText.trim()) ? opts.customText.trim() : quoteObj.text;
  const qText = `“${textStr}”`;
  const watermark = `${quoteObj.pasal} · KitabResbob`;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Base Gradient Background
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, tplObj.bg[0]);
  g.addColorStop(1, tplObj.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const fg = tplObj.fg;
  const acc = tplObj.acc;
  let fontFam = "'Newsreader', Georgia, serif";
  let fontWeight = "400";
  let padX = W * 0.12;
  let centerY = H * 0.5;
  const align = opts.align || "center";

  // Distinct Artistic Ornaments per Template Style
  switch (tplObj.style) {
    case "glass": {
      const o1 = ctx.createRadialGradient(W*0.2, H*0.2, 0, W*0.2, H*0.2, minD*0.55);
      o1.addColorStop(0, acc + "44"); o1.addColorStop(1, "transparent");
      ctx.fillStyle = o1; ctx.fillRect(0, 0, W, H);
      drawRoundedRect(ctx, W*0.08, H*0.14, W*0.84, H*0.72, minD*0.045);
      ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = Math.max(1.5, minD*0.0025); ctx.stroke();
      padX = W * 0.15;
      break;
    }
    case "bauhaus": {
      ctx.fillStyle = acc; ctx.fillRect(W*0.08, H*0.08, minD*0.22, minD*0.035);
      ctx.fillStyle = "#1d4ed8"; ctx.beginPath(); ctx.arc(W*0.85, H*0.15, minD*0.08, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = "#f59e0b"; ctx.fillRect(W*0.08, H*0.86, W*0.84, minD*0.014);
      fontFam = "'Plus Jakarta Sans', sans-serif"; fontWeight = "700";
      break;
    }
    case "vinyl": {
      ctx.fillStyle = "#09090b"; ctx.beginPath(); ctx.arc(W*0.5, H*0.15, minD*0.34, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.1)"; ctx.lineWidth = 2;
      for (let r = 0.14; r <= 0.32; r += 0.035) { ctx.beginPath(); ctx.arc(W*0.5, H*0.15, minD*r, 0, Math.PI*2); ctx.stroke(); }
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(W*0.5, H*0.15, minD*0.1, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = tplObj.bg[0]; ctx.fillRect(0, H*0.28, W, H*0.72);
      centerY = H * 0.58;
      break;
    }
    case "receipt": {
      ctx.fillStyle = "#f8fafc"; ctx.fillRect(W*0.1, H*0.08, W*0.8, H*0.84);
      ctx.strokeStyle = "#94a3b8"; ctx.setLineDash([8, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W*0.15, H*0.2); ctx.lineTo(W*0.85, H*0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W*0.15, H*0.8); ctx.lineTo(W*0.85, H*0.8); ctx.stroke();
      ctx.setLineDash([]);
      fontFam = "'JetBrains Mono', monospace"; padX = W * 0.16;
      break;
    }
    case "cinema": {
      ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, W, H*0.13); ctx.fillRect(0, H*0.87, W, H*0.13);
      fontFam = "'Plus Jakarta Sans', sans-serif"; fontWeight = "600";
      break;
    }
    case "tarot": {
      ctx.strokeStyle = acc; ctx.lineWidth = Math.max(2, minD*0.003);
      ctx.strokeRect(W*0.07, H*0.07, W*0.86, H*0.86);
      ctx.beginPath(); ctx.arc(W*0.5, H*0.2, minD*0.1, Math.PI, 0); ctx.stroke();
      break;
    }
    case "brutalist": {
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      ctx.font = `800 ${Math.round(minD*0.58)}px Plus Jakarta Sans, sans-serif`;
      ctx.textAlign = "right"; ctx.fillText(String(quoteObj.id).padStart(2,"0"), W*0.95, H*0.84);
      ctx.fillStyle = fg; ctx.fillRect(0, H*0.06, W, minD*0.025);
      fontFam = "'Plus Jakarta Sans', sans-serif"; fontWeight = "800";
      break;
    }
    case "blueprint":
    case "grid": {
      ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += minD*0.07) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += minD*0.07) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.strokeRect(W*0.08, H*0.08, W*0.84, H*0.84);
      fontFam = "'JetBrains Mono', monospace";
      break;
    }
    case "neon": {
      ctx.strokeStyle = acc; ctx.lineWidth = Math.max(2.5, minD*0.004);
      ctx.shadowColor = acc; ctx.shadowBlur = 22;
      drawRoundedRect(ctx, W*0.08, H*0.1, W*0.84, H*0.8, minD*0.03); ctx.stroke();
      ctx.shadowBlur = 0;
      fontFam = "'Plus Jakarta Sans', sans-serif"; fontWeight = "600";
      break;
    }
    case "polaroid": {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(W*0.09, H*0.09, W*0.82, H*0.82);
      ctx.fillStyle = "#f4f4f5"; ctx.fillRect(W*0.13, H*0.13, W*0.74, H*0.62);
      padX = W * 0.16; centerY = H * 0.44;
      break;
    }
    case "os95": {
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(W*0.08, H*0.12, W*0.84, H*0.76);
      ctx.fillStyle = acc; ctx.fillRect(W*0.08, H*0.12, W*0.84, minD*0.065);
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3; ctx.strokeRect(W*0.08, H*0.12, W*0.84, H*0.76);
      fontFam = "'JetBrains Mono', monospace"; padX = W * 0.14;
      break;
    }
    case "boarding": {
      drawRoundedRect(ctx, W*0.08, H*0.12, W*0.84, H*0.76, minD*0.04);
      ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.fillStyle = acc; ctx.fillRect(W*0.08, H*0.12, W*0.84, minD*0.08);
      padX = W * 0.14;
      break;
    }
    case "magazine": {
      ctx.fillStyle = fg; ctx.font = `700 ${Math.round(minD*0.085)}px Newsreader, Georgia, serif`;
      ctx.textAlign = "center"; ctx.fillText("KITABRESBOB", W*0.5, H*0.15);
      ctx.strokeStyle = acc; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(W*0.08, H*0.19); ctx.lineTo(W*0.92, H*0.19); ctx.stroke();
      centerY = H * 0.55;
      break;
    }
    case "terminal": {
      ctx.fillStyle = "rgba(16,185,129,0.06)";
      for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 3);
      fontFam = "'JetBrains Mono', monospace";
      break;
    }
    case "airmail": {
      ctx.strokeStyle = acc; ctx.lineWidth = minD*0.012; ctx.setLineDash([minD*0.04, minD*0.025]);
      ctx.strokeRect(W*0.06, H*0.06, W*0.88, H*0.88); ctx.setLineDash([]);
      break;
    }
    case "museum": {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(W*0.11, H*0.18, W*0.78, H*0.64);
      padX = W * 0.16;
      break;
    }
    case "note": {
      drawRoundedRect(ctx, W*0.08, H*0.2, W*0.84, H*0.6, minD*0.04);
      ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fill();
      ctx.strokeStyle = acc + "66"; ctx.lineWidth = 2; ctx.stroke();
      padX = W * 0.14; fontFam = "'Plus Jakarta Sans', sans-serif";
      break;
    }
    default: {
      ctx.strokeStyle = acc + "55"; ctx.lineWidth = 2;
      ctx.strokeRect(W*0.08, H*0.08, W*0.84, H*0.84);
      break;
    }
  }

  // Dynamic Font Sizing based on length & aspect ratio
  const maxW = W - padX * 2;
  const lenFactor = textStr.length > 120 ? 0.78 : textStr.length > 80 ? 0.88 : 1.0;
  const sizeScale = opts.size === "sm" ? 0.85 : opts.size === "lg" ? 1.15 : 1.0;
  const baseFont = Math.round(minD * (isWide ? 0.048 : 0.054) * lenFactor * sizeScale);

  ctx.font = `${fontWeight} ${baseFont}px ${fontFam}`;
  const lines = wrapCanvasText(ctx, qText, maxW);
  const lineH = baseFont * 1.42;
  const wmFont = Math.round(minD * 0.025);
  const wmGap = Math.round(minD * 0.032);
  const totalBlockH = lines.length * lineH + wmGap + wmFont;
  const startY = centerY - totalBlockH / 2 + baseFont * 0.38;
  const anchorX = align === "left" ? padX : align === "right" ? W - padX : W / 2;

  ctx.fillStyle = fg;
  ctx.textAlign = align;
  lines.forEach((ln, i) => ctx.fillText(ln, anchorX, startY + i * lineH));

  // Attribution Watermark directly below the Resbob quote block
  const lastLineY = startY + (lines.length - 1) * lineH;
  const wmY = lastLineY + baseFont * 0.35 + wmGap;
  ctx.fillStyle = acc;
  ctx.font = `600 ${wmFont}px JetBrains Mono, monospace`;
  ctx.textAlign = align;
  ctx.fillText(`— ${watermark.toUpperCase()}`, anchorX, wmY);
  ctx.restore();
}
