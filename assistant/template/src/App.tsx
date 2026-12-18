import { useState, type FormEvent } from "react";

import { useOrdersAssistant } from "./assistant";
import { addOrder, ITEMS, setStatus, STATUSES, useOrders, type Order } from "./orders";

const EMPTY = { customer: "", item: ITEMS[0], quantity: 1 };

export function App() {
  const orders = useOrders();
  const [adding, setAdding] = useState(false);
  const [wrong, setWrong] = useState("");
  useOrdersAssistant({ open: () => setAdding(true), close: () => setAdding(false) });

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      await addOrder({ customer: String(form.get("customer")), item: String(form.get("item")), quantity: Number(form.get("quantity")) });
      setWrong("");
      setAdding(false);
    } catch (err) {
      setWrong((err as Error).message);
    }
  }

  return (
    <main>
      <header>
        <h1>Corner Bakery orders</h1>
        <button type="button" onClick={() => setAdding(true)}>New order</button>
      </header>

      {adding ? (
        <form id="new-order" onSubmit={save} aria-label="New order">
          <label>Customer <input name="customer" defaultValue={EMPTY.customer} autoFocus /></label>
          <label>Item <select name="item" defaultValue={EMPTY.item}>{ITEMS.map((i) => <option key={i}>{i}</option>)}</select></label>
          <label>How many <input name="quantity" type="number" min={1} max={200} defaultValue={EMPTY.quantity} /></label>
          <button id="save-order" type="submit">Save order</button>
          <button type="button" className="quiet" onClick={() => setAdding(false)}>Cancel</button>
          {wrong ? <p role="alert">{wrong}</p> : null}
        </form>
      ) : null}

      <table id="orders">
        <thead><tr><th>Order</th><th>Customer</th><th>Item</th><th>How many</th><th>Status</th></tr></thead>
        <tbody>{orders.map((o) => <Row key={o.number} order={o} />)}</tbody>
      </table>
    </main>
  );
}

function Row({ order }: { order: Order }) {
  return (
    <tr>
      <td>{order.number}</td>
      <td>{order.customer}</td>
      <td>{order.item}</td>
      <td>{order.quantity}</td>
      <td>
        <select aria-label={`Status of order ${order.number}`} value={order.status} onChange={(e) => setStatus(order.number, e.target.value as Order["status"])}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </td>
    </tr>
  );
}
