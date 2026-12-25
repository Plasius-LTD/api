import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as esm from '@plasius/api/leased-jobs';
const cjs=createRequire(import.meta.url)('@plasius/api/leased-jobs');
const policy={maxPending:2,maxActive:1,maxRetained:4,maxAttempts:2,jobTtlMs:5000,leaseMs:200,retentionMs:5000,operationMs:1000};
for(const [name,api]of [['ESM',esm],['CJS',cjs]]){
 const setup=()=>{let value=null,version=0,now=1000,nonce=0;return {setTime:n=>{now=n;},queue:api.createLeasedJobQueue(policy,{now:()=>now,nonce:()=>`attempt-${++nonce}`,authorize:async()=>true,store:{read:async()=>structuredClone(value),compareAndSwap:async(input,ctx)=>{assert.equal(ctx.signal.aborted,false);assert.ok(ctx.deadlineAtMs>now);if((value?.revision??null)!==input.expectedRevision)return {applied:false};value={revision:String(++version),state:structuredClone(input.state)};return {applied:true,revision:value.revision};}}})};};
 const entry={queue:'workshop',owner:'operator',id:'inspection',kind:'inspect',inputRef:'component-a'};
 const handle=lease=>({queue:'workshop',worker:lease.worker,id:lease.id,nonce:lease.nonce,attempt:lease.attempt});
 test(`${name}: independent maintenance worker completes once through packed optional export`,async()=>{
  const {queue}=setup();assert.equal((await queue.enqueue(entry)).status,'queued');const claimed=await queue.claim({queue:'workshop',worker:'inspector'});assert.equal(claimed.status,'claimed');assert.ok(Object.isFrozen(claimed.lease));assert.equal(Object.hasOwn(claimed.lease,'owner'),false);const command={...handle(claimed.lease),resultRef:'inspection-result'};assert.deepEqual(await queue.complete(command),{status:'completed',replayed:false});assert.deepEqual(await queue.complete(command),{status:'completed',replayed:true});assert.deepEqual(await queue.status({queue:'workshop',owner:'other',id:'inspection'}),{status:'missing'});
 });
 test(`${name}: expiry fences an old attempt and preserves bounded retry`,async()=>{
  const {queue,setTime}=setup();await queue.enqueue(entry);const first=await queue.claim({queue:'workshop',worker:'inspector'});setTime(1200);const second=await queue.claim({queue:'workshop',worker:'replacement'});assert.equal(second.lease.attempt,2);assert.equal((await queue.complete({...handle(first.lease),resultRef:'late'})).status,'stale');assert.equal((await queue.complete({...handle(second.lease),resultRef:'current'})).status,'completed');
 });
 test(`${name}: cancelled noncooperative storage releases without a claim`,async()=>{
  const queue=api.createLeasedJobQueue(policy,{authorize:async()=>true,store:{read:()=>new Promise(()=>{}),compareAndSwap:async()=>assert.fail('cancelled operation cannot start a write')}});const controller=new AbortController(),pending=queue.claim({queue:'workshop',worker:'inspector'},controller.signal);await new Promise(resolve=>setImmediate(resolve));controller.abort();await assert.rejects(pending,{name:'LeasedJobOperationError',message:'Worker job operation unavailable.'});
 });
}
