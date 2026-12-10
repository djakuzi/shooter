export class FixedClock{
 constructor(step,dt=1/60){this.step=step;this.dt=dt;this.acc=0;this.last=null;}
 advance(now){
  if(this.last===null){this.last=now;return 0;}
  this.acc+=Math.max(0,Math.min(.25,(now-this.last)/1000));this.last=now;
  let n=0;while(this.acc+1e-9>=this.dt){this.step(this.dt);this.acc-=this.dt;n++;}
  return n;
 }
 start(){this.last=null;this.timer=setInterval(()=>this.advance(performance.now()),8);}
 stop(){clearInterval(this.timer);this.last=null;this.acc=0;}
}
