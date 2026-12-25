import {COUNTY_PLAY} from '../data/counties.mjs';
import {distance,fits,clamp} from '../core.mjs';
import {waterAt} from '../data/west.mjs';
import {ITEMS} from '../simulation.mjs';
// Small things to do in each of the 22 counties. They share a few mechanics: hit the moment, tap fast, run a course,
// pick things up, watch, dodge, float, or throw six dice.
const RANK=[[r=>r[4]===6,'六紅',6000],[r=>r[4]===4&&r[1]===2,'狀元插金花',5000],[r=>r[4]===5,'五紅',4000],[r=>[1,2,3,5,6].some(n=>r[n]>=5),'五子登科',3200],[r=>r[4]===4,'狀元',2400],[r=>[1,2,3,4,5,6].every(n=>r[n]===1),'對堂',1600],[r=>r[4]===3,'三紅',1000],[r=>[1,2,3,5,6].some(n=>r[n]===4),'四進',700],[r=>r[4]===2,'二舉',400],[r=>r[4]===1,'一秀',200],[()=>true,'什麼都沒有',50]];
export const rank=d=>{const r=[0,0,0,0,0,0,0];for(const n of d)r[n]++;const[,name,pay]=RANK.find(q=>q[0](r));return{name,pay}};
// The stall stands behind the ring, with a post at each corner of the little yard.
export const local=(d,side,back)=>({x:d.x+Math.cos(d.yaw)*side-Math.sin(d.yaw)*back,z:d.z-Math.sin(d.yaw)*side-Math.cos(d.yaw)*back});
export const POSTS=[[-4.3,3.6],[4.3,3.6],[-4.3,-3.0],[4.3,-3.0]];
const stallBoxes=d=>{const out=[],q=Math.abs(Math.sin(d.yaw)),k=Math.abs(Math.cos(d.yaw)),box=(side,back,w,l,h)=>{const p=local(d,side,back);out.push({x:p.x,z:p.z,w:w*k+l*q,d:w*q+l*k,h,camera:false,sight:h>1.3?undefined:false,layer:'prop'})};for(const s of [-1.1,-.37,.37,1.1])box(s,3.05,.74,.9,1.05);for(const[s,b]of POSTS)box(s,b,.16,.16,3.4);return out};
export class Counties{
 constructor(game,saved){this.game=game;const B=game.boxes;if(B.insert&&!B.yards){B.yards=true;B.insert(COUNTY_PLAY.filter(d=>Number.isFinite(d.x)).flatMap(stallBoxes))}this.done=new Set(Array.isArray(saved?.done)?saved.done.filter(id=>COUNTY_PLAY.some(d=>d.id===id)):[]);this.best=saved?.best&&typeof saved.best==='object'?Object.fromEntries(Object.entries(saved.best).filter(([k,v])=>Number.isFinite(v))):{};this.now=null;this.bangs=[];this.shells=[]}
 serialize(){return{done:[...this.done],best:this.best}}
 get list(){return COUNTY_PLAY.filter(d=>Number.isFinite(d.x))}
 offers(){return this.now?[]:this.list.map(d=>({kind:'county',x:d.x,z:d.z,mark:d.county[0]==='臺'?d.county[1]:d.county[0],color:this.done.has(d.id)?'#8fb7a3':'#f0a86a',name:d.county+'：'+d.title,play:d.id}))}
 near(){const p=this.game.player;return p.swim||p.chute||p.height>1.2?null:this.list.find(d=>distance(d,p)<(p.vehicle?6:3.2))||null}
 prompt(){const g=this.game,n=this.now;if(n)return n.d.verb&&n.t>.4?n.d.verb:n.kind==='race'||n.kind==='collect'||n.kind==='swim'?null:'離開';const d=this.near();if(!d||g.street.missions.active)return null;if(g.specialActors.alert.level)return'先甩開警方';return(g.player.vehicle?'先下車 · ':'')+d.title}
 interact(){const g=this.game,p=g.player;if(this.now){if(['race','collect','swim','balloon','dodge'].includes(this.now.kind))return false;this.press();return true}const d=this.near();if(!d||g.street.missions.active)return false;if(g.specialActors.alert.level){g.emit('toast','先甩開警方。');return true}if(p.vehicle&&!(d.mode==='bike'&&g.activeVehicle()?.type==='bike')){g.emit('toast','先下車。');return true}this.start(d);return true}
 start(d){const g=this.game,p=g.player,n=this.now={d,kind:d.kind,t:0,score:0,miss:0,round:0,k:0,shown:0,phase:0,speed:1,zone:.5,wide:.2,last:-9,from:{x:p.x,z:p.z},time:null,dice:null};p.speed=0;g.emit('mission-start','',{title:d.title,sub:d.county});g.emit('toast',d.host);
  if(d.kind==='timing'||d.kind==='lantern')this.aim();
  if(d.kind==='race'||d.kind==='swim'){n.points=d.kind==='swim'?this.lake(d):this.course(d);n.i=0;let L=0,a=d;for(const q of n.points){L+=distance(a,q);a=q}n.time=Math.round(d.kind==='swim'?L/1.35+22:d.mode==='bike'?L/7.2+16:d.load?L/2.5+18:L/3.5+16);n.total=n.time;if(d.load)p.load=true}
  if(d.kind==='collect'){n.things=this.scatter(d);n.time=d.time;if(d.night&&g.time>=6&&g.time<18.5){n.clock=g.time;g.time=21.5}}
  if(d.kind==='mash'){n.time=d.time;n.k=.18}
  if(d.kind==='dodge'){n.time=d.time;n.next=2.2;g.time=g.time>=18||g.time<5?g.time:20.5}
  if(d.kind==='fireworks'){n.time=d.time;n.next=1;if(g.time>=5.5&&g.time<18.6)g.time=20.6}
  if(d.kind==='sunrise'){n.clock=g.time;g.time=4.9;n.time=22}
  if(d.kind==='show'){n.time=d.lines.length*4.2+1.2;n.line=-1}
  if(d.kind==='balloon'){n.time=170;const v=g.street.craft.list.find(v=>v.model==='balloon');n.balloon=v;if(v&&(v.burnt||v.loose||distance(v,v.home)>60))g.street.craft.reset(v)}}
 // Where the marker has to be caught; a little harder each time.
 aim(){const n=this.now,g=this.game;n.zone=.22+g.random()*.56;n.wide=Math.max(.11,.25-n.round*.022);n.speed=(.62+n.round*.075)*(n.d.fast||1);n.lit=0}
 get bar(){const n=this.now;return n?.5-.5*Math.cos(n.phase*Math.PI*2):0}
 press(){const g=this.game,n=this.now;if(!n||n.t-n.last<(n.kind==='mash'?.085:.16))return;n.last=n.t;if(n.kind==='show'||n.kind==='sunrise'||n.kind==='fireworks'){this.leave();return}
  if(n.kind==='dice'){if(n.dice&&n.roll>0)return;n.dice=Array.from({length:6},()=>1+Math.floor(g.random()*6));n.roll=1.15;g.emit('dice','');return}
  if(n.kind==='mash'){n.k=Math.min(1,n.k+1/n.d.power);n.hits=(n.hits||0)+1;if(n.hits%3===0)g.emit('rustle','');if(n.k>=1)this.finish(true,1);return}
  if(n.hold>0)return;const off=Math.abs(this.bar-n.zone),good=off<n.wide/2;n.hold=.55;n.ok=good;n.perfect=good&&off<n.wide/6;n.round++;if(good){n.score+=n.perfect?1.5:1;n.shown=0;if(n.kind==='lantern')g.street.journey.act({act:'lantern'});g.emit('good','')}else{n.miss++;g.emit('bad','')}}
 course(d){const g=this.game,G=g.trafficManager.graph,all=(G.nodesNear?G.nodesNear(d,d.step*3.4):G.nodes).filter(q=>!(q.h>0)&&!waterAt(q.x,q.z)&&Math.abs(q.h||0)<.2),out=[];let a=d,turn=null;const used=new Set();for(let i=0;i<d.n;i++){const back=i>=d.n-2,list=all.filter(q=>!used.has(q)&&distance(q,a)>d.step*.45&&distance(q,a)<d.step*1.9);if(!list.length)break;const score=q=>{const y=Math.atan2(q.x-a.x,q.z-a.z);return Math.abs(distance(q,a)-d.step)/d.step+(turn===null?0:Math.abs(Math.atan2(Math.sin(y-turn),Math.cos(y-turn)))*.35)+(back?distance(q,d)/d.step*.5:0)};const q=list.sort((x,y)=>score(x)-score(y))[0];turn=Math.atan2(q.x-a.x,q.z-a.z)+(i?0:0);used.add(q);out.push({x:q.x,z:q.z});a=q}out.push({x:d.x,z:d.z});return out}
 lake(d){const out=[],ok=q=>waterAt(q.x,q.z);let a=null;for(let r=8;r<240&&!a;r+=6)for(let i=0;i<24&&!a;i++){const q={x:d.x+Math.sin(i*.2618)*r,z:d.z+Math.cos(i*.2618)*r};if(ok(q)&&ok({x:q.x+Math.sin(i*.2618)*16,z:q.z+Math.cos(i*.2618)*16}))a={x:q.x+Math.sin(i*.2618)*10,z:q.z+Math.cos(i*.2618)*10,y:i*.2618}}if(!a)return[{x:d.x,z:d.z}];out.push(a);let y=a.y;for(let i=1;i<d.n;i++){const list=[0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6].map(k=>({x:a.x+Math.sin(y+k)*d.step,z:a.z+Math.cos(y+k)*d.step,y:y+k*.6})).filter(ok);if(!list.length)break;a=list[i%2&&list[1]?1:0];y=a.y;out.push(a)}out.push(out[0]);return out}
 scatter(d){const g=this.game,out=[];for(let t=0;t<700&&out.length<d.n;t++){const a=g.random()*6.28,r=5+Math.sqrt(g.random())*d.r,q={x:d.x+Math.sin(a)*r,z:d.z+Math.cos(a)*r,got:false,s:g.random()};if(waterAt(q.x,q.z)||!fits(q.x,q.z,0,'foot',g.boxes,.5)||out.some(o=>distance(o,q)<3.4)||g.boxes.decks?.under(q.x,q.z,1))continue;out.push(q)}return out}
 leave(){const g=this.game,n=this.now;if(!n)return;this.end();g.emit('toast','先這樣，隨時可以再來。')}
 end(){const g=this.game,n=this.now;this.now=null;g.player.load=false;if(n?.clock!==undefined&&n.kind==='collect')g.time=n.clock;this.bangs.length=0}
 finish(ok,share=1,note=''){const g=this.game,p=g.player,n=this.now,d=n.d;this.end();if(!ok){g.emit('mission-fail','',{reason:note||'差一點',title:d.title});return}
  const first=!this.done.has(d.id),pay=Math.round((n.pay??d.pay)*share*(first?2:1)/10)*10;this.done.add(d.id);p.money+=pay;const got=first&&g.bag?.add(d.food,2),score=Math.round(share*100);this.best[d.id]=Math.max(this.best[d.id]||0,score);const all=this.done.size===COUNTY_PLAY.length&&first;if(all)p.money+=50000;
  g.emit('mission-pass','',{title:all?'二十二縣市玩透透':d.title,reward:pay+(all?50000:0),note:(note||d.done)+(got?'　帶走 '+ITEMS[d.food].name+' ×'+got:'')});g.emit('save','')}
 step(dt){const g=this.game,p=g.player,n=this.now;this.fly(dt);if(!n)return;if(g.dead||g.metro?.active){this.end();return}n.t+=dt;const d=n.d,far=distance(p,d);if(n.time!==null&&n.kind!=='race')n.time=Math.max(0,n.time-dt);n.shown+=dt;
  const stay=['timing','lantern','mash','dice','show','sunrise','fireworks'].includes(n.kind);if(stay&&(far>9||p.vehicle)){this.leave();return}if(g.specialActors.alert.level&&n.kind!=='balloon'){this.end();g.emit('toast','警察來了，活動先停。');return}
  if(n.kind==='timing'||n.kind==='lantern'){if(n.hold>0){n.hold-=dt;if(n.hold<=0){if(n.round>=d.rounds){const s=n.score/d.rounds;this.finish(s>=.5,clamp(s,.5,1.5),s>=.5?'':'再練一下，節奏就對了');return}this.aim()}}else n.phase+=dt*n.speed;n.k+=(n.score/d.rounds-n.k)*(1-Math.exp(-dt*3))}
  else if(n.kind==='mash'){n.k=Math.max(0,n.k-dt*(.07+n.k*.06));if(n.time<=0)this.finish(false,0,'手沒力了')}
  else if(n.kind==='dice'){if(n.roll>0&&(n.roll-=dt)<=0){const r=rank(n.dice);n.result=r;n.show=2.2}if(n.show>0&&(n.show-=dt)<=0){n.pay=n.result.pay/2;const good=n.result.pay>=200;this.finish(true,good?1:.5,n.result.name+'！'+(n.result.pay>=2400?'整桌的人都站起來了。':good?'':'下一輪運氣會來。'))}}
  else if(n.kind==='race'||n.kind==='swim'){if(n.kind==='race')n.time=Math.max(0,n.time-dt);const q=n.points[n.i];if(d.mode==='bike'&&!p.vehicle&&n.t>25&&far>30)p.boost=Math.max(p.boost||0,0);if(distance(p,q)<(n.kind==='swim'?5.5:d.mode==='bike'?9:6.5)){n.i++;g.emit('checkpoint','');if(n.i>=n.points.length){this.finish(true,1+Math.min(.5,n.time/n.total));return}}if(n.time<=0)this.finish(false,0,'時間到了');else if(p.vehicle&&d.mode!=='bike'){this.finish(false,0,'說好用跑的')}else if(p.vehicle&&g.activeVehicle()?.type!=='bike')this.finish(false,0,'四個輪子不算')}
  else if(n.kind==='collect'){for(const q of n.things)if(!q.got&&distance(q,p)<1.5&&!p.vehicle){q.got=true;n.score++;g.emit('good','')}n.k=n.score/n.things.length;if(n.score>=n.things.length)this.finish(true,1+Math.min(.5,n.time/d.time));else if(n.time<=0)this.finish(n.k>=.5,n.k,n.k>=.5?'':'天黑前沒採完');else if(far>d.r+30)this.leave()}
  else if(n.kind==='show'){const i=Math.min(d.lines.length-1,Math.floor(n.t/4.2));if(i!==n.line){n.line=i;g.emit('toast',d.lines[i]);g.emit(i===2?'smash':'good','',{prop:'lamp',distance:4,power:4})}if(n.time<=0)this.finish(true)}
  else if(n.kind==='sunrise'){g.time=Math.min(6.55,4.9+n.t/22*1.65);if(n.time<=0)this.finish(true)}
  else if(n.kind==='fireworks'){n.next-=dt;if(n.next<=0){n.next=n.time<5?.22:.55+g.random()*.6;const a=g.random()*6.28,r=26+g.random()*34;this.launch({x:d.x+Math.sin(d.yaw+Math.PI)*88+Math.sin(a)*r*.8,z:d.z+Math.cos(d.yaw+Math.PI)*88+Math.cos(a)*r*.8},30+g.random()*20)}if(n.time<=0)this.finish(true)}
  else if(n.kind==='dodge'){n.next-=dt;if(far>6.5){n.out=(n.out||0)+dt;if(n.out>3){this.finish(false,0,'跑出圈外了');return}}else n.out=0;if(n.next<=0){n.next=Math.max(.34,1.05-n.t*.03);this.bang(d,n)}if(n.time<=0)this.finish(true,Math.max(.6,1.5-n.miss*.12))}
  else if(n.kind==='balloon'){const v=g.activeVehicle();if(v?.model==='balloon'){n.k=clamp((p.height||0)/d.high,0,1);if(n.k>=1){this.finish(true);return}}if(n.time<=0||far>420)this.finish(false,0,'風停了')}}
 // A rocket from the hive: a short hiss first, then it goes for where you were standing.
 bang(d,n){const g=this.game,p=g.player,s=Math.sin(d.yaw),c=Math.cos(d.yaw),side=(g.random()-.5)*4.4,from={x:d.x-s*8.5+c*side,y:1+g.random()*1.2,z:d.z-c*8.5-s*side};this.bangs.push({...from,wait:.55,tx:p.x+(g.random()-.5)*1.4,tz:p.z+(g.random()-.5)*1.4,ty:1.05,life:1.6,vx:0,vy:0,vz:0});g.emit('hiss','')}
 launch(at,h){this.shells.push({x:at.x,z:at.z,y:1,vy:Math.sqrt(2*9.8*h),top:h,puff:0})}
 fly(dt){const g=this.game,p=g.player,c=g.getCombat();
  for(const b of this.bangs){if(b.wait>0){b.wait-=dt;if(b.wait<=0){const dx=b.tx-b.x,dy=b.ty-b.y,dz=b.tz-b.z,L=Math.hypot(dx,dy,dz)||1,v=17;b.vx=dx/L*v;b.vy=dy/L*v;b.vz=dz/L*v}else{b.puff=(b.puff||0)-dt;if(b.puff<=0){b.puff=.08;c.effect('glare',b,{x:0,y:.5,z:0},.15)}}continue}b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.puff=(b.puff||0)-dt;if(b.puff<=0){b.puff=.03;c.effect('trail',b,{x:0,y:.3,z:0},.2)}const up=b.y-(g.groundAt?.(p.x,p.z)||0)-(p.height||0);if(!g.dead&&!p.vehicle&&Math.hypot(b.x-p.x,b.z-p.z)<.62&&up>.1&&up<1.8){b.life=0;if(this.now)this.now.miss++;p.inv=0;g.hurt(6);c.effect('pop',b,{x:0,y:1,z:0},.2);g.emit('pop','',{distance:1})}else if(b.life<=0){c.effect('pop',b,{x:0,y:1,z:0},.2);g.emit('pop','',{distance:distance(b,p)})}}
  if(this.bangs.length)this.bangs=this.bangs.filter(b=>b.wait>0||b.life>0);
  for(const s of this.shells){s.vy-=9.8*dt;s.y+=s.vy*dt;s.puff-=dt;if(s.puff<=0){s.puff=.05;c.effect('glare',s,{x:0,y:-1,z:0},.15)}if(s.vy<1.5){s.dead=true;c.effect('shell',s,{x:2.1,y:0,z:0},.4);g.emit('shell','',{distance:distance(s,p)*.4})}}
  if(this.shells.length)this.shells=this.shells.filter(s=>!s.dead)}
 // The next place to go, for the map, the radar and the ring on the ground.
 marker(){const n=this.now;if(!n)return null;if(n.points)return{...n.points[n.i],name:n.d.title,r:n.kind==='swim'?4:5};if(n.things){const p=this.game.player,q=n.things.filter(q=>!q.got).sort((a,b)=>distance(a,p)-distance(b,p))[0];return q?{x:q.x,z:q.z,name:n.d.title,r:1}:null}return n.kind==='dodge'||n.kind==='balloon'?{x:n.d.x,z:n.d.z,name:n.d.title,r:n.kind==='dodge'?6.5:2}:null}
 html(){const list=this.list;return`<section class="passport"><h3>縣市體驗 <small>${this.done.size} / ${list.length}</small></h3><p>每個縣市都有一件只有那裡能做的事，找地圖上橘色的圈。第一次完成獎金加倍，還會帶走當地名產。</p><div class="plays">${list.map(d=>`<button data-play="${d.id}" class="${this.done.has(d.id)?'got':''}"><b>${d.title}</b><small>${d.county}</small></button>`).join('')}</div></section>`}
}
