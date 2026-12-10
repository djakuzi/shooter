import {angle,wallDistance,direction} from '../../engine/src/geometry.js';
import {BLOCKS,RELAY} from './arena.js';
import {eye} from './movement.js';
import {idle} from './rules.js';
import {findRoute} from './navigation.js';
const memory=new WeakMap();
const profiles={recruit:{reaction:32,wobble:.09,turn:.065,fireGate:.30},operator:{reaction:12,wobble:.035,turn:.10,fireGate:-.18},veteran:{reaction:7,wobble:.017,turn:.15,fireGate:-.62}};
export function botInput(s,id='bravo',difficulty='operator'){
 const profile=profiles[difficulty]||profiles.operator;
 const p=s.players[id],enemy=s.players[id==='bravo'?'alpha':'bravo'];
 if(s.phase!=='live'){memory.delete(s);return idle(p.yaw);}
 let ai=memory.get(s);
 if(!ai||ai.round!==s.round){ai={round:s.round,path:[],lastRoute:-100,lastSeen:null,visibleTicks:0,yaw:p.yaw,pitch:0};memory.set(s,ai);}
 const dx=enemy.x-p.x,dz=enemy.z-p.z,dist=Math.hypot(dx,dz);
 const bearing=Math.atan2(dx,dz),pitch=Math.atan2(eye(enemy)-eye(p),Math.max(1,dist));
 const visible=wallDistance([p.x,eye(p),p.z],direction(bearing,pitch),BLOCKS)>dist-.42;
 if(visible){ai.visibleTicks++;ai.lastSeen={x:enemy.x,z:enemy.z,tick:s.tick};}else ai.visibleTicks=0;
 const goal=visible?{x:enemy.x,z:enemy.z}:s.time>48&&ai.lastSeen&&s.tick-ai.lastSeen.tick<180?ai.lastSeen:RELAY;
 if(s.tick-ai.lastRoute>30||!ai.path.length){ai.path=findRoute(p,goal);ai.lastRoute=s.tick;}
 while(ai.path.length&&Math.hypot(ai.path[0].x-p.x,ai.path[0].z-p.z)<.75)ai.path.shift();
 const route=ai.path[0]||goal,routeYaw=Math.atan2(route.x-p.x,route.z-p.z);
 const desired=visible?bearing+Math.sin(s.tick*.039)*profile.wobble:routeYaw;
 ai.yaw=angle(ai.yaw+Math.max(-profile.turn,Math.min(profile.turn,angle(desired-ai.yaw))));
 ai.pitch+=( (visible?pitch-.055+Math.sin(s.tick*.052)*.04:0)-ai.pitch)*.13;
 const aligned=Math.abs(angle(bearing-ai.yaw))<.09;
 const out={...idle(ai.yaw,ai.pitch),reload:p.ammo===0||(!visible&&p.ammo<4),fire:visible&&aligned&&ai.visibleTicks>profile.reaction&&dist<27&&Math.sin(s.tick*.012)>profile.fireGate,aim:visible&&dist>10,pulse:!visible&&s.tick%840===0};
 if(visible){
  out.moveZ=dist>12?.7:dist<6?-.65:0;out.moveX=Math.sin(s.tick*.024)>0?.6:-.6;
 }else if(Math.hypot(goal.x-p.x,goal.z-p.z)>.65){
  out.moveZ=Math.cos(routeYaw-ai.yaw);out.moveX=Math.sin(routeYaw-ai.yaw);
 }
 return out;
}
