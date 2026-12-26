type Props = React.ComponentProps<"input"> & {
  name: string;
  label: React.ReactNode;
  error?: string;
  hint?: string;
};

/** A labelled input. When something is wrong with it, the message takes the hint's place. */
export function TextField({ label, error, hint, className, ...input }: Props) {
  const note = `${input.name}-note`;
  return (
    <div className={className}>
      <label htmlFor={input.name}>{label}</label>
      <input id={input.name} className="field mt-1" aria-invalid={!!error} aria-describedby={note} {...input} />
      <FieldNote id={note} error={error} hint={hint} />
    </div>
  );
}

export function FieldNote({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  return (
    <p id={id} aria-live="polite" className={error ? "text-chilli" : "text-soft"}>{error ?? hint}</p>
  );
}
