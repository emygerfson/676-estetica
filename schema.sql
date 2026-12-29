CREATE TABLE IF NOT EXISTS availabilities (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  start TEXT NOT NULL,
  "end" TEXT NOT NULL,
  slots INTEGER NOT NULL,
  services TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_availabilities_date_start
  ON availabilities(date, start);

CREATE TABLE IF NOT EXISTS closures (
  date TEXT PRIMARY KEY,
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  client TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  vehicle TEXT NOT NULL DEFAULT '',
  plate TEXT NOT NULL DEFAULT '',
  service TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'solicitado',
  observations TEXT NOT NULL DEFAULT '',
  price REAL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointments_date_time
  ON appointments(date, time);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  phone_digits TEXT NOT NULL UNIQUE,
  vehicle TEXT NOT NULL DEFAULT '',
  plate TEXT NOT NULL DEFAULT '',
  interest TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'manual',
  stage TEXT NOT NULL DEFAULT 'novo',
  opt_in_promo INTEGER NOT NULL DEFAULT 1,
  notes TEXT NOT NULL DEFAULT '',
  contact_count INTEGER NOT NULL DEFAULT 1,
  last_contact_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_promo_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_leads_last_contact
  ON leads(last_contact_at);

CREATE TABLE IF NOT EXISTS lead_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'vitrine',
  service TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lead_events_created_at
  ON lead_events(created_at);

CREATE TABLE IF NOT EXISTS app_configs (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
