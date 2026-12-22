"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormError } from "@/components/AuthPage";
import { ProfileFields, readProfile } from "@/components/ProfileFields";
import { ApiError, getProfile, logOut, saveProfile } from "@/lib/api";
import type { Profile } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProfile()
      .then(setProfile)
      .catch((problem: ApiError) => {
        if (problem.status === 401) router.replace("/login");
        else setError(problem.message);
      });
  }, [router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await saveProfile(readProfile(event.currentTarget));
      router.push("/");
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <Link href="/" className="font-display text-2xl font-bold">Genie</Link>
      <h1 className="mt-8 mb-6 font-display text-4xl font-bold">Your profile</h1>
      {profile && (
        <form onSubmit={submit} className="grid gap-6">
          <ProfileFields saved={profile} />
          <FormError message={error} />
          <div className="flex flex-wrap gap-3">
            <button className="button-main">Save</button>
            <Link href="/" className="button-quiet grid place-items-center">Back</Link>
          </div>
          <p className="border-t border-line pt-5 text-soft">
            Logged in as {profile.email}.{" "}
            <button type="button" className="min-h-11 text-ink underline underline-offset-4"
              onClick={() => { logOut(); router.replace("/login"); }}>
              Log out
            </button>
          </p>
        </form>
      )}
      {!profile && <FormError message={error} />}
    </main>
  );
}
