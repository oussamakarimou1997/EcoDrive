import type {Env} from './types';
export const previewSchemaFingerprint='e343b358f3255ef7e60c82fd039c27ee123e16b4514695e97b71f65c8c7586c8';
export async function verifyFAQPreview(request:Request,env:Env):Promise<boolean>{
 try{
 const url=new URL(request.url);
 if(url.protocol!=='https:'||url.hostname!=='feature-faq-ecodrive.karimououssama91.workers.dev')return false;
 const rows=await env.DB.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type,name").all<{type:string;name:string;tbl_name:string;sql:string}>();
 const bytes=new TextEncoder().encode(JSON.stringify(rows.results.map(r=>[r.type,r.name,r.tbl_name,r.sql])));
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 return digest===previewSchemaFingerprint;
 }catch{return false;}
}
export const faqPreviewUnavailable=()=>new Response(JSON.stringify({error:'FAQ preview unavailable'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
