CREATE TABLE IF NOT EXISTS bishu_orders (
  id uuid PRIMARY KEY,
  cart uuid NOT NULL,
  expires_at timestamptz NOT NULL,
  items jsonb NOT NULL,
  mail_sent_at timestamptz,
  mail_claimed_until timestamptz
);

CREATE TABLE IF NOT EXISTS bishu_reservations (
  order_id uuid NOT NULL REFERENCES bishu_orders (id) ON DELETE CASCADE,
  product text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product)
);
CREATE INDEX IF NOT EXISTS bishu_orders_expires_at ON bishu_orders (expires_at);
