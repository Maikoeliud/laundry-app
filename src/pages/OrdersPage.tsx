import { useState } from "react";
import { OrderCard } from "../features/OrderCard";
import { OrderForm } from "../features/OrderForm";
import type { Laundry } from "../useLaundry";

export interface Picked { name: string; phone: string }

export function OrdersPage({ data, picked }: { data: Laundry; picked?: Picked }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const shown = data.orders.filter((o) =>
    `${o.client} ${o.phone}`.toLowerCase().includes(search.toLowerCase()) &&
    (status === "All" || o.status === status));
  const codes = data.orders.map((o) => o.code ?? "");

  return (<>
    <OrderForm services={data.services} onSave={data.addOrder}
      initialClient={picked?.name} initialPhone={picked?.phone} />
    <div className="order-tools">
      <input aria-label="Search orders" placeholder="Search by name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
      <select aria-label="Filter order status" value={status} onChange={(e) => setStatus(e.target.value)}>
        {["All", "Washing", "Ready", "Paid", "Delivered"].map((value) => <option key={value}>{value}</option>)}
      </select>
    </div>
    {!shown.length && <p>No orders to show.</p>}
    {shown.map((o) => (
      <OrderCard key={o.id} order={o} usedCodes={codes} onChange={(c) => data.updateOrder(o.id, c)} />
    ))}
  </>);
}
