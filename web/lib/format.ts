export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** "tree_nut" -> "tree nut" */
export const plain = (word: string) => word.replaceAll("_", " ");

export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export const day = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** The most of one dish the server accepts. Kept in step with MAX_QUANTITY in the API. */
export const MAX_QUANTITY = 50;
