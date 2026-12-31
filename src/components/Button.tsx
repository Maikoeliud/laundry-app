import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean };

export function Button({ primary, className = "", type = "button", ...props }: Props) {
  return <button type={type} className={`${primary ? "primary" : ""} ${className}`} {...props} />;
}
