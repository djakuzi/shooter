import {angle,wallDistance,direction,blocked} from '../../engine/src/geometry.js';
import {BLOCKS,BOUNDS} from './arena.js';
import {idle,RULES} from './rules.js';
import {eyeHeight} from './movement.js';
// Static 1m navigation grid; deterministic BFS, replan at a low rate.
const W=43,H=33,idx=(x,z)=>(z+16)*W+x+21;
const nodes=Array.from({length:W*H},(_,i)=>({x:i%W-21,z:Math.floor(i/W)-16}));
const walkable=nodes.map(p=>!blocked(p.x,p.z,.53,BLOCKS,BOUNDS));
function nearest(x,z){
 let best=-1,d=Infinity;
 for(let i=0;i<nodes.length;i++)if(walkable[i]){
  const n=nodes[i],dd=(x-n.x)**2+(z-n.z)**2;if(dd<d){best=i;d=dd;}
 }
 return best;
}
function route(x,z,tx,tz){
 const start=nearest(x,z),goal=nearest(tx,tz);
 if(start<0||goal<0)return [];
 const prev=new Int32Array(nodes.length).fill(-2);prev[start]=-1;
 const queue=[start];
 for(let k=0;k<queue.length;k++){
  const id=queue[k];if(id===goal)break;
  const p=nodes[id];
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=p.x+dx,nz=p.z+dz;
   if(nx<-21||nx>21||nz<-16||nz>16)continue;
   const next=idx(nx,nz);
   if(!walkable[next]||prev[next]!==-2||blocked(p.x+dx/2,p.z+dz/2,.53,BLOCKS,BOUNDS))continue;
   prev[next]=id;queue.push(next);
  }
 }
 if(prev[goal]===-2)return [];
 const path=[];for(let i=goal;i!==start&&i>=0;i=prev[i])path.push(nodes[i]);
 return path.reverse();
}
const brains=new WeakMap();
export function botInput(s,id='bravo'){
 const p=s.players[id],enemy=s.players[id==='bravo'?'alpha':'bravo'];
 const dx=enemy.x-p.x,dz=enemy.z-p.z,dist=Math.hypot(dx,dz);
 const aim=Math.atan2(dx,dz),pitch=Math.atan2(eyeHeight(enemy)-eyeHeight(p)-.08,Math.max(.1,dist))+Math.sin(s.tick*.045)*.045;
 const visible=wallDistance([p.x,eyeHeight(p),p.z],direction(aim,pitch),BLOCKS)>dist-.45;
 if(s.phase!=='live'){brains.delete(s);return idle(p.yaw);}
 let brain=brains.get(s);
 if(!brain){brain={seen:0,path:[],plan:-100};brains.set(s,brain);}
 brain.seen=visible?brain.seen+1:0;
 const yaw=angle(aim+Math.sin(s.tick*.028)*.055);
 const out={...idle(yaw,pitch),reload:p.ammo===0,fire:visible&&brain.seen>18&&dist<27&&Math.sin(s.tick*.013)>-.15,aim:visible&&dist>12};
 if(visible){out.moveZ=dist>12?.7:dist<6?-.7:0;out.moveX=Math.sin(s.tick*.024)>0?.65:-.65;return out;}
 if(s.tick-brain.plan>42||!brain.path.length){brain.path=route(p.x,p.z,0,0);brain.plan=s.tick;}
 while(brain.path.length&&Math.hypot(brain.path[0].x-p.x,brain.path[0].z-p.z)<.55)brain.path.shift();
 const point=brain.path[0]||{x:0,z:0};
 if(Math.hypot(point.x-p.x,point.z-p.z)<.5)return {...idle(p.yaw),reload:p.ammo<8};
 const desired=Math.atan2(point.x-p.x,point.z-p.z);
 out.yaw=angle(desired);out.pitch=0;out.moveZ=1;out.sprint=true;return out;
}
