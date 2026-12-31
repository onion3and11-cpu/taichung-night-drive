import {distance,fits,bodiesOverlap,clamp} from '../core.mjs';
import {MODELS} from './Models.mjs';
import {cleanMods,PAINT} from './Garage.mjs';
import {PER_SECOND} from './Cannon.mjs';
// Vehicles you own. They wait in a garage, and one at a time is brought to wherever you are.
const r=(model,cost,color,note)=>({model,cost,color,note});
export const CATALOGUE=[
 r('bicycle',800,'#f0a03a','不用加油，警察也懶得追'),r('scooter',2200,'#7fb7c4','臺灣人的腳'),r('escooter',3600,'#f1ede2','安靜，起步很快'),r('racer',9800,'#c23a35','彎道就是它的家'),r('superbike',26800,'#24493d','整條國道都太短'),r('atv',12500,'#e8b23a','沙灘、田埂、河床都行'),
 r('minitruck',7800,'#2f6db0','什麼都載，包括家具'),r('tractor',5200,'#c23a35','慢，但是哪裡都去得了'),r('sedan',9000,'#5e8790','路上最多的那一台'),r('vintage',24800,'#efe6d2','阿公年輕時追阿嬤用的'),r('van',11800,'#d7d8d2','後面坐得下整個樂團'),r('jeep',19800,'#5f7a4a','山路專用'),r('coupe',32000,'#c23a35','停在哪裡都有人拍照'),r('comet',88000,'#7a5fa0','路上最快的四個輪子'),
 r('ambulance',28000,'#f1ede2','有警笛，大家會讓'),r('firetruck',46000,'#c23a35','擋路的都會自己讓開'),r('dumper',39000,'#d9773f','撞什麼都贏'),r('bus',36000,'#3f7f5c','載得下所有朋友'),
 r('lynx',68000,'#8a7f5c','車頂一挺加特林，坐上去就能用'),r('flyfish',96000,'#6b7152','十八支火箭，一口氣打完'),r('tank',128000,'#6b7152','不用找停車位，停哪裡都是車位')
];
export const SLOTS=12,CALL=60,FIX=400;
// The racks go on filling while a vehicle stands in the garage: take the time since then off the wait.
const older=(a,t)=>({...a,r:Object.fromEntries(Object.entries(a.r||{}).map(([k,[n,w]])=>[k,[n,Math.max(0,w-t)]])),h:Object.fromEntries(Object.entries(a.h||{}).map(([k,[n,l,q=0]])=>[k,[Math.max(0,n-Math.max(0,t-q)*PER_SECOND),l,Math.max(0,q-t)]]))});
export class Rides{
 constructor(game,saved){this.game=game;this.list=[];for(const v of Array.isArray(saved?.list)?saved.list.slice(0,SLOTS):[])if(CATALOGUE.some(c=>c.model===v?.model))this.list.push({model:v.model,color:/^#[0-9a-f]{6}$/i.test(v.color)?v.color:'#d7d8d2',hp:clamp(Number.isFinite(v.hp)?v.hp:100,0,100),mods:cleanMods(v.mods),lost:!!v.lost,...(v.arms&&typeof v.arms==='object'?{arms:v.arms}:{})});this.out=Number.isInteger(saved?.out)&&this.list[saved.out]?saved.out:-1;this.wait=null;
  let v=game.vehicles.find(v=>v.id==='mine0');if(!v){v={id:'mine0',type:'car',x:-1000,z:-1000,yaw:0,speed:0,hp:100,owned:true,active:false,occupied:false,impact:0};game.vehicles.push(v);this.out=-1}else if(this.out<0){v.active=false;v.x=v.z=-1000;if(game.player.vehicle==='mine0')game.player.vehicle=null}else{const q=this.list[this.out];Object.assign(v,{type:MODELS[q.model].type,model:q.model,color:q.color,mods:q.mods})}this.v=v}
 serialize(){this.note();const now=this.game.clock;return{list:this.list.map(({arms,then,...q})=>({...q,...(arms?{arms:older(arms,now-(then??now))}:{})})),out:this.out}}
 // What happened to the one outside is written back to its place in the garage.
 note(){const q=this.list[this.out],v=this.v;if(!q)return;q.hp=Math.round(v.hp);q.color=v.color;q.mods=v.mods;q.arms=this.game.street.cannon.pack(v);q.then=this.game.clock;if(v.burnt){q.lost=true;q.arms=undefined}}
 buy(model,source='cash'){const g=this.game,c=CATALOGUE.find(c=>c.model===model);if(!c)return false;if(this.list.length>=SLOTS){g.emit('toast','車庫滿了，先賣掉一台。');return false}const q={model,color:c.color,hp:100,mods:undefined,lost:false};if(!g.street.bank.pay(c.cost,{source,label:MODELS[model].name,apply:()=>this.list.push(q),undo:()=>{const i=this.list.indexOf(q);if(i>=0)this.list.splice(i,1)}}))return false;g.emit('mission-pass','',{title:MODELS[model].name,reward:-c.cost,note:(source==='bank'?'從存款扣款　':'')+'放進車庫了，隨時可以叫過來',bought:true});g.emit('save','');return true}
 sell(i){const g=this.game,q=this.list[i],c=q&&CATALOGUE.find(c=>c.model===q.model);if(!q||i===this.out&&g.player.vehicle==='mine0')return false;const cash=q.lost?0:Math.round(c.cost*.55*(q.hp/100)/10)*10;if(i===this.out){this.stow()}this.list.splice(i,1);if(this.out>i)this.out--;g.player.money+=cash;g.emit('cash','賣掉了 +NT$'+cash.toLocaleString());g.emit('save','');return true}
 stow(){this.note();Object.assign(this.v,{active:false,x:-1000,z:-1000,px:-1000,pz:-1000,speed:0,occupied:false,burnt:false,burn:undefined,knock:null});this.out=-1}
 call(i){const g=this.game,p=g.player,q=this.list[i];const say=t=>{g.emit('toast',t);return false};if(!q)return false;if(p.vehicle)return say('先下車再叫車。');if(p.swim||p.chute||(p.height||0)-(p.deck||0)>1.2)return say('先回到路上。');if(g.specialActors.alert.level)return say('警方還在找你，沒人敢送車。');if(this.wait)return say('車已經在路上了。');this.note();if(i===this.out&&!this.v.burnt&&distance(this.v,p)<38)return say('它就停在附近。');const cost=CALL+(q.lost||q.hp<8?FIX:0);if(p.money<cost)return say('現金不夠，需要 NT$'+cost+'。');p.money-=cost;this.wait={i,t:2.6,cost};g.emit('toast',(q.lost?'保險處理好了。':'')+MODELS[q.model].name+'馬上到 · -NT$'+cost);return true}
 // A clear stretch of kerb on the nearest road, out of sight when possible.
 spot(type,long){const g=this.game,p=g.player,out=[],deck=p.deck||0;const add=(x,z,yaw,h=0)=>{const d=Math.hypot(x-p.x,z-p.z);if(d>4&&d<95)out.push({x,z,yaw,d,h})};
  // On a flyover the car comes along the flyover, not underneath it.
  if(deck<1.2)for(const road of g.region?.roads||[])for(const off of [0,9,-9,16,-16,26,-26,40,-40]){const t=clamp(p[road.axis]+off,road.start+7,road.end-7);for(const s of [-1,1]){const lane=road.fixed+s*(road.width/2-1.9);road.axis==='x'?add(t,lane,s>0?Math.PI/2:-Math.PI/2):add(lane,t,s>0?0:Math.PI)}}
  for(const road of g.region?.paths||[]){const P=road.points;for(let k=1;k<P.length-1;k++){if(Math.abs(P[k].x-p.x)>90||Math.abs(P[k].z-p.z)>90||Math.abs((road.y?.[k]||0)-deck)>1.6)continue;const dx=P[k+1].x-P[k-1].x,dz=P[k+1].z-P[k-1].z,L=Math.hypot(dx,dz)||1,o=(road.width||7)/2-1.7;for(const s of [-1,1])add(P[k].x-dz/L*o*s,P[k].z+dx/L*o*s,Math.atan2(dx*-s,dz*-s),g.boxes.decks?.floor(P[k].x-dz/L*o*s,P[k].z+dx/L*o*s,(road.y?.[k]||0)+1)||0)}}
  const clear=q=>fits(q.x,q.z,q.yaw,type,g.boxes,long||.43,q.h)&&!g.vehicles.some(o=>o.active!==false&&bodiesOverlap(q,type,o,o.type,long?long*.4:.5))&&!g.entities.some(e=>e.active&&e.hp>0&&distance(e,q)<2.2);const good=out.sort((a,b)=>a.d-b.d).filter(clear);return good.find(q=>q.d<46&&!g.pedestrianManager?.inView(q))||good[0]||null}
 deliver(){const g=this.game,{i,cost}=this.wait,q=this.list[i];this.wait=null;if(!q)return;if(this.out>=0)this.stow();const m=MODELS[q.model],at=this.spot(m.type,m.long);if(!at){g.player.money+=cost;g.emit('toast','附近停不下車，錢退給你了。走到路邊再叫一次。');return}
  if(q.lost||q.hp<8){q.hp=100;q.lost=false}this.out=i;Object.assign(this.v,{type:m.type,model:q.model,color:q.color,mods:q.mods,tune:null,long:m.long,hp:q.hp,x:at.x,z:at.z,px:at.x,pz:at.z,yaw:at.yaw,pyaw:at.yaw,speed:0,h:at.h,deck:at.h,burnt:false,burn:undefined,knock:null,wrecked:false,brokenReported:false,occupied:false,owned:true,traffic:false,active:true,tipped:0,n:1,turret:0,gunLift:0});g.street.cannon.unpack(this.v,q.arms&&older(q.arms,g.clock-(q.then??g.clock)));g.emit('toast',m.name+'停在 '+Math.max(1,Math.round(at.d))+' 公尺外。');g.emit('checkpoint','');g.emit('save','')}
 paint(i,color){const q=this.list[i];if(!q||!PAINT.some(p=>p[0]===color))return false;q.color=color;if(i===this.out)this.v.color=color;return true}
 step(dt){if(this.wait&&(this.wait.t-=dt)<=0)this.deliver()}
}
