import type { Metadata } from "next";
import { LabView } from "@/components/views/LabView";

export const metadata: Metadata = { title: "Lab & Kronik", description: "Studio kartu PNG, tes mentalitas, gacha sabda, kamus istilah, dan kronik komunitas." };

export default function Page() {
  return <LabView />;
}
