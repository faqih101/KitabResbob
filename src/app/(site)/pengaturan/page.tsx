import type { Metadata } from "next";
import { PengaturanView } from "@/components/views/PengaturanView";

export const metadata: Metadata = { title: "Pengaturan", description: "Tema, ukuran huruf, Mode Aman, serta ekspor/impor cadangan data." };

export default function Page() {
  return <PengaturanView />;
}
