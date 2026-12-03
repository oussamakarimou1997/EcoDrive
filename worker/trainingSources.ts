import type { ReviewedTrainingSource } from './trainingGenerator';

// Populate only after page-by-page source and privacy review.
// Raw PDF files and client-provided text must never be sent to Gemini.
const sources: readonly ReviewedTrainingSource[] = [{
  moduleId: 5,
  revision: 'rta-test-booking-errors-v1',
  privacyReviewed: true,
  pages: [
    {page:1,text:'Pending prerequisites for Theory Test or RTA Road Test indicate training is incomplete or not updated. For Theory Test, check required online/offline training. If incomplete, request completion. If completed, lectures need manual updating; share with CSR Coordinator and book after 30 minutes. For Road Test, check required training; if completed but not updated in RTA, escalate the CTS issue to the designated staff and inform the student it will take 48 hours. A green dot in ECO System indicates successful class completion in RTA; absence of a green dot indicates a CTS issue.'},
    {page:2,text:'Pending prerequisites for RTA Yard can occur when a customer previously attended Golden Chance and reapplies under a normal profile. Email DTS support, LAIT support or Support Team with the error attachment; read and understand the reply before advising the customer about scheduling. E-Wallet Account Verification Failed may occur when availability was checked with an empty wallet. Wait until the wallet is funded before reapplying and avoid clicking the same error more than once. Pay The Required Fees Error means test payment is not reflected in RTA. If already paid, request payment clearance from CSR coordinators.'},
    {page:3,text:'Repeated booking attempts while the e-wallet is empty can cause a glitch. It may resolve itself after a few hours. Do not reattempt booking during this time. If it persists after 24 hours, email LAIT or DTS support with a recent screenshot including date and time.'}
  ]
}];
export function getReviewedTrainingSource(moduleId: number) {
  return sources.find(source => source.moduleId === moduleId);
}
