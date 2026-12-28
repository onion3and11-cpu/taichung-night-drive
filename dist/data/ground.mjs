import {GREATER_ROADS,CITY_LANDMARKS} from './greater.mjs';
import {TOWNS} from './geo.mjs';
import {dockAt} from './docks.mjs';
import {routeAt} from './routes.mjs';
import {laneAt} from './sights.mjs';
import {waterAt,SHORE,beach} from './west.mjs';
import {MODELS} from '../street/Models.mjs';
import {clamp} from '../core.mjs';
// What lies beside the carriageway, and how much each vehicle minds. Pavements, squares, yards and quays carry a car as well as the
// road does; grass, fields and sand slow it down, by its own measure and not all to the same number.
export const SOFT=Object.freeze({paved:0,shoulder:.45,grass:1,sand:1.2});
const GREEN=CITY_LANDMARKS.filter(l=>['cityPark','cityGreen','cityMaple'].includes(l.kind)).map(l=>({x:l.modelX,z:l.modelZ,w:l.w/2,d:l.d/2}));
const ring=(r,x,z)=>{const a=r.axis==='x'?x:z,o=Math.abs((r.axis==='x'?z:x)-r.fixed);return a>=r.start-6&&a<=r.end+6&&o<=r.width/2+(r.sidewalk||0)+.6};
const wet=(x,z,r)=>waterAt(x+r,z)||waterAt(x-r,z)||waterAt(x,z+r)||waterAt(x,z-r);
// Only asked where there is no road.
export function besideRoad(x,z){if(x>-1720&&x<98&&z>-496&&z<310)return GREEN.some(g=>Math.abs(x-g.x)<g.w&&Math.abs(z-g.z)<g.d)?'grass':'paved';
 if(x>-5380&&x<130&&z>-1180&&z<930){if(GREATER_ROADS.some(r=>ring(r,x,z)))return'paved';if(x<SHORE+70&&beach(z)>.2||wet(x,z,26)&&beach(z)>.2)return'sand'}
 else if(TOWNS.some(t=>x>=t.bounds.minX&&x<=t.bounds.maxX&&z>=t.bounds.minZ&&z<=t.bounds.maxZ)||dockAt(x,z,2))return'paved';
 if(routeAt(x,z,2.6)||laneAt(x,z,2))return'shoulder';return wet(x,z,30)?'sand':'grass'}
// The part of its top speed a vehicle keeps on grass.
const KEEP={bicycle:.7,scooter:.46,escooter:.42,racer:.47,superbike:.37,atv:.92,sedan:.44,taxi:.42,coupe:.36,comet:.31,vintage:.49,van:.47,minitruck:.67,jeep:.82,ambulance:.45,cruiser:.47,bus:.42,garbage:.46,firetruck:.48,dumper:.6,hauler:.42,tractor:1,forklift:.6,tug:.55,stairs:.52,tank:.93,lynx:.8,flyfish:.68};
export const softTop=(h,model)=>h.max*clamp((KEEP[model]??(h.rough?.75:.44))*(1+(h.grip||0)*.7),.2,1);
// Loss of speed per second there: what the wheels cannot put down, and the drag, which together settle at that speed.
const GRIP=h=>h.rough?6:h.type==='bike'?3.8:4.4,pull=(a,v,max)=>a*(.3+.7*Math.pow(1-clamp(v/max,0,1),.6));
export function softLoss(h,model,speed,forward){const v=Math.abs(speed),top=softTop(h,model),a=Math.min(h.accel,GRIP(h)),spin=forward>0&&speed>=0?(pull(h.accel,v,h.max)-pull(a,v,h.max))*forward:0,drag=Math.min(6,pull(a,top,h.max)*Math.pow(v/top,1.7));return{spin,drag}}
