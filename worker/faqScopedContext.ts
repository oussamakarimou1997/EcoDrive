// Narrow structural evidence checks; not a semantic entailment engine.
export type ScopedAssessment={decision:'not-applicable'|'supported'|'unsupported';reason:string};
export function assessScopedContext(query:string,span:string,context:string):ScopedAssessment{
 const q=query.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const mission=/^what (?:does (?:the )?eco drive(?: s)? mission (?:aim to build|build)|is (?:the )?eco drive(?: s)? mission)$/.test(q);
 const daily=q.match(/^how many hours (?:per day|a day|daily) (?:are (?:scheduled|required|allocated) for|does) (regular|flexi|lumpsum|vip) training(?: have)?$/);
 if(!mission&&!daily)return {decision:'not-applicable',reason:'outside-scope'};
 const result=(ok:boolean,reason:string):ScopedAssessment=>({decision:ok?'supported':'unsupported',reason});
 const index=context.indexOf(span);
 if(!span.trim()||index<0||context.indexOf(span,index+span.length)!==-1)return result(false,'source-integrity');
 const rows=context.trim().split(/(?<=[.!?])\s+/);
 if(mission){
  const structure=rows.length===3&&/^Vision: [^.!?]+\.$/.test(rows[0])&&/^Mission: [^.!?]+\.$/.test(rows[1])&&/^Values: [^.!?]+\.$/.test(rows[2]);
  const build=/\bbuild\b/.test(q);
  return result(structure&&rows[1]===span&&(!build||/^Mission: (?:to )?build\b/i.test(span)),'mission-label');
 }
 const packageName=daily![1];
 const packageRows=rows.filter(row=>new RegExp('^'+packageName+':','i').test(row));
 const units=/\b(\d+(?:\.\d+)?)\s+hours?\s*(?:\/\s*day|per day|daily)\b/gi;
 const matches=[...span.matchAll(units)];
 // Do not accept qualified/alternative daily allocations or multiple daily values.
 const tail=matches.length===1?span.slice(matches[0].index!+matches[0][0].length):'';
 return result(packageRows.length===1&&packageRows[0]===span&&matches.length===1&&
  /^\s*\.$/.test(tail)&&!/\b(?:not|never|except|instead|only|up to|at least|at most|or)\b/i.test(span),'package-daily-unit');
}
