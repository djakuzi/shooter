import {clamp,blocked} from './geometry.js';
const overlap=(x,z,r,b)=>{
 const dx=x-clamp(x,b.x-b.w/2,b.x+b.w/2),dz=z-clamp(z,b.z-b.d/2,b.z+b.d/2);
 return dx*dx+dz*dz<r*r;
};
export function supportHeight(x,z,ceiling,blocks,r=.44){
 let h=0;
 for(const b of blocks)if(b.h<=ceiling+.001&&b.h>h&&overlap(x,z,r,b))h=b.h;
 return h;
}
// Ground-anchored solids only; no ceilings or overhangs in v0.2.
export function moveBody(p,dx,dz,dy,blocks,bounds,r=.43){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz,dy)/.12));
 for(let k=0;k<n;k++){
  const move=(x,z)=>{
   if(Math.abs(x)>bounds.x-r||Math.abs(z)>bounds.z-r)return;
   const solids=blocks.filter(b=>b.h>p.y+.02);
   if(!blocked(x,z,r,solids,bounds)){p.x=x;p.z=z;return;}
   if(!p.grounded)return;
   const touching=solids.filter(b=>overlap(x,z,r,b));
   const top=Math.max(0,...touching.map(b=>b.h));
   if(top>p.y+.02&&top-p.y<=.31){p.y=top;p.x=x;p.z=z;}
  };
  move(p.x+dx/n,p.z);move(p.x,p.z+dz/n);
  const next=p.y+dy/n;
  if(dy<=0){
   const top=supportHeight(p.x,p.z,p.y+.02,blocks);
   if(next<=top){p.y=top;p.vy=0;p.grounded=true;}
   else{p.y=next;p.grounded=false;}
  }else{p.y=next;p.grounded=false;}
 }
}
