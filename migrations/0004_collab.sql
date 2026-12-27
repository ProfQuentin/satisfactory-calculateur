-- ============================================================
-- Migration 0004 : Espace collaboratif (usines partagées)
-- À exécuter phrase par phrase dans la console D1, AVANT de
-- pousser le patch (voir PATCH.txt). Idempotente : relançable
-- sans risque (CREATE TABLE / INDEX IF NOT EXISTS).
--
-- Modèle :
--   collab_factories : une usine nommée, plateforme PS5 (4 membres
--     max) ou PC (16 max), code d'invitation unique, progression
--     partagée (JSON {tier, altUnlocked}) + révision.
--   collab_members   : membres ; role = 'admin' (créateur) ou
--     'member'. Seul l'admin vire un membre / régénère le code /
--     supprime l'usine.
--   collab_plans     : plans de l'usine ; revision sert à détecter
--     les conflits (jamais d'écrasement silencieux).
--   collab_messages  : discussion sous chaque plan (500 derniers
--     messages conservés par plan, élagage côté serveur).
-- Tous les horodatages sont en millisecondes depuis l'époque Unix.
-- ============================================================

CREATE TABLE IF NOT EXISTS collab_factories (id TEXT PRIMARY KEY, name TEXT NOT NULL, platform TEXT NOT NULL, max_members INTEGER NOT NULL, invite_code TEXT NOT NULL UNIQUE, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, progress_data TEXT NOT NULL DEFAULT '{"tier":null,"altUnlocked":[]}', progress_revision INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS collab_members (factory_id TEXT NOT NULL REFERENCES collab_factories(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL DEFAULT 'member', joined_at INTEGER NOT NULL, PRIMARY KEY (factory_id, user_id));
CREATE TABLE IF NOT EXISTS collab_plans (id TEXT PRIMARY KEY, factory_id TEXT NOT NULL REFERENCES collab_factories(id) ON DELETE CASCADE, name TEXT NOT NULL, data TEXT NOT NULL, author_id TEXT REFERENCES users(id) ON DELETE SET NULL, author_name TEXT NOT NULL DEFAULT '', updated_by TEXT REFERENCES users(id) ON DELETE SET NULL, updated_by_name TEXT NOT NULL DEFAULT '', revision INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS collab_messages (id TEXT PRIMARY KEY, factory_id TEXT NOT NULL REFERENCES collab_factories(id) ON DELETE CASCADE, plan_id TEXT NOT NULL REFERENCES collab_plans(id) ON DELETE CASCADE, author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, author_name TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_collab_members_user ON collab_members(user_id);
CREATE INDEX IF NOT EXISTS idx_collab_plans_factory ON collab_plans(factory_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_collab_messages_plan ON collab_messages(plan_id, created_at DESC);
