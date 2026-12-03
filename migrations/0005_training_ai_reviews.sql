-- Advisory reviews are separate from human approval.
CREATE TABLE IF NOT EXISTS training_ai_reviews (
 question_id TEXT PRIMARY KEY REFERENCES training_questions(id) ON DELETE CASCADE,
 content_hash TEXT NOT NULL,
 verdict TEXT NOT NULL CHECK(verdict IN ('supported','needs_review')),
 reason TEXT NOT NULL,
 duplicate_ids TEXT NOT NULL DEFAULT '[]',
 reviewed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER IF NOT EXISTS training_ai_review_invalidate
AFTER UPDATE OF question,option_a,option_b,option_c,option_d,correct_index,explanation,source_page,source_revision ON training_questions
BEGIN
 DELETE FROM training_ai_reviews WHERE question_id=NEW.id;
END;
