import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import * as esm from '@plasius/api/body-reader';
const require=createRequire(import.meta.url),before=new Set(Object.keys(require.cache)),cjs=require('@plasius/api/body-reader');
assert.deepEqual(Object.keys(require.cache).filter(path=>!before.has(path)),[require.resolve('@plasius/api/body-reader')]);
const source=readFileSync(new URL(import.meta.resolve('@plasius/api/body-reader')),'utf8');
assert(!/\brequire\s*\(|\bfrom\s*['"]|\bimport\s*\(/u.test(source));
const policy={maxBytes:32,maxChunks:4,timeoutMs:500};
const body=text=>new Response(text).body;
for(const [name,api]of [['ESM',esm],['CJS',cjs]]){
 test(`${name}: native byte and unknown JSON decoding, exact bounds and released errors`,async()=>{assert.deepEqual(await api.readBoundedBody(body('é'),{...policy,maxBytes:2}),new TextEncoder().encode('é'));assert.deepEqual(await api.readBoundedJsonBody(body('{"value":1}'),policy),{value:1});await assert.rejects(api.readBoundedBody(body('é'),{...policy,maxBytes:1}),error=>error instanceof api.BodyReadError&&error.code==='limit');});
 test(`${name}: abort cancels and releases a stalled native response`,async()=>{let cancelled=0;const controller=new AbortController(),stream=new ReadableStream({cancel(){cancelled++;return new Promise(()=>{});}}),pending=api.readBoundedBody(stream,policy,controller.signal);controller.abort();await assert.rejects(pending,api.BodyReadError);assert.equal(cancelled,1);assert.equal(stream.locked,false);});
 test(`${name}: byte/chunk/JSON policies and invalid UTF-8 fail closed`,async()=>{await assert.rejects(api.readBoundedJsonBody(new Response(new Uint8Array([0xff])).body,policy),error=>error.code==='invalid-json');await assert.rejects(api.readBoundedBody(null,{...policy,maxChunks:0}),api.BodyReaderInputError);const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array());c.enqueue(new Uint8Array());c.close();}});await assert.rejects(api.readBoundedBody(stream,{...policy,maxChunks:1}),error=>error.code==='limit');});
 test(`${name}: a deadline never waits for an uncooperative read`,async()=>{const stream=new ReadableStream({pull(){return new Promise(()=>{});}});await assert.rejects(api.readBoundedBody(stream,{...policy,timeoutMs:10}),error=>error.code==='unavailable');assert.equal(stream.locked,false);});
}
