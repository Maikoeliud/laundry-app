import type { Item, Order } from "./types";

export const BUSINESS = "Sparkle Laundry";
export const money = (n: number) => `KSh ${n.toLocaleString()}`;
export const sum = (items: Item[]) => items.reduce((s, i) => s + i.price * i.qty, 0);
export const intl = (p: string) => p.replace(/\D/g, "").replace(/^0/, "254");
export const describe = (items: Item[]) => items.map((i) => `${i.qty} x ${i.name}`).join(", ");
//  Utils
export function pickupLink(o: Order, via: "sms" | "whatsapp") {
  const due = o.status === "Ready" ? ` Amount due: ${money(sum(o.items))}.` : "";
  const text = encodeURIComponent(
    `Hello ${o.client}, your order (${describe(o.items)}) at ${BUSINESS} is ready for pick up.${due} Thank you!`);
  return via === "sms"
    ? `sms:+${intl(o.phone)}?body=${text}`
    : `https://wa.me/${intl(o.phone)}?text=${text}`;
}
