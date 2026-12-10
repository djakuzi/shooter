import {angle,clamp,direction,moveCircle,rayBox,wallDistance} from '../../engine/src/geometry.js';
import {BLOCKS,BOUNDS,SPAWNS,RELAY} from './arena.js';
import {WEAPONS,primary,weaponOf} from './weapons.js';
import {movement,eye} from './movement.js';
import {RewindHistory} from './rewind.js';
const histories=new WeakMap();
export const RULES=Object.freeze({tick:1/60,round:60,activate:12,capture:5,win:3,mag:12,reload:1.55,cadence:.21,eye:1.65,pulseCooldown:14,pulseRange:20});
export const IDS=['alpha','bravo'];
export function idle(yaw=0,pitch=0){return {moveX:0,moveZ:0,yaw,pitch,fire:false,reload:false,sprint:false,jump:false,crouch:false,aim:false,pulse:false,slot:0,loadout:'carbine',seq:0,epoch:0,viewTick:-1};}
export function parseInput(v){
 if(!v||typeof v!=='object'||!['moveX','moveZ','yaw','pitch'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k])))return null;
 return {moveX:clamp(v.moveX,-1,1),moveZ:clamp(v.moveZ,-1,1),yaw:angle(v.yaw),pitch:clamp(v.pitch,-1.45,1.45),
 ...Object.fromEntries(['fire','reload','sprint','jump','crouch','aim','pulse'].map(k=>[k,v[k]===true])),
 slot:v.slot===2?2:v.slot===1?1:0,loadout:primary(v.loadout),seq:Number.isSafeInteger(v.seq)&&v.seq>=0?v.seq:0,epoch:Number.isSafeInteger(v.epoch)&&v.epoch>=0?v.epoch:0,viewTick:Number.isSafeInteger(v.viewTick)&&v.viewTick>=0?v.viewTick:-1};
}
function actor(id,i,loadout='carbine'){return {id,...SPAWNS[i],y:0,vx:0,vz:0,vy:0,crouch:0,jumpHeld:false,crouchHeld:false,slide:0,slideCooldown:0,pitch:0,hp:100,primary:loadout,weapon:loadout,ammo:WEAPONS[loadout].mag,magazines:{carbine:WEAPONS.carbine.mag,breaker:WEAPONS.breaker.mag,pistol:WEAPONS.pistol.mag},cooldown:0,reload:0,relay:0,pulse:0,pulseHeld:false,aim:false,recoil:0,ack:0};}
export function newMatch(epoch=1){return {epoch,tick:0,round:1,phase:'countdown',phaseLeft:2.5,time:RULES.round,score:{alpha:0,bravo:0},stats:Object.fromEntries(IDS.map(id=>[id,{shots:0,hits:0,damage:0,kills:0,captures:0}])),ledger:[],players:Object.fromEntries(IDS.map((id,i)=>[id,actor(id,i)])),winner:null,reason:'',eventId:0,events:[]};}
function emit(s,e){s.events.push({id:++s.eventId,...e});if(s.events.length>24)s.events.shift();}
function finish(s,winner,reason){s.winner=winner;s.reason=reason;if(winner){s.score[winner]++;if(reason==='elimination')s.stats[winner].kills++;if(reason==='relay secured')s.stats[winner].captures++;}s.ledger.push({round:s.round,winner,reason});if(s.ledger.length>12)s.ledger.shift();s.phase=winner&&s.score[winner]>=RULES.win?'finished':'intermission';s.phaseLeft=3;emit(s,{type:'round',winner,reason});}
function beginRound(s){if(s.winner)s.round++;s.players=Object.fromEntries(IDS.map((id,i)=>[id,actor(id,i,s.players[id].primary)]));s.phase='countdown';s.phaseLeft=2.5;s.time=RULES.round;s.winner=null;s.reason='';emit(s,{type:'reset'});}
function switchWeapon(p,id){
 if(p.weapon===id)return;
 p.magazines[p.weapon]=p.ammo;p.weapon=id;p.ammo=p.magazines[id];p.reload=0;p.cooldown=Math.max(.22,p.cooldown);
}
function advance(p,i,dt){
 movement(p,i,dt);p.aim=i.aim;p.ack=Math.max(p.ack,i.seq);
 p.recoil=Math.max(0,p.recoil-dt*.24);
 p.cooldown=Math.max(0,p.cooldown-dt);p.pulse=Math.max(0,p.pulse-dt);
 if(i.slot)switchWeapon(p,i.slot===2?'pistol':p.primary);
 const w=weaponOf(p);
 if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(p.reload===0)p.ammo=w.mag;}
 if(i.reload&&p.ammo<w.mag&&p.reload===0)p.reload=w.reload;
}
function noise(tick,pellet,axis){const x=Math.sin(tick*127.1+pellet*311.7+axis*74.7)*43758.5453;return (x-Math.floor(x))*2-1;}
function shoot(s,p,i,history){
 if(!i.fire||p.cooldown>0||p.reload>0)return [];
 const w=weaponOf(p);
 if(p.ammo===0){p.reload=w.reload;return [];}
 p.ammo--;p.cooldown=w.cadence;s.stats[p.id].shots++;
 const shotPitch=p.pitch+p.recoil;
 const o=[p.x,eye(p),p.z],hits=[];
 const spread=w.spread*(i.aim?.5:1)*(1+Math.hypot(p.vx,p.vz)*.11)*(p.y>.08&&Math.abs(p.vy)>.1?2:1)*(p.slide>0?1.8:1);
 let end=o,target=null,damage=0;
 for(let pellet=0;pellet<w.pellets;pellet++){
  const d=direction(p.yaw+(pellet===0?0:noise(s.tick,pellet,0)*spread)+(w.pellets===1?noise(s.tick,0,0)*spread:0),shotPitch+noise(s.tick,pellet,1)*spread);
  let range=Math.min(w.range,wallDistance(o,d,BLOCKS)),victim=null,amount=0;
  for(const other of Object.values(s.players)){
   if(other.id===p.id||other.hp<=0)continue;
   const pose=history.target(s,other.id,i.viewTick);
   const y=pose.y||0,shrink=pose.crouch*.56;
   const body=rayBox(o,d,[pose.x-.42,y+.12,pose.z-.42],[pose.x+.42,y+1.48-shrink,pose.z+.42]);
   const head=rayBox(o,d,[pose.x-.30,y+1.48-shrink,pose.z-.30],[pose.x+.30,y+1.98-shrink,pose.z+.30]);
   const dist=Math.min(body,head);
   if(dist<range){range=dist;victim=other.id;amount=head<=body?w.head:w.damage;if(w.pellets>1)amount=Math.max(1,Math.round(amount*(1-.5*dist/w.range)));}
  }
  if(pellet===0)end=o.map((v,j)=>v+d[j]*range);
  if(victim){hits.push({target:victim,damage:amount});target=victim;damage+=amount;}
 }
 if(target){s.stats[p.id].hits++;s.stats[p.id].damage+=Math.min(s.players[target].hp,damage);}
 p.recoil=Math.min(.14,p.recoil+w.kick*(i.aim?.72:1));
 emit(s,{type:'shot',player:p.id,weapon:p.weapon,from:o,to:end,target,damage});
 return hits;
}
function pulse(s,p,i){
 if(i.pulse&&!p.pulseHeld&&p.pulse===0){
  p.pulse=RULES.pulseCooldown;
  const other=s.players[p.id==='alpha'?'bravo':'alpha'],dx=other.x-p.x,dz=other.z-p.z,dist=Math.hypot(dx,dz);
  // Eight world-space sectors, no exact position or through-wall outline.
  const sector=dist<=RULES.pulseRange?((Math.round(Math.atan2(dx,dz)/(Math.PI/4))+8)%8):-1;
  emit(s,{type:'pulse',player:p.id,sector});
 }
 p.pulseHeld=i.pulse;
}
export function step(s,inputs={},dt=RULES.tick){
 if(s.phase==='finished')return;
 let history=histories.get(s);if(!history){history=new RewindHistory();histories.set(s,history);}
 history.record(s); // Capture the exact published pose before advancing the tick.
 s.tick++;
 if(s.phase!=='live'){
  if(s.phase==='countdown')for(const id of IDS){
   const p=s.players[id],i=parseInput(inputs[id]);
   if(i){if(i.loadout!==p.primary){p.primary=i.loadout;switchWeapon(p,p.primary);}p.ack=Math.max(p.ack,i.seq);}
  }
  s.phaseLeft-=dt;
  if(s.phaseLeft<=0){if(s.phase==='countdown'){s.phase='live';s.phaseLeft=0;}else beginRound(s);}
  return;
 }
 const validated={};
 for(const id of IDS){const p=s.players[id],i=parseInput(inputs[id])||{...idle(p.yaw,p.pitch),loadout:p.primary};validated[id]=i;advance(p,i,dt);pulse(s,p,i);}
 const a=s.players.alpha,b=s.players.bravo,distance=Math.hypot(a.x-b.x,a.z-b.z);
 if(distance<.86&&Math.abs(a.y-b.y)<1){
  const dx=distance>.001?(a.x-b.x)/distance:1,dz=distance>.001?(a.z-b.z)/distance:0,shift=(.86-distance)/2;
  moveCircle(a,dx*shift,dz*shift,BLOCKS.filter(q=>!q.walkable||q.h>a.y+.065),BOUNDS);
  moveCircle(b,-dx*shift,-dz*shift,BLOCKS.filter(q=>!q.walkable||q.h>b.y+.065),BOUNDS);
 }
 const hits=IDS.flatMap(id=>shoot(s,s.players[id],validated[id],history));
 for(const h of hits)s.players[h.target].hp=Math.max(0,s.players[h.target].hp-h.damage);
 if(!a.hp||!b.hp){finish(s,a.hp?'alpha':b.hp?'bravo':null,'elimination');return;}
 s.time=Math.max(0,s.time-dt);
 if(RULES.round-s.time>=RULES.activate){
  const inside=p=>Math.hypot(p.x-RELAY.x,p.z-RELAY.z)<=RELAY.r&&p.y<.5;
  const aa=inside(a),bb=inside(b);
  if(aa!==bb){const p=aa?a:b;p.relay=Math.min(RULES.capture,p.relay+dt);if(p.relay>=RULES.capture-1e-6){finish(s,p.id,'relay secured');return;}}
 }
 if(s.time<=0){const winner=a.hp!==b.hp?(a.hp>b.hp?a.id:b.id):Math.abs(a.relay-b.relay)>1e-6?(a.relay>b.relay?a.id:b.id):null;finish(s,winner,'time limit');}
}
export const snapshot=s=>structuredClone(s);
