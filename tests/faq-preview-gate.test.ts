import {test,expect} from 'bun:test';
import {verifyFAQPreview,faqPreviewUnavailable} from '../worker/faqPreviewGate';
import type {Env} from '../worker/types';
test('production and foreign hosts rejected before database access',async()=>{let calls=0;const env={get DB(){calls++;throw Error('unexpected');}} as unknown as Env;for(const host of ['ecodrive.karimououssama91.workers.dev','evil.example','feature-faq-ecodrive.karimououssama91.workers.dev.evil.example'])expect(await verifyFAQPreview(new Request('https://'+host),env)).toBe(false);expect(calls).toBe(0);});
test('preview schema mismatch and database failure fail closed',async()=>{const req=new Request('https://feature-faq-ecodrive.karimououssama91.workers.dev');const env={DB:{prepare:()=>({all:async()=>({results:[]})})}} as unknown as Env;expect(await verifyFAQPreview(req,env)).toBe(false);expect(await verifyFAQPreview(req,{} as Env)).toBe(false);expect(faqPreviewUnavailable().status).toBe(503);});
