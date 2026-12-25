-- ============================================================
-- Migration 0002 : connexion Discord (optionnelle, en plus du PIN)
-- À coller en UN bloc dans la console D1 (voir PATCH.txt).
-- pin_set = 0 pour les comptes créés via Discord sans PIN :
-- ils pourront définir un PIN depuis « Mon compte ».
-- ============================================================

ALTER TABLE users ADD COLUMN discord_id TEXT;
ALTER TABLE users ADD COLUMN discord_username TEXT;
ALTER TABLE users ADD COLUMN discord_avatar TEXT;
ALTER TABLE users ADD COLUMN pin_set INTEGER NOT NULL DEFAULT 1;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_discord_id ON users(discord_id);
