import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, ClipboardCheck } from 'lucide-react';

export interface TrainingQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  page: number;
}
function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function randomizeTrainingQuestions(source: readonly TrainingQuestion[]): TrainingQuestion[] {
  return shuffle(source).map(q => {
    const order = shuffle(q.options.map((_, index) => index));
    return {...q, options: order.map(index => q.options[index]), correctIndex: order.indexOf(q.correctIndex)};
  });
}

export function scoreTrainingQuiz(questions: readonly TrainingQuestion[], answers: Record<string, number>) {
  const total = questions.length;
  const correct = questions.filter(q => answers[q.id] === q.correctIndex).length;
  return {total, correct, incorrect: total - correct, percentage: total ? correct / total * 100 : 0, passed: total > 0 && correct * 5 >= total * 4};
}

interface Props {
  title: string;
  questions: readonly TrainingQuestion[];
  onClose: () => void;
  onRetry: () => Promise<readonly TrainingQuestion[]>;
  onSubmit: (answers: Record<string, number>, attemptQuestions: readonly TrainingQuestion[]) => void;
}
export const TrainingQuiz: React.FC<Props> = ({title, questions: sourceQuestions, onClose, onSubmit, onRetry}) => {
  const [questions, setQuestions] = useState(() => randomizeTrainingQuestions(sourceQuestions));
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [review, setReview] = useState(false);
  const [retrying,setRetrying]=useState(false);
  const [retryError,setRetryError]=useState('');
  const retry = async () => {
    if(retrying)return;
    setRetrying(true);setRetryError('');
    try{
      const fresh=await onRetry();
      setQuestions(randomizeTrainingQuestions(fresh));
      setPosition(0);setAnswers({});setConfirmSubmit(false);setReview(false);setSubmitted(false);
    }catch(e){setRetryError(e instanceof Error?e.message:'Unable to load a new quiz. Please try again.');}
    finally{setRetrying(false);}
  };
  const total = questions.length;
  const current = questions[position];
  const answered = questions.filter(q => answers[q.id] !== undefined).length;
  const close = () => {
    if (!answered || window.confirm('Leave this quiz? Your answers will be lost.')) onClose();
  };
  if (submitted) {
    const result = scoreTrainingQuiz(questions, answers);
    return <section className="max-w-3xl mx-auto rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 sm:p-8 space-y-5">
      <div className="text-center space-y-2 rounded-xl bg-[#F0FDF4] dark:bg-[#043427] border border-[#D1FAE5] dark:border-emerald-900 p-5 sm:p-7" role="status">
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Quiz Results</p>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className={'text-4xl font-bold '+(result.passed?'text-emerald-600 dark:text-emerald-400':'text-rose-600 dark:text-rose-400')}>{result.percentage.toFixed(0)}%</p>
        <p className={'text-xl font-bold '+(result.passed?'text-emerald-600 dark:text-emerald-400':'text-rose-600 dark:text-rose-400')}>{result.passed?'Passed':'Failed'}</p>
        <p className="text-sm">Passing Score: 80%</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
        {[['Score',result.correct+'/'+result.total],['Correct Answers',result.correct],['Incorrect Answers',result.incorrect]].map(([label,value])=><div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-4"><p className="text-sm text-slate-500 dark:text-slate-400">{label}</p><p className="text-2xl font-bold">{value}</p></div>)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button type="button" onClick={()=>setReview(v=>!v)} aria-expanded={review} className="rounded-lg border border-[#D1FAE5] dark:border-emerald-800/70 bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors font-semibold py-3 text-sm">{review?'Hide Review':'Review Answers'}</button>
        <button type="button" disabled={retrying} onClick={()=>void retry()} className="rounded-lg bg-[#006B45] hover:bg-[#064E3B] transition-colors text-white py-3 font-semibold disabled:opacity-50">{retrying?'Loading new quiz...':'Retry Quiz'}</button>
        <button type="button" disabled={retrying} onClick={onClose} className="rounded-lg border border-[#D1FAE5] dark:border-emerald-800/70 bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors font-semibold py-3 text-sm">Back to Training</button>
      </div>
      {retryError && <p role="alert" className="text-sm text-rose-600">{retryError}</p>}
      {review && <div className="space-y-3">
        <h3 className="text-base font-bold bg-[#064E3B] dark:bg-[#043427] text-white rounded-xl p-4">Answer Review</h3>
        {questions.map((q,i)=>{
          const correct = answers[q.id] === q.correctIndex;
          return <article key={q.id} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-4 space-y-2">
            <p className={'text-sm font-semibold '+(correct?'text-emerald-700 dark:text-emerald-400':'text-rose-700 dark:text-rose-400')}>{correct?'Correct':'Incorrect'}</p>
            <h4 className="font-semibold">{i+1}. {q.question}</h4>
            <p className="text-sm">Your answer: {q.options[answers[q.id]] ?? 'Not answered'}</p>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Correct answer: {q.options[q.correctIndex]}</p>
            <p className="text-sm">{q.explanation}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Source: PDF page {q.page}</p>
          </article>;
        })}
      </div>}
    </section>;
  }
  if (!current) return <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-700">
    <p>This quiz is not available yet.</p><button type="button" onClick={onClose} className="underline mt-3">Back to Training</button>
  </section>;
  return <section className="max-w-4xl mx-auto space-y-4">
    <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3 bg-[#064E3B] dark:bg-[#043427] text-white rounded-xl p-4">
        <div><p className="text-xs font-semibold text-emerald-100 uppercase tracking-wider">Training Quiz</p><h2 className="text-lg font-bold">{title}</h2></div>
        <button type="button" onClick={close} aria-label="Close quiz" className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"><X className="w-5 h-5"/></button>
      </div>
      <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300"><span>Question {position+1} of {total}</span><span>{answered}/{total} answered</span></div>
      <div role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"><div className="h-full bg-[#006B45] dark:bg-emerald-500 transition-all" style={{width: (answered/total*100)+'%'}}/></div>
      <div className="flex flex-wrap gap-2" aria-label="Question navigation">
        {questions.map((q,i)=><button key={q.id} type="button" aria-label={'Question '+(i+1)+(answers[q.id]!==undefined?', answered':', unanswered')} aria-current={i===position?'step':undefined} onClick={()=>{setPosition(i);setConfirmSubmit(false);}} className={'w-9 h-9 rounded-lg text-sm font-semibold border '+(i===position?'ring-2 ring-emerald-500 ':'')+(answers[q.id]!==undefined?'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200':'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900')}>{i+1}</button>)}
      </div>
    </div>
    <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 sm:p-6 space-y-4">
      <fieldset className="space-y-3">
        <legend className="font-bold text-lg leading-relaxed mb-3">{current.question}</legend>
        {current.options.map((option,i)=><label key={i} className={'flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-colors '+(answers[current.id]===i?'border-[#006B45] bg-[#F0FDF4] dark:border-emerald-500 dark:bg-emerald-950/60':'border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-slate-800')}>
          <input type="radio" name={current.id} checked={answers[current.id]===i} onChange={()=>{setAnswers(old=>({...old,[current.id]:i}));setConfirmSubmit(false);}} className="accent-emerald-700 shrink-0"/>
          <span className="font-semibold">{String.fromCharCode(65+i)}.</span><span>{option}</span>
        </label>)}
      </fieldset>
      <div className="flex flex-wrap justify-between gap-2 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
        <button type="button" disabled={position===0} onClick={()=>{setPosition(p=>p-1);setConfirmSubmit(false);}} className="flex items-center gap-1 rounded-lg border border-[#D1FAE5] dark:border-emerald-800/70 bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors font-semibold px-3 py-2 disabled:opacity-40"><ChevronLeft className="w-4 h-4"/>Previous</button>
        {position<total-1?<button type="button" onClick={()=>{setPosition(p=>p+1);setConfirmSubmit(false);}} className="flex items-center gap-1 bg-[#006B45] hover:bg-[#064E3B] transition-colors text-white rounded-lg px-3 py-2">Next<ChevronRight className="w-4 h-4"/></button>:null}
        <button type="button" disabled={answered!==total} onClick={()=>setConfirmSubmit(true)} className="flex items-center gap-2 bg-[#006B45] hover:bg-[#064E3B] transition-colors text-white rounded-lg px-3 py-2 disabled:opacity-40"><ClipboardCheck className="w-4 h-4"/>Submit Quiz</button>
      </div>
      {answered!==total && <p className="text-xs text-slate-500 dark:text-slate-400">Answer all questions before submitting.</p>}
      {confirmSubmit && answered===total && <div role="alert" className="border border-emerald-500 rounded-lg p-3 space-y-2"><p>Submit your answers? You cannot change them after submission.</p><div className="flex gap-2"><button type="button" onClick={()=>{if (answered===total && total>0 && !submitted) {setSubmitted(true);onSubmit({...answers}, questions);}}} className="bg-[#006B45] hover:bg-[#064E3B] transition-colors text-white px-3 py-2 rounded-lg">Confirm submission</button><button type="button" onClick={()=>setConfirmSubmit(false)} className="rounded-lg border border-[#D1FAE5] dark:border-emerald-800/70 bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors font-semibold px-3 py-2">Cancel</button></div></div>}
    </div>
  </section>;
};
