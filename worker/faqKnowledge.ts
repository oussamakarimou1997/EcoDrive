import type {Env} from './types';
import {eligibleFAQ,type ApprovedFAQ,type CurrentEvidence} from './faqIntegration';
// Internal operation only. No live route invokes this function.
export async function refreshKnowledge(env:Env,row:ApprovedFAQ,current:readonly CurrentEvidence[]=[]){
 const eligible=eligibleFAQ(row,env,current);
 const predicate="EXISTS (SELECT 1 FROM faq_entries WHERE id=? AND revision=? AND status=? AND question=? AND answer=? AND category=? AND source_ref=?)";
 const snapshot=[row.id,row.revision,row.status,row.question,row.answer,row.category,row.source_ref];
 const statements=[env.DB.prepare("DELETE FROM faq_knowledge_chunks WHERE entry_id=? AND "+predicate).bind(row.id,...snapshot)];
 if(eligible)statements.push(env.DB.prepare("INSERT INTO faq_knowledge_chunks(id,entry_id,revision,text) SELECT ?,id,revision,answer FROM faq_entries WHERE id=? AND revision=? AND status='approved' AND question=? AND answer=? AND category=? AND source_ref=?").bind(row.id+':'+row.revision,row.id,row.revision,row.question,row.answer,row.category,row.source_ref));
 const results=await env.DB.batch(statements);
 return {eligible,inserted:eligible&&results[1]?.meta.changes===1,removed:results[0]?.meta.changes||0};
}
export async function currentKnowledge(env:Env,current:readonly CurrentEvidence[]=[]){
 const rows=await env.DB.prepare("SELECT e.id,e.question,e.answer,e.category,e.source_ref,e.revision,e.status FROM faq_knowledge_chunks k JOIN faq_entries e ON e.id=k.entry_id AND e.revision=k.revision AND e.answer=k.text WHERE e.status='approved' ORDER BY e.id LIMIT 500").all<ApprovedFAQ>();
 return rows.results.filter(row=>eligibleFAQ(row,env,current));
}
