import {movement} from '../../../../game/src/movement.js';
import {angle} from '../../../../engine/src/geometry.js';
const keys=['x','y','z','vx','vy','vz','crouch','slide','slideCooldown'];
export class Prediction{
 constructor(){this.reset();}
 reset(){this.local=null;this.pending=[];this.history=[];this.round=null;this.phase=null;this.tick=-1;this.viewTick=-1;this.offset={x:0,y:0,z:0};this.renderAt=null;}
 receive(s,id,now){
  if(s.tick<this.tick||s.round!==this.round||(s.phase==='countdown'&&this.phase!=='countdown'))this.reset();
  this.round=s.round;this.phase=s.phase;this.tick=s.tick;
  const before=this.local?{...this.local}:null;
  this.local={...s.players[id]};
  this.pending=this.pending.filter(e=>e.i.seq>this.local.ack);
  if(s.phase==='live')for(const e of this.pending)movement(this.local,e.i,e.dt);
  else this.pending=[];
  if(before&&s.phase==='live'){
   const delta=Math.hypot(before.x-this.local.x,before.y-this.local.y,before.z-this.local.z);
   if(delta<.65){for(const k of ['x','y','z'])this.offset[k]+=before[k]-this.local[k];const length=Math.hypot(this.offset.x,this.offset.y,this.offset.z);if(length>.65)for(const k of ['x','y','z'])this.offset[k]*=.65/length;}else this.offset={x:0,y:0,z:0};
  }
  this.history.push({s,now});
  if(this.history.length>8)this.history.shift();
 }
 predict(i,dt){
  if(!this.local||this.phase!=='live')return;
  this.pending.push({i,dt});if(this.pending.length>120)this.pending.shift();
  movement(this.local,i,dt);
 }
 render(s,id,now){
  const copy={...s,players:{...s.players}};
  if(this.local&&this.phase==='live'){
   copy.players[id]={...s.players[id]};
   for(const k of keys)copy.players[id][k]=this.local[k];
   const decay=Math.exp(-Math.max(0,Math.min(100,now-(this.renderAt??now)))/90);
   for(const k of ['x','y','z']){this.offset[k]*=decay;copy.players[id][k]+=this.offset[k];}
  }
  this.renderAt=now;this.viewTick=s.tick;
  const other=id==='alpha'?'bravo':'alpha',target=now-100;
  let a=this.history[0],b=this.history.at(-1);
  for(let n=1;n<this.history.length;n++){if(this.history[n].now>=target){a=this.history[n-1];b=this.history[n];break;}}
  if(a&&b&&a!==b&&a.s.round===b.s.round){
   const t=Math.max(0,Math.min(1,(target-a.now)/Math.max(1,b.now-a.now)));
   this.viewTick=Math.round(a.s.tick+(b.s.tick-a.s.tick)*t);
   const p=a.s.players[other],q=b.s.players[other],out={...q};
   for(const k of keys)out[k]=p[k]+(q[k]-p[k])*t;
   out.yaw=p.yaw+angle(q.yaw-p.yaw)*t;out.pitch=p.pitch+(q.pitch-p.pitch)*t;
   copy.players[other]=out;
  }
  return copy;
 }
}
