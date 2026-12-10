import {angle,clamp,direction,rayBox,wallDistance} from '../../engine/src/geometry.js';
import {moveBody} from '../../engine/src/physics.js';
import {BLOCKS,BOUNDS,SPAWNS,RELAY} from './arena.js';
import {moveActor,eyeHeight,BODY} from './movement.js';
import {WEAPONS,PRIMARY,weaponFor,spreadOffset} from './weapons.js';
export const RULES=Object.freeze({tick:1/60,round:60,activate:12,capture:5,win:3,mag:WEAPONS.carbine.mag,reload:WEAPONS.carbine.reload,cadence:WEAPONS.carbine.cadence,eye:BODY.eye,pulseCooldown:14,pulseDuration:1.8,pulseRange:18});
export const IDS=['alpha','bravo'];
export function idle(yaw=0,pitch=0){return {moveX:0,moveZ:0,yaw,pitch,fire:false,reload:false,sprint:false,jump:false,crouch:false,aim:false,pulse:false,slot:0,loadout:'carbine'};}
export function parseInput(v){
 if(!v||typeof v!=='object'||!['moveX','moveZ','yaw','pitch'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k])))return null;
 return {moveX:clamp(v.moveX,-1,1),moveZ:clamp(v.moveZ,-1,1),yaw:angle(v.yaw),pitch:clamp(v.pitch,-1.45,1.45),fire:v.fire===true,reload:v.reload===true,sprint:v.sprint===true,jump:v.jump===true,crouch:v.crouch===true,aim:v.aim===true,pulse:v.pulse===true,slot:[1,2].includes(v.slot)?v.slot:0,loadout:PRIMARY.includes(v.loadout)?v.loadout:'carbine'};
}
function actor(id,i,primary='carbine'){
 return {id,...SPAWNS[i],y:0,vx:0,vy:0,vz:0,grounded:true,crouched:false,aiming:false,sprinting:false,jumpHeld:false,pitch:0,hp:100,primary,weapon:primary,ammo:WEAPONS[primary].mag,magazines:{carbine:WEAPONS.carbine.mag,shotgun:WEAPONS.shotgun.mag,pistol:WEAPONS.pistol.mag},cooldown:0,reload:0,switchLeft:0,recoil:0,shots:0,relay:0,pulseCooldown:0,pulseLeft:0,pulseBearing:null,pulseHeld:false};
}
export function newMatch(epoch=1){
 return {epoch,tick:0,round:1,phase:'countdown',phaseLeft:2.5,time:RULES.round,score:{alpha:0,bravo:0},players:Object.fromEntries(IDS.map((id,i)=>[id,actor(id,i)])),ack:0,winner:null,reason:'',eventId:0,events:[]};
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
 s.players=Object.fromEntries(IDS.map((id,i)=>[id,actor(id,i,s.players[id].primary)]));
 s.phase='countdown';s.phaseLeft=2.5;s.time=RULES.round;s.winner=null;s.reason='';
 emit(s,{type:'reset'});
}
function advance(p,i,dt){
 moveActor(p,i,dt);
 p.cooldown=Math.max(0,p.cooldown-dt);p.recoil=Math.max(0,p.recoil-dt*.24);
 p.switchLeft=Math.max(0,p.switchLeft-dt);
 const next=i.slot===1?p.primary:i.slot===2?'pistol':p.weapon;
 if(next!==p.weapon&&p.switchLeft===0){
  p.magazines[p.weapon]=p.ammo;p.weapon=next;p.ammo=p.magazines[next];p.reload=0;p.recoil=0;p.switchLeft=.28;
 }
 const w=weaponFor(p);
 if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(p.reload===0)p.ammo=w.mag;}
 if(i.reload&&p.ammo<w.mag&&p.reload===0&&p.switchLeft===0)p.reload=w.reload;
 p.pulseCooldown=Math.max(0,p.pulseCooldown-dt);p.pulseLeft=Math.max(0,p.pulseLeft-dt);
 if(p.pulseLeft===0)p.pulseBearing=null;
}
function pulse(s,p,i){
 if(i.pulse&&!p.pulseHeld&&p.pulseCooldown===0){
  const other=s.players[p.id==='alpha'?'bravo':'alpha'],dx=other.x-p.x,dz=other.z-p.z;
  p.pulseCooldown=RULES.pulseCooldown;p.pulseLeft=RULES.pulseDuration;
  p.pulseBearing=Math.hypot(dx,dz)<=RULES.pulseRange?Math.round(Math.atan2(dx,dz)/(Math.PI/4)):null;
  emit(s,{type:'pulse',player:p.id});
 }
 p.pulseHeld=i.pulse;
}
function shotRay(s,p,o,d,range){
 let hit=Math.min(range,wallDistance(o,d,BLOCKS)),target=null,headshot=false;
 for(const other of Object.values(s.players)){
  if(other.id===p.id||other.hp<=0)continue;
  const h=other.crouched?BODY.crouchHeight:BODY.height,neck=h-.50;
  const body=rayBox(o,d,[other.x-.42,other.y+.12,other.z-.42],[other.x+.42,other.y+neck,other.z+.42]);
  const head=rayBox(o,d,[other.x-.30,other.y+neck,other.z-.30],[other.x+.30,other.y+h,other.z+.30]);
  const dist=Math.min(body,head);
  if(dist<hit){hit=dist;target=other.id;headshot=head<=body;}
 }
 return {target,headshot,to:o.map((v,j)=>v+d[j]*hit)};
}
function shoot(s,p,i){
 if(!i.fire||p.cooldown>0||p.reload>0||p.switchLeft>0||p.sprinting)return null;
 const w=weaponFor(p);
 if(p.ammo===0){p.reload=w.reload;return null;}
 p.ammo--;p.cooldown=w.cadence;
 const o=[p.x,eyeHeight(p),p.z],moving=Math.hypot(p.vx,p.vz)/7.2;
 const spread=w.spread*(p.aiming?.40:1)*(p.crouched?.78:1)+moving*.025+(!p.grounded?.035:0);
 let target=null,damage=0,headshot=false,to=null;
 for(let pellet=0;pellet<w.pellets;pellet++){
  const [dx,dy]=pellet===0&&w.pellets===1&&p.shots===0&&moving<.01?[0,0]:spreadOffset(s.tick+p.shots*31+(p.id==='bravo'?7919:0),pellet,spread);
  const d=direction(p.yaw+dx,clamp(p.pitch+p.recoil+dy,-1.45,1.45));
  const result=shotRay(s,p,o,d,w.range);
  if(!to)to=result.to;
  if(result.target){target=result.target;damage+=result.headshot?w.head:w.body;headshot||=result.headshot;}
 }
 p.shots++;p.recoil=Math.min(.09,p.recoil+w.recoil);
 emit(s,{type:'shot',player:p.id,weapon:p.weapon,from:o,to,target,damage,headshot});
 return target?{target,damage}:null;
}
export function step(s,inputs={},dt=RULES.tick){
 if(s.phase==='finished')return;
 s.tick++;
 if(s.phase!=='live'){
  if(s.phase==='countdown'&&s.round===1){
   for(const id of IDS){
    const p=s.players[id],i=parseInput(inputs[id]);
    if(i&&p.primary!==i.loadout){p.primary=i.loadout;p.weapon=i.loadout;p.ammo=WEAPONS[i.loadout].mag;}
   }
  }
  s.phaseLeft-=dt;
  if(s.phaseLeft<=0){if(s.phase==='countdown'){s.phase='live';s.phaseLeft=0;}else beginRound(s);}
  return;
 }
 const validated={};
 for(const id of IDS){
  const p=s.players[id],i=parseInput(inputs[id])||idle(p.yaw,p.pitch);
  validated[id]=i;advance(p,i,dt);
 }
 const a=s.players.alpha,b=s.players.bravo,distance=Math.hypot(a.x-b.x,a.z-b.z);
 if(distance<.86&&Math.abs(a.y-b.y)<1.2){
  const dx=distance>.001?(a.x-b.x)/distance:1,dz=distance>.001?(a.z-b.z)/distance:0,shift=(.86-distance)/2;
  moveBody(a,dx*shift,dz*shift,0,BLOCKS,BOUNDS);moveBody(b,-dx*shift,-dz*shift,0,BLOCKS,BOUNDS);
 }
 for(const id of IDS)pulse(s,s.players[id],validated[id]);
 const hits=IDS.map(id=>shoot(s,s.players[id],validated[id])).filter(Boolean);
 for(const h of hits)s.players[h.target].hp=Math.max(0,s.players[h.target].hp-h.damage);
 if(!a.hp||!b.hp){finish(s,a.hp?'alpha':b.hp?'bravo':null,'elimination');return;}
 s.time=Math.max(0,s.time-dt);
 if(RULES.round-s.time>=RULES.activate){
  const inside=p=>p.y<1&&Math.hypot(p.x-RELAY.x,p.z-RELAY.z)<=RELAY.r;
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
