"use client";

import { useRouter } from "next/navigation";
import { logoutAction } from "@/app/admin/actions";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="btn-pill btn-danger"
      onClick={async () => {
        await logoutAction();
        router.replace("/admin/login");
        router.refresh();
      }}
    >
      Keluar
    </button>
  );
}
