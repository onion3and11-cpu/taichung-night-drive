import * as T from '../three.module.js';
import {REGIONS,roadsNear,townAt,inTaichung,RAIL_STRIPS} from '../data/regions.mjs';
import {GREATER_CONFIG,CITY_LANDMARKS} from '../data/greater.mjs';
import {ROUTES,routeAt} from '../data/routes.mjs';
import {laneAt,SIGHTS,LANES} from '../data/sights.mjs';
import {rise} from '../data/land.mjs';
import {lotSurface} from './CityLandmarks.mjs';
import {createStationLayout} from './StationLayout.mjs';
import {buildStationRoads} from './StationRoads.mjs';
import {buildRoadGraph} from './RoadGraph.mjs';
import {groundHeight,ROAD_Y} from './StreetDesign.mjs';
import {westGround} from './WestLayout.mjs';
import {buildWestRoads} from './WestRoads.mjs';
import {plotsOf} from './TownLayout.mjs';

// The footbridge to the islet rises and falls eight times.
const deckOf=(x,z)=>{for(const s of SIGHTS)if(s.deck&&Math.abs(z-s.modelZ)<s.deck.w/2&&Math.abs(x-s.modelX-s.deck.x)<s.deck.len/2){const t=x-s.modelX-s.deck.x+s.deck.len/2;return 3.6+2.6*Math.abs(Math.sin(t/24.25*Math.PI))**.8-(rise(x,z)<0?0:0)}return null};
export function regionalGround(x,z,roads,boxes){const t=townAt(x,z);if(t){const h=groundHeight(x,z,t.roads,boxes);if(h>-.1)return h;return plotsOf(t).some(q=>Math.abs(x-q.x)<q.w/2&&Math.abs(z-q.z)<q.d/2)?.02:-.15}
 if(!inTaichung(x,z)){if(routeAt(x,z))return ROAD_Y;const d=deckOf(x,z);if(d!==null)return d;return laneAt(x,z)?ROAD_Y:-.15}
 const h=groundHeight(x,z,roadsNear(x,z),boxes);if(h<0&&x<-1900){const w=westGround(x,z);if(w!==null)return w}if(h<0){for(const l of CITY_LANDMARKS){const y=lotSurface(l,x,z);if(y!==null)return y}if(routeAt(x,z))return ROAD_Y}return h}
const near=b=>q=>q.x+q.w/2>b.minX&&q.x-q.w/2<b.maxX&&q.z+q.d/2>b.minZ&&q.z-q.d/2<b.maxZ;
// The highways that enter the city keep their mouths open, too.
const MOUTHS=ROUTES.flatMap(r=>r.points.slice(1).flatMap((b,i)=>{const a=r.points[i];return[.25,.75].map(k=>({x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,w:r.width+5,d:r.width+5,gap:1}))}));
export const HOME_CONFIG={...GREATER_CONFIG,open:true,strips:[...RAIL_STRIPS,...MOUTHS].filter(near(GREATER_CONFIG.bounds)).filter(s=>!(Math.abs(s.x+1335)<12&&s.z>-496&&s.z<310))};
export function createRegionalLayout(){const layout=createStationLayout(HOME_CONFIG);Object.defineProperty(layout.boxes,'extents',{value:null});return layout}
export function buildRegionalRoads(assets){const group=new T.Group(),city=buildStationRoads(assets,{...REGIONS[0],...GREATER_CONFIG,open:true}),west=buildWestRoads(assets),graph=buildRoadGraph(REGIONS[0].roads,REGIONS[0].paths,LANES.filter(l=>!l.runway&&!l.turn));group.add(city.group,west.group);const b=GREATER_CONFIG.bounds;
 return{group,graph,west,parts:[{...city,id:'central'}],design:{marks:city.design.marks},update(time,p,view){const on=p.x>b.minX-view&&p.x<b.maxX+view&&p.z>b.minZ-view&&p.z<b.maxZ+view;city.group.visible=on;if(on)city.update(time,p,view);west.update(time,p,view,on)}}}
