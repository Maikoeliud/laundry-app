import { useState, type FormEvent } from "react";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field } from "../components/Field";
import type { Order, Service } from "../types";
import { intl, money, sum } from "../utils";

interface Props {
  services: Service[];
  onSave: (order: Order) => void | Promise<void>;
  initialClient?: string;
  initialPhone?: string;
}

export function OrderForm({ services, onSave, initialClient = "", initialPhone = "" }: Props) {
  const [client, setClient] = useState(initialClient);
  const [phone, setPhone] = useState(initialPhone);
  const [qty, setQty] = useState<Record<string, number>>({});
  const items = services
    .filter((s) => qty[s.id] > 0)
    .map((s) => ({ name: s.name, price: s.price, qty: qty[s.id] }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!items.length) return alert("Choose at least one service.");
    if (!/^254\d{9}$/.test(intl(phone))) return alert("Enter a phone number like 0712345678.");
    await onSave({ id: 0, client: client.trim(), phone, items,
      status: "Washing", date: new Date().toLocaleDateString() });
    setClient(""); setPhone(""); setQty({});
  }

  return (
    <Card title="New order">
      <form onSubmit={submit}>
        <Field label="Client name" required value={client} onChange={(e) => setClient(e.target.value)} />
        <Field label="Phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        {services.map((s) => (
          <Field key={s.id} label={`${s.name} (${money(s.price)})`} type="number" min="0"
            value={qty[s.id] ?? ""} placeholder="0"
            onChange={(e) => setQty({ ...qty, [s.id]: Math.floor(Number(e.target.value)) })} />
        ))}
        <Button primary type="submit">Save order: {money(sum(items))}</Button>
      </form>
    </Card>
  );
}
