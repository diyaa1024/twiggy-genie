"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthPage, FormError } from "@/components/AuthPage";
import { ProfileFields, readProfile } from "@/components/ProfileFields";
import { TextField } from "@/components/TextField";
import { signUp } from "@/lib/api";
import { useForm } from "@/lib/useForm";

export default function SignUpPage() {
  const router = useRouter();
  const { errors, busy, form } = useForm(async (sent) => {
    const data = new FormData(sent);
    await signUp(String(data.get("email")).trim(), String(data.get("password")), readProfile(sent));
    router.replace("/");
  });

  return (
    <AuthPage title="Tell Genie once, and it remembers">
      <form {...form} className="signup-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="email" type="email" autoComplete="email" error={errors.email}
            label={<span className="font-semibold">Email</span>} />
          <TextField name="password" type="password" autoComplete="new-password" error={errors.password}
            hint="At least 8 characters" label={<span className="font-semibold">Password</span>} />
        </div>
        <ProfileFields errors={errors} />
        <FormError message={errors.form} />
        <button className="button-main" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
      </form>
      <p className="mt-6">
        Have an account? <Link href="/login" className="font-semibold underline underline-offset-4">Log in</Link>
      </p>
    </AuthPage>
  );
}
