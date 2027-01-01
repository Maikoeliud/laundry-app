import { useEffect, useState } from "react";
import { api } from "../api";
import type { Order } from "../types";
import { money, sum } from "../utils";

const steps = ["Washing", "Ready", "Paid", "Delivered"] as const;

export function CustomerPage({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number>();

  async function load() {
    try {
      setOrders(await api<Order[]>("/customer/orders", {}, token));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load orders.");
    }
  }

  useEffect(() => { void load(); }, [token]);

  async function requestPickup(orderId: number) {
    setBusyId(orderId);
    try {
      const updated = await api<Order>(`/customer/orders/${orderId}/pickup-request`, { method: "POST" }, token);
      setOrders((all) => all.map((order) => order.id === orderId ? { ...order, pickup_requested_at: updated.pickup_requested_at } : order));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send pickup request.");
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <main className="customer-shell">
      <header className="customer-topbar">
        <div><span className="eyebrow">Laundry tracker</span><h1>Your orders</h1><p>Follow each item from washing to pickup.</p></div>
        <button onClick={onLogout}>Sign out</button>
      </header>

      {error && <p className="error" role="alert">{error}</p>}
      {!orders.length && !error && <article className="customer-empty"><h2>No orders yet</h2><p>When your laundry is received, it will appear here automatically.</p></article>}

      <section className="customer-orders">
        {orders.map((order) => {
          const current = steps.indexOf(order.status);
          const nextMessage = order.status === "Washing"
            ? "Your laundry is in progress. We’ll notify you when it is ready."
            : order.status === "Ready"
              ? "Great news — your laundry is ready for pickup."
              : order.status === "Paid"
                ? "Payment received. We’re preparing your order for collection."
                : "Your order has been delivered.";
          return (
            <article className={`customer-order ${order.status}`} key={order.id}>
              <div className="customer-order-heading">
                <div><span className="eyebrow">Order #{order.id}</span><h2>{nextMessage}</h2></div>
                <span className={`status-pill ${order.status}`}>{order.status}</span>
              </div>
              <ol className="customer-timeline" aria-label="Order progress">
                {steps.map((step, index) => (
                  <li key={step} className={index <= current ? "complete" : ""}>
                    <span>{index + 1}</span><strong>{step}</strong>
                  </li>
                ))}
              </ol>
              <div className="customer-order-grid">
                <div>
                  <span className="detail-label">Received</span><strong>{order.date}</strong>
                  <span className="detail-label">Total</span><strong>{money(sum(order.items))}</strong>
                </div>
                <div>
                  <span className="detail-label">Items</span>
                  <p>{order.items.map((item) => `${item.qty} x ${item.name}`).join(" • ")}</p>
                </div>
              </div>
              {order.status === "Ready" && (
                order.pickup_requested_at
                  ? <p className="pickup-confirmation">Pickup requested. We’ll have your order ready at the counter.</p>
                  : <button className="primary" disabled={busyId === order.id} onClick={() => void requestPickup(order.id)}>
                      {busyId === order.id ? "Sending request..." : "Request pickup"}
                    </button>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}
