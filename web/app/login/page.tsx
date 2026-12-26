"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthPage, FormError } from "@/components/AuthPage";
import { logIn } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await logIn(String(data.get("email")), String(data.get("password")));
      router.replace("/");
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthPage title="Welcome back">
      <form onSubmit={submit} className="login-form">
        <label>
          <span className="font-semibold">Email</span>
          <input name="email" type="email" required autoComplete="email" className="field mt-1" />
        </label>
        <label>
          <span className="font-semibold">Password</span>
          <input name="password" type="password" required autoComplete="current-password" className="field mt-1" />
        </label>
        <FormError message={error} />
        <button className="button-main" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <p className="mt-6 mb-auto">
        New here? <Link href="/signup" className="font-semibold underline underline-offset-4">Create an account</Link>
      </p>
    </AuthPage>
  );
}
