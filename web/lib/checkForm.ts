import { FIELD_MESSAGES } from "./messages";

/** One message for each field that needs fixing. "form" is for problems with no field. */
export type FieldErrors = Record<string, string | undefined>;

/** "none" is an answer, not an allergy. */
const NO_ALLERGY = ["none", "no", "nil", "na", "n/a", "nothing"];

export const typedAllergies = (text: string): string[] =>
  text
    .split(",")
    .map((word) => word.trim())
    .filter((word) => word && !NO_ALLERGY.includes(word.toLowerCase()));

/** Checks a form before sending it, so every mistake shows at once, next to its field.
 *  This only saves a trip: the server checks the same rules again. */
export function checkForm(form: HTMLFormElement): FieldErrors {
  const data = new FormData(form);
  const errors: FieldErrors = {};

  if (data.has("email")) {
    const email = String(data.get("email")).trim();
    if (!email) errors.email = "Enter your email address.";
    else if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = FIELD_MESSAGES.email;
  }
  if (data.has("password")) {
    const length = [...String(data.get("password"))].length;
    const isNew = form.password.autocomplete === "new-password";
    if (!length) errors.password = isNew ? "Choose a password." : "Enter your password.";
    else if (length > 128 || (isNew && length < 8)) errors.password = FIELD_MESSAGES.password;
  }
  if (data.has("other_allergies")) {
    const typed = typedAllergies(String(data.get("other_allergies")));
    if (typed.some((word) => word.length > 30 || !/^[A-Za-z][A-Za-z _-]*$/.test(word)))
      errors.other_allergies = FIELD_MESSAGES.other_allergies;
    else if (typed.length + data.getAll("allergens").length > 20)
      errors.other_allergies = FIELD_MESSAGES.too_many_allergies;
  }
  if (data.has("budget")) {
    const budget = Number(data.get("budget"));
    // badInput: the browser hides text that isn't a number, so the value looks empty.
    const wrong = form.budget.validity.badInput || !Number.isInteger(budget) || budget < 1 || budget > 100_000;
    if (wrong && (data.get("budget") !== "" || form.budget.validity.badInput)) errors.budget = FIELD_MESSAGES.budget;
  }
  if (form.city && !(data.get("city") && data.get("locality"))) errors.city = FIELD_MESSAGES.city;
  return errors;
}
