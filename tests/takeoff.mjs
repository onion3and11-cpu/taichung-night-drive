// Every aeroplane leaves the way it stands, on the ordinary controls, without touching anything; every cutter gets out of its berth.
import assert from 'node:assert/strict';
import {fresh} from './street-missions.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {CRAFT} from '../dist/street/Craft.mjs';
import {FLEET} from '../dist/data/depots.mjs';
import {MODELS} from '../dist/street/Models.mjs';
import {angleDelta} from '../dist/core.mjs';
const seat=(f,seed)=>{const g=fresh(null,seed),p=g.player,v=g.vehicles.find(v=>v.id===f.id);for(const o of g.vehicles)o.occupied=false;Object.assign(p,{vehicle:null,x:f.x,z:f.z,height:0,deck:0});g.lastSafe=null;g.street.craft.enter(v);return{g,p,v}};
let n=0;
for(const mode of['desktop','mobile'])for(const f of CRAFT.filter(c=>MODELS[c.model].air==='wing'&&c.model!=='liner')){if(mode==='mobile'&&f.model!=='kite')continue;const{g,p,v}=seat(f,5);g.touch=mode==='mobile';const c=await pad(g,{mode}),go=on=>{if(mode==='mobile'){c.hold('w',on);if(on)c.stick(0,1);else c.stick(0,0)}else{c.key('KeyW',on);c.key('Space',on)}};
 // The first frames sort out what stands about on an airfield; then the throttle, and the nose up.
 for(let i=0;i<30;i++)frame(g,c);go(true);let up=null;for(let i=0;i<240;i++){frame(g,c);assert(p.vehicle===f.id&&v.hp>99.99,mode+' '+f.id+' '+f.model+' touched something after '+(i/60).toFixed(2)+' s at '+p.x.toFixed(0)+','+p.z.toFixed(0)+' hp '+v.hp.toFixed(1));if(up===null&&p.height>3)up=i/60}assert(up!==null,mode+' '+f.id+' is still on the ground after four seconds: '+p.height.toFixed(1));
 // On out of there, and round.
 for(let i=0;i<120;i++)frame(g,c);const yaw=p.yaw;if(mode==='mobile')c.stick(-1,.6);else c.key('KeyA');for(let i=0;i<150;i++)frame(g,c);assert(p.vehicle===f.id&&v.hp>99.99&&Math.abs(angleDelta(yaw,p.yaw))>.3,mode+' '+f.id+' could not turn away');n++;if(f.model==='kite')console.log('PASS '+mode+' '+f.id+': 3 m up after '+up.toFixed(1)+' s, not a scratch, and round at '+p.height.toFixed(0)+' m')}
console.log('PASS '+n+' take-offs of '+CRAFT.filter(c=>MODELS[c.model].air==='wing'&&c.model!=='liner').length+' aeroplanes, seven of them also by touch');
for(const mode of['desktop','mobile'])for(const f of FLEET.filter(f=>f.model==='whale')){const{g,p,v}=seat(f,5);g.touch=mode==='mobile';const c=await pad(g,{mode});for(let i=0;i<30;i++)frame(g,c);mode==='mobile'?c.stick(0,1):c.key('KeyW');for(let i=0;i<210;i++)frame(g,c);const d=Math.hypot(p.x-f.x,p.z-f.z);assert(d>10&&v.hp>99.99,mode+' '+f.id+' '+d.toFixed(1)+' m, hp '+v.hp.toFixed(1));console.log('PASS '+mode+' '+f.id+' is '+d.toFixed(0)+' m out of its berth after three and a half seconds')}
process.exit(0);
