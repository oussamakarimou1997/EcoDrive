import type {Env} from './types';
import {aggregateKey} from './faqIntegration';
// Internal operations only; no runtime route calls the writer.
export async function recordSearchAggregate(env:Env,category:string,outcome:string,now:Date=new Date()){
 const {day}=aggregateKey(now.toISOString().slice(0,10),category,outcome);
 await env.DB.prepare("INSERT INTO faq_search_stats(day,category,outcome,total) VALUES(?,?,?,1) ON CONFLICT(day,category,outcome) DO UPDATE SET total=total+1").bind(day,category,outcome).run();
}
export async function readSearchAnalytics(env:Env,days=30,now:Date=new Date()){
 if(!Number.isInteger(days)||days<1||days>90)throw Error('Invalid date range');
 const end=now.toISOString().slice(0,10),start=new Date(now.getTime()-(days-1)*86400000).toISOString().slice(0,10);
 const result=await env.DB.prepare("SELECT day,category,outcome,total FROM faq_search_stats WHERE day BETWEEN ? AND ? ORDER BY day,category,outcome").bind(start,end).all<{day:string;category:string;outcome:string;total:number}>();
 const rows=result.results.filter(r=>{try{aggregateKey(r.day,r.category,r.outcome);return Number.isSafeInteger(r.total)&&r.total>=0&&r.day>=start&&r.day<=end;}catch{return false;}}).map(({day,category,outcome,total})=>({day,category,outcome,total}));
 const totals={answer:0,empty:0,error:0,limited:0};
 const categories:Record<string,number>={};
 for(const row of rows){totals[row.outcome as keyof typeof totals]+=row.total;categories[row.category]=(categories[row.category]||0)+row.total;}
 const total=Object.values(totals).reduce((a,b)=>a+b,0);
 return {start,end,total,totals,categories,answerRate:total?totals.answer/total:0,rows};
}
