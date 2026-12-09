import type {Env} from './types';
export const normalizeFAQ=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function similarity(a:string,b:string){const x=new Set(normalizeFAQ(a).split(' ').filter(Boolean)),y=new Set(normalizeFAQ(b).split(' ').filter(Boolean));return [...x].filter(t=>y.has(t)).length/Math.max(1,new Set([...x,...y]).size);}
export function duplicates(question:string,rows:DuplicateCandidate[],exclude?:string){return rows.filter(r=>r.id!==exclude&&r.status!=='archived').map(r=>({id:r.id,exact:normalizeFAQ(question)===normalizeFAQ(r.question),score:similarity(question,r.question)})).filter(r=>r.exact||r.score>=.75).sort((a,b)=>b.score-a.score);}
export type DuplicateCandidate={id:string;question:string;status:string};
export async function duplicateCheck(env:Env,question:string,exclude?:string){
 const rows=await env.DB.prepare("SELECT id,question,status FROM faq_entries WHERE status!='archived' ORDER BY id LIMIT 5001").bind().all<DuplicateCandidate>();
 if(rows.results.length>5000)throw Error('Duplicate scan capacity exceeded');
 const snapshot=JSON.stringify(rows.results.map(r=>[r.id,r.question,r.status]));
 if(new TextEncoder().encode(snapshot).byteLength>90000)throw Error('Duplicate snapshot capacity exceeded');
 const matches=duplicates(question,rows.results,exclude);
 return {snapshot,blocked:matches.some(m=>m.exact),warnings:matches.filter(m=>!m.exact).slice(0,20)};
}

// Compare the exact ordered candidate snapshot within the same SQL write statement.
export const duplicateSnapshotGuard="(SELECT COALESCE(json_group_array(json_array(id,question,status)),'[]') FROM (SELECT id,question,status FROM faq_entries WHERE status!='archived' ORDER BY id LIMIT 5001))=?";
