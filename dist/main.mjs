import {eyeAt} from './street/Boarding.mjs';
import {WorldSound} from './core/WorldSound.mjs';
import {RailView} from './transit/RailView.mjs';
import {Island} from './world/Island.mjs';
import {loadIsland} from './art/Taiwan.mjs';
import {ShopUI} from './ui/ShopUI.mjs';
import {PeopleUI} from './ui/PeopleUI.mjs';
import {MetroUI} from './ui/MetroUI.mjs';
import * as T from './three.module.js';
// Sign textures are painted once, so wait briefly for the title face.
if(document.fonts?.load)await Promise.race([document.fonts.load('900 40px "Night Serif"','臺中夜行'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
import {STREET_CONFIG as SLICE_CONFIG} from './data/street.mjs';
import {StreetView} from './street/StreetView.mjs';
import {StreetHUD} from './street/StreetHUD.mjs';
import {DebrisView} from './street/DebrisView.mjs';
import {installArt} from './art/Surfaces.mjs';
import {Atmosphere} from './art/Atmosphere.mjs';
import {Post} from './art/Post.mjs';import {Effects} from './art/Effects.mjs';
import {MobileUI,assistAim,followWalk,AdaptiveResolution,enterMobile} from './street/Mobile.mjs';
import {createRegionalLayout,buildRegionalRoads,regionalGround} from './world/RegionalWorld.mjs';
import {buildRegionalLandmark} from './world/RegionalLandmarks.mjs';
import {buildStreetChunk} from './world/TaiwaneseBuildingKit.mjs';
import {WorldManager} from './world/WorldManager.mjs';
import {CityGame} from './core/CityGame.mjs';
import {SaveManager} from './core/SaveManager.mjs';
import {GameLoop} from './core/GameLoop.mjs';
import {InputManager} from './core/InputManager.mjs';
import {AudioManager} from './core/AudioManager.mjs';
import {CameraController} from './player/CameraController.mjs';
import {EntityView} from './player/EntityView.mjs';
import {EnvironmentManager} from './environment/EnvironmentManager.mjs';
import {HUD} from './ui/HUD.mjs';
import {DebugView} from './ui/DebugView.mjs';
import {zoneAt,QUALITY} from './data/zones.mjs';
import {seeded} from './world/layout.mjs';
import {ITEMS} from './simulation.mjs';
import {MODELS} from './street/Models.mjs';
import {QuickMenu} from './ui/QuickMenu.mjs';
import {RidesUI} from './ui/RidesUI.mjs';
import {PlayUI} from './ui/PlayUI.mjs';
import {CountyView} from './street/CountyView.mjs';
import {StoreView} from './street/StoreView.mjs';import {StoreUI} from './ui/StoreUI.mjs';
import {EMOTES} from './net/Online.mjs';
import {ShotFeedback} from './core/ShotFeedback.mjs';
import {FEEL} from './data/armory.mjs';
import {Wheel} from './ui/Wheel.mjs';
import {Online} from './net/Online.mjs';
import {GarageUI} from './ui/GarageUI.mjs';
import {OnlineUI} from './ui/OnlineUI.mjs';
import {DuoUI} from './ui/DuoUI.mjs';
import {BankUI} from './ui/BankUI.mjs';
import {BankView} from './street/BankView.mjs';
import {SAY} from './net/Duo.mjs';
import {NoseSight} from './ui/NoseSight.mjs';
import {Streaks} from './art/Streaks.mjs';
import {LOOK} from './art/Rain.mjs';
import {face} from './ui/PeopleUI.mjs';
import {setHero,heroChoice,OUTFITS} from './data/characters.mjs';

import {installLift,liftCamera,lift} from './world/Lift.mjs';
import {FarCity,altitudeOf} from './world/FarCity.mjs';import {Grass} from './art/Grass.mjs';
const $=id=>document.getElementById(id);
installLift();let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(error){$('loadError').textContent='3D 無法啟動。請使用支援 WebGL 的瀏覽器，並開啟硬體加速。';throw error}
renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.type=T.PCFSoftShadowMap;$('world').appendChild(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,innerWidth/innerHeight,.12,650);
const world=new WorldManager(scene,{...SLICE_CONFIG,prepareAssets:installArt,layoutFactory:createRegionalLayout,chunkBuilder:(chunk,assets,level)=>buildStreetChunk(chunk,assets,level,(x,z)=>regionalGround(x,z,SLICE_CONFIG.roads,world.boxes),world.boxes),roadBuilder:buildRegionalRoads,islandBuilder:(assets,layout,boxes)=>new Island(assets,layout,boxes),landmarkBuilder:(l,assets)=>buildRegionalLandmark(l,assets,world.boxes)});let storage;try{storage=localStorage}catch{storage={getItem(){return null},setItem(){throw Error('storage unavailable')}}}
const save=new SaveManager(storage,'taichung3d-station-v1'),game=new CityGame(world.boxes,save.load(),seeded(8406),{...SLICE_CONFIG,graph:world.roads.graph,shops:world.layout.shops,buildings:world.layout.buildings}),view=new EntityView(scene,world.assets,{street:true}),cameraControl=new CameraController(camera,world.boxes),environment=new EnvironmentManager(scene,renderer,world),audio=new AudioManager(),worldSound=new WorldSound(audio);
game.prepareArea=q=>{for(let i=0;i<4;i++)world.update({x:q.x,z:q.z},0,game.clock,true)};game.animate=true;game.navigationGraph=world.roads.graph;game.groundAt=(x,z)=>regionalGround(x,z,SLICE_CONFIG.roads,world.boxes);world.boxes.water=SLICE_CONFIG.waterAt;const inclines=world.boxes.decks,climbs=p=>{if(!(p.deck>0))return 0;if(inclines.strip(p.x,p.z,p.deck))return inclines.slope(p.x,p.z,p.deck,p.yaw);const s=Math.sin(p.yaw)*2,c=Math.cos(p.yaw)*2;return(inclines.floor(p.x+s,p.z+c,p.deck)-inclines.floor(p.x-s,p.z-c,p.deck))/4};game.landSlope=p=>climbs(p)+(p.x>-1700&&p.x<80&&p.z>-480&&p.z<300?0:(lift(p.x+Math.sin(p.yaw)*1.5,p.z+Math.cos(p.yaw)*1.5)-lift(p.x-Math.sin(p.yaw)*1.5,p.z-Math.cos(p.yaw)*1.5))/3);
const railView=new RailView(world.assets,scene,world.boxes);world.island.onTown(info=>{game.openTown(info);farCity.near});
const streetView=new StreetView(scene,world,game),atmosphere=new Atmosphere(scene,renderer,environment,streetView,world.assets),post=new Post(renderer);streetView.atmosphere=atmosphere;const streaks=new Streaks(streetView.group,game);const effects=new Effects(scene,{atmosphere,streetView,world,audio});view.particles=true;const debrisView=new DebrisView(scene,game,effects);
const farCity=new FarCity(world.assets,world.layout,SLICE_CONFIG.regions[0].roads,world.roads.west.far),grass=new Grass(scene,world.assets.art.wind,world.boxes);scene.add(farCity.group);
const combat=game.getCombat(),aimDirection=new T.Vector3();
const SHOTS=[{name:'臺中車站',note:'一九一七年的紅磚站房',a:[-4,3.2,122],b:[8,3.8,126],to:[40,8.4,186]},{name:'臺灣大道一段',note:'騎樓下的燈一盞一盞亮起來',a:[-16,2.6,109],b:[-34,3.1,108],to:[-130,6.5,92]},{name:'霞姐機車行',note:'整條街的車都修過一輪',a:[-37,1.75,107],b:[-41,1.9,106.4],to:[-52,2.3,118]}];
let fade=0;const fadeTo=v=>{fade=v};let started=false,failed=false,savedTimer=0,uiTimer=0,quality=1,mode='desktop',resumeAfterMenu=false,lastTime=0;
const settings=(()=>{try{return JSON.parse(storage.getItem('taichung-settings-v3'))||{}}catch{return{}}})();LOOK.on.value=settings.rain===false?0:1;
const feedback=new ShotFeedback(cameraControl,{recoil:settings.recoil??!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,haptics:settings.haptics!==false});
game.flight=settings.flight==='classic'?'classic':'assist';let aimAssist=settings.assist!==false,lookSpeed=[0,1,2].includes(settings.look)?settings.look:1;const adaptive=new AdaptiveResolution(renderer,q=>{setQuality(q);hud.toast('已自動調低畫質，讓畫面更順。')});adaptive.enabled=settings.auto!==false;
const feedbackLabels=()=>{$('autoQuality').textContent='自動調整畫質：'+(adaptive.enabled?'開':'關');$('autoQuality').setAttribute('aria-pressed',String(adaptive.enabled));$('aimAssist').textContent='手機瞄準輔助：'+(aimAssist?'開':'關');$('aimAssist').setAttribute('aria-pressed',String(aimAssist));$('lookSpeed').textContent='手機鏡頭速度：'+['慢','中','快'][lookSpeed];$('flightMode').textContent='飛行操作：'+(game.flight==='classic'?'原版':'輔助');$('flightMode').setAttribute('aria-pressed',String(game.flight!=='classic'));$('rainSetting').textContent='雨夜光影：'+(LOOK.on.value?'寫實':'原本');$('rainSetting').setAttribute('aria-pressed',String(!!LOOK.on.value));$('recoilSetting').textContent='射擊後座力：'+(feedback.recoil?'開':'關');$('recoilSetting').setAttribute('aria-pressed',String(feedback.recoil));$('hapticsSetting').textContent=feedback.supported?'手機震動：'+(feedback.haptics?'開':'關'):'手機震動：此瀏覽器不支援';$('hapticsSetting').disabled=!feedback.supported;$('hapticsSetting').setAttribute('aria-pressed',String(feedback.haptics&&feedback.supported))};
const persistSettings=()=>{try{storage.setItem('taichung-settings-v3',JSON.stringify({mode,quality,rain:!!LOOK.on.value,recoil:feedback.recoil,haptics:feedback.haptics,sound:soundWanted,hero:heroChoice(),auto:adaptive.enabled,assist:aimAssist,look:lookSpeed,flight:game.flight}));storage.setItem('taichung-controls',mode)}catch{}};
// Whether this browser keeps anything at all. The bank does business only where a transaction can be written down.
const canStore=(()=>{try{storage.setItem('taichung-try','1');storage.removeItem('taichung-try');return true}catch{return false}})();
const saveNow=()=>{const ok=save.save(game);$('saveState').textContent=ok?'進度儲存在這個瀏覽器':'本次進度尚未儲存';if(!ok){const text='本次進度無法儲存，請確認瀏覽器允許本機儲存。';hud.toast(text);if($('menu').open&&!$('shopPanel').hidden)$('shopFeedback').textContent+=' '+text}return ok};
function drain(){for(const e of game.drain()){
 audio.event(e.type,e.weapon,e);worldSound.event(e.type);if(e.type==='strike'&&mode==='mobile'&&feedback.haptics&&feedback.supported)try{navigator.vibrate(e.heavy?28:14)}catch{}audio.cue(e.type,e);if(streetHUD.event(e))continue;if(e.type==='crash'&&mode==='mobile'&&feedback.haptics&&feedback.supported&&e.power>8)try{navigator.vibrate(30)}catch{}
 if(e.type==='shop-menu'){openMenu('shop');continue}if(e.type==='indoors'){fadeTo(1);environment.lampTimer=0;cameraControl.reset(game.player);input.clear?.();if(!e.on)world.update(game.player,0,game.clock,true)}if(e.type==='outfit'){setHero(heroChoice().sex,e.i);persistSettings()}if(e.type==='toast'&&$('menu').open&&!$('shopPanel').hidden)$('shopFeedback').textContent=e.text;
 if(e.type==='garage-menu'){openMenu('garage');continue}if(e.type==='bank-menu'||e.type==='estate-menu'){openMenu(e.type.slice(0,-5));continue}if(e.type==='metro-menu'){openMenu('metro');continue}if(e.type==='metro'){input.clear();feedback.stop();hud.route=[];hud.routeTimer=0;environment.lampTimer=0;if(game.metro.active){actions.transitView('window');fadeTo(1)}}if(e.type==='metro-skip'){fadeTo(1);world.update(game.player,0,game.clock,true)}
 if(e.type==='shot')feedback.shot(e.weapon,{mobile:mode==='mobile',aim:combat.aiming,clock:game.clock});
 if(e.type==='story')hud.story(e);else if(e.text&&!e.wake?.name)hud.toast(e.text);
 if(e.type==='save')saveNow();if(e.type==='recover'){if(e.wake)fadeTo(1);cameraControl.reset(game.player);input.clear?.();world.update(game.player,0,game.clock,true)}
 if(e.type==='death'){input.clear();saveNow()}
}}
function act(fn){if(!started||loop.paused||failed||game.metro?.active)return;fn();drain();hud.update(.2)}
function closeMenu(){if(!$('menu').open)return;$('menu').close();input.clear();loop.paused=!started||document.hidden||failed;resumeAfterMenu=false}
function openMenu(panel='missions'){if($('menu').open){closeMenu();return}resumeAfterMenu=started&&!loop.paused;loop.paused=true;input.clear();if(document.pointerLockElement)document.exitPointerLock();quickMenu.close();hud.panel(typeof panel==='string'?panel:'missions');hud.renderSettings();$('menu').showModal();$('menu').scrollTop=0;hud.menuShown();if(started)saveNow()}
function setQuality(next,persist=true){quality=Math.max(0,Math.min(2,next));game.setQuality(quality);world.setQuality(quality);environment.setQuality(quality);post.setQuality(quality);effects.setQuality(quality);adaptive.reset(quality,mode==='mobile');camera.far=game.config.id?1100:QUALITY[quality].view+150;camera.updateProjectionMatrix();hud.renderSettings();if(persist)persistSettings()}
function setMode(next,persist=true){mode=next==='mobile'?'mobile':'desktop';input.setMode(mode);hud.mode=mode;hud.renderSettings();$('modeHint').textContent=mode==='mobile'?'左邊拖曳移動，推到底會衝刺。右邊拖曳看四周。建議橫著玩。':'WASD 移動 · F 上下車 · 空白鍵甩尾 · E 接工作';if(mode==='mobile'&&quality>0)setQuality(0,false);else adaptive.reset(quality,mode==='mobile');if(persist)persistSettings()}
setHero(settings.hero?.sex,settings.hero?.outfit);
const actions={
 emote:k=>{if(/^duo:/.test(k)){const v=k.slice(4),D=online.duo;v==='ping'?D.ping():v==='meet'?D.meet():D.say(Number(v))}else online.emote(k)},duoPing:()=>act(()=>online.duo.ping()),duoGo:()=>act(()=>{if(online.duo.accept())hud.routeTimer=0}),duoPhrases:()=>online.duo.on?[...SAY.map((name,i)=>({id:'duo:'+i,name,note:'只有隊友看得到'})),{id:'duo:ping',name:'標這裡',note:'標出準星對著的地方，30 秒'},{id:'duo:meet',name:'約在這裡',note:'把集合點設在你站的地方'}]:null,mapPing:q=>online.duo.on&&online.duo.ping(q),rawSave:()=>game.serialize(),useSave:raw=>{game.serialize=()=>raw;try{storage.setItem('taichung3d-station-v1',raw);started=false;location.reload()}catch{hud.toast('這台裝置不讓網頁存檔，沒辦法換。')}},
 wheel:kind=>{if(started&&!loop.paused&&!failed&&wheel.show(kind))audio.cue('checkpoint')},wheelDone:()=>{wheel.close(true)},wheelMove:(x,y)=>wheel.move(x,y),wheelStep:d=>{if(!wheel.open)return false;wheel.cycle(d);return true},equip:id=>act(()=>game.selectWeapon(id)),station:i=>{if(!audio.enabled)soundOn(true);audio.radio.tune(i);streetHUD.radio(audio.radio.station)},hero:(sex,outfit)=>{setHero(sex,outfit);heroButtons();persistSettings()},
 menu:openMenu,closeMenu,events:drain,toast:t=>hud.toast(t),clearCombat:()=>{combat.clear();feedback.stop()},debug:()=>{if($('menu').open)closeMenu();debug.toggle()},
 blur:()=>{if(started){if(!$('menu').open)openMenu('settings');resumeAfterMenu=false;saveNow()}if(document.hidden)loop.stop()},
 vehicle:()=>act(()=>{if(game.switchVehicle()){input.clear();cameraControl.vehicleChanged(game.clock);audio.cue('door')}}),
 interact:()=>{if(!started||loop.paused||failed)return;game.interact();drain();hud.update(.2)},metro:()=>{if(game.metro.active){hud.toast('搭乘中，可環顧車廂；到站後按 E／出站。');return}openMenu('metro')},
 metroSelect:id=>{if(!started){hud.toast('請先從臺中車站出發。');return}if(game.metro.active)return;game.ammoShop.navigation=null;if(game.metro.select(id)){hud.routeTimer=0;closeMenu();input.clear()}drain()},
 buyArm:id=>{if(!started||!$('menu').open||$('shopPanel').hidden)return;game.ammoShop.buyArm(id);drain();shopUI.render();hud.update(.2)},buyBag:()=>{if(!started||$('shopPanel').hidden)return;game.bag.upgrade();drain();shopUI.render()},
 quick:()=>{if(started&&!loop.paused&&!failed)quickMenu.toggle()},quickKey:k=>started&&!loop.paused&&quickMenu.key(k),emotes:()=>EMOTES,route:()=>{hud.routeTimer=0},eat:()=>act(()=>game.bag.quick('food')),armour:()=>act(()=>game.bag.quick('armor')),play:()=>act(()=>game.street.counties.press()),wheelTab:()=>wheel.tab(wheel.page?0:1),
 buySupply:id=>{if(!started||!$('menu').open||$('shopPanel').hidden)return;game.ammoShop.buySupply(id);drain();shopUI.render();hud.update(.2)},
 buyAmmo:(id,mode)=>{if(!started||!$('menu').open||$('shopPanel').hidden)return;game.ammoShop.buy(id,mode);drain();shopUI.render();hud.update(.2)},
 shopNavigate:()=>{if(!started){hud.toast('請先從臺中車站出發。');return}const s=game.ammoShop.nearest();if(!s||game.metro.active)return;game.ammoShop.navigation=s.id;game.metro.navigation=null;hud.routeTimer=0;closeMenu();hud.toast('已導航至 '+s.name+' · 走到店門前按 E／進入，櫃檯在裡面。')},
 transitView:mode=>{if(!started||!game.metro.active)return;railView.setView(mode);cameraControl.yaw=0;cameraControl.pitch=railView.look.pitch;for(const[id,k]of[['metroViewWindow','window'],['metroViewCarriage','carriage'],['metroViewOutside','outside']])$(id).setAttribute('aria-pressed',String(mode===k))},
 nextWeapon:()=>act(()=>{for(let i=1;i<=6;i++){const n=(game.selectedSlot+i)%6;if(game.inventory[game.slots[n]]?.count){game.selectSlot(n);break}}}),horn:()=>act(()=>game.street.horn()),cannon:()=>act(()=>game.street.cannon.switch()),skipLine:()=>game.street.missions.skipLine(),radio:()=>{if(!started||loop.paused||!game.player.vehicle)return;if(!audio.enabled){soundOn(true)}else audio.radio.cycle();streetHUD.radio(audio.radio.station)},
 metroSkip:()=>{if(!started||loop.paused)return;game.metro.skip();drain()},jump:()=>act(()=>game.jump()),reload:()=>act(()=>game.reloadGun()),use:()=>act(()=>game.attackStart()),
 slot:index=>act(()=>{game.selectSlot(index);hud.showSlots()}),
 mode:setMode,quality:setQuality,weather:w=>{game.setWeather(w);drain();hud.renderSettings()},
 time:()=>{const next=game.time<6||game.time>=18.6?[10,'早上十點']:game.time<17?[17.6,'黃昏']:[20.5,'入夜'];game.time=next[0];saveNow();hud.toast(next[1])},
 rescue:()=>{game.rescue(true);drain();resumeAfterMenu=true;closeMenu()},repair:()=>{game.service('repair');drain()},food:()=>{if(!game.buyFood())hud.toast('靠近有食物的地標、生命未滿且現金足夠時可補充。');drain()},
 sound:()=>{soundOn(!audio.enabled);soundWanted=audio.enabled;persistSettings()},
 fullscreen:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{hud.toast('此瀏覽器未開放全螢幕。')}}
};
const soundOn=on=>{if(audio.enabled!==on)audio.toggle();$('sound').textContent=audio.enabled?'遊戲音效：開':'遊戲音效：關'};let soundWanted=settings.sound!==false;
const storeView=new StoreView(scene,world.assets,game,environment,world),storeUI=new StoreUI(game,actions),bankView=new BankView(scene,world.assets,game);storeView.extra=[farCity.group,grass.group||grass.mesh].filter(Boolean);
const hud=new HUD(game,save,actions),streetHUD=new StreetHUD(game,actions),metroUI=new MetroUI(game,actions);hud.metroUI=metroUI;hud.street=streetHUD;const mobileUI=new MobileUI(game,actions),noseSight=new NoseSight(game);const shopUI=new ShopUI(game,actions);hud.shopUI=shopUI;hud.peopleUI=new PeopleUI(game,actions);const wheel=new Wheel(game,actions,audio);const online=new Online(game,storage,()=>{if($('menu').open){onlineUI.render();duoUI.render()}},(()=>{try{return sessionStorage}catch{return null}})()),onlineUI=new OnlineUI(game,online,actions),duoUI=new DuoUI(game,online,actions),tagPoint=new T.Vector3();hud.onlineUI=onlineUI;hud.duoUI=duoUI;hud.bankUI=new BankUI(game,{...actions,save:()=>saveNow(),original:()=>save.original()},online.duo);game.persist=canStore?()=>saveNow():null;if(online.duo.key)online.connect();hud.garageUI=new GarageUI(game,actions);hud.ridesUI=new RidesUI(game,actions);const quickMenu=new QuickMenu(game,actions),playUI=new PlayUI(game,actions),countyView=new CountyView(scene,world.assets,game);{const b=$('mobileQuick');if(b)b.onclick=()=>actions.quick()}
const heroButtons=()=>{for(const b of document.querySelectorAll('[data-hero]'))b.setAttribute('aria-pressed',String(b.dataset.hero===heroChoice().sex))};for(const b of document.querySelectorAll('[data-hero]')){b.onclick=()=>actions.hero(b.dataset.hero);b.insertAdjacentHTML?.('afterbegin','<i class="portrait">'+face(b.dataset.hero==='f'?'youf':'youm',46)+'</i>')}heroButtons();
const input=new InputManager(renderer.domElement,cameraControl,actions,()=>({started,paused:loop.paused,vehicle:game.player.vehicle,clock:game.clock}));
const loop=new GameLoop(dt=>{
 try{for(const e of [game.player,...game.vehicles,...game.entities]){e.px=e.x;e.pz=e.z;e.pyaw=e.yaw;e.ph=e.height||0}game.step(dt,input.sample());drain();savedTimer+=dt;if(savedTimer>8){savedTimer=0;saveNow()}}
 catch(error){handleError(error)}
},(dt,alpha)=>{
 if(failed)return;try{if(wheel.open&&(loop.paused||game.dead||wheel.kind==='radio'&&!game.player.vehicle))wheel.close(false);loop.scale+=((wheel.open?.14:game.dead>0?.42:1)-loop.scale)*(1-Math.exp(-dt*14));if(wheel.open)input.firePulse=input.mouseFire=false;const pose=view.playerPose(game,alpha);world.update(game.player,dt,game.clock);
  if(started&&game.metro.active){railView.look.yaw=cameraControl.yaw;railView.look.pitch=Math.max(-.6,Math.min(.6,cameraControl.pitch));railView.update(game,loop.paused?0:dt,camera,QUALITY[quality].view)}else if(started){if(mode==='mobile'&&!loop.paused){if(aimAssist)assistAim(game,cameraControl,dt);followWalk(game,cameraControl,dt)}{const f=FEEL[game.player.weapon]||(game.player.weapon==='binoculars'?SPYGLASS:null);cameraControl.aimFov=f?.zoom||47;cameraControl.aimLook=f?.look||1;cameraControl.scoped=!!f?.scope}{const s=game.street.stores?.seat;if(s){pose.x=s.x;pose.z=s.z}}{const b=game.boarding,v=b&&game.vehicles.find(o=>o.id===b.vehicle);if(v){const e=eyeAt(b,v);pose.x=e.x;pose.z=e.z;pose.speed=0}}if(game.activeVehicle()&&(game.clock<game.street.mounted.until||game.street.cannon.steady(-cameraControl.pitch-Math.max(0,cameraControl.tilt||0)*.6)))cameraControl.lastLook=game.clock;game.touch=mode==='mobile';cameraControl.nose=game.street.cannon.active?game.street.cannon.nose.view:0;{const v=game.activeVehicle(),C=game.street.cannon,air=v?.craft&&!MODELS[v.model]?.water&&game.street.craft.assist&&(game.player.height||0)>2;cameraControl.tilt=air?(MODELS[v.model].air==='wing'?v.pitch||0:-(v.lean||0)*.35):0;}cameraControl.update(pose,game.activeVehicle(),dt,game.clock,combat.aiming,ITEMS[game.player.weapon].kind==='gun'&&(combat.ready>.05||combat.aiming));$('scope').classList.toggle('hidden',!(cameraControl.scope>.82));document.body.dataset.scope=cameraControl.scope>.82?'yes':'no';camera.getWorldDirection(aimDirection);combat.setRay(camera.position,aimDirection);game.viewYaw=cameraControl.yaw;liftCamera(camera)}else{lastTime+=dt;const away=Math.hypot(game.player.x-20,game.player.z-140)>900;if(away){const q=game.player,a=lastTime*.05,h=lift(q.x,q.z);camera.position.set(q.x+Math.sin(a)*17,h+6,q.z+Math.cos(a)*17);camera.position.y=Math.max(camera.position.y,lift(camera.position.x,camera.position.z)+3);camera.lookAt(q.x,h+2.4,q.z)}else{const shot=SHOTS[Math.floor(lastTime/11)%SHOTS.length],k=(lastTime%11)/11,m=(a,b)=>a+(b-a)*k;camera.position.set(m(shot.a[0],shot.b[0]),m(shot.a[1],shot.b[1]),m(shot.a[2],shot.b[2]));camera.lookAt(...shot.to);if($('viewName').textContent!==shot.name){$('viewName').textContent=shot.name;$('viewNote').textContent=shot.note}}}
  if(!(started&&game.metro.active))railView.update(game,dt,null,QUALITY[quality].view);fade=Math.max(0,fade-(loop.paused?0:dt)*1.6);if(started&&game.dead>0&&game.dead<.5)fade=Math.max(fade,1-game.dead*2);$('transitFade').classList.toggle('hidden',fade<=0);$('transitFade').style.opacity=String(fade);
  view.render(game,alpha,game.clock,QUALITY[quality].view,{hidePlayer:started&&(cameraControl.close||game.metro.active)});
  if(started&&!game.metro.active&&game.street.shake>.01&&feedback.recoil){const k=game.street.shake*.22;camera.position.x+=Math.sin(game.clock*71)*k;camera.position.y+=Math.sin(game.clock*83)*k*.7}
  noseSight.update(camera);environment.update(game,pose,dt);atmosphere.update(game,pose,dt);streetView.update(camera,pose,dt);streaks.update(camera,streetView.lampNear,{wet:atmosphere.wetness,night:atmosphere.night,on:LOOK.on.value>0,rear:quality>0&&post.enabled});debrisView.update(dt);bankView.update(pose,dt);countyView.update(pose,dt);{const alt=altitudeOf(pose),high=Math.max(0,Math.min(1,(alt-8)/60)),q=QUALITY[quality];game.altitude=alt;farCity.update(pose,started?alt:0,q.view,atmosphere.night,quality,true);grass.update(pose,quality,(pose.height||0)>14);scene.fog.density*=1-.74*high;const far=high>0||lift(pose.x,pose.z)>25||pose.x<-3990?7600:QUALITY[quality].view*2+1600;if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}}effects.update(game,camera,pose,dt,{paused:loop.paused});storeView.update(dt);if(storeView.room){renderer.toneMappingExposure=1.02;scene.environmentIntensity=.42;for(const[id,m]of world.assets.materials)if(id.endsWith('glow')&&m.emissive)m.emissiveIntensity=1.05}audio.update(game,game.zoneAt(pose.x,pose.z),loop.paused);worldSound.update(game,railView,loop.paused,dt);world.island.clouds(camera,scene.fog.color,game.clock);hud.update(dt);quickMenu.update(dt);playUI.update();storeUI.update();online.update(dt);game.remotes=game.region?.id==='central'&&!game.metro?.active?online.list:[];if(hud.radar)hud.radar.others=online.duo.apart?duoUI.blips():game.remotes.map(r=>({at:r,name:r.name}));game.duoBlips=online.duo.apart?hud.radar?.others:null;onlineUI.frame(camera,tagPoint,started&&!game.metro.active&&!loop.paused);duoUI.frame(camera,tagPoint,started&&!game.metro.active&&!loop.paused,performance.now());metroUI.update(dt);mobileUI.update(dt,mode);adaptive.update(dt,started&&!loop.paused);post.render(scene,camera,{night:atmosphere.night,time:game.clock,atmosphere,indoors:!!storeView.room});debug.update(dt);
 }catch(error){handleError(error)}
});
const debug=new DebugView(scene,game,world,cameraControl,renderer,loop);
const SPYGLASS={zoom:9,look:.2,scope:true};
function handleError(error){if(failed)return;failed=true;console.error(error);loop.paused=true;loop.stop();input.clear();save.save(game);$('fatal').classList.remove('hidden');$('fatalText').textContent='城市顯示中斷。已嘗試儲存進度，重新整理後可繼續。'}
$('reloadPage').onclick=()=>location.reload();
$('autoQuality').onclick=()=>{adaptive.enabled=!adaptive.enabled;adaptive.reset(quality,mode==='mobile');feedbackLabels();persistSettings()};$('aimAssist').onclick=()=>{aimAssist=!aimAssist;feedbackLabels();persistSettings()};$('flightMode').onclick=()=>{game.flight=game.flight==='classic'?'assist':'classic';feedbackLabels();persistSettings();hud.toast(game.flight==='classic'?'飛行改回原版：油門會停在你給的位置，要自己收。':'飛行輔助已開：放開就收回巡航速度，保持平飛。')};$('lookSpeed').onclick=()=>{lookSpeed=(lookSpeed+1)%3;input.lookScale=[.65,1,1.5][lookSpeed];feedbackLabels();persistSettings()};input.lookScale=[.65,1,1.5][lookSpeed];
$('rainSetting').onclick=()=>{LOOK.on.value=LOOK.on.value?0:1;feedbackLabels();persistSettings()};$('recoilSetting').onclick=()=>{feedback.recoil=!feedback.recoil;feedback.stop();feedbackLabels();persistSettings()};$('hapticsSetting').onclick=()=>{feedback.haptics=!feedback.haptics;feedback.stop();feedbackLabels();persistSettings()};feedbackLabels();
$('start').onclick=()=>{if(failed||$('menu').open)return;started=true;loop.paused=false;input.clear();cameraControl.reset(game.player);document.body.classList?.add('playing');if(soundWanted)soundOn(true);hud.start();online.connect();if(mode==='mobile')enterMobile(actions);else input.grab();drain();saveNow()};
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!failed)loop.start()});
window.addEventListener('pagehide',()=>{actions.blur();loop.paused=true;loop.stop();input.clear()});
window.addEventListener('pageshow',()=>{if(!document.hidden&&!failed){if(started&&loop.paused&&!$('menu').open)openMenu('settings');loop.start()}});
window.addEventListener('beforeunload',()=>{if(started)save.save(game)});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();handleError(new Error('WebGL context lost'))});
let rememberedMode;try{rememberedMode=storage.getItem('taichung-controls')}catch{}
setQuality(Number.isInteger(settings.quality)?settings.quality:1,false);setMode(settings.mode||rememberedMode||(window.matchMedia?.('(pointer:coarse)').matches?'mobile':'desktop'),false);
for(let i=0;i<4;i++)world.update(game.player,0,game.clock,true);cameraControl.reset(game.player);view.render(game,1,0,QUALITY[quality].view);environment.update(game,game.player,.1);$('start').disabled=false;$('start').textContent=game.startedFromSave?'繼續夜行':'開始夜行';loop.start();loadIsland().catch(()=>hud.toast('其他縣市的模型沒有下載成功，重新整理可再試一次。'));

// Deterministic integration surface used by the Node scene tests; no debug UI in gameplay.
export {storeView,game,world,view,camera,cameraControl,input,hud,loop,renderer,environment,debug,actions,save,setMode,setQuality,feedback,railView,metroUI,shopUI,streetView,streetHUD,audio,atmosphere,effects,post,adaptive,mobileUI,wheel,quickMenu,countyView,online,onlineUI,farCity,grass};
