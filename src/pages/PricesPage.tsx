import { Button } from "../components/Button";
import { Field } from "../components/Field";
import type { Laundry } from "../useLaundry";

export function PricesPage({ data }: { data: Laundry }) {
  const { services, setServices } = data;
  function add() {
    const name = prompt("Service name")?.trim();
    if (name) void data.addService(name);
  }

  return (<>
    {services.map((s) => (
      <Field key={s.id} label={s.name} type="number" min="0" value={s.price}
        onChange={(e) => setServices(services.map((x) =>
          x.id === s.id ? { ...x, price: Number(e.target.value) } : x))} />
    ))}
    <Button onClick={add}>Add service</Button>
  </>);
}
