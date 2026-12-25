import {randomUUID} from 'node:crypto';
import {createSchema,field,type SchemaShape} from '@plasius/schema';
/** Explicit queue policy; pending includes queued and leased work. */
export interface LeasedJobPolicy {maxPending:number;maxActive:number;maxRetained:number;maxAttempts:number;jobTtlMs:number;leaseMs:number;retentionMs:number;operationMs:number}
export type LeasedJobStatus='queued'|'leased'|'completed'|'cancelled'|'expired'|'failed';
/** Opaque metadata only. Hosts must never use raw content/credentials as IDs. */
export interface LeasedJob {id:string;owner:string;kind:string;inputRef:string;createdAt:number;expiresAt:number;status:LeasedJobStatus;attempt:number;worker?:string;nonce?:string;leaseUntil?:number;resultRef?:string;terminalAt?:number}
export interface LeasedJobState {readonly queue:string;readonly updatedAt:number;readonly jobs:readonly Readonly<LeasedJob>[]}
export interface LeasedJobSnapshot {readonly revision:string;readonly state:LeasedJobState}
/** Stores must enforce both atomic revision and this cancellation/deadline context. */
export interface LeasedJobContext {readonly signal:AbortSignal;readonly deadlineAtMs:number}
export interface LeasedJobStore {
  read(queue:string,context:LeasedJobContext):Promise<LeasedJobSnapshot|null>;
  compareAndSwap(input:{queue:string;expectedRevision:string|null;state:LeasedJobState},context:LeasedJobContext):Promise<{applied:true;revision:string}|{applied:false}>;
}
export interface LeasedJobScope {readonly queue:string;readonly owner?:string;readonly worker?:string;readonly id?:string}
export type LeasedJobOperation='enqueue'|'claim'|'renew'|'complete'|'cancel'|'status';
/** Authorization must be fresh; ports are trusted host dependencies, not client data. */
export interface LeasedJobPorts {
  store:LeasedJobStore;now?():number;nonce?():string;
  authorize(operation:LeasedJobOperation,scope:LeasedJobScope,context:LeasedJobContext):Promise<boolean>;
}
export interface LeasedJobLease {readonly id:string;readonly kind:string;readonly inputRef:string;readonly expiresAt:number;readonly leaseUntil:number;readonly worker:string;readonly nonce:string;readonly attempt:number}
export type LeasedJobResult=
  |Readonly<{status:LeasedJobStatus;replayed:boolean}>
  |Readonly<{status:'claimed';lease:LeasedJobLease}>
  |Readonly<{status:'renewed';leaseUntil:number}>
  |Readonly<{status:'found';job:Readonly<{id:string;status:LeasedJobStatus;expiresAt:number;resultRef?:string}>}>
  |Readonly<{status:'denied'|'full'|'collision'|'conflict'|'missing'|'stale'|'terminal'|'busy'|'idle'}>;
