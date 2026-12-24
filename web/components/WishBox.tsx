"use client";

type Props = { onSend: (message: string) => void; busy: boolean; hint: string; button?: string; start?: string };

export function WishBox({ onSend, busy, hint, button = "Send", start = "" }: Props) {
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message")).trim();
    if (!message || busy) return;
    form.message.value = "";
    onSend(message);
  }
  return (
    <form onSubmit={submit} className="flex gap-2.5">
      <input name="message" aria-label="Message to Genie" placeholder={hint} defaultValue={start} maxLength={1000} autoComplete="off" className="field min-w-0" />
      <button className="button-main flex-none" disabled={busy}>{button}</button>
    </form>
  );
}
