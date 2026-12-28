import {under} from '../street/keep.mjs';
import {propBox,wildBox} from '../data/props.mjs';
import {WEST_PATHS,PADS,onPad,pathAt,lift,waterAt,PIER,SHORE,beach} from '../data/west.mjs';
import {seeded,intersects} from './layout.mjs';
import {fillBlocks} from './Backstreets.mjs';
import {ROAD_Y} from './StreetDesign.mjs';

// Where things stand west of the old city. The same lists place the models, the walls you bump into and the map signs.
const box=(x,z,w,d,h,extra={})=>({x,z,w,d,h,...extra});
export const PORT={cranes:[40,206,372].map(z=>({x:-4684,z})),ship:box(-4738,170,30,196,17),ship2:box(-4734,440,26,150,13),
 stacks:[-128,-50,96,146,262,312,428].flatMap((z,b)=>[0,1,2].flatMap(r=>[0,1,2,3].map(c=>({x:-4658+c*14.6,z:z+r*2.9,n:1+((b*7+r*5+c*3)%4),c:(b*5+r*3+c*7)%6})))),
 sheds:[box(-4622,528,82,40,12),box(-4618,30,52,34,11)]};
export const AIR={hangars:[box(-3052,-848,46,34,13),box(-3112,-848,46,34,13)],terminal:box(-3062,-596,64,16,8.5),tower:box(-3008,-596,9,9,27),heli:{x:-3052,z:-716,yaw:-Math.PI/2}};
export const LOOKOUT={tower:box(-2628,-338,7,7,11),kiosk:box(-2640,-303,8,4.4,4)};
export const CHAPEL=box(-2055,-34,24,30,20);
export const FISH={hall:box(-4640,-256,78,26,9.5),boats:[{x:-4726,z:-216,yaw:Math.PI/2},{x:-4752,z:-216,yaw:Math.PI/2},{x:-4738,z:-240,yaw:-Math.PI/2},{x:-4770,z:-240,yaw:-Math.PI/2}]};
export const WET={light:box(-4642,-1118,8,8,38),centre:box(-4690,-1121,26,12,5)};
export const TURBINES=[[-4686,-962],[-4690,-830],[-4688,-700],[-4690,-570],[-4680,-440],[-4596,640],[-4580,770],[-4440,830]].map(([x,z],i)=>({x,z,h:58,phase:i*1.7}));
// The fish market is a roof on pillars with one wall at the back and counters below; the lookout stands on four legs beside its stairs.
// Both can be walked through where they are open, as they look.
const marketParts=o=>[...Array.from({length:9},(_,i)=>[-1,1].map(s=>({x:o.x-o.w/2+.4+i*(o.w-.8)/8,z:o.z+s*(o.d/2-.4),w:.6,d:.6,h:o.h}))).flat(),{x:o.x,z:o.z-o.d/2+1,w:o.w,d:.4,h:o.h},...Array.from({length:16},(_,i)=>[3,-5].map(e=>({x:o.x-34+i*4.5,z:o.z+e,w:3.4,d:1.7,h:1.1}))).flat()];
const towerLegs=t=>[...[-3,3].flatMap(a=>[-3,3].map(b=>({x:t.x+a,z:t.z+b,w:.5,d:.5,h:10}))),{x:t.x-4.6,z:t.z-.1,w:1.4,d:6.4,h:2.2}];
export const PLACE_BOXES=[...PORT.sheds,PORT.ship,PORT.ship2,...AIR.hangars,AIR.terminal,AIR.tower,...towerLegs(LOOKOUT.tower),LOOKOUT.kiosk,CHAPEL,...marketParts(FISH.hall),WET.light,WET.centre];
const padHit=(o,gap)=>PADS.some(p=>intersects(o,p,gap)),pathHit=(o,gap)=>{const n=Math.ceil(o.w/6),m=Math.ceil(o.d/6);for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)if(pathAt(o.x-o.w/2+o.w*i/n,o.z-o.d/2+o.d*j/m,gap))return true;return false};
const flat=o=>Math.max(...[[-1,-1],[1,1],[-1,1],[1,-1]].map(([a,b])=>Math.abs(lift(o.x+a*o.w/2,o.z+b*o.d/2))))<.6;
export const buildable=o=>o.x-o.w/2>SHORE+4&&flat(o)&&!padHit(o,3)&&!pathHit(o,4);
// Height of the surface on the flat plane; the land's own height is added when drawing.
export function westGround(x,z){if(x>-1900)return null;const p=onPad(x,z);if(p)return p.kind==='pier'?PIER-1.6-lift(x,z):.02;if(pathAt(x,z))return ROAD_Y;if(waterAt(x,z))return 0;return null}
const FARM=(x,z)=>lift(x,z)>44||x<-3990&&z<-560;
export function westLayout({config,roads,lots,buildings,props,boxes,add}){const rng=seeded(4409),west=config.areas[1],put=(o,layer='landmark')=>boxes.push({x:o.x,z:o.z,w:o.w,d:o.d,h:o.h,camera:true,layer});
 // Paths take part in block filling as short pieces, so houses keep off the bends.
 const strips=WEST_PATHS.flatMap(r=>r.points.slice(1).map((b,i)=>{const a=r.points[i],m=r.width+6;return{x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:Math.abs(b.x-a.x)+m,d:Math.abs(b.z-a.z)+m,gap:1}})),near=roads.filter(r=>r.west),taken=[...strips,...(config.strips||[]),...PADS.map(p=>({...p,gap:3})),...lots.map(l=>({...l,gap:3})),...TURBINES.map(t=>({x:t.x,z:t.z,w:16,d:16}))],mine=buildings.filter(b=>b.x<-1690);
 for(const [bounds,seed,tall]of[[{minX:-2222,maxX:-1716,minZ:-452,maxZ:470},911,.16],[{minX:-4570,maxX:-3982,minZ:-560,maxZ:640},533,.05]])fillBlocks({bounds,roads:near,reserved:taken,buildings:mine,add,boxes,seed,tall:()=>tall,edge:0});
 for(const o of PLACE_BOXES)put(o);
 for(const s of PORT.stacks)boxes.push({x:s.x,z:s.z,w:12.3,d:2.5,h:s.n*2.6,camera:true,layer:'landmark'});
 for(const c of PORT.cranes)for(const dx of [-8,14])for(const dz of [-9,9])boxes.push({x:c.x+dx,z:c.z+dz,w:1.4,d:1.4,h:30,camera:false,layer:'column'});
 for(const t of TURBINES)boxes.push({x:t.x,z:t.z,w:4.4,d:4.4,h:t.h,camera:true,layer:'landmark'});
 // Only the boardwalk has a railing. Anyone, and anything, can go off the piers and the quay.
 for(const s of [-1,1])boxes.push({x:-4793.9,z:-1040+s*2.3,w:202.2,d:.24,h:1,camera:false,sight:false,layer:'rail'});
 boxes.push({x:-2612.6,z:-322,w:.4,d:48,h:1.05,camera:false,sight:false,layer:'rail'});
 const ends=WEST_PATHS.flatMap(r=>[r.points[0],r.points.at(-1)]),clear=(x,z,g)=>!near.some(r=>{const t=r.axis==='x'?x:z,o=r.axis==='x'?z:x;return t>r.start-4&&t<r.end+4&&Math.abs(o-r.fixed)<r.width/2+r.sidewalk+g})&&!lots.some(l=>Math.abs(x-l.x)<l.w/2+g&&Math.abs(z-l.z)<l.d/2+g)&&!onPad(x,z,g)&&!pathAt(x,z,Math.min(8,g));
 for(const r of WEST_PATHS){let run=0;for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],l=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/l,uz=(b.z-a.z)/l;
   if(r.rail)for(let t=0;t<l;t+=2.4)for(const s of [-1,1]){const x=a.x+ux*t-uz*s*(r.width/2+.7),z=a.z+uz*t+ux*s*(r.width/2+.7);if(ends.some(e=>Math.hypot(e.x-x,e.z-z)<26)||near.some(q=>Math.abs((q.axis==='x'?z:x)-q.fixed)<q.width/2+3&&(q.axis==='x'?x:z)>q.start-3&&(q.axis==='x'?x:z)<q.end+3))continue;boxes.push({x,z,w:1.9,d:1.9,h:.85,camera:false,sight:false,layer:'rail'})}
   run+=l;const every=r.rail?38:r.width>12?44:64;if(run>every){run=0;const s=i%2?1:-1,off=r.width/2+(r.rail?1.5:1.1),p={x:b.x-uz*s*off,z:b.z+ux*s*off};if(!clear(p.x,p.z,.6)&&!r.rail||near.some(q=>Math.abs((q.axis==='x'?p.z:p.x)-q.fixed)<q.width/2+1&&(q.axis==='x'?p.x:p.z)>q.start-2&&(q.axis==='x'?p.x:p.z)<q.end+2))continue;const lamp={...p,kind:'lamp',yaw:Math.atan2(uz*s,-ux*s)};if(under(lamp))continue;props.push(lamp);add('props',lamp);boxes.push(propBox(lamp))}}}
 // Woods on the slopes, wind-breaks between the fields, scrub by the sea.
 const chunkBoxes=buildings.filter(b=>b.x<-1690);
 for(let x=-4690;x<-2180;x+=15)for(let z=west.minZ+6;z<west.maxZ;z+=15){const a=rng(),b=rng(),c=rng(),e=rng(),px=x+a*13,pz=z+b*13,h=lift(px,pz),slope=Math.hypot(lift(px+6,pz)-h,lift(px,pz+6)-h)/6,town=px>-4570&&px<-3982&&pz>-566&&pz<646||px>-2226;if(town||waterAt(px,pz)||px<SHORE)continue;
  const grove=Math.sin(px*.011+2)*Math.sin(pz*.013)+.35*Math.sin(px*.037)*Math.sin(pz*.031),edge=FARM(px,pz)&&(Math.abs(px%84)<9||Math.abs(pz%58)<7),p=slope>.05?.44+grove*.3:h>44?(grove>.42?.5:edge?.34:.03):.05+(grove>.5?.3:0);
  if(c<p&&clear(px,pz,6.5)&&!under({x:px,z:pz})){const t={x:px,z:pz,kind:'tree',s:.85+e*.55,k:slope>.05?(e<.5?'tree_banyan':'tree_tier'):px<-4300?'tree_palm':'tree_banyan'};add('wild',t);boxes.push({x:px,z:pz,w:.5,d:.5,h:4.5,camera:false,layer:'prop'})}
  else if(e<(slope>.05?.5:.2)&&clear(px,pz,3)&&!(config.strips||[]).some(q=>Math.abs(px-q.x)<q.w/2+2&&Math.abs(pz-q.z)<q.d/2+2)){const q={x:px,z:pz,kind:c>.93?'rock':'bush',s:.6+a*1.1};add('wild',q);boxes.push(...wildBox(q))}}
 // Tin sheds and scarecrow poles give the fields some scale.
 for(let i=0;i<26;i++){const x=-3380+rng()*600,z=-380+rng()*1040,o=box(x,z,7+rng()*5,5+rng()*3,3.1);if(lift(x,z)<46||!clear(x,z,12)||pathHit(o,5))continue;add('wild',{...o,kind:'shed',tone:i%5});put(o,'building')}
}
