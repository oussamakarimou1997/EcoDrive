// Experimental local evidence assessment. Not wired into live search.
import {analyzeFAQQuestion} from './faqQuestionIntent';
import {normalizeFAQ} from './faqIntegration';

export function assessFAQContext(query:string,span:string,context:string){
 const intent=analyzeFAQQuestion(query);
 const sourceIntegrity=Boolean(span.trim()&&context.includes(span));
 const candidate=analyzeFAQQuestion(span);
 const surrounding=analyzeFAQQuestion(context);
 const missingSubjects=intent.subjects.filter(s=>!surrounding.subjects.includes(s));
 const explicitSubjects=intent.subjects.filter(s=>candidate.subjects.includes(s));
 const inheritedSubjects=intent.subjects.filter(s=>!candidate.subjects.includes(s)&&surrounding.subjects.includes(s));
 const canonical=(s:string)=>normalizeFAQ(s).replace(/\bfailure\b/g,'failed');
 const answer=canonical(span);
 const conditions=intent.conditions.filter(s=>!['before','after','during','while'].includes(s)).map(canonical);
 const missingConditions=conditions.filter(s=>!new RegExp('\\b'+s+'\\b').test(answer));
 const groups=[['lmv','hvt','hvb','mot','hme','forklift'],['regular','flexi','lumpsum','vip','golden opportunity','golden chance','gcc package']];
 const competingSubjects=groups.flatMap(group=>{
  const requested=intent.subjects.filter(s=>group.includes(s));
  const present=candidate.subjects.filter(s=>group.includes(s));
  return requested.length&&present.length&&!requested.some(s=>present.includes(s))?present:[];
 });
 const numericEvidence=/\b\d+\b/.test(answer);
 const polarityEvidence=/\b(?:yes|no|not|never|must|should|required|allowed|prohibited|cannot|can)\b/.test(answer);
 const missingAttributes=intent.attributes.filter(a=>!candidate.attributes.includes(a));
 // Signals are deliberately not an acceptance decision: page inheritance,
 // numeric presence and polarity alone cannot establish answer correctness.
 return {sourceIntegrity,kind:intent.kind,missingSubjects,explicitSubjects,inheritedSubjects,missingConditions,competingSubjects,numericEvidence,polarityEvidence,missingAttributes};
}
