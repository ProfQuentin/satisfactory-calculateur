-- ============================================================
-- Migration 0003 : avis des joueurs (note 1-5 étoiles + commentaire)
-- À exécuter phrase par phrase dans la console D1 (voir PATCH.txt).
-- Un seul avis par compte (user_id UNIQUE), modifiable par son auteur.
-- hidden = 1 : avis masqué (3 signalements ou modération).
-- discord_handle : vrai pseudo Discord unique (ex. tintin_001),
-- sert à reconnaître le compte admin de Quentin. Il se remplit
-- à sa prochaine connexion Discord.
-- ============================================================

ALTER TABLE users ADD COLUMN discord_handle TEXT;
CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, rating INTEGER NOT NULL, comment TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS review_reports (review_id TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE, reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, PRIMARY KEY (review_id, reporter_id));
CREATE INDEX IF NOT EXISTS idx_reviews_visible ON reviews(hidden, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_review_reports_review ON review_reports(review_id);
