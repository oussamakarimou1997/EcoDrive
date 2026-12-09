CREATE TABLE IF NOT EXISTS faq_entries (
 id TEXT PRIMARY KEY, question TEXT NOT NULL, answer TEXT NOT NULL,
 category TEXT NOT NULL CHECK(category IN ('training','prices','transport','branches','branch-info','instructors')),
 source_ref TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','rejected','archived')),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS faq_entries_status ON faq_entries(status,updated_at);
CREATE TABLE IF NOT EXISTS faq_knowledge_chunks (id TEXT PRIMARY KEY, entry_id TEXT NOT NULL REFERENCES faq_entries(id), revision INTEGER NOT NULL, text TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS faq_search_stats (day TEXT NOT NULL, category TEXT NOT NULL, outcome TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,category,outcome));
CREATE TABLE IF NOT EXISTS faq_rate_limits (bucket TEXT PRIMARY KEY, total INTEGER NOT NULL, expires_at INTEGER NOT NULL);
