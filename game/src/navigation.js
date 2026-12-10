import {blocked} from '../../engine/src/geometry.js';
import {BLOCKS,BOUNDS} from './arena.js';
const stride=1.2,cols=Math.floor(BOUNDS.x*2/stride),rows=Math.floor(BOUNDS.z*2/stride);
const point=id=>({x:(id%cols+.5)*stride-BOUNDS.x,z:(Math.floor(id/cols)+.5)*stride-BOUNDS.z});
const valid=new Uint8Array(cols*rows);
for(let id=0;id<valid.length;id++){const p=point(id);valid[id]=!blocked(p.x,p.z,.60,BLOCKS,BOUNDS);}
function nearest(x,z){
 let best=-1,dist=Infinity;
 for(let id=0;id<valid.length;id++)if(valid[id]){const p=point(id),d=(p.x-x)**2+(p.z-z)**2;if(d<dist){dist=d;best=id;}}
 return best;
}
export function findRoute(from,to){
 const start=nearest(from.x,from.z),goal=nearest(to.x,to.z);
 if(start<0||goal<0)return [];
 const previous=new Int32Array(valid.length);previous.fill(-1);previous[start]=start;
 const queue=[start];
 for(let k=0;k<queue.length;k++){
  const id=queue[k];if(id===goal)break;
  const x=id%cols,z=Math.floor(id/cols);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz;
   if(nx<0||nx>=cols||nz<0||nz>=rows)continue;
   const next=nz*cols+nx;
   if(!valid[next]||previous[next]>=0)continue;
   const a=point(id),b=point(next);
   if(blocked((a.x+b.x)/2,(a.z+b.z)/2,.55,BLOCKS,BOUNDS))continue;
   previous[next]=id;queue.push(next);
  }
 }
 if(previous[goal]<0)return [];
 const result=[];
 for(let at=goal;at!==start;at=previous[at])result.push(point(at));
 return result.reverse();
}
