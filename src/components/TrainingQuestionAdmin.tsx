import React, {useState, useEffect} from 'react';
import {useAdminAuth} from '../context/AdminAuthContext';
type Status = 'draft'|'approved'|'rejected'|'archived';
interface Row {id:string; question:string; option_a:string; option_b:string; option_c:string; option_d:string; correct_index:number; explanation:string; source_page:number; source_revision:string; status:Status}
export const TrainingQuestionAdmin: React.FC = () => {
  const auth = useAdminAuth();
  const [open,setOpen] = useState(false);
  const [moduleId,setModuleId] = useState(1);
  const [status,setStatus] = useState<Status>('draft');
  const [rows,setRows] = useState<Row[]>([]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [refresh,setRefresh] = useState(0);
  const visible = open && auth.isAuthorized;
  useEffect(()=>{
    setRows([]);
    if (!visible) return;
    const token = auth.getValidToken();
    if (!token) return;
    const controller = new AbortController();
    setBusy(true);setError('');
    fetch('/api/admin/training/questions?module='+moduleId+'&status='+status,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal})
      .then(async r=>{if(!r.ok) throw new Error('Unable to load questions ('+r.status+').');return r.json();})
      .then(data=>{if(!controller.signal.aborted)setRows(data.questions);})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[visible,moduleId,status,refresh,auth.getValidToken]);
  const review = (row:Row,next:Status) => {
    if (!window.confirm('Confirm '+next+' status for this question?')) return;
    auth.requireAdminAuthorization('Review training question',token=>{
      setBusy(true);setError('');
      fetch('/api/admin/training/questions',{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id:row.id,status:next,expectedStatus:row.status})})
        .then(r=>{if(!r.ok)throw new Error('Review failed ('+r.status+').');setRefresh(v=>v+1);})
        .catch(e=>setError(e.message)).finally(()=>setBusy(false));
    });
  };
  return <section className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
    <div className="flex justify-between items-center gap-2"><h3 className="font-semibold">Training Question Management</h3><button type="button" className="border rounded-lg px-3 py-2 text-sm" onClick={()=>visible?setOpen(false):auth.requireAdminAuthorization('Manage training questions',()=>setOpen(true))}>{visible?'Close':'Manage Questions'}</button></div>
    {visible && <>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Module" disabled={busy} value={moduleId} onChange={e=>setModuleId(Number(e.target.value))} className="border rounded-lg p-2 bg-white dark:bg-slate-900">{[1,2,3,4,5].map(n=><option key={n} value={n}>Module {n}</option>)}</select>
        <select aria-label="Question status" disabled={busy} value={status} onChange={e=>setStatus(e.target.value as Status)} className="border rounded-lg p-2 bg-white dark:bg-slate-900">{['draft','approved','rejected','archived'].map(s=><option key={s} value={s}>{s}</option>)}</select>
        <button type="button" disabled={busy} onClick={()=>setRefresh(v=>v+1)} className="border rounded-lg px-3">Refresh</button>
      </div>
      {error && <p role="alert" className="text-rose-600">{error}</p>}
      {busy?<p>Loading...</p>:!rows.length?<p>No questions in this category.</p>:<p>{rows.length} questions</p>}
      {rows.map(q=><article key={q.id} className="border rounded-lg p-3 space-y-2">
        <h4 className="font-semibold">{q.question}</h4>
        {[q.option_a,q.option_b,q.option_c,q.option_d].map((o,i)=><p key={i} className={i===q.correct_index?'text-emerald-700 dark:text-emerald-400 font-semibold':'text-sm'}>{String.fromCharCode(65+i)}. {o}{i===q.correct_index?' (Correct)':''}</p>)}
        <p className="text-sm">{q.explanation}</p><p className="text-xs">PDF page {q.source_page} · Revision {q.source_revision}</p>
        <a className="underline text-sm" target="_blank" rel="noopener noreferrer" href={'/api/training/pdf/'+moduleId+'#page='+q.source_page}>Check source PDF</a>
        <div className="flex gap-2">{(q.status==='draft'?['approved','rejected']:q.status==='approved'?['archived']:[]).map(s=><button key={s} type="button" disabled={busy} onClick={()=>review(q,s as Status)} className="border rounded-lg px-3 py-2 text-sm">{s==='approved'?'Approve':s==='rejected'?'Reject':'Archive'}</button>)}</div>
      </article>)}
    </>}
  </section>;
};
