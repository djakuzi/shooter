import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
async function scan(dir){
 for(const e of await readdir(dir,{withFileTypes:true})){
  const p=dir+'/'+e.name;
  if(e.isDirectory()) await scan(p);
  else if(/\.(m?js)$/.test(p)){
   const r=spawnSync(process.execPath,['--check',p],{stdio:'inherit'});
   if(r.status!==0) process.exit(1);
  }
 }
}
for(const p of ['apps/client/src','game/src','engine/src','tests','scripts']) await scan(p);
