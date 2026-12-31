import { useEffect, useState } from "react";
import { api } from "../api";
import type { Order } from "../types";

export function CustomerPage({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Order[]>("/customer/orders", {}, token).then(setOrders).catch((e) => setError(e instanceof Error ? e.message : "Could not load orders."));
  }, [token]);

  return (
    <main className="workspace">
      <header className="topbar"><div><span className="eyebrow">Customer tracking</span><h1>Your laundry orders</h1></div><button onClick={onLogout}>Sign out</button></header>
      {error && <p className="error" role="alert">{error}</p>}
      {!orders.length && !error && <p className="notice">No orders linked to your account yet.</p>}
      {orders.map((order) => <article key={order.id} className={order.status}><h2>{order.status}</h2><p>{order.date} - {order.items.map((item) => `${item.qty} x ${item.name}`).join(", ")}</p></article>)}
    </main>
  );
}
