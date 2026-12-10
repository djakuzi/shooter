import {angle,clamp,direction,moveCircle,rayBox,wallDistance} from '../../engine/src/geometry.js';
import {BLOCKS,BOUNDS,SPAWNS,RELAY} from './arena.js';

export const RULES=Object.freeze({tick:1/60,round:60,activate:12,capture:5,win:3,mag:6,reload:1.35,cadence:.30,eye:1.65});
export const IDS=['alpha','bravo'];
export function idle(yaw=0,pitch=0){return {moveX:0,moveZ:0,yaw,pitch,fire:false,reload:false,sprint:false};}
export function parseInput(v){
 if(!v||typeof v!=='object'||!['moveX','moveZ','yaw','pitch'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k])))return null;
 return {moveX:clamp(v.moveX,-1,1),moveZ:clamp(v.moveZ,-1,1),yaw:angle(v.yaw),pitch:clamp(v.pitch,-1.45,1.45),fire:v.fire===true,reload:v.reload===true,sprint:v.sprint===true};
}
function actor(id,i){return {id,...SPAWNS[i],pitch:0,hp:100,ammo:RULES.mag,cooldown:0,reload:0,relay:0};}
export function newMatch(){
 return {tick:0,round:1,phase:'countdown',phaseLeft:2.5,time:RULES.round,score:{alpha:0,bravo:0},players:Object.fromEntries(IDS.map((id,i)=>[id,actor(id,i)])),winner:null,reason:'',eventId:0,events:[]};
}
function emit(s,e){s.events.push({id:++s.eventId,...e});if(s.events.length>20)s.events.shift();}
function finish(s,winner,reason){
 s.winner=winner;s.reason=reason;
 if(winner)s.score[winner]++;
 s.phase=winner&&s.score[winner]>=RULES.win?'finished':'intermission';s.phaseLeft=3;
 emit(s,{type:'round',winner,reason});
}
function beginRound(s){
 if(s.winner)s.round++;
 s.players=Object.fromEntries(IDS.map((id,i)=>[id,actor(id,i)]));
 s.phase='countdown';s.phaseLeft=2.5;s.time=RULES.round;s.winner=null;s.reason='';
 emit(s,{type:'reset'});
}
function advance(p,i,dt){
 p.yaw=i.yaw;p.pitch=i.pitch;
 p.cooldown=Math.max(0,p.cooldown-dt);
 if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(p.reload===0)p.ammo=RULES.mag;}
 if(i.reload&&p.ammo<RULES.mag&&p.reload===0)p.reload=RULES.reload;
 let mx=i.moveX,mz=i.moveZ;
 const n=Math.max(1,Math.hypot(mx,mz));mx/=n;mz/=n;
 const speed=i.sprint&&!i.fire?7.2:4.7;
 const dx=(Math.cos(p.yaw)*mx+Math.sin(p.yaw)*mz)*speed*dt;
 const dz=(-Math.sin(p.yaw)*mx+Math.cos(p.yaw)*mz)*speed*dt;
 moveCircle(p,dx,dz,BLOCKS,BOUNDS);
}
function shoot(s,p,i){
 if(!i.fire||p.cooldown>0||p.reload>0)return null;
 if(p.ammo===0){p.reload=RULES.reload;return null;}
 p.ammo--;p.cooldown=RULES.cadence;
 const o=[p.x,RULES.eye,p.z],d=direction(p.yaw,p.pitch);
 let range=Math.min(70,wallDistance(o,d,BLOCKS)),target=null,damage=0;
 for(const other of Object.values(s.players)){
  if(other.id===p.id||other.hp<=0)continue;
  const body=rayBox(o,d,[other.x-.42,0.12,other.z-.42],[other.x+.42,1.48,other.z+.42]);
  const head=rayBox(o,d,[other.x-.30,1.48,other.z-.30],[other.x+.30,1.98,other.z+.30]);
  const dist=Math.min(body,head);
  if(dist<range){range=dist;target=other.id;damage=head<=body?40:25;}
 }
 emit(s,{type:'shot',player:p.id,from:o,to:o.map((v,j)=>v+d[j]*range),target,damage});
 return target?{target,damage}:null;
}
export function step(s,inputs={},dt=RULES.tick){
 if(s.phase==='finished')return;
 s.tick++;
 if(s.phase!=='live'){
  s.phaseLeft-=dt;
  if(s.phaseLeft<=0){if(s.phase==='countdown'){s.phase='live';s.phaseLeft=0;}else beginRound(s);}
  return;
 }
 const validated={};
 for(const id of IDS){
  const p=s.players[id],i=parseInput(inputs[id])||idle(p.yaw,p.pitch);
  validated[id]=i;advance(p,i,dt);
 }
 // Resolve player overlap without allowing wall penetration.
 const a=s.players.alpha,b=s.players.bravo;
 const distance=Math.hypot(a.x-b.x,a.z-b.z);
 if(distance<.86){
  const dx=distance>.001?(a.x-b.x)/distance:1,dz=distance>.001?(a.z-b.z)/distance:0;
  const shift=(.86-distance)/2;
  moveCircle(a,dx*shift,dz*shift,BLOCKS,BOUNDS);moveCircle(b,-dx*shift,-dz*shift,BLOCKS,BOUNDS);
 }
 const hits=IDS.map(id=>shoot(s,s.players[id],validated[id])).filter(Boolean);
 for(const h of hits)s.players[h.target].hp=Math.max(0,s.players[h.target].hp-h.damage);
 if(!a.hp||!b.hp){finish(s,a.hp? 'alpha':b.hp?'bravo':null,'elimination');return;}
 s.time=Math.max(0,s.time-dt);
 if(RULES.round-s.time>=RULES.activate){
  const inside=p=>Math.hypot(p.x-RELAY.x,p.z-RELAY.z)<=RELAY.r;
  const aa=inside(a),bb=inside(b);
  if(aa!==bb){
   const p=aa?a:b;p.relay=Math.min(RULES.capture,p.relay+dt);
   if(p.relay>=RULES.capture-1e-6){finish(s,p.id,'relay secured');return;}
  }
 }
 if(s.time<=0){
  const winner=a.hp!==b.hp?(a.hp>b.hp?a.id:b.id):Math.abs(a.relay-b.relay)>1e-6?(a.relay>b.relay?a.id:b.id):null;
  finish(s,winner,'time limit');
 }
}
export function snapshot(s){return structuredClone(s);}
