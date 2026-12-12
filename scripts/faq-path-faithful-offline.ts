import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {Env} from '../worker/types';
import {analyzeFAQQuestion} from '../worker/faqQuestionIntent';
import {collectFAQEvidence,handleFAQSearch,faqTerms,faqIntent,intentEvidence,rankContextualChunks,validateContextualAnswer,directVehiclePackages,directPermitRenewal,directWalletReapplication,directCTSDuration,directCTSAttendance,directStableReviewedAnswer,directTrainingAnswer,proceduralAnswer} from '../worker/faqSearch';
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
const shortcuts=[directVehiclePackages,directPermitRenewal,directWalletReapplication,directCTSDuration,directCTSAttendance,directStableReviewedAnswer,directTrainingAnswer,proceduralAnswer];
const rows=[];
for(const [i,c] of [...cases,{id:'KNOWN-RISK-Q3',category:'known-risk',module:freeze.knownRiskProbe.module,question:freeze.knownRiskProbe.question,source:{page:freeze.knownRiskProbe.page}}].entries()){
 const query=c.question,category='all';
 const natural=analyzeFAQQuestion(query).kind!=='unknown'||/^(what|which|how|when|where|why|who|at what|can|does|is|are)\b/i.test(query.trim());
 const inferred=faqIntent(query);
 const policy=natural&&inferred==='all'&&/\b(training|test|exam|assessment|license|licence|course|application|payment|wallet|package|documents|permit)\b/i.test(query);
 let ranked=intentEvidence(evidence,query,policy?'training':category);
 let mixed=false;
 if(natural&&inferred==='all'&&!policy){const training=ranked.filter(e=>e.tab==='training'&&!e.managed);if(training.length)ranked=training;else if(new Set(ranked.map(e=>e.tab)).size>1)mixed=true;}
 const direct=!mixed&&faqTerms(query).length?shortcuts.map(fn=>({fn:fn.name,answer:()=>fn(ranked,query)})).find(x=>x.answer()):undefined;
 const precise=natural&&ranked.every(e=>e.tab==='training'&&!e.managed);
 const active=!mixed&&!direct&&ranked.length>0&&faqTerms(query).length>0;
 const chunks=active&&precise?rankContextualChunks(ranked,query,64):[];
 const accepted=chunks.filter(x=>validateContextualAnswer(query,x.text,x.context)).slice(0,16);
 const reviewed=precise?accepted:ranked.filter(e=>e.tab==='training'&&!e.managed);
 const modelEligible=!!(active&&reviewed.length&&ranked.every(e=>e.tab==='training'&&!e.managed));
 // Respect the actual handler's global 60-request/minute window; do not bypass production rules.
 if(i===60)await new Promise(resolve=>setTimeout(resolve,61000));
 const response=await handleFAQSearch(new Request('https://offline.invalid/api/faq/search',{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':'192.0.2.'+(i+1)},body:JSON.stringify({query,category})}),env);
 const result=await response.json() as any;
 if(response.status!==200||!['answer','empty'].includes(result.status)||result.partial)throw Error('Unexpected handler result '+c.id+' '+JSON.stringify(result));
 const expected=direct?'answer':!active||precise?'empty':'answer';
 if(result.status!==expected)throw Error('Routing mirror disagrees with handler '+c.id);
 if(direct){const a=direct.answer()!;if(result.answer?.text!==a.text||result.answer?.references?.[0]?.title!==a.source.title||result.answer?.references?.[0]?.page!==a.source.page)throw Error('Shortcut mismatch '+c.id);}
 const title=c.module===5?'RTA Test Booking Errors.pdf':'Training Module - '+c.module+' v.1.pdf';
 const gold=(p:any)=>p.title===title&&p.page===c.source.page;
 const old=oldRows.find((x:any)=>x.id===c.id);
 const row={id:c.id,category:c.category,natural,inferred,policy,mixed,precise,eligiblePage:ranked.some(gold),eligibleCount:ranked.length,sourceFamilies:[...new Set(ranked.map(e=>e.tab))],shortcut:direct?.fn??null,contextualReached:!!(active&&precise),candidatePage:chunks.some(x=>gold(x.source)),acceptedPage:accepted.some(x=>gold(x.source)),accepted:accepted.map(x=>({title:x.source.title,page:x.source.page,text:x.text})),modelEligible,disposition:direct?'deterministic-shortcut':modelEligible?'model-dependent-no-key':result.status==='answer'?'deterministic-keyword':'deterministic-empty',handler:result,baseline:old?{candidatePage:old.candidatePage,acceptedPage:old.acceptedPage}:null,semanticScore:'not-reviewed'};
 rows.push(row);console.log('PATH_CASE '+JSON.stringify(row));
}
if(writeAttempts||rows.length!==61||cases.length!==60)throw Error('Fixture integrity failure');
const positives=rows.filter(x=>x.category==='answerable');
console.log('PATH_SUMMARY '+JSON.stringify({hash,commit:process.env.GITHUB_SHA,total:cases.length,probe:1,sourceCounts:Object.fromEntries([...new Set(evidence.map(e=>e.tab))].map(tab=>[tab,evidence.filter(e=>e.tab===tab).length])),readQueries:[...reads],writeAttempts,baselineRows:oldRows.length,answerableEligible:positives.filter(x=>x.eligiblePage).length,answerableCandidate:positives.filter(x=>x.candidatePage).length,answerableAccepted:positives.filter(x=>x.acceptedPage).length,dispositions:Object.fromEntries([...new Set(rows.map(x=>x.disposition))].map(d=>[d,rows.filter(x=>x.disposition===d).length])),semanticScores:0}));
