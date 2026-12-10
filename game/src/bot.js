import {angle,wallDistance,direction} from '../../engine/src/geometry.js';
import {BLOCKS} from './arena.js';
import {eye} from './movement.js';
import {idle,RULES} from './rules.js';
export function botInput(s,id='bravo'){
 const p=s.players[id],enemy=s.players[id==='bravo'?'alpha':'bravo'];
 const dx=enemy.x-p.x,dz=enemy.z-p.z,dist=Math.hypot(dx,dz);
 const aim=Math.atan2(dx,dz),pitch=Math.atan2(eye(enemy)-eye(p),Math.max(1,dist))-.04+Math.sin(s.tick*.045)*.055;
 const visible=wallDistance([p.x,eye(p),p.z],direction(aim,pitch),BLOCKS)>dist-.45;
 if(s.phase!=='live')return idle(p.yaw);
 const yaw=angle(aim+Math.sin(s.tick*.028)*.045);
 const out={...idle(yaw,pitch),reload:p.ammo===0,fire:visible&&dist<27&&Math.sin(s.tick*.013)>-.15,aim:visible&&dist>10,pulse:!visible&&s.tick%840===0};
 let tx,tz;
 if(visible){tx=enemy.x;tz=enemy.z;out.moveZ=dist>12?.7:dist<6?-.7:0;out.moveX=Math.sin(s.tick*.024)>.0?.65:-.65;return out;}
 // Head for the relay via alternating clear side lanes when blocked.
 tx=0;tz=0;
 if(Math.abs(p.x)>10){tx=Math.sign(p.x)*10;tz=0;}
 const desired=Math.atan2(tx-p.x,tz-p.z);
 let route=desired;
 for(const off of [0,.6,-.6,1.2,-1.2,1.9,-1.9,Math.PI]){
  const cand=desired+off;
  if(wallDistance([p.x,.7,p.z],direction(cand),BLOCKS)>2.0){route=cand;break;}
 }
 out.moveZ=Math.cos(route-yaw);out.moveX=Math.sin(route-yaw);
 return out;
}
