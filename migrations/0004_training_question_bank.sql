-- No employee identities or quiz attempts are stored.
CREATE TABLE IF NOT EXISTS training_questions (
 id TEXT PRIMARY KEY,
 module_id INTEGER NOT NULL CHECK(module_id BETWEEN 1 AND 5),
 question TEXT NOT NULL CHECK(length(trim(question)) > 0),
 option_a TEXT NOT NULL CHECK(length(trim(option_a)) > 0),
 option_b TEXT NOT NULL CHECK(length(trim(option_b)) > 0),
 option_c TEXT NOT NULL CHECK(length(trim(option_c)) > 0),
 option_d TEXT NOT NULL CHECK(length(trim(option_d)) > 0),
 correct_index INTEGER NOT NULL CHECK(correct_index BETWEEN 0 AND 3),
 explanation TEXT NOT NULL CHECK(length(trim(explanation)) > 0),
 source_page INTEGER NOT NULL CHECK(source_page BETWEEN 1 AND CASE module_id WHEN 1 THEN 15 WHEN 2 THEN 11 WHEN 3 THEN 9 WHEN 4 THEN 21 WHEN 5 THEN 3 END),
 source_revision TEXT NOT NULL CHECK(length(trim(source_revision)) > 0),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','rejected','archived')),
 origin TEXT NOT NULL DEFAULT 'ai' CHECK(origin IN ('ai','manual')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 reviewed_at TEXT,
 CHECK(status != 'approved' OR reviewed_at IS NOT NULL),
 CHECK(lower(trim(option_a)) NOT IN (lower(trim(option_b)),lower(trim(option_c)),lower(trim(option_d)))),
 CHECK(lower(trim(option_b)) NOT IN (lower(trim(option_c)),lower(trim(option_d)))),
 CHECK(lower(trim(option_c)) != lower(trim(option_d)))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_training_question_unique ON training_questions(module_id,source_revision,lower(trim(question)));
CREATE INDEX IF NOT EXISTS idx_training_question_selection ON training_questions(module_id,status,source_revision);
