/** Explicit resource policy for one owned native stream. Hosts bound admission separately. */
export interface BodyReaderPolicy {readonly maxBytes:number;readonly maxChunks:number;readonly timeoutMs:number;}
export class BodyReaderInputError extends Error {constructor(){super('Invalid body reader input.');this.name='BodyReaderInputError';}}
export class BodyReadError extends Error {
  constructor(readonly code:'limit'|'unavailable'|'invalid-json'){
    super(code==='limit'?'Body limit exceeded.':code==='invalid-json'?'Invalid JSON body.':'Body unavailable.');this.name='BodyReadError';
  }
}

function snapshotPolicy(value:BodyReaderPolicy,json:boolean):BodyReaderPolicy {
  try{
    if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw new BodyReaderInputError();
    const fields=Object.getOwnPropertyDescriptors(value),keys=Reflect.ownKeys(fields);
    if(keys.length!==3||keys.some(key=>typeof key!=='string'||!['maxBytes','maxChunks','timeoutMs'].includes(key)))throw new BodyReaderInputError();
    const bounded=(key:keyof BodyReaderPolicy,max:number):number=>{
      const field=fields[key],value:unknown=field?.value;
      if(!field||!('value' in field)||typeof value!=='number'||!Number.isSafeInteger(value)||value<1||value>max)throw new BodyReaderInputError();
      return value;
    };
    return {maxBytes:bounded('maxBytes',json?262144:4194304),maxChunks:bounded('maxChunks',16384),timeoutMs:bounded('timeoutMs',60000)};
  }catch{throw new BodyReaderInputError();}
}

async function consume(body:ReadableStream<Uint8Array>|null,rawPolicy:BodyReaderPolicy,signal:AbortSignal|undefined,json:boolean):Promise<unknown> {
  const policy=snapshotPolicy(rawPolicy,json);
  if((body!==null&&!(body instanceof ReadableStream))||(signal!==undefined&&!(signal instanceof AbortSignal)))throw new BodyReaderInputError();
  if(signal?.aborted)throw new BodyReadError('unavailable');
  const deadline=performance.now()+policy.timeoutMs;
  let reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
  try{if(body!==null)reader=ReadableStream.prototype.getReader.call(body) as ReadableStreamDefaultReader<Uint8Array>;}catch{throw new BodyReadError('unavailable');}
  let stopped=false,completed=false;
  let rejectStopped!:(error:BodyReadError)=>void;
  const stopping=new Promise<never>((_resolve,reject)=>{rejectStopped=reject;});
  // A synchronous platform failure may precede the first read race. Always observe rejection.
  void stopping.catch(()=>{});
  const stop=()=>{stopped=true;rejectStopped(new BodyReadError('unavailable'));};
  const timer=setTimeout(stop,policy.timeoutMs);
  signal?.addEventListener('abort',stop,{once:true});
  const ensureLive=()=>{if(stopped||signal?.aborted||performance.now()>=deadline)throw new BodyReadError('unavailable');};
  try{
    const chunks:Uint8Array[]=[];let length=0,count=0;
    ensureLive();
    if(reader){
      for(;;){
        const next=await Promise.race([reader.read(),stopping]);ensureLive();
        if(next.done)break;
        if(!(next.value instanceof Uint8Array))throw new BodyReadError('unavailable');
        if(++count>policy.maxChunks||next.value.byteLength>policy.maxBytes-length)throw new BodyReadError('limit');
        // A producer may reuse its backing buffer at its next pull. Copy before awaiting again.
        const copy=new Uint8Array(next.value.byteLength);copy.set(next.value);chunks.push(copy);length+=copy.byteLength;
      }
    }
    const bytes=new Uint8Array(length);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    ensureLive();
    let result:unknown=bytes;
    if(json){
      try{result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new BodyReadError('invalid-json');}
    }
    ensureLive();completed=true;return result;
  }catch(error){throw error instanceof BodyReadError?error:new BodyReadError('unavailable');}
  finally{
    clearTimeout(timer);signal?.removeEventListener('abort',stop);
    if(reader){
      if(!completed){try{void reader.cancel().catch(()=>{});}catch{/* Cancellation must not replace the bounded failure. */}}
      reader.releaseLock();
    }
  }
}

/** Consumes a same-realm native byte stream, returning a detached aggregate. Null means no bytes. */
export function readBoundedBody(body:ReadableStream<Uint8Array>|null,policy:BodyReaderPolicy,signal?:AbortSignal):Promise<Uint8Array>{
  return consume(body,policy,signal,false) as Promise<Uint8Array>;
}
/** Native fatal UTF-8 / JSON decoding, at most 256 KiB. Validate the unknown DTO in the host. */
export function readBoundedJsonBody(body:ReadableStream<Uint8Array>|null,policy:BodyReaderPolicy,signal?:AbortSignal):Promise<unknown>{
  return consume(body,policy,signal,true);
}
