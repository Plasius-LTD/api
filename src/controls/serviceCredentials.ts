import {createHash,randomBytes} from 'node:crypto';
import {createSchema,field,type SchemaShape} from '@plasius/schema';
import {verifyState} from '../utils/state';
/** Format/resource bounds, not implicit host permissions or lifetime. */
export const SERVICE_CREDENTIAL_LIMITS=Object.freeze({maxLifetimeMs:30*24*60*60*1000,maxGrants:16,maxOperations:16,maxIdLength:80});
export interface ServiceGrant {readonly queue:string;readonly operations:readonly string[]}
export interface ServiceCredentialDefinition {readonly subject:string;readonly grants:readonly ServiceGrant[];readonly now:number;readonly ttlMs:number}
/** Persist this descriptor only; never the separate one-time raw credential. */
export interface ServiceCredentialRecord {readonly id:string;readonly subject:string;readonly grants:readonly ServiceGrant[];readonly issuedAt:number;readonly expiresAt:number;readonly digest:string;readonly revokedAt?:number}
export interface ServiceCredentialRequest {readonly subject:string;readonly queue:string;readonly operation:string;readonly now:number}
export interface ServiceCredentialPrincipal {readonly id:string;readonly subject:string}
export interface IssuedServiceCredential {readonly credential:string;readonly record:ServiceCredentialRecord}
/** Issuer errors omit inputs and credential material. */
export class ServiceCredentialInputError extends TypeError {readonly code='INVALID_SERVICE_CREDENTIAL_INPUT';constructor(){super('Invalid service credential input.');this.name='ServiceCredentialInputError';}}
const invalid=():never=>{throw new ServiceCredentialInputError();};
const integer=(maximum:number,minimum=0)=>field.number().required().validator(value=>Number.isSafeInteger(value)&&value>=minimum&&value<=maximum);
const token=()=>field.string().required().validator(value=>value.length>=1&&value.length<=SERVICE_CREDENTIAL_LIMITS.maxIdLength&&/^[A-Za-z0-9][A-Za-z0-9:._-]*$/u.test(value));
const grants=()=>field.array(field.object({queue:token(),operations:field.array(token()).required().validator(value=>Array.isArray(value)&&value.length>=1&&value.length<=SERVICE_CREDENTIAL_LIMITS.maxOperations&&new Set(value).size===value.length)}).required()).required().validator(value=>Array.isArray(value)&&value.length>=1&&value.length<=SERVICE_CREDENTIAL_LIMITS.maxGrants&&new Set(value.map(row=>(row as unknown as ServiceGrant).queue)).size===value.length);
const strict=(shape:SchemaShape,name:string)=>createSchema(shape,'PlasiusApiServiceCredentials.'+name,{unknownFields:'reject',schemaValidator:(_value,context)=>Boolean(context&&!context.wasProvided('type')&&!context.wasProvided('version'))});
type Validator={validate(input:unknown):{valid:boolean;value?:unknown}};
function read<T>(schema:Validator,value:unknown):T{try{const result=schema.validate(value);if(!result.valid)return invalid();return result.value as T;}catch{return invalid();}}
const issueSchema=strict({subject:token(),grants:grants(),now:integer(Number.MAX_SAFE_INTEGER),ttlMs:integer(SERVICE_CREDENTIAL_LIMITS.maxLifetimeMs,1)},'Issue');
const recordSchema=strict({id:field.string().required().validator(value=>/^[a-f0-9]{32}$/u.test(value)),subject:token(),grants:grants(),issuedAt:integer(Number.MAX_SAFE_INTEGER),expiresAt:integer(Number.MAX_SAFE_INTEGER),digest:field.string().required().validator(value=>/^[a-f0-9]{64}$/u.test(value)),revokedAt:integer(Number.MAX_SAFE_INTEGER).optional()},'Record');
const requestSchema=strict({subject:token(),queue:token(),operation:token(),now:integer(Number.MAX_SAFE_INTEGER)},'Request');
const digest=(credential:string)=>createHash('sha256').update(credential,'utf8').digest('hex');
/** Read only a public lookup ID, after validating the complete canonical format. */
export function serviceCredentialId(raw:unknown):string|null {
  if(typeof raw!=='string'||raw.length!==81)return null;
  const match=/^psc1\.([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/u.exec(raw);if(!match)return null;
  const secret=Buffer.from(match[2]!,'base64url');
  if(secret.length!==32||secret.toString('base64url')!==match[2])return null;
  return match[1]!;
}
/** Privileged host issuance. Send raw output directly to secure storage, never logs. */
export function issueServiceCredential(input:ServiceCredentialDefinition):IssuedServiceCredential {
  const definition=read<ServiceCredentialDefinition>(issueSchema,input),expiresAt=definition.now+definition.ttlMs;
  if(!Number.isSafeInteger(expiresAt))return invalid();
  const id=randomBytes(16).toString('hex'),credential=`psc1.${id}.${randomBytes(32).toString('base64url')}`;
  const record=Object.freeze({id,subject:definition.subject,issuedAt:definition.now,expiresAt,digest:digest(credential),grants:Object.freeze(definition.grants.map(grant=>Object.freeze({queue:grant.queue,operations:Object.freeze([...grant.operations])})))});
  return Object.freeze({credential,record});
}
/** Authenticate a fresh authoritative descriptor; this does not fetch or authorize its source. */
export function authenticateServiceCredential(raw:unknown,stored:unknown,scope:unknown):ServiceCredentialPrincipal|null {
  try{
    const id=serviceCredentialId(raw);if(id===null)return null;
    const record=read<ServiceCredentialRecord>(recordSchema,stored),request=read<ServiceCredentialRequest>(requestSchema,scope);
    if(record.id!==id||record.subject!==request.subject||record.revokedAt!==undefined)return null;
    const lifetime=record.expiresAt-record.issuedAt;
    if(lifetime<=0||lifetime>SERVICE_CREDENTIAL_LIMITS.maxLifetimeMs||request.now<record.issuedAt||request.now>=record.expiresAt)return null;
    if(!record.grants.some(grant=>grant.queue===request.queue&&grant.operations.includes(request.operation)))return null;
    if(!verifyState(digest(raw as string),record.digest))return null;
    return Object.freeze({id:record.id,subject:record.subject});
  }catch{return null;}
}
