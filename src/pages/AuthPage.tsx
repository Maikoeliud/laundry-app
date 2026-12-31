import { useState, type FormEvent } from "react";
import { api } from "../api";

interface AuthResult {
  token: string;
  user: { name: string; laundry_id: number };
}

export function AuthPage({ onAuthenticated }: { onAuthenticated: (token: string, account: "staff" | "customer") => void }) {
  const [register, setRegister] = useState(false);
  const [account, setAccount] = useState<"staff" | "customer">("staff");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const result = await api<AuthResult>(account === "customer" ? "/customer/auth/login" : register ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      onAuthenticated(result.token, account);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <span className="eyebrow">Laundry operations</span>
        <h1>Keep every order moving.</h1>
        <p>{register ? "Create your laundry workspace and start managing orders." : "Sign in to your laundry workspace."}</p>
        <form onSubmit={submitForm}>
          {register && <><label>Workspace name<input name="laundryName" required /></label><label>Your name<input name="name" required /></label></>}
          <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          <label>Password<input name="password" type="password" required minLength={8} autoComplete={register ? "new-password" : "current-password"} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? "Please wait..." : register ? "Create workspace" : "Sign in"}</button>
        </form>
        <button className="link" onClick={() => { setRegister(!register); setError(""); }}>
          {register ? "Already have a workspace? Sign in" : "New here? Create a workspace"}
        </button>
        <button className="link" onClick={() => { setAccount(account === "staff" ? "customer" : "staff"); setRegister(false); setError(""); }}>
          {account === "staff" ? "Customer order tracking" : "Staff sign in"}
        </button>
      </section>
    </main>
  );
}
