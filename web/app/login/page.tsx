"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthPage, FormError } from "@/components/AuthPage";
import { TextField } from "@/components/TextField";
import { logIn } from "@/lib/api";
import { useForm } from "@/lib/useForm";

export default function LoginPage() {
  const router = useRouter();
  const { errors, busy, form } = useForm(async (sent) => {
    const data = new FormData(sent);
    await logIn(String(data.get("email")).trim(), String(data.get("password")));
    router.replace("/");
  });

  return (
    <AuthPage title="Welcome back">
      <form {...form} className="login-form">
        <TextField name="email" type="email" autoComplete="email" error={errors.email}
          label={<span className="font-semibold">Email</span>} />
        <TextField name="password" type="password" autoComplete="current-password" error={errors.password}
          label={<span className="font-semibold">Password</span>} />
        <FormError message={errors.form} />
        <button className="button-main" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <p className="mt-6 mb-auto">
        New here? <Link href="/signup" className="font-semibold underline underline-offset-4">Create an account</Link>
      </p>
    </AuthPage>
  );
}
