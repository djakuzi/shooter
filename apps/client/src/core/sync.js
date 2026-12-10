import {angle} from '../../../../engine/src/geometry.js';
import {moveActor} from '../../../../game/src/movement.js';
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>({...b,x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),yaw:a.yaw+angle(b.yaw-a.yaw)*t,pitch:lerp(a.pitch,b.pitch,t)});
export class ClientSync{
 constructor(id='bravo'){this.id=id;this.reset();}
 reset(){this.pending=[];this.predicted=null;this.rendered=null;this.snapshots=[];this.seq=0;this.epoch=0;this.round=0;this.phase='';}
 receive(s,now){
  const fresh=this.epoch!==s.epoch;
  const reset=fresh||this.round!==s.round||this.phase!==s.phase;
  if(fresh){this.reset();this.epoch=s.epoch;}
  if(reset){this.pending=[];this.snapshots=[];this.rendered=null;}
  this.round=s.round;this.phase=s.phase;
  this.pending=this.pending.filter(p=>p.seq>s.ack);
  this.predicted={...s.players[this.id]};
  if(s.phase==='live')for(const p of this.pending)moveActor(this.predicted,p,1/60);
  this.snapshots.push({state:s,now});if(this.snapshots.length>8)this.snapshots.shift();
 }
 input(i,s,send){
  const packet={...i,seq:++this.seq,epoch:s.epoch,round:s.round};
  if(send(packet)&&s.phase==='live'&&this.predicted){
   this.pending.push(packet);if(this.pending.length>120)this.pending.shift();
   moveActor(this.predicted,packet,1/60);
  }
  return packet;
 }
 present(s,now,dt){
  if(!this.predicted)return s;
  if(!this.rendered||Math.hypot(this.predicted.x-this.rendered.x,this.predicted.y-this.rendered.y,this.predicted.z-this.rendered.z)>2.0)this.rendered={...this.predicted};
  else this.rendered=mix(this.rendered,this.predicted,1-Math.exp(-dt*38));
  const other=this.id==='alpha'?'bravo':'alpha',target=now-100;
  let a=this.snapshots[0],b=this.snapshots[this.snapshots.length-1];
  for(let i=1;i<this.snapshots.length;i++)if(this.snapshots[i].now>=target){a=this.snapshots[i-1];b=this.snapshots[i];break;}
  let remote=s.players[other];
  if(a&&b&&b.now>a.now)remote=mix(a.state.players[other],b.state.players[other],Math.max(0,Math.min(1,(target-a.now)/(b.now-a.now))));
  return {...s,players:{...s.players,[other]:remote,[this.id]:{...s.players[this.id],x:this.rendered.x,y:this.rendered.y,z:this.rendered.z,vx:this.predicted.vx,vz:this.predicted.vz,crouched:this.predicted.crouched,sprinting:this.predicted.sprinting,aiming:this.predicted.aiming}}};
 }
}
