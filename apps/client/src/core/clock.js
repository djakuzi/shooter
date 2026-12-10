// Fixed 60Hz simulation clock independent of the display render loop.
export class FixedClock{
 constructor(step,dt=1/60){this.step=step;this.dt=dt;this.last=null;this.acc=0;}
 advance(now){
  if(this.last===null){this.last=now;return 0;}
  const elapsed=Math.max(0,Math.min(.25,(now-this.last)/1000));
  this.last=now;this.acc+=elapsed;
  let n=0;while(this.acc+1e-9>=this.dt){this.step(this.dt);this.acc-=this.dt;n++;}
  return n;
 }
 start(){if(this.timer)return;this.last=performance.now();this.timer=setInterval(()=>this.advance(performance.now()),8);}
 stop(){clearInterval(this.timer);this.timer=null;this.last=null;this.acc=0;}
}
