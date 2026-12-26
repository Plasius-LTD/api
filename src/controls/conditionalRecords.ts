import {createHash} from 'node:crypto';
import {createSchema,field,type SchemaShape} from '@plasius/schema';
/** Explicit structural budgets for an untrusted JSON object, never business authority. */
export interface JsonObjectBudget {maxBytes:number;maxDepth:number;maxNodes:number;maxArrayLength:number;maxObjectKeys:number;maxKeyLength:number;maxStringLength:number}
export interface ConditionalRecordPolicy {json:JsonObjectBudget;maxReceipts:number;maxActive:number;operationMs:number}
export interface ConditionalRecordReceipt {readonly id:string;readonly digest:string;readonly revision:number}
export interface ConditionalRecordState {readonly scope:string;readonly revision:number;readonly value?:string;readonly receipts:readonly ConditionalRecordReceipt[]}
export interface ConditionalRecordSnapshot {readonly etag:string;readonly state:ConditionalRecordState}
export interface ConditionalRecordContext {readonly signal:AbortSignal;readonly deadlineAtMs:number}
/** Atomically fence the whole state; ports must honor cancellation/deadline at persistence. */
export interface ConditionalRecordStore {
  read(scope:string,context:ConditionalRecordContext):Promise<ConditionalRecordSnapshot|null>;
  compareAndSwap(input:{scope:string;expectedEtag:string|null;state:ConditionalRecordState},context:ConditionalRecordContext):Promise<{applied:true;etag:string}|{applied:false}>;
}
export interface ConditionalRecordPorts {store:ConditionalRecordStore;now?():number;authorize(operation:'read'|'write',scope:string,context:ConditionalRecordContext):Promise<boolean>}
/** Omitted/null value creates a revision-fenced tombstone. */
export interface ConditionalRecordWrite {scope:string;expectedRevision:number;value?:string|null;operationId?:string}
export type ConditionalRecordResult=Readonly<{status:'denied'|'conflict'|'collision'|'busy'}>|Readonly<{status:'found';revision:number;value:string|null}>|Readonly<{status:'saved';revision:number;replayed:boolean}>;
export interface ConditionalRecords {read(command:{scope:string},signal?:AbortSignal):Promise<ConditionalRecordResult>;write(command:ConditionalRecordWrite,signal?:AbortSignal):Promise<ConditionalRecordResult>}
export class ConditionalRecordInputError extends TypeError {readonly code='INVALID_CONDITIONAL_RECORD_INPUT';constructor(){super('Invalid conditional record input.');this.name='ConditionalRecordInputError';}}
/** A timeout after CAS is uncertain, not a rollback. Reconcile using the same operation ID. */
export class ConditionalRecordOperationError extends Error {readonly code='CONDITIONAL_RECORD_UNAVAILABLE';constructor(){super('Conditional record unavailable.');this.name='ConditionalRecordOperationError';}}
const invalid=():never=>{throw new ConditionalRecordInputError();};
const unavailable=():never=>{throw new ConditionalRecordOperationError();};
const integer=(max:number,min=1)=>field.number().required().validator(value=>Number.isSafeInteger(value)&&value>=min&&value<=max);
const scope=()=>field.string().required().validator(value=>value.length>=1&&value.length<=512&&/^[A-Za-z0-9][A-Za-z0-9._:@|~-]*$/u.test(value));
const operationId=()=>field.string().required().validator(value=>value.length>=1&&value.length<=128&&/^[A-Za-z0-9_-]+$/u.test(value));
const etag=()=>field.string().required().validator(value=>value.length>=1&&value.length<=256&&/^[\x20-\x7e]+$/u.test(value));
const budgetShape={maxBytes:integer(262144),maxDepth:integer(32),maxNodes:integer(20000),maxArrayLength:integer(4096),maxObjectKeys:integer(1024),maxKeyLength:integer(1024),maxStringLength:integer(262144)};
const exact=(value:object,keys:readonly string[])=>Object.keys(value).every(key=>keys.includes(key));
const strict=(shape:SchemaShape,name:string)=>createSchema(shape,'PlasiusApiConditionalRecords.'+name,{unknownFields:'reject',schemaValidator:(_value,context)=>Boolean(context&&!context.wasProvided('type')&&!context.wasProvided('version'))});
type Validator={validate(value:unknown):{valid:boolean;value?:unknown}};
function read<T>(schema:Validator,value:unknown):T {try{const parsed=schema.validate(value);if(!parsed.valid)return invalid();return parsed.value as T;}catch{return invalid();}}
const budgetSchema=strict(budgetShape,'Budget');
const policySchema=strict({json:field.object(budgetShape).required().validator(value=>exact(value,Object.keys(budgetShape))),maxReceipts:integer(128),maxActive:integer(64),operationMs:integer(60000)},'Policy');
const readSchema=strict({scope:scope()},'Read');
const writeSchema=strict({scope:scope(),expectedRevision:integer(Number.MAX_SAFE_INTEGER-1,0),value:field.string().optional(),operationId:operationId().optional()},'Write');
const receiptShape={id:operationId(),digest:field.string().required().validator(value=>/^[a-f0-9]{64}$/u.test(value)),revision:integer(Number.MAX_SAFE_INTEGER-1)};
const stateShape={scope:scope(),revision:integer(Number.MAX_SAFE_INTEGER-1),value:field.string().optional(),receipts:field.array(field.object(receiptShape).required().validator(value=>exact(value,Object.keys(receiptShape)))).required().validator(value=>Array.isArray(value)&&value.length<=128)};
const snapshotSchema=strict({etag:etag(),state:field.object(stateShape).required().validator(value=>exact(value,Object.keys(stateShape)))},'Snapshot');
const casSchema=strict({applied:field.boolean().required(),etag:etag().optional()},'Cas');
function validJson(raw:unknown,budget:JsonObjectBudget):raw is string {
  if(typeof raw!=='string'||raw.length>budget.maxBytes||Buffer.byteLength(raw,'utf8')>budget.maxBytes)return false;
  try{
    const root:unknown=JSON.parse(raw);if(root===null||typeof root!=='object'||Array.isArray(root))return false;let nodes=0;
    const visit=(value:unknown,depth:number):boolean=>{
      if(++nodes>budget.maxNodes||depth>budget.maxDepth)return false;
      if(Array.isArray(value))return value.length<=budget.maxArrayLength&&value.every(item=>visit(item,depth+1));
      if(value!==null&&typeof value==='object'){const keys=Object.keys(value);return keys.length<=budget.maxObjectKeys&&keys.every(key=>key.length<=budget.maxKeyLength&&!['__proto__','constructor','prototype'].includes(key)&&visit((value as Record<string,unknown>)[key],depth+1));}
      return value===null||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value)||typeof value==='string'&&value.length<=budget.maxStringLength;
    };
    return visit(root,0);
  }catch{return false;}
}
/** Rejects unsafe JSON keys and resource excess; preserves exact bytes for replay identity. */
export function isBoundedJsonObject(value:unknown,budget:JsonObjectBudget):value is string {return validJson(value,read<JsonObjectBudget>(budgetSchema,budget));}
const result=(status:'denied'|'conflict'|'collision'|'busy'):ConditionalRecordResult=>Object.freeze({status});
const freeze=(state:ConditionalRecordState):ConditionalRecordState=>Object.freeze({...state,receipts:Object.freeze(state.receipts.map(receipt=>Object.freeze({...receipt})))});
/** Actual bounded read/write/receipt orchestration; no implicit principal, retries or I/O implementation. */
export function createConditionalRecords(input:ConditionalRecordPolicy,ports:ConditionalRecordPorts):ConditionalRecords {
  const policy=read<ConditionalRecordPolicy>(policySchema,input);let active=0,outstanding=0;
  const clock=()=>{const value=(ports.now??Date.now)();if(!Number.isSafeInteger(value)||value<0||value>Number.MAX_SAFE_INTEGER-policy.operationMs)unavailable();return value;};
  const inspect=(raw:unknown,expectedScope:string):{etag:string|null;state:ConditionalRecordState}=>{
    if(raw===null)return {etag:null,state:{scope:expectedScope,revision:0,receipts:[]}};
    try{
      const parsed=read<ConditionalRecordSnapshot>(snapshotSchema,raw),state=parsed.state;
      if(state.scope!==expectedScope||state.receipts.length>policy.maxReceipts||state.value!==undefined&&!validJson(state.value,policy.json))unavailable();
      const ids=new Set<string>();let revision=0;
      for(const receipt of state.receipts){if(ids.has(receipt.id)||receipt.revision<=revision||receipt.revision>state.revision)unavailable();ids.add(receipt.id);revision=receipt.revision;}
      return {etag:parsed.etag,state:freeze(state)};
    }catch{return unavailable();}
  };
  const execute=async(operation:'read'|'write',command:{scope:string}|ConditionalRecordWrite,signal?:AbortSignal):Promise<ConditionalRecordResult>=>{
    if(active>=policy.maxActive||outstanding>=policy.maxActive)return result('busy');
    const started=clock(),controller=new AbortController(),deadlineAtMs=started+policy.operationMs,context=Object.freeze({signal:controller.signal,deadlineAtMs});
    active++;let observed=started;
    const abort=()=>controller.abort();if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,policy.operationMs);
    const check=()=>{const now=clock();if(controller.signal.aborted||now<observed||now>=deadlineAtMs)unavailable();observed=now;};
    const wait=async<T>(call:()=>Promise<T>):Promise<T>=>{
      check();outstanding++;
      return new Promise<T>((resolve,reject)=>{
        const cancelled=()=>reject(new ConditionalRecordOperationError());controller.signal.addEventListener('abort',cancelled,{once:true});
        Promise.resolve().then(()=>{check();return call();}).then(value=>{outstanding--;controller.signal.removeEventListener('abort',cancelled);try{check();resolve(value);}catch{reject(new ConditionalRecordOperationError());}},()=>{outstanding--;controller.signal.removeEventListener('abort',cancelled);reject(new ConditionalRecordOperationError());});
      });
    };
    try{
      if(!await wait(()=>ports.authorize(operation,command.scope,context)))return result('denied');
      const snapshot=inspect(await wait(()=>ports.store.read(command.scope,context)),command.scope);check();
      if(!await wait(()=>ports.authorize(operation,command.scope,context)))return result('denied');
      const current=snapshot.state;
      if(operation==='read')return Object.freeze({status:'found',revision:current.revision,value:current.value??null});
      const write=command as ConditionalRecordWrite,digest=createHash('sha256').update(JSON.stringify([write.expectedRevision,write.value??null]),'utf8').digest('hex');
      const existing=write.operationId===undefined?undefined:current.receipts.find(receipt=>receipt.id===write.operationId);
      if(existing)return existing.digest===digest?Object.freeze({status:'saved',revision:existing.revision,replayed:true}):result('collision');
      if(write.expectedRevision!==current.revision||current.revision>=Number.MAX_SAFE_INTEGER-1)return result('conflict');
      const revision=current.revision+1,receipts=[...current.receipts];
      if(write.operationId!==undefined)receipts.push({id:write.operationId,digest,revision});
      const state=freeze({scope:command.scope,revision,...(write.value==null?{}:{value:write.value}),receipts:receipts.slice(-policy.maxReceipts)});check();
      const receipt=read<{applied:boolean;etag?:string}>(casSchema,await wait(()=>ports.store.compareAndSwap({scope:command.scope,expectedEtag:snapshot.etag,state},context)));
      if(receipt.applied&&(receipt.etag===undefined||receipt.etag===snapshot.etag)||!receipt.applied&&receipt.etag!==undefined)unavailable();
      return receipt.applied?Object.freeze({status:'saved',revision,replayed:false}):result('conflict');
    }catch{return unavailable();}finally{active--;clearTimeout(timer);signal?.removeEventListener('abort',abort);}
  };
  return {
    read:async(command,signal)=>execute('read',read<{scope:string}>(readSchema,command),signal),
    write:async(command,signal)=>{const value=read<ConditionalRecordWrite>(writeSchema,command);if(value.value!=null&&!validJson(value.value,policy.json))invalid();return execute('write',value,signal);},
  };
}
