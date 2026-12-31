import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";

interface Staff {
  id: number;
  name: string;
  email: string;
  role: string;
}

export function StaffPage({ token }: { token: string }) {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setStaff(await api<Staff[]>("/staff", {}, token));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load staff.");
    }
  }

  useEffect(() => { void load(); }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api("/staff", { method: "POST", body: JSON.stringify(Object.fromEntries(form.entries())) }, token);
      event.currentTarget.reset();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add staff.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Staff and roles</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <article>
        <h2>Add staff</h2>
        <form onSubmit={submit}>
          <label>Name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Password<input name="password" type="password" minLength={8} required /></label>
          <label>Role<select name="role"><option>Manager</option><option>Cashier</option><option>Washer</option></select></label>
          <button className="primary" disabled={busy}>{busy ? "Adding..." : "Add staff"}</button>
        </form>
      </article>
      <article>
        <h2>Create customer account</h2>
        <form onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          const form = new FormData(event.currentTarget);
          try {
            await api("/customers", { method: "POST", body: JSON.stringify(Object.fromEntries(form.entries())) }, token);
            event.currentTarget.reset();
            window.alert("Customer account created. The customer can now sign in with their email and password.");
          } catch (e) {
            setError(e instanceof Error ? e.message : "Could not create customer.");
          } finally {
            setBusy(false);
          }
        }}>
          <label>Name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Phone<input name="phone" type="tel" /></label>
          <label>Password<input name="password" type="password" minLength={8} required /></label>
          <button className="primary" disabled={busy}>{busy ? "Creating..." : "Create customer"}</button>
        </form>
      </article>
      {staff.map((person) => <article key={person.id}><h2>{person.name}</h2><p>{person.email} - {person.role}</p></article>)}
    </section>
  );
}
