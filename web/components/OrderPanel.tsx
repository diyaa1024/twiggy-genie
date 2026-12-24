import { clock } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { DishPicture } from "./DishPicture";
import { Panel } from "./Panel";
import { Slip } from "./Slip";

const HEADLINES: Record<OrderStatus, string> = {
  PLACED: "Your wish is in",
  ACCEPTED: "The kitchen said yes",
  PREPARING: "It’s being cooked",
  OUT_FOR_DELIVERY: "It’s on the way",
  DELIVERED: "Enjoy your food",
  CANCELLED: "This order is cancelled",
};
const NOW_OR_SOON: OrderStatus[] = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"];

type Props = { order: Order; justPlaced: boolean; onCancelled?: () => void };

/** One order across the whole page: the bill, and beside it what is happening now. */
export function OrderPanel({ order, justPlaced, onCancelled }: Props) {
  const coming = NOW_OR_SOON.includes(order.status);
  return (
    <Panel tint={coming ? "bg-turmeric" : "bg-sand"} className="grid items-center gap-8 p-4 sm:p-8 lg:grid-cols-[minmax(340px,440px)_minmax(0,1fr)] lg:gap-12">
      <Slip slip={{ kind: "order", order, justPlaced }} onCancelled={onCancelled} />
      <div className="order-first text-center lg:order-none">
        <h2 className="font-display text-[clamp(1.9rem,4vw,3.8rem)] leading-[1.02] text-balance">{HEADLINES[order.status]}</h2>
        {coming && <p className="mt-3 text-xl">With you by about <strong>{clock(order.estimated_delivery_at)}</strong></p>}
        <div className="mt-6 hidden flex-wrap justify-center gap-6 lg:flex">
          {order.items.slice(0, 3).map((item) => (
            <DishPicture key={item.dish_id} name={item.name} className={order.items.length === 1 ? "h-60" : "h-44"} />
          ))}
        </div>
      </div>
    </Panel>
  );
}
