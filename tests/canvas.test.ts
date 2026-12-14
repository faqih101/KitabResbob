import fs from "node:fs";
import { createCanvas, type Canvas } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";
import seed from "@/data/seed.json";
import { renderDesignToCanvas, wrapCanvasText } from "@/lib/canvas/engine";
import { RATIO_DIMS } from "@/lib/constants";
import type { DesignTemplate } from "@/types/content";

const templates = [...seed.wallpapers, ...seed.studio] as unknown as DesignTemplate[];
const quote = seed.quotes[0];
const longQuote = { ...seed.quotes[0], text: seed.quotes.map((q) => q.text).join(" ").slice(0, 590) };

function painted(canvas: Canvas) {
  const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  let opaque = 0;
  for (let i = 3; i < data.length; i += 4 * 97) if (data[i] > 0) opaque++;
  return opaque;
}

describe("engine canvas (50 template × 4 rasio)", () => {
  it("merender semua template di semua rasio tanpa error dan menghasilkan piksel", () => {
    let n = 0;
    for (const t of templates) {
      for (const r of Object.values(RATIO_DIMS)) {
        const c = createCanvas(Math.round(r.w / 4), Math.round(r.h / 4));
        expect(() => renderDesignToCanvas(c as never, t, quote)).not.toThrow();
        expect(painted(c)).toBeGreaterThan(100);
        n++;
      }
    }
    expect(n).toBe(200);
  });

  it("mendukung opsi studio (perataan, ukuran, teks kustom) dan teks panjang", () => {
    const t = templates[30];
    for (const align of ["left", "center", "right"] as const) {
      for (const size of ["sm", "md", "lg"] as const) {
        const c = createCanvas(540, 675);
        expect(() => renderDesignToCanvas(c as never, t, longQuote, { align, size, customText: "Teks kustom\nbaris dua" })).not.toThrow();
      }
    }
  });

  it("wrapCanvasText membungkus per kata & menghormati baris baru", () => {
    const c = createCanvas(200, 50);
    const ctx = c.getContext("2d");
    ctx.font = "20px sans-serif";
    const lines = wrapCanvasText(ctx as never, "satu dua tiga empat lima enam tujuh\ndelapan", 120);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines[lines.length - 1]).toBe("delapan");
  });

  it("menulis contoh PNG untuk inspeksi visual", () => {
    fs.mkdirSync("/tmp/kr-samples", { recursive: true });
    const picks: [string, DesignTemplate, keyof typeof RATIO_DIMS][] = [
      ["obsidian-916", templates[0], "9:16"],
      ["bauhaus-45", templates[1], "4:5"],
      ["tarot-11", templates[5], "1:1"],
      ["terminal-169", templates[22], "16:9"],
    ];
    for (const [name, t, r] of picks) {
      const c = createCanvas(RATIO_DIMS[r].w / 3, RATIO_DIMS[r].h / 3);
      renderDesignToCanvas(c as never, t, quote);
      fs.writeFileSync(`/tmp/kr-samples/${name}.png`, c.toBuffer("image/png"));
    }
    expect(fs.readdirSync("/tmp/kr-samples").length).toBeGreaterThanOrEqual(4);
  });
});
