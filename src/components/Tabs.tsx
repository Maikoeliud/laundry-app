import { Button } from "./Button";

interface Props { names: string[]; active: string; onChange: (name: string) => void }

export function Tabs({ names, active, onChange }: Props) {
  return (
    <nav>
      {names.map((n) => (
        <Button key={n} primary={n === active} aria-pressed={n === active} onClick={() => onChange(n)}>{n}</Button>
      ))}
    </nav>
  );
}
