"use client";

import { useState } from "react";
import { ApiError, plainError } from "./api";
import { checkForm, type FieldErrors } from "./checkForm";

/** What login, sign-up and the profile share: check, send, and show what needs fixing. */
export function useForm(save: (form: HTMLFormElement) => Promise<void>) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  function show(form: HTMLFormElement, found: FieldErrors) {
    setErrors(found);
    const first = [...form.elements].find((input) => found[(input as HTMLInputElement).name]);
    (first as HTMLElement | undefined)?.focus();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (busy) return;
    const found = checkForm(form);
    if (Object.keys(found).length) return show(form, found);
    setErrors({});
    setBusy(true);
    try {
      await save(form);
    } catch (problem) {
      const field = (problem instanceof ApiError && problem.field) || "form";
      show(form, { [field]: plainError(problem) });
    } finally {
      setBusy(false);
    }
  }

  /** Editing a field takes its message away. */
  function onInput(event: React.FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement;
    const field = name === "locality" ? "city" : name;
    if (errors[field] || errors.form) setErrors({ ...errors, [field]: undefined, form: undefined });
  }

  // noValidate: our own messages instead of the browser's pop-ups, which differ in each browser.
  return { errors, busy, form: { onSubmit, onInput, noValidate: true } };
}
