import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string };

export function Field({ label, ...props }: Props) {
  return (
    <label>
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}
