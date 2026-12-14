"use client";

import { useEffect, useRef } from "react";
import { drawStylizedPlaceholderQR } from "@/lib/qr";

interface Props {
  image: string;
  canvasSize: number;
  canvasId?: string;
  canvasStyle?: React.CSSProperties;
  imgStyle?: React.CSSProperties;
  alt: string;
}

/** Menampilkan gambar QRIS dari Storage, atau placeholder bergaya bila belum diunggah. */
export function QrDisplay({ image, canvasSize, canvasId, canvasStyle, imgStyle, alt }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!image && ref.current) {
      drawStylizedPlaceholderQR(ref.current);
      // gambar ulang saat font web siap agar tulisan "QRIS Kreator" memakai Plus Jakarta Sans
      document.fonts?.ready.then(() => ref.current && drawStylizedPlaceholderQR(ref.current));
    }
  }, [image]);

  if (image) {
    // eslint-disable-next-line @next/next/no-img-element -- URL dinamis dari Supabase Storage; dimensi tetap oleh CSS
    return <img src={image} alt={alt} style={{ display: "block", ...imgStyle }} />;
  }
  return <canvas ref={ref} id={canvasId} width={canvasSize} height={canvasSize} style={{ display: "block", ...canvasStyle }} role="img" aria-label={alt} />;
}