export interface LeasedJobEnqueue {queue:string;owner:string;id:string;kind:string;inputRef:string}
export interface LeasedJobClaim {queue:string;worker:string}
export interface LeasedJobOwner {queue:string;owner:string;id:string}
export interface LeasedJobHandle {queue:string;worker:string;id:string;nonce:string;attempt:number}
export interface LeasedJobComplete extends LeasedJobHandle {resultRef:string}
export interface LeasedJobQueue {
  enqueue(command:LeasedJobEnqueue,signal?:AbortSignal):Promise<LeasedJobResult>;
  claim(command:LeasedJobClaim,signal?:AbortSignal):Promise<LeasedJobResult>;
  renew(command:LeasedJobHandle,signal?:AbortSignal):Promise<LeasedJobResult>;
  complete(command:LeasedJobComplete,signal?:AbortSignal):Promise<LeasedJobResult>;
  cancel(command:LeasedJobOwner,signal?:AbortSignal):Promise<LeasedJobResult>;
  status(command:LeasedJobOwner,signal?:AbortSignal):Promise<LeasedJobResult>;
}
/** Invalid caller configuration/data never reflects the supplied value. */
export class LeasedJobInputError extends TypeError {readonly code='INVALID_LEASED_JOB_INPUT';constructor(){super('Invalid worker job input.');this.name='LeasedJobInputError';}}
/** A timed-out CAS may have committed: reconcile by job ID, never assume rollback. */
export class LeasedJobOperationError extends Error {readonly code='LEASED_JOB_UNAVAILABLE';constructor(){super('Worker job operation unavailable.');this.name='LeasedJobOperationError';}}
const invalid=():never=>{throw new LeasedJobInputError();};
const unavailable=():never=>{throw new LeasedJobOperationError();};
const integer=(max:number,min=0)=>field.number().required().validator(value=>Number.isSafeInteger(value)&&value>=min&&value<=max);
const token=()=>field.string().required().validator(value=>value.length>=1&&value.length<=80&&/^[A-Za-z0-9][A-Za-z0-9:._-]*$/u.test(value));
const strict=(shape:SchemaShape,name:string)=>createSchema(shape,'PlasiusApiLeasedJobs.'+name,{unknownFields:'reject',schemaValidator:(_value,context)=>Boolean(context&&!context.wasProvided('type')&&!context.wasProvided('version'))});
type Validator={validate(input:unknown):{valid:boolean;value?:unknown}};
function read<T>(schema:Validator,value:unknown):T{try{const result=schema.validate(value);if(!result.valid)return invalid();return result.value as T;}catch{return invalid();}}
const policySchema=strict({maxPending:integer(128,1),maxActive:integer(16,1),maxRetained:integer(256,1),maxAttempts:integer(100,1),jobTtlMs:integer(3600000,1),leaseMs:integer(3600000,1),retentionMs:integer(3600000,1),operationMs:integer(60000,1)},'Policy');
const ownerShape=()=>({queue:token(),owner:token(),id:token()});
const handleShape=()=>({queue:token(),worker:token(),id:token(),nonce:token(),attempt:integer(100,1)});
const enqueueSchema=strict({...ownerShape(),kind:token(),inputRef:token()},'Enqueue');
const claimSchema=strict({queue:token(),worker:token()},'Claim'),ownerSchema=strict(ownerShape(),'Owner');
const handleSchema=strict(handleShape(),'Handle'),completeSchema=strict({...handleShape(),resultRef:token()},'Complete');
const jobShape={id:token(),owner:token(),kind:token(),inputRef:token(),createdAt:integer(Number.MAX_SAFE_INTEGER),expiresAt:integer(Number.MAX_SAFE_INTEGER),status:field.string().required().enum(['queued','leased','completed','cancelled','expired','failed']),attempt:integer(100),worker:token().optional(),nonce:token().optional(),leaseUntil:integer(Number.MAX_SAFE_INTEGER).optional(),resultRef:token().optional(),terminalAt:integer(Number.MAX_SAFE_INTEGER).optional()};
const jobFields=new Set(Object.keys(jobShape));
const jobs=()=>field.array(field.object(jobShape).required().validator(value=>Object.keys(value).every(key=>jobFields.has(key)))).required().validator(value=>Array.isArray(value)&&value.length<=256);
const snapshotSchema=strict({revision:field.string().required().validator(value=>value.length>=1&&value.length<=200),state:field.object({queue:token(),updatedAt:integer(Number.MAX_SAFE_INTEGER),jobs:jobs()}).required().validator(value=>Object.keys(value).every(key=>key==='jobs'||key==='queue'||key==='updatedAt'))},'Snapshot');
const nonceSchema=strict({nonce:token()},'Nonce');
const receiptSchema=strict({applied:field.boolean().required(),revision:field.string().optional().validator(value=>value.length>=1&&value.length<=200)},'Receipt');
const terminal=(job:LeasedJob)=>job.status!=='queued'&&job.status!=='leased';
const freezeState=(queue:string,jobs:readonly LeasedJob[],updatedAt:number):LeasedJobState=>Object.freeze({queue,updatedAt,jobs:Object.freeze(jobs.map(job=>Object.freeze({...job})))});
const outcome=(status:'denied'|'full'|'collision'|'conflict'|'missing'|'stale'|'terminal'|'busy'|'idle'):LeasedJobResult=>Object.freeze({status});
const replay=(status:LeasedJobStatus,replayed:boolean):LeasedJobResult=>Object.freeze({status,replayed});
const leaseView=(job:LeasedJob):LeasedJobLease=>Object.freeze({id:job.id,kind:job.kind,inputRef:job.inputRef,expiresAt:job.expiresAt,leaseUntil:job.leaseUntil!,worker:job.worker!,nonce:job.nonce!,attempt:job.attempt});
/** Actual durable queue orchestration; no credentials, I/O implementation or world authority. */
export function createLeasedJobQueue(input:LeasedJobPolicy,ports:LeasedJobPorts):LeasedJobQueue {
  const policy=read<LeasedJobPolicy>(policySchema,input);
  if(policy.maxActive>policy.maxPending||policy.maxRetained<policy.maxPending||policy.leaseMs>policy.jobTtlMs)invalid();
  const clock=()=>{const value=(ports.now??Date.now)();if(!Number.isSafeInteger(value)||value<0||value>Number.MAX_SAFE_INTEGER-10860000)unavailable();return value;};
  const inspect=(snapshot:LeasedJobSnapshot|null,queue:string):{revision:string|null;updatedAt:number;jobs:LeasedJob[]}=>{
    if(snapshot===null)return {revision:null,updatedAt:0,jobs:[]};
    const parsed=read<LeasedJobSnapshot>(snapshotSchema,snapshot),seen=new Set<string>();
    if(parsed.state.queue!==queue)unavailable();
    let pending=0,active=0;
    for(const job of parsed.state.jobs){
      if(seen.has(job.id)||job.createdAt>parsed.state.updatedAt||job.terminalAt!==undefined&&job.terminalAt>parsed.state.updatedAt||job.leaseUntil!==undefined&&job.leaseUntil-parsed.state.updatedAt>policy.leaseMs||job.expiresAt<=job.createdAt||job.expiresAt-job.createdAt>policy.jobTtlMs||job.attempt>policy.maxAttempts)unavailable();seen.add(job.id);
      const bound=job.worker!==undefined&&job.nonce!==undefined&&job.leaseUntil!==undefined;
      if(job.status==='queued'){
        if(job.attempt>=policy.maxAttempts||job.worker!==undefined||job.nonce!==undefined||job.leaseUntil!==undefined||job.resultRef!==undefined||job.terminalAt!==undefined)unavailable();pending++;
      }else if(job.status==='leased'||job.status==='completed'){
        if(!bound||job.attempt<1||job.leaseUntil!>job.expiresAt||job.leaseUntil!<=job.createdAt)unavailable();
        if(job.status==='leased'){if(job.resultRef!==undefined||job.terminalAt!==undefined)unavailable();pending++;active++;}
        else if(job.resultRef===undefined||job.terminalAt===undefined||job.terminalAt>=job.leaseUntil!)unavailable();
      }else if(job.worker!==undefined||job.nonce!==undefined||job.leaseUntil!==undefined||job.resultRef!==undefined||job.terminalAt===undefined)unavailable();
      if(terminal(job)&&(job.terminalAt!<job.createdAt||job.terminalAt!>job.expiresAt))unavailable();
    }
    if(parsed.state.jobs.length>policy.maxRetained||pending>policy.maxPending||active>policy.maxActive)unavailable();
    return {revision:parsed.revision,updatedAt:parsed.state.updatedAt,jobs:parsed.state.jobs.map(job=>({...job}))};
  };
  const normalize=(jobs:LeasedJob[],now:number)=>jobs.flatMap(job=>{
    let next={...job};
    if(!terminal(job)&&now>=job.expiresAt)next={id:job.id,owner:job.owner,kind:job.kind,inputRef:job.inputRef,createdAt:job.createdAt,expiresAt:job.expiresAt,status:'expired',attempt:job.attempt,terminalAt:job.expiresAt};
    else if(job.status==='leased'&&now>=job.leaseUntil!){
      next={id:job.id,owner:job.owner,kind:job.kind,inputRef:job.inputRef,createdAt:job.createdAt,expiresAt:job.expiresAt,status:job.attempt>=policy.maxAttempts?'failed':'queued',attempt:job.attempt,...(job.attempt>=policy.maxAttempts?{terminalAt:job.leaseUntil}: {})};
    }
    return terminal(next)&&now-next.terminalAt!>=policy.retentionMs?[]:[next];
  });
  type Command=LeasedJobEnqueue|LeasedJobClaim|LeasedJobOwner|LeasedJobHandle|LeasedJobComplete;
  const execute=async(operation:LeasedJobOperation,command:Command,signal?:AbortSignal):Promise<LeasedJobResult>=>{
    const started=clock(),controller=new AbortController(),deadlineAtMs=started+policy.operationMs;
    const context=Object.freeze({signal:controller.signal,deadlineAtMs});
    const abort=()=>controller.abort();if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,policy.operationMs);
    let observed=started;
    const check=()=>{const now=clock();if(controller.signal.aborted||now<observed||now>=deadlineAtMs)unavailable();observed=now;return now;};
    const wait=async<T>(call:()=>Promise<T>):Promise<T>=>{
      check();return await new Promise<T>((resolve,reject)=>{
        const cancelled=()=>reject(new LeasedJobOperationError());controller.signal.addEventListener('abort',cancelled,{once:true});
        Promise.resolve().then(()=>{check();return call();}).then(value=>{controller.signal.removeEventListener('abort',cancelled);try{check();resolve(value);}catch{reject(new LeasedJobOperationError());}},()=>{controller.signal.removeEventListener('abort',cancelled);reject(new LeasedJobOperationError());});
      });
    };
    const scope:LeasedJobScope=Object.freeze({queue:command.queue,...('owner'in command?{owner:command.owner}:{}),...('worker'in command?{worker:command.worker}:{}),...('id'in command?{id:command.id}:{})});
    try{
      if(!await wait(()=>ports.authorize(operation,scope,context)))return outcome('denied');
      const raw=await wait(()=>ports.store.read(command.queue,context));
      const snapshot=inspect(raw,command.queue),before=snapshot.jobs,now=check();if(now<snapshot.updatedAt)unavailable();
      const jobs=normalize(before,now);let changed=JSON.stringify(before)!==JSON.stringify(jobs);
      const find='id'in command?jobs.find(job=>job.id===command.id):undefined;
      let result:LeasedJobResult;
      if(operation==='enqueue'){
        const value=command as LeasedJobEnqueue;
        if(find)result=find.owner===value.owner&&find.kind===value.kind&&find.inputRef===value.inputRef?replay(find.status,true):outcome('collision');
        else if(jobs.length>=policy.maxRetained||jobs.filter(job=>!terminal(job)).length>=policy.maxPending)result=outcome('full');
        else{jobs.push({id:value.id,owner:value.owner,kind:value.kind,inputRef:value.inputRef,createdAt:now,expiresAt:now+policy.jobTtlMs,status:'queued',attempt:0});changed=true;result=replay('queued',false);}
      }else if(operation==='claim'){
        if(jobs.filter(job=>job.status==='leased').length>=policy.maxActive)result=outcome('busy');
        else{
          const job=jobs.filter(job=>job.status==='queued').sort((left,right)=>left.createdAt-right.createdAt)[0];
          if(!job)result=outcome('idle');else{
            const nonce=read<{nonce:string}>(nonceSchema,{nonce:(ports.nonce??randomUUID)()}).nonce;
            Object.assign(job,{status:'leased',worker:(command as LeasedJobClaim).worker,nonce,attempt:job.attempt+1,leaseUntil:Math.min(now+policy.leaseMs,job.expiresAt)});changed=true;result=Object.freeze({status:'claimed',lease:leaseView(job)});
          }
        }
      }else if(operation==='status'||operation==='cancel'){
        if(!find||find.owner!==(command as LeasedJobOwner).owner)result=outcome('missing');
        else if(operation==='status')result=Object.freeze({status:'found',job:Object.freeze({id:find.id,status:find.status,expiresAt:find.expiresAt,...(find.status==='completed'?{resultRef:find.resultRef}: {})})});
        else if(find.status==='cancelled')result=replay('cancelled',true);
        else if(terminal(find))result=outcome('terminal');
        else{jobs[jobs.indexOf(find)]={id:find.id,owner:find.owner,kind:find.kind,inputRef:find.inputRef,createdAt:find.createdAt,expiresAt:find.expiresAt,status:'cancelled',attempt:find.attempt,terminalAt:now};changed=true;result=replay('cancelled',false);}
      }else{
        const value=command as LeasedJobHandle;
        const bound=find&&find.worker===value.worker&&find.nonce===value.nonce&&find.attempt===value.attempt;
        if(!find)result=outcome('missing');
        else if(!bound)result=outcome('stale');
        else if(operation==='complete'&&find.status==='completed')result=find.resultRef===(command as LeasedJobComplete).resultRef?replay('completed',true):outcome('collision');
        else if(find.status!=='leased'||now>=find.leaseUntil!)result=outcome('stale');
        else if(operation==='renew'){find.leaseUntil=Math.min(now+policy.leaseMs,find.expiresAt);changed=true;result=Object.freeze({status:'renewed',leaseUntil:find.leaseUntil});}
        else{find.status='completed';find.resultRef=(command as LeasedJobComplete).resultRef;find.terminalAt=now;changed=true;result=replay('completed',false);}
      }
      // Recheck even read-only output: expiry/logout/revocation cannot expose a lease or result.
      if(!await wait(()=>ports.authorize(operation,scope,context)))return outcome('denied');
      if(changed){
        let mutationDeadline=deadlineAtMs;
        const target=operation==='claim'&&result.status==='claimed'?jobs.find(job=>job.id===result.lease.id):'id'in command?jobs.find(job=>job.id===command.id):undefined;
        if(target&&((operation==='enqueue'&&result.status==='queued'&&!result.replayed)||operation==='cancel'&&result.status==='cancelled'&&!result.replayed||operation==='claim'&&result.status==='claimed'||operation==='renew'&&result.status==='renewed'||operation==='complete'&&result.status==='completed'&&!result.replayed)){
          mutationDeadline=Math.min(mutationDeadline,target.expiresAt);
          if(operation==='claim')mutationDeadline=Math.min(mutationDeadline,target.leaseUntil!);
          if(operation==='renew'||operation==='complete')mutationDeadline=Math.min(mutationDeadline,before.find(job=>job.id===target.id)!.leaseUntil!);
        }
        if(check()>=mutationDeadline)unavailable();
        const mutationContext=Object.freeze({...context,deadlineAtMs:mutationDeadline});
        const saved=read<{applied:boolean;revision?:string}>(receiptSchema,await wait(()=>ports.store.compareAndSwap({queue:command.queue,expectedRevision:snapshot.revision,state:freezeState(command.queue,jobs,check())},mutationContext)));
        if(check()>=mutationDeadline)unavailable();
        if(saved.applied&&(saved.revision===undefined||saved.revision===snapshot.revision)||!saved.applied&&saved.revision!==undefined)unavailable();if(!saved.applied)return outcome('conflict');
      }
      return result;
    }catch{return unavailable();}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);controller.abort();}
  };
  return Object.freeze({
    enqueue:async(command:LeasedJobEnqueue,signal?:AbortSignal)=>execute('enqueue',read<LeasedJobEnqueue>(enqueueSchema,command),signal),
    claim:async(command:LeasedJobClaim,signal?:AbortSignal)=>execute('claim',read<LeasedJobClaim>(claimSchema,command),signal),
    renew:async(command:LeasedJobHandle,signal?:AbortSignal)=>execute('renew',read<LeasedJobHandle>(handleSchema,command),signal),
    complete:async(command:LeasedJobComplete,signal?:AbortSignal)=>execute('complete',read<LeasedJobComplete>(completeSchema,command),signal),
    cancel:async(command:LeasedJobOwner,signal?:AbortSignal)=>execute('cancel',read<LeasedJobOwner>(ownerSchema,command),signal),
    status:async(command:LeasedJobOwner,signal?:AbortSignal)=>execute('status',read<LeasedJobOwner>(ownerSchema,command),signal),
  });
}
