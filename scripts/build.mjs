import { cp, mkdir, rm } from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const p of ['index.html','apps/client/src','game/src','engine/src']){
  await mkdir('dist/'+p.substring(0,p.lastIndexOf('/')+1),{recursive:true});
  await cp(p,'dist/'+p,{recursive:true});
}
console.log('Static site built: dist/');
