import type { MetadataRoute } from "next";
import { VIEWS } from "@/lib/constants";

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://kitabresbob.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return VIEWS.map((v) => ({ url: `${base}${v.href === "/" ? "" : v.href}`, changeFrequency: "weekly", priority: v.href === "/" ? 1 : 0.7 }));
}
