// The bakery's orders. They stay in this browser: there is no server here.
// In your app these are the calls to your own API.
import { useSyncExternalStore } from "react";

export const ITEMS = ["Sourdough loaf", "Croissant", "Cinnamon roll", "Birthday cake"];
export const STATUSES = ["Waiting", "Baking", "Ready"] as const;

export interface NewOrder {
  customer: string;
  item: string;
  quantity: number;
}
export interface Order extends NewOrder {
  number: number;
  status: (typeof STATUSES)[number];
  /** The assistant's id for the yes that made it, so one yes makes one order. */
  saveId?: string;
}

const KEY = "orders";
const FIRST: Order[] = [
  { number: 101, customer: "Asha Rao", item: "Sourdough loaf", quantity: 2, status: "Ready" },
  { number: 102, customer: "Tom Baker", item: "Croissant", quantity: 12, status: "Baking" },
  { number: 103, customer: "Mei Lin", item: "Birthday cake", quantity: 1, status: "Waiting" },
];

let orders: Order[] = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? FIRST;
const hearing = new Set<() => void>();

function keep(next: Order[]) {
  orders = next;
  localStorage.setItem(KEY, JSON.stringify(orders));
  hearing.forEach((hear) => hear());
}

export function useOrders(): Order[] {
  return useSyncExternalStore((hear) => {
    hearing.add(hear);
    return () => hearing.delete(hear);
  }, () => orders);
}

export const allOrders = () => orders;
export const orderOf = (saveId: string) => orders.find((o) => o.saveId === saveId);

/** Throws in words a person can read: the assistant says them as they are. */
export function checkOrder({ customer, item, quantity }: NewOrder): void {
  if (!customer.trim()) throw new Error("Who is the order for?");
  if (!ITEMS.includes(item)) throw new Error(`We bake ${ITEMS.join(", ")}.`);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 200) throw new Error("An order is for 1 to 200 pieces.");
}

export async function addOrder(order: NewOrder, saveId?: string): Promise<Order> {
  checkOrder(order);
  const had = saveId && orderOf(saveId);
  if (had) return had;
  const made: Order = { ...order, customer: order.customer.trim(), number: Math.max(100, ...orders.map((o) => o.number)) + 1, status: "Waiting", saveId };
  keep([made, ...orders]);
  return made;
}

export function setStatus(number: number, status: Order["status"]): void {
  keep(orders.map((o) => (o.number === number ? { ...o, status } : o)));
}
