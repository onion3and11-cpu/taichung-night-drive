export class GameLoop{
 constructor(step,render){this.step=step;this.render=render;this.accumulator=0;this.last=null;this.running=false;this.paused=true;this.fps=60;this.scale=1;this.handle=null;this.frame=this.frame.bind(this)}
 start(){if(this.running)return;this.running=true;this.last=null;this.accumulator=0;this.handle=requestAnimationFrame(this.frame)}
 stop(){this.running=false;if(this.handle!==null)globalThis.cancelAnimationFrame?.(this.handle);this.handle=null;this.last=null;this.accumulator=0}
 frame(now){if(!this.running)return;this.handle=null;const dt=this.last===null?0:Math.min(.15,Math.max(0,(now-this.last)/1000));this.last=now;if(dt>0)this.fps+=(1/dt-this.fps)*.03;if(!this.paused){this.accumulator+=dt*this.scale;let steps=0;while(!this.paused&&this.running&&this.accumulator>=1/60&&steps++<9){this.accumulator-=1/60;this.step(1/60)}}else this.accumulator=0;if(this.running)this.render(dt,this.paused?1:Math.max(0,Math.min(1,this.accumulator*60)));if(this.running)this.handle=requestAnimationFrame(this.frame)}
}
