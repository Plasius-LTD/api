import {readBoundedBody,readBoundedJsonBody,BodyReadError,BodyReaderInputError,type BodyReaderPolicy} from '@plasius/api/body-reader';
import common = require('@plasius/api/body-reader');
const policy:BodyReaderPolicy={maxBytes:1024,maxChunks:16,timeoutMs:1000};
const bytes:Uint8Array=await readBoundedBody(new Response('text').body,policy);
const other:Uint8Array=await common.readBoundedBody(null,policy,new AbortController().signal);
const dto:unknown=await readBoundedJsonBody(new Response('{}').body,policy);
const code:'limit'|'unavailable'|'invalid-json'=new BodyReadError('limit').code;
void bytes;void other;void dto;void code;void new BodyReaderInputError();
