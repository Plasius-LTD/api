import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright-core';
const result=await build({stdin:{contents:"export * from '@plasius/api/json-objects';",resolveDir:process.cwd()},bundle:true,platform:'browser',format:'esm',write:false,minify:true,target:'es2022',metafile:true});
const code=result.outputFiles[0].contents;
if(Object.keys(result.metafile.inputs).some(path=>/node:|conditionalRecords|ioredis|@azure\//.test(path)))throw Error('Browser JSON entry includes a server dependency.');
const server=createServer((request,response)=>{response.setHeader('Cache-Control','no-store');response.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; object-src 'none'");if(request.url==='/entry.mjs'){response.setHeader('Content-Type','text/javascript');response.end(code);}else if(request.url==='/'){response.setHeader('Content-Type','text/html');response.end('<!doctype html><title>Owned JSON qualification fixture</title>');}else response.writeHead(404).end();});
server.maxConnections=8;server.requestTimeout=5000;server.headersTimeout=5000;
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const engine=process.env.BROWSER_ENGINE==='webkit'?webkit:chromium;
let browser;
try{
 browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.CHROMIUM??(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/chromium')}:{})});
 const context=await browser.newContext(),page=await context.newPage();let external=0;page.on('request',r=>{if(new URL(r.url()).hostname!=='127.0.0.1')external++;});await page.goto(`http://127.0.0.1:${server.address().port}/`);
 const checks=await page.evaluate(async()=>{
  const api=await import('/entry.mjs'),policy={maxBytes:65536,maxDepth:12,maxNodes:12000,maxArrayLength:512,maxObjectKeys:128,maxKeyLength:128,maxStringLength:2048},checks=[];
  const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label);};
  check(typeof Buffer==='undefined'&&typeof process==='undefined','native browser without Node globals');
  check(api.isBoundedJsonObject('{"a":[null,true,1,"word"]}',policy),'ordinary nested JSON');
  for(const value of ['é','🌲','\ud800','\udfff']){const raw='{"a":"'+value+'"}',size=new Blob([raw]).size;check(api.isBoundedJsonObject(raw,{...policy,maxBytes:size})&&!api.isBoundedJsonObject(raw,{...policy,maxBytes:size-1}),'exact UTF8 byte boundary');}
  check(!api.isBoundedJsonObject('{"constructor":1}',policy)&&!api.isBoundedJsonObject('{"a":{"__proto__":1}}',policy),'unsafe key rejection');
  check(!api.isBoundedJsonObject('[]',policy)&&!api.isBoundedJsonObject('{"a":1e999}',policy),'object-only finite data');
  check(!api.isBoundedJsonObject('{"a":[1,2]}',{...policy,maxNodes:3}),'structural budget');
  let failed=false;try{api.isBoundedJsonObject('{}',{...policy,maxDepth:0});}catch(error){failed=error instanceof api.JsonObjectInputError&&error.message==='Invalid JSON object budget.';}check(failed,'fixed public policy error');
  return checks;
 });
 if(external!==0)throw Error('External browser request.');console.log(JSON.stringify({browser:engine===webkit?'WebKit':'Chromium',checks,passed:checks.length,bundledBytes:code.length,externalRequests:external,nodeDependencies:0,fixtureOnly:true}));
 await context.close();
}finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
