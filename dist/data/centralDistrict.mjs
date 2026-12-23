import {SLICE_CONFIG,SLICE_ROADS,SLICE_ZONES,SLICE_SAFE} from './stationSlice.mjs';

// Compressed, original street layout; the station block is retained at its old coordinates.
export const DISTRICT_BOUNDS={minX:-790,maxX:98,minZ:-65,maxZ:310};
export const DISTRICT_ROADS=[
 {...SLICE_ROADS[0],start:-780},
 {...SLICE_ROADS[1]},
 {...SLICE_ROADS[2],start:-54,end:300},
 {...SLICE_ROADS[3],start:-780},
 {id:'minzu',name:'民族路',axis:'z',fixed:-325,start:-54,end:300,width:16,sidewalk:3.6,lanes:2,type:'street'},
 {id:'sanmin',name:'三民路',axis:'z',fixed:-545,start:-54,end:300,width:20,sidewalk:4,lanes:2,type:'street'},
 {id:'ziyou',name:'自由路',axis:'z',fixed:-730,start:-54,end:300,width:16,sidewalk:3.6,lanes:2,type:'street'},
 {id:'gongyuan',name:'公園路',axis:'x',fixed:0,start:-780,end:-128,width:16,sidewalk:3.6,lanes:2,type:'street'}
];
export const DISTRICT_ZONES=[SLICE_ZONES[0],
 {id:'central-west',name:'中區 · 西側街廓',en:'CENTRAL / WEST BLOCKS',bounds:[-790,-410,-65,310],theme:'old',ambient:'city',lighting:'#ffdcaa'},
 {id:'central-north',name:'中區 · 公園路街廓',en:'CENTRAL / GONGYUAN',bounds:[-410,-90,-65,55],theme:'old',ambient:'city',lighting:'#ffdcaa'},
 {...SLICE_ZONES[1],bounds:[-790,98,-65,310]}
];
export const DISTRICT_CONFIG={...SLICE_CONFIG,id:'central-v2',bounds:DISTRICT_BOUNDS,roads:DISTRICT_ROADS,
 zoneAt:(x,z)=>DISTRICT_ZONES.find(a=>x>=a.bounds[0]&&x<=a.bounds[1]&&z>=a.bounds[2]&&z<=a.bounds[3])||DISTRICT_ZONES.at(-1),
 roadTest:p=>DISTRICT_ROADS.some(r=>p[r.axis]>=r.start&&p[r.axis]<=r.end&&Math.abs(p[r.axis==='x'?'z':'x']-r.fixed)<=r.width/2),
 safeSpawns:[...SLICE_SAFE,{id:'central-mid',x:-400,z:114,yaw:-Math.PI/2},{id:'central-west',x:-640,z:114,yaw:-Math.PI/2}],
 populationSettings:{vehicles:5,pedestrians:16,traffic:[2,3,5],people:[7,12,16]},bodyProfiles:true,specialActors:true,metro:true,ammoShops:true
};
