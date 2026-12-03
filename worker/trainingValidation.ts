import type { Env } from './types';
import type { ReviewedTrainingSource, GeneratedTrainingDraft } from './trainingGenerator';

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const limits = [15,11,9,21,3];
const suspicious = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b784[- ]?\d{4}[- ]?\d{7}[- ]?\d\b|(?:\+971|00971|\b05[024568])[- ]?\d(?:[- ]?\d){6,8}/i;

// Structural and basic privacy checks only; factual accuracy requires human review.
export function validateTrainingDraft(value: unknown, source: ReviewedTrainingSource): GeneratedTrainingDraft {
  if (!value || typeof value !== 'object') throw new Error('Invalid draft.');
  const q = value as Partial<GeneratedTrainingDraft>;
  const clean = (v: unknown, max: number): string => {
    if (typeof v !== 'string' || !v.trim() || v.length > max || suspicious.test(v)) throw new Error('Invalid or potentially sensitive text.');
    return v.trim();
  };
  const question = clean(q.question, 500);
  const explanation = clean(q.explanation, 1200);
  if (!Array.isArray(q.options) || q.options.length !== 4) throw new Error('Four options required.');
  const options = q.options.map(o => clean(o, 350));
  if (options.some(o => !normalize(o)) || new Set(options.map(normalize)).size !== 4) throw new Error('Duplicate or empty options.');
  if (typeof q.correctIndex !== 'number' || !Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) throw new Error('Invalid correct answer index.');
  if (typeof q.page !== 'number' || !Number.isInteger(q.page) || q.page < 1 || q.page > limits[source.moduleId-1] || !source.pages.some(p => p.page === q.page)) throw new Error('Invalid source page.');
  if (!normalize(question)) throw new Error('Empty question.');
  return {question, explanation, options, correctIndex:q.correctIndex, page:q.page};
}

// Internal only; caller must enforce admin authorization and use curated source.
export async function saveTrainingDrafts(env: Env, source: ReviewedTrainingSource, values: readonly unknown[]) {
  if (!Number.isInteger(source.moduleId) || source.moduleId < 1 || source.moduleId > 5 || source.privacyReviewed !== true || !source.revision.trim() || values.length > 10) throw new Error('Invalid source or batch.');
  const existing = await env.DB.prepare('SELECT question FROM training_questions WHERE module_id = ? AND source_revision = ?').bind(source.moduleId, source.revision).all<{question:string}>();
  const seen = new Set(existing.results.map(q => normalize(q.question)));
  let invalid = 0, duplicates = 0;
  const statements: D1PreparedStatement[] = [];
  for (const value of values) {
    let q: GeneratedTrainingDraft;
    try { q = validateTrainingDraft(value, source); } catch { invalid++; continue; }
    const key = normalize(q.question);
    if (seen.has(key)) { duplicates++; continue; }
    seen.add(key);
    statements.push(env.DB.prepare(`INSERT INTO training_questions (id,module_id,question,option_a,option_b,option_c,option_d,correct_index,explanation,source_page,source_revision,status,origin) VALUES (?,?,?,?,?,?,?,?,?,?,?,'draft','ai') ON CONFLICT DO NOTHING`).bind(crypto.randomUUID(),source.moduleId,q.question,...q.options,q.correctIndex,q.explanation,q.page,source.revision));
  }
  const results = statements.length ? await env.DB.batch(statements) : [];
  const inserted = results.reduce((n,r)=>n+(r.meta.changes ?? 0),0);
  return {inserted, invalid, duplicates:duplicates+statements.length-inserted};
}
