"use client";

import { useRouter } from "next/navigation";
import { FormError } from "@/components/AuthPage";
import { Banner } from "@/components/Panel";
import { ProfileFields, readProfile } from "@/components/ProfileFields";
import { useSite } from "@/lib/site";
import { ApiError, getProfile, saveProfile } from "@/lib/api";
import { useForm } from "@/lib/useForm";

export default function ProfilePage() {
  const router = useRouter();
  const { profile, setProfile, leave } = useSite();
  const { errors, busy, form } = useForm(async (sent) => {
    try {
      await saveProfile(readProfile(sent));
      setProfile(await getProfile());
      router.push("/");
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 401) leave(); // the login ran out
      else throw problem;
    }
  });

  return (
    <main className="page pt-4 pb-12">
      <Banner title="Your food rules" tint="bg-turmeric" food={[["Veg Thali"], ["Idli Sambar"], ["Butter Chicken"], ["Quinoa Salad", "Healthy"]]}>
        Set them once. Genie checks every dish against them.
      </Banner>
      <form {...form} className="mt-6 grid gap-6">
        <div className="question-cards"><ProfileFields saved={profile} errors={errors} /></div>
        <FormError message={errors.form} />
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-[1.75rem] bg-sand px-6 py-4">
          <p className="text-soft">
            Logged in as {profile.email}.{" "}
            <button type="button" className="min-h-11 text-ink underline underline-offset-4" onClick={leave}>Log out</button>
          </p>
          <button className="button-main" disabled={busy}>{busy ? "Saving…" : "Save my rules"}</button>
        </div>
      </form>
    </main>
  );
}
