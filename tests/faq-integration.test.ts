import {test,expect} from 'bun:test';
import {normalizeFAQ,duplicates,eligibleFAQ,knowledgePlan,reviewDraft,aggregateKey,rateLimitPlan,faqLiveWritesEnabled,reviewedExcerpt} from '../worker/faqIntegration';
import {getReviewedTrainingSource} from '../worker/trainingSources';
import type {Env} from '../worker/types';
const env={TRAINING_PUBLIC_APPROVED:'true'} as Env;
const p=getReviewedTrainingSource(1)!.pages[0];
const row={id:'test',question:'Training question',answer:p.text,category:'training',source_ref:'module:1:page:'+p.page,revision:2,status:'approved'};
test('only approved exact reviewed evidence eligible',()=>{expect(eligibleFAQ(row,env)).toBe(true);for(const status of ['draft','archived','rejected'])expect(eligibleFAQ({...row,status},env)).toBe(false);expect(eligibleFAQ({...row,answer:'invented'},env)).toBe(false);expect(eligibleFAQ(row,{...env,TRAINING_PUBLIC_APPROVED:'false'})).toBe(false);});
test('duplicate normalization and exclusion',()=>{expect(normalizeFAQ('HELLO, world!')).toBe('hello world');expect(duplicates('Training question!',[row])[0].exact).toBe(true);expect(duplicates(row.question,[row],row.id)).toEqual([]);});
test('revision safe knowledge plan and review',()=>{expect(knowledgePlan(row,env)?.revision).toBe(2);expect(knowledgePlan({...row,status:'draft'},env)).toBeNull();expect(reviewDraft(row,env).publish).toBe(false);expect(reviewedExcerpt('module:1:page:999')).toBeNull();});
test('aggregate validation and rate limit plan remain inert',()=>{expect(aggregateKey('2026-12-09','training','answer').outcome).toBe('answer');expect(()=>aggregateKey('2026-12-09','private','answer')).toThrow();expect(rateLimitPlan(100,8,200).allowed).toBe(false);expect(rateLimitPlan(200,8,200).total).toBe(1);expect(faqLiveWritesEnabled()).toBe(false);});

test('dynamic approved FAQ requires exact current category evidence',()=>{
 for(const category of ['prices','transport','branches','branch-info','instructors']){
  const r={...row,category,source_ref:'page:'+category,answer:'Current public information'};
  const current=[{tab:category,text:r.answer}];
  expect(eligibleFAQ(r,env,current)).toBe(true);
  expect(eligibleFAQ(r,env,[])).toBe(false);
  expect(eligibleFAQ(r,env,[{tab:category,text:'Changed information'}])).toBe(false);
  expect(eligibleFAQ(r,env,[{tab:'training',text:r.answer}])).toBe(false);
  expect(eligibleFAQ({...r,status:'draft'},env,current)).toBe(false);
  expect(eligibleFAQ({...r,revision:0},env,current)).toBe(false);
  expect(eligibleFAQ({...r,question:'Contact test@example.com'},env,current)).toBe(false);
 }
});

import {generateFAQDraft,reviewFAQDraft} from '../worker/faqAI';
test('AI generation uses only reviewed excerpt and returns unpublished draft',async()=>{
 const word=normalizeFAQ(p.text).split(' ').find(w=>w.length>3)!;
 const draft=await generateFAQDraft(env,row.source_ref,async excerpt=>{expect(excerpt).toBe(p.text);return 'What about '+word+'?';});
 expect(draft?.answer).toBe(p.text);expect(draft?.status).toBe('draft');expect(draft?.publish).toBe(false);
 expect(await generateFAQDraft(env,'module:1:page:999',async()=>{throw Error('must not call');})).toBeNull();
 expect(await generateFAQDraft({...env,TRAINING_PUBLIC_APPROVED:'false'},row.source_ref,async()=>{throw Error('must not call');})).toBeNull();
 expect(await generateFAQDraft(env,row.source_ref,async()=> 'Contact test@example.com?')).toBeNull();
 expect(await generateFAQDraft(env,row.source_ref,async()=>{throw Error('offline');})).toBeNull();
});
test('review fails closed and never publishes',()=>{
 expect(reviewFAQDraft(env,row).grounded).toBe(true);
 expect(reviewFAQDraft(env,{...row,answer:'invented'}).grounded).toBe(false);
 expect(reviewFAQDraft(env,{...row,question:'test@example.com'}).grounded).toBe(false);
 expect(reviewFAQDraft(env,row).publish).toBe(false);
});

