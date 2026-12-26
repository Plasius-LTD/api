import {createConditionalRecords,isBoundedJsonObject,type ConditionalRecordPolicy,type ConditionalRecordPorts,type ConditionalRecords} from '@plasius/api/conditional-records';
import common = require('@plasius/api/conditional-records');
const policy:ConditionalRecordPolicy={json:{maxBytes:1024,maxDepth:8,maxNodes:100,maxArrayLength:10,maxObjectKeys:10,maxKeyLength:32,maxStringLength:128},maxReceipts:4,maxActive:1,operationMs:1000};
const ports:ConditionalRecordPorts={authorize:async()=>false,store:{read:async()=>null,compareAndSwap:async()=>({applied:false})}};
const esm:ConditionalRecords=createConditionalRecords(policy,ports),cjs:ConditionalRecords=common.createConditionalRecords(policy,ports);
const result=await esm.write({scope:'private_slot',expectedRevision:0,operationId:'checkpoint_1',value:'{}'});
if(result.status==='saved'){const revision:number=result.revision;void revision;}
await cjs.write({scope:'private_slot',expectedRevision:1,value:null});
const guarded:unknown='{}';if(isBoundedJsonObject(guarded,policy.json)){const json:string=guarded;void json;}
