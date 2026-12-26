"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthPage, FormError } from "@/components/AuthPage";
import { ProfileFields, readProfile } from "@/components/ProfileFields";
import { signUp } from "@/lib/api";

export default function SignUpPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    try {
      await signUp(String(data.get("email")), String(data.get("password")), readProfile(form));
      router.replace("/");
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthPage title="Tell Genie once, and it remembers">
      <form onSubmit={submit} className="signup-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="font-semibold">Email</span>
            <input name="email" type="email" required autoComplete="email" className="field mt-1" />
          </label>
          <label>
            <span className="font-semibold">Password</span>
            <input name="password" type="password" required minLength={8} maxLength={128}
              autoComplete="new-password" className="field mt-1" />
            <span className="text-soft">At least 8 characters</span>
          </label>
        </div>
        <ProfileFields />
        <FormError message={error} />
        <button className="button-main" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
      </form>
      <p className="mt-6">
        Have an account? <Link href="/login" className="font-semibold underline underline-offset-4">Log in</Link>
      </p>
    </AuthPage>
  );
}
