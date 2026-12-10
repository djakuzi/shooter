import {angle,clamp} from '../../../../engine/src/geometry.js';
import {idle} from '../../../../game/src/rules.js';
export class Input{
 constructor(canvas){
  this.canvas=canvas;this.keys=new Set();this.yaw=0;this.pitch=0;this.sensitivity=.0022;this.fire=false;this.lockedAt=0;this.aim=false;this.seq=0;this.fireUntil=0;this.loadout='carbine';this.edges={};
  this.abort=new AbortController();const options={signal:this.abort.signal};
  document.addEventListener('keydown',e=>{
   if(!this.locked)return;
   if(!e.repeat&&['Space','KeyQ','Digit1','Digit2'].includes(e.code))this.edges[e.code]=performance.now()+180;
   if(['KeyW','KeyA','KeyS','KeyD','KeyR','ShiftLeft','ShiftRight','Space','ControlLeft','ControlRight','KeyQ','Digit1','Digit2'].includes(e.code)){e.preventDefault();this.keys.add(e.code);}
  },options);
  document.addEventListener('keyup',e=>this.keys.delete(e.code),options);
  document.addEventListener('mousemove',e=>{
   if(!this.locked||performance.now()-this.lockedAt<150||Math.abs(e.movementX)>300||Math.abs(e.movementY)>300)return;
   this.yaw=angle(this.yaw+e.movementX*this.sensitivity*(this.aim?.65:1));
   this.pitch=clamp(this.pitch-e.movementY*this.sensitivity*(this.aim?.65:1),-1.45,1.45);
  },options);
  document.addEventListener('mousedown',e=>{if(this.locked&&e.button===0){this.fire=true;this.fireUntil=performance.now()+75;}if(this.locked&&e.button===2)this.aim=true;},options);
  document.addEventListener('mouseup',e=>{if(e.button===0)this.fire=false;if(e.button===2)this.aim=false;},options);
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),options);
  document.addEventListener('pointerlockchange',()=>{this.clear();if(this.locked)this.lockedAt=performance.now();},options);
  window.addEventListener('blur',()=>this.clear(),options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clear();},options);
 }
 get locked(){return document.pointerLockElement===this.canvas;}
 clear(){this.keys.clear();this.edges={};this.fire=false;this.aim=false;this.fireUntil=0;}
 setAim(yaw,pitch=0){this.yaw=yaw;this.pitch=pitch;this.clear();}
 request(){return this.canvas.requestPointerLock();}
 release(){if(this.locked)document.exitPointerLock();this.clear();}
 read(){
  const v={...idle(this.yaw,this.pitch),loadout:this.loadout,seq:this.seq};if(!this.locked)return v;
  const k=this.keys,held=key=>k.has(key)||(this.edges[key]||0)>performance.now();
  return {...v,moveX:Number(k.has('KeyD'))-Number(k.has('KeyA')),moveZ:Number(k.has('KeyW'))-Number(k.has('KeyS')),sprint:k.has('ShiftLeft')||k.has('ShiftRight'),reload:k.has('KeyR'),fire:this.fire||performance.now()<this.fireUntil,jump:held('Space'),crouch:k.has('ControlLeft')||k.has('ControlRight'),aim:this.aim,pulse:held('KeyQ'),slot:held('Digit2')?2:held('Digit1')?1:0};
 }
 dispose(){this.release();this.abort.abort();}
}
