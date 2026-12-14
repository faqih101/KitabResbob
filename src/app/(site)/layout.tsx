import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { getContent } from "@/lib/content";

/** Konten publik di-cache (ISR) 60 dtk; perubahan CMS memanggil revalidatePath sehingga langsung tampil. */
export const revalidate = 60;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const content = await getContent();
  return (
    <AppProvider content={content}>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
