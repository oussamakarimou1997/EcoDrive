import React, { useEffect, useState } from 'react';
import { FileText, BookOpen, Download, LockKeyhole, Maximize2, X, ClipboardCheck, GraduationCap, RefreshCw } from 'lucide-react';

import { TrainingQuiz, type TrainingQuestion } from './TrainingQuiz';
import { TrainingQuestionAdmin } from './TrainingQuestionAdmin';

const modules = [
  { title: 'EcoDrive Introduction & Driving Courses', pages: 15 },
  { title: 'Heavy Vehicle Training', pages: 11 },
  { title: 'ECO System & Operations', pages: 9 },
  { title: 'RTA File Opening & Registration', pages: 21 },
  { title: 'RTA Test Booking Errors', pages: 3 },
];

export const TrainingPage: React.FC = () => {
  const [available,setAvailable] = useState(false);
  const [selected,setSelected] = useState<number|null>(null);
  const [ready,setReady]=useState<number[]>([]);
  const [quiz,setQuiz]=useState<{index:number;questions:TrainingQuestion[]}|null>(null);
  const [loadingQuiz,setLoadingQuiz]=useState<number|null>(null);
  const [quizError,setQuizError]=useState('');
  const refreshReadiness=async(signal?:AbortSignal)=>{
    try{
      const r=await fetch('/api/training/quiz-status',{cache:'no-store',signal});
      if(!r.ok)throw new Error('Unavailable');
      const data=await r.json();
      if(!signal?.aborted)setReady(data.modules.filter((m:{available:boolean})=>m.available).map((m:{moduleId:number})=>m.moduleId));
    }catch{if(!signal?.aborted)setReady([]);}
  };
  const loadQuiz=async(index:number):Promise<TrainingQuestion[]>=>{
      const r=await fetch('/api/training/quiz/'+(index+1),{cache:'no-store'});
      if(!r.ok)throw new Error('Quiz is not available. Please refresh and try again.');
      const data=await r.json();
      const questions:TrainingQuestion[]=data.questions;
      if(!Array.isArray(questions)||questions.length!==(index===4?10:20)||new Set(questions.map(q=>q.id)).size!==questions.length||questions.some(q=>!Array.isArray(q.options)||q.options.length!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3))throw new Error('Invalid quiz response.');
      return questions;
  };
  const startQuiz=async(index:number)=>{
    if(loadingQuiz!==null)return;
    setLoadingQuiz(index);setQuizError('');
    try{
      const questions=await loadQuiz(index);
      setQuiz({index,questions});
    }catch(e){setQuizError(e instanceof Error?e.message:'Unable to load quiz.');void refreshReadiness();}
    finally{setLoadingQuiz(null);}
  };
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/training/status',{signal:controller.signal,cache:'no-store'})
      .then(r=>r.ok?r.json():null).then(data=>setAvailable(data?.available===true)).catch(()=>{});
    void refreshReadiness(controller.signal);
    return ()=>controller.abort();
  },[]);
  const pdfUrl = (index:number) => '/api/training/pdf/'+(index+1);
  if(quiz)return <TrainingQuiz title={modules[quiz.index].title} questions={quiz.questions} onClose={()=>{setQuiz(null);void refreshReadiness();}} onSubmit={()=>{}} onRetry={()=>loadQuiz(quiz.index)}/>;
  return (
  <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0F172A] rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-4 sm:p-5">
      <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-400 border border-[#D1FAE5] dark:border-emerald-800/70 flex items-center justify-center"><GraduationCap className="w-5 h-5"/></div><div><h2 className="text-base font-bold text-[#0F172A] dark:text-slate-100">Training Materials</h2><span className="text-xs text-[#64748B] dark:text-slate-400">{modules.length} Documents · {ready.length} Quizzes available</span></div></div>
      <button type="button" onClick={()=>void refreshReadiness()} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70 text-xs font-semibold"><RefreshCw className="w-4 h-4"/>Refresh</button>
    </div>
    {!available && <div role="status" className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm text-slate-600 dark:text-slate-300">
      <LockKeyhole className="w-4 h-4 shrink-0" /> Documents are awaiting publication approval.
    </div>}
    {quizError && <p role="alert" className="text-sm text-rose-600">{quizError}</p>}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {modules.map((module, index) => (
        <article key={module.title} className="flex flex-col rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-xs overflow-hidden">
          <div className="bg-[#064E3B] dark:bg-[#043427] text-white p-4 sm:p-5 flex-1"><div className="flex items-center gap-3 mb-3"><div className="w-10 h-10 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center"><FileText className="w-5 h-5"/></div><div className="text-xs text-emerald-100"><span className="font-bold uppercase tracking-wider">Module {String(index+1).padStart(2, '0')}</span><div>PDF · {module.pages} Pages</div></div></div><h3 className="font-bold text-base text-white tracking-tight">{module.title}</h3></div>
          <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={!available} onClick={()=>setSelected(index)} className="flex items-center justify-center gap-2 rounded-lg bg-[#006B45] hover:bg-[#064E3B] transition-colors text-white px-2 py-2 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"><BookOpen className="w-4 h-4" />Read PDF</button>
            <button type="button" disabled={!available} onClick={()=>window.location.assign(pdfUrl(index)+'?download=1')} className="flex items-center justify-center gap-2 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70 px-2 py-2 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"><Download className="w-4 h-4" />Download</button>
          </div>
          <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2">
            <div className="flex flex-wrap justify-between gap-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{index === 4 ? 10 : 20} Questions</span><span>Passing Score: 80%</span>
            </div>
            <button type="button" disabled={!ready.includes(index+1)||loadingQuiz!==null} onClick={()=>void startQuiz(index)} className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#006B45] hover:bg-[#064E3B] transition-colors text-white px-3 py-2.5 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
              <ClipboardCheck className="w-4 h-4"/>{loadingQuiz===index?'Loading Quiz...':'Start Quiz'}
            </button>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">{ready.includes(index+1)?'Ready to start':'Coming soon'}</p>
          </div>
          </div>
        </article>
      ))}
    </div>
    <TrainingQuestionAdmin />
    {available && selected !== null && <div className="fixed inset-0 z-[100] bg-slate-950/80 p-2 sm:p-6 flex flex-col">
      <div className="bg-white dark:bg-slate-900 rounded-xl flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-3 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-semibold flex-1">{modules[selected].title}</h3>
          <a href={pdfUrl(selected)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm"><Maximize2 className="w-4 h-4"/>Full Screen</a>
          <a href={pdfUrl(selected)+'?download=1'} className="inline-flex items-center gap-1 text-sm"><Download className="w-4 h-4"/>Download</a>
          <button type="button" onClick={()=>setSelected(null)} aria-label="Close reader"><X className="w-5 h-5"/></button>
        </div>
        <iframe title={modules[selected].title} src={pdfUrl(selected)} className="w-full flex-1 min-h-0 border-0"/>
      </div>
    </div>}
  </section>
  );
};
