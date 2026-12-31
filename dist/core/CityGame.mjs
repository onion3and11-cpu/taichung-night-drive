import {gap,pathTo,REACH} from '../street/Kerb.mjs';
import {begin,standAt,frame,DOORS} from '../street/Boarding.mjs';
import {AmmoShop} from './AmmoShop.mjs';
import {MetroSystem} from '../transit/MetroSystem.mjs';
import {moveActor} from './ActorCollision.mjs';
import {squeeze,glide} from '../street/Wedge.mjs';
import {Game,ITEMS} from '../simulation.mjs';
import {distance,fits,clamp,visibleLine,bodiesOverlap,angleDelta,deckOf,onSteps,TANK} from '../core.mjs';
import {START,LANDMARKS,SAFE_SPAWNS} from '../data/landmarks.mjs';
import {WORLD_BOUNDS,QUALITY,zoneAt} from '../data/zones.mjs';
import {CITY_MISSIONS} from '../data/missions.mjs';
import {onRoad} from '../data/roads.mjs';
import {TrafficManager} from '../vehicles/TrafficManager.mjs';
import {PedestrianManager} from '../npc/PedestrianManager.mjs';
import {buildRoadGraph} from '../world/RoadGraph.mjs';
import {Combat} from './Combat.mjs';
import {Bag} from './Bag.mjs';
import {SpecialActors} from '../npc/SpecialActors.mjs';
import {StreetSystems} from '../street/Systems.mjs';
import {VENUES,OUTSIDE_ONLY,OUTSIDE_NOTE} from '../data/venues.mjs';
import {MODELS} from '../street/Models.mjs';
import {FEEL} from '../data/armory.mjs';
import {cleanMods} from '../street/Garage.mjs';
import {readRide} from '../street/Seat.mjs';

