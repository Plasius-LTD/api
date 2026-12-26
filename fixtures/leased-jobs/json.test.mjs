import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as esm from '@plasius/api/json-objects';
import * as legacy from '@plasius/api/conditional-records';
const require=createRequire(import.meta.url),cjs=require('@plasius/api/json-objects');
const policy={maxBytes:65536,maxDepth:12,maxNodes:12000,maxArrayLength:512,maxObjectKeys:128,maxKeyLength:128,maxStringLength:2048};
for(const [name,api]of [['ESM',esm],['CJS',cjs]]){
 test(`${name}: exact native UTF8 limits preserve record behavior`,()=>{for(const value of ['é','🌲','\ud800','\udfff']){const raw='{"a":"'+value+'"}',size=Buffer.byteLength(raw,'utf8');for(const limit of [size-1,size]){const budget={...policy,maxBytes:limit};assert.equal(api.isBoundedJsonObject(raw,budget),limit===size);assert.equal(api.isBoundedJsonObject(raw,budget),legacy.isBoundedJsonObject(raw,budget));}}});
 test(`${name}: closed budgets and unsafe JSON fail without raw details`,()=>{for(const raw of ['[]','null','broken','{"__proto__":{}}','{"a":{"constructor":1}}'])assert.equal(api.isBoundedJsonObject(raw,policy),false);assert.equal(api.isBoundedJsonObject('{"a":[true,null,1]}',policy),true);assert.throws(()=>api.isBoundedJsonObject('{}',{...policy,maxNodes:0}),error=>error instanceof api.JsonObjectInputError&&error.message==='Invalid JSON object budget.');assert.throws(()=>legacy.isBoundedJsonObject('{}',{...policy,maxNodes:0}),legacy.ConditionalRecordInputError);});
 test(`${name}: optional surface keeps internal implementation private`,()=>{assert.deepEqual(Object.keys(api).sort(),['JsonObjectInputError','isBoundedJsonObject']);assert.equal(typeof api.isBoundedJsonObject,'function');});
}
