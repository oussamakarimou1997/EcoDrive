import {collectFAQEvidence} from './faqSearch';
import type {Env} from './types';
import {generateFAQDraft,reviewFAQDraft} from './faqAI';
import {duplicateCheck} from './faqDuplicates';
import {refreshKnowledge} from './faqKnowledge';
import {readSearchAnalytics} from './faqAnalytics';
import type {ApprovedFAQ} from './faqIntegration';
export const managerTools=['generate','review','duplicates','refresh','stats'] as const;
export const managerToolsEnabled=()=>false;
// Isolated dispatcher; the live handler rejects tool requests before auth or DB access.
export async function runManagerTool(env:Env,action:string,body:Record<string,unknown>){
 if(action==='generate'&&typeof body.source_ref==='string')return generateFAQDraft(env,body.source_ref);
 if(action==='duplicates'&&typeof body.question==='string'&&body.question.length<=500){const {blocked,warnings}=await duplicateCheck(env,body.question,typeof body.id==='string'?body.id:undefined);return {blocked,warnings};}
 if(action==='rate-readiness'){const secret=(env as Env & {FAQ_RATE_SECRET?:string}).FAQ_RATE_SECRET;return {ready:typeof secret==='string'&&secret.length>=32};}
 if(action==='stats')return readSearchAnalytics(env,typeof body.days==='number'?body.days:30);
 if(action==='review'||action==='refresh'){
 if(typeof body.id!=='string'||!Number.isSafeInteger(body.revision))throw Error('Invalid entry');
 const row=await env.DB.prepare('SELECT id,question,answer,category,source_ref,revision,status FROM faq_entries WHERE id=? AND revision=?').bind(body.id,body.revision).first<ApprovedFAQ>();
 if(!row)throw Error('Revision conflict');
 if(action==='review')return reviewFAQDraft(env,row);
 const {evidence,failures}=await collectFAQEvidence(env,row.category);
 if(failures.length)throw Error('Source unavailable');
 return refreshKnowledge(env,row,evidence);
 }
 throw Error('Invalid tool');
}
