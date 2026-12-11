// Local question analysis only. No model calls, source answers or external data.
import {normalizeFAQ} from './faqIntegration';

export type QuestionKind='quantity'|'duration'|'timing'|'reason'|'actor'|'location'|'action'|'definition'|'confirmation'|'attribute'|'unknown';
export function analyzeFAQQuestion(query:string){
 const normalized=normalizeFAQ(query);
 const q=normalized.replace(/\blicences?\b/g,'license').replace(/\bheavy truck\b/g,'hvt').replace(/\bheavy bus\b/g,'hvb').replace(/\b(?:motorcycle|motorbike)s?\b/g,'mot');
 const kind:QuestionKind=/^how many\b/.test(q)?'quantity':/^how long\b/.test(q)?'duration':/^who(?:se|m)?\b/.test(q)?'actor':/^where\b/.test(q)?'location':/^when\b/.test(q)?'timing':/^why\b/.test(q)?'reason':/^(?:what|which)\b.*\b(?:should|must)\b/.test(q)?'action':/^what\b.*\b(?:mean|means)\b|^what is (?:a|an|the) definition\b/.test(q)?'definition':/^(?:should|must|can|is|are|does|do)\b/.test(q)?'confirmation':/^(?:what|which)\b/.test(q)?'attribute':'unknown';
 const subjects=[...new Set(q.match(/\b(?:lmv|hvt|hvb|mot|hme|forklift|regular|flexi|lumpsum|vip|golden opportunity|golden chance|gcc package|learning permit|rta file|customer profile|wallet|ticket)\b/g)||[])];
 const conditions=[...new Set(q.match(/\b(?:beginner|experienced|female|male|without|already paid|incomplete|not updated|failed|failure|empty wallet|before|after|during|while|optional|mandatory)\b/g)||[])];
 const attributes=[...new Set(q.match(/\b(?:hours|days|weeks|months|age|tests?|lectures?|documents?|books?|approval|clearance|payment|cancellation|validity|road|yard|night|stage \d+|steps? \d+|download|mission|vision|values|eligibility|safety|status)\b/g)||[])];
 const explicitNumbers=q.match(/\b\d+\b/g)||[];
 // Preserve the normalized query locally: classification is not proof of answer relevance.
 return {kind,subjects,conditions,attributes,explicitNumbers,normalized};
}
