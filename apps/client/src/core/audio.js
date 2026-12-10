export class GameAudio{
 constructor(){this.ctx=null;this.enabled=true;}
 unlock(){
  try{if(!this.ctx)this.ctx=new AudioContext();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{}
 }
 tone(freq,duration,volume,type='sine',end=freq){
  if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
  const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);
  g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
  o.connect(g).connect(c.destination);o.start();o.stop(t+duration);
 }
 shot(local){this.tone(local?115:70,.11,local?.14:.05,'sawtooth',28);this.tone(470,.045,.045,'triangle',60);}
 hit(){this.tone(960,.09,.055,'sine',520);}
 round(win){this.tone(win?420:140,.35,.08,'triangle',win?720:65);}
}
