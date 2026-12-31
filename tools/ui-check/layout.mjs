// Every sign and button of the game at four sizes, in the situations that show most of them: what covers what, what leaves the screen, which label breaks.
//   PLAYWRIGHT=/opt/npm-tools/ node tools/ui-check/layout.mjs [--out=folder] [--size=390x844] [--only=tank,bank]
import {open} from './page.mjs';import path from 'node:path';
const o=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),out=o('out'),only=o('only')?.split(',');
const SIZES=[[360,800,'mobile'],[390,844,'mobile'],[844,390,'mobile'],[1366,768,'desktop']].filter(s=>!o('size')||o('size')===s[0]+'x'+s[1]);
const ROAD={x:-600,z:113.8,yaw:0};
const team=`(()=>{const D=H.M.online.duo,p=H.g.player;Object.defineProperty(D,'view',{configurable:true,get:()=>({no:2,name:'逢甲不睡覺的人',stars:3,old:false,known:true,vehicle:'巡邏車',speed:84,car:92,where:'街上',zone:'西屯 · 逢甲商圈',distance:1840,up:12,hp:80,armor:40})});D.state='on';D.mate={id:'x',name:'逢甲不睡覺的人'};D.theirs={x:0,y:0,z:0,t:'臺中車站'};H.M.online.peers.set('x',{id:'x',x:p.x+400,z:p.z+900,y:0,on:true})})()`;
const none=`(()=>{const D=H.M.online.duo;delete D.view;D.state='none';D.mate=null;D.theirs=null;H.M.online.peers.clear();H.g.street.setHeat(0);const m=document.getElementById('menu');if(m.open)document.getElementById('resume').click()})()`;
const heat=n=>`H.g.street.setHeat(${n});`,say=t=>`H.g.emit('toast',${JSON.stringify(t)});`;
const CASES=[
 ['foot',{...ROAD},heat(3)+say('自動存檔完成。')],
 ['foot-gun',{...ROAD},`{const g=H.g;g.inventory.rifle.count=1;g.inventory.rifle.reserve=60;g.slots[0]='rifle';g.selectSlot?.(0);g.player.weapon='rifle'}`+heat(4)+team],
 ['beside-car',{...ROAD,model:'coupe',beside:true},`Object.assign(H.g.player,{x:${ROAD.x}+2,px:${ROAD.x}+2})`],
 ['car',{...ROAD,model:'coupe'},heat(2)+say('這台車的車況不好，去改裝廠修一下。')],
 ['car-team',{...ROAD,model:'coupe'},heat(5)+team],
 ['tank',{...ROAD,model:'tank'},heat(4)],
 ['tank-team',{...ROAD,model:'tank'},heat(4)+team+';'+say('隊友在附近，砲彈不會傷到他。')],
 ['lynx',{...ROAD,model:'lynx'},heat(4)],
 ['kite',{x:-1500,z:-900,yaw:Math.PI/2,h:150,speed:70,model:'kite'},heat(5)],
 ['kite-team',{x:-1500,z:-900,yaw:Math.PI/2,h:150,speed:70,model:'kite'},heat(5)+team],
 ['heli',{x:-1500,z:-900,yaw:0,h:60,model:'heli'},heat(3)],
 ['parachute',{x:-1500,z:-900,yaw:0,h:150,model:'heli'},`H.g.switchVehicle()`],
 ['atm',{x:-14.33+1.2,z:173.58,yaw:-Math.PI/2},''],
 ['mission-air',{x:-1500,z:-900,yaw:0,h:60,model:'heli'},`{const g=H.g,M=g.street.missions;const o=M.offers()[0];if(o&&!M.active)M.start(o.def,o.kind)}`+heat(3)+team],
 ['timer-team',{...ROAD,model:'coupe'},`{const g=H.g,M=g.street.missions;if(!M.active){const o=M.offers()[0];M.start(o.def,o.kind)}for(let i=0;i<60*30&&M.line;i++){M.skip?.();H.M.loop.step(1/60)}for(let i=0;i<60*16;i++)H.M.loop.step(1/60)}`+team],
 ['mission',{...ROAD,model:'coupe'},`{const M=H.g.street.missions,p=H.g.player;H.g.emit('subtitle','霞姐：零件送到中山路，別讓紙箱淋濕。',{who:'霞姐'})}`]
,
 ['page-bank',{x:-14.33+1,z:173.58,yaw:-Math.PI/2},`H.g.player.money=125000;H.g.interact();for(const d of document.querySelectorAll('#bankPanel details'))d.open=true`],
 ...['missions','online','settings','rides','inventory','shop','people','metro'].map(n=>['page-'+n,{...ROAD},`document.getElementById('menu').open||H.M.actions.menu('${n}')`])
].filter(c=>!only||only.includes(c[0]));
// These lie over one another on purpose: a figure inside its card, a sight over the view.
const ALLOW=[['cardTitle','cardSmall'],['mobileUse','mobileReload'],['mateGo','mateBar'],['matePing','mateBar'],['speed','vehicleHealth'],['speed','vehicleLabel'],['minimap','condition'],['noseSight span','noseWord'],['noseWord','lockBox small'],['sightNote','lockBox small'],['targetInfo','noseWord'],['targetInfo','sightNote'],['targetInfo','lockBox small']];
let bad=0;
for(const mode of['mobile','desktop']){const sizes=SIZES.filter(s=>s[2]===mode);if(!sizes.length)continue;const P=await open({size:sizes[0].slice(0,2),mode});
 for(const [name,at,js]of CASES){const all=[];
  for(const [w,h]of sizes){await P.size(w,h);await P.p.evaluate(none);await P.go(at);if(js)await P.p.evaluate(js);await P.run(.6);if(name==='atm')await P.run(.4);const f=await P.faults([],ALLOW);all.push([w+'×'+h,f]);if(out)await P.shot(path.join(out,name+'-'+w+'.jpg'))}
  for(const[s,f]of all){bad+=f.length;console.log((f.length?'  FAIL ':'  ok   ')+s+' '+name+(f.length?'\n         '+f.join('\n         '):''))}}
 if(P.errors.length){bad++;console.log('  FAIL errors on the page  '+P.errors[0])}await P.close()}
console.log(bad?'\n'+bad+' faults':'\nnothing covers anything');process.exit(bad?1:0);
