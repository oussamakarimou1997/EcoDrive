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
  const [editing,setEditing] = useState<{id:string;question:string;options:string[];correctIndex:number;explanation:string;page:number}|null>(null);
  const [generating,setGenerating] = useState(false);
  const [notice,setNotice] = useState('');
  const [count,setCount] = useState(10);
  const [refresh,setRefresh] = useState(0);
  const [selected,setSelected] = useState<string[]>([]);
  const [batches,setBatches] = useState(1);
  const stop = React.useRef(false);
  const visible = open && auth.isAuthorized;
  useEffect(()=>{
    setRows([]);setEditing(null);setSelected([]);
    if (!visible) return;
    const token = auth.getValidToken();
    if (!token) return;
    const controller = new AbortController();
    setBusy(true);
    fetch('/api/admin/training/questions?module='+moduleId+'&status='+status,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal})
      .then(async r=>{if(!r.ok) throw new Error('Unable to load questions ('+r.status+').');return r.json();})
      .then(data=>{if(!controller.signal.aborted)setRows(data.questions);})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[visible,moduleId,status,refresh,auth.getValidToken]);
  const generate = () => {
    if (busy || generating) return;
    auth.requireAdminAuthorization('Generate training questions',token=>{
      setGenerating(true);setError('');setNotice('');stop.current=false;
      void (async()=>{
        let saved=0, duplicates=0, invalid=0, completed=0, failed=0;
        const failures:string[]=[];
        try {
          for(let i=0;i<batches && !stop.current;i++){
            let success=false;
            let reason='No new questions';
            for(let attempt=1;attempt<=3 && !stop.current;attempt++){
              setNotice('Batch '+(i+1)+'/'+batches+' · attempt '+attempt+'/3 · saved '+saved+' drafts');
              try{
                const currentToken=auth.getValidToken();
                if(!currentToken)throw new Error('Admin session expired');
                const r=await fetch('/api/admin/training/generate',{method:'POST',headers:{Authorization:'Bearer '+currentToken,'Content-Type':'application/json'},body:JSON.stringify({moduleId,count})});
                const data=await r.json().catch(()=>({}));
                if(!r.ok){
                  reason=(typeof data.error==='string'?data.error:'Request failed')+' (HTTP '+r.status+')';
                  if(r.status!==429 && r.status<500){stop.current=true;break;}
                }else{
                  if(![data.inserted,data.duplicates,data.invalid].every(n=>Number.isInteger(n)&&n>=0))throw new Error('Unexpected generation response');
                  saved+=data.inserted;duplicates+=data.duplicates;invalid+=data.invalid;
                  if(data.inserted>0){success=true;completed++;break;}
                  reason='No new drafts (duplicates '+data.duplicates+', invalid '+data.invalid+')';
                }
              }catch(e){reason=e instanceof Error?e.message:'Request failed';if(reason==='Admin session expired'){stop.current=true;break;}}
              if(attempt<3 && !stop.current)await new Promise(resolve=>setTimeout(resolve,attempt*3000));
            }
            if(!success){failed++;failures.push('Batch '+(i+1)+': '+reason);if(failed>=2)break;}
          }
        }finally{
          setNotice('Generation ended: '+completed+'/'+batches+' successful batches; '+failed+' failed; saved '+saved+' drafts; '+duplicates+' duplicates; '+invalid+' invalid.'+(stop.current?' Stopped.':''));
          if(failures.length)setError(failures.join(' | '));
          setGenerating(false);setStatus('draft');setRefresh(v=>v+1);
        }
      })();
    });
  };
  const approveSelected = () => {
    if(busy || generating || editing || !selected.length || status!=='draft')return;
    if(!window.confirm('Approve '+selected.length+' selected questions? Confirm you reviewed their answers and source pages.'))return;
    auth.requireAdminAuthorization('Approve selected training questions',token=>{
      setBusy(true);setError('');setNotice('');
      void (async()=>{
        let approved=0;
        try{
          for(const id of selected){
            const r=await fetch('/api/admin/training/questions',{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id,status:'approved',expectedStatus:'draft'})});
            if(!r.ok)throw new Error('Approval stopped ('+r.status+').');
            approved++;
          }
        }catch(e){setError(e instanceof Error?e.message:'Approval failed');}
        finally{setNotice('Approved '+approved+' of '+selected.length+' selected questions.');setBusy(false);setRefresh(v=>v+1);}
      })();
    });
  };
  const save = () => {
    if (!editing || busy) return;
    const {id,...draft} = editing;
    auth.requireAdminAuthorization('Edit training question',token=>{
      setBusy(true);setError('');
      fetch('/api/admin/training/questions',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id,draft})})
        .then(async r=>{if(!r.ok){const data=await r.json().catch(()=>({}));throw new Error(data.error || 'Save failed');}setEditing(null);setRefresh(v=>v+1);})
        .catch(e=>setError(e.message)).finally(()=>setBusy(false));
    });
  };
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
    <div className="flex justify-between items-center gap-2"><h3 className="font-semibold">Training Question Management</h3><button type="button" className="border rounded-lg px-3 py-2 text-sm" disabled={generating} onClick={()=>visible?setOpen(false):auth.requireAdminAuthorization('Manage training questions',()=>setOpen(true))}>{visible?'Close':'Manage Questions'}</button></div>
    {visible && <>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Module" disabled={busy || generating} value={moduleId} onChange={e=>{setError('');setNotice('');setModuleId(Number(e.target.value));}} className="border rounded-lg p-2 bg-white dark:bg-slate-900">{[1,2,3,4,5].map(n=><option key={n} value={n}>Module {n}</option>)}</select>
        <select aria-label="Question status" disabled={busy || generating} value={status} onChange={e=>{setError('');setNotice('');setStatus(e.target.value as Status);}} className="border rounded-lg p-2 bg-white dark:bg-slate-900">{['draft','approved','rejected','archived'].map(s=><option key={s} value={s}>{s}</option>)}</select>
        <button type="button" disabled={busy || generating} onClick={()=>setRefresh(v=>v+1)} className="border rounded-lg px-3">Refresh</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm">Batch size <select disabled={busy || generating} value={count} onChange={e=>setCount(Number(e.target.value))} className="border rounded p-2 bg-white dark:bg-slate-900">{[5,10].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
        <button type="button" disabled={busy || generating} onClick={generate} className="rounded-lg bg-[#064E3B] text-white px-3 py-2 disabled:opacity-50">{generating?'Generating...':'Generate New Questions'}</button>
        <label className="text-sm">Batches <select disabled={busy || generating} value={batches} onChange={e=>setBatches(Number(e.target.value))} className="border rounded p-2 bg-white dark:bg-slate-900">{[1,2,3,5,9,10].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
        {generating && <button type="button" onClick={()=>{stop.current=true;}} className="border rounded px-3 py-2">Stop after current batch</button>}
      </div>
      {notice && <p role="status" className="text-sm">{notice}</p>}
      {error && <p role="alert" className="text-rose-600">{error}</p>}
      {busy?<p>Loading...</p>:!rows.length?<p>No questions in this category.</p>:<p>{rows.length} questions</p>}
      {status==='draft' && rows.length>0 && <div className="flex flex-wrap gap-2 items-center"><button type="button" disabled={busy || generating || !!editing} onClick={()=>setSelected(rows.map(q=>q.id))} className="border rounded px-3 py-2">Select all drafts</button><button type="button" disabled={busy || generating} onClick={()=>setSelected([])} className="border rounded px-3 py-2">Clear selection</button><button type="button" disabled={busy || generating || !!editing || !selected.length} onClick={approveSelected} className="bg-[#064E3B] text-white rounded px-3 py-2 disabled:opacity-50">Approve selected ({selected.length})</button></div>}
      {rows.map(q=><article key={q.id} className="border rounded-lg p-3 space-y-2">
        {q.status==='draft' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={busy || generating || !!editing} checked={selected.includes(q.id)} onChange={e=>setSelected(v=>e.target.checked?[...v,q.id]:v.filter(id=>id!==q.id))}/> Select for approval</label>}
        <h4 className="font-semibold">{q.question}</h4>
        {[q.option_a,q.option_b,q.option_c,q.option_d].map((o,i)=><p key={i} className={i===q.correct_index?'text-emerald-700 dark:text-emerald-400 font-semibold':'text-sm'}>{String.fromCharCode(65+i)}. {o}{i===q.correct_index?' (Correct)':''}</p>)}
        <p className="text-sm">{q.explanation}</p><p className="text-xs">PDF page {q.source_page} · Revision {q.source_revision}</p>
        <a className="underline text-sm" target="_blank" rel="noopener noreferrer" href={'/api/training/pdf/'+moduleId+'#page='+q.source_page}>Check source PDF</a>
        {q.status==='draft' && <button type="button" disabled={busy || generating} className="border rounded-lg px-3 py-2 text-sm" onClick={()=>setEditing({id:q.id,question:q.question,options:[q.option_a,q.option_b,q.option_c,q.option_d],correctIndex:q.correct_index,explanation:q.explanation,page:q.source_page})}>Edit</button>}
        {editing?.id===q.id && <div className="space-y-2 border rounded-lg p-3">
          <label className="block text-sm">Question<textarea disabled={busy || generating} className="block w-full border rounded p-2 bg-transparent" value={editing.question} onChange={e=>setEditing({...editing,question:e.target.value})}/></label>
          {editing.options.map((o,i)=><label key={i} className="block text-sm">Option {String.fromCharCode(65+i)}<input disabled={busy || generating} className="block w-full border rounded p-2 bg-transparent" value={o} onChange={e=>setEditing({...editing,options:editing.options.map((v,j)=>j===i?e.target.value:v)})}/></label>)}
          <label className="block text-sm">Correct answer<select disabled={busy || generating} className="block border rounded p-2 bg-white dark:bg-slate-900" value={editing.correctIndex} onChange={e=>setEditing({...editing,correctIndex:Number(e.target.value)})}>{[0,1,2,3].map(i=><option key={i} value={i}>{String.fromCharCode(65+i)}</option>)}</select></label>
          <label className="block text-sm">Explanation<textarea disabled={busy || generating} className="block w-full border rounded p-2 bg-transparent" value={editing.explanation} onChange={e=>setEditing({...editing,explanation:e.target.value})}/></label>
          <label className="block text-sm">PDF page<input disabled={busy || generating} type="number" min={1} max={[15,11,9,21,3][moduleId-1]} className="block border rounded p-2 bg-transparent" value={editing.page} onChange={e=>setEditing({...editing,page:Number(e.target.value)})}/></label>
          <div className="flex gap-2"><button type="button" disabled={busy || generating} onClick={save} className="bg-[#064E3B] text-white rounded px-3 py-2">Save Draft</button><button type="button" disabled={busy || generating} onClick={()=>setEditing(null)} className="border rounded px-3 py-2">Cancel</button></div>
        </div>}
        <div className="flex gap-2">{(q.status==='draft'?['approved','rejected']:q.status==='approved'?['archived']:[]).map(s=><button key={s} type="button" disabled={busy || generating || editing?.id===q.id} onClick={()=>review(q,s as Status)} className="border rounded-lg px-3 py-2 text-sm">{s==='approved'?'Approve':s==='rejected'?'Reject':'Archive'}</button>)}</div>
      </article>)}
    </>}
  </section>;
};
