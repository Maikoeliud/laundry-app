CREATE TABLE IF NOT EXISTS laundries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  laundry_id INTEGER NOT NULL REFERENCES laundries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Owner',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'Owner';

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  laundry_id INTEGER NOT NULL REFERENCES laundries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(laundry_id, email)
);

CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  laundry_id INTEGER NOT NULL REFERENCES laundries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  UNIQUE(laundry_id, name)
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  laundry_id INTEGER NOT NULL REFERENCES laundries(id) ON DELETE CASCADE,
  customer_id INTEGER REFERENCES customers(id),
  client TEXT NOT NULL,
  phone TEXT NOT NULL,
  items JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'Washing',
  received_date TEXT NOT NULL,
  notified BOOLEAN NOT NULL DEFAULT FALSE,
  method TEXT,
  code TEXT,
  pickup_requested_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_requested_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS mpesa_payments (
  id SERIAL PRIMARY KEY,
  laundry_id INTEGER NOT NULL REFERENCES laundries(id) ON DELETE CASCADE,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  checkout_request_id TEXT NOT NULL UNIQUE,
  merchant_request_id TEXT,
  phone TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  receipt_code TEXT,
  result_code INTEGER,
  result_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS orders_mpesa_code
  ON orders(laundry_id, code) WHERE code IS NOT NULL;

  ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'staff';
