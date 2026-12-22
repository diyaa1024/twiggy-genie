import type { Cart, ChatEvent, Order, Profile, ProfileInput } from "./types";

// Kept in localStorage: simple, and it survives a refresh. The trade-off is that a script
// injected into the page could read it, so the app never renders HTML from the API.
const TOKEN_KEY = "genie-token";

export const isLoggedIn = () => localStorage.getItem(TOKEN_KEY) !== null;
export const logOut = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function send(path: string, method = "GET", body?: unknown): Promise<Response> {
  const token = localStorage.getItem(TOKEN_KEY);
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (!response.ok) throw new ApiError(await readError(response), response.status);
  return response;
}

/** The API has three error shapes: a refusal, a plain message, and a list of invalid fields. */
async function readError(response: Response): Promise<string> {
  const body = await response.json().catch(() => null);
  if (body?.error?.message) return body.error.message;
  if (typeof body?.detail === "string") return body.detail;
  if (Array.isArray(body?.detail)) {
    const field = String(body.detail[0]?.loc?.at(-1) ?? "form").replaceAll("_", " ");
    return `Please check the ${field}: ${body.detail[0]?.msg}.`;
  }
  return "Something went wrong. Please try again.";
}

async function get<T>(path: string): Promise<T> {
  return (await send(path)).json();
}

export async function logIn(email: string, password: string): Promise<void> {
  const response = await send("/auth/login", "POST", { email, password });
  localStorage.setItem(TOKEN_KEY, (await response.json()).access_token);
}

export async function signUp(email: string, password: string, profile: ProfileInput): Promise<void> {
  const response = await send("/auth/signup", "POST", { email, password, profile });
  localStorage.setItem(TOKEN_KEY, (await response.json()).access_token);
}

export const getLocalities = () => get<Record<string, string[]>>("/localities");
export const getProfile = () => get<Profile>("/profile");
export const getCart = () => get<Cart>("/cart");
export const getOrders = () => get<Order[]>("/orders");
export const getOrder = (id: string) => get<Order>(`/orders/${id}`);

export async function saveProfile(profile: ProfileInput): Promise<void> {
  await send("/profile", "PUT", profile);
}

export async function setQuantity(dishId: string, quantity: number): Promise<Cart> {
  const change = { dish_id: dishId, quantity, mode: "set" };
  return (await send("/cart/items", "POST", change)).json();
}

export async function cancelOrder(id: string): Promise<Order> {
  return (await send(`/orders/${id}/cancel`, "POST")).json();
}

/** Sends one message and yields Genie's events as they arrive. */
export async function* chat(conversationId: string, message: string): AsyncGenerator<ChatEvent> {
  const response = await send("/chat", "POST", { conversation_id: conversationId, message });
  // Not EventSource, the browser's own reader: it can only make GET requests without headers.
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    waiting += value;
    // Events end with a blank line. A chunk can stop mid-event, so keep the rest for later.
    const events = waiting.split("\n\n");
    waiting = events.pop()!;
    for (const event of events) {
      const data = event.split("\n").find((line) => line.startsWith("data: "));
      if (data) yield JSON.parse(data.slice(6));
    }
  }
}
