"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/AuthPage";
import { ProfileFields, readProfile } from "@/components/ProfileFields";
import { useSite } from "@/components/Site";
import { getProfile, saveProfile } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const { profile, setProfile, leave } = useSite();
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await saveProfile(readProfile(event.currentTarget));
      setProfile(await getProfile());
      router.push("/");
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-8 pb-16 sm:px-6">
      <h1 className="mb-6 font-display text-[2.6rem] leading-tight">Your profile</h1>
      <form onSubmit={submit} className="grid gap-6">
        <ProfileFields saved={profile} />
        <FormError message={error} />
        <button className="button-main justify-self-start">Save</button>
        <p className="border-t border-line pt-5 text-soft">
          Logged in as {profile.email}.{" "}
          <button type="button" className="min-h-11 text-ink underline underline-offset-4" onClick={leave}>Log out</button>
        </p>
      </form>
    </main>
  );
}
