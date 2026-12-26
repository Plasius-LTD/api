import {it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const require=createRequire(import.meta.url);
const {writeWebPackageMarker}=require('../../scripts/write-web-package-marker.cjs') as {writeWebPackageMarker(root:string):void};
it('generates an idempotent native ESM marker in the selected build directory',()=>{
 const root=mkdtempSync(join(tmpdir(),'api-web-marker-'));
 try{for(let n=0;n<2;n++){writeWebPackageMarker(root);expect(JSON.parse(readFileSync(join(root,'dist/web/package.json'),'utf8'))).toEqual({type:'module'});}}finally{rmSync(root,{recursive:true,force:true});}
});
