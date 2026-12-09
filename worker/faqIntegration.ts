import type {Env} from './types';
import {validFAQContent} from './faqAdmin';
import {getReviewedTrainingSource} from './trainingSources';
export type ApprovedFAQ={id:string;question:string;answer:string;category:string;source_ref:string;revision:number;status:string};
import {normalizeFAQ} from './faqDuplicates';
export {normalizeFAQ,similarity,duplicates} from './faqDuplicates';
export function reviewedExcerpt(ref:string){const m=ref.match(/^module:([1-5]):page:([1-9]\d*)$/);if(!m)return null;const s=getReviewedTrainingSource(Number(m[1]));return s?.privacyReviewed===true?s.pages.find(p=>p.page===Number(m[2]))?.text||null:null;}
export type CurrentEvidence={tab:string;text:string};
export function eligibleFAQ(row:ApprovedFAQ,env:Env,current:readonly CurrentEvidence[]=[]){
 if(row.status!=='approved'||!Number.isSafeInteger(row.revision)||row.revision<1||!validFAQContent(row))return false;
 if(row.category!=='training')return current.some(e=>e.tab===row.category&&e.text.trim()===row.answer.trim());
 const excerpt=reviewedExcerpt(row.source_ref);
 return row.category==='training'&&env.TRAINING_PUBLIC_APPROVED==='true'&&!!excerpt&&normalizeFAQ(row.answer)===normalizeFAQ(excerpt)&&row.answer.trim()===excerpt.trim();
}
export async function approvedFAQs(env:Env,current:readonly CurrentEvidence[]=[]){const rows=await env.DB.prepare("SELECT id,question,answer,category,source_ref,revision,status FROM faq_entries WHERE status='approved' ORDER BY updated_at DESC,id LIMIT 500").all<ApprovedFAQ>();return rows.results.filter(r=>eligibleFAQ(r,env,current));}
export function knowledgePlan(row:ApprovedFAQ,env:Env){return eligibleFAQ(row,env)?{id:row.id+':'+row.revision,entry_id:row.id,revision:row.revision,text:row.answer}:null;}
export function reviewDraft(row:ApprovedFAQ,env:Env){const excerpt=reviewedExcerpt(row.source_ref);return {valid:validFAQContent(row),grounded:env.TRAINING_PUBLIC_APPROVED==='true'&&!!excerpt&&row.answer.trim()===excerpt.trim(),publish:false};}
export function aggregateKey(day:string,category:string,outcome:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!['all','training','prices','transport','branches','branch-info','instructors'].includes(category)||!['answer','empty','error','limited'].includes(outcome))throw Error('Invalid aggregate');return {day,category,outcome};}
export function rateLimitPlan(now:number,total:number,expires:number,max=8){const reset=expires<=now;const count=reset?0:total;return {allowed:count<max,total:count<max?count+1:count,expires_at:reset?now+60000:expires};}
// Hard lock: no runtime write path is exposed by this module.
export const faqLiveWritesEnabled=()=>false;
