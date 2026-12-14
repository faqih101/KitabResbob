import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <div className="mx-auto mt-[8vh] w-full max-w-[26rem]">
      <div className="liquid-card p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h1 className="m-0 text-[1.1rem] font-bold">Admin CMS · KitabResbob</h1>
          <Link href="/" className="btn-pill">
            ← Situs
          </Link>
        </div>
        {isSupabaseConfigured() ? (
          <AdminLoginForm />
        ) : (
          <p className="m-0 text-[0.85rem] leading-[1.55] text-text-2">
            Supabase belum dikonfigurasi. Isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di environment, lalu deploy ulang.
          </p>
        )}
      </div>
    </div>
  );
}
