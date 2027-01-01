import "dotenv/config";
import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import jwt from "jsonwebtoken";
import pg from "pg";

const app = express();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const statuses = new Set(["Washing", "Ready", "Paid", "Delivered"]);
const methods = new Set(["Cash", "M-Pesa"]);

function sign(user) {
  return jwt.sign({ sub: user.id, laundryId: user.laundry_id, role: user.role ?? "Owner" }, process.env.JWT_SECRET, { expiresIn: "12h" });
}

function requireRole(...roles) {
  return (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: "You do not have permission for this action." });
}

function customerAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  if (!token) return res.status(401).json({ error: "Sign in required." });
  try {
    req.customer = jwt.verify(token, process.env.JWT_SECRET);
    if (!req.customer.customerId) throw new Error("Not a customer token");
    next();
  } catch {
    res.status(401).json({ error: "Session expired. Please sign in again." });
  }
}

function auth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  if (!token) return res.status(401).json({ error: "Sign in required." });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Session expired. Please sign in again." });
  }
}

app.post("/api/auth/register", async (req, res) => {
  const { laundryName, name, email, password } = req.body;
  if (!laundryName?.trim() || !name?.trim() || !email?.trim() || password?.length < 8)
    return res.status(400).json({ error: "Complete all fields and use an 8-character password." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const laundry = await client.query("INSERT INTO laundries (name) VALUES ($1) RETURNING id", [laundryName.trim()]);
    const hash = await bcrypt.hash(password, 12);
    const user = await client.query(
      "INSERT INTO users (laundry_id,name,email,password_hash,role) VALUES ($1,$2,$3,$4,'Owner') RETURNING id,name,email,laundry_id,role",
      [laundry.rows[0].id, name.trim(), email.trim().toLowerCase(), hash]
    );
    await client.query("INSERT INTO services (laundry_id,name,price) VALUES ($1,'Car wash',300),($1,'Carpet',500),($1,'Mat',150),($1,'Duvet',350)", [laundry.rows[0].id]);
    await client.query("COMMIT");
    res.status(201).json({ token: sign(user.rows[0]), user: user.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(error.code === "23505" ? 409 : 500).json({ error: error.code === "23505" ? "That email is already registered." : "Registration failed." });
  } finally {
    client.release();
  }
});

app.post("/api/auth/login", async (req, res) => {
  const result = await pool.query("SELECT id,name,email,password_hash,laundry_id,role FROM users WHERE email=$1", [req.body.email?.trim().toLowerCase()]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(req.body.password ?? "", user.password_hash)))
    return res.status(401).json({ error: "Incorrect email or password." });
  res.json({ token: sign(user), user: { id: user.id, name: user.name, email: user.email, laundry_id: user.laundry_id, role: user.role } });
});

app.get("/api/me", auth, async (req, res) => {
  const result = await pool.query("SELECT u.id,u.name,u.email,u.laundry_id,u.role,l.name AS laundry_name FROM users u JOIN laundries l ON l.id=u.laundry_id WHERE u.id=$1", [req.user.sub]);
  res.json(result.rows[0]);
});

app.post("/api/staff", auth, requireRole("Owner", "Manager"), async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!["Manager", "Cashier", "Washer"].includes(role) || !name?.trim() || !email?.trim() || password?.length < 8)
    return res.status(400).json({ error: "Enter valid staff details and an allowed role." });
  const hash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    "INSERT INTO users (laundry_id,name,email,password_hash,role) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,role",
    [req.user.laundryId, name.trim(), email.trim().toLowerCase(), hash, role]
  );
  res.status(201).json(result.rows[0]);
});

app.get("/api/staff", auth, requireRole("Owner", "Manager"), async (req, res) => {
  const result = await pool.query("SELECT id,name,email,role FROM users WHERE laundry_id=$1 ORDER BY created_at", [req.user.laundryId]);
  res.json(result.rows);
});

