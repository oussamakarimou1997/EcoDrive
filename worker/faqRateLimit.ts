import type {Env} from './types';
// Internal code-only operation. No runtime route invokes this writer.
export async function privateRateBucket(client:string,secret:string){
 if(!client||client.length>256||secret.length<32)throw Error('Invalid rate identity');
 const encoder=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=await crypto.subtle.sign('HMAC',key,encoder.encode('faq:v1:'+client));
 return Array.from(new Uint8Array(signature),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function consumePersistentLimit(env:Env,bucket:string,now=Date.now(),max=8){
 if(!/^[a-f0-9]{64}$/.test(bucket)||!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(max)||max<1||max>60)throw Error('Invalid rate parameters');
 const expires=now+60000;
 const row=await env.DB.prepare("INSERT INTO faq_rate_limits(bucket,total,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET total=CASE WHEN expires_at<=? THEN 1 ELSE total+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END WHERE expires_at<=? OR total<? RETURNING total,expires_at").bind(bucket,expires,now,now,now,max).first<{total:number;expires_at:number}>();
 return {allowed:!!row,total:row?.total??max};
}
export async function cleanupExpiredLimits(env:Env,now=Date.now()){
 if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid time');
 const result=await env.DB.prepare("DELETE FROM faq_rate_limits WHERE bucket IN (SELECT bucket FROM faq_rate_limits WHERE expires_at<=? ORDER BY expires_at LIMIT 500) AND expires_at<=?").bind(now,now).run();
 return result.meta.changes;
}
