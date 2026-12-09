import {test,expect} from 'bun:test';
import {Database} from 'bun:sqlite';
import {consumePersistentLimit,cleanupExpiredLimits} from '../worker/faqRateLimit';
import {recordSearchAggregate,readSearchAnalytics} from '../worker/faqAnalytics';
import {refreshKnowledge,currentKnowledge} from '../worker/faqKnowledge';
import {runManagerTool} from '../worker/faqManagerTools';
import {getReviewedTrainingSource} from '../worker/trainingSources';
import type {Env} from '../worker/types';
const schema="CREATE TABLE IF NOT EXISTS faq_entries (\n id TEXT PRIMARY KEY, question TEXT NOT NULL, answer TEXT NOT NULL,\n category TEXT NOT NULL CHECK(category IN ('training','prices','transport','branches','branch-info','instructors')),\n source_ref TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','rejected','archived')),\n revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),\n updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP\n);\nCREATE INDEX IF NOT EXISTS faq_entries_status ON faq_entries(status,updated_at);\nCREATE TABLE IF NOT EXISTS faq_knowledge_chunks (id TEXT PRIMARY KEY, entry_id TEXT NOT NULL REFERENCES faq_entries(id), revision INTEGER NOT NULL, text TEXT NOT NULL);\nCREATE TABLE IF NOT EXISTS faq_search_stats (day TEXT NOT NULL, category TEXT NOT NULL, outcome TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,category,outcome));\nCREATE TABLE IF NOT EXISTS faq_rate_limits (bucket TEXT PRIMARY KEY, total INTEGER NOT NULL, expires_at INTEGER NOT NULL);\n";
function isolated(){
 const db=new Database(':memory:');db.exec(schema);
 const prepare=(sql:string)=>({bind(...args:any[]){return {first:async()=>db.query(sql).get(...args),all:async()=>({results:db.query(sql).all(...args)}),run:async()=>({meta:{changes:db.query(sql).run(...args).changes}}),execute:()=>({meta:{changes:db.query(sql).run(...args).changes}})};},all:async()=>({results:db.query(sql).all()})});
 const env={TRAINING_PUBLIC_APPROVED:'true',DB:{prepare,batch:async(stmts:any[])=>db.transaction(()=>stmts.map(s=>s.execute()))()}} as unknown as Env;
 return {db,env};
}
test('real SQLite persistent limit, reset and cleanup',async()=>{
 const {db,env}=isolated();try{const bucket='a'.repeat(64);
 for(let n=0;n<8;n++)expect((await consumePersistentLimit(env,bucket,100)).allowed).toBe(true);
 expect((await consumePersistentLimit(env,bucket,100)).allowed).toBe(false);
 expect((await consumePersistentLimit(env,bucket,60100)).total).toBe(1);
 expect(await cleanupExpiredLimits(env,120100)).toBe(1);
 }finally{db.close();}
});
test('real SQLite anonymous aggregation and dispatcher',async()=>{
 const {db,env}=isolated();try{await recordSearchAggregate(env,'training','answer');await recordSearchAggregate(env,'training','answer');
 expect((await readSearchAnalytics(env)).total).toBe(2);
 expect((await runManagerTool(env,'stats',{}) as any).total).toBe(2);
 }finally{db.close();}
});
test('real SQLite knowledge refresh rejects stale revision and removes archived chunks',async()=>{
 const {db,env}=isolated();try{const p=getReviewedTrainingSource(1)!.pages[0];const row={id:'local',question:'Training question',answer:p.text,category:'training',source_ref:'module:1:page:'+p.page,status:'approved',revision:1};
 db.query('INSERT INTO faq_entries(id,question,answer,category,source_ref,status,revision) VALUES(?,?,?,?,?,?,?)').run(row.id,row.question,row.answer,row.category,row.source_ref,row.status,row.revision);
 expect((await refreshKnowledge(env,row)).inserted).toBe(true);
 expect(await currentKnowledge(env)).toHaveLength(1);
 db.exec("UPDATE faq_entries SET revision=2,status='archived'");
 expect((await refreshKnowledge(env,row)).inserted).toBe(false);
 expect(await currentKnowledge(env)).toHaveLength(0);
 expect((await refreshKnowledge(env,{...row,revision:2,status:'archived'})).removed).toBe(1);
 }finally{db.close();}
});

import {handleFAQMutation} from '../worker/faqAdmin';
test('concurrent normalized duplicate inserts cannot both succeed in SQLite',async()=>{const {db,env}=isolated();try{const req=(question:string)=>new Request('https://example.test/api/admin/faq/entries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,answer:'See catalog',category:'prices',source_ref:'page:prices'})});const results=await Promise.all([handleFAQMutation(req('Theory price?'),env),handleFAQMutation(req('THEORY PRICE!'),env)]);expect(results.map(r=>r.status).sort()).toEqual([201,409]);expect(db.query('SELECT COUNT(*) AS n FROM faq_entries').get()).toEqual({n:1});}finally{db.close();}});