app.post("/api/customers", auth, requireRole("Owner", "Manager", "Cashier"), async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name?.trim() || !email?.trim() || password?.length < 8)
    return res.status(400).json({ error: "Enter a valid customer name, email and 8-character password." });
  const hash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    "INSERT INTO customers (laundry_id,name,email,password_hash,phone) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (laundry_id,email) DO UPDATE SET name=EXCLUDED.name,phone=EXCLUDED.phone RETURNING id,name,email,phone",
    [req.user.laundryId, name.trim(), email.trim().toLowerCase(), hash, phone?.trim() ?? null]
  );
  res.status(201).json(result.rows[0]);
});

app.post("/api/customer/auth/register", async (req, res) => {
  const { laundryId, name, email, password, phone } = req.body;
  if (!laundryId || !name?.trim() || !email?.trim() || password?.length < 8)
    return res.status(400).json({ error: "Complete all fields and use an 8-character password." });
  const hash = await bcrypt.hash(password, 12);
  try {
    const result = await pool.query(
      "INSERT INTO customers (laundry_id,name,email,password_hash,phone) VALUES ($1,$2,$3,$4,$5) RETURNING id,laundry_id,name,email,phone",
      [laundryId, name.trim(), email.trim().toLowerCase(), hash, phone?.trim() ?? null]
    );
    res.status(201).json({ token: jwt.sign({ customerId: result.rows[0].id, laundryId: result.rows[0].laundry_id }, process.env.JWT_SECRET, { expiresIn: "12h" }), customer: result.rows[0] });
  } catch (error) {
    res.status(error.code === "23505" ? 409 : 500).json({ error: error.code === "23505" ? "That email is already registered." : "Registration failed." });
  }
});

app.post("/api/customer/auth/login", async (req, res) => {
  const result = await pool.query("SELECT id,laundry_id,name,email,password_hash,phone FROM customers WHERE email=$1", [req.body.email?.trim().toLowerCase()]);
  const customer = result.rows[0];
  if (!customer || !(await bcrypt.compare(req.body.password ?? "", customer.password_hash)))
    return res.status(401).json({ error: "Incorrect email or password." });
  res.json({ token: jwt.sign({ customerId: customer.id, laundryId: customer.laundry_id }, process.env.JWT_SECRET, { expiresIn: "12h" }), customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone } });
});

app.get("/api/customer/orders", customerAuth, async (req, res) => {
  const result = await pool.query("SELECT id,client,phone,items,status,received_date AS date,notified,pickup_requested_at FROM orders WHERE laundry_id=$1 AND customer_id=$2 ORDER BY created_at DESC", [req.customer.laundryId, req.customer.customerId]);
  res.json(result.rows);
});

app.post("/api/customer/orders/:id/pickup-request", customerAuth, async (req, res) => {
  const result = await pool.query(
    "UPDATE orders SET pickup_requested_at=COALESCE(pickup_requested_at,NOW()) WHERE id=$1 AND laundry_id=$2 AND customer_id=$3 AND status='Ready' RETURNING id,status,pickup_requested_at",
    [req.params.id, req.customer.laundryId, req.customer.customerId]
  );
  if (!result.rows[0]) return res.status(409).json({ error: "This order is not ready for pickup or could not be found." });
  res.json(result.rows[0]);
});

app.get("/api/services", auth, async (req, res) => {
  const result = await pool.query("SELECT id,name,price FROM services WHERE laundry_id=$1 ORDER BY id", [req.user.laundryId]);
  res.json(result.rows);
});

app.post("/api/services", auth, async (req, res) => {
  const { name, price } = req.body;
  if (!name?.trim() || Number(price) < 0) return res.status(400).json({ error: "Enter a valid service and price." });
  const result = await pool.query("INSERT INTO services (laundry_id,name,price) VALUES ($1,$2,$3) RETURNING id,name,price", [req.user.laundryId, name.trim(), Number(price)]);
  res.status(201).json(result.rows[0]);
});

