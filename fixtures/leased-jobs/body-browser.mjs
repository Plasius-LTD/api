import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const entry=readFileSync(new URL(import.meta.resolve('@plasius/api/body-reader')));
const requests=[],server=createServer((request,response)=>{
 requests.push(request.url);response.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'");
 if(request.method!=='GET'){response.writeHead(405).end();return;}
 if(request.url==='/'){response.setHeader('Content-Type','text/html');response.end('<!doctype html><title>Native stream qualification</title><script type="module" src="/fixture.mjs"></script>');}
 else if(request.url==='/fixture.mjs'){response.setHeader('Content-Type','text/javascript');response.end("import * as api from '/bodyReader.js';globalThis.bodyApi=api;");}
 else if(request.url==='/bodyReader.js'){response.setHeader('Content-Type','text/javascript');response.end(entry);}
 else response.writeHead(404).end();
});
server.maxConnections=4;server.requestTimeout=5000;server.headersTimeout=5000;
let browser;
try{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 browser=await chromium.launch({executablePath:process.env.CHROMIUM??(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/chromium'),headless:true});
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>Boolean(globalThis.bodyApi),{},{timeout:10000});
 const result=await page.evaluate(async()=>{
  const api=globalThis.bodyApi,policy={maxBytes:32,maxChunks:4,timeoutMs:500};
  const value=await api.readBoundedJsonBody(new Response('{"native":true}').body,policy);
  const bytes=await api.readBoundedBody(new Response('é').body,{...policy,maxBytes:2});
  const controller=new AbortController();let cancelled=0;const stream=new ReadableStream({cancel(){cancelled++;return new Promise(()=>{});}}),pending=api.readBoundedBody(stream,policy,controller.signal);controller.abort();let error;
  try{await pending;}catch(value){error={name:value.name,code:value.code,message:value.message};}
  let limit;try{await api.readBoundedBody(new Response('é').body,{...policy,maxBytes:1});}catch(value){limit=value.code;}
  return {value,bytes:[...bytes],cancelled,locked:stream.locked,error,limit};
 });
 assert.deepEqual(result,{value:{native:true},bytes:[195,169],cancelled:1,locked:false,error:{name:'BodyReadError',code:'unavailable',message:'Body unavailable.'},limit:'limit'});
 assert(requests.every(path=>['/','/fixture.mjs','/bodyReader.js','/favicon.ico'].includes(path)));
 console.log(JSON.stringify({browser:'Chromium',nativeEsm:true,streamBoundsAndAbort:'passed',entryBytes:entry.length,externalModuleRequests:0,fixtureOnly:true}));
}finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
