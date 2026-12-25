import {createLeasedJobQueue,type LeasedJobPolicy,type LeasedJobPorts,type LeasedJobQueue} from '@plasius/api/leased-jobs';
import common = require('@plasius/api/leased-jobs');
const policy:LeasedJobPolicy={maxPending:2,maxActive:1,maxRetained:4,maxAttempts:2,jobTtlMs:5000,leaseMs:200,retentionMs:5000,operationMs:1000};
const ports:LeasedJobPorts={authorize:async()=>false,store:{read:async()=>null,compareAndSwap:async()=>({applied:false})}};
const esm:LeasedJobQueue=createLeasedJobQueue(policy,ports);
const cjs:LeasedJobQueue=common.createLeasedJobQueue(policy,ports);
const result=await esm.enqueue({queue:'workshop',owner:'operator',id:'inspection',kind:'inspect',inputRef:'component'});
if(result.status==='claimed'){const attempt:number=result.lease.attempt;void attempt;}
void cjs;
