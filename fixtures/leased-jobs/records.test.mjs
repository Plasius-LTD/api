import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as esm from '@plasius/api/conditional-records';
import {createSaveSession} from '@plasius/game-runtime/saves';
const cjs=createRequire(import.meta.url)('@plasius/api/conditional-records');
const policy={json:{maxBytes:65536,maxDepth:12,maxNodes:12000,maxArrayLength:512,maxObjectKeys:128,maxKeyLength:128,maxStringLength:65536},maxReceipts:4,maxActive:2,operationMs:1000};
function controller(api){let state=null,writes=0;return {get writes(){return writes;},records:api.createConditionalRecords(policy,{authorize:async(_op,scope)=>scope==='private_slot',store:{read:async()=>structuredClone(state),compareAndSwap:async input=>{if((state?.etag??null)!==input.expectedEtag)return {applied:false};state={etag:'r'+(++writes),state:structuredClone(input.state)};return {applied:true,etag:state.etag};}}})};}
for(const [name,api]of [['ESM',esm],['CJS',cjs]]){
 test(`${name}: receipt replay preserves later values and deletion fences`,async()=>{const f=controller(api),one={scope:'private_slot',expectedRevision:0,value:'{"part":"one"}',operationId:'repair_1'};assert.deepEqual(await f.records.write(one),{status:'saved',revision:1,replayed:false});await f.records.write({...one,expectedRevision:1,operationId:'repair_2',value:null});assert.deepEqual(await f.records.write(one),{status:'saved',revision:1,replayed:true});assert.deepEqual(await f.records.read({scope:one.scope}),{status:'found',revision:2,value:null});assert.equal(f.writes,2);assert.deepEqual(await f.records.write({...one,value:'{}'}),{status:'collision'});});
 test(`${name}: budgets and fresh scope authority fail closed`,async()=>{assert.equal(api.isBoundedJsonObject('{"__proto__":{}}',policy.json),false);assert.equal(api.isBoundedJsonObject('{}',policy.json),true);const f=controller(api);assert.deepEqual(await f.records.read({scope:'other_slot'}),{status:'denied'});await assert.rejects(f.records.write({scope:'private_slot',expectedRevision:0,value:'[]'}),api.ConditionalRecordInputError);assert.equal(f.writes,0);});
 test(`${name}: published save session recovers a lost acknowledgement across restart without a second effect`,async()=>{
  const f=controller(api);let recovery=null,localRevision=0,lose=true;
  const identity={gameId:'workshop-demo',rulesVersion:'1.0.0',contentVersion:'1.0.0'};
  const checkpoint={...identity,type:'gameCheckpoint',version:'1.0.0',tick:1,randomState:42,stateJson:'{"repairs":1}',players:[{playerId:'player',sequence:-1}],pending:[]};
  const local={read:async()=>recovery===null?null:{revision:localRevision,value:structuredClone(recovery)},write:async(_key,expected,value)=>{if(expected!==(recovery===null?null:localRevision))return {status:'conflict'};recovery=structuredClone(value);return {status:'written',revision:++localRevision};}};
  const cloud={read:async(key,signal)=>{const result=await f.records.read({scope:key.scope},signal);assert.equal(result.status,'found');return result.revision===0?null:{revision:String(result.revision),checkpoint:JSON.parse(result.value)};},write:async(key,attempt,signal)=>{const result=await f.records.write({scope:key.scope,expectedRevision:attempt.expectedRevision===null?0:Number(attempt.expectedRevision),operationId:attempt.id,value:JSON.stringify(attempt.checkpoint)},signal);if(result.status!=='saved')return {status:'conflict'};if(lose){lose=false;throw Error('simulated lost acknowledgement');}return {status:'saved',revision:String(result.revision)};}};
  const first=createSaveSession({scope:'private_slot',identity,local,cloud,operationId:()=> 'checkpoint_1'});
  assert.equal((await first.load()).status,'ready');assert.equal((await first.stage(checkpoint)).status,'stored');assert.equal((await first.flush()).status,'unavailable');assert.equal(f.writes,1);first.dispose();
  const restarted=createSaveSession({scope:'private_slot',identity,local,cloud,operationId:()=> 'checkpoint_2'});
  assert.equal((await restarted.load()).status,'ready');assert.equal((await restarted.flush()).status,'saved');assert.equal((await restarted.flush()).status,'idle');assert.equal(f.writes,1);
  assert.equal((await restarted.stage({...checkpoint,tick:2})).status,'stored');assert.equal((await restarted.flush()).status,'saved');assert.equal(f.writes,2);restarted.dispose();
 });
}
