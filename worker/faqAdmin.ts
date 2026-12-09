import {eligibleFAQ} from './faqIntegration';
import {collectFAQEvidence} from './faqSearch';
import {verifyFAQPreview} from './faqPreviewGate';
import {managerToolsEnabled,runManagerTool} from './faqManagerTools';
import {duplicateCheck,duplicateSnapshotGuard} from './faqDuplicates';
import type {Env} from './types';
import {getReviewedTrainingSource} from './trainingSources';
const categories=['training','prices','transport','branches','branch-info','instructors'];
const statuses=['draft','approved','rejected','archived'];
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const safe=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u0008\u000b-\u001f]|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d ()-]{7,}\d/i.test(v);
export function validFAQContent(b:Record<string,unknown>){
 if(!safe(b.question,500)||!safe(b.answer,4000)||typeof b.category!=='string'||!categories.includes(b.category)||!safe(b.source_ref,100))return false;
 if(b.category==='training'){const m=b.source_ref.match(/^module:([1-5]):page:([1-9]\d*)$/);const source=m?getReviewedTrainingSource(Number(m[1])):null;return !!m&&source?.privacyReviewed===true&&source.pages.some(p=>p.page===Number(m[2]));}
 return b.source_ref==='page:'+b.category;
}
export function nextFAQStatus(status:string,action:string){return action==='approve'&&status==='draft'?'approved':action==='reject'&&status==='draft'?'rejected':action==='archive'&&['draft','approved','rejected'].includes(status)?'archived':action==='restore'&&status==='archived'?'draft':null;}
export function faqManagerWritesEnabled(method:string):boolean{return method==='GET';}
export async function handleFAQAdmin(req:Request,env:Env,authorize:()=>Promise<Response|null>){
 const url=new URL(req.url);
 if(req.headers.get('origin')&&req.headers.get('origin')!==url.origin)return response({error:'Origin not allowed'},403);
 const tool=url.searchParams.get('tool');
 const previewWrite=req.method!=='GET'&&['POST','PATCH'].includes(req.method)&&await verifyFAQPreview(req,env);
 if(tool!==null&&!(previewWrite&&req.method==='POST'&&['generate','review','duplicates','refresh','stats'].includes(tool))&&!managerToolsEnabled())return response({error:'FAQ tools are locked'},503);
 if(!faqManagerWritesEnabled(req.method)&&!previewWrite)return response({error:'FAQ Manager writes are not enabled yet'},503);
 try{
 const auth=await authorize();if(auth)return auth;
 // Fail closed until the separately authorized preview migration and runtime identity gate.
 if(!faqManagerWritesEnabled(req.method)&&!previewWrite)return response({error:'FAQ Manager writes are not enabled yet'},503);
 if(tool!==null){
 if(req.method!=='POST')return response({error:'Method not allowed'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return response({error:'JSON required'},415);
 let b:Record<string,unknown>;
 try{const reader=req.body?.getReader();if(!reader)return response({error:'Invalid body'},400);let size=0,raw='';const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20000){await reader.cancel();return response({error:'Too large'},413);}raw+=decoder.decode(value,{stream:true});}b=JSON.parse(raw+decoder.decode());if(!b||typeof b!=='object'||Array.isArray(b))throw Error();}catch{return response({error:'Invalid JSON'},400);}
 return response(await runManagerTool(env,tool,b));
 }
 if(req.method==='GET'){
 const status=url.searchParams.get('status')||'draft';if(!statuses.includes(status))return response({error:'Invalid status'},400);
 const rows=await env.DB.prepare('SELECT id,question,answer,category,source_ref,status,revision,updated_at FROM faq_entries WHERE status=? ORDER BY updated_at DESC,id LIMIT 100').bind(status).all();
 return response({entries:rows.results});
 }
 return await handleFAQMutation(req,env);
 }catch{return response({error:'FAQ Manager unavailable. Schema may not be initialized.'},503);}
}
// Internal mutation implementation; not registered as a route. The public handler remains locked.
export async function handleFAQMutation(req:Request,env:Env){
 try{
 if(!['POST','PATCH'].includes(req.method))return response({error:'Method not allowed'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return response({error:'JSON required'},415);
 let b:Record<string,unknown>;
 try{const reader=req.body?.getReader();if(!reader)return response({error:'Invalid body'},400);let size=0,raw='';const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20000){await reader.cancel();return response({error:'Too large'},413);}raw+=decoder.decode(value,{stream:true});}b=JSON.parse(raw+decoder.decode());if(!b||typeof b!=='object'||Array.isArray(b))throw Error();}catch{return response({error:'Invalid JSON'},400);}
 if(req.method==='POST'){
 if(!validFAQContent(b))return response({error:'Invalid content or source'},400);
 const duplicate=await duplicateCheck(env,String(b.question),undefined);
 if(duplicate.blocked)return response({error:'Duplicate question'},409);
 if(duplicate.warnings.length&&b.confirmSimilar!==true)return response({error:'Similar questions require confirmation',warnings:duplicate.warnings},409);
 const id=crypto.randomUUID();
 const inserted=await env.DB.prepare("INSERT INTO faq_entries(id,question,answer,category,source_ref,status) SELECT ?,?,?,?,?,'draft' WHERE "+duplicateSnapshotGuard).bind(id,b.question,b.answer,b.category,b.source_ref,duplicate.snapshot).run();
 if(inserted.meta.changes!==1)return response({error:'Duplicate check conflict; retry'},409);
 return response({id},201);
 }
 if(typeof b.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(b.id)||(!Number.isSafeInteger(b.revision)||Number(b.revision)<1)||typeof b.action!=='string')return response({error:'Invalid revision or action'},400);
 const row=await env.DB.prepare('SELECT * FROM faq_entries WHERE id=?').bind(b.id).first<{status:string;revision:number;question:string;answer:string;category:string;source_ref:string}>();
 if(!row)return response({error:'Not found'},404);
 if(row.revision!==b.revision)return response({error:'Revision conflict'},409);
 let result;
 if(b.action==='edit'){
 if(row.status==='archived'||b.confirm!==true||!validFAQContent(b))return response({error:'Invalid edit'},400);
 const duplicate=await duplicateCheck(env,String(b.question),b.id);
 if(duplicate.blocked)return response({error:'Duplicate question'},409);
 if(duplicate.warnings.length&&b.confirmSimilar!==true)return response({error:'Similar questions require confirmation',warnings:duplicate.warnings},409);
 result=await env.DB.prepare("UPDATE faq_entries SET question=?,answer=?,category=?,source_ref=?,status='draft',revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=? AND status=? AND "+duplicateSnapshotGuard).bind(b.question,b.answer,b.category,b.source_ref,b.id,b.revision,row.status,duplicate.snapshot).run();
 }else{
 const next=nextFAQStatus(row.status,b.action);
 if(!next||b.confirm!==true||(next==='approved'&&(!validFAQContent(row)|| (row.category==='training'&&env.TRAINING_PUBLIC_APPROVED!=='true'))))return response({error:'Invalid transition or confirmation'},400);
 if(next==='approved'){
 const {evidence,failures}=await collectFAQEvidence(env,row.category);
 if(failures.length)return response({error:'Source verification unavailable'},503);
 if(!eligibleFAQ({...row,id:b.id,status:'approved'},env,evidence))return response({error:'Answer must match a verified source'},422);
 }
 let snapshot:string|undefined;
 if(next==='approved'||b.action==='restore'){
 const duplicate=await duplicateCheck(env,row.question,b.id);
 if(duplicate.blocked)return response({error:'Duplicate question'},409);
 if(duplicate.warnings.length&&b.confirmSimilar!==true)return response({error:'Similar questions require confirmation',warnings:duplicate.warnings},409);
 snapshot=duplicate.snapshot;
 }
 result=await env.DB.prepare('UPDATE faq_entries SET status=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=? AND status=?'+(snapshot===undefined?'':' AND '+duplicateSnapshotGuard)).bind(next,b.id,b.revision,row.status,...(snapshot===undefined?[]:[snapshot])).run();
 }
 return result.meta.changes===1?response({ok:true}):response({error:'Revision conflict'},409);
 }catch{return response({error:'FAQ Manager unavailable. Schema may not be initialized.'},503);}
}
