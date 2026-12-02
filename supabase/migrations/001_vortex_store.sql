-- VORTEX CLIENT Supabase Schema
CREATE TABLE IF NOT EXISTS store_categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS store_products (
  id TEXT PRIMARY KEY,
  cape_id TEXT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_coins INT NOT NULL DEFAULT 0,
  rarity TEXT NOT NULL DEFAULT 'Common',
  badge TEXT,
  texture_url TEXT,
  image_url TEXT,
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_coin_balances (
  user_id TEXT PRIMARY KEY,
  username TEXT,
  balance INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_inventory (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS user_equipped_items (
  user_id TEXT PRIMARY KEY,
  cape_id TEXT,
  pet_id TEXT,
  cosmetic_id TEXT,
  particle_id TEXT,
  name_effect_id TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS store_transactions (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  amount_coins INT NOT NULL,
  idempotency_key TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pet_configurations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  image_url TEXT,
  rarity TEXT DEFAULT 'Epic',
  price_coins INT DEFAULT 25000
);

CREATE TABLE IF NOT EXISTS cape_configurations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  texture_url TEXT NOT NULL,
  animated BOOLEAN DEFAULT FALSE,
  rarity TEXT DEFAULT 'Rare',
  price_coins INT DEFAULT 20000
);
