// Shared pure binding for reviewed heavy truck/bus conversion rows.
export const conversionRowPrefix=/^(?:Heavy Truck|Heavy Bus) to (?:Heavy Truck|Heavy Bus):/;
export function bindConversionTable(span:string,context:string,direction:{from:string;to:string}){
 const header='Columns: theory lectures, practical hours, theory test, smart yard test, road test.';
 const index=context.indexOf(span);
 const headerIndex=context.indexOf(header);
 if(index<0||context.indexOf(span,index+span.length)!==-1)
  return {ok:false as const,verdict:'unsupported' as const,reason:'source-integrity'};
 if(headerIndex<0||headerIndex>=index||context.lastIndexOf(header)!==headerIndex)
  return {ok:false as const,verdict:'uncertain' as const,reason:'invalid-table-header'};
 const row=span.match(/^(Heavy Truck|Heavy Bus) to (Heavy Truck|Heavy Bus): (.+)\.$/);
 const vehicle=(v:string)=>v==='Heavy Truck'?'hvt':'hvb';
 if(!row||row[3].split(',').length!==5||!row[3].split(',').every(v=>/^(?:\d+|Optional|N\/A|Yes|No)$/.test(v)))
  return {ok:false as const,verdict:'uncertain' as const,reason:'invalid-table-row'};
 if(vehicle(row[1])!==direction.from||vehicle(row[2])!==direction.to)
  return {ok:false as const,verdict:'unsupported' as const,reason:'conversion-direction'};
 const evidence=context.slice(headerIndex,index+span.length);
 const rows=evidence.slice(header.length).trim().split(/\.\s*/).filter(Boolean);
 if(!rows.every(v=>/^[^:.]+ to [^:.]+: (?:\d+|Optional|N\/A|Yes|No)(?:,(?:\d+|Optional|N\/A|Yes|No)){4}$/.test(v)))
  return {ok:false as const,verdict:'uncertain' as const,reason:'invalid-table-row'};
 if(evidence.length>4000||!evidence.endsWith(span))
  return {ok:false as const,verdict:'uncertain' as const,reason:'invalid-window'};
 return {ok:true as const,evidence};
}
