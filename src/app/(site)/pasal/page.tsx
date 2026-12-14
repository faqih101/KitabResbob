import type { Metadata } from "next";
import { PasalView } from "@/components/views/PasalView";

export const metadata: Metadata = { title: "Arsip Pasal & Sabda", description: "Cari, simpan favorit, dan buat kartu PNG dari pasal-pasal komunitas Nicegang." };

export default function Page() {
  return <PasalView />;
}