export class CityGame extends Game{
 constructor(boxes,raw,random=Math.random,options={}){
  super(boxes,null,random);this.config=options;this.start=options.start||START;this.landmarks=options.landmarks||LANDMARKS;this.missions=options.missions||CITY_MISSIONS;this.safeSpawns=options.safeSpawns||SAFE_SPAWNS;this.zoneAt=options.zoneAt||zoneAt;this.random=random;this.roadTest=options.roadTest||onRoad;this.quality=1;this.weather='clear';this.spawn=Infinity;this.policeSpawn=Infinity;this.cityCompleted=[];this.cityMission='arrival';this.job=null;this.time=options.street?18:19.4;this.lastSafe=null;
  this.vehicles=[{id:'bike0',type:'bike',...this.start,speed:0,hp:100,owned:true,occupied:true,impact:0},{id:'car0',type:'car',x:49,z:145,yaw:-Math.PI/2,speed:0,hp:100,owned:true,occupied:false,impact:0}];
  Object.assign(this.player,{...this.start,vehicle:'bike0',money:250,visited:[],weapon:'fist'});this.slots[0]='fist';this.selectedSlot=0;
  let s;try{s=JSON.parse(raw)}catch{}
  // In something that flies or floats: the city is filled around the place it is at, and the seat is taken once the machine exists.
  const ride=options.street&&s&&typeof s==='object'&&s.version===3?readRide(s):null;
  if(s&&typeof s==='object'){
   this.player.money=Number.isFinite(s.money)?clamp(s.money,0,999999):250;// What an older game had above that goes to the bank (street/Bank.mjs) and is not cut off.
   this.carried=Number.isFinite(s.money)?s.money:0;
   this.player.visited=Array.isArray(s.visited)?[...new Set(s.visited.filter(n=>typeof n==='string'))]:[];
   this.restoreInventory(raw);
   if(s.version===3){
    const visited=[...this.player.visited];super.restore(JSON.stringify({...s,version:2,wanted:0,heat:0,job:null,...(ride?{player:{...s.player,vehicle:null}}:{})}));if(ride){for(const v of this.vehicles)v.occupied=false;Object.assign(this.player,{x:ride.x,z:ride.z,yaw:ride.yaw,vehicle:null,hp:clamp(Number(s.player?.hp)||1,1,100),weapon:Object.hasOwn(ITEMS,s.player?.weapon)?s.player.weapon:'fist'})}this.player.visited=visited;
    this.cityCompleted=Array.isArray(s.cityCompleted)?[...new Set(s.cityCompleted.filter(id=>CITY_MISSIONS.some(m=>m.id===id)))]:[];
    this.cityMission=this.missions.some(m=>m.id===s.cityMission&&!this.cityCompleted.includes(m.id))?s.cityMission:this.missions.find(m=>!this.cityCompleted.includes(m.id))?.id||null;
    this.weather=['clear','cloudy','rain'].includes(s.weather)?s.weather:'clear';this.restoreInventory(raw);
   }else{this.completed=Number.isFinite(s.completed)?s.completed:0;this.emit('toast','已保留金錢、物品與舊印記；新城市從臺中車站開始。')}
  }
  for(const v of options.parkedVehicles||[])if(!this.vehicles.some(o=>o.id===v.id))this.vehicles.push({...v,speed:0,hp:100,owned:true,occupied:false,impact:0});
  if(options.street&&Array.isArray(s?.vehicles))for(const o of s.vehicles){const v=this.vehicles.find(v=>v.id===o?.id);if(v&&MODELS[o.model]?.type===v.type){v.model=o.model;if(/^#[0-9a-f]{6}$/i.test(o.color))v.color=o.color;v.mods=cleanMods(o.mods)}}
  {const p=this.player,h=Number(s?.deck)||0,D=this.boxes.decks;if(h>.05&&D){const y=D.floor(p.x,p.z,h+.6);if(Math.abs(y-h)<.7){p.height=p.ph=p.deck=y;p.roof=!p.vehicle;const v=this.activeVehicle();if(v){v.h=v.deck=y}}}}this.wanted=0;this.heat=0;this.job=null;if(!ride)this.ensureSafe();this.syncVehicle();this.resolveVehicleSpawns();if(options.population!==false){const profile=options.populationSettings,graph=options.graph||(options.roads?buildRoadGraph(options.roads,options.regions?.flatMap(r=>r.paths||[])||[],options.drives):undefined),home=options.home?buildRoadGraph(options.home.roads,options.home.paths):graph;this.trafficManager=new TrafficManager(this,random,{graph,poolSize:profile?.vehicles,closedLoop:!!profile});this.pedestrianManager=new PedestrianManager(this,random,{graph:home,poolSize:profile?.pedestrians,localRoutes:options.pedestrianRoutes,bodyProfiles:options.bodyProfiles});this.population(1)}else{this.entities=[];this.cityMission=null}if(!this.missions.length)this.cityMission=null;if(options.specialActors&&this.pedestrianManager)this.specialActors=new SpecialActors(this,s?.response);if(options.street&&this.specialActors){this.bag=new Bag(this,s?.bag);this.street=new StreetSystems(this,s?.street,ride)}if(options.metro)this.metro=new MetroSystem(this,s?.metro);this.ammoShop=new AmmoShop(this,options.shops||[]);this.startedFromSave=!!s;this.events=this.events.filter(e=>e.type==='toast');this.street?.stores?.resume();
 }
 // Called by the world when another town has been laid out.
 openTown(info){const g=buildRoadGraph(info.roads);this.pedestrianManager?.addArea(g,info.town.bounds);this.street?.parked?.addSlots(info.parking);for(const s of info.shops)if(this.ammoShop&&!this.ammoShop.shops.some(o=>o.id===s.id))this.ammoShop.shops.push(s)}
 population(dt){if(!this.trafficManager)return;const q=QUALITY[this.quality],p=this.config.populationSettings;this.trafficManager.setPopulation(p?Math.round(p.traffic[this.quality]*(this.config.street&&this.specialActors?.alert.level?.62:1)):q.traffic,dt);this.pedestrianManager.populate(p?p.people[this.quality]:q.pedestrians,dt)}
 setQuality(index){this.quality=clamp(Number.isFinite(index)?Math.floor(index):1,0,2);if(this.trafficManager)this.trafficManager.populationTimer=0;if(this.pedestrianManager){this.pedestrianManager.timer=0;if(this.clock===0){const limit=this.config.populationSettings?.people[this.quality]??QUALITY[this.quality].pedestrians;const active=this.pedestrianManager.pool.filter(e=>e.active).sort((a,b)=>distance(a,this.player)-distance(b,this.player));for(const e of active.slice(limit)){e.active=false;e.x=e.z=-1000}this.pedestrianManager.initial=true;this.pedestrianManager.populate(limit,0)}}}
 setWeather(weather){if(['clear','cloudy','rain'].includes(weather)){this.weather=weather;this.emit('save','')}}
 serialize(){const s=JSON.parse(super.serialize());{const o=this.street?.stores?.where();if(o)Object.assign(s.player,o)}return JSON.stringify({...s,version:3,scope:this.config.id||'city',cityCompleted:this.cityCompleted,cityMission:this.cityMission,weather:this.weather,metro:this.metro?.serialize(),response:this.specialActors?.serialize(),...(this.bag?{bag:this.bag.serialize()}:{}),...(this.player.deck>.05?{deck:Math.round(this.player.deck*100)/100}:{}),...(this.street?{street:this.street.serialize(),vehicles:s.vehicles.map(o=>{const v=this.vehicles.find(v=>v.id===o.id);return{...o,...(v.deck>.05?{deck:Math.round(v.deck*100)/100}:{}),model:v.model,color:v.color,...(v.mods?{mods:v.mods}:{})}}).filter(o=>!/^(story|patrol)/.test(o.id)||o.id===this.player.vehicle)}:{}),wanted:0,heat:0,job:null})}
 get region(){return this.config.regionAt?.(this.player.x,this.player.z)||null}
 localLandmarks(){return this.config.regions?this.landmarks.filter(l=>(l.region||'central')===this.region?.id):this.landmarks}
 target(){if(this.street&&this.region?.id==='central'){const m=this.street.missions,a=m.marker();if(a)return a;if(m.active)return null;if(this.street.waypoint)return this.street.waypoint;const o=m.offers()[0];if(o)return o}return this.localLandmarks().find(l=>l.id===this.currentMission()?.target)||this.localLandmarks().find(l=>!this.player.visited.includes(l.name))||null}
 currentMission(){return this.missions.find(m=>m.id===this.cityMission)||null}
 acceptJob(id){const m=this.missions.find(m=>m.id===id);if(!m||this.cityCompleted.includes(id))return false;this.cityMission=id;this.emit('mission','開始探索：'+m.name);this.emit('save','');return true}
 cancelJob(){this.cityMission=null;this.emit('save','')}
 interact(){if(this.dead)return;if(this.metro?.active){this.metro.exit();return}if(this.street?.interact())return;if(this.ammoShop.nearby()){this.ammoShop.navigation=null;this.emit('shop-menu','');return}if(this.metro?.nearby()){this.emit('metro-menu','');return}const p=this.player,l=this.landmarks.find(l=>distance(p,l)<7&&visibleLine(p,l,this.boxes));if(!l){this.emit('toast',this.street?.missions&&!this.street.missions.active&&this.activeVehicle()?.model==='taxi'&&this.specialActors.alert.level?'警方還在找你，沒有人敢上車。':'靠近地標前的小光圈，再按 E 互動。');return}if(Math.abs(p.speed)>1.5){this.emit('toast','先停穩，再探索這一站。');return}if(this.street&&p.visited.includes(l.name)&&(l.food&&this.buyFood()||l.act&&this.street.journey.act(l)))return;if(!p.visited.includes(l.name)){p.visited.push(l.name);p.money+=this.street?200:100;this.street?.stamp(l)}
  const mission=this.currentMission();if(mission?.target===l.id){this.cityCompleted.push(mission.id);p.money+=mission.reward;this.completed++;this.emit('mission','「'+mission.name+'」完成 · +NT$'+mission.reward);this.cityMission=this.missions.find(m=>!this.cityCompleted.includes(m.id))?.id||null;}
  this.emit('story',l.story+(OUTSIDE_ONLY.has(l.id)?'（'+OUTSIDE_NOTE+'）':this.street&&VENUES.some(v=>v.name===l.name)?'（'+l.name+'可以走進去，門口有「入口」。）':''),{landmark:l.name,kind:mission?.kind||'visit'});this.emit('save','');
 }
 buyFood(){const l=this.landmarks.find(l=>l.food&&distance(l,this.player)<8);if(!l||this.dead||this.player.hp>=100||this.player.money<40)return false;this.player.money-=40;this.player.hp=Math.min(100,this.player.hp+35);this.emit('toast',l.food+' · 生命 +35');this.emit('save','');return true}
 crime(amount,at){this.specialActors?.report(amount,at)}
 getCombat(){return this.combat||(this.combat=new Combat(this))}
 hurt(amount){const hp=this.player.hp;super.hurt(amount);if(this.street&&(this.player.hp<hp||amount>0))this.street.hurtAt=this.clock;if(this.player.hp<hp&&!this.player.vehicle)this.getCombat().blood({x:this.player.x,y:(this.groundAt?.(this.player.x,this.player.z)||0)+1.1,z:this.player.z},{x:Math.sin(this.player.yaw),y:.1,z:Math.cos(this.player.yaw)})}
 damageEntity(e,amount,hit){this.getCombat().damage(e,amount,hit)}
 attackStart(){if(this.metro?.active||this.player.swim||this.player.chute||this.activeVehicle()?.craft)return false;return this.getCombat().attack()}
 reloadGun(){if(this.player.vehicle&&!this.street||this.metro?.active)return;const before=this.reload;super.reloadGun();if(!before&&this.reload>0){const f=this.street&&FEEL[this.player.weapon];if(f?.shell){this.reload=f.shell;this.shells=true}if(this.street)this.reload*=this.street.growth.reload;this.reloadTotal=this.reload;this.emit('reload','',{weapon:this.player.weapon,time:this.reload})}}
 // Tube magazines are fed one shell at a time, so a reload can be broken off with a shot.
 feedShell(dt){if(!this.reload)this.shells=false;if(!this.shells||this.reload>dt)return;const p=this.player,w=ITEMS[p.weapon];if(p.ammo<w.mag&&p.reserve>0){p.ammo++;p.reserve--;this.stashAmmo()}if(p.ammo<w.mag&&p.reserve>0){this.reload=this.reloadTotal+dt;this.emit('reload','',{weapon:p.weapon,time:this.reloadTotal})}else{this.reload=0;this.shells=false;this.emit('click','')}}
 meleeResolve(){this.getCombat().meleeResolve()}
 selectWeapon(name,index=this.slots.indexOf(name)){if(this.bag?.away.has(name))return false;const before=this.player.weapon,ok=super.selectWeapon(name,index);if(ok&&this.street&&name!==before)this.getCombat().drawn(name);return ok}
 // Things left in a locker are not to hand.
 assignSlot(index,id){return this.bag?.away.has(id)?false:super.assignSlot(index,id)}
 // Street items are held, used with a short motion, and do more than fill a bar.
 useItem(){if(!this.street)return super.useItem();const p=this.player,id=p.weapon,i=ITEMS[id],v=this.inventory[id],c=this.getCombat();if(this.dead||this.cool>0||!v?.count)return false;
  if(i.kind==='tool'){if(p.vehicle){this.emit('toast','先下車再使用。');this.cool=.5;return false}this.cool=.35;if(id==='torch'){c.torch=!c.torch;this.emit('click','')}else if(id==='umbrella'){c.umbrella=!c.umbrella;this.emit('rustle','')}else if(id==='binoculars'){this.emit('toast','按住瞄準，慢慢看。')}else{this.cool=1.3;c.using(1.3);this.street.gadgets.callRide()}return true}
  if(i.kind==='repair')return this.street.gadgets.repair(i,v);
  if(i.kind==='throw'){if(p.vehicle){this.emit('toast','車上不能丟，先下車。');this.cool=.5;return false}v.count--;this.cool=.75;c.throwTime=0;c.throwing=id;if(c.cameraRay)p.yaw=Math.atan2(c.cameraRay.direction.x,c.cameraRay.direction.z);return true}
  if(i.kind==='stamina'){if(p.boost>10){this.emit('toast','還很有精神，等一下再喝。');this.cool=.5;return false}const time=id==='coffee'?30:20;v.count--;p.boost=time;this.cool=1.1;c.using(1.1);this.emit('use','',{weapon:id});this.emit('toast','提神 · '+time+' 秒內跑得更快');this.emit('save','');return true}
  const used=super.useItem();if(used){this.cool=1.1;c.using(1.1);if(id==='tea')p.boost=Math.max(p.boost||0,8);if(i.boost)p.boost=Math.max(p.boost||0,i.boost);this.emit('use','',{weapon:id})}return used}
 // The door finishes closing by itself when the player walks or drives off early.
 endBoarding(){const b=this.boarding,v=b&&this.vehicles.find(o=>o.id===b.vehicle);if(v){const a=frame(b,v).door;if(a>.02)this.flap={id:v.id,side:b.side,a}}this.boarding=null}
 canReach(p,t){return this.street?gap(p,t)<REACH.foot&&pathTo(p,t,this.boxes):super.canReach(p,t)}
 howFar(p,t){return this.street?gap(p,t):super.howFar(p,t)}
 switchVehicle(){const p=this.player;for(const v of this.vehicles)v.long=MODELS[v.model]?.long;if(this.boarding?.kind==='out'&&this.boarding.t>=this.boarding.free)this.endBoarding();if(this.metro?.active||this.boarding||p.fly||p.floor>0)return false;const craft=this.street?.craft,now=this.activeVehicle();if(now?.craft){const low=(p.height||0)<.35,ok=craft.leave(now);if(ok&&this.animate&&low&&DOORS[now.model]&&!p.vehicle&&!p.swim&&!p.chute){const b=begin(this,now,p,'out');if(b.open){const q=standAt(now,b.side);Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,pyaw:q.yaw});this.boarding=b}}return ok}if(!now&&craft){if(p.chute||p.height>.3&&!p.roof)return false;const c=craft.near(),first=c&&this.street.kerb.target();if(c&&(!first||first.vehicle===c)){const from={x:p.x,z:p.z,yaw:p.yaw},ok=craft.enter(c);if(ok&&this.animate&&DOORS[c.model]&&(c.h||0)<.35)this.boarding=begin(this,c,from,'in');return ok}if(p.roof&&!(p.deck>0)||p.swim){this.emit('toast','這裡沒有可以上的車。');return false}}const from={x:p.x,z:p.z,yaw:p.yaw},out=now;if(!now&&this.street){const t=this.street.kerb.target();if(t?.scenery)this.street.kerb.take(t.scenery);else if(!t&&this.street.about())return false}this.street?.prepareEntry();const jack=!!this.street?.jacked,result=super.switchVehicle();if(result&&this.street&&p.vehicle){const v=this.activeVehicle();if(!v.craft)this.pullClear(v);this.street.afterEntry(v)}
  // The swap itself is instant; what follows is the walk to the door and the climb in, during which the controls rest.
  if(result&&this.animate){const v=this.activeVehicle();if(v)this.boarding=begin(this,v,from,'in',jack);else{const b=begin(this,out,p,'out');if(b.open){const q=standAt(out,b.side);Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,pyaw:q.yaw});this.boarding=b}else this.boarding={...b,to:{x:p.x,z:p.z}}}}else if(result&&this.jackWait){this.street.eject(this.jackWait);this.jackWait=null}if(result){this.getCombat().clear();this.attack=null;this.reload=0}return result}
 glide(before){return!!this.street&&glide(this,before)}
 vehicleCollision(p,v){if(v.flat&&p===this.player&&p.long===TANK)return false;if(Math.abs((p.height||0)-(v.h||0))>2.2)return false;return this.street&&(p===this.player&&p.vehicle&&p.height>(p.deck||0)+1)?false:super.vehicleCollision(p,v)}
 trafficStep(dt){this.street?.craft?.free(false);for(const v of this.vehicles)if(!v.traffic)v.impact=Math.max(0,(v.impact||0)-dt);this.trafficManager?.step(dt)}
 pedestrianStep(e,dt){if(e.rider)this.street?.lastbus.move(e,dt);else if(e.special)this.specialActors?.step(e,dt);else this.pedestrianManager?.step(e,dt)}
 resolveVehicleSpawns(){
  // Only run during loading. Preserve the player's valid pose; move conflicting parked vehicles.
  const occupied=this.activeVehicle(),placed=occupied?[occupied]:[],p=this.player;
  // The one being driven counts as standing in the world, or its slot in the pool would be given to something else.
  if(occupied)occupied.active=true;
  for(const v of this.vehicles){if(v===occupied)continue;v.occupied=false;
   const clear=q=>fits(q.x,q.z,q.yaw,v.type,this.boxes)&&!placed.some(other=>bodiesOverlap(q,v.type,other,other.type,.15))&&(occupied||!bodiesOverlap(q,v.type,p,'foot',.15));
   let safe=clear(v)?v:null;
   for(const origin of [v,...this.safeSpawns]){if(safe)break;for(let radius=2;radius<=40&&!safe;radius+=2)for(let i=0;i<24;i++){const q={x:origin.x+Math.sin(i*Math.PI/12)*radius,z:origin.z+Math.cos(i*Math.PI/12)*radius,yaw:Number.isFinite(v.yaw)?v.yaw:0};if(clear(q)){safe=q;break}}}
   if(safe){Object.assign(v,{x:safe.x,z:safe.z,yaw:safe.yaw,h:0,deck:0,speed:0,active:true});placed.push(v)}else v.active=false;
  }
 }
 nearestSafe(){
  const candidates=this.safeSpawns.flatMap(p=>[p,...[2,4,6].flatMap(r=>[0,1,2,3,4,5,6,7].map(i=>({x:p.x+Math.sin(i*Math.PI/4)*r,z:p.z+Math.cos(i*Math.PI/4)*r,yaw:0})))]);
  return candidates.filter(p=>fits(p.x,p.z,0,'foot',this.boxes)&&!this.vehicles.some(v=>v.active!==false&&bodiesOverlap(p,'foot',v,v.type,.1))&&!this.entities.some(e=>e.active!==false&&e.hp>0&&bodiesOverlap(p,'foot',e,'foot',.1))).sort((a,b)=>distance(a,this.player)-distance(b,this.player))[0]||this.start;
 }
 // A scooter wedged against a post is rolled out just far enough to ride away.
 pullClear(v){const p=this.player,at=(x,z,y)=>fits(x,z,y,v.type,this.boxes,.43,p.deck||0),ok=(x,z,y)=>at(x,z,y)&&[1,-1].some(k=>[.8,1.6,2.4].every(d=>at(x+Math.sin(y)*d*k,z+Math.cos(y)*d*k,y)));if(ok(p.x,p.z,p.yaw))return;for(let r=.1;r<2.6;r+=.12)for(let i=0;i<16;i++){const a=p.yaw+i*Math.PI/8,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;for(const t of[0,.12,-.12,.3,-.3])if(ok(x,z,p.yaw+t)){Object.assign(p,{x,z,px:x,pz:z,yaw:p.yaw+t});this.syncVehicle();v.px=v.x;v.pz=v.z;return}}}
 // Is this pose possible at all? The height limit is the one the aircraft themselves keep to.
 sound(p,type){return[p.x,p.z,p.yaw,p.height].every(Number.isFinite)&&p.height>=-.01&&p.height<(this.street?.craft?.limit(p)??12+(p.deck||0))&&fits(p.x,p.z,p.yaw,type,this.boxes,.43,deckOf(p))}
 // The last few places where everything was in order, some metres apart.
 mark(){const p=this.player,t=this.trail||(this.trail=[]),l=t[t.length-1];this.lastSafe={x:p.x,z:p.z,yaw:p.yaw,vehicle:p.vehicle,height:p.height,deck:p.deck||0};if(p.vy||p.fly||p.floor>0||p.chute||p.swim)return;if(l&&distance(l,p)>40)t.length=0;else if(l&&l.vehicle===p.vehicle&&distance(l,p)<(p.vehicle?5:3)&&Math.abs(l.height-p.height)<5)return;t.push({...this.lastSafe});if(t.length>14)t.shift()}
 // Something is where it cannot be: first a push to the side, then back along the way it came. Whoever sits in something stays in it, at the height they had.
 ensureSafe(){
  const p=this.player,v=this.activeVehicle(),type=v?.type||'foot';for(const field of ['speed','vy'])if(!Number.isFinite(p[field]))p[field]=0;
  if(p.vault||this.sound(p,type)){p.yaw=angleDelta(0,p.yaw);this.mark();return false}
  const last=this.lastSafe,tall=Number.isFinite(p.height)?clamp(p.height,0,this.street?.craft?.limit(p)-1||11+(p.deck||0)):last?.height||0,open=(q,h,deck)=>{const b=this.boxes,level=b.level;if(v?.craft&&h>1.3)b.level=h;const ok=fits(q.x,q.z,q.yaw,type,b,.43,deck)&&!this.vehicles.some(o=>o!==v&&o.active!==false&&!o.flat&&bodiesOverlap({...q,h,long:p.long},type,o,o.type));b.level=level;return ok};let to=null;
  if([p.x,p.z].every(Number.isFinite)&&!(last&&distance(last,p)>12)){const yaw=Number.isFinite(p.yaw)?p.yaw:last?.yaw||0,deck=deckOf(p);for(const r of[0,.5,1,2,3,4,5,6,8,10]){for(let i=0;i<16&&!to;i++){const q={x:p.x+Math.sin(i*Math.PI/8)*r,z:p.z+Math.cos(i*Math.PI/8)*r,yaw};if(open(q,tall,deck))to={...q,height:tall,deck}}if(to)break}}
  if(!to)for(const q of[...(last?[last]:[]),...[...(this.trail||[])].reverse()]){const h=v?.craft?Math.max(tall,q.height):q.deck||0;if((q.vehicle||null)===(p.vehicle||null)&&open(q,h,q.deck||0)){to={...q,height:h};break}}
  const back=!!to;if(!to){const s=this.street?this.street.wake.find(null):this.nearestSafe();to={x:s.x,z:s.z,yaw:s.yaw||0,height:0,deck:0};if(v&&!(v.craft&&this.street?.craft.kind(v)==='boat')){let room=null;for(let r=0;r<=30&&!room;r+=2)for(let i=0;i<16&&!room;i++){const q={x:s.x+Math.sin(i*Math.PI/8)*r,z:s.z+Math.cos(i*Math.PI/8)*r,yaw:s.yaw||0};if(open(q,0,0))room=q}if(room)Object.assign(to,room);else v.occupied=false,p.vehicle=null}else if(v)v.occupied=false,p.vehicle=null}
  const jump=Math.hypot(to.x-p.x,to.z-p.z);Object.assign(p,{x:to.x,z:to.z,px:to.x,pz:to.z,yaw:to.yaw,height:to.height||0,deck:to.deck||0,roof:!p.vehicle&&to.deck>.01,vy:0,speed:!back?0:jump<.01||v?.craft?p.speed:jump<4?p.speed*.4:0,inv:Math.max(p.inv||0,back?1:3)});this.syncVehicle();
  if(p.vehicle&&v)v.h=p.height;this.mark();if(!(jump<4))this.emit('recover',back?'已回到剛才的位置。':'已回到安全的地方。');return true;
 }
 rescue(manual=false){
  const S=this.street,p=this.player,outcome=this.outcome,down=this.dead>0;
  if(S&&manual&&this.specialActors.alert.level){this.emit('toast','追捕中無法快速返回，先甩開警方。');return false}
  // Only stuck: back along the way one came, with the same vehicle, the same job and no bill.
  if(S&&manual&&!down&&!this.metro?.active){if(S.stores?.room){S.stores.leave();this.emit('recover','已回到店門口。');return true}const q=S.wake.back(),v=this.activeVehicle();if(q){Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,height:q.height,ph:q.height,deck:q.deck,roof:!v&&q.deck>.01,speed:0,vy:0,vault:null,fly:null,floor:0,tilt:0,inv:Math.max(p.inv||0,2)});this.boarding=null;this.syncVehicle();if(v)Object.assign(v,{px:v.x,pz:v.z,h:p.height});this.emit('recover','已回到剛才走過的地方。還是卡住就再按一次。',{wake:{kind:'back'}});this.emit('save','');return true}}
  S?.missions.reset('你倒下了');if(this.ammoShop)this.ammoShop.navigation=null;this.metro?.cancelForRescue();this.specialActors?.reset();const v=this.activeVehicle();if(v){v.occupied=false;v.speed=0}
  const kind=outcome==='busted'?'law':down||!manual?'care':null,safe=S?S.wake.find(kind):this.nearestSafe(),h=safe.haven,cost=outcome==='busted'?0:Math.min(50,p.money),bill=cost?(kind?' · 醫藥費 NT$':' · 花了 NT$')+cost:'';
  Object.assign(p,{x:safe.x,z:safe.z,px:safe.x,pz:safe.z,yaw:safe.yaw||0,pyaw:safe.yaw||0,speed:0,hp:100,stamina:100,height:0,ph:0,deck:0,roof:false,vy:0,vehicle:null,fly:null,floor:0,tilt:0,inv:4,money:p.money-cost});this.boarding=null;this.dead=0;this.reload=0;this.attack=null;this.cool=0;S?.craft?.rescue();S?.afterRescue();if(this.trail)this.trail.length=0;this.mark();
  // Nobody lies in wait at the door.
  for(const e of this.specialActors?.pool||[])if(e.role==='team'&&distance(e,p)<60)Object.assign(e,{active:false,x:-1000,z:-1000,aggro:0});
  for(const e of this.pedestrianManager?.pool||[])if(!e.special&&e.active&&distance(e,p)<7)Object.assign(e,{active:false,x:-1000,z:-1000});
  const bike=S?.wake.scooter(safe),text=!h?'救援抵達最近安全地標'+bill:h.kind==='law'&&outcome==='busted'?'已辦理交保，離開'+h.name+'。':h.kind==='home'?'朋友把你送回「'+h.name+'」'+bill:(kind?'在':'已送到')+h.name+(kind?'醒來':'')+bill;
  this.emit('recover',text+(bike==='brought'?'　機車幫你牽來了。':''),{wake:{kind:h?.kind||'safe',name:h?.name||'',bike,cost}});this.emit('save','');return true}
 service(kind){if(this.dead||Math.abs(this.player.speed)>1.5)return false;const near=this.safeSpawns.some(p=>distance(p,this.player)<28);if(!near){this.emit('toast','請停靠車站前的服務點。');return false}if(kind==='repair'){const v=this.activeVehicle();if(!v||v.hp>=100||this.player.money<60){this.emit('toast','請坐上需要維修的車輛，並準備 NT$60。');return false}this.player.money-=60;v.hp=100;v.brokenReported=false;this.emit('toast','車輛維修完成');this.emit('save','');return true}return false}
 capHeadroom(){const p=this.player;if(p.vehicle||p.height<=0)return;const ground=this.groundAt?.(p.x,p.z)||0;for(const b of this.boxes.query?this.boxes.query(p.x,p.z,.32):this.boxes){if(b.layer!=='ceiling'||b.off||(b.y||0)<p.height-.1||Math.abs(p.x-b.x)>b.w/2+.3||Math.abs(p.z-b.z)>b.d/2+.3)continue;const room=Math.max(0,(b.y||0)-ground-2.005);if(p.height>room){p.height=room;p.vy=Math.min(0,p.vy)}}}
 step(dt,input={}){if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.05);if(this.metro?.active){this.clock+=dt;this.metro.step(dt);return}{const v=this.activeVehicle();this.player.long=v&&MODELS[v.model]?.long}this.heavyHand=!!FEEL[this.player.weapon]?.heavy;this.street?.craft?.free(true);this.ensureSafe();this.street?.craft?.free(false);this.population(dt);this.specialActors?.update(dt);if(this.street){{const b=this.boarding;if(b){if(b.eject!=null&&b.t>=b.eject){b.eject=null;const v=this.activeVehicle();if(v&&this.jackWait===v)this.street.eject(v);this.jackWait=null}if(b.t>=b.free&&b.kind==='out'&&(input.forward||input.turn||input.stick||input.aim||input.fire))this.endBoarding()}if(this.flap&&(this.flap.a-=dt*3.4)<=0)this.flap=null}if(this.player.fly||this.player.floor>0||this.boarding&&this.boarding.t<this.boarding.free)input={cameraYaw:input.cameraYaw};{const S=this.street.stores;if(S?.room){if(S.seat){if(S.seat.t>.6&&(input.forward||input.stick||input.turn))S.stand();else input={cameraYaw:input.cameraYaw}}else input={...input,sprint:false}}}this.player.boost=Math.max(0,(this.player.boost||0)-dt);this.feedShell(dt);this.street.craft.free(true);if(this.player.swim||this.player.chute)input={...input,aim:false,fire:false,sprint:input.sprint}}const wasDead=!!this.dead,before={...this.player},kind=this.activeVehicle()?.type||'foot';super.step(dt,input);if(this.street&&this.player.vehicle&&!this.activeVehicle()?.craft)this.street.extras.vehicle(dt);const thrown=!!this.player.fly;if(kind==='foot'&&!thrown&&!this.player.vault&&!before.vault&&!wasDead&&!this.dead&&this.player.vehicle===before.vehicle&&distance(before,this.player)<1&&!this.player.chute&&(!this.player.roof||this.player.deck>0&&this.player.height<this.player.deck+.4)){this.street?.craft?.free(true);this.glide(before);const end={x:this.player.x,z:this.player.z};Object.assign(this.player,{x:before.x,z:before.z});const motion=moveActor(this,this.player,end.x-before.x,end.z-before.z);this.player.speed=motion.distance/dt}if(!thrown&&!(this.player.height>(this.player.deck||0)+1&&this.player.vehicle)&&this.player.vehicle===before.vehicle&&this.vehicles.some(v=>v.id!==this.player.vehicle&&v.active!==false&&!(v.flat&&this.player.long===TANK)&&bodiesOverlap(this.player,kind,v,v.type)&&!onSteps(this.player,v,this.boxes))&&!this.vehicles.some(v=>v.id!==before.vehicle&&v.active!==false&&bodiesOverlap(before,kind,v,v.type))){Object.assign(this.player,{x:before.x,z:before.z,yaw:before.yaw,speed:0});this.syncVehicle()}if(kind==='foot'&&!thrown&&!wasDead&&!this.dead&&this.street&&!this.player.vehicle&&!before.vehicle&&!this.player.roof&&!this.player.swim&&!this.player.chute&&!this.boarding)squeeze(this,before,dt,input.forward||input.turn?(Number.isFinite(input.cameraYaw)?input.cameraYaw:this.player.yaw)+Math.atan2(-(input.turn||0),input.forward||0):null);if(!this.player.roof&&!this.player.chute)this.capHeadroom();this.street?.craft?.free(true);this.ensureSafe();this.street?.craft?.free(false);this.getCombat().update(dt,input);this.street?.step(dt,input);}
}
