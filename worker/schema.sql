-- Схема Cloudflare D1 (SQLite) для «Дед, помоги»
-- Матрица цен: 0 (1-я задача) / 99 / 399 / 999 ₽ + номенклатура чеков СМЗ

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  receipt_name TEXT NOT NULL,
  amount_kopecks INTEGER NOT NULL CHECK (amount_kopecks > 0),
  currency TEXT NOT NULL DEFAULT 'RUB',
  entitlement_type TEXT NOT NULL CHECK (entitlement_type IN ('run_unlock', 'upsell_letter', 'subscription')),
  duration_days INTEGER,
  active INTEGER NOT NULL DEFAULT 1
);

INSERT INTO products (id, name, receipt_name, amount_kopecks, currency, entitlement_type, duration_days, active)
VALUES
  ('letter_upsell_99', 'Подготовка проекта письма (допродажа к документу)', 'Подготовка проекта письма', 9900, 'RUB', 'upsell_letter', NULL, 1),
  ('doc_explain_299', 'Разбор документа', 'Разбор документа', 9900, 'RUB', 'run_unlock', NULL, 1),
  ('letter_full_299', 'Подготовка проекта письма', 'Подготовка проекта письма', 9900, 'RUB', 'run_unlock', NULL, 1),
  ('tg_bot_299', 'Доступ к сервису на 30 дней', 'Доступ к сервису на 30 дней', 39900, 'RUB', 'subscription', 30, 1),
  ('all_access_999', 'Месячный абонемент сервиса «Дед, помоги» на 30 дней', 'Месячный абонемент сервиса «Дед, помоги» на 30 дней', 99900, 'RUB', 'subscription', 30, 1)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  receipt_name = excluded.receipt_name,
  amount_kopecks = excluded.amount_kopecks,
  entitlement_type = excluded.entitlement_type,
  duration_days = excluded.duration_days,
  active = excluded.active;

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('document', 'letter')),
  client_token TEXT NOT NULL,
  source_text TEXT,
  has_images INTEGER NOT NULL DEFAULT 0,
  user_context TEXT,
  preview_json TEXT NOT NULL,
  full_json TEXT NOT NULL,
  upsell_letter_json TEXT,
  status TEXT NOT NULL DEFAULT 'preview' CHECK (status IN ('preview', 'paid')),
  upsell_paid INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_runs_client_token ON runs(id, client_token);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL REFERENCES products(id),
  run_id TEXT REFERENCES runs(id),
  email TEXT NOT NULL,
  amount_kopecks INTEGER NOT NULL CHECK (amount_kopecks > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'expired')),
  is_test INTEGER NOT NULL DEFAULT 0,
  access_code TEXT,
  tg_chat_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  email TEXT NOT NULL,
  access_code TEXT NOT NULL UNIQUE,
  telegram_user_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  starts_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_code ON subscriptions(access_code);
CREATE INDEX IF NOT EXISTS idx_subscriptions_email ON subscriptions(email, status);

CREATE TABLE IF NOT EXISTS free_trials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('document', 'letter')),
  run_id TEXT NOT NULL REFERENCES runs(id),
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(email, kind)
);

CREATE INDEX IF NOT EXISTS idx_free_trials_ip ON free_trials(ip_hash, created_at);

CREATE TABLE IF NOT EXISTS telegram_trials (
  telegram_user_id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS telegram_sessions (
  telegram_user_id TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'document' CHECK (mode IN ('document', 'letter')),
  email TEXT,
  awaiting_state TEXT,
  pending_json TEXT,
  last_run_id TEXT,
  last_update_id INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
