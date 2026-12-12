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
 ['Which packages can a heavy mechanical equipment learner choose?',true],
 ['What package options are available for HME?',true],
 ['Which packages can a light mechanical equipment learner choose?',false],
 ['Which packages can a heavy mechanical equipment learner choose for free?',false],
 ['Which packages can a heavy mechanical equipment learner choose for VIP?',false],
 ['Which packages can a helicopter learner choose?',false],
 ['What packages are available for HME?',true]
] as const;
for(const [query,expected] of probes){
 const ranked=intentEvidence(evidence,query,'training');
 const hit=directVehiclePackages(ranked,query);
 if(Boolean(hit)!==expected||hit&&(!/Regular and Lumpsum/i.test(hit.text)||/Flexi|VIP/i.test(hit.text)))throw Error('Package scope mismatch: '+query);
 console.log('BOUNDARY_CASE '+JSON.stringify({query,expected,hit:hit?.text??null}));
}
if(writeAttempts)throw Error('Unexpected write');
console.log('BOUNDARY_SUMMARY '+JSON.stringify({hash,commit:process.env.GITHUB_SHA,total:probes.length,writeAttempts}));
