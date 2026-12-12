import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {getReviewedTrainingSource} from '../worker/trainingSources';
import {intentEvidence,rankFAQEvidence,rankContextualChunks,validateContextualAnswer} from '../worker/faqSearch';
const raw=readFileSync('benchmarks/faq-developer-challenge-v1.json');
const hash=createHash('sha256').update(raw).digest('hex');
if(hash!=='8166f5765f889b708ba6da36cbde71c98a123978566e8ec20573b49ab4890f05')throw Error('Frozen manifest hash mismatch');
const {cases,freeze}=JSON.parse(raw.toString('utf8'));
const pages=Array.from({length:5},(_,i)=>i+1).flatMap(module=>(getReviewedTrainingSource(module)?.pages||[]).map(p=>({tab:'training' as const,title:module===5?'RTA Test Booking Errors.pdf':'Training Module - '+module+' v.1.pdf',page:p.page,text:p.text})));
const rows=[];
for(const c of [...cases,{id:'KNOWN-RISK-Q3',category:'known-risk',module:freeze.knownRiskProbe.module,question:freeze.knownRiskProbe.question,source:{page:freeze.knownRiskProbe.page}}]){
 const title=c.module===5?'RTA Test Booking Errors.pdf':'Training Module - '+c.module+' v.1.pdf';
 const isGold=(p:any)=>p.title===title&&p.page===c.source.page;
 const eligible=intentEvidence(pages,c.question,'all');
 const ranked=rankFAQEvidence(eligible,c.question);
 const chunks=rankContextualChunks(ranked,c.question,64);
 const accepted=chunks.filter(x=>validateContextualAnswer(c.question,x.text,x.context)).slice(0,16);
 const row={id:c.id,category:c.category,subtype:c.subtype,eligiblePage:eligible.some(isGold),rankedPage:ranked.some(isGold),candidatePage:chunks.some(x=>isGold(x.source)),acceptedPage:accepted.some(x=>isGold(x.source)),acceptedCount:accepted.length,accepted:accepted.map(x=>({title:x.source.title,page:x.source.page,text:x.text})),finalAnswer:'not-evaluated'};
 rows.push(row);console.log('CHALLENGE_CASE '+JSON.stringify(row));
}
const positives=rows.filter(x=>x.category==='answerable');
console.log('CHALLENGE_SUMMARY '+JSON.stringify({hash,commit:process.env.GITHUB_SHA,total:cases.length,answerable:positives.length,eligiblePage:positives.filter(x=>x.eligiblePage).length,rankedPage:positives.filter(x=>x.rankedPage).length,candidatePage:positives.filter(x=>x.candidatePage).length,acceptedPage:positives.filter(x=>x.acceptedPage).length,unsupportedWithCandidates:rows.filter(x=>x.category==='unsupported'&&x.acceptedCount>0).length,ambiguousWithCandidates:rows.filter(x=>x.category==='ambiguous'&&x.acceptedCount>0).length,finalAnswerEvaluated:0,requiresManualCandidateReview:true}));
