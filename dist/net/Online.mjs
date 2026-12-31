import {clamp,angleDelta} from '../core.mjs';
import {MODELS} from '../street/Models.mjs';
import {heroChoice} from '../data/characters.mjs';
import {Duo,condition,readTop,STALE} from './Duo.mjs';
// Other players in the same city. Three hosts, one behaviour: Claude's shared room, the bundled server, or nobody.
// Everything that arrives was written by a stranger: every field is checked and names are only ever shown as text.
// No faster than that kind of vehicle can go, tuned and falling included. One limit for all of them held a fighter at 324 km/h.
export const topSpeed=m=>m?Math.max(24,(MODELS[m]?.max||12)*1.35):90;
const num=(v,a,b,d=0)=>Number.isFinite(v)?clamp(v,a,b):d,round=(v,k=100)=>Math.round(v*k)/k;
export const EMOTES={wave:'嗨！',follow:'跟我來',race:'來比一場',thanks:'謝啦',laugh:'哈哈哈',help:'救我！'};
export const cleanName=v=>[...String(v??'').normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`]/gu,'').replace(/\s+/g,' ').trim()].slice(0,12).join('');
export const RANKS=[['wins','街頭賽勝場',v=>v+' 勝'],['leap','最遠飛躍',v=>v.toFixed(1)+' 公尺'],['speed','測速照相最快',v=>v+' km/h'],['drift','最長甩尾',v=>v.toLocaleString()+' 分'],['sprint','中區計時賽',v=>v.toFixed(1)+' 秒',true],['money','身上的錢',v=>'NT$'+v.toLocaleString()]];
const LIMIT={wins:1e5,leap:150,speed:320,drift:1e6,sprint:9999,money:999999};
export const cleanScore=s=>{const o={};for(const[k]of RANKS)if(Number.isFinite(s?.[k])&&s[k]>0)o[k]=Math.min(LIMIT[k],k==='leap'||k==='sprint'?round(s[k],10):Math.floor(s[k]));return o};
export const scoreOf=g=>{const m=g.street.missions,x=g.street.extras;return cleanScore({wins:m.wins,leap:x.leap,speed:Math.max(0,...Object.values(x.traps)),drift:x.bestDrift,sprint:m.best||0,money:g.player.money})};
export function pack(g,name){const p=g.player,v=g.activeVehicle(),h=heroChoice(),on=g.region?.id==='central'&&!g.metro?.active;return{n:name,s:h.sex,o:h.outfit,on:on?1:0,x:round(p.x),z:round(p.z),y:round((p.height||0)+(p.fly?.h||0)),h:round(p.yaw,1000),v:round(p.speed),m:v?v.model:'',c:v?.color||'',w:p.weapon,d:g.dead>0||p.fly||p.floor>0?1:0}}
export function unpack(d){if(!d||typeof d!=='object')return null;const model=typeof d.m==='string'&&Object.hasOwn(MODELS,d.m)?d.m:'';return{name:cleanName(d.n)||'夜行人',sex:d.s==='f'?'f':'m',outfit:Number.isInteger(d.o)?clamp(d.o,0,9):0,on:!!d.on&&Number.isFinite(d.x)&&Number.isFinite(d.z),x:num(d.x,-11500,11500),z:num(d.z,-9600,18000),y:num(d.y,0,460),yaw:num(d.h,-10,10),speed:num(d.v,-20,topSpeed(model)),model,color:/^#[0-9a-f]{6}$/i.test(d.c)?d.c:'#5e8790',weapon:typeof d.w==='string'?d.w.slice(0,20):'fist',down:!!d.d,emote:d.e&&Object.hasOwn(EMOTES,d.e.k)&&Number.isFinite(d.e.t)?{k:d.e.k,t:d.e.t}:null,top:readTop(d.t)}}
export class Online{
 constructor(game,storage,notify=()=>{},session=null){this.game=game;this.storage=storage;this.notify=notify;this.peers=new Map();this.list=[];this.state='off';this.kind=null;this.timer=0;this.enabled=true;this.last='';this.ranks=[];let s={};try{s=JSON.parse(storage.getItem('taichung-online'))||{}}catch{}this.name=cleanName(s.name)||'夜行人'+(100+Math.floor(Math.random()*900));this.enabled=s.enabled!==false;this.token=/^[a-z0-9]{24,64}$/.test(s.token)?s.token:[...(globalThis.crypto?.getRandomValues?.(new Uint8Array(16))||Array.from({length:16},()=>Math.floor(Math.random()*256)))].map(b=>b.toString(16).padStart(2,'0')).join('');this.savedAt=Number.isFinite(s.savedAt)?s.savedAt:0;this.persist();this.duo=new Duo(this,session)}
 persist(){try{this.storage.setItem('taichung-online',JSON.stringify({name:this.name,enabled:this.enabled,token:this.token,savedAt:this.savedAt}))}catch{}}
 rename(name){const n=cleanName(name);if(!n)return this.name;this.name=n;this.last='';this.persist();this.notify();return n}
 set(state){if(this.state!==state){this.state=state;this.notify()}}
 async connect(){if(this.state!=='off'&&this.state!=='alone')return;this.set('joining');let link=null;
  try{if(globalThis.claude?.use)link=await(await import('./ClaudeLink.mjs')).join(this);else link=await(await import('./ServerLink.mjs')).join(this)}catch{link=null}
  if(!link){this.set('alone');return}this.link=link;this.kind=link.kind;this.set('on');if(!this.enabled)link.pause?.(true);this.refresh()}
 toggle(){this.enabled=!this.enabled;if(!this.enabled&&this.duo.apart){this.duo.leave();this.duo.state='none'}this.link?.pause?.(!this.enabled);if(!this.enabled){this.peers.clear();this.list=[]}this.last='';this.persist();this.notify()}
 // One peer's latest words. Position is eased toward it; a short prediction hides the gaps between messages.
 hear(id,data){if(!this.enabled)return;const D=this.duo;// In a team only the team mate exists; on the way in or out, nobody does.
  if(D.apart&&!(D.on&&id===D.mate?.id))return;const q=unpack(data);if(!q)return;let r=this.peers.get(id);if(!r){if(this.peers.size>=48)return;r={id:'net:'+id,px:q.x,pz:q.z,x:q.x,z:q.z,yaw:q.yaw,y:q.y,fresh:true};this.peers.set(id,r);this.dirty=true}
  if(r.name!==q.name)this.dirty=true;const e=q.emote;if(e&&e.t!==r.emoteAt){if(r.emoteAt!==undefined||!r.fresh){r.say=EMOTES[e.k];r.sayUntil=this.game.clock+4}r.emoteAt=e.t}else if(!e&&r.emoteAt===undefined)r.emoteAt=0;
  if(!r.on||r.held||Math.hypot(q.x-r.x,q.z-r.z)>30||r.top&&q.top&&r.top.where!==q.top.where&&(r.top.where===2||q.top.where===2))Object.assign(r,{x:q.x,z:q.z,yaw:q.yaw,y:q.y});r.fresh=false;r.held=false;r.top=D.on?q.top:null;r.mate=D.on;r.goal=q;r.at=this.now();Object.assign(r,{name:q.name,on:q.on,sex:q.sex,outfit:q.outfit,model:q.model,color:q.color,weapon:q.weapon,down:q.down,speed:q.speed})}
 leave(id){if(this.peers.delete(id))this.dirty=true}
 now(){return performance.now()/1000}
 emote(k){if(!Object.hasOwn(EMOTES,k))return;this.my={k,t:Date.now()%1e9};this.last='';this.said=EMOTES[k];this.saidUntil=this.game.clock+3}
 update(dt){this.duo.update(dt);if(this.state!=='on'||!this.enabled)return;const t=this.now(),D=this.duo;this.timer-=dt;// Between rooms, and until the team is complete, nothing is sent at all.
  if(this.timer<=0&&(!D.apart||D.on)){this.timer=.09;const d=pack(this.game,this.name);if(D.on){d.t=condition(this.game);if(d.on)this.spot={x:d.x,z:d.z};else if(this.spot)Object.assign(d,this.spot)}if(this.my)d.e=this.my;const s=JSON.stringify(d);if(s!==this.last||t-(this.sentAt||0)>(D.on?1.5:6)){this.last=s;this.sentAt=t;this.link.send(d)}}
  const k=1-Math.exp(-dt*10);this.list=[];for(const[id,r]of this.peers){if(this.link.expires&&!r.mate&&t-r.at>14){this.leave(id);continue}if(!r.on)continue;r.old=!!r.mate&&(r.held||t-r.at>STALE);const g=r.goal,ahead=r.old?0:Math.min(.35,t-r.at),gx=g.x+Math.sin(g.yaw)*g.speed*ahead,gz=g.z+Math.cos(g.yaw)*g.speed*ahead;r.x+=(gx-r.x)*k;r.z+=(gz-r.z)*k;r.y+=(g.y-r.y)*k;r.yaw+=angleDelta(r.yaw,g.yaw)*k;this.list.push(r)}
  if(this.dirty){this.dirty=false;this.notify()}
  this.share=(this.share||12)-dt;if(this.share<=0){this.share=25;const s=scoreOf(this.game),raw=JSON.stringify(s)+this.name;if(raw!==this.sentScore){this.sentScore=raw;Promise.resolve(this.link.score?.({name:this.name,...s})).catch(()=>{this.sentScore=''})}}}
 async refresh(){if(!this.link?.ranks)return;try{const l=await this.link.ranks();this.ranks=(Array.isArray(l)?l:[]).slice(0,300).map(r=>({name:cleanName(r?.name)||'夜行人',mine:!!r?.mine,...cleanScore(r)}));this.notify()}catch{}}
 // A copy of the save away from this device. Reading never overwrites anything by itself.
 async push(raw){if(!this.link?.store||raw.length>200000)return false;const at=Date.now();await this.link.store({raw,at});this.savedAt=at;this.persist();return true}
 async pull(){const s=await this.link?.fetch?.();if(!s||typeof s.raw!=='string'||!Number.isFinite(s.at))return null;try{const v=JSON.parse(s.raw);if(!Number.isFinite(v.money))return null;return{raw:s.raw,at:s.at,money:v.money,chapters:Array.isArray(v.street?.done)?v.street.done.length:0}}catch{return null}}
}
