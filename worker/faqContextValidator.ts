// Experimental local evidence assessment. Not wired into live search.
import {bindConversionTable,conversionRowPrefix} from './faqConversionTable';
import {buildFAQSemanticQuestion} from './faqSemanticQuestion';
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
 // Split original evidence before normalization removes clause boundaries.
 const answerClauses=span.normalize('NFKC').split(/[.!?;\n]+/).map(canonical).filter(Boolean);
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
 // A named document can satisfy a document-type hint only within explicit
 // matching scope in the candidate itself; never borrow it from nearby text.
 const podScope=/\b(?:pod|person of determination|people of determination)\b/;
 const scopedDocumentHint=podScope.test(intent.normalized)&&podScope.test(answer)&&
   /\b(?:medical report|sanad card)\b/.test(answer)&&
   /\b(?:requires?|required|mandatory|must provide|must submit)\b/.test(answer);
 // Require explicit disability training scope and medical guidance in the
 // candidate itself. This is a local review-preparation hint, not entailment.
 const disabilityScope=/\b(?:disability|disabled|pod|persons? of determination|people of determination)\b/;
 const trainingScope=/\btraining\b/;
 const medicalGuidance=/\b(?:medical guidance|medical report|medical recommendations?|medical advice)\b/;
 const guidanceRelation=/\b(?:follows?|followed|recommendations?|guidance|advice|based on|according to|determines?|guided by)\b/;
 const requiresMedicalGuidance=disabilityScope.test(intent.normalized)&&trainingScope.test(intent.normalized)&&medicalGuidance.test(intent.normalized);
 const missingMedicalGuidanceScope=requiresMedicalGuidance&&!(disabilityScope.test(answer)&&trainingScope.test(answer)&&medicalGuidance.test(answer)&&guidanceRelation.test(answer));
 // For tab lookup questions, bind recognized requested fields to one
 // explicit tab clause in the candidate, not to neighboring page text.
 const tabLookup=/^(?:which|what)\s+tab\b/.test(intent.normalized);
 const tabFields=[/\b(?:gear type|transmission type)\b/,/\b(?:training week sequence|training week order|order of training weeks)\b/];
 const requestedTabFields=tabLookup?tabFields.filter(field=>field.test(intent.normalized)):[];
 const tabClauses=answerClauses.filter(clause=>/\btab\s+(?:shows?|displays?|contains?|lists?|includes?|provides?)\b/.test(clause));
 const missingTabFieldScope=requestedTabFields.length>0&&!tabClauses.some(clause=>
   (clause.match(/\btab\b/g)||[]).length===1&&requestedTabFields.every(field=>field.test(clause)));
 // Actor lookup for ticket comments: context may supply the ticket subject,
 // but the original span must contain a comment owner and review action.
 const ticketCommentLookup=intent.kind==='actor'&&intent.subjects.includes('ticket')&&
   /\bcomments?\b/.test(intent.normalized)&&/\b(?:check|review|read|monitor)\b/.test(intent.normalized);
 const commentOwner=/\b(?:(?:assigned\s+)?(?:team members?|agents?|staff members?|support staff|ticket owners?|assignees?)\s+comments?|comments?\s+(?:from|by)\s+(?:the\s+)?(?:assigned\s+)?(?:team members?|agents?|staff members?|support staff|ticket owners?|assignees?))\b/;
 const missingTicketCommentScope=ticketCommentLookup&&!answerClauses.some(clause=>
   /\b(?:check|review|read|monitor)\b/.test(clause)&&commentOwner.test(clause));
 // Bounded communication-action lookup: require reply handling and the
 // requested communication relationship within one original clause.
 const communication=/\b(?:advis(?:e|es|ing)|inform(?:s|ing)?|notify|notifying|tell|telling)\b/;
 const scheduling=/\b(?:scheduling|schedule|booking)\b/;
 const recipient=intent.normalized.match(/\b(customer|instructor|student)\b/)?.[1];
 const timing=intent.normalized.match(/\b(before|after)\b/)?.[1];
 const replyLookup=intent.kind==='action'&&/\b(?:support reply|support response|reply from support|response from support)\b/.test(intent.normalized)&&
   communication.test(intent.normalized)&&scheduling.test(intent.normalized)&&!!recipient&&!!timing;
 const missingCommunicationActionScope=replyLookup&&!answerClauses.some(clause=>{
  const parts=clause.split(/\b(?:before|after)\b/);
  if(parts.length!==2||!new RegExp('\\b'+timing+'\\b').test(clause))return false;
  const [handling,notification]=parts;
  return /\b(?:read|review|check|understand)\b/.test(handling)&&/\b(?:reply|response)\b/.test(handling)&&
    communication.test(notification)&&new RegExp('\\b'+recipient+'\\b').test(notification)&&scheduling.test(notification);
 });
 const missingAttributes=intent.attributes.filter(a=>!candidate.attributes.includes(a)&&
   !(scopedDocumentHint&&/^documents?$/.test(a)));
 // Signals are deliberately not an acceptance decision: page inheritance,
 // numeric presence and polarity alone cannot establish answer correctness.
 return {sourceIntegrity,kind:intent.kind,missingSubjects,explicitSubjects,inheritedSubjects,missingConditions,competingSubjects,numericEvidence,polarityEvidence,missingAttributes,missingMedicalGuidanceScope,missingTabFieldScope,missingTicketCommentScope,missingCommunicationActionScope};
}

