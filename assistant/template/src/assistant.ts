// What the assistant knows here and may do, in one hook. The app's own
// functions do the work (orders.ts); the assistant only gets told about them.
// Every call: https://docs.insurgeai.com/docs/developers/assistant/which-call
import { useAction, useFacts, usePanel } from "@insurge-ai/assistant/react";

import { addOrder, allOrders, checkOrder, ITEMS, orderOf, STATUSES, type NewOrder } from "./orders";

export function useOrdersAssistant(dialog: { open(): void; close(): void }) {
  // Its chat, at the side of the page.
  usePanel({
    title: "Orders assistant",
    hello: "Hi! Ask me about today's orders, or tell me what to add.",
    starters: ["Which orders are still waiting?", "Add 6 croissants for Priya", "How do I mark an order ready?"],
    look: "match", // the app's own typeface, button colour and corners
  });

  // Who is asking, and where they are.
  useFacts({ screen: "Orders", role: "Counter staff" });

  // Looking something up. It runs when the assistant needs it.
  useAction<{ status?: string; customer?: string }>({
    name: "find_orders",
    title: "Find orders",
    description: "The bakery's orders, by status or by a part of the customer's name. With neither, all of them.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: { status: { type: "string", enum: [...STATUSES] }, customer: { type: "string" } },
    },
    execute: ({ status, customer }) =>
      allOrders()
        .filter((o) => (!status || o.status === status) && (!customer || o.customer.toLowerCase().includes(customer.toLowerCase())))
        .map(({ saveId: _, ...order }) => order),
  });

  // Saving something. The assistant fills in the app's own form; nothing is
  // saved until the person presses Save order, or says yes.
  useAction<NewOrder>({
    name: "add_order",
    title: "Add an order",
    button: "Save order",
    check: "the name and how many",
    description: "Adds one order to the list.",
    effect: "save",
    inputSchema: {
      type: "object",
      required: ["customer", "item", "quantity"],
      properties: {
        customer: { type: "string", title: "Customer" },
        item: { type: "string", title: "Item", enum: ITEMS },
        quantity: { type: "integer", title: "How many" },
      },
    },
    preview: (order) => {
      checkOrder(order);
      return {};
    },
    form: { in: "#new-order", submit: "#save-order", open: dialog.open, close: dialog.close },
    execute: async (order, { id }) => {
      const made = await addOrder(order, id);
      dialog.close();
      return made;
    },
    outcome: (id) => {
      const made = orderOf(id);
      return made ? { state: "done", result: made } : { state: "none" };
    },
    made: "#orders tbody tr:first-child",
  });
}