app.put("/api/services/:id", auth, async (req, res) => {
  const result = await pool.query("UPDATE services SET name=COALESCE($1,name),price=COALESCE($2,price) WHERE id=$3 AND laundry_id=$4 RETURNING id,name,price", [req.body.name?.trim(), req.body.price === undefined ? null : Number(req.body.price), req.params.id, req.user.laundryId]);
  if (!result.rows[0]) return res.status(404).json({ error: "Service not found." });
  res.json(result.rows[0]);
});

app.get("/api/orders", auth, async (req, res) => {
  const result = await pool.query("SELECT id,client,phone,items,status,received_date AS date,notified,method,code FROM orders WHERE laundry_id=$1 ORDER BY created_at DESC", [req.user.laundryId]);
  res.json(result.rows);
});

app.get("/api/reports/summary", auth, async (req, res) => {
  const result = await pool.query(`
    SELECT
      COUNT(*)::int AS total_orders,
      COUNT(*) FILTER (WHERE status IN ('Washing', 'Ready'))::int AS active_orders,
      COUNT(*) FILTER (WHERE status = 'Ready')::int AS ready_orders,
      COUNT(*) FILTER (WHERE status = 'Delivered')::int AS delivered_orders,
      COALESCE(SUM((item->>'price')::numeric * (item->>'qty')::int)
        FILTER (WHERE status IN ('Paid', 'Delivered')), 0)::numeric AS revenue
    FROM orders
    CROSS JOIN LATERAL jsonb_array_elements(items) AS item
    WHERE laundry_id=$1
  `, [req.user.laundryId]);

  const statusResult = await pool.query(`
    SELECT status, COUNT(*)::int AS count
    FROM orders
    WHERE laundry_id=$1
    GROUP BY status
  `, [req.user.laundryId]);

  res.json({
    ...result.rows[0],
    status_counts: Object.fromEntries(statusResult.rows.map((row) => [row.status, row.count]))
  });
});

app.post("/api/orders", auth, async (req, res) => {
  const { client, phone, items } = req.body;
  if (!client?.trim() || !phone?.trim() || !Array.isArray(items) || !items.length)
    return res.status(400).json({ error: "Client, phone and at least one item are required." });
  const customer = await pool.query("SELECT id FROM customers WHERE laundry_id=$1 AND phone=$2 LIMIT 1", [req.user.laundryId, phone.trim()]);
  const result = await pool.query("INSERT INTO orders (laundry_id,customer_id,client,phone,items,status,received_date) VALUES ($1,$2,$3,$4,$5,'Washing',$6) RETURNING id,client,phone,items,status,received_date AS date,notified,method,code", [req.user.laundryId, customer.rows[0]?.id ?? null, client.trim(), phone.trim(), JSON.stringify(items), new Date().toLocaleDateString()]);
  res.status(201).json(result.rows[0]);
});

