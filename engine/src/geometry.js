export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const angle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
export function direction(yaw,pitch=0){
  return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
}
export function rayBox(origin,dir,min,max){
  let near=0,far=Infinity;
  for(let i=0;i<3;i++){
    if(Math.abs(dir[i])<1e-8){if(origin[i]<min[i]||origin[i]>max[i])return Infinity;continue;}
    const a=(min[i]-origin[i])/dir[i],b=(max[i]-origin[i])/dir[i];
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
    if(near>far)return Infinity;
  }
  return near;
}
export function wallDistance(origin,dir,blocks){
  let hit=Infinity;
  for(const b of blocks){
    hit=Math.min(hit,rayBox(origin,dir,[b.x-b.w/2,b.base||0,b.z-b.d/2],[b.x+b.w/2,(b.base||0)+b.h,b.z+b.d/2]));
  }
  return hit;
}
export function blocked(x,z,r,blocks,bounds){
  if(Math.abs(x)>bounds.x-r||Math.abs(z)>bounds.z-r)return true;
  return blocks.some(b=>{
    if(b.base>=4.5)return false; // roof above reachable head height
    const dx=x-clamp(x,b.x-b.w/2,b.x+b.w/2);
    const dz=z-clamp(z,b.z-b.d/2,b.z+b.d/2);
    return dx*dx+dz*dz<r*r;
  });
}
export function moveCircle(p,dx,dz,blocks,bounds,r=.43){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));
  for(let i=0;i<steps;i++){
    const x=p.x+dx/steps,z=p.z+dz/steps;
    if(!blocked(x,p.z,r,blocks,bounds))p.x=x;
    if(!blocked(p.x,z,r,blocks,bounds))p.z=z;
  }
}
