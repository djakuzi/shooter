// Short host-owned position history. No client-supplied hit or damage is trusted.
export const MAX_REWIND=12;
export class RewindHistory{
 constructor(){this.frames=[];this.epoch=null;this.round=null;}
 record(s){
  if(this.epoch!==s.epoch||this.round!==s.round||this.phase!==s.phase){this.frames=[];this.epoch=s.epoch;this.round=s.round;this.phase=s.phase;}
  this.frames.push({tick:s.tick,players:Object.fromEntries(Object.entries(s.players).map(([id,p])=>[id,{x:p.x,y:p.y,z:p.z,crouch:p.crouch,hp:p.hp}]))});
  if(this.frames.length>MAX_REWIND+2)this.frames.shift();
 }
 target(s,id,tick){
  if(!Number.isSafeInteger(tick)||tick<0||tick>=s.tick||this.epoch!==s.epoch||this.round!==s.round||this.phase!==s.phase)return s.players[id];
  const bounded=Math.max(s.tick-MAX_REWIND,tick);
  const frame=this.frames.find(f=>f.tick>=bounded);
  const historic=frame?.players[id];return historic&&historic.hp>0?historic:s.players[id];
 }
}
