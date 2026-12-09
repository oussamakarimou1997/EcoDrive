import {test,expect} from 'bun:test';
import {validFAQContent,nextFAQStatus,handleFAQAdmin} from '../worker/faqAdmin';
import type {Env} from '../worker/types';
test('FAQ source and privacy validation',()=>{const b={question:'Price?',answer:'See current catalog',category:'prices',source_ref:'page:prices'};expect(validFAQContent(b)).toBe(true);expect(validFAQContent({...b,answer:'private@example.com'})).toBe(false);expect(validFAQContent({...b,source_ref:'page:admin'})).toBe(false);expect(validFAQContent({...b,category:'training',source_ref:'module:1:page:999'})).toBe(false);});
test('approval state machine',()=>{expect(nextFAQStatus('draft','approve')).toBe('approved');expect(nextFAQStatus('archived','approve')).toBe(null);expect(nextFAQStatus('archived','restore')).toBe('draft');expect(nextFAQStatus('approved','delete')).toBe(null);});
test('unauthorized access never touches DB',async()=>{const env={get DB(){throw Error('DB accessed');}} as unknown as Env;const r=await handleFAQAdmin(new Request('https://example.test/api/admin/faq/entries'),env,async()=>new Response(null,{status:401}));expect(r.status).toBe(401);});
