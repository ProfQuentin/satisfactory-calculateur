-- ============================================================
-- Migration 0001 : schéma initial (Cloudflare D1 / SQLite)
-- Idempotente : peut être relancée sans erreur (IF NOT EXISTS).
-- Tous les horodatages sont en millisecondes depuis l'époque Unix.
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  username        TEXT NOT NULL,
  username_lower  TEXT NOT NULL UNIQUE,   -- pseudo en minuscules : unicité insensible à la casse
  pin_hash        TEXT NOT NULL,          -- PBKDF2-SHA256, hexadécimal
  pin_salt        TEXT NOT NULL,          -- sel unique de 16 octets, hexadécimal
  pin_iterations  INTEGER NOT NULL,       -- itérations utilisées pour ce compte
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until    INTEGER,                -- NULL si pas verrouillé
  created_at      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,            -- SHA-256 du token de cookie (jamais le token en clair)
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS plans (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  data       TEXT NOT NULL,               -- JSON du plan d'usine
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_state (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,               -- JSON : tier, altUnlocked, achievements, collectibles
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_plans_user ON plans(user_id, updated_at DESC);
