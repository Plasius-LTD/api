const {mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
function writeWebPackageMarker(root){
  const directory=join(root,'dist/web');
  mkdirSync(directory,{recursive:true});
  writeFileSync(join(directory,'package.json'),'{"type":"module"}\n');
}
module.exports={writeWebPackageMarker};
if(require.main===module)writeWebPackageMarker(process.cwd());
