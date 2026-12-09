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
