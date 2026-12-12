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
 ['What must be passed before the forklift RTA yard test?','Internal Yard Assessment'],
 ['Which assessment must a heavy forklift learner pass before the RTA yard test?','Internal Yard Assessment'],
 ['What should be attached when emailing support about RTA Yard pending prerequisites?','error attachment'],
 ['What attachment should be sent to support for RTA Yard pending prerequisites?','error attachment'],
 ['What must be passed before the forklift RTA yard test for free?',null],
 ['What fee must be paid before the forklift RTA yard test?',null],
 ['What attachment should be sent to support for RTA Yard pending prerequisites and wallet errors?',null],
 ['What exact AED fee should be attached when emailing support about RTA Yard pending prerequisites?',null]
] as const;
for(const [i,[query,expected]] of probes.entries()){
 const req=new Request('https://offline.invalid/api/faq/search',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'198.51.100.'+(i+1)},body:JSON.stringify({query,category:'training'})});
 const response=await handleFAQSearch(req,env);
 const result=await response.json() as any;
 const answer=result.answer?.text??'';
 const pass=response.status===200&&!result.partial&&(expected?result.status==='answer'&&answer.includes(expected)&&result.answer.references.length===1:result.status==='empty');
 console.log('PROCEDURE_CASE '+JSON.stringify({query,expected,status:response.status,result,pass}));
 if(!pass)throw Error('Procedure handler boundary mismatch: '+query);
}
if(writeAttempts)throw Error('Unexpected write');
console.log('PROCEDURE_SUMMARY '+JSON.stringify({hash,commit:process.env.GITHUB_SHA,total:probes.length,writeAttempts}));
