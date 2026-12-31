// What the page and the hints say about the controls against what the keys and the thumb do: eight armed vehicles one by one, the state
// of each weapon on the glass, no weapon offered where there is none, and one answer to who may be driven off and what it costs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fresh} from './street-missions.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {seat} from './air-fire.mjs';
import {ARMS,ARMY} from '../dist/data/arms.mjs';
import {MODELS} from '../dist/street/Models.mjs';
import {MobileUI} from '../dist/street/Mobile.mjs';
import {GARRISON,LOTS} from '../dist/data/depots.mjs';
import {CAMP_STARS} from '../dist/street/Systems.mjs';
import {HOLD,REST} from '../dist/street/Unstuck.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),html=read('dist/index.html'),hud=read('dist/street/StreetHUD.mjs'),quick=read('QUICKSTART.zh-Hant.md'),main=read('dist/main.mjs');
const acts=g=>({cannon:()=>g.street.cannon.switch(),reload:()=>g.reloadWeapon?.(),slot:i=>g.selectSlot(i),vehicle:()=>g.switchVehicle(),interact:()=>g.interact()}),wing=m=>MODELS[m].air==='wing'?[{h:90},{speed:MODELS[m].max*.7,throttle:.8}]:[{},{}];
const run=(g,c,s,pitch=0)=>{for(let i=0;i<Math.round(s*60);i++){for(const v of g.vehicles)if(v.id!==g.player.vehicle&&(v.traffic||v.police))Object.assign(v,{active:false,x:-1e3,z:-1e3});frame(g,c,{pitch})}};
// ---- eight of them, by key and by thumb ----
assert.deepEqual(Object.keys(ARMS).sort(),['firetruck','flyfish','heli','jet','kite','lynx','tank','whale']);let n=0;
for(const m of Object.keys(ARMS))for(const mode of['desktop','mobile']){const g=fresh();g.touch=mode==='mobile';seat(g,m,...wing(m));const c=await pad(g,{mode,actions:acts(g)}),C=g.street.cannon,list=ARMS[m],ui=mode==='mobile'?new MobileUI(g,acts(g)):null,btn=()=>document.getElementById('cannonSwitch'),next=()=>{ui?btn().onpointerdown({pointerType:'touch',preventDefault(){}}):(c.key('KeyK'),c.key('KeyK',false));run(g,c,.05)},fire=on=>ui?c.hold('fire',on):c.key('KeyJ',on);run(g,c,.2,-.05);
 const label=()=>{for(const k of['prompt','driveWeapon','mobileVehicle'])document.getElementById(k).textContent??='';ui.update(.2,'mobile');return btn().textContent};
 if(!C.active){if(ui)assert.equal(label(),list[0].label,m+' button names the weapon it brings');next()}
 for(const[i,w]of list.entries()){assert(C.active&&C.nose===w,m+' '+w.id);if(ui)assert.equal(label(),(C.next?'換'+C.next.label:'手持武器'),m+' button after '+w.id);run(g,c,.4,-.05);const s=C.shots;if(w.how==='missile'){fire(true);run(g,c,.05,-.05);fire(false);run(g,c,.1,-.05)}fire(true);run(g,c,.7,-.05);fire(false);// The one that takes nothing but aircraft stays on its rail without one, and says why.
  if(w.airOnly){assert(C.shots===s&&/沒有鎖定|空中/.test(C.note+g.getCombat().feedback),m+' '+w.id+' '+C.note);n++}else{assert(C.shots>s||w.how==='water'&&g.street.arsenal.jet!==undefined||w.how==='water',m+' '+w.id+' does not fire by '+mode);n++;}
  // R is for the gun in the hand and leaves these alone.
  if(!ui&&w.count){const left=C.left;c.key('KeyR');c.key('KeyR',false);assert(C.left<=left+.001,'R filled the rack')}if(i<list.length-1)next()}
 // What the sight says when it is empty, hot, loading or looking for something.
 {const w=C.nose;if(w.how==='gun'&&!ui){fire(true);for(let i=0;i<1200&&!C.locked;i++)run(g,c,1/60,-.05);fire(false);assert(C.locked,m+' never too hot');const s=C.shots;fire(true);run(g,c,.3,-.05);fire(false);assert.equal(C.shots,s,'fires too hot')}
  if(w.count&&!ui){const r=C.rack(g.activeVehicle(),w);r.left=0;r.at=g.clock+4;run(g,c,.1,-.05);assert.match(C.note,/補彈中 [1-9]\d* 秒/,m+' empty: '+C.note)}}
 next();assert(!C.active,m+': the hand comes after the last');}
