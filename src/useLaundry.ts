import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import type { Order, Service } from "./types";

export function useLaundry(token: string) {
  const [services, setServiceState] = useState<Service[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [report, setReport] = useState<ReportSummary>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextServices, nextOrders, nextReport] = await Promise.all([
        api<Service[]>("/services", {}, token),
        api<Order[]>("/orders", {}, token),
        api<ReportSummary>("/reports/summary", {}, token),
      ]);
      setServiceState(nextServices);
      setOrders(nextOrders);
      setReport(nextReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your data.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void refresh(); }, [refresh]);

  const addOrder = async (order: Order) => {
    const saved = await api<Order>("/orders", {
      method: "POST",
      body: JSON.stringify({ client: order.client, phone: order.phone, items: order.items }),
    }, token);
    setOrders((all) => [saved, ...all]);
  };

  const updateOrder = async (id: number, changes: Partial<Order>) => {
    const saved = await api<Order>(`/orders/${id}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    }, token);
    setOrders((all) => all.map((o) => o.id === id ? saved : o));
  };

  const setServices = async (next: Service[]) => {
    const previous = services;
    setServiceState(next);
    try {
      await Promise.all(next.filter((service) => {
        const old = previous.find((item) => item.id === service.id);
        return old && (old.name !== service.name || old.price !== service.price);
      }).map((service) => api<Service>(`/services/${service.id}`, {
        method: "PUT",
        body: JSON.stringify({ name: service.name, price: service.price }),
      }, token)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save services.");
      await refresh();
    }
  };

  const addService = async (name: string) => {
    const service = await api<Service>("/services", {
      method: "POST",
      body: JSON.stringify({ name, price: 0 }),
    }, token);
    setServiceState((all) => [...all, service]);
  };

  return { services, setServices, addService, orders, addOrder, updateOrder, report, loading, error, refresh };
}
export type Laundry = ReturnType<typeof useLaundry>;

export interface ReportSummary {
  total_orders: number;
  active_orders: number;
  ready_orders: number;
  delivered_orders: number;
  revenue: string;
  status_counts: Record<string, number>;
}
