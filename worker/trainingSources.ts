import type { ReviewedTrainingSource } from './trainingGenerator';

// Populate only after page-by-page source and privacy review.
// Raw PDF files and client-provided text must never be sent to Gemini.
const sources: readonly ReviewedTrainingSource[] = [];
export function getReviewedTrainingSource(moduleId: number) {
  return sources.find(source => source.moduleId === moduleId);
}
