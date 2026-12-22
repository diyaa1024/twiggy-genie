export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** "tree_nut" -> "tree nut" */
export const plain = (word: string) => word.replaceAll("_", " ");

export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
