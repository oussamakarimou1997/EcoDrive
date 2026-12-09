import {FAQManager} from './FAQManager';
import React, { useState, useRef } from 'react';
import { Search, BookOpen, Bus, MapPin, Users, Tag, Building2, ArrowRight, Info, Loader2, FileText } from 'lucide-react';
import type { ActiveTab } from './Header';

const sources = [
  { id: 'training', title: 'Training', description: 'Training documents and learning materials', keywords: 'course registration rta test booking exam heavy vehicle theory driving license pdf training system', icon: BookOpen },
  { id: 'prices', title: 'Prices', description: 'Course tariffs and service fees', keywords: 'price cost fee package payment tariff aed regular flexi lumpsum', icon: Tag },
  { id: 'transport', title: 'Transportation', description: 'Bus routes, stops and timetables', keywords: 'bus pickup transport route schedule departure station dic al quoz', icon: Bus },
  { id: 'branches', title: 'Branch and Location', description: 'Branch locations and training availability', keywords: 'location map branch road restrictions availability', icon: MapPin },
  { id: 'branch-info', title: 'Branch Information', description: 'Registration offices and branch services', keywords: 'office branch contact registration address service', icon: Building2 },
  { id: 'instructors', title: 'Instructors', description: 'Instructor directory', keywords: 'instructor teacher trainer driving instructor', icon: Users },
] as const;
type Category = 'all' | typeof sources[number]['id'];
export type FAQReference = { title: string; page?: number; tab: ActiveTab };
export type FAQAnswer = { text: string; references: FAQReference[] };
export type FAQResult = { status: 'idle' | 'loading' | 'empty' | 'directory' | 'answer' | 'error'; answer?: FAQAnswer; error?: string; mode?: string; partial?: boolean };
const panel = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 sm:p-6';
export function FAQAnswerPanel({ result, onNavigate }: { result: FAQResult; onNavigate: (tab: ActiveTab) => void }) {
  if (result.status === 'error') return <div role="alert" className={panel}>{result.error}</div>;
  if (result.status === 'loading') return <div role="status" className={panel}><Loader2 className="inline w-4 h-4 animate-spin mr-2"/>Searching…</div>;
  if (result.status === 'answer' && result.answer?.references.length) return <article className={panel}><h3 className="font-bold mb-3">{result.mode === 'ai-selected' ? 'AI-selected source excerpts' : 'Matching source excerpts'}</h3>{result.partial && <p className="text-sm">Some sources are unavailable.</p>}<p className="whitespace-pre-wrap break-words">{result.answer.text}</p><h4 className="font-semibold mt-4">Source references</h4>{result.answer.references.map((ref,i)=><button key={i} type="button" onClick={()=>onNavigate(ref.tab)} className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-sm py-2 text-left"><FileText className="w-4 h-4 shrink-0"/>{ref.title}{ref.page ? ' · Page '+ref.page : ''}</button>)}</article>;
  if (result.status === 'empty') return <div role="status" className={panel}><h3 className="font-bold">No matching evidence</h3><p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Try another keyword or choose All sources. No answer has been generated.</p></div>;
  return <div role="status" className={panel}><h3 className="font-bold">{result.status === 'directory' ? 'Matching source pages' : 'Explore Eco Drive information'}</h3><p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Open a source page to check its current information. Search uses reviewed excerpts and permitted catalog fields.</p></div>;
}
export function FAQPage({onNavigate}:{onNavigate:(tab:ActiveTab)=>void}) {
  const [query,setQuery]=useState('');
  const [submitted,setSubmitted]=useState('');
  const [category,setCategory]=useState<Category>('all');
  const terms=submitted.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(t=>t.length>1);
  const matches=sources.filter(s=>(category==='all'||s.id===category)&&(!terms.length||terms.some(t=>(s.title+' '+s.description+' '+s.keywords).toLowerCase().includes(t))));
  const [result,setResult]=useState<FAQResult>({status:'idle'});
  const sequence=useRef(0);
  async function search(value:string, filter:Category){const id=++sequence.current;setSubmitted(value.trim());if(!value.trim()){setResult({status:'idle'});return;}setResult({status:'loading'});try{const response=await fetch('/api/faq/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:value.trim(),category:filter}),signal:AbortSignal.timeout(20000)});const data=await response.json();if(id!==sequence.current)return;setResult(response.ok?data:{status:'error',error:data.error||'Search unavailable'});}catch{if(id===sequence.current)setResult({status:'error',error:'Search unavailable. Open a source page or retry.'});}}
  return <section className="space-y-5">
    <FAQManager/>
    <div className="rounded-2xl bg-[#064E3B] dark:bg-[#043427] text-white p-5 sm:p-8">
      <div className="flex items-center gap-2 text-emerald-200 text-xs font-semibold uppercase tracking-wider"><Search className="w-4 h-4"/>Knowledge directory</div>
      <h2 className="text-2xl sm:text-3xl font-bold mt-3">How can we help you?</h2>
      <p className="text-emerald-100 text-sm mt-2">Find the right Eco Drive resource by topic or keyword.</p>
      <form className="flex flex-col sm:flex-row gap-2 mt-5" onSubmit={e=>{e.preventDefault();void search(query,category);}}>
        <label htmlFor="faq-query" className="sr-only">Question or keyword</label>
        <input id="faq-query" value={query} onChange={e=>setQuery(e.target.value)} maxLength={500} placeholder="Enter a question or keyword…" className="min-w-0 flex-1 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-4 py-3 focus:ring-2 focus:ring-emerald-400 outline-none"/>
        <button type="submit" className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 font-semibold flex items-center justify-center gap-2"><Search className="w-4 h-4"/>Search</button>
      </form>
      <p className="mt-2 text-xs text-emerald-100">Reviewed sources · AI-assisted excerpt selection</p>
    </div>
    <div className="flex gap-2 items-start text-sm rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 p-3"><Info className="w-4 h-4 shrink-0 mt-0.5"/>Search returns source excerpts, not guaranteed complete answers. PDF coverage is partial. Do not enter personal details.</div>
    <div className="flex flex-wrap gap-2" aria-label="Source categories">{([{id:'all',title:'All sources'},...sources] as {id:Category;title:string}[]).map(s=><button type="button" key={s.id} aria-pressed={category===s.id} onClick={()=>{setCategory(s.id);if(submitted)void search(submitted,s.id);}} className={'rounded-full border px-3 py-2 text-xs font-semibold '+(category===s.id?'bg-[#006B45] border-[#006B45] text-white':'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200')}>{s.title}</button>)}</div>
    {submitted && <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="break-all">Search: {submitted}</span><button type="button" onClick={()=>{sequence.current++;setQuery('');setSubmitted('');setCategory('all');setResult({status:'idle'});}} className="text-emerald-700 dark:text-emerald-300 font-semibold">Clear search</button></div>}
    <FAQAnswerPanel result={result} onNavigate={onNavigate}/>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">{matches.map(s=><button type="button" key={s.id} onClick={()=>onNavigate(s.id)} className={panel+' text-left hover:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500'}><s.icon className="w-6 h-6 text-emerald-700 dark:text-emerald-300 mb-3"/><h3 className="font-bold">{s.title}</h3><p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{s.description}</p><span className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mt-4">Open source <ArrowRight className="w-4 h-4"/></span></button>)}</div>
  </section>;
}
