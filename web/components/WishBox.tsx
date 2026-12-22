"use client";

type Props = { onSend: (message: string) => void; busy: boolean; hint: string; button?: string };

export function WishBox({ onSend, busy, hint, button = "Send" }: Props) {
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message")).trim();
    if (!message || busy) return;
    form.reset();
    onSend(message);
  }
  return (
    <form onSubmit={submit} className="flex gap-2.5">
      <input name="message" aria-label="Message to Genie" placeholder={hint} maxLength={1000} autoComplete="off" className="field" />
      <button className="button-main flex-none" disabled={busy}>{button}</button>
    </form>
  );
}
