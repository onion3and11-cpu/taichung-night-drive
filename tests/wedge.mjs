// On foot among vehicles: along them instead of stuck to them, out of the notch between two of them, and still never through one.
//   node tests/wedge.mjs [--root=<another copy>]
// The first case is the place where chapter 23 came to a halt in V9.8: a helicopter on the ground, a car stopped beside it, and he between them.
import {pathToFileURL,fileURLToPath} from 'node:url';import {resolve} from 'node:path';
const root=resolve(process.argv.find(a=>a.startsWith('--root='))?.slice(7)||fileURLToPath(new URL('..',import.meta.url)));
const load=f=>import(pathToFileURL(root+'/'+f).href);
const {fresh,boxes}=await load('tests/street-missions.mjs'),{bodiesOverlap,safeVehicleExit,fits}=await load('dist/core.mjs');
let bad=0;const ok=(name,pass,note='')=>{if(!pass)bad++;console.log((pass?'  ok   ':'  FAIL ')+name+(note?'  '+note:''))};
const game=()=>{const g=fresh(null,381);g.population=()=>{};g.trafficStep=()=>{};for(const v of g.vehicles)if(v.id!=='heli3')Object.assign(v,{active:false,x:-9000,z:-9000,traffic:false});for(const e of g.entities)e.active=false;return g};
const car=(g,i,o)=>Object.assign(g.vehicles.filter(v=>v.id.startsWith('cityTraffic'))[i],{type:'car',model:'coupe',active:true,occupied:false,traffic:false,speed:0,hp:100,h:0,deck:0,long:undefined},o);
const stand=(g,x,z)=>Object.assign(g.player,{vehicle:null,x,z,px:x,pz:z,yaw:0,speed:0,mx:0,mz:0,height:0,ph:0,deck:0,hp:100,inv:9});
const walk=(g,secs,yaw,each)=>{let far=0;const p=g.player,x=p.x,z=p.z;for(let i=0;i<secs*60;i++){p.inv=9;g.step(1/60,{forward:1,cameraYaw:yaw});far=Math.max(far,Math.hypot(p.x-x,p.z-z));each?.(p)}return far};
const inside=(g,p)=>g.vehicles.some(v=>v.active!==false&&bodiesOverlap(p,'foot',v,v.type,-.12));
const SPOT=[7573.863733131789,-1018.9357675363849];
const cliff=()=>{const g=game(),h=g.vehicles.find(v=>v.id==='heli3');Object.assign(h,{x:7571.928,z:-1019.508,yaw:.5085,h:0,active:true,occupied:false,speed:0});car(g,0,{x:7576.4,z:-1019.957,yaw:-1.029});return{g,h}};
console.log('the place at Taroko');
{const far=[];let into=0;for(let a=0;a<16;a++){const{g}=cliff();stand(g,...SPOT);far.push(walk(g,3,a*Math.PI/8,p=>{if(inside(g,p))into++}))}
 const out=far.filter(d=>d>1).length;ok('there are ways to walk out of it',out>=5,out+' of 16 ways, least '+Math.min(...far).toFixed(2)+' m');ok('and never into either of them',!into,into+' steps')}
{const{g,h}=cliff(),p=g.player;h.occupied=true;Object.assign(p,{vehicle:'heli3',x:h.x,z:h.z,yaw:h.yaw,height:0,speed:0,deck:0});g.street.craft.leave(h);const far=[0,1,2,3].map(k=>{const q={x:p.x,z:p.z},d=walk(g,2,k*Math.PI/2);stand(g,q.x,q.z);return d}).filter(d=>d>2).length;ok('getting out of the helicopter leaves him somewhere he can walk from',far>=2,far+' of 4 ways')}
console.log('along the side of one car');
const at=(()=>{for(const [x,z] of[[7560,-1010],[7564,-1000],[7552,-1002],[7540,-1000]]){let free=true;for(let dx=-7;dx<=7;dx+=.5)for(let dz=-7;dz<=7;dz+=.5)free&&=fits(x+dx,z+dz,0,'foot',boxes);if(free)return{x,z}}throw Error('no open ground')})();
{const g=game();car(g,0,{...at,yaw:0});let into=0;stand(g,at.x+2,at.z-3);walk(g,2.2,-.45,p=>{if(inside(g,p))into++});ok('at an angle he slides along it',g.player.z>at.z+1&&g.player.x>at.x,'to '+(g.player.x-at.x).toFixed(2)+', '+(g.player.z-at.z).toFixed(2));ok('without entering it',!into)}
{const g=game();car(g,0,{...at,yaw:0});let into=0;stand(g,at.x+3,at.z);walk(g,3,-Math.PI/2,p=>{if(inside(g,p))into++});ok('straight at it he is stopped',g.player.x>at.x+1.2&&!into,'at '+(g.player.x-at.x).toFixed(2)+' m')}
{const g=game();for(let i=0;i<4;i++)car(g,i,{x:at.x,z:at.z+(i-1.5)*4.7,yaw:0});let into=0;stand(g,at.x+3,at.z);walk(g,5,-Math.PI/2,p=>{if(inside(g,p))into++});ok('a row of cars nose to tail stays a wall',g.player.x>at.x+.9&&!into,'at '+(g.player.x-at.x).toFixed(2)+' m')}
console.log('shut in');
{const g=game();car(g,0,{x:at.x+1.55,z:at.z,yaw:0});car(g,1,{x:at.x-1.55,z:at.z,yaw:0});car(g,2,{x:at.x,z:at.z+2.95,yaw:Math.PI/2});car(g,3,{x:at.x,z:at.z-2.95,yaw:Math.PI/2});stand(g,at.x,at.z);const far=walk(g,8,0);ok('cars on all four sides do not hold him for good',far>2.2,far.toFixed(2)+' m in 8 s')}
{const g=game();car(g,0,{x:at.x+1.55,z:at.z,yaw:0});car(g,1,{x:at.x-1.55,z:at.z,yaw:0});car(g,2,{x:at.x,z:at.z+2.95,yaw:Math.PI/2});car(g,3,{x:at.x,z:at.z-2.95,yaw:Math.PI/2});stand(g,at.x,at.z);for(let i=0;i<180;i++)g.step(1/60,{cameraYaw:0});ok('nothing moves him while he does not want to',Math.hypot(g.player.x-at.x,g.player.z-at.z)<.6)}
console.log(bad?'\n'+bad+' failed':'\nPASS on foot among vehicles');process.exit(bad?1:0);
