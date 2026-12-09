import {test,expect} from 'bun:test';
import {validFAQContent,nextFAQStatus,handleFAQAdmin,handleFAQMutation} from '../worker/faqAdmin';
import type {Env} from '../worker/types';
test('FAQ source and privacy validation',()=>{const b={question:'Price?',answer:'See current catalog',category:'prices',source_ref:'page:prices'};expect(validFAQContent(b)).toBe(true);expect(validFAQContent({...b,answer:'private@example.com'})).toBe(false);expect(validFAQContent({...b,source_ref:'page:admin'})).toBe(false);expect(validFAQContent({...b,category:'training',source_ref:'module:1:page:999'})).toBe(false);});
test('approval state machine',()=>{expect(nextFAQStatus('draft','approve')).toBe('approved');expect(nextFAQStatus('archived','approve')).toBe(null);expect(nextFAQStatus('archived','restore')).toBe('draft');expect(nextFAQStatus('approved','delete')).toBe(null);});
test('unauthorized access never touches DB',async()=>{const env={get DB(){throw Error('DB accessed');}} as unknown as Env;const r=await handleFAQAdmin(new Request('https://example.test/api/admin/faq/entries'),env,async()=>new Response(null,{status:401}));expect(r.status).toBe(401);});

test('authorized mutations remain disabled before migration approval',async()=>{const env={get DB(){throw Error('DB accessed');}} as unknown as Env;for(const method of ['POST','PATCH','DELETE']){const r=await handleFAQAdmin(new Request('https://example.test/api/admin/faq/entries',{method,headers:{'Content-Type':'application/json'},body:'{}'}),env,async()=>null);expect(r.status).toBe(503);}});
test('cross origin rejected before authorization',async()=>{const env={} as Env;const r=await handleFAQAdmin(new Request('https://example.test/api/admin/faq/entries',{headers:{Origin:'https://other.test'}}),env,async()=>{throw Error('authorization accessed');});expect(r.status).toBe(403);});
test('authorization errors fail closed',async()=>{const r=await handleFAQAdmin(new Request('https://example.test/api/admin/faq/entries'),{} as Env,async()=>{throw Error('secret');});expect(r.status).toBe(503);expect(await r.text()).not.toContain('secret');});

