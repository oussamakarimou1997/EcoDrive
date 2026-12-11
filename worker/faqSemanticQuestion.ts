// Experimental local representation. No raw query or arbitrary tokens leave this function; only fixed numeric labels.
import {analyzeFAQQuestion} from './faqQuestionIntent';
export function buildFAQSemanticQuestion(query:string){
 const a=analyzeFAQQuestion(query);
 const q=a.normalized;
 const vocabulary=[
 'disability','medical report','medical guidance','person of determination','pod','gear type',
 'training week sequence','assigned team member','comments','support reply','scheduling',
 'driving school','working days','conversion','smart yard test','sanad card','document',
 'documents','review','follow up','read','understand','required','reattempt','booking',
 'which tab','contact','response','not','never','per day','per week','moroccan','algerian','stage 2','stage 3','stage 4',
 'step 3','step 4','step 5','step 6','step 13','step 14','step 15','step 16','step 17','step 18'
 ] as const;
 const concepts=vocabulary.filter(term=>new RegExp('\\b'+term+'\\b').test(q));
 // Preserve only explicit domain scope; never infer an answer from the query.
 const scopeRules:[RegExp,string][]=[
  [/\b(?:fail|failed|failing)\b/,'failed outcome'],
  [/\b(?:pass|passed|passing)\b/,'passed outcome'],
  [/\bfollow(?:ing)? up\b/,'follow up'],
  [/\bopening (?:a |the )?ticket\b/,'opening ticket'],
  [/\bconfirmation screen\b/,'confirmation screen'],
  [/\bapplication form\b/,'application form'],
  [/\bother emirate visa\b/,'other emirate visa'],
  [/\bdubai visa\b/,'dubai visa'],
  [/\b(?:advising|informing) (?:the )?customer\b/,'customer communication'],
  [/\b(?:advising|informing) (?:the )?instructor\b/,'instructor communication']
 ];
 for(const [pattern,label] of scopeRules)if(pattern.test(q)&&!concepts.includes(label as typeof concepts[number]))(concepts as string[]).push(label);
 const vehicle='(?:heavy truck|heavy bus|motorcycle|lmv|hvt|hvb|mot|hme|forklift)';
 const direction=q.match(new RegExp('\\bfrom ('+vehicle+') to ('+vehicle+')\\b'));
 const canonical=(v:string)=>v==='heavy truck'?'hvt':v==='heavy bus'?'hvb':v==='motorcycle'?'mot':v;
 // Only fixed enumerated terms; do not export normalized text or explicitNumbers.
 const attributes=a.attributes.filter(v=>!/^(?:stage|steps?) \d+$/.test(v));
 const relation=direction?'conversion':/\bbefore\b/.test(q)?'before':/\bafter\b/.test(q)?'after':/\b(?:while|during)\b/.test(q)?'during':'unspecified';
 // Permit a single enumerated stage label only in a recognized vehicle quantity question.
 const safeStage=a.kind==='quantity'&&a.subjects.some(s=>['lmv','hvt','hvb','mot','hme','forklift'].includes(s))&&a.attributes.includes('hours')&&a.explicitNumbers.length===1&&/\bstage [234]\b/.test(q)&&! /\b(?:id|phone|mobile|passport|number|otp)\b/.test(q);
 return {kind:a.kind,subjects:a.subjects,conditions:a.conditions,attributes,concepts,relation,
  direction:direction?{from:canonical(direction[1]),to:canonical(direction[2])}:null,
  hasUnrepresentedNumbers:a.explicitNumbers.length>0&&!safeStage};
}
