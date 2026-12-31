import { Button } from "../components/Button";
import { Card } from "../components/Card";
import type { Laundry } from "../useLaundry";
import { intl, money, sum } from "../utils";
import type { Picked } from "./OrdersPage";

export function ClientsPage({ data, onPick }: { data: Laundry; onPick: (c: Picked) => void }) {
  const phones = [...new Set(data.orders.map((o) => intl(o.phone)))];
  if (!phones.length) return <p>Clients appear here after their first order.</p>;

  return (<>
    {phones.map((key) => {
      const mine = data.orders.filter((o) => intl(o.phone) === key);
      const spent = mine.filter((o) => o.status === "Paid" || o.status === "Delivered")
        .reduce((s, o) => s + sum(o.items), 0);
      const { client: name, phone } = mine[0];
      return (
        <Card key={key} title={name}>
          <p>{phone}. Orders: {mine.length}. Total paid: {money(spent)}</p>
          <Button onClick={() => onPick({ name, phone })}>New order</Button>
        </Card>
      );
    })}
  </>);
}
