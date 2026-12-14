"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { loginAction } from "@/app/admin/actions";

export function AdminLoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setPending(true);
    setError("");
    const res = await loginAction({ email: fd.get("email"), password: fd.get("password") });
    setPending(false);
    if (!res.ok) return setError(res.error);
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <input className="form-input" name="email" type="email" placeholder="Email admin" autoComplete="username" required />
      <input className="form-input" name="password" type="password" placeholder="Password" autoComplete="current-password" required />
      {error && (
        <div role="alert" className="text-[0.82rem]" style={{ color: "#fb7185" }}>
          {error}
        </div>
      )}
      <button className="btn-primary" type="submit" disabled={pending}>
        {pending ? "Memeriksa..." : "Masuk Dashboard CMS"}
      </button>
    </form>
  );
}
