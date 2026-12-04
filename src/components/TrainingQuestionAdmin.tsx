import React, {useState, useEffect} from 'react';
import {useAdminAuth} from '../context/AdminAuthContext';
type Status = 'draft'|'approved'|'rejected'|'archived';
interface Row {source_evidence?:string|null; id:string; question:string; option_a:string; option_b:string; option_c:string; option_d:string; correct_index:number; explanation:string; source_page:number; source_revision:string; status:Status; ai_verdict?:'supported'|'needs_review'|null; ai_reason?:string|null; ai_duplicate_ids?:string|null; ai_reviewed_at?:string|null}
export const TrainingQuestionAdmin: React.FC = () => {
  const auth = useAdminAuth();
  const [open,setOpen] = useState(false);
  const [moduleId,setModuleId] = useState(1);
  const [status,setStatus] = useState<Status>('draft');
  const [rows,setRows] = useState<Row[]>([]);
  const [busy,setBusy] = useState(false);
  const [aiReviews,setAiReviews] = useState<Record<string,{verdict:'supported'|'needs_review';reason:string;duplicateIds:string[]}>>({});
  const [bulkReviewing,setBulkReviewing] = useState(false);
  const stopReview = React.useRef(false);
  const [reviewingId,setReviewingId] = useState<string|null>(null);
  const [error,setError] = useState('');
  const [editing,setEditing] = useState<{id:string;question:string;options:string[];correctIndex:number;explanation:string;page:number}|null>(null);
  const [generating,setGenerating] = useState(false);
  const [notice,setNotice] = useState('');
  const [count,setCount] = useState(10);
  const [refresh,setRefresh] = useState(0);
  const [reviewFilter,setReviewFilter]=useState<'all'|'supported'|'needs_review'|'pending'|'duplicates'|'content_review'>('all');
  const isDuplicate=(id:string)=>aiReviews[id]?.verdict==='needs_review' && aiReviews[id].duplicateIds.length>0;
  const isContentReview=(id:string)=>aiReviews[id]?.verdict==='needs_review' && !aiReviews[id].duplicateIds.length;
  const visibleRows=rows.filter(q=>status!=='draft' || reviewFilter==='all' || (reviewFilter==='duplicates'?isDuplicate(q.id):reviewFilter==='content_review'?isContentReview(q.id):(aiReviews[q.id]?.verdict || 'pending')===reviewFilter));
  const [groupFocus,setGroupFocus]=useState<string|null>(null);
  const [groupKeeper,setGroupKeeper]=useState('');
  const [groupReject,setGroupReject]=useState<string[]>([]);
  const duplicateGroups=React.useMemo(()=>{
    const byId=new Map(rows.map(q=>[q.id,q]));
    const edges=new Map<string,Set<string>>();
    for(const q of rows){
      for(const peer of aiReviews[q.id]?.duplicateIds || []){
        if(peer===q.id || !byId.has(peer))continue;
        if(!edges.has(q.id))edges.set(q.id,new Set());
        if(!edges.has(peer))edges.set(peer,new Set());
        edges.get(q.id)!.add(peer);edges.get(peer)!.add(q.id);
      }
    }
    const seen=new Set<string>();const groups:Row[][]=[];
    for(const id of edges.keys()){
      if(seen.has(id))continue;
      const stack=[id];const group:Row[]=[];seen.add(id);
      while(stack.length){const next=stack.pop()!;group.push(byId.get(next)!);for(const peer of edges.get(next)||[]){if(!seen.has(peer)){seen.add(peer);stack.push(peer);}}}
      group.sort((a,b)=>Number(aiReviews[b.id]?.verdict==='supported')-Number(aiReviews[a.id]?.verdict==='supported') || a.question.length-b.question.length || a.id.localeCompare(b.id));
      groups.push(group);
    }
    return groups.sort((a,b)=>b.length-a.length || a[0].id.localeCompare(b[0].id));
  },[rows,aiReviews]);
  const focusedGroup=duplicateGroups.find(g=>g[0].id===groupFocus);
  const displayedRows=focusedGroup && status==='draft'?focusedGroup:visibleRows;
  const [selected,setSelected] = useState<string[]>([]);
  const [batches,setBatches] = useState(1);
  const stop = React.useRef(false);
  const visible = open && auth.isAuthorized;
  useEffect(()=>{
    setRows([]);setEditing(null);setSelected([]);setAiReviews({});setReviewFilter('all');setGroupFocus(null);
    if (!visible) return;
    const token = auth.getValidToken();
    if (!token) return;
    const controller = new AbortController();
    setBusy(true);
    fetch('/api/admin/training/questions?module='+moduleId+'&status='+status,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal})
      .then(async r=>{if(!r.ok) throw new Error('Unable to load questions ('+r.status+').');return r.json();})
      .then(data=>{
        if(controller.signal.aborted)return;
        const loaded:Row[]=data.questions;
        const restored:Record<string,{verdict:'supported'|'needs_review';reason:string;duplicateIds:string[]}>={};
        for(const q of loaded){
          if((q.ai_verdict!=='supported' && q.ai_verdict!=='needs_review') || typeof q.ai_reason!=='string')continue;
          try{
            const ids:unknown=JSON.parse(q.ai_duplicate_ids || '[]');
            if(!Array.isArray(ids) || !ids.every(id=>typeof id==='string'))continue;
            restored[q.id]={verdict:q.ai_verdict,reason:q.ai_reason,duplicateIds:ids};
          }catch{ /* Invalid saved review: leave pending. */ }
        }
        setRows(loaded);setAiReviews(restored);
      })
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
  const runAiReview = (row:Row) => {
    if(bulkReviewing || busy || generating || reviewingId || editing || row.status!=='draft')return;
    auth.requireAdminAuthorization('AI review training question',token=>{
      setReviewingId(row.id);setError('');
      setAiReviews(prev=>{const next={...prev};delete next[row.id];return next;});
      fetch('/api/admin/training/review',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id:row.id})})
        .then(async r=>{
          const data=await r.json().catch(()=>({}));
          if(!r.ok)throw new Error(data.error || 'AI review failed ('+r.status+').');
          if(!['supported','needs_review'].includes(data.verdict) || typeof data.reason!=='string' || !Array.isArray(data.duplicateIds))throw new Error('Invalid AI review response');
          setAiReviews(prev=>({...prev,[row.id]:data}));
        })
        .catch(e=>setError(e instanceof Error?e.message:'AI review failed'))
        .finally(()=>setReviewingId(null));
    });
  };
  const reviewSelected = () => {
    if(bulkReviewing || reviewingId || busy || generating || editing || status!=='draft' || !selected.length)return;
    const ids=rows.filter(q=>q.status==='draft' && selected.includes(q.id) && !aiReviews[q.id]).map(q=>q.id);
    if(!ids.length){setNotice('All selected drafts already have AI review results. Use individual AI Review to recheck.');return;}
    if(!window.confirm('Run advisory AI review for '+ids.length+' drafts? This does not approve any questions.'))return;
    auth.requireAdminAuthorization('AI review selected training questions',()=>{
      setBulkReviewing(true);stopReview.current=false;setError('');setNotice('');
      void (async()=>{
        let supported=0, flagged=0, failed=0, attempted=0;
        const failures:string[]=[];
        try{
          for(const id of ids){
            if(stopReview.current)break;
            const token=auth.getValidToken();
            if(!token){failures.push('Admin session expired.');break;}
            setReviewingId(id);
            setNotice('AI review '+(attempted+1)+'/'+ids.length+' · '+supported+' supported · '+flagged+' needs review · '+failed+' failed');
            setAiReviews(prev=>{const next={...prev};delete next[id];return next;});
            let lastError='Review failed';
            let completed=false;
            for(let attempt=1;attempt<=4 && !stopReview.current;attempt++){
              const currentToken=auth.getValidToken();
              if(!currentToken){lastError='Admin session expired.';break;}
              const controller=new AbortController();
              const timeout=setTimeout(()=>controller.abort(),65000);
              let retryable=true;
              try{
                const r=await fetch('/api/admin/training/review',{method:'POST',headers:{Authorization:'Bearer '+currentToken,'Content-Type':'application/json'},body:JSON.stringify({id}),signal:controller.signal});
                const data=await r.json().catch(()=>({}));
                if(!r.ok){retryable=r.status===429 || r.status>=500;throw new Error((data.error || 'Review failed')+' (HTTP '+r.status+')');}
                if(!['supported','needs_review'].includes(data.verdict) || typeof data.reason!=='string' || !Array.isArray(data.duplicateIds))throw new Error('Invalid AI review response');
                setAiReviews(prev=>({...prev,[id]:data}));
                if(data.verdict==='supported')supported++;else flagged++;
                completed=true;break;
              }catch(e){lastError=e instanceof Error?e.message:'Review failed';}
              finally{clearTimeout(timeout);}
              if(!retryable || stopReview.current || attempt===4)break;
              const delay=[10,30,60][attempt-1];
              for(let remaining=delay;remaining>0 && !stopReview.current;remaining--){
                setNotice('AI review '+(attempted+1)+'/'+ids.length+' · temporary failure · retry in '+remaining+'s (attempt '+(attempt+1)+'/4)');
                await new Promise(resolve=>setTimeout(resolve,1000));
              }
              if(stopReview.current)break;
            }
            if(!completed && stopReview.current)break;
            if(!completed){failed++;failures.push('Question '+(attempted+1)+': '+lastError);}
            attempted++;
            if(failed>=3)break;
            if(!stopReview.current && attempted<ids.length)await new Promise(resolve=>setTimeout(resolve,1000));
          }
        }finally{
          setReviewingId(null);setBulkReviewing(false);
          setNotice('AI review ended: '+attempted+'/'+ids.length+' attempted; '+supported+' supported; '+flagged+' needs review; '+failed+' failed; '+(ids.length-attempted)+' not attempted. No questions approved.');
          if(failures.length)setError(failures.join(' | '));
        }
      })();
    });
  };
  const resolveGroup = () => {
    if(!focusedGroup || status!=='draft' || busy || generating || bulkReviewing || reviewingId || editing)return;
    const keeper=focusedGroup.find(q=>q.id===groupKeeper);
    const rejected=focusedGroup.filter(q=>q.id!==groupKeeper && groupReject.includes(q.id));
    if(!keeper || !rejected.length)return;
    if(!window.confirm('Approve the chosen keeper and reject '+rejected.length+' selected repetitions? Confirm you checked the source PDF and each selected question tests the same fact. Unselected drafts remain unchanged.'))return;
    auth.requireAdminAuthorization('Resolve duplicate group',token=>{
      setBusy(true);setError('');setNotice('');
      void (async()=>{
        let approved=false,removed=0;
        const patch=async(id:string,next:Status)=>{
          const r=await fetch('/api/admin/training/questions',{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id,status:next,expectedStatus:'draft'})});
          if(!r.ok)throw new Error('Group resolution stopped ('+r.status+'). Refresh and check remaining drafts.');
        };
        try{
          await patch(keeper.id,'approved');approved=true;
          for(const q of rejected){await patch(q.id,'rejected');removed++;}
        }catch(e){setError(e instanceof Error?e.message:'Group resolution failed');}
        finally{setNotice('Group resolution: '+(approved?'keeper approved':'keeper not confirmed')+'; '+removed+'/'+rejected.length+' repetitions rejected.');setBusy(false);setRefresh(v=>v+1);}
      })();
    });
  };
  const approveSelected = () => {
    if(bulkReviewing || reviewingId || busy || generating || editing || !selected.length || status!=='draft')return;
    if(selected.some(id=>aiReviews[id]?.verdict!=='supported')){setError('Bulk approval requires Supported reviews. Review flagged or pending questions individually.');return;}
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
  return <section className="bg-white dark:bg-[#0F172A] rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-4 sm:p-5 space-y-4 text-[#0F172A] dark:text-slate-100">
    <div className="flex justify-between items-center gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-4"><h3 className="text-base font-bold tracking-tight">Training Question Management</h3><button type="button" className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2" disabled={bulkReviewing || !!reviewingId || generating} onClick={()=>visible?setOpen(false):auth.requireAdminAuthorization('Manage training questions',()=>setOpen(true))}>{visible?'Close':'Manage Questions'}</button></div>
    {visible && <>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Module" disabled={bulkReviewing || !!reviewingId || busy || generating} value={moduleId} onChange={e=>{setError('');setNotice('');setModuleId(Number(e.target.value));}} className="border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm">{[1,2,3,4,5].map(n=><option key={n} value={n}>Module {n}</option>)}</select>
        <select aria-label="Question status" disabled={bulkReviewing || !!reviewingId || busy || generating} value={status} onChange={e=>{setError('');setNotice('');setStatus(e.target.value as Status);}} className="border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm">{['draft','approved','rejected','archived'].map(s=><option key={s} value={s}>{s}</option>)}</select>
        <button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating} onClick={()=>setRefresh(v=>v+1)} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Refresh</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm">Batch size <select disabled={bulkReviewing || !!reviewingId || busy || generating} value={count} onChange={e=>setCount(Number(e.target.value))} className="border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm">{[5,10].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
        <button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating} onClick={generate} className="rounded-lg bg-[#006B45] hover:bg-[#064E3B] text-white font-semibold text-sm transition-colors px-3 py-2 disabled:opacity-50">{generating?'Generating...':'Generate New Questions'}</button>
        <label className="text-sm">Batches <select disabled={bulkReviewing || !!reviewingId || busy || generating} value={batches} onChange={e=>setBatches(Number(e.target.value))} className="border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm">{[1,2,3,5,9,10].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
        {generating && <button type="button" onClick={()=>{stop.current=true;}} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Stop after current batch</button>}
      </div>
      {notice && <p role="status" className="text-sm rounded-lg border border-[#D1FAE5] dark:border-emerald-800/70 bg-[#F0FDF4] dark:bg-emerald-950/40 p-3 text-[#064E3B] dark:text-emerald-200">{notice}</p>}
      {error && <p role="alert" className="text-rose-600">{error}</p>}
      {busy?<p>Loading...</p>:!rows.length?<p>No questions in this category.</p>:<p>{rows.length} questions</p>}
      {status==='draft' && rows.length>0 && <div className="flex flex-wrap gap-2 items-center"><button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating || !!editing} onClick={()=>setSelected(displayedRows.map(q=>q.id))} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Select all {reviewFilter==='all' && !focusedGroup?'drafts':'visible'}</button><button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating || !!editing} onClick={()=>setSelected(displayedRows.filter(q=>aiReviews[q.id]?.verdict==='supported').map(q=>q.id))} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Select Supported</button><button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating} onClick={()=>setSelected([])} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Clear selection</button><button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating || !!editing || !selected.length || selected.some(id=>aiReviews[id]?.verdict!=='supported')} onClick={approveSelected} className="bg-[#006B45] hover:bg-[#064E3B] text-white font-semibold text-sm transition-colors rounded px-3 py-2 disabled:opacity-50">Approve selected ({selected.length})</button><button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating || !!editing || !selected.length} onClick={reviewSelected} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2 disabled:opacity-50">AI Review pending ({selected.filter(id=>!aiReviews[id]).length})</button>{bulkReviewing && <button type="button" onClick={()=>{stopReview.current=true;}} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Stop after current review</button>}</div>}
      {status==='draft' && rows.length>0 && <div className="flex flex-wrap gap-3 text-sm border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 p-3" role="status">
        <span className="text-emerald-700 dark:text-emerald-400">Supported: {rows.filter(q=>aiReviews[q.id]?.verdict==='supported').length}</span>
        <span className="text-amber-700 dark:text-amber-400">Needs Review: {rows.filter(q=>aiReviews[q.id]?.verdict==='needs_review').length}</span>
        <span>Pending: {rows.filter(q=>!aiReviews[q.id]).length}</span>
        <span>Possible Duplicates: {rows.filter(q=>isDuplicate(q.id)).length}</span>
        <span>Other Review Issues: {rows.filter(q=>isContentReview(q.id)).length}</span>
        <span className="opacity-70">Saved reviews restored automatically.</span>
      </div>}
      {status==='draft' && rows.length>0 && <label className="flex flex-wrap items-center gap-2 text-sm">AI Review Filter
        <select value={reviewFilter} disabled={bulkReviewing || !!reviewingId || busy || generating || !!editing} onChange={e=>{setReviewFilter(e.target.value as typeof reviewFilter);setGroupFocus(null);setSelected([]);}} className="border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm">
          <option value="all">All</option><option value="supported">Supported</option><option value="needs_review">Needs Review</option><option value="pending">Pending</option><option value="duplicates">Possible Duplicates</option><option value="content_review">Other Review Issues</option>
        </select><span>{displayedRows.length} shown · Bulk approval requires Supported reviews.</span>
      </label>}
      {status==='draft' && duplicateGroups.length>0 && <details open={groupFocus!==null} className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 p-3 space-y-3">
        <summary className="cursor-pointer font-semibold">Smart Duplicate Groups · {duplicateGroups.length} groups · {duplicateGroups.reduce((n,g)=>n+g.length,0)} linked drafts</summary>
        <p className="text-xs">Suggestions only. Indirect links may connect different facts. Suggested keeper prefers Supported, then shorter wording; verify all answers and PDF pages. Links to questions outside the current draft list are not grouped.</p>
        <div className="flex flex-wrap gap-2">
          {duplicateGroups.map((g,i)=><button key={g[0].id} type="button" disabled={busy || generating || bulkReviewing || !!reviewingId || !!editing} onClick={()=>{setGroupFocus(g[0].id);setGroupKeeper(g[0].id);setGroupReject([]);setSelected([]);}} className={'border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2 '+(groupFocus===g[0].id?'border-emerald-500 font-semibold':'')}>Group {i+1} ({g.length})</button>)}
          {groupFocus!==null && <button type="button" disabled={busy || generating || bulkReviewing || !!reviewingId || !!editing} onClick={()=>{setGroupFocus(null);setSelected([]);}} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Exit group</button>}
        </div>
        {focusedGroup && <div className="space-y-2">
          <p className="text-sm">Suggested keeper: {focusedGroup[0].question} · Compare all {focusedGroup.length} questions below before deciding.</p>
          <label className="block text-sm">Choose keeper<select className="block w-full border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm" disabled={busy || generating || bulkReviewing || !!reviewingId || !!editing} value={groupKeeper} onChange={e=>{setGroupKeeper(e.target.value);setGroupReject([]);}}>{focusedGroup.map(q=><option key={q.id} value={q.id}>{q.question}</option>)}</select></label>
          <p className="text-xs">Select only confirmed repetitions below. Nothing is rejected automatically.</p>
          {focusedGroup.filter(q=>q.id!==groupKeeper).map(q=><label key={q.id} className="flex gap-2 items-start text-sm"><input type="checkbox" disabled={busy || generating || bulkReviewing || !!reviewingId || !!editing} checked={groupReject.includes(q.id)} onChange={e=>setGroupReject(v=>e.target.checked?[...v,q.id]:v.filter(id=>id!==q.id))}/>{q.question}</label>)}
          <button type="button" disabled={busy || generating || bulkReviewing || !!reviewingId || !!editing || !groupReject.length || !focusedGroup.some(q=>q.id===groupKeeper)} onClick={resolveGroup} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2 disabled:opacity-50">Approve keeper &amp; reject selected ({groupReject.length})</button>
        </div>}
      </details>}
      {displayedRows.map(q=><article key={q.id} className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 p-4 sm:p-5 space-y-3">
        {q.status==='draft' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={bulkReviewing || !!reviewingId || busy || generating || !!editing} checked={selected.includes(q.id)} onChange={e=>setSelected(v=>e.target.checked?[...v,q.id]:v.filter(id=>id!==q.id))}/> Select for review or approval</label>}
        {focusedGroup && <p className="text-xs font-semibold">{q.id===focusedGroup[0].id?'Suggested keeper — verify source':'Possible repetition — compare before rejecting'}</p>}
        <h4 className="font-bold text-base leading-relaxed">{q.question}</h4>
        {[q.option_a,q.option_b,q.option_c,q.option_d].map((o,i)=><p key={i} className={i===q.correct_index?'text-emerald-700 dark:text-emerald-400 font-semibold':'text-sm'}>{String.fromCharCode(65+i)}. {o}{i===q.correct_index?' (Correct)':''}</p>)}
        <p className="text-sm">{q.explanation}</p><p className="text-xs text-[#64748B] dark:text-slate-400">PDF page {q.source_page} · Revision {q.source_revision}</p>
        <details className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-[#0F172A] p-3">
          <summary className="cursor-pointer font-semibold text-sm">Source Evidence · PDF page {q.source_page}</summary>
          {q.source_evidence ? <><p className="text-xs mt-2 opacity-80">Reviewed educational text for this page, not necessarily a verbatim PDF transcription. Compare the correct answer above with this material.</p><p className="text-sm whitespace-pre-wrap mt-2">{q.source_evidence}</p></> : <p className="text-sm mt-2">Matching reviewed source text unavailable. Open the original PDF to verify.</p>}
        </details>
        <a className="inline-flex mr-2 mb-2 text-xs font-semibold text-[#006B45] dark:text-emerald-400 hover:underline" target="_blank" rel="noopener noreferrer" href={'/api/training/pdf/'+moduleId+'#page='+q.source_page}>Check source PDF</a>
        {q.status==='draft' && <button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2" onClick={()=>setEditing({id:q.id,question:q.question,options:[q.option_a,q.option_b,q.option_c,q.option_d],correctIndex:q.correct_index,explanation:q.explanation,page:q.source_page})}>Edit</button>}
        {q.status==='draft' && <button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating || !!editing} onClick={()=>runAiReview(q)} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2 disabled:opacity-50">{reviewingId===q.id?'Reviewing...':'AI Review'}</button>}
        {aiReviews[q.id] && <div role="status" className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-[#0F172A] p-3 space-y-1">
          <p className={aiReviews[q.id].verdict==='supported'?'font-semibold text-emerald-700 dark:text-emerald-400':'font-semibold text-amber-700 dark:text-amber-400'}>{aiReviews[q.id].verdict==='supported'?'AI: Supported':'AI: Needs Review'}</p>
          <p className="text-sm">{aiReviews[q.id].reason}</p>
          {aiReviews[q.id].duplicateIds.length>0 && <div className="text-sm"><p>Possible similar questions (compare before rejecting; both may cover distinct details):</p><ul className="list-disc pl-5">{aiReviews[q.id].duplicateIds.map(id=><li key={id}>{(()=>{const peer=rows.find(r=>r.id===id);return peer?<div className="space-y-1"><p>{peer.question}</p><p className="text-xs">Correct answer: {[peer.option_a,peer.option_b,peer.option_c,peer.option_d][peer.correct_index]} · PDF page {peer.source_page} · AI: {aiReviews[id]?.verdict || 'pending'}</p></div>:'Question ID: '+id+' (may be in another status)';})()}</li>)}</ul></div>}
          <p className="text-xs opacity-80">Saved in database. Advisory only; check the source PDF before approval. Editing a question invalidates its review.</p>
        </div>}
        {editing?.id===q.id && <div className="space-y-2 border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 p-3">
          <label className="block text-sm">Question<textarea disabled={bulkReviewing || !!reviewingId || busy || generating} className="block w-full border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm" value={editing.question} onChange={e=>setEditing({...editing,question:e.target.value})}/></label>
          {editing.options.map((o,i)=><label key={i} className="block text-sm">Option {String.fromCharCode(65+i)}<input disabled={bulkReviewing || !!reviewingId || busy || generating} className="block w-full border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm" value={o} onChange={e=>setEditing({...editing,options:editing.options.map((v,j)=>j===i?e.target.value:v)})}/></label>)}
          <label className="block text-sm">Correct answer<select disabled={bulkReviewing || !!reviewingId || busy || generating} className="block border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm" value={editing.correctIndex} onChange={e=>setEditing({...editing,correctIndex:Number(e.target.value)})}>{[0,1,2,3].map(i=><option key={i} value={i}>{String.fromCharCode(65+i)}</option>)}</select></label>
          <label className="block text-sm">Explanation<textarea disabled={bulkReviewing || !!reviewingId || busy || generating} className="block w-full border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm" value={editing.explanation} onChange={e=>setEditing({...editing,explanation:e.target.value})}/></label>
          <label className="block text-sm">PDF page<input disabled={bulkReviewing || !!reviewingId || busy || generating} type="number" min={1} max={[15,11,9,21,3][moduleId-1]} className="block border border-[#CBD5E1] dark:border-slate-700 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#006B45] p-2 text-sm" value={editing.page} onChange={e=>setEditing({...editing,page:Number(e.target.value)})}/></label>
          <div className="flex gap-2"><button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating} onClick={save} className="bg-[#006B45] hover:bg-[#064E3B] text-white font-semibold text-sm transition-colors rounded px-3 py-2">Save Draft</button><button type="button" disabled={bulkReviewing || !!reviewingId || busy || generating} onClick={()=>setEditing(null)} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">Cancel</button></div>
        </div>}
        <div className="flex gap-2">{(q.status==='draft'?['approved','rejected']:q.status==='approved'?['archived']:[]).map(s=><button key={s} type="button" disabled={bulkReviewing || !!reviewingId || busy || generating || editing?.id===q.id} onClick={()=>review(q,s as Status)} className="border border-[#D1FAE5] dark:border-emerald-800/70 rounded-lg bg-[#F0FDF4] dark:bg-emerald-950/60 text-[#006B45] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-semibold text-xs transition-colors disabled:opacity-50 px-3 py-2">{s==='approved'?'Approve':s==='rejected'?'Reject':'Archive'}</button>)}</div>
      </article>)}
    </>}
  </section>;
};
