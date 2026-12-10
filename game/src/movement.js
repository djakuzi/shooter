import {clamp} from '../../engine/src/geometry.js';
import {moveBody} from '../../engine/src/physics.js';
import {BLOCKS,BOUNDS} from './arena.js';
export const BODY=Object.freeze({radius:.43,eye:1.65,crouchEye:1.02,height:1.98,crouchHeight:1.26,jump:5.7,gravity:14.5});
export function moveActor(p,i,dt){
 p.yaw=i.yaw;p.pitch=i.pitch;
 p.crouched=i.crouch===true;
 p.aiming=i.aim===true;
 p.sprinting=i.sprint&&!i.fire&&!p.crouched&&!p.aiming&&i.moveZ>.1;
 const n=Math.max(1,Math.hypot(i.moveX,i.moveZ)),mx=i.moveX/n,mz=i.moveZ/n;
 const speed=p.crouched?2.45:p.aiming?2.85:p.sprinting?7.2:4.7;
 const tx=(Math.cos(p.yaw)*mx+Math.sin(p.yaw)*mz)*speed;
 const tz=(-Math.sin(p.yaw)*mx+Math.cos(p.yaw)*mz)*speed;
 const a=1-Math.exp(-dt*(p.grounded?(Math.hypot(mx,mz)>.01?14:20):3.5));
 p.vx+=(tx-p.vx)*a;p.vz+=(tz-p.vz)*a;
 if(i.jump&&!p.jumpHeld&&p.grounded&&!p.crouched){p.vy=BODY.jump;p.grounded=false;}
 p.jumpHeld=i.jump;
 p.vy-=BODY.gravity*dt;
 const x=p.x,z=p.z;
 moveBody(p,p.vx*dt,p.vz*dt,p.vy*dt,BLOCKS,BOUNDS,BODY.radius);
 if(Math.abs(p.x-x)<.00001&&Math.abs(tx)>.01)p.vx=0;
 if(Math.abs(p.z-z)<.00001&&Math.abs(tz)>.01)p.vz=0;
 p.y=clamp(p.y,0,9);
 return p;
}
export const eyeHeight=p=>p.y+(p.crouched?BODY.crouchEye:BODY.eye);
