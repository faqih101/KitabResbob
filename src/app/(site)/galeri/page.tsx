import type { Metadata } from "next";
import { GaleriView } from "@/components/views/GaleriView";

export const metadata: Metadata = { title: "Galeri Wallpaper", description: "25 gaya wallpaper artistik dengan ekspor PNG HD dalam 4 rasio." };

export default function Page() {
  return <GaleriView />;
}
