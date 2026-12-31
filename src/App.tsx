import { useState } from "react";
import { AuthPage } from "./pages/AuthPage";
import { Tabs } from "./components/Tabs";
import { ClientsPage } from "./pages/ClientsPage";
import { OrdersPage, type Picked } from "./pages/OrdersPage";
import { PricesPage } from "./pages/PricesPage";
import { ReportsPage } from "./pages/ReportsPage";
import { StaffPage } from "./pages/StaffPage";
import { CustomerPage } from "./pages/CustomerPage";
import { useLaundry } from "./useLaundry";
import "./styles.css";

function Workspace({ token, onLogout }: { token: string; onLogout: () => void }) {
  const data = useLaundry(token);
  const [tab, setTab] = useState("Orders");
  const [picked, setPicked] = useState<Picked>();
  const active = data.orders.filter((order) => order.status !== "Delivered").length;
  const ready = data.orders.filter((order) => order.status === "Ready").length;

  return (
    <main className="workspace">
      <header className="topbar">
        <div><span className="eyebrow">Laundry workspace</span><h1>Operations</h1></div>
        <button onClick={onLogout}>Sign out</button>
      </header>
      <section className="stats" aria-label="Order summary">
        <div><strong>{data.orders.length}</strong><span>Total orders</span></div>
        <div><strong>{active}</strong><span>In progress</span></div>
        <div><strong>{ready}</strong><span>Ready for pickup</span></div>
      </section>
      <Tabs names={["Orders", "Clients", "Prices", "Reports", "Staff"]} active={tab}
        onChange={(next) => { setPicked(undefined); setTab(next); }} />
      {data.loading && <p className="notice">Loading your workspace...</p>}
      {data.error && <p className="error" role="alert">{data.error} <button onClick={() => void data.refresh()}>Retry</button></p>}
      {!data.loading && tab === "Orders" && <OrdersPage data={data} picked={picked} />}
      {!data.loading && tab === "Clients" && <ClientsPage data={data} onPick={(client) => { setPicked(client); setTab("Orders"); }} />}
      {!data.loading && tab === "Prices" && <PricesPage data={data} />}
      {!data.loading && tab === "Reports" && <ReportsPage data={data} />}
      {!data.loading && tab === "Staff" && <StaffPage token={token} />}
    </main>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("laundry-token") ?? "");
  const [customerToken, setCustomerToken] = useState(() => localStorage.getItem("customer-token") ?? "");

  function authenticated(nextToken: string, account: "staff" | "customer") {
    localStorage.setItem(account === "staff" ? "laundry-token" : "customer-token", nextToken);
    if (account === "staff") setToken(nextToken);
    else setCustomerToken(nextToken);
  }

  function logout() {
    localStorage.removeItem("laundry-token");
    setToken("");
  }

  function customerLogout() {
    localStorage.removeItem("customer-token");
    setCustomerToken("");
  }

  if (customerToken) return <CustomerPage token={customerToken} onLogout={customerLogout} />;
  return token ? <Workspace token={token} onLogout={logout} /> : <AuthPage onAuthenticated={authenticated} />;
}
