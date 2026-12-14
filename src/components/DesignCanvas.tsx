"use client";

import { useEffect, useRef, type CSSProperties, type MutableRefObject } from "react";
import { renderDesignToCanvas, type CanvasQuote, type RenderOptions } from "@/lib/canvas/engine";
import { ensureCanvasFonts } from "@/lib/canvas/fonts";
import type { DesignTemplate } from "@/types/content";

interface Props {
  template: DesignTemplate;
  quote: CanvasQuote;
  width: number;
  height: number;
  options?: RenderOptions;
  className?: string;
  style?: CSSProperties;
  canvasRef?: MutableRefObject<HTMLCanvasElement | null>;
  label?: string;
}

/** Kanvas yang selalu menggambar ulang desain saat template/kutipan/opsi berubah. */
export function DesignCanvas({ template, quote, width, height, options, className, style, canvasRef, label }: Props) {
  const innerRef = useRef<HTMLCanvasElement | null>(null);
  const { align, size, customText } = options ?? {};

  useEffect(() => {
    const canvas = innerRef.current;
    if (!canvas) return;
    let alive = true;
    const draw = () => {
      if (alive && innerRef.current) renderDesignToCanvas(innerRef.current, template, quote, { align, size, customText });
    };
    draw();
    // Gambar ulang setelah font web siap (kanvas tidak otomatis ikut berganti font).
    ensureCanvasFonts().then(draw);
    return () => {
      alive = false;
    };
  }, [template, quote, width, height, align, size, customText]);

  return (
    <canvas
      ref={(el) => {
        innerRef.current = el;
        if (canvasRef) canvasRef.current = el;
      }}
      width={width}
      height={height}
      className={className}
      style={style}
      role="img"
      aria-label={label ?? `${template.name} — ${quote.pasal}`}
    />
  );
}
