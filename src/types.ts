export type Status = "Washing" | "Ready" | "Paid" | "Delivered";
export type Method = "Cash" | "M-Pesa";
export interface Service { id: number; name: string; price: number }
export interface Item { name: string; price: number; qty: number }
export interface Order {
  id: number; client: string; phone: string; items: Item[]; status: Status;
  date: string; notified?: boolean; method?: string; code?: string;
  pickup_requested_at?: string;
}
