import { Button } from "../components/Button";
import { Card } from "../components/Card";
import type { Method, Order } from "../types";
import { describe, money, pickupLink, sum } from "../utils";
import { api } from "../api";

interface Props {
  order: Order;
  usedCodes: string[];
  onChange: (changes: Partial<Order>) => void;
}

export function OrderCard({ order: o, usedCodes, onChange }: Props) {
  const due = sum(o.items);

  function notify(via: "sms" | "whatsapp") {
    if (via === "sms") window.location.href = pickupLink(o, via);
    else window.open(pickupLink(o, via), "_blank");
    onChange({ notified: true });
  }

  function pay(method: Method) {
    const amount = prompt(`Amount received by ${method} (due ${money(due)})`);
    if (amount === null) return;
    if (Number(amount) !== due) return alert(`Payment must be exactly ${money(due)}.`);
    let code = "";
    if (method === "M-Pesa") {
      code = (prompt("M-Pesa confirmation code") ?? "").trim().toUpperCase();
      if (!code) return;
      if (usedCodes.includes(code)) return alert("That code was already used.");
    }
    onChange({ status: "Paid", method, code });
  }

  async function requestMpesa() {
    const token = localStorage.getItem("laundry-token");
    if (!token) return;
    const phone = window.prompt("M-Pesa phone number", o.phone);
    if (!phone) return;
    try {
      await api("/payments/mpesa/stk", {
        method: "POST",
        body: JSON.stringify({ orderId: o.id, phone }),
      }, token);
      window.alert("STK Push sent. Waiting for the customer's M-Pesa confirmation.");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Could not start M-Pesa payment.");
    }
  }

  return (
    <Card title={`${o.client}: ${money(due)}`} tone={o.status}>
      <ol className="timeline" aria-label="Order status timeline">
        {(["Washing", "Ready", "Paid", "Delivered"] as const).map((step, index) => {
          const currentIndex = ["Washing", "Ready", "Paid", "Delivered"].indexOf(o.status);
          return <li key={step} className={index <= currentIndex ? "complete" : ""}>{step}</li>;
        })}
      </ol>
      <p>{describe(o.items)}</p>
      <p>{o.phone}, received {o.date}</p>
      <p><strong>{o.status}</strong>{o.method && ` by ${o.method} ${o.code}`}{o.notified && ", client messaged"}</p>
      {o.status === "Washing" && <Button onClick={() => onChange({ status: "Ready" })}>Mark as ready</Button>}
      {(o.status === "Ready" || o.status === "Paid") && (<>
        <Button onClick={() => notify("sms")}>Send SMS</Button>
        <Button onClick={() => notify("whatsapp")}>Send WhatsApp</Button>
      </>)}
      {o.status === "Ready" && (<>
        <Button onClick={() => pay("Cash")}>Record cash</Button>
        <Button onClick={() => void requestMpesa()}>Request M-Pesa</Button>
        <Button onClick={() => pay("M-Pesa")}>Record manual M-Pesa</Button>
      </>)}
      {o.status === "Paid" && <Button onClick={() => onChange({ status: "Delivered" })}>Mark as delivered</Button>}
    </Card>
  );
}