export type ContextDecision='reject'|'needs-context'|'candidate';
export function decideFAQContext(query:string,span:string,context:string):{decision:ContextDecision;reasons:string[]}{
 const a=assessFAQContext(query,span,context);
 const hard:string[]=[];
 if(!a.sourceIntegrity)hard.push('non-verbatim-evidence');
 if(a.competingSubjects.length)hard.push('competing-subject');
 if(hard.length)return {decision:'reject',reasons:hard};
 const unresolved:string[]=[];
 if(a.kind==='unknown')unresolved.push('unknown-intent');
 if(a.missingSubjects.length)unresolved.push('missing-subject');
 if(a.inheritedSubjects.length){
  const scope=inspectFAQInheritance(query,span,context);
  const hints=scope.hints.filter(h=>a.inheritedSubjects.includes(h.subject));
  // Nearby scope is useful for ranking but cannot establish entailment.
  unresolved.push('unverified-subject-inheritance');
  if(hints.some(h=>h.status==='ambiguous'))unresolved.push('ambiguous-nearby-subject');
  if(hints.some(h=>h.status==='nearby'))unresolved.push('nearby-subject-evidence');
  if(!scope.unique||hints.some(h=>h.status==='unresolved'))unresolved.push('unresolved-nearby-subject');
 }
 if(a.missingConditions.length)unresolved.push('missing-condition');
 if(a.missingAttributes.length)unresolved.push('missing-attribute');
 if(a.missingMedicalGuidanceScope)unresolved.push('missing-medical-guidance-scope');
 if(a.missingTabFieldScope)unresolved.push('missing-tab-field-scope');
 if(a.missingTicketCommentScope)unresolved.push('missing-ticket-comment-scope');
 if(a.missingCommunicationActionScope)unresolved.push('missing-communication-action-scope');
 if(a.kind==='quantity'&&!a.numericEvidence)unresolved.push('missing-number');
 if(a.kind==='confirmation'&&!a.polarityEvidence)unresolved.push('missing-polarity');
 if(unresolved.length)return {decision:'needs-context',reasons:unresolved};
 // Candidate means eligible for further semantic review, never verified correct.
 return {decision:'candidate',reasons:[]};
}

// Inspect nearby sentences only. These are scope hints, not proof of entailment.
export function inspectFAQInheritance(query:string,span:string,context:string){
 const intent=analyzeFAQQuestion(query);
 const index=context.indexOf(span);
 const unique=Boolean(span.trim()&&index>=0&&context.indexOf(span,index+span.length)===-1);
 const preceding=unique?context.slice(0,index).trim().split(/(?<=[.!?])\s+/).filter(Boolean).slice(-2):[];
 const own=analyzeFAQQuestion(span);
 const groups=[['lmv','hvt','hvb','mot','hme','forklift'],['regular','flexi','lumpsum','vip','golden opportunity','golden chance','gcc package']];
 const hints=intent.subjects.filter(subject=>!own.subjects.includes(subject)).map(subject=>{
  const group=groups.find(g=>g.includes(subject))||[];
  for(let i=preceding.length-1;i>=0;i--){
   const row=analyzeFAQQuestion(preceding[i]);
   const competing=row.subjects.filter(s=>s!==subject&&group.includes(s));
   if(competing.length)return {subject,status:'ambiguous' as const,distance:preceding.length-i};
   if(row.subjects.includes(subject))return {subject,status:'nearby' as const,distance:preceding.length-i};
  }
  return {subject,status:'unresolved' as const,distance:null};
 });
 return {unique,preceding,hints};
}

// Recover a contiguous evidence window for semantic review, never automatic acceptance.
export function recoverFAQEvidence(query:string,span:string,context:string){
 const original=decideFAQContext(query,span,context);
 const scope=inspectFAQInheritance(query,span,context);
 if(original.decision!=='needs-context'||!scope.unique||!scope.hints.length||
    scope.hints.some(h=>h.status!=='nearby'))return {span,original,recovered:false,decision:original};
 const distance=Math.max(...scope.hints.map(h=>h.distance||0));
 const first=scope.preceding[scope.preceding.length-distance];
 const end=context.indexOf(span)+span.length;
 const start=context.lastIndexOf(first,end-span.length);
 if(start<0)return {span,original,recovered:false,decision:original};
 const expanded=context.slice(start,end);
 const decision=decideFAQContext(query,expanded,context);
 // Preserve the original answer's attribute, condition and polarity requirements.
 // Context can supply subject scope, but cannot substitute a different answer.
 const subjectOnly=original.reasons.every(reason=>['unverified-subject-inheritance','nearby-subject-evidence'].includes(reason));
 if(!subjectOnly||decision.decision!=='candidate')return {span,original,recovered:false,decision:original};
 return {span:expanded,original,recovered:true,decision};
}