const fixture={id:'12345678-1234-1234-1234-123456789abc',revision:3,status:'draft',question:'Price?',answer:'Theory · Test · 100 · AED',category:'prices',source_ref:'page:prices'};
function mockMutation(row:typeof fixture|null,changes:number,candidates:{id:string;question:string;status:string}[]=[]){
 const calls:{sql:string;args:unknown[]}[]=[];
 const env={DB:{prepare(sql:string){return {all:async()=>({results:[{category:'Theory',product_name:'Test',price_display:'100',currency:'AED'}]}),bind(...args:unknown[]){calls.push({sql,args});return {first:async()=>row,all:async()=>({results:candidates}),run:async()=>({meta:{changes}})};}};}}} as unknown as Env;
 return {env,calls};
}
const patch=(body:object)=>new Request('https://example.test/api/admin/faq/entries',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
test('stale revision rejected without update',async()=>{const {env,calls}=mockMutation(fixture,1);const r=await handleFAQMutation(patch({id:fixture.id,revision:2,action:'approve',confirm:true}),env);expect(r.status).toBe(409);expect(calls.length).toBe(1);});
test('concurrent update returns conflict using atomic revision and status predicate',async()=>{const {env,calls}=mockMutation(fixture,0);const r=await handleFAQMutation(patch({id:fixture.id,revision:3,action:'approve',confirm:true}),env);expect(r.status).toBe(409);expect(calls[2].sql).toContain('WHERE id=? AND revision=? AND status=?');expect(calls[2].args).toEqual(['approved',fixture.id,3,'draft','[]']);});
test('confirmed approval updates exactly one matching revision',async()=>{const {env,calls}=mockMutation(fixture,1);const r=await handleFAQMutation(patch({id:fixture.id,revision:3,action:'approve',confirm:true}),env);expect(r.status).toBe(200);expect(calls[2].sql).toContain('revision=revision+1');});
test('unconfirmed edit and approval never update',async()=>{for(const action of ['edit','approve']){const {env,calls}=mockMutation(fixture,1);const r=await handleFAQMutation(patch({...fixture,action}),env);expect(r.status).toBe(400);expect(calls.length).toBe(1);}});
test('approved edit returns to draft with atomic revision predicate',async()=>{const {env,calls}=mockMutation({...fixture,status:'approved'},1);const r=await handleFAQMutation(patch({...fixture,action:'edit',confirm:true}),env);expect(r.status).toBe(200);expect(calls[2].sql).toContain("status='draft',revision=revision+1");expect(calls[2].args.slice(-4,-1)).toEqual([fixture.id,3,'approved']);});
test('invalid private content cannot create draft',async()=>{const {env,calls}=mockMutation(null,1);const r=await handleFAQMutation(new Request('https://example.test/api/admin/faq/entries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fixture,answer:'Call 0501234567'})}),env);expect(r.status).toBe(400);expect(calls.length).toBe(0);});

test('duplicate approval and edit are blocked before write',async()=>{
 for(const action of ['approve','edit']){
 const {env,calls}=mockMutation(fixture,1,[{id:'other',question:'PRICE!',status:'approved'}]);
 const r=await handleFAQMutation(patch({...fixture,action,confirm:true}),env);
 expect(r.status).toBe(409);expect(calls.every(c=>c.sql.startsWith('SELECT'))).toBe(true);
 }
});
test('similar question requires explicit confirmation; self and archived excluded',async()=>{
 const row={...fixture,question:'What is the theory test price'};
 const candidates=[{id:'other',question:'What is the theory test price today',status:'draft'},{id:row.id,question:row.question,status:'draft'},{id:'old',question:row.question,status:'archived'}];
 for(const confirmSimilar of [false,true]){
 const {env,calls}=mockMutation(row,1,candidates);
 const r=await handleFAQMutation(patch({...row,action:'approve',confirm:true,confirmSimilar}),env);
 expect(r.status).toBe(confirmSimilar?200:409);
 expect(calls.some(c=>c.sql.startsWith('UPDATE'))).toBe(confirmSimilar);
 }
});

test('below threshold does not require similarity confirmation',async()=>{const row={...fixture,question:'What is the theory test price'};const {env}=mockMutation(row,1,[{id:'other',question:'What is the theory test cost',status:'draft'}]);expect((await handleFAQMutation(patch({...row,action:'approve',confirm:true}),env)).status).toBe(200);});

test('new manager tools remain locked before auth and database access',async()=>{for(const tool of ['generate','review','duplicates','refresh','stats']){const r=await handleFAQAdmin(new Request('https://example.test/api/admin/faq/entries?tool='+tool,{method:'POST'}),{get DB(){throw Error('DB accessed');}} as unknown as Env,async()=>{throw Error('auth accessed');});expect(r.status).toBe(503);expect(await r.text()).toContain('locked');}});

test('locked mutations never invoke authorization',async()=>{let calls=0;const r=await handleFAQAdmin(new Request('https://example.test/api/admin/faq/entries',{method:'POST'}),{} as Env,async()=>{calls++;return null;});expect(r.status).toBe(503);expect(calls).toBe(0);});

test('preview mutation with wrong schema cannot authorize or write',async()=>{let auth=0;const env={DB:{prepare:()=>({all:async()=>({results:[]})})}} as unknown as Env;const r=await handleFAQAdmin(new Request('https://feature-faq-ecodrive.karimououssama91.workers.dev/api/admin/faq/entries',{method:'POST'}),env,async()=>{auth++;return null;});expect(r.status).toBe(503);expect(auth).toBe(0);});

test('unsupported answer cannot be approved',async()=>{const {env,calls}=mockMutation({...fixture,answer:'Unsupported answer'},1);const r=await handleFAQMutation(patch({id:fixture.id,revision:3,action:'approve',confirm:true}),env);expect(r.status).toBe(422);expect(calls.every(c=>c.sql.startsWith('SELECT'))).toBe(true);});
