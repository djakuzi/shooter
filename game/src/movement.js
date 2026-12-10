import {clamp,moveCircle,blocked} from '../../engine/src/geometry.js';
import {BLOCKS,BOUNDS} from './arena.js';
export const eyeHeight=p=>1.65-(p.crouch||0)*.56;
export const feet=p=>p.y||0;
export const eye=p=>feet(p)+eyeHeight(p);
export function movement(p,i,dt){
 p.yaw=i.yaw;p.pitch=i.pitch;
 p.slide=Math.max(0,(p.slide||0)-dt);p.slideCooldown=Math.max(0,(p.slideCooldown||0)-dt);
 const groundTop=Math.max(0,...BLOCKS.filter(b=>b.walkable&&b.h<=(p.y||0)+.08&&Math.abs(p.x-b.x)<=b.w/2+.24&&Math.abs(p.z-b.z)<=b.d/2+.24).map(b=>b.h));
 const onGround=Math.abs(p.vy||0)<.02&&(p.y||0)<=groundTop+.02;
 if(i.crouch&&!p.crouchHeld&&i.sprint&&onGround&&Math.hypot(p.vx||0,p.vz||0)>5.2&&p.slideCooldown===0){p.slide=.58;p.slideCooldown=1.6;}
 p.crouchHeld=!!i.crouch;
 if(i.jump||i.aim)p.slide=0;
 p.crouch=clamp((p.crouch||0)+((i.crouch||p.slide>0)?1:-1)*dt*7,0,1);
 p.y=p.y||0;p.vy=p.vy||0;p.vx=p.vx||0;p.vz=p.vz||0;
 const support=()=>Math.max(0,...BLOCKS.filter(b=>b.walkable&&b.h<=p.y+.08&&Math.abs(p.x-b.x)<=b.w/2+.24&&Math.abs(p.z-b.z)<=b.d/2+.24).map(b=>b.h));
 const ground=support();
 if(p.y<=ground+.015&&p.vy<=0){p.y=ground;p.vy=0;if(i.jump&&!p.jumpHeld&&p.crouch<.5)p.vy=5.1;}
 p.jumpHeld=!!i.jump;
 if(p.vy!==0||p.y>ground+.015){p.vy-=13*dt;p.y+=p.vy*dt;}
 p.y=Math.max(0,p.y);
 let mx=i.moveX,mz=i.moveZ;
 const n=Math.max(1,Math.hypot(mx,mz));mx/=n;mz/=n;
 const speed=p.crouch>.5?2.45:i.aim?2.7:i.sprint&&!i.fire&&mz>0?7:4.7;
 const tx=(Math.cos(p.yaw)*mx+Math.sin(p.yaw)*mz)*speed,tz=(-Math.sin(p.yaw)*mx+Math.cos(p.yaw)*mz)*speed;
 const blend=1-Math.exp(-dt*(Math.hypot(mx,mz)>.01?15:19));
 if(p.slide>0){const drag=Math.exp(-dt*1.25);p.vx*=drag;p.vz*=drag;}else{p.vx+=(tx-p.vx)*blend;p.vz+=(tz-p.vz)*blend;}
 // Only explicitly walkable solids may be crossed while above their surface.
 const solids=BLOCKS.filter(b=>!b.walkable||b.h>p.y+.065);
 const x=p.x,z=p.z;
 moveCircle(p,p.vx*dt,p.vz*dt,solids,BOUNDS);
 if(Math.abs(p.x-x)<Math.abs(p.vx*dt)*.2)p.vx=0;
 if(Math.abs(p.z-z)<Math.abs(p.vz*dt)*.2)p.vz=0;
 // Catch descending on a platform; the previous feet must have been at/above the top.
 const top=Math.max(0,...BLOCKS.filter(b=>b.walkable&&b.h<=p.y+Math.max(0,-p.vy*dt)+.065&&Math.abs(p.x-b.x)<=b.w/2+.24&&Math.abs(p.z-b.z)<=b.d/2+.24).map(b=>b.h));
 if(p.y<=top&&p.vy<=0){p.y=top;p.vy=0;}
 if(p.y===0&&p.vy<0)p.vy=0;
}
