export class GameAudio{
 constructor(){this.ctx=null;this.enabled=true;this.volume=.65;this.noiseBuffer=null;}
 unlock(){
  try{
   if(!this.ctx){
    this.ctx=new AudioContext();const c=this.ctx,buf=c.createBuffer(1,c.sampleRate,c.sampleRate),a=buf.getChannelData(0);
    let n=0;for(let i=0;i<a.length;i++){n=(n*.7+(Math.random()*2-1)*.3);a[i]=n;}this.noiseBuffer=buf;
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  }catch{}
 }
 get ready(){return this.enabled&&this.ctx?.state==='running'&&this.volume>0;}
 out(node,pan){const c=this.ctx;if(typeof c.createStereoPanner==='function'){const p=c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));node.connect(p).connect(c.destination);}else node.connect(c.destination);}
 tone(freq,duration,volume,type='sine',end=freq,pan=0){
  if(!this.ready)return;
  const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);
  g.gain.setValueAtTime(Math.max(.001,volume*this.volume),t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
  o.connect(g);this.out(g,pan);o.start();o.stop(t+duration);
 }
 noise(duration,volume,freq,pan=0){
  if(!this.ready)return;
  const c=this.ctx,t=c.currentTime,s=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();
  s.buffer=this.noiseBuffer;filter.type='lowpass';filter.frequency.value=freq;g.gain.setValueAtTime(Math.max(.001,volume*this.volume),t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
  s.connect(filter).connect(g);this.out(g,pan);s.start(t,Math.random()*.4);s.stop(t+duration);
 }
 shot(local,type,from,listener){
  const dx=from[0]-listener.x,dz=from[2]-listener.z,distance=Math.hypot(dx,dz),pan=local?0:Math.sin(Math.atan2(dx,dz)-listener.yaw);
  const a=local?1:Math.max(.09,1-distance/45)*.55,heavy=type==='breaker';
  this.noise(heavy?.24:.13,a*.65,heavy?1500:2600,pan);this.tone(heavy?82:125,heavy?.21:.11,a*.18,'triangle',28,pan);
  this.tone(500,.045,a*.045,'sawtooth',70,pan);
 }
 hit(){this.tone(960,.09,.055,'sine',520);}
 round(win){this.tone(win?420:140,.35,.08,'triangle',win?720:65);}
 pulse(local){this.tone(local?310:180,.28,.11,'sine',local?720:95);this.tone(local?620:270,.16,.055,'triangle',local?980:130);}
 reload(){this.noise(.12,.20,2000);this.tone(270,.13,.06,'triangle',90);}
 footstep(){this.noise(.10,.10,420);}
 remoteStep(enemy,listener){const dx=enemy.x-listener.x,dz=enemy.z-listener.z,d=Math.hypot(dx,dz);if(d>15)return;const pan=Math.sin(Math.atan2(dx,dz)-listener.yaw);this.noise(.13,Math.max(.01,(1-d/15)*.15)*(enemy.crouch>.5?.45:1),380,pan);}
}
