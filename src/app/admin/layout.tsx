import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin CMS", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="app-main">{children}</main>;
}
