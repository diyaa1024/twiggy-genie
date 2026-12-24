"use client";

import { ChatLog } from "@/components/ChatLog";
import { EmptyChat } from "@/components/EmptyChat";
import { useSite } from "@/lib/site";
import { Slip } from "@/components/Slip";
import { WishBox } from "@/components/WishBox";

export default function ChatPage() {
  const { genie } = useSite();
  const { items, slip, chatting } = genie;
  return (
    <main className={`grid h-[calc(100dvh-65px)] sm:h-[calc(100dvh-81px)] ${slip ? "lg:grid-cols-[minmax(0,1fr)_400px]" : ""}`}>
      <div className="flex min-h-0 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8">
          <div className="mx-auto max-w-2xl">
            {items.length === 0 && !chatting && <EmptyChat onSend={genie.send} busy={chatting} />}
            <ChatLog items={items} busy={chatting}>
              {/* On a phone the slip is part of the chat. */}
              {slip && <div className="mt-4 lg:hidden"><Slip slip={slip} /></div>}
            </ChatLog>
          </div>
        </div>
        <div className="mx-auto w-full max-w-2xl px-4 pt-3 pb-5 sm:px-0">
          <WishBox onSend={genie.send} busy={chatting} hint={items.length ? "Reply to Genie" : "Dosa, biryani, something light…"} />
          {items.length > 0 && (
            <button className="mt-1 min-h-11 text-sm text-soft underline underline-offset-4" disabled={chatting} onClick={genie.newChat}>
              Start a new chat
            </button>
          )}
        </div>
      </div>
      {slip && <aside className="hidden overflow-x-hidden overflow-y-auto px-6 pt-5 pb-6 lg:block"><Slip slip={slip} /></aside>}
    </main>
  );
}
