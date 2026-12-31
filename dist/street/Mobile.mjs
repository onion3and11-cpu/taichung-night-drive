import {MODELS} from './Models.mjs';
import {ITEMS} from '../simulation.mjs';
import {distance,angleDelta,clamp,visibleLine,footPathClear,clearSight} from '../core.mjs';
import {centre} from '../data/hulls.mjs';
import {LOOK_UP,LOOK_DOWN} from '../player/CameraController.mjs';
import {QUALITY} from '../data/zones.mjs';
import {icon} from '../data/armory.mjs';
const $=id=>document.getElementById(id);
// iOS may drop the click of a second finger while the first holds the stick. Act on contact instead.
// Text written for the keyboard, reworded for the buttons a phone player can see.
const WORDS=[[/按 E／/g,'點'],[/按 F／/g,'點'],[/按 T／/g,'開選單的'],[/Shift／手機衝刺/g,'搖桿推到底'],[/J／/g,''],[/按 E 互動/g,'點互動按鈕'],[/按 E 開始載客/g,'點「開始載客」'],[/按 E/g,'點互動按鈕'],[/空白鍵／跳/g,'點「開傘」'],[/按 F 上車/g,'點「上車」'],[/按 F/g,'點「上車」']];
export const phrase=(text,mode)=>mode==='mobile'?WORDS.reduce((s,[a,b])=>s.replace(a,b),String(text)):text;
export function tap(element,run){let handled=false;element.onclick=()=>{if(handled){handled=false;return}run()};element.onpointerdown=e=>{handled=e.pointerType==='touch';if(!handled)return;e.preventDefault();run()}}
export class MobileUI{
 constructor(game,actions){this.game=game;this.actions=actions;this.timer=0;this.labels={};
  for(const [id,name]of [['mobileVehicle','vehicle'],['mobileInteract','interact'],['mobileJump','jump'],['mobileReload','reload'],['mobileHorn','horn'],['cannonSwitch','cannon']])tap($(id),()=>actions[name]());
  for(const[id,name,kind]of[['mobileWeapon','nextWeapon','weapon'],['driveWeapon','nextWeapon','weapon'],['mobileRadio','radio','radio']]){const n=$(id);let timer=null,long=false;const end=()=>{if(timer===null)return;clearTimeout(timer);timer=null;if(!long)actions[name]()};n.onclick=()=>{if(this.touched){this.touched=false;return}actions[name]()};n.onpointerdown=e=>{this.touched=e.pointerType==='touch';if(!this.touched)return;e.preventDefault();long=false;timer=setTimeout(()=>{long=true;actions.wheel?.(kind)},280)};n.onpointerup=end;n.onpointercancel=()=>{clearTimeout(timer);timer=null}}
  {const n=$('showInventory');let timer=null,long=false,touched=false;const go=()=>actions.menu('inventory');n.onclick=()=>{if(touched){touched=false;return}go()};n.onpointerdown=e=>{touched=e.pointerType==='touch';if(!touched)return;e.preventDefault();long=false;timer=setTimeout(()=>{long=true;actions.wheel?.('emote')},320)};n.onpointerup=()=>{if(timer===null)return;clearTimeout(timer);timer=null;if(!long)go()};n.onpointercancel=()=>{clearTimeout(timer);timer=null}}$('minimap').onclick=()=>actions.menu('missions')}
 set(id,label,show){const n=$(id);if(this.labels[id]!==label){this.labels[id]=label;n.textContent=label}n.classList.toggle('hidden',!show)}
 update(dt,mode){if(mode!=='mobile')return;this.timer-=dt;if(this.timer>0)return;this.timer=.1;const g=this.game,p=g.player,v=g.activeVehicle();
  // Only offer what the player can do from this exact spot.
  const craft=g.street?.craft,at=!v&&!g.dead?g.street?.kerb.target():null,ship=at?.vehicle?.craft?at.vehicle:null,near=at?.vehicle||at?.scenery;
  const high=v?.craft&&!MODELS[v.model]?.water&&(v.h||0)-craft.floor(v,(v.h||0)+.5,1)>3;this.set('mobileVehicle',v?MODELS[v.model]?.water?'下船':high?'跳傘':v.craft?'離開':'下車':ship?MODELS[ship.model]?.water?'上船':'登機':near?.traffic&&!near.wrecked?'攔下這台車':'上車',v?!g.dead&&(v.craft||Math.abs(p.speed)<1.5):!!near);this.set('mobileJump',p.chute==='free'?'開傘':p.swim?'游泳中':'跳',p.chute!=='open'&&!p.swim);
  const prompt=$('prompt').classList.contains('hidden')?'':$('prompt').textContent.replace(/^(點互動|E)[\s　]*/,'');this.set('mobileInteract',prompt,!!prompt&&!g.dead);
  const item=ITEMS[p.weapon],gun=item.kind==='gun',text=item.name+'|'+(g.reload>0?'換彈中':gun?p.ammo+' / '+p.reserve:item.kind==='melee'?'近戰':item.kind==='tool'?'':g.inventory[p.weapon].count+' 件');if(text!==this.weapon){this.weapon=text;const[a,b]=text.split('|');$('mobileWeapon').innerHTML=icon(p.weapon,64)+'<b>'+a+'</b><small>'+b+'</small>';$('driveWeapon').innerHTML=icon(p.weapon,44)+'<small>'+(b||a)+'</small>'}
  {const c=g.street?.cannon,b=$('cannonSwitch');b.classList.toggle('hidden',!c?.nose);if(c?.nose){const t=c.next?(c.on?'換':'')+c.next.label:'手持武器';if(b.textContent!==t)b.textContent=t;b.setAttribute('aria-pressed',String(c.on))}$('driveWeapon').classList.toggle('hidden',!!c?.active)}
  $('mobileReload').classList.toggle('hidden',!gun);$('mobileAim').classList.toggle('hidden',!['gun','melee'].includes(item.kind));$('mobileUse').classList.toggle('low',gun&&p.ammo===0)}
}
// Touch aiming is coarse, so ease toward an opponent already near the centre of view.
export function assistAim(game,camera,dt){const p=game.player,c=game.combat;if(p.vehicle||game.dead||!c||!(c.aiming||c.held)||ITEMS[p.weapon].kind!=='gun')return;const level=game.specialActors?.alert.level||0;let best=null;
 // Something in the air is only helped onto by someone who looks up at it, and then nobody on the street pulls the view down again.
 const from=(game.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.45,sky=-camera.pitch>.24,air=[];if(level&&game.street?.chopper?.active&&!game.street.chopper.v.falling)air.push(game.street.chopper.v);for(const v of game.vehicles)if(v.craft&&v.active!==false&&!v.burnt&&(v.h||0)>8&&(v.occupied||v.crew>0||v.driver))air.push(v);
 for(const v of air){const d=distance(v,p),y=(game.groundAt?.(v.x,v.z)||0)+(v.h||0)+centre(v)+c.bend(v.x,v.z),D=Math.hypot(d,y-from);if(D>ITEMS[p.weapon].range)continue;const yaw=Math.atan2(v.x-p.x,v.z-p.z),up=Math.atan2(y-from,Math.max(.1,d)),a=Math.hypot(angleDelta(camera.yaw,yaw)*Math.cos(up),up+camera.pitch);if(a>.24||!clearSight({x:p.x,y:from,z:p.z},{x:v.x,y:y-c.bend(v.x,v.z),z:v.z},game.boxes,true))continue;if(!best||a<best.score)best={e:v,d,yaw,score:a,up}}
 if(!best&&!sky)for(const e of game.entities){if(!e.active||e.hp<=0||!(e.role==='team'&&(e.aggro>0||e.mission)||e.role==='police'&&level))continue;const d=distance(e,p);if(d>48)continue;const yaw=Math.atan2(e.x-p.x,e.z-p.z),a=Math.abs(angleDelta(camera.yaw,yaw));if(a>(d<9?.6:.3)||!visibleLine(p,e,game.boxes))continue;const score=a+d*.006;if(!best||score<best.score)best={e,d,yaw,score}}
 if(!best)return;const k=1-Math.exp(-dt*5.5);if(best.up!==undefined){const side=.56/Math.max(8,best.d);camera.yaw=angleDelta(0,camera.yaw+angleDelta(camera.yaw,best.yaw+(best.up>1.3?0:side*.5))*k);camera.pitch=clamp(camera.pitch+(-best.up-camera.pitch)*k,LOOK_UP,LOOK_DOWN);return}const shoulder=.6/Math.max(2.5,best.d);camera.yaw=angleDelta(0,camera.yaw+angleDelta(camera.yaw,best.yaw+shoulder*.55)*k);const pitch=clamp(Math.atan2((game.groundAt?.(p.x,p.z)||0)+1.45-((game.groundAt?.(best.e.x,best.e.z)||0)+1.15),best.d),-.14,.6);camera.pitch+=(pitch-camera.pitch)*k*.8}
// Let the view drift behind a walking player when the right thumb is idle.
export function followWalk(game,camera,dt,input){const p=game.player;if(p.vehicle||game.combat?.aiming||game.combat?.held||p.speed<1||game.clock-camera.lastLook<1.1)return;const d=angleDelta(camera.yaw,p.yaw);if(Math.abs(d)<2.1)camera.yaw=angleDelta(0,camera.yaw+d*(1-Math.exp(-dt*.85)))}
// Holds a steady frame rate by changing resolution first and quality second.
export class AdaptiveResolution{
 constructor(renderer,apply){this.renderer=renderer;this.apply=apply;this.enabled=true;this.scale=1;this.time=0;this.frames=0;this.slow=0;this.fast=0;this.hold=4}
 base(quality,mobile){const dpr=globalThis.devicePixelRatio||1;return Math.min(dpr,mobile?1.6:QUALITY[quality].pixelRatio)}
 reset(quality,mobile){this.quality=quality;this.mobile=mobile;this.scale=1;this.slow=this.fast=0;this.hold=4;this.commit()}
 commit(){this.renderer.setPixelRatio(Math.max(.6,Math.min(1.8,this.base(this.quality,this.mobile)*this.scale)))}
 update(dt,active){if(!active||!this.enabled||dt<=0||dt>.14)return;this.time+=dt;this.frames++;if(this.time<1.2)return;const fps=this.frames/this.time;this.time=0;this.frames=0;if(this.hold>0){this.hold-=1.2;return}
  if(fps<43){this.fast=0;if(this.scale>.62){this.scale=Math.max(.6,this.scale*(fps<28?.78:.88));this.commit();this.hold=1.2}else if(fps<30&&this.quality>0&&++this.slow>3){this.slow=0;this.apply(this.quality-1)}}
  else if(fps>57&&this.scale<1){if(++this.fast>5){this.fast=0;this.scale=Math.min(1,this.scale*1.1);this.commit();this.hold=2.4}}else this.fast=0}
}
export async function enterMobile(actions){const portrait=innerHeight>innerWidth;try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen?.({navigationUI:'hide'});await screen.orientation?.lock?.('landscape')}catch{}
 try{await navigator.wakeLock?.request('screen')}catch{}const standalone=navigator.standalone||matchMedia?.('(display-mode: standalone)').matches;if(portrait&&innerHeight>innerWidth)actions.toast(document.fullscreenElement||standalone?'橫著拿，視野比較寬。':'橫著拿比較好玩。加入主畫面再開啟，可以全螢幕。')}
