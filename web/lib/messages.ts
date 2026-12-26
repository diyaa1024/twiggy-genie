// Every error a person can read, in one place. The API's own messages are written for
// programs and AI models too, so the technical ones are replaced here.

/** Answers to a field that was filled in wrongly. The names are the form's input names. */
export const FIELD_MESSAGES = {
  email: "Enter a full email address, like name@example.com.",
  password: "Use a password between 8 and 128 characters.",
  other_allergies: "Use only English letters, up to 30 for each allergy, with commas between them.",
  too_many_allergies: "That is more than 20 allergies. Please list the 20 most important.",
  budget: "Enter a whole number from 1 to 1,00,000, or leave it empty.",
  city: "Choose a city and an area that we deliver to.",
};

const EMAIL_TAKEN = "That email already has an account. Log in, or use a different email.";
const BROKEN = "Something went wrong on our side. Please try again in a minute.";
const NOT_ACCEPTED = "Something in that wasn’t right. Please check it and try again.";

/** The API's names for the form's fields. */
const FORM_NAMES: Record<string, keyof typeof FIELD_MESSAGES> = {
  email: "email",
  password: "password",
  allergens: "other_allergies",
  default_budget: "budget",
  city: "city",
  locality: "city",
};
const OTHER_FIELDS: Record<string, string> = {
  message: "Keep your message under 1,000 characters.",
  query: "Keep your search under 100 characters.",
  quantity: "You can order up to 50 of one dish.",
};

/** Refusals whose own words are technical. The others already read well, so they stay. */
const REFUSALS: Record<string, string> = {
  confirmation_not_found: "We couldn’t confirm that order, so nothing was placed.",
  confirmation_used: "That order was already placed.",
  confirmation_expired: "You had 5 minutes to confirm, and they ran out. Nothing was placed.",
  cart_changed: "Your cart, a price or your food rules changed. Nothing was placed.",
  empty_cart: "Your cart is empty. If you just ordered, look in Orders.",
  dish_not_found: "We can’t find that dish. It may be off the menu.",
  order_not_found: "We can’t find that order on your account.",
};

export type ErrorBody = {
  error?: { code: string; message: string };
  detail?: string | { loc: (string | number)[]; msg: string }[];
} | null;

export type Explained = { message: string; field?: string };

/** Turns any failed answer from the API into words for a person, and the field it is about. */
export function explain(status: number, body: ErrorBody): Explained {
  if (body?.error) return { message: REFUSALS[body.error.code] ?? body.error.message };
  if (status === 503) return { message: "Genie can’t chat right now. You can still order from the menus." };
  if (status >= 500) return { message: BROKEN };
  if (status === 404) return { message: "We can’t find that restaurant. It may have left Twiggy." };
  if (status === 409) return { message: EMAIL_TAKEN, field: "email" };

  const detail = body?.detail;
  if (Array.isArray(detail)) {
    // Never show detail.msg: it is the rule itself, such as a pattern.
    const name = String(detail[0]?.loc.filter((part) => typeof part === "string").at(-1));
    const field = FORM_NAMES[name];
    return field ? { message: FIELD_MESSAGES[field], field } : { message: OTHER_FIELDS[name] ?? NOT_ACCEPTED };
  }
  if (status === 422) return { message: FIELD_MESSAGES.city, field: "city" };
  return { message: detail ?? NOT_ACCEPTED }; // wrong password, logged out, too many messages
}
