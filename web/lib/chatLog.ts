import type { ChatEvent, ToolOutput } from "./types";

export type Step = {
  id: number;
  tool: string;
  input: Record<string, unknown>;
  result?: { ok: boolean; output: ToolOutput; ms: number };
};

export type ChatItem =
  | { kind: "me" | "genie" | "error"; text: string }
  | { kind: "steps"; steps: Step[] };

/** The chat with one more event in it. Text and steps join the bubble before them. */
export function withEvent(items: ChatItem[], event: ChatEvent): ChatItem[] {
  const last = items.at(-1);
  if (event.type === "text") {
    return last?.kind === "genie"
      ? [...items.slice(0, -1), { ...last, text: last.text + event.text }]
      : [...items, { kind: "genie", text: event.text }];
  }
  if (event.type === "tool_call_started") {
    const step: Step = { id: event.id, tool: event.tool, input: event.input };
    return last?.kind === "steps"
      ? [...items.slice(0, -1), { ...last, steps: [...last.steps, step] }]
      : [...items, { kind: "steps", steps: [step] }];
  }
  if (event.type === "tool_call_finished" && last?.kind === "steps") {
    const result = { ok: event.ok, output: event.output, ms: event.duration_ms };
    const steps = last.steps.map((step) => (step.id === event.id ? { ...step, result } : step));
    return [...items.slice(0, -1), { ...last, steps }];
  }
  if (event.type === "error") return [...items, { kind: "error", text: event.message }];
  return items;
}

// sessionStorage: a refresh keeps the chat, and closing the tab forgets it.
const KEY = "genie-chat";
type SavedChat = { id: string; items: ChatItem[] };

export const saveChat = (saved: SavedChat) => sessionStorage.setItem(KEY, JSON.stringify(saved));

export function loadChat(): SavedChat | null {
  const saved = sessionStorage.getItem(KEY);
  return saved ? JSON.parse(saved) : null;
}

// A wish typed before signing up. It waits here until there is an account to send it from.
const WISH_KEY = "genie-wish";
export const saveWish = (wish: string) => sessionStorage.setItem(WISH_KEY, wish);
export const readWish = () => sessionStorage.getItem(WISH_KEY);

/** Reads the waiting wish and removes it, so it is sent only once. */
export function takeWish(): string | null {
  const wish = readWish();
  sessionStorage.removeItem(WISH_KEY);
  return wish;
}