app.post("/api/payments/mpesa/stk", auth, requireRole("Owner", "Manager", "Cashier"), async (req, res) => {
  const { orderId, phone } = req.body;
  if (!process.env.MPESA_CONSUMER_KEY || !process.env.MPESA_CONSUMER_SECRET || !process.env.MPESA_SHORTCODE || !process.env.MPESA_PASSKEY)
    return res.status(503).json({ error: "M-Pesa is not configured. Add Daraja credentials to the server environment." });

  const order = await pool.query("SELECT id, client, items FROM orders WHERE id=$1 AND laundry_id=$2", [orderId, req.user.laundryId]);
  if (!order.rows[0]) return res.status(404).json({ error: "Order not found." });
  const amount = order.rows[0].items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
  const normalizedPhone = String(phone).replace(/\D/g, "").replace(/^0/, "254");
  if (!/^254\d{9}$/.test(normalizedPhone)) return res.status(400).json({ error: "Enter a valid M-Pesa phone number." });

  const environment = process.env.MPESA_ENV === "production" ? "api" : "sandbox";
  const credentials = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const tokenResponse = await fetch(`https://${environment}.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` }
  });
  const tokenBody = await tokenResponse.json();
  if (!tokenResponse.ok) return res.status(502).json({ error: "Could not authenticate with M-Pesa." });

  const timestamp = new Date().toISOString().replace(/[-T:.Z]/g, "").slice(0, 14);
  const password = Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`).toString("base64");
  const response = await fetch(`https://${environment}.safaricom.co.ke/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenBody.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.round(amount),
      PartyA: normalizedPhone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: normalizedPhone,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: `Laundry-${orderId}`,
      TransactionDesc: "Laundry payment"
    })
  });
  const result = await response.json();
  if (!response.ok || result.ResponseCode !== "0")
    return res.status(502).json({ error: result.errorMessage || result.ResponseDescription || "M-Pesa request failed." });

  await pool.query(
    "INSERT INTO mpesa_payments (laundry_id,order_id,checkout_request_id,merchant_request_id,phone,amount) VALUES ($1,$2,$3,$4,$5,$6)",
    [req.user.laundryId, orderId, result.CheckoutRequestID, result.MerchantRequestID, normalizedPhone, amount]
  );
  res.status(202).json({ status: "Pending", checkoutRequestId: result.CheckoutRequestID });
});

app.post("/api/payments/mpesa/callback", async (req, res) => {
  const callback = req.body?.Body?.stkCallback;
  if (!callback) return res.sendStatus(400);
  const result = await pool.query("SELECT id,order_id,laundry_id FROM mpesa_payments WHERE checkout_request_id=$1", [callback.CheckoutRequestID]);
  if (!result.rows[0]) return res.sendStatus(404);
  const metadata = Object.fromEntries((callback.CallbackMetadata?.Item ?? []).map((item) => [item.Name, item.Value]));
  const succeeded = callback.ResultCode === 0;
  const receipt = metadata.MpesaReceiptNumber ?? null;
  await pool.query("UPDATE mpesa_payments SET status=$1,receipt_code=$2,result_code=$3,result_description=$4,updated_at=NOW() WHERE checkout_request_id=$5", [succeeded ? "Successful" : "Failed", receipt, callback.ResultCode, callback.ResultDesc, callback.CheckoutRequestID]);
  if (succeeded) {
    await pool.query("UPDATE orders SET status='Paid',method='M-Pesa',code=$1 WHERE id=$2 AND laundry_id=$3", [receipt, result.rows[0].order_id, result.rows[0].laundry_id]);
  }
  res.sendStatus(200);
});

app.patch("/api/orders/:id", auth, async (req, res) => {
  const allowed = ["Washing", "Ready", "Paid", "Delivered"];
  const changes = req.body;
  if (changes.status && !statuses.has(changes.status)) return res.status(400).json({ error: "Invalid order status." });
  if (changes.method && !methods.has(changes.method)) return res.status(400).json({ error: "Invalid payment method." });
  const fields = [];
  const values = [];
  for (const key of ["status", "notified", "method", "code"]) {
    if (changes[key] !== undefined) {
      fields.push(`${key}=$${fields.length + 1}`);
      values.push(changes[key]);
    }
  }
  if (!fields.length) return res.status(400).json({ error: "No changes supplied." });
  values.push(req.params.id, req.user.laundryId);
  const result = await pool.query(`UPDATE orders SET ${fields.join(",")} WHERE id=$${values.length - 1} AND laundry_id=$${values.length} RETURNING id,client,phone,items,status,received_date AS date,notified,method,code`, values);
  if (!result.rows[0]) return res.status(404).json({ error: "Order not found." });
  res.json(result.rows[0]);
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong." });
});

app.listen(process.env.PORT || 3001, () => console.log(`Laundry API listening on ${process.env.PORT || 3001}`));
