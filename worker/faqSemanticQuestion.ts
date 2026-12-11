// Experimental local representation. No raw query, arbitrary tokens or numbers leave this function.
import {analyzeFAQQuestion} from './faqQuestionIntent';
export function buildFAQSemanticQuestion(query:string){
 const a=analyzeFAQQuestion(query);
 const q=a.normalized;
 const vocabulary=[
 'disability','medical report','medical guidance','person of determination','pod','gear type',
 'training week sequence','assigned team member','comments','support reply','scheduling',
 'driving school','working days','conversion','smart yard test','sanad card','document',
 'documents','review','follow up','read','understand','required','reattempt','booking'
 ] as const;
 const concepts=vocabulary.filter(term=>new RegExp('\\b'+term+'\\b').test(q));
 const vehicle='(?:heavy truck|heavy bus|motorcycle|lmv|hvt|hvb|mot|hme|forklift)';
 const direction=q.match(new RegExp('\\bfrom ('+vehicle+') to ('+vehicle+')\\b'));
 const canonical=(v:string)=>v==='heavy truck'?'hvt':v==='heavy bus'?'hvb':v==='motorcycle'?'mot':v;
 // Only fixed enumerated terms; do not export normalized text or explicitNumbers.
 const attributes=a.attributes.filter(v=>!/^(?:stage|steps?) \d+$/.test(v));
 const relation=direction?'conversion':/\bbefore\b/.test(q)?'before':/\bafter\b/.test(q)?'after':/\b(?:while|during)\b/.test(q)?'during':'unspecified';
 return {kind:a.kind,subjects:a.subjects,conditions:a.conditions,attributes,concepts,relation,
  direction:direction?{from:canonical(direction[1]),to:canonical(direction[2])}:null,
  hasUnrepresentedNumbers:a.explicitNumbers.length>0};
}