// Additional lexical evidence hints; do not waive missing attributes or conditions.
export function inspectFAQAnswerRequirements(query:string,span:string,context:string){
 const a=assessFAQContext(query,span,context);
 const scope=inspectFAQInheritance(query,span,context);
 const answer=normalizeFAQ(span);
 const prior=normalizeFAQ(scope.preceding.join(' '));
 const documentHint=a.missingAttributes.some(x=>/^documents?$/.test(x))&&
   /\b(?:original|valid|expired)\b/.test(answer)&&
   /\b(?:license|licence|passport|certificate|emirates id)\b/.test(answer);
 const linkedTime=/\b(?:during this time|during that time|until then|while this continues)\b/.test(answer);
 const conditionHints=a.missingConditions.filter(condition=>{
  if(!scope.unique||!linkedTime||!scope.hints.length||scope.hints.some(h=>h.status!=='nearby'))return false;
  if(condition==='empty wallet')return /\b(?:empty wallet|wallet is empty|wallet was empty)\b/.test(prior);
  return false;
 });
 return {sourceIntegrity:a.sourceIntegrity,documentHint:a.sourceIntegrity&&documentHint,
  conditionHints:a.sourceIntegrity?conditionHints:[]};
}

// Unified review preparation. Eligibility is not an answer verification.
export function resolveFAQEvidence(query:string,span:string,context:string){
 const recovery=recoverFAQEvidence(query,span,context);
 const original=recovery.original;
 const result=(evidence:string,eligible:boolean,signals:string[])=>({
  answerSpan:span,evidence,eligibleForSemanticReview:eligible,original,signals
 });
 if(original.decision==='reject')return result(span,false,original.reasons);
 const scope=inspectFAQInheritance(query,span,context);
 if(!scope.unique)return result(span,false,['non-unique-evidence']);
 const question=buildFAQSemanticQuestion(query);
 if(question.direction&&conversionRowPrefix.test(span)){
  const bound=bindConversionTable(span,context,question.direction);
  if(!bound.ok)return result(span,false,[bound.reason]);
  const a=assessFAQContext(query,span,context);
  // Only the explicit smart-yard confirmation column is enabled locally.
  // Never waive unrelated conditions, attributes or incomplete question scope.
  const intent=analyzeFAQQuestion(query);
  const narrow=question.kind==='confirmation'&&question.concepts.includes('smart yard test')&&
    question.concepts.includes('required')&&!question.hasUnrepresentedNumbers&&
    /^(?:is|are) (?:the )?smart yard test required for conversion from (?:heavy truck|heavy bus|hvt|hvb) to (?:heavy truck|heavy bus|hvt|hvb)$/.test(intent.normalized);
  if(narrow&&a.missingAttributes.every(x=>x==='yard'||x==='test')&&
    original.reasons.every(x=>x==='missing-attribute'))
   return result(bound.evidence,true,['conversion-table-binding']);
  return result(span,false,original.reasons.length?original.reasons:['unrepresented-conversion-scope']);
 }
 if(recovery.decision.decision==='candidate')return result(recovery.span,true,recovery.recovered?['recovered-subject']:[]);
 const a=assessFAQContext(query,span,context);
 const hints=inspectFAQAnswerRequirements(query,span,context);
 if(a.missingMedicalGuidanceScope||a.missingTabFieldScope||a.missingTicketCommentScope||a.missingCommunicationActionScope||!scope.hints.length||scope.hints.some(h=>h.status!=='nearby'))return result(span,false,original.reasons);
 const allowed=['unverified-subject-inheritance','nearby-subject-evidence'];
 if(hints.documentHint&&a.missingAttributes.every(x=>/^documents?$/.test(x)))allowed.push('missing-attribute');
 if(a.missingConditions.length&&a.missingConditions.every(x=>hints.conditionHints.includes(x)))allowed.push('missing-condition');
 if(!original.reasons.every(x=>allowed.includes(x)))return result(span,false,original.reasons);
 const distance=hints.conditionHints.length?scope.preceding.length:Math.max(...scope.hints.map(h=>h.distance||0));
 const index=context.indexOf(span);
 const start=context.lastIndexOf(scope.preceding[scope.preceding.length-distance],index);
 if(start<0||start>=index)return result(span,false,original.reasons);
 const evidence=context.slice(start,index+span.length);
 const expanded=assessFAQContext(query,evidence,context);
 if(!expanded.sourceIntegrity||expanded.competingSubjects.length||expanded.missingSubjects.length||expanded.inheritedSubjects.length)return result(span,false,original.reasons);
 return result(evidence,true,['recovered-subject',...(hints.documentHint?['document-type-hint']:[]),...hints.conditionHints.map(x=>'condition-hint:'+x)]);
}
