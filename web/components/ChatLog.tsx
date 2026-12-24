"use client";

import { useEffect, useRef } from "react";
import type { ChatItem } from "@/lib/chatLog";
import { StepsLine } from "./StepsLine";

type Props = {
  items: ChatItem[];
  busy: boolean;
  children?: React.ReactNode; // shown after the last message, and scrolled into view with it
};

export function ChatLog({ items, busy, children }: Props) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [items, busy]);
  const waiting = busy && items.at(-1)?.kind === "me";

  return (
    <div className="flex flex-col gap-4" aria-live="polite">
      {items.length === 0 && <p>What do you wish for? Try “spicy, under ₹300” or “kuch light sa”.</p>}
      {items.map((item, index) => {
        if (item.kind === "steps") return <StepsLine key={index} steps={item.steps} />;
        if (item.kind === "me")
          return <p key={index} className="max-w-[85%] self-end rounded-2xl rounded-br-sm border-2 border-ink bg-turmeric px-4 py-2.5 break-words">{item.text}</p>;
        return (
          <p key={index} className={`max-w-[58ch] break-words whitespace-pre-line ${item.kind === "error" ? "text-chilli" : ""}`}>
            {item.text.replaceAll("**", "")}
          </p>
        );
      })}
      {waiting && <p className="text-soft">Thinking…</p>}
      {children}
      <div ref={end} />
    </div>
  );
}
