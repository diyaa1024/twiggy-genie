import { Thali } from "./Illustrations";

/** The frame around login and sign-up: a form on the left, the thali on the right. */
export function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh overflow-hidden">
      <main className="w-full max-w-xl px-6 py-10 md:px-14 md:py-16">
        <p className="font-display text-2xl font-bold">Genie</p>
        <h1 className="mt-8 mb-6 font-display text-4xl leading-tight font-bold text-balance">
          {title}
        </h1>
        {children}
      </main>
      <Thali className="fixed top-1/2 left-[36rem] hidden w-[42rem] max-w-none -translate-y-1/2 lg:block" />
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="text-chilli">
      {message}
    </p>
  ) : null;
}