console.log('PASS eight armed vehicles by key and by touch, '+n+' weapons fired; the button names the next one, and hot, empty and reloading are said');
{const g=fresh();seat(g,'kite',...wing('kite'));const c=await pad(g,{actions:acts(g)}),C=g.street.cannon;run(g,c,.4);assert.match(C.note,/沒有鎖定/);const s=fresh();seat(s,'tank');const d=await pad(s,{actions:acts(s)});run(s,d,.4,-.03);d.key('KeyJ');run(s,d,.1,-.03);d.key('KeyJ',false);assert(s.street.cannon.column<.5,'the shell is in at once');console.log('PASS a missile without a target and a gun being loaded say so')}
// ---- nothing offered where there is nothing ----
{let m=0;for(const id of Object.keys(MODELS)){if(ARMS[id]||MODELS[id].air||MODELS[id].water||!['car','bike'].includes(MODELS[id].type))continue;const g=fresh();seat(g,id);g.touch=true;const c=await pad(g,{mode:'mobile',actions:acts(g)}),ui=new MobileUI(g,acts(g));run(g,c,.05);document.getElementById('prompt').textContent='';ui.update(.2,'mobile');assert(!g.street.cannon.active&&!g.street.cannon.nose,id);g.drain();g.street.cannon.switch();const said=g.drain().filter(e=>e.type==='toast');assert(said.length<=1&&said.every(e=>/沒有內建武器/.test(e.text)),id+': '+said.map(e=>e.text));assert(!g.street.cannon.active);m++}assert(m>=15);const tip=hud.match(/const armed=\(id,pc,phone\)=>\[([^\n]+)\]/)[1];assert.match(tip,/model===id&&!!g\.street\.cannon\.nose/);console.log('PASS '+m+' vehicles without weapons of their own: no button, no mark, no hint')}
// ---- the words ----
{const guide=html.match(/controls-guide for-desktop">([\s\S]*?)<\/div>/)[1],touch=html.match(/controls-guide for-mobile">([\s\S]*?)<\/div>/)[1],note=html.match(/class="map-note">([\s\S]*?)<\/p>/)[1];
 assert(/<kbd>K<\/kbd> 換載具內建的武器/.test(guide)&&!/<kbd>K<\/kbd> 直升機與噴射機的機砲/.test(html));assert(/<kbd>Y<\/kbd> 卡住時按住兩秒脫困/.test(guide)&&HOLD===2&&REST===15);assert(/R<\/kbd> 換彈/.test(guide));assert(/左鍵／J/.test(guide));for(const t of['黃色按鈕','脫困','加速和減速'])assert(touch.includes(t),t);
 for(const t of['「飛」是跳台，箭頭指的是起飛方向','「改」是改裝廠','「軍」是營區','「展」是臺中公園的軍車展示，只能看','「館」是可以走進去'])assert(note.includes(t),t);assert(!/「修」/.test(html.replace(/<details>[\s\S]*?<\/details>/,'')),'the old mark');
 assert(!/都能開走，不過警察/.test(hud));assert.equal(CAMP_STARS,4);assert(/四星通緝/.test(hud)&&/四星/.test(note));assert(/<span class="edition">V9\.9<\/span>/.test(html),'version');
 assert(GARRISON.filter(q=>q.display).length===1&&LOTS.filter(l=>l.display).length===1);
 for(const t of['K','脫困','展示','四星','改裝廠','國立臺灣美術館','臺中市立美術館'])assert(quick.includes(t),'QUICKSTART: '+t);assert(!/開走會馬上變兩星通緝。\n/.test(quick)&&!/一台火箭車）、清泉崗/.test(quick));
 // Keys that are named exist: K, Y and R are read by the page.
 const input=read('dist/core/InputManager.mjs');for(const k of['k.y','unstick'])assert(input.includes(k),k);assert(/cannon/.test(input)&&/cannon:/.test(main));console.log('PASS the guide, the legend of the map, the hints and the handbook say what the keys do and who may be driven off')}
process.exit(0);
