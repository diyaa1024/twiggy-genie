import { explain } from "./messages";
import type { Cart, ChatEvent, Menu, Order, Preview, Profile, ProfileInput, Restaurant } from "./types";

// Kept in localStorage: simple, and it survives a refresh. The trade-off is that a script
// injected into the page could read it, so the app never renders HTML from the API.
const TOKEN_KEY = "genie-token";

export function logOut() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.clear(); // the saved chat belongs to the person who is leaving
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string, // set when the server refused, such as "over_budget"
    readonly field?: string, // the form field it is about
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
    throw new ApiError("Can’t reach Twiggy. Check your internet connection and try again.", 0);
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const { message, field } = explain(response.status, problem);
    throw new ApiError(message, response.status, problem?.error?.code, field);
  }
  return response;
}

/** The words to show for anything that went wrong. Only our own errors are written for people. */
export const plainError = (problem: unknown): string =>
  problem instanceof ApiError ? problem.message : "Something went wrong. Please refresh the page and try again.";

/** Reads are tried twice, because a connection can drop at a bad moment. Only reads:
 *  repeating a failed order could place it twice. */
async function get<T>(path: string): Promise<T> {
  const response = await send(path).catch((problem: ApiError) => {
    if (problem.status > 0 && problem.status < 500) throw problem; // the server really said no
    return send(path);
  });
  return response.json();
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

/** Every open restaurant first, with only dishes that are safe for this person. */
export async function getRestaurants(query: string): Promise<Restaurant[]> {
  const search = new URLSearchParams({ limit: "20", ...(query && { query }) });
  return (await get<{ restaurants: Restaurant[] }>(`/restaurants?${search}`)).restaurants;
}

export const getMenu = (id: string) => get<Menu>(`/restaurants/${encodeURIComponent(id)}/menu`);

/** Extra permission the person gave by pressing a button that says exactly this. */
export type CartOptions = { start_new_cart?: boolean; max_total?: number };

export async function setQuantity(dishId: string, quantity: number, options: CartOptions = {}): Promise<Cart> {
  const change = { dish_id: dishId, quantity, mode: "set", ...options };
  return (await send("/cart/items", "POST", change)).json();
}

export async function previewOrder(): Promise<Preview> {
  return (await send("/orders/preview", "POST")).json();
}

export async function placeOrder(preview: Preview, typedTotal: number | null, acceptedRisk: boolean): Promise<Order> {
  const order = {
    confirmation_id: preview.confirmation_id,
    acknowledged_total: typedTotal,
    acknowledged_unverified_allergens: acceptedRisk ? preview.unverified_allergens : [],
  };
  return (await send("/orders", "POST", order)).json();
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
    const { done, value } = await reader.read().catch(() => {
      throw new ApiError("The connection dropped before Genie finished. Check your cart and orders, then ask again.", 0);
    });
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
