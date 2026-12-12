import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {Env} from '../worker/types';
import {assessScopedContext} from '../worker/faqScopedContext';
import {analyzeFAQQuestion} from '../worker/faqQuestionIntent';
import {collectFAQEvidence,handleFAQSearch,faqTerms,faqIntent,intentEvidence,rankContextualChunks,contextualTrainingChunks,validateContextualAnswer,directVehiclePackages,directPermitRenewal,directWalletReapplication,directCTSDuration,directCTSAttendance,directStableReviewedAnswer,directTrainingAnswer,proceduralAnswer} from '../worker/faqSearch';
const raw=readFileSync('benchmarks/faq-developer-challenge-v1.json');
const hash=createHash('sha256').update(raw).digest('hex');
if(hash!=='8166f5765f889b708ba6da36cbde71c98a123978566e8ec20573b49ab4890f05')throw Error('Frozen manifest hash mismatch');
const {cases,freeze}=JSON.parse(raw.toString('utf8'));
const baseline=JSON.parse(readFileSync('docs/faq-developer-challenge-offline-results-v1.json','utf8'));
const oldRows=Array.isArray(baseline)?baseline:baseline.rows??baseline.cases??[];
const reads=new Set<string>();let writeAttempts=0;
const deny=()=>{writeAttempts++;throw Error('Offline fixture write forbidden');};
const env={TRAINING_PUBLIC_APPROVED:'true',DB:{prepare(sql:string){if(!/^\s*SELECT\b/i.test(sql))return deny();reads.add(sql);const stmt={all:async()=>({results:[]}),first:async()=>null,bind:()=>stmt,run:deny};return stmt;},batch:deny,exec:deny}} as unknown as Env;
const {evidence,failures}=await collectFAQEvidence(env,'all');
if(failures.length)throw Error('Fixture collection failed: '+failures.join(','));




const probes=[
 ['How much extra training follows an unsuccessful motorcycle yard exam?','Failed yard test requires 2 hours'],
 ['How many hours of training are required after a failed motorcycle yard test?','Failed yard test requires 2 hours'],
 ['How much additional training follows an unsuccessful articulated assessment?','failed articulated assessment requires 2 hours'],
 ['How many extra training hours follow a failed articulated assessment?','failed articulated assessment requires 2 hours'],
 ['Which step is skipped by a student without a home-country licence?','skip step 9 and proceed to step 10'],
 ['Which step does a student without a home-country license skip?','skip step 9 and proceed to step 10'],
 ['How long should a student be told a completed but unupdated road-test training CTS issue will take?','48 hours'],
 ['How long does a completed but not updated road test training CTS issue take?','48 hours'],
 ['What exact AED fee follows an unsuccessful motorcycle yard exam?',null],
 ['How much extra training follows an unsuccessful motorcycle yard exam for free?',null],
 ['What exact AED fee follows an unsuccessful articulated assessment?',null],
 ['Which step is skipped by a student with a home-country licence?',null],
 ['How long should a student be told an incomplete road-test training CTS issue will take?',null]
] as const;
let failed=0;
for(const [i,[query,expected]] of probes.entries()){
 const response=await handleFAQSearch(new Request('https://offline.invalid/api/faq/search',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':'198.51.100.'+(i+1)},body:JSON.stringify({query,category:'all'})}),env);
 const result=await response.json() as any;
 const answer=result.answer?.text??'';
 const pass=response.status===200&&!result.partial&&(expected?result.status==='answer'&&answer.toLowerCase().includes(expected.toLowerCase())&&result.answer.references.length===1:result.status==='empty');
 console.log('HOURS_CASE '+JSON.stringify({query,expected,status:response.status,result,pass}));
 if(!pass)failed++;
}
if(writeAttempts)throw Error('Unexpected write');
console.log('HOURS_SUMMARY '+JSON.stringify({hash,commit:process.env.GITHUB_SHA,total:probes.length,writeAttempts,failed}));
if(failed)throw Error('Hours handler boundary failures: '+failed);
