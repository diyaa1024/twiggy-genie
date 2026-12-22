// The JSON the API sends. Kept in step with api/schemas.py.

export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";

export type Profile = {
  email: string;
  diet: Diet;
  allergens: string[];
  unverified_allergens: string[];
  default_budget: number | null;
  city: string;
  locality: string;
};

export type ProfileInput = {
  diet: Diet;
  allergens: string[];
  default_budget: number | null;
  city: string;
  locality: string;
};

export type Item = {
  dish_id: string;
  name: string;
  veg_type: "veg" | "egg" | "nonveg";
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type Cart = {
  restaurant: { id: string; name: string } | null;
  items: Item[];
  total: number;
  max_total: number | null;
  eta_minutes: number | null;
  problem: string | null;
};

export type Address = { locality: string; city: string };

export type Preview = {
  confirmation_id: string;
  restaurant_name: string;
  items: Item[];
  total: number;
  eta_minutes: number;
  delivery_address: Address;
  checks: { label: string; passed: boolean; detail: string }[];
  acknowledgement_required: string[];
  unverified_allergens: string[];
};

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export type Order = {
  order_id: string;
  status: OrderStatus;
  restaurant_name: string;
  items: Item[];
  total: number;
  estimated_delivery_at: string;
  delivery_address: Address;
  timeline: { status: OrderStatus; at: string; reached: boolean }[];
  can_cancel: boolean;
};

/** What a tool returned, or the reason it refused. */
export type ToolOutput = Record<string, unknown>;

export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "tool_call_started"; id: number; tool: string; input: Record<string, unknown> }
  | {
      type: "tool_call_finished";
      id: number;
      tool: string;
      ok: boolean;
      output: ToolOutput;
      duration_ms: number;
    }
  | { type: "preview"; preview: Preview }
  | { type: "order_placed"; order: Order }
  | { type: "error"; message: string }
  | { type: "done"; waiting_for_yes: boolean };