import {refreshKnowledge,currentKnowledge} from '../worker/faqKnowledge';
test('knowledge refresh uses atomic batch with exact snapshot guards',async()=>{
 const calls:{sql:string;args:unknown[]}[]=[];
 const mock={...env,DB:{prepare(sql:string){return {bind(...args:unknown[]){const stmt={sql,args};calls.push(stmt);return stmt;}}},batch:async(stmts:unknown[])=>{expect(stmts.length).toBe(calls.length);return stmts.map(()=>({meta:{changes:1}}));}}} as unknown as Env;
 expect((await refreshKnowledge(mock,row)).inserted).toBe(true);
 expect(calls[0].sql).toContain('revision=? AND status=?');
 expect(calls[1].sql).toContain("status='approved'");
 expect(calls[1].args[0]).toBe(row.id+':'+row.revision);
 calls.length=0;
 expect((await refreshKnowledge(mock,{...row,status:'archived'})).inserted).toBe(false);
 expect(calls.length).toBe(1);
});
test('knowledge read requires current revision, approved status and source',async()=>{
 const mock={...env,DB:{prepare(sql:string){expect(sql).toContain('e.revision=k.revision');expect(sql).toContain('e.answer=k.text');return {all:async()=>({results:[row,{...row,status:'draft'},{...row,answer:'invented'}]})};}}} as unknown as Env;
 expect(await currentKnowledge(mock)).toEqual([row]);
});

import {recordSearchAggregate,readSearchAnalytics} from '../worker/faqAnalytics';
test('analytics writes only anonymous aggregate keys using atomic increment',async()=>{
 const calls:{sql:string;args:unknown[]}[]=[];
 const mock={DB:{prepare(sql:string){return {bind(...args:unknown[]){calls.push({sql,args});return {run:async()=>({meta:{changes:1}})};}}}}} as unknown as Env;
 await recordSearchAggregate(mock,'training','answer',new Date('2026-12-09T12:00:00Z'));
 expect(calls[0].args).toEqual(['2026-12-09','training','answer']);
 expect(calls[0].sql).toContain('total=total+1');
 await expect(recordSearchAggregate(mock,'private@example.com','answer')).rejects.toThrow();
 expect(calls.length).toBe(1);
});
test('analytics returns bounded anonymous totals and strips extra fields',async()=>{
 const mock={DB:{prepare(sql:string){expect(sql).toContain('SELECT day,category,outcome,total');return {bind(...args:unknown[]){expect(args).toEqual(['2026-12-08','2026-12-09']);return {all:async()=>({results:[{day:'2026-12-09',category:'training',outcome:'answer',total:3,private:'secret'},{day:'2026-12-08',category:'prices',outcome:'empty',total:1},{day:'2026-12-09',category:'private',outcome:'answer',total:99}]})};}}}}} as unknown as Env;
 const result=await readSearchAnalytics(mock,2,new Date('2026-12-09T12:00:00Z'));
 expect(result.total).toBe(4);expect(result.answerRate).toBe(.75);expect(JSON.stringify(result)).not.toContain('secret');
 await expect(readSearchAnalytics(mock,91)).rejects.toThrow();
});

import {privateRateBucket,consumePersistentLimit,cleanupExpiredLimits} from '../worker/faqRateLimit';
test('persistent rate identity is keyed and contains no raw client identifier',async()=>{
 const secret='a'.repeat(32),client='192.0.2.1';
 const bucket=await privateRateBucket(client,secret);
 expect(bucket).toMatch(/^[a-f0-9]{64}$/);expect(bucket).not.toContain(client);
 expect(await privateRateBucket(client,secret)).toBe(bucket);
 expect(await privateRateBucket(client,'b'.repeat(32))).not.toBe(bucket);
 await expect(privateRateBucket(client,'short')).rejects.toThrow();
});
test('persistent rate counter uses atomic conditional upsert and bounded cleanup',async()=>{
 const calls:{sql:string;args:unknown[]}[]=[];let allowed=true;
 const mock={DB:{prepare(sql:string){return {bind(...args:unknown[]){calls.push({sql,args});return {first:async()=>allowed?{total:1,expires_at:60100}:null,run:async()=>({meta:{changes:2}})};}}}}} as unknown as Env;
 const bucket='a'.repeat(64);
 expect((await consumePersistentLimit(mock,bucket,100)).allowed).toBe(true);
 allowed=false;expect((await consumePersistentLimit(mock,bucket,100)).allowed).toBe(false);
 expect(calls[0].sql).toContain('WHERE expires_at<=? OR total<? RETURNING');
 expect(calls[0].args).toEqual([bucket,60100,100,100,100,8]);
 await expect(consumePersistentLimit(mock,'192.0.2.1',100)).rejects.toThrow();
 expect(await cleanupExpiredLimits(mock,100)).toBe(2);
 expect(calls[2].sql).toContain('LIMIT 500');
});
